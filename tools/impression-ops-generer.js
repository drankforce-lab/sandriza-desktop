'use strict';
/* ══ LES PORTES D'IMPRESSION, COPIÉES TELLES QUELLES (étape 8.3) ══
   pont.js imprimantesEtat, imprimantesListe, imprimantesDefinir, etiquettesLisibilite, etiquettesPlanche — et ce qu'elles
   emploient (_cfgLivraison…) — copiées par fermeture dans src/moteur/impression-ops.js, sous forme d'un TEXTE exécuté
   dans la page d'impression native (où vit PrintAgent). _session, _droit, _non y sont fournis par le domaine (la session
   et les droits jugés par le moteur, passés en instantané).
   ⚠ Exclues : imprimantes:choisir (une boîte de choix DESSINÉE dans la page — invisible dans une fenêtre cachée) et
   imprimantes:tester (Admin._paTest).
     node tools/impression-ops-generer.js [chemin du site] */
const fs = require('fs');
const path = require('path');
const { fermeture, corpsModule } = require('./fermeture-defs');
const SITE = process.argv[2] || path.join(__dirname, '..', '..', 'Sandriza');
const P = fs.readFileSync(path.join(SITE, 'assets', 'js', 'pont.js'), 'utf8').replace(/\r\n/g, '\n');
const PORTES = { 'imprimantes:etat': 'imprimantesEtat', 'imprimantes:liste': 'imprimantesListe', 'imprimantes:definir': 'imprimantesDefinir',
  'etiquettes:lisibilite': 'etiquettesLisibilite', 'etiquettes:planche': 'etiquettesPlanche' };
const f = fermeture(corpsModule(P, '(() => {'), Object.values(PORTES), { fichier: 'pont.js', exclure: ['_session', '_droit', '_non', '_ouvrirFenetre'] });
// les droits que ces portes peuvent demander (relevés dans le texte copié) : le domaine les juge d'avance
const droits = [...new Set((f.texte.match(/_droit\('([\w:-]+)'\)/g) || []).map((x) => x.slice(8, -2)))].sort();
/* LES DOCUMENTS D'ADMIN.JS qui ne font qu'IMPRIMER : _printOrderDoc (un document déjà composé par le moteur) et
   printPackingSlip (le bon d'emballage : il LIT une commande et ses produits — fournis en instantané par le domaine, avec
   DB.variantSku de data.js copié). Ni verrou, ni modale, ni changement de statut : ceux-là restent à part. */
const A = fs.readFileSync(path.join(SITE, 'assets', 'js', 'admin.js'), 'utf8').replace(/\r\n/g, '\n');
const D = fs.readFileSync(path.join(SITE, 'assets', 'js', 'data.js'), 'utf8').replace(/\r\n/g, '\n');
const ADMIN = ['_printOrderDoc', 'printPackingSlip', 'printPickingSlip', '_openLabelPrint', '_paTest', '_dernierEchecImpression'];
const fa = fermeture(corpsModule(A, 'const Admin = (() => {'), ADMIN, { fichier: 'admin.js' });
const fd = fermeture(corpsModule(D, 'const DB = (() => {'), ['variantSku'], { fichier: 'data.js' });
const DOCS = { ADMIN, TEXTE: fa.texte, VARIANT_SKU: fd.texte,
  DB: [...new Set((fa.texte.match(/\bDB\.([A-Za-z_$][\w$]*)/g) || []).map((x) => x.slice(3)))].sort(),
  AUTRES: [...new Set(fa.texte.match(/\b(TursoDB|Staff|Admin|Tax|Lang|Newsletter|Billing)\.[A-Za-z_$][\w$]*/g) || [])].sort() };
/* LES FACTURES (billing.js printInvoice, printStatement, renderInvoiceHTML) et ce qu'elles lisent : les fonctions de data.js
   (DB) et de tax.js (Tax) copiées par fermeture. Exécutées avec un localStorage de REMPLACEMENT bâti sur un instantané de
   la mémoire (corpsFacture) : la page d'impression ne voit jamais son propre stockage pour ces données. */
