#!/usr/bin/env node
'use strict';
/* LE NUMÉRO (SKU) SUIT LA CATÉGORIE (2026-12-28, sa capture : HAU-000001 resté sur un article passé dans Manteaux). Sans réseau ni navigateur.
   Prouve : nouveau numéro à l'enregistrement ; l'ancien reste lié (étiquette lisible, jamais redonné) ; retour en arrière ; numéro maison et
   catégorie sans code intacts ; numéro pris entre-temps par un autre poste → le premier libre du serveur. */
const { Magasin } = require('../src/moteur/magasin');
const D = require('../src/moteur/donnees'), SD = require('../src/moteur/site-data'), PE = require('../src/moteur/produits-ecriture');
let n = 0, ko = 0; const v = (t, c, d) => { n++; if (!c) ko++; console.log((c ? '  ✓ ' : '  ✗ ') + t + (c ? '' : '  → ' + JSON.stringify(d))); };
const mg = new Magasin();
const poser = (l) => mg.set('elg_products', JSON.stringify(l));
const A = { id: 'a', sku: 'HAU-000001', name: 'Veste Odalia', category: 'hauts', sizes: ['M'], colors: ['Noir'], stock: { 'M-Noir': 1 } };
const B = { id: 'b', sku: 'MAN-000001', category: 'manteaux', sizes: ['M'], colors: ['Noir'] };
(async () => {
  poser([A, B]);
  const neuf = D.skuPour(mg, A, 'manteaux');
  v('hauts → manteaux : premier numéro libre de Manteaux', neuf === 'MAN-000002', neuf);
  v('même catégorie : numéro gardé', D.skuPour(mg, A, 'hauts') === 'HAU-000001');
  v('déjà en base dans Manteaux avec un numéro HAU : corrigé', D.skuPour(mg, Object.assign({}, A, { category: 'manteaux' }), 'manteaux') === 'MAN-000002');
  v('numéro maison : gardé', D.skuPour(mg, { id: 'x', sku: 'XYZ-12' }, 'manteaux') === 'XYZ-12');
  v('catégorie sans code : gardé', D.skuPour(mg, A, 'inconnue') === 'HAU-000001');
  const code = SD.aides(mg).variantSku(A, 'M', 'Noir');
  const A2 = Object.assign({}, A, { category: 'manteaux', sku: neuf, skuAnciens: ['HAU-000001'] });
  poser([A2, B]);
  const s = SD.aides(mg).varianteDuCode(code, D.produits(mg));
  v('ancienne étiquette scannée : le bon article, avec son numéro actuel', s && s.p.id === 'a' && s.p.sku === neuf && s.cle === 'M-Noir', s);
  const s2 = SD.aides(mg).varianteDuCode(SD.aides(mg).variantSku(A2, 'M', 'Noir'), D.produits(mg));
  v('nouvelle étiquette scannée : le même article', s2 && s2.p.id === 'a', s2);
  v('l’ancien numéro n’est jamais redonné', D.prochainSku(mg, 'hauts') === 'HAU-000002', D.prochainSku(mg, 'hauts'));
  v('retour à Hauts : il reprend son ancien numéro', D.skuPour(mg, A2, 'hauts') === 'HAU-000001');
  // un autre poste a pris MAN-000002 : le serveur refuse une fois et donne le premier libre
  poser([A, B]);
  const envois = [];
  const ctx = { magasin: mg, etat: {}, effets: new Proxy({}, { get: () => () => {} }), avis: () => {}, maintenant: () => 1, journalEcritures: null,
    turso: async (op, c) => { if (op !== 'upsert') return { ok: true }; envois.push(JSON.parse(c.data)); if (envois.length === 1) { const e = new Error('HTTP 409'); e.status = 409; e.data = { error: 'sku_pris', libre: 'MAN-000007' }; throw e; } return { ok: true }; } };
  let r; try { r = await PE.sauvegarderFiche(ctx, 'a', { name: A.name, category: 'manteaux', sku: neuf, skuAnciens: ['HAU-000001'] }, { pont: true }, null); } catch (e) { r = String(e.stack); }
  const p = D.produit(mg, 'a');
  v('numéro pris par un collègue : repris avec le premier libre du serveur', r && r.ok && envois.length === 2 && envois[1].sku === 'MAN-000007' && p.sku === 'MAN-000007' && p.skuAnciens[0] === 'HAU-000001', { r, envois });
  console.log(ko ? '\n✗ ' + ko + ' faute(s)' : '\n✓ NUMÉRO ET CATÉGORIE : ' + n + ' vérifications justes'); process.exit(ko ? 1 : 0);
})();
