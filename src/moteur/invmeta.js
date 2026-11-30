'use strict';
/* ══ LES MÉTADONNÉES D'INVENTAIRE (tailles, attributs, étiquettes, couleurs et codes, catégories, réachat) ══
   Les CŒURS DU SITE (admin.js _invMeta*Coeur et leurs aides) recopiés à l'octet près (cles.json SRC.invMeta) et REJOUÉS
   ici, sur le magasin de l'opération : ce que le site lit dans DB / TursoDB / Shop / Staff passe par les adaptateurs
   ci-dessous. Le droit de la personne est lu AVANT (les cœurs le lisent de façon synchrone). Les écritures au serveur
   sont celles du site : config_entree pour une entrée de inv_meta / inv_cats (fiables, avec leur verdict). */
const vm = require('vm');
const CLES = require('./cles.json');
const D = require('./donnees');
const ECR = require('./ecritures');
const S = CLES.SRC;

const CODE = `(function (env) {
  const { DB, TursoDB, Shop, Staff, localStorage, CAT_LABELS, _hp, _refreshSidebarBadges } = env;
  const _imPeut = ${S.invMeta["_imPeut"]};
  const _imProds = ${S.invMeta["_imProds"]};
  const _imColNm = ${S.invMeta["_imColNm"]};
  const _imSizeUsed = ${S.invMeta["_imSizeUsed"]};
  const _imAttrUsed = ${S.invMeta["_imAttrUsed"]};
  const _imLabelUsed = ${S.invMeta["_imLabelUsed"]};
  const _imColorUsed = ${S.invMeta["_imColorUsed"]};
  const _imCatUsed = ${S.invMeta["_imCatUsed"]};
  const _invMetaDonneesCoeur = ${S.invMeta["_invMetaDonneesCoeur"]};
  const _imEcrire = ${S.invMeta["_imEcrire"]};
  const _imAvant = ${S.invMeta["_imAvant"]};
  const _invMetaSizeAddCoeur = ${S.invMeta["_invMetaSizeAddCoeur"]};
  const _invMetaSizeRemoveCoeur = ${S.invMeta["_invMetaSizeRemoveCoeur"]};
  const _invMetaAttrAddCoeur = ${S.invMeta["_invMetaAttrAddCoeur"]};
  const _invMetaAttrRemoveCoeur = ${S.invMeta["_invMetaAttrRemoveCoeur"]};
  const _invMetaLabelAddCoeur = ${S.invMeta["_invMetaLabelAddCoeur"]};
  const _invMetaLabelRemoveCoeur = ${S.invMeta["_invMetaLabelRemoveCoeur"]};
  const _invMetaColorAddCoeur = ${S.invMeta["_invMetaColorAddCoeur"]};
  const _invMetaColorEditCoeur = ${S.invMeta["_invMetaColorEditCoeur"]};
  const _invMetaColorRemoveCoeur = ${S.invMeta["_invMetaColorRemoveCoeur"]};
  const _invMetaCodeSaveCoeur = ${S.invMeta["_invMetaCodeSaveCoeur"]};
  const _invMetaCodesAssignCoeur = ${S.invMeta["_invMetaCodesAssignCoeur"]};
  const _invMetaColorSearchCoeur = ${S.invMeta["_invMetaColorSearchCoeur"]};
  const _invMetaColToggleCoeur = ${S.invMeta["_invMetaColToggleCoeur"]};
  const _invMetaColMoveCoeur = ${S.invMeta["_invMetaColMoveCoeur"]};
  const _invMetaReachatSaveCoeur = ${S.invMeta["_invMetaReachatSaveCoeur"]};
  const _invMetaCatSaveCoeur = ${S.invMeta["_invMetaCatSaveCoeur"]};
  const _invMetaCatDeleteCoeur = ${S.invMeta["_invMetaCatDeleteCoeur"]};
  const _labelContrast = ${S.invMeta["_labelContrast"]};
  const _labelSlug = ${S.invMeta["_labelSlug"]};
  const _invCatName = ${S.invMeta["_invCatName"]};
  const _pref = ${S.invMeta["_pref"]};
  const setPref = ${S.invMeta["setPref"]};
  return { _invMetaDonneesCoeur, _invMetaSizeAddCoeur, _invMetaSizeRemoveCoeur, _invMetaAttrAddCoeur, _invMetaAttrRemoveCoeur,
    _invMetaLabelAddCoeur, _invMetaLabelRemoveCoeur, _invMetaColorAddCoeur, _invMetaColorEditCoeur, _invMetaColorRemoveCoeur,
    _invMetaCodeSaveCoeur, _invMetaCodesAssignCoeur, _invMetaColorSearchCoeur, _invMetaColToggleCoeur, _invMetaColMoveCoeur,
    _invMetaReachatSaveCoeur, _invMetaCatSaveCoeur, _invMetaCatDeleteCoeur };
})`;
const DONNEES = `(function (getInvMeta, getProducts, _invMetaLue) {
  const _colorKey = ${S.colorKey};
  const autoColorCode = ${S.autoColorCode};
  const colorCode = ${S.colorCode};
  const _num = ${S.num};
  const knownColorNames = ${S.knownColorNames};
  const suggestColorCodes = ${S.suggestColorCodes};
  const colorCodeConflicts = ${S.colorCodeConflicts};
  const buyMax = ${S.buyMax};
  return { suggestColorCodes, colorCodeConflicts, buyMax };
})`;
const PERMS = ['inventory', 'inventory:edit', 'inventory:add', 'inventory:delete'];

