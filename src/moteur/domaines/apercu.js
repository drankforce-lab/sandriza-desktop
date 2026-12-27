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
    // (2026-12-27) shop.js szVigAttrs, que la carte appelle nue : elle manquait, et la carte d'une fiche AVEC photo échouait.
    // La photo d'origine, sans vignette : sans script, l'aperçu ne pourrait pas se replier sur elle.
    szVigAttrs: require('./page-produit').interne.szVigAttrs, window: { szVig: require('./page-produit').interne.szVig },
  };
});

/* ══ LE VOLET « L'ENSEMBLE » (2026-12-07) ══ La page produit d'une fiche d'ensemble montre un volet « L'ensemble » :
   il est DESSINÉ PAR LE SITE (admin.js _pfApercuHtml → shop.js szEnsembleVoletHtml, copiés dans apercu-coeur.js), avec
   les règles de vitrine.css que produitApercu garde. Ici, seulement ce que la page ne peut pas faire : une photo de pièce
   qui n'est encore qu'au stockage local (le lot d'une importation) est relue en data:image pour être vue. */
const PE = require('../produits-ecriture');
async function ensemblePourApercu(ctx, e) {
  if (!e || !Array.isArray(e.pieces)) return null;
  const pieces = [];
  for (const x of e.pieces.slice(0, 3)) {
    let face = String((x && x.face) || '');
    if (face && !/^(https:\/\/|data:image\/)/.test(face)) { try { face = String(await PE.relireObjet(ctx, face) || ''); } catch (er) { face = ''; } }
    pieces.push({ nom: String((x && x.nom) || ''), type: String((x && x.type) || ''), face, dos: String((x && x.dos) || '') });
  }
  return { pieces };
}

module.exports = {
  'produit:apercu': async (ctx, d, onglet) => {
    if (!(await ctx.session())) return non('session');
    await stylesSite(ctx);
    const d2 = (d && typeof d === 'object' && d.ensemble && onglet === 'detail') ? Object.assign({}, d, { ensemble: await ensemblePourApercu(ctx, d.ensemble) }) : d;
    return (await E.preparer(ctx, inst(ctx))).Pont.produitApercu(d2, onglet);
  },
};
Object.defineProperty(module.exports, 'interne', { value: { ensemblePourApercu }, enumerable: false });
