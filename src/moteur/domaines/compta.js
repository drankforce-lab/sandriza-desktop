'use strict';
/* ══ LE DOMAINE COMPTABILITÉ (étape 4) — d'après pont.js compta* ══
   ⚠ L'ARITHMÉTIQUE N'EST PAS RÉÉCRITE. compta.js (rapports, budget), grandlivre.js (le livre en partie double, les
   écritures manuelles) et vehicules.js (la part d'affaires d'un véhicule) sont REPRIS MOT POUR MOT par
   tools/moteur-porter.js ; des dépenses, la comptabilité ne lit que le stockage, les catégories et la part déductible,
   copiés tels quels par tools/depenses-generer.js. Ce fichier n'en est que l'environnement (les noms du site branchés
   sur le moteur) et les neuf portes du pont.
   ⚠ UNE instance par application, comme la page (le taux de change y est retenu une fois lu, comme Currency). */
const { non } = require('../outils');
const ECR = require('../ecritures');
const D = require('../donnees');
const P = require('./paiements').interne;

function instance(ctx) {
  const st = ctx.etat.compta || (ctx.etat.compta = { ctx });
  st.ctx = ctx;
  if (st.api) return st.api;
  const C = () => st.ctx;
  const localStorage = {
    getItem: (k) => { const v = C().magasin.get(k); return v === undefined ? null : v; },
    setItem: (k, v) => ECR.ecrireCle(C(), k, String(v)),
    removeItem: (k) => C().magasin.del(k),
  };
  let derniere = '';
  const TursoDB = {
    setLocalOnly: (k, v) => { C().magasin.set(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; },
    setConfig: (key, value) => ECR.fiable(C(), 'set_config', { key, value }, 'configuration : ' + key),
    // data.js configListUpsert / configListRemove : l'écriture fiable, et le refus en mots (lastListError)
    configListUpsert: async (key, item, position) => {
      try { await ECR.fiable(C(), 'config_list_upsert', { key, item, position: position || 'append' }, 'liste : ' + key); derniere = ''; return true; }
      catch (e) { derniere = (ECR.refusLisible(e) || String((e && e.message) || e || 'inconnu')).slice(0, 300); return false; }
    },
    configListRemove: async (key, id, extra) => {
      try { await ECR.fiable(C(), 'config_list_remove', Object.assign({ key, id }, extra || {}), 'liste : ' + key); derniere = ''; return true; }
      catch (e) { derniere = String((e && e.message) || e || 'inconnu').slice(0, 200); return false; }
    },
    lastListError: () => derniere,
    // data.js : des appels BRUTS (le refus remonte avec son corps et son statut)
    budgetEcrire: (annee, postes, avant) => C().turso('budget_ecrire', { annee, postes, avant }),
    comptaClotures: () => C().turso('compta_cloturer', { lire: true }),
    comptaCloturer: (exercice, date, retirer) => C().turso('compta_cloturer', { exercice: String(exercice), date, retirer: !!retirer }),
  };
  // data.js getOrders / getRefunds / getProducts
  const DB = {
    getOrders: () => D.liste(C().magasin, 'elg_orders'),
    getRefunds: () => D.liste(C().magasin, 'elg_refunds'),
    getProducts: () => D.produits(C().magasin),
  };
  // payments.js getSquareSummary : le cache de l'année (masqués retirés, une heure), ses frais
  const _fee = (p) => (p.processing_fee || []).reduce((s, f) => s + Math.abs((f.amount_money && f.amount_money.amount) || 0), 0);
  const Payments = {
    getSquareSummary: (yr) => {
      const cached = P.paiementsEnCache(C(), yr);
      if (!cached || !cached.length) return null;
      const gross = cached.reduce((s, p) => s + ((p.total_money && p.total_money.amount) || 0), 0) / 100;
      const fees = cached.reduce((s, p) => s + _fee(p), 0) / 100;
      return { gross, fees, net: gross - fees, count: cached.length };
    },
  };
  // staff.js can : les droits ne servent qu'aux écritures du registre des véhicules, hors de ce domaine
  const Staff = { can: () => false };
  // L'heure et le hasard du MOTEUR (figés au banc des deux côtés) sous les noms du site.
  const DateVraie = global.Date;
  function DateMoteur(...a) {
    if (!(this instanceof DateMoteur)) return new DateVraie(C().maintenant()).toString();
    return a.length ? new DateVraie(...a) : new DateVraie(C().maintenant());
  }
  DateMoteur.prototype = DateVraie.prototype;
  DateMoteur.now = () => C().maintenant(); DateMoteur.UTC = DateVraie.UTC; DateMoteur.parse = DateVraie.parse;
  const MathMoteur = Object.create(global.Math); MathMoteur.random = () => C().aleatoire();
  const commun = { localStorage, TursoDB, DB, Payments, Staff, Date: DateMoteur, Math: MathMoteur };
  // Les dépenses lisent la part d'un véhicule, et le registre des véhicules lit les dépenses : un relais casse la boucle.
  const api = {};
  api.Expenses = require('../depenses-coeur')({ localStorage, Vehicules: { partDepense: (e) => api.Vehicules.partDepense(e) } });
  api.Vehicules = require('../vehicules')(Object.assign({ Expenses: api.Expenses }, commun));
  api.Compta = require('../compta')(Object.assign({ Expenses: api.Expenses }, commun));
  api.GrandLivre = require('../grandlivre')(Object.assign({ Compta: api.Compta, Expenses: api.Expenses }, commun));
  // currency.js getRate : le taux retenu une fois lu (la page le garde en mémoire)
  api.taux = () => {
    if (st.taux) return st.taux;
    try { const c = JSON.parse(C().magasin.get('elg_currency_rate') || '{}'); if (c.rate && c.rate > 0) { st.taux = parseFloat(c.rate); return st.taux; } } catch (e) {}
    return null;
  };
  st.api = api;
  return api;
}

// pont.js _clotureMotif
const motifCloture = (e) => {
  const c = String((e && e.data && e.data.error) || (e && e.message) || '');
  if (c === 'superadmin_required') return 'superadmin_requis';
  if (c === 'role_perime') return 'role_perime';
  if (c === 'forbidden') return 'droit';
  if (c === 'date' || c === 'exercice') return 'date_cloture';
  return 'echec';
};
const echec = (e) => ({ ok: false, motif: 'echec', detail: String((e && e.message) || e) });

module.exports = {
  // Les coûts d'IA du mois (estimations d'après les jetons, $ US) et le taux du jour pour l'équivalent en $ CA.
  'compta:coutsIa': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('compta'))) return non('droit');
    try {
      let r = null;
      try { const x = await ctx.post('ia-texte-proxy.php?action=mois', {}); r = x.illisible ? null : x.json; } catch (e) { r = null; }
      if (!r || !r.ok) return non('indisponible');
      // currency.js getRate : le taux que la PAGE tient (elle le rafraîchit au démarrage) ; à défaut, celui du stockage
      let taux = 1.36;
      try { const p = ctx.effets && ctx.effets.tauxChange ? await ctx.effets.tauxChange() : null; taux = (p > 0 ? p : instance(ctx).taux()) || 1.36; } catch (e) {}
      return { ok: true, lignes: r.lignes || [], budget: r.budget || null, taux };
    } catch (e) { return non('echec'); }
  },
  'compta:donnees': async (ctx, demande) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('compta'))) return non('droit');
    try {
      const A = instance(ctx);
      const r = A.Compta.rapportCoeur(demande || {});
      r.anneesDisponibles = A.Compta.anneesDisponibles();
      r.peutEcrire = !!(await ctx.droit('compta:edit'));
      return r;
    } catch (e) { return echec(e); }
  },
  'compta:budgetEcrire': async (ctx, annee, postes, avant) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('compta:edit'))) return non('droit');
    const an = parseInt(annee, 10);
    if (!(an >= 2000 && an <= 2100)) return { ok: false, motif: 'annee' };
    if (!postes || typeof postes !== 'object') return { ok: false, motif: 'saisie' };
    try { return await instance(ctx).Compta.budgetEcrire(an, postes, avant); } catch (e) { return echec(e); }
  },
  // La clôture : le SUPER-ADMINISTRATEUR est vérifié au serveur ; `superadmin` ne sert qu'à montrer le bouton.
  'compta:cloturesDonnees': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('compta'))) return non('droit');
    try {
      const r = await ctx.turso('compta_cloturer', { lire: true });
      return { ok: true, clotures: (r && r.clotures) || {}, superadmin: !!(r && r.superadmin) };
    } catch (e) { return { ok: false, motif: motifCloture(e), detail: String((e && e.message) || e) }; }
  },
  'compta:cloturer': async (ctx, exercice, date, retirer) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('compta'))) return non('droit');
    const an = parseInt(exercice, 10);
    if (!(an >= 2000 && an <= 2100)) return { ok: false, motif: 'annee' };
    const d = String(date || '');
    if (!retirer && !/^\d{4}-\d{2}-\d{2}$/.test(d)) return { ok: false, motif: 'date_cloture' };
    try {
      const r = await ctx.turso('compta_cloturer', { exercice: String(an), date: d, retirer: !!retirer });
      return { ok: true, clotures: (r && r.clotures) || {} };
    } catch (e) { return { ok: false, motif: motifCloture(e), detail: String((e && e.message) || e) }; }
  },
  'compta:livreDonnees': async (ctx, demande) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('compta'))) return non('droit');
    try {
      const A = instance(ctx);
      const r = A.GrandLivre.livreCoeur(demande || {});
      r.anneesDisponibles = A.GrandLivre.anneesDisponibles();
      r.peutEcrire = !!(await ctx.droit('compta:edit'));
      return r;
    } catch (e) { return echec(e); }
  },
  // Une écriture manuelle : AU SERVEUR d'abord ; on marque qui l'a posée ; le motif de refus remonte tel quel.
  'compta:ecritureAjouter': async (ctx, ecriture) => {
    const s = await ctx.session();
    if (!s) return non('session');
    if (!(await ctx.droit('compta:edit'))) return non('droit');
    if (!ecriture || typeof ecriture !== 'object') return { ok: false, motif: 'saisie' };
    try { return await instance(ctx).GrandLivre.manuelleAjouter(Object.assign({}, ecriture, { par: (s && (s.email || s.id)) || '' })); }
    catch (e) { return echec(e); }
  },
  'compta:ecritureSupprimer': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('compta:edit'))) return non('droit');
    if (!id) return { ok: false, motif: 'saisie' };
    try { return await instance(ctx).GrandLivre.manuelleSupprimer(String(id)); } catch (e) { return echec(e); }
  },
  // PATRON « FENÊTRE PILOTE » : l'imprimé (journal, grand livre, balance, bilan) est composé et ouvert par la page.
  'compta:livreDocument': async (ctx, type, annee) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('compta'))) return non('droit');
    if (!ctx.effets || !ctx.effets.livreDocument) return non('indisponible');
    return (await ctx.effets.livreDocument(String(type || ''), annee)) || non('indisponible');
  },
};
