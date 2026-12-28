'use strict';
/* ══ LES CALQUES DE LA CABINE — repris de assets/js/cabine.js (calque, calibrer : le portage de tools/cabine/calque.py et
   calibrer.py). Du calcul pur sur des images RGBA { data, width, height } ; il s'exécute dans la page d'images du moteur,
   à côté du décodage (canevas). ⚠ Un seuil changé ici se change aussi dans calque.py et cabine.js : le banc compare. */
const CALQUE = `
  const BASE = 848;
  const COU = 0.195, SEUIL = 9, SEUIL_PEAU = 34, SEUIL_FOND = 18, DELTA_TEINTE = 0.05, PART_LUMIERE = 0.6, PART_UNI = 0.5, ECART_MOTIF = 5;

  // ── filtres (séparables) ──
  // flou gaussien d'une image à n canaux (Float32Array, entrelacés), bords répétés — comme PIL, arrondi à l'entier
  function flou(src, w, h, n, sigma) {
    const r = Math.max(1, Math.ceil(sigma * 3)), k = new Float32Array(2 * r + 1);
    let s = 0; for (let i = -r; i <= r; i++) { k[i + r] = Math.exp(-(i * i) / (2 * sigma * sigma)); s += k[i + r]; }
    for (let i = 0; i < k.length; i++) k[i] /= s;
    const tmp = new Float32Array(src.length), out = new Float32Array(src.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < n; c++) {
      let v = 0; for (let i = -r; i <= r; i++) { const xx = x + i < 0 ? 0 : (x + i >= w ? w - 1 : x + i); v += k[i + r] * src[(y * w + xx) * n + c]; }
      tmp[(y * w + x) * n + c] = v;
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < n; c++) {
      let v = 0; for (let i = -r; i <= r; i++) { const yy = y + i < 0 ? 0 : (y + i >= h ? h - 1 : y + i); v += k[i + r] * tmp[(yy * w + x) * n + c]; }
      out[(y * w + x) * n + c] = Math.round(v);
    }
    return out;
  }
  // max ou min carré (taille impaire) d'un masque 0/1 ou d'une image en niveaux (Uint8Array)
  function extreme(src, w, h, taille, max) {
    const r = taille >> 1, tmp = new Uint8Array(src.length), out = new Uint8Array(src.length);
    const f = max ? Math.max : Math.min;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = src[y * w + x]; for (let i = -r; i <= r; i++) { const xx = x + i; if (xx >= 0 && xx < w) v = f(v, src[y * w + xx]); }
      tmp[y * w + x] = v;
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = tmp[y * w + x]; for (let i = -r; i <= r; i++) { const yy = y + i; if (yy >= 0 && yy < h) v = f(v, tmp[yy * w + x]); }
      out[y * w + x] = v;
    }
    return out;
  }
  const impair = (v) => { const n = Math.max(1, Math.round(v)); return n % 2 ? n : n + 1; };
  const rgb = (im) => { const n = im.width * im.height, o = new Float32Array(n * 3); for (let i = 0; i < n; i++) { o[i * 3] = im.data[i * 4]; o[i * 3 + 1] = im.data[i * 4 + 1]; o[i * 3 + 2] = im.data[i * 4 + 2]; } return o; };
  const estVert = (r, g, b) => (g + 1 > (r + 1) * 1.22) && (g + 1 > (b + 1) * 1.12) && (g - r > 10);

  /* (2026-12-27, sa capture de la cape Serengeti : « les franges ne sont pas respectées en cabine ») LES FRANGES. Le vert
     élargi de trois pixels et le nettoyage des bords effacent tout ce qui est plus mince que cinq pixels : les brins
     disparaissaient devant le cycliste vert, l'ourlet sortait rongé en vagues. On les reprend sur l'essai NON FLOUTÉ : ce
     qui n'est ni le vert, ni la peau, ni le fond de la référence, RELIÉ au vêtement, et qui en pend d'au moins 9 pixels.
     Il en faut à sept endroits de la largeur pour parler de franges : un vêtement sans franges garde son calque au pixel près. (JS seulement :
     calque.py ne sert plus qu'aux témoins.) */
  function franges(essai, r, corps, f, W, H, k) {
    const N = W * H, D = essai.data, al = new Float32Array(N), haut = Math.floor(H * COU) * W;
    const exces = (R, G, B) => (G - Math.max(R, B)) / (G + 8), large = extreme(corps, W, H, impair(13 * k), true);
    for (let i = haut; i < N; i++) {
      const R = D[i * 4], G = D[i * 4 + 1], B = D[i * 4 + 2], rr = r[i * 3], rg = r[i * 3 + 1], rb = r[i * 3 + 2];
      if (estVert(rr, rg, rb)) { al[i] = Math.min(1, Math.max(0, (1 - Math.max(0, exces(R, G, B)) / exces(rr, rg, rb) - 0.2) / 0.5)); continue; }
      const s = R + G + B + 1, sr = rr + rg + rb + 1, l = s / sr, d = Math.max(Math.abs(R - rr), Math.abs(G - rg), Math.abs(B - rb));
      const dt = Math.max(Math.abs(R / s - rr / sr), Math.abs(G / s - rg / sr), Math.abs(B / s - rb / sr));
      if (estVert(R, G, B)) continue;
      // loin du corps, devant le fond du studio : tout ce qui n'a pas SA teinte (un brin blanc n'est qu'un peu plus clair que lui)
      if (!large[i]) { al[i] = Math.min(1, Math.max(0, (Math.max(dt / 0.0085, l > 1 ? (l - 1) / 0.045 : (1 - l) / 0.3) - 0.8) / 0.4)); continue; }
      // ni une ombre (même teinte, un peu plus foncée), ni la peau ou le fond tels quels
      if (d > (corps[i] ? SEUIL_PEAU : 24) && (dt > 0.035 || l < 0.6 || l > 1.12)) al[i] = Math.min(1, (d - 12) / 30);
    }
    const cand = (i) => al[i] > 0.45, vu = new Uint8Array(N), file = new Int32Array(N), pas = new Uint16Array(N);
    const voisins = (i, faire) => { const x = i % W; for (let dy = -W; dy <= W; dy += W) for (let dx = -1; dx <= 1; dx++) { const j = i + dy + dx; if ((dx || dy) && j >= haut && j < N && x + dx >= 0 && x + dx < W) faire(j); } };
    let q = 0, n = 0; const loin = Math.round(130 * k);
    for (let i = haut; i < N; i++) if (f[i]) { vu[i] = 1; file[n++] = i; }
    while (q < n) { const i = file[q++]; if (pas[i] < loin) voisins(i, (j) => { if (!vu[j] && cand(j)) { vu[j] = 1; pas[j] = pas[i] + 1; file[n++] = j; } }); }
    // les brins : ce qui dépasse du vêtement, par morceaux
    const pres = extreme(f, W, H, impair(7 * k), true), garde = new Uint8Array(N), places = new Set(); let m = 0;
    for (let i = haut; i < N; i++) {
      if (vu[i] !== 1 || pres[i]) continue;
      let a = m, b = m, y0 = H, y1 = 0; vu[i] = 2; file[b++] = i;
      while (a < b) { const c = file[a++], y = (c / W) | 0; if (y < y0) y0 = y; if (y > y1) y1 = y; voisins(c, (j) => { if (vu[j] === 1 && !pres[j]) { vu[j] = 2; file[b++] = j; } }); }
      // un BRIN est haut et mince : ses rangées font en moyenne moins de 14 pixels de large et ses
      // colonnes plus de 6 de haut (pas la bande d'ombre, large et plate, d'un ourlet)
      const dedans = new Set(), cols = new Set(); let rangs = 0; for (let c = m; c < b; c++) { dedans.add(file[c]); cols.add(file[c] % W); } for (let c = m; c < b; c++) if (!dedans.has(file[c] - 1)) rangs++;
      if (y1 - y0 + 1 >= 12 * k && b - m >= 14 * k * k && (b - m) / rangs <= 14 * k && (b - m) / cols.size >= 6 * k) {
        for (let c = m; c < b; c++) { garde[file[c]] = 1; places.add(Math.floor((file[c] % W) / (14 * k))); } m = b;
      }
    }
    if (places.size < 7) return null;
    // leur racine, jusque dans le vêtement
    for (let a = 0, b = m, t = Math.round(10 * k), fin = m; t > 0; t--) { for (; a < fin; a++) voisins(file[a], (j) => { if (!garde[j] && vu[j] && (f[j] || cand(j))) { garde[j] = 1; file[b++] = j; } }); fin = b; }
    // entre deux brins, le vert que la fermeture des trous avait pris pour du tissu
    const autour = extreme(garde, W, H, impair(25 * k), true);
    const alpha = new Uint8Array(N), pris = new Uint8Array(N), data = new Uint8ClampedArray(N * 3);
    for (let i = haut; i < N; i++) {
      let g = garde[i]; if (!g) voisins(i, (j) => { if (garde[j]) g = 1; });   // le bord adouci du brin
      if (!g && !(f[i] && autour[i] && al[i] < 0.3 && estVert(r[i * 3], r[i * 3 + 1], r[i * 3 + 2]))) continue;
      const ver = estVert(r[i * 3], r[i * 3 + 1], r[i * 3 + 2]), v = f[i] && !ver && (large[i] || al[i] > 0.6) ? 1 : al[i], c = Math.max(0.35, ver && !(v < 1) ? 1 : (ver ? 0.9 - Math.max(0, exces(D[i * 4], D[i * 4 + 1], D[i * 4 + 2])) / exces(r[i * 3], r[i * 3 + 1], r[i * 3 + 2]) : v));
      pris[i] = 1;
      const p = [0, 1, 2].map((j) => (ver ? (D[i * 4 + j] - (1 - c) * r[i * 3 + j]) / c : D[i * 4 + j]));   // le vert qui passait au travers est retiré
      // au bord d'un brin, le reflet vert : le vert ne dépasse pas ce qu'une matière ordinaire en porterait
      const plus = Math.max(p[0], p[2]); p[1] = Math.min(p[1], ver && v < 0.95 ? plus / 2 + (p[0] + p[2]) / 4 : plus);
      alpha[i] = Math.round(255 * v); for (let j = 0; j < 3; j++) data[i * 3 + j] = p[j];
    }
    /* (2026-12-27, sa capture : « regarde le blanc ») LE FOND DU STUDIO ENTRE LES BRINS qui pendent À CÔTÉ du corps : la
       fermeture des trous l'avait pris pour du tissu. Là où l'essai est identique au fond de la référence (moyenne de 3 × 3,
       ou la même teinte un peu plus foncée : l'ombre), le calque s'ouvre — depuis l'extérieur, et dans les trous entre les
       brins à partir de la hauteur où les franges commencent. */
    let hautFr = H; for (let i = haut; i < N; i++) if (garde[i]) { hautFr = (i / W) | 0; break; }
    hautFr = Math.max(0, hautFr - Math.round(60 * k));
    const fond = new Uint8Array(N), ouvert = new Uint8Array(N);
    for (let y = Math.max(1, Math.floor(H * COU)); y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x; if (corps[i] || estVert(r[i * 3], r[i * 3 + 1], r[i * 3 + 2])) continue;
      let R = 0, G = 0, B = 0; for (let dy = -W; dy <= W; dy += W) for (let dx = -1; dx <= 1; dx++) { const q = (i + dy + dx) * 4; R += D[q]; G += D[q + 1]; B += D[q + 2]; }
      R /= 9; G /= 9; B /= 9; const rr = r[i * 3], rg = r[i * 3 + 1], rb = r[i * 3 + 2], s = R + G + B + 1, sr = rr + rg + rb + 1;
      // la TEINTE du fond (un beige rosé), jamais plus claire que lui : un tissu blanc dans l'ombre a la même clarté, pas la même teinte
      const dt = Math.max(Math.abs(R / s - rr / sr), Math.abs(G / s - rg / sr), Math.abs(B / s - rb / sr));
      if (dt < 0.0065 && s / sr > 0.7 && s / sr < 1.03) fond[i] = 1;
    }
    // le centre d'un carré tout « fond » entraîne ses voisins : le trou va jusqu'au bord du brin
    const net = (i) => {
      const R = D[i * 4], G = D[i * 4 + 1], B = D[i * 4 + 2], s = R + G + B + 1, sr = r[i * 3] + r[i * 3 + 1] + r[i * 3 + 2] + 1;
      return s / sr > 0.7 && s / sr < 1.045 && Math.max(Math.abs(R / s - r[i * 3] / sr), Math.abs(G / s - r[i * 3 + 1] / sr), Math.abs(B / s - r[i * 3 + 2] / sr)) < 0.0085;
    };
    for (let i = haut; i < N; i++) {
      if (!f[i] || !fond[i] || ouvert[i]) continue;
      let a = 0, b = 0, dehors = false, bas = true; ouvert[i] = 1; file[b++] = i;
      while (a < b) { const c = file[a++]; if (((c / W) | 0) < hautFr) bas = false; voisins(c, (j) => { if (!f[j]) dehors = true; else if (fond[j] && !ouvert[j]) { ouvert[j] = 1; file[b++] = j; } }); }
      if (!(dehors || (bas && b >= 4 * k * k))) for (let c = 0; c < b; c++) ouvert[file[c]] = 2;   // enfermé dans le tissu : gardé
    }
    for (let i = haut; i < N; i++) if (ouvert[i] === 1) voisins(i, (j) => { if (f[j] && !ouvert[j] && !corps[j] && net(j)) ouvert[j] = 3; });
    return { alpha, data, pris, ouvert };
  }

  /** Le calque du vêtement porté : une image RGBA de la taille de l'essai (le reste transparent), et sa part de
      l'image (en %). \`reference\` et \`silhouette\` sont déjà à la taille de l'essai (la page les y dessine). La
      silhouette dit le CORPS par son alpha (> 128). */
  function calque(essai, reference, silhouette) {
    const W = essai.width, H = essai.height, N = W * H, k = W / BASE;
    if (reference.width !== W || reference.height !== H || silhouette.width !== W || silhouette.height !== H) throw new Error('tailles différentes');
    const a = flou(rgb(essai), W, H, 3, 2 * k), r = flou(rgb(reference), W, H, 3, 2 * k);
    const corps = new Uint8Array(N), vert0 = new Uint8Array(N), peauRed = new Uint8Array(N), m = new Uint8Array(N);
    const peauA = new Uint8Array(N), dA = new Float32Array(N);
    for (let i = 0; i < N; i++) corps[i] = silhouette.data[i * 4 + 3] > 128 ? 1 : 0;
    for (let i = 0; i < N; i++) vert0[i] = estVert(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]) ? 1 : 0;
    const vert = extreme(vert0, W, H, impair(7 * k), true);   // le vert de la référence, ombres comprises
    for (let i = 0; i < N; i++) {
      const ar = a[i * 3], ag = a[i * 3 + 1], ab = a[i * 3 + 2], rr = r[i * 3], rg = r[i * 3 + 1], rb = r[i * 3 + 2];
      const d = Math.max(Math.abs(ar - rr), Math.abs(ag - rg), Math.abs(ab - rb));
      // la peau de la référence : le corps, moins le vert, moins les souliers blancs
      const mn = Math.min(rr, rg, rb), mx = Math.max(rr, rg, rb);
      const peau = corps[i] && !estVert(rr, rg, rb) && !(mn > 200 && mx - mn < 25);
      const cb = 128 - 0.168736 * ar - 0.331264 * ag + 0.5 * ab, cr = 128 + 0.5 * ar - 0.418688 * ag - 0.081312 * ab;
      const couleurPeau = cb > 77 && cb < 125 && cr > 136 && cr < 175;
      let red = peau && couleurPeau && d < SEUIL_PEAU;
      if (!red && peau) {   // la peau OMBRÉE : plus foncée, même teinte (chromaticité), teinte chaude
        const sa = ar + ag + ab + 1, sr = rr + rg + rb + 1;
        const dt = Math.max(Math.abs(ar / sa - rr / sr), Math.abs(ag / sa - rg / sr), Math.abs(ab / sa - rb / sr));
        const chaud = ar > ab + 24 && ag >= ab - 2 && cr > 138;
        red = chaud && dt < DELTA_TEINTE && (ar + ag + ab) / 3 <= (rr + rg + rb) / 3 + 4;
      }
      peauRed[i] = red ? 1 : 0; peauA[i] = peau ? 1 : 0; dA[i] = d;
    }
    /* (2026-10-30, la Chemise Walla — calque.py) UN TISSU COULEUR PEAU : un pixel « peau » qui ressemble PLUS au tissu de
       la pièce (mesuré sur le corps, hors de la peau de la référence) qu'à la peau de la référence reste dans le calque. */
    const debut = Math.floor(H * COU) * W, ch = (x, y, z) => { const s = x + y + z + 1; return [x / s, y / s, z / s]; };
    const t0 = [], t1 = [], t2 = [], tl = [];
    for (let i = debut; i < N; i++) {
      if (!corps[i] || peauA[i] || vert[i] || !(dA[i] > SEUIL)) continue;
      const c = ch(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]);
      t0.push(c[0]); t1.push(c[1]); t2.push(c[2]); tl.push((a[i * 3] + a[i * 3 + 1] + a[i * 3 + 2]) / 3);
    }
    if (t0.length > 500) {
      const med = (v) => { const x = Float64Array.from(v).sort(), n = x.length; return n % 2 ? x[(n - 1) / 2] : (x[n / 2 - 1] + x[n / 2]) / 2; };
      const tis = [med(t0), med(t1), med(t2)], tisL = med(tl);
      for (let i = 0; i < N; i++) {
        if (!peauRed[i] || !(dA[i] > SEUIL)) continue;
        const c = ch(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]), cref = ch(r[i * 3], r[i * 3 + 1], r[i * 3 + 2]);
        const dt = Math.max(Math.abs(c[0] - tis[0]), Math.abs(c[1] - tis[1]), Math.abs(c[2] - tis[2]));
        const dp = Math.max(Math.abs(c[0] - cref[0]), Math.abs(c[1] - cref[1]), Math.abs(c[2] - cref[2]));
        if (dt < 0.7 * dp && Math.abs((a[i * 3] + a[i * 3 + 1] + a[i * 3 + 2]) / 3 - tisL) < 45) peauRed[i] = 0;
      }
    }
    for (let i = 0; i < N; i++) m[i] = (corps[i] ? dA[i] > SEUIL : dA[i] > SEUIL_FOND) && !vert[i] && !peauRed[i] ? 1 : 0;
    m.fill(0, 0, Math.floor(H * COU) * W);   // tête et cheveux : jamais dans un calque
    // fermer les petits trous du tissu, sans jamais reprendre le vert ni la peau
    let f = extreme(extreme(m, W, H, impair(9 * k), true), W, H, impair(9 * k), false);
    for (let i = 0; i < N; i++) if (vert[i] || peauRed[i]) f[i] = 0;
    /* (2026-10-30) les TROUS ENTIÈREMENT ENTOURÉS de tissu se bouchent (binary_fill_holes de calque.py, voisinage en
       croix) : on remplit depuis le bord tout le « dehors » ; ce qui n'est pas atteint est un trou. */
    {
      const dehors = new Uint8Array(N), pile = new Int32Array(N); let n = 0;
      const pousser = (i) => { if (!f[i] && !dehors[i]) { dehors[i] = 1; pile[n++] = i; } };
      for (let x = 0; x < W; x++) { pousser(x); pousser((H - 1) * W + x); }
      for (let y = 0; y < H; y++) { pousser(y * W); pousser(y * W + W - 1); }
      while (n) {
        const i = pile[--n], x = i % W;
        if (x > 0) pousser(i - 1); if (x < W - 1) pousser(i + 1); if (i >= W) pousser(i - W); if (i < N - W) pousser(i + W);
      }
      for (let i = 0; i < N; i++) if (!f[i] && !dehors[i] && !vert[i]) f[i] = 1;
    }
    const fr = franges(essai, r, corps, f, W, H, k);
    for (let i = 0; i < N; i++) f[i] *= 255;
    f = extreme(extreme(f, W, H, impair(5 * k), false), W, H, impair(5 * k), true);
    f = extreme(f, W, H, impair(3 * k), false);   // bord extérieur resserré d'un pixel
    const masque = flou(Float32Array.from(f), W, H, 1, 1.2 * k);
    const out = new Uint8ClampedArray(N * 4); let somme = 0;
    for (let i = 0; i < N; i++) {
      out[i * 4] = essai.data[i * 4]; out[i * 4 + 1] = essai.data[i * 4 + 1]; out[i * 4 + 2] = essai.data[i * 4 + 2];
      out[i * 4 + 3] = masque[i];
      if (fr && fr.ouvert[i] & 1) out[i * 4 + 3] = 0;
      else if (fr && fr.pris[i]) { out[i * 4] = fr.data[i * 3]; out[i * 4 + 1] = fr.data[i * 3 + 1]; out[i * 4 + 2] = fr.data[i * 3 + 2]; out[i * 4 + 3] = fr.alpha[i]; }
      somme += out[i * 4 + 3];
    }
    return { image: { data: out, width: W, height: H }, part: Math.round(1000 * somme / (N * 255)) / 10 };
  }

  // ── la couleur (Lab D65, comme skimage) ──
  const lin = (c) => (c > 0.04045 ? Math.pow((c + 0.055) / 1.055, 2.4) : c / 12.92);
  const gam = (c) => (c > 0.0031308 ? 1.055 * Math.pow(c, 1 / 2.4) - 0.055 : 12.92 * c);
  const XN = 0.95047, ZN = 1.08883;
  const fl = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fi = (t) => (t > 0.2068966 ? t * t * t : (t - 16 / 116) / 7.787);
  function versLab(R, G, B) {
    const r = lin(R / 255), g = lin(G / 255), b = lin(B / 255);
    const x = (0.412453 * r + 0.357580 * g + 0.180423 * b) / XN, y = 0.212671 * r + 0.715160 * g + 0.072169 * b, z = (0.019334 * r + 0.119193 * g + 0.950227 * b) / ZN;
    const fx = fl(x), fy = fl(y), fz = fl(z);
    return [y > 0.008856 ? 116 * fy - 16 : 903.3 * y, 500 * (fx - fy), 200 * (fy - fz)];
  }
  function depuisLab(L, A, Bb) {
    const fy = (L + 16) / 116, fx = fy + A / 500, fz = fy - Bb / 200;
    const x = Math.max(0, fi(fx)) * XN, y = Math.max(0, fi(fy)), z = Math.max(0, fi(fz)) * ZN;
    const r = 3.240479 * x - 1.537150 * y - 0.498535 * z, g = -0.969256 * x + 1.875992 * y + 0.041556 * z, b = 0.055648 * x - 0.204043 * y + 1.057311 * z;
    const c = (v) => Math.min(255, Math.max(0, gam(Math.min(1, Math.max(0, v))) * 255));
    return [c(r), c(g), c(b)];
  }
  const mediane = (arr) => { const s = Float64Array.from(arr).sort(); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };
  /* (2026-12-28, le Poncho devenu BLEU dans la cabine) LE FOND D'UNE PHOTO OPAQUE N'EST PAS DU TISSU. Une photo de produit
     sur fond blanc n'a pas de transparence : la médiane tombait sur le FOND, la référence devenait « blanc », et toute la
     teinte du vêtement partait à l'opposé. On retire ce qui touche au bord de l'image et a la couleur du bord. */
  function fondUni(im) {
    const W = im.width, H = im.height, N = W * H, d = im.data;
    let clairs = 0; for (let i = 0; i < N; i += 7) if (d[i * 4 + 3] <= 200) clairs++;
    if (clairs > N / 7 * 0.02) return null;   // déjà détourée
    const bord = []; for (let x = 0; x < W; x++) bord.push(x, (H - 1) * W + x); for (let y = 0; y < H; y++) bord.push(y * W, y * W + W - 1);
    const c = [0, 1, 2].map((k) => mediane(bord.map((i) => d[i * 4 + k])));
    const pareil = (i) => Math.max(Math.abs(d[i * 4] - c[0]), Math.abs(d[i * 4 + 1] - c[1]), Math.abs(d[i * 4 + 2] - c[2])) <= 14;
    const fond = new Uint8Array(N), pile = new Int32Array(N); let n = 0, total = 0;
    const pousser = (i) => { if (!fond[i] && pareil(i)) { fond[i] = 1; pile[n++] = i; total++; } };
    bord.forEach(pousser);
    while (n) { const i = pile[--n], x = i % W; if (x > 0) pousser(i - 1); if (x < W - 1) pousser(i + 1); if (i >= W) pousser(i - W); if (i < N - W) pousser(i + W); }
    return total > N * 0.03 && total < N * 0.97 ? fond : null;
  }
  // le tissu dominant (Lab) : ni l'imprimé, ni les reflets — loin de la teinte médiane ; 4e valeur : sa part du vêtement
  function tissu(im, seuilAlpha) {
    const L = [], A = [], B = [], fond = fondUni(im);
    for (let i = 0, n = im.width * im.height; i < n; i++) {
      if (im.data[i * 4 + 3] <= seuilAlpha || (fond && fond[i])) continue;
      const l = versLab(im.data[i * 4], im.data[i * 4 + 1], im.data[i * 4 + 2]); L.push(l[0]); A.push(l[1]); B.push(l[2]);
    }
    const mL = mediane(L), mA = mediane(A), mB = mediane(B);
    const pL = [], pA = [], pB = [];
    for (let i = 0; i < L.length; i++) if (Math.hypot(A[i] - mA, B[i] - mB) < 8 && Math.abs(L[i] - mL) < 25) { pL.push(L[i]); pA.push(A[i]); pB.push(B[i]); }
    const part = L.length ? pL.length / L.length : 0;
    return pL.length > 500 ? [mediane(pL), mediane(pA), mediane(pB), part] : [mL, mA, mB, part];
  }
  /** Le calque recoloré sur la photo de cette couleur (une NOUVELLE image) et l'écart appliqué. Les plis, les ombres
      et l'imprimé gardent leur relief : on DÉPLACE les couleurs (teinte entière, PART_LUMIERE de la lumière). */
  function calibrer(photo, cal) {
    const ref = tissu(photo, 200), sous = tissu(cal, 200);
    let dL = (ref[0] - sous[0]) * PART_LUMIERE, da = ref[1] - sous[1], db = ref[2] - sous[2];
    /* UN VÊTEMENT À MOTIFS n'a pas UN tissu dominant : la photo et l'essayage peuvent en retenir deux différents (le crème
       ici, le brun là). L'écart n'y est qu'un indice — on le borne, l'essayage garde sa couleur. */
    if (Math.min(ref[3], sous[3]) < PART_UNI) { const t = Math.hypot(da, db), k = t > ECART_MOTIF ? ECART_MOTIF / t : 1; da *= k; db *= k; dL = Math.max(-ECART_MOTIF, Math.min(ECART_MOTIF, dL)); }
    const out = new Uint8ClampedArray(cal.data);
    for (let i = 0, n = cal.width * cal.height; i < n; i++) {
      if (!out[i * 4 + 3]) continue;
      const l = versLab(out[i * 4], out[i * 4 + 1], out[i * 4 + 2]);
      const c = depuisLab(Math.min(100, Math.max(0, l[0] + dL)), l[1] + da, l[2] + db);
      out[i * 4] = Math.floor(c[0]); out[i * 4 + 1] = Math.floor(c[1]); out[i * 4 + 2] = Math.floor(c[2]);   // tronqué, comme astype(uint8)
    }
    return { image: { data: out, width: cal.width, height: cal.height }, ecart: { L: dL, a: da, b: db } };
  }

`;
module.exports = { CALQUE };
