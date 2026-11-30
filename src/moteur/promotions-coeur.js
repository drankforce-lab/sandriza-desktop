'use strict';
/* GÉNÉRÉ par tools/promotions-generer.js depuis promo.js et data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, Staff, Lang, Social, window, initBar, Date, Math, console } = env;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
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
return Object.assign({}, env.turso, { setLocalOnly, configListUpsert, configListRemove, lastListError });
})();
const DB = env.db;
const Promo = (() => {
const KEYS = { promos:'elg_promos', coupons:'elg_coupons', giftcards:'elg_giftcards' };
const _L = (fr, en) => (typeof Lang !== 'undefined' && Lang.isEN && Lang.isEN()) ? en : fr;
let _pSeq = parseInt(localStorage.getItem('elg_pr_seq')||'0');
const pid = p => { _pSeq++; localStorage.setItem('elg_pr_seq',_pSeq); return `${p}_${String(_pSeq).padStart(4,'0')}_${Math.random().toString(36).slice(2, 8)}`; };
const getPromos   = () => { try { return JSON.parse(localStorage.getItem(KEYS.promos))||[]; } catch { return []; } };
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
const _dropFromList = (lsKey, cfgKey, v, id) => {
    _listLocal(lsKey, v);
    if (typeof TursoDB !== 'undefined' && TursoDB.configListRemove) return TursoDB.configListRemove(cfgKey, id);
    return Promise.resolve(false);
  };
const putPromos   = (v, changed) => _putList(KEYS.promos, 'promos', v, changed);
const getCoupons  = () => { try { return JSON.parse(localStorage.getItem(KEYS.coupons))||[]; } catch { return []; } };
const putCoupons  = (v, changed) => _putList(KEYS.coupons, 'coupons', v, changed);
const fmt = n => { const v = parseFloat(n||0) || 0; const en = typeof Lang !== 'undefined' && Lang.isEN && Lang.isEN();
    return en ? '$' + v.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
              : v.toLocaleString('fr-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00a0$'; };
const now = () => new Date().toISOString();
const _CAT_LABELS = { robes:'Robes', hauts:'Hauts & Blouses', pantalons:'Pantalons & Jeans', jupes:'Jupes', manteaux:'Manteaux & Vestes', chaussures:'Chaussures', accessoires:'Accessoires' };
const _jourSeul = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const debutMs = item => !item.startDate ? null : _jourSeul(item.startDate)
    ? new Date(+item.startDate.slice(0,4), +item.startDate.slice(5,7) - 1, +item.startDate.slice(8,10)).getTime()
    : new Date(item.startDate).getTime();
const finMs = item => !item.endDate ? null : _jourSeul(item.endDate)
    ? new Date(+item.endDate.slice(0,4), +item.endDate.slice(5,7) - 1, +item.endDate.slice(8,10), 23, 59, 59, 999).getTime()
    : new Date(item.endDate).getTime();
const isActive = item => {
    if (!item.active) return false;
    const d = Date.now();
    if (item.startDate && debutMs(item) > d) return false;
    if (item.endDate   && finMs(item)   < d) return false;
    return true;
  };
const _discountLabel = (d, en) => {
    if (d.discountType === 'bogo') {
      const buy = Math.max(1, parseInt(d.bogoBuyQty)  || 2);
      const free = Math.max(1, parseInt(d.bogoFreeQty) || 1);
      return en ? `${buy} for ${Math.max(1, buy - free)}` : `${buy} pour ${Math.max(1, buy - free)}`;
    }
    if (d.discountType === 'ensemble') {
      const pct = _pctEnsemble(d);
      return en ? `${pct}% off the full look` : `${pct} % sur le look complet`;
    }
    if (d.discountType === 'tiered') {
      const tiers = (d.tiers||[]).slice().sort((a,b)=>a.qty-b.qty);
      const best = tiers[tiers.length-1];
      return best ? (en ? `up to ${best.percent}% off` : `jusqu’à ${best.percent} % de rabais`) : (en ? 'tiered discount' : 'rabais par palier');
    }
    return d.discountType==='percent'
      ? (en ? `${d.discountValue}% off` : `${d.discountValue} % de rabais`)
      : (en ? `$${d.discountValue} off` : `${d.discountValue} $ de rabais`);
  };
const _pctEnsemble = (d) => {
    const v = parseFloat(d && d.percent != null ? d.percent : (d && d.discountValue));
    return (v > 0) ? Math.min(90, v) : 0;
  };
const _maj1 = (x) => x ? x.charAt(0).toUpperCase() + x.slice(1) : x;
const promoPage = (id) => {
    const d = getPromos().find(p => p && p.id === id && p.type === 'discount');
    if (!d || !isActive(d)) return null;
    const en = _L(false, true);
    const fin = finMs(d);
    const finTxt = fin ? new Date(fin).toLocaleDateString(en ? 'en-CA' : 'fr-CA', { day: 'numeric', month: 'long' }) : '';
    const cats = d.appliesTo === 'category' ? (d.categories || []) : [];
    const lib = (c) => { const f = _CAT_LABELS[c] || c; return String(typeof t === 'function' ? t(f) : f).toLowerCase(); };
    const portee = d.appliesTo === 'all' ? (en ? 'on the whole shop' : 'sur toute la boutique')
      : cats.length ? (en ? 'on ' : 'sur les ') + cats.map(lib).join(en ? ' & ' : ' et ')
      : (en ? 'on a selection of pieces' : 'sur une sélection de pièces');
    const titreAuto = _maj1(_discountLabel(d, en));
    const sousAuto = _maj1(portee) + (finTxt ? (en ? ', until ' + finTxt + '.' : ', jusqu’au ' + finTxt + '.') : '.');
    const perso = (fr, an) => String((en ? (d[an] || d[fr]) : d[fr]) || '').trim();
    return {
      sur: perso('name', 'nameEN') || (en ? 'Promotion' : 'Promotion'),
      titre: perso('pageTitre', 'pageTitreEN') || titreAuto,
      // le chiffre du rabais, mis en valeur dans le titre automatique (« 70 % », « 2 pour 1 »)
      accent: perso('pageTitre', 'pageTitreEN') ? '' : ((titreAuto.match(/\d+(?:[.,]\d+)?\s?%|\$\d+|\d+\s?\$|\d+ (?:pour|for) \d+/i) || [''])[0]),
      sous: perso('pageSous', 'pageSousEN') || sousAuto,
      cat: cats.length === 1 ? cats[0] : '',
    };
  };
const getBannerCfg  = () => { try { return JSON.parse(localStorage.getItem('elg_promo_bar_cfg'))||{}; } catch { return {}; } };
const saveBannerCfg = cfg => localStorage.setItem('elg_promo_bar_cfg', JSON.stringify(cfg));
const _CAT_POUR_CHOIX = () => Object.keys(_CAT_LABELS).map((c) => ({ cle: c, libelle: _CAT_LABELS[c] }));
const _CATALOGUE_LEGER = () => {
    let ps = [];
    try { ps = (DB.getProducts() || []).filter((x) => x && !x.deleted); } catch (e) { ps = []; }
    return ps.map((x) => ({ id: x.id, nom: x.name || '', sku: x.sku || '', categorie: x.category || '' }));
  };
const _offresDonnees = () => {
    const _can = (p) => (typeof Staff === 'undefined') || Staff.can(p);
    const portee = (d) => d.appliesTo === 'all' ? 'Tous les produits'
      : d.appliesTo === 'category' ? (d.categories || []).map((c) => _CAT_LABELS[c] || c).join(', ')
      : (d.productIds || []).length + ' produit' + ((d.productIds || []).length > 1 ? 's' : '');
    return {
      // L'échelle des priorités, partagée par toutes les lignes : la fenêtre propose le premier numéro libre et nomme un conflit pendant la saisie.
      prioriteLibre: prioriteLibre(''),
      prioritesPrises: getPromos().map((x) => ({ id: x.id, nom: x.name || '', n: parseInt(x.priority, 10) || 5 })),
      peutModifier: _can('promotions:edit'),
      categories: _CAT_POUR_CHOIX(),
      catalogue: _CATALOGUE_LEGER(),
      offres: getPromos().filter((p) => p.type === 'discount')
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .map((d) => ({
          id: d.id, nom: d.name || '', rabais: _discountLabel(d), portee: portee(d),
          genre: d.discountType || 'percent',
          valeur: (d.discountType === 'ensemble' ? (d.percent != null ? d.percent : d.discountValue) : d.discountValue) || 0,
          bogoAchat: d.bogoBuyQty || 0, bogoGratuit: d.bogoFreeQty || 0,
          paliers: d.tiers || [], parClient: !!d.perCustomer,
          appliqueA: d.appliesTo || 'all', categoriesChoisies: d.categories || [],
          produitsChoisis: d.productIds || [],
          bandeau: d.bannerMessage || '', bandeauEN: d.bannerMessageEN || '',
          bandeauFond: d.bannerBgColor || '#1a1a2e', bandeauTexte: d.bannerTextColor || '#ffffff',
          bandeauCta: d.bannerCtaText || '', bandeauCtaEN: d.bannerCtaTextEN || '',
          bandeauUrl: (d.bannerCtaUrl && d.bannerCtaUrl !== '#shop') ? d.bannerCtaUrl : '',
          bandeauAffiche: d.showBanner !== false,
          pageTitre: d.pageTitre || '', pageTitreEN: d.pageTitreEN || '', pageSous: d.pageSous || '', pageSousEN: d.pageSousEN || '',
          lienPage: '#shop?promo=' + encodeURIComponent(d.id || ''),
          priorite: d.priority || 5,
          debut: d.startDate || '', fin: d.endDate || '',
          actif: !!d.active, enCours: isActive(d),
        })),
    };
  };
const _prioriteConflit = (list, prio, idSoi) => (list || []).find((x) => x && x.id !== idSoi && (parseInt(x.priority, 10) || 5) === prio) || null;
const prioriteLibre = (idSoi) => {
    const prises = new Set(getPromos().filter((x) => x && x.id !== idSoi).map((x) => parseInt(x.priority, 10) || 5));
    for (let n = 1; n <= 99; n++) if (!prises.has(n)) return n;
    return 99;
  };
const _refusPriorite = (list, data, id) => {
    const c = _prioriteConflit(list, data.priority, id || '');
    return c ? { ok: false, motif: 'priorite', detail: String(c.name || c.id || ''), libre: prioriteLibre(id || '') } : null;
  };
const _offreEcrire = (id, saisie) => {
    if (typeof Staff !== 'undefined' && !Staff.can('promotions:edit')) return { ok: false, motif: 'droit' };
    const s = saisie || {};
    const name = String(s.nom || '').trim();
    if (!name) return { ok: false, motif: 'nom' };

    const discountType = ['percent', 'fixed', 'bogo', 'tiered', 'ensemble'].indexOf(s.genre) >= 0 ? s.genre : 'percent';
    let discountValue = 0, bogoBuyQty = null, bogoFreeQty = null, tiers = null, percent = null;
    if (discountType === 'bogo') {
      bogoBuyQty = parseInt(s.bogoAchat, 10) || 0;
      bogoFreeQty = parseInt(s.bogoGratuit, 10) || 0;
      if (bogoBuyQty < 2 || bogoFreeQty < 1 || bogoFreeQty >= bogoBuyQty) return { ok: false, motif: 'bogo' };
    } else if (discountType === 'tiered') {
      tiers = (s.paliers || []).map((x) => ({
        qty: parseInt(x.qty, 10) || 0, percent: parseFloat(x.percent) || 0,
      })).filter((x) => x.qty >= 2 && x.percent > 0 && x.percent <= 100).sort((a, b) => a.qty - b.qty);
      if (!tiers.length) return { ok: false, motif: 'paliers' };
    } else if (discountType === 'ensemble') {
      // LOOK COMPLET : un pourcentage (1 à 90 %) et 2 à 6 produits nommés. La
      // portée est forcée à « produits » : c'est la liste des pièces du look.
      percent = parseFloat(s.valeur);
      if (isNaN(percent) || percent <= 0 || percent > 90) return { ok: false, motif: 'ensemble_pct' };
      discountValue = percent;
      const n = new Set((s.produitsChoisis || []).map(String).filter(Boolean)).size;
      if (n < 2 || n > 6) return { ok: false, motif: 'ensemble_produits' };
    } else {
      discountValue = parseFloat(s.valeur);
      if (isNaN(discountValue) || discountValue <= 0) return { ok: false, motif: 'valeur' };
      // (2026-10-25, audit) Plus de 100 % rendait le produit à 0 $ et un rabais plus grand que la ligne.
      if (discountType === 'percent' && discountValue > 100) return { ok: false, motif: 'pct_max' };
    }

    const appli = discountType === 'ensemble' ? 'products'
      : (['all', 'category', 'products'].indexOf(s.appliqueA) >= 0 ? s.appliqueA : 'all');
    const categories = (s.categoriesChoisies || []).slice();
    const productIds = discountType === 'ensemble'
      ? [...new Set((s.produitsChoisis || []).map(String).filter(Boolean))]
      : (s.produitsChoisis || []).slice();
    if (appli === 'category' && !categories.length) return { ok: false, motif: 'categories' };
    if (appli === 'products' && !productIds.length) return { ok: false, motif: 'produits' };

    const data = {
      name, type: 'discount', discountType, discountValue, bogoBuyQty, bogoFreeQty, tiers, percent,
      appliesTo: appli, categories, productIds,
      perCustomer: discountType === 'bogo' && !!s.parClient,
      bannerMessage: String(s.bandeau || '').trim(),
      bannerBgColor: s.bandeauFond || '#1a1a2e',
      bannerTextColor: s.bandeauTexte || '#ffffff',
      bannerCtaText: String(s.bandeauCta || '').trim(),
      bannerMessageEN: String(s.bandeauEN || '').trim(),
      bannerCtaTextEN: String(s.bandeauCtaEN || '').trim(),
      // (2026-11-28) vide = la page de la promotion (#shop?promo=<id>) ; « #shop » n'est plus écrit d'office.
      bannerCtaUrl: String(s.bandeauUrl || '').trim(),
      showBanner: s.bandeauAffiche !== false,
      // (2026-11-28) le texte de la bannière de SA page ; vide = tiré de l'offre (Promo.promoPage)
      pageTitre: String(s.pageTitre || '').trim().slice(0, 80), pageTitreEN: String(s.pageTitreEN || '').trim().slice(0, 80),
      pageSous: String(s.pageSous || '').trim().slice(0, 160), pageSousEN: String(s.pageSousEN || '').trim().slice(0, 160),
      priority: parseInt(s.priorite, 10) || 5,
      active: s.actif !== false,
      startDate: s.debut || null, endDate: s.fin || null,
    };

    const list = getPromos();
    const _refusP = _refusPriorite(list, data, id);
    if (_refusP) return _refusP;
    let touche;
    if (id) {
      const i = list.findIndex((x) => x.id === id);
      if (i < 0) return { ok: false, motif: 'introuvable' };
      list[i] = { ...list[i], ...data };
      touche = list[i];
    } else {
      touche = { id: pid('promo'), createdAt: now(), ...data };
      list.push(touche);
    }
    // ⚠ Comme les annonces (f85cba86) : le résultat de l'écriture voyage avec la
    // réponse, pour que la fenêtre ne dise « enregistrée » qu'après le serveur.
    const ecrit = Promise.resolve(putPromos(list, touche)).then((ok) => ok !== false).catch(() => false);

    // La publication sociale ne part QUE d'une création active — c'est la règle
    // de l'écran, on ne la change pas en la déplaçant.
    if (!id && data.active && window.Social) {
      const discStr = _discountLabel(data);
      const scopeStr = appli === 'all' ? 'toute la boutique'
        : appli === 'category' ? categories.map((c) => _CAT_LABELS[c] || c).join(' & ')
        : 'articles sélectionnés';
      try {
        Social.triggerPattern('new_promo', { promo: { code: 'RABAIS ' + discStr,
          discount: discountType === 'percent' ? discountValue : 0,
          value: discountType === 'fixed' ? discountValue : 0 }, scope: scopeStr });
      } catch (e) {}
    }
    initBar();
    return { ok: true, id: touche.id, nom: name, creation: !id, ecrit };
  };
const _annoncesDonnees = () => {
    const _can = (p) => (typeof Staff === 'undefined') || Staff.can(p);
    return {
      // L'échelle des priorités, partagée par toutes les lignes : la fenêtre propose le premier numéro libre et nomme un conflit pendant la saisie.
      prioriteLibre: prioriteLibre(''),
      prioritesPrises: getPromos().map((x) => ({ id: x.id, nom: x.name || '', n: parseInt(x.priority, 10) || 5 })),
      peutModifier: _can('promotions:edit'),
      categories: _CAT_POUR_CHOIX(),
      catalogue: _CATALOGUE_LEGER(),
      // Le défilement du bandeau : borné 2-60 s, comme l'écran.
      intervalle: Math.min(60, Math.max(2, parseInt(getBannerCfg().intervalSec, 10) || 6)),
      annonces: getPromos().filter((p) => p.type === 'announcement' || p.type === 'badge')
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .map((p) => ({
          id: p.id, nom: p.name || '', genre: p.type,
          message: p.message || '', messageEN: p.messageEN || '',
          fond: p.bgColor || '#1a1a2e', texte: p.textColor || '#ffffff',
          cta: p.ctaText || '', ctaEN: p.ctaTextEN || '', url: p.ctaUrl || '#shop',
          badge: p.badgeText || '', badgeEN: p.badgeTextEN || '', badgeCouleur: p.badgeColor || 'accent',
          appliqueA: p.appliesTo || 'all', categoriesChoisies: p.categories || [],
          produitsChoisis: p.productIds || [],
          expireAuto: !!p.autoExpirePerProduct, expireJours: p.autoExpireDays || 7,
          priorite: p.priority || 5,
          debut: p.startDate || '', fin: p.endDate || '',
          actif: !!p.active, enCours: isActive(p),
        })),
    };
  };
const _annonceEcrire = (id, saisie) => {
    if (typeof Staff !== 'undefined' && !Staff.can('promotions:edit')) return { ok: false, motif: 'droit' };
    const s = saisie || {};
    const type = s.genre === 'badge' ? 'badge' : 'announcement';
    const name = String(s.nom || '').trim();
    if (!name) return { ok: false, motif: 'nom' };

    const data = {
      name, type,
      active: s.actif !== false,
      priority: parseInt(s.priorite, 10) || 5,
      startDate: s.debut || null, endDate: s.fin || null,
    };
    if (type === 'announcement') {
      const message = String(s.message || '').trim();
      if (!message) return { ok: false, motif: 'message' };
      Object.assign(data, {
        message, messageEN: String(s.messageEN || '').trim(),
        bgColor: s.fond || '#1a1a2e', textColor: s.texte || '#ffffff',
        ctaText: String(s.cta || '').trim(), ctaTextEN: String(s.ctaEN || '').trim(),
        ctaUrl: String(s.url || '').trim() || '#shop',
      });
    } else {
      const badgeText = String(s.badge || '').trim();
      if (!badgeText) return { ok: false, motif: 'badge' };
      const appli = ['all', 'category', 'products'].indexOf(s.appliqueA) >= 0 ? s.appliqueA : 'all';
      Object.assign(data, {
        badgeText, badgeTextEN: String(s.badgeEN || '').trim(),
        badgeColor: s.badgeCouleur || 'accent',
        appliesTo: appli,
        categories: (s.categoriesChoisies || []).slice(),
        productIds: (s.produitsChoisis || []).slice(),
        autoExpirePerProduct: !!s.expireAuto,
        autoExpireDays: s.expireAuto ? (parseInt(s.expireJours, 10) || 7) : null,
      });
    }

    const list = getPromos();
    const _refusP = _refusPriorite(list, data, id);
    if (_refusP) return _refusP;
    let touche;
    if (id) {
      const i = list.findIndex((x) => x.id === id);
      if (i < 0) return { ok: false, motif: 'introuvable' };
      list[i] = { ...list[i], ...data };
      touche = list[i];
    } else {
      touche = { id: pid('promo'), createdAt: now(), ...data };
      list.push(touche);
    }
    // ⚠ Le résultat de l'écriture voyage avec la réponse (voir _promoBasculerCoeur).
    const ecrit = Promise.resolve(putPromos(list, touche)).then((ok) => ok !== false).catch(() => false);
    initBar();
    return { ok: true, id: touche.id, nom: name, creation: !id, ecrit };
  };
const _promoBasculerCoeur = (id) => {
    if (typeof Staff !== 'undefined' && !Staff.can('promotions:edit')) return { ok: false, motif: 'droit' };
    const l = getPromos();
    const i = l.findIndex((x) => x.id === id);
    if (i < 0) return { ok: false, motif: 'introuvable' };
    l[i].active = !l[i].active;
    /* ⚠ ON ATTEND LE SERVEUR (2026-10-03). L'annonce d'été « désactivée » deux fois
       restait ACTIVE en ligne : l'écriture partait sans qu'on regarde son résultat,
       et l'écran affichait le nouvel état quoi qu'il arrive. Si le serveur refuse,
       la ligne REVIENT à son état et l'appelant reçoit le motif (`ecrit`). */
    const ecrit = Promise.resolve(putPromos(l, l[i])).then((ok) => {
      if (ok === false) {
        const l2 = getPromos(); const j = l2.findIndex((x) => x.id === id);
        if (j >= 0) { l2[j].active = !l2[j].active; _listLocal(KEYS.promos, l2); initBar(); }
      }
      return ok !== false;
    }).catch(() => false);
    initBar();
    return { ok: true, actif: !!l[i].active, nom: l[i].name || '', ecrit };
  };
