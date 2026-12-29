'use strict';
/* (2026-12-28) LA ROULETTE PARTOUT — le vrai socle dans UN Chrome sans tête (refermé par son profil), sans capture : un tableau, une
   grille de cartes, une liste servie par pages du cœur, un écran à boutons de page. */
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync, spawn } = require('child_process');
const { pageInventaire } = require('../src/fenetres/inventaire.js');
const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find((c) => c && fs.existsSync(c));
if (!chrome) { console.log('✗ Chrome introuvable'); process.exit(1); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sz-rou-'));
const fermer = () => { try { const r = spawnSync('powershell', ['-NoProfile', '-Command', "@(Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" | ? { $_.CommandLine -like '*" + path.basename(tmp) + "*' }).ProcessId"], { encoding: 'utf8' });
  String(r.stdout || '').split(/\s+/).map(Number).filter(Boolean).forEach((p) => spawnSync('taskkill', ['/F', '/T', '/PID', String(p)], { stdio: 'ignore' })); } catch (e) {} };
process.on('exit', fermer);
const essai = async function () {
  const R = [], v = (n, c, d) => R.push([n, !!c, d]), att = (ms) => new Promise((k) => setTimeout(k, ms));
  await att(500);
  const corps = document.createElement('div'); corps.style.cssText = 'position:fixed;inset:0;z-index:9;background:#fff;display:flex;flex-direction:column;height:600px;padding:10px'; document.body.appendChild(corps);
  document.querySelectorAll('.voile').forEach((x) => x.remove());
  const vis = (c) => [...c.querySelectorAll('[data-i]')].filter((x) => x.getClientRects().length), nums = (c) => vis(c).map((x) => +x.dataset.i);
  const roue = (e, d) => e.dispatchEvent(new WheelEvent('wheel', { deltaY: d, bubbles: true, cancelable: true }));
  const pied = (c) => c.nextElementSibling.innerText.replace(/\s+/g, ' ').trim();
  const net = (c) => vis(c).every((x) => !x.style.transform && !x.style.opacity) && !c.style.maxHeight;
  const dedans = (c) => { const r = c.getBoundingClientRect(), h = c.querySelector('thead'), t = h ? h.getBoundingClientRect().bottom : r.top; return vis(c).every((x) => { const q = x.getBoundingClientRect(); return q.top >= t - 2 && q.bottom <= r.bottom + 2; }); };
  // 1. un tableau, hauteurs et largeurs variées
  corps.innerHTML = '<div data-pages="t1" style="flex:1 1 0;min-height:0"><table style="width:100%"><thead><tr><th>Nom</th><th>Texte</th></tr></thead><tbody>' + Array.from({ length: 60 }, (_, i) => '<tr data-i="' + i + '"><td>L' + i + '</td><td>' + 'mot '.repeat(1 + i % 5 * 4) + '</td></tr>').join('') + '</tbody></table></div>';
  await att(300); let c = corps.firstChild, n0 = nums(c).length, l0 = c.querySelector('th').getBoundingClientRect().width;
  v('tableau : une page mesurée', n0 > 5 && n0 < 60 && nums(c)[0] === 0, [n0, pied(c)]);
  let S = [], tourne = true, hors = 0, larg = 0; const t0 = performance.now();
  requestAnimationFrame(function f() { const w = c.querySelector('th').getBoundingClientRect().width; larg = Math.max(larg, Math.abs(w - l0));
    const h = c.querySelector('thead').getBoundingClientRect().bottom, pr = vis(c)[0].getBoundingClientRect(); if (pr.top < h - 4) hors++; S.push(+(vis(c)[1].getBoundingClientRect().top + 0).toFixed(1)); if (tourne) requestAnimationFrame(f); });
  roue(vis(c)[2], 100); await att(1000); tourne = false;
  v('un cran = deux lignes, posé droit', nums(c)[0] === 2 && net(c) && dedans(c), [nums(c)[0], net(c), dedans(c)]);
  v('mouvement continu, colonnes fixes, rien ne monte sur l’en-tête', new Set(S).size >= 8 && larg < 1 && hors === 0, { images: new Set(S).size, larg, hors });
  v('le pied suit', /^‹ › 3–/.test(pied(c)), pied(c));
  c.querySelector('tbody').appendChild(document.createComment('x')); await att(200); v('un redessin garde la place', nums(c)[0] === 2, nums(c)[0]);
  c.nextElementSibling.querySelector('[data-szpg="-1"]').click(); await att(500); v('flèche arrière : retour à la première ligne', nums(c)[0] === 0, nums(c)[0]);
  for (let i = 0; i < 45; i++) roue(c, 100); await att(1800);
  v('au bout : la dernière ligne, entière, et la flèche s’éteint', nums(c).pop() === 59 && dedans(c) && c.nextElementSibling.querySelector('[data-szpg="1"]').disabled, [nums(c).pop(), pied(c)]);
  for (let i = 0; i < 45; i++) roue(c, -100); await att(1800); v('et retour en haut', nums(c)[0] === 0 && net(c), nums(c)[0]);
  for (let i = 0; i < 12; i++) { roue(c, 9); await att(16); } await att(900); v('pavé tactile : se pose sur une ligne entière', net(c) && dedans(c) && nums(c)[0] > 0, nums(c)[0]);
  // 2. une grille de cartes
  corps.innerHTML = '<div data-pages="g1" style="flex:1 1 0;min-height:0;display:grid;grid-template-columns:repeat(4,1fr);gap:10px">' + Array.from({ length: 50 }, (_, i) => '<div data-i="' + i + '" style="height:150px;background:#ccc">' + i + '</div>').join('') + '</div>';
  await att(300); c = corps.firstChild; const g0 = nums(c).length; roue(vis(c)[1], 100); await att(1000);
  v('cartes : une rangée par cran, rangées pleines', nums(c)[0] === 4 && nums(c).length === g0 && net(c) && dedans(c), [nums(c), g0]);
  // 3. pages du cœur
  const servir = (p) => { corps.innerHTML = '<div data-pages="k1" data-pages-coeur="' + p + ',3,90,30" style="flex:1 1 0;min-height:0">' + Array.from({ length: 30 }, (_, i) => '<div data-i="' + (p * 30 + i) + '" style="height:40px">' + (p * 30 + i) + '</div>').join('') + '</div>'; };
  let dem = []; window.szPagesCoeur.k1 = (p) => { dem.push(p); setTimeout(() => servir(p), 60); }; servir(0); await att(300);
  for (let i = 0; i < 12; i++) roue(corps.firstChild, 100); await att(1200); const fin0 = nums(corps.firstChild).pop(); roue(corps.firstChild, 100); await att(700);
  v('au bout de la page du cœur : la suivante, une seule fois', fin0 === 29 && dem.join() === '1' && nums(corps.firstChild)[0] === 30, [fin0, dem, nums(corps.firstChild)[0]]);
  roue(corps.firstChild, -100); await att(700); v('en arrière : la fin de la page précédente', dem.join() === '1,0' && nums(corps.firstChild).pop() === 29, [dem, nums(corps.firstChild).pop()]);
  // 4. un écran à boutons (Photos, Commandes)
  let P = 0; const peindre = () => { corps.innerHTML = '<div style="position:relative;flex:1"><div class="vgrille" style="display:grid;grid-template-columns:repeat(3,1fr)">' + Array.from({ length: 9 }, (_, i) => '<div data-i="' + (P * 9 + i) + '" id="q' + i + '" style="height:100px">' + (P * 9 + i) + '</div>').join('') + '</div></div><div class="pagi"><button id="p-prec"' + (P ? '' : ' disabled') + '>a</button><button id="p-suiv"' + (P > 1 ? ' disabled' : '') + '>b</button></div>';
    corps.querySelector('#p-prec').onclick = () => { P--; setTimeout(peindre, 40); }; corps.querySelector('#p-suiv').onclick = () => { P++; setTimeout(peindre, 40); }; };
  peindre(); await att(100); roue(corps.querySelector('.vgrille').children[3], 100); await att(170);
  const f = corps.querySelector('[aria-hidden="true"]'); v('Photos : l’ancienne page sort pendant que la nouvelle entre', P === 1 && f && !f.querySelector('[id],[data-i]') && nums(corps)[0] === 9, [P, !!f]);
  await att(900); v('… et il ne reste rien de l’ancienne', !corps.querySelector('[aria-hidden="true"]') && nums(corps).length === 9, nums(corps));
  // 5. ce qui défile vraiment garde sa roulette
  corps.innerHTML = '<div data-pages="z1" style="flex:1 1 0;min-height:0">' + Array.from({ length: 40 }, (_, i) => '<div data-i="' + i + '" style="height:40px">' + (i === 1 ? '<div id="def" style="height:30px;overflow-y:auto"><p style="height:200px">x</p></div>' : i) + '</div>').join('') + '</div>'; await att(300);
  const ev = new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true }); document.querySelector('#def p').dispatchEvent(ev); await att(400); v('une zone qui défile garde la sienne', !ev.defaultPrevented && nums(corps.firstChild)[0] === 0, ev.defaultPrevented);
  return R;
};
let page = String(pageInventaire('')); const fin = page.toLowerCase().lastIndexOf('</body>');
page = page.slice(0, fin) + '<script>window.addEventListener("load",function(){ (' + essai.toString() + ')().catch(function(e){ return [["exception",false,String(e&&e.stack)]]; }).then(function(r){ console.log("SZROU|"+btoa(unescape(encodeURIComponent(JSON.stringify(r))))+"|FIN"); }); });</script>' + page.slice(fin);
fs.writeFileSync(path.join(tmp, 'p.html'), page);
spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--window-size=1200,800', '--enable-logging', '--v=0', '--log-file=' + path.join(tmp, 'j.log'), '--user-data-dir=' + path.join(tmp, 'profil'), 'file:///' + path.join(tmp, 'p.html').replace(/\\/g, '/')], { stdio: 'ignore' }).unref();
const t0 = Date.now();
(function lire() {
  let j = ''; try { j = fs.readFileSync(path.join(tmp, 'j.log'), 'utf8'); } catch (e) {}
  const m = j.match(/SZROU\|([A-Za-z0-9+/=]+)\|FIN/);
  if (!m && Date.now() - t0 < 60000) return setTimeout(lire, 500);
  fermer(); if (!m) { console.log('  ✗ la page n’a pas répondu ' + j.slice(-900)); process.exit(1); }
  let ko = 0; JSON.parse(Buffer.from(m[1], 'base64').toString('utf8')).forEach((x) => { console.log((x[1] ? '  ✓ ' : '  ✗ ') + x[0] + (x[1] ? '' : ' → ' + JSON.stringify(x[2]))); if (!x[1]) ko++; });
  console.log(ko ? '✗ ' + ko + ' faute(s)' : '✓ LA ROULETTE PARTOUT : tout est juste'); process.exit(ko ? 1 : 0);
})();
