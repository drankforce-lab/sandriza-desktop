'use strict';
/* ══ LES ROUTINES D'IMAGE DU STUDIO — réécrites d'après pont.js (_coulFond, _coulVetement, _coulAppliquer,
   _coulMesurable, _couleurFidele, _cadrerVetement) ══
   Comme les autres routines du moteur : une CHAÎNE évaluée dans une page (le canevas n'existe que là). L'image arrive
   DÉJÀ en donnée (le moteur relit une adresse avant) ; une donnée qui n'est pas une image rend { err: 'photo_format' },
   une image qui ne se décode pas { err: 'photo_illisible' } — les mêmes mots que pont.js _imageChargee. Les octets
   doivent être identiques au site. */
const CHARGER = `const charger = (d) => new Promise((ok, ko) => {
    if (!/^data:image\\//i.test(String(d || ''))) return ko(new Error('photo_format'));
    const im = new Image(); im.onload = () => ok(im); im.onerror = () => ko(new Error('photo_illisible')); im.src = d;
  });`;
const MESURE = `const coulFond = (d, w, h) => {
    const R = [], G = [], B = [];
    const prendre = (x, y) => { const i = (y * w + x) * 4; if (d[i + 3] < 200) return; R.push(d[i]); G.push(d[i + 1]); B.push(d[i + 2]); };
    for (let x = 0; x < w; x += 2) { prendre(x, 0); prendre(x, 1); prendre(x, h - 1); prendre(x, h - 2); }
    for (let y = 0; y < h; y += 2) { prendre(0, y); prendre(1, y); prendre(w - 1, y); prendre(w - 2, y); }
    const med = (a) => { if (!a.length) return 255; a.sort((p, q) => p - q); return a[a.length >> 1]; };
    return [med(R), med(G), med(B)];
  };
  const coulVetement = (d, w, h, guide) => {
    const bg = coulFond(d, w, h), px = [];
    for (let i = 0; i < w * h * 4; i += 4) {
      if (d[i + 3] < 200) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      if (Math.abs(r - bg[0]) + Math.abs(g - bg[1]) + Math.abs(b - bg[2]) < 60) continue;
      if (r > 242 && g > 242 && b > 242) continue;
      px.push(r, g, b);
    }
    const n = px.length / 3; if (n < 150) return null;
    const medSel = (c0, rayon) => {
      const R = [], G = [], B = [];
      for (let k = 0; k < px.length; k += 3) {
        if (c0 && Math.hypot(px[k] - c0[0], px[k + 1] - c0[1], px[k + 2] - c0[2]) > rayon) continue;
        R.push(px[k]); G.push(px[k + 1]); B.push(px[k + 2]);
      }
      if (R.length < 60) return null;
      const med = (a) => { a.sort((p, q) => p - q); return a[a.length >> 1]; };
      return { c: [med(R), med(G), med(B)], n: R.length };
    };
    let cur = guide ? { c: guide.slice(), n: 0 } : medSel(null, 0);
    for (const rayon of [90, 70, 55, 55]) { const s2 = medSel(cur.c, rayon); if (!s2) break; cur = s2; }
    return { c: cur.c, part: cur.n / n, fond: bg };
  };
  const coulMesurable = (src, max) => {
    const W = src.naturalWidth || src.width, H = src.naturalHeight || src.height;
    const k = Math.min(1, (max || 320) / Math.max(W, H)), w = Math.max(8, Math.round(W * k)), h = Math.max(8, Math.round(H * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(src, 0, 0, w, h);
    return { d: g.getImageData(0, 0, w, h).data, w, h };
  };`;

/* pont.js _stuCouleur / _coulDePhoto : la couleur du vêtement d'une photo ({ c, part, fond } ou null), guidée ou non. */
const COUL_MESURE = `async (donnee, guide) => {
  ${CHARGER}
  ${MESURE}
  try { const m = coulMesurable(await charger(donnee)); return { v: coulVetement(m.d, m.w, m.h, guide || undefined) }; }
  catch (e) { return { err: String((e && e.message) || e) }; }
}`;

