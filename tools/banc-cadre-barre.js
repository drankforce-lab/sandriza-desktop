'use strict';
/* BANC DE LA BARRE DU SITE DANS LE CADRE NATIF (2026-12-02, sa décision « barres + barre latérale ») — sans navigateur.
   La barre de menus, le rail Épuré et la barre d'état du site (assets/js/appbar.js) tournent TELS QUELS dans le cadre
   (src/cadre-barre.js). Ce banc garde le montage :
     · le script injecté se compile, et porte appbar.js sans eval ;
     · la mémoire : TOUTE clé que appbar.js lit ou écrit est dans CLES_BARRE (sinon le réglage se perdrait en silence) ;
     · sandrizaDesktop n'est exposé QUE dans la vue du cadre (--sz-cadre), et seul poserCadreSeul pose ce drapeau ;
     · menuModele ne fait rien dans le cadre (le modèle natif, traduit, ne doit pas être écrasé) ;
     · cadre:etat et cadre:memo n'acceptent que la vue du cadre, et cadre:memo que les clés de la barre ;
     · la barre de fortune du cadre part avant appbar.js, et revient si la vraie ne se pose pas.
     node tools/banc-cadre-barre.js */
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '..');
let fautes = 0;
const acte = (nom, ok, d) => { console.log((ok ? '  ✓ ' : '  ✗ ') + nom + (ok ? '' : '  — ' + (d || ''))); if (!ok) fautes++; };
console.log('== LA BARRE DU SITE DANS LE CADRE NATIF ==');

const CB = require('../src/cadre-barre');
const texte = require('../src/site-local/appbar-texte');
let s = '';
try { s = CB.script(); new Function(s); acte('le script injecté se compile', true); } catch (e) { acte('le script injecté se compile', false, e.message); }
acte('il porte appbar.js en entier (sans eval)', s.includes(texte) && !/new Function\(|\beval\(/.test(CB.amorceCadre.toString()));
acte('appbar.js reçoit localStorage en paramètre (la page data: n’en a pas)', s.includes('(function(localStorage){\n'));

// les clés : constantes nommées + littéraux passés à getItem/setItem/removeItem
const consts = {};
for (const m of texte.matchAll(/const\s+([A-Z_]+)\s*=\s*'([a-z_]+)'/g)) consts[m[1]] = m[2];
const cles = new Set();
for (const m of texte.matchAll(/localStorage\.(?:getItem|setItem|removeItem)\(\s*(?:'([a-z_]+)'|([A-Z_]+))/g)) {
  const k = m[1] || consts[m[2]];
  if (k) cles.add(k);
}
const manquent = [...cles].filter((k) => !CB.CLES_BARRE.includes(k) && k !== 'haut');
acte('toute clé de mémoire lue ou écrite par appbar.js est permise (' + cles.size + ' trouvées)', cles.size >= 5 && !manquent.length, 'manquent : ' + manquent.join(', '));

const pre = fs.readFileSync(path.join(R, 'src', 'pont-preload.js'), 'utf8');
const bloc = (pre.split("if (_argv.indexOf('--sz-cadre') >= 0) {")[1] || '');
acte('sandrizaDesktop n’est exposé qu’avec --sz-cadre', bloc.length > 0 && (pre.match(/exposeInMainWorld\('sandrizaDesktop'/g) || []).length === 1 && bloc.includes("exposeInMainWorld('sandrizaDesktop'"));
acte('menuModele ne fait rien dans le cadre', /menuModele: \(\) => Promise\.resolve\(true\)/.test(bloc));
const M = fs.readFileSync(path.join(R, 'src', 'main.js'), 'utf8');
acte('seul poserCadreSeul pose --sz-cadre', (M.match(/'--sz-cadre'/g) || []).length === 1 && /const poserCadreSeul = \(\) => \{[^]{0,600}'--sz-cadre'/.test(M));
acte('la barre est injectée au chargement du cadre', /did-finish-load[^]{0,200}cadre-barre'\)\.script\(\)/.test(M));
acte('cadre:etat n’accepte que la vue du cadre', /ipcMain\.handle\('cadre:etat', \(e\) => \{\s*try \{ if \(!_vivant\(vueCadre\) \|\| e\.sender !== vueCadre\.webContents\) return null;/.test(M));
acte('cadre:memo n’accepte que la vue du cadre et les clés de la barre', /ipcMain\.handle\('cadre:memo'[^]{0,200}e\.sender !== vueCadre\.webContents\) return false;[^]{0,200}CLES_BARRE\.includes\(k\)\) return false;/.test(M));
acte('les avis de réglage, de langue et de mise à jour atteignent aussi le cadre', (M.match(/versCadre\('menu:reglages'/g) || []).length >= 4 && /versCadre\('menu:langue:changee'/.test(M) && /versCadre\('maj:progression'/.test(M));
const am = CB.amorceCadre.toString();
acte('la barre de fortune part AVANT appbar.js (sinon le rail se pose 48 px trop bas)', am.indexOf("h.classList.add('sz-barre')") >= 0 && am.indexOf("h.classList.add('sz-barre')") < am.indexOf('APPBAR.call('));
acte('… et REVIENT si appbar.js lève ou ne pose jamais #sz-menubar', /catch \(e\) \{ renoncer\(/.test(am) && /renoncer\('#sz-menubar jamais posé'\)/.test(am) && /renoncer = function[^}]*classList\.remove\('sz-barre'\)/.test(am));
const C = fs.readFileSync(path.join(R, 'src', 'fenetres', 'cadre.js'), 'utf8');
acte('le cadre ancre la barre sur .admin-layout autour de la zone', C.includes('<div class="admin-layout" id="sz-layout"><div id="ancrage" class="zone">'));

// (2026-12-22) l'écran de chargement sans menus, et le dernier module demandé qui gagne
acte('sans session, la barre du cadre est masquée (sauf si la connexion n’a pas pu se charger)', am.includes("classList.toggle('sz-chargement', !x.session && !x.menusLibres)") && C.includes('html.sz-chargement #sz-menubar>*{visibility:hidden!important}') && /connexionRetirer\(\);\s*_cnxEchec = true; cadreEtatPousser\(\);/.test(M));
const dO = M.slice(M.indexOf('const _dockOuvrir = async'), M.indexOf("ipcMain.on('dock:cacher'"));
const iG = dO.indexOf('demande !== _demandeDock');
acte('une ouverture dépassée par une autre ne se pose pas à l’écran', iG > 0 && dO.lastIndexOf('await _attendreContenu') < iG && dO.indexOf('cacherLesAutres();', iG) > iG && dO.indexOf('.setVisible(true)') > iG, String(iG));
acte('le tableau de bord du démarrage cède au module déjà ouvert', /if \(_moduleVoulu && _moduleVoulu !== 'tableau'\)[^\n]*return; \}\s*try \{ const ok = await _dockOuvrir\('tableau'/.test(M));

console.log(fautes ? '✗ BARRE DU CADRE : ' + fautes + ' faute(s)' : '✓ BARRE DU CADRE : tout est juste');
process.exit(fautes ? 1 : 0);
