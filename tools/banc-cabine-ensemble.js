'use strict';
/* LA CABINE D'ESSAYAGE EST FACULTATIVE POUR UN ENSEMBLE (2026-12-29) — la vraie garde du moteur et la vraie règle de la fenêtre. */
const C = require('../src/moteur/cabine'), fs = require('fs'), path = require('path');
let ko = 0, n = 0; const v = (nom, c, d) => { n++; if (!c) { ko++; console.log('  ✗ ' + nom + ' → ' + JSON.stringify(d)); } };
let appels = 0; const U = (x) => 'https://photos.sandriza.com/' + x + '.webp', ens = { pieces: [{ nom: 'veste', face: U('a') }, { nom: 'pantalon', face: U('b') }] };
const fiches = [{ id: 'e', category: 'ensembles', image: U('f'), photoDos: U('d'), ensemble: ens }, { id: 'h', category: 'hauts', image: U('f'), photoDos: U('d'), ensemble: ens }];
const m = new Map([['elg_products', JSON.stringify(fiches)]]);
const ctx = { etat: {}, magasin: { get: (k) => m.get(k), set: (k, x) => m.set(k, x) }, fichierSite: async () => { throw new Error('404'); },
  post: async () => { appels++; return { status: 200, json: { ok: true, pret: false, aFaire: 2, mannequin: 'm1' } }; } };
(async () => {
  const f = { image: U('n'), photoDos: U('dn'), name: 'X' };
  let r = await C.cabineGarde(ctx, Object.assign({ category: 'ensembles' }, f), null); v('catégorie Ensembles : rien d’exigé, aucun appel', r === null && !appels, r);
  r = await C.cabineGarde(ctx, Object.assign({ category: 'hauts', ensemble: ens }, f), null); v('ensemble rangé ailleurs : rien d’exigé', r === null && !appels, r);
  r = await C.cabineGarde(ctx, Object.assign({ category: 'hauts' }, f), 'h'); v('modification sans renvoyer les pièces : toujours un ensemble', r === null && !appels, r);
  r = await C.cabineGarde(ctx, Object.assign({ category: 'hauts', ensemble: null }, f), 'h'); v('ensemble défait et photos changées : la cabine est exigée', r && r.motif === 'cabine_requise', r);
  r = await C.cabineGarde(ctx, Object.assign({ category: 'robes' }, f), null); v('un vêtement simple : toujours exigée', r && r.motif === 'cabine_requise', r);
  v('la cabine reste offerte pour un ensemble', C.cabineRequise('ensembles', 'X') === true, 0);
  const t = fs.readFileSync(path.join(__dirname, '../src/fenetres/produit.js'), 'utf8').replace(/\r\n/g, '\n'), i = t.indexOf('  function cabEnsemble()'), src = t.slice(i, t.indexOf('  function majCabine(', i)).replace(/\\\\/g, '\\');
  const F = (E, cat, dos) => new Function('ENS', 'val', 'CAB', 'cabSansDos', 'cabEnBoutique', 'cabInchangee', src + '; return cabExigee();')(E, () => cat, { t: { ok: true, requise: true, ouverte: true } }, () => !dos, () => false, () => false);
  v('la fenêtre : ensemble coché ou catégorie Ensembles, non ; robe, oui', !F(ens, 'hauts', 1) && !F(null, 'ensembles', 1) && F(null, 'robes', 1) && !F(null, 'robes', 0), 0);
  console.log(ko ? '✗ ' + ko + ' / ' + n : '✓ ' + n + ' contrôles : cabine facultative pour un ensemble'); process.exit(ko ? 1 : 0);
})();
