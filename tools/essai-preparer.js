'use strict';
/* PRÉPARER LA CONSTRUCTION « ESSAI NATIF » (workflow Construire, case essai_natif) — jamais commité, jamais publié.
   · electron-builder.yml : un AUTRE identifiant et un AUTRE nom (installée à côté de l'application normale, son propre
     dossier de données), des installateurs nommés « Essai-Natif » ;
   · package.json : le même nom de produit (le dossier de données d'Electron en dépend) ;
   · src/essai-natif.json : les réglages imposés (src/essai.js) — boutique de test, mode natif, cadre natif.
   node tools/essai-preparer.js */
const fs = require('fs'), path = require('path');
const R = path.resolve(__dirname, '..');
const NOM = 'Administration Sandriza - essai natif';
let yml = fs.readFileSync(path.join(R, 'electron-builder.yml'), 'utf8');
const avant = yml;
yml = yml.replace(/^appId: .*$/m, 'appId: com.sandriza.admin.essai-natif')
  .replace(/^productName: .*$/m, 'productName: ' + NOM)
  .replace(/Administration-Sandriza-Setup-/g, 'Administration-Sandriza-Essai-Natif-Setup-')
  .replace(/Administration-Sandriza-\$\{version\}-mac-/g, 'Administration-Sandriza-Essai-Natif-${version}-mac-');
if (yml === avant || !/essai-natif/.test(yml)) { console.error('✗ electron-builder.yml : rien à remplacer'); process.exit(1); }
fs.writeFileSync(path.join(R, 'electron-builder.yml'), yml);
const pj = JSON.parse(fs.readFileSync(path.join(R, 'package.json'), 'utf8'));
pj.productName = NOM;
fs.writeFileSync(path.join(R, 'package.json'), JSON.stringify(pj, null, 2) + '\n');
fs.writeFileSync(path.join(R, 'src', 'essai-natif.json'), JSON.stringify({
  construit: new Date().toISOString(),
  reglages: { environnement: 'test', natif: true, cadreNatif: true },
}, null, 2) + '\n');
console.log('✓ construction « essai natif » préparée : ' + NOM);
