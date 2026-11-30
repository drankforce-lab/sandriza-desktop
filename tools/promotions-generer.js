'use strict';
/* ══ LES PROMOTIONS ET LES COUPONS, TIRÉS DE promo.js (générateur) ══
   Les cœurs sans DOM de promo.js — offres (rabais, ensembles), annonces du bandeau, bascule et suppression (communes :
   une seule liste), rotation du bandeau, coupons (le refus d'un code en double, le cumul, le minimum) — avec TOUTES
   leurs dépendances (fermeture), et les appels de data.js (TursoDB). COPIÉS TELS QUELS.
   ⚠ `initBar` (le dessin du bandeau DANS LA PAGE) est exclu : le moteur demande à la page de se redessiner.
   Relancer quand promo.js ou data.js change :
     node tools/promotions-generer.js [chemin du site]
   Sortie : src/moteur/promotions-coeur.js — « function creer(env) » (voir domaines/promotions.js). */
const fs = require('fs');
const path = require('path');
const { fermeture, corpsModule } = require('./fermeture-defs');
const SITE = process.argv[2] || path.join(__dirname, '..', '..', 'Sandriza');
const lire = (f) => fs.readFileSync(path.join(SITE, 'assets', 'js', f), 'utf8').replace(/\r\n/g, '\n');

const COEURS = ['_offresDonnees', '_offreEcrire', '_annoncesDonnees', '_annonceEcrire', '_promoBasculerCoeur', '_promoSupprimerCoeur',
  '_bandeauRotationCoeur', '_couponsDonnees', '_couponEcrire', '_couponBasculerCoeur', '_couponSupprimerCoeur'];
const TURSO = ['configListUpsert', 'configListRemove', 'lastListError'];
const ENV = ['localStorage', 'Staff', 'Lang', 'Social', 'window', 'initBar', 'Date', 'Math', 'console'];

const turso = fermeture(corpsModule(lire('data.js'), 'const TursoDB = (() => {'), TURSO, { fichier: 'data.js', exclure: ['call', '_reliableCall', 'setLocalOnly', 'refusLisible'] });
const promo = fermeture(corpsModule(lire('promo.js'), 'const Promo = (() => {'), COEURS, { fichier: 'promo.js', exclure: ['initBar'] });
const src = "'use strict';\n/* GÉNÉRÉ par tools/promotions-generer.js depuis promo.js et data.js — NE PAS MODIFIER À LA MAIN. */\n"
  + 'module.exports = function creer(env) {\n'
  + 'const { ' + ENV.join(', ') + ' } = env;\n'
  + 'const TursoDB = (() => {\nconst { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;\n' + turso.texte
  + '\nreturn Object.assign({}, env.turso, { setLocalOnly, ' + TURSO.join(', ') + ' });\n})();\n'
  + 'const DB = env.db;\n'
  + 'const Promo = (() => {\n' + promo.texte + '\nreturn { ' + COEURS.join(', ') + ' };\n})();\n'
  + 'return { Promo, TursoDB };\n};\n';
try { new Function('module', src.replace("'use strict';", '')); } catch (e) { throw new Error('promotions-coeur ne se compile pas : ' + e.message); }
fs.writeFileSync(path.join(__dirname, '..', 'src', 'moteur', 'promotions-coeur.js'), src);
console.log('✓ promotions-coeur.js : ' + (turso.noms.length + promo.noms.length) + ' définitions');