const _promoSupprimerCoeur = (id) => {
    if (typeof Staff !== 'undefined' && !Staff.can('promotions:edit')) return { ok: false, motif: 'droit' };
    const p = getPromos().find((x) => x.id === id);
    if (!p) return { ok: false, motif: 'introuvable' };
    _dropFromList(KEYS.promos, 'promos', getPromos().filter((x) => x.id !== id), id);
    initBar();
    return { ok: true, nom: p.name || '' };
  };
const _bandeauRotationCoeur = (sec) => {
    if (typeof Staff !== 'undefined' && !Staff.can('promotions:edit')) return { ok: false, motif: 'droit' };
    const v = Math.min(60, Math.max(2, parseInt(sec, 10) || 6));
    saveBannerCfg({ intervalSec: v });
    initBar();
    return { ok: true, intervalle: v };
  };
const _couponsDonnees = () => {
    const _can = (p) => (typeof Staff === 'undefined') || Staff.can(p);
    const libelle = (c) => c.type === 'percent' ? (c.value + ' %')
      : c.type === 'freeshipping' ? 'Livraison gratuite' : fmt(c.value);
    return {
      peutModifier: _can('promotions:edit'),
      coupons: getCoupons()
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .map((c) => ({
          id: c.id, code: c.code, nom: c.name || '',
          type: c.type, valeur: c.value, reduction: libelle(c),
          minimum: c.minOrder || 0,
          cumulSolde: !!c.allowOnSale, parClient: !!c.perCustomer,
          utilise: c.usedCount || 0, maximum: c.maxUses || 0,
          debut: c.startDate || '', fin: c.endDate || '',
          actif: !!c.active, enCours: isActive(c),
        })),
    };
  };
