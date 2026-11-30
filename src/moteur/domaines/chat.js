'use strict';
/* ══ LE DOMAINE CHAT EN LIGNE (étape 5) — d'après pont.js chat* ══
   RIEN N'EST RÉÉCRIT : chat-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/chat.js) depuis livechat.js —
   les conversations relues au serveur (chat_liste, chat_lire ; repli sur la copie locale), répondre, changer l'état,
   supprimer, et la configuration du chat, de son assistante IA et de sa photo.
   ⚠ La clé de l'IA ne ressort jamais : seule sa PRÉSENCE (groqPosee).
   Le widget de la visiteuse (redessiner, réappliquer les réglages) est un effet de la page : rien à faire au poste. */
const { non } = require('../outils');
const E = require('../site-env');

const inst = (ctx) => E.instance(ctx, 'chat', ['chat', 'chat:edit'], (env) => require('../chat-coeur')(env), () => ({ _render: () => {}, init: () => {} }));
const L = async (ctx) => (await E.preparer(ctx, inst(ctx))).LiveChat;
const garde = async (ctx, droit) => (!(await ctx.session()) ? non('session') : (!(await ctx.droit(droit)) ? non('droit') : null));

// pont.js _chatCfgCoeur : lecture `chat`, écriture `chat:edit` ; une exception → son détail
const cfg = (nom, ecriture) => async (ctx, ...a) => {
  const g = await garde(ctx, ecriture ? 'chat:edit' : 'chat'); if (g) return g;
  try { return (await (await L(ctx))[nom](...a)) || non('echec'); }
  catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
};

module.exports = {
  // Relue au serveur ; repli sur la copie locale s'il ne répond pas.
  'chat:liste': async (ctx, o) => {
    const g = await garde(ctx, 'chat'); if (g) return g;
    const LC = await L(ctx);
    try { const ds = await LC._chatDonneesServeur(o || {}); if (ds) return Object.assign({ ok: true }, ds); } catch (e) { /* repli */ }
    let d = null; try { d = LC._chatDonnees(); } catch (e) { d = null; }
    return d ? Object.assign({ ok: true }, d) : non('echec');
  },
  'chat:lire': async (ctx, id) => {
    const g = await garde(ctx, 'chat'); if (g) return g;
    let d = null; try { d = await (await L(ctx))._chatLireServeur(id); } catch (e) { d = null; }
    return d ? { ok: true, conversation: d } : non('introuvable');
  },
  'chat:repondre': async (ctx, id, texte) => {
    const g = await garde(ctx, 'chat'); if (g) return g;
    let r = null; try { r = await (await L(ctx))._chatRepondreCoeur(id, texte); } catch (e) { r = null; }
    return r || non('echec');
  },
  'chat:statut': async (ctx, id, statut) => {
    const g = await garde(ctx, 'chat'); if (g) return g;
    let r = null; try { r = await (await L(ctx))._chatStatutCoeur(id, String(statut || '')); } catch (e) { r = null; }
    return r || non('echec');
  },
  'chat:supprimer': async (ctx, id) => {
    const g = await garde(ctx, 'chat'); if (g) return g;
    let r = null; try { r = (await L(ctx))._chatSupprimerCoeur(id); } catch (e) { r = null; }
    return r || non('echec');
  },
  // Le cœur de lecture ne pose pas `ok` : le pont l'ajoute.
  'chat:cfg:donnees': async (ctx) => { const r = await cfg('_chatCfgDonnees', false)(ctx); return (r && r.ok === false) ? r : Object.assign({ ok: true }, r || {}); },
  'chat:cfg:ecrire': cfg('_chatCfgEcrireCoeur', true),
  'chat:cfg:ia': cfg('_chatIaEcrireCoeur', true),
  'chat:cfg:photo': cfg('_chatPhotoCoeur', true),
};
