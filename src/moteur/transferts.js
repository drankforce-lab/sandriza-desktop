'use strict';
/* ══ LES TRANSFERTS DE STOCK ENTRE EMPLACEMENTS — le module du site (assets/js/transferts.js, sans DOM) REJOUÉ ══
   Recopié à l'octet près (cles.json SRC.transferts) et exécuté ici, sur le magasin de l'opération. Ce qu'il lit dans
   DB / TursoDB / Staff / Newsletter / Admin passe par les adaptateurs ci-dessous ; l'heure et le hasard sont ceux du
   moteur (le banc les fige). Le journal du personnel et l'envoi des avis de retour en stock appartiennent à d'autres
   domaines, encore dans la page (ctx.effets). */
const vm = require('vm');
const CLES = require('./cles.json');
const D = require('./donnees');
const ECR = require('./ecritures');
const PE = require('./produits-ecriture');
const SD = require('./site-data');

const PERMS = ['inventory', 'inventory:edit', 'inventory:add', 'inventory:delete'];

async function module_(ctx, stockEcrire) {
  const mg = ctx.magasin;
  const droits = {}; for (const p of PERMS) droits[p] = !!(await ctx.droit(p));
  const s = await ctx.session();
  const A = SD.aides(mg);
  const liste = (k) => { try { return JSON.parse(mg.get(k)) || []; } catch (e) { return []; } };
  const DB = {
    getWarehouses: () => D.entrepots(mg), getWarehouseById: (id) => D.entrepots(mg).find((w) => w.id === id),
    getLieux: () => liste('elg_lieux'), getLieuById: (id) => liste('elg_lieux').find((l) => l.id === id),
    getProducts: () => D.produits(mg), getProductById: (id) => D.produit(mg, id),
    variantSku: (p, sz, c) => A.variantSku(p, sz, c),
    updateProductLocal: (id, data) => PE.produitLocal(ctx, id, data),
  };
  const TursoDB = {
    setLocalOnly: (k, v) => { mg.set(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; },
    configListUpsert: (key, item, position) => ECR.fiable(ctx, 'config_list_upsert', { key, item, position: position || 'append' }, 'liste : ' + key).then(() => true, () => false),
    transfertAppliquer: async (params) => {
      try { return await ECR.fiable(ctx, 'transfert_appliquer', params || {}, 'transfert de stock'); }
      catch (e) { const d = (e && e.data) || {}; return { ok: false, motif: d.error || (e && e.message) || 'echec', detail: ECR.refusLisible(e) || '' }; }
    },
  };
  const Staff = { can: (p) => !!droits[p], getSession: () => s, addLog: (type, action, extra) => { ctx.effets.journalPersonnel(type, action, extra); return Promise.resolve(); } };
  const Newsletter = { getCfg: () => { try { return JSON.parse(mg.get('elg_nl_cfg')) || { apiKey: '', fromEmail: '' }; } catch (e) { return {}; } } };
  const Admin = { _sendBackInStockEmails: (n, id) => ctx.effets.courrielsRetourStock(n, id), _stockEcrire: (id, saisie) => stockEcrire(ctx, id, saisie) };
  const D0 = Date;
  class DateMoteur extends D0 { constructor(...a) { if (a.length) super(...a); else super(ctx.maintenant()); } static now() { return ctx.maintenant(); } }
  const MathMoteur = Object.create(Math); MathMoteur.random = () => ctx.aleatoire();
  const window = {};
  const bac = { window, DB, TursoDB, Staff, Newsletter, Admin, Date: DateMoteur, Math: MathMoteur, JSON, Object, Array, Set, Map, String, Number,
    parseInt, parseFloat, isFinite, Promise, localStorage: { getItem: (k) => mg.get(k) }, console: { warn() {}, error() {}, log() {} } };
  vm.runInNewContext(CLES.SRC.transferts, bac);
  return window.Transferts;
}

module.exports = { module_ };