const _couponEcrire = async (id, saisie) => {
    if (typeof Staff !== 'undefined' && !Staff.can('promotions:edit')) return { ok: false, motif: 'droit' };
    const s = saisie || {};
    const code = String(s.code || '').trim().toUpperCase();
    const type = ['percent', 'fixed', 'freeshipping'].indexOf(s.type) >= 0 ? s.type : 'percent';
    const val = type === 'freeshipping' ? 0 : parseFloat(s.valeur);
    if (!code || (type !== 'freeshipping' && (isNaN(val) || val <= 0))) return { ok: false, motif: 'valeur' };
    if (type === 'percent' && val > 100) return { ok: false, motif: 'pct_max' };
    if (getCoupons().some((c) => c.code === code && c.id !== id)) return { ok: false, motif: 'doublon' };
    const data = {
      code, name: String(s.nom || '').trim(), type, value: val,
      minOrder: parseFloat(s.minimum) || 0,
      maxUses: parseInt(s.maximum, 10) || null,
      startDate: s.debut || null, endDate: s.fin || null,
      perCustomer: !!s.parClient, allowOnSale: !!s.cumulSolde,
      active: s.actif !== false,
    };
    const list = getCoupons();
    const avant = JSON.parse(JSON.stringify(list));
    let touche;
    if (id) {
      const i = list.findIndex((x) => x.id === id);
      if (i < 0) return { ok: false, motif: 'introuvable' };
      list[i] = { ...list[i], ...data };
      touche = list[i];
    } else {
      touche = { id: pid('cpn'), usedCount: 0, usedBy: [], createdAt: now(), ...data };
      list.push(touche);
    }
    // (2026-10-15, audit des entrées) Le verdict du serveur d'abord : refusé ou injoignable, la copie
    // locale revient à l'état d'avant et l'écran le dit — il ne montre pas un coupon qui n'existe pas.
    if (!(await putCoupons(list, touche))) { _listLocal(KEYS.coupons, avant); return { ok: false, motif: 'nuage', detail: _dernierRefus() }; }
    return { ok: true, id: touche.id, code, creation: !id };
  };
