'use strict';
/* ══ LA PAGE D'IMPRESSION NATIVE (étape 8.3 — sans page du site, sans le web) ══
   Le MÊME code que le site pour dessiner et imprimer — barcode.js, etiquette.js, printagent.js, copiés tels quels dans
   src/site-local/ (tools/site-local-generer.js) — exécuté dans une fenêtre CACHÉE de l'application :
     · sa propre partition (« persist:sz-impression ») : son protocole https ne répond QUE ses fichiers, tirés de
       l'application — la page à l'adresse du site, ses trois scripts, et pdf.js à l'adresse du CDN que printagent.js
       demande (vendor/, vérifié contre son empreinte). Toute autre adresse : 404. Aucune requête ne part ;
     · le préchargement de la fenêtre principale (window.sandrizaDesktop : printDocument, listPrinters…) : l'impression
       passe par Electron, comme aujourd'hui dans l'application ;
     · ce que printagent.js demande au reste du site est un PONT : Staff.getPref / getCurrentStaff lisent un instantané
       du profil posé avant chaque appel ; Staff.setPref, TursoDB.configListUpsert (le journal des impressions) et
       Toast.show sont mis en FILE, et la coquille les applique après (profil, serveur, avis) — `executer` rend { r, file }.
   Le code envoyé est celui des effets de contexte.js, inchangé : il ne parle qu'à PrintAgent. */
const fs = require('fs');
const path = require('path');

const LOCAL = path.join(__dirname, '..', 'site-local');
const PDFJS = '/ajax/libs/pdf.js/3.11.174/';
const SCRIPTS = ['barcode.js', 'etiquette.js', 'printagent.js'];

// Le pont de la page : ce que printagent.js attend du reste du site.
const PONT = 'window.__szFile=[];window.__szProfil={prefs:{},staff:null};'
  + 'var _f=function(x){window.__szFile.push(x)};'
  + 'window.Toast={show:function(m,g,d){_f(["avis",String(m||""),g||"",d||null])}};'
  + 'window.Staff={getPref:function(k,d){var p=window.__szProfil.prefs||{};return Object.prototype.hasOwnProperty.call(p,k)?p[k]:d},'
  + 'setPref:function(k,v){(window.__szProfil.prefs=window.__szProfil.prefs||{})[k]=v;_f(["pref",k,v]);return true},'
  + 'getCurrentStaff:function(){return window.__szProfil.staff||null}};'
  + 'window.TursoDB={setLocalOnly:function(k,v){try{localStorage.setItem(k,typeof v==="string"?v:JSON.stringify(v))}catch(e){}return true},'
  + 'configListUpsert:function(k,i,p){_f(["liste",k,i,p||"append"]);return Promise.resolve(true)}};';

/** La page servie : le pont, puis les scripts du site dans l'ordre du site. */
function html() {
  return '<!doctype html><html><head><meta charset="utf-8"><title>impression</title><script>' + PONT + '</script>'
    + SCRIPTS.map((s) => '<script src="/__sz/' + s + '"></script>').join('') + '</head><body></body></html>';
}

/** Ce que le protocole de la partition répond à une adresse (null : 404). Pur — éprouvé par tools/banc-impression-page.js. */
function servir(url, origine) {
  let u; try { u = new URL(url); } catch (e) { return null; }
  if (u.protocol !== 'https:') return null;
  if (u.origin === origine) {
    if (u.pathname === '/__sz-impression') return { type: 'text/html; charset=utf-8', corps: html() };
    const m = u.pathname.match(/^\/__sz\/([\w.-]+\.js)$/);
    if (m && SCRIPTS.includes(m[1])) return { type: 'text/javascript; charset=utf-8', fichier: path.join(LOCAL, m[1]) };
    return null;
  }
  if (u.hostname === 'cdnjs.cloudflare.com' && u.pathname.startsWith(PDFJS)) {
    const f = u.pathname.slice(PDFJS.length);
    if (f === 'pdf.min.js' || f === 'pdf.worker.min.js') return { type: 'text/javascript; charset=utf-8', fichier: path.join(LOCAL, 'vendor', f) };
  }
  // jsPDF 2.5.2, à l'adresse que admin.js _ensureJsPDF demande (vendor/, vérifié contre son empreinte)
  if (u.hostname === 'cdn.jsdelivr.net' && u.pathname === '/npm/jspdf@2.5.2/dist/jspdf.umd.min.js') return { type: 'text/javascript; charset=utf-8', fichier: path.join(LOCAL, 'vendor', 'jspdf.umd.min.js') };
  return null;
}

