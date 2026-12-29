'use strict';
/* Banc de l'ORDRE DU STUDIO à l'importation (2026-12-29) : un vêtement fini, dos compris, avant le suivant.   node tools/banc-ordre-studio.js */
const fs = require('fs'), path = require('path');
const s = fs.readFileSync(path.join(__dirname, '..', 'src', 'fenetres', 'import-photos.js'), 'utf8').replace(/\r/g, '');
const m = s.match(/  function ordreStudio\(liste\)\{[\s\S]*?\n  \}\n/);
let fautes = 0; const acte = (n, ok) => { console.log((ok ? '  ✓ ' : '  ✗ ') + n); if (!ok) fautes++; };
acte('ordreStudio est là, et lancerStudio s’en sert', !!m && /liste = ordreStudio\(liste\);/.test(s));
if (m) {
  const f = new Function(m[0] + 'return ordreStudio;')();
  const p = (id, groupe, vue, geste) => ({ id, groupe, studio: { geste: geste || 'humain', vue } });
  const ids = (l) => f(l).map((x) => x.id).join(',');
  acte('son lot : 1,2,3 puis 4,5,6', ids([p(1, 'a', 'face'), p(2, 'a', 'cote'), p(3, 'a', 'dos'), p(4, 'b', 'face'), p(5, 'b', 'cote'), p(6, 'b', 'dos')]) === '1,2,3,4,5,6');
  acte('un dos en tête passe après le devant de SON vêtement', ids([p(1, 'a', 'dos'), p(2, 'a', 'face'), p(3, 'b', 'face')]) === '2,1,3');
  acte('hors mannequin virtuel, l’ordre ne bouge pas', ids([p(1, 'a', 'dos', 'fantome'), p(2, 'a', 'face', 'fantome')]) === '1,2');
  acte('des photos sans vêtement restent à leur place', ids([p(1, '', 'dos'), p(2, '', 'face')]) === '1,2');
}
console.log(fautes ? fautes + ' faute(s)' : 'TOUT EST BON'); process.exit(fautes ? 1 : 0);
