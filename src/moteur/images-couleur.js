'use strict';
/* ══ LA COULEUR DU VÊTEMENT SANS MANNEQUIN — réécrite d'après couleurfantome.js (assortirImages) ══
   Le rendu « sans mannequin » de The New Black revient parfois d'une autre teinte (un suède caramel rendu kaki pâle).
   On reprend la couleur du vêtement ENVOYÉ, couleur par couleur, sur les seuls pixels du vêtement (le fond n'est jamais touché). Une source sur un DÉCOR non uni n'est jamais utilisée (on peindrait le
   vêtement de la couleur du décor). Rien à repeindre (décor non uni, vêtement introuvable, déjà fidèle) → { motif } sans image :
   le rendu reste tel quel, et la raison voyage (couleurfantome.js surRefus).
   Comme les autres routines du moteur : une CHAÎNE évaluée dans une page (le canevas n'existe que là), qui rend
   { image, avant, apres } ou null — et { err } si une image ne se lit pas. */
const ASSORTIR_COULEUR = `(srcSource, srcRendu, opt) => new Promise((resolve) => {
  const LIN = new Float64Array(256);
  for (let i = 0; i < 256; i++) { const c = i / 255; LIN[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  const XN = 0.95047, ZN = 1.08883;
  const fLab = (u) => (u > 0.008856 ? Math.cbrt(u) : 7.787 * u + 16 / 116);
  const versLab = (r, g, b) => {
    const R = LIN[r], G = LIN[g], B = LIN[b];
    const x = fLab((R * 0.4124 + G * 0.3576 + B * 0.1805) / XN), y = fLab(R * 0.2126 + G * 0.7152 + B * 0.0722),
      z = fLab((R * 0.0193 + G * 0.1192 + B * 0.9505) / ZN);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  };
  const fInv = (t) => (t > 0.206893 ? t * t * t : (t - 16 / 116) / 7.787);
  const enc = (u) => { u = u <= 0 ? 0 : (u >= 1 ? 1 : u); return 255 * (u <= 0.0031308 ? 12.92 * u : 1.055 * Math.pow(u, 1 / 2.4) - 0.055); };
  const depuisLab = (L, a, b) => {
    const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200;
    const X = fInv(fx) * XN, Y = fInv(fy), Z = fInv(fz) * ZN;
    return [enc(X * 3.2406 - Y * 1.5372 - Z * 0.4986), enc(-X * 0.9689 + Y * 1.8758 + Z * 0.0415), enc(X * 0.0557 - Y * 0.2040 + Z * 1.0570)];
  };
  const deltaE2000 = (p, q) => {
    const L1 = p[0], a1 = p[1], b1 = p[2], L2 = q[0], a2 = q[1], b2 = q[2], RAD = Math.PI / 180;
    const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cm = (C1 + C2) / 2, Cm7 = Math.pow(Cm, 7);
    const G = 0.5 * (1 - Math.sqrt(Cm7 / (Cm7 + 6103515625)));
    const a1p = a1 * (1 + G), a2p = a2 * (1 + G), C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
    const hp = (a, b) => { if (a === 0 && b === 0) return 0; const h = Math.atan2(b, a) / RAD; return h < 0 ? h + 360 : h; };
    const h1p = hp(a1p, b1), h2p = hp(a2p, b2);
    const dL = L2 - L1, dC = C2p - C1p;
    let dh = 0; if (C1p * C2p !== 0) { dh = h2p - h1p; if (dh > 180) dh -= 360; else if (dh < -180) dh += 360; }
    const dH = 2 * Math.sqrt(C1p * C2p) * Math.sin(dh * RAD / 2);
    const Lm = (L1 + L2) / 2, Cmp = (C1p + C2p) / 2;
    let hm = h1p + h2p;
    if (C1p * C2p !== 0) { if (Math.abs(h1p - h2p) <= 180) hm /= 2; else hm = (h1p + h2p < 360) ? (hm + 360) / 2 : (hm - 360) / 2; }
    const T = 1 - 0.17 * Math.cos((hm - 30) * RAD) + 0.24 * Math.cos(2 * hm * RAD) + 0.32 * Math.cos((3 * hm + 6) * RAD) - 0.20 * Math.cos((4 * hm - 63) * RAD);
    const dTh = 30 * Math.exp(-Math.pow((hm - 275) / 25, 2)), Cmp7 = Math.pow(Cmp, 7);
    const RC = 2 * Math.sqrt(Cmp7 / (Cmp7 + 6103515625)), L50 = (Lm - 50) * (Lm - 50);
    const SL = 1 + 0.015 * L50 / Math.sqrt(20 + L50), SC = 1 + 0.045 * Cmp, SH = 1 + 0.015 * Cmp * T, RT = -Math.sin(2 * dTh * RAD) * RC;
    return Math.sqrt(Math.pow(dL / SL, 2) + Math.pow(dC / SC, 2) + Math.pow(dH / SH, 2) + RT * (dC / SC) * (dH / SH));
  };
  const lisse = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const dist76 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

  // Le vêtement d'une image : ses pixels opaques (détourée), sinon ce que le remplissage depuis les bords (fond uni, ΔE < 12) n'atteint pas.
  const TOL_FOND = 12;
  const masqueVetement = (img) => {
    const d = img.data, W = img.width, H = img.height, N = W * H;
    const poids = new Float32Array(N), interieur = new Uint8Array(N);
    let bord = 0, bordT = 0; const R = [], Gv = [], B = [];
    const voir = (x, y) => { const i = (y * W + x) * 4; bord++; if (d[i + 3] < 200) { bordT++; return; } R.push(d[i]); Gv.push(d[i + 1]); B.push(d[i + 2]); };
    for (let x = 0; x < W; x++) { voir(x, 0); if (H > 1) voir(x, H - 1); }
    for (let y = 1; y < H - 1; y++) { voir(0, y); if (W > 1) voir(W - 1, y); }
    let transp = 0; for (let p = 0; p < N; p++) if (d[p * 4 + 3] < 200) transp++;
    if (bordT > bord * 0.3 || transp > N * 0.05) {
      for (let p = 0; p < N; p++) { const al = d[p * 4 + 3]; poids[p] = al < 8 ? 0 : al / 255; if (al > 200) interieur[p] = 1; }
      const sur = interieur.slice();
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const p = y * W + x; if (!sur[p]) continue;
        if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2 || !sur[p - 2] || !sur[p + 2] || !sur[p - 2 * W] || !sur[p + 2 * W]) interieur[p] = 0;
      }
      return { poids, interieur, alpha: true, fond: null, fiable: true };
    }
    const med = (a) => { a.sort((p, q) => p - q); return a.length ? a[a.length >> 1] : 255; };
    const fondRgb = [med(R), med(Gv), med(B)], fond = versLab(fondRgb[0], fondRgb[1], fondRgb[2]);
    const ecart = new Float32Array(N);
    for (let p = 0; p < N; p++) { const i = p * 4; ecart[p] = dist76(versLab(d[i], d[i + 1], d[i + 2]), fond); }
    const rempli = new Uint8Array(N), pile = new Int32Array(N); let sp = 0;
    const semer = (p) => { if (!rempli[p] && ecart[p] < TOL_FOND) { rempli[p] = 1; pile[sp++] = p; } };
    for (let x = 0; x < W; x++) { semer(x); semer((H - 1) * W + x); }
    for (let y = 0; y < H; y++) { semer(y * W); semer(y * W + W - 1); }
    while (sp) {
      const p = pile[--sp], x = p % W;
      if (x > 0) semer(p - 1); if (x < W - 1) semer(p + 1); if (p >= W) semer(p - W); if (p < N - W) semer(p + W);
    }
    for (let p = 0; p < N; p++) if (!rempli[p]) poids[p] = lisse(ecart[p], 4, 16);
    let bordProche = 0, bordVu = 0;
    for (let k = 0; k < R.length; k++) { bordVu++; if (dist76(versLab(R[k], Gv[k], B[k]), fond) < TOL_FOND) bordProche++; }
    let nonRempli = 0; for (let p = 0; p < N; p++) if (!rempli[p]) nonRempli++;
    const fiable = bordVu > 0 && bordProche / bordVu >= 0.7 && nonRempli <= N * 0.7;
    for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
      const p = y * W + x;
      if (poids[p] >= 0.999 && !rempli[p - 2] && !rempli[p + 2] && !rempli[p - 2 * W] && !rempli[p + 2 * W]
        && !rempli[p - 1] && !rempli[p + 1] && !rempli[p - W] && !rempli[p + W]) interieur[p] = 1;
    }
    return { poids, interieur, alpha: false, fond, fiable };
  };

  const N_MIN = 150, borne = (x, a, b) => Math.max(a, Math.min(b, x));
  /* (2026-12-27, sa capture : une toile rouge et crème rendue vert menthe) UNE PIÈCE À PLUSIEURS COULEURS ne se décale pas d'un
     bloc : chaque couleur du rendu est appariée à la SIENNE sur l'original (teinte et place dans la pièce), et ne suit que
     son propre écart. Si le résultat n'est pas plus près de l'original, le rendu reste tel quel. */
  /* (2026-12-29, ses captures : poches de denim clair et manches blanches devenues couleur PEAU) l'original détouré contient encore le
     mannequin, et l'appariement donne une place à chacune de ses couleurs. Si le rendu, lui, n'a pas de tissu de cette teinte, la peau sort
     de la référence. */
  const estPeau = (r, g, b) => { const cb = 128 - 0.169 * r - 0.331 * g + 0.5 * b, cr = 128 + 0.5 * r - 0.419 * g - 0.081 * b; return r > 60 && r > g + 12 && g > b && cb > 60 && cb < 124 && cr > 136 && cr < 178; };
  const sansPeau = (source, ms, mesure, mm) => {
    const part = (img, m) => { let n = 0, k = 0; const d = img.data; for (let p = 0; p < m.interieur.length; p++) if (m.interieur[p]) { n++; if (estPeau(d[p * 4], d[p * 4 + 1], d[p * 4 + 2])) k++; } return [n, k]; };
    const [n, k] = part(source, ms), [n2, k2] = part(mesure, mm); if (k < n * 0.01 || k > n * 0.65 || k2 > n2 * 0.03) return ms;
    const W = source.width, H = source.height, d = source.data, dedans = ms.interieur.slice();
    // la peau, et son contour mêlé au tissu
    for (let p = 0; p < W * H; p++) if (ms.interieur[p] && estPeau(d[p * 4], d[p * 4 + 1], d[p * 4 + 2])) { const x = p % W, y = (p - x) / W; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (x + u >= 0 && x + u < W && y + v >= 0 && y + v < H) dedans[p + v * W + u] = 0; }
    let reste = 0; for (let p = 0; p < W * H; p++) reste += dedans[p]; return reste > n * 0.2 && reste >= N_MIN ? Object.assign({}, ms, { interieur: dedans }) : ms;
  };
  const echantillon = (img, masque, n, sauf) => {
    const W = img.width, H = img.height, d = img.data; let l = [];
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let p = 0; p < W * H; p++) if (masque.interieur[p]) { const x = p % W, y = (p - x) / W; l.push(p); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (l.length < N_MIN) return null;
    // une fourrure blanche se confond avec le fond blanc du rendu : on ne l'y mesure pas, on ne la compare donc pas non plus
    if (sauf) { const v = l.filter((p) => dist76(versLab(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]), sauf) >= TOL_FOND + 3); if (v.length > l.length * 0.15 && v.length >= N_MIN) l = v; }
    let g = 12345; const o = [];
    for (let k = 0; k < n; k++) { g = (g * 16807) % 2147483647; const p = l[Math.min(l.length - 1, Math.floor((k + g / 2147483647) * l.length / n))], x = p % W, y = (p - x) / W;
      const q = versLab(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]); q.push(35 * (x - x0) / Math.max(1, x1 - x0), 35 * (y - y0) / Math.max(1, y1 - y0)); o.push(q); }
    return o;
  };
  // l'appariement au moindre écart total (méthode hongroise)
  const apparier = (A, B) => {
    const n = A.length, INF = 1e18, u = new Float64Array(n + 1), v = new Float64Array(n + 1), p = new Int32Array(n + 1), way = new Int32Array(n + 1);
    const cout = (a, b) => { let s = 0; for (let c = 0; c < 5; c++) s += (a[c] - b[c]) * (a[c] - b[c]); return s; };
    for (let i = 1; i <= n; i++) {
      p[0] = i; let j0 = 0; const minv = new Float64Array(n + 1).fill(INF), used = new Uint8Array(n + 1);
      do { used[j0] = 1; const i0 = p[j0]; let delta = INF, j1 = 0;
        for (let j = 1; j <= n; j++) if (!used[j]) { const c = cout(A[i0 - 1], B[j - 1]) - u[i0] - v[j]; if (c < minv[j]) { minv[j] = c; way[j] = j0; } if (minv[j] < delta) { delta = minv[j]; j1 = j; } }
        for (let j = 0; j <= n; j++) { if (used[j]) { u[p[j]] += delta; v[j] -= delta; } else minv[j] -= delta; }
        j0 = j1; } while (p[j0] !== 0);
      do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
    }
    const o = new Int32Array(n); for (let j = 1; j <= n; j++) o[p[j] - 1] = j - 1; return o;
  };
  const mediane1 = (v) => { const s = v.slice().sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
  const assortir = (source, rendu, renduMesure) => {
    const ms = masqueVetement(source);
    if (!ms.fiable) return { change: false, motif: 'source_decor_non_uni' };
    const mesure = renduMesure || rendu, mr = masqueVetement(rendu), mm = mesure === rendu ? mr : masqueVetement(mesure);
    const S = echantillon(source, sansPeau(source, ms, mesure, mm), 420, mm.fond);
    if (!S) return { change: false, motif: 'source_sans_vetement' };
    const A = echantillon(mesure, mm, 420, mm.fond);
    if (!A) return { change: false, motif: 'rendu_sans_vetement' };
    const paire = apparier(A, S), n = A.length;
    // les couleurs du rendu : au plus 6 groupes, partis des plus éloignées
    const C = [[mediane1(A.map((q) => q[0])), mediane1(A.map((q) => q[1])), mediane1(A.map((q) => q[2]))]];
    while (C.length < 6) { let m = 0, k = -1; A.forEach((q, i) => { const e = Math.min(...C.map((c) => dist76(q, c))); if (e > m) { m = e; k = i; } }); if (m < 14) break; C.push(A[k].slice(0, 3)); }
    let G = [];
    for (let t = 0; t < 12; t++) {
      G = C.map(() => []); A.forEach((q, i) => { let m = 1e9, k = 0; C.forEach((c, j) => { const e = dist76(q, c); if (e < m) { m = e; k = j; } }); G[k].push(i); });
      G.forEach((g, k) => { if (g.length) for (let c = 0; c < 3; c++) C[k][c] = g.reduce((s, i) => s + A[i][c], 0) / g.length; });
    }
    const groupes = [];
    G.forEach((g, k) => { if (g.length < n * 0.02) return;
      const D = [0, 1, 2].map((c) => mediane1(g.map((i) => S[paire[i]][c] - A[i][c])));
      const flou = mediane1(g.map((i) => Math.hypot(S[paire[i]][1] - A[i][1] - D[1], S[paire[i]][2] - A[i][2] - D[2])));
      // des paires qui se contredisent ne prouvent rien ; la clarté ne suit qu'à moitié : la lumière du rendu est la même partout
      const nab = Math.hypot(D[1], D[2]), sur = nab > 0 ? borne(nab / (flou + 0.01), 0, 1) * Math.min(1, 45 / nab) : 0;
      groupes.push({ c: C[k], n: g.length, d: [borne(D[0] * ((opt && opt.clarte) || 0.5), -((opt && opt.max) || 10), (opt && opt.max) || 10), D[1] * sur, D[2] * sur] }); });
    if (!groupes.length) return { change: false, motif: 'rendu_sans_vetement' };
    const corriger = (q) => { let s = 0, a = 0, b = 0, l = 0, m = 1e9; const e = groupes.map((g) => { const x = dist76(q, g.c); if (x < m) m = x; return x; });
      groupes.forEach((g, k) => { const w = Math.exp((m * m - e[k] * e[k]) / 200); s += w; l += w * g.d[0]; a += w * g.d[1]; b += w * g.d[2]; });
      return [borne(q[0] + l / s, 0, 100), q[1] + a / s, q[2] + b / s]; };
    const moyen = (T) => T.reduce((s, q, i) => s + deltaE2000(q, S[paire[i]]), 0) / n;
    const teinte = (T) => T.reduce((s, q, i) => s + Math.hypot(q[1] - S[paire[i]][1], q[2] - S[paire[i]][2]), 0) / n;
    const T = A.map(corriger), avant = moyen(A), apres = moyen(T);
    if (Math.max(...groupes.map((g) => Math.hypot(g.d[0], g.d[1], g.d[2]))) < 1.5 || apres > avant * 0.97 || teinte(T) > teinte(A) + 0.3) return { change: false, motif: 'deja_fidele' };
    const d = rendu.data, N = rendu.width * rendu.height, out = new Uint8ClampedArray(d), vus = new Map();
    for (let p = 0; p < N; p++) {
      const w = mr.poids[p]; if (w <= 0.002) continue;
      const i = p * 4, cle = (d[i] >> 1) << 14 | (d[i + 1] >> 1) << 7 | (d[i + 2] >> 1);
      let e = vus.get(cle);
      if (!e) { const q = versLab(d[i], d[i + 1], d[i + 2]), r = corriger(q), z = depuisLab(r[0], r[1], r[2]); e = [z[0] - d[i], z[1] - d[i + 1], z[2] - d[i + 2]]; vus.set(cle, e); }
      for (let c = 0; c < 3; c++) out[i + c] = Math.round(d[i + c] + e[c] * w);
    }
    return { change: true, data: out, avant, apres };
  };

  const charger = (s) => new Promise((ok, ko) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ko(new Error('photo_illisible')); im.src = s; });
  Promise.all([charger(srcSource), charger(srcRendu)]).then(([is, ir]) => {
    try {
      const lire = (im, max) => {
        const W0 = im.naturalWidth || im.width, H0 = im.naturalHeight || im.height, k = Math.min(1, (max || 1e9) / Math.max(W0, H0));
        const w = Math.max(8, Math.round(W0 * k)), h = Math.max(8, Math.round(H0 * k));
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h);
        return { c, g, img: g.getImageData(0, 0, w, h) };
      };
      const src = lire(is, 480), mes = lire(ir, 480), plein = lire(ir);
      const r = assortir(src.img, plein.img, mes.img);
      if (!r.change) { resolve({ motif: r.motif || '' }); return; }
      plein.img.data.set(r.data);
      plein.g.putImageData(plein.img, 0, 0);
      const m = /^data:(image\\/(?:jpeg|png|webp))/i.exec(String(srcRendu || ''));
      const type = m ? m[1].toLowerCase() : 'image/png';
      resolve({ image: type === 'image/png' ? plein.c.toDataURL('image/png') : plein.c.toDataURL(type, 0.95),
        avant: Math.round(r.avant * 10) / 10, apres: r.apres == null ? null : Math.round(r.apres * 10) / 10 });
    } catch (e) { resolve({ err: String((e && e.message) || e) }); }
  }, (e) => resolve({ err: String((e && e.message) || e) }));
})`;

