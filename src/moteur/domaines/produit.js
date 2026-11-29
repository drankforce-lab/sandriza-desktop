'use strict';
/* ══ DOMAINE PRODUIT (étape 1) ══ Porté de assets/js/pont.js, opération par opération — mêmes contrôles, mêmes motifs,
   mêmes appels au serveur (prouvé par tools/parite/produit.js). */
const { non } = require('../outils');
const D = require('../donnees');
const ECR = require('../ecritures');

// pont.js _ajustementCalcul (+ _AJ_ORDRE) : le sens des retours « taille incorrecte » d'un produit.
const AJ_ORDRE = ['XXXS', 'XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', 'XXXL', '3XL', '4XL'];
function ajustementCalcul(produit, demandes, seuil) {
  const pid = String((produit && produit.id) || '');
  const tailles = ((produit && produit.sizes) || []).map((x) => String(x).trim().toUpperCase());
  const rang = (t) => {
    const u = String(t || '').trim().toUpperCase();
    if (!u) return null;
    const i = tailles.indexOf(u);
    if (i >= 0 && tailles.length > 1) return i;
    const j = AJ_ORDRE.indexOf(u);
    if (j >= 0) return j;
    const n = parseFloat(u.replace(',', '.'));
    return isFinite(n) ? n : null;
  };
  const sansAccents = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const motifTaille = (m) => ['taille incorrecte', 'wrong size'].includes(sansAccents(m).trim());
  const RE_PETIT = /\btrop (petit|petite|serre|serree|etroit|etroite|court|courte|juste)\b|\btoo (small|tight|short)\b|\bruns small\b/;
  const RE_GRAND = /\btrop (grand|grande|large|ample|long|longue)\b|\btoo (big|large|loose|long)\b|\bruns (big|large)\b/;
  let total = 0, petit = 0, grand = 0;
  (Array.isArray(demandes) ? demandes : []).forEach((r) => {
    if (!r || !motifTaille(r.reason)) return;
    const art = (r.items || []).find((it) => it && String(it.productId) === pid);
    if (!art) return;
    total++;
    let sens = null;
    const x = r.exchange;
    if (x && String(x.productId || pid) === pid && x.size && art.size) {
      const a = rang(art.size), b = rang(x.size);
      if (a != null && b != null && a !== b) sens = b > a ? 'petit' : 'grand';
    }
    if (!sens) {
      const c = sansAccents(r.description);
      const p1 = RE_PETIT.test(c), g1 = RE_GRAND.test(c);
      if (p1 !== g1) sens = p1 ? 'petit' : 'grand';
    }
    if (sens === 'petit') petit++; else if (sens === 'grand') grand++;
  });
  const s = Math.max(1, parseInt(seuil, 10) || 3);
  const fort = Math.max(petit, grand);
  const suggestion = (total >= s && fort > 0 && petit !== grand && fort / total >= 0.6) ? (petit > grand ? 'petit' : 'grand') : null;
  return { total, petit, grand, seuil: s, suggestion };
}
const droitProduits = async (ctx) => (await ctx.droit('products')) || (await ctx.droit('inventory'));

// admin.js _pfTagLabel / _prodHistFmt / _prodHistLisible : les valeurs du journal des modifications, lisibles (idempotent).
const CLES = require('../cles.json');
const tagLibelle = (mg, x) => {
  if (!x) return '';
  if (x.startsWith('lbl:')) { try { const l = (D.invMeta(mg).labels || []).find((v) => v.key === x.slice(4)); return (l && l.label) || x.slice(4); } catch (e) { return x.slice(4); } }
  return x;
};
const histFmt = (mg, field, val) => {
  if (val == null || val === '') return '—';
  if (field === 'category') return CLES.CAT_LABELS[val] || val;
  if (field === 'active' || field === 'finalSale' || field === 'liquidation') return val ? 'Oui' : 'Non';
  if (field === 'price' || field === 'salePrice' || field === 'acquisitionCost') { const n = parseFloat(val); return isNaN(n) ? String(val) : n.toFixed(2) + ' $'; }
  if (field === 'tag') return tagLibelle(mg, String(val));
  if (field === 'genre' || field === 'ageGroup' || field === 'style') {
    const ou = { genre: 'genres', ageGroup: 'ageGroups', style: 'styles' }[field];
    try { const l = ((D.invMeta(mg) || {})[ou] || []).find((x) => x && x.key === String(val)); if (l && l.label) return l.label; } catch (e) {}
    return String(val);
  }
  if (field === 'sizeGuideId') {
    try { const g = (D.guidesTailles(mg) || []).find((x) => x && x.id === String(val)); if (g && (g.name || g.nameEN)) return g.name || g.nameEN; } catch (e) {}
    return String(val);
  }
  return String(val);
};
const histLisible = (mg, chg) => {
  if (!chg || !chg.field) return chg;
  try { return Object.assign({}, chg, { old: histFmt(mg, chg.field, chg.old), new: histFmt(mg, chg.field, chg.new) }); } catch (e) { return chg; }
};
// pont.js _entrees / _journal
const entrees = (mg, r) => (Array.isArray(r && r.entries) ? r.entries : []).map((e) => ({
  ts: e.ts,
  par: String(e.by || ''),
  changements: (Array.isArray(e.changes) ? e.changes : []).map((c0) => {
    const c = histLisible(mg, c0) || c0;
    return { libelle: String(c.label == null ? '' : c.label), avant: String(c.old == null ? '' : c.old), apres: String(c.new == null ? '' : c.new) };
  }),
}));
const journalProduit = async (ctx, id, mode) => {
  if (!(await ctx.session())) return non('session');
  if (!(await droitProduits(ctx))) return non('droit');
  const pid = String(id || '');
  if (!pid) return { ok: true, entrees: [] };
  try {
    const r = await ctx.turso('product_history', { mode: mode === 'tout' ? 'list' : 'recent', pid });
    return { ok: true, entrees: entrees(ctx.magasin, r) };
  } catch (e) {
    return { ok: false, motif: 'reseau', detail: String((e && e.message) || 'erreur') };
  }
};

