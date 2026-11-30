'use strict';
/* ══ LE DOMAINE PAIEMENTS (étape 4) — RÉÉCRIT d'après pont.js paiements* et payments.js (_paiementsDonnees,
   _reconciliationDonnees, _paiementsChargerCoeur, _paiementsMasquerCoeur, _paiementsReafficherCoeur,
   _comptePaiementDonnees) ══
   LIRE et CHARGER sont deux gestes : lire sert le cache (instantané) ; charger va chez Square par le relais
   (square-proxy.php reprend LA clé au serveur — la page n'en a que la trace). Masquer est réservé au BAC À SABLE :
   masquer un encaissement réel fausserait le revenu, donc la conciliation, donc les chiffres du comptable.
   Le compte de paiement : un SEUL fil (comptepaiement.js, copié tel quel du site) — ventes, frais, remboursements,
   dépôts (saisis à la main dans la conciliation bancaire). */
const { non } = require('../outils');
const creerCP = require('../comptepaiement');
const ComptePaiement = creerCP({});
const ECR = require('../ecritures');

const liste = (mg, k) => { try { const v = JSON.parse(mg.get(k)); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('fr-CA') : '—';
const lire = (mg, k) => mg.get(k) || '';
const cleNette = (v) => String(v || '').replace(/[\s ​-‍⁠﻿]/g, '').replace(/[‘’“”"']/g, '');
const cfg = (mg) => { const token = cleNette(lire(mg, 'elg_sq_token')); return { token, appId: lire(mg, 'elg_sq_app_id'), locId: lire(mg, 'elg_sq_loc_id'), mode: lire(mg, 'elg_sq_mode') || 'sandbox', connected: !!token }; };
const CLE_P = (an) => 'elg_sq_pmts_' + an, CLE_R = (an) => 'elg_sq_rfnds_' + an;
const ensemble = (mg, k) => { try { return new Set(JSON.parse(mg.get(k) || '[]')); } catch (e) { return new Set(); } };
// La mémoire de la page (_memCache) : ce qui n'a pas tenu dans le stockage reste lisible le temps de la séance.
const memoire = (ctx) => ctx.etat.__sqMem || (ctx.etat.__sqMem = {});
function enCache(ctx, cle, masques) {
  try {
    const raw = ctx.magasin.get(cle);
    const lu = raw ? JSON.parse(raw) : (memoire(ctx)[cle] || null);
    if (!lu) return null;
    if (ctx.maintenant() - lu.ts > 3600000) return null;
    const h = ensemble(ctx.magasin, masques);
    return h.size ? lu.data.filter((x) => !h.has(x.id)) : lu.data;
  } catch (e) { return null; }
}
const paiementsEnCache = (ctx, an) => enCache(ctx, CLE_P(an), 'elg_sq_hidden_pmts');
const rembEnCache = (ctx, an) => enCache(ctx, CLE_R(an), 'elg_sq_hidden_rfnds');
function ecrireCache(ctx, cle, data) {
  memoire(ctx)[cle] = { data, ts: ctx.maintenant() };
  try { ctx.magasin.set(cle, JSON.stringify({ data, ts: ctx.maintenant() })); return true; } catch (e) { return false; }
}
const brutCache = (ctx, cle) => { try { const raw = ctx.magasin.get(cle); if (raw) return JSON.parse(raw).data || []; } catch (e) {} return (memoire(ctx)[cle] && memoire(ctx)[cle].data) || []; };
const frais = (p) => (p.processing_fee || []).reduce((s, f) => s + Math.abs((f.amount_money && f.amount_money.amount) || 0), 0);
const anCourant = (ctx) => new Date(ctx.maintenant()).getFullYear();

// ── Square, par le relais (square-proxy.php reprend la clé au serveur) ──
async function apiSquare(ctx, endpoint) {
  const c = cfg(ctx.magasin);
  // la TRACE de la clé (« ●●●●1234 ») ne voyage pas : le relais lit la vraie au serveur (corrigé au site le 2026-11-30)
  const jeton = String(c.token || '').indexOf('●●●●') === 0 ? '' : c.token;
  const entetes = { 'X-Square-Token': jeton ? 'Bearer ' + jeton : '', 'X-Elg-Session': (await ctx.jeton()) || '', 'X-Square-Mode': c.mode, 'Square-Version': '2024-06-04', Accept: 'application/json' };
  if (/[^ -~]/.test(jeton || '') || /[^ -~]/.test(String(c.mode || ''))) {
    throw new Error('La clé Square enregistrée contient un caractère invalide (« ' + ((String(c.token).match(/[^ -~]/) || [''])[0]) + ' »). Recollez-la dans Configuration › Paiement.');
  }
  Object.keys(entetes).forEach((k) => { entetes[k] = String(entetes[k]).replace(/[^ -~]/g, ''); });
  let r;
  try { r = await ctx.brut('/square-proxy.php?p=' + encodeURIComponent(endpoint), { headers: entetes }); }
  catch (e) { throw new Error('Erreur réseau : ' + e.message); }
  let data = {}; try { data = JSON.parse(r.texte); } catch (e) { data = {}; }
  if (!r.ok) {
    const er = (data.errors && data.errors[0]) || {};
    throw new Error(er.detail || er.code || ('Erreur HTTP ' + r.status));
  }
  return data;
}
// Une PÉRIODE : l'année, ou UN MOIS (la fenêtre lit mois par mois, chaque appel reste court).
const periode = (an, mois) => {
  const m = parseInt(mois, 10);
  if (!(m >= 1 && m <= 12)) return { debut: an + '-01-01T00:00:00.000Z', fin: an + '-12-31T23:59:59.999Z', mois: 0 };
  return { debut: new Date(Date.UTC(an, m - 1, 1)).toISOString(), fin: new Date(Date.UTC(an, m, 1) - 1).toISOString(), mois: m };
};
async function relire(ctx, quoi, an, mois, limite, garder) {
  const c = cfg(ctx.magasin), p = periode(an, mois);
  let tout = [], curseur = null;
  do {
    const q = new URLSearchParams(Object.assign({ begin_time: p.debut, end_time: p.fin, limit: limite }, c.locId ? { location_id: c.locId } : {}, curseur ? { cursor: curseur } : {}));
    const data = await apiSquare(ctx, '/v2/' + quoi + '?' + q);
    tout = tout.concat((data[quoi] || []).filter(garder));
    curseur = data.cursor || null;
  } while (curseur);
  return tout;
}

// ── le cœur : ce que l'écran lit ──
const CATS = { credit: 'Carte de crédit', debit: 'Débit', googlepay: 'Google Pay', applepay: 'Apple Pay', afterpay: 'Afterpay', comptant: 'Comptant', terminal: 'Terminal', autre: 'Autre' };
async function donnees(ctx, annee) {
  const mg = ctx.magasin, an = +annee || anCourant(ctx), c = cfg(mg);
  const cache = paiementsEnCache(ctx, an), remb = rembEnCache(ctx, an) || [];
  const commandes = liste(mg, 'elg_orders');
  const annees = (() => { const ys = new Set(commandes.map((o) => new Date(o.createdAt).getFullYear())); ys.add(anCourant(ctx)); ys.add(an); return [...ys].sort((a, b) => b - a); })();
  const base = { annee: an, annees, connecte: c.connected, mode: c.mode, bacASable: (mg.get('elg_sq_mode') || 'sandbox') !== 'production',
    peutModifier: !!(await ctx.droit('payments:edit')), masquees: ensemble(mg, 'elg_sq_hidden_pmts').size + ensemble(mg, 'elg_sq_hidden_rfnds').size, charge: !!cache };
  if (!c.connected || !cache) return Object.assign({}, base, { tuiles: null, paiements: [], remboursements: [], reconciliation: null });
  // La catégorie : la COMMANDE qui porte le paiement sait Google Pay / Apple Pay ; sinon ce que dit Square.
  const parPaiement = new Map(); commandes.forEach((o) => { if (o && o.squarePaymentId) parPaiement.set(String(o.squarePaymentId), o); });
  const categorie = (p) => {
    const o = parPaiement.get(String(p.id || '')), mp = String((o && o.paymentMethod) || '').toLowerCase();
    if (mp === 'googlepay' || mp === 'applepay' || mp === 'afterpay') return mp;
    const st = String(p.source_type || '').toUpperCase(), cd = p.card_details || {}, carte = cd.card || {};
    if (st === 'BUY_NOW_PAY_LATER') return 'afterpay';
    if (st === 'CASH') return 'comptant';
    if (st === 'WALLET' || st === 'EXTERNAL' || st === 'BANK_ACCOUNT' || st === 'SQUARE_ACCOUNT') return 'autre';
    const pf = String((cd.wallet_details && cd.wallet_details.brand) || carte.digital_wallet || '').toUpperCase();
    if (/GOOGLE/.test(pf)) return 'googlepay';
    if (/APPLE/.test(pf)) return 'applepay';
    if (String(carte.card_type || '').toUpperCase() === 'DEBIT' || /INTERAC/i.test(String(carte.card_brand || ''))) return 'debit';
    if (mp === 'terminal' || /EMV|SWIPED|CONTACTLESS/.test(String(cd.entry_method || '').toUpperCase())) return 'terminal';
    return 'credit';
  };
  const marque = (b) => ({ VISA: 'Visa', MASTERCARD: 'Mastercard', AMERICAN_EXPRESS: 'Amex', DISCOVER: 'Discover', INTERAC: 'Interac', JCB: 'JCB', UNIONPAY: 'UnionPay' }[String(b || '').toUpperCase()] || (b ? String(b) : ''));
  const detail = (p) => { const k = (p.card_details || {}).card || {}; return [marque(k.card_brand), k.last_4 ? '···' + k.last_4 : ''].filter(Boolean).join(' '); };
  const catDe = new Map(cache.map((p) => [String(p.id || ''), categorie(p)]));
  const mt = (x) => ((x && x.amount) || 0);
  const totBrut = cache.reduce((s, p) => s + mt(p.total_money), 0) / 100;
  const totFrais = cache.reduce((s, p) => s + frais(p), 0) / 100;
  const totRemb = remb.reduce((s, r) => s + mt(r.amount_money), 0) / 100;
  const retenus = liste(mg, 'elg_refunds').filter((r) => r.retainFees && r.sqFee > 0 && new Date(r.createdAt || r.date || 0).getFullYear() === an).reduce((s, r) => s + (r.sqFee || 0), 0);
  const fraisNets = Math.max(0, totFrais - retenus);
  return Object.assign({}, base, {
    tuiles: { nb: cache.length, brut: totBrut, frais: totFrais, fraisRecuperes: retenus, fraisNets, rembourse: totRemb, nbRemboursements: remb.length, net: totBrut - fraisNets - totRemb },
    paiements: [...cache].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).map((p) => {
      const k = (p.card_details || {}).card || {}, cat = catDe.get(String(p.id || '')) || 'autre';
      return { ref: String(p.id || '').slice(-12), date: fmtDate(p.created_at), moyen: (k.card_brand || p.source_type || '—') + (k.last_4 ? ' ···' + k.last_4 : ''),
        cat, catLib: CATS[cat], detail: detail(p), brut: mt(p.total_money) / 100, frais: frais(p) / 100, net: (mt(p.total_money) - frais(p)) / 100 };
    }),
    remboursements: [...remb].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).map((r) => {
      const cat = catDe.get(String(r.payment_id || '')) || 'autre';
      return { ref: String(r.id || '').slice(-12), paiement: String(r.payment_id || '').slice(-12), date: fmtDate(r.created_at), motif: r.reason || '', enAttente: r.status === 'PENDING',
        cat, catLib: CATS[cat], montant: (r.amount_money || {}).amount / 100 || 0 };
    }),
    reconciliation: conciliation(ctx, an, cache, remb), categories: CATS,
  });
}
// La comparaison site ↔ Square : la MÊME arithmétique que l'onglet web ; « équilibré » à moins d'un dollar.
function conciliation(ctx, an, cache, rembSq) {
  const mg = ctx.magasin;
  const cmds = liste(mg, 'elg_orders').filter((o) => new Date(o.createdAt).getFullYear() === an && o.status !== 'cancelled');
  const mt = (x) => ((x && x.amount) || 0);
  const sqBrut = cache.reduce((s, p) => s + mt(p.total_money), 0) / 100, sqFrais = cache.reduce((s, p) => s + frais(p), 0) / 100;
  const sqRemb = rembSq.reduce((s, r) => s + mt(r.amount_money), 0) / 100, sqNet = sqBrut - sqFrais - sqRemb;
  const brut = cmds.reduce((s, o) => s + (o.total || 0), 0);
  const parCmd = new Map(); liste(mg, 'elg_refunds').forEach((r) => { if (!r) return; const l = parCmd.get(r.orderId); if (l) l.push(r); else parCmd.set(r.orderId, [r]); });
  const tous = []; cmds.forEach((o) => { const l = parCmd.get(o.id); if (l) for (const r of l) tous.push(r); });
  const articles = tous.filter((r) => r.type !== 'fees_refund'), fraisR = tous.filter((r) => r.type === 'fees_refund');
  const remb = parseFloat(articles.reduce((s, r) => s + (r.type === 'original' ? (r.netTotal || r.total || 0) : (r.total || 0)), 0).toFixed(2));
  const ret = parseFloat(articles.filter((r) => r.retainFees && r.sqFee > 0).reduce((s, r) => s + r.sqFee, 0).toFixed(2));
  const recup = parseFloat(fraisR.reduce((s, r) => s + r.total, 0).toFixed(2));
  const net = parseFloat((brut - remb - ret - recup).toFixed(2)), ecart = sqNet - net;
  return { marque: mg.get('elg_brand_name') || 'SANDRIZA', nbCommandes: cmds.length, nbSquare: cache.length, nbRemboursementsSquare: rembSq.length,
    site: { brut, rembourse: remb, fraisRetenus: ret, fraisRembourses: recup, net }, square: { brut: sqBrut, rembourse: sqRemb, frais: sqFrais, net: sqNet },
    ecart, equilibre: Math.abs(ecart) < 1 };
}
const bacASable = (mg) => (mg.get('elg_sq_mode') || 'sandbox') !== 'production';

module.exports = {
  'paiements:lire': async (ctx, annee) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('payments'))) return non('droit');
    let d = null; try { d = await donnees(ctx, annee); } catch (e) { d = null; }
    if (!d) return non('echec');
    return Object.assign({ ok: true }, d);
  },
  // Le COMPTE DE PAIEMENT : lecture seule. Sans transactions Square en cache, le fil est reconstitué d'après les
  // commandes payées par Square et les remboursements — frais ESTIMÉS (2,9 % + 0,30 $), et la fenêtre le dit.
  'paiements:compte': async (ctx, annee) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('payments'))) return non('droit');
    let d;
    try {
      const base = await donnees(ctx, annee), an = base.annee, mg = ctx.magasin;
      const fraisRetenus = liste(mg, 'elg_refunds').filter((r) => r.retainFees && r.sqFee > 0 && new Date(r.createdAt || r.date || 0).getFullYear() === an)
        .map((r) => ({ ref: String(r.refundNumber || r.id || '').slice(-12), date: fmtDate(r.createdAt || r.date), montant: r.sqFee || 0 }));
      // les VERSEMENTS de la conciliation bancaire (bankrec.js _versementsDeLAnnee) : positifs, une seule fois chacun
      const depots = [], vus = new Set();
      (() => { try { return JSON.parse(mg.get('elg_bankrec_' + an) || '[]'); } catch (e) { return []; } })().forEach((rec) => (rec.squarePayouts || []).forEach((p) => {
        const m = parseFloat(p.amount || p.montant || 0) || 0;
        if (m <= 0) return;
        const cle = p.source === 'square_cache' ? 'sq:' + String(p.periodFrom || '').slice(0, 7) : 'id:' + String(p.id || '');
        if (vus.has(cle)) return; vus.add(cle);
        depots.push({ ref: String(p.id || '').slice(-8), date: p.arrivalDate || '', montant: m, statut: p.status || '', conciliation: rec.label || rec.id || '' });
      }));
      let paiements = base.paiements || [], remboursements = base.remboursements || [], estime = false;
      if (!paiements.length) {
        const cmds = liste(mg, 'elg_orders').filter((o) => o && o.status !== 'cancelled' && o.squarePaymentId && new Date(o.createdAt || 0).getFullYear() === an);
        paiements = cmds.map((o) => { const brut = Number(o.total) || 0; return { ref: String(o.orderNumber || o.id || '').slice(-14), date: fmtDate(o.createdAt), moyen: 'Square', brut, frais: Math.round((brut * 0.029 + 0.30) * 100) / 100 }; });
        remboursements = liste(mg, 'elg_refunds').filter((r) => r && new Date(r.createdAt || r.date || 0).getFullYear() === an)
          .map((r) => ({ ref: String(r.refundNumber || r.id || '').slice(-12), date: fmtDate(r.createdAt || r.date), montant: r.type === 'original' ? (r.netTotal || r.total || 0) : (r.total || 0) }));
        estime = paiements.length > 0;
      }
      const src = { soldeOuverture: 0, paiements, remboursements, fraisRetenus, depots };
      const lignes = ComptePaiement.fil(src), res = ComptePaiement.resume(lignes, src);
      d = { ok: true, annee: an, annees: base.annees, connecte: base.connecte, charge: base.charge, mode: base.mode, bacASable: base.bacASable, estime,
        controle: ComptePaiement.controle(lignes, res), mouvements: lignes, resume: res, mois: ComptePaiement.parMois(lignes), natures: ComptePaiement.NATURES,
        nbDepots: depots.length, peutModifier: false };
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
    return d;
  },
  // Aller chercher chez Square — l'année, ou UN mois fusionné dans le cache de l'année (partant du cache BRUT).
  'paiements:charger': async (ctx, annee, mois) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('payments'))) return non('droit');
    try {
      const an = +annee || anCourant(ctx);
      if (!cfg(ctx.magasin).connected) return { ok: false, motif: 'non_configure' };
      try {
        const per = periode(an, mois);
        const [paiements, remb] = await Promise.all([
          relire(ctx, 'payments', an, per.mois, '200', (p) => p.status === 'COMPLETED'),
          relire(ctx, 'refunds', an, per.mois, '100', (r) => r.status === 'COMPLETED' || r.status === 'PENDING')]);
        let toutP = paiements || [], toutR = remb || [];
        if (per.mois) {
          const t0 = Date.parse(per.debut), t1 = Date.parse(per.fin);
          const hors = (x) => { const t = Date.parse(x && x.created_at); return !(t >= t0 && t <= t1); };
          toutP = brutCache(ctx, CLE_P(an)).filter(hors).concat(toutP);
          toutR = brutCache(ctx, CLE_R(an)).filter(hors).concat(toutR);
        }
        const okP = ecrireCache(ctx, CLE_P(an), toutP), okR = ecrireCache(ctx, CLE_R(an), toutR);
        const r = { ok: true, nb: (paiements || []).length, nbRemboursements: (remb || []).length, mois: per.mois, totalAnnee: toutP.length };
        if (!okP || !okR) { r.quota = true; r.motif = 'quota'; }
        return r;
      } catch (e) { return { ok: false, motif: 'square', detail: (e && e.message) || String(e) }; }
    } catch (e) { return non('echec'); }
  },
  'paiements:masquer': async (ctx, annee) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('payments'))) return non('droit');
    const mg = ctx.magasin, an = +annee || anCourant(ctx);
    if (!bacASable(mg)) return { ok: false, motif: 'production' };
    if (!(await ctx.droit('payments:edit'))) return { ok: false, motif: 'droit' };
    const rawP = mg.get(CLE_P(an)), rawR = mg.get(CLE_R(an));
    if (!rawP && !rawR) return { ok: false, motif: 'rien_en_cache' };
    let P = [], R = [];
    try { P = JSON.parse(rawP).data || []; } catch (e) {}
    try { R = JSON.parse(rawR).data || []; } catch (e) {}
    const h = ensemble(mg, 'elg_sq_hidden_pmts'); P.forEach((p) => h.add(p.id)); ECR.ecrireCle(ctx, 'elg_sq_hidden_pmts', JSON.stringify([...h]));   // clé synchronisée (set_config)
    const hr = ensemble(mg, 'elg_sq_hidden_rfnds'); R.forEach((r) => hr.add(r.id)); ECR.ecrireCle(ctx, 'elg_sq_hidden_rfnds', JSON.stringify([...hr]));
    return { ok: true, nb: P.length + R.length };
  },
  'paiements:reafficher': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('payments'))) return non('droit');
    const mg = ctx.magasin;
    if (!bacASable(mg)) return { ok: false, motif: 'production' };
    if (!(await ctx.droit('payments:edit'))) return { ok: false, motif: 'droit' };
    const total = ensemble(mg, 'elg_sq_hidden_pmts').size + ensemble(mg, 'elg_sq_hidden_rfnds').size;
    // une liste VIDE écrite (synchronisée) — pas retirée du seul poste (corrigé au site le 2026-11-30)
    ECR.ecrireCle(ctx, 'elg_sq_hidden_pmts', '[]'); ECR.ecrireCle(ctx, 'elg_sq_hidden_rfnds', '[]');
    return { ok: true, nb: total };
  },
};
Object.defineProperty(module.exports, 'interne', { value: { donnees, conciliation, paiementsEnCache, frais, apiSquare }, enumerable: false });
