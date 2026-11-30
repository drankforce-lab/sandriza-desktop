'use strict';
/* ══ LA FACTURATION, TIRÉE DE billing.js ET DE data.js (générateur) ══
   Les cœurs sans DOM de billing.js — les six tuiles et l'âge des comptes à recevoir (_facturationDonnees), marquer
   payée / annuler le paiement (_facturePayerCoeur, « payée » seulement quand le serveur l'a prise), la suppression
   définitive (_factureSupprimerCoeur, les points gagnés retirés) — et, de data.js, la suppression d'une facture
   (deleteInvoice : la commande perd SEULEMENT son lien, et seulement s'il désigne encore cette facture).
   COPIÉS TELS QUELS. Relancer quand billing.js ou data.js change :
     node tools/facturation-generer.js [chemin du site]
   Sortie : src/moteur/facturation-coeur.js — « function creer(env) » (voir domaines/factures.js). */
const fs = require('fs');
const path = require('path');
const SITE = process.argv[2] || path.join(__dirname, '..', '..', 'Sandriza');
const lire = (f) => fs.readFileSync(path.join(SITE, 'assets', 'js', f), 'utf8').replace(/\r\n/g, '\n');
const BILLING = lire('billing.js'), DATA = lire('data.js');
const X = require('./extraire-def');
const pos = (src, n) => { const m = new RegExp('\\n\\s*(?:(?:const|let) ' + n + ' +=|(?:async )?function ' + n + '\\()').exec(src); if (!m) throw new Error('introuvable : ' + n); return m.index; };
const bloc = (src, fichier, noms) => noms.slice().sort((a, b) => pos(src, a) - pos(src, b)).map((n) => X(src, n, fichier)).join('\n');

const TURSO = ['pointsSupprimer'];
const DONNEES = ['keys', 'get', 'set', 'getUsers', 'getOrders', 'getOrderById', 'getInvoices', 'saveInvoices', 'getInvoiceById', 'deleteInvoice', 'getRefunds'];
const DB_RENDUS = ['getUsers', 'getOrders', 'getOrderById', 'getInvoices', 'saveInvoices', 'getInvoiceById', 'deleteInvoice', 'getRefunds'];
const COEURS = ['_facturationDonnees', '_facturePayerCoeur', '_factureSupprimerCoeur'];
const ENV = ['localStorage', 'Staff', 'Expenses', 'Date', 'Math', 'console'];

const src = "'use strict';\n/* GÉNÉRÉ par tools/facturation-generer.js depuis billing.js et data.js — NE PAS MODIFIER À LA MAIN. */\n"
  + 'module.exports = function creer(env) {\n'
  + 'const { ' + ENV.join(', ') + ' } = env;\n'
  + 'const TursoDB = (() => {\nconst { call } = env.turso;\n' + bloc(DATA, 'data.js', TURSO)
  + '\nreturn Object.assign({}, env.turso.base, { ' + TURSO.join(', ') + ' });\n})();\n'
  + 'const DB = (() => {\n' + bloc(DATA, 'data.js', ['_logEchec']) + '\n' + bloc(DATA, 'data.js', DONNEES)
  + '\nreturn Object.assign({}, env.db, { ' + DB_RENDUS.join(', ') + ' });\n})();\n'
  + bloc(BILLING, 'billing.js', COEURS) + '\n'
  + 'return { ' + COEURS.join(', ') + ', DB };\n};\n';
try { new Function('module', src.replace("'use strict';", '')); } catch (e) { throw new Error('facturation-coeur ne se compile pas : ' + e.message); }
fs.writeFileSync(path.join(__dirname, '..', 'src', 'moteur', 'facturation-coeur.js'), src);
console.log('✓ facturation-coeur.js : ' + (TURSO.length + DONNEES.length + 1 + COEURS.length) + ' définitions');