/* FILIGRANER — imagetools.js filigraner : un logo posé au canevas (aucun appel), à sa position (3 × 3), sa taille (% de la
   largeur, proportions du logo GARDÉES), sa marge et son opacité ; WebP 0,92 (la couche alpha reste). Rend { image } ou
   { err } (image ou logo illisible). */
const FILIGRANER = `(source, logo, opts) => new Promise((resolve) => {
  const Q = 0.92;
  const o = opts || {};
  const POS = { hg: [0, 0], hc: [0.5, 0], hd: [1, 0], mg: [0, 0.5], mc: [0.5, 0.5], md: [1, 0.5], bg: [0, 1], bc: [0.5, 1], bd: [1, 1] };
  const nb = (v, def, min, max) => { const n = Number(v); if (!isFinite(n)) return def; return Math.max(min, Math.min(max, n)); };
  if (!source) { resolve({ err: 'Image absente' }); return; }
  if (!logo) { resolve({ err: 'Aucun logo choisi' }); return; }
  const img = new Image();
  img.onload = () => {
    const lg = new Image();
    lg.onload = () => {
      try {
        const w = img.naturalWidth, h = img.naturalHeight;
        if (!w || !h) { resolve({ err: 'Image illisible' }); return; }
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const lw = Math.max(1, Math.round(w * (nb(o.taille, 20, 2, 100) / 100)));
        const lh = Math.max(1, Math.round(lw * ((lg.naturalHeight || 1) / (lg.naturalWidth || 1))));
        const m = Math.round(Math.min(w, h) * (nb(o.marge, 3, 0, 20) / 100));
        const p = POS[String(o.position || 'bd')] || POS.bd;
        const libreX = Math.max(0, w - lw - 2 * m);
        const libreY = Math.max(0, h - lh - 2 * m);
        ctx.globalAlpha = nb(o.opacite, 0.8, 0.05, 1);
        ctx.drawImage(lg, Math.round(m + p[0] * libreX), Math.round(m + p[1] * libreY), lw, lh);
        ctx.globalAlpha = 1;
        resolve({ image: c.toDataURL('image/webp', Q) });
      } catch (e) { resolve({ err: String((e && e.message) || e) }); }
    };
    lg.onerror = () => resolve({ err: 'Logo illisible' });
    lg.src = logo;
  };
  img.onerror = () => resolve({ err: 'Image illisible' });
  img.src = source;
})`;

