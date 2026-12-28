'use strict';
/* ══ LE CŒUR DE LA CONCILIATION BANCAIRE, TIRÉ DE bankrec.js (générateur) ══
   Les règles de la conciliation (verrou, administrateur général, écart nul pour « complétée », anti-doublons des imports,
   envoi à la version attendue) vivent dans les cœurs BankRec._banque* du site. Le moteur les reprend COPIÉS TELS QUELS —
   jamais réécrits à la main : une pièce comptable dont deux définitions divergent est une pièce fausse.
   Relancer quand bankrec.js change :
     node tools/bankrec-generer.js [chemin du site]
   Avec, de expenses.js, la lecture des dépenses d'une année et les catégories (l'import des dépenses).
   Sortie : src/moteur/bankrec-coeur.js — « function creer(env) » ; env fournit les noms du site (voir bankrec-env.js). */
const fs = require('fs');
const path = require('path');
const SITE = process.argv[2] || path.join(__dirname, '..', '..', 'Sandriza');
const SRC = fs.readFileSync(path.join(SITE, 'assets', 'js', 'bankrec.js'), 'utf8').replace(/\r\n/g, '\n');   // la même sortie sur tous les postes (autocrlf)
const extraire = (nom) => require('./extraire-def')(SRC, nom, 'bankrec.js');

const DEFS = ['RETAIN', 'LS', 'TK', 'NOW', 'CY', '_getYear', '_conf', '_envoyerAnnee', '_dernier', '_oublierEnvoi', '_verdictEnvoi',
  '_setYear', '_autoPurge', '_years', '_uid', '_getRec', '_saveRec', '_newRec', '_delRec', '_addBankEntry', '_updBankEntry',
  '_delBankEntry', '_addPayout', '_updPayout', '_delPayout', '_match', '_unmatch', '_computeSummary', '_fmt', '_esc',
  '_unwrapCache', '_getSquareTxCache', '_banqueCSVTexte', '_estSuper', '_refus', '_ecritureOk', '_banqueDonnees', '_banqueCreer',
  '_banqueSupprimer', '_banqueEntreeEcrire', '_banqueEntreeSupprimer', '_banqueVersementEcrire', '_banqueVersementSupprimer',
  '_banqueApparier', '_banqueDesapparier', '_banqueNotes', '_banqueCompleter', '_banqueVerrouiller', '_banqueImporterSquare',
  '_banqueImporterDepenses', '_banqueDocumentCoeur', '_versementsDeLAnnee',
  // le RAPPORT et l'ARCHIVE de l'année (mode natif, étape 8.3) : le même HTML, le même ZIP que le site
  '_getBiz', '_crc32', '_makeZip', '_BR_PDF_CSS', '_genPdfHtml'];
// Rendus au domaine : les cœurs, l'attente du verdict, et ce que d'autres domaines lisent.
const RENDUS = DEFS.filter((n) => /^_banque/.test(n)).concat(['_oublierEnvoi', '_verdictEnvoi', '_versementsDeLAnnee', '_genPdfHtml', '_makeZip', '_exportZipYearSite']);
// Ce que la page seule sait faire (téléchargements, fenêtre d'impression) : l'environnement les délègue à la page.
const ENV = ['localStorage', 'TursoDB', 'Toast', 'Staff', 'Date', 'Math', '_exportZipYear', '_exportCSV', '_openPdfWin', '_dlBlob'];

const pos = (n) => { const m = new RegExp('\\n\\s*(?:const|let) ' + n.replace(/\$/g, '\\$') + ' +=').exec(SRC); if (!m) throw new Error('introuvable : ' + n); return m.index; };
// Expenses (expenses.js) : ce que l'import des dépenses lit — les dépenses d'une année et les libellés des catégories.
const DEP = fs.readFileSync(path.join(SITE, 'assets', 'js', 'expenses.js'), 'utf8').replace(/\r\n/g, '\n');
const extraireDep = (nom) => require('./extraire-def')(DEP, nom, 'expenses.js');
const expenses = 'const Expenses = (() => {\n' + ['LS', 'CATS', 'CAT_MAP', '_get', 'getExpensesByYear'].map(extraireDep).join('\n')
  + '\nreturn { getExpensesByYear, CAT_MAP };\n})();\n';
/* L'ARCHIVE DE L'ANNÉE telle que le site la compose (_exportZipYear), copiée sous le nom _exportZipYearSite : le nom du site
   reste à l'environnement (la page hors mode natif) ; _dlBlob (le téléchargement) est fourni par le domaine. */
const zipSite = extraire('_exportZipYear').replace(/\bconst _exportZipYear\b/, 'const _exportZipYearSite');
if (!/_exportZipYearSite/.test(zipSite)) throw new Error('_exportZipYear : renommage manqué');
const corps = expenses + DEFS.slice().sort((a, b) => pos(a) - pos(b)).map(extraire).join('\n') + '\n' + zipSite;
const src = "'use strict';\n/* GÉNÉRÉ par tools/bankrec-generer.js depuis bankrec.js — NE PAS MODIFIER À LA MAIN. */\n"
  + 'module.exports = function creer(env) {\n'
  + 'const { ' + ENV.join(', ') + ' } = env;\n'
  + corps + '\n'
  + 'return { ' + RENDUS.join(', ') + ' };\n};\n';
try { new Function('module', src.replace("'use strict';", '')); } catch (e) { throw new Error('bankrec-coeur ne se compile pas : ' + e.message); }
fs.writeFileSync(path.join(__dirname, '..', 'src', 'moteur', 'bankrec-coeur.js'), src);
console.log('✓ bankrec-coeur.js : ' + DEFS.length + ' définitions, ' + RENDUS.length + ' rendues');
