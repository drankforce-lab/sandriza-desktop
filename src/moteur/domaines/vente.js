'use strict';
/* ══ LA VENTE AU COMPTOIR (étape 4, caisse — suite) — d'après pont.js caisseVendre, caisseTap*, caisseFile*,
   caisseVerifierPaiement ══
   ⚠ RIEN N'EST RÉÉCRIT. vente-coeur.js est GÉNÉRÉ (tools/vente-generer.js) : la vente (_posVente), Tap to Pay, la caisse
   hors ligne et la vérification d'un lien de paiement, copiées d'admin.js ; la commande, la facture, le compte client
   et leur numérotation (compteur à pas aléatoire, série masquée), copiés de data.js. Ce fichier n'en est que
   l'environnement : les noms du site (DB, TursoDB, Staff, Cart, Billing, fetch…) branchés sur le moteur.
   ⚠ LA FILE HORS LIGNE A UN SEUL ENVOYEUR DE FOND : la page. Le moteur écrit la file dans la copie du stockage (que la
   page reçoit) ; la minuterie de 30 s (setInterval de _posFileArmer) est confiée à la page — deux minuteries sur la
   même file, c'est deux envois de la même vente. « Envoyer maintenant » et la relance passent par le moteur.
   ⚠ UNE instance par application (le site n'en a qu'une : l'envoi en cours, la minuterie). */
const { non } = require('../outils');
const D = require('../donnees');
const A = require('../argent');
const ECR = require('../ecritures');
const PE = require('../produits-ecriture');
const F = require('../fiches');
const creerVente = require('../vente-coeur');

const DROITS = ['orders:edit'];

