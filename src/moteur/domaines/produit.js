'use strict';
/* ══ DOMAINE PRODUIT (étape 1) ══ Porté de assets/js/pont.js, opération par opération — mêmes contrôles, mêmes motifs,
   mêmes appels au serveur (prouvé par tools/parite/produit.js). */
const { non } = require('../outils');

module.exports = {
  // pont.js produitNip : le NIP des frais. On REFUSE quand on ne sait pas (une panne ne doit pas valoir « valide »).
  'produit:nip': async (ctx, saisi) => {
    if (!(await ctx.session())) return non('session');
    try {
      const r = await ctx.turso('fee_pin_check', { nip: String(saisi == null ? '' : saisi) });
      if (!r || r.ok !== true) {
        if (r && r.motif === 'bloque') return { ok: false, motif: 'bloque', minutes: r.minutes || 1 };
        return { ok: false, motif: 'nip' };
      }
      return { ok: true, valide: !!r.valide, exige: !!r.exige, restant: r.restant };
    } catch (e) {
      return { ok: false, motif: 'nip', detail: (e && e.message) || String(e) };
    }
  },

  // pont.js produitNipExige : savoir si un NIP sera exigé, sans le connaître.
  'produit:nipExige': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    try {
      const r = await ctx.turso('fee_pin_etat', {});
      if (!r || r.ok !== true) return { ok: false, motif: 'nip' };
      return { ok: true, exige: !!r.exige };
    } catch (e) { return { ok: false, motif: 'nip' }; }
  },

  // pont.js produitCouts (+ _coutsLire) : les coûts numériques par article, au journal des appels payants.
  'produit:couts': async (ctx, ids) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('products:view')) && !(await ctx.droit('products:edit')) && !(await ctx.droit('inventory:edit'))) return non('droit');
    const l = (Array.isArray(ids) ? ids : [ids]).map(String).filter(Boolean).slice(0, 500);
    let c = null;
    try {
      const r = await ctx.post('fal-proxy.php?action=couts', { produits: l });
      c = (r.json && r.json.ok) ? (r.json.couts || {}) : null;
    } catch (e) { c = null; }
    if (c === null) return non('echec');
    return { ok: true, couts: c };
  },
};
