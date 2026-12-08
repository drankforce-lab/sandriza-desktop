'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/occasions.js) depuis promo.js, pont.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, Staff, Newsletter, window, Date, Math, Intl, console } = env;
const _lsSetOrig = env.turso._lsSetOrig;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const _currentSessionToken = () => (env.turso.sessionToken && env.turso.sessionToken()) || null;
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
return Object.assign({}, env.turso, { setLocalOnly, setConfig, configListUpsert, configListRemove, lastListError });
})();
const DB = env.db;
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const Promo = (() => {
const initBar = env.initBar;
const KEYS = { promos:'elg_promos', coupons:'elg_coupons', giftcards:'elg_giftcards' };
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
const putPromos   = (v, changed) => _putList(KEYS.promos, 'promos', v, changed);
const getCoupons  = () => { try { return JSON.parse(localStorage.getItem(KEYS.coupons))||[]; } catch { return []; } };
const putCoupons  = (v, changed) => _putList(KEYS.coupons, 'coupons', v, changed);
return { getPromos, getCoupons, putPromos, putCoupons, initBar };
})();
const Pont = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const OCC_IDS = ['noel', 'apres', 'valentin', 'paques', 'fete', 'halloween', 'black', 'cyber', 'hiver', 'printemps', 'proches', 'ete', 'rentree', 'automne'];
const _occCfgLu = () => { try { const m = JSON.parse(localStorage.getItem('elg_occasions_cfg') || 'null'); return (m && typeof m === 'object') ? m : {}; } catch (e) { return {}; } };
const _occMmjj = (s) => {
    s = String(s || '');
    if (!/^\d\d-\d\d$/.test(s)) return '';
    const m = +s.slice(0, 2), j = +s.slice(3);
    if (m < 1 || m > 12 || j < 1 || j > [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]) return '';
    return s;
  };
const _occNettoyer = (c) => {
    c = (c && typeof c === 'object') ? c : {};
    const coupees = (Array.isArray(c.coupees) ? c.coupees : []).map(String).filter((id, i, t) => OCC_IDS.indexOf(id) >= 0 && t.indexOf(id) === i);
    const decalages = {};
    const d = (c.decalages && typeof c.decalages === 'object') ? c.decalages : {};
    OCC_IDS.forEach((id) => {
      const x = d[id];
      if (!x || typeof x !== 'object') return;
      const du = _occMmjj(x.du), au = _occMmjj(x.au);
      if (du && au) decalages[id] = { du, au };
    });
    return { coupees, decalages };
  };
const _occAujourdhui = () => {
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
    catch (e) { const t = new Date(), p = (n) => (n < 10 ? '0' : '') + n; return t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate()); }
  };
const _occEtat = (brut) => {
    const O = (typeof window !== 'undefined') && window.Occasions;
    if (!O || typeof O.plagesAnnee !== 'function' || typeof O.occasionDu !== 'function') return _non('indisponible');
    const cfg = _occNettoyer(brut), jour = _occAujourdhui(), y = +jour.slice(0, 4);
    const defaut = {};
    O.plagesAnnee(y).forEach((p) => { defaut[p.id] = p; });
    const act = O.occasionDu(jour, cfg);
    const liste = OCC_IDS.map((id) => {
      const p = defaut[id] || { du: '', au: '' }, dec = cfg.decalages[id] || null;
      let du = p.du, au = p.au;
      if (dec && p.du) {   // même calcul que le moteur (appliquerCfg) : la fin passe à l'année suivante si elle précède le début
        du = p.du.slice(0, 4) + '-' + dec.du;
        au = (dec.au < dec.du ? String(+p.du.slice(0, 4) + 1) : p.du.slice(0, 4)) + '-' + dec.au;
      }
      return { id, defDu: p.du, defAu: p.au, du, au, coupee: cfg.coupees.indexOf(id) >= 0, decalee: !!dec };
    });
    const peut = (typeof Staff === 'undefined') || Staff.can('config-appearance:edit');
    return { ok: true, annee: y, aujourdhui: jour, active: act ? act.id : '', activeDu: act ? act.du : '', activeAu: act ? act.au : '',
      liste, cfg, peutModifier: !!peut };
  };
const occasionsDonnees = async () => {
    if (!_session()) return _non('session');
    return _occEtat(_occCfgLu());
  };