const _dernierRefus = () => { try { return (TursoDB.lastListError && TursoDB.lastListError()) || ''; } catch (e) { return ''; } };
const _couponBasculerCoeur = async (id) => {
    if (typeof Staff !== 'undefined' && !Staff.can('promotions:edit')) return { ok: false, motif: 'droit' };
    const l = getCoupons();
    const i = l.findIndex((x) => x.id === id);
    if (i < 0) return { ok: false, motif: 'introuvable' };
    l[i].active = !l[i].active;
    if (!(await putCoupons(l, l[i]))) { l[i].active = !l[i].active; _listLocal(KEYS.coupons, l); return { ok: false, motif: 'nuage', detail: _dernierRefus() }; }
    return { ok: true, actif: !!l[i].active, code: l[i].code };
  };
const _couponSupprimerCoeur = async (id) => {
    if (typeof Staff !== 'undefined' && !Staff.can('promotions:edit')) return { ok: false, motif: 'droit' };
    const c = getCoupons().find((x) => x.id === id);
    if (!c) return { ok: false, motif: 'introuvable' };
    const avant = getCoupons();
    // ⚠ Les utilisations PASSÉES ne sont pas touchées : le coupon disparaît
    // pour l'avenir, les commandes déjà réglées gardent leur réduction.
    if (!(await _dropFromList(KEYS.coupons, 'coupons', getCoupons().filter((x) => x.id !== id), id))) {
      _listLocal(KEYS.coupons, avant); return { ok: false, motif: 'nuage', detail: _dernierRefus() };
    }
    return { ok: true, code: c.code };
  };
return { _offresDonnees, _offreEcrire, _annoncesDonnees, _annonceEcrire, _promoBasculerCoeur, _promoSupprimerCoeur, _bandeauRotationCoeur, _couponsDonnees, _couponEcrire, _couponBasculerCoeur, _couponSupprimerCoeur };
})();
return { Promo, TursoDB };
};
