#!/usr/bin/env node
'use strict';
/* L'INVENTAIRE DU CHANTIER « application autonome » : chaque opération de l'ancien moteur (OPS de ../Sandriza/assets/js/pont.js),
   par domaine, migrée ou non vers src/moteur. Usage : node tools/moteur-inventaire.js [--json] [domaine] */
const fs = require('fs'), path = require('path');
const MOTEUR = require('../src/moteur');
const src = fs.readFileSync(path.resolve(__dirname, '..', '..', 'Sandriza', 'assets', 'js', 'pont.js'), 'utf8');
const i = src.indexOf('const OPS = {'), j = src.indexOf('};', i);
const bloc = src.slice(i, j);
const ops = [...new Set([...bloc.matchAll(/'([a-z0-9_-]+(?::[a-zA-Z0-9_:-]+)?)'\s*:/g)].map((m) => m[1])
  .concat([...bloc.matchAll(/^\s+([a-zA-Z][a-zA-Z0-9]*),?\s*(?:\/\/.*)?$/gm)].map((m) => m[1])))];
const migrees = new Set(MOTEUR.liste());
const dom = {};
for (const o of ops) { const d = o.includes(':') ? o.split(':')[0] : o; (dom[d] = dom[d] || { total: 0, faites: 0, reste: [] }).total++; if (migrees.has(o)) dom[d].faites++; else dom[d].reste.push(o); }
const etrangeres = [...migrees].filter((o) => !ops.includes(o));
const filtre = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (process.argv.includes('--json')) { console.log(JSON.stringify({ total: ops.length, faites: [...migrees].filter((o) => ops.includes(o)).length, domaines: dom, etrangeres }, null, 1)); process.exit(0); }
const faites = ops.filter((o) => migrees.has(o)).length, dFinis = Object.values(dom).filter((d) => d.faites === d.total).length;
console.log('Opérations migrées : ' + faites + ' / ' + ops.length + ' · domaines terminés : ' + dFinis + ' / ' + Object.keys(dom).length);
for (const [d, v] of Object.entries(dom).sort((a, b) => b[1].total - a[1].total)) {
  if (filtre.length && !filtre.includes(d)) continue;
  if (!filtre.length && !v.faites) continue;
  console.log('  ' + d.padEnd(18) + v.faites + ' / ' + v.total + (filtre.length ? '\n    reste : ' + v.reste.join(', ') : ''));
}
if (etrangeres.length) { console.log('✗ opérations du moteur INCONNUES de l\'ancien : ' + etrangeres.join(', ')); process.exit(1); }
