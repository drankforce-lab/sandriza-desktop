'use strict';
/* (2026-12-28) LE BARILLET DE L'INVENTAIRE — la vraie page dans UN Chrome sans tête (refermé par son profil), sans capture :
   le mouvement est continu, s'arrête sur une ligne entière, et « tout cocher » ne prend que ce qui se voit. */
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
const { pageInventaire } = require('../src/fenetres/inventaire.js');
const base = require('./reponses-fenetres.js'), J = (base.REPONSES || base)['inventaire.js'][0].reponses;
const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find((c) => c && fs.existsSync(c));
if (!chrome) { console.log('✗ Chrome introuvable'); process.exit(1); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sz-bar-'));
const fermer = () => { try { const r = spawnSync('powershell', ['-NoProfile', '-Command', "@(Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" | ? { $_.CommandLine -like '*" + path.basename(tmp) + "*' }) | % { $_.ProcessId }"], { encoding: 'utf8', timeout: 60000 });
  String(r.stdout || '').split(/\s+/).map(Number).filter(Boolean).forEach((p) => spawnSync('taskkill', ['/F', '/T', '/PID', String(p)], { stdio: 'ignore' })); } catch (e) {} };
process.on('exit', fermer);
const avant = '<script>(function(){ var J=' + JSON.stringify(J).replace(/</g, '\\u003c') + ', N=63; window.__n=function(n){N=n;}; window.__app=0; window.onerror=function(m){ document.title="ERR "+m; };'
  + 'var A={ appeler:function(op,f){ if(op==="stock:produits"){ window.__app++; var l=[], pp=Math.max(5,Math.min(200,f.parPage)), n=f.etat==="low"?12:N, pages=Math.max(1,Math.ceil(n/pp)), p=Math.min(f.page,pages-1);'
  + ' for(var i=p*pp;i<Math.min(n,(p+1)*pp);i++) l.push(Object.assign({}, J[op].lignes[i%3], {id:"p"+i, nom:"Article "+i, sku:"MAN-"+i, unites:i}));'
  + ' return Promise.resolve(Object.assign({}, J[op], {lignes:l,total:n,page:p,pages:pages,parPage:pp})); } return Promise.resolve(J[op]||{ok:false}); } };'
  + 'window.szPont=new Proxy(A,{get:function(t,k){ return k in t?t[k]:function(){ return Promise.resolve(null); }; }}); })();</script>';
const essai = async function () {
  const R = (window.__R = []), v = (n, c, d) => R.push([n, !!c, d]), att = (ms) => new Promise((k) => setTimeout(k, ms));
  const G = () => document.getElementById('barillet'), L = () => [...G().querySelectorAll('tbody tr')], pos = () => document.getElementById('bar-pos').innerText.replace(/\s+/g, ' ');
  const cadre = () => { const g = G().getBoundingClientRect(), h = G().querySelector('thead th').getBoundingClientRect().bottom; return L().filter((x) => { const r = x.getBoundingClientRect(); return r.top >= h - 2 && r.bottom <= g.bottom + 2 && !x.style.transform; }); };
  const roue = (d) => cadre()[1].dispatchEvent(new WheelEvent('wheel', { deltaY: d, bubbles: true, cancelable: true }));
  const nom = (x) => x.querySelector('.nom').textContent, premier = () => nom(cadre()[0]);
  await att(1200); if (!G()) throw new Error('liste absente : ' + document.body.innerText.slice(0, 400));
  v('les 63 articles sont dans le barillet, plusieurs entiers à l’écran', L().length === 63 && cadre().length >= 5, [L().length, cadre().length, pos()]);
  const dg = () => [innerHeight, G().clientHeight, L()[0].offsetHeight, G().getAttribute('data-densite'), matchMedia('(prefers-reduced-motion: reduce)').matches, cadre().length, pos().slice(0,14)]; R.push(['mesures ' + JSON.stringify(dg()), true]);
  /* (2026-12-31, sa capture : le cadre avait grandi, pas la photo) la photo REMPLIT son cadre, à la densité réelle de la liste */
  const vg = L()[1].querySelector('.sz-vig'), ph = new Image(); vg.querySelectorAll('img').forEach((x) => x.remove()); vg.classList.add('a-photo'); vg.prepend(ph);
  ph.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200"><rect width="900" height="1200"/></svg>'); await att(150);
  v('la photo remplit sa vignette', vg.clientWidth >= 36 && Math.abs(ph.offsetWidth - vg.clientWidth) <= 1 && Math.abs(ph.offsetHeight - vg.clientHeight) <= 1, [vg.clientWidth, vg.clientHeight, ph.offsetWidth, ph.offsetHeight]);
  const pp = cadre().length; v('le pied dit ce qui se voit', pos().startsWith('1–' + pp + ' '), [pos(), pp]);
  const S = []; let tourne = true, bascule = 0; const t0 = performance.now();
  requestAnimationFrame(function f() { S.push([performance.now() - t0, G().scrollTop]); bascule = Math.max(bascule, L().filter((x) => x.style.transform).length); if (tourne) requestAnimationFrame(f); });
  roue(100); await att(900); tourne = false;
  const pas = S.slice(1).map((x, i) => x[1] - S[i][1]).filter((x) => x), H = L()[1].offsetTop - L()[0].offsetTop, tot = S[S.length - 1][1];
  v('un cran = deux articles, posé sur une ligne entière', premier() === 'Article 2' && Math.abs(tot - 2 * H) <= 1, [premier(), tot, H]);
  v('le mouvement est continu : jamais en arrière, aucun saut', pas.length >= 8 && Math.min(...pas) > 0 && Math.max(...pas) <= tot * 0.35, { images: pas.length, max: Math.max(...pas), tot });
  v('les lignes qui sortent basculent', bascule >= 1, bascule);
  for (let i = 0; i < 6; i++) { roue(100); await att(40); } await att(1000);
  v('une rafale s’enchaîne : 6 crans = 12 articles', premier() === 'Article 14', premier());
  const vus = cadre().length; G().querySelector('.szk-tout').click(); await att(100);
  R.push(['mesures ' + JSON.stringify(dg()), true]);
  const co = L().filter((x) => x.querySelector('[data-szk]').checked);
  v('« tout cocher » : seulement les lignes entières à l’écran', co.length === vus && nom(co[0]) === 'Article 14', [co.length, cadre().length]);
  document.querySelector('.szk-vider').click();
  roue(-100); await att(800); v('vers le haut aussi', premier() === 'Article 12', premier());
  for (let i = 0; i < 40; i++) roue(100); await att(1500);
  const der = cadre(); v('au bout : le dernier article est entier', nom(der[der.length - 1]) === 'Article 62' && / 63$|63 /.test(pos()), [nom(der[der.length - 1]), pos()]);
  [...document.querySelectorAll('.sz-nav button')].find((b) => b.getAttribute('data-szpage') === '0' && b.textContent === '1').click(); await att(1300); [...document.querySelectorAll('.sz-nav button')].find((b) => b.textContent === '2').click(); await att(1500);
  v('le bouton « 2 » roule à la page 2', premier() === 'Article ' + pp, [premier(), pp]);
  document.querySelector('.vue-bascule button:not(.on)').click(); await att(600);
  v('un redessin garde la place', premier() === 'Article ' + pp, premier());
  document.querySelector('[data-etat="low"]').click(); await att(700);
  v('un filtre repart du haut', L().length === 12 && premier() === 'Article 0', [L().length, premier()]);
  window.__n(450); document.querySelector('[data-etat=""]').click(); await att(900);
  const a0 = L().length; const b = [...document.querySelectorAll('.sz-nav button')].filter((x) => /^\d+$/.test(x.textContent)).pop(); b.click(); await att(3500);
  const f2 = cadre(); v('450 articles : chargés par tranches, la dernière page s’atteint', a0 === 200 && L().length === 450 && nom(f2[f2.length - 1]) === 'Article 449', [a0, L().length, nom(f2[f2.length - 1]), pos()]);
  return R;
};
let page = String(pageInventaire('')).replace(/<head([^>]*)>/i, (m) => m + avant);
const fin = page.toLowerCase().lastIndexOf('</body>');
const apres = '<script>window.addEventListener("load",function(){ (' + essai.toString() + ')().then(function(r){ console.log("SZBAR|"+btoa(unescape(encodeURIComponent(JSON.stringify(r))))+"|FIN"); },function(e){ console.log("SZBAR|"+btoa(unescape(encodeURIComponent(JSON.stringify((window.__R||[]).concat([["le banc a levé",false,String(e&&e.stack||e)+" "+document.title+" · pied : "+(document.getElementById("bar-pos")||{}).innerHTML]])))))+"|FIN"); }); });</script>';
page = page.slice(0, fin) + apres + page.slice(fin);
fs.writeFileSync(path.join(tmp, 'p.html'), page);
const nav = require('child_process').spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--window-size=1280,820', '--enable-logging', '--v=0',
  '--log-file=' + path.join(tmp, 'j.log'), '--user-data-dir=' + path.join(tmp, 'profil'), 'file:///' + path.join(tmp, 'p.html').replace(/\\/g, '/')], { stdio: 'ignore' });
nav.unref();
const t0 = Date.now();
(function lire() {
  let j = ''; try { j = fs.readFileSync(path.join(tmp, 'j.log'), 'utf8'); } catch (e) {}
  const m = /SZBAR\|([A-Za-z0-9+/=]+)\|FIN/.exec(j);
  if (!m && Date.now() - t0 < 50000) return setTimeout(lire, 400);
  fermer();
  let ko = m ? 0 : 1; if (!m) console.log('  ✗ la page n’a pas répondu\n' + j.slice(-1500));
  else JSON.parse(Buffer.from(m[1], 'base64').toString('utf8')).forEach(([n, c, d]) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + JSON.stringify(d))); if (!c) ko++; });
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) {}
  console.log(ko ? '✗ ' + ko : '✓ BARILLET : tout est juste'); process.exit(ko ? 1 : 0);
})();
