'use strict';
/* LA CLÉ DES CORRECTIFS (2026-12-02) — à lancer UNE FOIS, sur le poste du propriétaire.
   · La clé PRIVÉE (ed25519) va dans %USERPROFILE%\.sandriza\correctifs-cle-privee.pem — HORS de tout dépôt, jamais poussée.
     ⚠ La sauvegarder ailleurs (clé USB, coffre) : perdue, plus aucun correctif ne peut être signé — il faudrait une version
     complète portant une nouvelle clé publique.
   · La clé PUBLIQUE est écrite dans src/correctifs-cle.js (commitée, livrée avec l'application).
   Refuse d'écraser une clé privée existante.
   node tools/correctif-cle.js */
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const dossier = path.join(os.homedir(), '.sandriza');
const privee = path.join(dossier, 'correctifs-cle-privee.pem');
if (fs.existsSync(privee)) { console.error('✗ une clé privée existe déjà : ' + privee + ' — rien n’est écrasé.'); process.exit(1); }
const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
fs.mkdirSync(dossier, { recursive: true });
fs.writeFileSync(privee, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 });
const pub = publicKey.export({ type: 'spki', format: 'pem' });
fs.writeFileSync(path.join(__dirname, '..', 'src', 'correctifs-cle.js'),
  "'use strict';\n/* La clé PUBLIQUE des correctifs (tools/correctif-cle.js). La privée ne quitte jamais le poste du propriétaire. */\n"
  + 'module.exports = ' + JSON.stringify(pub) + ';\n');
console.log('✓ clé privée : ' + privee + '\n✓ clé publique : src/correctifs-cle.js\n⚠ Sauvegardez la clé privée ailleurs (clé USB, coffre).');
