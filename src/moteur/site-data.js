'use strict';
/* ══ LES AIDES DE DONNÉES DU SITE, RECOPIÉES À L'OCTET PRÈS (cles.json SRC, tirées de data.js et pont.js) ══
   Codes couleur, SKU de variante, seuils de réachat, pagination des listes. Elles sont ÉVALUÉES ici, sur le magasin de
   l'opération (ce que le site lit dans localStorage : elg_inv_meta passe par donnees.invMeta). Le banc refuse si le site
   change sans que cles.json suive — elles ne peuvent pas dériver. */
const vm = require('vm');
const CLES = require('./cles.json');
const D = require('./donnees');
const S = CLES.SRC;

const CODE = `(function (_invMetaLue) {
  const _colorKey = ${S.colorKey};
  const autoColorCode = ${S.autoColorCode};
  const colorCode = ${S.colorCode};
  const variantSku = ${S.variantSku};
  const _num = ${S.num};
  const lowStockDefault = () => { const n = _num(_invMetaLue().lowStockDefault); return (n !== null && n >= 0) ? n : 10; };
  const lowStockThreshold = ${S.lowStockThreshold};
  const validStockKeys = ${S.validStockKeys};
  const lowStockVariants = ${S.lowStockVariants};
  const DB = { variantSku };
  const _skuCle = ${S.skuCle};
  const _varianteDuCode = ${S.varianteDuCode};
  return { colorCode, variantSku, lowStockDefault, lowStockThreshold, validStockKeys, lowStockVariants, skuCle: _skuCle, varianteDuCode: _varianteDuCode };
})`;
const fabrique = vm.runInNewContext(CODE, { Object, String, Number, Array, Set, Math, JSON, parseInt });

/** Les aides, liées au magasin d'une opération. */
const aides = (mg) => fabrique(() => D.invMeta(mg));

/* L'ACCÈS ANTICIPÉ (paliers.js), sur le magasin et à l'HEURE DU MOTEUR (ctx.maintenant : le banc la fige). */
const PALIERS = `(function () {
  const DEFAUT_PALIERS = ${S.palDefaut};
  const MAX = ${S.palMax};
  const _borner = ${S.palBorner};
  const reglages = ${S.palReglages};
  const finAnticipeMs = ${S.finAnticipeMs};
  const enAccesAnticipe = ${S.enAccesAnticipe};
  const _jourLocal = ${S.jourLocal};
  const datePublique = ${S.datePublique};
  return { reglages, finAnticipeMs, enAccesAnticipe, datePublique };
})`;
const SKUPAD6 = vm.runInNewContext('(' + S.skuPad6 + ')', { String });
function paliers(mg, maintenant) {
  const D0 = Date;
  class DateMoteur extends D0 { constructor(...a) { if (a.length) super(...a); else super(maintenant()); } static now() { return maintenant(); } }
  const localStorage = { getItem: (k) => mg.get(k) };
  return vm.runInNewContext(PALIERS, { JSON, Array, Math, parseFloat, parseInt, isFinite, Number, String, Date: DateMoteur, localStorage })();
}

const PAGE = vm.runInNewContext(`({ _pageDemandee: ${S.pageDemandee}, _couper: ${S.couper}, _qTient: ${S.qTient} })`, { Math, String, parseInt });

/* LES REGISTRES DE L'INVENTAIRE (admin.js), sur le magasin : ventes à rabais du comptoir, marchandise endommagée. */
const REGISTRES = `(function () {
  const _posArr = ${S.posArr};
  const _posRegistreRabais = ${S.posRegistreRabais};
  const _getReturnRequests = ${S.getReturnRequests};
  const _getDamagedInventoryRows = ${S.getDamagedInventoryRows};
  return { _posRegistreRabais, _getDamagedInventoryRows };
})`;
function registres(mg) {
  const liste = (k) => { try { return JSON.parse(mg.get(k)) || []; } catch (e) { return []; } };
  const DB = { getOrders: () => liste('elg_orders'), getInvoiceById: (id) => liste('elg_invoices').find((i) => i.id === id),
    getReturnArchive: () => liste('elg_return_requests_archive') };
  const localStorage = { getItem: (k) => mg.get(k) };
  return vm.runInNewContext(REGISTRES, { JSON, Array, Math, Object, Date, String, DB, localStorage })();
}

/* LES RAPPORTS IMPRIMABLES (pont.js) : la fonction du SITE, rejouée telle quelle. La session et le droit sont vérifiés
   avant par le moteur ; le registre vient du moteur (déjà calculé) ; l'impression est confiée à `imprimer`. L'heure est
   celle du moteur (le banc la fige). */
function rapport(nom, resultat, imprimer, maintenant) {
  const D0 = Date;
  class DateMoteur extends D0 { constructor(...a) { if (a.length) super(...a); else super(maintenant()); } static now() { return maintenant(); } }
  const Admin = { _printOrderDoc: imprimer, _getDamagedInventoryRows: () => [] };
  const bac = { String, Date: DateMoteur, Admin, _session: () => true, _invLire: () => true, _non: (m) => ({ ok: false, motif: m }),
    stockRabaisComptoir: () => resultat, stockEndommages: () => resultat };
  return vm.runInNewContext('(' + (nom === 'rabais' ? S.rapportRabais : S.rapportEndommages) + ')', bac);
}

module.exports = { aides, paliers, registres, rapport, skuPad6: SKUPAD6, pageDemandee: PAGE._pageDemandee, couper: PAGE._couper, qTient: PAGE._qTient };