/* pont.js studioHarmoniser (la partie image) : la couleur du vêtement du résultat ramenée sur la référence — gains par
   canal bornés 0,7–1,4, en fondu vers le fond, sur la seule couleur dominante. { nul } : vêtement introuvable. */
const HARMONISER = `async (donnee, refC) => {
  ${CHARGER}
  ${MESURE}
  try {
    const ir = await charger(donnee), mr = coulMesurable(ir, 400), vr = coulVetement(mr.d, mr.w, mr.h, refC);
    if (!vr) return { nul: true };
    const gains = [0, 1, 2].map((k) => Math.max(0.7, Math.min(1.4, refC[k] / Math.max(1, vr.c[k]))));
    const W = ir.naturalWidth, H = ir.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.drawImage(ir, 0, 0);
    const im = g.getImageData(0, 0, W, H), d = im.data, bg = vr.fond, centre = vr.c;
    for (let i = 0; i < W * H * 4; i += 4) {
      if (d[i + 3] < 8) continue;
      const dist = Math.hypot(d[i] - bg[0], d[i + 1] - bg[1], d[i + 2] - bg[2]);
      let t = Math.max(0, Math.min(1, (dist - 20) / 40));
      if (t && centre) t *= Math.max(0, Math.min(1, 1 - (Math.hypot(d[i] - centre[0], d[i + 1] - centre[1], d[i + 2] - centre[2]) - 70) / 60));
      if (!t) continue;
      for (let k = 0; k < 3; k++) d[i + k] = Math.max(0, Math.min(255, Math.round(d[i + k] * (1 + (gains[k] - 1) * t))));
    }
    g.putImageData(im, 0, 0);
    return { image: c.toDataURL('image/png'), gains: gains.map((v) => Math.round(v * 100) / 100), avant: vr.c };
  } catch (e) { return { err: String((e && e.message) || e) }; }
}`;

/* pont.js _couleurFidele : la couleur MÉDIANE de l'original reprise AU MÊME ENDROIT du résultat (Photoroom rend la photo
   à sa place) ; écart < 3 % ou trop peu de vêtement : { nul }. */
const COULEUR_FIDELE = `async (srcOrig, srcOut) => {
  ${CHARGER}
  try {
    const [io, ir] = await Promise.all([charger(srcOrig), charger(srcOut)]);
    const W = ir.naturalWidth, H = ir.naturalHeight; if (!W || !H) return { nul: true };
    const k = Math.min(1, 320 / Math.max(W, H)), w = Math.max(8, Math.round(W * k)), h = Math.max(8, Math.round(H * k));
    const peindre = (img, ww, hh) => { const c = document.createElement('canvas'); c.width = ww; c.height = hh; const g = c.getContext('2d'); g.drawImage(img, 0, 0, ww, hh); return { c, g, d: g.getImageData(0, 0, ww, hh).data }; };
    const so = peindre(io, w, h).d, sr = peindre(ir, w, h).d;
    const coin = (x, y) => { const i = (y * w + x) * 4; return [sr[i], sr[i + 1], sr[i + 2]]; };
    const cs = [coin(1, 1), coin(w - 2, 1), coin(1, h - 2), coin(w - 2, h - 2)], bg = [0, 1, 2].map((c) => (cs[0][c] + cs[1][c] + cs[2][c] + cs[3][c]) / 4);
    const loinDuFond = (d, i) => d[i + 3] > 200 && Math.hypot(d[i] - bg[0], d[i + 1] - bg[1], d[i + 2] - bg[2]) > 45;
    const O = [[], [], []], R = [[], [], []];
    for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) {
      const i = (y * w + x) * 4; if (!loinDuFond(sr, i)) continue;
      if (!loinDuFond(sr, i - 12) || !loinDuFond(sr, i + 12) || !loinDuFond(sr, i - w * 12) || !loinDuFond(sr, i + w * 12)) continue;
      for (let c = 0; c < 3; c++) { O[c].push(so[i + c]); R[c].push(sr[i + c]); }
    }
    if (O[0].length < 200) return { nul: true };
    const med = (a) => { a.sort((p, q) => p - q); return a[Math.floor(a.length / 2)] || 1; };
    const gains = [0, 1, 2].map((c) => Math.max(0.7, Math.min(1.4, med(O[c]) / Math.max(1, med(R[c])))));
    if (gains.every((g) => Math.abs(g - 1) < 0.03)) return { nul: true };
    const plein = peindre(ir, W, H), d = plein.g.getImageData(0, 0, W, H), px = d.data;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 8) continue;
      const dist = Math.hypot(px[i] - bg[0], px[i + 1] - bg[1], px[i + 2] - bg[2]), t = Math.max(0, Math.min(1, (dist - 20) / 40));
      if (!t) continue;
      for (let c = 0; c < 3; c++) px[i + c] = Math.max(0, Math.min(255, Math.round(px[i + c] * (1 + (gains[c] - 1) * t))));
    }
    plein.g.putImageData(d, 0, 0);
    return { image: plein.c.toDataURL('image/png'), gains: gains.map((g) => Math.round(g * 100) / 100) };
  } catch (e) { return { err: String((e && e.message) || e) }; }
}`;