function creer({ BrowserWindow, session, origine, preload }) {
  let win = null, prete = null, protocole = false;
  /* ⚠ NON PERSISTANTE (revue du 2026-12-01) : le stockage de cette page (journal des impressions, jeton de l'agent) ne
     reste pas en clair sur le disque ; il vit le temps de l'application. */
  const PARTITION = 'sz-impression';
  const ouvrir = () => {
    if (win && !win.isDestroyed()) return prete;
    if (!protocole) {
      session.fromPartition(PARTITION).protocol.handle('https', (req) => {
        const r = servir(req.url, origine());
        if (!r) return new Response('', { status: 404 });
        const corps = r.corps != null ? r.corps : fs.readFileSync(r.fichier);
        return new Response(corps, { headers: { 'content-type': r.type } });
      });
      /* ⚠ SÉCURITÉ (revue du 2026-12-01) : https est servi par le protocole ci-dessus ; TOUT LE RESTE (http, ws, wss, ftp…)
         est ANNULÉ — sans quoi « aucune requête ne part » était faux (printagent.js sait parler à http://127.0.0.1). */
      try { session.fromPartition(PARTITION).webRequest.onBeforeRequest((d, cb) => cb({ cancel: !/^(https:|data:|blob:|devtools:)/i.test(String(d.url || '')) })); } catch (e) {}
      protocole = true;
    }
    win = new BrowserWindow({ show: false, width: 800, height: 600,
      webPreferences: { partition: PARTITION, preload, contextIsolation: true, sandbox: true, backgroundThrottling: false } });
    // ⚠ AUCUNE FENÊTRE ne s'ouvre depuis cette page cachée (la facture sans imprimante choisie ouvrirait sa fenêtre
    // d'impression, sans styles) : refusée, la facture échoue avec le message du site (« choisissez une imprimante… »).
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    prete = win.loadURL(origine() + '/__sz-impression');
    return prete;
  };
  /** Exécute `corps` (le code d'un effet : il parle à PrintAgent) avec l'instantané du profil ; rend { r, file }. */
  async function executer(corps, profil) {
    await ouvrir();
    const js = '(async function(){window.__szProfil=' + JSON.stringify(profil || { prefs: {}, staff: null }) + ';window.__szFile=[];var r=null;'
      + 'try{r=await (async function(){' + corps + '})()}catch(e){r=null}var f=window.__szFile;window.__szFile=[];return {r:r,file:f}})()';
    return win.webContents.executeJavaScript(js, true);
  }
  /** Un HTML (déjà composé par le code du site, valeurs échappées) → un vrai PDF (Buffer). Une fenêtre cachée À PART, JavaScript
      COUPÉ, même partition non persistante (rien d'autre que data: ne part) ; détruite aussitôt. */
  async function pdf(htmlDoc, options) {
    await ouvrir();   // pose le protocole et le filtre de la partition
    const w = new BrowserWindow({ show: false, width: 816, height: 1056,
      webPreferences: { partition: PARTITION, javascript: false, contextIsolation: true, sandbox: true } });
    try {
      w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
      w.webContents.on('will-navigate', (e) => e.preventDefault());
      await w.loadURL('data:text/html;charset=utf-8;base64,' + Buffer.from(String(htmlDoc || ''), 'utf8').toString('base64'));
      return await w.webContents.printToPDF(Object.assign({ pageSize: 'Letter', printBackground: true, preferCSSPageSize: true }, options || {}));
    } finally { try { if (!w.isDestroyed()) w.destroy(); } catch (e) {} }
  }
  const fermer = () => { try { if (win && !win.isDestroyed()) win.destroy(); } catch (e) {} win = null; prete = null; };
  return { executer, pdf, fermer };
}

module.exports = { creer, servir, html, SCRIPTS };

/** Le code d'un DOCUMENT imprimé (admin.js copié : impression-ops.js DOCS) avec la commande et ses produits en INSTANTANÉ —
    DB.getOrderById / getProductById / variantSku, rien d'autre de la mémoire. Pur : éprouvé par tools/banc-impression-page.js. */
function corpsDocument(D, cmd, produits, appel, extra) {
  const NL = String.fromCharCode(10);
  const x = extra || {};
  /* x.droits : les droits jugés par le MOTEUR (Staff.hasPermission) ; x.entrepots : les emplacements (bon de prélèvement).
     Les ÉCRITURES du document (DB.updateOrder : « en préparation » ; Staff.addLog) sont mises en FILE : le moteur les
     applique APRÈS, avec la vraie fonction de data.js — et seulement ce que le document a réellement demandé. */
  return 'var _snap=' + JSON.stringify({ cmd: cmd || null, produits: produits || {}, droits: x.droits || {}, entrepots: x.entrepots || [], transporteurs: x.transporteurs || null, etiquette: x.etiquette || null }) + ';' + NL
    + 'var _file=(typeof window!=="undefined"&&window.__szFile)?window.__szFile:(globalThis.__szFile=globalThis.__szFile||[]);' + NL
    + D.VARIANT_SKU + NL
    + 'var DB={getOrderById:function(i){return _snap.cmd&&_snap.cmd.id===String(i)?_snap.cmd:null},'
    + 'getProductById:function(i){return _snap.produits[String(i)]||null},variantSku:variantSku,'
    + 'getWarehouseById:function(i){return _snap.entrepots.find(function(w){return w&&w.id===i})||null},'
    + 'getOrderArchiveDate:function(){return null},getRefundsByOrder:function(){return []},getCarriersConfig:function(){return _snap.transporteurs||{}},'
    + 'updateOrder:function(i,patch){_file.push(["majCommande",String(i),patch]);if(_snap.cmd&&_snap.cmd.id===String(i))_snap.cmd=Object.assign({},_snap.cmd,patch);return _snap.cmd}};' + NL
    + 'var Staff=Object.assign({},(typeof window!=="undefined"&&window.Staff)||{},{hasPermission:function(s,p){return !!_snap.droits[p]},'
    + 'addLog:function(t,a,e){_file.push(["journal",t,a,e||{}]);return null}});' + NL
    /* l'étiquette d'expédition rangée au serveur : PRÉCHARGÉE par le moteur (x.etiquette) — la page ne demande rien au réseau */
    + 'var TursoDB={fetchObjectDataUrl:function(u){return (_snap.etiquette&&_snap.etiquette.url===u)?Promise.resolve(_snap.etiquette.dataUrl):Promise.reject(new Error("étiquette non préchargée"))}};' + NL
    + D.TEXTE + NL + appel + ';';
}
module.exports.corpsDocument = corpsDocument;

