'use strict';
/* ══ LA VRAIE PAGE PRODUIT DE LA BOUTIQUE, POUR UNE FICHE PAS ENCORE CRÉÉE (2026-12-27, sa demande : « cela n'est pas fidèle
   au site, de plus les images sont coupées ») ══
   Le contrôle de rendu montrait la maquette de l'éditeur (admin.js _pfApercuHtml). Ici, c'est Shop.renderProductDetail et
   Shop.renderProductCard, copiés tels quels (pageproduit-coeur.js, GÉNÉRÉ : tools/coeurs/pageproduit.js), avec les feuilles
   de style ENTIÈRES et les polices du site.
   · la fiche est un produit PROVISOIRE, en mémoire seulement : rien n'est créé ;
   · les écritures de la page (articles vus…) sont ignorées : regarder une fiche ne laisse aucune trace ;
   · en français, comme une première visite : personne de connecté. */
const E = require('../site-env');
const D = require('../donnees');
const PE = require('../produits-ecriture');

const ID = 'apercu-importation';
const attr = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const szVigAttrs = (url, a) => (a || 'src') + '="' + attr(url) + '"';
const szVig = (u) => String(u || '');
const brut = (d) => Buffer.from(String(d || '').split(',')[1] || '', 'base64').toString('utf8');

/** Les feuilles du site, entières et dans l'ordre d'index.html, polices comprises (en données). '' si le site ne répond pas. */
async function feuilles(ctx) {
  if (ctx.etat.__feuillesSite) return ctx.etat.__feuillesSite;
  const html = brut(await ctx.fichierSite('index.html'));
  const liens = [...html.matchAll(/<link\b[^>]*>/g)].map((m) => m[0]).filter((l) => /rel="stylesheet"/.test(l))
    .map((l) => (/href="(assets\/css\/[^"?]+)/.exec(l) || [])[1]).filter(Boolean);
  const css = await Promise.all(liens.map((l) => ctx.fichierSite(l).then(brut)));
  const polices = await Promise.all((html.match(/@font-face\s*\{[^}]*\}/g) || []).map(async (r) => {
    const u = (/url\(['"]?(assets\/fonts\/[^'")]+)/.exec(r) || [])[1];
    if (!u) return '';
    try { return r.replace(/url\([^)]*\)/, 'url(data:font/woff2;base64,' + String(await ctx.fichierSite(u)).split(',')[1] + ')'); } catch (e) { return ''; }
  }));
  if (!css.length || css.some((c) => !c)) throw new Error('feuilles du site introuvables');
  return (ctx.etat.__feuillesSite = polices.join('\n') + '\n' + css.join('\n').replace(/<\/style/gi, ''));
}

const inst = (ctx) => E.instance(ctx, 'pageproduit', [], (env) => require('../pageproduit-coeur')(env), (env) => {
  const st = () => env.C().etat.__coeur_pageproduit || {};
  const base = env.db, lire = env.localStorage, rien = () => {};
  const provisoire = () => st().produit || null;
  return {
    localStorage: { getItem: (k) => (k === 'elg_lang' ? 'fr' : lire.getItem(k)), setItem: rien, removeItem: rien },
    db: Object.assign({}, base, {
      getProductById: (id) => (String(id) === ID ? provisoire() : base.getProductById(id)),
      getProducts: () => base.getProducts().concat(provisoire() || []) }),
    // l'assistant des tailles : son lien paraît sur la page (il ne s'ouvre pas dans l'aperçu)
    window: { szTailleParfaite: rien, szVig },
    document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], documentElement: {} },
    getComputedStyle: () => ({ getPropertyValue: () => '' }), fetch: () => Promise.reject(new Error('aperçu')), navigator: {},
    setTimeout: rien, App: { navigate: rien }, szVigAttrs,
    t: (x) => { const a = st().api, L = a && a.Lang; return (L && L.t) ? L.t(x) : String(x); },
  };
});

/* shop.js szFond : le cadre d'une carte prend la couleur du bord de sa photo ('t' : détourée, le cadre du site reste).
   La boutique le lit dans la page de la cliente ; ici, la page d'images du moteur le fait avec les mêmes seuils. */
