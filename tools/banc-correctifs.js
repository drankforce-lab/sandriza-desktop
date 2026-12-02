'use strict';
/* BANC DES CORRECTIFS SIGNÉS (2026-12-02) — sans Electron, sans réseau, une clé JETABLE (jamais la vraie).
   · la vérification : bon paquet accepté ; un octet changé, une autre signature, une autre version, un autre canal, une empreinte
     fausse, un chemin interdit (amorce, script de fenêtre, hors src/) → REFUSÉS ;
   · l'état : installé → en attente → appliqué (en essai) → confirmé ; sans confirmation, RETOUR ARRIÈRE au 3e lancement et le
     correctif est refusé pour toujours ; un correctif déjà appliqué ou refusé ne se réinstalle pas ;
   · la substitution : le fichier corrigé est compilé SOUS SON NOM D'ORIGINE (require relatif et __dirname exacts), dans un
     processus à part.
   node tools/banc-correctifs.js */
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), { execFileSync } = require('child_process');
const C = require('../src/correctifs');
let fautes = 0;
const acte = (nom, ok, d) => { console.log((ok ? '  ✓ ' : '  ✗ ') + nom + (ok ? '' : '  — ' + (d || ''))); if (!ok) fautes++; };
const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
const pub = publicKey.export({ type: 'spki', format: 'pem' });
const fichier = (chemin, txt) => { const b = Buffer.from(txt, 'utf8'); return { chemin, sha256: C.sha256(b), contenu: b.toString('base64') }; };
const paquet = (o) => Object.assign({ format: C.FORMAT, canal: 'essai', base: '9.9.9', numero: 1, note: 'essai', fichiers: [fichier('src/a.js', "module.exports = 'corrige';")] }, o || {});
const signer = (p, cle) => { const t = JSON.stringify(p); return { t, s: crypto.sign(null, Buffer.from(t), cle || privateKey).toString('base64') }; };
const ATT = { base: '9.9.9', canal: 'essai' };

console.log('== LES CORRECTIFS SIGNÉS ==');
{ const { t, s } = signer(paquet()); acte('un bon paquet est accepté', C.verifier(t, s, ATT, pub).ok === true); }
{ const { t, s } = signer(paquet()); const t2 = t.replace('"numero":1', '"numero":3'); acte('un octet changé : refusé', t2 !== t && C.verifier(t2, s, ATT, pub).motif === 'signature_fausse'); }
{ const autre = crypto.generateKeyPairSync('ed25519').privateKey; const { t, s } = signer(paquet(), autre); acte('signé par une AUTRE clé : refusé', C.verifier(t, s, ATT, pub).motif === 'signature_fausse'); }
{ const { t } = signer(paquet()); acte('sans signature : refusé', C.verifier(t, '', ATT, pub).motif === 'signature_absente'); }
{ const { t, s } = signer(paquet({ base: '9.9.8' })); acte('une autre version de base : refusé', C.verifier(t, s, ATT, pub).motif === 'autre_version'); }
{ const { t, s } = signer(paquet({ canal: 'production' })); acte('un autre canal : refusé', C.verifier(t, s, ATT, pub).motif === 'autre_canal'); }
{ const f = fichier('src/a.js', 'x'); f.sha256 = '0'.repeat(64); const { t, s } = signer(paquet({ fichiers: [f] })); acte('une empreinte fausse : refusé', C.verifier(t, s, ATT, pub).motif === 'empreinte'); }
for (const c of ['src/amorce.js', 'src/correctifs.js', 'src/pont-preload.js', 'package.json', 'src/../x.js', 'src/essai-natif.json', 'src/image.png']) {
  const { t, s } = signer(paquet({ fichiers: [fichier(c, 'x')] }));
  acte('chemin interdit refusé : ' + c, C.verifier(t, s, ATT, pub).motif === 'chemin_refuse');
}

{ const { t, s } = signer(paquet()); acte('un canal SANS clé publique : tout est refusé', C.verifier(t, s, ATT, null).motif === 'pas_de_cle'); }
{ const K = require('../src/correctifs-cle'); acte('les clés livrées : essai présente, PRODUCTION absente tant que la bascule n’est pas faite', !!K.essai && K.production === null); }

