'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/import.js) depuis shop.js, fibres.js, admin.js, importfournisseur.js, pont.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Staff, Toast, window, fetch, navigator, crypto, Date, Math, Intl, console, setTimeout } = env;
const _lsSetOrig = env.turso._lsSetOrig;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const _currentSessionToken = () => (env.turso.sessionToken && env.turso.sessionToken()) || null;
const endpoint = '/turso-proxy.php';
const groqChat = async ({ messages, model, max_tokens, temperature, signal } = {}) => {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'groq_chat', messages, model, max_tokens, temperature }),
        signal,
      });
      if (!res.ok) return null;
      const d = await res.json();
      return (d && d.ok && typeof d.content === 'string' && d.content) ? d.content : null;
    } catch { return null; }
  };
const setConfig = (key, value) => _reliableCall('set_config', { key, value }, 'configuration : ' + key);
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
return Object.assign({}, env.turso, { setLocalOnly, setConfig, configListUpsert, configListRemove, lastListError, marketing, groqChat, configEntree, setLocalOnly });
})();
const DB = (() => {
const getSuppliers    = () => { try { return JSON.parse(localStorage.getItem('elg_suppliers')) || []; } catch { return []; } };
const getSupplierById = (id) => getSuppliers().find(s => s.id === id);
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
const getInvMeta = () => {
    const m = _invMetaLue();
    try { return JSON.parse(JSON.stringify(m)); } catch (e) { return _INV_META_DEFAULTS(); }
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
const saveInvMeta = (meta, champ) => {
    const s = JSON.stringify(meta);
    if (champ) { TursoDB.setLocalOnly('elg_inv_meta', s); return TursoDB.configEntree('inv_meta', champ, meta[champ] === undefined ? null : meta[champ]); }
    localStorage.setItem('elg_inv_meta', s);
    return TursoDB.setConfig('inv_meta', s).then(() => true).catch((e) => { _logEchec('setConfig inv_meta')(e); return false; });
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
return Object.assign({}, env.db, { getSupplierById, getSuppliers, getInvMeta, saveInvMeta, getSizeGuides });
})();
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const Shop = (() => {
const _COLOR_MAP = {
    // Neutres & bases
    'noir':'#1C1C1E','blanc':'#F5F5F5','blanc cassé':'#FAF8F5','blanc optique':'#F8F8F8','blanc lunaire':'#F4FEFE','ivoire':'#FFFFF0','écru':'#F5F0E8','crème':'#FFF8E7','nude':'#E8C9A0',
    // Gris
    'gris':'#9E9E9E','gris clair':'#E0E0E0','gris chiné':'#BDBDBD','gris perle':'#D3D3D3','gris souris':'#808080','gris foncé':'#616161','gris anthracite':'#424242','gris acier':'#AFAFAF','gris fer':'#7F7F7F','gris de payne':'#677179','anthracite':'#303030','acier':'#71797E','ardoise':'#708090','fumée':'#BBD2E1','tourterelle':'#BBACAC',
    // Blancs & beiges
    'beige':'#E8D5B7','sable':'#C2A47E','champagne':'#F7E7CE','vanille':'#F3E5AB','lin':'#C7B69A','ficelle':'#C3A882','camel':'#C49A6C','paille':'#FEE347','chamois':'#D0C07A','grège':'#BBAE98','mastic':'#B3B191','beurre':'#F0E36B','bisque':'#FFE4C4',"coquille d'œuf":'#FDE9E0','cuisse de nymphe':'#FEE7F0','nacre':'#F0EAD6',
    // Jaunes
    'jaune':'#FDD835','jaune pâle':'#FFF59D','jaune moutarde':'#F9A825','jaune canari':'#E7F00D','jaune citron':'#F7FF3C','jaune de cobalt':'#FDEE00','jaune de mars':'#EED153','jaune de naples':'#FFF0BC','jaune impérial':'#FFE436','jaune mimosa':'#FEF86C',"bouton d'or":'#FCDC12','nankin':'#F7E269','soufre':'#FFFF6B','blé':'#E8D630','maïs':'#FFDE75','topaze':'#FAEA73','orpiment':'#FCD21C',
    // Oranges
    'orange':'#FF9800','orange brûlé':'#BF5700','abricot':'#FBCBA0','mandarine':'#F28500','capucine':'#FF5E4D','carotte':'#F4661B','citrouille':'#DF6D14','aurore':'#FFCB60','isabelle':'#FEA777',
    // Rouges
    'rouge':'#D32F2F','rouge vif':'#F44336','rouge bordeaux':'#722F37','vermillon':'#E34234','vermeil':'#FF0921','carmin':'#960018','cramoisi':'#DC143C','écarlate':'#ED0000','cinabre':'#DB1702','rouge feu':'#FF4901','rouge tomate':'#DE2916','ponceau':'#C60800','garance':'#EE1010','groseille':'#CF0A1D','rouge cerise':'#BB0B0B','rouge sang':'#850606','rouge cardinal':'#B82010','rouge anglais':'#F7230C','rouge indien':'#CD5C5C','rouge de falun':'#801818','rouge tomette':'#AE4A34',"rouge d'andrinople":'#A91101','sanguine':'#850606','nacarat':'#FC5D5D',
    // Roses
    'rose':'#FFB6C1','rose poudré':'#F4C2C2','rose vif':'#E91E8C','rose nude':'#F0C4B0','rose gold':'#D4A0A0','rose bonbon':'#FF69B4','rose mountbatten':'#997A8D','incarnat':'#FF6F7D','pelure d\'oignon':'#D58490',
    // Corail & saumon
    'corail':'#FF7F5E','saumon':'#F88E55','pêche':'#FFCBA4','terracotta':'#E07B54',
    // Bruns & terres
    'marron':'#795548','brun':'#6D4C41','chocolat':'#5D3A1A','noisette':'#9B7721','moka':'#6B3A2A','cognac':'#9B5523','caramel':'#7E3300','cannelle':'#7E5835','fauve':'#AD4F09','acajou':'#884201','tabac':'#9F551E','brou de noix':'#3F2204','cachou':'#2F1B0C','cacao':'#614B3A','café':'#462E01','bistre':'#856D4D','bitume':'#4E3D28','sépia':'#AE8964','taupe':'#967969','lavallière':'#8F5922','poil de chameau':'#B67823',
    // Rouille & brique
    'rouille':'#B7410E','brique':'#CB4154','tomette':'#CC5533','puce':'#4E1609','chaudron':'#85530F','sang de bœuf':'#730800',
    // Ocres & terres
    'ocre jaune':'#DFAF2C','ocre rouge':'#DD985C',"terre d'ombre":'#926D27','basané':'#8B6C42',
    // Bordeaux & vins
    'bordeaux':'#722F37','grenat':'#6E0B14','lie de vin':'#AC1E44','prune':'#5E2D57','aubergine':'#4A235A','rubis':'#E0115F','grenadine':'#E9383F',
    // Roses foncés & framboise
    'framboise':'#C72C48','fraise':'#BF3030','groseille':'#CF0A1D',
    // Mauves & violets
    'violet':'#7B1FA2','mauve':'#9C6B98','lavande':'#9575CD','lilas':'#CE93D8','parme':'#C0A0C0','améthyste':'#9966CC','pourpre':'#800080','zinzolin':'#6C0277','amarante':'#91283B','magenta':'#FF00FF','fuchsia':'#E91E8C','héliotrope':'#DF73FF','orchidée':'#DA70D6','glycine':'#C9A0DC','pervenche':'#CCCCFF','jacinthe':'#514E8A','indigo teinture':'#2E006C',"violet d'évêque":'#723E64',
    // Bleus
    'bleu':'#4A90D9','bleu denim':'#4A6FA5','bleu marine':'#1B2A4A','marine':'#1B2A4A','bleu ciel':'#87CEEB','bleu royal':'#2962FF','bleu nuit':'#1A237E','bleu glacier':'#B0D4E8','bleu pétrole':'#17697A','indigo':'#3F51B5','cobalt':'#0047AB','bleu acier':'#3A8EBA','bleu bleuet':'#5472AE','bleu canard':'#048B9A','bleu charrette':'#8EA2C6','bleu de cobalt':'#22427C','bleu de prusse':'#24445C','bleu électrique':'#2C75FF','bleu givré':'#80D0D0','bleu outremer':'#004787','bleu paon':'#067790','bleu persan':'#4E63CE','bleu roi':'#318CE7','bleu saphir':'#0131B4','bleu turquin':'#425B8A','azur':'#007FFF','safre':'#0131B4','smalt':'#003399','lapis-lazuli':'#26619C','cœruleum':'#357AB7',
    // Verts
    'vert':'#4CAF50','vert foncé':'#1B5E20','émeraude':'#2E7D6E','sauge':'#89A98A','vert kaki':'#6B6B3A','olive':'#808000','kaki':'#6B6B3A','pistache':'#BEF574','anis':'#8DB600','forêt':'#228B22','mousse':'#8A9A5B','vert bouteille':'#096A09','vert céladon':'#83A697',"vert d'eau":'#B0F2B6','vert-de-gris':'#95A595','vert de hooker':'#1B4F08','vert de vessie':'#22780F','vert épinard':'#175732','vert impérial':'#00561B','vert lichen':'#85C17E','vert oxyde de chrome':'#18391E','vert perroquet':'#3AF24B','vert poireau':'#4CA66B','vert pomme':'#34C924','vert prairie':'#57D53B','vert printemps':'#00FF7F','vert sapin':'#095228','vert sauge':'#689D71','vert tilleul':'#A5D152','vert véronèse':'#5A6521','avocat':'#568203','malachite':'#1FA055','jade':'#00A86B','sinople':'#149414','prasin':'#4CA66B','viride':'#40826D','glauque':'#649B88','lime':'#9EFD38','amande':'#82C46C','chartreuse':'#7FFF00',
    // Turquoise & cyan
    'turquoise':'#40E0D0','cyan':'#00BCD4','aqua':'#00BCD4','menthe':'#98D8C8','aigue-marine':'#79F8F8','sarcelle':'#008080','bis':'#766F64',
    // Métaux & brillants
    'or':'#D4AF37','doré':'#D4AF37','argent':'#C0C0C0','argenté':'#C0C0C0','bronze':'#CD7F32','cuivre':'#B87333','safran':'#F4C430','ambre':'#F0C300','flave':'#E6E697',
    // Spéciaux
    'multicolore':'linear-gradient(135deg,#FF6B6B,#4ECDC4,#45B7D1)',
  };
const getColorNames = () => {
    const builtin = Object.keys(_COLOR_MAP);
    if (typeof DB !== 'undefined') {
      const custom = Object.keys(DB.getInvMeta().customColors || {});
      if (custom.length) return [...new Set([...builtin, ...custom])];
    }
    return builtin;
  };
return { getColorNames };
})();
const Fibres = (() => {
const LISTE_FIBRES = [
    { cle: 'coton',      fr: 'Coton',      en: 'Cotton',    famille: 'vegetale' },
    { cle: 'lin',        fr: 'Lin',        en: 'Linen',     famille: 'vegetale' },
    { cle: 'laine',      fr: 'Laine',      en: 'Wool',      famille: 'animale' },
    { cle: 'cachemire',  fr: 'Cachemire',  en: 'Cashmere',  famille: 'animale' },
    { cle: 'alpaga',     fr: 'Alpaga',     en: 'Alpaca',    famille: 'animale' },
    { cle: 'mohair',     fr: 'Mohair',     en: 'Mohair',    famille: 'animale' },
    { cle: 'soie',       fr: 'Soie',       en: 'Silk',      famille: 'animale' },
    { cle: 'viscose',    fr: 'Viscose',    en: 'Viscose',   famille: 'regeneree' },
    { cle: 'modal',      fr: 'Modal',      en: 'Modal',     famille: 'regeneree' },
    { cle: 'lyocell',    fr: 'Lyocell',    en: 'Lyocell',   famille: 'regeneree' },
    { cle: 'acetate',    fr: 'Acétate',    en: 'Acetate',   famille: 'regeneree' },
    { cle: 'polyester',  fr: 'Polyester',  en: 'Polyester', famille: 'synthetique' },
    { cle: 'nylon',      fr: 'Nylon',      en: 'Nylon',     famille: 'synthetique' },
    { cle: 'acrylique',  fr: 'Acrylique',  en: 'Acrylic',   famille: 'synthetique' },
    { cle: 'elasthanne', fr: 'Élasthanne', en: 'Spandex',   famille: 'synthetique' },
    /* (2026-10-25, sa demande) QUAND L'ANALYSE NE CONCLUT PAS : « 100 % fibres mixtes ». Le règlement le permet
       (art. 32 : teneur « inconnue ou pratiquement indéterminable » → « la présence de fibres inconnues,
       indéterminées, diverses ou mixtes » et leur quantité totale). Famille « prudente » : l'entretien le plus doux. */
    { cle: 'mixte',      fr: 'Fibres mixtes', en: 'Mixed fibres', famille: 'prudente' },
  ];
const FIBRE = {};
  LISTE_FIBRES.forEach((f) => { FIBRE[f.cle] = f; });
const composer = (composition) => {
    const src = Array.isArray(composition) ? composition : [];
    const vues = new Set();
    const brutes = [];
    for (const x of src) {
      if (!x || !FIBRE[x.fibre]) continue;
      const pct = Math.round(+x.pct);
      if (!isFinite(pct) || pct <= 0) continue;
      if (pct > 100) return { ok: false, motif: 'pct', lignes: [], total: pct };
      if (vues.has(x.fibre)) return { ok: false, motif: 'double', fibre: x.fibre, lignes: [], total: 0 };
      vues.add(x.fibre);
      brutes.push({ fibre: x.fibre, pct });
    }
    const total = brutes.reduce((s, x) => s + x.pct, 0);
    if (!brutes.length) return { ok: false, motif: 'vide', lignes: [], total: 0 };
    if (total !== 100) return { ok: false, motif: 'total', lignes: [], total };
    brutes.sort((a, b) => b.pct - a.pct || LISTE_FIBRES.indexOf(FIBRE[a.fibre]) - LISTE_FIBRES.indexOf(FIBRE[b.fibre]));
    const grandes = brutes.filter((x) => x.pct >= 5);
    const petites = brutes.filter((x) => x.pct < 5);
    const lignes = grandes.map((x) => ({ fibre: x.fibre, pct: x.pct, fr: FIBRE[x.fibre].fr, en: FIBRE[x.fibre].en }));
    if (petites.length) {
      const p = petites.reduce((s, x) => s + x.pct, 0);
      const plus = petites.length > 1;
      lignes.push({ fibre: 'autre', pct: p, fr: plus ? 'Autres fibres' : 'Autre fibre', en: plus ? 'Other fibres' : 'Other fibre' });
    }
    return { ok: true, lignes, total };
  };
const resumeComposition = (composition) => {
    const c = composer(composition);
    if (!c.ok) return '';
    return c.lignes.map((l) => l.pct + ' % ' + String(l.fr).toLowerCase()).join(', ');
  };
const MOTS_FIBRES = [
    ['coton', ['coton', 'cotons', 'cotton']],
    ['lin', ['lin', 'lins', 'linen']],
    ['laine', ['laine', 'laines', 'wool', 'woolen', 'woollen', 'mérinos', 'merino', 'lambswool']],
    ['cachemire', ['cachemire', 'cashmere']],
    ['alpaga', ['alpaga', 'alpaca']],
    ['mohair', ['mohair']],
    ['angora', ['angora']],
    ['soie', ['soie', 'soies', 'silk']],
    ['viscose', ['viscose', 'rayonne']],
    ['modal', ['modal']],
    ['lyocell', ['lyocell', 'tencel']],
    ['acetate', ['acétate', 'acetate']],
    ['polyester', ['polyester', 'polyesters', 'poly']],
    ['nylon', ['nylon', 'polyamide']],
    ['acrylique', ['acrylique', 'acrylic']],
    ['elasthanne', ['élasthanne', 'elasthanne', 'élastane', 'elastane', 'spandex', 'lycra']],
    ['bambou', ['bambou', 'bamboo']],
    ['chanvre', ['chanvre', 'hemp']],
    ['ramie', ['ramie']],
    ['jute', ['jute']],
    ['metallique', ['lurex']],
    ['fibre', ['fibre naturelle', 'fibres naturelles', 'fibre synthétique', 'fibres synthétiques', 'natural fibre', 'natural fiber', 'natural fibres', 'natural fibers']],
  ];
return { MOTS_FIBRES, resumeComposition };
})();
const Admin = (() => {
const CAT_LABELS = require('./cles.json').CAT_LABELS;   // la liste vivante (donnees.js majCategories)
return { CAT_LABELS };
})();
const ImportFournisseur = (() => {
const LS = 'elg_import_fiches';
const CFG_CLE = 'import_fiches';
const MAX_FICHES = 500;
const MAJORATION_PALIERS = [{ sous: 5, x: 10 }, { sous: 20, x: 4 }, { sous: Infinity, x: 2.2 }];
const MAJORATION_MIN = 2.2;
const MAJORATION_DEFAUT = null;
const majorationPour = (cout) => {
    const c = Number(cout);
    for (const p of MAJORATION_PALIERS) if (c < p.sous) return p.x;
    return MAJORATION_MIN;
  };
const FAMILLES = [
    { cle: 'vetements', libelle: 'Vêtements' },
    { cle: 'accessoires', libelle: 'Accessoires' },
    { cle: 'chaussures', libelle: 'Chaussures' },
    { cle: 'mixte', libelle: 'Vêtements et accessoires' },
  ];
const FAMILLE = {};
  FAMILLES.forEach((f) => { FAMILLE[f.cle] = f; });
const familleDe = (cat) => (cat === 'accessoires' ? 'accessoires' : cat === 'chaussures' ? 'chaussures' : 'vetements');
const _txt = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, n);
const _url = (v) => { const s = String(v || '').trim(); return /^https?:\/\/[^\s"'<>]+$/i.test(s) && s.length <= 1000 ? s : ''; };
const _sansAccent = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const _normal = (t) => _sansAccent(t).replace(/[^a-z0-9]+/g, ' ').trim();
const configDe = (f) => {
    if (!f || typeof f !== 'object') return null;
    const site = _url(f.importSite || '');
    if (!site) return null;
    return {
      site,
      type: FAMILLE[f.importType] ? f.importType : 'vetements',
      recherche: _url(String(f.importRecherche || '').replace('{q}', 'QQQ')) ? String(f.importRecherche).trim() : '',
      majoration: MAJORATION_DEFAUT,
    };
  };
const validerConfig = (d) => {
    const brut = String((d && d.importSite) || '').trim();
    if (!brut) return { ok: true, champs: { importSite: '', importType: '', importRecherche: '', importMajoration: null } };
    const site = _url(/^https?:\/\//i.test(brut) ? brut : 'https://' + brut);
    // ⚠ Un vrai NOM DE DOMAINE (« javascript:alert(1) » devenait « https://javascript:alert(1) », que la forme acceptait).
    let hote = '', port = '';
    try { const u = new URL(site); hote = u.hostname; port = u.port; } catch (e) { hote = ''; }
    if (!site || !/^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(hote) || port) return { ok: false, motif: 'import_site_invalide' };
    const type = String((d && d.importType) || '');
    if (!FAMILLE[type]) return { ok: false, motif: 'import_type_requis' };
    const rech = String((d && d.importRecherche) || '').trim();
    if (rech && (!_url(rech.replace('{q}', 'QQQ')) || rech.indexOf('{q}') < 0)) return { ok: false, motif: 'import_recherche_invalide' };
    return { ok: true, champs: { importSite: site, importType: type, importRecherche: rech, importMajoration: null } };
  };
const prixPropose = (cout, majoration) => {
    const c = Number(cout);
    if (!(c > 0)) return null;
    const m = Math.max(MAJORATION_MIN, Number(majoration) >= 1 ? Number(majoration) : majorationPour(c));
    let brut = c * m;
    // Le lissage (paliers seulement) : jamais sous le plafond d un palier déjà franchi.
    if (!(Number(majoration) >= 1)) MAJORATION_PALIERS.forEach((t) => { if (c >= t.sous) brut = Math.max(brut, t.sous * t.x); });
    const p = Math.ceil(brut * 100 - 1e-6) / 100;   // au cent SUPÉRIEUR
    // Le plus petit « ,99 » qui ne descend PAS sous coût × majoration. ⚠ `ceil(p) - 0,01` rendait 21,99 $ pour
    // 22,00 $ pile (10 $ × 2,2) : moins que les 120 % promis, chaque fois que le produit tombait sur un rond.
    return Math.max(0.99, Math.round((Math.ceil(Math.round((p + 0.01) * 100) / 100) - 0.01) * 100) / 100);
  };
const _r2 = (n) => Math.round(Number(n) * 100) / 100;
const estimer = (o) => {
    const d = (o && typeof o === 'object') ? o : {};
    const devise = _txt(d.devise, 3).toUpperCase() || 'CAD';
    const prix = Number(d.prix) > 0 && Number(d.prix) < 100000 ? _r2(d.prix) : null;
    const t = d.taux && Number(d.taux.taux) > 0 && Number(d.taux.taux) < 1000 ? Number(d.taux.taux) : null;
    const k = devise === 'CAD' ? 1 : t;
    const cout = (prix != null && k) ? _r2(prix * k) : null;
    const paliers = (Array.isArray(d.paliers) ? d.paliers : []).slice(0, 8).map((p) => {
      const min = parseInt(p && p.min, 10), pp = Number(p && p.prix);
      if (!(min >= 1) || !(pp > 0) || pp >= 100000) return null;
      const max = parseInt(p && p.max, 10);
      return { min, max: max >= min ? max : null, prix: _r2(pp), cout: k ? _r2(pp * k) : null,
        economie: prix ? Math.round((1 - pp / prix) * 1000) / 10 : 0 };
    }).filter(Boolean);
    const bas = paliers.length ? paliers[paliers.length - 1] : null;
    return {
      devise, prixFournisseur: prix, taux: devise === 'CAD' ? null : t, tauxDate: devise === 'CAD' ? '' : _txt(d.taux && d.taux.date, 10),
      cout, prix: prixPropose(cout, d.majoration), majoration: cout != null ? Math.max(MAJORATION_MIN, Number(d.majoration) >= 1 ? Number(d.majoration) : majorationPour(cout)) : null, paliers,
      qteMin: paliers.length ? paliers[0].min : 1,
      alerte: (bas && bas.economie >= 1) ? { min: bas.min, prix: bas.prix, cout: bas.cout, economie: bas.economie } : null,
    };
  };
const langueDe = (texte) => {
    const t = String(texte || '');
    const n = t.replace(/\s+/g, '').length;   // (2026-11-30) les ESPACES — « /s+/ » retirait les lettres « s »
    if (!n) return '';
    const cjk = (t.match(/[㐀-鿿豈-﫿]/g) || []).length;
    const kana = (t.match(/[぀-ヿ]/g) || []).length;
    const hangul = (t.match(/[가-힯]/g) || []).length;
    if (kana >= 3) return 'ja';
    if (hangul >= 3) return 'ko';
    if (cjk >= 2 && cjk / n > 0.05) return 'zh';
    const m = _sansAccent(t).split(/[^a-z]+/).filter(Boolean);
    let en = 0, fr = 0;
    m.forEach((x) => { if (MOTS_EN.has(x)) en++; if (MOTS_FR.has(x)) fr++; });
    if (/[àâçéèêëîïôûùüÿœ]/i.test(t)) fr += 2;
    if (en >= 2 && en > fr) return 'en';
    if (fr >= 2) return 'fr';
    return m.length >= 3 ? 'en' : '';
  };
const SYN_TAILLES = [
    ['XXS', ['xxs', '2xs', 'xx small', 'xxsmall']],
    ['XS', ['xs', 'x small', 'xsmall', 'extra small', 'tp', 'tres petit', 'tres petite']],
    ['S', ['s', 'small', 'petit', 'petite', 'p', 'sm']],
    ['M', ['m', 'medium', 'moyen', 'moyenne', 'med', 'md']],
    ['L', ['l', 'large', 'grand', 'grande', 'g', 'lg']],
    ['XL', ['xl', 'x large', 'xlarge', 'extra large', 'tg', 'tres grand', 'tres grande']],
    ['XXL', ['xxl', '2xl', 'xx large', 'xxlarge', 'ttg']],
    ['XXXL', ['xxxl', '3xl', 'xxx large']],
    ['4XL', ['4xl', 'xxxxl']],
    ['Taille unique', ['taille unique', 'tu', 'unique', 'one size', 'onesize', 'os', 'o s', 'one size fits all', 'osfa', 'u']],
  ];
const _tailleCanon = (t) => {
    const n = _normal(t);
    for (const [canon, syn] of SYN_TAILLES) if (syn.indexOf(n) >= 0) return canon;
    return null;
  };
const tailleStandard = (t) => {
    const s = _txt(t, 40).trim();
    if (!s) return '';
    const c = _tailleCanon(s);
    if (c) return c;
    let m = /^(?:(?:eu|us|uk|fr|ca|taille|size)[ .:]*)?([0-9]{1,3}(?:[.,]5)?)(?: ?(?:eu|us|uk|fr|ca))?$/i.exec(s);
    if (m) return m[1].replace('.', ',');
    m = /^([0-9]+(?:[.,][0-9]+)?) ?(cm|mm|m|in|inch|inches|po|")$/i.exec(s);
    if (m) { const u = m[2].toLowerCase(); return m[1].replace('.', ',') + ' ' + (/^(in|inch|inches|")$/.test(u) ? 'po' : u); }
    if (/^[0-9]*x{0,4}[sml]$/i.test(s)) return s.toUpperCase();
    return s.length <= 12 ? s.charAt(0).toUpperCase() + s.slice(1) : '';
  };
const mapperTailles = (brutes, connues) => {
    const kn = (connues || []).map(String);
    const parNormal = {}; kn.forEach((k) => { parNormal[_normal(k)] = k; });
    const trouvees = [], inconnues = [];
    (brutes || []).forEach((b) => {
      const s = _txt(b, 40);
      if (!s) return;
      let k = parNormal[_normal(s)];
      if (!k) {
        const c = _tailleCanon(s);
        if (c) {
          k = parNormal[_normal(c)];
          // les formes équivalentes de notre côté (XXL / 2XL, Taille unique / TU / Unique / One size)
          if (!k) { const syn = (SYN_TAILLES.find((x) => x[0] === c) || [0, []])[1]; for (const sy of syn) { if (parNormal[sy]) { k = parNormal[sy]; break; } } }
        }
      }
      // « 6 (US) », « 38 EU », « 2 / 4 » : le premier nombre, s'il est l'une de nos tailles
      if (!k) { const m = /^(\d{1,2})(\s|$|\/|\()/.exec(s.trim()); if (m && parNormal[m[1]]) k = parNormal[m[1]]; }
      if (k) { if (trouvees.indexOf(k) < 0) trouvees.push(k); }
      else if (inconnues.indexOf(s) < 0) inconnues.push(s);
    });
    // dans l'ordre de NOTRE référentiel (XS, S, M… et non l'ordre du site)
    trouvees.sort((a, b) => kn.indexOf(a) - kn.indexOf(b));
    return { tailles: trouvees, inconnues: inconnues.slice(0, 20) };
  };
const EN_FR = {
    black: 'noir', white: 'blanc', 'off white': 'blanc casse', ivory: 'ivoire', cream: 'creme', ecru: 'ecru', beige: 'beige',
    sand: 'sable', tan: 'camel', camel: 'camel', taupe: 'taupe', brown: 'brun', chocolate: 'chocolat', coffee: 'cafe', mocha: 'moka',
    grey: 'gris', gray: 'gris', 'heather grey': 'gris chine', 'heather gray': 'gris chine', charcoal: 'charbon', silver: 'argent',
    navy: 'marine', 'navy blue': 'bleu marine', blue: 'bleu', 'light blue': 'bleu pale', 'sky blue': 'bleu ciel', 'royal blue': 'bleu royal',
    indigo: 'indigo', denim: 'denim', teal: 'sarcelle', turquoise: 'turquoise', red: 'rouge', burgundy: 'bourgogne', wine: 'bordeaux',
    maroon: 'bordeaux', pink: 'rose', 'light pink': 'rose pale', 'hot pink': 'rose vif', fuchsia: 'fuchsia', blush: 'rose poudre',
    purple: 'violet', violet: 'violet', lilac: 'lilas', lavender: 'lavande', plum: 'prune', mauve: 'mauve', green: 'vert',
    'olive green': 'vert olive', olive: 'olive', khaki: 'kaki', sage: 'sauge', mint: 'menthe', emerald: 'emeraude', forest: 'vert foret',
    yellow: 'jaune', mustard: 'moutarde', gold: 'or', orange: 'orange', rust: 'rouille', coral: 'corail', peach: 'peche',
    multi: 'multicolore', multicolor: 'multicolore', multicolour: 'multicolore', floral: 'fleuri', leopard: 'leopard', striped: 'raye', stripe: 'raye',
    natural: 'naturel', nude: 'nude', terracotta: 'terracotta', copper: 'cuivre', bronze: 'bronze', champagne: 'champagne',
  };
const _poidsTexte = (s) => {
    const m = /(?:poids(?: net)?|net weight|weight|peso)[^0-9]{0,12}([0-9]+(?:[.,][0-9]+)?)[   ]?(kg|g|grammes?|grams?|gr|oz|lbs?)(?![a-z])/i.exec(String(s || ''));
    if (!m) return null;
    const v = parseFloat(m[1].replace(',', '.')), u = m[2].toLowerCase();
    const g = u === 'kg' ? v * 1000 : (u === 'oz' ? v * 28.3495 : (/^lb/.test(u) ? v * 453.592 : v));
    return (g > 0 && g < 100000) ? Math.round(g * 10) / 10 : null;
  };
const variantesDe = (f) => {
    const V = (Array.isArray(f && f.variantes) ? f.variantes : []).filter((v) => v && v.id);
    if (V.length) return V;
    const tl = ((f && f.tailles) || []).length ? f.tailles : [''], cl = ((f && f.couleurs) || []).length ? f.couleurs : [''];
    const o = [];
    tl.forEach((t) => cl.forEach((c) => { if (o.length < 120) o.push({ id: 'c' + o.length, taille: t, couleur: c, tailleF: '', couleurF: '', prix: (f && f.prixFournisseur != null) ? f.prixFournisseur : null, dispo: true }); }));
    return o;
  };
const poidsTexte = (s) => _poidsTexte(s);
const mapperCouleurs = (brutes, connues) => {
    const noms = (connues || []).map((c) => (typeof c === 'string' ? c : c && c.nom)).filter(Boolean);
    const parNormal = {}; noms.forEach((n) => { const k = _normal(n); if (!(k in parNormal)) parNormal[k] = n; });
    const trouvees = [], inconnues = [];
    (brutes || []).forEach((b) => {
      const s = _txt(b, 40);
      if (!s) return;
      /* (2026-12-03, sa réponse : « le métal et la pierre, ce sont des choix ») une couleur À DEUX CHOIX (« Gold / Ruby »,
         lue chez le fournisseur quand le produit a deux options de couleur) se ramène partie par partie et reste
         une seule couleur de la fiche : « Or / Rouge ». La partie inconnue garde son nom. */
      if (s.indexOf(' / ') > 0) {
        const PIERRES = { ruby: 'Rubis', sapphire: 'Saphir', emerald: 'Émeraude', amethyst: 'Améthyste', pearl: 'Perle', opal: 'Opale',
          garnet: 'Grenat', topaz: 'Topaze', crystal: 'Cristal', diamond: 'Diamant', jade: 'Jade', onyx: 'Onyx', citrine: 'Citrine',
          peridot: 'Péridot', aquamarine: 'Aigue-marine', 'rose quartz': 'Quartz rose', zircon: 'Zircon', 'cubic zirconia': 'Zircon',
          moonstone: 'Pierre de lune', 'rose gold': 'Or rose', 'white gold': 'Or blanc', 'yellow gold': 'Or jaune', silver: 'Argent', gold: 'Or' };
        const j = s.split(' / ').map((x) => { const nx = _normal(x);
          return parNormal[nx] || parNormal[EN_FR[nx] || ''] || PIERRES[nx] || mapperCouleurs([x], connues).couleurs[0] || _txt(x, 20); }).join(' / ');
        if (trouvees.indexOf(j) < 0) trouvees.push(j);
        return;
      }
      const n = _normal(s);
      let k = parNormal[n] || parNormal[EN_FR[n] || ''];
      /* (2026-12-28, sa demande : « la détection lors de l'importation doit en tenir compte ») UN MÉLANGE : « Red and White », « Noir/Blanc »,
         « Black White » → « rouge et blanc »… Chaque partie doit être une de nos couleurs ; sinon, la règle d'avant. */
      if (!k) {
        const une = (x) => { const m = _normal(x); return parNormal[m] || parNormal[EN_FR[m] || ''] || ''; };
        let bouts = s.split(/\s*(?:[\/+&,;|]|\s-\s|\s(?:et|and|avec|with|y|e|und)\s)\s*/i).filter(Boolean);
        if (bouts.length === 1 && /^\S+[ -]\S+$/.test(s) && /(^|[ -])(black|white|noir|blanc)([ -]|$)/i.test(s) && !/\b(off|or|gold)\b/i.test(s)) bouts = s.split(/[ -]/);
        const l = bouts.map(une);
        if (l.length > 1 && l.length < 5 && l.every(Boolean)) { const u = l.filter((x, i) => l.indexOf(x) === i); k = u.length > 1 ? u.slice(0, -1).join(', ') + ' et ' + u[u.length - 1] : u[0]; }
      }
      if (!k) {
        // « Dark Indigo », « Bleu nuit chiné » : un mot (ou deux) connu de notre référentiel, du plus long au plus court
        const mots = n.split(' ');
        for (let len = Math.min(3, mots.length); len >= 1 && !k; len--) {
          for (let i = 0; i + len <= mots.length && !k; i++) {
            const g = mots.slice(i, i + len).join(' ');
            k = parNormal[g] || parNormal[EN_FR[g] || ''];
          }
        }
      }
      if (k) { if (trouvees.indexOf(k) < 0) trouvees.push(k); }
      else if (inconnues.indexOf(s) < 0) inconnues.push(s);
    });
    return { couleurs: trouvees, inconnues: inconnues.slice(0, 20) };
  };
const lireComposition = (...textes) => {
    const F = (typeof Fibres !== 'undefined') ? Fibres : null;
    const lex = (F && F.MOTS_FIBRES) || [];
    const fibre = (mot) => {
      const n = _sansAccent(mot).replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
      if (!n) return null;
      for (const [cle, mots] of lex) {
        for (const m of mots) {
          const mm = _sansAccent(m);
          if (n === mm || n.indexOf(mm + ' ') === 0 || n.endsWith(' ' + mm) || n.indexOf(' ' + mm + ' ') >= 0) return cle;
        }
      }
      return null;
    };
    for (const t of textes) {
      const s = String(t || '');
      if (!s) continue;
      const rx = /(\d{1,3}(?:[.,]\d+)?)\s?%\s?([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’ -]{1,30}?)(?=\s*(?:[,;\/+.\n)]|\bet\b|\band\b|&|\d|$))/g;
      let m;
      const parts = [];
      while ((m = rx.exec(s))) parts.push({ pct: Math.round(parseFloat(m[1].replace(',', '.'))), mot: m[2].trim(), brut: m[0].trim() });
      // On garde la première suite qui totalise 100 % (une description peut citer deux matières : corps et doublure).
      for (let i = 0; i < parts.length; i++) {
        let total = 0;
        for (let j = i; j < parts.length && total < 100; j++) {
          total += parts[j].pct;
          if (total === 100) {
            const suite = parts.slice(i, j + 1);
            const cles = suite.map((p) => fibre(p.mot));
            const brut = suite.map((p) => p.brut).join(', ');
            if (F && F.resumeComposition && cles.every(Boolean)) {
              const r = F.resumeComposition(suite.map((p, k) => ({ fibre: cles[k], pct: p.pct })));
              if (r) return { texte: r, sur: true, brut };
            }
            return { texte: brut.slice(0, 200), sur: false, brut };
          }
        }
      }
    }
    return { texte: '', sur: false, brut: '' };
  };
const MOTS_EN = new Set(['the', 'and', 'with', 'this', 'for', 'your', 'our', 'is', 'made', 'from', 'features', 'perfect', 'wear', 'fit', 'designed']);
const MOTS_FR = new Set(['le', 'la', 'les', 'et', 'avec', 'pour', 'votre', 'notre', 'est', 'fait', 'une', 'des', 'du', 'parfait', 'coupe']);
const descPropre = (s, noms) => {
    let t = String(s || '').replace(/\r/g, '');
    t = t.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}\u{25A0}-\u{25FF}\u{2700}-\u{27BF}\u{FE0F}\u{200D}\u{2022}\u{2023}\u{2043}\u{2219}\u{00B7}✓✔★☆♥♡❤❥➤►▶▪▫◆◇●○■□]+/gu, '\n');
    const marques = (Array.isArray(noms) ? noms : []).map((n) => String(n || '').trim()).filter((n) => n.length >= 3);
    const rx = marques.map((n) => n.replace(/[^0-9A-Za-zÀ-ÿ ]/g, '').trim().split(/ +/).join(' *')).filter(Boolean).join('|');
    const lignes = t.split('\n').map((l) => {
      let x = l.replace(/\s+/g, ' ').trim();
      if (rx) {
        x = x.replace(new RegExp(' *[-–—|:,] *(?:' + rx + ')[.]? *$', 'i'), '')
          .replace(new RegExp('^(?:' + rx + ') *[-–—|:,] *', 'i'), '');
        if (new RegExp('^(?:' + rx + ')[.]?$', 'i').test(x)) x = '';
      }
      return x.replace(/^[-–—:;,.\s]+/, '').trim();
    }).filter(Boolean);
    return lignes.join('\n').slice(0, 4000);
  };
const MES_ACC = {
    collier: ['longueur', 'rallonge', 'pendentif', 'pendentifL'], bracelet: ['longueur', 'rallonge', 'largeur'],
    boucles: ['hauteur', 'largeur'], bague: ['diametre', 'largeur'], sac: ['largeur', 'hauteur', 'profondeur', 'anse'],
    ceinture: ['longueur', 'largeur'], chapeau: ['tour', 'bord'], foulard: ['longueur', 'largeur'],
    // (2026-12-07, n° 58) + montre, lunettes, broche, cheveux, gants ; « accessoire » pour tout le reste
    montre: ['boitier', 'longueur', 'largeur'], lunettes: ['verre', 'pont', 'branche'], broche: ['hauteur', 'largeur'],
    cheveux: ['longueur', 'largeur'], gants: ['tour', 'longueur'], accessoire: ['longueur', 'largeur', 'hauteur'],
  };
const typeAccessoire = (texte) => {
    const t = _normal(texte);
    if (/watch(es)?|montres?/.test(t)) return 'montre';
    if (/glasses|sunglass|eyewear|lunettes?/.test(t)) return 'lunettes';
    if (/hair ?(clip|pin|band|tie|claw)|scrunchie|barrette|headband|chouchou|pince a cheveux|serre tete/.test(t)) return 'cheveux';
    if (/brooch|broches?|epinglette/.test(t)) return 'broche';
    if (/gloves?|mittens?|gants?|mitaines?/.test(t)) return 'gants';
    if (/earring|boucles? d ?oreille|\bstuds?\b|\bhoops?\b|creole|\bpuces?\b/.test(t)) return 'boucles';
    if (/necklace|collier|choker|sautoir|pendant|pendentif/.test(t)) return 'collier';
    if (/bracelet|bangle|\bjonc\b|anklet|cheville/.test(t)) return 'bracelet';
    if (/\brings?\b|\bbagues?\b/.test(t)) return 'bague';
    if (/\bbags?\b|\bsacs?\b|purse|\btote\b|clutch|pochette|backpack|sacoche|handbag/.test(t)) return 'sac';
    if (/\bbelts?\b|ceinture/.test(t)) return 'ceinture';
    if (/\bhats?\b|chapeau|\bcaps?\b|tuque|beanie|casquette|beret|capeline|bucket/.test(t)) return 'chapeau';
    if (/scarf|scarves|foulard|echarpe|shawl|chale|bandana/.test(t)) return 'foulard';
    if (/\bchains?\b|chaine/.test(t)) return 'collier';
    return '';
  };
const _enCm = (n, u) => {
    const v = parseFloat(String(n).replace(',', '.')); if (!(v > 0)) return null;
    const k = /^mm/i.test(u) ? 0.1 : (/^(in|inch|inches|")$/i.test(u) ? 2.54 : 1);
    const cm = Math.round(v * k * 10) / 10;
    return cm > 0 && cm <= 300 ? cm : null;
  };
const lireMesuresAcc = (type, texte) => {
    if (!MES_ACC[type]) return {};
    const s = String(texte || '').replace(/[-_]/g, ' ').replace(/(\d) (\d)/g, '$1.$2');
    const o = {}, U = '(cm|mm|inches|inch|in|")';
    // « 30 x 20 x 10 cm » / « 12x8mm »
    const d3 = new RegExp('(\\d+(?:[.,]\\d+)?) ?[x×] ?(\\d+(?:[.,]\\d+)?)(?: ?[x×] ?(\\d+(?:[.,]\\d+)?))? ?' + U, 'i').exec(s);
    const nums = [];
    const rx = new RegExp('(\\d+(?:[.,]\\d+)?) ?' + U + '(?![a-z])', 'gi');
    let m;
    while ((m = rx.exec(s))) {
      const cm = _enCm(m[1], m[2]); if (cm == null) continue;
      const apres = s.slice(m.index + m[0].length, m.index + m[0].length + 28).toLowerCase(), avant = s.slice(Math.max(0, m.index - 4), m.index);
      nums.push({ cm, ext: /^ ?(extension|extender|rallonge|ext)/.test(apres) || /\+ ?$/.test(avant), mm: /^mm/i.test(m[2]) });
    }
    const ext = nums.find((x) => x.ext), libres = nums.filter((x) => !x.ext);
    if (type === 'collier') {
      const l = libres.filter((x) => x.cm >= 30 && x.cm <= 130).sort((a, b) => b.cm - a.cm)[0];
      if (l) o.longueur = l.cm;
      if (ext && ext.cm < 30) o.rallonge = ext.cm;
      if (d3 && _enCm(d3[1], d3[4]) < 10) { o.pendentif = _enCm(d3[1], d3[4]); o.pendentifL = _enCm(d3[2], d3[4]); }
      else { const p = libres.find((x) => x.cm < 8); if (p) o.pendentif = p.cm; }
    } else if (type === 'bracelet') {
      const l = libres.find((x) => x.cm >= 12 && x.cm <= 32); if (l) o.longueur = l.cm;
      if (ext && ext.cm < 12) o.rallonge = ext.cm;
      const w = libres.find((x) => x.cm < 5 && x !== l); if (w) o.largeur = w.cm;
    } else if (type === 'boucles') {
      if (d3) { o.hauteur = _enCm(d3[1], d3[4]); o.largeur = _enCm(d3[2], d3[4]); }
      else { const h = libres.find((x) => x.cm < 15); if (h) o.hauteur = h.cm; }
    } else if (type === 'bague') {
      const dm = /(?:diam[eè]tre|diameter|inner)[^0-9]{0,15}(\d+(?:[.,]\d+)?) ?(mm|cm)/i.exec(s);
      if (dm) o.diametre = _enCm(dm[1], dm[2]);
      const w = libres.find((x) => x.mm && x.cm <= 2 && x.cm !== o.diametre); if (w) o.largeur = w.cm;
    } else if (type === 'sac') {
      if (d3) { o.largeur = _enCm(d3[1], d3[4]); o.hauteur = _enCm(d3[2], d3[4]); if (d3[3]) o.profondeur = _enCm(d3[3], d3[4]); }
      const an = /(?:strap|bandouli[eè]re|anse|handle)[^0-9]{0,20}(\d+(?:[.,]\d+)?) ?(cm|mm|in|inch|")/i.exec(s);
      if (an) o.anse = _enCm(an[1], an[2]);
    } else if (type === 'ceinture' || type === 'foulard') {
      if (d3) { o.longueur = Math.max(_enCm(d3[1], d3[4]), _enCm(d3[2], d3[4])); o.largeur = Math.min(_enCm(d3[1], d3[4]), _enCm(d3[2], d3[4])); }
      else { const l = libres.sort((a, b) => b.cm - a.cm); if (l[0] && l[0].cm >= 40) o.longueur = l[0].cm; if (l[1] && l[1].cm < 20) o.largeur = l[1].cm; }
    } else if (type === 'montre') {
      // (n° 58) « case 38mm », « boîtier 36 mm »
      const bt = /(?:case|boitier|bo[iî]tier|dial)[^0-9]{0,15}(\d+(?:[.,]\d+)?) ?(mm|cm)/i.exec(s);
      if (bt) o.boitier = _enCm(bt[1], bt[2]);
      const l = libres.find((x) => x.cm >= 12 && x.cm <= 30); if (l) o.longueur = l.cm;
    } else if (type === 'broche') {
      if (d3) { o.hauteur = _enCm(d3[1], d3[4]); o.largeur = _enCm(d3[2], d3[4]); }
    } else if (type === 'cheveux' || type === 'accessoire') {
      if (d3) { o.longueur = _enCm(d3[1], d3[4]); o.largeur = _enCm(d3[2], d3[4]); if (d3[3] && type === 'accessoire') o.hauteur = _enCm(d3[3], d3[4]); }
    } else if (type === 'chapeau') {
      const tr = /(?:circumference|tour de t[eê]te|head)[^0-9]{0,15}(\d+(?:[.,]\d+)?) ?(cm|in|inch|")/i.exec(s);
      if (tr) o.tour = _enCm(tr[1], tr[2]);
      const bd = /(?:brim|bord)[^0-9]{0,15}(\d+(?:[.,]\d+)?) ?(cm|mm|in|inch|")/i.exec(s);
      if (bd) o.bord = _enCm(bd[1], bd[2]);
    }
    Object.keys(o).forEach((k) => { if (!(o[k] > 0) || MES_ACC[type].indexOf(k) < 0) delete o[k]; });
    return o;
  };
const mesuresFiche = (f, tailles) => {
    const m = f && f.mesures; if (!m || !MES_ACC[m.type]) return null;
    const base = Object.assign({}, m.v || {}), out = {};
    // (2026-12-03) un accessoire sans taille : une seule ligne, « TU » (taille unique)
    ((tailles && tailles.length) ? tailles : ['TU']).forEach((t) => {
      const r = Object.assign({}, base);
      const lt = /^ *(\d+(?:[.,]\d+)?) ?(cm|mm|in|inch|inches|") *$/i.exec(String(t));
      if (lt && ['collier', 'bracelet', 'ceinture'].indexOf(m.type) >= 0) { const cm = _enCm(lt[1], lt[2]); if (cm) r.longueur = cm; }
      if (Object.keys(r).length) out[t] = r;
    });
    return Object.keys(out).length ? { type: m.type, unite: 'cm', tailles: out } : null;
  };
const normaliser = (brut, ctx) => {
    const b = (brut && typeof brut === 'object') ? brut : {};
    const c = ctx || {};
    const t = mapperTailles(Array.isArray(b.tailles) ? b.tailles.slice(0, 40) : [], c.tailles);
    const co = mapperCouleurs(Array.isArray(b.couleurs) ? b.couleurs.slice(0, 40) : [], c.couleurs);
    // (2026-12-03, sa demande) la photo du fournisseur pour chacune de NOS couleurs (la photo par couleur de la fiche)
    const photosCouleur = {};
    const ic = (b.imagesCouleur && typeof b.imagesCouleur === 'object') ? b.imagesCouleur : {};
    Object.keys(ic).slice(0, 30).forEach((k) => {
      const nous = mapperCouleurs([k], c.couleurs).couleurs[0], u = _url(ic[k]);
      if (nous && u && !photosCouleur[nous]) photosCouleur[nous] = u;
    });
    /* (2026-12-07, sa remarque sur le collier Ason : Steel/Gold devenus vert/noir, « noir » sans photo) la MÊME photo, rangée
       sous le nom de la couleur CHEZ LE FOURNISSEUR (la clé couleurF des variantes) : elle suit l'association qu'on choisit
       ensuite (Steel → Argent), au lieu de se perdre quand la couleur n'existe pas chez nous. */
    const photosCouleurF = {};
    Object.keys(ic).slice(0, 40).forEach((k) => { const kk = _txt(k, 40), u = _url(ic[k]); if (kk && u && !photosCouleurF[kk]) photosCouleurF[kk] = u; });
    // (2026-12-03) sans émojis, sans le nom du fournisseur ni de son site (asonjewelry.com → « Asonjewelry »)
    const hote = (() => { try { return new URL(String(b.url || '')).hostname.replace(/^www\./, '').split('.')[0]; } catch (e) { return ''; } })();
    const desc = _txt(descPropre(b.description, [c.fournisseur, b.marque, hote]), 4000);
    /* (2026-12-03, sa demande : « le poids doit être mis aussi, ou estimé ») le poids d'UNE pièce : celui que le site
       publie (Shopify : grams), sinon celui écrit dans la description (« Poids : 10 g », « Weight: 0.5 oz »). L'estimation,
       s'il n'y a ni l'un ni l'autre, vient de la rédaction (pont.js _impRediger). */
    const poidsLu = (() => {
      const n = Number(b.poidsG);
      if (n > 0 && n < 100000) return { g: Math.round(n * 10) / 10, src: 'fournisseur' };
      const g = _poidsTexte(String(b.description || '') + ' ' + String(b.extrait || ''));
      return g ? { g, src: 'description' } : null;
    })();
    const compo = lireComposition(b.composition, desc, b.extrait);
    /* (2026-12-20, « chaque fiche indique la composition, il faut la respecter ») Un bijou n'a pas de pourcentages : sa
       composition DÉCLARÉE par le fournisseur (« Acier inoxydable, plaqué or 18 carats », lue dans ses caractéristiques)
       est gardée telle quelle quand aucune composition en % n'a été trouvée — sûre si chaque matière a été reconnue. */
    if (!compo.texte && _txt(b.compositionMatiere, 200)) { compo.texte = _txt(b.compositionMatiere, 200); compo.sur = b.compositionMatiereSure === true; }
    const devise = _txt(b.devise, 3).toUpperCase();
    const prix = Number(b.prix) > 0 && Number(b.prix) < 100000 ? Math.round(Number(b.prix) * 100) / 100 : null;
    // (8.33.2) Une devise étrangère se convertit au taux de la Banque du Canada (c.taux) ; sans taux, rien n'est proposé.
    const est = estimer({ prix, devise: devise || 'CAD', paliers: b.paliers, majoration: c.majoration, taux: c.taux });
    const langue = langueDe((b.titre || '') + ' ' + desc.slice(0, 600));
    /* (2026-12-03, sa demande : « choisir les tailles et couleurs disponibles, avec les quantités ») LES VARIANTES du
       fournisseur, leurs noms ramenés aux NÔTRES quand on les connaît (l'inconnue garde le sien). */
    const nomT = {}, nomC = {};
    const variantes = (Array.isArray(b.variantes) ? b.variantes : []).slice(0, 120).map((v) => {
      const vt = _txt(v && v.taille, 40), vc = _txt(v && v.couleur, 40);
      if (vt && !(vt in nomT)) nomT[vt] = (mapperTailles([vt], c.tailles).tailles[0]) || vt;
      if (vc && !(vc in nomC)) nomC[vc] = (mapperCouleurs([vc], c.couleurs).couleurs[0]) || vc;
      return { id: _txt(v && v.id, 60), taille: vt ? nomT[vt] : '', couleur: vc ? nomC[vc] : '', tailleF: vt, couleurF: vc,
        prix: Number(v && v.prix) > 0 ? Math.round(Number(v.prix) * 100) / 100 : prix, dispo: !(v && v.dispo === false) };
    }).filter((v) => v.id);
    return {
      url: _url(b.url),
      plateforme: _txt(b.plateforme, 20),
      nom: _txt(b.titre, 160),
      description: desc,
      poidsG: poidsLu ? poidsLu.g : null, poidsSource: poidsLu ? poidsLu.src : '',
      // (2026-12-03) les mesures d'un accessoire, lues chez le fournisseur (type reconnu au nom)
      mesures: (() => {
        const ty = typeAccessoire((b.titre || '') + ' ' + String(b.url || '').split('/').pop());
        return ty ? { type: ty, v: lireMesuresAcc(ty, (b.titre || '') + ' ' + String(b.url || '').split('/').pop() + ' ' + String(b.description || '')) } : null;
      })(),
      marque: _txt(b.marque, 60),
      ref: _txt(b.sku, 60),
      prixFournisseur: prix,
      devise,
      // le coût est en NOTRE devise : converti au taux de la Banque du Canada, ou absent (jamais un dollar US pris pour un canadien)
      cout: est.cout,
      prix: est.prix,
      taux: est.taux, tauxDate: est.tauxDate,
      paliers: est.paliers, qteMin: est.qteMin, alerte: est.alerte,
      langue,
      tailles: t.tailles, taillesInconnues: t.inconnues,
      couleurs: co.couleurs, couleursInconnues: co.inconnues, photosCouleur, photosCouleurF,
      composition: compo.texte, compositionSure: compo.sur,
      anglais: langue === 'en',
      images: (Array.isArray(b.images) ? b.images : []).map(_url).filter(Boolean).slice(0, 12),
      variantes, idProduit: _txt(b.idProduit, 40),
      prixAvant: Number(b.prixAvant) > 0 && Number(b.prixAvant) < 100000 ? Math.round(Number(b.prixAvant) * 100) / 100 : null,
    };
  };
const manquants = (e) => {
    const f = (e && e.fiche) || {};
    const m = [];
    if (!e || !e.categorie) m.push('categorie');
    if (!f.nom) m.push('nom');
    if (!(f.photos || []).length) m.push('photo');
    if (!(f.cout > 0)) m.push('cout');
    if (!(f.prix > 0)) m.push('prix');
    if (!(f.tailles || []).length) m.push('tailles');
    if (!couleursDe(e).length) m.push('couleurs');   // (2026-12-07) les couleurs associées comptent
    // le stock, toujours ; le poids seulement s'il n'est ni lu ni estimé (2026-12-03)
    if (!(f.poidsG > 0)) m.push('poids');
    m.push('stock');
    return m;
  };
const _lire = () => {
    try { const v = JSON.parse(localStorage.getItem(LS) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  };
const _ecrireLocal = (arr) => { try { localStorage.setItem(LS, JSON.stringify(arr)); } catch (e) {} };
const _nuage = async (e) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.configListUpsert) return true;
    try { return !!(await TursoDB.configListUpsert(CFG_CLE, e)); } catch (x) { return false; }
  };
const _nuageRetirer = async (id) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.configListRemove) return true;
    try { return !!(await TursoDB.configListRemove(CFG_CLE, id)); } catch (x) { return false; }
  };
const getFiches = () => _lire();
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
      // (2027-01-02) le fond de la photo de bijou refaite : les photos suivantes du produit le reprennent
      fondBijou: /^[a-z]{3,12}$/.test(String(x.fondBijou || '')) ? String(x.fondBijou) : '',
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
const retirerCoeur = async (id) => {
    const arr = _lire();
    const i = arr.findIndex((x) => x && x.id === String(id || ''));
    if (i < 0) return { ok: false, motif: 'introuvable' };
    const [e] = arr.splice(i, 1);
    _ecrireLocal(arr);
    const ok = await _nuageRetirer(e.id);
    if (!ok) { const a2 = _lire(); a2.splice(Math.min(i, a2.length), 0, e); _ecrireLocal(a2); return { ok: false, motif: 'nuage' }; }
    return { ok: true };
  };
const _cleF = (v) => String((v && (v.couleurF || v.couleur)) || '');
const couleurNotre = (e, v) => {
    const f = (e && e.fiche) || {}, a = (e && e.couleursAssoc) || {}, k = _cleF(v);
    if (k && Object.prototype.hasOwnProperty.call(a, k)) return a[k] || '';
    return (v && v.couleur && (f.couleurs || []).indexOf(v.couleur) >= 0) ? v.couleur : '';
  };
const lignesCouleurs = (e) => {
    const f = (e && e.fiche) || {}, pc = (e && e.photoCouleur) || {}, pf = f.photosCouleurF || {}, pn = f.photosCouleur || {};
    const vu = {}, out = [];
    variantesDe(f).forEach((v) => {
      const k = _cleF(v); if (!k || vu[k]) return; vu[k] = true;
      const auto = (v.couleur && (f.couleurs || []).indexOf(v.couleur) >= 0) ? v.couleur : '';
      const notre = couleurNotre(e, v);
      const photoAuto = pf[k] || (notre && pn[notre]) || (auto && pn[auto]) || '';
      out.push({ cle: k, notre, auto, photo: pc[k] || photoAuto, photoAuto, choisie: !!pc[k] });
    });
    return out.slice(0, 40);
  };
const couleursDe = (e) => {
    const f = (e && e.fiche) || {}, l = [];
    variantesDe(f).forEach((v) => { const n = couleurNotre(e, v); if (n && l.indexOf(n) < 0) l.push(n); });
    return l.length ? l : (f.couleurs || []).slice();
  };
const _commandees = (e, cle) => {
    const f = (e && e.fiche) || {}, c = (e && e.commande) || {};
    const l = [];
    // seulement les noms de NOTRE référentiel (l'inconnue reste signalée par l'avis, jamais posée telle quelle) —
    // une couleur du fournisseur ASSOCIÉE à l'une des nôtres compte sous la nôtre (2026-12-07)
    const connus = f.tailles || [];
    variantesDe(f).forEach((v) => {
      if (!(c[v.id] > 0)) return;
      const n = cle === 'couleur' ? couleurNotre(e, v) : ((v.taille && connus.indexOf(v.taille) >= 0) ? v.taille : '');
      if (n && l.indexOf(n) < 0) l.push(n);
    });
    return l.length ? l : null;
  };
const _nomCourt = (s, max) => {
    const t = String(s || '').replace(/\s+/g, ' ').trim();
    if (t.length <= max) return t;
    const net = (x) => x.replace(/[\s,;:|–—-]+$/, '').trim();
    const sansPar = t.replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
    if (sansPar.length <= max) return sansPar;
    let out = '';
    for (const m of sansPar.split(/\s*(?:,(?!\d)|;|\||\s[-–—]\s)\s*/)) {
      if (!m) continue;
      const c = out ? out + ', ' + m : m;
      if (c.length > max) break;
      out = c;
    }
    if (out.length >= Math.min(25, max / 2)) return net(out);
    let w = sansPar.slice(0, max + 1);
    const k = w.lastIndexOf(' ');
    w = k > 0 ? w.slice(0, k) : w.slice(0, max);
    for (let i = 0; i < 3; i++) w = w.replace(/\s+(de|du|des|d[’']|à|au|aux|et|en|avec|pour|sur|la|le|les|l[’']|un|une|ou|with|and|for|of|the|in)$/i, '');
    return net(w).slice(0, max);
  };
const prefill = (e, fournisseur) => {
    const f = Object.assign({}, (e && e.fiche) || {});
    /* (2026-12-03, sa capture : « Poids : 10 g » écrit dans la description, le champ resté vide) une fiche préparée
       avant la lecture du poids : il se relit ici, dans la description gardée. */
    if (!(f.poidsG > 0)) { const g = _poidsTexte(f.description); if (g) { f.poidsG = g; f.poidsSource = 'description'; } }
    const tailles = (_commandees(e, 'taille') || f.tailles || []).filter((t) => (e.sansTailles || []).indexOf(t) < 0);
    // (2026-12-03) aucune taille (un bijou) : « TU », la taille unique du référentiel — sans taille, pas de stock
    if (!tailles.length) tailles.push('TU');
    const couleurs = (_commandees(e, 'couleur') || couleursDe(e)).filter((t) => (e.sansCouleurs || []).indexOf(t) < 0);
    // la couleur d'une variante pour le stock : la nôtre ; une variante SANS couleur prend la seule couleur du produit
    const coDe = (v) => couleurNotre(e, v) || (!_cleF(v) && couleurs.length === 1 ? couleurs[0] : '');
    const photos = (f.photos && f.photos.length ? f.photos : (f.images || []).slice(0, 6));
    const avis = [];
    if (f.poidsG > 0 && f.poidsSource === 'estime') avis.push({ cle: 'poidsEstime', valeurs: [String(Math.round(f.poidsG))] });
    if ((f.taillesInconnues || []).length) avis.push({ cle: 'tailles', valeurs: f.taillesInconnues });
    if ((f.couleursInconnues || []).length) avis.push({ cle: 'couleurs', valeurs: f.couleursInconnues });
    if (f.devise && f.devise !== 'CAD' && f.prixFournisseur) {
      // (8.33.2) converti : on DIT le taux et sa date, pour que le coût se vérifie ; sinon, on dit qu'il manque
      // valeurs BRUTES (nombres, devise, date) : la fenêtre les met en forme dans la langue de l'écran
      if (f.taux && f.cout) avis.push({ cle: 'deviseConvertie', valeurs: [String(f.prixFournisseur), f.devise, String(f.taux), f.tauxDate || '', String(f.cout)] });
      else avis.push({ cle: 'devise', valeurs: [f.prixFournisseur + ' ' + f.devise] });
    }
    if (f.alerte) avis.push({ cle: 'palier', valeurs: [String(f.alerte.min), String(f.alerte.prix), f.devise || 'CAD', String(f.alerte.economie)] });
    if (f.qteMin > 1) avis.push({ cle: 'qteMin', valeurs: [String(f.qteMin)] });
    if (f.traduit) avis.push({ cle: 'traduit', valeurs: [f.traduit] });
    if (f.composition && !f.compositionSure) avis.push({ cle: 'composition', valeurs: [f.composition] });
    if (f.anglais && !f.traduit) avis.push({ cle: 'anglais', valeurs: [] });
    return {
      name: _nomCourt(f.nom, 70),
      category: e.categorie || '',
      // (2026-12-03) une fiche préparée avant le nettoyage : ses emojis et le nom du site retirés ici aussi
      description: descPropre(f.description || '', [fournisseur && fournisseur.nom, f.marque]),
      brand: f.marque || '',
      supplierId: e.fournisseurId || '',
      acquisitionCost: f.cout || null,
      price: f.prix || null,
      // (2026-12-03) des quantités choisies : la fiche ne garde que les tailles et couleurs COMMANDÉES
      sizes: tailles,
      colors: couleurs,
      /* (2026-12-03, sa demande : « le stock par variante peut se remplir selon les quantités choisies ») la clé du stock
         est « taille-couleur » ; une variante sans taille prend la seule taille du produit (TU d'un bijou). */
      stockLoc: (() => {
        if (!e.emplacement) return {};
        const o = {}, c = e.commande || {};
        variantesDe(f).forEach((v) => {
          if (!(parseInt(c[v.id], 10) > 0)) return;
          const t = v.taille || (tailles.length === 1 ? tailles[0] : ''), co = coDe(v);
          if (tailles.indexOf(t) >= 0 && couleurs.indexOf(co) >= 0) o[t + '-' + co] = e.emplacement;
        });
        return o;
      })(),
      stock: (() => {
        const o = {}, c = e.commande || {};
        variantesDe(f).forEach((v) => {
          const q = parseInt(c[v.id], 10) || 0;
          if (q <= 0) return;
          const t = v.taille || (tailles.length === 1 ? tailles[0] : ''), co = coDe(v);   // nos noms (tailleF / couleurF : ceux du fournisseur)
          if (tailles.indexOf(t) < 0 || couleurs.indexOf(co) < 0) return;
          o[t + '-' + co] = Math.min(99999, (o[t + '-' + co] || 0) + q);
        });
        return o;
      })(),
      // une composition non convertie (fibre inconnue, total ≠ 100 %) est quand même posée : l'avis dit de la vérifier
      entretien: (f.composition || f.entretien) ? { codes: [], autre: f.entretien || '', composition: f.composition || '' } : null,
      active: !!e.enLigne,
      precommande: e.precommande ? { actif: true, date: '', max: 0, delai: '2-3' } : null,
      // (2026-12-03, ses demandes : le poids « mis ou estimé », le classement « complété le plus possible ») — kg
      weight: f.poidsG > 0 ? Math.round(f.poidsG) / 1000 : null,
      style: f.style || '', sizeGuideId: f.guide || '', tag: f.etiquette || '',
      // (2026-12-03) les mesures d'un ACCESSOIRE (collier, bracelet, sac…), taille par taille
      mesuresVetement: familleDe(e.categorie) === 'accessoires' ? mesuresFiche(f, tailles) : null,
      // la photo de chaque couleur gardée, sauf la première (ses photos sont celles du produit) : adresses à télécharger
      /* (2026-12-03, sa capture : « les photos par couleur ») la fiche EXIGE une photo par couleur, la première comprise :
         chaque couleur reçoit la sienne ; sans photo propre, la première couleur prend la photo principale. */
      /* (2026-12-07) la photo SUIT la couleur du fournisseur associée (voir lignesCouleurs) : la photo choisie, sinon celle
         de sa variante ; la première couleur sans photo prend la principale. */
      photosCouleur: (() => { const o = {}, lc = lignesCouleurs(e);
        couleurs.forEach((k, i) => {
          const l = lc.filter((x) => x.notre === k && x.photo);
          const u = (l.find((x) => x.choisie) || l[0] || {}).photo || (f.photosCouleur && f.photosCouleur[k]) || '';
          if (u) o[k] = u;
          else if (i === 0 && photos[0]) o[k] = photos[0];
        }); return o; })(),
      photos,
      refFournisseur: f.ref || '',
      sourceFournisseur: f.url || '',
      fournisseurNom: e.fournisseurNom || (fournisseur && fournisseur.name) || '',
      avis,
    };
  };
return { FAMILLES, MAJORATION_DEFAUT, configDe, ecrireCoeur, estimer, familleDe, getFiche, getFiches, langueDe, manquants, normaliser, prefill, retirerCoeur, validerConfig, descPropre, tailleStandard, poidsTexte, variantesDe, lignesCouleurs, couleursDe, mapperCouleurs };
})();
const Pont = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const _ouvrirFenetre = env._ouvrirFenetre;
const _impPret = () => typeof ImportFournisseur !== 'undefined';
const _impGarde = (ecriture) => {
    if (!_session()) return _non('session');
    if (!_droit('products') && !_droit('inventory') && !_droit('products:add') && !_droit('inventory:add')) return _non('droit');
    if (ecriture && !_droit('products:add') && !_droit('inventory:add')) return _non('droit');
    if (!_impPret()) return _non('indisponible');
    return null;
  };
const _impCtx = (fournisseur) => {
    let meta = {}; try { meta = DB.getInvMeta() || {}; } catch (e) { meta = {}; }
    let couleurs = []; try { couleurs = (typeof Shop !== 'undefined' && Shop.getColorNames) ? (Shop.getColorNames() || []) : []; } catch (e) { couleurs = []; }
    const cfg = ImportFournisseur.configDe(fournisseur);
    return { tailles: (meta.sizes || []).map(String), couleurs, majoration: cfg ? cfg.majoration : ImportFournisseur.MAJORATION_DEFAUT };
  };
const _impFournisseur = (id) => { try { return DB.getSupplierById(String(id || '')) || null; } catch (e) { return null; } };
const _impQui = () => { const se = _session() || {}; return String(se.name || se.nom || se.email || '').slice(0, 80); };
const _impLigne = (e) => {
    let x = e;
    if (e && e.fiche && /\\n/.test(String(e.fiche.description || ''))) x = e = Object.assign({}, e, { fiche: Object.assign({}, e.fiche, { description: String(e.fiche.description).replace(/\\n/g, '\n') }) });
    if (e && e.fiche && !(e.fiche.poidsG > 0) && ImportFournisseur.poidsTexte) {
      const g = ImportFournisseur.poidsTexte(e.fiche.description);
      if (g) x = Object.assign({}, e, { fiche: Object.assign({}, e.fiche, { poidsG: g, poidsSource: 'description' }) });
    }
    // (2026-12-03) sans variantes publiées : bâties de ses tailles et couleurs (mêmes identifiants que la création)
    if (x && x.fiche && !(x.fiche.variantes || []).length && ImportFournisseur.variantesDe) {
      x = Object.assign({}, x, { fiche: Object.assign({}, x.fiche, { variantes: ImportFournisseur.variantesDe(x.fiche) }) });
    }
    // (2026-12-07) les couleurs du fournisseur, chacune avec la nôtre et sa photo — et nos couleurs qui en découlent
    const lc = ImportFournisseur.lignesCouleurs ? ImportFournisseur.lignesCouleurs(x) : [];
    return Object.assign({}, x, { manquants: ImportFournisseur.manquants(x), lignesCouleurs: lc,
      couleursNotres: ImportFournisseur.couleursDe ? ImportFournisseur.couleursDe(x) : ((x && x.fiche && x.fiche.couleurs) || []) });
  };
const _IMP_TAUX = {};
const _impTaux = async (devise) => {
    const dv = String(devise || '').toUpperCase();
    if (!/^[A-Z]{3}$/.test(dv) || dv === 'CAD') return null;
    const m = _IMP_TAUX[dv];
    if (m && Date.now() - m.t < 6 * 3600000) return m.v;
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 8000);
      const j = await (await fetch('https://www.bankofcanada.ca/valet/observations/FX' + dv + 'CAD/json?recent=1', { signal: ctrl.signal })).json();
      clearTimeout(tid);
      const obs = (j && Array.isArray(j.observations)) ? j.observations : [];
      const o = obs[obs.length - 1];
      const x = o ? parseFloat((o['FX' + dv + 'CAD'] || {}).v) : NaN;
      if (x > 0 && x < 1000) { const v = { taux: x, date: String(o.d || '').slice(0, 10) }; _IMP_TAUX[dv] = { t: Date.now(), v }; return v; }
    } catch (e) {}
    return null;
  };
const _IMP_TRAD = new Map();
const _impTraduire = async (textes, vers) => {
    const cible = vers === 'en' ? 'en' : 'fr';
    const a = (Array.isArray(textes) ? textes : []).slice(0, 12).map((t) => String(t || '').slice(0, 3000));
    const cle = (t) => cible + '|' + t;
    const manquent = a.filter((t, i) => t.trim() && !_IMP_TRAD.has(cle(t)) && a.indexOf(t) === i);
    if (manquent.length && typeof TursoDB !== 'undefined' && TursoDB.groqChat) {
      const consigne = cible === 'en'
        ? 'Translate each string of the JSON array into English. They are short product search terms for a women fashion and accessories shop. Answer ONLY with a JSON array of strings, same length, same order.'
        : 'Traduis chaque chaîne du tableau JSON en français du Québec, registre d’une boutique de mode. Ce sont des titres et des descriptions de produits d’un grossiste (vêtements, bijoux, accessoires), souvent en chinois ou en anglais. Garde EXACTEMENT les nombres, tailles, mesures et pourcentages. Retire le jargon de grossiste (« Wholesale », « Factory direct », « in stock », « spot », « hot sale »). Un titre reste court et naturel (12 mots au plus). Réponds UNIQUEMENT par un tableau JSON de chaînes, même longueur, même ordre.';
      let raw = null;
      try {
        raw = await TursoDB.groqChat({ model: 'openai/gpt-oss-120b', temperature: 0.1, max_tokens: 4000,
          messages: [{ role: 'system', content: consigne }, { role: 'user', content: JSON.stringify(manquent) }] });
      } catch (e) { raw = null; }
      let out = null;
      try { const m = /\[[\s\S]*\]/.exec(String(raw || '')); out = m ? JSON.parse(m[0]) : null; } catch (e) { out = null; }
      if (Array.isArray(out) && out.length === manquent.length) {
        manquent.forEach((src, i) => {
          const tr = typeof out[i] === 'string' ? out[i].trim() : '';
          const n1 = src.match(/\d+/g) || [], n2 = tr.match(/\d+/g) || [];
          if (tr && tr !== src && !/[\u3400-\u9fff]/.test(cible === 'fr' ? tr : '') && n1.every((n) => n2.indexOf(n) >= 0)) _IMP_TRAD.set(cle(src), tr.slice(0, 4000));
        });
      }
    }
    return a.map((t) => _IMP_TRAD.get(cle(t)) || null);
  };
const _impCreerTailles = (fiche) => {
    const inc = (fiche && fiche.taillesInconnues) || [];
    let meta = null;
    try { meta = DB.getInvMeta(); } catch (e) { meta = null; }
    if (!fiche || !meta || !Array.isArray(meta.sizes)) return;
    /* (2026-12-03) un article SANS taille (bijou, sac) reçoit la taille unique du référentiel (« TU », « Taille unique »…,
       créée si elle manque) : la fiche produit exige au moins une taille, et le stock par variante s'y range. */
    if (!inc.length && !(fiche.tailles || []).length) {
      const tu = meta.sizes.map(String).find((x) => ImportFournisseur.tailleStandard(x) === 'Taille unique');
      if (!tu) { meta.sizes = meta.sizes.concat(['Taille unique']); try { DB.saveInvMeta(meta, 'sizes'); } catch (e) {} }
      fiche.tailles = [tu || 'Taille unique'];
      return;
    }
    if (!inc.length) return;
    const ajout = [], pris = {};
    inc.forEach((t) => {
      const std = ImportFournisseur.tailleStandard(t);
      if (!std) return;
      const deja = meta.sizes.map(String).find((x) => x.toLowerCase() === std.toLowerCase());
      const nom = deja || std;
      if (!deja && ajout.indexOf(std) < 0) ajout.push(std);
      pris[t] = nom;
      if ((fiche.tailles || []).indexOf(nom) < 0) fiche.tailles = (fiche.tailles || []).concat([nom]);
    });
    if (ajout.length) {
      meta.sizes = meta.sizes.concat(ajout);
      try { DB.saveInvMeta(meta, 'sizes'); } catch (e) {}
    }
    fiche.taillesInconnues = inc.filter((t) => !pris[t]);
    (fiche.variantes || []).forEach((v) => { if (v && !v.taille && pris[v.tailleF]) v.taille = pris[v.tailleF]; });   // v.taille : notre nom ; v.tailleF : le sien
    fiche.taillesCreees = ajout;
  };
const _impLignes = (t) => String(t || '').replace(/\\r/g, '').replace(/\\n/g, '\n');
const _impRediger = async (fiche, cat) => {
    if (!fiche || typeof TursoDB === 'undefined' || !TursoDB.groqChat) return;
    let meta = {};
    try { meta = DB.getInvMeta() || {}; } catch (e) { meta = {}; }
    const styles = (meta.styles || []).map((g) => ({ cle: String(g.key), libelle: String(g.label || g.key) })).slice(0, 40);
    let guides = [];
    try { guides = (DB.getSizeGuides() || []).map((g) => ({ id: String(g.id), nom: String(g.name || g.id) })).slice(0, 40); } catch (e) { guides = []; }
    const etiquettes = (meta.labels || []).map((l) => ({ cle: 'lbl:' + l.key, libelle: String(l.label || l.key) })).slice(0, 40);
    const src = String(fiche.description || '').slice(0, 3000);
    const consigne = 'Tu prépares la fiche d’un produit pour une boutique de mode féminine du Québec (vêtements, bijoux, accessoires). '
      + 'Réponds UNIQUEMENT par un objet JSON : {"description":"texte","style":"cle ou null","guide":"id ou null","etiquette":"cle ou null","poidsGrammes":nombre ou null,"entretien":"texte"}. '
      + '« description » : réécris le texte du fournisseur en français du Québec, ton élégant et chaleureux de boutique : une ou deux phrases d’accroche, '
      + 'puis les détails utiles, un par ligne (« Métal : … », « Dimensions : … »). Garde CHAQUE fait et CHAQUE nombre tels quels, n’ajoute aucun fait, '
      + 'aucun émoji ni symbole décoratif, ne nomme ni le fournisseur ni son site, pas de jargon de grossiste. Texte vide : description vide. '
      + '« style », « guide », « etiquette » : UNIQUEMENT une clé ou un id des listes données, sinon null (une étiquette seulement si elle va de soi). '
      + '« poidsGrammes » : le poids d’UNE pièce s’il est écrit ; sinon ton estimation réaliste pour cet article, sans emballage. '
      + '« entretien » : 2 à 4 consignes d’entretien courtes adaptées au type d’article et à sa matière (un collier plaqué or, une bague en argent, '
      + 'un sac en cuir, un foulard en soie…), une par ligne, à l’infinitif, sans émoji ; vide pour un vêtement (ses symboles d’entretien suffisent).';
    let raw = null;
    try {
      raw = await TursoDB.groqChat({ model: 'openai/gpt-oss-120b', temperature: 0.3, max_tokens: 2500,
        messages: [{ role: 'system', content: consigne }, { role: 'user', content: JSON.stringify({ nom: fiche.nom, categorie: cat || '', description: src, styles, guides, etiquettes }) }] });
    } catch (e) { raw = null; }
    let j = null;
    try { const t = String(raw || ''); const a = t.indexOf('{'), b = t.lastIndexOf('}'); j = (a >= 0 && b > a) ? JSON.parse(t.slice(a, b + 1)) : null; } catch (e) { j = null; }
    if (!j || typeof j !== 'object') return;
    const nombres = (t) => (String(t || '').match(/[0-9]+(?:[.,][0-9]+)?/g) || []).map((n) => n.replace(',', '.'));
    const d = ImportFournisseur.descPropre(typeof j.description === 'string' ? _impLignes(j.description) : '', []);
    const dans = nombres(d);
    if (d && src && nombres(src).every((n) => dans.indexOf(n) >= 0)) {
      if (!fiche.descriptionOriginal) fiche.descriptionOriginal = src;
      fiche.description = d.slice(0, 4000);
      fiche.redigee = true;
    }
    if (styles.some((x) => x.cle === j.style)) fiche.style = j.style;
    if (guides.some((x) => x.id === j.guide)) fiche.guide = j.guide;
    if (etiquettes.some((x) => x.cle === j.etiquette)) fiche.etiquette = j.etiquette;
    const pg = Number(j.poidsGrammes);
    if (!(fiche.poidsG > 0) && pg > 0 && pg < 30000) { fiche.poidsG = Math.round(pg * 10) / 10; fiche.poidsSource = 'estime'; }
    // (2026-12-03, sa demande) l'entretien d'un bijou ou d'un accessoire selon son type et sa matière (texte libre de la fiche)
    if (cat && ImportFournisseur.familleDe(cat) !== 'vetements' && typeof j.entretien === 'string') {
      const en = ImportFournisseur.descPropre(_impLignes(j.entretien), []).slice(0, 600);
      if (en) fiche.entretien = en;
    }
  };
const importTraduire = async (o) => {
    const g = _impGarde(false); if (g) return g;
    const d = (o && typeof o === 'object') ? o : {};
    const textes = Array.isArray(d.textes) ? d.textes : [];
    if (!textes.length) return { ok: true, traductions: [] };
    /* siEtranger : seuls les textes qui ne sont PAS en français partent au modèle (les titres d'une recherche) —
       un titre déjà français rend null, comme un échec : la carte garde le titre du fournisseur. */
    if (d.siEtranger && d.vers !== 'en') {
      const a = textes.slice(0, 12).map((t) => String(t || ''));
      const etr = a.map((t) => { const l = ImportFournisseur.langueDe(t); return !!l && l !== 'fr'; });
      const aTrad = a.filter((t, i) => etr[i]);
      const tr = aTrad.length ? await _impTraduire(aTrad, 'fr') : [];
      let k = 0;
      return { ok: true, traductions: a.map((t, i) => (etr[i] ? tr[k++] || null : null)) };
    }
    return { ok: true, traductions: await _impTraduire(textes, d.vers) };
  };
const importDecrirePhoto = async (o) => {
    const g = _impGarde(false); if (g) return g;
    const img = String((o && o.image) || '');
    if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > 1500000) return _non('photo_invalide');
    const labels = (typeof Admin !== 'undefined' && Admin.CAT_LABELS) || {};
    const cats = Object.keys(labels);
    const consigne = 'Tu regardes la photo d’un produit vendu par une boutique de mode féminine (vêtement, chaussure, bijou ou accessoire). '
      + 'Réponds UNIQUEMENT par un objet JSON, sans texte autour : {"produit":"ce que c’est, en français, 8 mots au plus",'
      + '"motsEn":"3 à 5 mots-clés ANGLAIS pour trouver ce produit sur le site d’un grossiste (type, matière, détail distinctif — pas la couleur)",'
      + '"motsFr":"les mêmes mots-clés en français","categorie":"' + cats.join('|') + '","couleurs":["1 à 3 couleurs en français"]}. '
      + 'N’invente pas de marque. Si un champ n’est pas visible, mets "".';
    let raw = '';
    try {
      const res = await fetch('groq-proxy.php', { // la clé reste au serveur
        method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ model: 'qwen/qwen3.8-27b', max_tokens: 700, temperature: 0,
          messages: [{ role: 'user', content: [{ type: 'image_url', image_url: { url: img } }, { type: 'text', text: consigne }] }] }),
      });
      if (!res.ok) return _non('ia_refus');
      const j = await res.json();
      const c = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
      raw = typeof c === 'string' ? c : Array.isArray(c) ? c.map((x) => (x && x.text) || '').join(' ') : '';
    } catch (e) { return _non('ia_reseau'); }
    let j = null;
    try { const m = /\{[\s\S]*\}/.exec(String(raw || '').replace(/<think>[\s\S]*?<\/think>/g, '')); j = m ? JSON.parse(m[0]) : null; } catch (e) { j = null; }
    if (!j || typeof j !== 'object') return _non('ia_illisible');
    const mot = (s, n) => String(s || '').replace(/[^\p{L}\p{N} '’-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
    const cat = String(j.categorie || '').trim().toLowerCase();
    const r = { ok: true, produit: mot(j.produit, 80), motsEn: mot(j.motsEn, 80), motsFr: mot(j.motsFr, 80),
      categorie: cats.indexOf(cat) >= 0 ? cat : '',
      couleurs: (Array.isArray(j.couleurs) ? j.couleurs : []).slice(0, 3).map((x) => mot(x, 20).toLowerCase()).filter(Boolean) };
    if (!r.motsEn && !r.motsFr) return _non('ia_illisible');
    return r;
  };
const importPromos = async (o) => {
    const g = _impGarde(false); if (g) return g;
    const d = (o && typeof o === 'object') ? o : {};
    const b = (d.brut && typeof d.brut === 'object') ? d.brut : {};
    const phrases = (Array.isArray(b.phrases) ? b.phrases : []).slice(0, 30).map((x) => String(x || '').slice(0, 220)).filter(Boolean);
    const tout = phrases.join(' ');
    const num = (v) => (Number(v) > 0 && Number(v) < 100000) ? Math.round(Number(v) * 100) / 100 : null;
    /* (2027-01-02, sa capture : « retire cela » — « Code Join now, Get 10% off your fir ») un code est UN mot, en capitales ou avec un chiffre ;
       une phrase prise pour un code affichait une fausse offre et retranchait un rabais inexistant du panier. */
    const estCode = (s) => /^[A-Za-z0-9][A-Za-z0-9_-]{2,24}$/.test(s) && (/\d/.test(s) || s === s.toUpperCase());
    let livraison = null;
    (Array.isArray(b.livraison) ? b.livraison : []).forEach((x) => { const n = num(x && x.seuil); if (n && (!livraison || n < livraison.seuil)) livraison = { seuil: n, devise: String((x && x.devise) || ''), texte: String((x && x.texte) || '').slice(0, 160) }; });
    let codes = (Array.isArray(b.codes) ? b.codes : []).slice(0, 10).map((c) => ({ code: String((c && c.code) || '').slice(0, 30), pct: num(c && c.pct), montant: num(c && c.montant),
      minimum: num(c && c.minimum), texte: String((c && c.texte) || '').slice(0, 200), premiere: /first|premi[eè]re|welcome|bienvenue|new customer|nouveau client/i.test(String((c && c.texte) || '')) })).filter((c) => estCode(c.code));
    let offres = [];
    if (phrases.length && typeof TursoDB !== 'undefined' && TursoDB.groqChat) {
      const consigne = 'Tu lis les phrases d’offres affichées sur le site d’un grossiste (bijoux, vêtements, accessoires). Réponds UNIQUEMENT par un objet JSON : '
        + '{"livraisonGratuite":{"seuil":nombre|null,"devise":"USD|CAD|EUR|"},"codes":[{"code":"TEXTE","pct":nombre|null,"montant":nombre|null,"minimum":nombre|null,"premiereCommande":bool}],'
        + '"offres":["phrase courte en français"]}. Recopie les codes EXACTEMENT tels qu’écrits. N’invente rien : ce qui n’est pas écrit vaut null. '
        + '« offres » : les autres avantages (rabais en quantité, soldes, cadeau) en 12 mots au plus chacun, 6 au plus.';
      let raw = null;
      try { raw = await TursoDB.groqChat({ model: 'openai/gpt-oss-120b', temperature: 0, max_tokens: 1500,
        messages: [{ role: 'system', content: consigne }, { role: 'user', content: JSON.stringify(phrases) }] }); } catch (e) { raw = null; }
      let j = null;
      try { const m = /\{[\s\S]*\}/.exec(String(raw || '')); j = m ? JSON.parse(m[0]) : null; } catch (e) { j = null; }
      if (j && typeof j === 'object') {
        const lg = j.livraisonGratuite && num(j.livraisonGratuite.seuil);
        // un seuil n'est retenu que s'il est ÉCRIT dans les phrases (« 50 », « 50.00 », « 50,00 »)
        if (lg && new RegExp('(^|[^0-9])' + String(lg).replace('.', '[.,]') + '(?:[.,]00)?(?![0-9])').test(tout) && (!livraison || lg !== livraison.seuil)) {
          if (!livraison) livraison = { seuil: lg, devise: String(j.livraisonGratuite.devise || '').slice(0, 3), texte: '' };
        }
        (Array.isArray(j.codes) ? j.codes : []).slice(0, 10).forEach((c) => {
          const code = String((c && c.code) || '').trim();
          if (!estCode(code) || tout.indexOf(code) < 0) return;   // un code absent des phrases est une invention : écarté
          const ex = codes.find((x) => x.code === code);
          const n = { code, pct: num(c.pct), montant: num(c.montant), minimum: num(c.minimum), premiere: !!c.premiereCommande, texte: ex ? ex.texte : '' };
          if (ex) Object.assign(ex, { pct: ex.pct || n.pct, montant: ex.montant || n.montant, minimum: n.minimum != null ? n.minimum : ex.minimum, premiere: ex.premiere || n.premiere });
          else codes.push(n);
        });
        offres = (Array.isArray(j.offres) ? j.offres : []).slice(0, 6).map((x) => String(x || '').slice(0, 120)).filter(Boolean);
      }
    }
    const soldes = (b.soldes && typeof b.soldes === 'object') ? { n: parseInt(b.soldes.n, 10) || 0, maxPct: parseInt(b.soldes.maxPct, 10) || 0, url: String(b.soldes.url || '').slice(0, 300) } : null;
    return { ok: true, livraison, codes: codes.slice(0, 8), offres, soldes, phrases: phrases.slice(0, 12), lu: new Date().toISOString() };
  };
const importEstimer = async (o) => {
    const g = _impGarde(false); if (g) return g;
    const d = (o && typeof o === 'object') ? o : {};
    const f = _impFournisseur(d.fournisseurId);
    if (!f) return _non('fournisseur_introuvable');
    const maj = _impCtx(f).majoration;
    const items = (Array.isArray(d.items) ? d.items : []).slice(0, 12);
    const taux = {};
    for (const it of items) { const dv = String((it && it.devise) || 'CAD').toUpperCase(); if (dv !== 'CAD' && !(dv in taux)) taux[dv] = await _impTaux(dv); }
    return { ok: true, majoration: maj, estimations: items.map((it) => {
      const dv = String((it && it.devise) || 'CAD').toUpperCase();
      return ImportFournisseur.estimer({ prix: it && it.prix, devise: dv, paliers: it && it.paliers, majoration: maj, taux: taux[dv] || null });
    }) };
  };
const importContexte = () => {
    const g = _impGarde(false); if (g) return g;
    const labels = (typeof Admin !== 'undefined' && Admin.CAT_LABELS) ? Admin.CAT_LABELS : null;
    if (!labels) return _non('indisponible');
    let fournisseurs = [];
    try {
      fournisseurs = (DB.getSuppliers() || []).filter((f) => f && f.active !== false).map((f) => {
        const c = ImportFournisseur.configDe(f);
        return { id: String(f.id), nom: String(f.name || ''), configure: !!c, site: c ? c.site : '', type: c ? c.type : '',
          recherche: c ? c.recherche : '', majoration: c ? c.majoration : ImportFournisseur.MAJORATION_DEFAUT };
      }).sort((a, b) => (b.configure - a.configure) || a.nom.localeCompare(b.nom, 'fr'));
    } catch (e) { fournisseurs = []; }
    return {
      ok: true, fournisseurs,
      familles: ImportFournisseur.FAMILLES.map((f) => ({ cle: f.cle, libelle: f.libelle })),
      categories: Object.keys(labels).map((k) => ({ cle: k, libelle: labels[k], famille: ImportFournisseur.familleDe(k) })),
      peutCreer: _droit('products:add') || _droit('inventory:add'),
      peutConfigurer: _droit('suppliers:edit'),
      peutAjouterFournisseur: _droit('suppliers:add'),
      peutPhotos: _droit('photos'),
      // (2026-12-07) nos couleurs, pour associer celles du fournisseur
      couleurs: (() => { try { return (typeof Shop !== 'undefined' && Shop.getColorNames) ? (Shop.getColorNames() || []).map((x) => (typeof x === 'string' ? x : x && x.nom)).filter(Boolean) : []; } catch (e) { return []; } })(),
    };
  };
const importFiches = (fournisseurId) => {
    const g = _impGarde(false); if (g) return g;
    const fid = String(fournisseurId || '');
    const l = ImportFournisseur.getFiches().filter((e) => e && (!fid || e.fournisseurId === fid))
      .sort((a, b) => String(b.maj || b.cree || '').localeCompare(String(a.maj || a.cree || '')));
    return { ok: true, fiches: l.map(_impLigne), total: ImportFournisseur.getFiches().length };
  };
const _impCouleurDefaut = (f, nom, texte) => {
    const t = ' ' + String(texte || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') + ' ';
    const choix = /or rose|rose gold/.test(t) ? ['Or rose', 'Rose gold', 'Doré rose']
      : /plaque or|\bor [0-9]+ carats|\bgold\b|\bdore(e|s)?\b|\bor jaune\b/.test(t) ? ['Or', 'Doré', 'Gold', 'Or jaune']
        : /\bargent|\bsilver|rhodium|\bacier\b|stainless|\btitane?\b/.test(t) ? ['Argent', 'Argenté', 'Silver', 'Acier'] : [];
    const ctxC = _impCtx(f).couleurs;
    for (const c of choix) { const m = ImportFournisseur.mapperCouleurs([c], ctxC).couleurs[0]; if (m) return m; }
    return ImportFournisseur.mapperCouleurs([nom], ctxC).couleurs[0] || '';
  };
const importPreparer = async (o) => {
    const g = _impGarde(true); if (g) return g;
    const d = (o && typeof o === 'object') ? o : {};
    const f = _impFournisseur(d.fournisseurId);
    if (!f) return _non('fournisseur_introuvable');
    const cfg = ImportFournisseur.configDe(f);
    if (!cfg) return _non('fournisseur_sans_site');
    const labels = (typeof Admin !== 'undefined' && Admin.CAT_LABELS) || {};
    const cat = String(d.categorie || '');
    if (cat && !(cat in labels)) return _non('categorie_invalide');
    if (cat && cfg.type !== 'mixte' && ImportFournisseur.familleDe(cat) !== cfg.type) return _non('categorie_hors_famille');
    const avant = d.id ? ImportFournisseur.getFiche(d.id) : null;
    if (d.id && !avant) return _non('introuvable');
    if (avant && avant.statut === 'creee') return _non('deja_creee');
    let fiche = null;
    if (d.brut && typeof d.brut === 'object') {
      const ctx = _impCtx(f);
      const dv = String(d.brut.devise || '').toUpperCase();
      if (dv && dv !== 'CAD') ctx.taux = await _impTaux(dv);
      /* (2027-01-02, ses captures : titres d'Alibaba de 150 lettres ; « les fiches n'apparaissent même pas dans mon inventaire ») Un produit
         retenu depuis SON fichier garde le nom de sa ligne, et un bijou sans couleur déclarée prend celle de son métal : sans couleur, rien ne se crée. */
      const nomLigne = String((d.ligne && d.ligne.nom) || '').replace(/\s+/g, ' ').trim().slice(0, 160);
      const brut = Object.assign({}, d.brut, { titre: String(d.brut.titre || '').replace(/\s*[-–|]\s*Buy\b.*$/i, '').trim() || d.brut.titre });
      const sansC = !(Array.isArray(brut.couleurs) && brut.couleurs.length) && !(Array.isArray(brut.variantes) ? brut.variantes : []).some((v) => v && v.couleur);
      if (d.ligne && sansC && ImportFournisseur.familleDe(cat) === 'accessoires') {
        const m = _impCouleurDefaut(f, nomLigne, [nomLigne, brut.compositionMatiere, brut.titre, String(brut.description || '').slice(0, 800)].join(' '));
        if (m) { brut.couleurs = [m]; brut.variantes = (Array.isArray(brut.variantes) ? brut.variantes : []).map((v) => Object.assign({}, v, { couleur: m })); }
      }
      fiche = ImportFournisseur.normaliser(brut, ctx);
      /* (8.33.2) UN TEXTE QUI N'EST PAS EN FRANÇAIS SE TRADUIT ICI (chinois, anglais…) : la fiche ne garde que le
         français — l'anglais de la boutique se fait ensuite tout seul à la première visite anglaise (nameEN).
         L'original reste dans la fiche (nomOriginal, descriptionOriginal), pour relire. Un échec ne bloque rien :
         la fiche part dans sa langue et le dit (avis « anglais », ou rien de traduit). */
      if (fiche.langue && fiche.langue !== 'fr') {
        const tr = await _impTraduire([fiche.nom, fiche.description.slice(0, 3000)], 'fr');
        if (tr[0]) {
          fiche.nomOriginal = fiche.nom; fiche.nom = tr[0].slice(0, 160); fiche.traduit = fiche.langue;
          if (tr[1]) { fiche.descriptionOriginal = fiche.description; fiche.description = tr[1]; }
        }
      }
      if (nomLigne) { if (!fiche.nomOriginal) fiche.nomOriginal = fiche.nom; fiche.nom = nomLigne; }
      await _impRediger(fiche, cat);
      if (nomLigne) fiche.nom = nomLigne;
      _impCreerTailles(fiche);
    } else if (avant) fiche = avant.fiche;
    // Les photos retenues par défaut : les six premières (1 principale + 5, la règle de la boutique).
    if (fiche && d.brut) fiche.photos = (fiche.images || []).slice(0, 6);
    const e = Object.assign({}, avant || {}, {
      id: avant ? avant.id : '', fournisseurId: String(f.id), fournisseurNom: String(f.name || ''),
      recherche: String(d.recherche || (avant && avant.recherche) || ''),
      categorie: cat || (avant && avant.categorie) || '',
      enLigne: ('enLigne' in d) ? !!d.enLigne : !!(avant && avant.enLigne),
      precommande: ('precommande' in d) ? !!d.precommande : !!(avant && avant.precommande),
      statut: fiche ? 'a_verifier' : (['plusieurs', 'introuvable', 'erreur'].indexOf(d.statut) >= 0 ? d.statut : 'introuvable'),
      motif: String(d.motif || ''),
      candidats: Array.isArray(d.candidats) ? d.candidats : (avant ? avant.candidats : []),
      choisi: fiche ? (fiche.url || '') : '',
      fiche, par: (avant && avant.par) || _impQui(),
    });
    const r = await ImportFournisseur.ecrireCoeur(e);
    return r.ok ? { ok: true, fiche: _impLigne(r.fiche) } : r;
  };
const importDepuisFichier = async (o) => {
    const g = _impGarde(true); if (g) return g;
    const d = (o && typeof o === 'object') ? o : {};
    const f = _impFournisseur(d.fournisseurId);
    if (!f) return _non('fournisseur_introuvable');
    const cfg = ImportFournisseur.configDe(f);
    const labels = (typeof Admin !== 'undefined' && Admin.CAT_LABELS) || {};
    const cat = String(d.categorie || '');
    if (cat && !(cat in labels)) return _non('categorie_invalide');
    if (cat && cfg && cfg.type !== 'mixte' && ImportFournisseur.familleDe(cat) !== cfg.type) return _non('categorie_hors_famille');
    const l = (d.ligne && typeof d.ligne === 'object') ? d.ligne : {};
    const txt = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
    const nom = txt(l.nom, 160) || txt(l.ref, 60);
    if (nom.length < 2) return _non('nom_requis');
    const img = String(l.image || '');
    let url = '';
    if (img) {
      if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > 3000000) return _non('photo_invalide');
      try { url = String((await TursoDB.uploadObject(img, 'products')) || ''); } catch (e) { url = ''; }
      if (!/^https:\/\//.test(url)) return _non('photo_envoi');
    } else if (/^https:\/\/[^\s"'<>]+$/.test(String(l.imageUrl || ''))) url = String(l.imageUrl).slice(0, 1000);
    const liste = (v) => txt(v, 200).split(/\s*[,;/|]\s*/).map((x) => x.slice(0, 40)).filter(Boolean).slice(0, 12);
    const tailles = liste(l.taille), couleurs = liste(l.couleur);
    /* (2027-01-02, sa règle) « Métal : Acier inoxydable plaqué or quand tu vois de l'or, sinon acier inoxydable » — vu sur la photo du fichier
       (import:trierPhotos). Une composition déclarée par le fournisseur passe toujours avant. */
    const metal = txt(l.composition, 200) ? '' : ({ or: 'Acier inoxydable plaqué or', acier: 'Acier inoxydable' })[l.metal] || '';
    if (metal) { l.composition = metal; l.compositionSure = true; }
    const textes = [txt(l.description, 3000) ? String(l.description).slice(0, 3000) : '', txt(l.vue, 300), metal ? 'Métal : ' + metal : ''].filter(Boolean).join('\n');
    /* (2026-12-20, sa capture : « À compléter — tailles_couleurs_requises ») Un bijou du fichier n'a pas de couleur, et un
       produit sans couleur ne se crée pas. Sa couleur est celle de son MÉTAL, lue dans sa composition (« plaqué or 18
       carats »), puis son nom et sa description — et seulement un nom qui existe dans les couleurs de la boutique. */
    if (!couleurs.length) {
      const m = _impCouleurDefaut(f, nom, txt(l.composition, 200) + ' ' + nom + ' ' + txt(l.description, 800)); if (m) couleurs.push(m);
    }
    const prix = Number(l.prix) > 0 && Number(l.prix) < 100000 ? Math.round(Number(l.prix) * 100) / 100 : null;
    const dv = (txt(l.devise, 3).toUpperCase() || 'CAD').replace(/[^A-Z]/g, '') || 'CAD';
    const variantes = [];
    (tailles.length ? tailles : ['']).forEach((t, i) => (couleurs.length ? couleurs : ['']).forEach((c, j) => {
      variantes.push({ id: 'fichier-' + i + '-' + j, taille: t, couleur: c, prix, dispo: true });
    }));
    const ctx = _impCtx(f);
    if (dv !== 'CAD') ctx.taux = await _impTaux(dv);
    /* (2026-12-20) La ligne retrouvée chez le fournisseur par sa RÉFÉRENCE de variante (une fiche Alibaba qui en regroupe
       douze) : une fiche par ligne quand même, avec la photo de SA variante (imageUrl) et le lien du fournisseur. */
    const lien = /^https:\/\/[^\s"'<>]+$/.test(String(l.url || '')) ? String(l.url).slice(0, 1000) : '';
    const fiche = ImportFournisseur.normaliser({ titre: nom, description: l.vue || metal ? textes : txt(l.description, 3000), sku: txt(l.ref, 60), prix, devise: dv,
      images: url ? [url] : [], tailles, couleurs, variantes, plateforme: 'fichier', url: lien,
      compositionMatiere: txt(l.composition, 200), compositionMatiereSure: l.compositionSure === true }, ctx);
    if (fiche.langue && fiche.langue !== 'fr') {
      const tr = await _impTraduire([fiche.nom, fiche.description.slice(0, 3000)], 'fr');
      if (tr[0]) {
        fiche.nomOriginal = fiche.nom; fiche.nom = tr[0].slice(0, 160); fiche.traduit = fiche.langue;
        if (tr[1]) { fiche.descriptionOriginal = fiche.description; fiche.description = tr[1]; }
      }
    }
    await _impRediger(fiche, cat);
    // la ligne du métal, mot pour mot, quoi qu'en ait fait la rédaction
    if (metal) fiche.description = (String(fiche.description || '').split('\n').filter((x) => !/^\s*(m[ée]tal|mati[èe]re|composition)\s*:/i.test(x)).join('\n').trim() + '\nMétal : ' + metal).trim();
    _impCreerTailles(fiche);
    fiche.photos = (fiche.images || []).slice(0, 6);
    const e = { id: '', fournisseurId: String(f.id), fournisseurNom: String(f.name || ''), recherche: txt(d.fichier, 120) || nom,
      categorie: cat, enLigne: !!d.enLigne, precommande: !!d.precommande, statut: 'a_verifier', motif: '', candidats: [], choisi: lien,
      fiche, par: _impQui() };
    const r = await ImportFournisseur.ecrireCoeur(e);
    return r.ok ? { ok: true, fiche: _impLigne(r.fiche) } : r;
  };
const importModifier = async (id, ch) => {
    const g = _impGarde(true); if (g) return g;
    const e = ImportFournisseur.getFiche(id);
    if (!e) return _non('introuvable');
    if (e.statut === 'creee') return _non('deja_creee');
    const c = (ch && typeof ch === 'object') ? ch : {};
    const n = JSON.parse(JSON.stringify(e));
    if ('categorie' in c) {
      const f = _impFournisseur(e.fournisseurId), cfg = ImportFournisseur.configDe(f);
      const labels = (typeof Admin !== 'undefined' && Admin.CAT_LABELS) || {};
      const cat = String(c.categorie || '');
      if (cat && !(cat in labels)) return _non('categorie_invalide');
      if (cat && cfg && cfg.type !== 'mixte' && ImportFournisseur.familleDe(cat) !== cfg.type) return _non('categorie_hors_famille');
      n.categorie = cat;
    }
    if ('enLigne' in c) n.enLigne = !!c.enLigne;
    if ('precommande' in c) n.precommande = !!c.precommande;
    // (2026-12-03) les quantités à commander, par variante (borner ne garde que les variantes de la fiche)
    if (c.commande && typeof c.commande === 'object') n.commande = c.commande;
    // (2026-12-03, sa demande) les tailles et couleurs RETIRÉES avant la création (celles de la fiche, rien d'autre)
    if (Array.isArray(c.sansTailles)) n.sansTailles = c.sansTailles.map(String);
    if (Array.isArray(c.sansCouleurs)) n.sansCouleurs = c.sansCouleurs.map(String);
    /* (2026-12-07, sa demande : « Associer + choisir ») une couleur DU FOURNISSEUR associée à l'une des NÔTRES ('' = non
       gardée), et la photo choisie pour elle — une des photos lues chez lui, rien d'autre. { <couleur fournisseur>: … } */
    if (n.fiche && (c.couleursAssoc || c.photoCouleur)) {
      const clesF = {}; (ImportFournisseur.variantesDe(n.fiche) || []).forEach((v) => { const k = String(v.couleurF || v.couleur || ''); if (k) clesF[k] = true; });
      if (c.couleursAssoc && typeof c.couleursAssoc === 'object') {
        let nos = []; try { nos = (typeof Shop !== 'undefined' && Shop.getColorNames) ? (Shop.getColorNames() || []).map((x) => (typeof x === 'string' ? x : x && x.nom)).filter(Boolean) : []; } catch (e) { nos = []; }
        const a = Object.assign({}, n.couleursAssoc || {});
        for (const k of Object.keys(c.couleursAssoc)) {
          if (!clesF[k]) return _non('couleur_inconnue');
          const v = String(c.couleursAssoc[k] == null ? '' : c.couleursAssoc[k]);
          if (v && nos.indexOf(v) < 0) return _non('couleur_inconnue');
          a[k] = v;
        }
        n.couleursAssoc = a;
        // une couleur de la fiche qui n'existe plus (réassociée) ne reste pas « retirée »
        n.sansCouleurs = (n.sansCouleurs || []).filter((t) => (n.fiche.couleurs || []).indexOf(t) >= 0 || Object.values(a).indexOf(t) >= 0);
      }
      if (c.photoCouleur && typeof c.photoCouleur === 'object') {
        const permises = (n.fiche.images || []).concat(Object.values(n.fiche.photosCouleurF || {}), Object.values(n.fiche.photosCouleur || {}));
        const p = Object.assign({}, n.photoCouleur || {});
        for (const k of Object.keys(c.photoCouleur)) {
          if (!clesF[k]) return _non('couleur_inconnue');
          const u = String(c.photoCouleur[k] || '');
          if (!u) { delete p[k]; continue; }   // revenir à la photo proposée
          if (permises.indexOf(u) < 0) return _non('photo_inconnue');
          p[k] = u;
        }
        n.photoCouleur = p;
      }
    }
    /* (2027-01-02, sa demande : « récupérer que la photo de notre produit parmi les autres ; si pas possible, reprends la photo de
       notre fichier ») la photo du fichier, déposée dans NOTRE stockage, passe devant et reste seule retenue. */
    if (n.fiche && c.photoFichier) {
      const u = String(c.photoFichier);
      if (!/^https:\/\/[^\s"'<>]+\/products\/[^\s"'<>]+$/.test(u)) return _non('photo_invalide');
      n.fiche.images = [u].concat((n.fiche.images || []).filter((x) => x !== u)).slice(0, 12);
      n.fiche.photos = [u];
    }
    if (n.fiche && Array.isArray(c.photos)) {
      const ok = c.photos.map(String).filter((u) => n.fiche.images.indexOf(u) >= 0);
      if (ok.length > 6) return _non('photos_trop');   // 1 principale + 5, la règle de la boutique
      n.fiche.photos = ok;
    }
    // … et une photo de couleur qui montre d'autres pièces ne revient pas par la porte des couleurs
    if (n.fiche && c.photosSeules) {
      const seules = (o) => { const r = {}; Object.keys(o || {}).forEach((k) => { if (n.fiche.photos.indexOf(o[k]) >= 0) r[k] = o[k]; }); return r; };
      n.fiche.photosCouleur = seules(n.fiche.photosCouleur); n.fiche.photosCouleurF = seules(n.fiche.photosCouleurF); n.photoCouleur = seules(n.photoCouleur);
    }
    if (n.fiche && 'nom' in c) n.fiche.nom = String(c.nom || '').trim().slice(0, 160) || n.fiche.nom;
    /* (2026-12-03, sa demande : « plus simple, une seule page à vérifier puis Enregistrer ») ce que la page de l'import
       laisse corriger avant la création : le prix, le coût, le poids d'une pièce, la description, l'emplacement. */
    const nb = (v) => { const x = parseFloat(v); return (x > 0 && x < 100000) ? Math.round(x * 100) / 100 : null; };
    if (n.fiche && 'prix' in c) { const v = nb(c.prix); if (!v) return _non('prix_invalide'); n.fiche.prix = v; }
    if (n.fiche && 'cout' in c) { const v = nb(c.cout); if (!v) return _non('cout_requis'); n.fiche.cout = v; }
    if (n.fiche && 'poidsG' in c) { const v = nb(c.poidsG); if (!v) return _non('poids_requis'); n.fiche.poidsG = v; n.fiche.poidsSource = 'saisi'; }
    if (n.fiche && 'description' in c) n.fiche.description = String(c.description || '').slice(0, 4000);
    if ('fondBijou' in c) n.fondBijou = String(c.fondBijou || '');
    if ('emplacement' in c) n.emplacement = String(c.emplacement || '').slice(0, 60);
    const r = await ImportFournisseur.ecrireCoeur(n);
    return r.ok ? { ok: true, fiche: _impLigne(r.fiche) } : r;
  };
const importRetirer = async (id) => {
    const g = _impGarde(true); if (g) return g;
    return ImportFournisseur.retirerCoeur(String(id || ''));
  };
const importPrefill = (id) => {
    const g = _impGarde(true); if (g) return g;
    const e = ImportFournisseur.getFiche(id);
    if (!e) return _non('introuvable');
    if (e.statut === 'creee') return { ok: false, motif: 'deja_creee', produitId: e.produitId || '' };
    if (!e.fiche) return _non('import_sans_fiche');
    if (!e.categorie) return _non('import_sans_categorie');
    return { ok: true, fiche: ImportFournisseur.prefill(/\\n/.test(String(e.fiche.description || '')) ? Object.assign({}, e, { fiche: Object.assign({}, e.fiche, { description: _impLignes(e.fiche.description) }) }) : e, _impFournisseur(e.fournisseurId)), importId: e.id };
  };
const importOuvrir = (id) => {
    const v = importPrefill(id); if (!v.ok) return v;
    return _ouvrirFenetre('produit-import', String(id || ''));
  };
const importOuvrirFournisseur = (id) => {
    if (!_session()) return _non('session');
    // Sans identifiant : un NOUVEAU fournisseur (le « + Nouveau fournisseur » de la fenêtre Import).
    if (!id) return _droit('suppliers:add') ? _ouvrirFenetre('fournisseur', '') : _non('droit');
    if (!_droit('suppliers:edit')) return _non('droit');
    if (!_impFournisseur(id)) return _non('fournisseur_introuvable');
    return _ouvrirFenetre('fournisseur', String(id || ''));
  };
return { importContexte, importFiches, importPreparer, importModifier, importRetirer, importPrefill, importOuvrir, importOuvrirFournisseur, importEstimer, importTraduire, importPromos, importDecrirePhoto, importDepuisFichier };
})();
return { Shop, Fibres, Admin, ImportFournisseur, Pont, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["inventory","inventory:add","photos","products","products:add","suppliers:add","suppliers:edit"] };
};
