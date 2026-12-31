'use strict';
/* (2026-12-31) LA PUBLICATION EN COURS, SANS BARRE DE DÉFILEMENT — la vraie fenêtre fille dans UN Chrome sans tête (refermé par
   son profil), sans capture. `--refus` : la même publication avec neuf éléments refusés. */
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
const { pageSynchro } = require('../src/fenetres/synchro.js'), { pageEnBoite } = require('../src/boite-native.js');
const base = require('./reponses-fenetres.js'), J = (base.REPONSES || base)['inventaire.js'][0].reponses;
const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find((c) => c && fs.existsSync(c));
if (!chrome) { console.log('✗ Chrome introuvable'); process.exit(1); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sz-pub-'));
const fermer = () => { try { const r = spawnSync('powershell', ['-NoProfile', '-Command', "@(Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" | ? { $_.CommandLine -like '*" + path.basename(tmp) + "*' }) | % { $_.ProcessId }"], { encoding: 'utf8', timeout: 60000 });
  String(r.stdout || '').split(/\s+/).map(Number).filter(Boolean).forEach((p) => spawnSync('taskkill', ['/F', '/T', '/PID', String(p)], { stdio: 'ignore' })); } catch (e) {} };
process.on('exit', fermer);
const L52 = Array.from({ length: 52 }, (_, i) => ({ tbl: 'products', cle: 'p' + i, jeton: 'j', choix: 'test', nom: i === 30 ? 'Une fiche au nom vraiment très long '.repeat(6) : 'Article ' + i, al: [] }));
/* ECHECS : le nombre d'éléments refusés (0, puis 9) — deux publications dans la même page. */
const avant = '<script>(function(){ window.__ko=0; window.__vus=0; window.onerror=function(m){ document.title="ERR "+m; };'
  + 'var A={ appeler:function(op,a){ var x=Array.isArray(a)?a[0]:a, p=Array.isArray(a)?a[1]:arguments[2]; if(op==="config:bt:sync"&&x==="appliquer"){ var n=window.__vus++; return new Promise(function(k){ setTimeout(function(){ k(n<window.__ko?{ok:false,motif:"ecriture_prod_refusee"}:{ok:true}); },25); }); }'
  + ' if(op==="config:bt:sync"&&(x==="debut"||x==="fin")) return Promise.resolve({ok:true}); return Promise.resolve({ok:false}); } };'
  + 'window.szPont=new Proxy(A,{get:function(t,k){ return k in t?t[k]:function(){ return Promise.resolve(null); }; }}); })();</script>';
const essai = async function () {
  const R = (window.__R = []), v = (n, c, d) => R.push([n, !!c, d]), att = (ms) => new Promise((k) => setTimeout(k, ms)), $ = (i) => document.getElementById(i);
  const glisse = () => { const a = $('voile'); return a.scrollHeight > a.clientHeight + 1; };
  await att(1500);
  if (!$('oui')) throw new Error('le formulaire ne s’est pas ouvert : ' + document.body.innerText.slice(0, 300));
  $('oui').click(); await att(150);
  let pire = 0, cache = 0, barre = 0, tours = 0;
  while (!$('ok') && tours++ < 400) {
    const s = $('suivi'), en = s && s.querySelector('.en');
    if (s) { pire = Math.max(pire, $('feuille').scrollHeight); if (glisse()) barre++; if (s.offsetWidth - s.clientWidth > 2) barre++; }
    if (en) { const r = en.getBoundingClientRect(), q = s.getBoundingClientRect(); if (r.top < q.top - 1 || r.bottom > q.bottom + 1) cache++; }
    await att(20);
  }
  v('52 éléments : la fenêtre reste courte pendant l’envoi', pire > 150 && pire < 480, pire);
  v('aucune barre de défilement', barre === 0, barre);
  v('l’élément en cours est toujours visible', tours > 20 && cache === 0, [tours, cache]);
  v('à la fin, tout est parti : plus de liste, les boutons sont là', window.__vus === 52 && $('suivi').hidden && !$('pf').hidden && !!$('vh'), [window.__vus, $('suivi').hidden]);
  return R;
};
/* La seconde page : neuf refus. */
const essaiKo = async function () {
  const R = (window.__R = []), v = (n, c, d) => R.push([n, !!c, d]), att = (ms) => new Promise((k) => setTimeout(k, ms)), $ = (i) => document.getElementById(i);
  await att(1500); window.__ko = 9; $('oui').click(); for (let i = 0; i < 400 && !$('ok'); i++) await att(20);
  const l = [...$('suivi').children].map((x) => x.textContent);
  v('neuf refus : six nommés avec leur raison, le reste compté', l.length === 7 && /Article 0 — ./.test(l[0]) && l[6] === '+ 3' && !$('suivi').hidden, l);
  v('sans barre de défilement', $('voile').scrollHeight <= $('voile').clientHeight + 1, [$('voile').scrollHeight, $('voile').clientHeight]);
  return R;
};
const ESSAI = process.argv[2] === '--refus' ? essaiKo : essai;
let page = String(pageEnBoite(pageSynchro(), { nom: 'publier', args: { l: L52 } })).replace(/<head([^>]*)>/i, (m) => m + avant);
const fin = page.toLowerCase().lastIndexOf('</body>');
const apres = '<script>window.addEventListener("load",function(){ (' + ESSAI.toString() + ')().then(function(r){ console.log("SZPUB|"+btoa(unescape(encodeURIComponent(JSON.stringify(r))))+"|FIN"); },function(e){ console.log("SZPUB|"+btoa(unescape(encodeURIComponent(JSON.stringify((window.__R||[]).concat([["le banc a levé",false,String(e&&e.stack||e)+" "+document.title+" · pied : "+(document.getElementById("bar-pos")||{}).innerHTML]])))))+"|FIN"); }); });</script>';
page = page.slice(0, fin) + apres + page.slice(fin);
fs.writeFileSync(path.join(tmp, 'p.html'), page);
const nav = require('child_process').spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--window-size=1280,820', '--enable-logging', '--v=0',
  '--log-file=' + path.join(tmp, 'j.log'), '--user-data-dir=' + path.join(tmp, 'profil'), 'file:///' + path.join(tmp, 'p.html').replace(/\\/g, '/')], { stdio: 'ignore' });
nav.unref();
const t0 = Date.now();
(function lire() {
  let j = ''; try { j = fs.readFileSync(path.join(tmp, 'j.log'), 'utf8'); } catch (e) {}
  const m = /SZPUB\|([A-Za-z0-9+/=]+)\|FIN/.exec(j);
  if (!m && Date.now() - t0 < 50000) return setTimeout(lire, 400);
  fermer();
  let ko = m ? 0 : 1; if (!m) console.log('  ✗ la page n’a pas répondu\n' + j.slice(-1500));
  else JSON.parse(Buffer.from(m[1], 'base64').toString('utf8')).forEach(([n, c, d]) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + JSON.stringify(d))); if (!c) ko++; });
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) {}
  console.log(ko ? '✗ ' + ko : '✓ PUBLICATION : tout est juste'); process.exit(ko ? 1 : 0);
})();
