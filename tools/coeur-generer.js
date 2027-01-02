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

/** Le CODE d'un source, sans le texte : chaînes, gabarits et commentaires deviennent des blancs, mais le code des ${…} d'un
    gabarit reste (un balayage, pas une regex : deux gabarits mal appariés avalaient le code entre eux). Les expressions
    régulières littérales sont gardées telles quelles (leurs guillemets ne sont pas des chaînes). */
function codeSansTexte(s) {
  let o = '', q = null; const pile = [];
  const prec = () => { for (let k = o.length - 1; k >= 0; k--) { const c = o[k]; if (!/\s/.test(c)) return c; } return ''; };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q === '//') { if (c === '\n') { q = null; o += c; } else o += ' '; continue; }
    if (q === '/*') { if (c === '*' && s[i + 1] === '/') { q = null; o += '  '; i++; } else o += (c === '\n' ? c : ' '); continue; }
    if (q === 're') { o += c; if (c === '\\') { o += s[i + 1] || ''; i++; } else if (c === '[') q = 're['; else if (c === '/') q = null; continue; }
    if (q === 're[') { o += c; if (c === '\\') { o += s[i + 1] || ''; i++; } else if (c === ']') q = 're'; continue; }
    if (q === '`') {
      if (c === '\\') { o += '  '; i++; continue; }
      if (c === '`') { q = null; o += c; continue; }
      if (c === '$' && s[i + 1] === '{') { pile.push(0); q = null; o += '${'; i++; continue; }
      o += (c === '\n' ? c : ' '); continue;
    }
    if (q) { if (c === '\\') { o += '  '; i++; continue; } if (c === q || c === '\n') { q = null; o += c; } else o += ' '; continue; }
    if (c === '/' && s[i + 1] === '/') { q = '//'; o += ' '; continue; }
    if (c === '/' && s[i + 1] === '*') { q = '/*'; o += ' '; continue; }
    if (c === '/' && /[(,=:[!&|?{};+\-*%<>~^]|^$|return$/.test(prec() || '')) { q = 're'; o += c; continue; }
    if (c === '\'' || c === '"' || c === '`') { q = c; o += c; continue; }
    if (pile.length) {
      if (c === '{') pile[pile.length - 1]++;
      else if (c === '}') { if (pile[pile.length - 1] === 0) { pile.pop(); q = '`'; o += c; continue; } pile[pile.length - 1]--; }
    }
    o += c;
  }
  return o;
}

/** Les droits connus du site : les modules de PERMISSION_DEFS (staff.js) et leurs actions (« products », « products:edit »). */
const DROITS_CONNUS = (() => {
  const s = new Set();
  try {
    const t = fs.readFileSync(path.join(__dirname, '..', '..', 'Sandriza', 'assets', 'js', 'staff.js'), 'utf8');
    const d = t.indexOf('const PERMISSION_DEFS = {'), f = t.indexOf('\n  };', d);
    const re = /\n {4}([a-z][a-z-]*)\s*:\s*\{[^\n]*?actions:\s*\[([^\]]*)\]/g; let m;
    const bloc = t.slice(d, f);
    while ((m = re.exec(bloc))) { s.add(m[1]); (m[2].match(/'([a-z]+)'/g) || []).forEach((a) => s.add(m[1] + ':' + a.slice(1, -1))); }
  } catch (e) { /* sans staff.js : la relève par appels seulement */ }
  return s;
})();

