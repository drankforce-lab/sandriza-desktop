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
/* imprimantes:tester (pont.js imprimantesTester → admin.js _paTest, copié dans IO.DOCS) : même droit, même verdict
   (« ok » une fois le test envoyé ; sans imprimante choisie, l'avis du site le dit). En mode natif, la page d'impression
   ne reçoit que la MARQUE (instantané), seule clé que _paTest lit. */
ops['imprimantes:tester'] = async (ctx, genre) => {
  if (!(await ctx.session())) return non('session');
  if (!(await ctx.droit('config-shipping:edit'))) return non('droit');
  const f = ctx.effets && ctx.effets.impressionCorps;
  if (!f) return non('indisponible');
  const IP = require('../impression-page');
  // les AVIS du test (« Choisissez d'abord une imprimante ») reviennent au moteur, qui les rend par son canal d'avis
  let corps = 'var _av=[];var Toast={show:function(m,g,d){_av.push([String(m||""),g||"",d==null?null:d])}};'
    + IP.corpsDocument(IO.DOCS, null, {}, 'await _paTest(' + JSON.stringify(String(genre || '')) + ');return {ok:true,__avis:_av}', {});
  if (ctx.natif) corps = IP.corpsAvecStockage({ elg_brand_name: ctx.magasin.get('elg_brand_name') }, corps);
  let r = null;
  try { r = await f(corps); } catch (e) { r = null; }
  if (!r) return non('echec');
  for (const a of r.__avis || []) { try { if (ctx.avis) ctx.avis(a[0], a[1], a[2]); } catch (e) {} }
  return { ok: r.ok === true };
};
/* imprimantes:choisir (pont.js → PrintAgent.pickPrinter : une boîte DESSINÉE DANS LA PAGE). Sans page, le choix se fait là
   où les fenêtres natives le font déjà : la fenêtre Imprimantes (liste + définir, sur place) — ouverte par la coquille.
   NATIF SEULEMENT (index.js NATIF_SEUL) : avec une page, la page garde sa boîte. Aucune fenêtre native n'appelle plus ce
   geste (elles proposent la liste) ; il reste pour qui l'appellerait. Le choix n'est pas rendu : il est fait dans la fenêtre. */
ops['imprimantes:choisir'] = async (ctx) => {
  if (!(await ctx.session())) return non('session');
  if (!(await ctx.droit('config-shipping:edit'))) return non('droit');
  const f = ctx.effets && ctx.effets.appelCoquille; if (!f) return non('indisponible');
  try { await f('menu:action', 'imprimantes'); } catch (e) { return non('echec'); }
  return { ok: true, choisie: '' };
};
module.exports = ops;
