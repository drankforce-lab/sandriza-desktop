'use strict';
/* LES RÉFÉRENCES DÉJÀ CONNUES D'ABORD (2026-12-31) — vrai collecteur, vraie file de la fenêtre, réseau COUPÉ : rien ne part vers Alibaba. */
const fs = require('fs'), os = require('os'), path = require('path'), M = require('module'), vm = require('vm');
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + JSON.stringify(d))); if (!c) ko++; };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'refs-')), site = 'https://essai.en.alibaba.com', fiche = 'https://www.alibaba.com/product-detail/x_1.html';
const x = (r) => ({ url: fiche, titre: 'Ring', prix: '1.00', image: '', variante: r });
fs.writeFileSync(path.join(dir, 'refs-fournisseurs.json'), JSON.stringify({ [site]: { t: Date.now(), vus: [fiche], idx: { 4602034: x('4602034'), 4603221: x('4603221') }, carac: { [fiche]: { lignes: [] } } } }));
const l0 = M._load; M._load = function (n, ...r) { return n === 'electron' ? { app: { getPath: () => dir } } : l0.call(this, n, ...r); };
let appels = 0; global.fetch = async () => { appels++; throw new Error('réseau coupé'); };
const C = require('../src/import-fournisseur');
(async () => {
  const r = await C.chercherRef({ site, refs: ['4603214', '4603221', '4602034'] });
  v('les références connues sont dites, sans une requête', r.ok && r.connues.join() === '4603221,4602034' && r.lues === 1 && appels === 0, [r, appels]);
  const u = await C.chercherRef({ site, ref: '4602034', mots: ['ring'] });
  v('une référence connue ne relit ni la vitrine ni la fiche', u.ok && u.trouve && u.variante === '4602034' && appels === 0, [u, appels]);
  // la vraie file de la fenêtre
  const src = fs.readFileSync(path.join(__dirname, '../src/fenetres/import.js'), 'utf8').replace(/\r\n/g, '\n'), a = src.indexOf('  function fiChercher(reprise){'), z = src.indexOf('  function mettreEnPause(){', a);
  const code = src.slice(a, z).replace(/\$\{T\("([^"]*)"\)\}/g, '$1');
  const essai = async (bloqueA) => {
    const ordre = [], su = new Set(['r3', 'r5']), FI = { gen: 0, src: 's', lignes: ['r1', 'r2', 'r3', 'r4', 'r5'].map((ref) => ({ ref, sel: true })) };
    const s = { FI, PAUSE_T: null, P: { importFournisseur: {} }, console, clearTimeout, configures: () => [1], fournisseur: () => ({ site }), domaine: () => 'essai.en.alibaba.com', dessiner() {}, dire() {}, mettreEnPause() { FI.fini = 'pause'; FI.enCours = false; }, deciderLigne(l) { l.etat = 'trouve'; },
      appeler: async (op, q) => ({ ok: true, connues: q[0].refs.filter((k) => su.has(k)) }),
      chercherLigne: async (l) => { ordre.push(l.ref); if (l.ref === bloqueA) { FI.pause = { motif: 'verification' }; return; } if (l.ref === 'r1') su.add('r4'); } };
    vm.runInNewContext(code + '\nfiChercher(false);', s); for (let i = 0; i < 40; i++) await new Promise((ok) => setTimeout(ok, 5)); return { ordre: ordre.join(), FI };
  };
  const e1 = await essai(''); v('connues d’abord ; r4, apprise en lisant r1, passe devant r2 ; chacune UNE fois', e1.ordre === 'r3,r5,r1,r4,r2' && !e1.FI.enCours, e1.ordre);
  const e2 = await essai('r1'); v('vérification demandée : les connues sont déjà trouvées, puis pause', e2.ordre === 'r3,r5,r1' && e2.FI.fini === 'pause' && e2.FI.lignes[2].etat === 'trouve' && e2.FI.lignes[4].etat === 'trouve', e2.ordre);
  // l'ordre des fiches : le type d'abord, les voisines des bonnes en tête, jamais un collier pour une bague
  const F = (n, titre) => ({ url: 'https://www.alibaba.com/product-detail/x_' + n + '.html', titre }), pose = (r, n) => [r, { url: F(n).url }];
  const e0 = { vus: new Set([F(1601700000000).url]), idx: new Map([pose('4602001', 1601700000000), pose('4602002', 1601701000000), pose('4602003', 1601702000000), pose('4602004', 1601703000000), pose('4602005', 1601704000000), pose('r59691', 1600000000000)]) };
  const cat = [F(1600000000001, 'Dazgirl Ring'), F(1601700000000, 'Lue Ring'), F(1601702000001, 'Gold Necklace'), F(1601900000000, 'Steel Ring'), F(1601703000001, 'Trendy New Arrival 18K'), F(1601702500000, 'Open Rings')];
  const o = C.ordreFiches(cat, e0, '4603214', ['ring', 'rings', 'bague']);
  v('bague : voisines, puis lointaines, puis sans type ; ni collier ni fiche déjà lue', o.file.map((p) => p.titre).join('|') === 'Open Rings|Steel Ring|Dazgirl Ring|Trendy New Arrival 18K' && o.appris, o.file.map((p) => p.titre));
  v('un « earring » n’est pas une bague', C.ordreFiches([F(1601702000009, 'Drop Earrings')], e0, '4603214', ['ring']).file.length === 0);
  // la file : une lecture inachevée rend la main, les lignes apprises passent, puis elle continue
  const essai2 = async () => { const ordre = [], su = new Set(), FI = { gen: 0, src: 's', lignes: ['r1', 'r2', 'r3'].map((ref) => ({ ref, sel: true })) }; let t = 0;
    const s = { FI, PAUSE_T: null, P: { importFournisseur: {} }, clearTimeout, configures: () => [1], fournisseur: () => ({ site }), domaine: () => 'essai.en.alibaba.com', dessiner() {}, dire() {}, mettreEnPause() {}, deciderLigne(l) { l.etat = 'trouve'; },
      appeler: async (op, q) => ({ ok: true, connues: q[0].refs.filter((k) => su.has(k)) }), chercherLigne: async (l) => { ordre.push(l.ref); if (l.ref === 'r1' && t++ < 2) { su.add('r3'); return 'suite'; } } };
    vm.runInNewContext(code + '\nfiChercher(false);', s); for (let i = 0; i < 40; i++) await new Promise((ok) => setTimeout(ok, 5)); return { ordre: ordre.join(), FI }; };
  const e3 = await essai2(); v('lecture inachevée : r3, apprise en chemin, passe ; r1 continue ; rien n’est perdu', e3.ordre === 'r1,r3,r1,r1,r2' && !e3.FI.enCours && e3.FI.lignes.every((l) => l.etat === 'trouve'), e3.ordre);
  // la vraie recherche d'UNE ligne : « à suivre » remonte jusqu'à la file, sans comparer de photo ni essayer ailleurs
  const b = src.indexOf('  function chercherLigne(x, gen){'), c = src.indexOf('  var PLANCHER_F', b), ops = [];
  const sl = { FI: { src: 's', gen: 1 }, fournisseur: () => ({ id: 's', site, nom: 'S' }), domaine: () => 'essai.en.alibaba.com', motsType: () => ['ring'], fiEtat() {}, setInterval, clearInterval, CAT_LUS: {}, CAT_DIT: {}, dire() {}, fiFournisseurs: () => [],
    appeler: async (op) => { ops.push(op); return op === 'import:chercherRef' ? { ok: true, trouve: false, suite: sl.S } : { ok: true, total: 1, candidats: [] }; } };
  vm.runInNewContext(src.slice(b, c).replace(/\$\{T\("([^"]*)"\)\}/g, '$1') + '\nthis.go=chercherLigne;', sl);
  sl.S = true; let q1 = await sl.go({ ref: '4603214', image: 'data:x', nom: 'Bague' }, 1); v('ligne : « à suivre » remonte à la file', q1 === 'suite' && ops.join() === 'import:chercherRef', [q1, ops]);
  ops.length = 0; sl.S = false; q1 = await sl.go({ ref: '4603214', image: 'data:x', nom: 'Bague' }, 1); v('ligne : lecture finie sans la trouver, la photo prend le relais', q1 !== 'suite' && ops.includes('import:comparerCatalogue'), [q1, ops]);
  const m0 = src.indexOf('  var MOTS_TYPE = ['), m1 = src.indexOf('  function chercherLigne(x, gen){', m0), sm = {}; vm.runInNewContext(src.slice(m0, m1) + '\nthis.m=motsType;', sm);
  const t1 = [...sm.m({ nom: 'Anneaux dorés', categorie: 'Boucles' })], t2 = [...sm.m({ nom: 'Ovale noir', categorie: 'Boucles' })], t3 = [...sm.m({ nom: 'Bague fine', categorie: 'Nouveautés' })];
  v('la colonne du fichier tranche ; sinon le nom', t1.join() === t2.join() && t1.includes('earring') && !t1.includes('ring') && t3.includes('ring'), [t1, t2, t3]);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(ko ? '✗ ' + ko + ' faute(s)' : '✓ RÉFÉRENCES CONNUES : tout est juste'); process.exit(ko ? 1 : 0);
})();