const occasionsEcrire = async (saisie) => {
    if (!_session()) return _non('session');
    if (typeof Staff !== 'undefined' && !Staff.can('config-appearance:edit')) return _non('droit');
    if (!saisie || typeof saisie !== 'object') return _non('parametre');
    if (typeof TursoDB === 'undefined' || !TursoDB.setConfig) return _non('indisponible');
    const cfg = _occNettoyer(saisie);
    try {
      const s = JSON.stringify(cfg);
      await TursoDB.setConfig('occasions_cfg', s);
      try { localStorage.setItem('elg_occasions_cfg', s); } catch (e) {}
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e).slice(0, 200) }; }
    const r = _occEtat(cfg);
    if (r && r.ok) r.ecrit = true;
    return r;
  };
const _goCfgLu = () => { try { return JSON.parse(localStorage.getItem('elg_grandes_occasions') || 'null') || {}; } catch (e) { return {}; } };
const _goPret = () => (typeof window !== 'undefined') && window.GrandesOccasions && window.Occasions && typeof DB !== 'undefined' && typeof Promo !== 'undefined';
const _goProduit = (p) => ({ id: String(p.id), nom: p.name || String(p.id), cat: p.category || '', prix: parseFloat(p.salePrice || p.price) || 0,
    sku: p.sku || '', actif: p.active !== false });
const _goPlan = (id, cfg, jour) => {
    const G = window.GrandesOccasions, occCfg = _occNettoyer(_occCfgLu()), oc = cfg.occ[id] || null;
    const coupee = occCfg.coupees.indexOf(id) >= 0;
    const plage = (!coupee) ? G.plageVisee(id, jour, occCfg, window.Occasions) : null;
    const v = (oc && plage) ? G.offresVoulues(id, oc, plage, DB.getProducts()) : { promos: [], coupons: [], notes: [] };
    const coupons = Promo.getCoupons(), promos = Promo.getPromos();
    // Un code déjà pris par un AUTRE coupon : on ne le remplace jamais, on le dit.
    const conflits = v.coupons.filter((c) => coupons.some((x) => x && x.code === c.code && x.id !== c.id)).map((c) => c.code);
    v.coupons = v.coupons.filter((c) => conflits.indexOf(c.code) < 0);
    v.coupons.forEach((c) => { c.usedCount = 0; c.usedBy = []; });
    G.attribuerPriorites(v.promos, promos);
    const maintenant = new Date().toISOString();
    return { oc, plage, coupee, notes: v.notes, conflits, voulus: v,
      promos: G.planifier(promos, v.promos, id, maintenant), coupons: G.planifier(coupons, v.coupons, id, maintenant) };
  };
const _goEtat = () => {
    const G = window.GrandesOccasions, O = window.Occasions;
    const cfg = G.nettoyer(_goCfgLu()), jour = G.aujourdhui(), occCfg = _occNettoyer(_occCfgLu());
    const act = O.occasionDu(jour, occCfg);
    const prods = DB.getProducts(), parId = {};
    prods.forEach((p) => { if (p) parId[String(p.id)] = p; });
    const vus = {};
    const occasions = G.IDS.map((id) => {
      const pl = _goPlan(id, cfg, jour), oc = pl.oc || G.nettoyerOcc(id, null);
      const ids = G.piecesDe(oc, prods);
      oc.produits.concat(ids).forEach((x) => { vus[x] = 1; });
      Object.keys(oc.offres || {}).forEach((k) => { const o = oc.offres[k] || {}; (o.pieces || []).forEach((x) => { vus[x] = 1; }); });
      const passee = G.plagePassee(id, jour, occCfg, O);
      return { id, configuree: !!pl.oc, coupee: pl.coupee, du: pl.plage ? pl.plage.du : '', au: pl.plage ? pl.plage.au : '', enCours: !!(pl.plage && pl.plage.enCours),
        cfg: oc, pieces: ids, notes: pl.notes, conflits: pl.conflits,
        changements: pl.promos.ecrire.length + pl.promos.retirer.length + pl.coupons.ecrire.length + pl.coupons.retirer.length,
        offresActives: Promo.getPromos().filter((x) => x && x.occasion === id).length + Promo.getCoupons().filter((x) => x && x.occasion === id).length,
        bilanDu: passee && !passee.enCours ? passee.du : '', bilanAu: passee && !passee.enCours ? passee.au : '' };
    });
    // La prochaine : celle en vitrine, sinon la première à venir.
    const avenir = occasions.filter((o) => o.du && !o.coupee).sort((a, b) => (a.du < b.du ? -1 : 1));
    const prochaine = act ? act.id : (avenir[0] ? avenir[0].id : '');
    const cats = (DB.getInvCats ? DB.getInvCats() : []).map((c) => ({ cle: c.catKey, nom: c.name || c.catKey,
      n: prods.filter((p) => p && p.active !== false && p.category === c.catKey).length }));
    // Toutes les pièces ACTIVES (la fenêtre compte la page et dresse les listes d'ensemble et de taux sans aller-retour),
    // plus celles que le réglage nomme encore (éteintes depuis : la fenêtre les montre pour qu'on puisse les retirer).
    const produits = {};
    prods.forEach((p) => { if (p && p.active !== false) produits[String(p.id)] = _goProduit(p); });
    Object.keys(vus).forEach((x) => { if (parId[x]) produits[x] = _goProduit(parId[x]); });
    return { ok: true, aujourdhui: jour, annee: +jour.slice(0, 4), active: act ? act.id : '', prochaine, occasions, categories: cats, produits,
      peutModifier: (typeof Staff === 'undefined') || Staff.can('promotions:edit'), peutAnnoncer: _droit('newsletter') };
  };
