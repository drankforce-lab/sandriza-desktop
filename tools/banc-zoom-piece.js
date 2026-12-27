'use strict';
/* LA PHOTO EN GRAND RESTE DANS SA PIÈCE (2026-12-27) — les vraies fonctions zph* de la fenêtre. */
const vm = require('vm'), fs = require('fs'), path = require('path');
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + JSON.stringify(d))); if (!c) ko++; };
const src = fs.readFileSync(path.join(__dirname, '../src/fenetres/import-photos.js'), 'utf8').replace(/\r\n/g, '\n');
const i = src.indexOf("  var GRANDE = {}, ZPH = null"), j = src.indexOf("  document.addEventListener('keydown'", i);
const ph = (id, ordre, groupe, role) => ({ id, ordre, groupe, role: role || 'face', apercu: 'u' + id });
const LOT = { id: 'L', groupes: [{ id: 'A', nom: 'Poncho chevaux' }, { id: 'B', nom: 'Léopard' }], photos: [ph('a1', 1, 'A'), ph('b1', 2, 'B'), ph('a2', 3, 'A', 'dos'), ph('a3', 4, 'A'), ph('x', 5, 'A', 'ecarter'), ph('n1', 6, ''), ph('n2', 7)] };
const boite = { addEventListener() {}, setAttribute() {}, remove() {} };
const E = vm.createContext({ LOT, VIGN: {}, esc: String, appeler: () => new Promise(() => {}), ordreEcran: () => LOT.photos, aRegarder: () => LOT.photos, document: { getElementById: () => boite, createElement: () => boite, body: { appendChild() {} } } });
vm.runInContext(src.slice(i, j).replace(/\$\{T\("([^"]*)"\)\}/g, '$1'), E);
const X = (c) => vm.runInContext(c, E), tour = (id, et, d, n) => { X("zphOuvrir('" + id + "','" + et + "')"); const r = [X('ZPH')]; for (let k = 0; k < n; k++) { X('zphPas(' + d + ')'); r.push(X('ZPH')); } return r.join(' '); };
['studio', 'qc', ''].forEach((et) => v('flèches, écran « ' + (et || 'regroupement') + ' » : la pièce A seulement', tour('a1', et, 1, 3) === 'a1 a2 a3 a1' && tour('a1', et, -1, 1) === 'a1 a3', tour('a1', et, 1, 3)));
X("zphOuvrir('a2','studio')"); v('le nom de la pièce et le repère', /Poncho chevaux · photo 2 \/ 3/.test(boite.innerHTML) && /data-zav/.test(boite.innerHTML), boite.innerHTML);
X("zphOuvrir('b1','studio')"); v('une seule photo : pas de flèches', !/data-za[vr]/.test(boite.innerHTML) && /data-zfer/.test(boite.innerHTML), boite.innerHTML);
v('photos sans pièce : entre elles', tour('n1', '', 1, 2) === 'n1 n2 n1', tour('n1', '', 1, 2));
console.log(ko ? '✗ ZOOM : ' + ko + ' faute(s)' : '✓ ZOOM PAR PIÈCE : tout est juste'); process.exit(ko ? 1 : 0);
