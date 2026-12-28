'use strict';
/* BANC (2026-12-28) : le stock d'une taille ou d'une couleur retirée ne compte plus et part à l'enregistrement.
   Constat : une fiche à 1 unité (M / camel) en annonçait 53. Aucun navigateur. node tools/banc-stock-retire.js */
const ECR = require('../src/moteur/ecritures');
const envois = [];
ECR.fiable = async (ctx, op, corps) => { envois.push({ op, corps }); return { ok: true }; };
const PE = require('../src/moteur/produits-ecriture');
const ST = require('../src/moteur/domaines/stock');
const { Magasin } = require('../src/moteur/magasin');
let ko = 0;
const dire = (ok, t) => { if (!ok) ko++; console.log((ok ? '  ok ' : '  ✗  ') + t); };
const egal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const FICHE = { id: 'p1', name: 'Chemise Walla', sku: 'HAU-000001', active: true, sizes: ['M'], colors: ['camel'],
  stock: { 'M-camel': 1, 'S-camel': 20, 'L-camel': 32, 'XL-noir': -2 } };
const contexte = (p) => {
  const mg = new Magasin(); mg.set('elg_products', JSON.stringify([p]));
  return { magasin: mg, etat: {}, avis: () => {}, maintenant: () => 1798000000000, aleatoire: Math.random, effets: {},
    droit: async () => true, session: async () => ({ userId: 'u' }), jeton: async () => 'j', post: async () => ({ json: { ok: true } }), images: {} };
};
(async () => {
  dire(egal(PE.stockRetire(FICHE.stock, ['M'], ['camel']), { 'S-camel': -20, 'L-camel': -32 }), 'les variantes retirées partent, pas la précommande (négatif)');
  dire(egal(PE.stockRetire({ x: 5 }, [], []), {}), 'une fiche sans variantes n’est pas touchée');
  dire(egal(PE.stockRetire({ 'M-camel': { qty: 3 }, 'S-camel': { qty: 4 } }, ['M'], ['camel']), { 'S-camel': -4 }), 'l’ancien format { qty } est lu');

  let ctx = contexte(FICHE);
  let r = await PE.sauvegarderFiche(ctx, 'p1', { sizes: ['M'], colors: ['camel'], stock: { 'M-camel': 1 } }, { pont: true }, () => '');
  dire(r && r.ok, 'enregistrer sans rien changer réussit');
  dire(envois.length === 1 && envois[0].op === 'stock_ajuster' && egal(envois[0].corps.deltas, { 'S-camel': -20, 'L-camel': -32 }), 'et retire les 52 unités : ' + JSON.stringify(envois.map((e) => e.corps.deltas)));

  envois.length = 0; ctx = contexte(FICHE);
  await PE.sauvegarderFiche(ctx, 'p1', { sizes: ['M'], colors: ['camel'], stock: { 'M-camel': 4 } }, { pont: true }, () => '');
  dire(egal(envois[0] && envois[0].corps.deltas, { 'M-camel': 3, 'S-camel': -20, 'L-camel': -32 }), 'une quantité modifiée part avec elles');

  envois.length = 0; ctx = contexte(Object.assign({}, FICHE, { stock: { 'M-camel': 1 } }));
  await PE.sauvegarderFiche(ctx, 'p1', { sizes: ['M'], colors: ['camel'], stock: { 'M-camel': 1 } }, { pont: true }, () => '');
  dire(envois.length === 0, 'une fiche saine n’envoie rien de plus');

  const op = 'stock:produits';
  const l = op ? await ST[op](contexte(FICHE), {}) : null, li = l && (l.lignes || []).find((x) => x.id === 'p1' || x.sku === 'HAU-000001' || x.unites !== undefined);
  dire(!!li && li.unites === 1, 'la liste (' + op + ') affiche ' + (li ? li.unites : '?') + ' unité');
  process.exitCode = ko ? 1 : 0;
})();
