'use strict';
/* UNE GÉNÉRATION EN COURS TIENT LA SESSION (2026-12-22) — le code RÉEL de main.js (compteur d'inactivité), avec une horloge
   et un poste simulés. node tools/banc-travail-actif.js   Aucun navigateur. */
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'main.js'), 'utf8').replace(/\r\n/g, '\n');
const prendre = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('introuvable : ' + a); return src.slice(i, j); };
const code = prendre('const PAYANTS = new Set([', 'const payantsEnCours') + prendre('const _travail = {', 'let _inactNatifT = null;')
  + prendre('let _inactNatifT = null;', '/* ══ LA SESSION VÉRIFIÉE AUPRÈS DU SERVEUR');
let T = 1e12, souris = T, tic = null, ferme = 0, decomptes = 0; const gen = [];
const monde = { Date: class extends Date { static now() { return T; } }, setInterval: (f) => { tic = f; return 1; }, natifAllume: () => true, _modele: { connecte: true },
  require: () => ({ powerMonitor: { getSystemIdleTime: () => Math.floor((T - souris) / 1000) } }), memoireNative: () => ({ get: () => '{}' }), cnxDire: () => {}, noterFinSession: () => {},
  fermerSessionNatif: () => { ferme++; }, ctxMoteur: () => ({ etat: { gen: { liste: gen } } }) };
const f = new Function(...Object.keys(monde), 'compte', 'let decompteWin = null; const fermerDecompte = () => { decompteWin = null; }; const ouvrirDecompte = () => { compte(); decompteWin = { isDestroyed: () => false }; };'
  + code + '; inactiviteNatifSurveiller(); return { debuterTravail, rester: (code) => eval(code) };');
const m = f(...Object.values(monde), () => { decomptes++; });
const passer = (min) => { for (let i = 0; i < min * 6; i++) { T += 10000; tic(); } };
const neuf = () => { souris = T; ferme = 0; decomptes = 0; gen.length = 0; tic(); };
let ko = 0; const v = (n, c) => { console.log((c ? '  ✓ ' : '  ✗ ') + n); if (!c) ko++; };
neuf(); passer(125); v('sans rien : la session se ferme après 2 h (la règle tient toujours)', decomptes > 0 && ferme > 0);
neuf(); for (let i = 0; i < 100; i++) { const fin = m.debuterTravail('importphotos:studioUn', {}); passer(2); fin(); }
v('un lot de 100 photos (3 h 20) sans toucher au poste : ni décompte ni fermeture', decomptes === 0 && ferme === 0);
passer(110); v('… 110 min après la fin : toujours ouverte', decomptes === 0);
passer(20); v('… puis le délai normal la ferme', decomptes > 0 && ferme > 0);
neuf(); passer(119); m.debuterTravail('importphotos:studioUn', {})(); passer(60); v('une photo lancée juste avant l’échéance repousse le délai', ferme === 0);
neuf(); gen.push({ etat: 'cours', debut: T }); passer(119); v('une génération 3D dans la file compte aussi', decomptes === 0);
neuf(); m.debuterTravail('importphotos:studioUn', {}); passer(200); v('un appel jamais répondu ne tient pas la session pour toujours', ferme > 0);
neuf(); for (let i = 0; i < 70; i++) { const fin = m.debuterTravail('importphotos:avancement', {}); passer(2); fin(); } v('une simple lecture ne compte pas', ferme > 0);
neuf(); for (let i = 0; i < 70; i++) { const fin = m.debuterTravail('photos:lot', null); passer(2); fin(); } v('une tâche de fond sans fenêtre ne compte pas', ferme > 0);
{ // (2026-12-29) « Rester connecté » : la vraie ligne de la coquille repousse le délai en entier, même sans geste vu par Windows
  const l = src.split('\n').find((x) => /nom === 'session:rester' && natifAllume\(\)/.test(x)); neuf(); passer(120); const avant = ferme;
  m.rester(l.slice(l.indexOf('{') + 1, l.indexOf('return'))); passer(110); v('« Rester connecté » : toujours ouverte 110 min plus tard', decomptes === 1 && avant === 0 && ferme === 0);
  passer(15); v('… puis le délai normal reprend', ferme > 0); }
{ const c = require('../src/moteur/contexte').creer({ siteWC: () => null, appUrl: () => 'https://exemple.test/', BrowserWindow: null }); v('le vrai contexte expose l’état où vit la file', !!(c.etat && typeof c.etat === 'object')); }
console.log(ko ? '✗ TRAVAIL ACTIF : ' + ko + ' faute(s)' : '✓ TRAVAIL ACTIF : tout est juste'); process.exit(ko ? 1 : 0);
