'use strict';
/* ══ LE DOMAINE PROMOTIONS (étape 5) — d'après pont.js offres* / annonces* / promos* / coupons* ══
   ⚠ RIEN N'EST RÉÉCRIT : promotions-coeur.js est GÉNÉRÉ (tools/promotions-generer.js) depuis promo.js — offres,
   annonces, bascule et suppression (une même liste), rotation du bandeau, coupons (le refus d'un code en double, qui
   empêche deux réductions de porter le même nom ; le cumul ; le minimum). Un coupon touche la caisse : ce qu'il décide,
   le client le paie.
   ⚠ LA RÉPONSE ATTEND LE SERVEUR : « désactivée », « enregistrée » ne se disent plus tant que la base ne l'a pas pris.
   ⚠ Le bandeau d'annonces se DESSINE dans la page : après chaque geste, la page se redessine (effet bandeauRafraichir).
   ⚠ UNE instance par application. */
const { non } = require('../outils');
const ECR = require('../ecritures');
const D = require('../donnees');
const SD = require('../site-data');
const creerPromotions = require('../promotions-coeur');

const DROITS = ['promotions', 'promotions:edit'];

function instance(ctx) {
  const st = ctx.etat.promotions || (ctx.etat.promotions = { ctx, droits: {} });
  if (st.api) return st;
  const C = () => st.ctx;
  const localStorage = {
    getItem: (k) => { const v = C().magasin.get(k); return v === undefined ? null : v; },
    setItem: (k, v) => ECR.ecrireCle(C(), k, v),
    removeItem: (k) => C().magasin.del(k),
  };
  const turso = {
    call: (op, p) => C().turso(op, p),
    _reliableCall: (op, p, libelle) => ECR.fiable(C(), op, p, libelle),
    setLocalOnly: (k, v) => { try { C().magasin.set(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; } catch (e) { return false; } },
    refusLisible: (e) => ECR.refusLisible(e),
  };
  // (2026-12-03, F5) getOrders : le bilan de chaque coupon (Promo._couponsDonnees) se lit des commandes.
  const db = { getProducts: () => D.produits(C().magasin), getOrders: () => D.liste(C().magasin, 'elg_orders') };
  const Staff = { can: (p) => !!st.droits[p] };
  // social.js triggerPattern : la publication automatique (« nouvelle promo ») — composée et mise en file par la page
  const Social = { triggerPattern: (type, c) => { const x = C(); if (x.effets && x.effets.social) x.effets.social(type, c); } };
  const initBar = () => { const x = C(); try { if (x.effets && x.effets.bandeauRafraichir) x.effets.bandeauRafraichir(); } catch (e) {} };
  const DateVraie = global.Date;
  function DateMoteur(...a) {
    if (!(this instanceof DateMoteur)) return new DateVraie(C().maintenant()).toString();
    return a.length ? new DateVraie(...a) : new DateVraie(C().maintenant());
  }
  DateMoteur.prototype = DateVraie.prototype;
  DateMoteur.now = () => C().maintenant(); DateMoteur.UTC = DateVraie.UTC; DateMoteur.parse = DateVraie.parse;
  const MathMoteur = Object.create(global.Math); MathMoteur.random = () => C().aleatoire();
  const muet = { warn: () => {}, error: () => {}, log: () => {} };
  // ⚠ window SANS Social, comme dans la page : social.js déclare « const Social » (rien sur window) — la condition
  // « window.Social » de promo.js est toujours fausse là-bas, la publication « nouvelle promo » ne part jamais (constat).
  st.api = creerPromotions({ localStorage, Staff, Lang: undefined, Social, window: {}, initBar, Date: DateMoteur, Math: MathMoteur, console: muet, turso, db });
  return st;
}
async function promo(ctx) {
  const st = instance(ctx);
  st.ctx = ctx;
  for (const p of DROITS) st.droits[p] = !!(await ctx.droit(p));
  return st.api;
}
const garde = async (ctx) => (!(await ctx.session()) ? non('session') : (!(await ctx.droit('promotions')) ? non('droit') : null));
const essai = (f) => { try { return f(); } catch (e) { return null; } };
// pont.js _promoSansCatalogue : la fenêtre qui CHERCHE son catalogue n'en reçoit que le compte
const sansCatalogue = (d, f) => {
  if (!(f && typeof f === 'object' && f.sansCatalogue)) return Object.assign({ ok: true }, d);
  const o = Object.assign({ ok: true }, d);
  o.nbCatalogue = (d.catalogue || []).length;
  delete o.catalogue;
  o.catalogueCherche = true;
  return o;
};
// L'écriture d'une offre ou d'une annonce : la réponse attend le serveur, sinon le motif exact.
async function ecrire(ctx, A, r) {
  if (!r) return non('echec');
  if (r.ok && r.ecrit && !(await r.ecrit)) {
    const m = A.TursoDB.lastListError ? A.TursoDB.lastListError() : '';
    return { ok: false, motif: 'Non enregistré en ligne' + (m ? ' : ' + m : '') + '. Les visiteurs voient encore l’ancienne version.' };
  }
  const rest = Object.assign({}, r); delete rest.ecrit;
  return rest;
}
// pont.js _couponVerdict : « nuage » devient « echec » + détail
const couponVerdict = (r) => ((r && r.motif === 'nuage')
  ? { ok: false, motif: 'echec', detail: 'le serveur n’a pas pris la modification' + (r.detail ? ' (' + r.detail + ')' : '') } : r);

module.exports = {
  'offres:liste': async (ctx, f) => {
    const g = await garde(ctx); if (g) return g;
    const A = await promo(ctx);
    const d = essai(() => A.Promo._offresDonnees());
    return d ? sansCatalogue(d, f) : non('echec');
  },
  'offres:enregistrer': async (ctx, id, saisie) => {
    const g = await garde(ctx); if (g) return g;
    const A = await promo(ctx);
    return ecrire(ctx, A, essai(() => A.Promo._offreEcrire(String(id || ''), saisie || {})));
  },
  'annonces:liste': async (ctx, f) => {
    const g = await garde(ctx); if (g) return g;
    const A = await promo(ctx);
    const d = essai(() => A.Promo._annoncesDonnees());
    return d ? sansCatalogue(d, f) : non('echec');
  },
  'annonces:enregistrer': async (ctx, id, saisie) => {
    const g = await garde(ctx); if (g) return g;
    const A = await promo(ctx);
    return ecrire(ctx, A, essai(() => A.Promo._annonceEcrire(String(id || ''), saisie || {})));
  },
  // Le catalogue CHERCHÉ : les produits déjà choisis, puis les premiers qui répondent (nom, SKU), et le vrai nombre.
  'promos:catalogue': async (ctx, f) => {
    const g = await garde(ctx); if (g) return g;
    const o = (f && typeof f === 'object') ? f : {};
    const ids = Array.isArray(o.ids) ? o.ids.map(String) : [];
    const max = Math.max(1, Math.min(50, parseInt(o.max, 10) || 4));
    const ps = D.produits(ctx.magasin) || [];
    const pris = new Set(ids);
    const choisis = [], reste = [];
    let trouves = 0;
    for (let i = 0; i < ps.length; i++) {
      const x = ps[i];
      if (!x || x.deleted) continue;
      const l = () => ({ id: x.id, nom: x.name || '', sku: x.sku || '', categorie: x.category || '' });
      if (pris.has(String(x.id))) { choisis.push(l()); continue; }
      if (!SD.qTient(o.q, x.name, x.sku)) continue;
      trouves++;
      if (reste.length < max) reste.push(l());
    }
    return { ok: true, choisis, lignes: reste, trouves };
  },
  // ⚠ « désactivée » ne se dit pas tant que la base ne l'a pas enregistré ; sinon, la ligne revient et le motif est dit.
  'promos:basculer': async (ctx, id) => {
    const g = await garde(ctx); if (g) return g;
    const A = await promo(ctx);
    const r = essai(() => A.Promo._promoBasculerCoeur(String(id || '')));
    if (!r) return non('echec');
    if (r.ok && r.ecrit) {
      const ok = await r.ecrit;
      if (!ok) {
        const m = A.TursoDB.lastListError ? A.TursoDB.lastListError() : '';
        return { ok: false, motif: 'Non enregistré en ligne' + (m ? ' : ' + m : '') + '. Rien n’a changé pour les visiteurs.' };
      }
    }
    return { ok: r.ok, actif: r.actif, nom: r.nom };
  },
  'promos:supprimer': async (ctx, id) => {
    const g = await garde(ctx); if (g) return g;
    const A = await promo(ctx);
    return essai(() => A.Promo._promoSupprimerCoeur(String(id || ''))) || non('echec');
  },
  'promos:bandeau': async (ctx, sec) => {
    const g = await garde(ctx); if (g) return g;
    const A = await promo(ctx);
    return essai(() => A.Promo._bandeauRotationCoeur(sec)) || non('echec');
  },
  // { page, parPage, q, etat } → la page seule ; les comptes des tuiles sur TOUS les coupons.
  'coupons:liste': async (ctx, f) => {
    const g = await garde(ctx); if (g) return g;
    const A = await promo(ctx);
    const d = essai(() => A.Promo._couponsDonnees());
    if (!d) return non('echec');
    if (!SD.pageDemandee(f)) return Object.assign({ ok: true }, d);
    const tous = d.coupons || [];
    const comptes = { tous: tous.length, enCours: 0, utilisations: 0 };
    tous.forEach((c) => { if (c.enCours) comptes.enCours++; comptes.utilisations += Number(c.utilise) || 0; });
    const etat = String(f.etat || '');
    const vue = tous.filter((c) => (etat !== 'actifs' || c.enCours) && (etat !== 'inactifs' || !c.enCours) && SD.qTient(f.q, c.code, c.nom));
    const pg = SD.couper(vue, f, 50);
    return Object.assign({ ok: true, peutModifier: d.peutModifier, comptes }, pg, { coupons: pg.lignes });
  },
  'coupons:enregistrer': async (ctx, id, saisie) => {
    const g = await garde(ctx); if (g) return g;
    const A = await promo(ctx);
    let r = null; try { r = await A.Promo._couponEcrire(String(id || ''), saisie || {}); } catch (e) { r = null; }
    return couponVerdict(r) || non('echec');
  },
  'coupons:basculer': async (ctx, id) => {
    const g = await garde(ctx); if (g) return g;
    const A = await promo(ctx);
    let r = null; try { r = await A.Promo._couponBasculerCoeur(String(id || '')); } catch (e) { r = null; }
    return couponVerdict(r) || non('echec');
  },
  'coupons:supprimer': async (ctx, id) => {
    const g = await garde(ctx); if (g) return g;
    const A = await promo(ctx);
    let r = null; try { r = await A.Promo._couponSupprimerCoeur(String(id || '')); } catch (e) { r = null; }
    return couponVerdict(r) || non('echec');
  },
};
