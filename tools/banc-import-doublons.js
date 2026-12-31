'use strict';
/* LES DOUBLONS À LA LECTURE D'UN FICHIER (2026-12-31) — vrai domaine et vraies fonctions de la fenêtre ; réseau coupé, rien n'est écrit. */
const fs = require('fs'), path = require('path'), vm = require('vm'), M = require('module');
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + JSON.stringify(d))); if (!c) ko++; };
const URLP = 'https://www.alibaba.com/product-detail/bague_1.html';
let PRODUITS = [
  { id: 'p1', name: 'Bague ovale', sku: 'ACC-000002', supplierId: 'lib', refFournisseur: '4602034', sourceFournisseur: URLP },
  { id: 'p2', name: 'Autre maison', sku: 'ACC-9', supplierId: 'autre', refFournisseur: '1610018' }];
const FICHES = [{ id: 'f1', fournisseurId: 'lib', statut: 'a_verifier', fiche: { nom: 'Créole', ref: '1605033' } }, { id: 'f2', fournisseurId: 'lib', statut: 'creee', fiche: { nom: 'Vendue', ref: '3600001' } }];
const l0 = M._load; M._load = function (n, ...r) {
  if (n === '../site-env') return { instance: () => () => ({}), preparer: async () => ({ Pont: { importFiches: () => ({ ok: true, fiches: FICHES }) } }) };
  if (n === '../donnees') return { produits: () => PRODUITS };
  return l0.call(this, n, ...r); };
const D = require('../src/moteur/domaines/import');
const ctx = { session: async () => true, magasin: {}, etat: {} };
const src = fs.readFileSync(path.join(__dirname, '../src/fenetres/import.js'), 'utf8').replace(/\r\n/g, '\n');
const a = src.indexOf('  function fiDoublons(){'), z = src.indexOf('  function fiLire(fichier){', a);
(async () => {
  const q = (o) => D['import:doublons'](ctx, o);
  let r = await q({ fournisseurId: 'lib', lignes: [{ ref: '4602034' }, { ref: ' 460-2034 ' }, { ref: '1605033' }, { ref: '1610018' }, { ref: '3600001' }, { ref: '9999999' }, { ref: '' }, { ref: '12' }] });
  v('article déjà créé : reconnu, même écrit autrement', r.ok && r.lignes[0].sku === 'ACC-000002' && r.lignes[1].id === 'p1', r);
  v('fiche en attente : reconnue', r.lignes[2] && r.lignes[2].type === 'attente', r.lignes[2]);
  v('même référence chez un AUTRE fournisseur : pas un doublon', r.lignes[3] === null, r.lignes[3]);
  v('article supprimé, référence neuve, vide ou trop courte : retenus', r.lignes.slice(4).every((x) => x === null), r.lignes.slice(4));
  r = await q({ fournisseurId: 'lib', lignes: [{ ref: '4602035' }, { ref: '', url: URLP + '?spm=1' }] });
  v('adresse sûre : reconnue ; autre variante sans adresse : retenue', r.lignes[0] === null && r.lignes[1] && r.lignes[1].id === 'p1', r.lignes);
  ctx.etat.__prodPrives = false; r = await q({ fournisseurId: 'lib', lignes: [] }); v('données privées absentes : dit', r.incomplet === true, r); ctx.etat = {};
  const FI = { gen: 1, src: 'lib', lignes: ['4602034', '9999999', '1605033'].map((ref) => ({ ref, sel: true, cands: [], choix: null })) };
  const s = { FI, appeler: async (op, p) => JSON.parse(JSON.stringify(await D[op](ctx, p[0]))) };
  vm.runInNewContext(src.slice(a, z).replace(/\$\{T\("([^"]*)"\)\}/g, '$1') + '\nthis.f=fiDoublons;this.d=fiDitDoublons;', s);
  const n = await s.f(); v('fenêtre : 2 lignes ignorées, l’autre cochée', n === 2 && FI.lignes.map((x) => x.sel).join() === 'false,true,false', FI.lignes);
  v('et c’est dit', /2 lignes ignorées/.test(s.d()), s.d());
  FI.lignes[0].sel = true; FI.lignes[0].force = true; await s.f(); v('recochée à la main : reste retenue', FI.lignes[0].sel === true);
  // Alibaba : une ligne trouvée par SA référence ne se compare pas par l'adresse partagée
  FI.lignes[1].cands = [{ url: URLP, parRef: true }]; FI.lignes[1].choix = 0; await s.f(); v('variante d’une fiche partagée : retenue', FI.lignes[1].sel === true && !FI.lignes[1].doublon, FI.lignes[1]);
  FI.lignes[0].force = false; await s.f(); PRODUITS = []; await s.f(); v('article supprimé depuis : la ligne revient', FI.lignes[0].sel === true && !FI.lignes[0].doublon);
  s.appeler = async () => ({ ok: false }); await s.f(); v('vérification impossible : rien ne change, et c’est dit', FI.lignes[1].sel === true && /pas pu/.test(s.d()), s.d());
  console.log(ko ? '✗ ' + ko + ' faute(s)' : '✓ DOUBLONS : tout est juste'); process.exit(ko ? 1 : 0);
})();