// ── l'état et le retour arrière ──
const ud = fs.mkdtempSync(path.join(os.tmpdir(), 'sz-corr-'));
try {
  acte('installé : en attente', C.installer(ud, paquet()).ok === true && C.lireEtat(ud, '9.9.9').enAttente === 1);
  acte('au lancement : appliqué, en essai', C.demarrage(ud, '9.9.9') === 1 && C.lireEtat(ud, '9.9.9').enEssai === 1);
  acte('démarrage confirmé : gardé', C.confirmer(ud, '9.9.9') === true && C.lireEtat(ud, '9.9.9').enEssai === null && C.demarrage(ud, '9.9.9') === 1);
  acte('un correctif déjà appliqué ne se réinstalle pas', C.installer(ud, paquet()).motif === 'deja_applique');
  C.installer(ud, paquet({ numero: 2 }));
  const n1 = C.demarrage(ud, '9.9.9');           // 2 appliqué (lancement 1)
  const n2 = C.demarrage(ud, '9.9.9');           // lancement 2, toujours sans confirmation
  const n3 = C.demarrage(ud, '9.9.9');           // lancement 3 : retour arrière
  const e = C.lireEtat(ud, '9.9.9');
  acte('sans confirmation : RETOUR ARRIÈRE au correctif précédent', n1 === 2 && n2 === 2 && n3 === 1 && e.refuses.includes(2), JSON.stringify([n1, n2, n3, e.refuses]));
  acte('le correctif refusé ne se réinstalle pas', C.installer(ud, paquet({ numero: 2 })).motif === 'deja_refuse');
  acte('le journal dit ce qui s’est passé', (e.journal || []).some((j) => /RETOUR ARRIÈRE/.test(j.quoi)));
} finally { fs.rmSync(ud, { recursive: true, force: true }); }

// ── la substitution à la lecture, dans un processus à part ──
const racine = fs.mkdtempSync(path.join(os.tmpdir(), 'sz-app-'));
const ud2 = fs.mkdtempSync(path.join(os.tmpdir(), 'sz-ud-'));
try {
  fs.mkdirSync(path.join(racine, 'src', 'sous'), { recursive: true });
  fs.writeFileSync(path.join(racine, 'src', 'b.js'), "module.exports = 'B';");
  fs.writeFileSync(path.join(racine, 'src', 'sous', 'a.js'), "module.exports = 'original:' + require('../b');");
  fs.writeFileSync(path.join(racine, 'src', 'c.json'), '{"v":1}');
  C.installer(ud2, paquet({ fichiers: [fichier('src/sous/a.js', "module.exports = 'corrige:' + require('../b') + ':' + require('path').basename(__dirname);"), fichier('src/c.json', '{"v":2}')] }));
  const code = 'const C=require(' + JSON.stringify(path.resolve(__dirname, '..', 'src', 'correctifs.js')) + ');'
    + 'const n=C.demarrage(' + JSON.stringify(ud2) + ',"9.9.9");C.appliquer(' + JSON.stringify(ud2) + ',"9.9.9",n,' + JSON.stringify(racine) + ');'
    + 'console.log(JSON.stringify([require(' + JSON.stringify(path.join(racine, 'src', 'sous', 'a.js')) + '),require(' + JSON.stringify(path.join(racine, 'src', 'c.json')) + ').v]));';
  const out = JSON.parse(execFileSync(process.execPath, ['-e', code], { encoding: 'utf8' }).trim());
  acte('le fichier corrigé tourne SOUS SON NOM (require relatif et __dirname exacts)', out[0] === 'corrige:B:sous', JSON.stringify(out));
  acte('un JSON corrigé est lu corrigé', out[1] === 2, JSON.stringify(out));
} finally { fs.rmSync(racine, { recursive: true, force: true }); fs.rmSync(ud2, { recursive: true, force: true }); }