const B = fs.readFileSync(path.join(SITE, 'assets', 'js', 'billing.js'), 'utf8').replace(/\r\n/g, '\n');
const T = fs.readFileSync(path.join(SITE, 'assets', 'js', 'tax.js'), 'utf8').replace(/\r\n/g, '\n');
const BILL = ['printInvoice', 'printStatement', 'renderInvoiceHTML'];
const fb = fermeture(corpsModule(B, 'const Billing = (() => {'), BILL, { fichier: 'billing.js' });
const dbNoms = [...new Set((fb.texte.match(/\bDB\.([A-Za-z_$][\w$]*)/g) || []).map((x) => x.slice(3)))].sort();
const taxNoms = [...new Set((fb.texte.match(/\bTax\.([A-Za-z_$][\w$]*)/g) || []).map((x) => x.slice(4)))].sort();
const fdb = fermeture(corpsModule(D, 'const DB = (() => {'), dbNoms, { fichier: 'data.js' });
const ftx = fermeture(corpsModule(T, 'const Tax = (() => {'), taxNoms, { fichier: 'tax.js' });
const FACTURES = {
  TEXTE: 'var DB=(function(){' + fdb.texte + '\nreturn {' + dbNoms.join(',') + '};})();\n'
    + 'var Tax=(function(){' + ftx.texte + '\nreturn {' + taxNoms.join(',') + '};})();\n'
    + 'var Billing=(function(){' + fb.texte + '\nreturn {' + BILL.join(',') + '};})();\n',
  DB: dbNoms, TAX: taxNoms,
  // ⚠ SÉCURITÉ (revue du 2026-12-01) : la LISTE BLANCHE des clés du stockage que ce code lit (relevées dans son texte) —
  // l'instantané passé à la page d'impression n'en contient pas d'autre.
  CLES: [...new Set(((fb.texte + fdb.texte + ftx.texte).match(/['"`](elg_[a-z0-9_]+)['"`]/g) || []).map((x) => x.slice(1, -1)))].sort(),
  AUTRES: [...new Set((fb.texte + fdb.texte + ftx.texte).match(/\b(TursoDB|Staff|Admin|Lang|Newsletter|PrintAgent|Toast)\.[A-Za-z_$][\w$]*/g) || [])].sort() };
try { new Function(FACTURES.TEXTE); } catch (e) { throw new Error('les factures ne se compilent pas : ' + e.message); }
/* LE STYLE D'UNE FACTURE AFFICHÉE (facture:lire, la fenêtre native de facture) : la routine du site (FACTURE_HTML) lisait
   dans la PAGE les règles de premier niveau dont le sélecteur contient « .invoice », plus l'accent et la police des titres.
   Sans page, elles sont extraites ICI de assets/css/styles.css — les mêmes règles, à la génération. */
const CSS = fs.readFileSync(path.join(SITE, 'assets', 'css', 'styles.css'), 'utf8').replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '');
const reglesInvoice = []; {
  let i = 0, prof = 0, debut = 0;
  for (; i < CSS.length; i++) {
    const c = CSS[i];
    if (c === '{') { if (prof === 0) { /* début d'une règle de premier niveau */ } prof++; }
    else if (c === '}') { prof--; if (prof === 0) { const r = CSS.slice(debut, i + 1).trim(); const sel = r.slice(0, r.indexOf('{')).trim();
      if (sel[0] !== '@' && sel.indexOf('.invoice') >= 0) reglesInvoice.push(r.replace(/\s+/g, ' ')); debut = i + 1; } }
  }
}
const varRoot = (nom, defaut) => { const m = CSS.match(new RegExp(':root\\s*\\{[^}]*' + nom + '\\s*:\\s*([^;]+);')); return m ? m[1].trim() : defaut; };
FACTURES.CSS = reglesInvoice.join(' ') + ' :root{--c-border:#e2e0da;--c-black:#111;--c-accent:' + varRoot('--c-accent', '#b45309')
  + ';--c-text:#1a1a1a;--c-text-muted:#6b7280;--c-error:#b91c1c;--c-success:#15803d;--radius:8px;--radius-lg:12px;--font-heading:'
  + varRoot('--font-heading', 'Georgia, serif') + '}';
/* L'ATELIER PROMO QUI PEINT (promoprint.js : vignettes, aperçus, lecture d'un modèle, logothèque, imprimante, calibration,
   impression par lot) — « UN SEUL MOTEUR DE RENDU : _paint » : copié TEL QUEL, exécuté dans la page d'impression native (un
   vrai canevas, Barcode et PrintAgent y vivent). La logothèque (logolib.js getAll) lue de même. ⚠ Reste hors du mode
   natif : _promoOuvrirEditeur (l'éditeur WEB). */
const PP = fs.readFileSync(path.join(SITE, 'assets', 'js', 'promoprint.js'), 'utf8').replace(/\r\n/g, '\n');
const LL = fs.readFileSync(path.join(SITE, 'assets', 'js', 'logolib.js'), 'utf8').replace(/\r\n/g, '\n');
const PCOEURS = ['_promoDonnees', '_promoApercu', '_promoModeleLire', '_promoApercuModeleCoeur', '_promoLogosCoeur', '_promoImprimanteCoeur',
  '_promoCalibration', '_promoCalibrerCoeur', '_promoImprimerLotCoeur',
  // la PLANCHE AVERY : composée dans la page d'impression (sa couche HTML), rendue en vrai PDF par le moteur
  '_promoPlancheCoeur'];
const fpp = fermeture(corpsModule(PP, 'window.PromoPrint = (function () {'), PCOEURS, { fichier: 'promoprint.js' });
const fll = fermeture(corpsModule(LL, LL.match(/(?:const|window\.)\s*LogoLibrary\s*=\s*\(\s*(?:\(\)\s*=>|function\s*\(\))\s*\{/)[0]), ['getAll'], { fichier: 'logolib.js' });
const PROMO = { COEURS: PCOEURS,
  TEXTE: 'var LogoLibrary=(function(){' + fll.texte + '\nreturn {getAll:getAll};})();\n' + fpp.texte + '\n',
  CLES: [...new Set(((fpp.texte + fll.texte).match(/['"`](elg_[a-z0-9_]+)['"`]/g) || []).map((x) => x.slice(1, -1)))].sort() };
try { new Function(PROMO.TEXTE); } catch (e) { throw new Error('l’atelier promo ne se compile pas : ' + e.message); }
/* L'IMAGE D'UNE ÉPINGLE (newsletter.js _epingleRenduCoeur : un canevas aux formats des réseaux) — copiée telle quelle, peinte
   dans la page d'impression ; la photo du stockage PRÉCHARGÉE par le moteur. */
const NLS = fs.readFileSync(path.join(SITE, 'assets', 'js', 'newsletter.js'), 'utf8').replace(/\r\n/g, '\n');
const fep = fermeture(corpsModule(NLS, 'const Newsletter = (() => {'), ['_epingleRenduCoeur'], { fichier: 'newsletter.js' });
const EPINGLE = { TEXTE: fep.texte, CLES: [...new Set((fep.texte.match(/['"`](elg_[a-z0-9_]+)['"`]/g) || []).map((x) => x.slice(1, -1)))].sort() };
try { new Function(EPINGLE.TEXTE); } catch (e) { throw new Error('l’épingle ne se compile pas : ' + e.message); }
const src = "'use strict';\n/* GÉNÉRÉ par tools/impression-ops-generer.js depuis pont.js, admin.js, billing.js, data.js, tax.js, promoprint.js et logolib.js — NE PAS MODIFIER À LA MAIN. */\n"
  + 'module.exports = {\n  OPS: ' + JSON.stringify(PORTES) + ',\n  DROITS: ' + JSON.stringify(droits) + ',\n  TEXTE: ' + JSON.stringify(f.texte)
  + ',\n  DOCS: ' + JSON.stringify(DOCS) + ',\n  FACTURES: ' + JSON.stringify(FACTURES) + ',\n  PROMO: ' + JSON.stringify(PROMO) + ',\n  EPINGLE: ' + JSON.stringify(EPINGLE) + ',\n};\n';
try { new Function(f.texte); } catch (e) { throw new Error('les portes d’impression ne se compilent pas : ' + e.message); }
try { new Function(fa.texte); new Function(fd.texte); } catch (e) { throw new Error('les documents d’admin.js ne se compilent pas : ' + e.message); }
fs.writeFileSync(path.join(__dirname, '..', 'src', 'moteur', 'impression-ops.js'), src);
console.log('✓ impression-ops.js : ' + f.noms.length + ' définitions, droits ' + droits.join(', ') + ' ; documents : ' + fa.noms.length
  + ' définitions, DB ' + DOCS.DB.join(' ') + ' ; autres ' + DOCS.AUTRES.join(' '));