const grandesOccasionsDonnees = async () => {
    if (!_session()) return _non('session');
    if (!_droit('promotions')) return _non('droit');
    if (!_goPret()) return _non('indisponible');
    try { return _goEtat(); } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e).slice(0, 200) }; }
  };
const grandesOccasionsChercher = async (q, cat) => {
    if (!_session()) return _non('session');
    if (!_droit('promotions')) return _non('droit');
    if (!_goPret()) return _non('indisponible');
    const t = String(q || '').trim().toLowerCase(), c = String(cat || '');
    const l = DB.getProducts().filter((p) => p && p.active !== false && (!c || p.category === c)
      && (!t || String(p.name || '').toLowerCase().indexOf(t) >= 0 || String(p.sku || '').toLowerCase().indexOf(t) >= 0));
    return { ok: true, total: l.length, produits: l.slice(0, 300).map(_goProduit) };
  };
const grandesOccasionsEcrire = async (id, saisie) => {
    if (!_session()) return _non('session');
    if (typeof Staff !== 'undefined' && !Staff.can('promotions:edit')) return _non('droit');
    if (!_goPret()) return _non('indisponible');
    const G = window.GrandesOccasions;
    id = String(id || '');
    if (G.IDS.indexOf(id) < 0) return _non('parametre');
    const cfg = G.nettoyer(_goCfgLu());
    try {
      if (saisie && typeof saisie === 'object') {
        cfg.occ[id] = G.nettoyerOcc(id, saisie);
        const s = JSON.stringify(cfg);
        if (typeof TursoDB === 'undefined' || !TursoDB.setConfig) return _non('indisponible');
        await TursoDB.setConfig('grandes_occasions', s);
        try { localStorage.setItem('elg_grandes_occasions', s); } catch (e) {}
      }
      const pl = _goPlan(id, cfg, G.aujourdhui());
      let ecrits = 0, retires = 0, refus = 0;
      for (const e of pl.promos.ecrire) {
        const l = Promo.getPromos(), i = l.findIndex((x) => x && x.id === e.id);
        if (i >= 0) l[i] = e; else l.push(e);
        if (await Promo.putPromos(l, e)) ecrits++; else refus++;
      }
      for (const pid of pl.promos.retirer) {
        TursoDB.setLocalOnly('elg_promos', Promo.getPromos().filter((x) => x && x.id !== pid));
        if (await TursoDB.configListRemove('promos', pid)) retires++; else refus++;
      }
      for (const e of pl.coupons.ecrire) {
        const l = Promo.getCoupons(), i = l.findIndex((x) => x && x.id === e.id);
        if (i >= 0) l[i] = e; else l.push(e);
        if (await Promo.putCoupons(l, e)) ecrits++; else refus++;
      }
      for (const cid of pl.coupons.retirer) {
        TursoDB.setLocalOnly('elg_coupons', Promo.getCoupons().filter((x) => x && x.id !== cid));
        if (await TursoDB.configListRemove('coupons', cid)) retires++; else refus++;
      }
      try { if (Promo.initBar) Promo.initBar(); } catch (e) {}
      const r = _goEtat();
      r.ecrit = true; r.id = id; r.ecrits = ecrits; r.retires = retires; r.refus = refus;
      if (refus) { r.ok = false; r.motif = 'nuage'; r.detail = (TursoDB.lastListError && TursoDB.lastListError()) || ''; }
      return r;
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e).slice(0, 200) }; }
  };
