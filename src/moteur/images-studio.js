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


/* pont.js _fantomeParTnb (la finition, au poste, sans appel) : 1. les ÎLOTS (seul le vêtement et les pièces d'au moins 2 %
   de sa taille restent) ; 2. le CONTOUR (opacité floutée puis raffermie en S) ; la couleur des bords reprise de
   l'intérieur ; 3. le CADRAGE serré (marge 3 %, pleine résolution ; agrandi par paliers ×1,5 jusqu'à 2048, ×2 au plus) ;
   4. le FOND : la couleur de l'ambiance, ou rien. Rend { image, largeur, hauteur } ou { err }. */
/* (2026-12-27, sa capture : les franges d'un châle collées en paquets arrondis) LE CONTOUR QUI RESPECTE LES DÉTAILS FINS.
   Le flou raffermi lisse un bord droit, mais bouchait 1 vide sur 5 entre des brins de quelques pixels. Là où il s'écarte
   durablement du détourage (franges, dentelle), c'est le DÉTOURAGE qui reste ; et les restes de fond blanc coincés entre
   les brins partent — jamais sur une pièce elle-même blanche. Pure (aucun canevas) : tools/banc-franges.js l'éprouve.
   px : RVBA du détourage ; bl : son masque flouté (RVBA). Rend { alpha, halo } — halo : couleur à reprendre de l'intérieur. */
function affinerContour(px, W, H, bl, brut) {
  const N = W * H, alpha = new Uint8ClampedArray(N), halo = new Uint8Array(N), ecart = new Float32Array(N), zone = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = Math.max(0, Math.min(1, (bl[i * 4] / 255 - 0.3) / 0.4));
    alpha[i] = Math.round(255 * t * t * (3 - 2 * t)); ecart[i] = Math.abs(alpha[i] - px[i * 4 + 3]) / 255;
  }
  // la moyenne de l'écart autour de chaque point (deux passes glissantes)
  const R = Math.max(6, Math.round(Math.max(W, H) / 70)), n = 2 * R + 1, tmp = new Float32Array(N);
  for (let y = 0; y < H; y++) { let s = 0; for (let x = -R; x < W; x++) { if (x + R < W) s += ecart[y * W + x + R]; if (x - R - 1 >= 0) s -= ecart[y * W + x - R - 1]; if (x >= 0) tmp[y * W + x] = s / n; } }
  for (let x = 0; x < W; x++) { let s = 0; for (let y = -R; y < H; y++) { if (y + R < H) s += tmp[(y + R) * W + x]; if (y - R - 1 >= 0) s -= tmp[(y - R - 1) * W + x]; if (y >= 0) zone[y * W + x] = Math.max(0, Math.min(1, (s / n - 0.035) / 0.035)); } }
  for (let i = 0; i < N; i++) if (zone[i] > 0) alpha[i] = Math.round(alpha[i] + (px[i * 4 + 3] - alpha[i]) * zone[i]);
  const blanc = (i) => { const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2], mi = Math.min(r, g, b); return mi >= 215 && Math.max(r, g, b) - mi <= 22; };
  let plein = 0, clair = 0;
  for (let i = 0; i < N; i++) if (px[i * 4 + 3] >= 250 && zone[i] === 0) { plein++; if (blanc(i)) clair++; }
  if (plein && clair / plein < 0.15) {
    const pile = new Int32Array(N), vu = new Uint8Array(N); let sp = 0;
    const voisins = (i, f) => { const x = i % W; if (x > 0) f(i - 1); if (x < W - 1) f(i + 1); if (i >= W) f(i - W); if (i < N - W) f(i + W); };
    for (let i = 0; i < N; i++) if (zone[i] > 0.5 && alpha[i] < 40) { vu[i] = 1; pile[sp++] = i; }
    const retires = [];
    while (sp) voisins(pile[--sp], (j) => { if (!vu[j] && zone[j] > 0.5 && blanc(j)) { vu[j] = 1; alpha[j] = 0; retires.push(j); pile[sp++] = j; } });
    // le bord du brin découvert : à demi transparent, sa couleur reprise de l'intérieur (pas de liseré blanc)
    retires.forEach((i) => voisins(i, (j) => { if (!vu[j] && !halo[j] && alpha[j] > 150) { halo[j] = 1; alpha[j] = 150; } }));
  }
  const net = brut ? brinsSurBlanc(px, W, H, alpha, brut) : null;
  if (net) for (let i = 0; i < N; i++) if (net.pris[i]) halo[i] = 0;
  return { alpha, halo, pris: net && net.pris, rvb: net && net.rvb };
}
/* (2026-12-27, sa 2e capture : un voile beige et des points jaunes entre les brins) LE DÉTOURAGE LUI-MÊME remplit les vides d'une
   frange. Mais le rendu payé (brut) est sur un fond BLANC UNI : dans les détails fins, l'opacité et la couleur se calculent
   contre ce fond connu, brin par brin. Le fond = ce qui se rejoint depuis le bord de l'image sans quitter le blanc, plus les
   vides purs enfermés entre deux brins croisés. Rien n'est fait si le fond n'est pas uni ou si la pièce est elle-même blanche.
   Écrit dans alpha ; rend { pris, rvb } (les pixels dont la couleur vient d'ici) ou null. */
