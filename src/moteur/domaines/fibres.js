'use strict';
/* ══ LE DOMAINE FIBRES (étape 3) — RÉÉCRIT d'après assets/js/fibres.js et pont.js (fibres*) ══
   L'étiquetage des textiles (C.R.C. c. 1551) : une analyse par fiche (lecture de l'IA au microscope, composition à 100 %,
   entretien, pays, vinyle), son étiquette thermocollante, les planches à découper (Cricut), l'historique d'impression.
   Les TABLES (fibres, pays, entretien court, profils, presse, planche) viennent du site dans cles.json (FIBRES). */
const { non } = require('../outils');
const D = require('../donnees');
const ECR = require('../ecritures');
const PE = require('../produits-ecriture');
const CLES = require('../cles.json');
const CB = require('../codebarre');
const { consigneAnalyse } = require('../fibres-consigne');

const T = CLES.FIBRES;
const LS = 'elg_fibres_analyses', CFG = 'fibres_analyses';
const LS_IMP = 'elg_fibres_impressions', CFG_IMP = 'fibres_impressions';
const FIBRE = {}; T.LISTE_FIBRES.forEach((f) => { FIBRE[f.cle] = f; });
const PAYS = {}; T.PAYS.forEach((p) => { PAYS[p.cle] = p; });
const FOND = {}; T.FONDS.forEach((f) => { FOND[f.cle] = f; });
const ENTRETIEN_CONNUS = new Set(CLES.ENTRETIEN.map((c) => c.cle));

