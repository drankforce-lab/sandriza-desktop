'use strict';
/* ══ LES FICHIERS DU SITE QUE L'APPLICATION EMBARQUE (étape 8.3 — sans page, sans le web) ══
   La page d'impression native (src/impression-page.js) exécute le MÊME code que le site pour dessiner et imprimer :
   barcode.js, etiquette.js, printagent.js — COPIÉS TELS QUELS ici, dans src/site-local/, et pdf.js (Mozilla, 3.11.174,
   la version que printagent.js chargeait du CDN) dans src/site-local/vendor/, vérifié contre son empreinte SRI.
     node tools/site-local-generer.js [chemin du site]     → recopie
     node tools/site-local-generer.js --verifier           → refuse (code 1) une copie qui n'est plus celle du site
   Relancer quand l'un de ces fichiers change sur le site. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const args = process.argv.slice(2);
const verifier = args.includes('--verifier');
const SITE = args.find((a) => !a.startsWith('--')) || path.join(__dirname, '..', '..', 'Sandriza');
const DEST = path.join(__dirname, '..', 'src', 'site-local');
const FICHIERS = ['barcode.js', 'etiquette.js', 'printagent.js'];
// pdf.js : l'empreinte publiée par cdnjs (https://api.cdnjs.com/libraries/pdf.js/3.11.174?fields=sri)
const PDFJS = {
  'pdf.min.js': 'sha512-q+4liFwdPC/bNdhUpZx6aXDx/h77yEQtn4I1slHydcbZK34nLaR3cAeYSJshoxIOq3mjEf7xJE8YWIUHMn+oCQ==',
  'pdf.worker.min.js': 'sha512-BbrZ76UNZq5BhH7LL7pn9A4TKQpQeNCHOo65/akfelcIBbcVvYWOFQKPXIrykE3qZxYjmDX573oa4Ywsc7rpTw==',
  // jsPDF 2.5.2 (l'étiquette de retour, admin.js _ensureJsPDF) : l'empreinte publiée par jsDelivr
  // (https://data.jsdelivr.com/v1/package/npm/jspdf@2.5.2/flat, /dist/jspdf.umd.min.js)
  'jspdf.umd.min.js': 'sha256-hbosw/+FiiD6Sf5uRXvshj6kC1Wp83JeWKlA5i9vYaQ=',
};
const ENTETE = (f) => '/* COPIÉ TEL QUEL de assets/js/' + f + ' par tools/site-local-generer.js — NE PAS MODIFIER À LA MAIN. */\n';

let fautes = 0;
// Sans le dépôt du site à côté (le travail « windows » de build.yml ne le récupère pas), la comparaison des copies ne
// peut pas se faire : on le DIT, et seul pdf.js (son empreinte) est contrôlé. Sur le poste, le site est là.
const siteAbsent = !fs.existsSync(path.join(SITE, 'assets', 'js'));
if (siteAbsent && verifier) console.log('⚠ dépôt du site absent (' + SITE + ') : copies de barcode/etiquette/printagent NON comparées ici');
for (const f of (siteAbsent && verifier) ? [] : FICHIERS) {
  let src;
  try { src = fs.readFileSync(path.join(SITE, 'assets', 'js', f), 'utf8'); } catch (e) { console.log('✗ introuvable sur le site : ' + f); fautes++; continue; }
  const attendu = ENTETE(f) + src;
  const cible = path.join(DEST, f);
  if (verifier) {
    let actuel = null; try { actuel = fs.readFileSync(cible, 'utf8'); } catch (e) {}
    if (actuel !== attendu) { console.log('✗ ' + f + ' : la copie de l’application n’est plus celle du site — node tools/site-local-generer.js'); fautes++; }
    else console.log('✓ ' + f + ' identique au site');
  } else { fs.mkdirSync(DEST, { recursive: true }); fs.writeFileSync(cible, attendu); console.log('✓ ' + f + ' copié'); }
}
/* (2026-12-02, sa décision « barres + barre latérale ») APPBAR.JS POUR LE CADRE NATIF : la barre de menus, la barre latérale
   (Épuré) et la barre d'état du site, exécutées TELLES QUELLES dans le cadre (src/cadre-barre.js). Copiée en MODULE
   (module.exports = "<texte>") et non en fichier brut : chargée par require, elle se remplace par CORRECTIF. */
if (!(siteAbsent && verifier)) {
  let src = null;
  try { src = fs.readFileSync(path.join(SITE, 'assets', 'js', 'appbar.js'), 'utf8'); } catch (e) { console.log('✗ introuvable sur le site : appbar.js'); fautes++; }
  if (src != null) {
    const attendu = '/* COPIÉ TEL QUEL de assets/js/appbar.js (en texte) par tools/site-local-generer.js — NE PAS MODIFIER À LA MAIN. */\n'
      + 'module.exports = ' + JSON.stringify(src) + ';\n';
    const cible = path.join(DEST, 'appbar-texte.js');
    if (verifier) {
      let actuel = null; try { actuel = fs.readFileSync(cible, 'utf8'); } catch (e) {}
      if (actuel !== attendu) { console.log('✗ appbar-texte.js : la copie de l’application n’est plus celle du site — node tools/site-local-generer.js'); fautes++; }
      else console.log('✓ appbar.js identique au site (appbar-texte.js)');
    } else { fs.writeFileSync(cible, attendu); console.log('✓ appbar.js copié (appbar-texte.js)'); }
  }
}
for (const [f, sri] of Object.entries(PDFJS)) {
  let b = null; try { b = fs.readFileSync(path.join(DEST, 'vendor', f)); } catch (e) {}
  const algo = sri.split('-')[0];
  const h = b ? algo + '-' + crypto.createHash(algo).update(b).digest('base64') : '';
  if (h !== sri) { console.log('✗ vendor/' + f + ' : absent ou différent de l’empreinte publiée (' + sri.slice(0, 20) + '…)'); fautes++; }
  else console.log('✓ vendor/' + f + ' conforme à son empreinte');
}
process.exit(fautes ? 1 : 0);