function brinsSurBlanc(px, W, H, alpha, brut) {
  const N = W * H, bords = [[], [], []];
  for (let x = 0; x < W; x++) for (const y of [0, H - 1]) for (let c = 0; c < 3; c++) bords[c].push(brut[(y * W + x) * 4 + c]);
  for (let y = 0; y < H; y++) for (const x of [0, W - 1]) for (let c = 0; c < 3; c++) bords[c].push(brut[(y * W + x) * 4 + c]);
  const F = bords.map((b) => { const s = b.slice().sort((p, q) => p - q); return s[s.length >> 1]; });
  if (Math.min(F[0], F[1], F[2]) < 225) return null;
  let uni = 0; for (let k = 0; k < bords[0].length; k++) if (Math.max(Math.abs(bords[0][k] - F[0]), Math.abs(bords[1][k] - F[1]), Math.abs(bords[2][k] - F[2])) <= 10) uni++;
  if (uni < bords[0].length * 0.85) return null;
  // l'écart au fond ; une ombre grise et pâle compte comme le fond
  const d = new Uint8Array(N), passe = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const e0 = F[0] - brut[i * 4], e1 = F[1] - brut[i * 4 + 1], e2 = F[2] - brut[i * 4 + 2], m = Math.max(Math.abs(e0), Math.abs(e1), Math.abs(e2));
    d[i] = m; passe[i] = m <= 12 || (m <= 26 && Math.max(e0, e1, e2) - Math.min(e0, e1, e2) <= 5) ? 1 : 0;
  }
  const fond = new Uint8Array(N), pile = new Int32Array(N); let sp = 0;
  const pousser = (i) => { if (passe[i] && !fond[i]) { fond[i] = 1; pile[sp++] = i; } };
  for (let x = 0; x < W; x++) { pousser(x); pousser(N - 1 - x); } for (let y = 0; y < H; y++) { pousser(y * W); pousser(y * W + W - 1); }
  const vider = () => { while (sp) { const i = pile[--sp], x = i % W; if (x > 0) pousser(i - 1); if (x < W - 1) pousser(i + 1); if (i >= W) pousser(i - W); if (i < N - W) pousser(i + W); } };
  vider();
  // les détails fins, vus sur le rendu lui-même : là où un léger flou de sa silhouette s'en écarte durablement
  const glisser = (a, R) => { const n = 2 * R + 1, t = new Float32Array(N), o = new Float32Array(N);
    for (let y = 0; y < H; y++) { let s = 0; for (let x = -R; x < W; x++) { if (x + R < W) s += a[y * W + x + R]; if (x - R - 1 >= 0) s -= a[y * W + x - R - 1]; if (x >= 0) t[y * W + x] = s / n; } }
    for (let x = 0; x < W; x++) { let s = 0; for (let y = -R; y < H; y++) { if (y + R < H) s += t[(y + R) * W + x]; if (y - R - 1 >= 0) s -= t[(y - R - 1) * W + x]; if (y >= 0) o[y * W + x] = s / n; } }
    return o; };
  const fins = (purs) => { const M = new Float32Array(N); for (let i = 0; i < N; i++) M[i] = fond[i] || (purs && d[i] <= 5) ? 0 : 1;
    const f = glisser(glisser(M, 3), 3); for (let i = 0; i < N; i++) M[i] = Math.abs(M[i] - f[i]);
    return glisser(M, Math.max(8, Math.round(Math.max(W, H) / 60))); };
  let Z = fins();
  const SEUIL = 0.075;
  // le « fond » qui coule loin dans le tissu, hors des détails fins : une pièce blanche — on n'y touche pas
  let plein = 0, fuite = 0;
  for (let i = 0; i < N; i++) if (px[i * 4 + 3] >= 250 && Z[i] < SEUIL) { plein++; if (fond[i]) fuite++; }
  if (!plein || fuite / plein > 0.01) return null;
  // les vides enfermés : du blanc PUR, dans une zone fine seulement (jamais une rayure blanche du tissu, qui a sa matière)
  const vu = new Uint8Array(N), trou = new Uint8Array(N), comp = [], Zp = fins(true), pre = glisser(Float32Array.from(fond), Math.max(8, Math.round(Math.max(W, H) * 0.03)));
  for (let i0 = 0; i0 < N; i0++) {
    if (vu[i0] || fond[i0] || d[i0] > 5 || Zp[i0] < SEUIL * 0.6) continue;
    comp.length = 0; comp.push(i0); vu[i0] = 1; let sd = 0, sz = 0, proche = 0;
    for (let k = 0; k < comp.length; k++) { const i = comp[k], x = i % W; sd += d[i]; sz += Zp[i]; if (pre[i] > 0.02) proche++;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) { if (j < 0 || j >= N || vu[j] || fond[j] || d[j] > 9) continue; vu[j] = 1; comp.push(j); } }
    if (comp.length >= 3 && comp.length < N * 0.01 && sd / comp.length <= 5 && proche > 0 && sz / comp.length >= SEUIL * 0.5) comp.forEach((i) => { trou[i] = 1; fond[i] = 1; pile[sp++] = i; });
  }
  vider(); Z = fins();
  // la distance au fond (0 à 4 pixels) : seul le bord d'un brin est à demi transparent, son cœur est plein
  const dist = new Uint8Array(N).fill(9), pres = new Uint8Array(N).fill(9);
  for (let i = 0; i < N; i++) { if (fond[i]) dist[i] = 0; else pres[i] = 0; }
  for (let p = 1; p <= 4; p++) for (let i = W; i < N - W; i++) { for (const T of [dist, pres]) if (T[i] === 9 && (T[i - 1] === p - 1 || T[i + 1] === p - 1 || T[i - W] === p - 1 || T[i + W] === p - 1)) T[i] = p; }
  const pris = new Uint8Array(N), rvb = new Uint8ClampedArray(N * 3);
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    const i = y * W + x; if (Z[i] < SEUIL && !trou[i] && !(fond[i] && pres[i] > 3 && Z[i] > SEUIL * 0.3)) continue;
    pris[i] = 1;
    if (fond[i] && pres[i] > 1) { alpha[i] = 0; continue; }
    let a = 1;
    if (dist[i] <= 2) { let fort = 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const q = d[i + v * W + u]; if (q > fort) fort = q; }
      a = Math.max(0, Math.min(1, (d[i] - 5) / Math.max(20, Math.min(190, fort * 0.92) - 5))); }
    alpha[i] = Math.round(255 * a);
    for (let c = 0; c < 3; c++) rvb[i * 3 + c] = a > 0.04 ? (brut[i * 4 + c] - (1 - a) * F[c]) / a : brut[i * 4 + c];
  }
  return { pris, rvb };
}
// deja : le contour est déjà fait (vêtement sans mannequin du Studio) — seulement le cadrage et le fond
/* (2026-12-27) UNE IMAGE FINIE ASSOMBRIE À SON RANGEMENT (fond « blanc » à 225-240 selon la photo) : le fond revient au blanc et
   le vêtement suit, dans la même proportion. { nul } si le fond est déjà blanc, ou n'est pas un gris clair uni. */
