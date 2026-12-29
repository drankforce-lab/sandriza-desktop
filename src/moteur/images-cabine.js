'use strict';
/* ══ LES ROUTINES D'IMAGE DE LA CABINE — réécrites d'après pont.js (_cabApercu, _cabDecoder, _cabPng) ══
   Comme les autres routines du moteur : des CHAÎNES évaluées dans la page d'images (le canevas n'existe que là). Une
   image illisible rend { err } avec le mot du site. Le calque d'un angle, gros (RGBA pleine taille), reste DANS la page
   (window.__szCab) le temps de l'opération : seul son identifiant voyage. */
const { CALQUE } = require('./cabine-calque');

const DECODER = `const decoder = (src, w, h) => new Promise((ok, ko) => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = w || im.naturalWidth; c.height = h || im.naturalHeight;
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
      ok(x.getImageData(0, 0, c.width, c.height));
    };
    im.onerror = () => ko(new Error('image illisible'));
    im.src = src;
  });`;

/* pont.js _cabApercu (la partie image) : la base de la mannequin (480 px de haut), puis l'essayage dont le VERT de
   référence (#00B140) est retiré — plus il domine, plus la mannequin d'origine reparaît (bord adouci). JPEG 0,86. */
const CAB_APERCU = `async (baseD, essaiD) => {
  const charger = (d) => new Promise((ok, ko) => {
    if (!/^data:image\\//i.test(String(d || ''))) return ko(new Error('photo_format'));
    const im = new Image(); im.onload = () => ok(im); im.onerror = () => ko(new Error('photo_illisible')); im.src = d;
  });
  try {
    const base = await charger(baseD);
    const ess = await charger(essaiD);
    const H = 480, W = Math.round(H * base.naturalWidth / base.naturalHeight);
    const cb = document.createElement('canvas'); cb.width = W; cb.height = H;
    const gb = cb.getContext('2d'); gb.imageSmoothingQuality = 'high'; gb.drawImage(base, 0, 0, W, H);
    const ce = document.createElement('canvas'); ce.width = W; ce.height = H;
    const ge = ce.getContext('2d'); ge.imageSmoothingQuality = 'high'; ge.drawImage(ess, 0, 0, W, H);
    const db = gb.getImageData(0, 0, W, H), de = ge.getImageData(0, 0, W, H), b = db.data, e = de.data;
    for (let i = 0; i < e.length; i += 4) {
      const vert = e[i + 1] - Math.max(e[i], e[i + 2]);
      const k = vert <= 12 ? 0 : (vert >= 40 ? 1 : (vert - 12) / 28);   // (2026-12-28) le vert OMBRÉ de la tenue de découpe aussi
      for (let c = 0; c < 3; c++) e[i + c] = Math.round(e[i + c] * (1 - k) + b[i + c] * k);
    }
    ge.putImageData(de, 0, 0);
    return { image: ce.toDataURL('image/jpeg', 0.86) };
  } catch (e) { return { err: String((e && e.message) || e) }; }
}`;

/* (2026-12-28, sa capture : « pourquoi on voit du vert ? ça doit être fidèle à notre mannequin ») LA VIGNETTE D'UN ANGLE
   DÉJÀ DÉCOUPÉ : composée comme la page de la boutique (cabine-boutique.js, composer) — la mannequin du site détourée par sa
   silhouette, l'ombre au sol, le calque au liseré rongé de deux pixels. Aucun pixel de l'essayage brut n'y entre. */
const CAB_PORTE = `async (baseD, silD, calqueD, haut, net) => {
  const charger = (d) => new Promise((ok, ko) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ko(new Error('photo_illisible')); im.src = d; });
  try {
    const [base, sil, cal] = [await charger(baseD), silD ? await charger(silD) : null, await charger(calqueD)];
    const H = haut || 720, W = Math.round(H * 848 / 1264);   // 1264 : la photo rangée dans la Photothèque
    const toile = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; return [c, x]; };
    const [c, x] = toile();
    const f = x.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#f3efea'); f.addColorStop(1, '#e2dbd3'); x.fillStyle = f; x.fillRect(0, 0, W, H);
    const g = x.createRadialGradient(W / 2, H * 0.94, 2, W / 2, H * 0.94, W * 0.27);
    g.addColorStop(0, 'rgba(30,22,14,.42)'); g.addColorStop(.55, 'rgba(30,22,14,.16)'); g.addColorStop(1, 'rgba(30,22,14,0)');
    x.save(); x.translate(0, H * 0.94 * 0.85); x.scale(1, 0.15); x.fillStyle = g; x.fillRect(0, 0, W, H * 1.4); x.restore();
    const [m, mx] = toile(); mx.drawImage(base, 0, 0, W, H);
    if (sil) { mx.globalCompositeOperation = 'destination-in'; mx.drawImage(sil, 0, 0, W, H); }
    x.drawImage(m, 0, 0);
    const [v, vx] = toile(); vx.drawImage(cal, 0, 0, W, H); vx.globalCompositeOperation = 'destination-in';
    /* (2026-12-28, sa capture : « les franges ne sont pas encore belles ») ce rognage enlevait le liseré clair des ANCIENNES découpes, et
       mangeait les brins (2 à 4 px). Une découpe nette (v10 et suivantes) n'a plus de liseré : elle est posée telle quelle. */
    if (!net) [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach((d) => vx.drawImage(cal, d[0], d[1], W, H));
    x.drawImage(v, 0, 0);
    return { image: c.toDataURL('image/jpeg', 0.9) };
  } catch (e) { return { err: String((e && e.message) || e) }; }
}`;

/* pont.js cabineCalquer, le calque d'un angle : l'essai à sa taille, la référence et la silhouette à la taille de l'essai,
   puis calque() — gardé dans la page sous `cle`. Rend { part }. */
const CAB_CALQUE = `async (cle, essaiD, refD, silhD) => {
  ${DECODER}
  ${CALQUE}
  try {
    const essai = await decoder(essaiD);
    const ref = await decoder(refD, essai.width, essai.height);
    const silh = await decoder(silhD, essai.width, essai.height);
    const r = calque(essai, ref, silh);
    (window.__szCab || (window.__szCab = {}))[cle] = r;
    return { part: r.part };
  } catch (e) { return { err: String((e && e.message) || e) }; }
}`;

/* Le calque `cle` recoloré sur la photo de cette couleur (calibrer), en PNG. */
const CAB_CALIBRER = `async (cle, photoD) => {
  ${DECODER}
  ${CALQUE}
  try {
    const cal = (window.__szCab || {})[cle];
    if (!cal) return { err: 'calque perdu' };
    const photo = await decoder(photoD);
    const k = calibrer(photo, cal.image);
    const c = document.createElement('canvas'); c.width = k.image.width; c.height = k.image.height;
    c.getContext('2d').putImageData(new ImageData(k.image.data, k.image.width, k.image.height), 0, 0);
    return { image: c.toDataURL('image/png') };
  } catch (e) { return { err: String((e && e.message) || e) }; }
}`;

const CAB_OUBLIER = `(cles) => { try { (cles || []).forEach((k) => { if (window.__szCab) delete window.__szCab[k]; }); } catch (e) {} return true; }`;

module.exports = { CAB_APERCU, CAB_PORTE, CAB_CALQUE, CAB_CALIBRER, CAB_OUBLIER };
