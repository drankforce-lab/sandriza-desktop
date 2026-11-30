'use strict';
/* ══ LE CODE 128 DU MOTEUR (réécrit d'après assets/js/barcode.js) ══
   Les barres d'un texte, en modules, pour un tracé net (pixels entiers) ; la charge utile compacte d'un SKU (sans
   séparateurs) ; la clé de comparaison au scan (compacte, sans zéros de tête). Le jeu C (deux chiffres par symbole) sert
   aux longues suites de chiffres : un SKU à 6 chiffres tient sur une étiquette de 2 po à 203 dpi. */
const MOTIFS = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112',
];
const DEPART_B = 104, DEPART_C = 105, VERS_B = 100, VERS_C = 99, ARRET = 106;

const encodable = (texte) => {
  const s = String(texte == null ? '' : texte);
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); if (c < 32 || c > 126) return false; }
  return s.length > 0;
};
const suiteChiffres = (s, i) => { let n = 0; while (i + n < s.length && s[i + n] >= '0' && s[i + n] <= '9') n++; return n; };
// Les valeurs des symboles : départ, données (jeu B, ou C par paires de chiffres), contrôle, arrêt.
function valeurs(texte) {
  const s = String(texte);
  const v = [];
  let jeu, i = 0;
  const r0 = suiteChiffres(s, 0);
  if ((r0 === s.length && r0 >= 2 && r0 % 2 === 0) || r0 >= 4) { jeu = 'C'; v.push(DEPART_C); } else { jeu = 'B'; v.push(DEPART_B); }
  while (i < s.length) {
    if (jeu === 'C') {
      const r = suiteChiffres(s, i);
      const pris = r - (r % 2);
      for (let k = 0; k < pris; k += 2) v.push(parseInt(s.substr(i + k, 2), 10));
      i += pris;
      if (i < s.length) { v.push(VERS_B); jeu = 'B'; }
    } else {
      const r = suiteChiffres(s, i);
      if ((i + r === s.length && r >= 4) || r >= 6) { v.push(VERS_C); jeu = 'C'; continue; }
      v.push(s.charCodeAt(i) - 32);
      i++;
    }
  }
  let somme = v[0];
  for (let k = 1; k < v.length; k++) somme += v[k] * k;
  v.push(somme % 103);
  v.push(ARRET);
  return v;
}
/** Les barres en modules : { bars: [{ x, w }], totalModules, quiet, text } — ou null si le texte ne s'encode pas. */
function modules(texte, opts) {
  const brut = String(texte == null ? '' : texte).toUpperCase().trim();
  if (!encodable(brut)) return null;
  const quiet = (opts && opts.quiet != null) ? opts.quiet : 10;
  const bars = [];
  let x = quiet;
  for (const val of valeurs(brut)) {
    const m = MOTIFS[val];
    for (let k = 0; k < m.length; k++) { const w = parseInt(m[k], 10); if (k % 2 === 0) bars.push({ x, w }); x += w; }
  }
  return { bars, totalModules: x + quiet, quiet, text: brut };
}
// La charge utile compacte : « ROB-0001-XS-ROU » → « ROB0001XSROU » (jamais vide).
const chargeUtile = (texte) => { const brut = String(texte == null ? '' : texte).toUpperCase().trim(); return brut.replace(/[^A-Z0-9]/g, '') || brut; };
// La clé de comparaison au scan : compacte, zéros de tête retirés (« HAU-000002-M » = « HAU0002M »).
const cle = (texte) => chargeUtile(texte).replace(/\d+/g, (d) => String(parseInt(d, 10)));

module.exports = { modules, chargeUtile, cle, encodable };
