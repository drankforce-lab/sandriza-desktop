'use strict';
/* Banc du MODE NATIF (étape 8.3) — l'application SANS PAGE, de bout en bout, sans navigateur ni Electron :
   la mémoire native (memoire.js, sans coffre : en mémoire vive), le contexte natif (contexte.js, natif), le moteur, et
   un FAUX serveur. On s'y connecte par mot de passe, on lit des données, on vérifie qu'un droit absent est refusé et
   que la fermeture de session ferme tout.
     node tools/banc-natif.js */
const path = require('path');
const os = require('os');
const MOTEUR = require('../src/moteur');
const { MemoireNative } = require('../src/moteur/memoire');

let fautes = 0;
const acte = (nom, ok) => { console.log((ok ? '  ✓ ' : '  ✗ ') + nom); if (!ok) fautes++; };

const BOBBY = { id: 's1', username: 'bobby', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'gerant', active: true,
  mfaEnabled: false, mfaExempt: true, createdAt: '2026-01-01T00:00:00.000Z', passwordChangedAt: new Date().toISOString(), permAdd: [], permRemove: [] };
const VIDE = { type: 'ok', response: { type: 'execute', result: { cols: [], rows: [] } } };
const res = (rows) => ({ type: 'ok', response: { type: 'execute', result: { cols: [], rows } } });
const FETCH_ALL = (() => {
  const r = []; for (let i = 0; i < 7; i++) r.push(VIDE);
  r.push(res([]), res([[{ type: 'text', value: JSON.stringify({ id: 'p1', name: 'Robe Alizé', price: 120, active: true }) }]]), res([]), res([]), res([]), res([]));
  r.push(VIDE, VIDE, VIDE, VIDE, VIDE);
  return { ok: true, elg_scope: 'staff', results: r };
})();

const journal = [];
const exportsFaits = [];
const dessins = [];
const vm = require('vm');
let impressionReussit = true; const imprimes = [];
const impression = { executer: async (corps, profil) => {
  const fen = { __szFile: [], __szProfil: profil, Staff: { getCurrentStaff: () => (profil && profil.staff) || null,
    getPref: (k, d) => { const p = (profil && profil.prefs) || {}; return Object.prototype.hasOwnProperty.call(p, k) ? p[k] : d; },
    // comme le pont de la vraie page : la préférence posée se relit aussitôt, et part en file
    setPref: (k, v) => { if (profil) (profil.prefs = profil.prefs || {})[k] = v; fen.__szFile.push(['pref', k, v]); return true; } } };
  const bac = vm.createContext({ window: fen, console: { log: () => {}, warn: () => {}, error: () => {} }, Promise, JSON, Date, Math, Object, Array, String, Number, Intl, setTimeout,
    // un CANEVAS de remplacement (le banc n'a pas de navigateur) : il retient les images posées, rend une donnée PNG
    document: { body: { appendChild: (el) => { dom[el.id] = el; el.parentNode = { removeChild: () => { delete dom[el.id]; } }; } },
      getElementById: (i) => dom[i] || null,
      querySelector: (q) => { const l = dom['pp-sheet']; if (q !== '#pp-sheet .pp-sheetpage' || !l) return null; const i = String(l.innerHTML).indexOf('<div class="pp-sheetpage"'); return i < 0 ? null : { outerHTML: String(l.innerHTML).slice(i) }; },
      createElement: (t) => (t === 'canvas' ? { width: 0, height: 0, toDataURL: () => 'data:image/png;base64,QkFOQw==',
      getContext: () => new Proxy({ poses: [] }, { get: (o, k) => (k in o ? o[k] : k === 'measureText' ? () => ({ width: 10 }) : k === 'drawImage' ? (im) => { canevasImages.push(im && im.src); } : () => {}), set: (o, k, v) => { o[k] = v; return true; } }) } : { style: {}, appendChild() {}, remove() { delete dom[this.id]; } }) },
    Image: class { set src(v) { this._s = v; this.naturalWidth = this.width = 100; this.naturalHeight = this.height = 100; setTimeout(() => (/^data:/.test(v) ? this.onload && this.onload() : this.onerror && this.onerror()), 0); } get src() { return this._s; } },
    Toast: { show: () => {} }, Lang: { isEN: () => false }, localStorage: { getItem: () => null },
    atob: (x) => Buffer.from(x, 'base64').toString('binary'), btoa: (x) => Buffer.from(x, 'binary').toString('base64'), Uint8Array, Blob, URL,
    PrintAgent: { hasToken: () => true, preflight: async () => ({ ok: true, printer: 'Laser', info: { pdfHelper: true } }),
      printShippingPdf: async (b64) => { if (!impressionReussit) return false; imprimes.push('PDF:' + b64); return true; }, dernierRefusPdf: () => 'imprimante hors ligne',
      printDoc: async (html) => { if (!impressionReussit) throw new Error('imprimante hors ligne'); imprimes.push(html); return 'Laser'; },
      lastJobId: () => 'j1', jobResult: async () => ({ state: impressionReussit ? 'ok' : 'failed' }) } });
  bac.globalThis = bac; dom = {};
  const r = await vm.runInContext('(async function(){' + corps + '})()', bac);
  return { r, file: fen.__szFile };
}, pdf: async (h) => { pdfsVus.push(String(h)); return Buffer.from('%PDF-1.7 banc'); } };
const pdfsVus = [];
const temoins = [];
const canevasImages = [];
let dom = {};
const repondre = (corps) => {
  switch (corps.op) {
    case 'staff_verify_password': return corps.password === 'bon-mdp-banc' ? { ok: true, staffId: 's1', token: 'jeton-natif' } : { ok: false };
    case 'staff_fetch_full': return { ok: true, staff: [BOBBY] };
    case 'fetch_all': return FETCH_ALL;
    default: return { ok: true };
  }
};
const transport = async (url, init) => {
  let corps = {}; try { corps = JSON.parse((init && init.body) || '{}'); } catch (e) {}
  journal.push({ url: String(url), op: corps.op || (/r2-upload/.test(String(url)) ? 'r2:' + (corps.action || 'depot') : undefined), session: corps.session });
  const t = /r2-upload/.test(String(url))
    ? JSON.stringify(corps.action === 'fetch' ? { ok: true, dataUrl: 'data:application/pdf;base64,JVBERi0xLjQK' } : { ok: true, url: 'https://photos.exemple/divers/x.webp' })
    : JSON.stringify(repondre(corps));
  return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => JSON.parse(t), text: async () => t };
};