/* DEJA_TRANSPARENCE — photos.js _aDejaTransparence : plus de 2 % de pixels translucides (alpha < 250) sur une réduction
   à 200 px de large ? Une image illisible : non. */
const DEJA_TRANSPARENCE = `(dataUrl) => new Promise((res) => {
  const img = new Image();
  img.onload = () => {
    try {
      const w = Math.max(1, Math.min(200, img.naturalWidth)), h = Math.max(1, Math.round(img.naturalHeight * w / img.naturalWidth));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h);
      const d = x.getImageData(0, 0, w, h).data;
      let t = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) t++;
      res(t > w * h * 0.02);
    } catch (e) { res(false); }
  };
  img.onerror = () => res(false);
  img.src = dataUrl;
})`;
/* VIGNETTE_PNG — pont.js _fondVignette : une réduction (côté le plus long ≤ cote) en PNG ; '' si illisible. */
const VIGNETTE_PNG = `(dataUrl, cote) => new Promise((res) => {
  try {
    const img = new Image();
    img.onload = () => {
      try {
        const k = Math.min(1, cote / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL('image/png'));
      } catch (e) { res(''); }
    };
    img.onerror = () => res('');
    img.src = dataUrl;
  } catch (e) { res(''); }
})`;
/* EMPREINTE_VISUELLE — photos.js _empreinteVisuelle : une miniature 24 × 32 en gris sur blanc, centrée-réduite (Float32,
   rendue en tableau : la ressemblance se calcule hors de la page, sur les MÊMES valeurs) et le rapport largeur/hauteur.
   null si l'image ne se lit pas. */
