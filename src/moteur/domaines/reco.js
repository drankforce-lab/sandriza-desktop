'use strict';
/* ══ LE DOMAINE RECOMMANDATIONS (étape 5) — d'après pont.js reco* / agencement* ══
   ⚠ L'ORDRE DES RÈGLES décide de ce que le client voit sur une fiche. RIEN N'EST RÉÉCRIT : reco-coeur.js est GÉNÉRÉ
   (tools/coeur-generer.js, tools/coeurs/reco.js) depuis recommendations.js — le déplacement repousse les priorités
   une par une, la suppression d'une règle par défaut se restaure, les liaisons manuelles. */
const { non } = require('../outils');
const E = require('../site-env');

const inst = (ctx) => E.instance(ctx, 'reco', ['recommendations', 'recommendations:edit'], (env) => require('../reco-coeur')(env));
const R = async (ctx) => (await E.preparer(ctx, inst(ctx))).Recommendations;
const session = async (ctx, droit) => (!(await ctx.session()) ? non('session') : (!(await ctx.droit(droit)) ? non('droit') : null));
const err = (e) => ({ ok: false, motif: 'echec', detail: String((e && e.message) || e) });
// Les trois formes de porte du pont : `detail` (r || échec ; exception → détail), `nul` (exception avalée), `donnees` ({ ok, … })
const detail = (droit, nom, prep) => async (ctx, ...a) => { const g = await session(ctx, droit); if (g) return g; try { return (await R(ctx))[nom](...(prep ? prep(...a) : a)) || non('echec'); } catch (e) { return err(e); } };
const nul = (nom, prep) => async (ctx, ...a) => { const g = await session(ctx, 'recommendations'); if (g) return g; let r = null; try { r = (await R(ctx))[nom](...(prep ? prep(...a) : a)); } catch (e) { r = null; } return r || non('echec'); };
const donnees = (nom) => async (ctx) => { const g = await session(ctx, 'recommendations'); if (g) return g; let d = null; try { d = (await R(ctx))[nom](); } catch (e) { d = null; } return d ? Object.assign({ ok: true }, d) : non('echec'); };

module.exports = {
  'reco:agencement': async (ctx, style) => {
    const g = await session(ctx, 'recommendations'); if (g) return g;
    try { return Object.assign({ ok: true }, (await R(ctx))._agencementDonnees(style)); } catch (e) { return err(e); }
  },
  'reco:agencement:publier': detail('recommendations:edit', '_agencementPublierCoeur'),
  'reco:creer': detail('recommendations:edit', '_recRuleCreerCoeur'),
  'reco:editer': detail('recommendations:edit', '_recRuleEditerCoeur'),
  'reco:liste': donnees('_recoDonnees'),
  'reco:stats': donnees('_recoStats'),
  'reco:basculer': nul('_recoBasculerCoeur', (id, active) => [id, !!active]),
  'reco:deplacer': nul('_recoDeplacerCoeur', (id, sens) => [id, Number(sens) || 0]),
  'reco:supprimer': nul('_recoSupprimerCoeur', (id, pardefaut) => [id, !!pardefaut]),
  'reco:restaurer': nul('_recoRestaurerCoeur'),
  'reco:liaisons': nul('_recoLiaisonsCoeur', (pid, lies) => [pid, lies || []]),
  'reco:viderLiaisons': nul('_recoViderLiaisonsCoeur', () => []),
};