// ── la composition : contrôlée, triée, regroupée (art. 30, 31) ──
function composer(composition) {
  const src = Array.isArray(composition) ? composition : [];
  const vues = new Set(); const brutes = [];
  for (const x of src) {
    if (!x || !FIBRE[x.fibre]) continue;
    const pct = Math.round(+x.pct);
    if (!isFinite(pct) || pct <= 0) continue;
    if (pct > 100) return { ok: false, motif: 'pct', lignes: [], total: pct };
    if (vues.has(x.fibre)) return { ok: false, motif: 'double', fibre: x.fibre, lignes: [], total: 0 };
    vues.add(x.fibre); brutes.push({ fibre: x.fibre, pct });
  }
  const total = brutes.reduce((s, x) => s + x.pct, 0);
  if (!brutes.length) return { ok: false, motif: 'vide', lignes: [], total: 0 };
  if (total !== 100) return { ok: false, motif: 'total', lignes: [], total };
  brutes.sort((a, b) => b.pct - a.pct || T.LISTE_FIBRES.indexOf(FIBRE[a.fibre]) - T.LISTE_FIBRES.indexOf(FIBRE[b.fibre]));
  const grandes = brutes.filter((x) => x.pct >= 5), petites = brutes.filter((x) => x.pct < 5);
  const lignes = grandes.map((x) => ({ fibre: x.fibre, pct: x.pct, fr: FIBRE[x.fibre].fr, en: FIBRE[x.fibre].en }));
  if (petites.length) {
    const p = petites.reduce((s, x) => s + x.pct, 0), plus = petites.length > 1;
    lignes.push({ fibre: 'autre', pct: p, fr: plus ? 'Autres fibres' : 'Autre fibre', en: plus ? 'Other fibres' : 'Other fibre' });
  }
  return { ok: true, lignes, total };
}
const ligneFibre = (l) => { const fr = String(l.fr).toUpperCase(), en = String(l.en).toUpperCase(); return l.pct + ' % ' + (fr === en ? fr : fr + ' / ' + en); };
const resume = (composition) => { const c = composer(composition); return c.ok ? c.lignes.map((l) => l.pct + ' % ' + String(l.fr).toLowerCase()).join(', ') : ''; };
const etat = (a) => (a && composer(a.composition).ok ? 'confirmee' : 'a_confirmer');
// « Fibres mixtes » gardé, mais l'analyse a reconnu des fibres : l'entretien et la presse suivent CES fibres.
const fibresVues = (lecture) => {
  const l = lecture || {};
  return [l.principale].concat(Array.isArray(l.possibles) ? l.possibles : [])
    .filter((k, i, t) => k && k !== 'mixte' && FIBRE[k] && t.indexOf(k) === i).map((k) => ({ fibre: k, pct: 10 }));
};
// La presse : la fibre la plus fragile présente décide (°C et °F, secondes).
function presse(composition, lecture) {
  let c = (Array.isArray(composition) ? composition : []).filter((x) => T.PRESSE[x && x.fibre] && (+x.pct || 0) > 0);
  if (c.length && c.every((x) => x.fibre === 'mixte')) { const v = fibresVues(lecture); if (v.length) c = v; }
  if (!c.length) return null;
  const pire = c.reduce((m, x) => (T.PRESSE[x.fibre][0] < T.PRESSE[m.fibre][0] ? x : m), c[0]);
  const p = T.PRESSE[pire.fibre], f = Math.round(p[0] * 9 / 5 + 32);
  return { degres: p[0], fahrenheit: f, secondes: p[1], fibre: pire.fibre, texte: 'PRESSE ' + p[0] + ' °C / ' + f + ' °F · ' + p[1] + ' s' };
}
// L'entretien proposé : la famille la plus délicate présente (10 % et plus) décide.
function entretienPropose(composition, lecture) {
  let c = (Array.isArray(composition) ? composition : []).filter((x) => FIBRE[x && x.fibre]);
  if (c.length && c.every((x) => x.fibre === 'mixte')) { const v = fibresVues(lecture); if (v.length) c = v; }
  if (!c.length) return [];
  const fortes = c.filter((x) => (+x.pct || 0) >= 10);
  const base = (fortes.length ? fortes : c).reduce((m, x) => { const f = FIBRE[x.fibre].famille; return T.RANG_FAMILLE[f] > T.RANG_FAMILLE[m] ? f : m; }, 'vegetale');
  let codes = T.PROFILS[base].slice();
  if (base === 'vegetale' && c.some((x) => FIBRE[x.fibre].famille === 'synthetique')) codes = codes.map((k) => (k === 'rep_moyen' ? 'rep_bas' : k));
  return ENTRETIEN_CONNUS.size ? codes.filter((k) => ENTRETIEN_CONNUS.has(k)) : codes;
}
const numeroCa = (mg) => String(mg.get('elg_biz_ca_no') || '').trim().replace(/^CA\s*/i, '');
// L'étiquette : ce qui s'imprime, ligne par ligne (la fenêtre ne compose rien).
function etiquette(mg, analyse, taille) {
  const a = analyse || {};
  const c = composer(a.composition);
  const codes = new Set(Array.isArray(a.entretien) ? a.entretien : []);
  const symboles = []; T.SYMBOLES.forEach((g) => { const k = g.find((x) => codes.has(x)); if (k) symboles.push(k); });
  const soins = []; T.MOTS.forEach((g) => { const k = g.find((x) => codes.has(x) && T.COURT[x]); if (k) soins.push(T.COURT[k][0] + ' · ' + T.COURT[k][1]); });
  const p = PAYS[a.pays] || PAYS[T.PAYS_DEFAUT];
  const ca = numeroCa(mg);
  const fond = FOND[a.fond] || FOND.fonce;
  let code = '', nbModules = 0, barres = [];
  if (a.no) {
    try { code = CB.chargeUtile(a.no); const m = CB.modules(code, { quiet: 0 }); if (m) { nbModules = m.totalModules; barres = m.bars.map((b) => [b.x, b.w]); } }
    catch (e) { code = ''; nbModules = 0; barres = []; }
  }
  return { ok: c.ok, motif: c.ok ? '' : c.motif, fond: fond.cle, couleurFond: fond.fond, couleurEncre: fond.encre, miroir: fond.miroir,
    taille: String(taille || '').trim().toUpperCase().slice(0, 6), compo: c.ok ? c.lignes.map(ligneFibre) : [], soins: soins.slice(0, 3), symboles,
    pays: (p.fr + ' / ' + p.en).toUpperCase(), identite: T.MARQUE + ' · CA ' + (ca || T.CA_VIDE), caManquant: !ca, code, modules: nbModules, barres };
}
// La planche, en millimètres, et ses feuilles (un seul vinyle par feuille ; une feuille entamée se finit).
function disposition(mode) {
  const m = T.MODES[mode] || T.MODES.vinyle;
  const lz = m.cols * T.ETIQ.l + (m.cols - 1) * m.ecartX, hz = m.rangs * T.ETIQ.h + (m.rangs - 1) * m.ecartY;
  const page = { l: lz, h: hz };
  const x0 = (page.l - lz) / 2, y0 = (page.h - hz) / 2;
  const cases = [];
  for (let r = 0; r < m.rangs; r++) for (let c = 0; c < m.cols; c++) cases.push({ x: x0 + c * (T.ETIQ.l + m.ecartX), y: y0 + r * (T.ETIQ.h + m.ecartY) });
  return { mode: m.cle, cols: m.cols, rangs: m.rangs, parFeuille: m.cols * m.rangs, page, etiquette: T.ETIQ, cases, zone: { l: T.FEUILLE_VINYLE.l, h: T.FEUILLE_VINYLE.h } };
}
function feuilles(selection, mode, sauter, analyses) {
  const d = disposition(mode), par = d.parFeuille;
  const parId = {}; analyses.forEach((a) => { parId[a.id] = a; });
  const out = [];
  T.FONDS.forEach((f) => {
    const items = [];
    (Array.isArray(selection) ? selection : []).forEach((s) => {
      const a = s && parId[s.id];
      if (!a || (FOND[a.fond] ? a.fond : 'fonce') !== f.cle) return;
      const n = Math.max(0, Math.min(500, parseInt(s.n, 10) || 0));
      for (let i = 0; i < n; i++) items.push({ id: a.id, taille: String(s.taille || '').slice(0, 6) });
    });
    if (!items.length) return;
    const brut = Array.isArray(sauter) ? sauter : ((sauter && sauter[f.cle]) || []);
    let pris = new Set(brut.map((x) => parseInt(x, 10)).filter((x) => x >= 0 && x < par));
    if (pris.size >= par) pris = new Set();
    let premiere = true;
    while (items.length) {
      const cases = new Array(par).fill(null);
      for (let i = 0; i < par && items.length; i++) { if (!(premiere && pris.has(i))) cases[i] = items.shift(); }
      out.push({ fond: f.cle, miroir: f.miroir, papier: f.papier, cases, utilisees: premiere ? Array.from(pris) : [] });
      premiere = false;
    }
  });
  return { disposition: d, feuilles: out };
}
// La réponse de l'IA, nettoyée : jamais une clé inconnue, jamais un texte sans borne ; le type le moins sûr décide.
function lireLecture(st) {
  const s = (st && typeof st === 'object') ? st : {};
  const t = (v, n) => String(v == null ? '' : v).trim().slice(0, n || 900);
  const cle = (v) => { const k = String(v || '').trim().toLowerCase(); return FIBRE[k] ? k : ''; };
  const nombre = (v) => Number(String(v == null ? '' : v).replace(',', '.').replace(/[^0-9.]/g, ''));
  const conf = String(s.confiance || '').toLowerCase().replace('é', 'e');
  const possibles = Array.from(new Set((Array.isArray(s.fibres_possibles) ? s.fibres_possibles : []).map(cle).filter(Boolean)));
  const principale = cle(s.fibre_principale) === 'mixte' ? '' : cle(s.fibre_principale);
  const c = nombre(s.certitude);
  const certitude = isFinite(c) ? Math.max(0, Math.min(100, Math.round(c))) : 0;
  const distinctes = [];
  (Array.isArray(s.fibres_distinctes) ? s.fibres_distinctes : []).forEach((d) => {
    const o = (d && typeof d === 'object') ? d : { fibre: d };
    const k = cle(o.fibre);
    if (!k || k === 'mixte' || distinctes.some((x) => x.fibre === k) || distinctes.length >= 4) return;
    const cd = nombre(o.certitude);
    distinctes.push({ fibre: k, certitude: String(o.certitude == null ? '' : o.certitude).trim() !== '' && isFinite(cd) ? Math.max(0, Math.min(100, Math.round(cd))) : 0, indice: t(o.indice, 300) });
  });
  let princ = principale, cert = certitude;
  if (distinctes.length >= 2) {
    if (!princ || !distinctes.some((x) => x.fibre === princ)) princ = distinctes[0].fibre;
    cert = Math.min.apply(null, distinctes.map((x) => x.certitude));
  }
  const concluante = !!princ && cert >= T.SEUIL_CERTITUDE;
  const autres = possibles.concat(distinctes.map((x) => x.fibre)).filter((k, i, a) => a.indexOf(k) === i);
  return {
    morphologie: t(s.morphologie), parois: t(s.parois_diametre), comparaison: t(s.comparaison), estimation: t(s.estimation),
    principale: princ, confiance: ['faible', 'moyenne', 'elevee'].indexOf(conf) >= 0 ? conf : 'faible',
    possibles: autres.filter((k) => k !== princ && k !== 'mixte'), distinctes: distinctes.length >= 2 ? distinctes : [],
    certitude: cert, concluante,
    raison: concluante ? '' : (t(s.raison, 400) || (princ ? '' : 'La photo ne permet pas de reconnaître la fibre.')),
    conseil: concluante ? '' : t(s.conseil, 400),
    corriger: concluante ? [] : (Array.isArray(s.a_corriger) ? s.a_corriger : []).map((x) => {
      const o = (x && typeof x === 'object') ? x : { geste: x };
      return { geste: t(o.geste, 160), pourquoi: t(o.pourquoi, 240) };
    }).filter((x) => x.geste).slice(0, 5),
  };
}

