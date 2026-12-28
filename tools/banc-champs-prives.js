'use strict';
/* LE COÛT, L'ENTREPÔT APRÈS LA CONNEXION, ET LE SEUIL À LA CRÉATION (2026-12-27) — le vrai chargement natif, un faux serveur qui dépouille fetch_all comme le vrai. */
const fs = require('fs'), path = require('path');
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + String(JSON.stringify(d)).slice(0, 400))); if (!c) ko++; };
const { Magasin, PRIV_PRODUITS } = require('../src/moteur/magasin'), E = require('../src/moteur/site-env'), D = require('../src/moteur/donnees');
const php = path.join(__dirname, '../../Sandriza/turso-proxy.php');
if (fs.existsSync(php)) { const l = /PRODUCT_PRIVATE_FIELDS = \[([^\]]*)\]/.exec(fs.readFileSync(php, 'utf8'))[1].match(/'[^']+'/g).map((x) => x.slice(1, -1));
  v('la liste des champs privés est celle du serveur', l.sort().join() === PRIV_PRODUITS.slice().sort().join(), l); }
const plein = { id: 'P1', name: 'Poncho', price: 49.99, acquisitionCost: 5, warehouseLocations: { 'TU-camel': 'A1' }, refFournisseur: 'R9', stock: { 'TU-camel': 1 } };
const nu = () => { const o = Object.assign({}, plein); PRIV_PRODUITS.forEach((k) => delete o[k]); return o; };
(async () => {
  const m = new Magasin(); let panne = true, lectures = 0;
  E.preparer = async () => ({ TursoDB: { fetchAll: async () => { m.set('elg_products', JSON.stringify([nu()])); } } }); E.instance = () => ({});
  const ctx = { magasin: m, etat: {}, session: async () => ({ id: 'x' }), ombre: { files: new Map() }, turso: async (op) => {
    if (op === 'lock_list') return { rev: 4, changes: [] };
    if (op === 'products_fetch_full') { lectures++; if (panne) throw new Error('réseau'); return { products: [plein] }; }
    return { config: {} }; } };
  const M = require('../src/moteur/domaines/memoire'), p = () => D.produits(m).find((x) => x.id === 'P1');
  await M['memoire:charger'](ctx, { prive: true });
  v('lecture en panne : le reste est chargé', p() && p().price === 49.99 && ctx.etat.__prodPrives === false, p());
  panne = false; const s = await M['memoire:suivre'](ctx);
  v('reprise au suivi, et l’écran en est averti', p().acquisitionCost === 5 && s.touche.includes('products'), [p(), s]);
  await M['memoire:suivre'](ctx); v('puis plus jamais relu pour rien', lectures === 2, lectures);
  await M['memoire:charger'](ctx, { prive: true });
  v('nouvelle connexion : coût, entrepôt et fournisseur présents', p().acquisitionCost === 5 && p().warehouseLocations['TU-camel'] === 'A1' && p().refFournisseur === 'R9', p());
  /* LE DÉMARRAGE (2026-12-27) : les trois lectures partent ENSEMBLE et s'appliquent dans l'ordre, même quand la plus lente finit la dernière. */
  { const m3 = new Magasin(), dodo = (ms) => new Promise((r) => setTimeout(r, ms)), ordre = [];
    E.preparer = async () => ({ TursoDB: { fetchAll: async () => { await dodo(300); m3.set('elg_products', JSON.stringify([nu()])); ordre.push('catalogue'); } } });
    const poser = m3.appliquerConfigPrivee.bind(m3); m3.appliquerConfigPrivee = (j) => { ordre.push('config'); poser(j); };
    const c3 = Object.assign({}, ctx, { magasin: m3, etat: {}, turso: async (op) => { if (op === 'lock_list') return { rev: 1, changes: [] }; await dodo(op === 'products_fetch_full' ? 300 : 40); return op === 'products_fetch_full' ? { products: [plein] } : { config: { photos: '[]' } }; } });
    const t0 = Date.now(); await M['memoire:charger'](c3, { prive: true }); const ms = Date.now() - t0;
    v('démarrage : les lectures partent ensemble (≈ 300 ms, pas 640)', ms < 480, ms);
    v('…appliquées dans l’ordre, coût présent', ordre.join() === 'catalogue,config' && D.produits(m3)[0].acquisitionCost === 5, [ordre, D.produits(m3)]);
    v('…et leurs temps vont au journal', ['fetch_all', 'products_fetch_full', 'admin_private_config'].every((x) => c3.etat.__charge[x] >= 0), c3.etat.__charge);
    // LES DERNIERS CHIFFRES : à la bonne personne, dans la bonne boutique (le vrai code de main.js)
    const mj = fs.readFileSync(path.join(__dirname, '../src/main.js'), 'utf8').replace(/\r\n/g, '\n'), a = mj.indexOf('const _tbCacheQui ='), z = mj.indexOf("ipcMain.handle('tableau:cache'", a);
    let qui = 'a', test = false, fichier = null;
    const o = new Function('memoireNative', 'enTest', 'fs', 'natifAllume', '_tbCacheChemin', mj.slice(a, z) + ';return { _tbCacheQui, _tbCacheLire };')(
      () => ({ get: () => (qui ? JSON.stringify({ id: qui, token: 't' }) : null) }), () => test, { promises: { readFile: async () => fichier } }, () => true, () => 'x');
    fichier = JSON.stringify({ qui: o._tbCacheQui(), r: { ok: true } });
    v('derniers chiffres : rendus à la même personne', !!(await o._tbCacheLire()));
    qui = 'b'; v('…jamais à un collègue', (await o._tbCacheLire()) === null); qui = 'a'; test = true; v('…ni d’une boutique à l’autre', (await o._tbCacheLire()) === null);
    test = false; qui = ''; fichier = JSON.stringify({ r: { ok: true } }); v('…ni sans propriétaire connu', (await o._tbCacheLire()) === null);
  }
  // LE SEUIL à la création = la quantité, comparée par le vrai calcul d'alerte
  const S = require('../src/moteur/domaines/produit-enregistrer').interne.seuilsDeCreation, vm = require('vm');
  const src = fs.readFileSync(path.join(__dirname, '../src/moteur/achats-coeur.js'), 'utf8').replace(/\r\n/g, '\n');
  const i = src.indexOf('const lowStockThreshold');
  const fin = src.indexOf('.filter(v => v.qty < v.seuil);', i), bout = src.slice(i, src.indexOf('};', fin) + 2);
  const alerte = vm.runInNewContext('(function(){const _num = (v) => (v === null || v === undefined || v === "" || isNaN(Number(v))) ? null : Number(v); const lowStockDefault = () => 10;' + bout + 'return lowStockVariants;})()');
  const f1 = { sizes: ['TU'], colors: ['camel'], stock: { 'TU-camel': 1 } }, f2 = { sizes: ['S', 'M', 'L'], colors: ['noir'], stock: { 'S-noir': 2, 'M-noir': 5, 'L-noir': 0 } };
  Object.assign(f1, S(f1)); Object.assign(f2, S(f2));
  v('taille unique, 1 pièce : seuil 1', f1.lowStock === 1 && !f1.lowStockVar && !alerte(f1).length, f1);
  v('S 2, M 5 : chacune son seuil, aucune alerte à la création', f2.lowStock === 2 && f2.lowStockVar['M-noir'] === 5 && !alerte(f2).length, [f2, alerte(f2)]);
  f2.stock['M-noir'] = 4; v('une vente : cette taille est en alerte', alerte(f2).map((x) => x.key).join() === 'M-noir', alerte(f2));
  // RÉTABLIR les fiches déjà créées
  const IP = require('../src/moteur/domaines/import-photos').interne, OP = require('../src/moteur/domaines/import-photos-publier');
  const fi = (id, cout) => ({ groupe: id, nom: id, categorie: 'manteaux', produitId: id, cout, entrepot: 'E1', stock: {}, tailles: [], couleurs: [], publication: { ok: true } });
  const lot = { id: 'L', etape: 'publication', groupes: [{ id: 'V' }, { id: 'R' }], photos: [], fiches: { V: fi('V', 5), R: fi('R', 5) } };
  Object.assign(IP, { garde: (c, f) => f(), lire: () => ({ lots: [lot] }), trouver: (o, id) => o.lots.find((l) => l.id === id) });
  D.entrepots = () => [{ id: 'E1' }];
  const serveur = [{ id: 'V', name: 'Vide', stock: { 'TU-a': 1, 'TU-b': 0 } }, { id: 'R', name: 'Ressaisie', acquisitionCost: 8, stock: { 'TU-a': 1 }, warehouseLocations: { 'TU-a': 'E9' } }], ec = [];
  const c2 = Object.assign({}, ctx, { maintenant: () => Date.now(), droit: async () => true, jeton: async () => 'x', turso: async (op, c) => {
    if (op === 'products_fetch_full') { if (serveur.panne) throw new Error('réseau'); return { products: serveur }; }
    ec.push([op, c]); if (op === 'upsert') Object.assign(serveur.find((x) => x.id === c.id), JSON.parse(c.data)); return {}; } });
  m.set('elg_products', JSON.stringify(serveur.map((x) => ({ id: x.id, name: x.name, stock: x.stock }))));
  const RT = OP['importphotos:retablir']; let rr;
  serveur.panne = true; rr = await RT(c2, 'L'); v('serveur illisible : rien n’est écrit', !rr.ok && !ec.length, rr); serveur.panne = false;
  rr = await RT(c2, 'L');
  v('la fiche vide retrouve coût et entrepôt, tailles en stock seulement', rr.corrigees.join() === 'Vide' && serveur[0].acquisitionCost === 5 && JSON.stringify(serveur[0].warehouseLocations) === '{"TU-a":"E1"}', [rr, serveur[0]]);
  v('la fiche ressaisie n’est pas touchée', ec.length === 1 && serveur[1].acquisitionCost === 8 && serveur[1].warehouseLocations['TU-a'] === 'E9', ec);
  rr = await RT(c2, 'L'); v('une seconde ouverture n’écrit rien', ec.length === 1 && !rr.corrigees.length, rr);
  console.log(ko ? '✗ ' + ko + ' faute(s)' : '✓ CHAMPS PRIVÉS : tout est juste'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('✗ ' + e.stack); process.exit(1); });