const grandesOccasionsRapport = async (id) => {
    if (!_session()) return _non('session');
    if (!_droit('promotions')) return _non('droit');
    if (!_goPret()) return _non('indisponible');
    const G = window.GrandesOccasions;
    id = String(id || '');
    if (G.IDS.indexOf(id) < 0) return _non('parametre');
    const cfg = G.nettoyer(_goCfgLu()), jour = G.aujourdhui(), oc = cfg.occ[id] || G.nettoyerOcc(id, null);
    const pl = G.plagePassee(id, jour, _occNettoyer(_occCfgLu()), window.Occasions);
    if (!pl) return { ok: true, id, vide: true };
    const prods = DB.getProducts(), pieces = G.piecesDe(oc, prods);
    // Les offres DE CETTE ANNÉE-LÀ : leurs noms commencent par « <Occasion> <année> · » ; les codes, ceux de ses coupons.
    const v = G.offresVoulues(id, oc, { du: pl.du, au: pl.au, annee: pl.annee }, prods);
    const codes = v.coupons.map((c) => c.code).concat(Promo.getCoupons().filter((c) => c && c.occasion === id).map((c) => c.code));
    const b = G.bilan(pl, DB.getOrders ? DB.getOrders() : [], pieces, G.prefixeNoms(id, pl.annee), codes, prods);
    return Object.assign({ ok: true, id, enCours: !!pl.enCours }, b);
  };
const grandesOccasionsAnnoncer = async (id) => {
    if (!_session()) return _non('session');
    if (!_droit('newsletter')) return _non('droit');
    if (!_goPret() || typeof Newsletter === 'undefined' || !Newsletter._campagneEcrireCoeur) return _non('indisponible');
    const G = window.GrandesOccasions;
    id = String(id || '');
    if (G.IDS.indexOf(id) < 0) return _non('parametre');
    const cfg = G.nettoyer(_goCfgLu()), oc = cfg.occ[id] || G.nettoyerOcc(id, null), jour = G.aujourdhui();
    const pl = G.plageVisee(id, jour, _occNettoyer(_occCfgLu()), window.Occasions);
    if (!pl) return _non('dates');
    const site = (Newsletter.siteUrl ? Newsletter.siteUrl() : 'https://www.sandriza.com/') + '#shop?occ=' + id;
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const jourTxt = (s, en) => { try { return new Date(s + 'T12:00:00').toLocaleDateString(en ? 'en-CA' : 'fr-CA', { day: 'numeric', month: 'long' }); } catch (e) { return s; } };
    const corps = (en) => {
      const t = G.PAGE[id][en ? 1 : 0], off = G.resumeOffres(id, oc, en);
      const quand = pl.du === pl.au ? (en ? 'On ' : 'Le ') + jourTxt(pl.du, en) : (en ? 'From ' + jourTxt(pl.du, en) + ' to ' + jourTxt(pl.au, en) : 'Du ' + jourTxt(pl.du, en) + ' au ' + jourTxt(pl.au, en));
      return '<h1 style="text-align:center">' + esc(t[1]) + '</h1><p style="text-align:center">' + esc(t[2]) + '</p>'
        + '<p style="text-align:center"><strong>' + esc(quand) + '</strong></p>'
        + (off.length ? '<ul>' + off.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '')
        + '<p style="text-align:center"><a href="' + esc(site) + '" style="font-weight:600">' + (en ? 'Discover the selection' : 'Découvrir la sélection') + '</a></p>';
    };
    const html = Newsletter.bilingualHtml ? Newsletter.bilingualHtml(corps(false), corps(true)) : corps(false);
    const nom = G.NOMS[id][0] + ' ' + pl.annee + ' · annonce';
    try {
      const r = await Newsletter._campagneEcrireCoeur('', { nom, sujet: G.PAGE[id][0][1] + ' · ' + G.PAGE[id][0][2], html, segment: 'all', canal: 'email' });
      return r && r.ok ? { ok: true, id: r.id, nom } : (r || _non('echec'));
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e).slice(0, 200) }; }
  };
const l = Array.isArray(ligne && ligne.ensemble) ? ligne.ensemble : ((p && p.ensemble && Array.isArray(p.ensemble.pieces)) ? p.ensemble.pieces : []);
const n = l.filter((x) => x && x.nom).map((x) => String(x.nom).slice(0, 60)).slice(0, 3);
return { occasionsDonnees, occasionsEcrire, grandesOccasionsDonnees, grandesOccasionsChercher, grandesOccasionsEcrire, grandesOccasionsRapport, grandesOccasionsAnnoncer };
})();
return { Promo, Pont, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["config-appearance:edit","newsletter","promotions","promotions:edit"] };
};
