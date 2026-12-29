'use strict';
/* ══ L'IMAGE PRINCIPALE D'UN ENSEMBLE (2026-12-28, son modèle : la personne dans un beau décor à gauche, les pièces de l'ensemble séparées à
   droite ; 2026-12-29 : photo entière, décor prolongé) ══ Envoyées telles quelles à la page d'images : aucun service, aucun coût. */
/* Une pièce SEULE, sans son fond : déjà détourée, ou posée sur un fond clair et uni. Une photo prise dans une pièce ou une rue rend
   { image: '' } : elle est à isoler. */
const PIECE_NETTE = async (src) => {
  try {
    const im = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error('illisible')); i.src = src; });
    const e = Math.min(1, 1500 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(1, Math.round(im.naturalWidth * e)), h = Math.max(1, Math.round(im.naturalHeight * e));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h);
    const I = g.getImageData(0, 0, w, h), d = I.data, N = w * h;
    let vides = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 20) vides++;
    if (vides < N * 0.06) {
      // le bord : une seule couleur claire, presque partout
      const B = []; for (let x = 0; x < w; x += 2) B.push(x, (h - 1) * w + x); for (let y = 0; y < h; y += 2) B.push(y * w, y * w + w - 1);
      const med = [0, 1, 2].map((k) => { const l = B.map((q) => d[q * 4 + k]).sort((a, b) => a - b); return l[l.length >> 1]; });
      const ec = (q) => Math.max(Math.abs(d[q * 4] - med[0]), Math.abs(d[q * 4 + 1] - med[1]), Math.abs(d[q * 4 + 2] - med[2]));
      if (Math.min(...med) < 205 || B.filter((q) => ec(q) <= 12).length < B.length * 0.9) return { image: '' };
      const vu = new Uint8Array(N), P = new Int32Array(N); let n = 0;
      B.forEach((q) => { if (!vu[q] && ec(q) <= 12) { vu[q] = 1; P[n++] = q; } });
      for (let k = 0; k < n; k++) { const q = P[k], x = q % w; for (const r of [x ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) if (r >= 0 && r < N && !vu[r] && ec(r) <= 12) { vu[r] = 1; P[n++] = r; } }
      for (let k = 0; k < n; k++) d[P[k] * 4 + 3] = 0;
      // le contour : adouci là où le fond se mêle encore à l'étoffe
      for (let q = 0; q < N; q++) if (!vu[q]) { const x = q % w; if ((x && vu[q - 1]) || (x < w - 1 && vu[q + 1]) || (q >= w && vu[q - w]) || (q + w < N && vu[q + w])) d[q * 4 + 3] = Math.min(255, 60 + ec(q) * 6); }
      g.putImageData(I, 0, 0);
    }
    let x0 = w, y0 = h, x1 = -1, y1 = -1, n = 0;
    for (let q = 0; q < N; q++) if (d[q * 4 + 3] > 40) { const x = q % w, y = (q - x) / w; n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (n < N * 0.01) return { image: '' };
    const s = document.createElement('canvas'); s.width = x1 - x0 + 1; s.height = y1 - y0 + 1; s.getContext('2d').drawImage(c, x0, y0, s.width, s.height, 0, 0, s.width, s.height);
    return { image: s.toDataURL('image/png'), l: s.width, h: s.height };
  } catch (e) { return { motif: 'photo_illisible' }; }
};
/* portee : la photo portée ; pieces : [{ image (détourée), type }] du haut vers le bas ; o.cx : la photo portée glissée (0 = vers la droite, 1 = vers la gauche).
   Rend le montage 3:4 et la PLANCHE (les pièces seules, sur blanc) que la cabine d'essayage prend comme vêtement. */
