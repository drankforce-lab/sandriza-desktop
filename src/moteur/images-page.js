'use strict';
/* ══ LE TRAVAIL D'IMAGE DU MOTEUR — exécuté dans une PAGE LOCALE (jamais une adresse web) ══
   Le canevas n'existe que dans un moteur de rendu : ce code tourne dans une page cachée livrée avec l'application
   (contexte.js) et, au banc de parité, dans l'onglet Chrome du banc — les octets produits doivent être IDENTIQUES à ceux
   du site. Chaque fonction est une CHAÎNE évaluée dans la page : elle ne doit rien emprunter au site.

   COMPRESSER — data.js _compressForUpload : une image de plus de 1 400 px est réduite, réencodée en WebP 0,82 (JPEG à
   défaut) ; on garde la plus légère des deux versions. Ce qui n'est pas une image passe tel quel. */
const COMPRESSER = `(dataUrl) => new Promise((resolve) => {
  const mm = /^data:([^;]+);base64,/.exec(dataUrl || '');
  const mime = mm ? mm[1].toLowerCase() : '';
  if (!/^image\\/(jpeg|jpg|png|webp|bmp)$/.test(mime)) { resolve(dataUrl); return; }
  try {
    const img = new Image();
    img.onload = () => {
      let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      if (!w || !h) { resolve(dataUrl); return; }
      const MAX = 1400;
      if (w > MAX || h > MAX) { const r = Math.min(MAX / w, MAX / h); w = Math.round(w * r); h = Math.round(h * r); }
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      let out = c.toDataURL('image/webp', 0.82);
      if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', 0.82);
      resolve(out.length < (dataUrl || '').length ? out : dataUrl);
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  } catch (e) { resolve(dataUrl); }
})`;

/* VERS_JPEG — admin.js _enDataUrl : la photo envoyée à l'IA d'écriture, 1 280 px au plus, sur fond blanc, JPEG 0,86.
   Rend null si l'image ne se lit pas (le moteur en fait « photo_illisible »). */
const VERS_JPEG = `(s) => new Promise((ok) => {
  const im = new Image();
  im.onload = () => {
    const k = Math.min(1, 1280 / Math.max(im.naturalWidth || 1, im.naturalHeight || 1));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round((im.naturalWidth || 1) * k)); c.height = Math.max(1, Math.round((im.naturalHeight || 1) * k));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    ok(c.toDataURL('image/jpeg', 0.86));
  };
  im.onerror = () => ok(null);
  im.src = s;
})`;

/* LE DÉTOURAGE LOCAL DE LA FICHE (imagetools.js removeBg, applyBg ; pont.js produitDetourer, la part transparente).
   Chaque routine RÉSOUT { err } au lieu de rejeter : la page d'images ne rend que des valeurs. */