const EMPREINTE_VISUELLE = `(d) => new Promise((resolve) => {
  if (!/^data:image\\//.test(String(d || ''))) { resolve(null); return; }
  const i = new Image();
  i.onload = () => {
    try {
      const c = document.createElement('canvas'); c.width = 24; c.height = 32;
      const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, 24, 32);
      g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, 24, 32);
      const px = g.getImageData(0, 0, 24, 32).data, v = new Float32Array(768);
      let m = 0; for (let k = 0; k < 768; k++) { v[k] = px[k * 4] * 0.299 + px[k * 4 + 1] * 0.587 + px[k * 4 + 2] * 0.114; m += v[k]; }
      m /= 768; let e = 0; for (let k = 0; k < 768; k++) { v[k] -= m; e += v[k] * v[k]; }
      e = Math.sqrt(e) || 1; for (let k = 0; k < 768; k++) v[k] /= e;
      resolve({ v: Array.from(v), ratio: i.naturalWidth / Math.max(1, i.naturalHeight) });
    } catch (x) { resolve(null); }
  };
  i.onerror = () => resolve(null);
  i.src = d;
})`;

/* (2026-12-28) LES COULEURS DOMINANTES du vêtement d'une photo — le même masque que l'assortiment ci-dessus. Peau écartée s'il reste assez
   de tissu ; rendues en teintes regroupées { rgb, part }. Sur le poste, sans crédit. */