/* pont.js _cadrerVetement : le vêtement ramené au gabarit de la fiche (cadre 3:4, 84 % de la hauteur, 88 % de la largeur
   au plus, centré, sur la couleur des bords). SEULEMENT sur fond uni ; jamais agrandi au-delà de 1,6× ; déjà au gabarit
   (3 %) : { nul }. */
const CADRER = `async (donnee) => {
  ${CHARGER}
  ${MESURE}
  const CADRE = { ratio: 4 / 3, haut: 0.84, large: 0.88, maxEchelle: 1.6 };
  try {
    const im = await charger(donnee);
    const W = im.naturalWidth, H = im.naturalHeight;
    if (!W || !H) return { nul: true };
    const m = coulMesurable(im, 400), d = m.d, w = m.w, h = m.h;
    const bord = [];
    const prendre = (x, y) => { const i = (y * w + x) * 4; bord.push([d[i], d[i + 1], d[i + 2], d[i + 3]]); };
    for (let x = 0; x < w; x++) { prendre(x, 0); prendre(x, 1); prendre(x, h - 1); prendre(x, h - 2); }
    for (let y = 0; y < h; y++) { prendre(0, y); prendre(1, y); prendre(w - 1, y); prendre(w - 2, y); }
    const med = (k) => { const v = bord.map((p) => p[k]).sort((a, b) => a - b); return v[v.length >> 1]; };
    const fond = [med(0), med(1), med(2), med(3)];
    const transp = fond[3] < 30;
    const dist = (r, g, b, a) => transp ? (a > 40 ? 999 : 0) : Math.sqrt((r - fond[0]) ** 2 + (g - fond[1]) ** 2 + (b - fond[2]) ** 2);
    const proches = bord.filter((p) => dist(p[0], p[1], p[2], p[3]) < 18).length;
    if (proches / bord.length < 0.9) return { nul: true };
    const lig = new Array(h).fill(0), col = new Array(w).fill(0);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (dist(d[i], d[i + 1], d[i + 2], d[i + 3]) > 30) { lig[y]++; col[x]++; }
    }
    const premier = (t, n) => t.findIndex((v) => v > n), dernier = (t, n) => { for (let i = t.length - 1; i >= 0; i--) if (t[i] > n) return i; return -1; };
    const y0 = premier(lig, w * 0.015), y1 = dernier(lig, w * 0.015), x0 = premier(col, h * 0.015), x1 = dernier(col, h * 0.015);
    if (y0 < 0 || x0 < 0 || y1 <= y0 || x1 <= x0) return { nul: true };
    const k = W / w;
    const mx = (x1 - x0 + 1) * 0.02, my = (y1 - y0 + 1) * 0.02;
    const bx = Math.max(0, (x0 - mx) * k), by = Math.max(0, (y0 - my) * k);
    const bw = Math.min(W - bx, (x1 - x0 + 1 + 2 * mx) * k), bh = Math.min(H - by, (y1 - y0 + 1 + 2 * my) * k);
    if (bw * bh < W * H * 0.04) return { nul: true };
    const oW = W, oH = Math.round(W * CADRE.ratio);
    const s = Math.min(CADRE.haut * oH / bh, CADRE.large * oW / bw, CADRE.maxEchelle);
    const dw = bw * s, dh = bh * s, dx = (oW - dw) / 2, dy = (oH - dh) / 2;
    if (Math.abs(oH - H) / H < 0.01 && Math.abs(s - 1) < 0.03 && Math.abs(dx - bx) / oW < 0.03 && Math.abs(dy - by) / oH < 0.03) return { nul: true };
    const c = document.createElement('canvas'); c.width = oW; c.height = oH;
    const g = c.getContext('2d');
    if (!transp) { g.fillStyle = 'rgb(' + fond[0] + ',' + fond[1] + ',' + fond[2] + ')'; g.fillRect(0, 0, oW, oH); }
    g.imageSmoothingQuality = 'high';
    g.drawImage(im, bx, by, bw, bh, dx, dy, dw, dh);
    return { image: transp ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.92), echelle: Math.round(s * 100) / 100 };
  } catch (e) { return { err: String((e && e.message) || e) }; }
}`;

