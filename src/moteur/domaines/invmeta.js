'use strict';
/* ══ LES MÉTADONNÉES D'INVENTAIRE (étape 2) — RÉÉCRITES d'après admin.js (_invMeta*Coeur) et pont.js (invmeta*) ══
   Tailles, attributs (genres, âges, styles), étiquettes, couleurs personnalisées et leurs codes, catégories, réachat.
   ⚠ Chaque geste écrit SON champ de inv_meta (config_entree), et ATTEND le verdict ; refusé, le miroir revient à l'état
   lu. Une suppression est REFUSÉE tant que des produits utilisent la valeur. */
const { non } = require('../outils');
const D = require('../donnees');
const ECR = require('../ecritures');
const CLES = require('../cles.json');
const C = require('../couleurs');

const PREFS = ['add', 'codes', 'custom', 'builtin'];

/* Le contexte d'un geste : droits lus d'avance, magasin, écriture d'une entrée de configuration. */
async function env(ctx) {
  const mg = ctx.magasin;
  const droits = {};
  for (const p of ['inventory', 'inventory:edit', 'inventory:add', 'inventory:delete']) droits[p] = !!(await ctx.droit(p));
  const s = await ctx.session();
  let derniereErreur = '';
  const E = {
    mg, s, peut: (p) => !!droits[p],
    meta: () => JSON.parse(JSON.stringify(D.invMeta(mg))),
    prods: () => D.produits(mg),
    cats: () => D.categoriesInventaire(mg),
    erreur: () => derniereErreur,
    async entree(cle, id, valeur) {             // data.js configEntree
      try { await ECR.fiable(ctx, 'config_entree', { key: cle, id: String(id), valeur: valeur === undefined ? null : valeur }, 'liste : ' + cle); derniereErreur = ''; return true; }
      catch (e) { derniereErreur = (ECR.refusLisible(e) || String((e && e.message) || e || 'inconnu')).slice(0, 300); return false; }
    },
    // admin.js _imEcrire : une écriture par champ ; refusée, le miroir revient à l'état lu.
    async ecrire(meta, champs, avant) {
      for (const c of champs) {
        mg.set('elg_inv_meta', JSON.stringify(meta));
        const ok = await E.entree('inv_meta', c, meta[c] === undefined ? null : meta[c]);
        if (!ok) {
          mg.set('elg_inv_meta', JSON.stringify(avant));
          return { ok: false, motif: 'nuage', detail: E.erreur() || 'le serveur n’a pas pris la modification' };
        }
      }
      return null;
    },
    // Les préférences d'affichage de la personne (staff_users[].adminPrefs) ; l'écriture passe par la page (Personnel).
    pref(cle, def) {
      if (!s) return def;
      let users = []; try { users = JSON.parse(mg.get('elg_staff_users')) || []; } catch (e) { users = []; }
      const u = users.find((x) => x && x.id === s.id);
      const p = (u && u.adminPrefs) || {};
      return Object.prototype.hasOwnProperty.call(p, cle) ? p[cle] : def;
    },
    prefEcrire: (cle, val) => { ctx.effets.prefEcrire(cle, val); },
  };
  const nomCouleur = (c) => String(typeof c === 'string' ? c : (c && (c.name || c)) || '').toLowerCase();
  E.usageTaille = (sz) => E.prods().filter((p) => (p.sizes || []).includes(sz)).length;
  E.usageAttr = (type, key) => { const f = type === 'genres' ? 'genre' : type === 'ageGroups' ? 'ageGroup' : 'style'; return E.prods().filter((p) => p[f] === key).length; };
  E.usageEtiquette = (key) => E.prods().filter((p) => p.tag === 'lbl:' + key).length;
  E.usageCouleur = (nom) => E.prods().filter((p) => (Array.isArray(p.colors) ? p.colors : []).some((c) => nomCouleur(c) === String(nom).toLowerCase())).length;
  E.usageCategorie = (k) => E.prods().filter((p) => p.category === k).length;
  E.nomCouleur = nomCouleur;
  return E;
}
// Le texte lisible sur la pastille d'une étiquette.
const contraste = (hex) => {
  const h = (hex || '').replace('#', ''); if (h.length < 6) return '#fff';
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return ((0.299 * r + 0.587 * g + 0.114 * b) / 255) > 0.62 ? '#1a1a1a' : '#fff';
};
const slug = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
const nomCategorie = (cat) => cat.name || CLES.CAT_LABELS[cat.catKey] || cat.catKey;
const ordreColonnes = (E) => { let o = E.pref('invcolors_order', null); if (!Array.isArray(o)) o = []; o = o.filter((k) => PREFS.includes(k)); PREFS.forEach((k) => { if (!o.includes(k)) o.push(k); }); return o; };

