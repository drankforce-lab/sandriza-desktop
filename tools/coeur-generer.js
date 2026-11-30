'use strict';
/* ══ LE GÉNÉRATEUR GÉNÉRIQUE D'UN CŒUR DU SITE (par fermeture) ══
   Une description par domaine (tools/coeurs/<nom>.js) dit : quels modules du site, quels cœurs de chacun, quels
   appels de data.js (TursoDB), ce qu'on exclut (le dessin dans la page…), et les noms que l'environnement fournit.
   Le générateur copie TELS QUELS les cœurs et TOUT ce dont ils dépendent (tools/fermeture-defs.js), chaque module
   dans sa propre portée, dans l'ordre de la description (un module peut employer ceux qui le précèdent).
     node tools/coeur-generer.js <nom> [chemin du site]      →  src/moteur/<nom>-coeur.js
     node tools/coeur-generer.js --tous [chemin du site]
   ⚠ À relancer quand un module du site change — le banc de parité dit si le moteur rend encore la même chose. */
const fs = require('fs');
const path = require('path');
const { fermeture, corpsModule } = require('./fermeture-defs');

function generer(nom, site) {
  const SITE = site || path.join(__dirname, '..', '..', 'Sandriza');
  const lire = (f) => fs.readFileSync(path.join(SITE, 'assets', 'js', f), 'utf8').replace(/\r\n/g, '\n');
  const desc = require('./coeurs/' + nom);
  let n = 0;
  let src = "'use strict';\n/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/" + nom + ".js) depuis "
    + desc.modules.map((m) => m.fichier).concat(desc.turso ? ['data.js'] : []).join(', ') + " — NE PAS MODIFIER À LA MAIN. */\n"
    + 'module.exports = function creer(env) {\n'
    + 'const { ' + desc.env.join(', ') + ' } = env;\n'
    // data.js _lsSetOrig : global du site (staff.js, cfgVersion…) — visible de TOUS les modules générés, pas du seul TursoDB
    + 'const _lsSetOrig = env.turso._lsSetOrig;\n';
  if (desc.turso) {
    const t = fermeture(corpsModule(lire('data.js'), 'const TursoDB = (() => {'), desc.turso, { fichier: 'data.js',
      exclure: ['call', '_reliableCall', 'setLocalOnly', 'refusLisible', '_currentSessionToken', '_lsSetOrig'].concat(desc.tursoExclure || []) });
    n += t.noms.length;
    src += 'const TursoDB = (() => {\nconst { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;\n' + t.texte
      + '\nreturn Object.assign({}, env.turso, { setLocalOnly, ' + desc.turso.join(', ') + ' });\n})();\n';
  } else src += 'const TursoDB = env.turso;\n';
  if (desc.db) {
    // Des fonctions du module DB de data.js (ex. validStockKeys), copiées par fermeture et jointes aux lectures du magasin.
    const d = fermeture(corpsModule(lire('data.js'), 'const DB = (() => {'), desc.db, { fichier: 'data.js', exclure: desc.dbExclure || [] });
    n += d.noms.length;
    src += 'const DB = (() => {\n' + d.texte + '\nreturn Object.assign({}, env.db, { ' + desc.db.join(', ') + ' });\n})();\n';
  } else src += 'const DB = env.db;\n';
  // Les définitions GLOBALES de data.js (hors de ses modules, ex. _logEchec) que les cœurs emploient sans les déclarer.
  (desc.globaux || []).forEach((g) => { src += require('./extraire-def')(lire('data.js'), g, 'data.js', '') + '\n'; n++; });
  desc.modules.forEach((m) => {
    const T = lire(m.fichier);
    const ouv = [m.ouverture, 'const ' + m.global + ' = (() => {', 'window.' + m.global + ' = (() => {', 'window.' + m.global + ' = (function () {'].find((o) => o && T.indexOf(o) >= 0);
    if (!ouv) throw new Error(m.fichier + ' : ouverture introuvable');
    const r = fermeture(corpsModule(T, ouv), m.coeurs, { fichier: m.fichier, exclure: m.exclure || [] });
    n += r.noms.length;
    const fournis = (m.exclure || []).filter((x) => !(m.absents || []).includes(x)).map((x) => 'const ' + x + ' = env.' + x + ';\n').join('');
    src += 'const ' + m.global + ' = (() => {\n' + fournis + r.texte + '\nreturn { ' + m.coeurs.join(', ') + ' };\n})();\n';
  });
  src += 'return { ' + desc.modules.map((m) => m.global).join(', ') + ', TursoDB };\n};\n';
  // Un « Promo.getCoupons() » vers un nom que le module généré n'exporte pas lèverait à l'usage (ou se tairait derrière
  // un typeof) : on refuse ici, au lieu de le découvrir au banc.
  const manque = [];
  // Le CODE seulement : un « onclick="Expenses._receiptFullscreen()" » dans le HTML d'un gabarit n'est pas un appel du
  // moteur (chaînes simples et doubles retirées ; dans un gabarit `…`, seules les ${…} restent).
  const codeSeul = src.replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g, '""')
    .replace(/`(?:[^`\\$]|\\.|\$(?!\{))*`/g, '``');
  desc.modules.forEach((m) => {
    const re = new RegExp('\\b' + m.global + '\\.([A-Za-z_$][\\w$]*)', 'g');
    let x;
    while ((x = re.exec(codeSeul))) if (!m.coeurs.includes(x[1]) && !manque.includes(m.global + '.' + x[1])) manque.push(m.global + '.' + x[1]);
  });
  // De même pour TursoDB : un nom ni copié de data.js, ni fourni par l'environnement commun (site-env), ni déclaré
  // fourni par le domaine (`tursoFournis`).
  const tFournis = ['call', '_reliableCall', 'setLocalOnly', 'refusLisible', 'uploadObjectIfDataUrl', 'deleteObject', 'verdictConfig', '_lsSetOrig', 'sessionToken', 'uploadObject'].concat(desc.turso || [], desc.tursoFournis || []);
  const reT = /(?:^|[^\w$.])TursoDB\.([A-Za-z_$][\w$]*)/g;
  let y;
  while ((y = reT.exec(src))) if (!tFournis.includes(y[1]) && !manque.includes('TursoDB.' + y[1])) manque.push('TursoDB.' + y[1]);
  if (manque.length) throw new Error(nom + ' : appel(s) vers un nom non exporté — ajouter aux cœurs : ' + manque.join(', '));
  try { new Function('module', src.replace("'use strict';", '')); } catch (e) { throw new Error(nom + '-coeur ne se compile pas : ' + e.message); }
  fs.writeFileSync(path.join(__dirname, '..', 'src', 'moteur', nom + '-coeur.js'), src);
  console.log('✓ ' + nom + '-coeur.js : ' + n + ' définitions');
  // `scripts` : des fichiers du site ENTIERS, copiés tels quels en texte (src/moteur/<nom>-scripts.js) — le domaine les
  // exécute dans un bac à sable (vm) avec l'horloge du moteur. Pour ceux qui exportent leur API avant de toucher au DOM.
  if (desc.scripts && desc.scripts.length) {
    const sorties = desc.scripts.map((f) => '  ' + JSON.stringify(f) + ': ' + JSON.stringify(lire(f)) + ',\n').join('');
    fs.writeFileSync(path.join(__dirname, '..', 'src', 'moteur', nom + '-scripts.js'),
      "'use strict';\n/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/" + nom + ".js) — les fichiers du site, TELS QUELS. NE PAS MODIFIER À LA MAIN. */\nmodule.exports = {\n" + sorties + '};\n');
    console.log('✓ ' + nom + '-scripts.js : ' + desc.scripts.join(', '));
  }
}

if (require.main === module) {
  const a = process.argv.slice(2);
  const noms = a[0] === '--tous' ? fs.readdirSync(path.join(__dirname, 'coeurs')).map((f) => f.replace(/\.js$/, '')) : [a[0]];
  noms.forEach((x) => generer(x, a[1]));
}
module.exports = { generer };
