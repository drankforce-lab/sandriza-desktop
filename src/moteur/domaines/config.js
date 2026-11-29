'use strict';
/* ══ DOMAINE PILOTE : la maintenance de la boutique (config:boutique:maint*) ══
   Porté de assets/js/pont.js (configBoutiqueMaint, configBoutiqueMaintEcrire) — même ordre de contrôles, mêmes motifs.
   C'est le premier domaine : il éprouve toute la chaîne (aiguillage, liaison serveur, banc de parité). */
const { non } = require('../outils');

module.exports = {
  'config:boutique:maint': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    try { const r = await ctx.turso('boutique_etat', {}); return (r && r.ok) ? r : non('echec'); }
    catch (e) { return non('echec'); }
  },

  'config:boutique:maintEcrire': async (ctx, reglages) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('config-payments'))) return non('droit');
    try {
      const r = await ctx.turso('boutique_maint_ecrire', { reglages: reglages || {} });
      return (r && r.ok) ? r : { ok: false, motif: (r && (r.motif || r.error)) || 'echec' };
    } catch (e) { return { ok: false, motif: /403|droit/.test(String((e && e.message) || e)) ? 'droit' : 'echec' }; }
  },
};