const MONTAGE_ENSEMBLE = async (portee, pieces, o) => {
  try {
    const charger = (d) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error('illisible')); i.src = d; });
    const ims = []; for (const p of pieces) ims.push(await charger(p.image));
    const L = 1500, H = 2000, G = 1300;
    const poser = (g, x, y, l, h, ecart, ombre) => {
      // un bas tombe un peu plus étroit qu'un haut avec ses manches
      const lg = ims.map((im, i) => l * (/^(bas|pantalon|jupe)$/.test(pieces[i].type || '') ? 0.8 : (pieces[i].type === 'accessoire' ? 0.6 : 1)));
      const ht = ims.map((im, i) => lg[i] * im.naturalHeight / im.naturalWidth), k = Math.min(1, (h - ecart * (ims.length - 1)) / ht.reduce((a, b) => a + b, 0));
      let yy = y + (h - ht.reduce((a, b) => a + b, 0) * k - ecart * (ims.length - 1)) / 2;
      ims.forEach((im, i) => { const a = lg[i] * k, b = ht[i] * k; g.save(); if (ombre) { g.shadowColor = 'rgba(40,30,20,.42)'; g.shadowBlur = 46; g.shadowOffsetY = 20; } g.drawImage(im, x + (l - a) / 2, yy, a, b); g.restore(); yy += b + ecart; });
    };
    const toile = () => { const c = document.createElement('canvas'); c.width = L; c.height = H; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, L, H); return [c, g]; };
    const [p, pg] = toile(); poser(pg, 150, 90, L - 300, H - 180, 50, false);
    if (!portee) return { planche: p.toDataURL('image/jpeg', 0.93) };
    /* (2026-12-29, sa capture : « manque de professionnel, on perd une partie du mannequin », « plus de vie ») LA PHOTO ENTIÈRE, posée en bas
       à gauche ; son décor se prolonge, flou et lumineux, jusqu'aux bords ; les pièces en grand devant, avec leur ombre. */
    const [c, g] = toile(), im = await charger(portee), iw = im.naturalWidth, ih = im.naturalHeight;
    const e = Math.min(G / iw, 1860 / ih), fl = Math.round(iw * e), fh = Math.round(ih * e), fy = H - fh;
    const fx = Math.round((0.5 - Math.min(1, Math.max(0, o && o.cx != null ? Number(o.cx) : 0.5))) * 2 * (L - G));   // « gauche/droite » : glisse la photo
    const D = fl - 1 + fx, hb = Math.max(2, ih * 0.03), lb = Math.max(2, iw * 0.05);   // bandes prises au bord : jamais la personne
    const etendre = (x) => {
      x.drawImage(im, fx, fy, fl, fh);
      if (fx > 0) { x.save(); x.translate(fx + 1, 0); x.scale(-1, 1); x.drawImage(im, 0, 0, lb, ih, 0, fy, fx + 1, fh); x.restore(); }
      if (D < L) { x.save(); x.translate(L, 0); x.scale(-1, 1); x.drawImage(im, iw - lb, 0, lb, ih, 0, fy, L - D, fh); x.restore(); }
      if (fy > 0) { const t = document.createElement('canvas'); t.width = L; t.height = 8; t.getContext('2d').drawImage(x.canvas, 0, fy, L, Math.max(4, fh * hb / ih), 0, 0, L, 8); x.drawImage(t, 0, 0, L, fy + 1); }
    };
    const [n, ng] = toile(); etendre(ng);
    const [f, fg] = toile(); fg.filter = 'blur(38px)'; fg.drawImage(n, -90, -120, L + 180, H + 240); fg.filter = 'none'; fg.fillStyle = 'rgba(255,250,243,.14)'; fg.fillRect(0, 0, L, H);
    g.drawImage(f, 0, 0);
    // la photo nette se fond dans son prolongement, en haut et à droite seulement
    const [m, mg] = toile(); mg.clearRect(0, 0, L, H); mg.drawImage(im, fx, fy, fl, fh); mg.globalCompositeOperation = 'destination-in';
    const fondre = (x0, y0, x1, y1) => { const d = mg.createLinearGradient(x0, y0, x1, y1); d.addColorStop(0, 'rgba(0,0,0,0)'); d.addColorStop(1, '#000'); mg.fillStyle = d; mg.fillRect(0, 0, L, H); };
    if (fy > 0) fondre(0, fy, 0, fy + 130); if (fx + fl < L) fondre(fx + fl, 0, fx + fl - 90, 0); if (fx > 0) fondre(fx, 0, fx + 60, 0);
    g.drawImage(m, 0, 0);
    // la lumière derrière les pièces ; plus douce quand elles sont claires, pour qu'elles se détachent
    const [u, ug] = toile(); u.width = 24; u.height = 24; let lum = 0, nb = 0;
    ims.forEach((q) => { ug.clearRect(0, 0, 24, 24); ug.drawImage(q, 0, 0, 24, 24); const d = ug.getImageData(0, 0, 24, 24).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { lum += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; nb++; } });
    const clair = nb && lum / nb > 195 ? 0.25 : 0.74;
    g.save(); g.translate(1245, 1000); g.scale(1, 1.75); const h = g.createRadialGradient(0, 0, 0, 0, 0, 420); h.addColorStop(0, 'rgba(255,252,247,' + clair + ')'); h.addColorStop(.45, 'rgba(255,252,247,' + clair * .75 + ')'); h.addColorStop(1, 'rgba(255,252,247,0)');
    g.fillStyle = h; g.fillRect(-1300, -600, 1600, 1200); g.restore();
    poser(g, 985, 150, 490, H - 300, 48, true);
    return { image: c.toDataURL('image/jpeg', 0.93), planche: p.toDataURL('image/jpeg', 0.93), largeur: L, hauteur: H };
  } catch (e) { return { motif: 'photo_illisible' }; }
};
module.exports = { PIECE_NETTE, MONTAGE_ENSEMBLE };
