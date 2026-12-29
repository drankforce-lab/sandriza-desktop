'use strict';
/* L'IMAGE PRINCIPALE D'UN ENSEMBLE (2026-12-28) — les vraies routines dans UN Chrome sans tête (refermé par son profil), sur des pièces
   dessinées : détourage d'un fond uni, refus d'un décor, composition, planche de la cabine. SZ_SORTIE=dossier : garde les images. */
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync, spawn } = require('child_process');
const { PIECE_NETTE, MONTAGE_ENSEMBLE } = require('../src/moteur/images-ensemble');
const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find((c) => c && fs.existsSync(c));
if (!chrome) { console.log('✗ Chrome introuvable'); process.exit(1); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sz-ens-'));
const fermer = () => { try { const r = spawnSync('powershell', ['-NoProfile', '-Command', "@(Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" | ? { $_.CommandLine -like '*" + path.basename(tmp) + "*' }).ProcessId"], { encoding: 'utf8' });
  String(r.stdout || '').split(/\s+/).map(Number).filter(Boolean).forEach((p) => spawnSync('taskkill', ['/F', '/T', '/PID', String(p)], { stdio: 'ignore' })); } catch (e) {} };
process.on('exit', fermer);
/* SZ_ESSAI=dossier (portee.png, haut.png, pantalon.png) : la même composition sur de vraies images, à regarder avec SZ_SORTIE. */
const b64 = (f) => 'data:image/png;base64,' + fs.readFileSync(path.join(process.env.SZ_ESSAI, f)).toString('base64');
const ESSAI = process.env.SZ_ESSAI ? JSON.stringify({ face: fs.existsSync(path.join(process.env.SZ_ESSAI, 'face.png')) ? b64('face.png') : '', cote: fs.existsSync(path.join(process.env.SZ_ESSAI, 'cote.png')) ? b64('cote.png') : '', dos: fs.existsSync(path.join(process.env.SZ_ESSAI, 'dos.png')) ? b64('dos.png') : '', portee: b64('portee.png'), pieces: ['haut', 'pantalon'].map((t) => [t, b64(t + '.png')]) }) : 'null';
const essai = async function () {
  const R = [], v = (n, c, d) => R.push([n, !!c, d]), I = {};
  const im = (l, h, dessin) => { const c = document.createElement('canvas'); c.width = l; c.height = h; dessin(c.getContext('2d'), l, h); return c.toDataURL('image/png'); };
  const lire = async (d) => { const i = new Image(); i.src = d; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return { L: i.width, H: i.height, px: (x, y) => [...g.getImageData(x, y, 1, 1).data] }; };
  const pres = (a, b, t) => b.every((x, i) => Math.abs(x - a[i]) <= t);
  const haut = (fond) => (g, l, h) => { if (fond) { g.fillStyle = fond; g.fillRect(0, 0, l, h); } g.fillStyle = '#a08c78'; g.beginPath(); g.moveTo(l * .35, h * .2); g.lineTo(l * .65, h * .2); g.lineTo(l * .9, h * .7); g.lineTo(l * .78, h * .75); g.lineTo(l * .7, h * .8); g.lineTo(l * .3, h * .8); g.lineTo(l * .1, h * .7); g.fill(); };
  const bas = (g, l, h) => { g.fillStyle = '#7a5a40'; g.fillRect(l * .3, h * .1, l * .4, h * .15); g.fillRect(l * .28, h * .25, l * .2, h * .65); g.fillRect(l * .52, h * .25, l * .2, h * .65); };
  const A = await PIECE(im(900, 1200, haut('#f4f2ee'))), B = await PIECE(im(900, 1200, bas)), C = await PIECE(im(900, 1200, (g, l, h) => { const d = g.createLinearGradient(0, 0, l, h); d.addColorStop(0, '#446'); d.addColorStop(1, '#ca8'); g.fillStyle = d; g.fillRect(0, 0, l, h); haut()(g, l, h); }));
  v('pièce sur fond uni : détourée', !!A.image, A); v('pièce déjà détourée : gardée', !!B.image, B); v('photo prise dans un décor : à isoler', C.image === '', C);
  if (A.image) { const m = await lire(A.image); v('le fond est parti, la couleur intacte', m.px(3, 3)[3] === 0 && pres(m.px(m.L >> 1, m.H >> 1), [160, 140, 120, 255], 2) && m.L < 760, [m.L, m.px(3, 3), m.px(m.L >> 1, m.H >> 1)]); }
  const creme = await PIECE(im(900, 1200, (g, l, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, l, h); g.fillStyle = '#ece6da'; g.fillRect(200, 200, 500, 800); })); v('pièce crème sur blanc : entière', creme.l > 490 && creme.h > 790, [creme.l, creme.h]);
  const portee = im(1536, 2048, (g, l, h) => { g.fillStyle = '#88aacc'; g.fillRect(0, 0, l, h); g.fillStyle = '#cc3344'; g.fillRect(l / 2 - 150, 200, 300, 1700); });
  const P = [{ image: A.image, type: 'haut' }, { image: B.image, type: 'pantalon' }], r = await MONTAGE(portee, P, { cx: 0.5 }); I.montage = r.image || ''; I.planche = r.planche || '';
  if (!r.image) v('montage', false, r); else {
    const m = await lire(r.image), q = await lire(r.planche);
    v('montage 1500 × 2000', m.L === 1500 && m.H === 2000, [m.L, m.H]); const RG = [204, 51, 68], corps = [[480, 215], [480, 1000], [480, 1840], [350, 1000], [610, 1000]].map((c) => m.px(c[0], c[1])); v('la personne complète, nette, de haut en bas', corps.every((q1) => pres(q1, RG, 8)) && [[480, 170], [480, 1880], [310, 1000], [650, 1000]].every((c) => !pres(m.px(c[0], c[1]), RG, 60)), corps);
    v('le décor net jusqu’aux bords de la photo, sans flou', [[5, 5], [940, 20], [940, 1980]].every((c) => pres(m.px(c[0], c[1]), [136, 170, 204], 6)), [m.px(5, 5), m.px(940, 20)]);
    v('un filet sépare la photo des pièces', pres(m.px(962, 1000), [201, 169, 126], 14), m.px(962, 1000)); let filets = 0, avant = false; for (let y = 0; y < 2000; y++) { const q1 = pres(m.px(1230, y), [201, 169, 126], 26); if (q1 && !avant) filets++; avant = q1; } v('chaque pièce dans SON cadre', filets === 4, filets);
    let h0 = 0, b0 = 0, meles = 0, dernierHaut = 0, premierBas = 2000; for (let y = 60; y < 1940; y += 6) for (let x = 940; x < 1460; x += 6) { const p = m.px(x, y); if (pres(p, [160, 140, 120], 8)) { h0++; dernierHaut = Math.max(dernierHaut, y); } else if (pres(p, [122, 90, 64], 8)) { b0++; premierBas = Math.min(premierBas, y); } }
    v('les deux pièces, le haut au-dessus du bas, sans se toucher', h0 > 400 && b0 > 400 && premierBas > dernierHaut + 20, [h0, b0, dernierHaut, premierBas]);
    let hors = 0; for (let y = 50; y < 1950; y += 10) if (pres(m.px(1488, y), [160, 140, 120], 8) || pres(m.px(1488, y), [122, 90, 64], 8)) hors++; v('les pièces restent dans l’image', !hors, hors);
    v('planche de la cabine : pièces seules sur blanc', pres(q.px(20, 20), [255, 255, 255], 3) && pres(q.px(20, 1000), [255, 255, 255], 3) && q.L === 1500, '');
    const dec = await lire((await MONTAGE(portee, P, { cx: 0.9 })).image); v('le cadrage se règle', pres(dec.px(200, 1000), RG, 10) && !pres(m.px(200, 1000), RG, 10), [dec.px(200, 1000), m.px(200, 1000)]);
    const trois = await MONTAGE(portee, P.concat([{ image: A.image, type: 'veste' }]), {}); I.trois = trois.image || ''; v('trois pièces', !!trois.image, trois);
  }
  if (ESSAI) { const Z = []; for (const x of ESSAI.pieces) { const q = await PIECE(x[1]); Z.push({ image: q.image, type: x[0] }); } const z = await MONTAGE(ESSAI.portee, Z, {}); I.essai = z.image || ''; v('essai sur de vraies images', !!z.image, z); }
  { // (2026-12-29) LES VUES D'UN MÊME VÊTEMENT, dans une vraie page : denim bleu de face, gris de côté
    const veste = (denim) => im(900, 1200, (g, l, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, l, h); g.fillStyle = '#d6d5d2'; g.fillRect(200, 100, 500, 1000); g.fillStyle = denim; g.fillRect(200, 300, 230, 500); });
    const z = await VUES(veste('#64666a'), veste('#707e96')), m = z.image ? await lire(z.image) : null; v('vue de côté accordée à la face, dans la page', m && pres(m.px(300, 500), [112, 126, 150], 8) && pres(m.px(600, 500), [214, 213, 210], 3) && m.px(5, 5)[0] === 255, m ? [m.px(300, 500), m.px(600, 500)] : z);
    if (ESSAI && ESSAI.face) { const q = await VUES(ESSAI.cote, ESSAI.face), w = await VUES(ESSAI.dos, ESSAI.face); I.cote = q.image || ''; v('essai : la vue de côté change', !!q.image, q); v('essai : le dos tout blanc reste', !w.image && w.motif === 'deja_pareilles', w.motif || 'changé'); }
  }
  v('image illisible : dite', (await PIECE('data:image/png;base64,AAAA')).motif === 'photo_illisible', '');
  return { R, I };
};
fs.writeFileSync(path.join(tmp, 'p.html'), '<!doctype html><meta charset="utf-8"><body><script>const ESSAI=' + ESSAI + ',VUES=' + require('../src/moteur/images-controle').ACCORDER_VUES + ',PIECE=' + PIECE_NETTE.toString() + ',MONTAGE=' + MONTAGE_ENSEMBLE.toString() + ';(' + essai.toString() + ')().catch(function(e){return {R:[["exception",false,String(e&&e.stack)]],I:{}};}).then(function(r){ var s=btoa(unescape(encodeURIComponent(JSON.stringify(r)))),n=Math.ceil(s.length/60000); for(var i=0;i<n;i++) console.log("SZP|"+i+"|"+n+"|"+s.slice(i*60000,(i+1)*60000)+"|F"); });</script>');
spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--enable-logging', '--v=0', '--log-file=' + path.join(tmp, 'j.log'), '--user-data-dir=' + path.join(tmp, 'profil'), 'file:///' + path.join(tmp, 'p.html').replace(/\\/g, '/')], { stdio: 'ignore' }).unref();
const t0 = Date.now();
(function lire() {
  let j = ''; try { j = fs.readFileSync(path.join(tmp, 'j.log'), 'utf8'); } catch (e) {}
  const M = [...j.matchAll(/SZP\|(\d+)\|(\d+)\|([A-Za-z0-9+/=]+)\|F/g)], fini = M.length && new Set(M.map((m) => m[1])).size === Number(M[0][2]);
  if (!fini && Date.now() - t0 < 60000) return setTimeout(lire, 500);
  fermer(); let ko = 0;
  if (!fini) { console.log('  ✗ la page n’a pas répondu ' + j.slice(-600)); process.exit(1); }
  const P = []; M.forEach((m) => { P[+m[1]] = m[3]; });
  const r = JSON.parse(Buffer.from(P.join(''), 'base64').toString('utf8'));
  r.R.forEach((x) => { console.log((x[1] ? '  ✓ ' : '  ✗ ') + x[0] + (x[1] ? '' : ' → ' + JSON.stringify(x[2]))); if (!x[1]) ko++; });
  if (process.env.SZ_SORTIE) Object.entries(r.I).forEach(([k, d]) => d && fs.writeFileSync(path.join(process.env.SZ_SORTIE, 'ens-' + k + '.jpg'), Buffer.from(d.split(',')[1], 'base64')));
  console.log(ko ? '✗ ' + ko + ' faute(s)' : '✓ L’IMAGE DE L’ENSEMBLE : tout est juste'); process.exit(ko ? 1 : 0);
})();