const ECLAIRCIR = `async (donnee) => {
  ${CHARGER}
  try {
    const im = await charger(donnee), W = im.naturalWidth, H = im.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.drawImage(im, 0, 0); const im2 = g.getImageData(0, 0, W, H), d = im2.data, b = [[], [], []];
    const voir = (x, y) => { for (let k = 0; k < 3; k++) b[k].push(d[(y * W + x) * 4 + k]); };
    for (let x = 0; x < W; x++) { voir(x, 0); voir(x, H - 1); } for (let y = 0; y < H; y++) { voir(0, y); voir(W - 1, y); }
    const f = b.map((v) => v.slice().sort((p, q) => p - q)[v.length >> 1]), n = b[0].length; let uni = 0;
    for (let i = 0; i < n; i++) if (Math.max(Math.abs(b[0][i] - f[0]), Math.abs(b[1][i] - f[1]), Math.abs(b[2][i] - f[2])) <= 6) uni++;
    if (Math.min(...f) >= 253 || Math.min(...f) < 195 || Math.max(...f) - Math.min(...f) > 6 || uni < n * 0.9) return { nul: true };
    const t = f.map((v) => { const l = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) l[i] = Math.round(i * 255 / v); return l; });
    for (let i = 0; i < d.length; i += 4) { d[i] = t[0][d[i]]; d[i + 1] = t[1][d[i + 1]]; d[i + 2] = t[2][d[i + 2]]; }
    g.putImageData(im2, 0, 0); return { image: c.toDataURL('image/png'), fond: f };
  } catch (e) { return { err: String((e && e.message) || e) }; }
}`;