const COULEURS_LUES = '(source) => new Promise((resolve) => {\n' + ASSORTIR_COULEUR.slice(ASSORTIR_COULEUR.indexOf('  const LIN'), ASSORTIR_COULEUR.indexOf('  const N_MIN'))
  + `  const groupes = (img) => {
    const W = img.width, H = img.height, d = img.data, m = masqueVetement(img); let l = [];
    for (let p = 0; p < W * H; p++) if (m.interieur[p]) l.push(p);
    if (l.length < 200) return null;
    // un tissu blanc sur fond blanc : le remplissage du fond y entre par les bords. Entre deux morceaux de vêtement proches (de haut en
    // bas, ou d'un côté à l'autre), ce qui n'a pas EXACTEMENT la couleur du fond est du tissu ; un vide entre le bras et le corps, non.
    if (m.fiable && !m.alpha && m.fond) { const R = Math.round(W * 0.09), pr = (p, dx) => { for (let k = 1; k <= R; k++) if (m.poids[p + dx * k] >= 0.999) return true; return false; };
      for (let y = R; y < H - R; y++) for (let x = R; x < W - R; x++) { const p = y * W + x; if (m.interieur[p] || m.poids[p] >= 0.999 || dist76(versLab(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]), m.fond) < 1.5) continue;
        if ((pr(p, W) && pr(p, -W)) || (pr(p, 1) && pr(p, -1))) l.push(p); } }
    if (!m.fiable) l = l.filter((p) => { const x = p % W, y = (p - x) / W; return x > W * 0.3 && x < W * 0.7 && y > H * 0.25 && y < H * 0.75; });
    const peau = (p) => { const r = d[p * 4], g = d[p * 4 + 1], b = d[p * 4 + 2], cb = 128 - 0.169 * r - 0.331 * g + 0.5 * b, cr = 128 + 0.5 * r - 0.419 * g - 0.081 * b; return r > 110 && r > g + 18 && g > b && cb > 88 && cb < 122 && cr > 141 && cr < 172; };
    // (2026-12-28) un tissu orange, beige ou camel a la teinte de la peau : s il y en a au MILIEU du vêtement (là où une personne est couverte), c est du tissu
    let x0 = W, x1 = 0, y0 = H, y1 = 0; l.forEach((p) => { const x = p % W, y = (p - x) / W; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; });
    const lx = x1 - x0, ly = y1 - y0, coeur = l.filter((p) => { const x = p % W, y = (p - x) / W; return x > x0 + lx * 0.35 && x < x0 + lx * 0.65 && y > y0 + ly * 0.35 && y < y0 + ly * 0.6; });
    const tissu = coeur.filter(peau).length > coeur.length * 0.2 ? l : l.filter((p) => !peau(p)); if (tissu.length >= l.length * 0.45) l = tissu;
    // le bord flou entre deux couleurs d un motif n est pas une couleur : un pixel sur une PENTE (plus sombre d un côté, plus clair de l autre) ne vote pas
    const clr = (p) => 0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2], nets = l.filter((p) => { const c = clr(p); for (const v of [2, 2 * W, 2 * W + 2, 2 * W - 2]) { if (p - v < 0 || p + v >= W * H) continue; const a = clr(p - v) - c, b = clr(p + v) - c; if (a * b < 0 && Math.min(Math.abs(a), Math.abs(b)) > 12) return false; } return true; });
    if (nets.length > 200 && nets.length > l.length * 0.2) l = nets;
    const pas = Math.max(1, Math.floor(l.length / 30000)), vote = l.filter((p, k) => k % pas === 0), B = {};
    vote.forEach((p) => { const r = d[p * 4], g = d[p * 4 + 1], b = d[p * 4 + 2], c = (r >> 4) + '.' + (g >> 4) + '.' + (b >> 4), x = B[c] || (B[c] = [0, 0, 0, 0]); x[0] += r; x[1] += g; x[2] += b; x[3]++; });
    return Object.keys(B).map((c) => { const x = B[c]; return { rgb: [Math.round(x[0] / x[3]), Math.round(x[1] / x[3]), Math.round(x[2] / x[3])], part: x[3] / vote.length }; });
  };
  const im = new Image();
  im.onload = () => { try {
    const e = Math.min(1, 720 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.naturalWidth * e)); c.height = Math.max(1, Math.round(im.naturalHeight * e));
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height);
    resolve({ groupes: groupes(x.getImageData(0, 0, c.width, c.height)) });
  } catch (er) { resolve({ err: String((er && er.message) || er) }); } };
  im.onerror = () => resolve({ err: 'photo_illisible' });
  im.src = source;
})`;

