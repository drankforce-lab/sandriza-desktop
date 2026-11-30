#!/usr/bin/env node
'use strict';
/* ══ LE MOTEUR DE L'ATELIER, TIRÉ DE assets/js/atelier.js (le site) ══
   atelier.js est écrit SANS DOM : c'est la géométrie des patrons (bases, tracé, gradation, export, 3D, croquis, motif) et
   l'écriture des modèles. On le reprend TEL QUEL dans le moteur (src/moteur/atelier-moteur.js), ses dépendances fournies
   par le moteur (stockage, droits, produits, relais d'images), et ses DEUX passages au canevas (le détourage d'un motif,
   le patron depuis une photo) envoyés dans la page d'images — avec le code du site lui-même (silhouette, _num, R).
   ⚠ À RELANCER quand atelier.js change :   node tools/atelier-moteur-generer.js
   Le banc de parité (atelier) dit si le résultat rend encore exactement ce que rend le site. */
const fs = require('fs');
const path = require('path');
const SRC = path.resolve(__dirname, '..', '..', 'Sandriza', 'assets', 'js', 'atelier.js');
const DEST = path.resolve(__dirname, '..', 'src', 'moteur', 'atelier-moteur.js');
const texte = fs.readFileSync(SRC, 'utf8').replace(/\r\n/g, '\n');

const debut = texte.indexOf('window.Atelier = (() => {\n');
const fin = texte.lastIndexOf('})();');
if (debut < 0 || fin < 0) throw new Error('atelier.js : bornes introuvables');
let corps = texte.slice(debut + 'window.Atelier = (() => {\n'.length, fin);

const remplacer = (a, b) => { const n = corps.split(a).length - 1; if (n !== 1) throw new Error('atelier.js a changé (' + n + ' fois) : ' + a.slice(0, 90)); corps = corps.replace(a, () => b); };
const extraire = (a, b) => { const i = corps.indexOf(a), j = corps.indexOf(b, i); if (i < 0 || j < 0) throw new Error('extraire : ' + a.slice(0, 60)); return corps.slice(i, j + b.length); };
const ligne = (motif) => { const m = corps.match(motif); if (!m) throw new Error('ligne : ' + motif); return m[0]; };

// Les helpers du site, repris dans les routines de page.
const SRC_R = ligne(/  const R = \(v\) => [^\n]*\n/), SRC_NUM = ligne(/  const _num = \(v, d\) => [^\n]*\n/);
const SRC_SIL = extraire('  const silhouette = (px, w, h, tolerance) => {', "part: R(n / N) };\n  };");

// ── 1. le détourage d'un motif : la boucle de pixels part dans la page d'images ──
const boucleMotif = extraire('    const w = im.naturalWidth, h = im.naturalHeight, N = w * h;', '    g.putImageData(data, 0, 0);');
remplacer("    if (typeof document === 'undefined' || typeof TursoDB === 'undefined' || !TursoDB.uploadObjectBrut) return { ok: false, motif: 'indisponible' };\n    let d = String(url || '');",
  "    if (typeof TursoDB === 'undefined' || !TursoDB.uploadObjectBrut) return { ok: false, motif: 'indisponible' };\n    let d = String(url || '');");
remplacer("    const im = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = d; });\n    if (!im) return { ok: false, motif: 'photo_illisible' };\n" + boucleMotif + "\n    try { return { ok: true, url: await TursoDB.uploadObjectBrut(cv.toDataURL('image/png'), 'divers'), px: { l: w, h }, part: R(retires / N) }; }",
  "    const rr = await PAGE.motifDetourer(d, tolerance);   // la boucle de pixels, dans la page d'images\n    if (!rr || rr.illisible) return { ok: false, motif: 'photo_illisible' };\n    if (rr.nonUni) return { ok: false, motif: 'fond_non_uni' };\n    const w = rr.w, h = rr.h, N = w * h, retires = rr.retires;\n    try { return { ok: true, url: await TursoDB.uploadObjectBrut(rr.png, 'divers'), px: { l: w, h }, part: R(retires / N) }; }");
const ROUTINE_MOTIF = `async (d, tolerance) => {
${SRC_R}${SRC_NUM}  const im = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = d; });
  if (!im) return { illisible: true };
${boucleMotif.replace("    if (retires < N * 0.02) return { ok: false, motif: 'fond_non_uni' };", '    if (retires < N * 0.02) return { nonUni: true };')}
  return { w, h, retires, png: cv.toDataURL('image/png') };
}`;

// ── 2. le patron depuis une photo : l'image, sa silhouette et son détourage restent dans la page (sous une clé) ──
remplacer(extraire('  const _chargerPhoto = async (src, max) => {', "    return TursoDB.uploadObjectBrut(ph.cv.toDataURL('image/png'), 'divers');\n  };"),
`  const _chargerPhoto = async (src, max) => {
    let d = String(src || '');
    try { if (/^https:/.test(d) && typeof TursoDB !== 'undefined' && TursoDB.fetchObjectDataUrl) d = await TursoDB.fetchObjectDataUrl(d); } catch (e) { return null; }
    if (!/^data:image\\//.test(d)) return null;
    const r = await PAGE.photoCharger(d, max);   // le canevas reste dans la page, sous une clé
    return r ? { cle: r.cle, cv: { width: r.w, height: r.h } } : null;
  };
  /* La photo DÉTOURÉE (le fond de sa dernière silhouette devient transparent), téléversée pour la 3D. */
  const _detourer = async (ph, sil) => TursoDB.uploadObjectBrut(await PAGE.photoDetourer(ph.cle), 'divers');`);