// pont.js : le brouillon de l'assistant Produit (CLE_BROUILLON, BROUILLON_TTL, _brProfil/_brTout/_brPoser).
const CLE_BROUILLON = 'elg_pf_draft';
const BROUILLON_TTL = 15 * 60 * 1000;
const brProfil = (s) => 'app:' + ((s && s.id) || 'default');
const brTout = (mg) => { try { return JSON.parse(mg.get(CLE_BROUILLON) || '{}') || {}; } catch (e) { return {}; } };
// L'écriture passe par ecrireCle : elg_pf_draft est une clé SYNCHRONISÉE (pf_draft), poussée au serveur comme sur le site.
const brPoser = (ctx, tout) => { try { ECR.ecrireCle(ctx, CLE_BROUILLON, JSON.stringify(tout)); return true; } catch (e) { return false; } };
// pont.js : les vidéos par l'IA (_VID_LS, _vidLire/_vidEcrire, _vidDroit, VIDEO_PRIX).
const VID_LS = 'elg_videos_ia', VIDEO_PRIX = 0.42;
const vidLire = (mg) => { try { const v = JSON.parse(mg.get(VID_LS) || '{}'); return (v && typeof v === 'object') ? v : {}; } catch (e) { return {}; } };
const vidEcrire = (ctx, v) => { try { ECR.ecrireCle(ctx, VID_LS, JSON.stringify(v)); } catch (e) {} };
const vidDroit = async (ctx) => (!(await ctx.session()) ? non('session')
  : (!(await ctx.droit('products:edit')) && !(await ctx.droit('inventory:edit')) && !(await ctx.droit('inventory:add'))) ? non('droit') : null);

