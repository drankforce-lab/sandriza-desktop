'use strict';
/* ══ LES CALQUES DE LA CABINE — repris de assets/js/cabine.js (calque, calibrer : le portage de tools/cabine/calque.py et
   calibrer.py). Du calcul pur sur des images RGBA { data, width, height } ; il s'exécute dans la page d'images du moteur,
   à côté du décodage (canevas). ⚠ Un seuil changé ici se change aussi dans calque.py et cabine.js : le banc compare. */
const CALQUE = `
  const BASE = 848;
  const COU = 0.195, SEUIL = 9, SEUIL_PEAU = 34, SEUIL_FOND = 18, DELTA_TEINTE = 0.05, PART_LUMIERE = 0.6, PART_UNI = 0.5, TON_CLARTE = 10, TON_TEINTE = 4;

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
  function franges(essai, r, corps, f, W, H, k, sur) {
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
    const pres = extreme(f, W, H, impair(7 * k), true), garde = new Uint8Array(N), places = new Set(); let m = 0, bas = 0;
    for (let i = haut; i < N; i++) {
      if (vu[i] !== 1 || pres[i]) continue;
      let a = m, b = m, y0 = H, y1 = 0; vu[i] = 2; file[b++] = i;
      while (a < b) { const c = file[a++], y = (c / W) | 0; if (y < y0) y0 = y; if (y > y1) y1 = y; voisins(c, (j) => { if (vu[j] === 1 && !pres[j]) { vu[j] = 2; file[b++] = j; } }); }
      // un BRIN est haut et mince : ses rangées font en moyenne moins de 14 pixels de large et ses
      // colonnes plus de 6 de haut (pas la bande d'ombre, large et plate, d'un ourlet)
      const dedans = new Set(), cols = new Set(); let rangs = 0; for (let c = m; c < b; c++) { dedans.add(file[c]); cols.add(file[c] % W); } for (let c = m; c < b; c++) if (!dedans.has(file[c] - 1)) rangs++;
      if (y1 - y0 + 1 >= 12 * k && b - m >= 14 * k * k && (b - m) / rangs <= 14 * k && (b - m) / cols.size >= 6 * k) {
        for (let c = m; c < b; c++) { garde[file[c]] = 1; } m = b; bas = Math.max(bas, y1);
      }
    }
    /* (2026-12-28, les ponchos blancs troués aux épaules) LES FRANGES SONT AU BAS DU VÊTEMENT : un détail d'imprimé, mince et haut
       lui aussi, prolongeait la zone jusqu'à l'épaule — et le tissu clair y passait pour du fond. */
    const plafond = Math.max(haut, Math.floor(bas - 0.21 * H) * W);
    for (let i = haut; i < N; i++) if (garde[i]) { if (i < plafond) garde[i] = 0; else places.add(Math.floor((i % W) / (14 * k))); }
    if (places.size < (sur ? 1 : 7)) return null;
    /* (2026-12-27, la vraie Kalahari : brins hachés, amas sombres, filets le long des jambes) DANS LA ZONE DES FRANGES, UNE
       INCRUSTATION : le vert se mesure en PROPORTION de la clarté (une ombre sur le cycliste reste du vert, un brin noir
       n'en est pas), et ce qui ressemble à la référence à 8 pixels près (la peau, le fond) n'est pas du vêtement : les
       jambes de l'essai ne tombent jamais exactement sur celles de la référence. */
    let hautFr = H; for (let i = haut; i < N; i++) if (garde[i]) { hautFr = (i / W) | 0; break; }
    hautFr = Math.max(Math.floor(H * COU), Math.floor(plafond / W), hautFr - Math.round(40 * k));
    const Z = hautFr * W, ex = [];
    for (let i = Z; i < N; i += 7) if (estVert(r[i * 3], r[i * 3 + 1], r[i * 3 + 2])) ex.push(exces(r[i * 3], r[i * 3 + 1], r[i * 3 + 2]));
    ex.sort((x, y) => x - y); const exRef = ex.length ? ex[ex.length >> 1] : 0.4;
    /* (2026-12-28, la vraie Cape Frontenac, noire : brins hachés, points clairs, restes du studio entre les brins) Sur du NOIR,
       la proportion de vert ne dit rien : la compression teinte un brin noir de 8 niveaux de vert sur 20. L'écart ABSOLU, lui,
       le sépare du cycliste, même ombré. Et devant le studio, un vêtement SOMBRE se lit à la clarté : rien de clair n'est à lui. */
    const ea = [], cl = []; let clairs = 0, beiges = 0;
    for (let i = Z; i < N; i += 7) if (estVert(r[i * 3], r[i * 3 + 1], r[i * 3 + 2])) ea.push(r[i * 3 + 1] - Math.max(r[i * 3], r[i * 3 + 2]));
    ea.sort((x, y) => x - y); const eaRef = ea.length ? ea[ea.length >> 1] : 90;
    const coeurF = extreme(f, W, H, impair(9 * k), false);
    for (let i = haut; i < N; i += 3) if (coeurF[i]) { const R = D[i * 4], B = D[i * 4 + 2]; const S = R + D[i * 4 + 1] + B; if (R - B > 26) { if (S > 330) beiges++; continue; } cl.push(S); if (S > 330) clairs++; }
    cl.sort((x, y) => x - y); const tisS = cl.length ? cl[cl.length >> 1] : 400, sombre = cl.length > 300 && tisS < 190 && clairs / cl.length < 0.1 && beiges / (cl.length + beiges) < 0.15;   // un léopard beige n'est pas sombre ; deux mains, oui
    // 1 : le fond du studio, 2 : la peau de la référence, 0 : autre chose
    const dec = []; for (const dy of [0, -4, 4]) for (let dx = 0; dx <= 8; dx += 2) { dec.push([Math.round(dx * k), Math.round(dy * k)]); if (dx) dec.push([-Math.round(dx * k), Math.round(dy * k)]); }
    const comme = (i) => {
      const R = D[i * 4], G = D[i * 4 + 1], B = D[i * 4 + 2], s = R + G + B + 1, x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of (large[i] ? dec : [[0, 0]])) {
        const X = x + dx, Y = y + dy; if (X < 0 || X >= W || Y < 0 || Y >= H) continue;
        const j = (Y * W + X) * 3, rr = r[j], rg = r[j + 1], rb = r[j + 2]; if (estVert(rr, rg, rb)) continue;
        const sr = rr + rg + rb + 1, l = s / sr, dt = Math.max(Math.abs(R / s - rr / sr), Math.abs(G / s - rg / sr), Math.abs(B / s - rb / sr));
        if (rr - rb > 28) { if (dt < 0.03 && l > 0.55 && l < 1.25) return 2; }
        else if (l > 0.7 && l < 1.045 && dt < 0.0085) return 1;
      }
      return 0;
    };
    /* SOMBRE : la couverture se lit à la CLARTÉ (gardée au pixel par la compression, au contraire de la teinte), contre le fond
       le plus clair des 9 pixels autour, le vert et le reste à part : une ombre portée y est jugée contre elle-même. */
    let clVert = null, clAutre = null; const lum = (i) => 0.3 * D[i * 4] + 0.59 * D[i * 4 + 1] + 0.11 * D[i * 4 + 2], vertAbs = (i) => D[i * 4 + 1] - Math.max(D[i * 4], D[i * 4 + 2]);
    if (sombre) {
      clVert = new Uint8Array(N); clAutre = new Uint8Array(N);
      for (let i = Z - 20 * W > 0 ? Z - 20 * W : 0; i < N; i++) { if (vertAbs(i) > eaRef * 0.42) clVert[i] = lum(i); else if (vertAbs(i) < eaRef * 0.12) clAutre[i] = lum(i); }
      clVert = extreme(clVert, W, H, impair(19 * k), true); clAutre = extreme(clAutre, W, H, impair(19 * k), true);
    }
    const net = extreme(extreme(f, W, H, impair(9 * k), false), W, H, impair(9 * k), true);
    // les MAINS que le calque emporte : de la peau large, pas le filet d'une jambe décalée
    let mains = null;
    if (sombre) { mains = new Uint8Array(N); for (let i = Z; i < N; i++) if (f[i] && D[i * 4] - D[i * 4 + 2] > 26) mains[i] = 1; mains = extreme(extreme(mains, W, H, impair(13 * k), false), W, H, impair(81 * k), true); }
    const parClarte = (i) => {
      const t = tisS / 3 * 0.8, L = lum(i), e = vertAbs(i), v = (fond) => Math.min(1, Math.max(0, (0.58 - (L - t) / (fond - t)) / 0.34));
      const dansTissu = (fond) => Math.min(1, Math.max(0, (0.85 - (L - t) / (fond - t)) / 0.2));   // dans le tissu : le poil clair reste
      if (e > eaRef * 0.12) return clVert[i] > t + 42 ? (net[i] && e < eaRef * 0.42 ? dansTissu(clVert[i]) : v(clVert[i])) : couv[i];
      const vv = clVert[i] <= t + 42 ? 1 : net[i] ? dansTissu(clVert[i]) : v(clVert[i]);   // le vert délavé, au bord du cycliste
      return clAutre[i] > t + 75 && !(mains && mains[i] && D[i * 4] - D[i * 4 + 2] > 26) ? Math.min(couv[i], vv, v(clAutre[i])) : Math.min(couv[i], vv);
    };
    const genre = new Uint8Array(N), couv = new Float32Array(N);
    for (let i = Z; i < N; i++) {
      const R = D[i * 4], G = D[i * 4 + 1], B = D[i * 4 + 2];
      couv[i] = Math.min(1, Math.max(0, (1 - Math.max(0, exces(R, G, B)) / exRef - 0.27) / 0.44));
      couv[i] = Math.max(couv[i], Math.min(1, Math.max(0, (0.34 - Math.max(0, G - Math.max(R, B)) / eaRef) / 0.2)));
      if (sombre) couv[i] = parClarte(i);
      if (couv[i] > 0.1 && (f[i] || vu[i] || couv[i] > 0.3)) genre[i] = comme(i);
    }
    // le mélange de deux fonds, au bord d'une jambe : une bande de 2 pixels tout contre, sans être du vêtement
    const pris = new Uint8Array(N);
    q = 0; n = 0; for (let i = haut; i < N; i++) if (net[i]) { pris[i] = 1; file[n++] = i; }
    while (q < n) { const i = file[q++]; voisins(i, (j) => { if (j >= Z && !pris[j] && !genre[j] && couv[j] > 0.35) { pris[j] = 1; file[n++] = j; } }); }
    // hors du vêtement plein, un morceau pris qui n'est qu'un FILET le long du corps (pas du tissu) s'en va
    const bord = new Uint8Array(N), dansCorps = extreme(corps, W, H, impair(9 * k), false);
    for (let i = Z; i < N; i++) { const v = estVert(r[i * 3], r[i * 3 + 1], r[i * 3 + 2]); if (pris[i] && !net[i] && large[i] && !dansCorps[i] && !v) { const S = D[i * 4] + D[i * 4 + 1] + D[i * 4 + 2]; if (S > 330) bord[i] = 1; } }
    for (let i = Z; i < N; i++) if (bord[i]) pris[i] = 0;
    // ce qui ne tient plus au vêtement (moins de 60 pixels) s'en va aussi
    const vus = new Uint8Array(N);
    for (let i = Z; i < N; i++) {
      if (!pris[i] || vus[i]) continue;
      let a = 0, b = 0, plein = false; vus[i] = 1; file[b++] = i;
      while (a < b) { const c = file[a++]; if (net[c]) plein = true; voisins(c, (j) => { if (pris[j] && !vus[j]) { vus[j] = 1; file[b++] = j; } }); }
      if (!plein && b < 60 * k * k) for (let c = 0; c < b; c++) pris[file[c]] = 0;
    }
    // les trous d'un ou deux pixels d'un tissu qui a la teinte du fond ou de la peau : gardés
    const trou = new Uint8Array(N);
    for (let i = Z; i < N; i++) {
      if (genre[i] !== 1 || trou[i]) continue;
      let a = 0, b = 0; trou[i] = 1; file[b++] = i;
      while (a < b) { const c = file[a++]; voisins(c, (j) => { if (genre[j] === 1 && !trou[j]) { trou[j] = 1; file[b++] = j; } }); }
      if (b < 6 * k * k) for (let c = 0; c < b; c++) trou[file[c]] = 2;
    }
    const alpha = new Uint8Array(N), data = new Uint8ClampedArray(N * 3);
    for (let i = Z; i < N; i++) {
      let v = 0, g = pris[i]; if (!g) voisins(i, (j) => { if (pris[j]) g = 1; });   // le bord adouci du brin
      if (g && genre[i] !== 1) v = couv[i]; if (g && !sombre && genre[i] === 1 && trou[i] === 2 && f[i]) v = 1;
      if (genre[i] === 2 && (!net[i] || (sombre && !mains[i]))) v = 0;
      const R = D[i * 4], G = D[i * 4 + 1], B = D[i * 4 + 2];
      // le reflet vert retiré : le vert ne dépasse pas la moyenne des deux autres (au bord), ni le plus fort (en plein)
      data[i * 3] = R; data[i * 3 + 2] = B; data[i * 3 + 1] = v < 0.98 ? Math.min(G, (R + B) / 2 + 2) : Math.min(G, Math.max(R, B));
      if (v < 0.98) { const bas = Math.min(G, B); if (R < bas) data[i * 3] = R + (bas - R) * 0.7; if (B > R) data[i * 3 + 2] = Math.min(B, R + (B - R) * 0.8); }   // un brin gris reste gris
      // un bord de brin sombre prend la couleur du tissu, pas celle du fond qui s'y mélange
      if (sombre && v > 0 && v < 0.98 && !(f[i] && R - B > 26)) { const S = data[i * 3] + data[i * 3 + 1] + data[i * 3 + 2]; if (S > tisS * 1.3) { const q = tisS * 1.3 / S; for (let c = 0; c < 3; c++) data[i * 3 + c] = S / 3 * q; } }
      alpha[i] = Math.round(255 * v);
    }
    // l'intérieur du tissu est PLEIN : un point à demi transparent, entouré de tissu, n'est qu'un grain de la compression
    for (let i = Z + 2 * W; i < N - 2 * W; i++) {
      if (alpha[i] > 250 || genre[i] === 2 || !net[i] || (sombre && lum(i) > tisS / 3 + 45)) continue;
      let p = 0; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (alpha[i + y * W + x] > 200) p++;
      if (p >= 17 && D[i * 4 + 1] - Math.max(D[i * 4], D[i * 4 + 2]) < eaRef * 0.3) alpha[i] = 255;
    }
    if (sombre) for (let i = Z; i < N; i++) if (net[i] && !mains[i]) net[i] = 0;   // hors des mains, la découpe à la clarté fait foi
    return { alpha, data, Z, bas, pris: genre, net, sombre: sombre ? tisS / 3 : 0 };
  }

  /* (2026-12-28, les 64 vrais essais revus un par un) DEVANT LE VERT DE LA MANNEQUIN, LE CALCUL EXACT. Chaque pixel de l'essai y est
     « du vêtement + t × le vert de la référence » : l'excès de vert donne t, ce qui reste est le vêtement. Une ombre portée sur le
     cycliste (un vert foncé) devient d'elle-même un noir transparent, posé ensuite sur n'importe quelle tenue. Rien à deviner :
     ni brins hachés, ni reflets verts, ni touffes effacées. Rend { zone, alpha, data, brins } ; brins = des franges s'y trouvent. */
  function devantVert(essai, r, f, W, H, k) {
    const N = W * H, D = essai.data, haut = Math.floor(H * COU) * W, ref = new Uint8Array(N), proche = new Int32Array(N).fill(-1), file = new Int32Array(N);
    const e2 = (R, G, B) => G - (R + B) / 2; let n = 0, q = 0;
    for (let i = haut; i < N; i++) if (estVert(r[i * 3], r[i * 3 + 1], r[i * 3 + 2]) && e2(r[i * 3], r[i * 3 + 1], r[i * 3 + 2]) > 45) ref[i] = 1;
    const plein = extreme(ref, W, H, impair(5 * k), false);   // le vert franc, sans le bord flou de la référence
    for (let i = haut; i < N; i++) if (plein[i]) { proche[i] = i; file[n++] = i; }
    // le cycliste de l'essai déborde un peu celui de la référence : le vert le plus proche, jusqu'à 16 pixels
    const pas = new Uint8Array(N), loin = Math.round(16 * k);
    while (q < n) { const i = file[q++], x = i % W; if (pas[i] >= loin) continue;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= haut && j < N && proche[j] < 0) { proche[j] = proche[i]; pas[j] = pas[i] + 1; file[n++] = j; } }
    const t = new Float32Array(N), purs = [];
    for (let i = haut; i < N; i++) { const p = proche[i]; if (p < 0) continue;
      t[i] = Math.max(0, e2(D[i * 4], D[i * 4 + 1], D[i * 4 + 2])) / e2(r[p * 3], r[p * 3 + 1], r[p * 3 + 2]); if (plein[i] && t[i] > 0.8 && i % 5 === 0) purs.push(t[i]); }
    purs.sort((a, b) => a - b); const unite = purs.length > 200 ? Math.min(1.25, Math.max(0.8, purs[purs.length >> 1])) : 1;
    // entre les cuisses : du vert de la référence des deux côtés, à 30 pixels au plus
    const entre = (i) => { let g = 0, d = 0; for (let x = 1; x <= 30 * k; x++) { if (plein[i - x]) g = 1; if (plein[i + x]) d = 1; } return g && d; };
    const zone = new Uint8Array(N), fonce = new Uint8Array(N), alpha = new Uint8Array(N), data = new Uint8ClampedArray(N * 3);
    // loin de tout vert de l'essai, c'est du tissu plein : ses couleurs restent telles quelles (un beige olive a un peu de vert à lui)
    let vert = new Uint8Array(N); for (let i = haut; i < N; i++) { const G = D[i * 4 + 1]; if (proche[i] >= 0 && G > 12 && e2(D[i * 4], G, D[i * 4 + 2]) > 0.3 * (G + 8)) vert[i] = 1; } vert = extreme(vert, W, H, impair(13 * k), true);
    // la lumière de l'essai n'est pas partout celle de la référence : le vert le plus franc des 20 pixels autour sert d'unité
    let franc = new Uint8Array(N); for (let i = haut; i < N; i++) franc[i] = Math.min(255, 180 * t[i] / unite); franc = flou(Float32Array.from(extreme(franc, W, H, impair(41 * k), true)), W, H, 1, 8 * k);
    for (let i = haut; i < N; i++) {
      const p = proche[i]; if (p < 0) continue;
      const v = Math.min(1, t[i] / unite / Math.min(1.1, Math.max(0.72, franc[i] / 180)));
      if (!ref[i] && v < 0.12) {   // l'entrejambe : le studio y paraît entre deux cuisses ; un brin plus foncé que lui est du vêtement
        const l = (D[i * 4] + D[i * 4 + 1] + D[i * 4 + 2]) / (r[i * 3] + r[i * 3 + 1] + r[i * 3 + 2] + 1);
        if (r[i * 3] - r[i * 3 + 2] < 28 && r[i * 3] > 150 && proche[i] % W !== i % W && entre(i)) { zone[i] = 1; alpha[i] = Math.round(255 * Math.min(1, Math.max(0, (0.9 - l) / 0.4))); for (let c = 0; c < 3; c++) data[i * 3 + c] = l > 0.5 ? D[i * 4 + c] * Math.max(0, (0.9 - l) / 0.4) : D[i * 4 + c]; }
        continue;
      }
      if (!vert[i] && e2(D[i * 4], D[i * 4 + 1], D[i * 4 + 2]) <= 0.25 * (D[i * 4 + 1] + 8)) { if (plein[i]) { zone[i] = 1; alpha[i] = 255; for (let c = 0; c < 3; c++) data[i * 3 + c] = D[i * 4 + c]; } continue; }
      zone[i] = 1; const s = Math.min(1, Math.max(0, (v - 0.07) / 0.8)), a = 1 - s;
      alpha[i] = Math.round(255 * a); if (a < 0.004) continue;
      const u = t[i], R = Math.max(0, D[i * 4] - u * r[p * 3]), B = Math.max(0, D[i * 4 + 2] - u * r[p * 3 + 2]), G = Math.max(0, Math.min(D[i * 4 + 1] - u * r[p * 3 + 1], v > 0.07 ? (R + B) / 2 : 255));
      data[i * 3] = R / a; data[i * 3 + 1] = G / a; data[i * 3 + 2] = B / a;
    }
    // des FRANGES : des morceaux minces et couvrants, à sept endroits de la largeur
    const c = new Uint8Array(N); for (let i = haut; i < N; i++) if (zone[i] ? alpha[i] > 165 : 1) c[i] = 1;
    const gros = extreme(extreme(c, W, H, impair(15 * k), false), W, H, impair(15 * k), true), places = new Map();
    for (let i = Math.floor(H * 0.35) * W; i < N; i++) if (zone[i] && plein[i] && c[i] && !gros[i]) { const x = Math.floor((i % W) / (14 * k)); places.set(x, (places.get(x) || 0) + 1); }
    const brins = [...places.values()].filter((x) => x >= 40 * k * k).length >= 7;
    // une ombre tombe PRÈS du vêtement : plus loin, un pli du cycliste vert n'a rien à faire sur une autre tenue
    let couvre = new Uint8Array(N); for (let i = haut; i < N; i++) if (zone[i] && alpha[i] > 200) couvre[i] = 1;
    couvre = extreme(extreme(couvre, W, H, 3, false), W, H, impair((brins ? 37 : 17) * k), true); const pres = flou(Float32Array.from(couvre, (x) => x * 255), W, H, 1, 9 * k);
    for (let i = haut; i < N; i++) if (zone[i] && alpha[i] < 128) alpha[i] = Math.round(alpha[i] * pres[i] / 255);
    // tout contre le vert, hors de lui : un brin nettement plus foncé que ce que la référence montre là
    if (brins) { const tout = extreme(plein, W, H, impair(21 * k), true);
      for (let i = haut; i < N; i++) if (tout[i] && !zone[i] && e2(D[i * 4], D[i * 4 + 1], D[i * 4 + 2]) < 0.15 * (D[i * 4 + 1] + 8)) { const l = (D[i * 4] + D[i * 4 + 1] + D[i * 4 + 2]) / (r[i * 3] + r[i * 3 + 1] + r[i * 3 + 2] + 1); if (l < 0.55 && r[i * 3] > 60) fonce[i] = Math.round(255 * Math.min(1, (0.55 - l) / 0.15)); } }
    /* au BORD du cycliste, le mélange du vert et du studio (ou de la peau) laisse un liseré clair : n'y reste que ce qui tient
       au vêtement (le tissu, ou un brin qui continue sur le vert franc) */
    const coeur = extreme(plein, W, H, impair(7 * k), false); let tient = new Uint8Array(N);
    for (let i = haut; i < N; i++) if (gros[i] && !zone[i] ? f[i] : (coeur[i] && alpha[i] > 120)) tient[i] = 1;
    tient = extreme(tient, W, H, impair((brins ? 19 : 9) * k), true);
    for (let i = haut; i < N; i++) if (zone[i] && !coeur[i] && !tient[i]) alpha[i] = 0;
    // sans franges, le calcul exact ne sert qu'au vert franc : au bord, l'ancienne découpe suffit
    if (!brins) for (let i = haut; i < N; i++) if (zone[i] && !coeur[i]) { let ourlet = false; for (let j = 1; j <= 9 * k && !ourlet; j++) if (f[i - j * W] && !zone[i - j * W]) ourlet = true; if (!ourlet) zone[i] = 0; }
    // et la peau ou le studio de l'essai qui paraissent là où la référence a encore un bord de vert (un cycliste un peu plus court)
    const pasB = []; for (const q of [3, 6, 9, 12]) for (const [x, y] of [[0, q], [q, 0], [-q, 0]]) pasB.push(Math.round(y * k) * W + Math.round(x * k));
    if (brins) for (let i = Math.floor(H * 0.55) * W; i < N - 13 * W; i++) if (zone[i] && !coeur[i] && alpha[i] > 40) {
      // sous l'ourlet du cycliste, seul un brin qui descend du vert franc continue ; la couture, elle, n'est pas du vêtement
      const dix = Math.round(10 * k) * W; if (ref[i - dix] && !ref[i + dix]) { let vient = false; for (let j = 5; j <= 12 && !vient; j++) for (let x = -2; x <= 2; x++) { const q = i - Math.round(j * k) * W + x; if (coeur[q] && alpha[q] > 110) { vient = true; break; } } if (!vient) { alpha[i] = 0; continue; } }
      const R = D[i * 4], G = D[i * 4 + 1], B = D[i * 4 + 2], s = R + G + B + 1;
      for (const q of pasB) { const j = (i + q) * 3, sr = r[j] + r[j + 1] + r[j + 2] + 1; if (ref[i + q] || sr < 240) continue;
        const l = s / sr, dt = Math.max(Math.abs(R / s - r[j] / sr), Math.abs(G / s - r[j + 1] / sr), Math.abs(B / s - r[j + 2] / sr)), chair = r[j] - r[j + 2] > 28;
        if (chair ? dt < 0.034 && l > 0.6 && l < 1.2 : dt < 0.0085 && l > 0.85 && l < 1.045) { alpha[i] = 0; break; } }
    }
    return { zone, alpha, data, brins, fonce };
  }

  /* (2026-12-28, les manchettes de fourrure blanche effacées) UN TISSU BLANC DEVANT LE STUDIO CLAIR. Loin du corps, l'essai et la
     référence ont le même fond à deux niveaux près : ce qui a du GRAIN, ou une autre teinte, et qui touche au vêtement par un
     vrai morceau, est du tissu. Une ombre au mur est lisse et garde la teinte du mur : elle n'y entre pas. */
  function blancs(essai, r, a, corps, f, W, H, k) {
    const N = W * H, D = essai.data, haut = Math.floor(H * COU) * W, L = new Float32Array(N), L2 = new Float32Array(N), c = new Uint8Array(N);
    const plein = extreme(extreme(f, W, H, impair(17 * k), false), W, H, impair(17 * k), true), loinF = extreme(plein, W, H, impair(9 * k), true), prch = extreme(corps, W, H, impair(5 * k), true);
    for (let i = 0; i < N; i++) { const e = 128 + (loinF[i] || prch[i] ? 0 : Math.max(-100, Math.min(100, (D[i * 4] + D[i * 4 + 1] + D[i * 4 + 2] - a[i * 3] - a[i * 3 + 1] - a[i * 3 + 2]) / 3))); L[i] = 10 * Math.abs(e - 128); }
    const grain = flou(L, W, H, 1, 3 * k);
    for (let i = haut; i < N; i++) {
      if (plein[i] || prch[i]) continue;
      const s = a[i * 3] + a[i * 3 + 1] + a[i * 3 + 2] + 1, sr = r[i * 3] + r[i * 3 + 1] + r[i * 3 + 2] + 1;
      const chaud = (a[i * 3] - a[i * 3 + 2]) / s - (r[i * 3] - r[i * 3 + 2]) / sr;
      if (sr < 480 || s / sr < 0.8) continue;
      if (grain[i] > 15 || Math.abs(chaud) > 0.011 || s / sr > 1.03) c[i] = 1;
    }
    let g = extreme(extreme(c, W, H, impair(11 * k), true), W, H, impair(11 * k), false);
    g = extreme(extreme(g, W, H, impair(9 * k), false), W, H, impair(9 * k), true);
    const colle = extreme(plein, W, H, impair(13 * k), true), vu = new Uint8Array(N), file = new Int32Array(N);
    for (let i = haut; i < N; i++) {
      if (!g[i] || vu[i] || plein[i]) continue;
      let x = 0, b = 0, t = 0; vu[i] = 1; file[b++] = i;
      while (x < b) { const j = file[x++]; if (colle[j]) t++; for (const v of [j - 1, j + 1, j - W, j + W]) if (v >= haut && v < N && g[v] && !vu[v] && !plein[v]) { vu[v] = 1; file[b++] = v; } }
      if (b >= 250 * k * k && t >= 20 * k) for (let j = 0; j < b; j++) c[file[j]] = 2;
    }
    let n = 0; const o = f.slice(); for (let i = haut; i < N; i++) if (c[i] === 2) { o[i] = 1; n++; }
    if (!n) return f;
    const ferme = extreme(extreme(o, W, H, impair(21 * k), true), W, H, impair(21 * k), false);
    const la = extreme(Uint8Array.from(c, (v) => (v === 2 ? 1 : 0)), W, H, impair(25 * k), true);
    for (let i = haut; i < N; i++) if (la[i] && ferme[i] && !corps[i]) o[i] = 1;
    return o;
  }

  // la peau de l'essai à la place de celle de la référence, par plaques (une ombre de frange sur une jambe) : pas du vêtement
  function otePeau(o, essai, r, W, H, k) {
    const N = W * H, D = essai.data, p = new Uint8Array(N);
    for (let i = Math.floor(H * 0.615) * W; i < N; i++) {
      if (r[i * 3] - r[i * 3 + 2] < 28) continue;
      const R = D[i * 4], G = D[i * 4 + 1], B = D[i * 4 + 2], s = R + G + B + 1, sr = r[i * 3] + r[i * 3 + 1] + r[i * 3 + 2] + 1, l = s / sr;
      const rouge = (R - G) / s, dt = Math.max(Math.abs(R / s - r[i * 3] / sr), Math.abs(G / s - r[i * 3 + 1] / sr), Math.abs(B / s - r[i * 3 + 2] / sr));
      if (l > 0.45 && l < 1.25 && R > G + 12 && G >= B - 2 && dt < (rouge > 0.12 && rouge < 0.21 ? 0.075 : 0.05)) p[i] = 1;
    }
    const large = extreme(extreme(p, W, H, impair(7 * k), false), W, H, impair(13 * k), true);
    for (let i = 0; i < N; i++) if (p[i] && large[i]) o[i * 4 + 3] = 0;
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
        red = chaud && dt < DELTA_TEINTE && ((ag - ab) / sa > (rg - rb) / sr - 0.03 || sa > 0.9 * sr) && (ar + ag + ab) / 3 <= (rr + rg + rb) / 3 + 4;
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
    /* (2026-12-28, le bras dans l'ombre d'un foulard) La peau très ombrée vire au brun : son vert dépasse son bleu d'autant plus.
       Reprise seulement si elle TOUCHE la peau reconnue, et si la pièce n'est pas brune elle-même. */
    {
      const brun = (i) => (a[i * 3 + 1] - a[i * 3 + 2]) / (a[i * 3] + a[i * 3 + 1] + a[i * 3 + 2] + 1) > 0.066 && a[i * 3] > a[i * 3 + 1] * 1.25; let tous = 0, bruns = 0;
      for (let i = debut; i < N; i++) if (corps[i] && !peauA[i] && !vert[i] && dA[i] > SEUIL) { tous++; if (brun(i)) bruns++; }
      if (tous > 500 && bruns < 0.04 * tous) {
        const pile = new Int32Array(N); let n = 0; for (let i = debut; i < N; i++) if (peauRed[i]) pile[n++] = i;
        while (n) { const i = pile[--n]; for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= debut && j < N && !peauRed[j] && corps[j] && !vert[j] && peauA[j] && brun(j)) { peauRed[j] = 1; pile[n++] = j; } }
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
    const sans = f; f = blancs(essai, r, a, corps, f, W, H, k); let blanc = new Uint8Array(N); for (let i = 0; i < N; i++) if (f[i] && !sans[i]) blanc[i] = 1; blanc = extreme(blanc, W, H, impair(25 * k), true); for (let i = 0; i < N; i++) if (!f[i] || corps[i]) blanc[i] = 0;
    const dv = devantVert(essai, r, f, W, H, k), fr = franges(essai, r, corps, f, W, H, k, dv.brins);
    for (let i = 0; i < N; i++) f[i] *= 255;
    f = extreme(extreme(f, W, H, impair(5 * k), false), W, H, impair(5 * k), true);
    f = extreme(f, W, H, impair(3 * k), false);   // bord extérieur resserré d'un pixel
    const masque = flou(Float32Array.from(f), W, H, 1, 1.2 * k);
    const out = new Uint8ClampedArray(N * 4); let somme = 0;
    for (let i = 0; i < N; i++) {
      out[i * 4] = essai.data[i * 4]; out[i * 4 + 1] = essai.data[i * 4 + 1]; out[i * 4 + 2] = essai.data[i * 4 + 2];
      out[i * 4 + 3] = masque[i];
      if (fr && i >= fr.Z && !(fr.net[i] && fr.pris[i] === 2) && !(blanc[i] && i < (fr.bas - Math.round(0.13 * H)) * W)) { out[i * 4] = fr.data[i * 3]; out[i * 4 + 1] = fr.data[i * 3 + 1]; out[i * 4 + 2] = fr.data[i * 3 + 2]; out[i * 4 + 3] = fr.alpha[i]; }
    }
    if (fr) finir(out, W, H, k);
    if (fr && fr.sombre) finirSombre(out, fr.sombre, W, H, k, fr.Z);
    for (let i = 0; i < N; i++) if (dv.zone[i]) { out[i * 4] = dv.data[i * 3]; out[i * 4 + 1] = dv.data[i * 3 + 1]; out[i * 4 + 2] = dv.data[i * 3 + 2]; out[i * 4 + 3] = dv.alpha[i]; } else if (dv.fonce[i] > out[i * 4 + 3]) { for (let c = 0; c < 4; c++) out[i * 4 + c] = c < 3 ? essai.data[i * 4 + c] : dv.fonce[i]; }
    if (fr) otePeau(out, essai, r, W, H, k);
    for (let i = 0; i < N; i++) somme += out[i * 4 + 3];
    return { image: { data: out, width: W, height: H }, part: Math.round(1000 * somme / (N * 255)) / 10 };
  }

  /* (2026-12-28, vu sur le vrai calque de la Kalahari) LE NETTOYAGE D'UN VÊTEMENT À FRANGES : les pixels clairs d'UN pixel de large
     posés sur le contour (le halo de netteté de la photo), les miettes détachées, et les trous minuscules du tissu. */
  function finir(o, W, H, k) {
    const N = W * H, file = new Int32Array(N), vu = new Uint8Array(N);
    const pale = (i) => { const m = Math.min(o[i * 4], o[i * 4 + 1], o[i * 4 + 2]); return o[i * 4 + 3] > 40 && m > 165 && Math.max(o[i * 4], o[i * 4 + 1], o[i * 4 + 2]) - m < 34; };
    for (let tour = 0; tour < 2; tour++) {
      const p = new Uint8Array(N), ote = []; for (let i = 0; i < N; i++) if (pale(i)) p[i] = 1;
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const i = y * W + x; if (!p[i]) continue;
        if (o[(i - 1) * 4 + 3] > 40 && o[(i + 1) * 4 + 3] > 40 && o[(i - W) * 4 + 3] > 40 && o[(i + W) * 4 + 3] > 40) continue;
        const h = p[i - W], b = p[i + W], g = p[i - 1], d = p[i + 1];
        if ((h && g && p[i - W - 1]) || (h && d && p[i - W + 1]) || (b && g && p[i + W - 1]) || (b && d && p[i + W + 1])) continue;
        ote.push(i);
      }
      ote.forEach((i) => { o[i * 4 + 3] = 0; });
    }
    const groupe = (de, test) => { let a = 0, b = 0; vu[de] = 1; file[b++] = de; while (a < b) { const c = file[a++], x = c % W;
      for (const j of [x > 0 ? c - 1 : -1, x < W - 1 ? c + 1 : -1, c - W, c + W < N ? c + W : -1]) if (j >= 0 && !vu[j] && test(j)) { vu[j] = 1; file[b++] = j; } } return b; };
    const plein = (j) => o[j * 4 + 3] > 40, vide = (j) => o[j * 4 + 3] < 170;
    for (let i = 0; i < N; i++) if (!vu[i] && plein(i)) { const n = groupe(i, plein); if (n < 45 * k * k) for (let c = 0; c < n; c++) o[file[c] * 4 + 3] = 0; }
    vu.fill(0);
    for (let i = 0; i < N; i++) {
      if (vu[i] || !vide(i)) continue;
      const n = groupe(i, vide); if (n > 24 * k * k) continue;
      let R = 0, G = 0, B = 0, m = 0;
      for (let c = 0; c < n; c++) for (const j of [file[c] - 1, file[c] + 1, file[c] - W, file[c] + W]) if (j >= 0 && j < N && o[j * 4 + 3] > 200) { R += o[j * 4]; G += o[j * 4 + 1]; B += o[j * 4 + 2]; m++; }
      if (m) for (let c = 0; c < n; c++) { const q = file[c] * 4; o[q] = R / m; o[q + 1] = G / m; o[q + 2] = B / m; o[q + 3] = 255; }
    }
  }

  /* (2026-12-28, vu sur le vrai calque de la Cape Frontenac) LES BRINS D'UN VÊTEMENT SOMBRE. Sur une peau ou un cycliste clair,
     le moindre pixel à demi transparent d'une touffe se voit comme un point blanc, et le reste de fond comme un voile. Hors du
     tissu plein et des mains : le voile sans brin s'efface, l'intérieur des touffes est plein, un point clair prend la couleur
     du brin (au bord, il se fond). */
  function finirSombre(o, tis, W, H, k, Z) {
    const N = W * H, de = Z + 5 * W, a = N - 5 * W, A = new Uint8Array(N), L = (i) => (o[i * 4] + o[i * 4 + 1] + o[i * 4 + 2]) / 3;
    for (let i = 0; i < N; i++) A[i] = o[i * 4 + 3];
    const t13 = impair(13 * k), massif = extreme(extreme(A, W, H, t13, false), W, H, t13, true);
    let main = new Uint8Array(N); for (let i = Z; i < N; i++) if (A[i] > 40 && o[i * 4] - o[i * 4 + 2] > 26 && L(i) > 67) main[i] = 1;
    main = extreme(main, W, H, 5, true);
    const z = (i) => massif[i] <= 200 && !main[i], V8 = [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1];
    const autour = (t, i, s) => { let n = 0; for (const v of V8) if (t[i + v] > s) n++; return n; };
    // ce qui tient sur la longueur d'un brin (9 pixels, cinq pentes) ; le reste est un voile
    const tenu = new Uint8Array(N), f = A.slice();
    for (let t = 0; t < 3; t++) { const p = f.slice(); for (let i = de; i < a; i++) if (p[i] <= 150 && z(i)) { const n = autour(p, i, 150); if (n >= 6 || (n === 5 && p[i - W] > 150 && p[i + W] > 150)) f[i] = 255; } }
    for (const p of [-0.5, -0.25, 0, 0.25, 0.5]) {
      const pas = []; for (let d = -4; d <= 4; d++) pas.push(d * W + Math.round(d * p));
      for (let i = de; i < a; i++) { let m = 255; for (const v of pas) if (f[i + v] < m) m = f[i + v]; if (m > 0) for (const v of pas) if (tenu[i + v] < m) tenu[i + v] = m; }
    }
    const q = A.slice(), pale = new Uint8Array(N);
    for (let i = de; i < a; i++) { if (!z(i)) continue; q[i] = Math.round(255 * Math.min(1, Math.max(0, (Math.min(f[i], tenu[i] + 25) - 95) / 120))); if (L(i) > tis + 30) pale[i] = 1; }
    const brin = new Uint8Array(N); for (let i = Z; i < N; i++) if (q[i] > 150 && !pale[i]) brin[i] = 1;
    for (let i = de; i < a; i++) if (pale[i] && q[i] && autour(brin, i, 0) < 4) q[i] = Math.round(q[i] * Math.max(0, 1 - (L(i) - tis) / 130));
    // l'intérieur d'une touffe est plein : les trous de 16 pixels et moins, l'écart d'un brin coupé, puis le grain
    const vu = new Uint8Array(N), file = new Int32Array(N);
    for (let i = de; i < a; i++) {
      if (vu[i] || q[i] >= 215 || !z(i)) continue;
      let x = 0, b = 0; vu[i] = 1; file[b++] = i;
      while (x < b) { const c = file[x++]; for (const j of [c - 1, c + 1, c - W, c + W]) if (j >= 0 && j < N && !vu[j] && q[j] < 215) { vu[j] = 1; file[b++] = j; } }
      if (b <= 16 * k * k) for (let c = 0; c < b; c++) if (z(file[c])) q[file[c]] = 255;
    }
    for (let t = 0; t < 2; t++) { const p = q.slice(); for (let i = de; i < a; i++) if (p[i] < 255 && z(i) && (autour(p, i, 150) >= 7 || (Math.max(p[i - W], p[i - 2 * W]) > 215 && Math.max(p[i + W], p[i + 2 * W]) > 215 && Math.min(Math.max(p[i - W], p[i - 2 * W]), p[i + W]) > 215))) q[i] = 255; }
    for (let i = de; i < a; i++) {
      if (!z(i)) continue;
      if (q[i] && (pale[i] || (A[i] < 200 && q[i] > A[i]))) {   // la couleur du brin le plus proche
        let R = 0, G = 0, B = 0, n = 0; for (let r = 1; r <= 4 && !n; r++) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const j = i + y * W + x; if (j >= 0 && j < N && A[j] > 200 && !pale[j] && !main[j]) { R += o[j * 4]; G += o[j * 4 + 1]; B += o[j * 4 + 2]; n++; } }
        if (n) { o[i * 4] = R / n; o[i * 4 + 1] = G / n; o[i * 4 + 2] = B / n; }
      }
      o[i * 4 + 3] = q[i];
    }
    // les miettes détachées par ce nettoyage
    vu.fill(0);
    for (let i = de; i < a; i++) {
      if (vu[i] || o[i * 4 + 3] <= 40) continue;
      let x = 0, b = 0; vu[i] = 1; file[b++] = i;
      while (x < b) { const c = file[x++]; for (const j of [c - 1, c + 1, c - W, c + W]) if (j >= 0 && j < N && !vu[j] && o[j * 4 + 3] > 40) { vu[j] = 1; file[b++] = j; } }
      if (b < 45 * k * k) for (let c = 0; c < b; c++) o[file[c] * 4 + 3] = 0;
    }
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
    const tri = Float64Array.from(L).sort(), etale = tri.length ? tri[Math.floor(tri.length * 0.9)] - tri[Math.floor(tri.length * 0.1)] : 0;   // un imprimé s'étale en clarté
    return pL.length > 500 ? [mediane(pL), mediane(pA), mediane(pB), part, etale] : [mL, mA, mB, part, etale];
  }
  /** Les tons d'un vêtement en 20 rangs, du plus foncé au plus clair : clarté, a et b moyens de chacun. */
  function profil(im, seuilAlpha) {
    const fond = fondUni(im), n = im.width * im.height, pas = Math.max(1, Math.floor(n / 400000)), v = [];
    for (let i = 0; i < n; i += pas) if (im.data[i * 4 + 3] > seuilAlpha && !(fond && fond[i])) v.push(versLab(im.data[i * 4], im.data[i * 4 + 1], im.data[i * 4 + 2]));
    if (v.length < 2000) return null;
    v.sort((x, y) => x[0] - y[0]);
    const R = 20, out = [];
    for (let r = 0; r < R; r++) { const d = Math.floor(v.length * r / R), f = Math.floor(v.length * (r + 1) / R), m = [0, 0, 0]; for (let i = d; i < f; i++) { m[0] += v[i][0]; m[1] += v[i][1]; m[2] += v[i][2]; } out.push(m.map((x) => x / (f - d))); }
    return out;
  }
  /** Le déplacement à faire à chaque clarté (0 à 100) pour que les rangs de « sous » rejoignent ceux de « ref ». Borné : la même
      photo ne s'écarte jamais tant ; au-delà, c'est un autre coloris ou une autre pose. */
  function accorder(ref, sous) {
    if (!ref || !sous) return null;
    const R = ref.length, brut = [];
    for (let r = 0; r < R; r++) {
      let da = ref[r][1] - sous[r][1], db = ref[r][2] - sous[r][2]; const t = Math.hypot(da, db), k = t > TON_TEINTE ? TON_TEINTE / t : 1;
      brut.push([Math.max(-TON_CLARTE, Math.min(TON_CLARTE, ref[r][0] - sous[r][0])), da * k, db * k]);
    }
    // lissé sur cinq rangs : un pli ou une ombre ne fait pas une marche dans le tissu
    const lisse = brut.map((_, r) => { const m = [0, 0, 0]; let n = 0; for (let q = Math.max(0, r - 2); q <= Math.min(R - 1, r + 2); q++) { n++; for (let c = 0; c < 3; c++) m[c] += brut[q][c]; } return m.map((x) => x / n); });
    const pas = new Float64Array(101 * 3), moy = [0, 1, 2].map((c) => lisse.reduce((t, x) => t + x[c], 0) / R);
    let avant = -1;
    for (let l = 0; l <= 100; l++) {
      let r = 0; while (r < R - 1 && sous[r + 1][0] <= l) r++;
      const s = Math.min(R - 1, r + 1), e = sous[s][0] - sous[r][0], f = e > 0 ? Math.min(1, Math.max(0, (l - sous[r][0]) / e)) : 0;
      for (let c = 0; c < 3; c++) pas[l * 3 + c] = lisse[r][c] * (1 - f) + lisse[s][c] * f;
      if (l + pas[l * 3] < avant) pas[l * 3] = avant - l;   // un ton plus clair le reste
      avant = l + pas[l * 3];
    }
    return { pas, moy };
  }
  /** Le calque recoloré sur la photo de cette couleur (une NOUVELLE image) et l'écart appliqué. Les plis, les ombres
      et l'imprimé gardent leur relief : on DÉPLACE les couleurs (teinte entière, PART_LUMIERE de la lumière). */
  function calibrer(photo, cal) {
    const ref = tissu(photo, 200), sous = tissu(cal, 200);
    let dL = (ref[0] - sous[0]) * PART_LUMIERE, da = ref[1] - sous[1], db = ref[2] - sous[2];
    /* UN IMPRIMÉ n'a pas UN tissu dominant (la photo peut en retenir le crème, l'essayage le brun). (2026-12-28, la Cape Glenfinnan,
       plus sombre en cabine que sur sa photo) Tout le vêtement sert donc de repère : ses tons sont rangés du plus foncé au plus clair,
       et chaque rang prend la clarté et la teinte du MÊME rang de la photo — les foncés sur les foncés, les clairs sur les clairs. */
    const motif = Math.min(ref[3], sous[3]) < PART_UNI || sous[4] > 30, tons = motif ? accorder(profil(photo, 200), profil(cal, 200)) : null;
    if (tons) { dL = tons.moy[0]; da = tons.moy[1]; db = tons.moy[2]; }
    const out = new Uint8ClampedArray(cal.data);
    for (let i = 0, n = cal.width * cal.height; i < n; i++) {
      if (!out[i * 4 + 3]) continue;
      const l = versLab(out[i * 4], out[i * 4 + 1], out[i * 4 + 2]);
      const t = tons ? Math.min(100, Math.max(0, Math.round(l[0]))) * 3 : 0;
      const c = tons ? depuisLab(Math.min(100, Math.max(0, l[0] + tons.pas[t])), l[1] + tons.pas[t + 1], l[2] + tons.pas[t + 2]) : depuisLab(Math.min(100, Math.max(0, l[0] + dL)), l[1] + da, l[2] + db);
      out[i * 4] = Math.floor(c[0]); out[i * 4 + 1] = Math.floor(c[1]); out[i * 4 + 2] = Math.floor(c[2]);   // tronqué, comme astype(uint8)
    }
    return { image: { data: out, width: cal.width, height: cal.height }, ecart: { L: dL, a: da, b: db } };
  }

`;
module.exports = { CALQUE };