const RETIRER_FOND = `(base64) => new Promise((resolve) => {
  const W = 1400, H = 1867;
  const img = new Image();
  let fait = false;
  const process = () => {
    if (fait) return; fait = true;
    setTimeout(() => {
    try {
      const MAX = 1000;
      const nw = img.naturalWidth || W, nh = img.naturalHeight || H;
      const scale = Math.min(1, MAX / Math.max(nw, nh));
      const cw = Math.round(nw * scale), ch = Math.round(nh * scale);
      const c = document.createElement('canvas');
      c.width = cw; c.height = ch;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, cw, ch);
      const imgData = ctx.getImageData(0, 0, cw, ch);
      const d = imgData.data, w = cw, h = ch;
      const pts = [];
      for (let x = 0; x < w; x += 6) { pts.push([x,0],[x,h-1]); }
      for (let y = 0; y < h; y += 6) { pts.push([0,y],[w-1,y]); }
      let rS=0, gS=0, bS=0;
      pts.forEach(([x,y]) => { const i=(y*w+x)*4; rS+=d[i]; gS+=d[i+1]; bS+=d[i+2]; });
      const bgR=rS/pts.length, bgG=gS/pts.length, bgB=bS/pts.length;
      const bright=(bgR+bgG+bgB)/3;
      const thr = bright>200 ? 45 : bright>150 ? 35 : 28;
      const thrSq = thr * thr;
      for (let i=0; i<d.length; i+=4) {
        const dr=d[i]-bgR, dg=d[i+1]-bgG, db=d[i+2]-bgB;
        const distSq = dr*dr + dg*dg + db*db;
        if (distSq < thrSq) {
          const dist = Math.sqrt(distSq);
          d[i+3] = Math.min(d[i+3], Math.round((dist/thr)*255*1.8));
        }
      }
      ctx.putImageData(imgData, 0, 0);
      resolve({ image: c.toDataURL('image/png') });
    } catch(e) { resolve({ err: String((e && e.message) || e) }); }
    }, 0);
  };
  img.onload = process;
  img.onerror = () => resolve({ err: 'Image invalide' });
  img.src = base64;
  if (img.complete && img.naturalWidth > 0) process();
})`;
const PART_TRANSPARENTE = `(transparente) => new Promise((res) => {
  const im = new Image();
  im.onload = () => {
    try {
      const c = document.createElement('canvas');
      const cw = Math.min(300, im.naturalWidth), chh = Math.min(300, im.naturalHeight);
      c.width = cw; c.height = chh;
      const cx = c.getContext('2d');
      cx.drawImage(im, 0, 0, cw, chh);
      const d = cx.getImageData(0, 0, cw, chh).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] < 128) n++;
      res(n / (d.length / 4));
    } catch (e) { res(1); }
  };
  im.onerror = () => res(1);
  im.src = transparente;
})`;
// Le décor en image est d'abord rapatrié en blob (une image d'une autre origine teinterait le canevas), gardé par adresse.
const POSER_FOND = `(transparentBase64, bg) => new Promise((resolve) => {
  const W = 1400, H = 1867, Q = 0.92;
  const cache = window.__szFonds || (window.__szFonds = new Map());
  const blobDe = async (url) => {
    if (cache.has(url)) return cache.get(url);
    const resp = await fetch(url);
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const u = URL.createObjectURL(await resp.blob());
    cache.set(url, u);
    return u;
  };
  if (!bg) { resolve({ err: 'Fond invalide' }); return; }
  const garment = new Image();
  let fait = false;
  garment.onload = () => {
    if (fait) return; fait = true;
    const composite = (blobUrlOrNull) => {
      try {
        const c = document.createElement('canvas');
        c.width = garment.naturalWidth || W; c.height = garment.naturalHeight || H;
        const ctx = c.getContext('2d');
        if (blobUrlOrNull) {
          const bgImg = new Image();
          bgImg.onload = () => { ctx.drawImage(bgImg, 0, 0, c.width, c.height); ctx.drawImage(garment, 0, 0); resolve({ image: c.toDataURL('image/webp', Q) }); };
          bgImg.onerror = () => { ctx.fillStyle = bg.fallback || '#EEE'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(garment, 0, 0); resolve({ image: c.toDataURL('image/webp', Q) }); };
          bgImg.src = blobUrlOrNull;
        } else {
          ctx.fillStyle = bg.color || '#FFF'; ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(garment, 0, 0);
          resolve({ image: c.toDataURL('image/webp', Q) });
        }
      } catch (e) { resolve({ err: String((e && e.message) || e) }); }
    };
    if (bg.url) blobDe(bg.url).then((u) => composite(u)).catch(() => composite(null));
    else composite(null);
  };
  garment.onerror = () => resolve({ err: 'Image vêtement invalide' });
  garment.src = transparentBase64;
  if (garment.complete && garment.naturalWidth > 0) garment.onload();
})`;

/* LA ZONE DE TISSU (pont.js produitGrosPlanZone, la partie canevas) : la fonction pure du site (zoneTissu, recopiée
   dans cles.json SRC) sur l'image ramenée à 320 px, puis l'aperçu du carré à 480 px. Rend { motif } en cas d'échec. */