function generer(nom, site) {
  const SITE = site || path.join(__dirname, '..', '..', 'Sandriza');
  const lire = (f) => fs.readFileSync(path.join(SITE, 'assets', 'js', f), 'utf8').replace(/\r\n/g, '\n');
  const desc = require('./coeurs/' + nom);
  let n = 0;
  let src = "'use strict';\n/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/" + nom + ".js) depuis "
    + desc.modules.map((m) => m.fichier).concat(desc.turso ? ['data.js'] : []).join(', ') + " — NE PAS MODIFIER À LA MAIN. */\n"
    + 'module.exports = function creer(env) {\n'
    + 'const { ' + desc.env.filter((x) => !(desc.staff && x === 'Staff') && !(desc.fenetre && x === 'window')).join(', ') + ' } = env;\n'
    // Des globaux « window.X » du site (ex. window.SZG_SYSTEMES de shop.js : les systèmes de tailles), copiés tels quels
    // et joints au window de l'env.
    /* (2026-12-01) les noms de « fenetre » sont AJOUTÉS au window de l'environnement, pas à une copie : Object.assign({}, …)
       perdait les champs RELIÉS à l'état (site-env : avis, jetons, vœux — des accesseurs non énumérables). */
    + (desc.fenetre ? 'const window = (() => {\n' + desc.fenetre.map((f) => require('./extraire-def')(lire(f.fichier), f.nom, f.fichier, '')).join('\n')
      + '\nreturn Object.assign(env.window || {}, { ' + desc.fenetre.map((f) => f.nom).join(', ') + ' });\n})();\n' : '')
    /* (2026-12-08) les noms de « fenetre » que le code copié appelle NUS (ex. szEnsembleN dans la carte de shop.js) :
       déclarés aussi dans le module (option nu: true) — sans quoi la carte levait une ReferenceError (aperçu carte en échec au n° 83). */
    + ((desc.fenetre && desc.fenetre.some((f) => f.nu)) ? 'const { ' + desc.fenetre.filter((f) => f.nu).map((f) => f.nom).join(', ') + ' } = window;\n' : '')
    // data.js _lsSetOrig : global du site (staff.js, cfgVersion…) — visible de TOUS les modules générés, pas du seul TursoDB
    + 'const _lsSetOrig = env.turso._lsSetOrig;\n';
  if (desc.staff) {
    // Des DONNÉES de staff.js (ex. ROLES : le libellé d'un rôle), copiées par fermeture et jointes au Staff de l'env
    // (qui garde les droits, la session et les préférences).
    // desc.staffNatif : des fonctions de staff.js REMPLACÉES par le domaine (env.staffNatif) — ce qui tient à la PAGE
    // (minuteries d'inactivité, modules d'administration) et que la coquille reprend autrement.
    const natifs = desc.staffNatif || [];
    const st = fermeture(corpsModule(lire('staff.js'), 'const Staff = (() => {'), desc.staff, { fichier: 'staff.js', exclure: natifs });
    n += st.noms.length;
    src += 'const Staff = (() => {\n' + (natifs.length ? 'const { ' + natifs.join(', ') + ' } = env.staffNatif;\n' : '') + st.texte + '\nreturn Object.assign({}, env.Staff, { ' + desc.staff.join(', ') + ' });\n})();\n';
  }
  if (desc.turso) {
    const t = fermeture(corpsModule(lire('data.js'), 'const TursoDB = (() => {'), desc.turso, { fichier: 'data.js',
      exclure: ['call', '_reliableCall', 'setLocalOnly', 'refusLisible', '_currentSessionToken', '_lsSetOrig'].concat(desc.tursoExclure || [], desc.tursoNatif || []) });
    n += t.noms.length;
    // desc.tursoNatif : des fonctions de data.js REMPLACÉES par le domaine (env.tursoNatif) — ce qui dessine au canevas
    // (_compressForUpload…), fait par la page d'images locale du moteur
    src += 'const TursoDB = (() => {\nconst { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;\n'
      + ((desc.tursoNatif || []).length ? 'const { ' + desc.tursoNatif.join(', ') + ' } = env.tursoNatif;\n' : '')
      // data.js _currentSessionToken (exclu) : le jeton de la session, relu d'avance par l'env
      + 'const _currentSessionToken = () => (env.turso.sessionToken && env.turso.sessionToken()) || null;\n' + t.texte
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
  // LES DROITS NOMMÉS dans le code copié (_droit('x'), can('x'), _peut('x'), _hp('x'), hasPermission(s, 'x')…) : le
  // domaine les relit d'avance sans avoir à les énumérer à la main (« photos » oublié pour l'import, 2026-11-30).
  const droitsNommes = [...new Set((src.replace(/\/\*[\s\S]*?\*\//g, ' ')
    .match(/\b(?:_droit|can|_peut|_hp|_anCan|_can|hasPermission)\(\s*(?:[\w$.]+\s*,\s*)?'[a-z][\w-]*(?::[\w-]+)?'/g) || [])
    .map((x) => x.match(/'([^']+)'$/)[1])
    // …et toute chaîne qui EST un droit connu de staff.js (« _liqCoeur('_liquidationDonnees', [], 'liquidation') » : le
    // droit passé en argument à une enveloppe)
    .concat((src.match(/'[a-z][a-z-]*(?::[a-z]+)?'/g) || []).map((x) => x.slice(1, -1)).filter((x) => DROITS_CONNUS.has(x))))].sort();
  src += 'return { ' + desc.modules.map((m) => m.global + ', ').join('') + 'TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ' + JSON.stringify(droitsNommes) + ' };\n};\n';
  /* (2027-01-02) LES CATÉGORIES VIVANTES : la liste figée du site devient celle que le moteur tient à jour. C'était une retouche à la
     main de chaque cœur généré : régénérer « import » l'a effacée, et le correctif n° 253 est parti avec la liste figée. */
  src = src.replace(/^const (_?CAT_LABELS) = \{[^{}\n]*\};.*$/gm, "const $1 = require('./cles.json').CAT_LABELS;   // la liste vivante (donnees.js majCategories)");
  // Un « Promo.getCoupons() » vers un nom que le module généré n'exporte pas lèverait à l'usage (ou se tairait derrière
  // un typeof) : on refuse ici, au lieu de le découvrir au banc.
  // SZ_BROUILLON=chemin : le source tel qu'assemblé, AVANT les contrôles (l'outil qui complète une description le lit)
  if (process.env.SZ_BROUILLON) fs.writeFileSync(process.env.SZ_BROUILLON, src);
  const manque = [];
  // Le CODE seulement : un « onclick="Expenses._receiptFullscreen()" » dans le HTML d'un gabarit n'est pas un appel du
  // moteur (chaînes simples et doubles retirées ; dans un gabarit `…`, seules les ${…} restent).
  const codeSeul = codeSansTexte(src);
  desc.modules.forEach((m) => {
    const re = new RegExp('\\b' + m.global + '\\.([A-Za-z_$][\\w$]*)', 'g');
    let x;
    while ((x = re.exec(codeSeul))) if (!m.coeurs.includes(x[1]) && !manque.includes(m.global + '.' + x[1])) manque.push(m.global + '.' + x[1]);
  });
  // De même pour TursoDB : un nom ni copié de data.js, ni fourni par l'environnement commun (site-env), ni déclaré
  // fourni par le domaine (`tursoFournis`).
  const tFournis = ['call', '_reliableCall', 'setLocalOnly', 'refusLisible', 'uploadObjectIfDataUrl', 'deleteObject', 'verdictConfig', '_lsSetOrig', 'sessionToken', 'uploadObject', 'uploadInlineImages', 'deleteInlineImages', 'syncAndReconcileList'].concat(desc.turso || [], desc.tursoFournis || []);
  const reT = /(?:^|[^\w$.])TursoDB\.([A-Za-z_$][\w$]*)/g;
  let y;
  while ((y = reT.exec(src))) if (!tFournis.includes(y[1]) && !manque.includes('TursoDB.' + y[1])) manque.push('TursoDB.' + y[1]);
  // De même pour DB : une lecture ni copiée de data.js (`db`), ni fournie par l'environnement commun (site-env : getOrders…).
  const dFournis = ['getOrders', 'getUsers', 'getRefunds', 'getProducts', 'getProductById', 'getInvCats'].concat(desc.db || [], desc.dbFournis || []);
  const reD = /(?:^|[^\w$.])DB\.([A-Za-z_$][\w$]*)/g;
  let z;
  while ((z = reD.exec(codeSeul))) if (!dFournis.includes(z[1]) && !manque.includes('DB.' + z[1])) manque.push('DB.' + z[1]);
  if (manque.length) throw new Error(nom + ' : appel(s) vers un nom non exporté — ajouter aux cœurs : ' + manque.join(', '));
  // LES GARDES « typeof X !== 'undefined' » VERS UN MODULE DU SITE que le cœur ne fournit pas : au moteur la branche ne
  // s'exécute JAMAIS (ainsi Fibres pour la composition d'une fiche importée, 2026-11-30). Signalées (pas refusées : une
  // garde vers la page — Lang, PrintAgent… — est souvent voulue) ; `gardesVoulues` les reconnaît une à une.
  const connus = new Set(desc.env.concat(desc.modules.map((m) => m.global), desc.gardesVoulues || [],
    ['TursoDB', 'DB', 'window', 'document', 'navigator', 'module', 'require', 'crypto', 'Intl', 'globalThis', 'process', 'Buffer', 'Blob', 'File',
      'URL', 'AbortController', 'structuredClone', 'BgSync', 'Lang', 'PrintAgent', 'Toast', 'Staff', 'Auth', 'App', 'sessionStorage']));
  // ⚠ (2026-12-01) Newsletter et Social NE SONT PLUS « connus » : une garde vers eux est un vrai module du site (l'envoi des
  // courriels, la publication) — le moteur le fournit (modules) ou le déclare voulu (gardesVoulues). Ils masquaient la
  // facture par courriel (« module d'envoi absent ») sans que rien ne le dise.
  const gardes = [...new Set((codeSeul.match(/typeof\s+([A-Z][\w$]*)\s*[!=]==/g) || []).map((x) => x.replace(/typeof\s+/, '').replace(/\s*[!=]==$/, '')))]
    .filter((g) => !connus.has(g) && !new RegExp('(?:const|let|var|function)\\s+' + g + '(?![\\w$])').test(codeSeul));
  if (gardes.length) console.log('⚠ ' + nom + ' : garde(s) typeof vers un module non fourni — ' + gardes.join(', '));
  // UN APPEL NU vers un module du site que le cœur ne fournit pas (« Tax.getRules() ») lèverait « Tax is not defined » à
  // l'usage : refusé ici. (Les objets du langage et ceux de l'environnement ne comptent pas.)
  const JS = new Set(['Object', 'Array', 'Math', 'JSON', 'Date', 'Number', 'String', 'Promise', 'Intl', 'Set', 'Map', 'WeakMap', 'WeakSet', 'Error',
    'TypeError', 'RangeError', 'RegExp', 'Symbol', 'Reflect', 'Boolean', 'BigInt', 'Uint8Array', 'Uint16Array', 'Uint32Array', 'Int32Array',
    'Float64Array', 'ArrayBuffer', 'DataView', 'TextEncoder', 'TextDecoder', 'URLSearchParams', 'Proxy', 'Atomics', 'Function']);
  const nus = [...new Set((codeSeul.match(/(?:^|[^\w$.'"`])([A-Z][\w$]*)\.[A-Za-z_$]/g) || []).map((x) => x.replace(/^[^A-Z]*/, '').replace(/\.[\s\S]*$/, '')))]
    .filter((g) => !JS.has(g) && !connus.has(g) && !gardes.includes(g)   // gardé par typeof : déjà signalé plus haut
      // une déclaration, un nom d'une déclaration multiple, ou un PARAMÈTRE de fonction (« (L) => L.map », « function (A, L) »)
      && !new RegExp('(?:const|let|var|function|class)\\s+' + g + '(?![\\w$])|,\\s*' + g + '\\s*=(?!=)|[(,]\\s*' + g + '\\s*(?:=[^=>]|[,)])|(?:^|[^\\w$.])' + g + '\\s*=>').test(codeSeul)
      && !new RegExp('[{,]\\s*' + g + '\\s*[,}]').test((codeSeul.match(/^const \{[^}]*\} = env;$/m) || [''])[0]));
  if (nus.length) throw new Error(nom + ' : module(s) du site employé(s) sans être fourni(s) — ' + nus.join(', '));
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
