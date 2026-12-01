'use strict';
/* ══ LE MENU DU HAUT, SANS PAGE (étape 8.3) ══
   Le modèle de la barre de menus est bâti par le SITE (appbar.js) et envoyé à la coquille (menu:modele), qui le peint.
   En mode natif il n'y a pas de page : les pièces qui FABRIQUENT LES DONNÉES du modèle — MODELE, nettoyer, modeleFiltre
   (entrées filtrées par les DROITS), le bloc du compte, les réglages, le rôle, la session — sont copiées TELLES QUELLES
   par fermeture dans src/moteur/menu-coeur.js. Ce qui dessine la barre dans la page n'est pas copié.
     node tools/menu-generer.js [chemin du site]
   Relancer quand appbar.js change (le contrôle --verifier refuse une copie périmée). */
const fs = require('fs');
const path = require('path');
const { fermeture, corpsModule } = require('./fermeture-defs');
const args = process.argv.slice(2);
const verifier = args.includes('--verifier');
const SITE = args.find((a) => !a.startsWith('--')) || path.join(__dirname, '..', '..', 'Sandriza');
// sans le dépôt du site à côté (le travail « windows » de build.yml ne le récupère pas) : on le DIT, sans comparer
if (verifier && !fs.existsSync(path.join(SITE, 'assets', 'js', 'appbar.js'))) { console.log('⚠ dépôt du site absent : menu-coeur.js NON comparé à appbar.js'); process.exit(0); }
const A = fs.readFileSync(path.join(SITE, 'assets', 'js', 'appbar.js'), 'utf8').replace(/\r\n/g, '\n');
const COEURS = ['modeleFiltre', '_compteDonnees', '_compteItems', '_reglagesItems', '_roleCourant', 'connecte'];
const f = fermeture(corpsModule(A, '(() => {'), COEURS, { fichier: 'appbar.js' });
// R (les réglages d'affichage du poste) est COPIÉ avec ses valeurs par défaut ; la coquille lui donne les siens (__poserR)
const ENV = ['Staff', 'localStorage', 'window', 'document', 'Admin', 'D', 'location', 'screen'];
const src = "'use strict';\n/* GÉNÉRÉ par tools/menu-generer.js depuis appbar.js — NE PAS MODIFIER À LA MAIN. */\n"
  + 'module.exports = function creer(env) {\n'
  + 'const { ' + ENV.join(', ') + ' } = env;\n'
  + f.texte + '\nconst __poserR = (x) => { R = Object.assign({}, R, x || {}); };\nreturn { ' + COEURS.join(', ') + ', __poserR };\n};\n';
try { new Function('module', src.replace("'use strict';", '')); } catch (e) { throw new Error('menu-coeur ne se compile pas : ' + e.message); }
const cible = path.join(__dirname, '..', 'src', 'moteur', 'menu-coeur.js');
if (verifier) {
  let actuel = null; try { actuel = fs.readFileSync(cible, 'utf8'); } catch (e) {}
  if (actuel !== src) { console.log('✗ menu-coeur.js n’est plus la copie d’appbar.js — node tools/menu-generer.js'); process.exit(1); }
  console.log('✓ menu-coeur.js identique à appbar.js'); process.exit(0);
}
fs.writeFileSync(cible, src);
console.log('✓ menu-coeur.js : ' + f.noms.length + ' définitions');
