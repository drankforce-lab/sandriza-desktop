#!/usr/bin/env node
'use strict';
/* LES TABLES DE CORRESPONDANCE DU MAGASIN, TIRÉES DU SITE (chantier « application autonome »).
   Le magasin du moteur garde les données sous les MÊMES clés que le miroir du site (elg_products, elg_seq…) : c'est ce qui
   rend la parité vérifiable. Les deux tables qui traduisent une clé de configuration du serveur en clé du miroir
   (_CFG_MAP, _LOGO_RENOMMES de ../Sandriza/assets/js/data.js) sont COPIÉES dans src/moteur/cles.json par ce script.
     node tools/moteur-cles.js            → réécrit cles.json
     node tools/moteur-cles.js --verifier → échoue si cles.json n'est plus identique au site (lancé par le banc de parité) */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DATA = path.resolve(__dirname, '..', '..', 'Sandriza', 'assets', 'js', 'data.js');
const SORTIE = path.resolve(__dirname, '..', 'src', 'moteur', 'cles.json');

function objet(src, nom) {
  const i = src.indexOf('const ' + nom + ' = {');
  if (i < 0) throw new Error(nom + ' introuvable dans data.js');
  let j = src.indexOf('{', i), d = 0, e = j, chaine = null;
  for (; e < src.length; e++) {
    const c = src[e];
    if (chaine) { if (c === '\\') { e++; continue; } if (c === chaine) chaine = null; continue; }
    if (c === "'" || c === '"' || c === '`') { chaine = c; continue; }
    if (c === '/' && src[e + 1] === '*') { e = src.indexOf('*/', e + 2) + 1; continue; }
    if (c === '/' && src[e + 1] === '/') { e = src.indexOf('\n', e); continue; }
    if (c === '{') d++; else if (c === '}') { d--; if (!d) break; }
  }
  return vm.runInNewContext('(' + src.slice(j, e + 1) + ')');
}

const src = fs.readFileSync(DATA, 'utf8');
const cles = { CFG_MAP: objet(src, '_CFG_MAP'), LOGO_RENOMMES: objet(src, '_LOGO_RENOMMES') };
const texte = JSON.stringify(cles, null, 1) + '\n';
if (process.argv.includes('--verifier')) {
  const actuel = fs.existsSync(SORTIE) ? fs.readFileSync(SORTIE, 'utf8') : '';
  if (actuel !== texte) { console.error('✗ src/moteur/cles.json n\'est plus identique au site (data.js a changé) : node tools/moteur-cles.js'); process.exit(1); }
  console.log('✓ cles.json identique au site (' + Object.keys(cles.CFG_MAP).length + ' clés de configuration)');
} else {
  fs.writeFileSync(SORTIE, texte);
  console.log('cles.json écrit : ' + Object.keys(cles.CFG_MAP).length + ' clés de configuration, ' + Object.keys(cles.LOGO_RENOMMES).length + ' logos renommés');
}
