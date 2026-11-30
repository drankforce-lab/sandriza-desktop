'use strict';
/* ══ LE DOMAINE MESSAGERIE DES CLIENTS (étape 5) — d'après pont.js messagerie* ══
   RIEN N'EST RÉÉCRIT : messagerie-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/messagerie.js) depuis
   admin.js. La liste attend la relecture des billets par la page (un billet déposé par un client doit paraître) ;
   « répondu » est posé par le serveur, une seule fois ; le courriel au client part ENSUITE, composé par la page
   (admin-routines COURRIEL_BILLET) — et le verdict dit s'il est parti. */
const { non } = require('../outils');
const E = require('../site-env');

const DROITS = ['support-mgmt', 'support-mgmt:edit', 'support-mgmt:delete', 'config-comms:edit'];
const inst = (ctx) => E.instance(ctx, 'messagerie', DROITS, (env) => require('../messagerie-coeur')(env), (env) => ({
  // admin.js _sendSupportReplyEmail : la page compose et envoie (gabarits et relais de l'infolettre)
  _sendSupportReplyEmail: async (tk) => { const c = env.C(); try { return !!(c.effets && c.effets.courrielBillet && await c.effets.courrielBillet(tk)); } catch (e) { return false; } },
}));
const A = async (ctx) => (await E.preparer(ctx, inst(ctx))).Admin;
const garde = async (ctx, droit) => (!(await ctx.session()) ? non('session') : (!(await ctx.droit(droit)) ? non('droit') : null));

module.exports = {
  'messagerie:liste': async (ctx, f) => {
    const g = await garde(ctx, 'support-mgmt'); if (g) return g;
    try { if (ctx.effets && ctx.effets.relireListe) { const frais = await ctx.effets.relireListe('support_tickets'); if (typeof frais === 'string') ctx.magasin.set('elg_support_tickets', frais); } } catch (e) { /* la copie du poste */ }
    let d = null;
    const Ad = await A(ctx);
    try { d = Ad._messagerieDonnees(f || {}); } catch (e) { return non('echec'); }
    if (!d) return non('echec');
    return { ok: true, onglet: d.onglet, comptes: d.comptes, lignes: d.shown.map((tk) => Ad._messagerieLigne(tk)), retention: d.retention, peutModifier: d.peutModifier };
  },
  'messagerie:retention': async (ctx, mois) => {
    const g = await garde(ctx, 'support-mgmt'); if (g) return g;
    try { return await (await A(ctx))._messagerieRetentionEcrire(mois); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  'messagerie:lire': async (ctx, id) => {
    const g = await garde(ctx, 'support-mgmt'); if (g) return g;
    let tk = null; try { tk = (await A(ctx))._messagerieTicket(String(id || '')); } catch (e) { tk = null; }
    return tk ? Object.assign({ ok: true }, tk) : non('introuvable');
  },
  'messagerie:repondre': async (ctx, id, texte) => {
    const g = await garde(ctx, 'support-mgmt:edit'); if (g) return g;
    try {
      const r = await (await A(ctx))._messagerieRepondreCoeur(String(id || ''), String(texte || ''));
      if (r && r.ok) return { ok: true, courriel: !!r.courriel };
      return { ok: false, motif: 'reponse', detail: (r && r.detail) || '' };
    } catch (e) { return non('echec'); }
  },
  'messagerie:supprimer': async (ctx, id) => {
    const g = await garde(ctx, 'support-mgmt:delete'); if (g) return g;
    try {
      const r = await (await A(ctx))._messagerieSupprimerCoeur(String(id || ''));
      if (r && r.ok) return { ok: true };
      return { ok: false, motif: 'echec', detail: (r && r.detail) || '' };
    } catch (e) { return non('echec'); }
  },
};
