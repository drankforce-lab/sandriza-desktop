'use strict';
/* (2026-12-28) LA ROULETTE DANS L'INVENTAIRE — le vrai gestionnaire de l'écran, une page simulée. */
const fs = require('fs'), path = require('path');
const s = fs.readFileSync(path.join(__dirname, '../src/fenetres/inventaire.js'), 'utf8').replace(/\r\n/g, '\n');
const i = s.indexOf('  var MOLETTE = 0;'), j = s.indexOf('  }, { passive: false });', i);
let ko = 0; const v = (n, c) => { console.log((c ? '  ✓ ' : '  ✗ ') + n); if (!c) ko++; };
function page({ prec, suiv, voile, defile, nombre, cachee } = {}) {
  const clics = []; let f, h = 1000;
  const b = (n, d) => ({ disabled: !!d, click: () => clics.push(n) });
  const corps = { addEventListener: (_, g) => { f = g; } };
  const nav = { offsetParent: cachee ? null : {}, querySelectorAll: () => [b('prec', prec), b('1'), b('suiv', suiv)] };
  const t = { tagName: nombre ? 'INPUT' : 'TD', type: nombre ? 'number' : '', closest: () => ({}), scrollHeight: defile ? 500 : 100, clientHeight: 100, parentElement: corps };
  const doc = { querySelector: () => (voile ? {} : null), querySelectorAll: () => [nav], activeElement: t };
  new Function('corps', 'document', 'getComputedStyle', 'Date', 'barGrille', 'barEntrer', s.slice(i, j) + '  }, { passive: false });')(corps, doc, () => ({ overflowY: defile ? 'auto' : 'hidden' }), { now: () => h }, () => null, () => {});
  return { clics, tour: (dy, dt, o) => { h += dt == null ? 500 : dt; let p = 0; f(Object.assign({ target: t, deltaY: dy, deltaX: 0, preventDefault: () => { p = 1; } }, o)); return p; } };
}
let p = page(); p.tour(100); p.tour(-100); v('un cran bas = page suivante, un cran haut = page précédente', p.clics.join() === 'suiv,prec');
p = page(); p.tour(100); p.tour(100, 50); p.tour(100, 300); v('une rafale ne saute pas dix pages', p.clics.length === 2);
p = page({ suiv: true }); v('dernière page : rien', !p.tour(100) && !p.clics.length);
p = page({ voile: true }); p.tour(100); v('boîte ouverte : rien', !p.clics.length);
p = page({ defile: true }); v('une zone qui défile garde sa roulette', !p.tour(100) && !p.clics.length);
p = page({ nombre: true }); p.tour(100); v('un nombre en saisie : la page ne tourne pas', !p.clics.length);
p = page({ cachee: true }); p.tour(100); v('pagination cachée : rien', !p.clics.length);
p = page(); p.tour(100, 500, { ctrlKey: true }); v('Ctrl + roulette (zoom) : rien', !p.clics.length);
console.log(ko ? '✗ ' + ko : '✓ ROULETTE DE L’INVENTAIRE : tout est juste'); process.exit(ko ? 1 : 0);
