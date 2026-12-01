'use strict';
/* ══ L'ENVIRONNEMENT COMMUN D'UN CŒUR DU SITE (généré par tools/coeur-generer.js) ══
   Les noms du site, branchés sur le moteur — une seule fois pour tous les domaines qui reprennent un module tel quel :
   localStorage (le magasin ; une clé synchronisée part au serveur telle que donnée), TursoDB (call brut, _reliableCall
   fiable au journal des verdicts, setLocalOnly sans renvoi, refusLisible mot pour mot), DB (lectures du magasin),
   Staff (droits lus d'avance, journal du personnel par la page), Toast (les avis), l'heure et le hasard du moteur
   (figés au banc des deux côtés), un console muet.
   Usage, dans un domaine :
     const E = require('../site-env');
     const inst = E.instance(ctx, 'reco', ['recommendations', 'recommendations:edit'], (env) => require('../reco-coeur')(env));
     const A = await E.preparer(ctx, inst);   // droits relus, contexte posé */
const ECR = require('./ecritures');
const D = require('./donnees');

function construire(st, plus) {
  const C = () => st.ctx;
  const localStorage = {
    getItem: (k) => { const v = C().magasin.get(k); return v === undefined ? null : v; },
    setItem: (k, v) => ECR.ecrireCle(C(), k, v),
    removeItem: (k) => C().magasin.del(k),
  };
  const turso = {
    call: (op, p) => C().turso(op, p),
    _reliableCall: (op, p, libelle) => ECR.fiable(C(), op, p, libelle),
    setLocalOnly: (k, v) => { try { C().magasin.set(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; } catch (e) { return false; } },
    refusLisible: (e) => ECR.refusLisible(e),
    verdictConfig: (k) => ECR.verdictConfig(C(), k),
    // data.js sessionToken : le jeton de la session du personnel (relu d'avance par preparer)
    sessionToken: () => st.jeton || '',
    // data.js _lsSetOrig : écrire au poste SANS renvoi au serveur (après un verdict du serveur), seulement si la valeur change
    _lsSetOrig: (k, v) => { if (C().magasin.get(k) !== String(v)) C().magasin.set(k, String(v)); },
    // data.js uploadObjectIfDataUrl / deleteObject : le stockage d'objets du moteur (chargé à l'usage)
    // data.js uploadInlineImages / deleteInlineImages : la PAGE compresse (canevas) et dépose les images d'un HTML
    uploadInlineImages: async (html) => { const c = C(); if (!/data:image\//i.test(String(html || ''))) return html; const r = c.effets && c.effets.appelPage ? await c.effets.appelPage('TursoDB', 'uploadInlineImages', [html]) : null; return (typeof r === 'string') ? r : html; },
    deleteInlineImages: async (html) => { const c = C(); if (c.effets && c.effets.appelPage) { try { await c.effets.appelPage('TursoDB', 'deleteInlineImages', [html]); } catch (e) {} } },
    // data.js syncAndReconcileList : la page relit SA liste et la réconcilie ; le moteur prend la copie fraîche
    syncAndReconcileList: async (lsKey, cle) => { const c = C(); try { if (c.effets && c.effets.relireListe) { const frais = await c.effets.relireListe(cle); if (typeof frais === 'string') c.magasin.set(lsKey, frais); } } catch (e) {} },
    uploadObject: (dataUrl, dossier) => require('./produits-ecriture').deposer(C(), dataUrl, dossier),
    uploadObjectIfDataUrl: (v, dossier) => require('./produits-ecriture').deposerSiDonnee(C(), v, dossier),
    deleteObject: (u, groupe) => require('./produits-ecriture').effacerObjet(C(), u, groupe),
  };
  const db = {
    getOrders: () => D.liste(C().magasin, 'elg_orders'),
    getUsers: () => D.liste(C().magasin, 'elg_users'),
    getRefunds: () => D.liste(C().magasin, 'elg_refunds'),
    getProducts: () => D.produits(C().magasin),
    getProductById: (id) => D.produit(C().magasin, id),
    getInvCats: () => D.categoriesInventaire(C().magasin),
  };
  const Staff = {
    can: (p) => !!st.droits[p],
    hasPermission: (s, p) => !!st.droits[p],
    getCurrentStaff: () => { const c = C(); return c.staff ? c.staff() : null; },
    // staff.js getSession : la session de la personne (nom, courriel) — celle que la page tient pour elle
    getSession: () => { const c = C(); const p = c.staff ? c.staff() : null; return p ? { id: p.id, firstName: p.firstName, lastName: p.lastName, email: p.email, role: p.role } : null; },
    // staff.js getStaffUsers / setPref / getPref : les comptes (le magasin) ; la préférence écrite PAR LA PAGE (son profil)
    getStaffUsers: () => D.liste(C().magasin, 'elg_staff_users'),
    // staff.js isSuper : « !s || s.role === 'superadmin' » d'après la personne de la session du magasin (comme staff.js)
    isSuper: () => { const c = C(); let ss = null; try { ss = JSON.parse(c.magasin.get('elg_staff_session') || 'null'); } catch (e) { ss = null; }
      const u = ss ? D.liste(c.magasin, 'elg_staff_users').find((x) => x && x.id === ss.id) : null; const p = (u && u.active) ? u : null; return !p || p.role === 'superadmin'; },
    setPref: (k, v) => { const c = C(); if (c.effets && c.effets.prefEcrire) c.effets.prefEcrire(k, v); return true; },
    getPref: (k, def) => { const c = C(); const p = c.staff ? c.staff() : null; const u = p ? D.liste(c.magasin, 'elg_staff_users').find((x) => x && x.id === p.id) : null; const o = (u && u.adminPrefs) || {}; return Object.prototype.hasOwnProperty.call(o, k) ? o[k] : def; },
    addLog: (type, action, extra) => { const c = C(); if (c.effets && c.effets.journalPersonnel) c.effets.journalPersonnel(type, action, extra); },
  };
  // sessionStorage : le moteur n'en a pas (une session d'onglet n'existe pas au poste)
  const sessionStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  const Toast = { show: (m, genre, duree) => { const c = C(); if (c.avis) c.avis(m, genre, duree); } };
  const DateVraie = global.Date;
  function DateMoteur(...a) {
    if (!(this instanceof DateMoteur)) return new DateVraie(C().maintenant()).toString();
    return a.length ? new DateVraie(...a) : new DateVraie(C().maintenant());
  }
  DateMoteur.prototype = DateVraie.prototype;
  DateMoteur.now = () => C().maintenant(); DateMoteur.UTC = DateVraie.UTC; DateMoteur.parse = DateVraie.parse;
  const MathMoteur = Object.create(global.Math); MathMoteur.random = () => C().aleatoire();
  // crypto du site : le HASARD du moteur (figé au banc des deux côtés, comme crypto.getRandomValues de la page) ; le reste
  // (subtle, randomUUID) est celui du système.
  const cryptoMoteur = {
    getRandomValues: (t) => { const max = Math.pow(2, 8 * t.BYTES_PER_ELEMENT); for (let i = 0; i < t.length; i++) t[i] = Math.floor(C().aleatoire() * max); return t; },
    get subtle() { return global.crypto && global.crypto.subtle; },
    randomUUID: () => global.crypto.randomUUID(),
  };
  const setTimeout = (fn, ms) => { const t = global.setTimeout(fn, ms); if (t && t.unref) t.unref(); return t; };
  /* ⚠ Intl (2026-12-01) : les cœurs le nomment (« const { …, Intl } = env ») — absent, il valait undefined et tout
     Intl.NumberFormat / DateTimeFormat levait au moteur (le document du grand livre, le document fiscal). Celui de Node. */
  const env = { localStorage, sessionStorage, turso, db, Staff, Toast, crypto: cryptoMoteur, Date: DateMoteur, Math: MathMoteur, setTimeout, console: { warn: () => {}, error: () => {}, log: () => {} },
    Intl: global.Intl, Lang: undefined, window: {}, C };
  Object.assign(env, typeof plus === 'function' ? plus(env) : (plus || {}));
  /* (2026-12-01) L'ANTI-RÉPÉTITION DES AVIS « Sauvegarde dans le nuage échouée » et « Refusé par le serveur » : UN SEUL état,
     comme la page (data.js le garde sur window). Chaque cœur reçoit son propre window : ces deux champs y sont reliés à
     l'état du contexte — celui qu'emploie déjà ecritures.js (avisPanne, avisDroit). Avant, chaque cœur avait le sien :
     deux alertes en moins de 15 s là où le site n'en montre qu'une. */
  if (env.window && typeof env.window === 'object') {
    // (2026-12-01) et les jetons des tâches planifiées (data.js les garde EN MÉMOIRE sur window, jamais au stockage)
    // et les VŒUX d'ouverture d'un écran (pont.js tableauOuvrir : Inventaire sur le réassort, l'onglet des retours, Fal/TNB)
    for (const [champ, cle, defaut] of [['__szAvisPanne', 'dernierAvisPanne', 0], ['__szAvisDroit', 'dernierAvisDroit', 0], ['_elgCronJetons', '__cronJetons', 0],
      ['_invVoeu', '__voeuInv', ''], ['_falVoeu', '__voeuFal', ''], ['_adminInitTab', '__voeuOnglet', '']]) {
      Object.defineProperty(env.window, champ, { configurable: true, enumerable: false,
        get: () => C().etat[cle] || defaut, set: (v) => { C().etat[cle] = v; } });
    }
  }
  return env;
}

/** L'instance d'un domaine (UNE par application, comme la page) : `fabrique(env)` crée le cœur généré. */
function instance(ctx, cle, droits, fabrique, plus) {
  const st = ctx.etat['__coeur_' + cle] || (ctx.etat['__coeur_' + cle] = { ctx, droits: {}, liste: droits || [] });
  st.ctx = ctx;
  if (!st.api) { st.env = construire(st, plus); st.api = fabrique(st.env); }
  return st;
}
/** Avant chaque opération : le contexte posé, les droits relus (le site les lit sans attendre — Staff.can). */
async function preparer(ctx, st) {
  st.ctx = ctx;
  // les droits du domaine, et ceux que le cœur généré nomme lui-même (__droits, relevés par le générateur)
  for (const p of new Set(st.liste.concat((st.api && st.api.__droits) || []))) st.droits[p] = !!(await ctx.droit(p));
  try { st.jeton = ctx.jeton ? ((await ctx.jeton()) || null) : null; } catch (e) { st.jeton = null; }
  return st.api;
}

module.exports = { construire, instance, preparer };
