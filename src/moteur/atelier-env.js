'use strict';
/* ══ CE QUE LE MOTEUR DE L'ATELIER (atelier-moteur.js, tiré du site) TROUVE AUTOUR DE LUI ══
   Les noms du site (TursoDB, Staff, DB, ImageTools, localStorage, Date, Math…), branchés sur le moteur : le magasin, les
   écritures fiables, le dépôt et la relecture des fichiers, le relais d'images, la page d'images.
   ⚠ UNE instance par application (le site n'en a qu'une : ESSAIS_NIP y dure) ; chaque opération y pose son contexte
   (`courant`) et ses DROITS lus d'avance (le site les lit sans attendre — Staff.can). */
const D = require('./donnees');
const PE = require('./produits-ecriture');
const ECR = require('./ecritures');
const { falAppel } = require('./fal');
const creerAtelier = require('./atelier-moteur');

const DROITS = ['products', 'products:add', 'products:edit', 'products:delete'];

function instance(ctx) {
  const st = ctx.etat.atelierMoteur || (ctx.etat.atelierMoteur = { courant: { ctx, droits: {}, staff: null } });
  if (st.api) return st;
  const C = () => st.courant.ctx;
  let derniere = '', derniereData = null;
  const TursoDB = {
    setLocalOnly: (k, v) => { C().magasin.set(k, typeof v === 'string' ? v : JSON.stringify(v)); },
    configListUpsert: async (key, item, position) => {
      try { await ECR.fiable(C(), 'config_list_upsert', { key, item, position: position || 'append' }, 'liste : ' + key); derniere = ''; return true; }
      catch (e) { derniere = (ECR.refusLisible(e) || String((e && e.message) || e || 'inconnu')).slice(0, 300); return false; }
    },
    configListRemove: async (key, id, extra) => {
      try { await ECR.fiable(C(), 'config_list_remove', Object.assign({ key, id }, extra || {}), 'liste : ' + key); derniere = ''; derniereData = null; return true; }
      catch (e) { derniere = String((e && e.message) || e || 'inconnu').slice(0, 200); derniereData = (e && e.data) || null; return false; }
    },
    lastListError: () => derniere,
    lastListErrorData: () => derniereData,
    uploadObject: (d, dossier) => PE.deposer(C(), d, dossier),
    uploadObjectIfDataUrl: (d, dossier) => PE.deposerSiDonnee(C(), d, dossier),
    fetchObjectDataUrl: (u) => PE.relireObjet(C(), u),
    // data.js uploadObjectBrut : SANS compression (impression à 300 ppp, motifs, photos détourées)
    uploadObjectBrut: async (dataUrl, folder) => {
      const m = /^data:([^;]+);base64,(.*)$/.exec(dataUrl || '');
      if (!m) throw new Error('Format de fichier invalide (data URL attendu).');
      const contentType = m[1], ext = (contentType.split('/')[1] || 'bin').replace('jpeg', 'jpg').split('+')[0];
      const r = await C().post('r2-upload.php', { session: (await C().jeton()) || null, folder: folder || 'divers', ext, contentType, data: m[2] });
      const j = r.json;
      if (!j || !j.ok) throw new Error((j && j.error) || 'Téléversement R2 échoué.');
      return j.url;
    },
  };
  const Staff = {
    can: (p) => !!st.courant.droits[p],
    getCurrentStaff: () => st.courant.staff,
  };
  const DB = {
    getProductById: (id) => D.produit(C().magasin, id) || null,
    getProducts: () => D.produits(C().magasin),
    updateProduct: (id, donnees) => PE.produitMaj(C(), id, donnees),
  };
  const ImageTools = { falAppel: (...a) => falAppel(C(), ...a) };
  const localStorage = {
    getItem: (k) => { const v = C().magasin.get(k); return v === undefined ? null : v; },
    setItem: (k, v) => ECR.ecrireCle(C(), k, v),
  };
  // L'heure et le hasard du MOTEUR (figés au banc des deux côtés) sous les noms du site.
  const DateVraie = global.Date;
  function DateMoteur(...a) {
    if (!(this instanceof DateMoteur)) return new DateVraie(C().maintenant()).toString();
    return a.length ? new DateVraie(...a) : new DateVraie(C().maintenant());
  }
  DateMoteur.prototype = DateVraie.prototype;
  DateMoteur.now = () => C().maintenant(); DateMoteur.UTC = DateVraie.UTC; DateMoteur.parse = DateVraie.parse;
  const MathMoteur = Object.create(global.Math); MathMoteur.random = () => C().aleatoire();
  const crypto = { getRandomValues: (t) => C().aleaOctets(t), subtle: (global.crypto && global.crypto.subtle) || undefined };
  st.api = creerAtelier({ TursoDB, Staff, DB, ImageTools, localStorage, Date: DateMoteur, Math: MathMoteur, fetch: async (url, init) => {
      // (2026-12-01) groq-proxy.php : une adresse DU SITE part par son serveur (session comprise), comme domaines/gestion.js
      const u = String(url);
      if (/^(https?|data):/i.test(u)) return fetch(url, init);
      const r = await C().brut(u, Object.assign({}, init || {}));
      return { ok: r.ok, status: r.status, text: async () => r.texte, json: async () => JSON.parse(r.texte) };
    }, crypto,
    page: (src, ...args) => C().images.executer(src, ...args) });
  return st;
}

/** L'Atelier pour CETTE opération : son contexte, ses droits et la personne lus d'avance. */
async function atelier(ctx) {
  const st = instance(ctx);
  const droits = {};
  for (const p of DROITS) droits[p] = !!(await ctx.droit(p));
  st.courant = { ctx, droits, staff: ctx.staff ? ctx.staff() : null };
  return st.api;
}

module.exports = { atelier };
