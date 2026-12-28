'use strict';
/* BANC (2026-12-28) : deux articles ne portent pas le même nom — ni à l'enregistrement, ni proposé par l'IA. Aucun navigateur, aucun
   appel réel (faux serveur d'écriture). node tools/banc-noms-pris.js */
const N = require('../src/moteur/noms-produits');
let ko = 0; const dire = (o, t) => { if (!o) ko++; console.log((o ? '  ok ' : '  ✗  ') + t); };
const P = [{ id: 'a', name: 'Cape Kenauk', sku: 'MV-1', stock: {} }, { id: 'b', name: 'Cape Kenauk', sku: 'MV-2', stock: {} }, { id: 'c', name: 'Jean 501', stock: {} }];
const mg = { get: (k) => (k === 'elg_products' ? JSON.stringify(P) : null), lire: (k) => (k === 'elg_products' ? P : null), prives: P };
[['Cape Kenauk', 'cape  KENAUK', true], ['Cape Kenauk', 'Kenauk, cape', true], ['Cape Kenauk', 'Cape Kénauk', true], ['Cape Kenauk', 'Cape Kenauq', true], ['Cape Kenauk', 'Capes Kenauk', true],
  ['Cape Kenauk', 'Cape Tadoussac', false], ['Jean 501', 'Jean 502', false], ['Robe Alizé', 'Robe Céleste', false], ['Collier pendentif blanc', 'Collier pendentif noir', false], ['', '', false]]
  .forEach(([a, b, v]) => dire(N.semblables(a, b) === v, `« ${a} » / « ${b} » : ${v ? 'semblables' : 'distincts'}`));
dire((N.dejaPris(mg, 'Cape Kenauk', '') || {}).id === 'a', 'un nom porté est trouvé');
dire(N.dejaPris(mg, 'Jean 501', 'c') === null, 'un article ne se gêne pas lui-même');
const ia = N.pourIa(mg, '', ['Veste Tadoussac']);
dire(/Kenauk/.test(ia.regle) && /Tadoussac/.test(ia.regle), 'la consigne nomme les noms pris, ceux du lot compris');
dire(ia.pris('Poncho Kenauk') && ia.pris('Robe Tadoussac') && !ia.pris('Cape Mistral'), 'l’IA ne reprend pas un nom propre, même sur une autre pièce');
dire(N.pourIa({ get: () => null, lire: () => null, prives: [] }, '', []).regle === '', 'boutique vide : consigne inchangée');
(async () => {
  const DEC = require('../src/moteur/domaines/produit-decrire')['produit:decrire'];
  const essai = async (noms) => { const vus = []; const r = await DEC({ session: async () => true, droit: async () => true, magasin: mg, jeton: async () => '',
    images: { versJpeg: async (s) => s }, post: async (f, c) => { vus.push(c.consigne); return { json: { ok: true, structure: { nom: noms[Math.min(vus.length, noms.length) - 1], description: 'Une coupe nette.' } } }; } },
  { imageDataUrl: 'data:image/jpeg;base64,AA', avecNom: true }); return { r, vus }; };
  let x = await essai(['Cape Mistral']); dire(x.vus.length === 1 && x.r.nom === 'Cape Mistral' && !x.r.nomPris, 'nom libre : une seule demande');
  x = await essai(['Cape Kenauk', 'Cape Mistral']); dire(x.vus.length === 2 && x.r.nom === 'Cape Mistral' && !x.r.nomPris && /« Cape Kenauk » est déjà pris/.test(x.vus[1]), 'nom pris : redemandé');
  x = await essai(['Cape Kenauk']); dire(x.vus.length === 3 && x.r.nomPris === true, 'toujours pris : trois demandes au plus, et c’est dit');
  const ENR = require('../src/moteur/domaines/produit-enregistrer')['produit:enregistrer'];
  const enr = async (id, name) => { try { return await ENR({ session: async () => true, droit: async () => true, magasin: mg }, id, { name }); } catch (e) { return { motif: 'exception', detail: e.message }; } };
  let r = await enr(null, 'Cape Kenauk'); dire(r.motif === 'nom_pris' && r.nom === 'Cape Kenauk' && r.sku === 'MV-1', 'création sous un nom pris : refusée');
  r = await enr('c', 'cape kenauk'); dire(r.motif === 'nom_pris', 'renommer vers un nom pris : refusé');
  r = await enr('b', 'Cape Kenauk'); dire(r.motif === 'prix_invalide', 'doublon d’avant, nom inchangé : pas bloqué par son nom');
  r = await enr('b', 'Cape Mistral'); dire(r.motif === 'prix_invalide', 'doublon renommé : accepté');
  process.exitCode = ko ? 1 : 0;
})();
