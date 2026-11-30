#!/usr/bin/env node
'use strict';
/* LES TABLES DE CORRESPONDANCE DU MAGASIN, TIRÉES DU SITE (chantier « application autonome »).
   Le magasin du moteur garde les données sous les MÊMES clés que le miroir du site (elg_products, elg_seq…) : c'est ce qui
   rend la parité vérifiable. Les deux tables qui traduisent une clé de configuration du serveur en clé du miroir
   (_CFG_MAP, _LOGO_RENOMMES de ../Sandriza/assets/js/data.js) sont COPIÉES dans src/moteur/cles.json par ce script.
     node tools/moteur-cles.js            → réécrit cles.json
     node tools/moteur-cles.js --verifier → échoue si cles.json n'est plus identique au site (lancé par le banc de parité) */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DATA = path.resolve(__dirname, '..', '..', 'Sandriza', 'assets', 'js', 'data.js');
const SORTIE = path.resolve(__dirname, '..', 'src', 'moteur', 'cles.json');

function objet(src, nom) {
  const i = src.indexOf('const ' + nom + ' = {');
  if (i < 0) throw new Error(nom + ' introuvable dans data.js');
  let j = src.indexOf('{', i), d = 0, e = j, chaine = null;
  for (; e < src.length; e++) {
    const c = src[e];
    if (chaine) { if (c === '\\') { e++; continue; } if (c === chaine) chaine = null; continue; }
    if (c === "'" || c === '"' || c === '`') { chaine = c; continue; }
    if (c === '/' && src[e + 1] === '*') { e = src.indexOf('*/', e + 2) + 1; continue; }
    if (c === '/' && src[e + 1] === '/') { e = src.indexOf('\n', e); continue; }
    if (c === '{') d++; else if (c === '}') { d--; if (!d) break; }
  }
  return vm.runInNewContext('(' + src.slice(j, e + 1) + ')');
}

// Une déclaration `const NOM = <expression>;` de premier niveau de bloc, évaluée dans un bac à sable (avec ses dépendances).
function expression(src, nom, bac) {
  const i = src.indexOf('const ' + nom + ' = ');
  if (i < 0) throw new Error(nom + ' introuvable');
  let j = i + ('const ' + nom + ' = ').length, d = 0, e = j, chaine = null, rx = false;
  for (; e < src.length; e++) {
    const c = src[e];
    if (chaine) { if (c === '\\') { e++; continue; } if (c === chaine) chaine = null; continue; }
    if (rx) { if (c === '\\') { e++; continue; } if (c === '/') rx = false; continue; }
    if (c === "'" || c === '"' || c === '`') { chaine = c; continue; }
    if (c === '/' && src[e + 1] === '*') { e = src.indexOf('*/', e + 2) + 1; continue; }
    if (c === '/' && src[e + 1] === '/') { e = src.indexOf('\n', e); continue; }
    if (c === '/' && e === j) { rx = true; continue; }
    if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--;
    else if (c === ';' && d === 0) break;
  }
  return vm.runInNewContext('(' + src.slice(j, e) + ')', Object.assign({ Set }, bac || {}));
}
// Une fonction de premier niveau `function NOM(…) { … }`, rendue exécutable (elle doit être PURE : aucune donnée du site).
function fonction(src, nom) {
  const i = src.indexOf('function ' + nom + '(');
  if (i < 0) throw new Error(nom + ' introuvable');
  let j = src.indexOf('{', i), d = 0, e = j, chaine = null;
  for (; e < src.length; e++) {
    const c = src[e];
    if (chaine) { if (c === '\\') { e++; continue; } if (c === chaine) chaine = null; continue; }
    if (c === "'" || c === '"' || c === '`') { chaine = c; continue; }
    if (c === '{') d++; else if (c === '}') { d--; if (!d) break; }
  }
  return vm.runInNewContext('(' + src.slice(i, e + 1) + ')', { Array });
}
const src = fs.readFileSync(DATA, 'utf8');
const PONT = fs.readFileSync(path.resolve(__dirname, '..', '..', 'Sandriza', 'assets', 'js', 'pont.js'), 'utf8');
const SERVER_OWNED = expression(src, '_SERVER_OWNED');
const cles = { CFG_MAP: objet(src, '_CFG_MAP'), LOGO_RENOMMES: objet(src, '_LOGO_RENOMMES'),
  // data.js : les clés que l'écriture locale ne pousse JAMAIS en bloc (le serveur les tient entrée par entrée)
  SANS_BLOC: [...expression(src, '_SANS_BLOC', { _SERVER_OWNED: SERVER_OWNED })].sort(),
  // pont.js : quelles opérations attendent le verdict du serveur sur leurs écritures (SzPont.executer)
  OP_LECTURE: expression(PONT, '_OP_LECTURE').source, OP_EFFET: expression(PONT, '_OP_EFFET').source,
  OP_VERDICT: [...expression(PONT, '_OP_VERDICT')].sort(),
  // data.js : les métadonnées d'inventaire par défaut (_INV_META_DEFAULTS, une fonction qui rend l'objet)
  INV_META_DEFAUTS: expression(src, '_INV_META_DEFAULTS')(),
  // admin.js : les libellés des catégories (journal des modifications)
  CAT_LABELS: objet(fs.readFileSync(path.resolve(__dirname, '..', '..', 'Sandriza', 'assets', 'js', 'admin.js'), 'utf8'), 'CAT_LABELS') };