function instance(ctx) {
  const st = ctx.etat.vente || (ctx.etat.vente = { ctx, droits: {}, jeton: null, lieu: {} });
  if (st.api) return st;
  const C = () => st.ctx;
  const localStorage = {
    getItem: (k) => { const v = C().magasin.get(k); return v === undefined ? null : v; },
    setItem: (k, v) => ECR.ecrireCle(C(), k, String(v)),
    removeItem: (k) => C().magasin.del(k),
  };
  const turso = {
    call: (op, p) => C().turso(op, p),
    _reliableCall: (op, p, libelle) => ECR.fiable(C(), op, p, libelle),
    _currentSessionToken: () => st.jeton,
    base: {
      // data.js upsert : l'écriture fiable ; une fiche prise par un collègue se DIT (_notifyLocked)
      upsert: (table, id, obj, billet, extra) => PE.upsert(C(), table, id, obj, billet, extra)
        .catch((e) => { if (ECR.estVerrou(e)) ECR.avisVerrou(C(), table, e); throw e; }),
      refusLisible: (e) => ECR.refusLisible(e),
      setLocalOnly: (k, v) => { C().magasin.set(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; },
      // data.js fetchAll : la base relue (après un paiement par lien confirmé, après l'envoi de la file)
      fetchAll: async () => { const c = C(); c.magasin.appliquerFetchAll(await c.turso('fetch_all', {})); },
    },
  };
  // data.js updateOrder / updateUser (les champs touchés, le refus défait la copie) ; getProductById
  const db = {
    updateOrder: (id, data, attendu) => F.commandeMaj(C(), id, data, attendu),
    updateUser: (id, data) => F.clientMaj(C(), id, data),
    getProductById: (id) => D.produit(C().magasin, id),
  };
  const Staff = {
    getCurrentStaff: () => { const c = C(); return c.staff ? c.staff() : null; },
    hasPermission: (s, p) => !!st.droits[p],
    addLog: (type, action, extra) => { const c = C(); if (c.effets && c.effets.journalPersonnel) c.effets.journalPersonnel(type, action, extra); },
  };
  const Toast = { show: (m, genre, duree) => { const c = C(); if (c.avis) c.avis(m, genre, duree); } };
  const Cart = { calcTotals: (...a) => A.calcTotals(C(), ...a) };
  // billing.js : la facture composée, envoyée ou imprimée PAR LA PAGE (son gabarit, son expéditeur)
  const Billing = {
    emailInvoice: async (id) => { const c = C(); if (!c.effets || !c.effets.factureCourriel) throw new Error('module de facturation absent'); return c.effets.factureCourriel(id); },
    printInvoice: (id) => { const c = C(); if (c.effets && c.effets.factureImprimer) c.effets.factureImprimer(id); },
  };
  // fetch du site (sonde, square-hosted.php, courriel-boutique.php) : par le serveur du moteur, signal d'abandon compris
  const fetch = (url, init) => {
    const i = Object.assign({}, init || {}); const sig = i.signal; delete i.signal;
    const appel = C().brut(String(url), i).then((r) => ({ ok: r.ok, status: r.status, text: async () => r.texte, json: async () => JSON.parse(r.texte) }));
    if (!sig) return appel;
    return Promise.race([appel, new Promise((_, rej) => {
      const fin = () => { const e = new Error('The user aborted a request.'); e.name = 'AbortError'; rej(e); };
      if (sig.aborted) fin(); else sig.addEventListener('abort', fin, { once: true });
    })]);
  };
  // window.__szCaisseHorsLigne : le silence des avis de sauvegarde pendant la coupure (lu par ecritures.js avisPanne)
  const window = {};
  Object.defineProperty(window, '__szCaisseHorsLigne', { get: () => C().etat.__szCaisseHorsLigne || 0, set: (v) => { C().etat.__szCaisseHorsLigne = v; } });
  const setTimeout = (fn, ms) => { const t = global.setTimeout(fn, ms); if (t && t.unref) t.unref(); return t; };
  // _posFileArmer : la minuterie d'envoi de fond est celle de la PAGE (un seul envoyeur — voir l'en-tête)
  const setInterval = () => { const c = C(); try { if (c.effets && c.effets.fileArmer) c.effets.fileArmer(); } catch (e) {} return 1; };
  const clearInterval = () => {};
  const DateVraie = global.Date;
  function DateMoteur(...a) {
    if (!(this instanceof DateMoteur)) return new DateVraie(C().maintenant()).toString();
    return a.length ? new DateVraie(...a) : new DateVraie(C().maintenant());
  }
  DateMoteur.prototype = DateVraie.prototype;
  DateMoteur.now = () => C().maintenant(); DateMoteur.UTC = DateVraie.UTC; DateMoteur.parse = DateVraie.parse;
  const MathMoteur = Object.create(global.Math); MathMoteur.random = () => C().aleatoire();
  const crypto = { getRandomValues: (t) => C().aleaOctets(t) };
  st.api = creerVente({ localStorage, Staff, Toast, Cart, Billing, QR: require('../qr'),
    location: { get origin() { return st.lieu.origin || ''; }, get hostname() { return st.lieu.hostname || ''; } },
    navigator: { get onLine() { return st.lieu.enLigne !== false; } },
    window, fetch, setTimeout, setInterval, clearInterval, AbortController: global.AbortController, Date: DateMoteur, Math: MathMoteur, crypto,
    turso, db });
  return st;
}

/** La vente pour CETTE opération : son contexte, ses droits, son jeton et l'adresse de la page lus d'avance. */
async function vente(ctx) {
  const st = instance(ctx);
  st.ctx = ctx;
  for (const p of DROITS) st.droits[p] = !!(await ctx.droit(p));
  st.jeton = ctx.jeton ? ((await ctx.jeton()) || null) : null;
  try { st.lieu = (ctx.effets && ctx.effets.pageLieu ? await ctx.effets.pageLieu() : null) || {}; } catch (e) { st.lieu = {}; }
  return st.api;
}
const garde = async (ctx) => (!(await ctx.session()) ? non('session') : (!(await ctx.droit('orders:edit')) ? non('droit') : null));

module.exports = {
  // ⚠ LE DROIT D'ÉCRITURE SE VÉRIFIE ICI, pas dans la fenêtre.
  'caisse:vendre': async (ctx, donnees) => {
    const g = await garde(ctx); if (g) return g;
    const d = (donnees && typeof donnees === 'object') ? donnees : {};
    if (!Array.isArray(d.lignes) || !d.lignes.length) return non('aucun_article');
    try {
      const r = await (await vente(ctx))._posVente(d);
      return (r && r.ok) ? Object.assign({ ok: true }, r) : { ok: false, motif: (r && r.motif) || 'echec', avis: (r && r.avis) || [] };
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  // TAP TO PAY : démarrer (jeton + code QR pour le total), suivre, annuler. La vente passe ensuite par caisse:vendre.
  'caisse:tapDemarrer': async (ctx, donnees) => {
    const g = await garde(ctx); if (g) return g;
    try { return await (await vente(ctx))._posTapDemarrer((donnees && typeof donnees === 'object') ? donnees : {}); } catch (e) { return { ok: false, motif: 'echec' }; }
  },
  'caisse:tapEtat': async (ctx, jeton) => {
    const g = await garde(ctx); if (g) return g;
    try { return await (await vente(ctx))._posTapEtat(String(jeton || '')); } catch (e) { return { ok: false, motif: 'reseau' }; }
  },
  'caisse:tapAnnuler': async (ctx, jeton) => {
    const g = await garde(ctx); if (g) return g;
    try { return await (await vente(ctx))._posTapAnnuler(String(jeton || '')); } catch (e) { return { ok: false, motif: 'reseau' }; }
  },
  // LA CAISSE HORS LIGNE : l'état de la file, l'envoi tout de suite, la relance des refusées (après qu'une personne a regardé).
  'caisse:file': async (ctx, sonder) => {
    const g = await garde(ctx); if (g) return g;
    try { return await (await vente(ctx))._posFileEtat(!!sonder); } catch (e) { return { ok: false, motif: 'echec' }; }
  },
  'caisse:fileEnvoyer': async (ctx) => {
    const g = await garde(ctx); if (g) return g;
    try { const V = await vente(ctx); const r = await V._posFileEnvoyer(); const e = await V._posFileEtat(false); return Object.assign({}, e, { envoi: r }); }
    catch (e) { return { ok: false, motif: 'echec' }; }
  },
  'caisse:fileRelancer': async (ctx) => {
    const g = await garde(ctx); if (g) return g;
    try { const V = await vente(ctx); const r = await V._posFileRelancer(); const e = await V._posFileEtat(false); return Object.assign({}, e, { envoi: r }); }
    catch (e) { return { ok: false, motif: 'echec' }; }
  },
  // Vérifier À LA MAIN un paiement par lien (vente au téléphone) : le stock ne se décompte que sur un « paid » de Square.
  'caisse:verifierPaiement': async (ctx, hcId, commandeId) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders:edit'))) return non('droit');
    try { return await (await vente(ctx))._posVerifierPaiementCoeur(String(hcId || ''), String(commandeId || '')); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
};
