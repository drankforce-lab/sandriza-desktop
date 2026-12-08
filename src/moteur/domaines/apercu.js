'use strict';
/* ══ L'APERÇU D'UNE FICHE PRODUIT (étape 8.3, mode natif) — d'après pont.js produitApercu ══
   RIEN N'EST RÉÉCRIT : apercu-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/apercu.js) depuis pont.js, admin.js
   (_pfApercuHtml), shop.js (renderProductCard), promo.js et currency.js. Ce que la page lui donnait, fourni ici :
   · document.styleSheets — les règles VIVANTES de la page : sans page, les feuilles du site (index.html, dans l'ordre) sont
     relues par la page d'images du moteur (images-page.js REGLES_CSS) : le navigateur les sérialise comme dans la page ;
   · getComputedStyle(…)['--c-accent'] — l'accent calculé par la même lecture ;
   · Lang (t, isEN) — copié de i18n.js dans le cœur ; window.t du site passe par cette copie. */
const E = require('../site-env');
const IP = require('../images-page');
const { non } = require('../outils');

const doc = (d) => Buffer.from(String(d || '').split(',')[1] || '', 'base64').toString('utf8');
async function stylesSite(ctx) {
  if (ctx.etat.__stylesSite) return ctx.etat.__stylesSite;
  let html = '';
  try { html = doc(await ctx.fichierSite('index.html')); } catch (e) { html = ''; }
  const liens = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="(assets\/css\/[^"?]+)(?:\?[^"]*)?"/g), ...html.matchAll(/<link[^>]+href="(assets\/css\/[^"?]+)(?:\?[^"]*)?"[^>]+rel="stylesheet"/g)]
    .sort((a, b) => a.index - b.index).map((m) => m[1]);
  const textes = [];
  for (const l of liens) { try { textes.push(doc(await ctx.fichierSite(l))); } catch (e) {} }
  let r = null;
  try { r = await ctx.images.executer(IP.REGLES_CSS, textes); } catch (e) { r = null; }
  const ok = r && !r.err && Array.isArray(r.regles);
  const st = { regles: ok ? r.regles : [], accent: ok ? String(r.accent || '') : '' };
  if (ok && textes.length) ctx.etat.__stylesSite = st;
  return st;
}

const inst = (ctx) => E.instance(ctx, 'apercu', [], (env) => require('../apercu-coeur')(env), (env) => {
  const st = () => env.C().etat.__stylesSite || { regles: [], accent: '' };
  return {
    _session: () => true, _droit: (p) => env.Staff.can(p), _non: (motif) => ({ ok: false, motif }),
    document: { get styleSheets() { return [{ cssRules: st().regles.map((x) => ({ selectorText: x.sel, cssText: x.txt })) }]; },
      documentElement: {}, getElementById: () => null },
    getComputedStyle: () => ({ getPropertyValue: (n) => (n === '--c-accent' ? st().accent : '') }),
    // i18n.js window.t = text => Lang.t(text) : la copie de Lang du cœur (dictionnaire du site, langue retenue)
    t: (x) => { const st2 = env.C().etat.__coeur_apercu, L = st2 && st2.api && st2.api.Lang; return (L && L.t) ? L.t(x) : String(x); },
    App: { navigate: () => {} },
  };
});

/* ══ LE VOLET « L'ENSEMBLE » (2026-12-07) ══ La page produit de la boutique montre, pour une fiche d'ensemble, un volet
   OUVERT avec la photo de face, le nom et le type de chaque pièce (shop.js szEnsembleVoletHtml). L'aperçu de l'éditeur
   (_pfApercuHtml) ne le dessine pas : il est ajouté ici, avec le MÊME balisage et les règles de vitrine.css
   (.pdp-ensemble, .pdp-volet ; le préfixe html.sz-vitrine retiré). Une photo pas encore en ligne est relue pour être vue.
   Seulement quand la fiche est vraiment un ensemble : 2 ou 3 pièces, chacune nommée et avec sa photo de face. */
const PE = require('../produits-ecriture');
const ENS_TYPE = { haut: ['Haut', 'Top'], bas: ['Bas', 'Bottom'], robe: ['Robe', 'Dress'], jupe: ['Jupe', 'Skirt'],
  pantalon: ['Pantalon', 'Pants'], veste: ['Veste', 'Jacket'], manteau: ['Manteau', 'Coat'], accessoire: ['Accessoire', 'Accessory'] };
const escH = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
async function voletEnsemble(ctx, e) {
  const pieces = (e && Array.isArray(e.pieces) ? e.pieces : []).filter((x) => x && String(x.nom || '').trim());
  if (pieces.length < 2 || pieces.length > 3 || !pieces.every((x) => x.face)) return null;
  let en = false;
  try { en = String(ctx.magasin.get('elg_lang') || '') === 'en'; } catch (er) { en = false; }
  let lis = '';
  for (const x of pieces) {
    let src = String(x.face || '');
    if (!/^(https:\/\/|data:image\/)/.test(src)) { try { src = String(await PE.relireObjet(ctx, src) || ''); } catch (er) { src = ''; } }
    if (!/^(https:\/\/|data:image\/)/.test(src)) src = '';
    const nom = String(x.nom).trim(), ty = ENS_TYPE[x.type] ? ENS_TYPE[x.type][en ? 1 : 0] : '';
    lis += '<li>' + (src ? '<img src="' + escH(src) + '" alt="' + escH(nom) + '" width="300" height="400">' : '<span class="sz-ens-vide"></span>')
      + '<span class="sz-ens-t"><strong>' + escH(nom) + '</strong>' + (ty ? '<small>' + ty + '</small>' : '') + '</span></li>';
  }
  const html = '<div class="ip-ens-apercu" style="padding:0 1rem 1rem"><details class="pdp-volet pdp-ensemble" open><summary>'
    + (en ? 'The set · ' + pieces.length + ' pieces' : 'L’ensemble · ' + pieces.length + ' pièces') + '</summary><ul class="sz-ens-liste">' + lis
    + '</ul><p class="sz-ens-note">' + (en ? 'Sold as a complete set only — one size for the whole set.' : 'Vendu en ensemble complet seulement — une taille pour tout l’ensemble.')
    + '</p></details></div>';
  const st = ctx.etat.__stylesSite || { regles: [] };
  let css = '';
  (st.regles || []).forEach((x) => { const sel = String(x.sel || ''); if (sel.indexOf('.pdp-ensemble') >= 0 || sel.indexOf('.pdp-volet') >= 0) css += ' ' + String(x.txt || '').replace(/html\.sz-vitrine\s+/g, ''); });
  return { html, css };
}

module.exports = {
  'produit:apercu': async (ctx, d, onglet) => {
    if (!(await ctx.session())) return non('session');
    await stylesSite(ctx);
    const r = await (await E.preparer(ctx, inst(ctx))).Pont.produitApercu(d, onglet);
    if (r && r.ok && onglet === 'detail' && d && d.ensemble) {
      const v = await voletEnsemble(ctx, d.ensemble);
      if (v) return Object.assign({}, r, { html: String(r.html || '') + v.html, css: String(r.css || '') + v.css });
    }
    return r;
  },
};
Object.defineProperty(module.exports, 'interne', { value: { voletEnsemble }, enumerable: false });
