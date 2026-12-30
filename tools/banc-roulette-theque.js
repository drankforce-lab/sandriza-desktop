'use strict';
/* (2026-12-29) LA ROULETTE DANS LE CHOIX D'UNE PHOTO — la vraie fiche dans UN Chrome sans tête, sans capture. */
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync, spawn } = require('child_process');
const { pageProduit } = require('../src/fenetres/produit.js'), JEU = require('./reponses-fenetres.js');
const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find((c) => c && fs.existsSync(c));
if (!chrome) { console.log('✗ Chrome introuvable'); process.exit(1); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sz-thq-'));
const fermer = () => { try { const r = spawnSync('powershell', ['-NoProfile', '-Command', "@(Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" | ? { $_.CommandLine -like '*" + path.basename(tmp) + "*' }).ProcessId"], { encoding: 'utf8' });
  String(r.stdout || '').split(/\s+/).map(Number).filter(Boolean).forEach((p) => spawnSync('taskkill', ['/F', '/T', '/PID', String(p)], { stdio: 'ignore' })); } catch (e) {} };
process.on('exit', fermer);
const essai = async function () {
  const R = [], v = (n, c, d) => R.push([n, !!c, d]), att = (ms) => new Promise((k) => setTimeout(k, ms));
  await att(900); document.querySelectorAll('.voile').forEach((x) => x.remove());
  document.getElementById('p-vign').click(); await att(1200);
  const g = () => document.querySelector('#th-corps .theque'), bt = () => document.querySelector('.voile .boite');
  if (!g()) { v('le sélecteur s’ouvre', false, document.body.innerText.slice(0, 400)); return R; }
  const vis = () => [...g().children].filter((x) => x.getClientRects().length), ids = () => vis().map((x) => +x.dataset.id);
  const roue = (d) => vis()[0].dispatchEvent(new WheelEvent('wheel', { deltaY: d, bubbles: true, cancelable: true }));
  const juste = () => { const q = g().getBoundingClientRect(), B = bt().getBoundingClientRect(), p = vis().map((x) => x.getBoundingClientRect());
    return { ok: p.every((r) => r.top >= q.top - 1 && r.bottom <= q.bottom + 1) && vis().every((x) => !x.style.transform) && B.top >= 0 && B.bottom <= innerHeight + 1 && bt().scrollHeight <= bt().clientHeight + 1, n: p.length, vide: Math.round(q.bottom - Math.max(...p.map((r) => r.bottom))), boite: [Math.round(B.top), Math.round(B.bottom), innerHeight] }; };
  let j = juste(); const n = j.n; v('ouverture : rangées entières, aucun vide, la boîte tient', j.ok && n >= 15 && j.vide <= 2, j);
  v('toutes les photos sont là', g().children.length === 252, g().children.length);
  // un cran : UNE rangée, dans un mouvement continu où la rangée du bord bascule
  let S = [], bascule = 0, tourne = true, pire = 0, av = 0;
  requestAnimationFrame(function f(t) { if (av) pire = Math.max(pire, t - av); av = t; const x = [...g().children][7]; if (x.getClientRects().length) S.push(Math.round(x.getBoundingClientRect().top)); if (vis().some((e) => /rotateX\((?!0)/.test(e.style.transform))) bascule++; if (tourne) requestAnimationFrame(f); });
  roue(100); await att(1000); tourne = false;
  v('un cran = une rangée, posée droite', ids()[0] === 5 && juste().ok && ids().length === n, [ids()[0], juste()]);
  v('le mouvement est continu et la rangée du bord bascule', bascule >= 5 && new Set(S).size >= 6, [bascule, [...new Set(S)].length]);
  roue(-100); await att(1000); v('retour', ids()[0] === 0, ids()[0]);
  for (let i = 0; i < 70; i++) { roue(100); await att(12); } await att(1800);
  j = juste(); v('d’un trait jusqu’à la dernière photo', ids().pop() === 251 && j.ok, [ids().pop(), j]);
  v('les photos visibles et voisines sont demandées d’avance', vis().every((x) => x.querySelector('img').loading === 'eager'));
  document.querySelector('.voile .sz-pages [data-szpg="-1"]').click(); await att(600); v('les flèches marchent encore', ids().pop() < 251 && juste().ok, ids());
  const q = document.getElementById('th-q'); q.value = 'PH-00001'; q.oninput(); await att(900); v('la recherche part du début', ids().length === 10 && ids()[0] === 10, ids());
  q.value = ''; q.oninput(); await att(1200); v('recherche vidée : tout revient', ids()[0] === 0 && g().children.length === 252, [ids()[0], g().children.length]);
  bt().querySelector('.sz-btnplein').click(); await att(900); j = juste(); v('plein écran : plus de photos, toujours entières', j.ok && j.n > n, [n, j]);
  const col = vis().filter((x) => x.getBoundingClientRect().top === vis()[0].getBoundingClientRect().top).length; roue(100); await att(1000); v('et le barillet y roule', ids()[0] === col && juste().ok, [ids()[0], col, juste()]);
  return R;
};
const REP = (() => { const l = JEU['produit.js'], s = l.scenarios || l; return (Array.isArray(s) ? s[0] : l).reponses || {}; })();
const pont = `<script>window.szPont={appeler:function(op){ var a=[].slice.call(arguments,1), R=${JSON.stringify(REP).replace(/</g, '\\u003c').replace(/`/g, '')};
 if(op==='photos:liste'){ var f=a[0]||{}, t=[]; for(var i=0;i<252;i++){ var c='PH-'+String(1000000+i).slice(1); if(!f.q||c.indexOf(f.q)>=0) t.push({id:i,code:c,nom:c,vignette:'data:image/gif;base64,R0lGODlhAQABAAAAACw=',entiere:true,codeProduit:'MAN-000001',rattacheA:'x'}); }
  var pp=Math.max(5,Math.min(200,f.parPage||24)), ps=Math.max(1,Math.ceil(t.length/pp)), p=Math.max(0,Math.min(ps-1,f.page||0)); return new Promise(function(k){ setTimeout(function(){ k({ok:true,pagine:true,lignes:t.slice(p*pp,p*pp+pp),total:t.length,page:p,pages:ps,parPage:pp}); },60); }); }
 return Promise.resolve(op in R?R[op]:{ok:true}); },fermer:function(){},surMessage:function(){},sur:function(){}};<\/script>`.replace('<\\/script>', '</script>');
let page = String(pageProduit('')); page = page.replace(/<head[^>]*>/i, (m) => m + pont); const fin = page.toLowerCase().lastIndexOf('</body>');
page = page.slice(0, fin) + '<script>window.addEventListener("load",function(){ (' + essai.toString() + ')().catch(function(e){ return [["exception",false,String(e&&e.stack)]]; }).then(function(r){ console.log("SZROU|"+btoa(unescape(encodeURIComponent(JSON.stringify(r))))+"|FIN"); }); });</script>' + page.slice(fin);
fs.writeFileSync(path.join(tmp, 'p.html'), page);
spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--window-size=1213,890', '--enable-logging', '--v=0', '--log-file=' + path.join(tmp, 'j.log'), '--user-data-dir=' + path.join(tmp, 'profil'), 'file:///' + path.join(tmp, 'p.html').replace(/\\/g, '/')], { stdio: 'ignore' }).unref();
const t0 = Date.now();
(function lire() {
  let j = ''; try { j = fs.readFileSync(path.join(tmp, 'j.log'), 'utf8'); } catch (e) {}
  const m = j.match(/SZROU\|([A-Za-z0-9+/=]+)\|FIN/);
  if (!m && Date.now() - t0 < 60000) return setTimeout(lire, 500);
  fermer(); if (!m) { console.log('  ✗ la page n’a pas répondu ' + j.slice(-900)); process.exit(1); }
  let ko = 0; JSON.parse(Buffer.from(m[1], 'base64').toString('utf8')).forEach((x) => { console.log((x[1] ? '  ✓ ' : '  ✗ ') + x[0] + (x[1] ? '' : ' → ' + JSON.stringify(x[2]))); if (!x[1]) ko++; });
  console.log(ko ? '✗ ' + ko + ' faute(s)' : '✓ LA ROULETTE DU SÉLECTEUR : tout est juste'); process.exit(ko ? 1 : 0);
})();
