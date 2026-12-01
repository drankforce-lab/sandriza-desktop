'use strict';
/* ══ LES PORTES D'IMPRESSION, COPIÉES TELLES QUELLES (étape 8.3) ══
   pont.js imprimantesEtat, imprimantesListe, imprimantesDefinir, etiquettesLisibilite, etiquettesPlanche — et ce qu'elles
   emploient (_cfgLivraison…) — copiées par fermeture dans src/moteur/impression-ops.js, sous forme d'un TEXTE exécuté
   dans la page d'impression native (où vit PrintAgent). _session, _droit, _non y sont fournis par le domaine (la session
   et les droits jugés par le moteur, passés en instantané).
   ⚠ Exclues : imprimantes:choisir (une boîte de choix DESSINÉE dans la page — invisible dans une fenêtre cachée) et
   imprimantes:tester (Admin._paTest).
     node tools/impression-ops-generer.js [chemin du site] */
const fs = require('fs');
const path = require('path');
const { fermeture, corpsModule } = require('./fermeture-defs');
const SITE = process.argv[2] || path.join(__dirname, '..', '..', 'Sandriza');
const P = fs.readFileSync(path.join(SITE, 'assets', 'js', 'pont.js'), 'utf8').replace(/\r\n/g, '\n');
const PORTES = { 'imprimantes:etat': 'imprimantesEtat', 'imprimantes:liste': 'imprimantesListe', 'imprimantes:definir': 'imprimantesDefinir',
  'etiquettes:lisibilite': 'etiquettesLisibilite', 'etiquettes:planche': 'etiquettesPlanche' };
const f = fermeture(corpsModule(P, '(() => {'), Object.values(PORTES), { fichier: 'pont.js', exclure: ['_session', '_droit', '_non', '_ouvrirFenetre'] });
// les droits que ces portes peuvent demander (relevés dans le texte copié) : le domaine les juge d'avance
const droits = [...new Set((f.texte.match(/_droit\('([\w:-]+)'\)/g) || []).map((x) => x.slice(8, -2)))].sort();
const src = "'use strict';\n/* GÉNÉRÉ par tools/impression-ops-generer.js depuis pont.js — NE PAS MODIFIER À LA MAIN. */\n"
  + 'module.exports = {\n  OPS: ' + JSON.stringify(PORTES) + ',\n  DROITS: ' + JSON.stringify(droits) + ',\n  TEXTE: ' + JSON.stringify(f.texte) + ',\n};\n';
try { new Function(f.texte); } catch (e) { throw new Error('les portes d’impression ne se compilent pas : ' + e.message); }
fs.writeFileSync(path.join(__dirname, '..', 'src', 'moteur', 'impression-ops.js'), src);
console.log('✓ impression-ops.js : ' + f.noms.length + ' définitions, droits ' + droits.join(', '));
