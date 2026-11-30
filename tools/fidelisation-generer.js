'use strict';
/* ══ LA FIDÉLISATION, TIRÉE DU SITE (générateur) ══
   Les cœurs sans DOM de loyalty.js (sondages et invitations, programme de points, notification), d'ambassadrices.js,
   de parrainage.js et de paliers.js — avec TOUTES les définitions dont ils dépendent, trouvées par fermeture
   (tools/fermeture-defs.js) — et, de data.js (TursoDB), les appels au serveur qu'ils font. COPIÉS TELS QUELS, chaque
   module dans sa propre portée (leurs noms internes se recoupent : _peut, reglages, actif…).
   Relancer quand l'un de ces fichiers change :
     node tools/fidelisation-generer.js [chemin du site]
   Sortie : src/moteur/fidelisation-coeur.js — « function creer(env) » (voir domaines/fidelisation.js). */
const fs = require('fs');
const path = require('path');
const { fermeture, corpsModule } = require('./fermeture-defs');
const SITE = process.argv[2] || path.join(__dirname, '..', '..', 'Sandriza');
const lire = (f) => fs.readFileSync(path.join(SITE, 'assets', 'js', f), 'utf8').replace(/\r\n/g, '\n');

// Un module du site : sa fermeture, dans sa propre portée, qui rend ses cœurs.
function module_(fichier, global, entrees, exclure) {
  const T = lire(fichier);
  const ouv = ['window.' + global + ' = (() => {', 'const ' + global + ' = (() => {'].find((o) => T.indexOf(o) >= 0);
  if (!ouv) throw new Error(fichier + ' : ouverture introuvable');
  const r = fermeture(corpsModule(T, ouv), entrees, { fichier, exclure });
  return { texte: 'const ' + global + ' = (() => {\n' + r.texte + '\nreturn { ' + entrees.join(', ') + ' };\n})();\n', n: r.noms.length };
}

const TURSO = ['syncPrivateList', 'setConfig', 'pointsAjuster', 'ambassadricesBilan', 'ambassadricesAdmin', 'parrainageAdmin', 'palierEtat',
  'anticipesLire', 'lastListError', 'configListUpsert', 'configListRemove'];
const MODULES = [
  ['loyalty.js', 'Loyalty', ['_fidelisationDonnees', '_sondageFormDonnees', '_sondageEcrireCoeur', '_fidelisationSondage', '_fidelisationSupprimerSondageCoeur',
    '_fidelisationSupprimerInviteCoeur', '_fidelisationViderInvitesCoeur', '_pointsReglagesDonnees', '_pointsReglagesEcrire', '_pointsAjusterCoeur',
    '_fidelisationNotificationCoeur']],
  ['ambassadrices.js', 'Ambassadrices', ['_donnees', '_reglagesEcrire', '_ambassadriceEcrire', '_demandeTraiter', '_verser']],
  ['parrainage.js', 'Parrainage', ['_donnees', '_reglagesEcrire', '_verser']],
  ['paliers.js', 'Paliers', ['_donnees', '_reglagesEcrire']],
];
const ENV = ['localStorage', 'Staff', 'Lang', 'Date', 'Math', 'console'];

const D = lire('data.js');
const turso = fermeture(corpsModule(D, 'const TursoDB = (() => {'), TURSO, { fichier: 'data.js', exclure: ['call', '_reliableCall', 'setLocalOnly', 'refusLisible'] });
let n = turso.noms.length;
const mods = MODULES.map(([f, g, e]) => { const m = module_(f, g, e); n += m.n; return m.texte; });
const src = "'use strict';\n/* GÉNÉRÉ par tools/fidelisation-generer.js depuis loyalty.js, ambassadrices.js, parrainage.js, paliers.js et data.js — NE PAS MODIFIER À LA MAIN. */\n"
  + 'module.exports = function creer(env) {\n'
  + 'const { ' + ENV.join(', ') + ' } = env;\n'
  + 'const TursoDB = (() => {\nconst { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;\n' + turso.texte
  + '\nreturn Object.assign({}, env.turso, { setLocalOnly, ' + TURSO.join(', ') + ' });\n})();\n'
  + 'const DB = env.db;\n'
  + mods.join('')
  + 'return { ' + MODULES.map((m) => m[1]).join(', ') + ', TursoDB };\n};\n';
try { new Function('module', src.replace("'use strict';", '')); } catch (e) { throw new Error('fidelisation-coeur ne se compile pas : ' + e.message); }
fs.writeFileSync(path.join(__dirname, '..', 'src', 'moteur', 'fidelisation-coeur.js'), src);
console.log('✓ fidelisation-coeur.js : ' + n + ' définitions');
