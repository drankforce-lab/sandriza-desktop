'use strict';
/* ══ LE DOMAINE AVIS (étape 5) — d'après pont.js avis* ══
   RIEN N'EST RÉÉCRIT : avis-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/avis.js) depuis admin.js — la
   liste, la ligne, la modération (le miroir local puis le serveur, avec un verdict honnête ; les points d'un avis
   approuvé : le serveur décide), retirer une photo (le nuage d'abord, l'objet du stockage ensuite). */
const { non } = require('../outils');
const E = require('../site-env');
const PE = require('../produits-ecriture');

const inst = (ctx) => E.instance(ctx, 'avis', ['reviews', 'reviews:edit', 'reviews:delete'], (env) => require('../avis-coeur')(env),
  (env) => ({ turso: Object.assign(env.turso, { deleteObject: (u, g) => PE.effacerObjet(env.C(), u, g) }) }));
const A = async (ctx) => (await E.preparer(ctx, inst(ctx))).Admin;
const garde = async (ctx, droit) => (!(await ctx.session()) ? non('session') : (!(await ctx.droit(droit)) ? non('droit') : null));
// pont.js _avisGeste : le verdict du serveur ; un refus devient « moderation » avec son détail
const geste = (nom) => async (ctx, id) => {
  const g = await garde(ctx, 'reviews:edit'); if (g) return g;
  try {
    const r = await (await A(ctx))[nom](String(id || ''));
    if (r && r.ok) return { ok: true, statut: r.statut || '', points: r.points || 0 };
    return { ok: false, motif: 'moderation', detail: (r && r.detail) || '' };
  } catch (e) { return non('echec'); }
};

module.exports = {
  'avis:liste': async (ctx, f) => {
    const g = await garde(ctx, 'reviews'); if (g) return g;
    const M = await A(ctx);
    let d = null;
    try { d = M._avisDonnees(f || {}); } catch (e) { return non('echec'); }
    if (!d) return non('echec');
    return { ok: true, onglet: d.onglet, comptes: d.comptes, lignes: d.pageItems.map((r) => M._avisLigne(r)), total: d.totalItems, pages: d.totalPages, page: d.safePage };
  },
  'avis:lire': async (ctx, id) => {
    const g = await garde(ctx, 'reviews'); if (g) return g;
    let r = null;
    try { r = (JSON.parse(ctx.magasin.get('elg_product_reviews') || '[]') || []).find((x) => x.id === String(id || '')) || null; } catch (e) { r = null; }
    if (!r) return non('introuvable');
    return Object.assign({ ok: true }, (await A(ctx))._avisLigne(r), {
      titre: r.title || '', texte: r.body || '',
      reponse: r.reply || '', reponduLe: String(r.replyAt || '').slice(0, 10),
      approuveLe: String(r.approvedAt || '').slice(0, 10),
      commande: r.orderId || '', taille: r.size || '', langue: r.lang === 'en' ? 'English' : 'Français',
      photos: Array.isArray(r.photos) ? r.photos.length : 0,
      photosUrl: Array.isArray(r.photos) ? r.photos.slice() : [],
      peutModifier: !!(await ctx.droit('reviews:edit')),
    });
  },
  'avis:approuver': geste('_avisApprouverCoeur'),
  'avis:masquer': geste('_avisMasquerCoeur'),
  'avis:supprimer': geste('_avisSupprimerCoeur'),
  'avis:repondre': async (ctx, id, txt) => {
    const g = await garde(ctx, 'reviews:edit'); if (g) return g;
    try {
      const r = await (await A(ctx))._avisRepondreCoeur(String(id || ''), String(txt || ''));
      if (r && r.ok) return { ok: true };
      return { ok: false, motif: 'moderation', detail: (r && r.detail) || '' };
    } catch (e) { return non('echec'); }
  },
  // ⚠ LE CŒUR EST ASYNCHRONE : il écrit dans le nuage AVANT de détruire l'objet du stockage — on attend son verdict.
  'avis:photoRetirer': async (ctx, id, idx) => {
    const g = await garde(ctx, 'reviews:edit'); if (g) return g;
    let r; try { r = await (await A(ctx))._avisPhotoRetirerCoeur(id, idx); } catch (e) { return non('echec'); }
    if (r && r.ok) return r;
    const ko = non((r && r.motif) || 'echec'); if (r && r.detail) ko.detail = r.detail; return ko;
  },
};
