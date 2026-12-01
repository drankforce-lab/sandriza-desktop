'use strict';
/* Banc de la PAGE D'IMPRESSION NATIVE (src/moteur/impression-page.js) — sans Electron :
   · ce que son protocole répond : la page et ses trois scripts à l'adresse du site, pdf.js à l'adresse du CDN, et RIEN
     d'autre (une autre adresse, un autre hôte, du http : refusés — aucune requête ne doit pouvoir partir) ;
   · le PONT exécuté pour de vrai (vm) : le profil lu, les écritures mises en file ;
   · les copies du site toujours celles du site, pdf.js conforme à son empreinte (site-local-generer --verifier).
     node tools/banc-impression-page.js */
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const { execFileSync } = require('child_process');
const IP = require('../src/moteur/impression-page');

let fautes = 0;
const acte = (nom, ok) => { console.log((ok ? '  ✓ ' : '  ✗ ') + nom); if (!ok) fautes++; };
const O = 'https://admtest.sandriza.com';

const page = IP.servir(O + '/__sz-impression', O);
acte('la page est servie à l’adresse du site', !!(page && /text\/html/.test(page.type)));
const ordre = IP.SCRIPTS.map((s) => page.corps.indexOf('/__sz/' + s));
acte('ses trois scripts, dans l’ordre du site (barcode, etiquette, printagent)', ordre.every((i) => i > 0) && ordre[0] < ordre[1] && ordre[1] < ordre[2]);
acte('le pont est posé AVANT les scripts', page.corps.indexOf('window.Staff=') > 0 && page.corps.indexOf('window.Staff=') < ordre[0]);
const s1 = IP.servir(O + '/__sz/printagent.js', O);
acte('un script du site : servi depuis l’application, et le fichier existe', !!(s1 && fs.existsSync(s1.fichier)));
acte('un script NON listé : refusé', IP.servir(O + '/__sz/admin.js', O) === null && IP.servir(O + '/__sz/../main.js', O) === null);
const p1 = IP.servir('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js', O);
const p2 = IP.servir('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js', O);
acte('pdf.js et son travailleur : servis depuis l’application', !!(p1 && p2 && fs.existsSync(p1.fichier) && fs.existsSync(p2.fichier)));
acte('une autre version de pdf.js, une autre bibliothèque : refusées', IP.servir('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.0/pdf.min.js', O) === null
  && IP.servir('https://cdnjs.cloudflare.com/ajax/libs/jquery/3.7.1/jquery.min.js', O) === null);
acte('un autre hôte, une autre page du site, du http : refusés', IP.servir('https://exemple.com/x.js', O) === null
  && IP.servir(O + '/index.html', O) === null && IP.servir('http://admtest.sandriza.com/__sz-impression', O) === null
  && IP.servir('https://adm.sandriza.com/__sz-impression', O) === null);

// le pont, exécuté
const PONT = page.corps.match(/<script>([\s\S]*?)<\/script>/)[1];
const ls = new Map();
const ctx = vm.createContext({ window: {}, localStorage: { setItem: (k, v) => ls.set(k, v), getItem: (k) => ls.get(k) }, Promise, Object, JSON, String });
ctx.window = ctx; vm.runInContext(PONT, ctx);
ctx.__szProfil = { prefs: { imprimantes: { barcode: 'Zebra' } }, staff: { id: 's1', firstName: 'Bobby' } };
acte('Staff.getPref lit le profil ; une clé absente rend la valeur par défaut', vm.runInContext('Staff.getPref("imprimantes",null).barcode==="Zebra"&&Staff.getPref("zz",7)===7', ctx));
acte('Staff.getCurrentStaff rend la personne du profil', vm.runInContext('Staff.getCurrentStaff().id==="s1"', ctx));
vm.runInContext('Staff.setPref("imprimantes",{barcode:"Brother"});TursoDB.configListUpsert("print_log",{id:"j1"},"prepend");Toast.show("Impression : échec.","error",8000);', ctx);
const file = vm.runInContext('JSON.stringify(window.__szFile)', ctx);
acte('les écritures sont mises en FILE pour la coquille (préférence, journal, avis)', file === JSON.stringify([['pref', 'imprimantes', { barcode: 'Brother' }], ['liste', 'print_log', { id: 'j1' }, 'prepend'], ['avis', 'Impression : échec.', 'error', 8000]]));
acte('et la préférence posée se relit aussitôt', vm.runInContext('Staff.getPref("imprimantes",null).barcode==="Brother"', ctx));

// les copies du site
let v = 0; try { execFileSync(process.execPath, [path.join(__dirname, 'site-local-generer.js'), '--verifier'], { stdio: 'pipe' }); } catch (e) { v = 1; console.log(String(e.stdout || '')); }
acte('les copies du site et pdf.js sont à jour (site-local-generer --verifier)', v === 0);

console.log(fautes ? '✗ PAGE D’IMPRESSION : ' + fautes + ' faute(s)' : '✓ PAGE D’IMPRESSION : tous les actes tiennent');
process.exit(fautes ? 1 : 0);
