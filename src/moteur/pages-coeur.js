'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/pages.js) depuis newsletter.js, vehicules.js, expenses.js, payments.js, currency.js, livechat.js, compta.js, backup.js, admin.js, pont.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Staff, Toast, fetch, navigator, crypto, Date, Math, Intl, console, setTimeout } = env;
const window = (() => {
const SZG_SYSTEMES = [
  { k: 'us', fr: 'US / Canada', en: 'US / Canada', court: 'US', re: /^(us|usa|ca|can|canada|us\s*\/\s*ca|ca\s*\/\s*us)\b/i },
  { k: 'uk', fr: 'UK / Australie', en: 'UK / Australia', court: 'UK', re: /^(uk|au|uk\s*\/\s*au|au\s*\/\s*uk|r\.?-?u\.?)\b/i },
  { k: 'eu', fr: 'Europe (EU)', en: 'Europe (EU)', court: 'EU', re: /^(eu|ue|europe|européenne?)\b/i },
  { k: 'fr', fr: 'France', en: 'France', court: 'FR', re: /^(fr|france)\b/i },
  { k: 'it', fr: 'Italie', en: 'Italy', court: 'IT', re: /^(it|ita|italie|italy)\b/i },
];
return Object.assign(env.window || {}, { SZG_SYSTEMES });
})();
const _lsSetOrig = env.turso._lsSetOrig;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const _currentSessionToken = () => (env.turso.sessionToken && env.turso.sessionToken()) || null;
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
const coffreDeposer = (secret, email, motif) => call('coffre_deposer', { secret, email, motif: motif || '' });
return Object.assign({}, env.turso, { setLocalOnly, setConfig, configListUpsert, configListRemove, lastListError, marketing, lockList, cfgVersion, coffreDeposer });
})();
const DB = (() => {
const keys = { users:'elg_users', products:'elg_products', orders:'elg_orders', invoices:'elg_invoices', seq:'elg_seq', refunds:'elg_refunds', storeCredits:'elg_store_credits',
    // Corbeille des commandes supprimées (#113) — voir `deleteOrder`.
    ordersCorbeille:'elg_orders_corbeille' };
const get    = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const getOrders      = () => get(keys.orders);
const getOrderById   = (id)  => getOrders().find(o => o.id === id);
const getInvoices      = () => get(keys.invoices);
const getInvoiceById   = (id)  => getInvoices().find(i => i.id === id);
const _staffSessionActive = () => {
    try { return !!(typeof Staff !== 'undefined' && Staff.getSession && Staff.getSession()); } catch { return false; }
  };
const _PAYS_BRUT = 'AF:Afghanistan|ZA:Afrique du Sud|AL:Albanie|DZ:Algérie|DE:Allemagne|AD:Andorre|AO:Angola|AG:Antigua-et-Barbuda|SA:Arabie saoudite|AR:Argentine|AM:Arménie|AU:Australie|AT:Autriche|AZ:Azerbaïdjan|BS:Bahamas|BH:Bahreïn|BD:Bangladesh|BB:Barbade|BE:Belgique|BZ:Belize|BJ:Bénin|BM:Bermudes|BT:Bhoutan|BY:Biélorussie|BO:Bolivie|BA:Bosnie-Herzégovine|BW:Botswana|BR:Brésil|BN:Brunei|BG:Bulgarie|BF:Burkina Faso|BI:Burundi|KH:Cambodge|CM:Cameroun|CA:Canada|CV:Cap-Vert|CL:Chili|CN:Chine|CY:Chypre|CO:Colombie|KM:Comores|CG:Congo|CD:Congo (RDC)|KR:Corée du Sud|CR:Costa Rica|CI:Côte d’Ivoire|HR:Croatie|CU:Cuba|DK:Danemark|DJ:Djibouti|DM:Dominique|EG:Égypte|AE:Émirats arabes unis|EC:Équateur|ER:Érythrée|ES:Espagne|EE:Estonie|SZ:Eswatini|US:États-Unis|ET:Éthiopie|FJ:Fidji|FI:Finlande|FR:France|GA:Gabon|GM:Gambie|GE:Géorgie|GH:Ghana|GI:Gibraltar|GR:Grèce|GD:Grenade|GL:Groenland|GP:Guadeloupe|GT:Guatemala|GN:Guinée|GQ:Guinée équatoriale|GW:Guinée-Bissau|GY:Guyana|GF:Guyane française|HT:Haïti|HN:Honduras|HK:Hong Kong|HU:Hongrie|IN:Inde|ID:Indonésie|IQ:Irak|IR:Iran|IE:Irlande|IS:Islande|IL:Israël|IT:Italie|JM:Jamaïque|JP:Japon|JO:Jordanie|KZ:Kazakhstan|KE:Kenya|KG:Kirghizistan|KI:Kiribati|KW:Koweït|LA:Laos|LS:Lesotho|LV:Lettonie|LB:Liban|LR:Liberia|LY:Libye|LI:Liechtenstein|LT:Lituanie|LU:Luxembourg|MK:Macédoine du Nord|MG:Madagascar|MY:Malaisie|MW:Malawi|MV:Maldives|ML:Mali|MT:Malte|MA:Maroc|MQ:Martinique|MU:Maurice|MR:Mauritanie|MX:Mexique|MD:Moldavie|MC:Monaco|MN:Mongolie|ME:Monténégro|MZ:Mozambique|MM:Myanmar|NA:Namibie|NP:Népal|NI:Nicaragua|NE:Niger|NG:Nigeria|NO:Norvège|NC:Nouvelle-Calédonie|NZ:Nouvelle-Zélande|OM:Oman|UG:Ouganda|UZ:Ouzbékistan|PK:Pakistan|PA:Panama|PG:Papouasie-Nouvelle-Guinée|PY:Paraguay|NL:Pays-Bas|PE:Pérou|PH:Philippines|PL:Pologne|PF:Polynésie française|PR:Porto Rico|PT:Portugal|QA:Qatar|DO:République dominicaine|RE:La Réunion|RO:Roumanie|GB:Royaume-Uni|RU:Russie|RW:Rwanda|LC:Sainte-Lucie|SM:Saint-Marin|VC:Saint-Vincent-et-les-Grenadines|SV:Salvador|WS:Samoa|ST:Sao Tomé-et-Principe|SN:Sénégal|RS:Serbie|SC:Seychelles|SL:Sierra Leone|SG:Singapour|SK:Slovaquie|SI:Slovénie|SO:Somalie|SD:Soudan|LK:Sri Lanka|CH:Suisse|SR:Suriname|SE:Suède|SY:Syrie|TW:Taïwan|TZ:Tanzanie|TD:Tchad|CZ:Tchéquie|TH:Thaïlande|TL:Timor oriental|TG:Togo|TO:Tonga|TT:Trinité-et-Tobago|TN:Tunisie|TM:Turkménistan|TR:Turquie|UA:Ukraine|UY:Uruguay|VU:Vanuatu|VE:Venezuela|VN:Viêt Nam|YE:Yémen|ZM:Zambie|ZW:Zimbabwe';
const COUNTRIES = _PAYS_BRUT.split('|').map((s) => {
    const i = s.indexOf(':');
    return { code: s.slice(0, i), nom: s.slice(i + 1) };
  }).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
const getIntlShip = () => {
    let o = null;
    try { o = JSON.parse(localStorage.getItem('elg_intl_ship') || 'null'); } catch { o = null; }
    return { exclus: (o && Array.isArray(o.exclus)) ? o.exclus.map((c) => String(c).toUpperCase()) : [] };
  };
const intlShippableCountries = () => {
    if (!getShippingConfig().international) return [];
    const cfg = getIntlShip();
    return COUNTRIES.filter((p) => p.code !== 'CA' && cfg.exclus.indexOf(p.code) === -1);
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
const _estCanada = (country) => { const c = String(country || '').trim().toUpperCase(); return !c || c === 'CA' || c === 'CAN' || c === 'CANADA'; };
const seuilLivraisonGratuite = (country) => {
    const s = getShippingConfig();
    const v = _estCanada(country) ? +s.freeThreshold : (s.international ? +s.freeThresholdIntl : 0);
    return v > 0 ? v : 0;
  };
const canadaToujoursGratuit = () => false;
const zoneIntl = (en) => {
    let l = [];
    try { l = intlShippableCountries(); } catch (e) { l = []; }
    const us = l.length === 1 && l[0].code === 'US';
    return us ? (en ? { a: 'to the United States', nom: 'United States', seul: true } : { a: 'aux États-Unis', nom: 'États-Unis', seul: true })
              : (en ? { a: 'internationally', nom: 'International', seul: false } : { a: 'à l’international', nom: 'International', seul: false });
  };
const texteLivraisonGratuite = (en, html) => {
    const ca = seuilLivraisonGratuite('CA'), it = seuilLivraisonGratuite('XX');
    const m = (v) => en ? '$' + v.toFixed(2) : v.toFixed(2).replace('.', ',') + ' $';
    const g = html ? (en ? '<strong>free</strong>' : '<strong>gratuite</strong>') : (en ? 'free' : 'gratuite');
    let t = '';
    const z = zoneIntl(en);
    if (canadaToujoursGratuit()) {
      t = en ? 'Delivery is ' + g + ' everywhere in Canada, with no minimum purchase' + (it > 0 ? ', and ' + z.a + ' on any order of ' + m(it) + ' or more.' : '.')
             : 'La livraison est ' + g + ' partout au Canada, sans minimum d’achat' + (it > 0 ? ', et ' + z.a + ' pour toute commande de ' + m(it) + ' et plus.' : '.');
      if (it > 0 && html) t += en ? ' The amount is calculated on your items, before taxes.' : ' Le montant se calcule sur vos articles, avant les taxes.';
      return html ? '<p>' + t + '</p>' : t;
    }
    if (ca > 0 && it > 0) t = en ? 'Delivery is ' + g + ' in Canada on any order of ' + m(ca) + ' or more, and ' + z.a + ' on any order of ' + m(it) + ' or more.'
      : 'La livraison est ' + g + ' au Canada pour toute commande de ' + m(ca) + ' et plus, et ' + z.a + ' pour toute commande de ' + m(it) + ' et plus.';
    else if (ca > 0) t = en ? 'Delivery is ' + g + ' in Canada on any order of ' + m(ca) + ' or more.' : 'La livraison est ' + g + ' au Canada pour toute commande de ' + m(ca) + ' et plus.';
    else if (it > 0) t = en ? 'International delivery is ' + g + ' on any order of ' + m(it) + ' or more.' : 'La livraison internationale est ' + g + ' pour toute commande de ' + m(it) + ' et plus.';
    if (t && html) t += en ? ' The amount is calculated on your items, before taxes.' : ' Le montant se calcule sur vos articles, avant les taxes.';
    return t ? (html ? '<p>' + t + '</p>' : t) : '';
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
const getReturnPolicyDays = () => getReturnPolicyConfig().windowDays;
const getReturnRefDate = (order) => {
    if (!order) return new Date().toISOString();
    if (order.deliveredAt) return order.deliveredAt;
    const inv = order.invoiceId ? getInvoiceById(order.invoiceId) : null;
    return inv?.issuedAt || order.createdAt;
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
const getSizeGuides = () => { try { return JSON.parse(localStorage.getItem('elg_size_guides')||'[]'); } catch { return []; } };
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
const hasLowStock = (product) => lowStockVariants(product).length > 0;
let _hotCache = null;
const resetHotCache = () => { _hotCache = null; };
return Object.assign({}, env.db, { lowStockVariants, getInvoices, hasLowStock, getNavConfig, saveNavConfigV, getReturnRefDate, getReturnPolicyConfig, getOrderById, resetHotCache, getShippingConfig, texteLivraisonGratuite, getReturnPolicyDays, getSizeGuides });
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
const bilingualSubject     = (fr, en)       => `${fr}  |  ${en}`;
return { _wrap, apiSend, bilingualHtml, bilingualSubject };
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
const T_INTERETS = { 2001: 300, 2024: 350 };
const T_LOCATION = { 2001: 800, 2022: 900, 2023: 950, 2024: 1050, 2025: 1100 };
const DERNIERE_ANNEE_SURE = 2026;
const plafondMensuel = (table, an) => ({ montant: _table(table, Math.min(an, DERNIERE_ANNEE_SURE)), aConfirmer: an > DERNIERE_ANNEE_SURE });
const _num = (n) => { const v = parseFloat(n); return isFinite(v) && v >= 0 ? Math.round(v * 100) / 100 : null; };
return { partDepense };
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
const taxesRecuperables = (e) => !(e && CAT_MAP[e.category] && CAT_MAP[e.category].taxes === false);
const tpsAdmissible = (e) => taxesRecuperables(e) ? (parseFloat(e && e.tps) || 0) * partDeductible(e) : 0;
const tvqAdmissible = (e) => taxesRecuperables(e) ? (parseFloat(e && e.tvq) || 0) * partDeductible(e) : 0;
return { CAT_MAP, getExpensesByYear, tpsAdmissible, tvqAdmissible, getExpenses };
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
const Currency = (() => {
const RATE_KEY    = 'elg_currency_rate';
const FALLBACK    = 1.36;
let _rate         = null;
let _lastFail     = 0;
const getRateInfo = () => {
    let ts = 0, rate = _rate;
    try {
      const c = JSON.parse(localStorage.getItem(RATE_KEY) || '{}');
      if (c.rate && c.rate > 0) { rate = parseFloat(c.rate); ts = c.ts || 0; }
    } catch (e) {}
    const age = ts ? (Date.now() - ts) / 3600000 : null;
    return {
      rate: rate || FALLBACK,
      ts, ageHeures: age,
      perime: !!(age !== null && age >= 1),
      secours: !ts,                       // rien en cache = c'est le taux de repli
      derniereErreur: _lastFail,
      quand: ts ? new Date(ts).toLocaleString('fr-CA') : ''
    };
  };
return { getRateInfo };
})();
const LiveChat = (() => {
const _render = env._render;
const init = env.init;
const KEY_SESS = 'elg_chat_sessions';
const CHAT_HEURES        = 24;
const CHAT_ATTENTE_JOURS = 30;
const _encoreConservable = (s) => {
    const ne = new Date(s && s.createdAt).getTime();
    if (!ne) return false;
    const age = Date.now() - ne;
    if (age <= CHAT_HEURES * 3600000) return true;
    const attend = (typeof _aBesoinDeNous === 'function') ? _aBesoinDeNous(s) : false;
    return attend && age <= CHAT_ATTENTE_JOURS * 86400000;
  };
const getSessions = () => { try { const all=JSON.parse(localStorage.getItem(KEY_SESS)||'[]'); return all.filter(_encoreConservable); } catch { return []; } };
const _AUTO_LEGS = ['Etes-vous toujours la', 'Are you still there',
    "Merci d'avoir contacte le support", 'Merci d’avoir contacte le support',
    'Thank you for contacting SANDRIZA'];
const _sansAccent = (t) => {
    try { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    catch (e) { return String(t || ''); }
  };
const _estAuto = (m, i) => {
    if (!m || m.sender !== 'agent') return false;
    if (m.auto) return true;
    if (i === 0) return true;
    const t = _sansAccent(m.text);
    return _AUTO_LEGS.some((d) => t.indexOf(_sansAccent(d)) === 0);
  };
const _aRepondu = (s) => {
    const m = s.messages || [];
    let q = -1;
    for (let k = m.length - 1; k >= 0; k--) if (m[k].sender === 'visitor') { q = k; break; }
    if (q < 0) return true;                       // aucune question : rien a repondre
    for (let k = q + 1; k < m.length; k++) if (m[k].sender === 'agent' && !_estAuto(m[k], k)) return true;
    return false;
  };
const _humainDedans = (s) => (s.messages || []).some((m, i) => m.sender === 'agent' && !m.aiGenerated && !_estAuto(m, i));
const enAttenteReponse = () => {
    try {
      // + l'état « En attente » lui-même : la fenêtre Chat compte ainsi, et une conversation qu'elle
      // montre « En attente » ne peut pas valoir 0 sur la tuile (sa capture du 2026-10-09).
      return getSessions().filter((s) => s && s.status !== 'closed'
        && (s.status === 'pending' || (s.offline && !_humainDedans(s)) || ((s.messages || []).length && !_aRepondu(s)))).length;
    } catch (e) { return 0; }
  };
const _aBesoinDeNous = (s) => {
    if (!s) return false;
    if (s.offline) return true;                   // une demande hors ligne attend toujours quelqu'un
    if (!(s.messages || []).length) return false; // une coquille vide n'attend personne
    if (_humainDedans(s)) return true;
    return !_aRepondu(s);
  };
return { enAttenteReponse };
})();
const Compta = (() => {
const _taxeNonRecup = (e) => {
    try { const c = (typeof Expenses !== 'undefined' && Expenses.CAT_MAP) ? Expenses.CAT_MAP[e.category] : null; return !!(c && c.taxes === false); }
    catch (x) { return false; }
  };
const LS_BUDGET = 'elg_budgets';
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
const _budgetTout = () => { try { return JSON.parse(localStorage.getItem(LS_BUDGET) || '{}') || {}; } catch (e) { return {}; } };
const _douze = (v) => {
    const out = _z12();
    if (Array.isArray(v)) for (let i = 0; i < 12; i++) out[i] = _n(v[i]);
    else if (v != null) { const par = _n(v) / 12; for (let i = 0; i < 12; i++) out[i] = _r2(par); }
    return out;
  };
const budgetLire = (annee) => {
    const tout = _budgetTout();
    const brut = tout[String(annee)] || {};
    const postes = {};
    Object.keys(brut).forEach(k => { postes[k] = _douze(brut[k]); });
    return { annee: +annee, postes };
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
return { resultat, budgetLire };
})();
const Backups = (() => {
const _fmtBytes = (n) => {
    if (n == null || isNaN(n)) return '—';
    if (n < 1024) return n + ' o';
    const u = ['Ko', 'Mo', 'Go']; let i = -1; do { n /= 1024; i++; } while (n >= 1024 && i < u.length - 1);
    return n.toFixed(n < 10 ? 1 : 0) + ' ' + u[i];
  };
const _fmtDate = (iso) => { try { return new Date(iso).toLocaleString('fr-CA', { dateStyle: 'medium', timeStyle: 'short' }); } catch { return iso || '—'; } };
const _call = async (action, extra) => {
    const session = (typeof TursoDB !== 'undefined' && TursoDB.sessionToken) ? TursoDB.sessionToken() : null;
    if (!session) throw new Error('Session administrateur requise (reconnectez-vous).');
    const r = await fetch('backup.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ session, action }, extra || {})),
    });
    let j; try { j = await r.json(); } catch { throw new Error('Réponse serveur illisible.'); }
    if (!r.ok || !j.ok) throw new Error(j && j.error ? j.error : ('Erreur serveur (HTTP ' + r.status + ').'));
    return j;
  };
const _cptSuper = () => {
    try { return (typeof Staff === 'undefined') || Staff.isSuper(); }
    catch (e) { return false; }
  };
const _cptNon = (motif, detail) => ({ ok: false, motif: motif, detail: detail || '' });
const _bkNon = _cptNon;
const _bkSuper = _cptSuper;
const _bkListe = async () => {
    const j = await _call('list');
    const list = (j.backups || []).map((b) => {
      const c = b.counts || {};
      return {
        id: b.id || '', encKey: b.encKey || '', createdAt: b.createdAt || '',
        commit: String(b.codeCommit || '').slice(0, 10),
        note: b.note || '', r2Objects: (b.r2Objects == null ? null : b.r2Objects),
        blobBytes: b.blobBytes == null ? null : b.blobBytes,
        /* ⚠⚠ LE POIDS RÉEL DE LA SAUVEGARDE — SON SIGNALEMENT DU 2026-09-09.
           `taille` disait `blobBytes`, c'est-à-dire le dump chiffré de la base
           SEUL : « 107 Ko » sur la même ligne que « 5 installateurs conservés ».
           Le chiffre n'était pas faux, il décrivait une PARTIE et se lisait comme
           le TOUT — et il rendait la purge indécidable, puisqu'on ne pouvait
           juger de ce qu'occupait une sauvegarde.
           ⚠ `taille` PORTE MAINTENANT LE TOTAL, et `tailleBase` / `tailleApp` la
           décomposition : la fenêtre montre les deux. Un total sans sa
           décomposition ferait chercher où sont passés les 430 Mo.
           ⚠⚠ LES ANCIENS MÉTAS N'ONT PAS CES CHAMPS, et on n'invente RIEN pour
           eux. `totalBytes` absent ⇒ on retombe sur le dump et `tailleIncomplete`
           dit que les installateurs ne sont pas comptés. Estimer aurait fabriqué
           un chiffre pour de vieilles sauvegardes dont on ne sait rien — et un
           chiffre inventé est plus nuisible qu'une case vide.
           ⚠ `appBytesPartiel` (une taille de fichier manquait au manifeste) fait
           dire « au moins » : une somme incomplète ne doit pas passer pour
           exacte. */
        appBytes: (b.appBytes == null ? null : b.appBytes),
        totalBytes: (b.totalBytes == null ? null : b.totalBytes),
        taille: _fmtBytes(b.totalBytes == null ? b.blobBytes : b.totalBytes),
        tailleBase: _fmtBytes(b.blobBytes),
        tailleApp: (b.appBytes ? _fmtBytes(b.appBytes) : ''),
        tailleIncomplete: (b.totalBytes == null),
        tailleAuMoins: !!b.appBytesPartiel,
        /* ⚠ LA VERSION DE L'APPLICATION VOYAGE AVEC LA SAUVEGARDE (2026-09-08),
           sur sa demande. Elle est lue du `.meta.json` EN CLAIR — la liste ne
           déchiffre rien, donc sans ces trois champs la fenêtre ne pourrait pas
           dire quelle application accompagne quelle sauvegarde, c'est-à-dire
           exactement ce qu'il a demandé de voir.
           `appErreur` compte autant que le reste : une sauvegarde dont
           l'épinglage a échoué doit le DIRE. Se croire complète sans l'être
           serait pire que ne rien épingler. */
        appVersion: b.appVersion || '',
        appFichiers: (b.appFichiers == null ? null : b.appFichiers),
        appErreur: b.appErreur || '',
        quand: _fmtDate(b.createdAt),
        total: Object.values(c).reduce((a, v) => a + (+v || 0), 0),
        produits: c.products || 0, commandes: c.orders || 0, factures: c.invoices || 0,
      };
    });
    return list;
  };
const _sauvegardeDonnees = async () => {
    try {
      const liste = await _bkListe();
      return {
        ok: true, estSuper: _bkSuper(), peutEcrire: _bkSuper(),
        retentionMois: 12, sauvegardes: liste,
      };
    } catch (e) { return _bkNon('echec', String((e && e.message) || e)); }
  };
return { _sauvegardeDonnees };
})();
const Admin = (() => {
const renderSection = env.renderSection;
const ORDER_STATUS = { pending:'En attente', confirmed:'Confirmée', preparing:'En préparation', verification:'Vérification', shipped:'En livraison', delivered:'Livrée', cancelled:'Annulée' };
const STATUTS_A_TRAITER = ['confirmed', 'preparing', 'verification'];
const _hp = (perm) => {
    if (typeof Staff === 'undefined') return true;
    const s = Staff.getCurrentStaff();
    return !s || Staff.hasPermission(s, perm);
  };
const _pref = (key, def, legacyKey) => {
    if (typeof Staff !== 'undefined' && Staff.getPref) {
      let v = Staff.getPref(key, undefined);
      if (v === undefined && legacyKey) {
        try {
          const raw = localStorage.getItem(legacyKey);
          if (raw !== null) {
            v = (raw === '1') ? true : (raw === '0') ? false : (function () { try { return JSON.parse(raw); } catch { return raw; } })();
            if (Staff.setPref) Staff.setPref(key, v);   // migre vers le profil (Turso)
            try { localStorage.removeItem(legacyKey); } catch {}
            return v;
          }
        } catch {}
      }
      return v === undefined ? def : v;
    }
    return def;
  };
const _DOCKABLES = { dashboard: 'tableau', inventory: 'inventaire', orders: 'commandes', products: 'produits',
    customers: 'clients', collections: 'collections', suppliers: 'fournisseurs', 'returns-mgmt': 'retours',
    'barcode-print': 'codesbarres', reviews: 'avis',
    'support-mgmt': 'messagerie',
    archives: 'archives',
    payments: 'paiements',
    giftcards: 'cartescadeaux',
    coupons: 'coupons',
    promotions: 'promotions',
    chat: 'chat',
    sociaux: 'sociaux',
    // Les six derniers ecrans web portes en natif (#30, 3.8.0 puis 3.12.0).
    blacklist: 'listenoire',
    'my-profile': 'profil',
    liquidation: 'liquidation',
    'catalog-io': 'catalogio',
    'inv-meta': 'invmeta',
    newsletter: 'newsletter',
    analytics: 'publicite',
    // Configuration des reseaux sociaux en fenetre native (#10, 3.7.0).
    'config-sociaux': 'sociaux-config',
    // Configuration du chat en fenetre native (#31, 3.9.0). La fenetre `chat`
    // ne porte que les OPERATIONS : ses reglages n'avaient plus d'ecran.
    'config-chat': 'chat-config',
    loyalty: 'fidelisation',
    recommendations: 'recommandations',
    'search-misses': 'recherches',
    // Transferts de stock (4.9.0) — ancrable depuis 4.11.0, sur sa demande.
    // Sa section hôte n'existe que pour l'ancrage (voir `case 'transferts'`).
    // Rapports et budget (#116) — née native, section hôte seule.
    'compta-rapports': 'compta',
    // Livre en partie double (#128, phase 2) — meme cas : nee native, section hote seule.
    // ⚠ LA VALEUR EST LA CLE DE LA FENETRE, PAS CELLE DU DROIT. Recopiee de la
    // ligne du dessus, elle disait 'compta' : l entree de menu 'livre' ne menait
    // alors NULLE PART, et c est le verificateur qui l a dit — pas l ecran, qui
    // se serait contente de ne rien ouvrir au clic.
    'compta-livre': 'livre',
    transferts: 'transferts',
    // Bons de commande fournisseurs (2026-10-27) — née native, section hôte seule (voir `case 'bons-commande'`).
    'bons-commande': 'bons-commande',
    // La cabine d'essayage (2026-10-30) — même cas : née native, section hôte seule.
    'cabine-essayage': 'config-cabine',
    // Images des produits (4.13.0) — même cas : née native, section hôte seule.
    'images-produits': 'images',
    abonnes: 'abonnes',
    journal: 'journal',
    campagnes: 'campagnes',
    statistiques: 'statistiques',
    /* ⚠⚠ `mkt-stats` MÈNE À LA MÊME FENÊTRE, ET C'EST UNE CORRECTION, PAS UN
       CONFORT (2026-08-19). Il y avait DEUX entrées « Statistiques » : celle du
       MENU (`app: 'statistiques'`, 2.2.0) ouvrait la fenêtre native, celle de la
       BARRE LATÉRALE (`ni('mkt-stats'…)`) dessinait l'écran WEB — et rien ne le
       signalait. C'est mot pour mot le défaut des deux entrées « Imprimantes »,
       qui a coûté des heures : même nom, deux écrans, et l'on croit la fenêtre
       cassée alors qu'on ne l'ouvre jamais.
       La fenêtre `statistiques` porte les DEUX onglets de cet écran (Google
       Analytics et Téléphonie) ; le troisième, « Recherche invalide », a sa
       propre fenêtre — `search-misses` → `recherches`, juste au-dessus. */
    'mkt-stats': 'statistiques',
    photos: 'photos',
    promo: 'promo',
    depenses: 'depenses',
    // Registre des déplacements et des véhicules (2026-10-02) — même droit que les dépenses.
    vehicules: 'vehicules',
    // Rappels (2026-10-02).
    rappels: 'rappels',
    // Objectifs et défis de vente (2026-11-20).
    objectifs: 'objectifs',
    // Employés : horaires, pointage, commissions, paie (2026-11-22).
    employes: 'employes',
    // Relance des clients endormis (2026-11-20).
    relance: 'relance',
    // Fermeture de caisse (2026-11-21).
    fermeture: 'fermeture',
    // Trésorerie des 90 jours (2026-11-22).
    tresorerie: 'tresorerie',
    // Prévision des ventes de la saison (2026-11-22).
    prevision: 'prevision',
    // Démarque intelligente (2026-11-22, grand chantier).
    demarque: 'demarque',
    // L'assistante d'exploitation (2026-11-22, grand chantier).
    assistante: 'assistante',
    // La santé des données (2026-11-22) : le contrôle de nuit stock / ventes / pièces comptables.
    fiabilite: 'fiabilite',
    // Le calendrier (2026-11-18, relooking).
    calendrier: 'calendrier',
    // La boîte de style (2026-11-23, lot 3) : composer, valider, prélever.
    boite: 'boite',
    // La page Réglages de la maquette (2026-11-18) : le menu Configuration mis en page (fenêtre native).
    reglages: 'reglages',
    // Atelier de création (2026-10-16) — droit des produits.
    atelier: 'atelier',
    // Analyses de fibres → étiquettes thermocollantes (2026-10-25) — droit des produits.
    fibres: 'fibres',
    refunds: 'remboursements',
    impot: 'impot',
    liens: 'liens',
    'lien-comptable': 'comptable',
    'fal-suivi': 'fal-suivi',
    bankrec: 'bankrec',
    // Factures n'a pas d'entrée de barre latérale : sa section hôte n'existe
    // que pour l'ancrage (le menu Comptabilité → Factures y mène) ; en repli
    // web, la route dessine l'écran Facturation complet.
    factures: 'factures',
    // ⚠ `billing` (menu « Facturation ») pointe vers LE MÊME écran natif que
    // `factures` (depuis 1.61.0 la fenêtre `factures` porte tout le tableau de
    // bord : les six tuiles, l'encaissement, l'état de compte). Sans cette ligne
    // `billing` n'était PAS ancrable — le menu « Facturation » tombait sur le web
    // (signalé le 2026-08-14, « zéro natif »). Il ancre maintenant la fenêtre
    // `factures`, comme « Factures ».
    billing: 'factures',
    /* Onglets de Configuration portés en fenêtre native (palier 5). Comme
       « factures », ce sont des sections HÔTES sans entrée de barre latérale :
       elles n'existent que pour porter l'ancrage. ⚠ SANS CETTE LIGNE la fenêtre
       s'ouvre bien mais NE S'ANCRE PAS — elle naît toujours détachée, et le
       bouton « ⚓ Ancrer » n'a nulle part où se poser (relevé le 2026-08-10 sur
       « Thème et apparence »). Repli web : le même onglet de Configuration. */
    'config-heures': 'config-heures',
    'config-footer': 'config-footer',
    'config-apparence': 'config-apparence',
    'config-marque': 'config-marque',
    'config-icones': 'config-icones',
    'config-taxes': 'config-taxes',
    /* (2026-11-21, sa capture : « Compte de paiement ne marche pas ») Ces deux écrans sont nés natifs et la coquille les
       ouvre comme ANCRABLES (dock:naviguer) : sans section hôte ici, `_sectionDeCle` ne trouvait rien et le clic de
       menu n'ouvrait RIEN, sans message. */
    'compte-paiement': 'compte-paiement',
    'config-conformite': 'config-conformite',
    'config-paiements': 'config-paiements',
    'config-cles': 'config-cles',
    'config-livraison': 'config-livraison',
    'config-retours': 'config-retours',
    'config-navigation': 'config-navigation',
    'config-carriers': 'config-carriers',
    'config-automations': 'config-automations',
    'config-telephonie': 'config-telephonie',
    'config-models': 'config-models',
    'config-gabarits': 'config-gabarits',
    'config-logotheque': 'config-logotheque',
    'config-analytics': 'config-analytics',
    // Réglages des modules, déplacés dans Configuration (2026-11-22).
    'config-infolettre': 'config-infolettre',
    'config-fidelite': 'config-fidelite',
    'config-relance': 'config-relance',
    'config-secondevie': 'config-secondevie',
    'config-tresorerie': 'config-tresorerie',
    'config-boite': 'config-boite',
    'images-boutique': 'images-boutique',
    'occasions': 'occasions',
    'grandes-occasions': 'grandes-occasions',
    'config-turso': 'config-turso',
    'config-homepage': 'config-homepage',
    'config-launch': 'config-launch',
    pages: 'pages',
    // Sécurité → « Accès Utilisateurs » en fenêtre native (#6 Lot A). Section
    // `staff` ; le cle de fenêtre est `securite`. La fenêtre native porte tout
    // (création/édition/MFA/invitation/suppression, vérifié 2026-08-14).
    // #10 lot 3 : repli web = _replNatif (renderStaffAdmin reste, code mort).
    staff: 'securite',
    // Sécurité → « Réglages de sécurité » en fenêtre native (#29, sortis
    // d'Accès utilisateurs le 2026-08-14). #10 lot 3 : repli web = _replNatif.
    'security-policy': 'reglages-securite',
    // Sécurité → « Journaux » en fenêtre native (#7 Lot 7a). #10 lot 3 :
    // repli web = _replNatif (renderJournaux reste dans staff.js, code mort).
    journaux: 'journaux',
    // Sécurité → « Incidents de sécurité » en fenêtre native (#26). Registre
    // Loi 25. #10 lot 3 : repli web = _replNatif (renderSecurityIncidents retiré).
    'security-incidents': 'incidents',
    // Sécurité → « Sauvegarde » en fenêtre native (#27). #10 lot 3 : repli web
    // = _replNatif (Backups.renderAdmin reste dans backup.js, code mort).
    sauvegarde: 'sauvegarde',
    // Sécurité → « Gardien » ANCRABLE depuis 7.9.0 (2026-10-09, sa demande :
    // « que la fenêtre soit ancrée »). Née native : section hôte seule.
    gardien: 'gardien',
    // Sécurité → « NIP » (2026-10-19, sa demande) : TOUS les NIP au même endroit, administrateur général seul.
    // Née native, section hôte seule (comme le Gardien) ; le cœur et le serveur refusent tout autre rôle.
    nips: 'nips',
    entreprise: 'entreprise',   // (2026-11-18) Configuration › Mon entreprise — née native (impot.js, mode « entreprise »)
    // #37 : apps de terrain ANCRABLES par défaut (avant : fenêtres autonomes,
    // « toujours pas ancré »). shipping → fenêtre `expeditions`, pos → `caisse`,
    // et `ramassages` a sa propre section hôte (repli _replNatif) car il n'existe
    // qu'en modale côté web.
    shipping: 'expeditions',
    pos: 'caisse',
    ramassages: 'ramassages',
    studio: 'studio' };
const _DOCK_MIN = { gardien: '7.9.0', nips: '7.62.0', entreprise: '8.54.0', dashboard: '1.51.0', inventory: '1.51.0', orders: '1.52.0', products: '1.53.0',
    customers: '1.54.0', collections: '1.54.0', suppliers: '1.54.0', 'returns-mgmt': '1.54.0',
    'barcode-print': '1.55.0', reviews: '1.58.0', factures: '1.55.0', billing: '1.61.0', 'support-mgmt': '1.59.0',
    archives: '1.60.0', payments: '1.62.0', giftcards: '1.63.0', coupons: '1.64.0', promotions: '1.68.0', chat: '1.69.0', sociaux: '1.70.0', loyalty: '1.71.0', recommendations: '1.72.0', 'search-misses': '1.73.0', abonnes: '1.74.0', journal: '1.75.0', campagnes: '2.1.0', statistiques: '2.2.0', 'mkt-stats': '2.2.0', photos: '2.3.0', promo: '2.4.0', depenses: '2.5.0', refunds: '2.7.0', impot: '2.8.0', liens: '2.10.0', bankrec: '2.11.0', 'fal-suivi': '2.13.1', 'lien-comptable': '2.25.0', 'config-cles': '2.34.0', studio: '2.35.0', 'config-livraison': '2.37.0', 'config-carriers': '2.39.0', 'config-automations': '2.40.0', 'config-retours': '2.44.0', 'config-navigation': '2.45.0', 'config-telephonie': '2.51.0', 'config-models': '2.52.0', 'config-gabarits': '2.52.0', 'config-logotheque': '2.52.0', 'config-analytics': '2.55.0', 'config-turso': '2.56.0', 'config-homepage': '2.58.0', 'config-launch': '2.60.0', pages: '2.61.0', staff: '2.65.0', journaux: '2.68.0', 'security-incidents': '2.75.0', sauvegarde: '2.76.0', 'security-policy': '3.2.0', 'config-sociaux': '3.7.0', blacklist: '3.8.0', 'my-profile': '3.8.0', 'config-chat': '3.9.0', liquidation: '3.12.0', 'catalog-io': '3.13.0', 'inv-meta': '3.14.0', newsletter: '3.15.0', analytics: '3.16.0', shipping: '3.23.0', pos: '3.23.0', ramassages: '3.23.0', transferts: '4.11.0', 'images-produits': '4.13.0', 'bons-commande': '8.10.0', 'cabine-essayage': '8.17.0' };
const _dockPossible = (section) => {
    if (!_DOCKABLES[section]) return false;
    const d = window.sandrizaDesktop || {};
    const v = String(d.version || '0').split('.').map((n) => parseInt(n, 10) || 0);
    const m = String(_DOCK_MIN[section] || '0').split('.').map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(v.length, m.length); i++) {
      if ((v[i] || 0) !== (m[i] || 0)) return (v[i] || 0) > (m[i] || 0);
    }
    return true;
  };
const _dockEtat = (cle) => {
    const m = _pref('dock_etats', {}) || {};
    return m[cle] === 'detache' ? 'detache' : 'ancre';
  };
const DASH_TILES = [['products','👗','Produits actifs'],['orders','📦','Commandes'],['customers','👥','Clients actifs'],['revenue','💰','Revenus (payés)'],['messagerie','💬','Messagerie'],['returns_new','↩','Nouveaux retours'],['returns_expiring','⏳','Retours sur le point d\'expirer']];
const _getDashTilesCfg = () => { try { return { ...Object.fromEntries(DASH_TILES.map(([k])=>[k,true])), ...(_pref('dash_tiles_cfg', null, 'elg_dash_tiles_cfg') || {}) }; } catch { return Object.fromEntries(DASH_TILES.map(([k])=>[k,true])); } };
const _dashGetYears = () => {
    const ys = new Set(DB.getOrders().map(o => new Date(o.createdAt).getFullYear()));
    ys.add(new Date().getFullYear());
    return [...ys].sort((a,b)=>b-a);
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
const _tableauDonnees = (annee, periode) => {
    const an = (annee === 'all' || annee == null || annee === '') ? 'all' : parseInt(annee, 10);
    const products = DB.getProducts().filter(p => p.active);
    const allOrders = DB.getOrders();
    const allInvoices = DB.getInvoices();
    // Commandes et revenus respectent l'année choisie (ou le cumul total) —
    // inventaire et comptes clients restent des états actuels.
    const orders = an === 'all' ? allOrders : allOrders.filter(o => new Date(o.createdAt).getFullYear() === an);
    const invoicesInPeriod = an === 'all' ? allInvoices : allInvoices.filter(i => new Date(i.issuedAt).getFullYear() === an);
    const allCust = DB.getUsers().filter(u => u.role === 'customer' && !u.deleted);
    const paid = invoicesInPeriod.filter(i => i.status === 'paid' || i.status === 'demo');
    const brut = paid.reduce((sum, i) => sum + i.total, 0);
    const allRefunds = DB.getRefunds();
    const refundsInPeriod = an === 'all' ? allRefunds : allRefunds.filter(rf => new Date(rf.createdAt).getFullYear() === an);
    const rembourse = refundsInPeriod.reduce((sum, rf) => sum + (rf.total || 0), 0);
    let retNouveaux = 0, supAttente = 0, retExpirent = 0;
    try { retNouveaux = JSON.parse(localStorage.getItem('elg_return_requests') || '[]').filter(r => ['pending', 'awaiting_photo'].includes(r.status)).length; } catch {}
    try { supAttente = JSON.parse(localStorage.getItem('elg_support_tickets') || '[]').filter(t => t.status === 'pending').length; } catch {}
    try { retExpirent = JSON.parse(localStorage.getItem('elg_return_requests') || '[]').filter(_isReturnExpiringSoon).length; } catch {}
    // Le taux de change ne se dit QUE s'il y a un problème (pas de bruit).
    let taux = null;
    try {
      if (typeof Currency !== 'undefined' && Currency.getRateInfo) {
        const t = Currency.getRateInfo();
        if (t.secours) taux = { genre: 'secours', rate: t.rate };
        else if (t.ageHeures !== null && t.ageHeures >= 24) taux = { genre: 'vieux', rate: t.rate, ageHeures: Math.floor(t.ageHeures), quand: t.quand };
      }
    } catch {}
    /* ⚠ QUINZE → VINGT-CINQ (2026-09-24). Sa capture : les deux tables du
       tableau de bord laissaient 486 px de vide sous elles sur son écran
       (mesuré à 1960 × 1190, sa taille). Elles s'étirent désormais jusqu'en bas,
       et sa décision est « autant de lignes que ça rentre » — or une carte
       étirée fait ~714 px utiles, soit une VINGTAINE de lignes. En envoyer 15
       aurait laissé la carte courte sur un grand écran : on aurait déplacé le
       vide sans le supprimer.
       ⚠ Ces deux listes ne servent QUE le tableau de bord (vérifié : leurs
       seuls lecteurs sont `recentesCommandes` et `recentesFactures`, 50 lignes
       plus bas), et ce sont des lignes courtes — quatre champs chacune. */
    const _ordRec = allOrders.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 25);
    const _invRec = allInvoices.slice().sort((a, b) => new Date(b.issuedAt) - new Date(a.issuedAt)).slice(0, 25);
    /* ── CE QU'IL RESTE À FAIRE (#25) ───────────────────────────────────────
       ⚠ CES CHIFFRES NE SUIVENT PAS LE FILTRE D'ANNÉE, ET C'EST VOULU. Une
       commande à préparer se prépare aujourd'hui, quelle que soit l'année du
       filtre ; la masquer parce qu'on regarde 2025 en ferait une commande
       oubliée. Les totaux (revenus, commandes) restent annuels, eux.
       Les définitions sont celles qui existent DÉJÀ ailleurs — statuts « à
       traiter », avis en attente, ruptures — pour qu'aucun écran ne contredise
       l'autre. */
    const vivantes = allOrders.filter(o => !o.archived);
    const aTraiter = vivantes.filter(o => STATUTS_A_TRAITER.includes(o.status)).length;
    const enLivraison = vivantes.filter(o => o.status === 'shipped').length;
    // Une RUPTURE n'est pas un « stock bas » : c'est une vente déjà perdue.
    // lowStockVariants marque chaque variante d'un drapeau `rupture` (qty 0).
    const ruptures = products.reduce((s, pr) => s + DB.lowStockVariants(pr).filter(v => v.rupture).length, 0);
    let avisAttente = 0;
    try { avisAttente = JSON.parse(localStorage.getItem('elg_product_reviews') || '[]').filter(r => r && r.status === 'pending').length; } catch {}
    const maintenant = new Date();
    const enRetard = allInvoices.filter(i => i.status === 'unpaid' && i.dueDate && new Date(i.dueDate) < maintenant);
    let incOuverts = 0, incCai = 0;
    try {
      const inc = _pincGet();
      incOuverts = inc.filter(x => (x.status || 'ouvert') !== 'clos').length;
      incCai = inc.filter(x => x.caiNotified === 'prevu').length;
    } catch {}
    return {
      aFaire: {
        aTraiter, enLivraison, ruptures, avis: avisAttente,
        facturesRetard: enRetard.length,
        facturesRetardMontant: enRetard.reduce((s, i) => s + (Number(i.total) || 0), 0),
        incidentsOuverts: incOuverts, incidentsCai: incCai,
      },
      annee: an,
      annees: _dashGetYears(),
      tuiles: {
        produits: {
          actifs: products.length,
          // Des VARIANTES à réapprovisionner (pas des produits) : c'est ce
          // chiffre qu'on commande — trois lignes de bon, pas une.
          variantesReappro: products.reduce((sum, pr) => sum + DB.lowStockVariants(pr).length, 0),
          produitsBas: products.filter(pr => DB.hasLowStock(pr)).length,
        },
        commandes: { total: orders.length, enAttente: orders.filter(o => o.status === 'pending').length },
        clients: { actifs: allCust.filter(u => u.active).length, inactifs: allCust.filter(u => !u.active).length },
        revenus: { brut, rembourse, net: brut - rembourse, factures: paid.length },
        messagerie: supAttente, retoursNouveaux: retNouveaux, retoursExpirent: retExpirent,
        clavardage: (typeof LiveChat !== 'undefined' && LiveChat.enAttenteReponse) ? LiveChat.enAttenteReponse() : 0,
      },
      // Le tableau de bord en direct (2026-10-12) : voir _tableauVivant.
      vivant: (() => { try { return _tableauVivant(periode); } catch (e) { return null; } })(),
      recentesCommandes: _ordRec.map(o => ({
        // ⚠ `oid` = l'ID de la commande (#38) : la fenêtre l'utilise pour poser
        // un cadenas quand cette commande est verrouillée (le verrou est keyé par
        // ID, pas par numéro). Rien de sensible n'y transite.
        oid: o.id || '',
        numero: o.orderNumber || '', date: o.createdAt || '',
        client: [o.shipping?.firstName, o.shipping?.lastName].filter(Boolean).join(' '),
        total: Number(o.total) || 0, statut: o.status || '',
        statutLibelle: ORDER_STATUS[o.status] || o.status || '',
        // La commande prioritaire se signale dans le tableau de bord (2026-10-12, sa demande).
        prioritaire: !!o.priorityShipping,
      })),
      recentesFactures: _invRec.map(i => {
        const st = (i.status === 'unpaid' && new Date(i.dueDate) < new Date()) ? 'overdue' : i.status;
        // `oid` = l'ID de la COMMANDE liée : une facture se verrouille via sa
        // commande (le détail de commande tient le verrou 'orders').
        // `fid` = l'ID de la FACTURE : un clic sur la ligne l'ouvre (factures:ouvrir).
        return { oid: i.orderId || '', fid: i.id || '', numero: i.invoiceNumber || '', date: i.issuedAt || '',
          client: i.customerName || '', total: Number(i.total) || 0, statut: st,
          statutLibelle: { unpaid: 'Non payée', paid: 'Payée', overdue: 'En retard', cancelled: 'Annulée', demo: 'Payée' }[st] || st };
      }),
      taux,
    };
  };
const _tableauVerrousCoeur = async () => {
    const r = await _verrousCoeur(['orders']);
    return { ok: true, orders: (r.portees && r.portees.orders) || {} };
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
const _vignetteUrl = (p) => { const u = String((p && p.image) || ''); return (/^https:\/\//i.test(u) && u.length < 2048) ? u : ''; };
const _lockMyId   = () => { try { return Staff.getSession()?.id || ''; } catch { return ''; } };
const _lockWho = (h) => {
    if (!h) return 'un collègue';
    try {
      const s = Staff.getStaffById && Staff.getStaffById(h.staffId);
      if (s) return ((s.firstName || '') + ' ' + (s.lastName || '')).trim() || s.email || 'un collègue';
    } catch {}
    return h.staffName || 'un collègue';
  };
const _lockSince = (h) => {
    if (!h || !h.since) return '';
    const ms = Date.now() - new Date(h.since).getTime();
    if (!isFinite(ms) || ms < 0) return '';
    const min = Math.floor(ms / 60000);
    return min < 1 ? 'à l\'instant' : (min === 1 ? 'depuis 1 min' : 'depuis ' + min + ' min');
  };
const _PINC_KEY = 'elg_privacy_incidents';
const _pincGet = () => { try { const a = JSON.parse(localStorage.getItem(_PINC_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
const _navVerdict = (v) => v && v.ok ? null : (v && v.stale ? { ok:false, motif:'perime', detail:'Modifié ailleurs entre-temps : rien n’a été écrit. La version de l’autre poste est maintenant la référence — enregistrez de nouveau pour la remplacer.' } : { ok:false, motif:'nuage', detail:String((v && v.error) || '') });
const _politiquesDefauts = () => {
    let d={title:'Politique de retour et de remboursement',subtitle:'Votre satisfaction est notre priorité',content:"<p>Chez <strong>SANDRIZA</strong>, votre satisfaction est notre priorité. Si un article ne répond pas à vos attentes, nous vous offrons une politique de retour simple et transparente.</p><div class='rt-lead'>🗓 <span class='rt-badge'>{{JOURS_RETOUR}} jours</span> pour changer d'avis, à compter de la réception de votre commande</div><div class='rt-grid'><div class='rt-card'><h4>Retours effectués dans les {{JOURS_RETOUR_MI}} premiers jours</h4><p>Les articles admissibles peuvent être retournés pour :</p><ul><li>un remboursement selon le mode de paiement initial, ou</li><li>un crédit boutique correspondant à la valeur de l'article retourné, au choix du client.</li></ul></div><div class='rt-card rt-card-alt'><h4>Retours effectués du {{JOURS_RETOUR_FIN}}e au {{JOURS_RETOUR}}e jour</h4><p>Les articles admissibles peuvent être retournés contre un <strong>crédit boutique uniquement</strong>.</p></div></div><p>Passé ce délai, aucune demande de retour, d'échange ou de remboursement n'est acceptée.</p>{{POLITIQUE_REMBOURSEMENT}}<h3>Conditions d'admissibilité</h3><p>Pour être accepté, l'article doit :</p><ul><li>être neuf, non porté, non lavé et non utilisé;</li><li>être retourné avec toutes ses étiquettes d'origine;</li><li>être exempt de taches, d'odeurs, de poils d'animaux, de fumée ou de tout autre signe d'utilisation;</li><li>être accompagné de la preuve d'achat.</li></ul><p>Nous nous réservons le droit de refuser tout retour ne respectant pas ces conditions.</p><h3>Articles non retournables</h3><p>Les articles suivants ne peuvent être retournés :</p><ul><li>articles en liquidation ou en vente finale;</li><li>cartes-cadeaux;</li><li>sous-vêtements;</li><li>maillots de bain dont la protection hygiénique a été retirée;</li><li>boucles d'oreilles et autres articles vendus comme non retournables pour des raisons d'hygiène.</li></ul><div class='rt-callout rt-callout-info'><h4>📦 Articles défectueux ou erreur de commande</h4><p>Si vous recevez un article défectueux, endommagé ou différent de celui commandé, soumettez une demande de retour (voir la marche à suivre ci-dessous) dans un délai de <strong>7 jours</strong> suivant la réception, en joignant des photos du problème. Selon votre préférence et sous réserve de disponibilité, nous procédons à :</p><ul><li>un remplacement;</li><li>un remboursement complet;</li><li>ou un crédit boutique.</li></ul></div><h3>Frais de retour</h3><p>Si le retour est dû à un changement d'avis, une erreur de taille ou toute autre raison ne résultant pas d'une erreur de notre part, les frais d'expédition de retour sont à la charge du client.</p><p>Si le retour est dû à une erreur de notre part (article défectueux, mauvais article expédié ou erreur de préparation de commande), les frais d'expédition de retour sont entièrement pris en charge par <strong>SANDRIZA</strong>.</p><p>Les frais de traitement prioritaire ne sont quant à eux jamais remboursables dans le cadre d'un retour, sans exception.</p><h3>Articles achetés en promotion 2 pour 1</h3><p>Un article acheté dans le cadre d'une promotion 2 pour 1 et retourné seul est admissible à un remboursement correspondant à <strong>50 % du prix de l'article retourné</strong>. Si les deux articles concernés par le même lot 2 pour 1 sont retournés ensemble dans la même demande, le remboursement plein s'applique aux deux.</p><h3>Remboursements</h3><p>Une fois votre retour reçu et inspecté, vous serez informé de son approbation ou de son refus. Si le retour est approuvé, le remboursement — selon le mode déterminé ci-dessus (remboursement original ou crédit boutique), incluant les taxes applicables payées par le client — est traité dans un délai de <strong>5 à 7 jours ouvrables</strong> pour un remboursement au moyen de paiement original, et de <strong>1 à 2 jours ouvrables</strong> pour un crédit boutique. Le délai d'apparition des fonds sur votre relevé dépend ensuite de votre institution financière.</p><p>Le crédit boutique émis lors d'un retour est lié à votre compte, <strong>n'expire jamais</strong> et peut être utilisé sur plusieurs commandes jusqu'à épuisement du solde. Vous le retrouvez en tout temps dans votre compte, section « Crédit boutique ».</p><h3>Échanges</h3><p>Vous souhaitez une autre taille ou une autre couleur ? Initiez une demande de retour (voir la marche à suivre ci-dessous) — vous serez remboursé ou recevrez un crédit boutique selon la fenêtre applicable, pour ensuite commander la bonne taille ou couleur. Les échanges directs sont aussi possibles selon la disponibilité de l'inventaire — {{CONTACT}} pour en discuter.</p><h3>Comment effectuer un retour</h3><ol><li>Connectez-vous à votre compte (ou créez-en un avec la même adresse courriel que votre commande — votre historique d'achat s'y rattachera automatiquement) et accédez à <strong>Mes commandes</strong>.</li><li>Cliquez sur <strong>Retour</strong> pour la commande concernée, sélectionnez les articles et le motif, puis joignez une photo si applicable.</li><li>Attendez la confirmation et les instructions de retour par courriel.</li><li>Emballez soigneusement les articles avec leurs étiquettes d'origine et expédiez le colis à l'adresse fournie.</li><li>Dès réception et inspection du colis, nous procéderons au traitement de votre demande.</li></ol><p style='font-size:0.85rem;color:#776654'>Les présentes conditions de retour ne limitent en aucun cas les droits dont bénéficient les consommateurs en vertu de la Loi sur la protection du consommateur et du Code civil du Québec, notamment en ce qui concerne les garanties légales applicables aux biens vendus.</p>"};
    try{d=Object.assign({},d,JSON.parse(localStorage.getItem('elg_page_returns')||'{}'));}catch{}
    const shipCfg = DB.getShippingConfig();
    let d2={title:'Expédition & Livraison',subtitle:'Ce que vous devez savoir sur la livraison de vos commandes',content:'<h3>Frais d\'expédition</h3><p>Les frais de livraison sont <strong>calculés automatiquement à la caisse</strong>, dès que votre adresse est saisie, selon le poids de vos articles et votre destination. Nous comparons les tarifs de nos transporteurs en service régulier et appliquons <strong>automatiquement le meilleur prix</strong> : vous n’avez aucun choix à faire, le montant s’affiche avant le paiement.</p>'+DB.texteLivraisonGratuite(false,true)+'<h3>Délais de livraison</h3><p>Les commandes sont généralement expédiées dans un délai de 1 à 3 jours ouvrables. En service régulier, le transport prend habituellement de 5 à 7 jours ouvrables.</p><h3>Réservation de votre panier</h3><p>Les articles ajoutés à votre panier vous sont réservés pendant 10 minutes. Passé ce délai, votre panier est conservé, mais la disponibilité de chaque article est vérifiée de nouveau au moment de passer la commande.</p><h3>Livraison internationale</h3><p>'+(shipCfg.international?'Nous livrons à l\'international. Les frais de livraison sont calculés à la caisse selon la destination; des droits ou taxes d\'importation peuvent être exigés à la livraison par le pays de destination.':'Nous livrons actuellement au Canada seulement.')+'</p>'};
    try{d2=Object.assign({},d2,JSON.parse(localStorage.getItem('elg_page_shipping')||'{}'));}catch{}
    let d3={title:'Conditions d\'utilisation des codes promotionnels',subtitle:'Codes promo, coupons et cartes-cadeaux : comment ça fonctionne',content:"<p>Les présentes conditions encadrent l'utilisation des codes promotionnels (codes promo, coupons), des cartes-cadeaux et du crédit boutique sur la boutique <strong>{{MARQUE}}</strong>.</p><h3>Un seul code promo par commande</h3><p>Un seul code promotionnel peut être appliqué par commande. Une carte-cadeau et/ou un crédit boutique peuvent toutefois être utilisés <strong>en parallèle</strong> d'un code promo.</p><h3>Non-cumulabilité avec les soldes et promotions</h3><p>Sauf indication contraire, un code promotionnel <strong>ne peut pas être combiné</strong> avec une promotion en cours ni avec des articles déjà en solde, en liquidation ou en vente finale. Ceci vise tous les types d'offres, y compris les rabais en pourcentage ou en dollars, les offres « 2 pour 1 » et les rabais par palier de quantité. Si votre panier contient un tel article, le code est <strong>refusé</strong> avec un message indiquant que les conditions ne sont pas respectées. Certains codes peuvent être expressément autorisés à s'appliquer malgré une promotion ou un solde.</p><h3>Cartes-cadeaux et crédit boutique</h3><p>Les <strong>cartes-cadeaux</strong> et le <strong>crédit boutique</strong> ne sont jamais soumis à cette restriction et peuvent être combinés à un code promotionnel.</p><h3>Sous-total minimum</h3><p>Certains codes exigent un <strong>sous-total minimum</strong> (avant taxes et livraison) pour être valides.</p><h3>Limites d'utilisation</h3><p>Un code peut comporter une <strong>limite d'utilisation</strong> globale et/ou être limité à <strong>une seule utilisation par client</strong>.</p><h3>Période de validité</h3><p>Chaque code peut avoir une date de début et de fin; en dehors de cette période, il est inactif.</p><p style='font-size:0.85rem;color:#776654'>{{MARQUE}} se réserve le droit de modifier ou de retirer un code en tout temps.</p>"};
    try{d3=Object.assign({},d3,JSON.parse(localStorage.getItem('elg_page_promocodes')||'{}'));}catch{}
    return { returns:d, shipping:d2, promocodes:d3 };
  };
const _vedetteColumn = (nav) => {
    const vet = nav.find(it => it.id === 'vetements' && it.mega);
    if (!vet) return null;
    return (vet.columns||[]).find(c => c.title === 'En vedette') || null;
  };
const _resolveVars = (html) => {
    const brand  = localStorage.getItem('elg_brand_name') || 'SANDRIZA';
    const email  = (() => { try { return JSON.parse(localStorage.getItem('elg_cfg')||'{}').contactEmail || ''; } catch { return ''; } })();
    const baseUrl = window.location.origin + window.location.pathname;
    const vars = {
      '{{BOUTIQUE}}':  `<a href="${baseUrl}#shop">boutique</a>`,
      '{{FAQ}}':       `<a href="${baseUrl}#faq">FAQ</a>`,
      '{{CONTACT}}':   `<a href="${baseUrl}#contact">contact</a>`,
      '{{RETOURS}}':   `<a href="${baseUrl}#retours">retours</a>`,
      '{{TAILLES}}':   `<a href="${baseUrl}#tailles">guide des tailles</a>`,
      '{{MARQUE}}':    brand,
      '{{COURRIEL}}':  email ? `<a href="mailto:${email}">${email}</a>` : '(courriel non configuré)',
      '{{JOURS_RETOUR}}': String(DB.getReturnPolicyDays()),
    };
    let out = html;
    Object.entries(vars).forEach(([k, v]) => { out = out.split(k).join(v); });
    // Collections dynamiques {{COLLECTION:slug}}
    out = out.replace(/\{\{COLLECTION:([^}]+)\}\}/g, (_, slug) => {
      try {
        const cols = JSON.parse(localStorage.getItem('elg_collections')||'[]');
        const col  = cols.find(c => (c.slug||c.name) === slug);
        return col ? `<a href="${baseUrl}#shop?col=${encodeURIComponent(slug)}">${col.name}</a>` : `(collection "${slug}")`;
      } catch { return slug; }
    });
    /* ⚠⚠ CES JETONS VIENNENT D'UN AUTRE DÉPÔT, ET C'EST TOUT L'ENJEU. Ils étaient
       posés par `_insertVar`, l'éditeur de politiques de l'écran WEB, parti avec
       lui. Le producteur est maintenant la FENÊTRE NATIVE :
       `src/fenetres/pages.js` (dépôt coquille) écrit
       `<span class="re-var-token" data-var="…">`, et ce fichier-là porte déjà
       l'avertissement inverse — la classe doit être `re-var-token` EXACTEMENT,
       parce que c'est cette chaîne-ci qu'on cherche.
       Les deux moitiés du contrat vivent donc dans deux dépôts : changer la classe
       d'un côté ne casse RIEN de visible, les variables cessent simplement d'être
       résolues et la politique part sur la boutique avec `{{JOURS_RETOUR}}` en
       clair. Toucher l'un, c'est toucher l'autre. */
    out = out.replace(/<span[^>]*class="re-var-token"[^>]*data-var="([^"]*)"[^>]*>.*?<\/span>/g, (_, varCode) => {
      const found = vars[varCode];
      if (found) return found;
      const colMatch = varCode.match(/^\{\{COLLECTION:(.+)\}\}$/);
      if (colMatch) {
        try {
          const cols = JSON.parse(localStorage.getItem('elg_collections')||'[]');
          const col  = cols.find(c => (c.slug||c.name) === colMatch[1]);
          return col ? `<a href="${baseUrl}#shop?col=${encodeURIComponent(colMatch[1])}">${col.name}</a>` : varCode;
        } catch { return varCode; }
      }
      return varCode;
    });
    return out;
  };
const _getCustomPages = () => { try { const a = JSON.parse(localStorage.getItem('elg_custom_pages')||'[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
const _PROTECTED_PAGE_SLUGS = ['confidentialite', 'conditions'];
const _cpPubliee = p => !!p && (p.publie !== false || _PROTECTED_PAGE_SLUGS.includes(p.slug));
const _pgGet = (k, def) => { try { const v = JSON.parse(localStorage.getItem(k)||'null'); return v==null?def:v; } catch { return def; } };
const _pagesDonnees = () => {
    if (!_hp('pages')) return { ok:false, motif:'droit' };
    const faq = Object.assign({ title:'Foire aux questions', subtitle:'', items:[] }, _pgGet('elg_page_faq', {}));
    faq.items = (faq.items||[]).slice().sort((a,b)=>(a.order||0)-(b.order||0)).map(it=>({ id:it.id, q:it.q, a:it.a }));
    const contact = Object.assign({ title:'Contactez-nous', subtitle:'', email:'', phone:'', address:'', hours:'', intro:'' }, _pgGet('elg_page_contact', {}));
    const sizesPage = Object.assign({ title:'Guide des tailles', subtitle:'', intro:'' }, _pgGet('elg_page_sizes', {}));
    const sizeGuides = DB.getSizeGuides().map(g=>({ id:g.id, name:g.name, nameEN:g.nameEN||'', conversion:g.conversion!==false, headers:(g.headers||[]).slice(), rows:(g.rows||[]).map(r=>r.slice()) }));
    // Les systèmes de tailles proposables (shop.js, SZG_SYSTEMES) : la fenêtre n'en garde pas de copie.
    const sizeSystems = (window.SZG_SYSTEMES||[]).map(x=>({ k:x.k, fr:x.fr, en:x.en, court:x.court }));
    const nav = DB.getNavConfig();
    const vedCol = _vedetteColumn(nav);
    const footer = _pgGet('elg_builtin_pages_footer', {});
    const inbox = _pgGet('elg_contact_submissions', []);
    const customPages = _getCustomPages().map(p => ({ id:p.id, slug:p.slug, title:p.title, footerVisible:!!p.footerVisible, publie:_cpPubliee(p), protege:_PROTECTED_PAGE_SLUGS.includes(p.slug) }));
    return {
      ok:true,
      peutModifier: _hp('pages:edit'),
      peutAjouter: _hp('pages:add'),
      peutSupprimer: _hp('pages:delete'),
      faq: { title:contactPageTitleGuard(faq.title,'Foire aux questions'), subtitle:faq.subtitle||'', items:faq.items },
      contact, sizesPage, sizeGuides, sizeSystems,
      vedette: (vedCol?.items||[]).map(it=>({ label:it.label, href:it.href })),
      footer: { faq: footer.faq!==false, contact: footer.contact!==false, retours: footer.retours!==false, tailles: footer.tailles!==false },
      contactNouveaux: inbox.filter(s=>s.status==='new').length,
      contactTotal: inbox.length,
      customPages,
      // ── Étape 5b ────────────────────────────────────────────────────────────
      // Les trois politiques et la liste des variables insérables partent AVEC
      // les données : la fenêtre n'a pas de second aller-retour à faire pour
      // dessiner son éditeur, et les variables suivent le catalogue (les
      // collections actives en font partie).
      politiques: _politiquesDonnees(),
      variables: _politiqueVariables(),
    };
  };
function contactPageTitleGuard(v, def){ v=(v==null?'':String(v)).trim(); return v||def; }
const _pgVersion = async (cle, lsCle, val) => {
    const v = await TursoDB.cfgVersion(cle, lsCle, val);
    if (v && v.ok) return null;
    return v && v.stale ? { ok:false, motif:'perime', detail:'Modifié ailleurs entre-temps : rien n’a été écrit. La version de l’autre poste est maintenant la référence — enregistrez de nouveau pour la remplacer.' } : { ok:false, motif:'nuage', detail:String((v && v.error) || '') };
  };
const _pageFaqEcrireCoeur = async (d) => {
    if (!_hp('pages:edit')) return { ok:false, motif:'droit' };
    const prev = _pgGet('elg_page_faq', {});
    const out = Object.assign({}, prev);
    const title = String((d&&d.title)||'Foire aux questions').trim() || 'Foire aux questions';
    const sub = String((d&&d.subtitle)||'').trim();
    if (title !== prev.title)    delete out.titleEN;
    if (sub   !== prev.subtitle) delete out.subtitleEN;
    out.title = title; out.subtitle = sub;
    const prevById = {}; (prev.items||[]).forEach(it=>{ prevById[it.id]=it; });
    out.items = (Array.isArray(d&&d.items)?d.items:[]).map((it,i)=>{
      const q=String(it.q||'').trim(), a=String(it.a||'').trim();
      const old=prevById[it.id]||{};
      const merged={ id:it.id||('faq_'+Date.now()+'_'+i), q, a, order:i };
      if (old.qEN && old.q===q) merged.qEN=old.qEN;
      if (old.aEN && old.a===a) merged.aEN=old.aEN;
      return merged;
    }).filter(x=>x.q);
    const refusF = await _pgVersion('page_faq', 'elg_page_faq', out); if (refusF) return refusF;
    return { ok:true, faq:{ title:out.title, subtitle:out.subtitle, items:out.items.map(it=>({id:it.id,q:it.q,a:it.a})) } };
  };
const _POLITIQUES = {
    returns:    { cle:'elg_page_returns',    def:'Retours & Échanges' },
    shipping:   { cle:'elg_page_shipping',   def:'Expédition & Livraison' },
    promocodes: { cle:'elg_page_promocodes', def:"Conditions d'utilisation des codes promotionnels" },
  };
const _politiquesDonnees = () => {
    const P = _politiquesDefauts();
    const out = {};
    Object.keys(_POLITIQUES).forEach((k) => {
      const s = P[k] || {};
      out[k] = { title:String(s.title||''), subtitle:String(s.subtitle||''), content:String(s.content||'') };
    });
    return out;
  };
const _politiqueVariables = () => {
    let cols = [];
    try { cols = JSON.parse(localStorage.getItem('elg_collections')||'[]').filter(c=>c.active); } catch { cols = []; }
    return [
      { groupe:'Liens — Pages', vars:[
        { code:'{{BOUTIQUE}}', desc:'Lien vers la boutique' },
        { code:'{{FAQ}}', desc:'Page FAQ' },
        { code:'{{CONTACT}}', desc:'Page Contact' },
        { code:'{{RETOURS}}', desc:'Nos politiques (retours, expédition…)' },
        { code:'{{TAILLES}}', desc:'Guide des tailles' },
      ] },
      { groupe:'Infos boutique', vars:[
        { code:'{{MARQUE}}', desc:'Nom de la marque' },
        { code:'{{COURRIEL}}', desc:'Courriel de contact' },
        { code:'{{JOURS_RETOUR}}', desc:'Nombre de jours autorisés pour un retour' },
      ] },
    ].concat(cols.length ? [{ groupe:'Collections actives', vars:cols.map(c=>({
      code:'{{COLLECTION:'+(c.slug||c.name)+'}}', desc:'Lien vers « '+c.name+' »' })) }] : []);
  };
const _politiqueApercuCoeur = (html) => {
    if (!_hp('pages')) return { ok:false, motif:'droit' };
    try { return { ok:true, html:_resolveVars(String(html||'')) }; }
    catch (e) { return { ok:false, motif:'echec', detail:(e&&e.message)||String(e) }; }
  };
const _politiqueEcrireCoeur = async (section, d) => {
    const meta = _POLITIQUES[section];
    if (!meta) return { ok:false, motif:'introuvable' };
    if (!_hp('pages:edit')) return { ok:false, motif:'droit' };
    let content = String((d&&d.content)||'');
    try { content = await TursoDB.uploadInlineImages(content); }
    catch (e) { return { ok:false, motif:'echec', detail:'Dépôt des images impossible — rien n’a été enregistré.' }; }
    /* ⚠ BORNES (2026-10-16) : mêmes chiffres que les maxlength de la fenêtre — à changer DES DEUX CÔTÉS. */
    const out = {
      title: String((d&&d.title)||'').trim().slice(0, 120) || meta.def,
      subtitle: String((d&&d.subtitle)||'').trim().slice(0, 200),
      content,
    };
    // ⚠ Le titre ou le sous-titre change : sa traduction anglaise ne vaut plus
    // rien. On la retire pour que la chaîne de traduction la refasse, plutôt que
    // de laisser une page anglaise décrire l'ancienne politique.
    const prev = _pgGet(meta.cle, {});
    const garde = Object.assign({}, prev, out);
    if (out.title !== prev.title) delete garde.titleEN;
    if (out.subtitle !== prev.subtitle) delete garde.subtitleEN;
    if (out.content !== prev.content) delete garde.contentEN;
    const refusP = await _pgVersion(meta.cle.replace(/^elg_/, ''), meta.cle, garde); if (refusP) return refusP;
    return { ok:true, section, politique:out };
  };
const _pageContactEcrireCoeur = async (d) => {
    if (!_hp('pages:edit')) return { ok:false, motif:'droit' };
    const out = {
      title:String((d&&d.title)||'Contactez-nous').trim()||'Contactez-nous',
      subtitle:String((d&&d.subtitle)||'').trim(),
      email:String((d&&d.email)||'').trim(),
      phone:String((d&&d.phone)||'').trim(),
      address:String((d&&d.address)||'').trim(),
      hours:String((d&&d.hours)||'').trim(),
      intro:String((d&&d.intro)||'').trim(),
    };
    const refusC = await _pgVersion('page_contact', 'elg_page_contact', out); if (refusC) return refusC;
    return { ok:true };
  };
const _pageSizesEcrireCoeur = async (p) => {
    if (!_hp('pages:edit')) return { ok:false, motif:'droit' };
    const guides = (Array.isArray(p&&p.guides)?p.guides:[]).map((g,gi)=>({
      id:String(g.id||('sz'+Date.now()+'_'+gi)),
      name:String(g.name||'').trim(),
      nameEN:String(g.nameEN||'').trim(),
      // Conversion US / EU… de CE guide (2026-10-11) : seule la valeur « non » s'écrit.
      ...(g.conversion===false ? { conversion:false } : {}),
      headers:(g.headers||[]).map(h=>String(h||'').trim()),
      rows:(g.rows||[]).map(r=>(r||[]).map(c=>String(c||'').trim())).filter(r=>r.length),
    })).filter(g=>g.name);
    const refusG = await _pgVersion('size_guides', 'elg_size_guides', guides); if (refusG) return refusG;
    const page = {
      title:String(p&&p.page&&p.page.title||'Guide des tailles').trim()||'Guide des tailles',
      subtitle:String(p&&p.page&&p.page.subtitle||'').trim(),
      intro:String(p&&p.page&&p.page.intro||'').trim(),
    };
    /* LES RÉGLAGES DU GUIDE (2026-10-11, sa demande : « pouvoir n'afficher que US ou EU ») :
       les systèmes cochés (connus de shop.js seulement), l'unité par défaut, l'onglet « Comment
       mesurer » et le calculateur. Une fenêtre plus ancienne qui ne les envoie pas les GARDE. */
    const avant = _pgGet('elg_page_sizes', {}) || {};
    const pg = (p && p.page) || {};
    const connus = new Set((window.SZG_SYSTEMES||[]).map(x=>x.k));
    if (Array.isArray(pg.systemes)) page.systemes = pg.systemes.map(String).filter(k=>connus.has(k));
    else if (Array.isArray(avant.systemes)) page.systemes = avant.systemes;
    const garde = (k, ok) => { if (k in pg) page[k] = ok(pg[k]); else if (k in avant) page[k] = avant[k]; };
    garde('uniteDefaut', v => v === 'po' ? 'po' : 'cm');
    garde('commentMesurer', v => v !== false);
    garde('calculateur', v => v !== false);
    ['titleEN','subtitleEN','introEN'].forEach(k => { if (avant[k] != null) page[k] = avant[k]; });
    const refusS = await _pgVersion('page_sizes', 'elg_page_sizes', page); if (refusS) return refusS;
    return { ok:true, sizeGuides:guides };
  };
const _pageVedetteAjouterCoeur = async (it) => {
    if (!_hp('pages:edit')) return { ok:false, motif:'droit' };
    const label=String((it&&it.label)||'').trim(), href=String((it&&it.href)||'').trim();
    if (!label||!href) return { ok:false, motif:'invalide' };
    const nav=DB.getNavConfig(); const col=_vedetteColumn(nav);
    if (!col) return { ok:false, motif:'introuvable' };
    col.items=col.items||[]; col.items.push({ label, href });
    const refusV = _navVerdict(await DB.saveNavConfigV(nav)); if (refusV) return refusV;
    return { ok:true, vedette: col.items.map(x=>({ label:x.label, href:x.href })) };
  };
const _pageVedetteRetirerCoeur = async (index) => {
    if (!_hp('pages:edit')) return { ok:false, motif:'droit' };
    const nav=DB.getNavConfig(); const col=_vedetteColumn(nav);
    if (!col) return { ok:false, motif:'introuvable' };
    const i=parseInt(index,10); if (i>=0 && i<(col.items||[]).length) col.items.splice(i,1);
    const refusV2 = _navVerdict(await DB.saveNavConfigV(nav)); if (refusV2) return refusV2;
    return { ok:true, vedette: (col.items||[]).map(x=>({ label:x.label, href:x.href })) };
  };
const _builtinFooterEcrireCoeur = async (key, val) => {
    if (!_hp('pages:edit')) return { ok:false, motif:'droit' };
    const cfg=Object.assign({}, _pgGet('elg_builtin_pages_footer', {})); cfg[String(key)]=!!val;
    const refusB = await _pgVersion('builtin_pages_footer', 'elg_builtin_pages_footer', cfg); if (refusB) return refusB;
    if (typeof App!=='undefined' && App.renderFooter) App.renderFooter();
    return { ok:true };
  };
const _cpEcrireServeur = async (page, attendu, supprimer) => {
    const r = await TursoDB.marketing('page_ecrire', { page, attendu: attendu || '', supprimer: !!supprimer });
    const liste = _getCustomPages();
    const i = liste.findIndex(x => x.id === page.id);
    if (r.ok) {
      if (supprimer) { if (i >= 0) liste.splice(i, 1); }
      else { const n = Object.assign({}, page, r.updatedAt ? { updatedAt: r.updatedAt } : {}); if (i >= 0) liste[i] = n; else liste.push(n); }
      TursoDB.setLocalOnly('elg_custom_pages', liste);
      return null;
    }
    if (r.status === 409) {
      if (r.error === 'page_supprimee') { if (i >= 0) liste.splice(i, 1); }
      else if (r.actuel) { if (i >= 0) liste[i] = r.actuel; else liste.push(r.actuel); }
      TursoDB.setLocalOnly('elg_custom_pages', liste);
      return { ok:false, motif:'perime', detail: r.error === 'page_supprimee' ? 'Cette page a été supprimée depuis un autre poste.' : 'Cette page a été modifiée depuis un autre poste : rien n’a été écrit. Enregistrez de nouveau pour remplacer sa version, ou fermez pour la garder.' };
    }
    return { ok:false, motif:'nuage', detail:String(r.error || '') };
  };
const _customPageFooterCoeur = async (id, val) => {
    if (!_hp('pages:edit')) return { ok:false, motif:'droit' };
    const pages=_getCustomPages(); const p=pages.find(x=>x.id===id); if(!p) return { ok:false, motif:'introuvable' };
    const refusCf = await _cpEcrireServeur(Object.assign({}, p, { footerVisible: !!val }), p.updatedAt || ''); if (refusCf) return refusCf;
    if (typeof App!=='undefined' && App.renderFooter) App.renderFooter();
    return { ok:true };
  };
const _customPageSupprimerCoeur = async (id) => {
    if (!_hp('pages:delete')) return { ok:false, motif:'droit' };
    const p=_getCustomPages().find(x=>x.id===id);
    if (!p) return { ok:true };
    if (_PROTECTED_PAGE_SLUGS.includes(p.slug)) return { ok:false, motif:'protege' };
    const refusCs = await _cpEcrireServeur(p, p.updatedAt || '', true); if (refusCs) return refusCs;
    if (typeof TursoDB!=='undefined' && TursoDB.deleteInlineImages) TursoDB.deleteInlineImages(p.content||'');
    if (typeof App!=='undefined' && App.renderFooter) App.renderFooter();
    return { ok:true };
  };
const _cpMetaListe = () => _getCustomPages().map(p => ({
    id:p.id, slug:p.slug, title:p.title, footerVisible:!!p.footerVisible,
    publie:_cpPubliee(p), protege:_PROTECTED_PAGE_SLUGS.includes(p.slug),
  }));
const _customPageDonnees = (id) => {
    if (!_hp('pages')) return { ok:false, motif:'droit' };
    const p = _getCustomPages().find(x=>x.id===id);
    if (!p) return { ok:false, motif:'introuvable' };
    return { ok:true, page:{
      id:p.id, slug:p.slug, title:p.title||'', subtitle:p.subtitle||'',
      footerLabel:p.footerLabel||p.title||'', footerVisible:!!p.footerVisible,
      publie:_cpPubliee(p), content:p.content||'', protege:_PROTECTED_PAGE_SLUGS.includes(p.slug),
    } };
  };
const _customPageEcrireCoeur = async (id, d) => {
    if (!_hp('pages:edit')) return { ok:false, motif:'droit' };
    d = d || {};
    const title = String(d.title||'').trim();
    let slug = String(d.slug||'').trim().toLowerCase().replace(/[^a-z0-9-]/g,'');
    const subtitle = String(d.subtitle||'').trim();
    const footerVisible = !!d.footerVisible;
    const footerLabel = String(d.footerLabel||'').trim() || title;
    const pages = _getCustomPages();

    if (id) {
      // ── MODIFICATION ──────────────────────────────────────────────────────
      const idx = pages.findIndex(x=>x.id===id);
      if (idx<0) return { ok:false, motif:'introuvable' };
      const prev = pages[idx];
      if (!slug) slug = prev.slug;
      if (slug!==prev.slug && pages.find(p=>p.slug===slug && p.id!==id)) return { ok:false, motif:'slug_pris' };
      let content = String(d.content||'');
      try { content = await TursoDB.uploadInlineImages(content); }
      catch (e) { return { ok:false, motif:'echec', detail:'Dépôt des images impossible — rien n’a été enregistré.' }; }
      const out = Object.assign({}, prev, {
        title: title || prev.title, slug, subtitle, footerLabel, content, footerVisible,
        updatedAt:new Date().toISOString(),
      });
      // `publie` non fourni (ancien appelant) : l'état précédent est conservé.
      out.publie = (typeof d.publie === 'boolean') ? d.publie : (prev.publie !== false);
      if (_PROTECTED_PAGE_SLUGS.includes(out.slug)) out.publie = true;
      if (out.title !== prev.title) delete out.titleEN;
      if (out.subtitle !== prev.subtitle) delete out.subtitleEN;
      if (out.content !== prev.content) delete out.contentEN;
      const refusCm = await _cpEcrireServeur(out, prev.updatedAt || ''); if (refusCm) return refusCm;
      if (typeof App!=='undefined' && App.renderFooter) App.renderFooter();
      return { ok:true, id:out.id, content, page:_customPageDonnees(out.id).page, customPages:_cpMetaListe() };
    }

    // ── CRÉATION ──────────────────────────────────────────────────────────────
    if (!title || !slug) return { ok:false, motif:'invalide' };
    if (pages.find(p=>p.slug===slug)) return { ok:false, motif:'slug_pris' };
    let content = String(d.content||'');
    try { content = await TursoDB.uploadInlineImages(content); }
    catch (e) { return { ok:false, motif:'echec', detail:'Dépôt des images impossible — rien n’a été enregistré.' }; }
    // Une page NEUVE naît BROUILLON, sauf demande expresse (`publie:true`).
    const publie = d.publie === true || _PROTECTED_PAGE_SLUGS.includes(slug);
    const np = { id:'cp_'+Date.now()+'_'+Math.random().toString(36).slice(2,6), slug, title, subtitle, content, footerVisible, footerLabel, publie, createdAt:new Date().toISOString() };
    const refusCn = await _cpEcrireServeur(np, ''); if (refusCn) return refusCn;
    if (typeof App!=='undefined' && App.renderFooter) App.renderFooter();
    return { ok:true, id:np.id, content, page:_customPageDonnees(np.id).page, customPages:_cpMetaListe() };
  };
const _contactMsgSupprimerCoeur = async (id) => {
    if (!_hp('pages:edit')) return { ok:false, motif:'droit' };
    const r = await TursoDB.marketing('contact_retirer', { ids: [String(id||'')] });
    if (!r.ok) return { ok:false, motif:'echec', detail:'Le serveur n’a pas retiré le message.' };
    TursoDB.setLocalOnly('elg_contact_submissions', _pgGet('elg_contact_submissions', []).filter(s=>s.id!==id));
    return { ok:true };
  };
const _contactInboxViderCoeur = async (ids) => {
    if (!_hp('pages:edit')) return { ok:false, motif:'droit' };
    const vus = Array.isArray(ids) && ids.length ? ids.map(String) : _pgGet('elg_contact_submissions', []).map(s=>s.id);
    if (!vus.length) return { ok:true, n:0 };
    const r = await TursoDB.marketing('contact_retirer', { ids: vus });
    if (!r.ok) return { ok:false, motif:'echec', detail:'Le serveur n’a rien retiré.' };
    TursoDB.setLocalOnly('elg_contact_submissions', _pgGet('elg_contact_submissions', []).filter(s=>vus.indexOf(s.id) < 0));
    return { ok:true, n:r.n||0 };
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
return { _DOCKABLES, _DOCK_MIN, _dockPossible, _dockEtat, renderSection, _builtinFooterEcrireCoeur, _contactInboxViderCoeur, _contactMsgSupprimerCoeur, _customPageDonnees, _customPageEcrireCoeur, _customPageFooterCoeur, _customPageSupprimerCoeur, _getDashTilesCfg, _pageContactEcrireCoeur, _pageFaqEcrireCoeur, _pageSizesEcrireCoeur, _pageVedetteAjouterCoeur, _pageVedetteRetirerCoeur, _pagesDonnees, _politiqueApercuCoeur, _politiqueEcrireCoeur, _tableauDonnees, _tableauVerrousCoeur };
})();
const Pont = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const _ouvrirFenetre = env._ouvrirFenetre;
const _cmdDroit = () => _droit('orders') || _droit('orders:edit') || _droit('shipping');
const _liensAppel = async (chemin) => {
    try {
      const r = await fetch('/adm-invite.php' + chemin, { credentials: 'include', headers: { 'X-Elg-Requete': '1' } });  // anti-CSRF (adm-invite.php)
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || !j.ok) {
        return { ok: false, motif: 'echec', detail: (j && j.error) || ('HTTP ' + r.status) };
      }
      return j;
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const liensPaquets = async () => {
    if (!_session()) return _non('session');
    if (!_droit('staff')) return _non('droit');
    return _liensAppel('?action=versions');
  };
const liensListe = async () => {
    if (!_session()) return _non('session');
    if (!_droit('staff')) return _non('droit');
    return _liensAppel('?action=liste');
  };
const liensJournal = async (saisie) => {
    if (!_session()) return _non('session');
    if (!_droit('staff')) return _non('droit');
    const d = saisie || {};
    return _liensAppel('?action=journal&canal=' + encodeURIComponent(String(d.canal || ''))
      + '&lien=' + encodeURIComponent(String(d.lien || '')));
  };
const liensCreer = async (saisie) => {
    if (!_session()) return _non('session');
    // (2026-10-25, audit) Écriture : `staff:edit` (`staff` vaut aussi pour `staff:view`).
    if (!_droit('staff:edit')) return _non('droit');
    const d = saisie || {};
    return _liensAppel('?action=creer'
      + '&h=' + encodeURIComponent(String(d.heures || 24))
      + '&u=' + encodeURIComponent(String(d.usages == null ? 1 : d.usages))
      + '&g=' + encodeURIComponent(String(d.genre || 'manuel'))
      + '&e=' + encodeURIComponent(String(d.etiquette || ''))
      + '&d=' + encodeURIComponent(String(d.destinataire || ''))
      + '&s=' + encodeURIComponent(String(d.staffId || '')));
  };
const liensMotDePasse = async (id) => {
    if (!_session()) return _non('session');
    // (2026-10-25, audit) Écriture : `staff:edit` (`staff` vaut aussi pour `staff:view`).
    if (!_droit('staff:edit')) return _non('droit');
    return _liensAppel('?action=renouveler&id=' + encodeURIComponent(String(id || '')));
  };
const liensRevoquer = async (id, motif) => {
    if (!_session()) return _non('session');
    // (2026-10-25, audit) Écriture : `staff:edit` (`staff` vaut aussi pour `staff:view`).
    if (!_droit('staff:edit')) return _non('droit');
    return _liensAppel('?action=revoquer&id=' + encodeURIComponent(String(id || ''))
      + '&m=' + encodeURIComponent(String(motif || '')));
  };
const liensSupprimer = async (id) => {
    if (!_session()) return _non('session');
    // (2026-10-25, audit) Écriture : `staff:edit` (`staff` vaut aussi pour `staff:view`).
    if (!_droit('staff:edit')) return _non('droit');
    return _liensAppel('?action=supprimer&id=' + encodeURIComponent(String(id || '')));
  };
const liensComptes = () => {
    if (!_session()) return _non('session');
    if (!_droit('staff')) return _non('droit');
    if (typeof Staff === 'undefined' || !Staff.getStaffUsers) return _non('indisponible');
    try {
      const l = (Staff.getStaffUsers() || []).filter((s) => s && s.active !== false).map((s) => ({
        id: String(s.id || ''),
        nom: [s.firstName, s.lastName].filter(Boolean).join(' ') || String(s.username || s.email || ''),
        courriel: String(s.email || ''),
      }));
      return { ok: true, comptes: l };
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const liensCourriel = async (saisie) => {
    if (!_session()) return _non('session');
    // (2026-10-25, audit) Écriture : `staff:edit` (`staff` vaut aussi pour `staff:view`).
    if (!_droit('staff:edit')) return _non('droit');
    const d = saisie || {};
    const a = String(d.destinataire || '').trim();
    if (!a || a.indexOf('@') < 0) return { ok: false, motif: 'echec', detail: 'adresse manquante' };
    if (typeof Newsletter === 'undefined' || !Newsletter.apiSend) return _non('indisponible');
    const marque = (() => { try { return localStorage.getItem('elg_brand_name') || 'SANDRIZA'; } catch { return 'SANDRIZA'; } })();
    const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const url = String(d.url || '');
    /* ⚠⚠ DEUX VERSIONS, ET DEUX LIENS DIFFÉRENTS. Le bouton de la moitié
       française mène à `&lang=fr`, celui de la moitié anglaise à `&lang=en` :
       la page s'ouvre dans la langue du bouton qu'on a cliqué, sans que
       personne ait à basculer. Un seul lien pour les deux moitiés obligerait la
       moitié des destinataires à changer de langue à la main, sur une page
       qu'ils voient pour la première fois. */
    const lien = (lg) => url + (url.indexOf('?') >= 0 ? '&' : '?') + 'lang=' + lg;
    /* ⚠ LE MOT DE PASSE D'OUVERTURE PASSE PAR LE COFFRE (sa règle du 2026-10-06) : jamais écrit
       dans le courriel ; un lien chiffré, une seule lecture, 24 heures, ouvert après confirmation
       de l'adresse courriel. Sans dépôt réussi, rien ne part (on ne retombe pas sur le clair). */
    let coffre = null;
    if (d.mdp) {
      try { const r = await TursoDB.coffreDeposer(String(d.mdp), a, 'lien_installation'); if (r && r.ok) coffre = r.url; } catch (e) {}
      if (!coffre) return { ok: false, motif: 'echec', detail: 'le mot de passe n’a pas pu être déposé au coffre — aucun courriel envoyé' };
    }
    const btnCoffre = (mot) => '<p style="margin:16px 0 6px"><a href="' + esc(coffre) + '" style="display:inline-block;'
      + 'background:#1C2541;color:#fff;padding:12px 26px;border-radius:999px;text-decoration:none;font-weight:600">' + mot + '</a></p>';
    const bouton = (lg, mot) => '<p><a href="' + esc(lien(lg)) + '" style="display:inline-block;'
      + 'background:#ffffff;color:#1C2541;border:1px solid #1C2541;padding:11px 24px;border-radius:999px;'
      + 'text-decoration:none;font-weight:600">' + mot + '</a></p>';

    const fr = '<h2 style="font-family:Georgia,serif;font-size:22px;color:#1C2541;margin:0 0 .75rem">Votre accès ' + esc(marque) + '</h2>'
      + '<p>Voici votre lien d’installation. Il vous propose la version qui convient à votre '
      + 'appareil : Windows 64 bits, 32 bits, ARM, ou macOS.</p>'
      + bouton('fr', 'Télécharger l’application')
      + (coffre
          ? btnCoffre('Afficher le mot de passe d’ouverture')
            + '<p style="font-size:13px;color:#5E6478;line-height:1.6;margin:0 0 12px">Le mot de passe n’est jamais écrit dans un courriel. '
            + 'Ce lien est chiffré, valable 24 heures, et ne s’ouvre qu’une seule fois, après confirmation de votre adresse courriel.</p>'
          : '<p style="font-size:13px;color:#5E6478">Un mot de passe d’ouverture vous est communiqué séparément.</p>')
      + (d.echeance ? '<p style="font-size:.82rem;color:#6b7280">Ce lien cesse d’être valable le '
            + esc(d.echeance) + '.</p>' : '')
      + '<p style="font-size:.78rem;color:#686868">Lors du téléchargement, votre adresse IP, la date '
      + 'et l’heure sont enregistrées à des fins de sécurité et de traçabilité des accès, '
      + 'conformément à la Loi 25 (Québec).</p>';

    const en = '<h2 style="font-family:Georgia,serif;font-size:22px;color:#1C2541;margin:0 0 .75rem">Your ' + esc(marque) + ' access</h2>'
      + '<p>Here is your installation link. It offers the version that suits your device: '
      + 'Windows 64-bit, 32-bit, ARM, or macOS.</p>'
      + bouton('en', 'Download the application')
      + (coffre
          ? btnCoffre('Show the access password')
            + '<p style="font-size:13px;color:#5E6478;line-height:1.6;margin:0 0 12px">The password is never written in an email. '
            + 'This link is encrypted, valid for 24 hours, and opens only once, after you confirm your email address.</p>'
          : '<p style="font-size:13px;color:#5E6478">An access password is given to you separately.</p>')
      + (d.echeance ? '<p style="font-size:.82rem;color:#6b7280">This link stops working on '
            + esc(d.echeance) + '.</p>' : '')
      + '<p style="font-size:.78rem;color:#686868">When you download, your IP address, the date and '
      + 'the time are recorded for security and access-traceability purposes, in accordance with '
      + 'Quebec’s Law 25.</p>';

    const corps = (typeof Newsletter !== 'undefined' && Newsletter.bilingualHtml)
      ? Newsletter.bilingualHtml(fr, en) : (fr + en);

    try {
      let html = corps;
      if (typeof Newsletter !== 'undefined' && Newsletter._wrap) html = Newsletter._wrap(corps, null, 'staff_welcome');
      const sujet = (typeof Newsletter !== 'undefined' && Newsletter.bilingualSubject)
        ? Newsletter.bilingualSubject('Votre accès ' + marque, 'Your ' + marque + ' access')
        : ('Votre accès ' + marque);
      await Newsletter.apiSend(a, sujet, html);
      return { ok: true };
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const tableauSoldes = async () => {
    if (!_session()) return _non('session');
    if (!_droit('dashboard')) return _non('droit');
    const tok = (typeof TursoDB !== 'undefined' && TursoDB.sessionToken) ? (TursoDB.sessionToken() || '') : '';
    // chaque service a SA limite (12 s) : un service lent ne retient pas les deux autres
    const lire = (u, o) => {
      const ac = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      const t = ac ? setTimeout(() => ac.abort(), 12000) : null;
      return fetch(u, Object.assign({}, o, ac ? { signal: ac.signal } : {})).then((r) => r.json().catch(() => null)).catch(() => null).finally(() => { if (t) clearTimeout(t); });
    };
    const borne = (p) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), 12000))]);
    // (2026-11-22) Photoroom n'est plus utilisé depuis 7.70.6 : son compte n'est plus lu (pr reste nul).
    const [tw, fa, pr, fs, tn, ia] = await Promise.all([
      lire('/twilio-api.php?action=balance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ session: tok }) }),
      lire('fal-proxy.php?action=resume', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: '{}' }),
      Promise.resolve(null),
      // le VRAI solde fal.ai (api.fal.ai/v1/account/billing) quand la clé le permet — sinon l'estimation ci-dessus
      lire('fal-proxy.php?action=solde', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: '{}' }),
      // The New Black (2026-10-18) : le VRAI solde en crédits (GET /credits), et son équivalent en $ d'après le forfait
      lire('tnb-proxy.php?action=credits', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: '{}' }),
      // (2026-11-22) Claude (IA texte : recherche par photo, conseillère, rédaction, réceptionniste) : dépensé ce mois / plafond
      lire('ia-texte-proxy.php?action=mois', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: '{}' }),
    ]);
    const twB = tw && tw.balance && tw.balance.balance != null ? tw.balance : null;
    const out = { ok: true, au: new Date().toISOString(),
      twilio: twB ? { solde: Number(twB.balance), devise: String(twB.currency || 'USD') } : { erreur: String((tw && (tw.balanceError || tw.error)) || 'injoignable') },
      photoroom: (pr && pr.ok && pr.compte) ? { disponibles: pr.compte.available, abonnement: pr.compte.subscription, plan: pr.compte.plan || '' }
        : { erreur: String((pr && (pr.detail || pr.motif)) || 'injoignable') },
      fal: (fs && fs.ok && fs.solde != null) ? { restant: Number(fs.solde), devise: String(fs.devise || 'USD'), estime: false }
        : (fa && fa.ok !== false && fa.soldeSaisi != null)
        ? { saisi: Number(fa.soldeSaisi) || 0, conso: Number(fa.consoDepuis) || 0, restant: Math.round(((Number(fa.soldeSaisi) || 0) - (Number(fa.consoDepuis) || 0)) * 100) / 100,
            date: String(fa.soldeDate || ''), estime: true, motifReel: String((fs && fs.motif) || '') }
        : { erreur: String((fa && fa.error) || 'injoignable') },
      tnb: (tn && tn.ok && tn.credits != null)
        ? { credits: Number(tn.credits), dollars: Number(tn.dollars) || 0, forfait: tn.forfait || null }
        : { erreur: String((tn && (tn.error || tn.motif)) || 'injoignable'), motif: String((tn && tn.motif) || '') },
      claude: (ia && ia.ok && ia.budget) ? { depense: Number(ia.budget.depense) || 0, plafond: Number(ia.budget.plafond) || 0 } : { erreur: 'injoignable' } };
    return out;
  };
let _tabCache = null;
const tableauLire = async (annee, periode, forcer) => {
    if (!_session()) return _non('session');
    if (!_droit('dashboard')) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._tableauDonnees) return _non('indisponible');
    /* ⚠ LES CONVERSATIONS RELUES AVANT DE COMPTER (2026-10-09, sa capture : tuile « Clavardage 0 »,
       fenêtre Chat « En attente 1 »). La fenêtre Chat resynchronise chat_sessions avant de lire
       (chatListe) ; le tableau lisait la copie locale, qui n'avait pas encore la nouvelle conversation. */
    try {
      if (_droit('chat') && typeof TursoDB !== 'undefined' && TursoDB.syncAndReconcileList
          && typeof BgSync !== 'undefined' && BgSync.need('chat_sessions')) {
        await TursoDB.syncAndReconcileList('elg_chat_sessions', 'chat_sessions');
      }
    } catch (e) {}
    // LES RETOURS EN DIRECT (2026-10-12) : relus du nuage avant de compter, comme les conversations.
    try {
      if (_droit('returns-mgmt') && typeof TursoDB !== 'undefined' && TursoDB.syncAndReconcileList
          && typeof BgSync !== 'undefined' && BgSync.need('return_reqs')) {
        await TursoDB.syncAndReconcileList('elg_return_requests', 'return_reqs');
      }
    } catch (e) {}
    let d;
    const _v = (typeof szDonneesVersion === 'function') ? szDonneesVersion() : null;
    const _cle = String(annee == null ? 'all' : annee) + '|' + String(periode || '');
    if (!forcer && _v !== null && _tabCache && _tabCache.cle === _cle && _tabCache.v === _v && Date.now() - _tabCache.a < 60000) {
      d = _tabCache.d;
    } else {
      try { d = Admin._tableauDonnees(annee == null ? 'all' : annee, periode); } catch (e) { return _non('echec'); }
      _tabCache = { cle: _cle, v: _v, a: Date.now(), d };
    }
    let cfgTuiles = {};
    try { cfgTuiles = Admin._getDashTilesCfg ? (Admin._getDashTilesCfg() || {}) : {}; } catch (e) {}
    /* (2026-10-19) Les ALERTES de prix d'étiquette (ajustement du transporteur après coup) — affichées en
       rouge en haut du tableau de bord. Une panne ne prive personne du tableau. */
    let alertesEtiquettes = [];
    if (_droit('shipping') || _droit('shipping:edit') || _droit('orders')) {
      try {
        const ra = await fetch('tarifs-livraison.php', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'alertes' }) });
        const ja = await ra.json();
        if (ja && ja.ok && Array.isArray(ja.alertes)) {
          alertesEtiquettes = ja.alertes.map((a) => {
            let num = a.commande;
            try { const o = DB.getOrderById(a.commande); if (o && o.orderNumber) num = o.orderNumber; } catch (e) {}
            return Object.assign({}, a, { numero: num });
          });
        }
      } catch (e) { alertesEtiquettes = []; }
    }
    /* L'OBJECTIF DU MOIS (2026-10-27, sa demande) : le poste « Revenu » du BUDGET de l'année (Rapports et
       budget), rapporté au revenu du mois en cours — le MÊME calcul que les Rapports (Compta.resultat), pour
       qu'un chiffre ne dise pas deux choses. Absent du budget : la fenêtre propose de le fixer. */
    let objectif = null;
    try {
      if (typeof Compta !== 'undefined' && Compta.resultat && Compta.budgetLire) {
        const now = new Date(), an = now.getFullYear(), m = now.getMonth();
        const b = Compta.budgetLire(an).postes || {};
        const cible = (b._revenu && +b._revenu[m]) || 0;
        const fait = +((((Compta.resultat(an) || {}).mois || [])[m] || {}).revenu) || 0;
        const jours = new Date(an, m + 1, 0).getDate();
        objectif = { cible, fait, attendu: Math.round(cible * now.getDate() / jours * 100) / 100, mois: m + 1, annee: an,
          peutFixer: !!_droit('compta:edit') };
      }
    } catch (e) { objectif = null; }
    /* LE BILAN DU JOUR (2026-10-27, sa demande) : ce qui s'est passé aujourd'hui, et ce qui reste pour demain. */
    let bilan = null;
    if (_cmdDroit()) {
      try {
        const auj = new Date(); auj.setHours(0, 0, 0, 0);
        const duJour = (v) => v && new Date(v) >= auj;
        const L = (DB.getOrders() || []).filter((o) => o && o.status !== 'cancelled');
        const recues = L.filter((o) => duJour(o.createdAt));
        bilan = {
          recues: recues.length,
          ventes: Math.round(recues.reduce((t, o) => t + (+o.total || 0), 0) * 100) / 100,
          expediees: L.filter((o) => duJour(o.shippedAt)).length,
          livrees: L.filter((o) => duJour(o.deliveredAt)).length,
          aPreparer: L.filter((o) => o.status === 'pending' || o.status === 'confirmed').length,
          aExpedier: L.filter((o) => o.status === 'preparing' || o.status === 'verification').length,
        };
      } catch (e) { bilan = null; }
    }
    // L'éclair « Lancer la préparation » (2026-10-12) : même droit que commandes:preparer.
    return Object.assign({ ok: true, cfgTuiles, alertesEtiquettes, objectif, bilan, peutPreparer: !!_droit('orders:edit'), peutSupprimer: !!_droit('orders:delete'), peutRetours: !!_droit('returns-mgmt') }, d);
  };
const tableauEtiquettesVu = async (ids) => {
    if (!_session()) return _non('session');
    if (!(_droit('shipping') || _droit('shipping:edit') || _droit('orders'))) return _non('droit');
    try {
      const r = await fetch('tarifs-livraison.php', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'alertes_vu', ids: (Array.isArray(ids) ? ids : []).slice(0, 50) }) });
      const j = await r.json();
      return (j && j.ok) ? { ok: true } : { ok: false, motif: (j && j.motif) || 'echec' };
    } catch (e) { return { ok: false, motif: 'reseau' }; }
  };
const tableauVerrous = async () => {
    if (!_session()) return _non('session');
    if (!_droit('dashboard')) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._tableauVerrousCoeur) return _non('indisponible');
    try { return await Admin._tableauVerrousCoeur(); } catch (e) { return { ok: true, orders: {} }; }
  };
const tableauSauvegarde = async () => {
    if (!_session()) return _non('session');
    if (!_droit('backups')) return _non('droit');
    if (typeof Backups === 'undefined' || !Backups._sauvegardeDonnees) return _non('indisponible');
    let r;
    try { r = await Backups._sauvegardeDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
    if (!r || !r.ok) { const ko = _non((r && r.motif) || 'echec'); if (r && r.detail) ko.detail = r.detail; return ko; }
    const l = r.sauvegardes || [];
    if (!l.length) return { ok: true, aucune: true };
    const d = l[0];
    const t = Date.parse(d.createdAt || '');
    const jours = isNaN(t) ? null : Math.floor((Date.now() - t) / 86400000);
    // Les valeurs BRUTES aussi (2026-09-29) : la fenetre met la date et la taille
    // en forme dans la langue du poste ; « quand » / « taille » restent le repli.
    const octets = (d.totalBytes == null ? d.blobBytes : d.totalBytes);
    return { ok: true, aucune: false, quand: d.quand || '', jours, taille: d.taille || '', total: l.length,
      createdAt: d.createdAt || '', octets: (typeof octets === 'number' ? octets : null) };
  };
const tableauTuiles = (cfg) => {
    if (!_session()) return _non('session');
    if (!_droit('dashboard')) return _non('droit');
    try {
      if (typeof Staff === 'undefined' || !Staff.setPref) return _non('indisponible');
      Staff.setPref('dash_tiles_cfg', (cfg && typeof cfg === 'object') ? cfg : {});
    } catch (e) { return _non('echec'); }
    return { ok: true };
  };
const _coquilleAuMoins = (min) => {
    const d = (typeof window !== 'undefined' && window.sandrizaDesktop) ? window.sandrizaDesktop : null;
    const v = String((d && d.version) || '0').split('.').map((n) => parseInt(n, 10) || 0);
    const m = String(min).split('.').map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(v.length, m.length); i++) {
      if ((v[i] || 0) !== (m[i] || 0)) return (v[i] || 0) > (m[i] || 0);
    }
    return true;
  };
const tableauOuvrir = (cible) => {
    if (!_session()) return _non('session');
    const c = String(cible || '');
    /* « Tout voir » et les tuiles mènent au NATIF (règle du 2026-08-08), dans
       l'état retenu de l'écran — ancré ou détaché. Commandes : la section de la
       barre latérale est ancrable depuis 1.52.0, c'est le flux d'ancrage qui
       honore l'état (dock:ouvrir rouvre détaché ce qui a été laissé détaché).
       Coquille plus ancienne : la fenêtre Commandes, comme avant. */
    if (c === 'orders') {
      if (_coquilleAuMoins('1.52.0')) {
        try { Admin.renderSection('orders'); return { ok: true }; } catch (e) { return _non('echec'); }
      }
      return _ouvrirFenetre('commandes', '');
    }
    // Factures : ANCRÉE dans sa section hôte depuis 1.55.0 (état retenu) ;
    // la fenêtre native (1.52.0) puis l'écran web Facturation en replis.
    if (c === 'billing' && _coquilleAuMoins('1.55.0')) {
      try { Admin.renderSection('factures'); return { ok: true }; } catch (e) { return _non('echec'); }
    }
    if (c === 'billing' && _coquilleAuMoins('1.52.0')) {
      const r = _ouvrirFenetre('factures', '');
      if (r.ok) return r;
    }
    const sections = { products: 'products', customers: 'customers', billing: 'billing',
      'support-mgmt': 'support-mgmt', 'returns-pending': 'returns-mgmt', 'returns-expiring': 'returns-mgmt', returns: 'returns-mgmt',
      /* Cibles des tuiles « ce qu'il reste à faire » (#25). Elles restent une
         LISTE BLANCHE : une clé inconnue rend une erreur nette plutôt que
         d'ouvrir un écran approchant. */
      inventory: 'inventory', reviews: 'reviews', chat: 'chat',
      // (2026-11-20) La bande de l'objectif épinglé, au tableau de bord.
      objectifs: 'objectifs',
      employes: 'employes',
      'security-incidents': 'security-incidents', sauvegarde: 'sauvegarde',
      // (2026-10-18, sa demande) le détail des traitements d'image s'ouvre depuis les pastilles Fal.ai / Photoroom
      'fal-suivi': 'fal-suivi',
      // (2026-10-18) la pastille The New Black : le même écran, ouvert sur son onglet (vœu lu par fal:suivi)
      'tnb-suivi': 'fal-suivi',
      // (2026-10-27) « Fixer un objectif » : le budget des Rapports, où vit le revenu prévu de chaque mois
      'compta-rapports': 'compta-rapports',
      // (2026-11-22) la ligne « Claude » des Soldes : la comptabilité, ouverte sur l'onglet des coûts d'IA
      'ia-couts': 'compta-rapports',
      // (2026-11-22) « À faire aujourd'hui » : la santé des données, les bons de commande, la téléphonie, la caisse
      fiabilite: 'fiabilite', 'bons-commande': 'bons-commande', 'config-telephonie': 'config-telephonie', pos: 'pos',
      // (2026-12-03, F3) la démarque des pièces qui dorment
      demarque: 'demarque' };
    /* LES LIENS DU TABLEAU DE BORD (2026-10-12, sa demande : « rends les liens cliquables et apporte-nous où
       les éléments sont cités ») : « inventory-reappro » ouvre l'Inventaire sur le Réapprovisionnement,
       « inventory-rupture » / « inventory-low » sur la liste filtrée. Le vœu est RETENU ici et la fenêtre le
       lit une seule fois (stock:voeu), à l'ouverture comme au retour. Liste blanche, comme le reste. */
    const VOEUX_INV = { 'inventory-reappro': 'reappro', 'inventory-rupture': 'rupture', 'inventory-low': 'low' };
    if (VOEUX_INV[c]) {
      window._invVoeu = VOEUX_INV[c];
      try { Admin.renderSection('inventory'); return { ok: true }; } catch (e) { return _non('echec'); }
    }
    if (!sections[c]) return _non('echec');
    try {
      if (c === 'returns-pending') window._adminInitTab = 'pending';
      if (c === 'returns-expiring') window._adminInitTab = 'expiring_soon';
      if (c === 'tnb-suivi') window._falVoeu = 'tnb';
      Admin.renderSection(sections[c]);
      return { ok: true };
    } catch (e) { return _non('echec'); }
  };
const _pagesLire = () => _droit('pages') || _droit('pages:edit');
const pagesDonnees = () => {
    if (!_session()) return _non('session');
    if (!_pagesLire()) return _non('droit');
    let d; try { d = Admin._pagesDonnees(); } catch (e) { return _non('echec'); }
    return (d && d.ok) ? d : _non((d && d.motif) || 'echec');
  };
const _pgNon = (r) => Object.assign(_non((r && r.motif) || 'echec'), r && r.detail ? { detail: r.detail } : {});
const _pgEcrV = async (fn, droit) => {
    if (!_session()) return _non('session');
    if (!_droit(droit || 'pages:edit')) return _non('droit');
    let r; try { r = await fn(); } catch (e) { return _non('echec'); }
    return (r && r.ok) ? r : _pgNon(r);
  };
const pagesFaqEcrire       = (d)     => _pgEcrV(() => Admin._pageFaqEcrireCoeur(d));
const pagesContactEcrire   = (d)     => _pgEcrV(() => Admin._pageContactEcrireCoeur(d));
const pagesSizesEcrire     = (p)     => _pgEcrV(() => Admin._pageSizesEcrireCoeur(p));
const pagesVedetteAjouter  = (it)    => _pgEcrV(() => Admin._pageVedetteAjouterCoeur(it));
const pagesVedetteRetirer  = (i)     => _pgEcrV(() => Admin._pageVedetteRetirerCoeur(i));
const pagesFooter          = (k, v)  => _pgEcrV(() => Admin._builtinFooterEcrireCoeur(k, v));
const pagesCustomFooter    = (id, v) => _pgEcrV(() => Admin._customPageFooterCoeur(id, v));
const pagesCustomSupprimer = (id)    => _pgEcrV(() => Admin._customPageSupprimerCoeur(id), 'pages:delete');
const _pgEcrA = async (fn) => {
    if (!_session()) return _non('session');
    if (!_droit('pages:edit')) return _non('droit');
    let r; try { r = await fn(); } catch (e) { return _non('echec'); }
    return (r && r.ok) ? r : _non((r && r.motif) || 'echec');
  };
const pagesInboxSupprimer = (id)  => _pgEcrA(() => Admin._contactMsgSupprimerCoeur(id));
const pagesInboxVider     = (ids) => _pgEcrA(() => Admin._contactInboxViderCoeur(ids));
const pagesPolitiqueEcrire = async (section, d) => {
    if (!_session()) return _non('session');
    if (!_droit('pages:edit')) return _non('droit');
    let r; try { r = await Admin._politiqueEcrireCoeur(section, d); } catch (e) { return _non('echec'); }
    if (r && r.ok) return r;
    // ⚠ `_non` ne prend QUE le motif. Le détail du cœur (« dépôt des images
    // impossible ») serait perdu, et la fenêtre afficherait un « échec » nu là
    // où elle sait dire ce qui a manqué.
    const ko = _non((r && r.motif) || 'echec');
    if (r && r.detail) ko.detail = r.detail;
    return ko;
  };
const pagesPolitiqueApercu = (html) => {
    if (!_session()) return _non('session');
    if (!_pagesLire()) return _non('droit');
    let r; try { r = Admin._politiqueApercuCoeur(html); } catch (e) { return _non('echec'); }
    return (r && r.ok) ? r : _non((r && r.motif) || 'echec');
  };
const pagesCustomDonnees = (id) => {
    if (!_session()) return _non('session');
    if (!_pagesLire()) return _non('droit');
    let r; try { r = Admin._customPageDonnees(id); } catch (e) { return _non('echec'); }
    return (r && r.ok) ? r : _non((r && r.motif) || 'echec');
  };
const pagesCustomEcrire = async (id, d) => {
    if (!_session()) return _non('session');
    if (!_droit('pages:edit')) return _non('droit');
    let r; try { r = await Admin._customPageEcrireCoeur(id, d); } catch (e) { return _non('echec'); }
    if (r && r.ok) return r;
    const ko = _non((r && r.motif) || 'echec');
    if (r && r.detail) ko.detail = r.detail;
    return ko;
  };
return { tableauOuvrir, pagesDonnees, pagesFaqEcrire, pagesContactEcrire, pagesSizesEcrire, pagesVedetteAjouter, pagesVedetteRetirer, pagesFooter, pagesCustomFooter, pagesCustomSupprimer, pagesInboxSupprimer, pagesInboxVider, pagesPolitiqueEcrire, pagesPolitiqueApercu, pagesCustomDonnees, pagesCustomEcrire, liensPaquets, liensListe, liensCreer, liensRevoquer, liensSupprimer, liensMotDePasse, liensJournal, liensComptes, liensCourriel, tableauLire, tableauEtiquettesVu, tableauSoldes, tableauVerrous, tableauTuiles, tableauSauvegarde };
})();
return { Newsletter, Vehicules, Expenses, Payments, Currency, LiveChat, Compta, Backups, Admin, Pont, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["backups","bankrec","billing","chat","collections","compta","compta:edit","customers","dashboard","impot","inventory","liquidation","newsletter","orders","orders:delete","orders:edit","pages","pages:add","pages:delete","pages:edit","photos","products","promotions","returns-mgmt","reviews","shipping","shipping:edit","sociaux","staff","staff:edit"] };
};