// shop.js / fibres.js : les tables FIXES de la fiche produit (couleurs, consignes d'entretien et leurs pictogrammes, mots de fibres).
{
  const SHOP = fs.readFileSync(path.resolve(__dirname, '..', '..', 'Sandriza', 'assets', 'js', 'shop.js'), 'utf8');
  const FIBRES = fs.readFileSync(path.resolve(__dirname, '..', '..', 'Sandriza', 'assets', 'js', 'fibres.js'), 'utf8');
  const ico = fonction(SHOP, 'szEntretienIco');
  cles.COLOR_MAP = objet(SHOP, '_COLOR_MAP');
  cles.ENTRETIEN = expression(SHOP, 'SZ_ENTRETIEN').map((c) => ({ cle: c.k, groupe: c.g, fr: c.fr, en: c.en, ico: ico(c) }));
  cles.ENTRETIEN_GROUPES = expression(SHOP, 'SZ_ENTRETIEN_GROUPES').map(([cle, fr, en]) => ({ cle, fr, en }));
  cles.ENTRETIEN_MODELES = expression(SHOP, 'SZ_ENTRETIEN_MODELES').map((m) => ({ cle: m.cle, fr: m.fr, en: m.en, codes: m.codes.slice() }));
  cles.MOTS_FIBRES = expression(FIBRES, 'MOTS_FIBRES').map(([cle, mots]) => ({ cle, mots: mots.slice() }));
}
// admin.js / data.js : l'enregistrement d'une fiche (champs de l'historique, libellés des champs, alphabet des références).
{
  const ADMIN = fs.readFileSync(path.resolve(__dirname, '..', '..', 'Sandriza', 'assets', 'js', 'admin.js'), 'utf8');
  cles.PROD_HIST_FIELDS = expression(ADMIN, '_PROD_HIST_FIELDS');
  cles.PROD_LABELS = objet(ADMIN, '_PROD_LABELS');
  cles.REF_ALPHA = expression(src, '_REF_ALPHA');
  // « Rédiger avec l'IA » : les tons et les anglicismes interdits (avec leur équivalent français)
  cles.TONS_DESC = objet(ADMIN, '_TONS_DESC');
  cles.ANGLICISMES = expression(ADMIN, '_ANGLICISMES');
  // imagetools.js : les décors du détourage (libellé, couleur unie ou image et sa couleur de repli)
  cles.BG_SCENES = objet(fs.readFileSync(path.resolve(__dirname, '..', '..', 'Sandriza', 'assets', 'js', 'imagetools.js'), 'utf8'), 'BG_SCENES');
}
// LE CODE D'IMAGE DU SITE, EN TEXTE (2026-11-29) : la page d'images du moteur l'évalue tel quel. Une déclaration
// `const NOM = <expression>;` recopiée à l'octet près — elle ne peut pas dériver du site sans que le banc le dise.
function source(src, nom) {
  // la déclaration peut être ALIGNÉE (« const setPref    = ») : espaces libres autour du « = »
  const m = new RegExp('const ' + nom.replace(/[$]/g, '\\$') + '\\s*=\\s*').exec(src);
  if (!m) throw new Error(nom + ' introuvable');
  let j = m.index + m[0].length, d = 0, e = j, chaine = null, rx = false, classe = false, prec = '';
  // (2026-11-30) UNE EXPRESSION RÉGULIÈRE PEUT ÊTRE PARTOUT, pas seulement en tête (« .replace(/['’\s]/g, '') ») : elle
  // commence par « / » après un opérateur, une parenthèse, une virgule… ou un mot comme `return`. Sans cela, l'apostrophe
  // d'une classe [...] était prise pour une chaîne et l'extraction filait jusqu'à la fin du fichier.
  const motAvant = (k) => { const mm = /([A-Za-z_$]+)\s*$/.exec(src.slice(Math.max(j, k - 12), k)); return mm ? mm[1] : ''; };
  for (; e < src.length; e++) {
    const c = src[e];
    if (chaine) { if (c === '\\') { e++; continue; } if (c === chaine) { chaine = null; prec = c; } continue; }
    if (rx) { if (c === '\\') { e++; continue; } if (c === '[') classe = true; else if (c === ']') classe = false; else if (c === '/' && !classe) { rx = false; prec = 'x'; } continue; }
    if (c === "'" || c === '"' || c === '`') { chaine = c; continue; }
    if (c === '/' && src[e + 1] === '*') { e = src.indexOf('*/', e + 2) + 1; continue; }
    if (c === '/' && src[e + 1] === '/') { e = src.indexOf('\n', e); continue; }
    if (c === '/' && (prec === '' || '(,=:[!&|?{};+-*%<>~^'.includes(prec) || ['return', 'typeof', 'case', 'in', 'of'].includes(motAvant(e)))) { rx = true; classe = false; continue; }
    if (!/\s/.test(c)) prec = c;
    if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--;
    else if (c === ';' && d === 0) break;
  }
  return src.slice(j, e);
}
// Une déclaration `function NOM(…) { … }` recopiée à l'octet près (commentaires et chaînes sautés).
function sourceFonction(src, nom) {
  const i = src.indexOf('function ' + nom + '(');
  if (i < 0) throw new Error(nom + ' introuvable');
  let e = src.indexOf('{', i), d = 0, chaine = null;
  for (; e < src.length; e++) {
    const c = src[e];
    if (chaine) { if (c === '\\') { e++; continue; } if (c === chaine) chaine = null; continue; }
    if (c === "'" || c === '"' || c === '`') { chaine = c; continue; }
    if (c === '/' && src[e + 1] === '*') { e = src.indexOf('*/', e + 2) + 1; continue; }
    if (c === '/' && src[e + 1] === '/') { e = src.indexOf('\n', e); continue; }
    if (c === '{') d++; else if (c === '}') { d--; if (!d) break; }
  }
  return src.slice(i, e + 1);
}
{
  const IT = fs.readFileSync(path.resolve(__dirname, '..', '..', 'Sandriza', 'assets', 'js', 'imagetools.js'), 'utf8');
  const PONT = fs.readFileSync(path.resolve(__dirname, '..', '..', 'Sandriza', 'assets', 'js', 'pont.js'), 'utf8');
  const SHOP = fs.readFileSync(path.resolve(__dirname, '..', '..', 'Sandriza', 'assets', 'js', 'shop.js'), 'utf8');
  const PAL = fs.readFileSync(path.resolve(__dirname, '..', '..', 'Sandriza', 'assets', 'js', 'paliers.js'), 'utf8');
  const ADM = fs.readFileSync(path.resolve(__dirname, '..', '..', 'Sandriza', 'assets', 'js', 'admin.js'), 'utf8');
  cles.SRC = {
    zoneTissu: source(IT, 'zoneTissu'),
    gpLab: source(PONT, '_gpLab'), gpRgb: source(PONT, '_gpRgb'), gpMoyenneLab: source(PONT, '_gpMoyenneLab'),
    gpAccorderCouleur: source(PONT, '_gpAccorderCouleur'),
    grosPlanConsigne: expression(PONT, 'GROS_PLAN_CONSIGNE'),
    // imagetools.js normalizeImage : redresser (EXIF), réduire, rehausser
    exifOrientation: source(IT, '_exifOrientation'), redresser: source(IT, '_redresser'), canevasDe: source(IT, '_canevasDe'),
    resize: source(IT, '_resize'), enhance: source(IT, '_enhance'),
    // data.js : codes couleur, SKU de variante, seuils de réachat (évalués sur le magasin : site-data.js)
    colorKey: source(src, '_colorKey'), autoColorCode: source(src, 'autoColorCode'), colorCode: source(src, 'colorCode'),
    variantSku: source(src, 'variantSku'), num: source(src, '_num'), lowStockThreshold: source(src, 'lowStockThreshold'),
    validStockKeys: source(src, 'validStockKeys'), lowStockVariants: source(src, 'lowStockVariants'),
    // pont.js : la pagination des listes
    skuCle: source(PONT, '_skuCle'), varianteDuCode: source(PONT, '_varianteDuCode'),
    skuPad6: source(src, 'skuPad6'),
    pageDemandee: source(PONT, '_pageDemandee'), couper: source(PONT, '_couper'), qTient: source(PONT, '_qTient'),
    // paliers.js : l'accès anticipé (réglages bornés, instant d'ouverture à tous)
    palDefaut: source(PAL, 'DEFAUT_PALIERS'), palMax: source(PAL, 'MAX'), palBorner: source(PAL, '_borner'),
    palReglages: source(PAL, 'reglages'), finAnticipeMs: source(PAL, 'finAnticipeMs'), enAccesAnticipe: source(PAL, 'enAccesAnticipe'),
    jourLocal: source(PAL, '_jourLocal'), datePublique: source(PAL, 'datePublique'),
    // admin.js : les registres de l'Inventaire (rabais du comptoir, marchandise endommagée)
    posArr: source(ADM, '_posArr'), posRegistreRabais: source(ADM, '_posRegistreRabais'),
    getReturnRequests: source(ADM, '_getReturnRequests'), getDamagedInventoryRows: source(ADM, '_getDamagedInventoryRows'),
    // pont.js : les rapports imprimables de l'Inventaire (la fonction entière, rejouée par le moteur)
    rapportRabais: source(PONT, 'stockRabaisComptoirRapport'), rapportEndommages: source(PONT, 'stockEndommagesRapport'),
    // admin.js : les cœurs des MÉTADONNÉES D'INVENTAIRE (rejoués par le moteur : invmeta.js) ; data.js : suggestColorCodes
    invMeta: Object.fromEntries(["_imPeut", "_imProds", "_imColNm", "_imSizeUsed", "_imAttrUsed", "_imLabelUsed", "_imColorUsed", "_imCatUsed", "_invMetaDonneesCoeur", "_imEcrire", "_imAvant", "_invMetaSizeAddCoeur", "_invMetaSizeRemoveCoeur", "_invMetaAttrAddCoeur", "_invMetaAttrRemoveCoeur", "_invMetaLabelAddCoeur", "_invMetaLabelRemoveCoeur", "_invMetaColorAddCoeur", "_invMetaColorEditCoeur", "_invMetaColorRemoveCoeur", "_invMetaCodeSaveCoeur", "_invMetaCodesAssignCoeur", "_invMetaColorSearchCoeur", "_invMetaColToggleCoeur", "_invMetaColMoveCoeur", "_invMetaReachatSaveCoeur", "_invMetaCatSaveCoeur", "_invMetaCatDeleteCoeur", "_labelContrast", "_labelSlug", "_invCatName", "_pref", "setPref"].map((n) => [n, source(ADM, n)])),
    suggestColorCodes: source(src, 'suggestColorCodes'), knownColorNames: source(src, 'knownColorNames'), colorCodeConflicts: source(src, 'colorCodeConflicts'), buyMax: source(src, 'buyMax'),
    // transferts.js : le MODULE ENTIER (aucun DOM), rejoué par le moteur (transferts.js du moteur)
    transferts: fs.readFileSync(path.resolve(__dirname, '..', '..', 'Sandriza', 'assets', 'js', 'transferts.js'), 'utf8'),
    // fibres.js (le module entier) et les opérations Fibres du pont, rejoués par le moteur (domaines/fibres.js)
    fibresModule: fs.readFileSync(path.resolve(__dirname, '..', '..', 'Sandriza', 'assets', 'js', 'fibres.js'), 'utf8'),
    fibresPont: Object.fromEntries(["_fibresGarde", "_fibresProduit", "_fibresResume", "fibresDonnees", "fibresProduits", "fibresApercu", "fibresAnalyser", "_fibresAppel", "fibresEcrire", "fibresReserver", "fibresSupprimer", "fibresImprimee", "fibresEtiquetteTemp", "fibresScanner", "fibresPlanche"].map((n) => [n, source(PONT, n)])),
    // shop.js : la teinte d'une photo (fond repéré aux coins, vêtement colorisé en TSL)
    hexToHsl: sourceFonction(SHOP, '_hexToHsl'), hslToRgb: sourceFonction(SHOP, '_hslToRgb'), colorize: sourceFonction(SHOP, '_canvasSrcColorize'),
  };
}
const texte = JSON.stringify(cles, null, 1) + '\n';
if (process.argv.includes('--verifier')) {
  const actuel = fs.existsSync(SORTIE) ? fs.readFileSync(SORTIE, 'utf8') : '';
  if (actuel !== texte) { console.error('✗ src/moteur/cles.json n\'est plus identique au site (data.js, admin.js, pont.js, imagetools.js ou shop.js a changé) : node tools/moteur-cles.js'); process.exit(1); }
  console.log('✓ cles.json identique au site (' + Object.keys(cles.CFG_MAP).length + ' clés de configuration)');
} else {
  fs.writeFileSync(SORTIE, texte);
  console.log('cles.json écrit : ' + Object.keys(cles.CFG_MAP).length + ' clés de configuration, ' + Object.keys(cles.LOGO_RENOMMES).length + ' logos renommés, ' + cles.SANS_BLOC.length + ' clés sans bloc, ' + cles.OP_VERDICT.length + ' opérations à verdict nommées');
}
