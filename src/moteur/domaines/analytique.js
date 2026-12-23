'use strict';
/* ══ LE DOMAINE PUBLICITÉ CIBLÉE & ANALYTIQUE (étape 5) — d'après pont.js `_an` ══
   RIEN N'EST RÉÉCRIT : analytique-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/analytique.js) depuis
   analytics.js — cinq lectures calculées depuis les ventes, et les campagnes (créer, lancer, supprimer), avec ce dont
   elles dépendent (promo.js, loyalty.js, livechat.js). Une campagne lancée sur un réseau passe à la page (effet
   `social`), qui AJOUTE à la file sociale : rien n'est publié.
   L'export CSV d'un segment se dessine dans la page (document/Blob) : il passe par elle (appelPage), comme au pont. */
const { non } = require('../outils');
const E = require('../site-env');
const ECR = require('../ecritures');

const inst = (ctx) => E.instance(ctx, 'analytique', ['analytics', 'analytics:edit'], (env) => require('../analytique-coeur')(env), (env) => {
  const C = env.C;
  const lieu = () => C().etat.__lieuPage || {};
  const location = { get hostname() { return lieu().hostname || ''; }, get origin() { return lieu().origin || ''; }, get href() { return lieu().href || ''; } };
  // social.js triggerPattern : la publication de la campagne, composée et mise en file par la page (effet `social`)
  // (2026-12-22) pendant un lancement, elle attend que le serveur ait pris la campagne (campagne, plus bas)
  const Social = { triggerPattern: (type, c) => { const x = C(); if (x.etat.__socialAttente) { x.etat.__socialAttente.push([type, c]); return; } if (x.effets && x.effets.social) x.effets.social(type, c); } };
  return { window: { location }, Social };
});
async function A(ctx) {
  try { ctx.etat.__lieuPage = (ctx.effets && ctx.effets.pageLieu ? await ctx.effets.pageLieu() : null) || {}; } catch (e) { ctx.etat.__lieuPage = {}; }
  return (await E.preparer(ctx, inst(ctx))).Analytics;
}
// pont.js `_an` : session, droit de lecture, puis le cœur ; un résultat sans `ok` reçoit `ok: true`
const forme = (r) => (!r ? non('echec') : (r.ok === false ? r : Object.assign({ ok: true }, r)));
const an = (nom, prep) => async (ctx, f) => {
  if (!(await ctx.session())) return non('session');
  if (!(await ctx.droit('analytics'))) return non('droit');
  try { return forme((await A(ctx))[nom](...prep(f))); }
  catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
};
/* (2026-12-22, audit multi-poste) UNE CAMPAGNE SE PUBLIE APRÈS LE OUI DU SERVEUR : deux postes qui la lançaient ensemble publiaient deux
   fois. Le second reçoit un conflit (sentAt déjà posé) et rien ne part de chez lui. */
const campagne = (nom, prep) => async (ctx, f) => {
  if (ctx.etat.__socialAttente) return { ok: false, motif: 'deja_lancee' };
  const file = ctx.etat.__socialAttente = [];
  let r;
  try {
    r = await an(nom, prep)(ctx, f);
    if (r && r.ok && file.length && !(await ECR.verdictConfig(ctx, 'elg_campaigns'))) {
      return { ok: false, motif: 'echec', detail: 'le serveur n’a pas pris la campagne (un collègue l’a peut-être lancée au même moment) — rien n’a été publié' };
    }
  } finally { ctx.etat.__socialAttente = null; }
  if (r && r.ok && ctx.effets && ctx.effets.social) file.forEach((x) => ctx.effets.social(x[0], x[1]));
  return r;
};
const seg = (f) => [(f && f.seg) || 'all'];
const id = (f) => [String((f && f.id) || '')];

module.exports = {
  'analytics:overview': an('_analyticsOverviewCoeur', () => []),
  'analytics:segments': an('_analyticsSegmentsCoeur', (f) => [(f && f.filtre) || 'all']),
  'analytics:promos': an('_analyticsPromosCoeur', () => []),
  'analytics:social': an('_analyticsSocialCoeur', () => []),
  'analytics:satisfaction': an('_analyticsSatisfactionCoeur', () => []),
  'analytics:campaigns': an('_analyticsCampaignsCoeur', () => []),
  'analytics:campForm': an('_analyticsCampFormCoeur', seg),
  'analytics:audience': an('_analyticsAudienceCoeur', seg),
  'analytics:campSave': campagne('_analyticsCampSaveCoeur', (d) => [d || {}, (d && d.launch) !== false]),
  'analytics:campLaunch': campagne('_analyticsCampLaunchCoeur', id),
  'analytics:campDelete': an('_analyticsCampDeleteCoeur', id),
  // Le fichier CSV : la page le compose et le remet (lien de téléchargement), comme au pont.
  'analytics:segExport': async (ctx, f) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('analytics'))) return non('droit');
    if (!ctx.effets || !ctx.effets.appelPage) return non('indisponible');
    try { return forme(await ctx.effets.appelPage('Analytics', '_analyticsSegExportCoeur', seg(f))); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
};