/** Le code des FACTURES (billing.js copié, avec DB de data.js et Tax de tax.js : impression-ops.js FACTURES), exécuté avec
    un localStorage de REMPLACEMENT bâti sur un instantané des clés du site — déclaré dans la portée de la fonction, il
    masque celui de la page : rien n'est écrit dans le stockage de la page d'impression. ⚠ Les clés de SESSION et les
    jetons ne sont jamais passés (instantane : liste blanche, champs secrets retirés). Lang : l'administration est en français. */
function corpsFacture(F, snap, appel) {
  const NL = String.fromCharCode(10);
  return 'var _lsv=' + JSON.stringify(snap || {}) + ';' + NL
    + 'var localStorage={getItem:function(k){return Object.prototype.hasOwnProperty.call(_lsv,k)?_lsv[k]:null},'
    + 'setItem:function(k,v){_lsv[k]=String(v)},removeItem:function(k){delete _lsv[k]},key:function(i){return Object.keys(_lsv)[i]||null},'
    + 'get length(){return Object.keys(_lsv).length}};' + NL
    + 'var Lang={isEN:function(){return false}};' + NL + F.TEXTE + NL + appel + ';';
}
/* ⚠ SÉCURITÉ (revue indépendante du 2026-12-01) : l'instantané passé à la page d'impression est une LISTE BLANCHE — les
   seules clés que le code exécuté lit (relevées dans son texte) — et chaque valeur est ASSAINIE : les champs sensibles
   (mots de passe, jetons, clés d'API, secrets, réponses de sécurité, MFA) sont retirés, à toute profondeur. Une liste
   noire de NOMS DE CLÉS laissait passer elg_carriers_cfg (apiPassword…), elg_nl_cfg (apiKey) et elg_staff_users. */
const CHAMP_SECRET = /pass(word)?|secret|token|jeton|api.?key|apikey|clientsecret|mfa|securitya|resetcode|signature|private/i;
function assainirObjet(v) {
  if (Array.isArray(v)) return v.map(assainirObjet);
  if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) { if (!CHAMP_SECRET.test(k)) o[k] = assainirObjet(v[k]); } return o; }
  return v;
}
function assainir(texte) {
  if (typeof texte !== 'string') return texte;
  const t = texte.trim();
  if (t[0] !== '{' && t[0] !== '[') return texte;
  try { return JSON.stringify(assainirObjet(JSON.parse(t))); } catch (e) { return texte; }
}
const SESSIONS = /^(elg_staff_session|elg_session|elg_staff_pending_token)$/;
// un NOM DE CLÉ du stockage qui désigne un secret (elg_fal_key, elg_twilio_auth_token…) — distinct des champs : beaucoup
// de données ont un champ « key » ordinaire, qu'on ne doit pas retirer
const CLE_SECRETE = /(_key|_keys|_token|_secret|_password|_pass)$/i;
function instantane(memoire, cles) {
  const o = {};
  for (const k of cles || []) { if (SESSIONS.test(k) || CLE_SECRETE.test(k) || CHAMP_SECRET.test(k)) continue; const v = memoire.get(k); if (v != null) o[k] = assainir(v); }
  return o;
}
module.exports.corpsFacture = corpsFacture;
module.exports.instantane = instantane;
module.exports.assainirObjet = assainirObjet;

/** Un code qui lit le stockage du site (la marque…) : le même localStorage de REMPLACEMENT que les factures, sur un
    instantané sans secret, déclaré dans la portée de la fonction. */
function corpsAvecStockage(snap, appel) {
  const NL = String.fromCharCode(10);
  return 'var _lsv=' + JSON.stringify(snap || {}) + ';' + NL
    + 'var localStorage={getItem:function(k){return Object.prototype.hasOwnProperty.call(_lsv,k)?_lsv[k]:null},'
    + 'setItem:function(k,v){_lsv[k]=String(v)},removeItem:function(k){delete _lsv[k]}};' + NL + appel + ';';
}
module.exports.corpsAvecStockage = corpsAvecStockage;
