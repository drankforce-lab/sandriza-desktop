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
  const T = !IM; if (!IM) IM = [dessin((g) => { g.fillStyle = '#dcdcec'; g.fillRect(0, 0, W, H); g.fillStyle = '#222'; g.fillRect(450, 0, 150, H); forme(g, rgb(vrai)); }), dessin((g) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); forme(g, '#fff'); }),
    dessin((g) => { g.fillStyle = 'rgb(112,84,72)'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgb(224,172,140)'; g.fillRect(260, 90, 80, 100); forme(g, rgb(sombre)); }), dessin((g) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); forme(g, '#fff'); })];
  // (2026-12-28, sa capture : un pantalon en plaques) un suède nuancé, un masque TROUÉ par blocs ; puis un masque resté partiel
  let plaques = null;
  if (T) { let s = 5; const h = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const nuance = (c) => dessin((g) => { g.fillStyle = '#e8ecf4'; g.fillRect(0, 0, W, H); forme(g, rgb(c)); for (let i = 0; i < 260; i++) { const x = 190 + h() * 210, y = 210 + h() * 500; g.globalAlpha = 0.10; g.fillStyle = i % 2 ? '#000' : '#fff'; g.beginPath(); g.arc(x, y, 14 + h() * 20, 0, 7); g.save(); g.clip(); g.globalCompositeOperation = 'source-atop'; g.restore(); g.fill(); } g.globalAlpha = 1; g.fillStyle = '#e8ecf4'; g.fillRect(0, 0, 180, H); g.fillRect(420, 0, 180, H); g.fillRect(290, 462, 20, 300); });
    const troue = dessin((g) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); forme(g, '#fff'); g.fillStyle = '#000'; g.fillRect(200, 520, 90, 110); g.fillRect(310, 500, 60, 90); g.fillRect(340, 640, 60, 50); g.fillRect(230, 250, 40, 40); });
    const o = await isoler(nuance(vrai), IM[1]), R = nuance(sombre), m = await isoler(R, troue), q = await assortir(o.image, m.image, { clarte: 0.85, max: 18 }), z = q.image ? await poser(R, q.image) : q;
    const lit = async (u, l) => { const i = new Image(); i.src = u; await i.decode(); const k = document.createElement('canvas'); k.width = W; k.height = H; const g = k.getContext('2d'); g.drawImage(i, 0, 0, W, H); return l.map(([x, y]) => { const d = g.getImageData(x, y, 24, 24).data; let t = 0; for (let j = 0; j < d.length; j += 4) t += d[j] + d[j + 1] + d[j + 2]; return t / (d.length / 4) / 3; }); };
    const P = [[232, 560], [330, 530], [355, 652], [238, 258], [232, 480], [330, 700]];
    // le même vêtement, retouché seulement en haut : un bord neuf en travers du tissu
    const moitie = await (async () => { const i = new Image(); i.src = R; await i.decode(); return dessin((g) => { g.drawImage(i, 0, 0); g.globalAlpha = 0.45; g.fillStyle = '#ffb060'; g.fillRect(180, 200, 240, 180); }); })();
    const p = await poser(R, moitie);
    plaques = { complete: m.complete, motif: z.motif || z.err || '', gains: z.image ? (await lit(z.image, P)).map((v, i2, a2) => v) : [], avant: await lit(R, P), partiel: p.motif || '', part: [z.part, p.part] }; }
  // (2026-12-29, sa capture : le visage gris, le pendentif vert) le masque DÉBORDE sur le visage et le cou ; puis un tissu camel, couleur peau
  let deborde = null;
  if (T) { const PEAU = 'rgb(214,160,130)', scene = (tissu, bijou) => dessin((g) => { g.fillStyle = '#e4e9e2'; g.fillRect(0, 0, W, H); g.fillStyle = PEAU; g.fillRect(250, 60, 100, 145); forme(g, tissu); if (bijou) { g.fillStyle = 'rgb(205,165,70)'; g.fillRect(288, 240, 24, 60); } });
    const masqueTrop = (x, l) => dessin((g) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); forme(g, '#fff'); g.fillRect(x, 110, l, 95); }), trop = masqueTrop(250, 100), pers = dessin((g) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.fillRect(250, 60, 100, 140); });
    const lire1 = async (u, l) => { const i = new Image(); i.src = u; await i.decode(); const k = document.createElement('canvas'); k.width = W; k.height = H; const g = k.getContext('2d'); g.drawImage(i, 0, 0, W, H); return l.map(([x, y]) => [...g.getImageData(x, y, 1, 1).data].slice(0, 3)); };
    const P = [[300, 150], [300, 270], [220, 400], [340, 600]], un = async (vraiC, faux, bijou, p, mq) => { const o = await isoler(scene(vraiC, bijou), IM[1]), R = scene(faux, bijou), m = await isoler(R, mq || trop, p), q = await assortir(o.image, m.image, { clarte: 0.85, max: 18 }), z = q.image ? await poser(R, q.image) : q;
      return { douteuse: m.peauDouteuse, intrus: m.intrus, complete: m.complete, partiel: z.part, motif: z.motif || z.err || '', avant: await lire1(R, P), apres: z.image ? await lire1(z.image, P) : null }; };
    const R = scene('rgb(120,124,140)', true), teint = dessin((g) => { g.fillStyle = 'rgba(110,116,150,.55)'; g.fillRect(250, 60, 100, 145); g.fillRect(180, 200, 240, 260); });
    const tout = await (async () => { const i = new Image(), j = new Image(); i.src = R; j.src = teint; await i.decode(); await j.decode(); return dessin((g) => { g.drawImage(i, 0, 0); g.drawImage(j, 0, 0); }); })();
    deborde = { gris: await un('rgb(96,96,100)', 'rgb(120,126,146)', true, ''), camel: await un('rgb(206,146,92)', 'rgb(176,112,72)', false, pers), decor: await un('rgb(96,96,100)', 'rgb(120,126,146)', true, '', masqueTrop(225, 150)), camelSeul: await un('rgb(206,146,92)', 'rgb(176,112,72)', false, ''), refus: (await poser(R, tout)).motif || '' }; }
  const a = await isoler(IM[0], IM[1]), b = await isoler(IM[2], IM[3]), c = await assortir(a.image, b.image, { clarte: 0.85, max: 18 });
  if (!c.image) return { err: JSON.stringify([a.err, b.err, c]) };
  const f = await poser(IM[2], c.image), i = new Image(); if (!f.image) return { err: JSON.stringify([f, b.complete, b.part, plaques]) }; i.src = f.image; await i.decode();
  const k = document.createElement('canvas'); k.width = i.width; k.height = i.height; const g = k.getContext('2d'); g.drawImage(i, 0, 0);
  const px = (x, y) => [...g.getImageData(x, y, 1, 1).data].slice(0, 3);

  return { deborde, plaques, image: f.image, complete: b.complete, part: f.part, parts: [a.part, b.part], avant: c.avant, apres: c.apres, tissu: px(300, 300), peau: px(300, 140), decor: px(60, 400), vrai, sombre };
};
fs.writeFileSync(path.join(tmp, 'p.html'), '<meta charset="utf-8"><body><script>(' + essai.toString() + ')(' + JSON.stringify(images) + ',' + IC.ISOLER_MASQUE + ',' + IC.ASSORTIR_COULEUR + ',' + IC.POSER_DESSUS
  + ').catch(function(e){ return { err: String((e && (e.stack || e.message)) || e) }; }).then(function(r){ var s=JSON.stringify(r); for (var i=0;i*20000<s.length;i++) console.log("SZC|"+i+"|"+s.substr(i*20000,20000).replace(/"/g,"~")+"|"); console.log("SZFIN|"); });</script>');
spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--enable-logging', '--v=0', '--log-file=' + path.join(tmp, 'j.log'), '--user-data-dir=' + path.join(tmp, 'profil'), 'file:///' + path.join(tmp, 'p.html').replace(/\\/g, '/')], { stdio: 'ignore' }).unref();
const t0 = Date.now();
(function lire() {
  let j = ''; try { j = fs.readFileSync(path.join(tmp, 'j.log'), 'utf8'); } catch (e) {}
  if (!/SZFIN\|"/.test(j) && Date.now() - t0 < 50000) return setTimeout(lire, 400);
  fermer(); const M = [...j.matchAll(/SZC\|(\d+)\|([^|]*)\|/g)].sort((a, b) => a[1] - b[1]).map((m) => m[2]).join('').replace(/~/g, '"');
  let r; try { r = JSON.parse(M); } catch (e) { console.log('✗ pas de réponse ' + j.slice(-600)); process.exit(1); }
  if (r.err || !r.image) { console.log('✗ ' + JSON.stringify(r).slice(0, 600)); process.exit(1); }
  if (images) { fs.writeFileSync(arg[4], Buffer.from(r.image.split(',')[1], 'base64')); console.log(JSON.stringify([r.parts, r.avant, r.apres, r.complete, r.part])); process.exit(0); }
  const e = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i]))); let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + JSON.stringify(d))); if (!c) ko++; };
  v('le vêtement retrouve sa couleur et sa clarté', e(r.tissu, r.vrai) < 14, r.tissu); v('la peau ne bouge pas', e(r.peau, [224, 172, 140]) < 5, r.peau); v('un décor d’une couleur voisine ne bouge pas', e(r.decor, [112, 84, 72]) < 5, r.decor);
  { const q = r.plaques, g = q.gains.map((x, i) => x - q.avant[i]); v('un masque troué par blocs est complété, tout le vêtement suit pareil', g.length === 6 && Math.max(...g) - Math.min(...g) < 9 && Math.min(...g) > 8, q); v('une retouche partielle est refusée', q.partiel === 'couleur_partielle', q); }
  { const d = r.deborde, bouge = (x, i) => x.apres ? e(x.avant[i], x.apres[i]) : -1;
    v('masque qui déborde : le visage garde sa couleur, le vêtement est corrigé', bouge(d.gris, 0) >= 0 && bouge(d.gris, 0) < 5 && bouge(d.gris, 2) > 10 && bouge(d.gris, 3) > 10, d.gris);
    v('un masque qui mord sur le décor : refusé, rien n’est taché', !d.decor.apres && !!d.decor.motif, d.decor);
    v('un pendentif doré reste doré', bouge(d.gris, 1) >= 0 && bouge(d.gris, 1) < 6, d.gris);
    v('tissu camel, couleur peau : la personne le sépare du visage', bouge(d.camel, 0) >= 0 && bouge(d.camel, 0) < 5 && bouge(d.camel, 2) > 10, d.camel);
    v('tissu camel sans masque de la personne : signalé, pour refuser', d.camelSeul.douteuse === true && !d.camel.douteuse && !d.gris.douteuse, d.camelSeul);
    v('une retouche qui teinte la peau est refusée', d.refus === 'peau_touchee', d.refus); }
  console.log(ko ? '✗ COULEUR DU MANNEQUIN' : '✓ COULEUR DU MANNEQUIN : tout est juste'); process.exit(ko ? 1 : 0);
})();
