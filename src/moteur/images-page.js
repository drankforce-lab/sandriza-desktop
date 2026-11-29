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

module.exports = { COMPRESSER, VERS_JPEG, RETIRER_FOND, PART_TRANSPARENTE, POSER_FOND, ZONE_TISSU };