/* ── les analyses (liste fibres_analyses, écrite ENTRÉE PAR ENTRÉE) ── */
const lire = (mg) => { try { const v = JSON.parse(mg.get(LS) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const lireImpressions = (mg) => { try { const v = JSON.parse(mg.get(LS_IMP) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const txt = (t, n) => String(t == null ? '' : t).trim().slice(0, n || 80);
const prochainNo = (arr) => 'AF-' + String(arr.reduce((m, a) => Math.max(m, parseInt(String(a.no || '').replace(/\D/g, ''), 10) || 0), 0) + 1).padStart(4, '0');
function lectureNette(l) {
  if (!l || typeof l !== 'object') return null;
  const x = lireLecture({ morphologie: l.morphologie, parois_diametre: l.parois, comparaison: l.comparaison, estimation: l.estimation,
    fibre_principale: l.principale, confiance: l.confiance, fibres_possibles: l.possibles, certitude: l.certitude, raison: l.raison,
    conseil: l.conseil, fibres_distinctes: l.distinctes, a_corriger: l.corriger });
  if (!x.estimation && !x.morphologie) return null;
  return Object.assign(x, { modele: txt(l.modele, 40), cout: Math.max(0, +l.cout || 0), le: txt(l.le, 30) });
}

/* L'environnement d'une opération : droits des produits lus d'avance, l'heure et le hasard du moteur. */
async function env(ctx) {
  const droits = {}; for (const g of ['add', 'edit', 'delete']) droits[g] = !!(await ctx.droit('products:' + g));
  const s = await ctx.session();
  const E = {
    mg: ctx.magasin, peut: (g) => !!droits[g],
    maintenant: () => new Date(ctx.maintenant()).toISOString(),
    uid: (pre, n) => pre + ctx.maintenant().toString(36) + ctx.aleatoire().toString(36).slice(2, 2 + n),
    // Staff.getCurrentStaff : le nom (ou le courriel) de la personne connectée.
    qui: () => (s ? String(s.name || s.email || '') : ''),
    poserLocal: (arr) => ctx.magasin.set(LS, JSON.stringify(arr)),
    pousser: (e) => ECR.fiable(ctx, 'config_list_upsert', { key: CFG, item: e, position: 'append' }, 'liste : ' + CFG).then(() => true, () => false),
    oter: (id) => ECR.fiable(ctx, 'config_list_remove', { key: CFG, id }, 'liste : ' + CFG).then(() => true, () => false),
  };
  return E;
}
async function copierSurFiche(ctx, E, a) {
  if (!E.peut('edit')) return { ok: false, motif: 'droit' };
  const p = D.produit(E.mg, a.produitId);
  if (!p) return { ok: false, motif: 'produit' };
  const avant = p.entretien && typeof p.entretien === 'object' ? p.entretien : {};
  const entretien = { codes: a.entretien.slice(), autre: String(avant.autre || ''), composition: resume(a.composition) };
  let r; try { r = await PE.upsertPatch(ctx, 'products', p.id, { entretien }, null); } catch (e) { r = { ok: false }; }
  if (!r || !r.ok) return { ok: false, motif: 'nuage' };
  PE.produitLocal(ctx, p.id, { entretien });
  return { ok: true };
}

/* ── les gestes ── */
async function ecrire(ctx, s0) {
  const E = await env(ctx);
  const s = s0 || {};
  const id = String(s.id || '');
  if (!E.peut(id ? 'edit' : 'add')) return { ok: false, motif: 'droit' };
  const arr = lire(E.mg);
  const i = id ? arr.findIndex((a) => a.id === id) : -1;
  if (id && i < 0) return { ok: false, motif: 'introuvable' };
  const avant = i >= 0 ? arr[i] : null;
  const composition = (Array.isArray(s.composition) ? s.composition : []).filter((x) => x && FIBRE[x.fibre] && (+x.pct || 0) > 0).map((x) => ({ fibre: x.fibre, pct: Math.round(+x.pct) }));
  if (composition.length) { const c = composer(composition); if (!c.ok) return { ok: false, motif: 'composition_' + c.motif, total: c.total }; }
  const produits = D.produits(E.mg);
  const produitId = txt(s.produitId, 60);
  if (produitId && !produits.some((p) => p.id === produitId)) return { ok: false, motif: 'produit' };
  const nomProvisoire = produitId ? '' : txt(s.nomProvisoire, 80);
  const entretien = Array.from(new Set((Array.isArray(s.entretien) ? s.entretien : []).map(String).filter((k) => !ENTRETIEN_CONNUS.size || ENTRETIEN_CONNUS.has(k))));
  const e = Object.assign({}, avant || {}, {
    id: avant ? avant.id : E.uid('fib_', 5),
    no: avant ? avant.no : prochainNo(arr),
    lecture: 'lecture' in s ? lectureNette(s.lecture) : (avant ? avant.lecture || null : null),
    tentatives: 'tentatives' in s ? (Array.isArray(s.tentatives) ? s.tentatives : []).map(lectureNette).filter(Boolean).slice(-5)
      : (avant && Array.isArray(avant.tentatives) ? avant.tentatives : []),
    composition, entretien,
    fond: FOND[s.fond] ? s.fond : 'fonce',
    pays: PAYS[s.pays] ? s.pays : T.PAYS_DEFAUT,
    produitId, nomProvisoire,
    remarque: txt(s.remarque, 400),
    impressions: avant && Array.isArray(avant.impressions) ? avant.impressions : [],
    creeLe: avant ? avant.creeLe : E.maintenant(),
    creePar: avant ? (avant.creePar || '') : E.qui(),
    majLe: E.maintenant(),
  });
  if (!produitId && !nomProvisoire) return { ok: false, motif: 'produit_ou_nom' };
  delete e.reserve;
  if (i >= 0) arr[i] = e; else arr.push(e);
  E.poserLocal(arr);
  if (!(await E.pousser(e))) {
    const a2 = lire(E.mg); const j = a2.findIndex((x) => x.id === e.id);
    if (j >= 0) { if (avant) a2[j] = avant; else a2.splice(j, 1); E.poserLocal(a2); }
    return { ok: false, motif: 'nuage' };
  }
  let fiche = null;
  if (s.copierFiche && produitId && composition.length) fiche = await copierSurFiche(ctx, E, e);
  return { ok: true, entree: e, fiche };
}
async function reserver(ctx) {
  const E = await env(ctx);
  if (!E.peut('add')) return { ok: false, motif: 'droit' };
  const arr = lire(E.mg);
  const e = { id: E.uid('fib_', 5), no: prochainNo(arr), reserve: true, lecture: null, tentatives: [], composition: [], entretien: [],
    fond: 'fonce', pays: T.PAYS_DEFAUT, produitId: '', nomProvisoire: '', remarque: '', impressions: [],
    creeLe: E.maintenant(), creePar: E.qui(), majLe: E.maintenant() };
  arr.push(e); E.poserLocal(arr);
  if (!(await E.pousser(e))) {
    const a2 = lire(E.mg); const j = a2.findIndex((x) => x.id === e.id);
    if (j >= 0) { a2.splice(j, 1); E.poserLocal(a2); }
    return { ok: false, motif: 'nuage' };
  }
  return { ok: true, entree: e };
}
async function supprimer(ctx, id) {
  const E = await env(ctx);
  if (!E.peut('delete')) return { ok: false, motif: 'droit' };
  const arr = lire(E.mg);
  const i = arr.findIndex((a) => a.id === String(id || ''));
  if (i < 0) return { ok: false, motif: 'introuvable' };
  const e = arr[i];
  arr.splice(i, 1); E.poserLocal(arr);
  if (!(await E.oter(e.id))) { const a2 = lire(E.mg); a2.splice(Math.min(i, a2.length), 0, e); E.poserLocal(a2); return { ok: false, motif: 'nuage' }; }
  return { ok: true, entree: e };
}
// Une planche exportée : le compteur de chaque analyse, et une entrée dans l'historique (à part des analyses).
async function impression(ctx, planche) {
  const E = await env(ctx);
  if (!E.peut('edit')) return { ok: false, motif: 'droit' };
  const pl = planche || {};
  const arr = lire(E.mg);
  const le = E.maintenant(), par = E.qui();
  const parId = {};
  (Array.isArray(pl.lignes) ? pl.lignes : []).forEach((l) => {
    const n = parseInt(l && l.n, 10) || 0;
    if (!l || n <= 0 || !arr.some((x) => x.id === l.id)) return;
    const t = String(l.taille || '').trim().toUpperCase().slice(0, 6);
    const p = parId[l.id] || (parId[l.id] = { n: 0, tailles: {} });
    p.n += n; p.tailles[t] = (p.tailles[t] || 0) + n;
  });
  const ids = Object.keys(parId);
  if (!ids.length) return { ok: false, motif: 'vide' };
  const prods = {}; D.produits(E.mg).forEach((p) => { prods[p.id] = p; });
  const entree = {
    id: E.uid('imp_', 4), le, par, mode: T.MODES[pl.mode] ? pl.mode : 'vinyle',
    feuilles: { fonce: Math.max(0, parseInt(pl.feuilles && pl.feuilles.fonce, 10) || 0), pale: Math.max(0, parseInt(pl.feuilles && pl.feuilles.pale, 10) || 0) },
    total: ids.reduce((s, id) => s + parId[id].n, 0), lignes: [],
  };
  const touchees = [];
  ids.forEach((id) => {
    const a = arr.find((x) => x.id === id);
    const p = a.produitId ? prods[a.produitId] : null;
    Object.keys(parId[id].tailles).forEach((t) => {
      entree.lignes.push({ analyseId: id, no: a.no || '', nom: p ? (p.name || '') : (a.nomProvisoire || ''), produitId: a.produitId || '',
        resume: resume(a.composition), fond: a.fond || 'fonce', taille: t, n: parId[id].tailles[t] });
    });
    a.imprimeTotal = (parseInt(a.imprimeTotal, 10) || 0) + parId[id].n;
    a.impressions = (Array.isArray(a.impressions) ? a.impressions : []).concat([{ le, n: parId[id].n, par, planche: entree.id, tailles: parId[id].tailles }]).slice(-20);
    a.majLe = le;
    touchees.push(a);
  });
  E.poserLocal(arr);
  const h = lireImpressions(E.mg); h.push(entree); E.mg.set(LS_IMP, JSON.stringify(h));
  let echecs = 0;
  if (!(await ECR.fiable(ctx, 'config_list_upsert', { key: CFG_IMP, item: entree, position: 'append' }, 'liste : ' + CFG_IMP).then(() => true, () => false))) echecs++;
  for (const a of touchees) { if (!(await E.pousser(a))) echecs++; }
  return echecs ? { ok: false, motif: 'nuage', echecs } : { ok: true, n: entree.total, entree };
}
// L'historique pour la fenêtre : le plus récent d'abord, les noms de produits relus.
function historique(mg, maintenant, max) {
  const prods = {}; D.produits(mg).forEach((p) => { prods[p.id] = p; });
  const analyses = {}; lire(mg).forEach((a) => { analyses[a.id] = a; });
  const L = lireImpressions(mg).map((x, i) => ({ x, i })).sort((a, b) => String(b.x.le || '').localeCompare(String(a.x.le || '')) || b.i - a.i).map((o) => o.x);
  const mois = new Date(maintenant).toISOString().slice(0, 7);
  return {
    total: L.reduce((s, x) => s + (parseInt(x.total, 10) || 0), 0),
    ceMois: L.filter((x) => String(x.le || '').slice(0, 7) === mois).reduce((s, x) => s + (parseInt(x.total, 10) || 0), 0),
    planches: L.length,
    liste: L.slice(0, Math.max(1, parseInt(max, 10) || 200)).map((x) => ({
      id: x.id, le: x.le, par: x.par || '', mode: x.mode, feuilles: x.feuilles || {}, total: x.total || 0,
      lignes: (x.lignes || []).map((l) => {
        const a = analyses[l.analyseId]; const pid = a ? a.produitId : l.produitId; const p = pid ? prods[pid] : null;
        return Object.assign({}, l, { nom: p ? (p.name || l.nom) : (a ? (a.nomProvisoire || l.nom) : l.nom), rattache: !!p, supprimee: !a });
      }),
    })),
  };
}

/* ── le pont (pont.js fibres*) ── */
async function garde(ctx) {
  if (!(await ctx.session())) return non('session');
  if (!(await ctx.droit('products'))) return non('droit');
  return null;
}
const ficheProduit = (p) => ({ id: p.id, nom: p.name || '', ref: (p && (p.ref || p.id)) || '', tailles: Array.isArray(p.sizes) ? p.sizes.map(String).slice(0, 20) : [] });
function resumeAnalyse(a, prods) {
  const p = a.produitId ? prods[a.produitId] : null;
  return {
    id: a.id, no: a.no || '', etat: etat(a), resume: resume(a.composition),
    lecture: a.lecture || null, tentatives: Array.isArray(a.tentatives) ? a.tentatives : [], composition: Array.isArray(a.composition) ? a.composition : [],
    entretien: Array.isArray(a.entretien) ? a.entretien : [], fond: a.fond || 'fonce', pays: a.pays || T.PAYS_DEFAUT,
    produitId: a.produitId || '', produit: p ? ficheProduit(p) : null, produitAbsent: !!(a.produitId && !p),
    nomProvisoire: a.nomProvisoire || '', remarque: a.remarque || '', reserve: !!a.reserve,
    impressions: (Array.isArray(a.impressions) ? a.impressions : []).slice(-5), imprime: parseInt(a.imprimeTotal, 10) || 0,
    creeLe: a.creeLe || '', creePar: a.creePar || '', majLe: a.majLe || '',
  };
}
// pont.js _fibresAppel : le verdict d'un geste d'écriture, réduit à ce que la fenêtre lit.
const appel = async (ctx, fn) => {
  const g = await garde(ctx); if (g) return g;
  let r;
  try { r = await fn(); } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  if (r && r.ok) return { ok: true, id: r.entree ? r.entree.id : '', no: r.entree ? r.entree.no : '', fiche: r.fiche || null, n: r.n || 0 };
  return { ok: false, motif: (r && r.motif) || 'echec', total: r && r.total };
};

module.exports = {
  'fibres:donnees': async (ctx) => {
    const g = await garde(ctx); if (g) return g;
    const mg = ctx.magasin;
    const prods = {}; D.produits(mg).forEach((p) => { prods[p.id] = p; });
    const ca = numeroCa(mg);
    return {
      ok: true,
      analyses: lire(mg).slice().sort((a, b) => String(b.majLe || '').localeCompare(String(a.majLe || ''))).map((a) => resumeAnalyse(a, prods)),
      fibres: T.LISTE_FIBRES.map((f) => ({ cle: f.cle, fr: f.fr, en: f.en })), seuilCertitude: T.SEUIL_CERTITUDE,
      pays: T.PAYS.map((p) => ({ cle: p.cle, nom: p.nom, nomEn: p.en.replace(/^Made in /, ''), fr: p.fr, en: p.en })), paysDefaut: T.PAYS_DEFAUT,
      fonds: T.FONDS.map((f) => ({ cle: f.cle, nom: f.nom, papier: f.papier, miroir: f.miroir, fond: f.fond, encre: f.encre })),
      modes: Object.keys(T.MODES).map((k) => ({ cle: k, nom: T.MODES[k].nom, parFeuille: T.MODES[k].cols * T.MODES[k].rangs })),
      etiquette: { l: T.ETIQ.l, h: T.ETIQ.h },
      entretien: CLES.ENTRETIEN.map((c) => ({ cle: c.cle, groupe: c.groupe, fr: c.fr, en: c.en, ico: c.ico || '', court: T.COURT[c.cle] || null })),
      entretienGroupes: CLES.ENTRETIEN_GROUPES.map((x) => ({ cle: x.cle, fr: x.fr, en: x.en })),
      ca: { numero: ca, manquant: !ca, gabarit: T.CA_VIDE },
      historique: historique(mg, ctx.maintenant(), 200),
      peutAjouter: await ctx.droit('products:add'), peutModifier: await ctx.droit('products:edit'), peutSupprimer: await ctx.droit('products:delete'),
    };
  },
  // Un produit à rattacher : nom, référence ou SKU ; 30 au plus.
  'fibres:produits': async (ctx, q) => {
    const g = await garde(ctx); if (g) return g;
    const t = String(q || '').trim().toLowerCase();
    const L = D.produits(ctx.magasin);
    const pris = t ? L.filter((p) => String(p.name || '').toLowerCase().indexOf(t) >= 0 || String((p.ref || p.id) || '').toLowerCase().indexOf(t) >= 0
      || String(p.sku || '').toLowerCase().indexOf(t) >= 0) : L;
    return { ok: true, total: pris.length, produits: pris.slice(0, 30).map(ficheProduit) };
  },
  // L'étiquette d'une saisie EN COURS, l'entretien proposé et le verdict de la composition.
  'fibres:apercu': async (ctx, saisie, taille) => {
    const g = await garde(ctx); if (g) return g;
    const s = saisie || {};
    const c = composer(s.composition);
    return { ok: true, composition: { ok: c.ok, motif: c.motif || '', total: c.total }, etiquette: etiquette(ctx.magasin, s, taille), propose: entretienPropose(s.composition, s.lecture) };
  },
  // La lecture au microscope par l'IA (1 à 4 photos), par le relais ia-texte-proxy.php.
  'fibres:analyser': async (ctx, images) => {
    const g = await garde(ctx); if (g) return g;
    try {
      const E = await env(ctx);
      if (!E.peut('add') && !E.peut('edit')) return { ok: false, motif: 'droit' };
      const L = (Array.isArray(images) ? images : []).map(String).filter((d) => /^data:image\/(jpeg|png|webp);base64,/.test(d)).slice(0, T.IMAGES_MAX);
      if (!L.length) return { ok: false, motif: 'photo' };
      if (L.some((d) => d.length * 0.75 > T.IMAGE_OCTETS_MAX)) return { ok: false, motif: 'photo_lourde' };
      let rep;
      try {
        const r = await ctx.post('ia-texte-proxy.php', { modele: 'claude-sonnet-5', consigne: consigneAnalyse(L.length), images: L, json: true, plafondJetons: 2000, geste: 'fibres' });
        rep = r.illisible ? { ok: false, motif: 'reponse', detail: 'HTTP ' + r.status } : r.json;
      } catch (e) { return { ok: false, motif: 'injoignable', detail: String((e && e.message) || e) }; }
      if (!rep || !rep.ok) return { ok: false, motif: (rep && rep.motif) || 'ia', detail: String((rep && rep.error) || '').slice(0, 300) };
      const lecture = lireLecture(rep.structure);
      if (!lecture.estimation && !lecture.morphologie) return { ok: false, motif: 'ia', detail: 'réponse vide' };
      return { ok: true, lecture: Object.assign({}, lecture, { modele: String(rep.modele || ''), cout: +rep.cout || 0, le: E.maintenant() }), budget: rep.budget || null };
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  'fibres:ecrire': (ctx, saisie) => appel(ctx, () => ecrire(ctx, saisie || {})),
  'fibres:reserver': (ctx) => appel(ctx, () => reserver(ctx)),
  'fibres:supprimer': (ctx, id) => appel(ctx, () => supprimer(ctx, id)),
  'fibres:imprimee': (ctx, planche) => appel(ctx, () => impression(ctx, planche || {})),
  // L'étiquette temporaire : « ANALYSE DE FIBRES », le numéro, la presse et la composition, par l'imprimante d'étiquettes.
  'fibres:etiquetteTemp': async (ctx, id, qty) => {
    const g = await garde(ctx); if (g) return g;
    const a = lire(ctx.magasin).find((x) => x.id === String(id || '')) || null;
    if (!a) return non('introuvable');
    const pf = await ctx.effets.agentPrevol('barcode');
    if (pf && pf.absent) return non('agent_absent');
    if (!pf || !pf.ok) return { ok: false, motif: 'imprimante', detail: String((pf && pf.reason) || '') };
    const n = Math.max(1, Math.min(20, parseInt(qty, 10) || 1));
    try {
      const pr = presse(a.composition, a.lecture);
      const cp = composer(a.composition);
      const compo = (cp.lignes || []).map((l) => l.pct + ' % ' + String(l.fr || '').toUpperCase()).join(' · ');
      const r = await ctx.effets.agentImprimer([{ numeroSeul: true, name: 'ANALYSE DE FIBRES', compo, size: pr ? pr.texte : '', color: '', sku: a.no, qty: n }], { printer: pf.printer });
      if (r && r.erreur != null) throw new Error(r.erreur);
      return { ok: true, imprimante: pf.printer, n };
    } catch (e) { return { ok: false, motif: 'impression', detail: String((e && e.message) || e) }; }
  },
  // Le scan : « AF0012 », « AF-0012 », « af12 »… → l'analyse (même clé que les codes-barres des produits).
  'fibres:scanner': async (ctx, code) => {
    const g = await garde(ctx); if (g) return g;
    const c = String(code || '').trim();
    if (!c) return non('introuvable');
    const k = CB.cle(c);
    const a = lire(ctx.magasin).find((x) => CB.cle(x.no) === k);
    return a ? { ok: true, id: a.id, no: a.no } : non('introuvable');
  },
  // Les feuilles d'une sélection (un seul vinyle par feuille), chaque étiquette déjà composée.
  'fibres:planche': async (ctx, demande) => {
    const g = await garde(ctx); if (g) return g;
    const mg = ctx.magasin;
    const d = demande || {};
    const mode = T.MODES[d.mode] ? d.mode : 'vinyle';
    const analyses = lire(mg);
    const r = feuilles(d.selection, mode, d.sauter, analyses);
    const memo = {};
    const etq = (c) => { const k = c.id + '|' + c.taille; if (!memo[k]) memo[k] = etiquette(mg, analyses.find((a) => a.id === String(c.id || '')) || null, c.taille); return memo[k]; };
    const fs = r.feuilles.map((f) => ({ fond: f.fond, miroir: f.miroir, papier: f.papier, utilisees: f.utilisees || [],
      cases: f.cases.map((c) => (c ? { id: c.id, taille: c.taille, etiquette: etq(c) } : null)) }));
    const invalides = Object.keys(memo).filter((k) => !memo[k].ok).map((k) => k.split('|')[0]);
    return { ok: true, mode, disposition: r.disposition, feuilles: fs, caManquant: !numeroCa(mg), invalides: Array.from(new Set(invalides)) };
  },
};
// Pour l'importation de photos — non énumérable : pas une opération.
Object.defineProperty(module.exports, 'interne', { value: { entretienPropose, FIBRE }, enumerable: false });