const FINIR_FANTOME = `async (donnee, fond, deja, rendu) => {
  ${CHARGER}
  ${brinsSurBlanc.toString()}
  const affiner = ${affinerContour.toString()};
  try {
    const im = await charger(donnee), W = im.naturalWidth, H = im.naturalHeight;
    const a = document.createElement('canvas'); a.width = W; a.height = H;
    const ga = a.getContext('2d'); ga.drawImage(im, 0, 0);
    const src = ga.getImageData(0, 0, W, H), px = src.data;
    {
      const etq = new Int32Array(W * H), tailles = [0], pile = new Int32Array(W * H);
      for (let i0 = 0; i0 < W * H; i0++) {
        if (etq[i0] || px[i0 * 4 + 3] <= 128) continue;
        const n = tailles.length; let sp = 0, t = 0; pile[sp++] = i0; etq[i0] = n;
        while (sp) {
          const i = pile[--sp]; t++; const x = i % W, y = (i - x) / W;
          if (x > 0 && !etq[i - 1] && px[(i - 1) * 4 + 3] > 128) { etq[i - 1] = n; pile[sp++] = i - 1; }
          if (x < W - 1 && !etq[i + 1] && px[(i + 1) * 4 + 3] > 128) { etq[i + 1] = n; pile[sp++] = i + 1; }
          if (y > 0 && !etq[i - W] && px[(i - W) * 4 + 3] > 128) { etq[i - W] = n; pile[sp++] = i - W; }
          if (y < H - 1 && !etq[i + W] && px[(i + W) * 4 + 3] > 128) { etq[i + W] = n; pile[sp++] = i + W; }
        }
        tailles.push(t);
      }
      let plus = 0; for (let n = 1; n < tailles.length; n++) if (tailles[n] > plus) plus = tailles[n];
      if (plus > 0) for (let i = 0; i < W * H; i++) { if (etq[i] && tailles[etq[i]] < plus * 0.02) px[i * 4 + 3] = 0; }
    }
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    if (!deja) {
      const m = document.createElement('canvas'); m.width = W; m.height = H;
      const gm = m.getContext('2d'), md = gm.createImageData(W, H);
      for (let i = 0; i < px.length; i += 4) { md.data[i] = md.data[i + 1] = md.data[i + 2] = px[i + 3]; md.data[i + 3] = 255; }
      gm.putImageData(md, 0, 0);
      const b = document.createElement('canvas'); b.width = W; b.height = H;
      const flou = 'blur(' + Math.max(2, Math.round(Math.max(W, H) / 350)) + 'px)';
      const gb = b.getContext('2d'); gb.filter = flou; gb.drawImage(m, 0, 0);
      let brut = null;
      if (rendu) { try { const ir = await charger(rendu), cr = document.createElement('canvas'); cr.width = W; cr.height = H;
        const gr = cr.getContext('2d'); gr.drawImage(ir, 0, 0, W, H); brut = gr.getImageData(0, 0, W, H).data; } catch (e) { brut = null; } }
      const net = affiner(px, W, H, gb.getImageData(0, 0, W, H).data, brut);
      const ci = document.createElement('canvas'); ci.width = W; ci.height = H;
      const gci = ci.getContext('2d'), cid = gci.createImageData(W, H);
      for (let i = 0; i < px.length; i += 4) { if (px[i + 3] >= 250 && !net.halo[i / 4]) { cid.data[i] = px[i]; cid.data[i + 1] = px[i + 1]; cid.data[i + 2] = px[i + 2]; cid.data[i + 3] = 255; } }
      gci.putImageData(cid, 0, 0);
      const cb = document.createElement('canvas'); cb.width = W; cb.height = H;
      const gcb = cb.getContext('2d'); gcb.filter = flou; gcb.drawImage(ci, 0, 0);
      const col = gcb.getImageData(0, 0, W, H).data;
      for (let i = 0; i < px.length; i += 4) {
        const j = i / 4;
        if (net.pris && net.pris[j]) { px[i] = net.rvb[j * 3]; px[i + 1] = net.rvb[j * 3 + 1]; px[i + 2] = net.rvb[j * 3 + 2]; px[i + 3] = net.alpha[j]; continue; }
        if ((px[i + 3] < 250 || net.halo[j]) && col[i + 3] > 40) { px[i] = col[i]; px[i + 1] = col[i + 1]; px[i + 2] = col[i + 2]; }
        px[i + 3] = net.alpha[i / 4];
      }
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (px[(y * W + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    ga.putImageData(src, 0, 0);
    if (x1 < 0) throw new Error('vide');
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1, marge = Math.round(Math.max(bw, bh) * 0.03);
    const cw = bw + 2 * marge, ch = bh + 2 * marge, k = Math.min(2, Math.max(1, 2048 / Math.max(cw, ch)));
    let srcC = a, sx = x0, sy = y0, sw = bw, sh = bh;
    for (let f = 1; f * 1.5 < k; f *= 1.5) {
      const t = document.createElement('canvas'); t.width = Math.round(sw * 1.5); t.height = Math.round(sh * 1.5);
      const gt = t.getContext('2d'); gt.imageSmoothingQuality = 'high'; gt.drawImage(srcC, sx, sy, sw, sh, 0, 0, t.width, t.height);
      srcC = t; sx = 0; sy = 0; sw = t.width; sh = t.height;
    }
    const OW = Math.round(cw * k), OH = Math.round(ch * k);
    const c = document.createElement('canvas'); c.width = OW; c.height = OH;
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    if (fond) { g.fillStyle = fond; g.fillRect(0, 0, OW, OH); }
    g.drawImage(srcC, sx, sy, sw, sh, Math.round(marge * k), Math.round(marge * k), Math.round(bw * k), Math.round(bh * k));
    return { image: c.toDataURL('image/png'), largeur: OW, hauteur: OH };
  } catch (e) { return { err: String((e && e.message) || e) }; }
}`;