// ── LE CANAL EXÉCUTÉ POUR DE BON (2026-12-02 : une ligne mal placée le faisait planter au démarrage — le banc ne faisait que
//    LIRE son texte). Processus à part : la clé publique remplacée par la jetable, un faux serveur (fetch), app et dialog factices.
function canalEssai(signatureFausse, redemarrer) {
  const udC = fs.mkdtempSync(path.join(os.tmpdir(), 'sz-canal-'));
  const { t, s } = signer(paquet({ numero: 3 }));
  const sig = signatureFausse ? crypto.sign(null, Buffer.from(t), crypto.generateKeyPairSync('ed25519').privateKey).toString('base64') : s;
  const code = `
    const Module = require('module'), orig = Module._load;
    Module._load = function (r, parent, ...x) { if (/correctifs-cle$/.test(r)) return { essai: ${JSON.stringify(pub)}, production: null }; return orig.call(this, r, parent, ...x); };
    const fichiers = { 'dernier.json': JSON.stringify({ numero: 3 }), 'paquet-3.json': ${JSON.stringify(t)}, 'paquet-3.sig': ${JSON.stringify(sig)} };
    global.fetch = async (u) => { const n = String(u).split('/').pop(); const c = fichiers[n]; return { ok: c != null, status: c != null ? 200 : 404, text: async () => c, json: async () => JSON.parse(c) }; };
    global.__szCorrectif = { base: '9.9.9', canal: 'essai', numero: null, fichiers: [] };
    const sortie = { journal: [], boite: null };
    const lancer = require(${JSON.stringify(path.resolve(__dirname, '..', 'src', 'correctifs-canal.js'))});
    const r = lancer({ app: { getPath: () => ${JSON.stringify(udC)}, relaunch() {}, quit() {} },
      // la boîte GRISE de Windows ne doit plus servir quand l'application fournit la sienne (2026-12-02, « c'est pas beau ça »)
      dialog: { showMessageBox: async () => { sortie.boiteWindows = true; return { response: 0 }; } }, fenetre: () => null, journal: (m) => sortie.journal.push(m),
      // la boîte de l'application (main.js dialogueApp) : le faux utilisateur clique par NOM ; fermée (croix, Échap) = null
      demander: async (o) => { sortie.boite = o.titre; sortie.detail = o.note; sortie.boutons = (o.boutons || []).map((b) => b.lib);
        const p = (o.boutons || []).find((b) => b.prim); sortie.parDefaut = p ? p.lib : '';
        return ${redemarrer ? "((o.boutons || []).find((b) => b.lib === 'Redémarrer maintenant') || {}).id" : 'null'}; },
      relancer: () => { sortie.relance = true; } });
    r.chercher().then(() => { const C = require(${JSON.stringify(path.resolve(__dirname, '..', 'src', 'correctifs.js'))}); sortie.etat = C.lireEtat(${JSON.stringify(udC)}, '9.9.9'); console.log(JSON.stringify(sortie)); process.exit(0); });`;
  try { return JSON.parse(execFileSync(process.execPath, ['-e', code], { encoding: 'utf8' }).trim().split('\n').pop()); }
  catch (e) { return { erreur: String((e && (e.stderr || e.message)) || e).slice(0, 300) }; }
  finally { fs.rmSync(udC, { recursive: true, force: true }); }
}
{
  const r = canalEssai(false);
  acte('le canal EXÉCUTÉ : il démarre, télécharge, vérifie, installe, puis propose le redémarrage', !r.erreur && r.etat && r.etat.enAttente === 3 && /Un correctif est disponible/.test(String(r.boite)), JSON.stringify(r).slice(0, 300));
  acte('le canal PROPOSE : par défaut « Au prochain démarrage », et rien ne redémarre sans choix explicite', r.parDefaut === 'Au prochain démarrage' && r.relance !== true, JSON.stringify(r).slice(0, 300));
  acte('la boîte est celle de l’APPLICATION (au thème), plus la boîte grise de Windows', r.boite && !r.boiteWindows, JSON.stringify(r).slice(0, 200));
  acte('fermée (croix, Échap) : rien ne redémarre', r.relance !== true);
  acte('la boîte dit que rien ne change pendant le travail', /Rien ne change pendant que vous travaillez/.test(String(r.detail)), String(r.detail).slice(0, 200));
  const g = canalEssai(false, true);
  acte('le canal EXÉCUTÉ : « Redémarrer maintenant » passe par la VRAIE sortie fournie par main.js (le X ne fait que cacher)', !g.erreur && g.relance === true, JSON.stringify(g).slice(0, 300));
  acte('main.js fournit au canal une relance par quitterVraiment', /correctifs-canal'\)\(\{[^}]*relancer: \(\) => \{ app\.relaunch\(\); quitterVraiment\(\); \}/.test(fs.readFileSync(path.join(__dirname, '..', 'src', 'main.js'), 'utf8')));
  const f = canalEssai(true);
  acte('le canal EXÉCUTÉ : une signature fausse est refusée — rien d’installé, aucune boîte', !f.erreur && f.etat && f.etat.enAttente === null && !f.boite && (f.journal || []).some((j) => /REFUSÉ/.test(j)), JSON.stringify(f).slice(0, 300));
}

// ── le canal (src/correctifs-canal.js) : la proposition de redémarrer ne vient qu'APRÈS la vérification et l'installation ──
{
  const canalSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'correctifs-canal.js'), 'utf8');
  const iV = canalSrc.indexOf('C.verifier('), iRefus = canalSrc.indexOf('if (!v.ok'), iI = canalSrc.indexOf('C.installer('), iD = canalSrc.indexOf('dialog.showMessageBox(');
  acte('le canal : vérifier → refuser si faux → installer → seulement ALORS proposer le redémarrage', iV > 0 && iRefus > iV && iI > iRefus && iD > iI, JSON.stringify([iV, iRefus, iI, iD]));
  acte('le canal : un texte de la boîte en français (« Un correctif est disponible », « Au prochain démarrage », « Redémarrer maintenant »)', /Un correctif est disponible/.test(canalSrc) && /Au prochain démarrage/.test(canalSrc) && /Redémarrer maintenant/.test(canalSrc));
}

