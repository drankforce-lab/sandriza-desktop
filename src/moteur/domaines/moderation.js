'use strict';
/* ══ LE DOMAINE MODÉRATION DES CLIENTS (étape 5) — d'après pont.js questions*, listeNoire*, recherches* ══
   RIEN N'EST RÉÉCRIT : moderation-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/moderation.js) depuis
   questions.js (les questions sur les produits) et admin.js (la liste noire, les recherches sans résultat).
   Chaque écriture attend le verdict du serveur ; la copie locale ne fait que le suivre. */
const { non } = require('../outils');
const E = require('../site-env');

const DROITS = ['reviews', 'reviews:edit', 'reviews:delete', 'blacklist', 'blacklist:add', 'blacklist:delete', 'promotions', 'products', 'marketing'];
const inst = (ctx) => E.instance(ctx, 'moderation', DROITS, (env) => require('../moderation-coeur')(env));
const M = async (ctx) => E.preparer(ctx, inst(ctx));
const sess = async (ctx) => !!(await ctx.session());
const peut = (ctx, p) => ctx.droit(p);

// pont.js : les questions (le module QuestionsProduits)
const q = (droit, fn) => async (ctx, ...a) => {
  if (!(await sess(ctx))) return non('session');
  if (!(await peut(ctx, droit))) return non('droit');
  try { return await fn((await M(ctx)).QuestionsProduits, ...a); } catch (e) { return non('echec'); }
};
// pont.js : les recherches sans résultat — droit `promotions` OU `products`
const rech = async (ctx) => (!(await sess(ctx)) ? non('session') : (!(await peut(ctx, 'promotions')) && !(await peut(ctx, 'products')) ? non('droit') : null));

module.exports = {
  'questions:donnees': q('reviews', (Q, filtre) => Q.donnees(filtre)),
  'questions:repondre': q('reviews:edit', (Q, id, reponse, publier) => Q.repondre(String(id || ''), String(reponse || ''), !!publier)),
  'questions:statut': q('reviews:edit', (Q, id, st) => Q.statut(String(id || ''), String(st || ''))),
  'questions:supprimer': q('reviews:delete', (Q, id) => Q.supprimer(String(id || ''))),

  'listenoire:donnees': async (ctx) => {
    if (!(await sess(ctx))) return non('session');
    if (!(await peut(ctx, 'blacklist'))) return non('droit');
    let r; try { r = (await M(ctx)).Admin._listeNoireDonnees(); } catch (e) { return non('echec'); }
    return (r && r.ok) ? r : non((r && r.motif) || 'echec');
  },
  'listenoire:ajouter': async (ctx, type, valeur, ville, note) => {
    if (!(await sess(ctx))) return non('session');
    if (!(await peut(ctx, 'blacklist:add'))) return non('droit');
    let r; try { r = await (await M(ctx)).Admin._listeNoireAjouterCoeur(type, valeur, ville, note); } catch (e) { return non('echec'); }
    if (r && r.ok) return r;
    const ko = non((r && r.motif) || 'echec'); if (r && r.detail) ko.detail = r.detail; return ko;
  },
  'listenoire:retirer': async (ctx, id) => {
    if (!(await sess(ctx))) return non('session');
    if (!(await peut(ctx, 'blacklist:delete'))) return non('droit');
    let r; try { r = await (await M(ctx)).Admin._listeNoireRetirerCoeur(id); } catch (e) { return non('echec'); }
    return (r && r.ok) ? r : non((r && r.motif) || 'echec');
  },

  'recherches:liste': async (ctx) => {
    const g = await rech(ctx); if (g) return g;
    let d = null; try { d = (await M(ctx)).Admin._recherchesDonnees(); } catch (e) { d = null; }
    return d ? Object.assign({ ok: true }, d) : non('echec');
  },
  'recherches:retirer': async (ctx, terme) => {
    const g = await rech(ctx); if (g) return g;
    let r = null; try { r = await (await M(ctx)).Admin._rechercheRetirerCoeur(terme); } catch (e) { r = null; }
    return r || non('echec');
  },
  'recherches:vider': async (ctx) => {
    const g = await rech(ctx); if (g) return g;
    let r = null; try { r = await (await M(ctx)).Admin._rechercheViderCoeur(); } catch (e) { r = null; }
    return r || non('echec');
  },
};