remplacer("    if (typeof document === 'undefined' || typeof TursoDB === 'undefined' || !TursoDB.uploadObjectBrut) return { ok: false, motif: 'indisponible' };\n    const tl = TAILLES",
  "    if (typeof TursoDB === 'undefined' || !TursoDB.uploadObjectBrut) return { ok: false, motif: 'indisponible' };\n    const tl = TAILLES");
remplacer('    const sil = silhouette(face.data.data, face.cv.width, face.cv.height, s.tolerance);', '    const sil = await PAGE.photoSilhouette(face.cle, s.tolerance);');
remplacer("      const f = Math.min(1, 1024 / Math.max(face.cv.width, face.cv.height)), c2 = document.createElement('canvas');\n      c2.width = Math.round(face.cv.width * f); c2.height = Math.round(face.cv.height * f); c2.getContext('2d').drawImage(face.cv, 0, 0, c2.width, c2.height);\n      ia = await _iaVetement(c2.toDataURL('image/jpeg', 0.85));",
  '      ia = await _iaVetement(await PAGE.photoJpeg(face.cle, 1024));');
remplacer('sd = dos && silhouette(dos.data.data, dos.cv.width, dos.cv.height, s.tolerance);', 'sd = dos && await PAGE.photoSilhouette(dos.cle, s.tolerance);');
const ROUTINES_PHOTO = {
  photoCharger: `async (d, max) => {
  const im = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = d; });
  if (!im) return null;
  const f = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
  const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(im.naturalWidth * f)); cv.height = Math.max(1, Math.round(im.naturalHeight * f));
  const g = cv.getContext('2d'); g.drawImage(im, 0, 0, cv.width, cv.height);
  const A = window.__szAtl || (window.__szAtl = { n: 0 }), cle = 'p' + (++A.n);
  A[cle] = { cv, g, data: g.getImageData(0, 0, cv.width, cv.height), fond: null };
  return { cle, w: cv.width, h: cv.height };
}`,
  photoSilhouette: `(cle, tolerance) => {
${SRC_R}${SRC_NUM}${SRC_SIL}
  const ph = (window.__szAtl || {})[cle]; if (!ph) return null;
  const sil = silhouette(ph.data.data, ph.cv.width, ph.cv.height, tolerance);
  if (!sil) return null;
  ph.fond = sil.fond;
  const { fond, ...reste } = sil;
  return reste;
}`,
  photoDetourer: `(cle) => {
  const ph = (window.__szAtl || {})[cle]; if (!ph || !ph.fond) throw new Error('photo perdue');
  const px = ph.data.data, N = ph.cv.width * ph.cv.height;
  for (let i = 0; i < N; i++) if (ph.fond[i]) px[i * 4 + 3] = 0;
  ph.g.putImageData(ph.data, 0, 0);
  return ph.cv.toDataURL('image/png');
}`,
  photoJpeg: `(cle, max) => {
  const ph = (window.__szAtl || {})[cle]; if (!ph) return '';
  const f = Math.min(1, max / Math.max(ph.cv.width, ph.cv.height)), c2 = document.createElement('canvas');
  c2.width = Math.round(ph.cv.width * f); c2.height = Math.round(ph.cv.height * f); c2.getContext('2d').drawImage(ph.cv, 0, 0, c2.width, c2.height);
  return c2.toDataURL('image/jpeg', 0.85);
}`,
};
if (/document\.|new Image\(|getContext|toDataURL/.test(corps)) throw new Error('il reste un passage au canevas dans le corps : ' + (corps.match(/.*(document\.|new Image\(|getContext|toDataURL).*/) || [''])[0].slice(0, 140));

const sortie = `'use strict';
/* ══ LE MOTEUR DE L'ATELIER — GÉNÉRÉ depuis assets/js/atelier.js par tools/atelier-moteur-generer.js : NE PAS MODIFIER ICI ══
   Le corps est celui du site, mot pour mot ; ses dépendances viennent du moteur (env) : TursoDB, Staff, DB, ImageTools,
   localStorage (le magasin), Date et Math (l'heure et le hasard du moteur, figés au banc), fetch, et PAGE (les passages au
   canevas, exécutés dans la page d'images avec le code du site). UNE instance par application (ESSAIS_NIP y dure). */
const ROUTINE_MOTIF = ${JSON.stringify(ROUTINE_MOTIF)};
const ROUTINES_PHOTO = ${JSON.stringify(ROUTINES_PHOTO, null, 2)};

module.exports = function creerAtelier(env) {
  const { TursoDB, Staff, DB, ImageTools, localStorage, Date, Math, fetch, crypto } = env;
  const PAGE = {
    motifDetourer: (d, t) => env.page(ROUTINE_MOTIF, d, t === undefined ? null : t),
    photoCharger: (d, max) => env.page(ROUTINES_PHOTO.photoCharger, d, max),
    photoSilhouette: (cle, t) => env.page(ROUTINES_PHOTO.photoSilhouette, cle, t === undefined ? null : t),
    photoDetourer: (cle) => env.page(ROUTINES_PHOTO.photoDetourer, cle),
    photoJpeg: (cle, max) => env.page(ROUTINES_PHOTO.photoJpeg, cle, max),
  };
${corps}};
module.exports.ROUTINES = Object.assign({ motifDetourer: ROUTINE_MOTIF }, ROUTINES_PHOTO);
`;
fs.writeFileSync(DEST, sortie);
console.log('✓ ' + path.relative(process.cwd(), DEST) + ' (' + Math.round(sortie.length / 1024) + ' Ko)');
