'use strict';
/* ══ LE DOMAINE CARTES-CADEAUX (étape 4) — RÉÉCRIT d'après pont.js cartesCadeaux* et promo.js (_gcDonnees, _gcDetail,
   _gcCreerCoeur, _gcActiverCoeur, _gcSupprimerCoeur, _gcRecompenseCoeur) ══
   ⚠ DE L'ARGENT CLIENT. La carte NAÎT AU SERVEUR (gc_create : code, solde, identifiant y sont fabriqués) ; l'activation
   et la suppression attendent son verdict — l'écran ne dit « créée » ou « supprimée » que de ce qui l'est. La liste
   attend la relecture (des soldes périmés, sur de l'argent, c'est inacceptable). */
const { non } = require('../outils');
const SD = require('../site-data');
const ECR = require('../ecritures');

const CLE = 'elg_giftcards', RECOMP = 'elg_gc_reward_cfg';
const cartes = (mg) => { try { const v = JSON.parse(mg.get(CLE)); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const poser = (ctx, l) => ctx.magasin.set(CLE, JSON.stringify(l));   // setLocalOnly : le serveur tient la liste entrée par entrée
const marque = (mg) => mg.get('elg_brand_name') || 'SANDRIZA';
const recompense = (mg) => { try { return Object.assign({ enabled: false, type: 'percent', value: 10, expiryDays: 30 }, JSON.parse(mg.get(RECOMP)) || {}); } catch (e) { return { enabled: false, type: 'percent', value: 10, expiryDays: 30 }; } };
const jour = (d) => new Date(d).toLocaleDateString('fr-CA');
const LIB = { active: 'Active', used: 'Utilisée', expired: 'Expirée', pending: 'Activation requise' };
async function donnees(ctx) {
  const tout = cartes(ctx.magasin).sort((a, b) => new Date(b.purchasedAt) - new Date(a.purchasedAt));
  const actives = tout.filter((g) => g.status === 'active');
  return {
    peutModifier: !!(await ctx.droit('giftcards:edit')), peutSupprimer: !!(await ctx.droit('giftcards:delete')), recompense: recompense(ctx.magasin),
    tuiles: { actives: actives.length, total: tout.length, enCirculation: actives.reduce((s, g) => s + g.currentBalance, 0),
      emis: tout.reduce((s, g) => s + g.initialBalance, 0), utilisees: tout.filter((g) => g.status === 'used').length },
    cartes: tout.map((g) => ({ id: g.id, code: g.code, destinataire: g.recipientName || '', courriel: g.recipientEmail || '', initial: g.initialBalance, solde: g.currentBalance,
      expediteur: g.senderName || '', date: jour(g.purchasedAt), statut: g.status, statutLibelle: LIB[g.status] || g.status, courrielEnvoye: !!g.emailSent })),
  };
}

module.exports = {
  /* La page seule ({ page, parPage, q, statut }) ; les tuiles restent calculées sur TOUTES les cartes. */
  'cartescadeaux:liste': async (ctx, f) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('giftcards'))) return non('droit');
    try { if (ctx.effets && ctx.effets.relireListe) { const frais = await ctx.effets.relireListe('giftcards'); if (typeof frais === 'string') ctx.magasin.set(CLE, frais); } } catch (e) {}
    let d = null; try { d = await donnees(ctx); } catch (e) { d = null; }
    if (!d) return non('echec');
    if (!SD.pageDemandee(f)) return Object.assign({ ok: true }, d);
    const toutes = d.cartes || [], comptes = { '': toutes.length };
    toutes.forEach((g) => { comptes[g.statut] = (comptes[g.statut] || 0) + 1; });
    const st = String(f.statut || '');
    const vue = toutes.filter((g) => (!st || g.statut === st) && SD.qTient(f.q, g.code, g.destinataire, g.courriel, g.expediteur));
    const pg = SD.couper(vue, f, 50);
    return Object.assign({ ok: true, peutModifier: d.peutModifier, peutSupprimer: d.peutSupprimer, recompense: d.recompense, tuiles: d.tuiles, comptes }, pg, { cartes: pg.lignes });
  },
  // Le détail : l'historique transaction par transaction — « où est passé le solde ? ».
  'cartescadeaux:lire': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('giftcards'))) return non('droit');
    const gc = cartes(ctx.magasin).find((g) => g.id === String(id || ''));
    if (!gc) return non('introuvable');
    return { ok: true, carte: { id: gc.id, code: gc.code, destinataire: gc.recipientName || '', courriel: gc.recipientEmail || '', expediteur: gc.senderName || '',
      courrielExpediteur: gc.senderEmail || '', message: gc.personalMessage || '', note: gc.note || '', initial: gc.initialBalance, solde: gc.currentBalance, statut: gc.status,
      date: jour(gc.purchasedAt),
      transactions: (gc.transactions || []).map((x) => ({
        // le serveur écrit `at` ; les anciennes entrées portent `date` ; sans date : vide, jamais « Invalid Date »
        date: (() => { const t = new Date(x.at || x.date || x.createdAt || ''); return isNaN(t.getTime()) ? '' : t.toLocaleDateString('fr-CA'); })(),
        commande: x.orderNumber || x.orderId || '', montant: x.amount, soldeApres: x.balanceAfter })) } };
  },
  'cartescadeaux:creer': async (ctx, saisie) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('giftcards'))) return non('droit');
    let r;
    try {
      if (!(await ctx.droit('giftcards:edit'))) r = { ok: false, motif: 'droit' };
      else {
        const s = saisie || {}, amt = parseFloat(s.montant);
        const dest = String(s.destinataire || '').trim(), mail = String(s.courriel || '').trim();
        if (!amt || amt < 1) r = { ok: false, motif: 'montant' };
        else if (!dest || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) r = { ok: false, motif: 'destinataire' };
        else {
          let rep = null;
          try {
            rep = await ctx.turso('gc_create', { amount: Math.round(amt * 100) / 100, recipientName: dest, recipientEmail: mail, senderName: String(s.expediteur || '').trim() || marque(ctx.magasin),
              note: String(s.note || '').trim(), statut: s.statut === 'pending' ? 'pending' : 'active', deliveryMode: 'admin', theme: String(s.theme || 'noir') });
          } catch (e) { rep = { __erreur: (e && e.message) || '' }; }
          if (rep && rep.__erreur !== undefined) r = { ok: false, motif: 'nuage', detail: rep.__erreur };
          else if (!rep || !rep.ok || !rep.card) r = { ok: false, motif: 'nuage', detail: (rep && rep.error) || '' };
          else { poser(ctx, [...cartes(ctx.magasin).filter((g) => g.id !== rep.card.id), rep.card]); r = { ok: true, code: rep.card.code, id: rep.card.id }; }
        }
      }
    } catch (e) { r = null; }
    if (r && r.motif === 'nuage') return { ok: false, motif: 'echec', detail: 'le serveur n’a pas confirmé la carte — rien n’a été émis' };
    return r || non('echec');
  },
  // L'activation de force (l'acheteur n'a jamais reçu son courriel) : le verdict du serveur, sinon la carte reste en attente.
  'cartescadeaux:activer': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('giftcards'))) return non('droit');
    if (!(await ctx.droit('giftcards:edit'))) return { ok: false, motif: 'droit' };
    const l = cartes(ctx.magasin), i = l.findIndex((g) => g.id === String(id || ''));
    if (i < 0) return { ok: false, motif: 'introuvable' };
    const avant = Object.assign({}, l[i]);
    l[i].status = 'active'; l[i].activationToken = null;
    poser(ctx, l);
    let ok = false;
    try { await ECR.fiable(ctx, 'config_list_upsert', { key: 'giftcards', item: l[i], position: 'append' }, 'liste : giftcards'); ok = true; } catch (e) { ok = false; }
    if (!ok) { l[i] = avant; poser(ctx, l); return { ok: false, motif: 'echec', detail: 'le serveur n’a pas activé la carte' }; }
    return { ok: true, code: l[i].code };
  },
  // SUPPRIMER : droit DÉDIÉ ; le serveur D'ABORD (une carte encore dépensable ne disparaît pas de l'écran seulement).
  'cartescadeaux:supprimer': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('giftcards:delete'))) return non('droit');
    const gc = cartes(ctx.magasin).find((g) => g.id === String(id || ''));
    if (!gc) return { ok: false, motif: 'introuvable' };
    let ok = false;
    try { await ECR.fiable(ctx, 'config_list_remove', { key: 'giftcards', id: gc.id }, 'liste : giftcards'); ok = true; } catch (e) { ok = false; }
    if (!ok) return { ok: false, motif: 'echec' };
    poser(ctx, cartes(ctx.magasin).filter((g) => g.id !== gc.id));
    return { ok: true, code: gc.code, solde: gc.currentBalance };
  },
  // La récompense de l'acheteur : bornée COMME AU SERVEUR (90 % au plus, 1000 $ au plus) — sinon elle ne partirait jamais.
  'cartescadeaux:recompense': async (ctx, cfgIn) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('giftcards'))) return non('droit');
    try {
      if (!(await ctx.droit('giftcards:edit'))) return { ok: false, motif: 'droit' };
      const c = cfgIn || {}, type = c.type === 'fixed' ? 'fixed' : 'percent';
      let value = parseFloat(c.value) || 10;
      if (type === 'percent' && value > 90) return { ok: false, motif: 'pct_max' };
      if (value > 1000) return { ok: false, motif: 'valeur_max' };
      if (type === 'fixed') value = Math.round(value * 100) / 100;
      ECR.ecrireCle(ctx, RECOMP, JSON.stringify({ enabled: !!c.enabled, type, value, expiryDays: parseInt(c.expiryDays, 10) || 30 }));
      return { ok: true };
    } catch (e) { return non('echec'); }
  },
};