const CLES = require('./cles.json');
const ZONE_TISSU = `(d) => new Promise((ok) => {
  const zoneTissu = ${CLES.SRC.zoneTissu};
  if (!/^data:image\\//i.test(d)) { ok({ motif: 'photo_format' }); return; }
  const im = new Image();
  im.onload = () => {
    const W = im.naturalWidth, H = im.naturalHeight;
    const k = Math.min(1, 320 / Math.max(W, H)), aw = Math.max(1, Math.round(W * k)), ah = Math.max(1, Math.round(H * k));
    const cv = document.createElement('canvas'); cv.width = aw; cv.height = ah;
    const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0, aw, ah);
    const z = zoneTissu(cx.getImageData(0, 0, aw, ah).data, aw, ah);
    if (!z) { ok({ motif: 'zone_introuvable' }); return; }
    const zone = { x: Math.round(z.x / k), y: Math.round(z.y / k), c: Math.round(z.c / k) };
    const ap = document.createElement('canvas'); ap.width = 480; ap.height = 480;
    const a = ap.getContext('2d'); a.imageSmoothingQuality = 'high'; a.drawImage(im, zone.x, zone.y, zone.c, zone.c, 0, 0, 480, 480);
    ok({ zone, source: { l: W, h: H }, apercu: ap.toDataURL('image/jpeg', 0.9), detouree: !!z.alpha });
  };
  im.onerror = () => ok({ motif: 'photo_illisible' });
  im.src = d;
})`;

/* LE GROS PLAN (pont.js produitGrosPlan, les parties canevas). Le recadrage est GARDÉ dans la page (window.__szGp, par
   jeton) : la fin le reprend tel quel, sans repasser par un PNG — à l'octet près comme le site, qui garde son canevas. */
const GP_RECADRER = `(d, zone, jeton, pro) => new Promise((ok) => {
  if (!/^data:image\\//i.test(d)) { ok({ motif: 'photo_format' }); return; }
  const im = new Image();
  im.onload = () => {
    const W = im.naturalWidth, H = im.naturalHeight, z = zone || {};
    const c = Math.round(Math.min(W, H, Math.max(64, parseInt(z.c, 10) || 0)));
    const x = Math.round(Math.max(0, Math.min(W - c, parseInt(z.x, 10) || 0))), y = Math.round(Math.max(0, Math.min(H - c, parseInt(z.y, 10) || 0)));
    const cc = Math.min(c, 600), rec = document.createElement('canvas'); rec.width = cc; rec.height = cc;
    const r = rec.getContext('2d'); r.imageSmoothingQuality = 'high'; r.drawImage(im, x, y, c, c, 0, 0, cc, cc);
    (window.__szGp || (window.__szGp = {}))[jeton] = rec;
    const out = { x, y, c };
    if (pro) {
      const big = document.createElement('canvas'); big.width = 1024; big.height = 1024;
      const bg = big.getContext('2d'); bg.imageSmoothingQuality = 'high'; bg.drawImage(rec, 0, 0, 1024, 1024);
      out.grand = big.toDataURL('image/jpeg', 0.92);
    }
    out.png = rec.toDataURL('image/png');
    ok(out);
  };
  im.onerror = () => ok({ motif: 'photo_illisible' });
  im.src = d;
})`;
const GP_FINIR = `(jeton, image, pro) => new Promise((ok) => {
  ${'const _gpLab = ' + CLES.SRC.gpLab + ';'}
  ${'const _gpRgb = ' + CLES.SRC.gpRgb + ';'}
  ${'const _gpMoyenneLab = ' + CLES.SRC.gpMoyenneLab + ';'}
  ${'const _gpAccorderCouleur = ' + CLES.SRC.gpAccorderCouleur + ';'}
  const rec = (window.__szGp || {})[jeton];
  if (window.__szGp) delete window.__szGp[jeton];
  if (!rec) { ok({ motif: 'fal' }); return; }
  const finir = (source) => {
    const fin = document.createElement('canvas'); fin.width = 900; fin.height = 1200;
    const f = fin.getContext('2d'); f.imageSmoothingQuality = 'high';
    if (pro) {
      { const sw = source.naturalWidth || source.width, sh = source.naturalHeight || source.height, cw = Math.min(sw, sh * 3 / 4);
        f.drawImage(source, (sw - cw) / 2, 0, cw, sh, 0, 0, 900, 1200); }
      const accord = _gpAccorderCouleur(rec, fin);
      ok({ image: fin.toDataURL('image/jpeg', 0.93), accord });
      return;
    }
    { const sw = source.width || source.naturalWidth, sh = source.height || source.naturalHeight, cw = Math.min(sw, sh * 3 / 4);
      f.drawImage(source, (sw - cw) / 2, 0, cw, sh, 0, 0, 900, 1200); }
    ok({ image: fin.toDataURL('image/jpeg', 0.92) });
  };
  if (!image) { finir(rec); return; }
  if (!/^data:image\\//i.test(image)) { ok({ motif: 'fal' }); return; }
  const im = new Image();
  im.onload = () => finir(im);
  im.onerror = () => ok({ motif: 'fal' });
  im.src = image;
})`;