// ── L'ESSAI NE TOUCHE JAMAIS À L'APPLICATION NORMALE (2026-12-02 : la porte de mise à jour de l'essai installait l'application
//    normale en boucle, et ses raccourcis remplaçaient ceux de l'application normale) ──
{
  const M = fs.readFileSync(path.join(__dirname, '..', 'src', 'main.js'), 'utf8');
  acte('essai : getUpdater refuse d’emblée (aucun chemin de mise à jour ne passe)', /const getUpdater = \(\) => \{[^]{0,900}?if \(require\('\.\/essai'\)\.actif\) throw/.test(M));
  acte('essai : la porte du lancement ouvre l’administration sans vérifier', /const verifierAuLancement = async \(\) => \{\s*if \(require\('\.\/essai'\)\.actif\) \{ ouvrirAdmin\(\); return; \}/.test(M));
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'sz-essai-prep-'));
  try {
    fs.mkdirSync(path.join(T, 'tools')); fs.mkdirSync(path.join(T, 'src'));
    fs.copyFileSync(path.join(__dirname, 'essai-preparer.js'), path.join(T, 'tools', 'essai-preparer.js'));
    for (const f of ['electron-builder.yml', 'package.json']) fs.copyFileSync(path.join(__dirname, '..', f), path.join(T, f));
    execFileSync(process.execPath, [path.join(T, 'tools', 'essai-preparer.js')], { encoding: 'utf8', env: Object.assign({}, process.env, { GITHUB_RUN_NUMBER: '77' }) });
    const y = fs.readFileSync(path.join(T, 'electron-builder.yml'), 'utf8'), pj = JSON.parse(fs.readFileSync(path.join(T, 'package.json'), 'utf8'));
    const pj0 = require('../package.json');
    acte('essai préparé : ses PROPRES raccourcis (jamais ceux de l’application normale)', /shortcutName: Administration Sandriza - essai natif/.test(y) && !/shortcutName: Administration Sandriza\s*$/m.test(y));
    acte('essai préparé : aucun flux de mise à jour de l’application normale', !/url: https:\/\/adm\.sandriza\.com\/update\//.test(y));
    acte('essai préparé : son propre cache de mise à jour et sa propre version', pj.name !== pj0.name && pj.version === pj0.version.replace(/-.*$/, '') + '-essai.77' && /appId: com\.sandriza\.admin\.essai-natif/.test(y));
  } catch (e) { acte('essai préparé : le préparateur tourne', false, String(e.message).slice(0, 200)); }
  finally { fs.rmSync(T, { recursive: true, force: true }); }
}

console.log(fautes ? '✗ CORRECTIFS : ' + fautes + ' faute(s)' : '✓ CORRECTIFS : tout est juste');
process.exit(fautes ? 1 : 0);