/** Les cœurs, liés à une opération. `droits` : les droits d'inventaire lus d'avance. */
async function coeurs(ctx) {
  const mg = ctx.magasin;
  const droits = {}; for (const p of PERMS) droits[p] = !!(await ctx.droit(p));
  const s = await ctx.session();
  let derniereErreur = '';
  const getInvMeta = () => JSON.parse(JSON.stringify(D.invMeta(mg)));
  const getProducts = () => D.produits(mg);
  const poser = (k, v) => mg.set(k, typeof v === 'string' ? v : JSON.stringify(v));
  const configEntree = async (key, id, valeur, sous) => {
    try { await ECR.fiable(ctx, 'config_entree', Object.assign({ key, id: String(id), valeur: valeur === undefined ? null : valeur }, sous ? { sous } : {}), 'liste : ' + key); derniereErreur = ''; return true; }
    catch (e) { derniereErreur = (ECR.refusLisible(e) || String((e && e.message) || e || 'inconnu')).slice(0, 300); return false; }
  };
  const SC = vm.runInNewContext(DONNEES, { Set, Object, String, Array, Number, Math })(getInvMeta, getProducts, () => D.invMeta(mg));
  const DB = {
    getInvMeta, getProducts,
    getInvCats: () => D.categoriesInventaire(mg),
    saveInvMeta: (meta, champ) => {
      const t = JSON.stringify(meta);
      if (champ) { poser('elg_inv_meta', t); return configEntree('inv_meta', champ, meta[champ] === undefined ? null : meta[champ]); }
      poser('elg_inv_meta', t);
      return ECR.fiable(ctx, 'set_config', { key: 'inv_meta', value: t }, 'configuration : inv_meta').then(() => true, () => false);
    },
    upsertInvCat: (cat) => {
      const cats = D.categoriesInventaire(mg);
      const i = cats.findIndex(c => c.id === cat.id);
      if (i >= 0) cats[i] = Object.assign({}, cats[i], cat); else cats.push(cat);
      poser('elg_inv_cats', cats);
      return configEntree('inv_cats', cat.id, i >= 0 ? cats[i] : cat);
    },
    deleteInvCat: (id) => { poser('elg_inv_cats', D.categoriesInventaire(mg).filter(c => c.id !== id)); return configEntree('inv_cats', id, null); },
    suggestColorCodes: SC.suggestColorCodes, colorCodeConflicts: SC.colorCodeConflicts, buyMax: SC.buyMax,
    autoColorCode: vm.runInNewContext('(' + S.autoColorCode + ')', { String }),
  };
  const TursoDB = { setLocalOnly: (k, v) => { poser(k, v); return true; }, lastListError: () => derniereErreur };
  const Shop = { getColorNames: () => D.nomsCouleurs(mg), colorNameToHex: (n) => D.couleurHex(mg, n) };
  // Les préférences d'affichage de la personne (staff_users[].adminPrefs) : lues dans le magasin ; l'écriture passe par
  // la page (domaine Personnel, encore dans la page) — ctx.effets.prefEcrire.
  const Staff = {
    getPref: (key, def) => {
      if (!s) return def;
      let users = []; try { users = JSON.parse(mg.get('elg_staff_users')) || []; } catch (e) { users = []; }
      const u = users.find((x) => x && x.id === s.id);
      const p = (u && u.adminPrefs) || {};
      return Object.prototype.hasOwnProperty.call(p, key) ? p[key] : def;
    },
    setPref: (key, val) => { ctx.effets.prefEcrire(key, val); return true; },
  };
  const localStorage = { getItem: (k) => mg.get(k), removeItem: (k) => mg.del(k) };
  return vm.runInNewContext(CODE, { JSON, Object, Array, Set, Map, String, Number, Math, parseInt, parseFloat, isFinite, RegExp, Promise })({
    DB, TursoDB, Shop, Staff, localStorage, CAT_LABELS: CLES.CAT_LABELS, _hp: (p) => !!droits[p], _refreshSidebarBadges: () => {} });
}

/* pont.js _liqCoeur : session, droit, puis le cœur ; un cœur de lecture sans `ok` en reçoit un ; une exception = échec. */
async function lancer(ctx, nom, args, droit) {
  if (!(await ctx.session())) return { ok: false, motif: 'session' };
  if (!(await ctx.droit(droit))) return { ok: false, motif: 'droit' };
  const finir = (r) => (!r ? { ok: false, motif: 'echec' } : (r.ok === false) ? r : Object.assign({ ok: true }, r));
  const rate = (e) => ({ ok: false, motif: 'echec', detail: String((e && e.message) || e) });
  try {
    const C = await coeurs(ctx);
    const r = C[nom].apply(null, args || []);
    if (r && typeof r.then === 'function') return r.then(finir, rate);
    return finir(r);
  } catch (e) { return rate(e); }
}

module.exports = { coeurs, lancer };