/* LA TEINTE (shop.js _canvasSrcColorize, recopiée dans cles.json SRC) : rend l'image colorisée, ou null. */
const TEINTER = `(src, hex) => new Promise((res) => {
  ${CLES.SRC.hexToHsl}
  ${CLES.SRC.hslToRgb}
  ${CLES.SRC.colorize}
  try { _canvasSrcColorize(src, hex, (u) => res(u || null)); } catch (e) { res(null); }
})`;

/* NORMALISER (imagetools.js normalizeImage) : redressée selon l'EXIF, réduite à 1 400 × 1 867, rehaussée, WebP 0,92.
   Une image illisible revient telle quelle. Les aides sont recopiées du site (cles.json SRC). */
const NORMALISER = `(base64) => new Promise((resolve) => {
  const W = 1400, H = 1867, Q = 0.92;
  const _exifOrientation = ${CLES.SRC.exifOrientation};
  const _redresser = ${CLES.SRC.redresser};
  const _canevasDe = ${CLES.SRC.canevasDe};
  const _resize = ${CLES.SRC.resize};
  const _enhance = ${CLES.SRC.enhance};
  const orient = _exifOrientation(base64);
  const img = new Image();
  let fait = false;
  const draw = () => {
    if (fait) return; fait = true;
    try { resolve(_enhance(_resize(_redresser(_canevasDe(img), orient))).toDataURL('image/webp', Q)); }
    catch (e) { resolve(base64); }
  };
  img.onload = draw;
  img.onerror = () => resolve(base64);
  img.src = base64;
  if (img.complete && img.naturalWidth > 0) draw();
})`;

/* LA VIGNETTE D'UNE PHOTO (photos.js _vignetteDe) : jamais agrandie, WebP 0,72 ; '' si l'image ne se lit pas. */
const VIGNETTE = `(donnee, cote) => new Promise((resolve) => {
  try {
    const img = new Image();
    img.onload = () => {
      try {
        const r = Math.min(cote / img.width, cote / img.height, 1);
        const cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(img.width * r));
        cv.height = Math.max(1, Math.round(img.height * r));
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        resolve(cv.toDataURL('image/webp', 0.72));
      } catch (e) { resolve(''); }
    };
    img.onerror = () => resolve('');
    img.src = donnee;
  } catch (e) { resolve(''); }
})`;

module.exports = { VIGNETTE, COMPRESSER, VERS_JPEG, RETIRER_FOND, PART_TRANSPARENTE, POSER_FOND, ZONE_TISSU, GP_RECADRER, GP_FINIR, TEINTER, NORMALISER };
