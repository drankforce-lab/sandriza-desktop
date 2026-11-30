'use strict';
/* ══ LA VENTE AU COMPTOIR, TIRÉE D'admin.js ET DE data.js (générateur) ══
   La vente (_posVente), Tap to Pay (_posTap*), la caisse hors ligne (_posFile*) et la vérification d'un paiement par
   lien (_posVerifierPaiementCoeur) vivent dans admin.js ; ce qu'elles écrivent naît dans data.js (createOrder,
   createInvoice, createUser, la numérotation non devinable, les appels au serveur : stock, points, courriel, tap).
   Tout est COPIÉ TEL QUEL — jamais réécrit à la main : une vente est de l'argent, et deux définitions d'une même
   caisse finiraient par ne plus rendre le même cent, le même numéro, ni le même refus.
   Relancer quand admin.js ou data.js change :
     node tools/vente-generer.js [chemin du site]
   Sorties : src/moteur/vente-coeur.js — « function creer(env) » (voir domaines/caisse.js pour l'environnement) ;
             src/moteur/qr.js — qr.js du site, mot pour mot (il se charge déjà sous Node). */
const fs = require('fs');
const path = require('path');
const SITE = process.argv[2] || path.join(__dirname, '..', '..', 'Sandriza');
const lire = (f) => fs.readFileSync(path.join(SITE, 'assets', 'js', f), 'utf8').replace(/\r\n/g, '\n');
const ADMIN = lire('admin.js'), DATA = lire('data.js');
const X = require('./extraire-def');
const pos = (src, n) => { const m = new RegExp('\\n\\s*(?:(?:const|let) ' + n + ' +=|(?:async )?function ' + n + '\\()').exec(src); if (!m) throw new Error('introuvable : ' + n); return m.index; };
const bloc = (src, fichier, noms) => noms.slice().sort((a, b) => pos(src, a) - pos(src, b)).map((n) => X(src, n, fichier)).join('\n');

// data.js — TursoDB : les appels au serveur dont la vente a besoin (call / _reliableCall viennent du moteur)
const TURSO = ['_tapMotif', 'tap', 'stockCommit', 'courrielBoutique', 'syncSeq', 'caissePrixJetonsEtat', 'passwordResetRequest', 'pointsAttribuer'];
// data.js — DB : le stockage, la numérotation (compteur à pas aléatoire, série masquée), les créations
const DONNEES = ['keys', 'get', 'set', 'getSeq', '_alea', 'nextId', 'getUsers', 'saveUsers', 'createUser', '_NO_PLANCHER', '_NO_PAS_MIN',
  '_NO_SERIE_BASE', '_noSerie', '_nextPublicNo', '_noComplet', 'reserveOrderNumber', 'reserveInvoiceNumber', 'getOrders', 'saveOrders',
  'getOrderById', 'createOrder', '_creerEnBase', 'getInvoices', 'saveInvoices', 'getInvoiceById', 'createInvoice'];
const DB_RENDUS = ['getUsers', 'getOrders', 'saveOrders', 'getOrderById', 'getInvoices', 'saveInvoices', 'getInvoiceById', 'createUser', 'createOrder',
  'createInvoice', 'reserveOrderNumber', 'reserveInvoiceNumber'];
// admin.js — la caisse
const CAISSE = ['fmt', '_hp', '_posMontant', '_posPct', '_posArr', '_posJetonPrix', '_posSuperadmin', '_posAutorise', '_posLignesNettes', '_posTotauxDe',
  '_posClients', '_posNorm', '_posVerifierPaiementCoeur', '_POS_FILE', '_posFileLire', '_posFileEcrire', '_posTaire', '_posSonde', '_posErrReseau',
  '_posFileAjouter', '_posPousser', '_posFileEnCours', '_posFileMaj', '_posFileRetirer', '_posBorne', '_posFileEnvoyer', '_posFileArmer',
  '_posFileDesarmer', '_posFileEtat', '_posFileRelancer', '_posTapAdresse', '_posTapDemarrer', '_posTapEtat', '_posTapAnnuler', '_posVente'];
const RENDUS = ['_posVente', '_posTapDemarrer', '_posTapEtat', '_posTapAnnuler', '_posFileEtat', '_posFileEnvoyer', '_posFileRelancer', '_posVerifierPaiementCoeur', '_posFileLire'];
const ENV = ['localStorage', 'Staff', 'Toast', 'Cart', 'Billing', 'QR', 'location', 'navigator', 'window', 'fetch', 'setTimeout', 'setInterval',
  'clearInterval', 'AbortController', 'Date', 'Math', 'crypto'];

const src = "'use strict';\n/* GÉNÉRÉ par tools/vente-generer.js depuis admin.js et data.js — NE PAS MODIFIER À LA MAIN. */\n"
  + 'module.exports = function creer(env) {\n'
  + 'const { ' + ENV.join(', ') + ' } = env;\n'
  + '// ── data.js : TursoDB (ce que la vente appelle au serveur) ──\n'
  + 'const TursoDB = (() => {\nconst { call, _reliableCall, _currentSessionToken } = env.turso;\n' + bloc(DATA, 'data.js', TURSO)
  + '\nreturn Object.assign({}, env.turso.base, { ' + TURSO.filter((n) => n[0] !== '_').join(', ') + ' });\n})();\n'
  + '// ── data.js : DB (stockage, numérotation, créations) ──\n'
  + 'const DB = (() => {\n' + bloc(DATA, 'data.js', ['_sourceSociale', '_logEchec']) + '\n' + bloc(DATA, 'data.js', DONNEES)
  + '\nreturn Object.assign({}, env.db, { ' + DB_RENDUS.join(', ') + ' });\n})();\n'
  + '// ── admin.js : la caisse ──\n'
  + bloc(ADMIN, 'admin.js', CAISSE) + '\n'
  + 'return { ' + RENDUS.join(', ') + ', DB, TursoDB };\n};\n';
try { new Function('module', src.replace("'use strict';", '')); } catch (e) { throw new Error('vente-coeur ne se compile pas : ' + e.message); }
const sortie = path.join(__dirname, '..', 'src', 'moteur');
fs.writeFileSync(path.join(sortie, 'vente-coeur.js'), src);
fs.writeFileSync(path.join(sortie, 'qr.js'), "/* COPIÉ TEL QUEL de assets/js/qr.js par tools/vente-generer.js — NE PAS MODIFIER À LA MAIN. */\n" + lire('qr.js'));
console.log('✓ vente-coeur.js : ' + (TURSO.length + DONNEES.length + 2 + CAISSE.length) + ' définitions ; qr.js copié');
