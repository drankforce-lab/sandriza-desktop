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

(async () => {
  const D = require('../src/moteur/impression-ops').DOCS;
  const cmd = { id: 'o1', orderNumber: 'SZ-1001', status: 'preparing', createdAt: '2026-11-10T15:00:00.000Z',
    shipping: { firstName: 'Léa', lastName: 'Tremblay', address: '1 rue Principale', city: 'Montréal', province: 'QC', postalCode: 'H2X 1Y4', country: 'CA' },
    items: [{ productId: 'p1', name: 'Robe Alizé', size: 'S', color: 'Bleu', quantity: 2, price: 120 }] };
  const produits = { p1: { id: 'p1', name: 'Robe Alizé', sku: 'RA', sizes: ['S'], colors: ['Bleu'] } };
  const essai = async (c, appel) => {
    const vus = [];
    const bac = vm.createContext({ console: { log: () => {}, warn: () => {}, error: () => {} }, Promise, JSON, Date, Math, Object, Array, String, Number, setTimeout,
      PrintAgent: { hasToken: () => true, preflight: async () => ({ ok: true, printer: 'Laser' }), printDoc: async (html) => { vus.push(['doc', html]); return 'Laser'; },
        lastJobId: () => 'j1', jobResult: async () => ({ state: 'ok' }) },
      Toast: { show: (m) => vus.push(['avis', m]) }, Lang: { isEN: () => false }, localStorage: { getItem: () => null } });
    const r = await vm.runInContext('(async function(){' + IP.corpsDocument(D, c, produits, appel) + '})()', bac);
    return { r, vus };
  };
  const APPEL = 'var ok=await printPackingSlip("o1");return ok===false?{ok:false,motif:_dernierEchecImpression()||""}:{ok:true}';
  const e1 = await essai(cmd, APPEL);
  const doc = (e1.vus.find((v) => v[0] === 'doc') || [])[1] || '';
  acte('le bon d’emballage (code du site) est composé et envoyé à l’imprimante', e1.r && e1.r.ok === true && doc.length > 1000);
  acte('il porte la commande, le produit et le SKU de la variante (variantSku copié)', /SZ-1001/.test(doc) && /Robe Alizé/.test(doc) && /RA-S/.test(doc));
  const e2 = await essai(null, APPEL);
  acte('une commande absente de l’instantané : rien n’est imprimé', !e2.vus.some((v) => v[0] === 'doc'));
  const e3 = await essai(null, 'await _printOrderDoc("<p>Bon</p>",{jobName:"Bon"});return true');
  acte('un document déjà composé par le moteur part tel quel', e3.r === true && (e3.vus.find((v) => v[0] === 'doc') || [])[1] === '<p>Bon</p>');
  // les FACTURES (billing.js copié, DB et Tax copiés) sur un instantané, avec un faux PrintAgent
  const F = require('../src/moteur/impression-ops').FACTURES;
  const SNAP = {
    elg_invoices: JSON.stringify([{ id: 'f1', invoiceNumber: 'F-2026-0042', orderId: 'o1', userId: 'u1', customerName: 'Léa Tremblay', customerEmail: 'lea@exemple.ca',
      issuedAt: '2026-11-10T15:00:00.000Z', items: [{ name: 'Robe Alizé', quantity: 1, price: 120 }], subtotal: 120, total: 137.97, tps: 6, tvq: 11.97 }]),
    elg_orders: JSON.stringify([{ id: 'o1', orderNumber: 'SZ-1001', userId: 'u1', total: 137.97, items: [{ name: 'Robe Alizé', quantity: 1, price: 120 }], shipping: { province: 'QC', country: 'CA' } }]),
    elg_users: JSON.stringify([{ id: 'u1', firstName: 'Léa', lastName: 'Tremblay', email: 'lea@exemple.ca' }]),
    elg_brand_name: 'SANDRIZA' };
  const facture = async (imprimante, appel) => {
    const vus = [];
    const bac = vm.createContext({ console: { log: () => {}, warn: () => {}, error: () => {} }, Promise, JSON, Date, Math, Object, Array, String, Number, Intl, setTimeout,
      document: { getElementById: () => null }, window: { open: () => null, location: { origin: 'https://admtest.sandriza.com', pathname: '/' } },
      PrintAgent: { printerFor: (k) => (k === 'invoice' ? imprimante : ''), printDoc: async (html, o) => { vus.push(['doc', html, o]); return 'Laser'; }, logPrint: () => {} },
      Toast: { show: (m) => vus.push(['avis', m]) } });
    const r = await vm.runInContext('(async function(){' + IP.corpsFacture(F, SNAP, appel) + '})()', bac);
    return { r, vus };
  };
  const APPF = 'try{await Billing.printInvoice("f1");return {ok:true}}catch(e){return {ok:false,motif:"impression",detail:String((e&&e.message)||e)}}';
  const f1 = await facture('Laser', APPF);
  const fdoc = (f1.vus.find((v) => v[0] === 'doc') || [])[1] || '';
  acte('la facture (code du site) est composée et envoyée à l’imprimante des factures', f1.r && f1.r.ok === true && /F-2026-0042/.test(fdoc) && /Robe Alizé/.test(fdoc));
  const f2 = await facture('', APPF);
  acte('sans imprimante de factures : refusée avec le message du site, aucune fenêtre', f2.r && f2.r.ok === false && /imprimante/i.test(f2.r.detail || '') && !f2.vus.some((v) => v[0] === 'doc'));
  // LA FACTURE AFFICHÉE (facture:lire, fenêtre native) : le même corps que contexte.js factureHtml, et le style embarqué
  {
    const ctxSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'moteur', 'contexte.js'), 'utf8');
    acte('contexte.js : factureHtml est natif (plus « async () => null »)', /factureHtml: async \(idF\)/.test(ctxSrc) && !/factureHtml: async \(\) => null/.test(ctxSrc));
    const lire = (id) => 'var inv=DB.getInvoiceById(' + JSON.stringify(id) + ');if(!inv)return null;var html="";try{html=Billing.renderInvoiceHTML(inv)||""}catch(e){html=""}'
      + 'if(!html)return null;var d=html.indexOf(' + JSON.stringify('<div class="modal-body') + ');if(d>=0)html=html.slice(d);return {html:html}';
    const h1 = await facture('Laser', lire('f1'));
    acte('la facture affichée porte son numéro et ses articles, sans imprimer', h1.r && /F-2026-0042/.test(h1.r.html) && /Robe Alizé/.test(h1.r.html) && !h1.vus.some((v) => v[0] === 'doc'));
    const h2 = await facture('Laser', lire('absente'));
    acte('une facture absente : rien (null)', h2.r === null);
    acte('le style embarqué : les règles .invoice de styles.css et l’accent', /\.invoice/.test(F.CSS) && /--c-accent:/.test(F.CSS) && !/<\/?style/i.test(F.CSS) && F.CSS.length > 500);
  }
  // L'ÉTIQUETTE DE RETOUR : la vraie routine du site, le VRAI jsPDF embarqué (vendor/) — un vrai PDF
  {
    const R = require('../src/moteur/admin-routines');
    const bac = vm.createContext({ console: { log: () => {}, warn: () => {}, error: () => {} }, Promise, JSON, Date, Math, Object, Array, String, Number, Uint8Array, ArrayBuffer,
      TextEncoder, TextDecoder, setTimeout, atob: (x) => Buffer.from(x, 'base64').toString('binary'), btoa: (x) => Buffer.from(x, 'binary').toString('base64'),
      document: { createElement: () => ({}), head: { appendChild: () => {} } }, navigator: { userAgent: 'banc' } });
    bac.window = bac; bac.self = bac; bac.globalThis = bac;
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'site-local', 'vendor', 'jspdf.umd.min.js'), 'utf8'), bac);
    const r = { id: 'r1', returnAuthNumber: 'RA-0007', orderNum: 'SZ-1001', customerName: 'Léa Tremblay', items: [{ name: 'Robe Alizé', size: 'S', color: 'Bleu', quantity: 1 }] };
    const o = { id: 'o1', orderNumber: 'SZ-1001', shipping: { firstName: 'Léa', lastName: 'Tremblay', address: '1 rue Principale', city: 'Montréal', province: 'QC', postalCode: 'H2X 1Y4' } };
    const d = await vm.runInContext('(async function(){' + IP.corpsAvecStockage({ elg_brand_name: 'SANDRIZA' }, 'return await (' + R.RETOUR_PDF + ')('
      + [r, o, 'canada_post', 'fr'].map((v) => JSON.stringify(v)).join(',') + ')') + '})()', bac);
    const pdf = (typeof d === 'string' && d.startsWith('data:application/pdf;base64,')) ? Buffer.from(d.split(',').pop(), 'base64') : Buffer.alloc(0);
    const txt = pdf.toString('latin1');
    acte('l’étiquette de retour : un vrai PDF (jsPDF embarqué, routine du site)', pdf.slice(0, 5).toString() === '%PDF-');
    acte('il porte l’autorisation, la commande, l’article et la personne', ['RA-0007', 'SZ-1001', 'Robe', 'Tremblay'].every((x) => txt.includes(x)));
  }
  const { Magasin } = require('../src/moteur/magasin');
  // ⚠ SÉCURITÉ (revue du 2026-12-01) : l'instantané = une LISTE BLANCHE, et les champs secrets retirés à toute profondeur
  const m = new Magasin();
  m.set('elg_staff_session', '{"token":"x"}'); m.set('elg_nl_cfg', '{"apiKey":"re_secret","fromEmail":"a@b.ca"}');
  m.set('elg_users', JSON.stringify([{ id: 'u1', firstName: 'Léa', password: 'h', securityA1: 'chat', resetToken: 'r', addresses: [{ street: '1 rue', apiKey: 'zz' }] }]));
  m.set('elg_carriers_cfg', JSON.stringify({ 'postes-canada': { enabled: true, apiUsername: 'u', apiPassword: 'p', customerNumber: '123' }, fedex: { clientSecret: 's', apiKey: 'k' } }));
  m.set('elg_orders', '[]'); m.set('elg_fal_key', 'secret');
  const inst = IP.instantane(m, ['elg_users', 'elg_orders', 'elg_staff_session', 'elg_fal_key']);
  acte('l’instantané ne contient QUE les clés demandées (ni session, ni clé nommée secrète)', Object.keys(inst).sort().join(',') === 'elg_orders,elg_users');
  acte('ni la configuration de l’infolettre ni ses clés, puisqu’elles ne sont pas demandées', !('elg_nl_cfg' in inst));
  const u = JSON.parse(inst.elg_users)[0];
  acte('les champs secrets d’un compte sont retirés, à toute profondeur', u.firstName === 'Léa' && !('password' in u) && !('securityA1' in u) && !('resetToken' in u) && !('apiKey' in u.addresses[0]) && u.addresses[0].street === '1 rue');
  const tr = IP.assainirObjet(JSON.parse(m.get('elg_carriers_cfg')));
  acte('la configuration des transporteurs passe SANS ses identifiants', tr['postes-canada'].enabled === true && tr['postes-canada'].customerNumber === '123' && !('apiPassword' in tr['postes-canada']) && !('clientSecret' in tr.fedex) && !('apiKey' in tr.fedex));
  console.log(fautes ? '✗ PAGE D’IMPRESSION : ' + fautes + ' faute(s)' : '✓ PAGE D’IMPRESSION : tous les actes tiennent');
process.exit(fautes ? 1 : 0);
})();
