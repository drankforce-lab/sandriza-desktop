'use strict';
/* ══ L'ENVIRONNEMENT DU SITE, POUR REJOUER SON CODE DANS LE MOTEUR ══
   Des modules du site sans affichage (fibres.js, transferts.js…) et des opérations du pont (pont.js) sont recopiés à
   l'octet près (cles.json SRC) et exécutés dans un bac à sable. Ce bac leur donne ce qu'ils attendent sur la page, mais
   branché sur le MOTEUR :
     · DB / TursoDB          → le magasin de l'opération et les écritures fiables du moteur (avec leur verdict) ;
     · Staff                 → la session et les droits, LUS D'AVANCE (le code du site les lit de façon synchrone) ;
     · fetch                 → la liaison serveur du moteur (ctx.post) — même relais, même corps ;
     · PrintAgent            → l'agent d'impression de la page (domaine Impression, encore dans la page) ;
     · Date, Math.random     → l'heure et le hasard du moteur (le banc les fige) ;
     · localStorage          → le magasin ; Toast → les avis du moteur.
   Les droits lus d'avance : chaque chaîne « domaine:geste » citée dans le code rejoué. */
const vm = require('vm');
const CLES = require('./cles.json');
const D = require('./donnees');
const ECR = require('./ecritures');
const PE = require('./produits-ecriture');
const SD = require('./site-data');

const PERM_RX = /['"]((?:products|inventory|orders|customers|refunds|photos|studio|settings|staff|reports|marketing|liquidation|collections)(?::[a-z]+)?)['"]/g;
function permsCitees(code) {
  const out = new Set(['products', 'products:add', 'products:edit', 'products:delete', 'inventory', 'inventory:add', 'inventory:edit', 'inventory:delete']);
  let m; while ((m = PERM_RX.exec(code))) out.add(m[1]);
  return [...out];
}

async function env(ctx, code) {
  const mg = ctx.magasin;
  const droits = {}; for (const p of permsCitees(code)) droits[p] = !!(await ctx.droit(p));
  const session = await ctx.session();
  const A = SD.aides(mg);
  let derniereErreur = '';
  const poser = (k, v) => { mg.set(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; };
  const liste = async (op, params, libelle) => {
    try { const r = await ECR.fiable(ctx, op, params, libelle); derniereErreur = ''; return r; }
    catch (e) { derniereErreur = (ECR.refusLisible(e) || String((e && e.message) || e || 'inconnu')).slice(0, 300); throw e; }
  };
  const DB = {
    getProducts: () => D.produits(mg), getProductById: (id) => D.produit(mg, id),
    productRef: (p) => (p && (p.ref || p.id)) || '',
    updateProductLocal: (id, data) => PE.produitLocal(ctx, id, data),
    getWarehouses: () => D.entrepots(mg), variantSku: (p, sz, c) => A.variantSku(p, sz, c),
  };
  const TursoDB = {
    setLocalOnly: poser,
    configListUpsert: (key, item, position) => liste('config_list_upsert', { key, item, position: position || 'append' }, 'liste : ' + key).then(() => true, () => false),
    configListRemove: (key, id, extra) => liste('config_list_remove', Object.assign({ key, id }, extra || {}), 'liste : ' + key).then(() => true, () => false),
    upsertPatch: (table, id, champs, attendu, extra) => PE.upsertPatch(ctx, table, id, champs, attendu, extra),
    lastListError: () => derniereErreur,
  };
  const Staff = {
    can: (p) => !!droits[p], getSession: () => session,
    getCurrentStaff: () => (session ? { id: session.id || session.staffId, firstName: session.firstName || '', lastName: session.lastName || '', email: session.email || '' } : null),
  };
  // fetch du site → la liaison serveur du moteur (même fichier, même corps) ; la réponse imite celle de fetch.
  const fetchMoteur = async (url, init) => {
    const fichier = String(url || '').replace(/^\/+/, '');
    let corps = {}; try { corps = JSON.parse((init && init.body) || '{}'); } catch (e) { corps = {}; }
    const r = await ctx.post(fichier, corps);
    return { ok: r.httpOk, status: r.status, json: async () => { if (r.illisible) throw new Error('illisible'); return r.json; } };
  };
  const PrintAgent = {
    preflight: (k) => ctx.effets.agentPrevol(k),
    printLabels: async (L, o) => { const r = await ctx.effets.agentImprimer(L, { printer: o && o.printer }); if (r && r.erreur != null) throw new Error(r.erreur);
      (r && r.avertissements || []).forEach((a) => { try { o && o.avertir && o.avertir(a); } catch (e) {} }); return r && r.n; },
  };
  const D0 = Date;
  class DateMoteur extends D0 { constructor(...a) { if (a.length) super(...a); else super(ctx.maintenant()); } static now() { return ctx.maintenant(); } }
  const MathMoteur = Object.create(Math); MathMoteur.random = () => ctx.aleatoire();
  const window = { SZ_ENTRETIEN: CLES.ENTRETIEN_SITE || null };
  const localStorage = { getItem: (k) => mg.get(k), setItem: (k, v) => ECR.ecrireCle(ctx, k, String(v)), removeItem: (k) => mg.del(k) };
  const Toast = { show: (m, g, d) => { if (ctx.avis) ctx.avis(m, g, d); } };
  const bac = { window, DB, TursoDB, Staff, PrintAgent, Toast, localStorage, fetch: fetchMoteur, Date: DateMoteur, Math: MathMoteur,
    JSON, Object, Array, Set, Map, String, Number, Boolean, RegExp, Promise, Error, parseInt, parseFloat, isFinite, isNaN, encodeURIComponent,
    console: { warn() {}, error() {}, log() {} },
    _session: () => session, _droit: (p) => !!droits[p], _non: (m) => ({ ok: false, motif: m }) };
  bac.self = bac;
  return vm.createContext(bac);
}

module.exports = { env };
