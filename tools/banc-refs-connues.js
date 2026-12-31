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
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(ko ? '✗ ' + ko + ' faute(s)' : '✓ RÉFÉRENCES CONNUES : tout est juste'); process.exit(ko ? 1 : 0);
})();
