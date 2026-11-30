'use strict';
/* node tools/coeurs-globaux.js — les globaux de data.js employés par un cœur GÉNÉRÉ (src/moteur/*-coeur.js) sans y être
   définis ni fournis : un appel dans un try y échouerait EN SILENCE (ainsi _lsSetOrig, trouvé le 2026-11-30). */
const fs = require('fs');
const D = fs.readFileSync(require('path').join(__dirname, '..', '..', 'Sandriza', 'assets', 'js', 'data.js'), 'utf8').replace(/\r\n/g, '\n');
const G = new Set(); let m;
const re = /\n(?:const|let|var|function|async function) ([A-Za-z_$][\w$]*)/g;
while ((m = re.exec(D))) G.add(m[1]);
const esc = (g) => g.replace(/\$/g, '\\$');
for (const f of fs.readdirSync(require('path').join(__dirname, '..', 'src', 'moteur')).filter((x) => x.endsWith('-coeur.js'))) {
  const s = fs.readFileSync(require('path').join(__dirname, '..', 'src', 'moteur', f), 'utf8');
  const code = s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:\\])\/\/[^\n]*/g, '$1 ')
    .replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g, '""');
  const out = [];
  for (const g of G) {
    if (!new RegExp('(^|[^.\\w$])' + esc(g) + '(?![\\w$])').test(code)) continue;
    const def = new RegExp('(const|let|var|function)\\s+' + esc(g) + '(?![\\w$])|[{,]\\s*' + esc(g) + '\\s*[,}]').test(code);
    if (!def) out.push(g);
  }
  if (out.length) console.log(f + ': ' + out.join(' '));
}
