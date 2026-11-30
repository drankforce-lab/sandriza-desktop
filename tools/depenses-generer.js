'use strict';
/* ══ CE QUE LA COMPTABILITÉ LIT DES DÉPENSES, TIRÉ DE expenses.js (générateur) ══
   expenses.js est un écran (formulaires, tableaux) : il ne se porte pas en entier. La comptabilité n'en lit que le
   stockage, les catégories et la PART DÉDUCTIBLE (repas 50 %, usage mixte, part d'affaires d'un véhicule) — copiés ici
   TELS QUELS. Relancer quand expenses.js change :
     node tools/depenses-generer.js [chemin du site]
   Sortie : src/moteur/depenses-coeur.js — « function creer(env) », env : localStorage, Vehicules. */
const fs = require('fs');
const path = require('path');
const SITE = process.argv[2] || path.join(__dirname, '..', '..', 'Sandriza');
const SRC = fs.readFileSync(path.join(SITE, 'assets', 'js', 'expenses.js'), 'utf8').replace(/\r\n/g, '\n');
const extraire = (nom) => require('./extraire-def')(SRC, nom, 'expenses.js');

const DEFS = ['LS', 'CATS', 'CAT_MAP', '_get', 'getExpenses', 'getExpensesByYear', '_partSaisie', 'partDeductible', '_partCategorie',
  'montantDeductible', 'taxesRecuperables', 'tpsAdmissible', 'tvqAdmissible', 'total', 'totalBrut'];
const RENDUS = ['CATS', 'CAT_MAP', 'getExpenses', 'getExpensesByYear', 'partDeductible', 'montantDeductible', 'taxesRecuperables', 'tpsAdmissible', 'tvqAdmissible', 'total', 'totalBrut'];
const pos = (n) => { const m = new RegExp('\\n\\s*(?:const|let) ' + n + ' +=').exec(SRC); if (!m) throw new Error('introuvable : ' + n); return m.index; };
const corps = DEFS.slice().sort((a, b) => pos(a) - pos(b)).map(extraire).join('\n');
const src = "'use strict';\n/* GÉNÉRÉ par tools/depenses-generer.js depuis expenses.js — NE PAS MODIFIER À LA MAIN. */\n"
  + 'module.exports = function creer(env) {\nconst { localStorage, Vehicules } = env;\n' + corps + '\nreturn { ' + RENDUS.join(', ') + ' };\n};\n';
try { new Function('module', src.replace("'use strict';", '')); } catch (e) { throw new Error('depenses-coeur ne se compile pas : ' + e.message); }
fs.writeFileSync(path.join(__dirname, '..', 'src', 'moteur', 'depenses-coeur.js'), src);
console.log('✓ depenses-coeur.js : ' + DEFS.length + ' définitions');
