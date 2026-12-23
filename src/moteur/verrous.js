'use strict';
/* ══ LES VERROUS DE FICHE DU MOTEUR (portés de admin.js : _lockTake, _lockRenewStart, _lockRenewStop, _lockDrop ;
   pont.js : verrouPrendre, _verrouNom ; data.js : lockAcquire/lockRenew/lockRelease) ══
   Un verrou pris par une FENÊTRE est renouvelé toutes les 30 s ; sans nouvelle prise pendant 20 min, on cesse de le
   renouveler (le serveur le libère à l'échéance). Un instance par application (contexte.js) — au banc, une par scénario. */
const { non } = require('./outils');
const RENOUVELER_MS = 30000;

function creer() {
  const tenus = new Map();   // 'portée|id' → { scope, id, timer, fenetre, touche }
  const cle = (s, i) => String(s) + '|' + String(i);
  const nomMoi = async (ctx) => { const s = await ctx.session(); return s ? ((s.firstName || '') + ' ' + (s.lastName || '')).trim() : ''; };
  const cibles = (s, i) => (s === undefined || s === null) ? Array.from(tenus.values()) : [tenus.get(cle(s, i))].filter(Boolean);

  async function acquerir(ctx, scope, id, nom) {                       // data.js lockAcquire
    try { return await ctx.turso('lock_acquire', { scope, id, name: nom || '' }); }
    catch (e) { return { ok: false, offline: true, error: (e && e.message) || 'hors ligne' }; }
  }
  async function renouveler(ctx, scope, id, nom) {                     // data.js lockRenew
    try { return await ctx.turso('lock_renew', { scope, id, name: nom || '' }); } catch (e) { return { ok: false, offline: true }; }
  }
  async function liberer(ctx, scope, id) {                             // data.js lockRelease
    try { await ctx.turso('lock_release', { scope, id }); return true; } catch (e) { return false; }
  }
  function demarrerRenouvellement(ctx, scope, id) {                     // _lockRenewStart
    for (const h of cibles(scope, id)) {
      if (h.timer) continue;
      h.touche = ctx.maintenant();
      h.timer = setInterval(async () => {
        if (tenus.get(cle(h.scope, h.id)) !== h) { clearInterval(h.timer); return; }
        if (h.fenetre && ctx.maintenant() - (h.touche || 0) > 20 * 60000) { clearInterval(h.timer); tenus.delete(cle(h.scope, h.id));
          if (ctx.avis) ctx.avis('🔓 Une fiche ouverte depuis plus de 20 minutes n’est plus réservée pour vous : un collègue peut la modifier. Rouvrez-la avant de continuer.', 'warning', 15000);
          return; }
        /* (2026-12-22, audit) LE REFUS SE LIT : un verrou passé à un collègue (poste en veille, coupure) n'est plus à nous — on
           cesse de le croire et on le dit, au lieu de laisser quelqu'un travailler sans protection. */
        const r = await renouveler(ctx, h.scope, h.id, await nomMoi(ctx));
        if (r && r.ok) h.vu = ctx.maintenant();
        if (r && r.ok === false && !r.offline && tenus.get(cle(h.scope, h.id)) === h) {
          clearInterval(h.timer); tenus.delete(cle(h.scope, h.id));
          if (ctx.avis) ctx.avis('🔒 ' + verrouNom(ctx, r.heldBy && r.heldBy.staffId, r.heldBy && r.heldBy.staffName) + ' a repris une fiche que vous aviez ouverte : rouvrez-la avant de continuer.', 'warning', 13000);
        }
      }, RENOUVELER_MS);
      if (h.timer && h.timer.unref) h.timer.unref();
    }
  }
  function arreterRenouvellement(scope, id) {                           // _lockRenewStop (sans argument : garde ceux des fenêtres)
    for (const h of cibles(scope, id)) {
      if ((scope === undefined || scope === null) && h.fenetre) continue;
      if (h.timer) { clearInterval(h.timer); h.timer = null; }
    }
  }
  function rendre(ctx, scope, id) {                                    // _lockDrop(portée, id)
    for (const h of cibles(scope, id)) {
      tenus.delete(cle(h.scope, h.id));
      try { clearInterval(h.timer); } catch (e) {}
      liberer(ctx, h.scope, h.id).catch(() => {});
    }
  }
  async function prendreVerrou(ctx, scope, id) {                        // _lockTake(scope, id, { fenetre: true })
    scope = String(scope); id = String(id);
    const deja = tenus.get(cle(scope, id));
    /* (2026-12-22) APRÈS UNE VEILLE, le verrou a pu expirer et passer à un collègue : on ne répond « à moi » que si le serveur l'a confirmé
       depuis moins de 75 s ; sinon on le redemande. */
    if (deja && ctx.maintenant() - (deja.vu || 0) > 75000) {
      const r = await acquerir(ctx, scope, id, await nomMoi(ctx));
      if (r && r.ok) deja.vu = ctx.maintenant();
      else if (!(r && r.offline)) { clearInterval(deja.timer); tenus.delete(cle(scope, id)); return { mine: false, heldBy: r && r.heldBy }; }
    }
    if (deja) { deja.fenetre = true; deja.touche = ctx.maintenant(); demarrerRenouvellement(ctx, scope, id); return { mine: true }; }
    const r = await acquerir(ctx, scope, id, await nomMoi(ctx));
    if (!r || !r.ok) {
      if (r && r.offline) return { mine: true, offline: true };
      return { mine: false, heldBy: r && r.heldBy };
    }
    tenus.set(cle(scope, id), { scope, id, timer: null, fenetre: true, vu: ctx.maintenant() });
    demarrerRenouvellement(ctx, scope, id);
    return { mine: true };
  }
  // pont.js _verrouNom : le nom court de la personne (staff_users du magasin), sinon le repli.
  const verrouNom = (ctx, staffId, repli) => {
    try {
      const l = JSON.parse(ctx.magasin.get('elg_staff_users') || '[]') || [];
      const s = (Array.isArray(l) ? l : []).find((x) => x && x.id === staffId) || null;
      if (s) return s.username || String(s.email || '').split('@')[0] || repli || 'un collègue';
    } catch (e) {}
    return repli || 'un collègue';
  };
  // pont.js verrouPrendre
  async function prendre(ctx, portee, id) {
    const s = await ctx.session();
    if (!s) return non('session');
    try {
      if (!portee || id === undefined || id === null || String(id) === '') return non('portee_requise');
      const r = await prendreVerrou(ctx, String(portee || ''), String(id || ''));
      const aMoi = !!(r && r.mine);
      let parQui = '';
      if (!aMoi && r && r.heldBy) parQui = verrouNom(ctx, r.heldBy.staffId, r.heldBy.staffName || '');
      let par = '';
      if (aMoi) {
        const s2 = await ctx.session();
        par = s2 ? (verrouNom(ctx, s2.id, [s2.firstName, s2.lastName].filter(Boolean).join(' ')) || 'vous') : 'vous';
      }
      return { ok: true, obtenu: aMoi, horsLigne: !!(r && r.offline), parQui, par };
    } catch (e) { return non('echec'); }
  }
  return { prendre, rendre, arreterRenouvellement, tenus: () => Array.from(tenus.keys()) };
}

module.exports = { creer };