module.exports = {
  // pont.js produitContexte : tout ce que la fiche affiche avant la saisie (listes, couleurs, entretien, fibres, droits).
  'produit:contexte': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await droitProduits(ctx))) return non('droit');
    const mg = ctx.magasin;
    let meta = { sizes: [], genres: [], ageGroups: [], styles: [], customColors: {}, colorCodes: {}, labels: [] };
    try { meta = D.invMeta(mg) || meta; } catch (e) {}
    const cats = CLES.CAT_LABELS;
    let couleurs = [];
    try { couleurs = (D.nomsCouleurs(mg) || []).map((nom) => ({ nom, libelle: nom, hex: D.couleurHex(mg, nom) || '', code: (meta.colorCodes || {})[nom] || '' })); } catch (e) { couleurs = []; }
    let entrepots = [], guides = [], fournisseurs = [], etiquettes = [];
    try { entrepots = (D.entrepots(mg) || []).map((w) => ({ id: w.id, nom: [w.code, w.reference].filter(Boolean).join(' — ') || w.id })); } catch (e) {}
    let modesPhoto = {};
    try { (D.categoriesInventaire(mg) || []).forEach((c) => { if (c && c.catKey) modesPhoto[c.catKey] = (c.photoMode === 'standard') ? 'standard' : 'angles'; }); } catch (e) { modesPhoto = {}; }
    let couleursAuto = {};
    try { (D.categoriesInventaire(mg) || []).forEach((c) => { if (c && c.catKey) couleursAuto[c.catKey] = (c.aiColorGen !== false); }); } catch (e) { couleursAuto = {}; }
    try { guides = (D.guidesTailles(mg) || []).map((g) => ({ id: g.id, nom: g.name || g.id })); } catch (e) {}
    try {
      fournisseurs = (D.fournisseurs(mg) || []).filter((f) => f && f.active !== false).map((f) => ({ id: f.id, nom: f.name }))
        .sort((a, b) => String(a.nom).localeCompare(String(b.nom), 'fr'));
    } catch (e) {}
    try { etiquettes = (meta.labels || []).map((l) => ({ cle: 'lbl:' + l.key, libelle: l.label || l.key })); } catch (e) {}
    return {
      ok: true,
      categories: Object.entries(cats).map(([cle, libelle]) => ({ cle, libelle })),
      tailles: (meta.sizes || []).map(String),
      couleurs, guides, entrepots, fournisseurs, etiquettes, modesPhoto, couleursAuto,
      vuesAngles: ['devant', 'derriere', 'coteG', 'coteD', 'autres'],
      genres: (meta.genres || []).map((g) => ({ cle: g.key, libelle: g.label })),
      groupesAge: (meta.ageGroups || []).map((g) => ({ cle: g.key, libelle: g.label })),
      styles: (meta.styles || []).map((g) => ({ cle: g.key, libelle: g.label })),
      seuilDefaut: (() => { try { return D.seuilStockDefaut(mg); } catch (e) { return 3; } })(),
      entretien: CLES.ENTRETIEN.map((c) => Object.assign({}, c)),
      entretienGroupes: CLES.ENTRETIEN_GROUPES.map((g) => Object.assign({}, g)),
      entretienModeles: CLES.ENTRETIEN_MODELES.map((m) => ({ cle: m.cle, fr: m.fr, en: m.en, codes: m.codes.slice() })),
      motsFibres: CLES.MOTS_FIBRES.map((f) => ({ cle: f.cle, mots: f.mots.slice() })),
      peutAjouter: (await ctx.droit('products:add')) || (await ctx.droit('inventory:add')),
      peutModifier: (await ctx.droit('products:edit')) || (await ctx.droit('inventory:edit')),
    };
  },

  // pont.js produitChangements / produitHistorique
  'produit:changements': (ctx, id) => journalProduit(ctx, id, 'recent'),
  'produit:historique': (ctx, id) => journalProduit(ctx, id, 'tout'),

  // pont.js produitBrouillonLire / Ecrire / Jeter
  'produit:brouillonLire': async (ctx) => {
    const s = await ctx.session(); if (!s) return non('session');
    const tout = brTout(ctx.magasin), cle = brProfil(s), d = tout[cle] || null;
    if (!d) return { ok: true, brouillon: null };
    const age = ctx.maintenant() - (d.ts || 0);
    if (age > BROUILLON_TTL) { delete tout[cle]; brPoser(ctx, tout); return { ok: true, brouillon: null }; }
    return { ok: true, brouillon: d, ilYaMin: Math.max(1, Math.round(age / 60000)) };
  },
  'produit:brouillonEcrire': async (ctx, brouillon) => {
    const s = await ctx.session(); if (!s) return non('session');
    if (!(await ctx.droit('products:add')) && !(await ctx.droit('inventory:add'))) return non('droit');
    const d = (brouillon && typeof brouillon === 'object') ? brouillon : null;
    if (!d) return non('echec');
    const tout = brTout(ctx.magasin); tout[brProfil(s)] = d;
    return brPoser(ctx, tout) ? { ok: true } : non('quota');
  },
  'produit:brouillonJeter': async (ctx) => {
    const s = await ctx.session(); if (!s) return non('session');
    const tout = brTout(ctx.magasin); delete tout[brProfil(s)]; brPoser(ctx, tout);
    return { ok: true };
  },

  // pont.js produitVideoEtat / produitVideoOublier
  'produit:videoEtat': async (ctx, produit) => {
    const g = await vidDroit(ctx); if (g) return g;
    const t = vidLire(ctx.magasin)[String(produit || '')];
    if (!t) return { ok: true, etat: 'aucune', prix: VIDEO_PRIX };
    return { ok: true, etat: t.etat, url: t.url || '', erreur: t.erreur || '', rapatriable: !!t.rapatriable, position: t.position == null ? null : t.position,
      depuis: t.depuis || 0, prix: VIDEO_PRIX };
  },
  'produit:videoOublier': async (ctx, produit) => {
    const g = await vidDroit(ctx); if (g) return g;
    const v = vidLire(ctx.magasin), pid = String(produit || '');
    if (v[pid] && v[pid].etat === 'en_cours') return non('deja_en_cours');
    delete v[pid]; vidEcrire(ctx, v);
    return { ok: true };
  },

  // pont.js produitLire. La référence de la fiche (détection d'un conflit à l'enregistrement) est gardée par le moteur.
  'produit:lire': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await droitProduits(ctx))) return non('droit');
    if (!id) return { ok: true, fiche: null };
    let p = null;
    try { p = D.produit(ctx.magasin, String(id)) || null; } catch (e) { p = null; }
    if (!p) return non('introuvable');
    try { ctx.etat.basesProduits = ctx.etat.basesProduits || {}; ctx.etat.basesProduits[String(p.id)] = JSON.parse(JSON.stringify(p)); ctx.etat.ouvertLe = ctx.etat.ouvertLe || {}; ctx.etat.ouvertLe[String(p.id)] = ctx.maintenant(); } catch (e) {}
    return { ok: true, fiche: p };
  },

  // pont.js produitSku : « null » n'est pas une erreur, il dit qu'aucun code n'est configuré pour la catégorie.
  'produit:sku': async (ctx, categorie) => {
    if (!(await ctx.session())) return non('session');
    if (!(await droitProduits(ctx))) return non('droit');
    let code = null;
    try { code = D.prochainSku(ctx.magasin, String(categorie || '')); } catch (e) { code = null; }
    return { ok: true, sku: code || '', configure: !!code };
  },

  // pont.js produitModeles
  'produit:modeles': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('products:edit')) && !(await ctx.droit('inventory:edit')) && !(await ctx.droit('inventory:add'))) return non('droit');
    let modeles = [];
    try { modeles = JSON.parse(ctx.magasin.get('elg_model_photos') || '[]'); } catch (e) { modeles = []; }
    return { ok: true, cleConfiguree: !!ctx.magasin.get('elg_fal_key'), modeles: modeles.map((m) => ({ id: m.id, nom: m.name || '', image: m.image || '' })) };
  },

  // pont.js produitAjustement : proposer « taille petit / grand » d'après les retours (la liste privée reste ici).
  'produit:ajustement': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await droitProduits(ctx))) return non('droit');
    let p = null;
    try { p = id ? (D.produit(ctx.magasin, String(id)) || null) : null; } catch (e) { p = null; }
    if (!p) return { ok: true, total: 0, petit: 0, grand: 0, seuil: 3, suggestion: null, actuel: '' };
    let demandes = [];
    try { demandes = JSON.parse(ctx.magasin.get('elg_return_requests') || '[]') || []; } catch (e) { demandes = []; }
    let seuil = 3;
    try { seuil = D.politiqueRetours(ctx.magasin).ajustementSeuil || 3; } catch (e) { seuil = 3; }
    return Object.assign({ ok: true, actuel: p.ajustement || '' }, ajustementCalcul(p, demandes, seuil));
  },

  // pont.js produitNip : le NIP des frais. On REFUSE quand on ne sait pas (une panne ne doit pas valoir « valide »).
  'produit:nip': async (ctx, saisi) => {
    if (!(await ctx.session())) return non('session');
    try {
      const r = await ctx.turso('fee_pin_check', { nip: String(saisi == null ? '' : saisi) });
      if (!r || r.ok !== true) {
        if (r && r.motif === 'bloque') return { ok: false, motif: 'bloque', minutes: r.minutes || 1 };
        return { ok: false, motif: 'nip' };
      }
      return { ok: true, valide: !!r.valide, exige: !!r.exige, restant: r.restant };
    } catch (e) {
      return { ok: false, motif: 'nip', detail: (e && e.message) || String(e) };
    }
  },

  // pont.js produitNipExige : savoir si un NIP sera exigé, sans le connaître.
  'produit:nipExige': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    try {
      const r = await ctx.turso('fee_pin_etat', {});
      if (!r || r.ok !== true) return { ok: false, motif: 'nip' };
      return { ok: true, exige: !!r.exige };
    } catch (e) { return { ok: false, motif: 'nip' }; }
  },

  // pont.js produitCouts (+ _coutsLire) : les coûts numériques par article, au journal des appels payants.
  'produit:couts': async (ctx, ids) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('products:view')) && !(await ctx.droit('products:edit')) && !(await ctx.droit('inventory:edit'))) return non('droit');
    const l = (Array.isArray(ids) ? ids : [ids]).map(String).filter(Boolean).slice(0, 500);
    let c = null;
    try {
      const r = await ctx.post('fal-proxy.php?action=couts', { produits: l });
      c = (r.json && r.json.ok) ? (r.json.couts || {}) : null;
    } catch (e) { c = null; }
    if (c === null) return non('echec');
    return { ok: true, couts: c };
  },
};
