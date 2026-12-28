'use strict';
/* ══ LE DOMAINE FIDÉLISATION (étape 5) — d'après pont.js fidelisation* / sondage* ══
   ⚠ RIEN N'EST RÉÉCRIT : fidelisation-coeur.js est GÉNÉRÉ (tools/fidelisation-generer.js) — les sondages et leurs
   invitations, le programme de points (réglages, ajustement manuel — le solde, c'est le serveur), la notification ;
   les ambassadrices, le parrainage et les paliers (le SERVEUR décide du reste : le versement exige en plus
   admin/administrateur général ET le lancement). Ce fichier n'en est que l'environnement, et les portes du pont.
   ⚠ `fidelisation:liste` ATTEND la resynchronisation des réponses (une réponse venue d'un autre appareil compte).
   ⚠ UNE instance par application. */
const { non } = require('../outils');
const ECR = require('../ecritures');
const D = require('../donnees');
const creerFidelisation = require('../fidelisation-coeur');

const DROITS = ['loyalty', 'loyalty:edit'];

function instance(ctx) {
  const st = ctx.etat.fidelisation || (ctx.etat.fidelisation = { ctx, droits: {} });
  if (st.api) return st;
  const C = () => st.ctx;
  const localStorage = {
    getItem: (k) => { const v = C().magasin.get(k); return v === undefined ? null : v; },
    setItem: (k, v) => ECR.ecrireCle(C(), k, v),
    removeItem: (k) => C().magasin.del(k),
  };
  // data.js : call (brut), _reliableCall (fiable, au journal des verdicts), setLocalOnly (sans renvoi), refusLisible (mot pour mot)
  const turso = {
    call: (op, p) => C().turso(op, p),
    _reliableCall: (op, p, libelle) => ECR.fiable(C(), op, p, libelle),
    setLocalOnly: (k, v) => { try { C().magasin.set(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; } catch (e) { return false; } },
    refusLisible: (e) => ECR.refusLisible(e),
  };
  const db = {
    getOrders: () => D.liste(C().magasin, 'elg_orders'),
    getUsers: () => D.liste(C().magasin, 'elg_users'),
    getProducts: () => D.produits(C().magasin),
    produitsPrivesPoser: () => {},
  };
  const Staff = {
    can: (p) => !!st.droits[p],
    getCurrentStaff: () => { const c = C(); return c.staff ? c.staff() : null; },
    addLog: (type, action, extra) => { const c = C(); if (c.effets && c.effets.journalPersonnel) c.effets.journalPersonnel(type, action, extra); },
  };
  const DateVraie = global.Date;
  function DateMoteur(...a) {
    if (!(this instanceof DateMoteur)) return new DateVraie(C().maintenant()).toString();
    return a.length ? new DateVraie(...a) : new DateVraie(C().maintenant());
  }
  DateMoteur.prototype = DateVraie.prototype;
  DateMoteur.now = () => C().maintenant(); DateMoteur.UTC = DateVraie.UTC; DateMoteur.parse = DateVraie.parse;
  const MathMoteur = Object.create(global.Math); MathMoteur.random = () => C().aleatoire();
  const muet = { warn: () => {}, error: () => {}, log: () => {} };
  st.api = creerFidelisation({ localStorage, Staff, Lang: undefined, Date: DateMoteur, Math: MathMoteur, console: muet, turso, db });
  return st;
}
async function fid(ctx) {
  const st = instance(ctx);
  st.ctx = ctx;
  for (const p of DROITS) st.droits[p] = !!(await ctx.droit(p));
  return st.api;
}
const garde = async (ctx, droit) => (!(await ctx.session()) ? non('session') : (!(await ctx.droit(droit)) ? non('droit') : null));
const essai = (f) => { try { return f(); } catch (e) { return null; } };
// pont.js _ambAppel / _fidAppel : le cœur, son absence, son échec
async function appel(ctx, droit, M, nom, ...args) {
  const g = await garde(ctx, droit); if (g) return g;
  const A = await fid(ctx);
  const mod = A[M];
  if (!mod || !mod[nom]) return non('version_site');
  try { return (await mod[nom](...args)) || non('echec'); }
  catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
}

module.exports = {
  'fidelisation:liste': async (ctx) => {
    const g = await garde(ctx, 'loyalty'); if (g) return g;
    try { if (ctx.effets && ctx.effets.relireListe) { const frais = await ctx.effets.relireListe('survey_responses'); if (typeof frais === 'string') ctx.magasin.set('elg_survey_responses', frais); } } catch (e) {}
    const A = await fid(ctx);
    const d = essai(() => A.Loyalty._fidelisationDonnees());
    if (!d) return non('echec');
    return Object.assign({ ok: true }, d);
  },
  // Créer et modifier un sondage (le bâtisseur de questions).
  'fidelisation:sondage:form': async (ctx, id) => {
    const g = await garde(ctx, 'loyalty'); if (g) return g;
    const A = await fid(ctx);
    try { return Object.assign({ ok: true }, A.Loyalty._sondageFormDonnees(id)); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  'fidelisation:sondage:ecrire': async (ctx, patch) => {
    const g = await garde(ctx, 'loyalty:edit'); if (g) return g;
    const A = await fid(ctx);
    try { return A.Loyalty._sondageEcrireCoeur(patch) || non('echec'); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  'fidelisation:sondage': async (ctx, id) => {
    const g = await garde(ctx, 'loyalty'); if (g) return g;
    const A = await fid(ctx);
    const d = essai(() => A.Loyalty._fidelisationSondage(id));
    if (!d) return non('introuvable');
    return { ok: true, sondage: d };
  },
  'fidelisation:supprimerSondage': async (ctx, id) => {
    const g = await garde(ctx, 'loyalty'); if (g) return g;
    const A = await fid(ctx);
    return essai(() => A.Loyalty._fidelisationSupprimerSondageCoeur(id)) || non('echec');
  },
  'fidelisation:supprimerInvite': async (ctx, id) => {
    const g = await garde(ctx, 'loyalty'); if (g) return g;
    const A = await fid(ctx);
    return essai(() => A.Loyalty._fidelisationSupprimerInviteCoeur(id)) || non('echec');
  },
  'fidelisation:viderInvites': async (ctx) => {
    const g = await garde(ctx, 'loyalty'); if (g) return g;
    const A = await fid(ctx);
    return essai(() => A.Loyalty._fidelisationViderInvitesCoeur()) || non('echec');
  },
  'fidelisation:notification': async (ctx, courriel) => {
    const g = await garde(ctx, 'loyalty'); if (g) return g;
    const A = await fid(ctx);
    return essai(() => A.Loyalty._fidelisationNotificationCoeur(courriel)) || non('echec');
  },
  // Le programme de points : réglages, soldes, ajustement manuel.
  'fidelisation:points': async (ctx) => {
    const g = await garde(ctx, 'loyalty'); if (g) return g;
    const A = await fid(ctx);
    try { return A.Loyalty._pointsReglagesDonnees(); } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  'fidelisation:points:ecrire': async (ctx, cfg) => {
    const g = await garde(ctx, 'loyalty:edit'); if (g) return g;
    return (await fid(ctx)).Loyalty._pointsReglagesEcrire(cfg || {});
  },
  'fidelisation:points:ajuster': async (ctx, userId, delta, motif) => {
    const g = await garde(ctx, 'loyalty:edit'); if (g) return g;
    return (await fid(ctx)).Loyalty._pointsAjusterCoeur(String(userId || ''), delta, String(motif || ''));
  },
  // Les ambassadrices, le parrainage et les paliers : le SERVEUR décide du reste.
  'fidelisation:amb:donnees': (ctx) => appel(ctx, 'loyalty', 'Ambassadrices', '_donnees'),
  'fidelisation:amb:reglages': (ctx, saisie) => appel(ctx, 'loyalty:edit', 'Ambassadrices', '_reglagesEcrire', saisie || {}),
  'fidelisation:amb:ecrire': (ctx, saisie) => appel(ctx, 'loyalty:edit', 'Ambassadrices', '_ambassadriceEcrire', saisie || {}),
  'fidelisation:amb:demande': (ctx, id, statut) => appel(ctx, 'loyalty:edit', 'Ambassadrices', '_demandeTraiter', String(id || ''), String(statut || '')),
  'fidelisation:amb:verser': (ctx) => appel(ctx, 'loyalty:edit', 'Ambassadrices', '_verser'),
  'fidelisation:par:donnees': (ctx) => appel(ctx, 'loyalty', 'Parrainage', '_donnees'),
  'fidelisation:par:reglages': (ctx, saisie) => appel(ctx, 'loyalty:edit', 'Parrainage', '_reglagesEcrire', saisie || {}),
  'fidelisation:par:verser': (ctx) => appel(ctx, 'loyalty:edit', 'Parrainage', '_verser'),
  'fidelisation:pal:donnees': (ctx) => appel(ctx, 'loyalty', 'Paliers', '_donnees'),
  'fidelisation:pal:reglages': (ctx, saisie) => appel(ctx, 'loyalty:edit', 'Paliers', '_reglagesEcrire', saisie || {}),
};
