'use strict';
/* ══ LE DOMAINE INVMETA (étape 2) — pont.js invmeta* : les mêmes arguments, les cœurs du site rejoués (../invmeta.js) ══ */
const { lancer } = require('../invmeta');
const im = (ctx, nom, args) => lancer(ctx, nom, args, 'inventory');

module.exports = {
  'invmeta:donnees': (ctx) => im(ctx, '_invMetaDonneesCoeur', []),
  'invmeta:sizeAdd': (ctx, a) => im(ctx, '_invMetaSizeAddCoeur', [String((a && a.text) || '')]),
  'invmeta:sizeRemove': (ctx, a) => im(ctx, '_invMetaSizeRemoveCoeur', [String((a && a.sz) || '')]),
  'invmeta:attrAdd': (ctx, a) => im(ctx, '_invMetaAttrAddCoeur', [a && a.type, a && a.key, a && a.label, a && a.labelEN]),
  'invmeta:attrRemove': (ctx, a) => im(ctx, '_invMetaAttrRemoveCoeur', [a && a.type, a && a.key]),
  'invmeta:labelAdd': (ctx, a) => im(ctx, '_invMetaLabelAddCoeur', [a && a.fr, a && a.en, a && a.color]),
  'invmeta:labelRemove': (ctx, a) => im(ctx, '_invMetaLabelRemoveCoeur', [String((a && a.key) || '')]),
  'invmeta:colorAdd': (ctx, a) => im(ctx, '_invMetaColorAddCoeur', [a && a.name, a && a.hex]),
  'invmeta:colorEdit': (ctx, a) => im(ctx, '_invMetaColorEditCoeur', [a && a.original, a && a.name, a && a.hex]),
  'invmeta:colorRemove': (ctx, a) => im(ctx, '_invMetaColorRemoveCoeur', [String((a && a.name) || '')]),
  'invmeta:codeSave': (ctx, a) => im(ctx, '_invMetaCodeSaveCoeur', [a && a.name, a && a.code]),
  'invmeta:codesAssign': (ctx) => im(ctx, '_invMetaCodesAssignCoeur', []),
  'invmeta:colorSearch': (ctx, a) => im(ctx, '_invMetaColorSearchCoeur', [String((a && a.name) || '')]),
  'invmeta:colToggle': (ctx, a) => im(ctx, '_invMetaColToggleCoeur', [String((a && a.key) || '')]),
  'invmeta:colMove': (ctx, a) => im(ctx, '_invMetaColMoveCoeur', [String((a && a.key) || ''), Number((a && a.dir) || 0)]),
  'invmeta:reachatSave': (ctx, a) => im(ctx, '_invMetaReachatSaveCoeur', [a && a.lowStockDefault, a && a.buyMax]),
  'invmeta:catSave': (ctx, a) => im(ctx, '_invMetaCatSaveCoeur', [a || {}]),
  'invmeta:catDelete': (ctx, a) => im(ctx, '_invMetaCatDeleteCoeur', [String((a && a.id) || '')]),
};
