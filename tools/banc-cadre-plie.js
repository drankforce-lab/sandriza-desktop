'use strict';
/* LE CADRE DU VÊTEMENT PLIÉ (2026-12-28) — la vraie routine dans UN Chrome sans tête (refermé par son profil), sur une pièce dessinée :
   format 3:4, couleurs de la pièce intactes, pastilles tirées d'elle, refus d'une image non détourée. SZ_SORTIE=dossier : garde les images. */
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync, spawn } = require('child_process');
const { CADRE_VENDEUR } = require('../src/moteur/images-plie');
const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find((c) => c && fs.existsSync(c));
if (!chrome) { console.log('✗ Chrome introuvable'); process.exit(1); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sz-plie-'));
const fermer = () => { try { const r = spawnSync('powershell', ['-NoProfile', '-Command', "@(Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" | ? { $_.CommandLine -like '*" + path.basename(tmp) + "*' }).ProcessId"], { encoding: 'utf8' });
  String(r.stdout || '').split(/\s+/).map(Number).filter(Boolean).forEach((p) => spawnSync('taskkill', ['/F', '/T', '/PID', String(p)], { stdio: 'ignore' })); } catch (e) {} };
process.on('exit', fermer);
const essai = async function () {
  const R = [], v = (n, c, d) => R.push([n, !!c, d]), I = {};
  const piece = (coul, bande, fond) => { const c = document.createElement('canvas'); c.width = c.height = 1200; const g = c.getContext('2d'); if (fond) { g.fillStyle = '#fff'; g.fillRect(0, 0, 1200, 1200); }
    g.fillStyle = coul; g.beginPath(); g.roundRect(260, 300, 680, 640, 40); g.fill(); g.fillStyle = bande; for (let i = 0; i < 6; i++) g.fillRect(260, 380 + i * 95, 680, 30);
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(260, 610, 680, 14); g.fillStyle = coul; g.beginPath(); g.ellipse(600, 330, 170, 60, 0, 0, 7); g.fill(); return c.toDataURL('image/png'); };
  const lire = async (d) => { const i = new Image(); i.src = d; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return { L: i.width, H: i.height, px: (x, y) => [...g.getImageData(x, y, 1, 1).data].slice(0, 3) }; };
  const pres = (a, b, t) => a.every((x, i) => Math.abs(x - b[i]) <= t);
  const rouge = piece('#a3262e', '#f3ead8'), blanc = piece('#fbfaf6', '#efece4');
  for (const cadre of ['clair', 'teinte', 'sombre', 'lin', 'bois', 'terre', 'rose', 'caramel']) {
    const r = await CADRE(rouge, { cadre, pastilles: true, fibre: cadre === 'teinte' ? rouge : '' }); I['rouge-' + cadre] = r.image || '';
    if (!r.image) { v(cadre + ' : une image', false, r); continue; }
    const m = await lire(r.image); v(cadre + ' : 1500 × 2000', m.L === 1500 && m.H === 2000, [m.L, m.H]);
    let vus = 0, creme = 0; for (let y = 200; y < 1700; y += 12) for (let x = 200; x < 1300; x += 12) { const p = m.px(x, y); if (pres(p, [163, 38, 46], 10)) vus++; else if (pres(p, [243, 234, 216], 8)) creme++; }
    v(cadre + ' : les deux couleurs de la pièce, intactes', vus > 900 && creme > 250, [vus, creme]);
    v(cadre + ' : deux pastilles', r.couleurs.length === 2, r.couleurs);
  }
  const b = await CADRE(blanc, { cadre: 'clair', pastilles: true }); I.blanc = b.image || '';
  if (b.image) { const m = await lire(b.image), pan = m.px(150, 150); v('vêtement blanc : le fond du cadre s’en détache', Math.abs(pan[2] - 246) > 12, pan); } else v('vêtement blanc', false, b);
  const cam = piece('#c39a63', '#a87c48'); for (const cadre of ['bois', 'caramel', 'lin']) { const q = await CADRE(cam, { cadre, pastilles: true }); I['camel-' + cadre] = q.image || ''; v('vêtement camel sur ' + cadre, !!q.image, q.motif); }
  const nd = await CADRE(piece('#a3262e', '#fff', true), { cadre: 'clair' }); v('image non détourée : refusée', nd.motif === 'fond_present', nd.motif);
  const ko = await CADRE('data:image/png;base64,AAAA', { cadre: 'clair' }); v('image illisible : dite', ko.motif === 'photo_illisible', ko);
  return { R, I };
};
fs.writeFileSync(path.join(tmp, 'p.html'), '<!doctype html><meta charset="utf-8"><body><script>const CADRE=' + CADRE_VENDEUR.toString() + ';(' + essai.toString() + ')().catch(function(e){return {R:[["exception",false,String(e&&e.stack)]],I:{}};}).then(function(r){ var s=btoa(unescape(encodeURIComponent(JSON.stringify(r)))),n=Math.ceil(s.length/60000); for(var i=0;i<n;i++) console.log("SZP|"+i+"|"+n+"|"+s.slice(i*60000,(i+1)*60000)+"|F"); });</script>');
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
  if (process.env.SZ_SORTIE) Object.entries(r.I).forEach(([k, d]) => d && fs.writeFileSync(path.join(process.env.SZ_SORTIE, 'plie-' + k + '.jpg'), Buffer.from(d.split(',')[1], 'base64')));
  console.log(ko ? '✗ ' + ko + ' faute(s)' : '✓ LE CADRE DU VÊTEMENT PLIÉ : tout est juste'); process.exit(ko ? 1 : 0);
})();
