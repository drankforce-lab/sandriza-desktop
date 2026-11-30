'use strict';
/* ══ L'ATELIER D'IMPRESSION PROMO, TIRÉ DE promoprint.js (générateur) ══
   Les cœurs qui NE PEIGNENT PAS — écrire un modèle (refus et fusion), le redimensionner, les réglages de l'inspecteur,
   un nouvel élément, dupliquer, supprimer, les formats, un nouveau modèle — avec leurs dépendances
   (fermeture) et les appels de data.js (TursoDB.syncPrivateList : seule l'entrée changée part). COPIÉS TELS QUELS.
   ⚠ Ce qui PEINT ou IMPRIME (vignettes, aperçus, planche, lots, logothèque, imprimante, calibration — liée à
   l'imprimante interrogée par la page —, éditeur) reste dans la page :
   un seul peintre (_paint), comme le dit l'en-tête de promoprint.js — voir domaines/promoprint.js.
   Relancer quand promoprint.js ou data.js change :
     node tools/promoprint-generer.js [chemin du site]
   Sortie : src/moteur/promoprint-coeur.js — « function creer(env) ». */
const fs = require('fs');
const path = require('path');
const { fermeture, corpsModule } = require('./fermeture-defs');
const SITE = process.argv[2] || path.join(__dirname, '..', '..', 'Sandriza');
const lire = (f) => fs.readFileSync(path.join(SITE, 'assets', 'js', f), 'utf8').replace(/\r\n/g, '\n');

const COEURS = ['_promoModeleEcrire', '_promoRedimensionnerCoeur', '_promoReglagesCoeur', '_promoElementModele',
  '_promoDupliquerCoeur', '_promoSupprimerCoeur', '_promoFormatEcrire', '_promoFormatSupprimerCoeur', '_promoNouveauCoeur'];
const TURSO = ['syncPrivateList', 'configListUpsert', 'configListRemove', 'lastListError'];
const ENV = ['localStorage', 'Staff', 'Toast', 'Lang', 'window', 'document', 'setTimeout', 'Date', 'Math', 'console'];

const turso = fermeture(corpsModule(lire('data.js'), 'const TursoDB = (() => {'), TURSO, { fichier: 'data.js', exclure: ['call', '_reliableCall', 'setLocalOnly', 'refusLisible'] });
const pp = fermeture(corpsModule(lire('promoprint.js'), 'window.PromoPrint = (function () {'), COEURS, { fichier: 'promoprint.js' });
const src = "'use strict';\n/* GÉNÉRÉ par tools/promoprint-generer.js depuis promoprint.js et data.js — NE PAS MODIFIER À LA MAIN. */\n"
  + 'module.exports = function creer(env) {\n'
  + 'const { ' + ENV.join(', ') + ' } = env;\n'
  + 'const TursoDB = (() => {\nconst { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;\n' + turso.texte
  + '\nreturn Object.assign({}, env.turso, { setLocalOnly, ' + TURSO.join(', ') + ' });\n})();\n'
  + 'const PromoPrint = (() => {\n' + pp.texte + '\nreturn { ' + COEURS.join(', ') + ' };\n})();\n'
  + 'return { PromoPrint, TursoDB };\n};\n';
try { new Function('module', src.replace("'use strict';", '')); } catch (e) { throw new Error('promoprint-coeur ne se compile pas : ' + e.message); }
fs.writeFileSync(path.join(__dirname, '..', 'src', 'moteur', 'promoprint-coeur.js'), src);
console.log('✓ promoprint-coeur.js : ' + (turso.noms.length + pp.noms.length) + ' définitions');
