'use strict';
/* LA CLÉ DES CORRECTIFS (2026-12-02) — à lancer UNE FOIS, sur le poste du propriétaire.
   · La clé PRIVÉE (ed25519) va dans %USERPROFILE%\.sandriza\correctifs-cle-privee.pem — HORS de tout dépôt, jamais poussée.
     ⚠ La sauvegarder ailleurs (clé USB, coffre) : perdue, plus aucun correctif ne peut être signé — il faudrait une version
     complète portant une nouvelle clé publique.
   · La clé PUBLIQUE est écrite dans src/correctifs-cle.js (commitée, livrée avec l'application).
   Refuse d'écraser une clé privée existante.
   node tools/correctif-cle.js --canal essai | production   (une paire PAR CANAL ; production : au moment de la bascule) */
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const i = process.argv.indexOf('--canal'), canal = i > 0 ? String(process.argv[i + 1] || '') : '';
if (!/^(essai|production)$/.test(canal)) { console.error('✗ --canal essai | production'); process.exit(1); }
const dossier = path.join(os.homedir(), '.sandriza');
// la clé d'essai historique garde son nom (correctifs-cle-privee.pem) ; la production a la sienne
const privee = path.join(dossier, canal === 'essai' ? 'correctifs-cle-privee.pem' : 'correctifs-cle-privee-production.pem');
if (fs.existsSync(privee)) { console.error('✗ une clé privée existe déjà : ' + privee + ' — rien n’est écrasé.'); process.exit(1); }
const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
fs.mkdirSync(dossier, { recursive: true });
fs.writeFileSync(privee, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 });
const pub = publicKey.export({ type: 'spki', format: 'pem' });
// la clé PUBLIQUE de CE canal, dans src/correctifs-cle.js (les autres canaux ne bougent pas)
const fCle = path.join(__dirname, '..', 'src', 'correctifs-cle.js');
const src0 = fs.readFileSync(fCle, 'utf8');
const re = new RegExp('(\n  ' + canal + ': )[^\n]*,');
if (!re.test(src0)) { console.error('✗ src/correctifs-cle.js : entrée « ' + canal + ' » introuvable'); process.exit(1); }
fs.writeFileSync(fCle, src0.replace(re, (m0, a) => a + JSON.stringify(pub) + ','));
console.log('✓ clé privée : ' + privee + '\n✓ clé publique (canal ' + canal + ') : src/correctifs-cle.js\n⚠ Sauvegardez la clé privée ailleurs (clé USB, coffre).');
