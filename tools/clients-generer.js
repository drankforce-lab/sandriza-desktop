'use strict';
/* ══ LA FICHE CLIENT, TIRÉE D'admin.js, data.js, analytics.js et phone.js (générateur) ══
   La liste (onglets, recherche, page, la ligne allégée et son SEGMENT — la règle d'analytics.js, jamais recopiée),
   la fiche (_clientApercu) et son écriture (_clientEcrire : unicité du courriel comptes supprimés COMPRIS, téléphone
   validé, mot de passe par le canal séparé — haché au serveur, jamais dans le cache —, avis attendu avant d'être
   annoncé). De data.js : les lectures, la corbeille, la restauration, le changement de mot de passe ; de
   l'anti-force-brute (RateLimit), l'effacement des échecs. COPIÉS TELS QUELS. Relancer quand ces fichiers changent :
     node tools/clients-generer.js [chemin du site]
   Sortie : src/moteur/clients-coeur.js — « function creer(env) » (voir domaines/clients.js). */
const fs = require('fs');
const path = require('path');
const SITE = process.argv[2] || path.join(__dirname, '..', '..', 'Sandriza');
const lire = (f) => fs.readFileSync(path.join(SITE, 'assets', 'js', f), 'utf8').replace(/\r\n/g, '\n');
const ADMIN = lire('admin.js'), DATA = lire('data.js'), ANALYTICS = lire('analytics.js'), PHONE = lire('phone.js');
const X = require('./extraire-def');
const pos = (src, n) => { const m = new RegExp('\\n\\s*(?:(?:const|let) ' + n + ' +=|(?:async )?function ' + n + '\\()').exec(src); if (!m) throw new Error('introuvable : ' + n); return m.index; };
const bloc = (src, fichier, noms) => noms.slice().sort((a, b) => pos(src, a) - pos(src, b)).map((n) => X(src, n, fichier)).join('\n');
// RateLimit est un module de data.js : ses définitions internes s'y trouvent après « const RateLimit = (() => { »
const RL = DATA.slice(DATA.indexOf('const RateLimit = (() => {'));

const DONNEES = ['keys', 'get', 'set', 'getUsers', 'saveUsers', 'getUserById', 'softDeleteUser', 'restoreUser', 'changeUserPassword', 'getOrders',
  'getRefunds', 'getRefundsByUser', 'getStoreCredits', 'getStoreCreditsByUser'];
const DB_RENDUS = ['getUsers', 'saveUsers', 'getUserById', 'softDeleteUser', 'restoreUser', 'changeUserPassword', 'getOrders', 'getRefunds',
  'getRefundsByUser', 'getStoreCredits', 'getStoreCreditsByUser'];
const COEURS = ['CAT_LABELS', '_hp', '_getReturnRequests', '_clientsDonnees', '_clientLigne', '_clientApercu', '_clientEcrire'];
const ENV = ['localStorage', 'Staff', 'Date', 'Math', '_sendCustPwChangedNotice'];

const src = "'use strict';\n/* GÉNÉRÉ par tools/clients-generer.js depuis admin.js, data.js, analytics.js et phone.js — NE PAS MODIFIER À LA MAIN. */\n"
  + 'module.exports = function creer(env) {\n'
  + 'const { ' + ENV.join(', ') + ' } = env;\n'
  + 'const TursoDB = env.turso;\n'
  + 'const Analytics = (() => {\n' + bloc(ANALYTICS, 'analytics.js', ['SEG_META', '_segmentCoeur', '_segmentLibelle']) + '\nreturn { _segmentCoeur, _segmentLibelle };\n})();\n'
  + 'const Phone = (() => {\n' + bloc(PHONE, 'phone.js', ['isValid']) + '\nreturn { isValid };\n})();\n'
  + 'const RateLimit = (() => {\n' + bloc(RL, 'data.js (RateLimit)', ['_key', '_read', '_write', 'clearFailures']) + '\nreturn { clearFailures };\n})();\n'
  + 'const DB = (() => {\nconst updateUser = env.db.updateUser;\n' + bloc(DATA, 'data.js', DONNEES)
  + '\nreturn Object.assign({}, env.db, { ' + DB_RENDUS.join(', ') + ' });\n})();\n'
  + bloc(ADMIN, 'admin.js', COEURS) + '\n'
  + 'return { ' + COEURS.filter((n) => n !== '_hp').join(', ') + ', DB };\n};\n';
try { new Function('module', src.replace("'use strict';", '')); } catch (e) { throw new Error('clients-coeur ne se compile pas : ' + e.message); }
fs.writeFileSync(path.join(__dirname, '..', 'src', 'moteur', 'clients-coeur.js'), src);
console.log('✓ clients-coeur.js');
