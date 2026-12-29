'use strict';
/* (2026-12-28) LA COULEUR DU MANNEQUIN VIRTUEL — les vraies routines du moteur dans UN Chrome sans tête (refermé par son profil), sans capture.
   Sans argument : un vêtement et un décor dessinés, la vérité est connue. Avec : original masque rendu masque sortie.jpg */
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync, spawn } = require('child_process');
const IC = require('../src/moteur/images-couleur.js'), arg = process.argv.slice(2);
const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find((c) => c && fs.existsSync(c));
if (!chrome) { console.log('✗ Chrome introuvable'); process.exit(1); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sz-cmq-'));
const fermer = () => { try { const r = spawnSync('powershell', ['-NoProfile', '-Command', "@(Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" | ? { $_.CommandLine -like '*" + path.basename(tmp) + "*' }).ProcessId"], { encoding: 'utf8' });
  String(r.stdout || '').split(/\s+/).map(Number).filter(Boolean).forEach((p) => spawnSync('taskkill', ['/F', '/T', '/PID', String(p)], { stdio: 'ignore' })); } catch (e) {} };
process.on('exit', fermer);
const images = arg.length >= 5 ? arg.slice(0, 4).map((f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64')) : null;
const essai = async function (IM, isoler, assortir, poser) {
  const W = 600, H = 800, dessin = (f) => { const c = document.createElement('canvas'); c.width = W; c.height = H; f(c.getContext('2d')); return c.toDataURL('image/png'); };
  const forme = (g, c) => { g.fillStyle = c; g.fillRect(180, 200, 240, 260); g.fillRect(200, 460, 90, 260); g.fillRect(310, 460, 90, 260); };
  const vrai = [198, 134, 76], sombre = [150, 96, 60], rgb = (c) => 'rgb(' + c + ')';
  if (!IM) IM = [dessin((g) => { g.fillStyle = '#dcdcec'; g.fillRect(0, 0, W, H); g.fillStyle = '#222'; g.fillRect(450, 0, 150, H); forme(g, rgb(vrai)); }), dessin((g) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); forme(g, '#fff'); }),
    dessin((g) => { g.fillStyle = rgb(sombre); g.fillRect(0, 0, W, H); g.fillStyle = 'rgb(224,172,140)'; g.fillRect(260, 90, 80, 100); forme(g, rgb(sombre)); }), dessin((g) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); forme(g, '#fff'); })];
  const a = await isoler(IM[0], IM[1]), b = await isoler(IM[2], IM[3]), c = await assortir(a.image, b.image, { clarte: 0.85, max: 18 });
  if (!c.image) return { err: JSON.stringify([a.err, b.err, c]) };
  const f = await poser(IM[2], c.image), i = new Image(); i.src = f.image; await i.decode();
  const k = document.createElement('canvas'); k.width = i.width; k.height = i.height; const g = k.getContext('2d'); g.drawImage(i, 0, 0);
  const px = (x, y) => [...g.getImageData(x, y, 1, 1).data].slice(0, 3);
  return { image: f.image, parts: [a.part, b.part], avant: c.avant, apres: c.apres, tissu: px(300, 300), peau: px(300, 140), decor: px(60, 400), vrai, sombre };
};
fs.writeFileSync(path.join(tmp, 'p.html'), '<meta charset="utf-8"><body><script>(' + essai.toString() + ')(' + JSON.stringify(images) + ',' + IC.ISOLER_MASQUE + ',' + IC.ASSORTIR_COULEUR + ',' + IC.POSER_DESSUS
  + ').catch(function(e){ return { err: String(e && e.stack) }; }).then(function(r){ var s=JSON.stringify(r); for (var i=0;i*20000<s.length;i++) console.log("SZC|"+i+"|"+s.substr(i*20000,20000).replace(/"/g,"~")+"|"); console.log("SZFIN|"); });</script>');
spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--enable-logging', '--v=0', '--log-file=' + path.join(tmp, 'j.log'), '--user-data-dir=' + path.join(tmp, 'profil'), 'file:///' + path.join(tmp, 'p.html').replace(/\\/g, '/')], { stdio: 'ignore' }).unref();
const t0 = Date.now();
(function lire() {
  let j = ''; try { j = fs.readFileSync(path.join(tmp, 'j.log'), 'utf8'); } catch (e) {}
  if (!/SZFIN\|"/.test(j) && Date.now() - t0 < 50000) return setTimeout(lire, 400);
  fermer(); const M = [...j.matchAll(/SZC\|(\d+)\|([^|]*)\|/g)].sort((a, b) => a[1] - b[1]).map((m) => m[2]).join('').replace(/~/g, '"');
  let r; try { r = JSON.parse(M); } catch (e) { console.log('✗ pas de réponse ' + j.slice(-600)); process.exit(1); }
  if (r.err) { console.log('✗ ' + r.err); process.exit(1); }
  if (images) { fs.writeFileSync(arg[4], Buffer.from(r.image.split(',')[1], 'base64')); console.log(JSON.stringify([r.parts, r.avant, r.apres])); process.exit(0); }
  const e = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i]))); let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + JSON.stringify(d))); if (!c) ko++; };
  v('le vêtement retrouve sa couleur et sa clarté', e(r.tissu, r.vrai) < 14, r.tissu); v('la peau ne bouge pas', e(r.peau, [224, 172, 140]) < 5, r.peau); v('un décor de la MÊME couleur que le vêtement ne bouge pas', e(r.decor, r.sombre) < 5, r.decor);
  console.log(ko ? '✗ COULEUR DU MANNEQUIN' : '✓ COULEUR DU MANNEQUIN : tout est juste'); process.exit(ko ? 1 : 0);
})();
