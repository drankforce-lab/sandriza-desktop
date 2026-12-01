'use strict';
/* ══ LES IMPRIMANTES ET LES ÉTIQUETTES (étape 8.3) ══
   Les portes de pont.js (imprimantes:etat, :liste, :definir, etiquettes:lisibilite, :planche), copiées TELLES QUELLES
   (tools/impression-ops-generer.js → impression-ops.js), exécutées là où vit PrintAgent : la page d'impression native en
   mode natif, la page du site sinon (effet impressionCorps). La session et les droits sont jugés ICI, par le moteur, et
   passés en instantané (_session, _droit, _non). ⚠ Restent hors du moteur : imprimantes:choisir (une boîte dessinée dans
   la page) et imprimantes:tester (Admin). */
const IO = require('../impression-ops');
const { non } = require('../outils');

const porte = (nom) => async (ctx, ...args) => {
  if (!(await ctx.session())) return non('session');
  const f = ctx.effets && ctx.effets.impressionCorps;
  if (!f) return non('indisponible');
  const d = {};
  for (const p of IO.DROITS) d[p] = !!(await ctx.droit(p));
  const corps = 'var _d=' + JSON.stringify(d) + ';var _session=function(){return true};var _droit=function(p){return !!_d[p]};'
    + 'var _non=function(m){return {ok:false,motif:m}};\n' + IO.TEXTE + '\nreturn await ' + nom + '.apply(null,' + JSON.stringify(args) + ');';
  let r = null;
  try { r = await f(corps); } catch (e) { r = null; }
  return r || non('echec');
};

const ops = {};
for (const [op, nom] of Object.entries(IO.OPS)) ops[op] = porte(nom);
module.exports = ops;
