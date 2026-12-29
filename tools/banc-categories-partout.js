'use strict';
/* UNE CATÉGORIE AJOUTÉE SUIT PARTOUT (2026-12-28, sa demande) — le vrai moteur, un magasin avec « Ensembles », sans réseau. Refuse aussi le
   retour d'une liste de catégories écrite en dur. */
const fs = require('fs'), path = require('path'), M = require('../src/moteur/index'), D = require('../src/moteur/donnees'), CLES = require('../src/moteur/cles.json');
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + JSON.stringify(d === undefined ? null : d).slice(0, 400))); if (!c) ko++; };
const base = [['robes', 'Robes', 'ROB'], ['hauts', 'Tops maison', 'HAU'], ['accessoires', 'Accessoires', 'ACC']].map((x) => ({ id: 'ic_' + x[0], catKey: x[0], name: x[1], code: x[2] }));
const S = { elg_inv_cats: JSON.stringify(base.concat([{ id: 'ic_ensemble', catKey: 'ensemble', name: 'Ensembles', nameEN: 'Sets', code: 'ENS', color: '#888' }])) };
const mg = { get: (k) => (k in S ? S[k] : null), set: (k, x) => { S[k] = x; }, del: (k) => { delete S[k]; } };
const etat = {}, ctx = { magasin: mg, etat, session: async () => ({ id: 'a', role: 'admin' }), droit: async () => true, maintenant: () => Date.now(), post: async () => ({ ok: false, status: 0 }), turso: async () => ({ ok: true, lots: [] }), images: {}, avis() {} };
const dit = (r) => JSON.stringify(r || {});
(async () => {
  let r = await M.executer('produit:contexte', [], ctx); v('fiche produit : « Ensembles » offerte, un nom changé suit', /"ensemble"/.test(dit(r.categories)) && /Tops maison/.test(dit(r.categories)), r.categories || r);
  r = await M.executer('importphotos:etat', [], ctx); 
  const ops = M.liste().filter((o) => /^importphotos:/.test(o));
  v('importation de photos : offerte', /"ensemble"/.test(dit(r && r.categories)), { r, ops });
  v('numéro d’article ENS-000001', D.prochainSku(mg, 'ensemble') === 'ENS-000001', D.prochainSku(mg, 'ensemble'));
  v('un lot « ensemble » prend cette catégorie d’office', D.categorieEnsemble() === 'ensemble', D.categorieEnsemble());
  for (const op of ['fournisseur:contexte', 'config:accueil:donnees', 'config:nav:donnees', 'config:livraison:donnees', 'produit:apercu', 'code:contexte', 'objectifs:donnees', 'atelier:donnees', 'import:contexte', 'promo:contexte', 'promotion:contexte', 'grandesOccasions:lire', 'stock:produits', 'produits:liste', 'archives:lire', 'livraison:lire']) {
    if (!M.a(op)) continue; let q; try { q = await M.executer(op, [{}], ctx); } catch (e) { q = { motif: String(e) }; }
    if (!q || q.ok !== true) { console.log('  · ' + op + ' : non joué (' + ((q && q.motif) || '?') + ')'); continue; }
    if (!/categor|cats/.test(dit(q))) { console.log('  · ' + op + ' : sans liste'); continue; }
    v(op, /ensemble/i.test(dit(q)), Object.keys(q));
  }
  v('objectifs et Atelier', D.avecCategories([{ cle: 'robes', nom: 'Robes' }]).some((c) => c.cle === 'ensemble') );
  S.elg_inv_cats = JSON.stringify(base); await M.executer('produit:contexte', [], ctx); v('catégorie retirée : elle disparaît partout', !('ensemble' in CLES.CAT_LABELS));
  const dur = []; const lire = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => { const p = path.join(d, e.name); if (e.isDirectory()) return lire(p); if (/\.js$/.test(p) && /CAT_LABELS\s*=\s*\{\s*robes/.test(fs.readFileSync(p, 'utf8').replace(/_NAV_CAT_LABELS = \{/, '')) ) dur.push(p); });
  lire(path.join(__dirname, '../src')); v('aucune liste écrite en dur dans l’application', !dur.length, dur);
  console.log(ko ? '✗ ' + ko + ' faute(s)' : '✓ LES CATÉGORIES SUIVENT PARTOUT'); process.exit(ko ? 1 : 0);
})();