/* (2026-12-28) LE VÊTEMENT SEUL, d'après un masque (blanc = vêtement), et le même reposé sur l'image entière. */
const DEUX = `const lire = (s) => new Promise((ok, non) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => non(new Error('image illisible')); i.src = s; });
  const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };`;
/* (2026-12-28, sa capture : un pantalon rendu en plaques de deux bruns) LE MASQUE REVENAIT TROUÉ, par blocs : seuls les morceaux couverts étaient
   corrigés. Il est d'abord COMPLÉTÉ — le tissu qui continue sans bord, dans une couleur du vêtement — puis la retouche est VÉRIFIÉE : si
   elle trace un bord là où l'image n'en avait pas, elle est refusée et le rendu reste tel quel. */
/* (2026-12-29, sa capture : un ensemble gris, le visage et le cou repeints en GRIS, le pendentif doré en vert) LE MASQUE DÉBORDAIT sur la
   personne, et rien n'interdisait de repeindre la peau. Trois gardes : (1) INTRUS — ce qui n'a la couleur d'aucun tissu DOMINANT de la
   pièce (peau, cheveux, métal) sort du masque ; (2) le masque ne se complète plus dessus ; (3) POSER_DESSUS refuse une retouche qui a
   touché de la peau. La couleur se compare RAPPORTÉE À SA CLARTÉ : un pli sombre reste du même tissu. Une petite partie d'une autre
   couleur (cordon, tirette) garde donc celle du rendu : jamais une teinte inventée. « personne » : le masque du visage, du cou, des cheveux et
   des mains. Un tissu camel a la couleur de la peau : seul ce masque les sépare ; sans lui, peauDouteuse est rendu. */
const TEINTE = `const LN = new Float64Array(256); for (let i = 0; i < 256; i++) { const v = i / 255; LN[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  const ff = (u) => (u > 0.008856 ? Math.cbrt(u) : 7.787 * u + 16 / 116);
  const teinteDe = (r, g, b) => { const R = LN[r], V = LN[g], B = LN[b], x = ff((R * 0.4124 + V * 0.3576 + B * 0.1805) / 0.95047), y = ff(R * 0.2126 + V * 0.7152 + B * 0.0722), z = ff((R * 0.0193 + V * 0.1192 + B * 0.9505) / 1.08883), k = 70 / (116 * y - 16 + 20); return [500 * (x - y) * k, 200 * (y - z) * k]; };
  const estPeau = (r, g, b) => { const cb = 128 - 0.169 * r - 0.331 * g + 0.5 * b, cr = 128 + 0.5 * r - 0.419 * g - 0.081 * b; return r > 60 && r > g + 12 && g > b && cb > 85 && cb < 124 && cr > 136 && cr < 175; };`;