/* pont.js _colWebp (Images de la boutique) : WebP 2400 px au plus, qualité 0,88 ; un échec rend l'image telle quelle. */
const COL_WEBP = `(dataUrl) => new Promise((ok) => {
  try {
    const im = new Image();
    im.onload = () => {
      try {
        const k = Math.min(1, 2400 / Math.max(im.naturalWidth, im.naturalHeight));
        const cv = document.createElement('canvas'); cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
        const w = cv.toDataURL('image/webp', 0.88);
        ok(/^data:image\\/webp/.test(w) ? w : dataUrl);
      } catch (e) { ok(dataUrl); }
    };
    im.onerror = () => ok(dataUrl);
    im.src = dataUrl;
  } catch (e) { ok(dataUrl); }
})`;

/* pont.js _tnbPreparer : la photo envoyée à The New Black — JPEG (15 Mo au plus : qualité baissée de 0,1 tant qu'il le
   faut), `cote` px au plus, jamais agrandie, sur fond blanc ; et le format le plus proche de ceux qu'il sait rendre. */
const TNB_PREPARER = `async (donnee, cote) => {
  ${CHARGER}
  try {
    const RATIOS = [['1:1', 1], ['9:16', 9 / 16], ['2:3', 2 / 3], ['3:4', 3 / 4], ['3:2', 3 / 2], ['4:3', 4 / 3]];
    const im = await charger(donnee), W = im.naturalWidth, H = im.naturalHeight;
    const k = Math.min(1, (cote || 4096) / Math.max(W, H)), w = Math.round(W * k), h = Math.round(H * k);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h);
    let q = 0.92, out = c.toDataURL('image/jpeg', q);
    while (out.length * 0.75 > 14 * 1024 * 1024 && q > 0.5) { q -= 0.1; out = c.toDataURL('image/jpeg', q); }
    const r = W / Math.max(1, H); let ratio = '3:4', ecart = 9;
    RATIOS.forEach(([n, v]) => { const d = Math.abs(Math.log(r / v)); if (d < ecart) { ecart = d; ratio = n; } });
    return { image: out, ratio };
  } catch (e) { return { err: String((e && e.message) || e) }; }
}`;

/* pont.js _photoPourPoste : une photo de la fiche pour le recalage au poste — JPEG 0,95, 1600 px au plus, fond blanc. */
const PHOTO_POSTE = `async (donnee) => {
  ${CHARGER}
  try {
    const im = await charger(donnee), W = im.naturalWidth, H = im.naturalHeight, k = Math.min(1, 1600 / Math.max(W, H));
    const c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high';
    g.drawImage(im, 0, 0, c.width, c.height);
    return { image: c.toDataURL('image/jpeg', 0.95) };
  } catch (e) { return { err: String((e && e.message) || e) }; }
}`;

module.exports = { COUL_MESURE, HARMONISER, COULEUR_FIDELE, CADRER, COL_WEBP, TNB_PREPARER, PHOTO_POSTE };