// Des séries prêtes à poser dans un groupe.
const suite = (a, b, pas) => { const l = []; for (let x = a; x <= b; x += pas) l.push(String(x)); return l; };
const SERIES = [
  { cle: 'lettres', nom: 'Vêtements, lettres (XS à XXL)', tailles: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
  { cle: 'nombres', nom: 'Vêtements, nombres (32 à 44)', tailles: suite(32, 44, 2) },
  { cle: 'pointures', nom: 'Chaussures (35 à 42)', tailles: suite(35, 42, 1) },
  { cle: 'bagues', nom: 'Bagues (5 à 10)', tailles: suite(5, 10, 1) },
  { cle: 'ceintures', nom: 'Ceintures (S à XL)', tailles: ['S', 'M', 'L', 'XL'] },
  { cle: 'unique', nom: 'Taille unique (TU)', tailles: ['TU'] },
];
/* Combien de produits retiennent cette taille DANS ce groupe : ceux de ses sections, sauf si un autre groupe de la même
   section l'offre aussi. */
const usageGroupe = (G, g, t, prods) => {
  const seules = g.sections.filter((k) => !G.some((x) => x !== g && x.sections.indexOf(k) >= 0 && x.tailles.indexOf(t) >= 0));
  return prods.filter((p) => seules.indexOf(p.category) >= 0 && (p.sizes || []).map(String).indexOf(t) >= 0).length;
};

/* pont.js _liqCoeur : session, droit de lecture, puis le geste ; un résultat sans `ok` en reçoit un. */
const geste = (f) => async (ctx, a) => {
  if (!(await ctx.session())) return non('session');
  if (!(await ctx.droit('inventory'))) return non('droit');
  const finir = (r) => (!r ? non('echec') : (r.ok === false) ? r : Object.assign({ ok: true }, r));
  try { return finir(await f(await env(ctx), a || {}, ctx)); }
  catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
};

module.exports = {
  'invmeta:donnees': geste(async (E) => {
    const mg = E.mg, meta = D.invMeta(mg);
    const custom = meta.customColors || {};
    const ccMap = meta.colorCodes || {};
    const integrees = D.nomsCouleurs(mg);
    const integreesSeules = integrees.filter((n) => !custom[n]);
    const utilisees = new Set();
    E.prods().forEach((p) => (Array.isArray(p.colors) ? p.colors : []).forEach((c) => { const nm = E.nomCouleur(c); if (nm) utilisees.add(nm); }));
    Object.keys(custom).forEach((n) => utilisees.add(String(n).toLowerCase()));
    Object.keys(ccMap).forEach((n) => utilisees.add(String(n).toLowerCase()));
    const hex = (nm) => custom[nm] || D.couleurHex(mg, nm);
    const codes = [...utilisees].sort().map((nm) => {
      const defini = !!(ccMap[nm] && String(ccMap[nm]).trim());
      const c = defini ? String(ccMap[nm]).trim() : C.codeAuto(nm);
      return { nom: nm, hex: String(hex(nm)), code: String(c).toUpperCase(), hasCode: defini };
    });
    const prods = E.prods();
    return {
      peut: { vue: E.peut('inventory'), edit: E.peut('inventory:edit'), ajout: E.peut('inventory:add'), supprime: E.peut('inventory:delete') },
      sizes: meta.sizes.map((sz) => ({ nom: sz, used: E.usageTaille(sz) })),
      genres: (meta.genres || []).map((x) => ({ key: x.key, label: x.label, labelEN: x.labelEN || '', used: E.usageAttr('genres', x.key) })),
      ageGroups: (meta.ageGroups || []).map((x) => ({ key: x.key, label: x.label, labelEN: x.labelEN || '', used: E.usageAttr('ageGroups', x.key) })),
      styles: (meta.styles || []).map((x) => ({ key: x.key, label: x.label, labelEN: x.labelEN || '', used: E.usageAttr('styles', x.key) })),
      labels: (meta.labels || []).map((l) => ({ key: l.key, label: l.label, labelEN: l.labelEN || '', color: l.color || '#888', textColor: contraste(l.color), used: E.usageEtiquette(l.key) })),
      custom: Object.entries(custom).map(([nom, hx]) => ({ nom, hex: String(hx), gradient: String(hx).startsWith('linear-gradient'), used: E.usageCouleur(nom) })),
      builtin: integreesSeules.map((n) => ({ nom: n, hex: String(D.couleurHex(mg, n)), used: E.usageCouleur(n) })),
      codes,
      conflits: Object.entries(C.conflits(mg)).map(([code, noms]) => ({ code, noms })),
      suggestions: Object.entries(C.suggestions(mg)).map(([nom, code]) => ({ nom, code })),
      colOrder: ordreColonnes(E),
      colCollapsed: E.pref('invcolors_collapsed', {}) || {},
      categories: E.cats().map((c) => ({ id: c.id, catKey: c.catKey, name: nomCategorie(c), nameEN: c.nameEN || '', code: c.code, color: c.color || '#888',
        aiOn: (c.aiColorGen !== false && c.photoMode !== 'standard'), simpleOn: (c.photoMode === 'standard'), used: E.usageCategorie(c.catKey) })),
      reachat: {
        lowStockDefault: Number(meta.lowStockDefault) || 0,
        buyMax: C.limiteAchat(mg),
        regles: prods.filter((p) => p.lowStock != null && p.lowStock !== '').length,
        exceptions: prods.reduce((n, p) => n + Object.keys(p.lowStockVar || {}).length, 0),
      },
    };
  }),
  'invmeta:sizeAdd': geste(async (E, a) => {
    if (!E.peut('inventory:edit')) return { ok: false, motif: 'droit' };
    const parts = String(a.text || '').split(',').map((s) => s.trim().toUpperCase().slice(0, 12)).filter(Boolean);
    if (!parts.length) return { ok: false, motif: 'vide' };
    const avant = E.meta(); const meta = E.meta(); let added = 0, dup = 0;
    parts.forEach((v) => { if (meta.sizes.includes(v)) dup++; else { meta.sizes.push(v); added++; } });
    if (added) { const ko = await E.ecrire(meta, ['sizes'], avant); if (ko) return ko; }
    return { ok: true, added, dup };
  }),
  'invmeta:sizeRemove': geste(async (E, a) => {
    if (!E.peut('inventory:edit')) return { ok: false, motif: 'droit' };
    const sz = String(a.sz || '');
    const used = E.usageTaille(sz);
    if (used > 0) return { ok: false, motif: 'utilise', used };
    const avant = E.meta(); const meta = E.meta(); meta.sizes = meta.sizes.filter((s) => s !== sz);
    const ko = await E.ecrire(meta, ['sizes'], avant); if (ko) return ko;
    return { ok: true };
  }),
  /* ══ LES GROUPES DE TAILLES (2026-12-27) ══ l'usage d'une taille se compte DANS les sections du groupe. */
  'invmeta:groupes': geste(async (E) => {
    const mg = E.mg, G = D.groupesTailles(mg), S = D.sectionsTailles(mg), prods = E.prods();
    const dans = new Set([].concat(...G.map((g) => g.tailles)));
    return { groupes: G.map((g) => ({ id: g.id, nom: g.nom, sections: g.sections.filter((k) => S.some((s) => s.cle === k)),
        tailles: g.tailles.map((t) => ({ nom: t, used: usageGroupe(G, g, t, prods) })) })),
      sections: S.map((s) => ({ cle: s.cle, nom: s.nom, produits: prods.filter((p) => p.category === s.cle).length })),
      sans: D.invMeta(mg).sizes.map(String).filter((t) => !dans.has(t)).map((t) => ({ nom: t, used: E.usageTaille(t) })),
      series: SERIES.map((s) => ({ cle: s.cle, nom: s.nom, tailles: s.tailles.slice() })) };
  }),
  'invmeta:groupeGeste': geste(async (E, a, ctx) => {
    if (!E.peut('inventory:edit')) return { ok: false, motif: 'droit' };
    const mg = E.mg, avant = E.meta(), meta = E.meta(), G = D.groupesTailles(mg), quoi = String(a.quoi || '');
    const nom = String(a.nom || '').trim().slice(0, 40), serie = SERIES.find((s) => s.cle === String(a.serie || ''));
    const doublon = (id) => G.some((x) => x.id !== id && x.nom.toLowerCase() === nom.toLowerCase());
    let g = G.find((x) => x.id === String(a.id || '')), bilan = {};
    const ajouter = (l) => {
      let n = 0;
      l.forEach((v) => {
        const connue = meta.sizes.map(String).find((x) => x.toLowerCase() === v.toLowerCase()), t = connue || v;
        if (!connue) meta.sizes.push(t);
        if (g.tailles.indexOf(t) < 0) { g.tailles.push(t); n++; }
      });
      g.tailles = D.trierTailles(g.tailles); meta.sizes = D.trierTailles(meta.sizes.map(String));
      return n;
    };
    // Une taille qui n'est plus dans aucun groupe et que plus aucun produit n'utilise quitte la liste complète.
    const purger = (l) => { meta.sizes = meta.sizes.filter((t) => l.indexOf(t) < 0 || E.usageTaille(t) > 0 || G.some((x) => x.tailles.indexOf(t) >= 0)); };
    if (quoi === 'creer') {
      if (!nom) return { ok: false, motif: 'nom' };
      if (doublon('')) return { ok: false, motif: 'existe' };
      g = { id: 'g' + ctx.maintenant().toString(36), nom, sections: [], tailles: [] }; G.push(g);
      if (serie) ajouter(serie.tailles);
      bilan = { id: g.id };
    } else {
      if (!g) return { ok: false, motif: 'introuvable' };
      const sec = String(a.section || '');
      if (quoi === 'nommer') { if (!nom) return { ok: false, motif: 'nom' }; if (doublon(g.id)) return { ok: false, motif: 'existe' }; g.nom = nom; }
      else if (quoi === 'supprimer') { if (G.length < 2) return { ok: false, motif: 'dernier_groupe' }; G.splice(G.indexOf(g), 1); purger(g.tailles); }
      else if (quoi === 'section_plus') { if (!D.sectionsTailles(mg).some((s) => s.cle === sec)) return { ok: false, motif: 'introuvable' }; if (g.sections.indexOf(sec) < 0) g.sections.push(sec); }
      else if (quoi === 'section_moins') g.sections = g.sections.filter((k) => k !== sec);
      else if (quoi === 'taille_plus') {
        const l = serie ? serie.tailles : String(a.text || '').split(',').map((s) => s.trim().toUpperCase().slice(0, 12)).filter(Boolean);
        if (!l.length) return { ok: false, motif: 'vide' };
        bilan = { added: ajouter(l) };
      } else if (quoi === 'taille_moins') {
        const t = String(a.sz || ''), used = usageGroupe(G, g, t, E.prods());
        if (used > 0) return { ok: false, motif: 'utilise', used };
        g.tailles = g.tailles.filter((x) => x !== t); purger([t]);
      } else return { ok: false, motif: 'type' };
    }
    meta.sizeGroups = G;
    const champs = JSON.stringify(meta.sizes) !== JSON.stringify(avant.sizes) ? ['sizes', 'sizeGroups'] : ['sizeGroups'];
    const ko = await E.ecrire(meta, champs, avant); if (ko) return ko;
    return Object.assign({ ok: true }, bilan);
  }),
  'invmeta:attrAdd': geste(async (E, a) => {
    if (!E.peut('inventory:edit')) return { ok: false, motif: 'droit' };
    const type = a.type;
    if (['genres', 'ageGroups', 'styles'].indexOf(type) < 0) return { ok: false, motif: 'type' };
    const k = String(a.key || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 40);
    const lbl = String(a.label || '').trim().slice(0, 40);
    if (!k || !lbl) return { ok: false, motif: 'incomplet' };
    const avant = E.meta(); const meta = E.meta(); meta[type] = meta[type] || [];
    if (meta[type].some((x) => x.key === k)) return { ok: false, motif: 'existe' };
    meta[type].push({ key: k, label: lbl, labelEN: String(a.labelEN || '').trim().slice(0, 40) || lbl });
    const ko = await E.ecrire(meta, [type], avant); if (ko) return ko;
    return { ok: true };
  }),
  'invmeta:attrRemove': geste(async (E, a) => {
    if (!E.peut('inventory:edit')) return { ok: false, motif: 'droit' };
    const type = a.type, key = a.key;
    if (['genres', 'ageGroups', 'styles'].indexOf(type) < 0) return { ok: false, motif: 'type' };
    const used = E.usageAttr(type, key);
    if (used > 0) return { ok: false, motif: 'utilise', used };
    const avant = E.meta(); const meta = E.meta(); meta[type] = (meta[type] || []).filter((x) => x.key !== key);
    const ko = await E.ecrire(meta, [type], avant); if (ko) return ko;
    return { ok: true };
  }),
  'invmeta:labelAdd': geste(async (E, a, ctx) => {
    if (!E.peut('inventory:edit')) return { ok: false, motif: 'droit' };
    const f = String(a.fr || '').trim(); if (!f) return { ok: false, motif: 'incomplet' };
    const avant = E.meta(); const meta = E.meta(); meta.labels = meta.labels || [];
    let key = slug(f) || ('lbl' + meta.labels.length);
    if (meta.labels.some((l) => l.key === key)) key = key + '-' + ctx.maintenant().toString(36).slice(-4);
    meta.labels.push({ key, label: f, labelEN: String(a.en || '').trim(), color: a.color || '#888888' });
    const ko = await E.ecrire(meta, ['labels'], avant); if (ko) return ko;
    return { ok: true };
  }),
  'invmeta:labelRemove': geste(async (E, a) => {
    if (!E.peut('inventory:edit')) return { ok: false, motif: 'droit' };
    const key = String(a.key || '');
    const used = E.usageEtiquette(key);
    if (used > 0) return { ok: false, motif: 'utilise', used };
    const avant = E.meta(); const meta = E.meta(); meta.labels = (meta.labels || []).filter((l) => l.key !== key);
    const ko = await E.ecrire(meta, ['labels'], avant); if (ko) return ko;
    return { ok: true };
  }),
  'invmeta:colorAdd': geste(async (E, a) => {
    if (!E.peut('inventory:edit')) return { ok: false, motif: 'droit' };
    const nm = String(a.name || '').trim().toLowerCase().slice(0, 30);
    const hx = String(a.hex || '').trim();
    if (!nm) return { ok: false, motif: 'nom' };
    if (!/^#[0-9a-fA-F]{3,6}$/.test(hx)) return { ok: false, motif: 'hex' };
    const avant = E.meta(); const meta = E.meta(); meta.customColors = meta.customColors || {};
    if (meta.customColors[nm]) return { ok: false, motif: 'existe' };
    if (D.nomsCouleurs(E.mg).map((n) => n.toLowerCase()).includes(nm)) return { ok: false, motif: 'integree' };
    meta.customColors[nm] = hx.toLowerCase();
    const ko = await E.ecrire(meta, ['customColors'], avant); if (ko) return ko;
    return { ok: true, nom: nm };
  }),
  'invmeta:colorEdit': geste(async (E, a) => {
    if (!E.peut('inventory:edit')) return { ok: false, motif: 'droit' };
    const on = String(a.original || '').toLowerCase();
    const nn = String(a.name || '').trim().toLowerCase().slice(0, 30);
    const nh = String(a.hex || '').trim();
    if (!nn) return { ok: false, motif: 'nom' };
    if (!/^#[0-9a-fA-F]{3,6}$/.test(nh)) return { ok: false, motif: 'hex' };
    const avant = E.meta(); const meta = E.meta(); meta.customColors = meta.customColors || {};
    if (nn !== on && meta.customColors[nn]) return { ok: false, motif: 'existe' };
    if (nn !== on && D.nomsCouleurs(E.mg).map((n) => n.toLowerCase()).includes(nn)) return { ok: false, motif: 'integree' };
    delete meta.customColors[on]; meta.customColors[nn] = nh.toLowerCase();
    const ko = await E.ecrire(meta, ['customColors'], avant); if (ko) return ko;
    return { ok: true };
  }),
  'invmeta:colorRemove': geste(async (E, a) => {
    if (!E.peut('inventory:edit')) return { ok: false, motif: 'droit' };
    const name = String(a.name || '');
    const used = E.usageCouleur(name);
    if (used > 0) return { ok: false, motif: 'utilise', used };
    const avant = E.meta(); const meta = E.meta(); meta.customColors = meta.customColors || {}; delete meta.customColors[name.toLowerCase()];
    const ko = await E.ecrire(meta, ['customColors'], avant); if (ko) return ko;
    return { ok: true };
  }),
  // Un code couleur : refusé s'il est déjà celui (défini ou automatique) d'une autre couleur connue.
  'invmeta:codeSave': geste(async (E, a) => {
    if (!E.peut('inventory:edit')) return { ok: false, motif: 'droit' };
    const key = String(a.name || '').toLowerCase(); if (!key) return { ok: false, motif: 'nom' };
    const code = String(a.code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!code) return { ok: false, motif: 'vide' };
    const avant = E.meta(); const meta = E.meta(); meta.colorCodes = meta.colorCodes || {};
    const noms = new Set([...Object.keys(meta.colorCodes), ...Object.keys(meta.customColors || {})]);
    E.prods().forEach((p) => (Array.isArray(p.colors) ? p.colors : []).forEach((c) => { const nm = E.nomCouleur(c); if (nm) noms.add(nm); }));
    for (const autre of noms) {
      if (autre === key) continue;
      const oc = (meta.colorCodes[autre] && String(meta.colorCodes[autre]).trim())
        ? String(meta.colorCodes[autre]).trim().toUpperCase().replace(/[^A-Z0-9]/g, '') : C.codeAuto(autre);
      if (oc === code) return { ok: false, motif: 'conflit', autre, code };
    }
    meta.colorCodes[key] = code;
    const ko = await E.ecrire(meta, ['colorCodes'], avant); if (ko) return ko;
    return { ok: true, code, nom: key };
  }),
  // Attribuer les codes proposés aux couleurs qui n'en ont pas.
  'invmeta:codesAssign': geste(async (E) => {
    if (!E.peut('inventory:edit')) return { ok: false, motif: 'droit' };
    const avant = E.meta();
    const props = C.suggestions(E.mg); const meta = E.meta(); meta.colorCodes = meta.colorCodes || {};
    let n = 0; Object.keys(props).forEach((nom) => { if (!meta.colorCodes[nom]) { meta.colorCodes[nom] = props[nom]; n++; } });
    if (n) { const ko = await E.ecrire(meta, ['colorCodes'], avant); if (ko) return ko; }
    return { ok: true, n };
  }),
  // La teinte d'un nom : couleurs intégrées, puis le dictionnaire français, puis une correspondance partielle.
  'invmeta:colorSearch': geste(async (E, a) => {
    const nm = String(a.name || '').trim();
    if (!nm) return { ok: false, motif: 'nom' };
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’\s\-_]/g, '');
    const key = norm(nm);
    const variants = D.nomsCouleurs(E.mg)
      .filter((n) => { const nk = norm(n); return nk.includes(key) || key.includes(nk); })
      .map((n) => ({ nom: n, hex: D.couleurHex(E.mg, n) }))
      .filter((c) => c.hex !== '#CCC');
    if (variants.length > 1) {
      variants.sort((x, y) => { const ak = norm(x.nom), bk = norm(y.nom); if (ak === key) return -1; if (bk === key) return 1; return ak.localeCompare(bk, 'fr'); });
      return { ok: true, variants };
    }
    if (variants.length === 1) return { ok: true, hex: variants[0].hex, source: 'Couleur intégrée : ' + variants[0].nom };
    const dico = CLES.FR_COLOR_HEX;
    if (dico[key]) return { ok: true, hex: dico[key], source: 'dictionnaire' };
    const partielle = Object.entries(dico).find(([k]) => key.length >= 4 && (k.includes(key) || key.includes(k)));
    if (partielle) return { ok: true, hex: partielle[1], source: 'approximatif' };
    return { ok: false, motif: 'introuvable' };
  }),
  'invmeta:colToggle': geste(async (E, a) => {
    const key = String(a.key || '');
    const c = E.pref('invcolors_collapsed', {}) || {};
    c[key] = !c[key]; E.prefEcrire('invcolors_collapsed', c); return { ok: true };
  }),
  'invmeta:colMove': geste(async (E, a) => {
    const key = String(a.key || ''), dir = Number(a.dir || 0);
    const order = ordreColonnes(E);
    const i = order.indexOf(key), j = i + dir;
    if (i < 0 || j < 0 || j >= order.length) return { ok: false, motif: 'bord' };
    [order[i], order[j]] = [order[j], order[i]]; E.prefEcrire('invcolors_order', order); return { ok: true };
  }),
  'invmeta:reachatSave': geste(async (E, a) => {
    if (!E.peut('inventory:edit')) return { ok: false, motif: 'droit' };
    const avant = E.meta(); const meta = E.meta(); const champs = [];
    const lsd = a.lowStockDefault, bm = a.buyMax;
    if (lsd !== undefined && lsd !== null && lsd !== '') {
      const n = Math.floor(Number(lsd));
      if (!Number.isFinite(n) || n < 0) return { ok: false, motif: 'seuil' };
      meta.lowStockDefault = n; champs.push('lowStockDefault');
    }
    if (bm !== undefined && bm !== null && bm !== '') {
      const b = Math.floor(Number(bm));
      if (!Number.isFinite(b) || b < 1) return { ok: false, motif: 'limite' };
      meta.buyMax = b; champs.push('buyMax');
    }
    const ko = await E.ecrire(meta, champs, avant); if (ko) return ko;
    return { ok: true };
  }),
  // Une catégorie s'écrit par son ENTRÉE (config_entree inv_cats) ; refusée, le miroir revient à l'état lu.
  'invmeta:catSave': geste(async (E, d) => {
    const id = String(d.id || '').trim();
    if (!E.peut(id ? 'inventory:edit' : 'inventory:add')) return { ok: false, motif: 'droit' };
    const name = String(d.name || '').trim().slice(0, 40);
    const nameEN = String(d.nameEN || '').trim().slice(0, 40);
    const key = String(d.catKey || '').trim().toLowerCase().slice(0, 40);
    const code = String(d.code || '').trim().toUpperCase().replace(/[^A-Z]/g, '');
    const color = String(d.color || '#888888');
    if (!name) return { ok: false, motif: 'nom' };
    const photoMode = d.simpleOn ? 'standard' : 'angles';
    const aiColorGen = (photoMode === 'standard') ? false : (d.aiOn !== false);
    const poser = async (cat) => {                      // data.js upsertInvCat
      const cats = E.cats();
      const i = cats.findIndex((c) => c.id === cat.id);
      if (i >= 0) cats[i] = Object.assign({}, cats[i], cat); else cats.push(cat);
      E.mg.set('elg_inv_cats', JSON.stringify(cats));
      return E.entree('inv_cats', cat.id, i >= 0 ? cats[i] : cat);
    };
    const avant = E.cats();
    if (!id) {
      if (!key) return { ok: false, motif: 'slug' };
      if (!code || code.length < 2) return { ok: false, motif: 'code' };
      if (E.cats().find((c) => c.catKey === key)) return { ok: false, motif: 'existe' };
      if (!(await poser({ id: 'ic_' + key.replace(/-/g, '_'), catKey: key, name, nameEN, code, color, aiColorGen, photoMode }))) {
        E.mg.set('elg_inv_cats', JSON.stringify(avant));
        return { ok: false, motif: 'nuage', detail: E.erreur() || '' };
      }
      return { ok: true, cree: true, name, code };
    }
    if (!code || code.length < 2) return { ok: false, motif: 'code' };
    if (!(await poser({ id, name, nameEN, code, color, aiColorGen, photoMode }))) {
      E.mg.set('elg_inv_cats', JSON.stringify(avant));
      return { ok: false, motif: 'nuage', detail: E.erreur() || '' };
    }
    return { ok: true, cree: false, name };
  }),
  'invmeta:catDelete': geste(async (E, a) => {
    if (!E.peut('inventory:delete')) return { ok: false, motif: 'droit' };
    const id = String(a.id || '');
    const cat = E.cats().find((c) => c.id === id);
    if (!cat) return { ok: false, motif: 'introuvable' };
    const used = E.usageCategorie(cat.catKey);
    if (used > 0) return { ok: false, motif: 'utilise', used };
    const avant = E.cats();
    E.mg.set('elg_inv_cats', JSON.stringify(E.cats().filter((c) => c.id !== id)));
    if (!(await E.entree('inv_cats', id, null))) {
      E.mg.set('elg_inv_cats', JSON.stringify(avant));
      return { ok: false, motif: 'nuage', detail: E.erreur() || '' };
    }
    return { ok: true, name: nomCategorie(cat) };
  }),
};
