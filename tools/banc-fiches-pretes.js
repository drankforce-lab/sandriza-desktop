'use strict';
/* L'ÉCRAN « FICHES PRÊTES » (2026-12-27) — le vrai code (vueFichesPretes), un faux document réduit à ce qu'il lit. */
const vm = require('vm'), fs = require('fs'), path = require('path');
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + JSON.stringify(d))); if (!c) ko++; };
const src = fs.readFileSync(path.join(__dirname, '../src/fenetres/import-photos.js'), 'utf8').replace(/\r\n/g, '\n');
const i = src.indexOf("  var FP_F = '';"), k = src.indexOf('  function recevoirF(', i);
const esc = (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const f = (nom, creer) => ({ nom, creer, categorie: 'manteaux', couleurs: ['noir'], tailles: ['TU'], stock: { TU: 2 }, prix: 49.99 });
const L = { a: f('Poncho <x>'), b: f('Cape'), c: f('Veste'), d: f('Laissée', false) };
const A = (l) => ({ controles: [{ cle: 'nom', r: 'ok' }].concat(l.map((cle) => ({ cle, r: 'att', v: {} }))), photos: [{ id: 'p1', url: 'https://x/1' }], note: {} });
const ET = { a: A(['vues', 'poids']), b: A(['vues']), c: A([]), d: A(['vues']) };
const corps = {}, pied = {};
const E = { corps, pied, esc, LOT: { coutFiches: 0.28 }, CTRL_F: { vues: 'Dos et détails', poids: 'Poids' }, fiches: () => L, ordreFiches: () => Object.keys(L), etatDe: (id) => ET[id], libCat: () => 'Manteaux & Vestes',
  mesureF: () => 'pourquoi', dollars: (n) => n + ' $', szArgentSymbole: (x) => x + ' $', szArgentNombre: (n) => String(n), qZoom: () => {} };
vm.createContext(E); vm.runInContext(src.slice(i, k).replace(/\$\{T\("([^"]*)"\)\}/g, '$1'), E);
const voir = (q) => { vm.runInContext("FP_F = '" + q + "'; vueFichesPretes();", E); return corps.innerHTML; };
const n = (h, re) => (h.match(re) || []).length;
let h = voir('');
v('une carte par pièce gardée, sa photo et ses deux gestes', n(h, /class="qp"/g) === 3 && n(h, /data-zph=/g) === 3 && n(h, /data-corriger=/g) === 3 && n(h, /data-fprendu=/g) === 3, h);
v('les avertissements sont nommés et comptés', /Dos et détails · 2/.test(h) && /Poids · 1/.test(h) && /Sans avertissement · 1/.test(h) && n(h, /title="pourquoi"/g) === 3, h);
v('balises équilibrées, noms échappés', ['div', 'span', 'button', 'b'].every((b) => n(h, new RegExp('<' + b + '[ >]', 'g')) === n(h, new RegExp('</' + b + '>', 'g'))) && !/<x>/.test(h), h);
v('filtre : les pièces touchées seulement', n(voir('poids'), /class="qp"/g) === 1 && n(voir('vues'), /class="qp"/g) === 2 && n(voir('ok'), /class="qp"/g) === 1);
v('filtre devenu vide : toutes les pièces', n(voir('prix'), /class="qp"/g) === 3);
console.log(ko ? '✗ ' + ko + ' faute(s)' : '✓ FICHES PRÊTES : tout est juste'); process.exit(ko ? 1 : 0);