const ISOLER_MASQUE = `async (src, masque, personne) => { try { ${DEUX} ${TEINTE}
  const [im, m, pe] = await Promise.all([lire(src), lire(masque), personne ? lire(personne).catch(() => null) : null]), W = im.naturalWidth, H = im.naturalHeight;
  const k = Math.min(1, 700 / Math.max(W, H)), w = Math.max(8, Math.round(W * k)), h = Math.max(8, Math.round(H * k)), N = w * h;
  const p1 = toile(w, h), g1 = p1.getContext('2d'), p2 = toile(w, h), g2 = p2.getContext('2d'); g1.filter = 'blur(1.5px)'; g1.drawImage(im, 0, 0, w, h);
  g2.fillStyle = '#000'; g2.fillRect(0, 0, w, h); g2.drawImage(m, 0, 0, w, h);
  const c = g1.getImageData(0, 0, w, h).data, q = g2.getImageData(0, 0, w, h).data, M = new Uint8Array(N); let n0 = 0;
  for (let i = 0; i < N; i++) if (q[i * 4] > 128) { M[i] = 1; n0++; }
  // INTRUS : les teintes dominantes (6 % du masque au moins), puis ce qui s'en éloigne
  const recu = n0, T = new Float32Array(N * 2), K = new Uint8Array(N).fill(1); let retires = 0, peauDouteuse = false, Q = null;
  // un masque de la personne qui couvre tout, ou l'essentiel du vêtement, s'est trompé : ignoré
  if (pe) { const p3 = toile(w, h), g3 = p3.getContext('2d'); g3.fillStyle = '#000'; g3.fillRect(0, 0, w, h); g3.drawImage(pe, 0, 0, w, h); const v = g3.getImageData(0, 0, w, h).data; Q = new Uint8Array(N); let nq = 0, nm = 0;
    for (let i = 0; i < N; i++) if (v[i * 4] > 100) { Q[i] = 1; nq++; nm += M[i]; } if (nq < 30 || nq > N * 0.3 || nm > n0 * 0.45) Q = null; }
  for (let i = 0; i < N; i++) { const v = teinteDe(c[i * 4], c[i * 4 + 1], c[i * 4 + 2]); T[i * 2] = v[0]; T[i * 2 + 1] = v[1]; }
  if (n0 > 200) {
    let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let i = 0; i < N; i++) if (M[i]) { const x = i % w, y = (i - x) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    // un tissu camel, orange ou beige a la teinte de la peau : s'il y en a au MILIEU de la pièce, c'est du tissu
    let co = 0, cp = 0; const lx = x1 - x0, ly = y1 - y0, peau = new Uint8Array(N);
    for (let i = 0; i < N; i++) { if (!estPeau(c[i * 4], c[i * 4 + 1], c[i * 4 + 2])) continue; peau[i] = 1; }
    for (let i = 0; i < N; i++) if (M[i]) { const x = i % w, y = (i - x) / w; if (x > x0 + lx * 0.3 && x < x0 + lx * 0.7 && y > y0 + ly * 0.3 && y < y0 + ly * 0.7) { co++; cp += peau[i]; } }
    const tissuPeau = cp > co * 0.2; peauDouteuse = tissuPeau && !Q; const H1 = new Map(), kt = (i) => Math.round(T[i * 2] / 5) * 1000 + Math.round(T[i * 2 + 1] / 5);
    for (let i = 0; i < N; i++) if (M[i] && !(Q && Q[i]) && (tissuPeau || !peau[i])) H1.set(kt(i), (H1.get(kt(i)) || 0) + 1);
    const dom = []; H1.forEach((v, x) => { const a = Math.round(x / 1000); if (v > n0 * 0.06) dom.push([a * 5, (x - a * 1000) * 5]); });
    if (dom.length) {
      const I = new Uint8Array(N), E = new Uint8Array(N), Z = new Float32Array(N);
      for (let i = 0; i < N; i++) { let m1 = 1e9; for (const t of dom) { const e = Math.hypot(T[i * 2] - t[0], T[i * 2 + 1] - t[1]); if (e < m1) m1 = e; } Z[i] = m1; if (m1 > (peau[i] && !tissuPeau ? 7 : 13) || (Q && Q[i] && (tissuPeau || m1 > 4))) I[i] = 1; }
      // un liseré d'un point n'est pas un intrus (mélange du bord) ; un vrai intrus prend aussi son contour, sauf le tissu franc (sinon un liseré non corrigé)
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (I[i] && I[i - 1] + I[i + 1] + I[i - w] + I[i + w] >= 3) E[i] = 1; }
      for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) if (E[y * w + x]) for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) { const j = (y + u) * w + x + v; if (I[j] || Z[j] > 5) K[j] = 0; }
      for (let i = 0; i < N; i++) if (M[i] && !K[i]) { M[i] = 0; n0--; retires++; }
    }
  }
  // les couleurs du vêtement : les cases de couleur qui portent au moins 1,5 % du masque
  const B = new Map(), cle = (i) => (c[i * 4] >> 4) << 8 | (c[i * 4 + 1] >> 4) << 4 | (c[i * 4 + 2] >> 4);
  for (let i = 0; i < N; i++) if (M[i]) B.set(cle(i), (B.get(cle(i)) || 0) + 1);
  const pal = []; B.forEach((v, x) => { if (v > n0 * 0.015) pal.push([((x >> 8) & 15) * 16 + 8, ((x >> 4) & 15) * 16 + 8, (x & 15) * 16 + 8]); });
  const vu = new Map(), connue = (i) => { const x = (c[i * 4] >> 2) << 12 | (c[i * 4 + 1] >> 2) << 6 | (c[i * 4 + 2] >> 2); let r = vu.get(x);
    if (r === undefined) { r = pal.some((t) => { const a = c[i * 4] - t[0], b = c[i * 4 + 1] - t[1], d = c[i * 4 + 2] - t[2], l = (a + b + d) / 3; return Math.abs(l) < 34 && Math.hypot(a - l, b - l, d - l) < 15; }); vu.set(x, r); } return r; };
  // un contour franc arrête la progression, même fondu sur quelques points
  const net = (i) => { const x = i % w, y = (i - x) / w, e = (a, b) => Math.max(Math.abs(c[a * 4] - c[b * 4]), Math.abs(c[a * 4 + 1] - c[b * 4 + 1]), Math.abs(c[a * 4 + 2] - c[b * 4 + 2])); return e(y * w + Math.max(0, x - 2), y * w + Math.min(w - 1, x + 2)) > 26 || e(Math.max(0, y - 2) * w + x, Math.min(h - 1, y + 2) * w + x) > 26; };
  const G = M.slice(), P = new Int32Array(N); let t = 0, n = n0, bord = 0; for (let i = 0; i < N; i++) if (M[i]) P[t++] = i;
  for (let s = 0; s < t; s++) { const i = P[s], x = i % w; for (const r of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
    if (r < 0 || r >= N || G[r] || Math.max(Math.abs(c[r * 4] - c[i * 4]), Math.abs(c[r * 4 + 1] - c[i * 4 + 1]), Math.abs(c[r * 4 + 2] - c[i * 4 + 2])) > 13 || !K[r] || !connue(r) || net(r)) continue;
    G[r] = 1; P[t++] = r; n++; const y = (r - r % w) / w; if (r % w < 2 || r % w > w - 3 || y < 2) bord++; } }
  // parti dans le décor : on garde le masque reçu (la vérification tranchera)
  const bon = n < n0 * 2.6 && bord < (w + h) * 0.02;
  if (bon) for (let i = 0; i < N; i++) if (G[i]) { q[i * 4] = q[i * 4 + 1] = q[i * 4 + 2] = 255; }
  // petits trous (coutures, plis, cordons) : fermés
  if (bon) { const R = 4, A = new Uint8Array(N), F = new Uint8Array(N);
    const passe = (S, D, v) => { const T = new Uint8Array(N); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let o = 1 - v; for (let d = -R; d <= R; d++) { const X = x + d; if (X >= 0 && X < w && S[y * w + X] === v) { o = v; break; } } T[y * w + x] = o; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let o = 1 - v; for (let d = -R; d <= R; d++) { const Y = y + d; if (Y >= 0 && Y < h && T[Y * w + x] === v) { o = v; break; } } D[y * w + x] = o; } };
    passe(G, A, 1); passe(A, F, 0); for (let i = 0; i < N; i++) if (F[i] && K[i] && connue(i)) { q[i * 4] = 255; } }
  const D = g2.createImageData(w, h); for (let i = 0; i < N; i++) { D.data[i * 4] = D.data[i * 4 + 1] = D.data[i * 4 + 2] = q[i * 4]; D.data[i * 4 + 3] = 255; } g2.putImageData(D, 0, 0);
  const a = toile(W, H), b = toile(W, H), ga = a.getContext('2d'), gb = b.getContext('2d');
  ga.drawImage(im, 0, 0, W, H); gb.fillStyle = '#000'; gb.fillRect(0, 0, W, H); gb.filter = 'blur(' + Math.max(1, W / 900) + 'px)'; gb.drawImage(m, 0, 0, W, H);
  if (bon) { gb.globalCompositeOperation = 'lighten'; gb.imageSmoothingQuality = 'high'; gb.drawImage(p2, 0, 0, W, H); }
  // les intrus sortent, quel que soit le masque : bord adouci
  if (retires) { const kc = toile(w, h), gk = kc.getContext('2d'), kd = gk.createImageData(w, h); for (let i = 0; i < N; i++) { kd.data[i * 4] = kd.data[i * 4 + 1] = kd.data[i * 4 + 2] = K[i] ? 255 : 0; kd.data[i * 4 + 3] = 255; } gk.putImageData(kd, 0, 0);
    gb.globalCompositeOperation = 'multiply'; gb.filter = 'blur(' + Math.max(1, W / 700) + 'px)'; gb.imageSmoothingQuality = 'high'; gb.drawImage(kc, 0, 0, W, H); }
  const d = ga.getImageData(0, 0, W, H), z = gb.getImageData(0, 0, W, H).data; let nb = 0;
  for (let i = 0; i < z.length; i += 4) { d.data[i + 3] = z[i]; if (z[i] > 200) nb++; }
  ga.putImageData(d, 0, 0); return { image: a.toDataURL('image/png'), part: nb / (W * H), peauDouteuse, intrus: Math.round(100 * retires / Math.max(1, recu)), complete: bon ? Math.round(100 * (n - n0) / Math.max(1, n0)) : 0 };
} catch (e) { return { err: String((e && e.message) || e) }; } }`;
const POSER_DESSUS = `async (fond, dessus) => { try { ${DEUX} ${TEINTE}
  const [f, d] = await Promise.all([lire(fond), lire(dessus)]), c = toile(f.naturalWidth, f.naturalHeight), g = c.getContext('2d');
  g.drawImage(f, 0, 0); g.drawImage(d, 0, 0, c.width, c.height);
  // un bord NEUF : lisse avant, net après, entre deux points voisins — la retouche n'a couvert qu'un morceau du tissu
  const k = Math.min(1, 700 / Math.max(c.width, c.height)), w = Math.max(8, Math.round(c.width * k)), h = Math.max(8, Math.round(c.height * k)), px = (im) => { const t = toile(w, h), q = t.getContext('2d'); q.filter = 'blur(1px)'; q.drawImage(im, 0, 0, w, h); return q.getImageData(0, 0, w, h).data; };
  const A = px(f), B = px(c), S = 5; let neufs = 0, touches = 0;
  const saut = (T, i, j) => Math.max(Math.abs(T[i] - T[j]), Math.abs(T[i + 1] - T[j + 1]), Math.abs(T[i + 2] - T[j + 2])), mu = (i) => Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2]));
  const calme = (x, y, hz) => { const a = hz ? y * w + Math.max(0, x - S) : Math.max(0, y - S) * w + x, b = hz ? y * w + Math.min(w - 1, x + 2 * S) : Math.min(h - 1, y + 2 * S) * w + x; return saut(A, a * 4, b * 4) < 22; };
  for (let y = 0; y < h - S; y++) for (let x = 0; x < w - S; x++) { const i = (y * w + x) * 4; if (mu(i) > 5) touches++;
    for (const j of [i + S * 4, i + S * w * 4]) if (Math.abs(mu(i) - mu(j)) > 9 && saut(A, i, j) < 12 && saut(B, i, j) > saut(A, i, j) + 8 && calme(x, y, j === i + S * 4)) { neufs++; break; } }
  const part = neufs / Math.max(1, Math.sqrt(touches) * S * 4);
  // LA PEAU D'UNE PERSONNE ne change pas de teinte. Une pièce elle-même couleur peau (la majorité de ce qui est touché) n'est pas jugée ainsi.
  let pt = 0, pv = 0; for (let i = 0; i < w * h; i++) { if (mu(i * 4) <= 5) continue; const r = A[i * 4], v = A[i * 4 + 1], b = A[i * 4 + 2]; if (!estPeau(r, v, b)) continue; pt++;
    const a1 = teinteDe(r, v, b), b1 = teinteDe(B[i * 4], B[i * 4 + 1], B[i * 4 + 2]); if (Math.hypot(a1[0] - b1[0], a1[1] - b1[1]) > 5) pv++; }
  if (pt < touches * 0.35 && pv > Math.max(60, touches * 0.006)) return { motif: 'peau_touchee', part: Math.round(1000 * pv / Math.max(1, touches)) / 1000 };
  if (part > 0.12) return { motif: 'couleur_partielle', part: Math.round(part * 100) / 100 };
  return { image: c.toDataURL('image/jpeg', 0.95), part: Math.round(part * 100) / 100 };
} catch (e) { return { err: String((e && e.message) || e) }; } }`;

module.exports = { ISOLER_MASQUE, POSER_DESSUS, COULEURS_LUES, ASSORTIR_COULEUR, FILIGRANER, DEJA_TRANSPARENCE, VIGNETTE_PNG, EMPREINTE_VISUELLE };
