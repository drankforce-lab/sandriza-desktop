'use strict';
/* ══ L'IMAGE PRINCIPALE D'UN ENSEMBLE (2026-12-28, son modèle : la personne dans un beau décor à gauche, les pièces de l'ensemble séparées à
   droite ; 2026-12-29 : photo nette à gauche, une carte encadrée par pièce à droite) ══ Envoyées telles quelles à la page d'images : aucun service, aucun coût. */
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
    const L = 1500, H = 2000;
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
    /* (2026-12-29, sa capture : « il me manque des cadres autour, ou une démarcation pour les vêtements ») LA PHOTO, nette et sur toute la hauteur,
       à gauche ; à droite, une colonne claire de la teinte du décor, et chaque pièce dans SA carte. Rien n'est flouté ni prolongé. */
    const [c, g] = toile(), im = await charger(portee), iw = im.naturalWidth, ih = im.naturalHeight, G = 960;
    const e = Math.max(G / iw, H / ih), sl = G / e, sh = H / e, cx = Math.min(1, Math.max(0, o && o.cx != null ? Number(o.cx) : 0.5));
    // la couleur du décor, très éclaircie : la colonne appartient à la même image
    const [u, ug] = toile(); u.width = 24; u.height = 24; ug.drawImage(im, 0, 0, 24, 24); const T = [0, 0, 0], du = ug.getImageData(0, 0, 24, 24).data;
    for (let i = 0; i < du.length; i += 4) for (let k = 0; k < 3; k++) T[k] += du[i + k] / 576;
    const pale = (n) => 'rgb(' + T.map((v, k) => Math.round(v * n + [253, 247, 238][k] * (1 - n))) + ')';
    const fd = g.createLinearGradient(0, 0, 0, H); fd.addColorStop(0, pale(0.1)); fd.addColorStop(1, pale(0.22)); g.fillStyle = fd; g.fillRect(0, 0, L, H);
    g.save(); g.shadowColor = 'rgba(40,30,20,.35)'; g.shadowBlur = 40; g.fillStyle = '#777'; g.fillRect(-60, -60, G + 60, H + 120); g.restore();
    g.drawImage(im, (iw - sl) * cx, (ih - sh) * 0.5, sl, sh, 0, 0, G, H);
    g.fillStyle = '#c9a97e'; g.fillRect(G, 0, 5, H);
    // les cartes : la hauteur suit la forme de chaque pièce, sans qu'une carte écrase l'autre
    const M = 40, X = G + 5 + M, l = L - X - M, ec = 36, n = ims.length, dispo = H - 2 * M - ec * (n - 1);
    const poids = ims.map((q) => Math.min(1.75, Math.max(1.05, q.naturalHeight / q.naturalWidth))), tot = poids.reduce((a, b) => a + b, 0);
    const arrondi = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    let yy = M;
    ims.forEach((q, i) => {
      const h = dispo * poids[i] / tot;
      // une pièce claire se détache sur une carte un peu plus soutenue
      ug.clearRect(0, 0, 24, 24); ug.drawImage(q, 0, 0, 24, 24); const d = ug.getImageData(0, 0, 24, 24).data; let lum = 0, nb = 0; for (let k = 0; k < d.length; k += 4) if (d[k + 3] > 200) { lum += d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11; nb++; }
      const clair = nb && lum / nb > 195, f = g.createLinearGradient(0, yy, 0, yy + h); f.addColorStop(0, clair ? '#e2dacf' : '#ffffff'); f.addColorStop(1, clair ? '#d3c9bb' : '#f4efe8');
      g.save(); g.shadowColor = 'rgba(60,45,30,.26)'; g.shadowBlur = 34; g.shadowOffsetY = 12; arrondi(X, yy, l, h, 26); g.fillStyle = f; g.fill(); g.restore();
      arrondi(X, yy, l, h, 26); g.lineWidth = 4; g.strokeStyle = '#c9a97e'; g.stroke();
      arrondi(X + 12, yy + 12, l - 24, h - 24, 17); g.lineWidth = 1.5; g.strokeStyle = 'rgba(201,169,126,.55)'; g.stroke();
      const k = Math.min((l - 72) / q.naturalWidth, (h - 90) / q.naturalHeight), a = q.naturalWidth * k, b = q.naturalHeight * k;
      g.save(); g.shadowColor = 'rgba(40,30,20,.32)'; g.shadowBlur = 24; g.shadowOffsetY = 14; g.drawImage(q, X + (l - a) / 2, yy + (h - b) / 2, a, b); g.restore();
      yy += h + ec;
    });
    return { image: c.toDataURL('image/jpeg', 0.93), planche: p.toDataURL('image/jpeg', 0.93), largeur: L, hauteur: H };
  } catch (e) { return { motif: 'photo_illisible' }; }
};
module.exports = { PIECE_NETTE, MONTAGE_ENSEMBLE };
