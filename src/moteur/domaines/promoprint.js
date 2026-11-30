'use strict';
/* ══ LE DOMAINE ATELIER D'IMPRESSION PROMO (étape 5) — d'après pont.js promo* ══
   Deux familles, et la frontière est celle de promoprint.js lui-même (« UN SEUL MOTEUR DE RENDU : _paint ») :
   · CE QUI NE PEINT PAS tourne dans le moteur, COPIÉ TEL QUEL (promoprint-coeur.js, tools/promoprint-generer.js) :
     écrire un modèle (refus, fusion), le redimensionner, les réglages de l'inspecteur, un nouvel élément, dupliquer,
     supprimer, les formats, un nouveau modèle ;
   · CE QUI PEINT OU IMPRIME reste dans la PAGE (effet appelPage) : les vignettes de la liste, les aperçus, la lecture
     du modèle (avec son image), la logothèque (vignettes), l'imprimante et sa calibration, l'impression par lot, la
     planche Avery, l'éditeur web. Les écrire deux fois, ce serait deux peintres — donc deux étiquettes différentes.
   ⚠ Les écritures exigent `promotions:edit` ; regarder (même un aperçu d'un modèle non enregistré) n'exige que de lire.
   ⚠ UNE instance par application. */
const { non } = require('../outils');
const ECR = require('../ecritures');
const creerPromoPrint = require('../promoprint-coeur');

const DROITS = ['promotions', 'promotions:edit'];

function instance(ctx) {
  const st = ctx.etat.promoprint || (ctx.etat.promoprint = { ctx, droits: {} });
  if (st.api) return st;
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
  };
  const Staff = { can: (p) => !!st.droits[p] };
  const Toast = { show: (m, genre, duree) => { const c = C(); if (c.avis) c.avis(m, genre, duree); } };
  const setTimeout = (fn, ms) => { const t = global.setTimeout(fn, ms); if (t && t.unref) t.unref(); return t; };
  const DateVraie = global.Date;
  function DateMoteur(...a) {
    if (!(this instanceof DateMoteur)) return new DateVraie(C().maintenant()).toString();
    return a.length ? new DateVraie(...a) : new DateVraie(C().maintenant());
  }
  DateMoteur.prototype = DateVraie.prototype;
  DateMoteur.now = () => C().maintenant(); DateMoteur.UTC = DateVraie.UTC; DateMoteur.parse = DateVraie.parse;
  const MathMoteur = Object.create(global.Math); MathMoteur.random = () => C().aleatoire();
  const muet = { warn: () => {}, error: () => {}, log: () => {} };
  st.api = creerPromoPrint({ localStorage, Staff, Toast, Lang: undefined, window: {}, document: undefined, setTimeout, Date: DateMoteur, Math: MathMoteur, console: muet, turso });
  return st;
}
async function pp(ctx) {
  const st = instance(ctx);
  st.ctx = ctx;
  for (const p of DROITS) st.droits[p] = !!(await ctx.droit(p));
  return st.api.PromoPrint;
}
// pont.js _promoGarde : session, lecture, et l'écriture pour ce qui écrit
async function garde(ctx, ecriture) {
  if (!(await ctx.session())) return non('session');
  if (!(await ctx.droit('promotions'))) return non('droit');
  if (ecriture && !(await ctx.droit('promotions:edit'))) return non('droit');
  return null;
}
// Dans la moteur : le cœur copié.
const moteur = (nom, ecriture, prep) => async (ctx, ...a) => {
  const g = await garde(ctx, ecriture); if (g) return g;
  return (await pp(ctx))[nom](...(prep ? prep(...a) : a));
};
// Dans la page : le cœur de promoprint.js là où vit le peintre (module récupéré s'il n'est pas chargé).
const page = (nom, ecriture, prep) => async (ctx, ...a) => {
  const g = await garde(ctx, ecriture); if (g) return g;
  if (!ctx.effets || !ctx.effets.appelPage) return non('module_promo');
  const r = await ctx.effets.appelPage('PromoPrint', nom, prep ? prep(...a) : a, 'promoprint.js');
  return (r && r.motif === 'indisponible' && r.ok === false) ? non('module_promo') : r;
};
const S = (v) => String(v || '');

module.exports = {
  // ── dans la page (peint ou imprime) ──
  'promo:donnees': page('_promoDonnees', false, (s) => [s || {}]),
  'promo:apercu': page('_promoApercu', false, (id, l) => [S(id), parseInt(l, 10) || 300]),
  'promo:modeleLire': page('_promoModeleLire', false, (id, l) => [S(id), l]),
  'promo:modeleApercu': page('_promoApercuModeleCoeur', false, (id, m, l, r) => [S(id), m, l, r]),
  'promo:logos': page('_promoLogosCoeur', false, (max) => [max]),
  'promo:imprimante': page('_promoImprimanteCoeur', false, () => []),
  'promo:calibration': page('_promoCalibration', false, (id) => [S(id)]),
  'promo:calibrer': page('_promoCalibrerCoeur', true, (id, champ, v) => [S(id), S(champ), v]),
  'promo:lot': page('_promoImprimerLotCoeur', true, (id, n) => [S(id), n]),
  'promo:editeur': page('_promoOuvrirEditeur', false, (id) => [S(id)]),
  'promo:planche': page('_promoPlancheCoeur', false, (id, avery) => [S(id), S(avery)]),
  // ── dans le moteur (ne peint pas) ──
  'promo:modeleEcrire': moteur('_promoModeleEcrire', true, (id, m) => [S(id), m]),
  'promo:redimensionner': moteur('_promoRedimensionnerCoeur', true, (id, w, h) => [S(id), w, h]),
  'promo:reglages': moteur('_promoReglagesCoeur', false, () => []),
  'promo:elementModele': moteur('_promoElementModele', true, (g) => [S(g)]),
  'promo:dupliquer': moteur('_promoDupliquerCoeur', true, (id) => [S(id)]),
  'promo:supprimer': moteur('_promoSupprimerCoeur', true, (id) => [S(id)]),
  'promo:formatEcrire': moteur('_promoFormatEcrire', true, (s) => [s || {}]),
  'promo:formatSupprimer': moteur('_promoFormatSupprimerCoeur', true, (id) => [S(id)]),
  'promo:nouveau': moteur('_promoNouveauCoeur', true, (k) => [S(k)]),
};
