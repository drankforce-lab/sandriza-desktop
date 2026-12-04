'use strict';
/* FAIRE UN CORRECTIF SIGNÉ (2026-12-02) — sur le poste du propriétaire (la clé privée y est).
   node tools/correctif-faire.js --canal essai --base 9.2.65 --depuis <commit de la version installée> --note "ce qui est corrigé"
   · prend les fichiers de src/ CHANGÉS depuis <commit> (git diff) ; REFUSE s'il y en a un qui ne se corrige pas par correctif
     (amorce, correctifs, scripts de fenêtre, autre chose que JS/JSON) : il faut alors une version complète ;
   · numéro = le dernier publié + 1 ; signe (ed25519, %USERPROFILE%\.sandriza\correctifs-cle-privee.pem) ; VÉRIFIE la signature
     avec la clé publique livrée (src/correctifs-cle.js) avant d'écrire quoi que ce soit ;
   · dépose dans ../Sandriza/correctifs/<canal>/<base>/ : paquet-<n>.json, paquet-<n>.sig, dernier.json.
   Publier = pousser le dépôt du site (www.sandriza.com/correctifs/…). */
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), { execFileSync } = require('child_process');
const C = require('../src/correctifs');
const arg = (n) => { const i = process.argv.indexOf('--' + n); return i > 0 ? String(process.argv[i + 1] || '') : ''; };
const canal = arg('canal'), base = arg('base'), depuis = arg('depuis'), note = arg('note');
const non = (m) => { console.error('✗ ' + m); process.exit(1); };
if (!/^(essai|production)$/.test(canal)) non('--canal essai | production');
if (!/^\d+\.\d+\.\d+(-essai\.\d+)?$/.test(base)) non('--base <version installée, telle qu’affichée>, ex. 9.2.65 ou 9.2.65-essai.412');
if (!depuis) non('--depuis <commit de la version installée>');
const R = path.resolve(__dirname, '..');
const cleP = path.join(os.homedir(), '.sandriza', canal === 'essai' ? 'correctifs-cle-privee.pem' : 'correctifs-cle-privee-production.pem');
/* (2026-12-02, sa décision « A ») la clé peut venir du coffre GitHub (secret CORRECTIFS_CLE_PRODUCTION / _ESSAI) passé en
   variable d'environnement SZ_CLE_PRIVEE par .github/workflows/correctif.yml — jamais écrite sur disque, jamais affichée. */
const cleEnv = String(process.env.SZ_CLE_PRIVEE || '').trim();
const lireCle = () => (cleEnv || fs.readFileSync(cleP, 'utf8'));
if (!cleEnv && !fs.existsSync(cleP)) non('clé privée absente : ' + cleP + ' (tools/correctif-cle.js)');
const changes = execFileSync('git', ['diff', '--name-only', depuis, 'HEAD', '--', 'src'], { cwd: R, encoding: 'utf8' })
  .split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
/* (2026-12-02) --exclure a,b : fichiers changés depuis la base qui ne concernent PAS cette version installée (ex. la clé de
   production ajoutée pour la 9.3.0, inutile à l'essai) — ils restent à leur version installée. Nommés un par un, jamais un motif. */
const exclus = arg('exclure').split(',').map((x) => x.trim()).filter(Boolean);
exclus.forEach((x) => { if (changes.indexOf(x) < 0) non('--exclure : « ' + x + ' » n’a pas changé depuis ' + depuis); });
if (exclus.length) { console.log('⚠ exclus (restent à la version installée) : ' + exclus.join(', ')); changes.splice(0, changes.length, ...changes.filter((c) => exclus.indexOf(c) < 0)); }
if (!changes.length) non('aucun fichier de src/ changé depuis ' + depuis);
const refuses = changes.filter((c) => !C.cheminPermis(c));
if (refuses.length) non('ne se corrigent PAS par correctif (version complète nécessaire) : ' + refuses.join(', '));
const fichiers = changes.filter((c) => fs.existsSync(path.join(R, c))).map((c) => {
  const b = fs.readFileSync(path.join(R, c));
  return { chemin: c, sha256: C.sha256(b), contenu: b.toString('base64') };
});
const retires = changes.filter((c) => !fs.existsSync(path.join(R, c)));
if (retires.length) non('fichier(s) RETIRÉ(S) : un correctif ne retire rien — version complète : ' + retires.join(', '));
for (const f of fichiers) { if (/\.js$/.test(f.chemin)) { try { new (require('vm').Script)(Buffer.from(f.contenu, 'base64').toString('utf8'), { filename: f.chemin }); } catch (e) { non('syntaxe : ' + f.chemin + ' — ' + e.message); } } }
const dSite = path.resolve(R, '..', 'Sandriza', 'correctifs', canal, base);
let dernier = 0; try { dernier = Number(JSON.parse(fs.readFileSync(path.join(dSite, 'dernier.json'), 'utf8')).numero) || 0; } catch (e) {}
const numero = dernier + 1;
const paquet = { format: C.FORMAT, canal, base, numero, cree: new Date().toISOString(), note, depuis, fichiers };
const texte = JSON.stringify(paquet);
const sig = crypto.sign(null, Buffer.from(texte, 'utf8'), lireCle()).toString('base64');
const v = C.verifier(texte, sig, { base, canal }, (require('../src/correctifs-cle') || {})[canal]);
if (!v.ok) non('la signature ne se vérifie PAS avec la clé publique livrée (' + v.motif + ') — rien n’est écrit');
fs.mkdirSync(dSite, { recursive: true });
fs.writeFileSync(path.join(dSite, 'paquet-' + numero + '.json'), texte);
fs.writeFileSync(path.join(dSite, 'paquet-' + numero + '.sig'), sig);
fs.writeFileSync(path.join(dSite, 'dernier.json'), JSON.stringify({ numero, cree: paquet.cree, note }) + '\n');
/* (2026-12-04) LES VIEUX PAQUETS PARTENT : chaque paquet est COMPLET (tout depuis `depuis`) et l'application ne lit que
   dernier.json → paquet-<n>. Gardés : les 3 derniers (un poste qui a lu dernier.json juste avant la publication).
   Les 40 paquets de 16 Mo gardés jusque-là pesaient 516 Mo dans le site, et la sauvegarde de nuit a fait tomber Render. */
let purges = 0;
for (const f of fs.readdirSync(dSite)) {
  const m = /^paquet-(\d+)\.(json|sig)$/.exec(f);
  if (m && Number(m[1]) <= numero - 3) { try { fs.unlinkSync(path.join(dSite, f)); purges++; } catch (e) {} }
}
if (purges) console.log('  (' + purges + ' fichier(s) de paquets anciens retiré(s) ; les 3 derniers restent)');
console.log('✓ correctif ' + canal + ' ' + base + ' n° ' + numero + ' : ' + fichiers.length + ' fichier(s) — ' + fichiers.map((f) => f.chemin).join(', '));
console.log('  → publier : pousser le dépôt du site (Sandriza/correctifs/' + canal + '/' + base + '/)');