(async () => {
  const memoire = new MemoireNative({ fichier: path.join(os.tmpdir(), 'sz-banc-natif-jamais-ecrit.bin'), coffre: null });
  const vus = [];
  const C = require('../src/moteur/contexte').creer({
    siteWC: () => null, appUrl: () => 'https://admtest.sandriza.com/', BrowserWindow: null,
    natif: { memoire, transport, impression, images: { compresser: async (d) => d, normaliser: async (d) => d, executer: async (src, d) => { dessins.push(src); return 'data:image/webp;base64,UklGRg=='; } }, ua: 'BancNatif/1.0', fetchExterne: async () => ({ ok: true, json: async () => ({ ip: '203.0.113.7', country_name: 'Canada', country_code: 'CA', city: 'Montréal' }) }), effets: {
      pageLieu: async () => ({ origin: 'https://admtest.sandriza.com', hostname: 'admtest.sandriza.com', href: 'https://admtest.sandriza.com/', ua: 'banc', cle: false, poste: 'BANC' }),
      sessionFermee: () => vus.push('sessionFermee'),
      cookie: (t) => { temoins.push(String(t)); return true; },
      enregistrerExport: async (nom, texte) => { exportsFaits.push([nom, texte]); return { ok: true }; },
    } },
  });
  const op = async (nom, ...args) => { const ctx = await C.ouvrir(); try { return await MOTEUR.executer(nom, args, ctx); } finally { await ctx.fermer(); } };

  acte('sans session : une opération ordinaire est refusée', (await op('repertoire:donnees', '', '', '')).motif === 'session');
  acte('mauvais mot de passe : refusé, aucune session', (await op('connexion:entrer', 'bobby', 'faux', false)).ok === false && !(await C.session()));
  const e = await op('connexion:entrer', 'bobby', 'bon-mdp-banc', false);
  acte('bon mot de passe : il entre', e && e.ok === true && e.suite === 'entre');
  const s = await C.session();
  acte('la session est dans la mémoire de l’application (jeton du serveur)', !!s && s.token === 'jeton-natif' && s.id === 's1');
  acte('le témoin de session (elg_adm) part à la coquille — les relais du serveur l’exigent', temoins.some((t) => t.indexOf('elg_adm=jeton-natif') === 0));
  acte('les données sont chargées dans la mémoire (fetch_all avec le NOUVEAU jeton)', journal.some((j) => j.op === 'fetch_all' && j.session === 'jeton-natif')
    && JSON.parse(memoire.get('elg_products') || '[]').some((p) => p.id === 'p1'));
  acte('un droit du rôle (gérant : fournisseurs) est accordé', await C.droit('suppliers'));
  acte('un droit hors du rôle (sauvegardes) est refusé', !(await C.droit('backups')));
  const rep = await op('repertoire:donnees', '', '', '');
  acte('une opération ordinaire passe, sans page', rep && rep.ok === true && Array.isArray(rep.entrees));
  acte('les requêtes portent la session de l’application', journal.filter((j) => j.op && j.op !== 'staff_verify_password' && j.op !== 'staff_fetch_full').every((j) => j.session === 'jeton-natif'));
  // le profil de la personne (staff.js setPref) : sans page, par l'identité native, jusqu'au serveur
  const avant = journal.length;
  const rp = await op('ui:repli', { nom: 'filtres', replie: true });
  await new Promise((r) => setTimeout(r, 100));
  const prefs = (() => { try { return (JSON.parse(memoire.get('elg_staff_users')).find((u) => u.id === 's1') || {}).adminPrefs || {}; } catch (e) { return {}; } })();
  acte('le profil : la préférence est posée dans la mémoire', rp && rp.ok === true && prefs.repli_filtres === true);
  acte('et portée au serveur avec la session', journal.slice(avant).some((j) => j.op && j.session === 'jeton-natif'));
  // les fonctions du site que la page exécutait pour le moteur (effets-coeur.js) : ici, sans page
  const cx = await C.ouvrir();
  let msg = ''; try { await cx.effets.factureCourriel('zz'); } catch (e) { msg = String(e.message || e); }
  acte('la facture par courriel : le code du site répond (« facture introuvable »), pas une page absente', msg === 'facture introuvable');
  acte('les photos liées : une liste, sans page', Array.isArray(await cx.effets.photosLiees({ id: 'p1' })));
  // (2026-12-28) la liaison photo → fiche, par l'effet RÉEL de l'application (la copie du site avait une liste jamais chargée)
  cx.magasin.set('elg_photo_lib', JSON.stringify([{ id: 'phA', code: 'PH-000001', name: 'IMG_1-studio', lotId: 'l1', src: 'https://photos.exemple/phototheque/a.webp' },
    { id: 'phB', code: 'PH-000002', name: 'IMG_1.jpg', lotId: 'l1', src: 'https://photos.exemple/phototheque/b.webp' }, { id: 'phC', code: 'PH-000003', name: 'IMG_2', lotId: 'l1', src: 'https://photos.exemple/phototheque/c.webp' }]));
  const la = await cx.effets.attacherOrigines('p1', [{ ph: 'https://photos.exemple/phototheque/a.webp', url: 'https://photos.exemple/products/z.webp' }]);
  const ap = JSON.parse(cx.magasin.get('elg_photo_lib'));
  acte('la photo d’une fiche lui est liée, son original aussi, pas une autre', la && la.attachees === 2 && ap[0].linkedId === 'p1' && ap[0].produitUrl === 'https://photos.exemple/products/z.webp' && ap[1].linkedId === 'p1' && !ap[2].linkedId);
  acte('…et la fiche les retrouve', (await cx.effets.photosLiees({ id: 'p1' })).map((x) => x.id).join() === 'phA,phB');
  // les routines du site (admin-routines.js), dans leur bac à sable
  await cx.effets.bcVoeu('cours');
  const v1 = await cx.effets.bcVoeu(), v2 = await cx.effets.bcVoeu();
  acte('une routine : le vœu posé se relit UNE fois (puis vide), comme dans la page', v1 && v1.voeu === 'cours' && v2 && v2.voeu === '');
  acte('une routine de courriel : un billet inconnu est refusé sans planter', (await cx.effets.courrielBillet({ id: 'zz' })) === false);
  await cx.fermer();
  // le BON DE PRÉLÈVEMENT : imprimé dans la (fausse) page d'impression ; s'il l'est, « en préparation » appliqué PAR LE MOTEUR
  const cmds = JSON.parse(memoire.get('elg_orders') || '[]');
  cmds.push({ id: 'o7', orderNumber: 'SZ-1007', userId: 'u1', status: 'confirmed', createdAt: new Date().toISOString(), items: [{ productId: 'p1', name: 'Robe Alizé', size: 'S', color: 'Bleu', quantity: 1, price: 120 }] });
  cmds.push({ id: 'o8', orderNumber: 'SZ-1008', userId: 'u1', status: 'confirmed', createdAt: new Date().toISOString(), items: [{ productId: 'p1', name: 'Robe Alizé', size: 'S', color: 'Bleu', quantity: 1, price: 120 }] });
  memoire.set('elg_orders', JSON.stringify(cmds));
  const cx2 = await C.ouvrir();
  const avantBon = journal.length;
  const rb = await cx2.effets.imprimerDoc('prelevement', 'o7');
  await new Promise((r) => setTimeout(r, 150));
  const o7 = JSON.parse(memoire.get('elg_orders')).find((o) => o.id === 'o7');
  acte('bon de prélèvement : imprimé (le vrai code du site), verdict ok', rb && rb.ok === true && imprimes.some((h) => /SZ-1007/.test(h)));
  acte('puis « en préparation », appliqué par le moteur dans la mémoire', o7 && o7.status === 'preparing');
  acte('et porté au serveur avec la session', journal.slice(avantBon).some((j) => j.op && j.op !== 'fetch_all' && j.session === 'jeton-natif'));
  const lignes = JSON.parse(memoire.get('elg_audit_logs') || '[]');
  acte('et la ligne au journal du personnel (navigateur et poste notés)', lignes.some((l) => /SZ-1007/.test(l.action || '') && l.ua === 'BancNatif/1.0' && l.ip === '203.0.113.7'));
  impressionReussit = false;
  const rb2 = await cx2.effets.imprimerDoc('prelevement', 'o8');
  await new Promise((r) => setTimeout(r, 150));
  const o8 = JSON.parse(memoire.get('elg_orders')).find((o) => o.id === 'o8');
  acte('impression échouée : verdict refusé, et la commande RESTE confirmée', rb2 && rb2.ok === false && o8 && o8.status === 'confirmed');
  impressionReussit = true;
  // L'ÉTIQUETTE D'EXPÉDITION (admin.js _openLabelPrint) : le PDF imprimé, puis le bordereau qui le suit
  const re = await cx2.effets.imprimerEtiquette('o7', 'JVBERi0xLjQK');
  acte('étiquette d’expédition : le PDF part à l’imprimante d’expédition', re && re.ok === true && imprimes.includes('PDF:JVBERi0xLjQK'));
  acte('et son bordereau est imprimé à la suite', re && re.bordereau === true);
  impressionReussit = false;
  const re2 = await cx2.effets.imprimerEtiquette('o7', 'JVBERi0xLjQK');
  acte('étiquette refusée par l’imprimante : le verdict le dit (motif du site)', re2 && re2.ok === false && /hors ligne/.test(re2.detail || ''));
  impressionReussit = true;
  // relire une liste privée : par le serveur, avec la session ; la copie fraîche rendue
  const avantL = journal.length;
  const liste = await cx2.effets.relireListe('giftcards');
  acte('relire une liste privée : demandée au serveur avec la session', journal.slice(avantL).some((j) => j.op && j.session === 'jeton-natif') && (liste === null || typeof liste === 'string'));
  // la fin d'un import (pont.js _importFinaliser, copié) : un import inconnu répond, sans planter
  const fi = await cx2.effets.importFinaliser('imp_inconnu', 'p1', null);
  acte('la fin d’un import : le code du site répond sans page (import inconnu)', !!fi && typeof fi === 'object');
  // LE TÉLÉCHARGEMENT NATIF : un export du site (Blob + lien <a download>) écrit par la coquille dans le dossier des exports
  await cx2.effets.appelPage('Analytics', '_analyticsSegExportCoeur', ['all']);
  await new Promise((r) => setTimeout(r, 100));
  const ex = exportsFaits.find((e) => /^segment-all-/.test(e[0]));
  acte('un export CSV du site part dans le dossier des exports (lien natif, sans page)', !!ex && /Prénom,?.*Courriel|"Prénom","Nom","Courriel"/.test(ex[1]));
  const rj = await cx2.effets.appelPage('Staff', 'journalExportAccesCoeur', []);
  acte('SÉCURITÉ : l’export du journal d’accès reste refusé au gérant (droit « staff »)', rj && rj.ok === false && rj.motif === 'droit' && !exportsFaits.some((e) => /^journaux_/.test(e[0])));
  // LES IMAGES INSÉRÉES d'un HTML : compressées (page d'images), DÉPOSÉES au stockage avec la session, l'adresse remise en place
  const html = '<p>Bonjour</p><img src="data:image/png;base64,iVBORw0KGgo=">';
  const avantI = journal.length;
  const h2 = await cx2.effets.appelPage('TursoDB', 'uploadInlineImages', [html]);
  acte('images insérées : déposées au stockage (avec la session), l’adresse remplace la donnée', typeof h2 === 'string' && h2.includes('https://photos.exemple/divers/x.webp') && !h2.includes('data:image')
    && journal.slice(avantI).some((j) => j.op === 'r2:depot' && j.session === 'jeton-natif'));
  // L'ÉTIQUETTE PRÉCHARGÉE : sans PDF fourni, le moteur va la chercher au stockage (fetchObjectDataUrl) et la page l'imprime
  const cmdsE = JSON.parse(memoire.get('elg_orders')); cmdsE.find((o) => o.id === 'o7').labelR2Url = 'https://photos.exemple/etiquettes/o7.pdf'; memoire.set('elg_orders', JSON.stringify(cmdsE));
  const avantE = imprimes.length;
  const reP = await cx2.effets.imprimerEtiquette('o7', null);
  acte('étiquette préchargée du stockage par le moteur, puis imprimée', reP && reP.ok === true && imprimes.slice(avantE).some((h) => /^PDF:/.test(h)) && journal.some((j) => j.op === 'r2:fetch'));
  // LE REÇU D'UNE DÉPENSE : joint dans le cœur du moteur (celui qu'enregistrer lit), compressé par la page d'images
  const sansDroit = await op('depenses:recu', 'recu.png', 'data:image/png;base64,iVBORw0KGgo=');
  acte('SÉCURITÉ : le reçu est refusé au gérant sans le droit « dépenses »', sansDroit && sansDroit.motif === 'droit');
  const sessAvant = memoire.get('elg_staff_session');
  const sessD = JSON.parse(sessAvant); sessD.permissions = (sessD.permissions || []).concat(['expenses', 'expenses:add']); memoire.set('elg_staff_session', JSON.stringify(sessD));
  const rr = await op('depenses:recu', 'recu.png', 'data:image/png;base64,iVBORw0KGgo=');
  memoire.set('elg_staff_session', sessAvant);
  acte('le reçu d’une dépense : joint sans page, compressé par le dessin du site (page d’images)', rr && rr.ok === true && rr.joint === true && dessins.some((d) => d.includes('MAX = 1000') && d.includes('0.72')));
  // ⚠ la copie du dessin ne doit pas DÉRIVER : le site garde-t-il 1 000 px et WebP 0,72 ?
  // (2026-12-02) le job windows de Construire n'a PAS le dépôt du site à côté : sans lui, la comparaison se tait (elle est faite
  // sur le poste, où le site est voisin) — elle levait ENOENT et faisait échouer toute construction.
  const _expChemin = require('path').join(__dirname, '..', '..', 'Sandriza', 'assets', 'js', 'expenses.js');
  const exp = require('fs').existsSync(_expChemin) ? require('fs').readFileSync(_expChemin, 'utf8') : '';
  if (!exp) console.log('  · le site n’est pas à côté : la copie de la compression du reçu n’est pas comparée ici');
  const blocExp = exp.slice(exp.indexOf('const _compressImage'), exp.indexOf('const _compressImage') + 900);
  acte('la compression du reçu copiée est encore celle du site (1 000 px, WebP 0,72)', !exp.includes('const _compressImage') || (blocExp.includes('const MAX = 1000;') && blocExp.includes("toDataURL('image/webp', 0.72)")));
  // LA CONCILIATION BANCAIRE : le rapport (un vrai PDF, page d'impression sans JavaScript) et l'archive de l'année (le ZIP du site)
  {
    const sAv = memoire.get('elg_staff_session'), uAv = memoire.get('elg_staff_users');
    memoire.set('elg_staff_session', JSON.stringify(Object.assign(JSON.parse(sAv), { role: 'superadmin' })));
    memoire.set('elg_staff_users', JSON.stringify(JSON.parse(uAv).map((u) => Object.assign({}, u, { role: 'superadmin' }))));
    const an = new Date().getFullYear();
    const cr = await op('banque:creer', an, 'Relevé de banc');
    const recId = cr && (cr.id || (cr.rec && cr.rec.id) || (cr.conciliation && cr.conciliation.id));
    const n0 = exportsFaits.length;
    const rp1 = await op('banque:document', an, recId, 'pdf');
    await new Promise((r) => setTimeout(r, 100));
    const pdfFait = exportsFaits.slice(n0).find((x) => /\.pdf$/.test(x[0]));
    acte('le rapport de conciliation : un PDF dans les exports, depuis le HTML du site, sans son script d’impression',
      rp1 && rp1.ok !== false && !!pdfFait && /^data:application\/pdf;base64,/.test(pdfFait[1]) && Buffer.from(pdfFait[1].split(',')[1], 'base64').toString().startsWith('%PDF')
      && pdfsVus.some((h) => h.includes('Relevé de banc') && !/window\.print/.test(h)));
    const n1 = exportsFaits.length;
    await op('banque:document', an, null, 'annee');
    await new Promise((r) => setTimeout(r, 100));
    const zip = exportsFaits.slice(n1).find((x) => /\.zip$/.test(x[0]));
    const zb = zip ? Buffer.from(zip[1].split(',')[1], 'base64') : Buffer.alloc(0);
    acte('l’archive de l’année : le ZIP du site (rapports HTML + LISEZ-MOI) dans les exports',
      zb.readUInt32LE(0) === 0x04034b50 && zb.toString('latin1').includes('README.txt') && zb.toString('latin1').includes('conciliation-' + an));
    if (!recId) console.log('      création : ' + JSON.stringify(cr));
    // L'ATELIER PROMO QUI PEINT : promoprint.js copié, dans la page d'impression ; l'image du stockage PRÉCHARGÉE par le moteur
    memoire.set('elg_promo_designs', JSON.stringify([{ id: 'd1', name: 'Carte de banc', w: 3.5, h: 2, shape: 'rect', elements: [{ id: 'e1', type: 'image', src: 'https://photos.exemple/logo-banc.png', xPct: 0, yPct: 0, wPct: 50, hPct: 50 }] }]));
    const j0 = journal.length;
    const im = await op('promo:imprimante');
    acte('l’atelier promo : l’imprimante lue par le code du site dans la page d’impression', im && im.ok === true && im.prete === true && im.imprimante === 'Laser');
    const ca = await op('promo:calibrer', 'd1', 'scale', 105);
    await new Promise((r) => setTimeout(r, 100));
    const cal = (() => { try { return (JSON.parse(memoire.get('elg_staff_users')).find((u) => u.id === 's1') || {}).adminPrefs.promoCal || {}; } catch (e) { return {}; } })();
    acte('la calibration : rendue par le site, et posée dans le profil par le moteur', ca && ca.ok === true && ca.echelle === 105 && Object.keys(cal).some((k) => /3\.5x2$/.test(k) && cal[k].scale === 105));
    acte('l’image du modèle est PRÉCHARGÉE par le moteur (la page ne joint aucun réseau)', journal.slice(j0).some((j) => j.op === 'r2:fetch'));
    // L'IMAGE D'UNE ÉPINGLE : newsletter.js _epingleRenduCoeur copié, peint dans la page d'impression, la photo préchargée
    const j1 = journal.length;
    const ep = await op('nl:epingleRendu', { reseau: 'pinterest', photo: 'https://photos.exemple/robe-banc.jpg', titre: 'Robe Alizé', texte: 'Nouvelle collection' });
    acte('l’épingle : une image rendue par le code du site, la photo du stockage préchargée et posée',
      ep && ep.ok === true && String(ep.image).startsWith('data:image/png') && ep.photoPosee === true && journal.slice(j1).some((j) => j.op === 'r2:fetch') && canevasImages.some((x) => /^data:/.test(String(x))));
    // LA PLANCHE AVERY : composée par le site dans la page d'impression, devenue un VRAI PDF dans les exports
    const n2 = exportsFaits.length; const p0 = pdfsVus.length;
    const pl = await op('promo:planche', 'd1', '');
    const plf = exportsFaits.slice(n2).find((x) => /^planche-.*.pdf$/.test(x[0]));
    acte('la planche Avery : un PDF dans les exports, les étiquettes du site à leur place (8,5 × 11 po)', pl && pl.ok === true && pl.pdf === true && !!plf
      && pdfsVus.slice(p0).some((h) => h.includes('pp-sheetpage') && h.includes('data:image/png') && h.includes('size:letter')));
    acte('l’éditeur web reste hors du mode natif, dit comme tel', (await op('promo:editeur', 'd1')).motif === 'pas_encore_natif');
    // la session SANS les droits de l'atelier (comme le reçu plus haut) : le moteur juge, la page ne reçoit que son verdict
    const sSans = JSON.parse(sAv); sSans.permissions = (sSans.permissions || []).filter((x) => !/^promotions/.test(x));
    memoire.set('elg_staff_session', JSON.stringify(sSans)); memoire.set('elg_staff_users', uAv);
    const refus = await op('promo:calibrer', 'd1', 'scale', 110);
    memoire.set('elg_staff_session', sAv);
    acte('SÉCURITÉ : sans le droit « promotions », l’atelier refuse', refus && refus.ok === false && refus.motif === 'droit');
  }
  // LES VERROUS DES FENÊTRES (pont.js verrouPrendreOp / verrouRendre copiés ; ctx.verrous du moteur) — NATIF SEULEMENT
  {
    MOTEUR.natif(false);
    acte('hors mode natif, les verrous des fenêtres restent à la page (jamais deux gestionnaires)', !MOTEUR.actif('verrou:prendre') && !MOTEUR.actif('verrou:rendre'));
    MOTEUR.natif(true);
    acte('en mode natif, le moteur les tient', MOTEUR.actif('verrou:prendre') && MOTEUR.actif('verrou:rendre'));
    const j2 = journal.length;
    const vp = await op('verrou:prendre', 'orders', 'o7');
    acte('prendre le verrou d’une commande : obtenu, demandé au serveur', vp && vp.ok === true && vp.obtenu === true && journal.slice(j2).some((j) => j.op === 'lock_acquire'));
    const vr = await op('verrou:rendre', 'orders', 'o7');
    await new Promise((r) => setTimeout(r, 50));
    acte('le rendre : libéré au serveur', vr && vr.ok === true && journal.slice(j2).some((j) => j.op === 'lock_release'));
    acte('SÉCURITÉ : une portée hors de la liste blanche est refusée', (await op('verrou:prendre', 'staff_users', 's1')).motif === 'portee_inconnue');
    acte('rendre sans dire quelle fiche : refusé (jamais deviner)', (await op('verrou:rendre', 'orders', '')).motif === 'portee_requise');
    const sV = memoire.get('elg_staff_session');
    const sVs = JSON.parse(sV); sVs.permissions = (sVs.permissions || []).filter((x) => !/^(orders|shipping|refunds|returns-mgmt):/.test(x));
    memoire.set('elg_staff_session', JSON.stringify(sVs));
    const vd = await op('verrou:prendre', 'orders', 'o8');
    memoire.set('elg_staff_session', sV);
    acte('SÉCURITÉ : sans le droit d’écrire les commandes, pas de verrou', vd && vd.motif === 'droit');
    MOTEUR.natif(false);
  }
  // LE DOCUMENT FISCAL : composé par le site (_printDoc copié), devenu un VRAI PDF dans les exports
  {
    const sI = memoire.get('elg_staff_session');
    const sIs = JSON.parse(sI); sIs.permissions = (sIs.permissions || []).concat(['impot']); memoire.set('elg_staff_session', JSON.stringify(sIs));
    const n3 = exportsFaits.length, p3 = pdfsVus.length;
    const id = await op('impot:document', 'tps-trim', new Date().getFullYear(), 3);
    memoire.set('elg_staff_session', sI);
    const fI = exportsFaits.slice(n3).find((x) => /^impot-remise-tps-tvq-\d{4}-T4\.pdf$/.test(x[0]));
    acte('le document fiscal : un PDF dans les exports, le document du site (remise TPS/TVQ, T4)', id && id.ok === true && id.pdf === true && !!fI
      && pdfsVus.slice(p3).some((h) => h.includes('Remise TPS/TVQ') && h.includes('GST34')));
  }
  // LE CLIQUET : les effets qui demandent ENCORE la page en mode natif — la liste exacte, ni plus ni moins
  // ⚠ (2026-12-01) PLUS AUCUN : tout effet de page a son chemin natif — un effet ajouté sans équivalent fera rougir ce banc
  const RESTENT = [];
  // la coquille RÉELLE : les effets que main.js fournit (effetsNatifs), lus dans le fichier — le contexte en reçoit des doublures
  const mainSrc = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'main.js'), 'utf8');
  const blocCoq = mainSrc.slice(mainSrc.indexOf('const effetsNatifs = () => ({'), mainSrc.indexOf('const ctxMoteur = () =>'));
  const fxCoq = {}; for (const m of blocCoq.matchAll(/(?:^  |, )([a-zA-Z0-9]+):/gm)) fxCoq[m[1]] = function coquille() {};
  const C3 = require('../src/moteur/contexte').creer({ siteWC: () => null, appUrl: () => 'https://admtest.sandriza.com/', BrowserWindow: null, natif: { memoire, transport, impression, effets: fxCoq } });
  const cx3 = await C3.ouvrir();
  const liees = Object.keys(cx3.effets).filter((k) => String(cx3.effets[k]).indexOf('enPage(') >= 0).sort();
  await cx3.fermer();
  acte('aucun effet de la page n’est encore appelé en mode natif' + (RESTENT.length ? ' sauf ' + RESTENT.join(', ') : ''), JSON.stringify(liees) === JSON.stringify(RESTENT));
  if (JSON.stringify(liees) !== JSON.stringify(RESTENT)) console.log('      vus : ' + liees.join(', '));
  await cx2.fermer();
  // ⚠ SÉCURITÉ (revue du 2026-12-01) : un compte DÉSACTIVÉ dont la session est encore en mémoire n'a ni session ni droit
  const usersAvant = memoire.get('elg_staff_users');
  memoire.set('elg_staff_users', JSON.stringify(JSON.parse(usersAvant).map((u) => Object.assign({}, u, { active: false }))));
  acte('SÉCURITÉ : compte désactivé, session en mémoire → aucune session, aucun droit', !(await C.session()) && !(await C.droit('suppliers')) && (await op('repertoire:donnees', '', '', '')).motif === 'session');
  memoire.set('elg_staff_users', usersAvant);
  const f = await op('session:fermer');
  await new Promise((r) => setTimeout(r, 200));
  acte('fermer la session : acceptée, révoquée au serveur', f && f.ok === true && journal.some((j) => j.op === 'session_revoke' && j.session === 'jeton-natif'));
  acte('et plus aucune session, la coquille avisée', !(await C.session()) && vus.includes('sessionFermee'));
  acte('le témoin de session est retiré à la fermeture', temoins.some((t) => /^elg_adm=;.*max-age=0/i.test(t)));
  // la coquille (main.js temoinNatif) : elg_adm SEUL, valeur sûre, Max-Age=0 retire — lue dans le fichier, éprouvée avec un faux pot
  {
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'main.js'), 'utf8');
    const corps = src.slice(src.indexOf('function temoinNatif('), src.indexOf('let _impressionNative = null;'));
    const pot = []; const session = { defaultSession: { cookies: { set: async (c) => { pot.push(['set', c]); }, remove: async (u, n) => { pot.push(['remove', u, n]); } } } };
    const temoinNatif = new Function('session', 'appUrl', corps + '; return temoinNatif;')(session, () => 'https://admtest.sandriza.com/');
    await temoinNatif('elg_adm=abc123; path=/; Secure; SameSite=Lax; Max-Age=43200');
    await temoinNatif('autre=volé; path=/');
    await temoinNatif('elg_adm=<script>; path=/');
    await temoinNatif('elg_adm=; path=/; Max-Age=0');
    acte('la coquille pose elg_adm (HttpOnly, sécurisé, pour la boutique) et le retire', pot.length === 2 && pot[0][0] === 'set' && pot[0][1].name === 'elg_adm'
      && pot[0][1].httpOnly === true && pot[0][1].secure === true && pot[0][1].url === 'https://admtest.sandriza.com' && pot[1][0] === 'remove');
    acte('SÉCURITÉ : aucun autre témoin, aucune valeur douteuse', !pot.some((x) => x[1] && x[1].name && x[1].name !== 'elg_adm') && !pot.some((x) => x[1] && /</.test(String(x[1].value))));
  }
  acte('après la fermeture, une opération ordinaire est refusée', (await op('repertoire:donnees', '', '', '')).motif === 'session');

  console.log(fautes ? '✗ MODE NATIF : ' + fautes + ' faute(s)' : '✓ MODE NATIF : tous les actes tiennent');
  process.exit(fautes ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
