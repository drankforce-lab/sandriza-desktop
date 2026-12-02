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
  .replace(/Administration-Sandriza-\$\{version\}-mac-/g, 'Administration-Sandriza-Essai-Natif-${version}-mac-')
  // (2026-12-02) SES PROPRES RACCOURCIS : avec le même nom, l'installation de l'essai REPRENAIT ceux de l'application normale
  // (bureau et menu Démarrer pointaient vers l'essai)
  .replace(/^(\s*)shortcutName: .*$/m, '$1shortcutName: ' + NOM)
  // et AUCUN flux de mise à jour : celui de l'application normale l'installerait par-dessus (main.js getUpdater)
  .replace(/url: https:\/\/adm\.sandriza\.com\/update\//, 'url: https://adm.sandriza.com/update-essai-aucun/');
if (yml === avant || !/essai-natif/.test(yml) || !/shortcutName: Administration Sandriza - essai natif/.test(yml) || !/update-essai-aucun/.test(yml)) { console.error('✗ electron-builder.yml : rien à remplacer'); process.exit(1); }
fs.writeFileSync(path.join(R, 'electron-builder.yml'), yml);
const pj = JSON.parse(fs.readFileSync(path.join(R, 'package.json'), 'utf8'));
pj.productName = NOM;
pj.name = String(pj.name) + '-essai';   // son propre cache de mise à jour (<name>-updater) : jamais celui de l'application normale
// (2026-12-02) SA PROPRE VERSION : un correctif vaut pour UNE base — sans ce suffixe, les correctifs faits pour une
// construction d'essai précédente (même 9.2.65) s'appliqueraient à celle-ci et y remettraient d'anciens fichiers.
const n = process.env.GITHUB_RUN_NUMBER || String(Date.now()).slice(-6);
pj.version = String(pj.version).replace(/-.*$/, '') + '-essai.' + n;
fs.writeFileSync(path.join(R, 'package.json'), JSON.stringify(pj, null, 2) + '\n');
fs.writeFileSync(path.join(R, 'src', 'essai-natif.json'), JSON.stringify({
  construit: new Date().toISOString(),
  reglages: { environnement: 'test', natif: true, cadreNatif: true },
}, null, 2) + '\n');
console.log('✓ construction « essai natif » préparée : ' + NOM + ' — version ' + pj.version);