const FOND = async function (src) {
  const im = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  if (!im) return '';
  const n = 48, c = document.createElement('canvas'); c.width = n; c.height = n;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, n, n);
  const d = x.getImageData(0, 0, n, n).data, gd = im.naturalWidth / im.naturalHeight < 0.75;
  let px = [];
  for (let i = 0; i < n; i++) (gd ? [[0, i], [n - 1, i]] : [[i, 0], [i, n - 1]]).forEach(([a, b]) => { const k = (b * n + a) * 4; px.push([d[k], d[k + 1], d[k + 2], d[k + 3]]); });
  if (px.filter((p) => p[3] < 245).length > px.length * 0.08) return 't';
  const med = [0, 1, 2].map((j) => { const v = px.map((p) => p[j]).sort((a, b) => a - b); return v[v.length >> 1]; });
  const pr = px.filter((p) => Math.abs(p[0] - med[0]) + Math.abs(p[1] - med[1]) + Math.abs(p[2] - med[2]) < 24);
  if (pr.length < px.length * 0.6) return '';
  const moy = [0, 1, 2].map((j) => pr.reduce((s, p) => s + p[j], 0) / pr.length);
  const ecart = Math.max(...[0, 1, 2].map((j) => Math.sqrt(pr.reduce((s, p) => s + (p[j] - moy[j]) ** 2, 0) / pr.length)));
  return ecart < 14 ? 'rgb(' + moy.map(Math.round).join(',') + ')' : '';
};
async function fonds(ctx, urls) {
  const o = {};
  await Promise.all([...new Set(urls)].filter(Boolean).map(async (u) => {
    try { const d = await PE.relireObjet(ctx, u); const v = await ctx.images.executer(FOND.toString(), d); if (v) o[u] = String(v); } catch (e) { /* la carte garde son cadre */ }
  }));
  return o;
}

// une photo qui n'est pas en ligne est relue pour être vue
async function visible(ctx, u) {
  const s = String(u || '');
  if (!s || /^(https:\/\/|data:image\/)/.test(s)) return s;
  try { return String(await PE.relireObjet(ctx, s) || ''); } catch (e) { return ''; }
}

/** La saisie d'une fiche (celle de produit:enregistrer) dessinée par la boutique. onglet : 'detail' ou 'card'. */
async function dessiner(ctx, s, onglet) {
  const st = inst(ctx), api = await E.preparer(ctx, st);
  const ens = s.ensemble && Array.isArray(s.ensemble.pieces) ? { pieces: await Promise.all(s.ensemble.pieces.map(async (x) =>
    Object.assign({}, x, { face: await visible(ctx, x.face), dos: await visible(ctx, x.dos) }))) } : null;
  const p = Object.assign({}, s, { id: ID, ref: ID, sku: s.sku || 'APERCU', active: true, price: Number(s.price) || 0, salePrice: null, tag: '', emoji: '👗',
    colorHex: D.couleurHex(ctx.magasin, (s.colors || [])[0] || '') || '#CCC', image: (await visible(ctx, s.image)) || null,
    additionalImages: (await Promise.all((s.additionalImages || []).map((u) => visible(ctx, u)))).filter(Boolean), ensemble: ens, _preview: true });
  st.produit = p;
  try {
    if (onglet === 'detail') return { html: api.Shop.renderProductDetail(ID), fonds: {} };
    // la carte, parmi ses voisines : la grille de la boutique, la fiche en premier
    const voisines = D.produits(ctx.magasin).filter((x) => x && x.active && !x.secondeMain && x.image);
    const l = voisines.filter((x) => x.category === p.category).concat(voisines.filter((x) => x.category !== p.category)).slice(0, 3);
    const html = '<div class="container section" style="padding-top:1.5rem"><div class="products-grid vt-grille-boutique">'
      + [p].concat(l).map((x) => api.Shop.renderProductCard(x)).join('') + '</div></div>';
    return { html, fonds: await fonds(ctx, [p].concat(l).map((x) => x.image)) };
  } finally { st.produit = null; }
}

module.exports = {};
Object.defineProperty(module.exports, 'interne', { value: { feuilles, dessiner, szVigAttrs, szVig, ID }, enumerable: false });