/* pont.js _fantomeSuivi : la vignette de la file — 96 px, JPEG 0,8, sur #f4f2ee (jamais une image entière gardée). */
const VIGNETTE_FILE = `async (donnee) => {
  ${CHARGER}
  try {
    const im = await charger(donnee), k = 96 / Math.max(im.naturalWidth, im.naturalHeight);
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
    const x = c.getContext('2d'); x.fillStyle = '#f4f2ee'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    return { image: c.toDataURL('image/jpeg', 0.8) };
  } catch (e) { return { err: String((e && e.message) || e) }; }
}`;

/* pont.js _colDerive (Images de la boutique) : une bannière de saison reprise d'un plan d'accueil — recadrée en 21:9 en
   gardant le HAUT (22 % de la marge au-dessus), retournée si la personne était à gauche, WebP 0,86 ; '' si impossible. */
const COL_DERIVE = `(dataUrl, miroir) => new Promise((ok) => {
  try {
    const im = new Image();
    im.onload = () => {
      try {
        const w = im.naturalWidth, h = im.naturalHeight, nh = Math.min(h, Math.round(w * 9 / 21)), top = Math.round((h - nh) * 0.22);
        const k = Math.min(1, 2400 / w), cv = document.createElement('canvas');
        cv.width = Math.round(w * k); cv.height = Math.round(nh * k);
        const cx = cv.getContext('2d');
        if (miroir) { cx.translate(cv.width, 0); cx.scale(-1, 1); }
        cx.drawImage(im, 0, top, w, nh, 0, 0, cv.width, cv.height);
        const r = cv.toDataURL('image/webp', 0.86);
        ok(/^data:image\\/webp/.test(r) ? r : '');
      } catch (e) { ok(''); }
    };
    im.onerror = () => ok('');
    im.src = dataUrl;
  } catch (e) { ok(''); }
})`;

/* pont.js _atelierSuivre : la vignette du rendu photo de l'Atelier — 96 px, JPEG 0,8 (sans fond posé). */
const VIGNETTE_ATL = `async (donnee) => {
  ${CHARGER}
  try {
    const im = await charger(donnee), k = 96 / Math.max(im.naturalWidth, im.naturalHeight);
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return { image: c.toDataURL('image/jpeg', 0.8) };
  } catch (e) { return { err: String((e && e.message) || e) }; }
}`;

module.exports = { VIGNETTE_ATL, COUL_MESURE, HARMONISER, COULEUR_FIDELE, CADRER, COL_WEBP, TNB_PREPARER, PHOTO_POSTE, FINIR_FANTOME, ECLAIRCIR, affinerContour, brinsSurBlanc, VIGNETTE_FILE, COL_DERIVE };
