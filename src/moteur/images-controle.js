'use strict';
/* ══ LA COULEUR ÉGALE ET LE VÊTEMENT DROIT, AU POSTE, SANS FRAIS (2026-12-29, ses captures) ══
   · un ensemble gris : pantalon plus foncé et moins bleu que le haut — l'éclairage baissait vers le sol sur la photo d'origine, et la
     correction de couleur copiait cette ombre comme si c'était le tissu ;
   · une maille blanche teintée de peau (le reflet du mannequin dans la capuche) ;
   · un vêtement penché.
   accorderPixels ne touche qu'aux VARIATIONS LENTES d'une même couleur : le grain, les plis, les motifs restent. Sans certitude (imprimé à
   plusieurs couleurs, dégradé voulu, couleur chaude annoncée), rien ne change.
     opt.uni       deux pièces annoncées de la MÊME couleur : la clarté des pièces se rejoint aussi
     opt.couleurs  les couleurs connues ; sans couleur chaude parmi elles, une teinte de peau sur un tissu neutre est un reflet
     opt.reflets   false : ne jamais chercher de reflet (vêtement porté par une personne) */
function accorderPixels(d, W, H, opt) {
  const o = opt || {}, k = Math.min(1, 300 / Math.max(W, H)), w = Math.max(8, Math.round(W * k)), h = Math.max(8, Math.round(H * k)), N = w * h;
  const LIN = new Float64Array(256); for (let i = 0; i < 256; i++) { const v = i / 255; LIN[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  const f = (u) => (u > 0.008856 ? Math.cbrt(u) : 7.787 * u + 16 / 116), fi = (t) => (t > 0.206893 ? t * t * t : (t - 16 / 116) / 7.787);
  const enc = (u) => { u = u <= 0 ? 0 : (u >= 1 ? 1 : u); return 255 * (u <= 0.0031308 ? 12.92 * u : 1.055 * Math.pow(u, 1 / 2.4) - 0.055); };
  const lab = (R, G, B) => { const x = f((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047), y = f(R * 0.2126 + G * 0.7152 + B * 0.0722), z = f((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
  // la réduction (moyenne en lumière) : L, et la teinte RAPPORTÉE À LA CLARTÉ (un pli sombre reste du même tissu)
  const S = new Float64Array(N * 4);
  for (let y = 0; y < H; y++) { const Y = Math.min(h - 1, Math.floor(y * h / H)); for (let x = 0; x < W; x++) { const p = (y * W + x) * 4; if (d[p + 3] < 230) continue; const q = (Y * w + Math.min(w - 1, Math.floor(x * w / W))) * 4; S[q] += LIN[d[p]]; S[q + 1] += LIN[d[p + 1]]; S[q + 2] += LIN[d[p + 2]]; S[q + 3]++; } }
  const plein = (W / w) * (H / h), M = new Uint8Array(N), L = new Float32Array(N), A = new Float32Array(N), B = new Float32Array(N); let n = 0;
  for (let i = 0; i < N; i++) { const c = S[i * 4 + 3]; if (c < plein * 0.6) continue; M[i] = 1; n++; const q = lab(S[i * 4] / c, S[i * 4 + 1] / c, S[i * 4 + 2] / c), r = 70 / (q[0] + 20); L[i] = q[0]; A[i] = q[1] * r; B[i] = q[2] * r; }
  if (n < 400) return { change: false, motif: 'vetement_introuvable' };
  const idx = []; for (let i = 0; i < N; i++) if (M[i]) idx.push(i);
  const rang = (l, p) => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))] : 0; };
  // la moyenne voisine, dans une même famille seulement
  const lisser = (V, F, R) => { const T = new Float64Array(N), P = new Float64Array(N); for (let i = 0; i < N; i++) if (F[i]) { T[i] = V[i] * F[i]; P[i] = F[i]; }
    const passe = (X, hz) => { const Z = new Float64Array(N), a = hz ? h : w, b = hz ? w : h; for (let u = 0; u < a; u++) { let s = 0; const at = (t) => (hz ? u * w + t : t * w + u); for (let t = 0; t < Math.min(b, R + 1); t++) s += X[at(t)]; for (let t = 0; t < b; t++) { Z[at(t)] = s; if (t + R + 1 < b) s += X[at(t + R + 1)]; if (t - R >= 0) s -= X[at(t - R)]; } } return Z; };
    let t = T, p = P; for (let z = 0; z < 2; z++) { t = passe(passe(t, true), false); p = passe(passe(p, true), false); }
    const Z = new Float32Array(N); for (let i = 0; i < N; i++) Z[i] = p[i] > 1e-6 ? t[i] / p[i] : NaN; return Z; };
  // LES REFLETS DE PEAU sur un tissu neutre, quand aucune couleur chaude n'est annoncée
  const noms = (Array.isArray(o.couleurs) ? o.couleurs : []).map((x) => String(x || '').toLowerCase()).filter(Boolean);
  const chaude = noms.some((x) => /beige|camel|brun|marron|caramel|cognac|taupe|sable|nude|rose|p[êe]che|saumon|corail|rouille|terracotta|ocre|orange|jaune|moutarde|dor[ée]|\bor\b|cuivr|bronze|rouge|chocolat|caf[ée]|mocha|multi|imprim/.test(x));
  const X = new Uint8Array(N); let reflets = 0;
  if (o.reflets !== false && noms.length && !chaude) {
    let ne = 0; for (const i of idx) if (Math.hypot(A[i], B[i]) < 6) ne++;
    const peau = (i) => { const c = Math.hypot(A[i], B[i]), t = Math.atan2(B[i], A[i]) * 57.3; return c > 4.5 && c < 42 && t > 28 && t < 96 && L[i] > 18; };
    if (ne > n * 0.3) { const vu = new Uint8Array(N); for (const s of idx) { if (vu[s] || !peau(s)) continue; const g = [s]; vu[s] = 1; for (let z = 0; z < g.length; z++) { const i = g[z], x = i % w; for (const r of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (r >= 0 && r < N && M[r] && !vu[r] && peau(r)) { vu[r] = 1; g.push(r); } }
      // un bijou, une étiquette, un bouton : petits, on les laisse
      if (g.length > n * 0.004) { for (const i of g) X[i] = 1; reflets += g.length; } }
      if (reflets > n * 0.45) { X.fill(0); reflets = 0; } }
  }
  // LES FAMILLES de couleur : parties des plus éloignées ; un fond noir et un blanc se séparent par la clarté
  const v = (i) => [L[i] * 0.45, A[i], B[i]], e3 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  const V = idx.filter((i) => !X[i]), ech = V.filter((_, j) => j % Math.max(1, Math.floor(V.length / 3000)) === 0).map(v); if (ech.length < 100) return { change: false, motif: 'vetement_introuvable' };
  let C = [[0, 1, 2].map((c) => rang(ech.map((q) => q[c]), 0.5))];
  const seuil = o.uni ? 19 : 15;
  while (C.length < 7) { const D = ech.map((q) => Math.min(...C.map((c) => e3(q, c)))), l = ech.map((q, j) => j).filter((j) => D[j] > seuil); if (l.length < ech.length * 0.02) break; let m = l[0]; for (const j of l) if (D[j] > D[m]) m = j; C.push(ech[m].slice()); }
  for (let t = 0; t < 8; t++) { const G = C.map(() => [0, 0, 0, 0]); for (const q of ech) { let m = 1e9, z = 0; C.forEach((c, j) => { const e = e3(q, c); if (e < m) { m = e; z = j; } }); for (let c = 0; c < 3; c++) G[z][c] += q[c]; G[z][3]++; } C = C.map((c, j) => (G[j][3] ? [G[j][0] / G[j][3], G[j][1] / G[j][3], G[j][2] / G[j][3]] : c)); }
  const Q = new Int8Array(N).fill(-1), T = C.map(() => 0); for (const i of V) { let m = 1e9, z = 0; const q = v(i); C.forEach((c, j) => { const e = e3(q, c); if (e < m) { m = e; z = j; } }); Q[i] = z; T[z]++; }
  const grandes = T.map((t, j) => j).filter((j) => T[j] > n * 0.1); if (T.filter((t) => t > n * 0.04).length > 4) return { change: false, motif: 'imprime', reflets: 0 };
  // un reflet rejoint la famille neutre la plus présente autour de lui
  if (reflets) { let ntr = grandes.filter((j) => Math.hypot(C[j][1], C[j][2]) < 9); if (!ntr.length) { X.fill(0); reflets = 0; } else { ntr.sort((a, b) => T[b] - T[a]);
    const pr = ntr.map((j) => { const F = new Uint8Array(N); for (const i of V) if (Q[i] === j) F[i] = 1; const un = new Float32Array(N), t = new Uint8Array(N); for (const i of idx) { t[i] = 1; un[i] = F[i]; } return lisser(un, t, 14); });
    // la clarté tranche aussi : un tissu clair à l'ombre ne devient pas un tissu foncé
    for (const i of idx) if (X[i]) { let m = -1e9, z = ntr[0]; ntr.forEach((j, u) => { const s = pr[u][i] - Math.max(0, L[i] - C[j][0] / 0.45) / 40; if (s > m) { m = s; z = j; } }); Q[i] = z; } } }
  const dA = new Float32Array(N), dB = new Float32Array(N), dL = new Float32Array(N), cA = new Float32Array(N), cB = new Float32Array(N), cR = new Float32Array(N); let ecart = 0, pieces = 0;
  for (const j of grandes) {
    const F = new Uint8Array(N), l = []; for (const i of idx) if (Q[i] === j) { F[i] = 1; if (!X[i]) l.push(i); }
    const R = Math.max(3, Math.round(h * 0.022)), a = lisser(A, F, R), b = lisser(B, F, R), clair = rang(l.map((x) => L[x]), 0.6), ref = l.filter((i) => L[i] >= clair);
    const ca = rang(ref.map((i) => A[i]), 0.5), cb = rang(ref.map((i) => B[i]), 0.5);
    const loin = rang(l.map((i) => Math.hypot(a[i] - ca, b[i] - cb)), 0.95);
    // un dégradé voulu, deux tissus voisins : on n'y touche pas
    if (loin > (o.uni ? 13 : 8)) continue;
    if (loin > ecart) ecart = loin;
    const neutre = reflets && Math.hypot(ca, cb) < 9 ? 1 : 0;
    for (const i of idx) if (F[i]) { cA[i] = ca; cB[i] = cb; cR[i] = neutre; const x = X[i] ? 1 : 0.92; dA[i] = (ca - a[i]) * x; dB[i] = (cb - b[i]) * x;
      if (X[i]) { dA[i] = ca - A[i] * 0.05 - a[i] * 0.95; dB[i] = cb - B[i] * 0.05 - b[i] * 0.95; } }
    // DEUX PIÈCES de la même couleur : leur clarté se rejoint, les plis de chacune restent
    if (o.uni && T[j] > n * 0.6) {
      const base = lisser(L, F, Math.max(2, Math.round(h * 0.012))); let m1 = rang(l.map((i) => base[i]), 0.2), m2 = rang(l.map((i) => base[i]), 0.8), y1 = 0, y2 = 0, n1 = 0, n2 = 0;
      for (let t = 0; t < 12; t++) { let s1 = 0, s2 = 0; n1 = n2 = y1 = y2 = 0; const mi = (m1 + m2) / 2; for (const i of l) if (base[i] < mi) { s1 += base[i]; n1++; y1 += (i - i % w) / w; } else { s2 += base[i]; n2++; y2 += (i - i % w) / w; } if (!n1 || !n2) break; m1 = s1 / n1; m2 = s2 / n2; }
      let hy0 = h, hy1 = 0; for (const i of l) { const y = (i - i % w) / w; if (y < hy0) hy0 = y; if (y > hy1) hy1 = y; }
      if (n1 > n * 0.15 && n2 > n * 0.15 && m2 - m1 > 5 && Math.abs(y1 / n1 - y2 / n2) > (hy1 - hy0) * 0.18) {
        pieces = Math.round(m2 - m1); const cible = m1 * 0.4 + m2 * 0.6;   // vers la pièce la mieux éclairée
        for (const i of l) { const t = Math.max(0, Math.min(1, (base[i] - m1) / (m2 - m1))), s = t * t * (3 - 2 * t); dL[i] = ((cible - m1) * (1 - s) + (cible - m2) * s) * 0.9; }
      }
    }
  }
  let utile = 0; for (const i of idx) if (Math.hypot(dA[i], dB[i]) > 2.2 || Math.abs(dL[i]) > 2.5) utile++;
  const mes = { reflets: Math.round(1000 * reflets / n) / 10, ecart: Math.round(ecart * 10) / 10, pieces, part: Math.round(100 * utile / n) };
  if (utile < n * 0.02) return Object.assign({ change: false, motif: 'deja_egale' }, mes);
  // la famille d'un point fin est celle de sa case ; au bord d'une autre famille, la moyenne des cases qui lui ressemblent
  const out = new Uint8ClampedArray(d);
  for (let y = 0; y < H; y++) { const gy = (y + 0.5) * h / H - 0.5, y0 = Math.floor(gy), ty = gy - y0; for (let x = 0; x < W; x++) { const p = (y * W + x) * 4; if (d[p + 3] < 8) continue;
    const q = lab(LIN[d[p]], LIN[d[p + 1]], LIN[d[p + 2]]), r = 70 / (q[0] + 20), qa = q[1] * r, qb = q[2] * r, gx = (x + 0.5) * w / W - 0.5, x0 = Math.floor(gx), tx = gx - x0; let s = 0, a = 0, b = 0, l = 0, ta = 0, tb = 0, tr = 0;
    for (let u = -1; u < 3; u++) for (let z = -1; z < 3; z++) { const X1 = x0 + z, Y1 = y0 + u; if (X1 < 0 || Y1 < 0 || X1 >= w || Y1 >= h) continue; const i = Y1 * w + X1; if (!M[i]) continue;
      const e = Math.hypot((q[0] - L[i]) * 0.45, qa - A[i], qb - B[i]), g = Math.exp(-((z - tx) * (z - tx) + (u - ty) * (u - ty)) * 0.9 - e * e / 130); s += g; a += g * dA[i]; b += g * dB[i]; l += g * dL[i]; ta += g * cA[i]; tb += g * cB[i]; tr += g * cR[i]; }
    if (s < 1e-5) continue; a /= s; b /= s; l /= s;
    // près d'un reflet, un point déjà neutre ne dépasse jamais la teinte du tissu : sinon, un liseré bleu au bord de la capuche
    if (tr > s * 0.3) { const u = ta / s - qa, z = tb / s - qb, m = a * u + b * z, c2 = a * a + b * b; if (c2 > 0.01) { const x = Math.max(0, Math.min(1, m / c2)); a *= x; b *= x; } }
    if (Math.abs(a) + Math.abs(b) + Math.abs(l) < 0.15) continue;
    const L2 = Math.max(0, Math.min(100, q[0] + l)), r2 = (L2 + 20) / 70, a2 = (qa + a) * r2, b2 = (qb + b) * r2, fy = (L2 + 16) / 116, Z1 = fi(fy + a2 / 500) * 0.95047, Z2 = fi(fy), Z3 = fi(fy - b2 / 200) * 1.08883;
    out[p] = Math.round(enc(Z1 * 3.2406 - Z2 * 1.5372 - Z3 * 0.4986)); out[p + 1] = Math.round(enc(-Z1 * 0.9689 + Z2 * 1.8758 + Z3 * 0.0415)); out[p + 2] = Math.round(enc(Z1 * 0.0557 - Z2 * 0.2040 + Z3 * 1.0570)); } }
  return Object.assign({ change: true, data: out }, mes);
}

/* L'APLOMB : la silhouette comparée à son reflet, autour de son meilleur axe. symetrie : 1 = identique ; angle : ce qui la redresse (degrés). */
function aplombPixels(d, W, H) {
  const k = Math.min(1, 220 / Math.max(W, H)), w = Math.max(8, Math.round(W * k)), h = Math.max(8, Math.round(H * k)), P = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(Math.min(H - 1, Math.round((y + 0.5) / k)) * W + Math.min(W - 1, Math.round((x + 0.5) / k))) * 4 + 3] > 128) P.push([x, y]);
  if (P.length < 300) return null;
  let cx = 0, cy = 0; for (const [x, y] of P) { cx += x; cy += y; } cx /= P.length; cy /= P.length;
  const D = 460, O = 230, essai = (deg) => { const t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), G = new Uint8Array(D * D); let n = 0;
    for (const [x, y] of P) for (const [u, v] of [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]]) { const X = x + u - cx, Y = y + v - cy, i = Math.round(X * s + Y * c + O) * D + Math.round(X * c - Y * s + O); if (i >= 0 && i < D * D && !G[i]) { G[i] = 1; n++; } }
    let best = 0; for (let a = -24; a <= 24; a++) { let q = 0; for (let y = 0; y < D; y += 1) { const l = y * D; for (let x = Math.max(0, 2 * O + a - D + 1); x < O + a / 2; x++) if (G[l + x] && G[l + 2 * O + a - x]) q += 2; } const r = q / (2 * n - q); if (r > best) best = r; } return best; };
  const droit = essai(0); let m = droit, ang = 0; for (let a = -8; a <= 8; a += 1) { if (!a) continue; const s = essai(a); if (s > m) { m = s; ang = a; } }
  if (ang) for (const a of [ang - 0.5, ang + 0.5]) { const s = essai(a); if (s > m) { m = s; ang = a; } }
  return { symetrie: Math.round(droit * 1000) / 1000, redresse: Math.round(m * 1000) / 1000, angle: ang };
}
/* Dans la page d'images : une photo détourée, ou sur un fond UNI (fiches déjà en ligne). Sur un décor : { motif: 'decor' }, rien ne change.
   opt.droit : redresser un vêtement franchement penché (jamais un bras plié : la mesure ne tromperait pas l'œil). */
const ACCORDER = `async (donnee, opt) => {
  const accorderPixels = ${accorderPixels.toString()};
  const aplombPixels = ${aplombPixels.toString()};
  try {
    const o = opt || {}, im = new Image(); im.src = donnee; await im.decode();
    const W = im.naturalWidth, H = im.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const id = g.getImageData(0, 0, W, H), px = id.data, bord = [];
    for (let x = 0; x < W; x++) { bord.push(x, (H - 1) * W + x); } for (let y = 1; y < H - 1; y++) { bord.push(y * W, y * W + W - 1); }
    const vide = bord.filter((i) => px[i * 4 + 3] < 20).length, transparent = vide > bord.length * 0.5;
    let fond = null; const m = new Uint8ClampedArray(px);
    if (!transparent) {
      const med = (k) => { const l = bord.map((i) => px[i * 4 + k]).sort((a, b) => a - b); return l[l.length >> 1]; }; fond = [med(0), med(1), med(2)];
      const e = (i) => Math.abs(px[i * 4] - fond[0]) + Math.abs(px[i * 4 + 1] - fond[1]) + Math.abs(px[i * 4 + 2] - fond[2]);
      if (bord.filter((i) => e(i) <= 18).length < bord.length * 0.9) return { motif: 'decor' };
      const vu = new Uint8Array(W * H), pile = []; for (const i of bord) if (!vu[i] && e(i) <= 12) { vu[i] = 1; pile.push(i); }
      while (pile.length) { const i = pile.pop(), x = i % W; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < W * H && !vu[j] && e(j) <= 12) { vu[j] = 1; pile.push(j); } }
      for (let i = 0; i < W * H; i++) if (vu[i] || e(i) <= 2) m[i * 4 + 3] = 0;
    }
    const a = aplombPixels(m, W, H), r = accorderPixels(m, W, H, o);
    const angle = o.droit && a && Math.abs(a.angle) >= 1 && a.redresse >= 0.86 && a.redresse - a.symetrie >= 0.02 ? a.angle : 0;
    const dit = { transparent, reflets: r.reflets || 0, ecart: r.ecart || 0, pieces: r.pieces || 0, part: r.part || 0, motif: r.motif || '', angle, symetrie: a ? (angle ? a.redresse : a.symetrie) : null };
    if (!r.change && !angle) return dit;
    if (r.change) { for (let i = 0; i < W * H; i++) if (m[i * 4 + 3]) { px[i * 4] = r.data[i * 4]; px[i * 4 + 1] = r.data[i * 4 + 1]; px[i * 4 + 2] = r.data[i * 4 + 2]; } g.putImageData(id, 0, 0); }
    let S = c;
    if (angle) {
      const t = angle * Math.PI / 180, co = Math.cos(t), si = Math.sin(t); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (m[(y * W + x) * 4 + 3] > 40) { const X = x * co - y * si, Y = x * si + y * co; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
      const k = Math.min(1, W * 0.96 / (x1 - x0), H * 0.96 / (y1 - y0)); S = document.createElement('canvas'); S.width = W; S.height = H; const q = S.getContext('2d'); q.imageSmoothingQuality = 'high';
      if (fond) { q.fillStyle = 'rgb(' + fond + ')'; q.fillRect(0, 0, W, H); }
      q.setTransform(k * co, k * si, -k * si, k * co, W / 2 - k * (x0 + x1) / 2, H / 2 - k * (y0 + y1) / 2); q.drawImage(c, 0, 0);
    }
    return Object.assign(dit, { image: S.toDataURL('image/png'), motif: '' });
  } catch (e) { return { err: String((e && e.message) || e) }; }
}`;
/* ══ LE VÊTEMENT PORTÉ, DE LA COULEUR DE SA PIÈCE (2026-12-29, sa capture : « les couleurs de l'article décomposé sont bonnes, mais pas sur
   le mannequin ») ══ La photo d'origine, à l'éclairage inégal, était un mauvais modèle ; la pièce isolée est éclairée également. d : le
   vêtement porté, seul (détouré) ; r : la pièce, seule. La teinte LENTE devient celle de la pièce, la clarté s'en approche ; plis, grain et
   métal restent. Une pièce à plusieurs couleurs, ou un vêtement trop loin d'elle (masque trompé) : rien ne change. */
function teindrePixels(d, W, H, r, RW, RH) {
  const LIN = new Float64Array(256); for (let i = 0; i < 256; i++) { const v = i / 255; LIN[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  const f = (u) => (u > 0.008856 ? Math.cbrt(u) : 7.787 * u + 16 / 116), fi = (t) => (t > 0.206893 ? t * t * t : (t - 16 / 116) / 7.787);
  const enc = (u) => { u = u <= 0 ? 0 : (u >= 1 ? 1 : u); return 255 * (u <= 0.0031308 ? 12.92 * u : 1.055 * Math.pow(u, 1 / 2.4) - 0.055); };
  const lab = (R, G, B) => { const x = f((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047), y = f(R * 0.2126 + G * 0.7152 + B * 0.0722), z = f((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
  const med = (l, p) => { const s = Float64Array.from(l).sort(); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * (p == null ? 0.5 : p)))] : 0; };
  // une image réduite : clarté, et teinte rapportée à la clarté
  const petite = (px, W0, H0, cote) => { const k = Math.min(1, cote / Math.max(W0, H0)), w = Math.max(8, Math.round(W0 * k)), h = Math.max(8, Math.round(H0 * k)), T = new Float64Array(w * h * 4);
    for (let y = 0; y < H0; y++) { const Y = Math.min(h - 1, Math.floor(y * h / H0)); for (let x = 0; x < W0; x++) { const p = (y * W0 + x) * 4; if (px[p + 3] < 200) continue; const q = (Y * w + Math.min(w - 1, Math.floor(x * w / W0))) * 4; T[q] += LIN[px[p]]; T[q + 1] += LIN[px[p + 1]]; T[q + 2] += LIN[px[p + 2]]; T[q + 3]++; } }
    const plein = (W0 / w) * (H0 / h), l = [], L = new Float32Array(w * h), A = new Float32Array(w * h), B = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) { const c = T[i * 4 + 3]; if (c < plein * 0.6) continue; const q = lab(T[i * 4] / c, T[i * 4 + 1] / c, T[i * 4 + 2] / c), z = 70 / (q[0] + 20); L[i] = q[0]; A[i] = q[1] * z; B[i] = q[2] * z; l.push(i); }
    return { w, h, l, L, A, B }; };
  const P = petite(r, RW, RH, 220), V = petite(d, W, H, 300); if (P.l.length < 300 || V.l.length < 300) return { change: false, motif: 'vetement_introuvable' };
  const at = (X, l) => l.map((i) => X[i]), a0 = med(at(P.A, P.l)), b0 = med(at(P.B, P.l)), L0 = med(at(P.L, P.l));
  let autre = 0; for (const i of P.l) if (Math.hypot(P.A[i] - a0, P.B[i] - b0) > 11 || Math.abs(P.L[i] - L0) > 27) autre++;
  if (autre > P.l.length * 0.14) return { change: false, motif: 'plusieurs_couleurs', autre: Math.round(100 * autre / P.l.length) };
  const a1 = med(at(V.A, V.l)), b1 = med(at(V.B, V.l)), sur = V.l.filter((i) => Math.hypot(V.A[i] - a1, V.B[i] - b1) < 15);   // un bijou, un bouton doré n'en sont pas
  const L1 = med(at(V.L, sur)), ec = Math.hypot(a1 - a0, b1 - b0);
  if (ec > 26 || Math.abs(L1 - L0) > 32 || sur.length < V.l.length * 0.6) return { change: false, motif: 'trop_loin', ecart: Math.round(ec) };
  const { w, h } = V, N = w * h, F = new Float32Array(N); for (const i of sur) F[i] = 1;
  const flou = (X, R) => { const pas = (Y, hz) => { const Z = new Float64Array(N), a = hz ? h : w, b = hz ? w : h; for (let u = 0; u < a; u++) { const q = (t) => (hz ? u * w + t : t * w + u); let s = 0; for (let t = 0; t < Math.min(b, R); t++) s += Y[q(t)]; for (let t = 0; t < b; t++) { if (t + R < b) s += Y[q(t + R)]; if (t - R - 1 >= 0) s -= Y[q(t - R - 1)]; Z[q(t)] = s; } } return Z; };
    let n = new Float64Array(N), p = new Float64Array(N); for (let i = 0; i < N; i++) { n[i] = X[i] * F[i]; p[i] = F[i]; } for (let z = 0; z < 2; z++) { n = pas(pas(n, true), false); p = pas(pas(p, true), false); }
    const Z = new Float32Array(N); for (let i = 0; i < N; i++) Z[i] = p[i] > 1e-6 ? n[i] / p[i] : NaN; return Z; };
  const R1 = Math.max(3, Math.round(h * 0.012)), A2 = flou(V.A, R1), B2 = flou(V.B, R1), L2 = flou(V.L, Math.max(6, Math.round(h * 0.05)));
  const gl = Math.max(-24, Math.min(24, (L0 - L1) * 0.9)), out = new Uint8ClampedArray(d);
  const lire = (X, gx, gy, repli) => { const x0 = Math.max(0, Math.min(w - 2, Math.floor(gx))), y0 = Math.max(0, Math.min(h - 2, Math.floor(gy))), tx = Math.max(0, Math.min(1, gx - x0)), ty = Math.max(0, Math.min(1, gy - y0)); let s = 0, p = 0;
    for (const [i, q] of [[y0 * w + x0, (1 - tx) * (1 - ty)], [y0 * w + x0 + 1, tx * (1 - ty)], [(y0 + 1) * w + x0, (1 - tx) * ty], [(y0 + 1) * w + x0 + 1, tx * ty]]) if (X[i] === X[i]) { s += X[i] * q; p += q; } return p > 1e-4 ? s / p : repli; };
  for (let y = 0; y < H; y++) { const gy = (y + 0.5) * h / H - 0.5; for (let x = 0; x < W; x++) { const p = (y * W + x) * 4; if (d[p + 3] < 4) continue; const gx = (x + 0.5) * w / W - 0.5;
    const q = lab(LIN[d[p]], LIN[d[p + 1]], LIN[d[p + 2]]), z = 70 / (q[0] + 20), qa = q[1] * z, qb = q[2] * z, sa = lire(A2, gx, gy, a1), sb = lire(B2, gx, gy, b1), sl = lire(L2, gx, gy, L1);
    const e = Math.hypot(qa - sa, qb - sb), k = e < 13 ? 1 : Math.max(0, 1 - (e - 13) / 9);
    const Ln = Math.max(0, Math.min(100, q[0] + k * (gl * Math.min(1, q[0] / 12) + (L1 - sl) * 0.4))), zn = (Ln + 20) / 70, a = (qa + (a0 - sa) * k * 0.97) * zn, b = (qb + (b0 - sb) * k * 0.97) * zn, fy = (Ln + 16) / 116, X = fi(fy + a / 500) * 0.95047, Y = fi(fy), Z = fi(fy - b / 200) * 1.08883;
    out[p] = Math.round(enc(X * 3.2406 - Y * 1.5372 - Z * 0.4986)); out[p + 1] = Math.round(enc(-X * 0.9689 + Y * 1.8758 + Z * 0.0415)); out[p + 2] = Math.round(enc(X * 0.0557 - Y * 0.2040 + Z * 1.0570)); } }
  return { change: true, data: out, ecart: Math.round(ec * 10) / 10, clarte: Math.round(L0 - L1) };
}
const TEINDRE = `async (porte, piece) => { const teindrePixels = ${teindrePixels.toString()};
  try {
    const lire = async (s) => { const im = new Image(); im.src = s; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return { c, g, id: g.getImageData(0, 0, c.width, c.height) }; };
    const v = await lire(porte), p = await lire(piece), r = teindrePixels(v.id.data, v.c.width, v.c.height, p.id.data, p.c.width, p.c.height);
    if (!r.change) return r;
    v.id.data.set(r.data); v.g.putImageData(v.id, 0, 0); return { image: v.c.toDataURL('image/png'), ecart: r.ecart, clarte: r.clarte };
  } catch (e) { return { motif: 'photo_illisible' }; }
}`;
/* ══ LES VUES D'UN MÊME VÊTEMENT, DE LA MÊME COULEUR (2026-12-29, sa capture : denim bleu de face, gris de côté) ══ Chaque photo suivait la
   couleur de SA photo d'origine : deux éclairages, deux denims. d : la vue à accorder ; r : la vue de face. Les tissus des deux images sont
   regroupés par couleur ; UN tissu différent, et un seul resté sans pareil de face, prend la teinte et la clarté de celui-ci. Dans le doute
   (deux tissus différents, un dos vraiment d'une autre couleur, un écart trop grand), rien ne change. */
function accorderVuesPixels(d, W, H, r, RW, RH) {
  const LIN = new Float64Array(256); for (let i = 0; i < 256; i++) { const v = i / 255; LIN[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  const f = (u) => (u > 0.008856 ? Math.cbrt(u) : 7.787 * u + 16 / 116), fi = (t) => (t > 0.206893 ? t * t * t : (t - 16 / 116) / 7.787);
  const enc = (u) => { u = u <= 0 ? 0 : (u >= 1 ? 1 : u); return 255 * (u <= 0.0031308 ? 12.92 * u : 1.055 * Math.pow(u, 1 / 2.4) - 0.055); };
  const lab = (R, G, B) => { const x = f((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047), y = f(R * 0.2126 + G * 0.7152 + B * 0.0722), z = f((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
  // une image réduite, le fond blanc et le vide écartés ; teinte rapportée à la clarté
  const petite = (px, W0, H0) => { const k = Math.min(1, 260 / Math.max(W0, H0)), w = Math.max(8, Math.round(W0 * k)), h = Math.max(8, Math.round(H0 * k)), T = new Float64Array(w * h * 4), l = [];
    for (let y = 0; y < H0; y++) { const Y = Math.min(h - 1, Math.floor(y * h / H0)); for (let x = 0; x < W0; x++) { const p = (y * W0 + x) * 4; if (px[p + 3] < 200 || Math.min(px[p], px[p + 1], px[p + 2]) > 250) continue; const q = (Y * w + Math.min(w - 1, Math.floor(x * w / W0))) * 4; T[q] += LIN[px[p]]; T[q + 1] += LIN[px[p + 1]]; T[q + 2] += LIN[px[p + 2]]; T[q + 3]++; } }
    const plein = (W0 / w) * (H0 / h), P = new Float32Array(w * h * 3);
    for (let i = 0; i < w * h; i++) { const c = T[i * 4 + 3]; if (c < plein * 0.6) continue; const q = lab(T[i * 4] / c, T[i * 4 + 1] / c, T[i * 4 + 2] / c), z = 70 / (q[0] + 20); P[i * 3] = q[0]; P[i * 3 + 1] = q[1] * z; P[i * 3 + 2] = q[2] * z; l.push(i); }
    return { w, h, l, P }; };
  const D2 = (a, b) => Math.hypot((a[0] - b[0]) * 0.55, (a[1] - b[1]) * 1.6, (a[2] - b[2]) * 1.6), teinte = (a, b) => Math.hypot(a[1] - b[1], a[2] - b[2]);
  // les tissus : moyennes mobiles, puis les groupes voisins réunis ; sous 7 % (cordon, zip, bouton), pas un tissu
  const tissus = (X) => { const at = (i) => [X.P[i * 3], X.P[i * 3 + 1], X.P[i * 3 + 2]], pas = Math.max(1, Math.floor(X.l.length / 9000)), V = X.l.filter((_, k) => k % pas === 0).map(at); let C = [V[V.length >> 1]];
    while (C.length < 6) { let m = -1, bi = null; const S = V.map((v) => [Math.min(...C.map((c) => D2(v, c))), v]).sort((a, b) => a[0] - b[0]); bi = S[Math.floor(S.length * 0.97)]; m = bi[0]; if (m < 9) break; C.push(bi[1]); }
    let n = []; const tour = () => { const s = C.map(() => [0, 0, 0, 0]); for (const v of V) { let b = 0, e = 1e9; C.forEach((c, j) => { const q = D2(v, c); if (q < e) { e = q; b = j; } }); const t = s[b]; t[0] += v[0]; t[1] += v[1]; t[2] += v[2]; t[3]++; }
      n = s.map((t) => t[3] / V.length); C = C.map((c, j) => (s[j][3] ? [s[j][0] / s[j][3], s[j][1] / s[j][3], s[j][2] / s[j][3]] : c)); };
    for (let z = 0; z < 12; z++) tour();
    for (;;) { let a = -1, b = -1, e = 11.5; for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) { const q = Math.hypot((C[i][0] - C[j][0]) * 0.4, teinte(C[i], C[j]) * 1.6); if (q < e) { e = q; a = i; b = j; } } if (a < 0) break;
      const t = n[a] + n[b] || 1; C[a] = [0, 1, 2].map((k) => (C[a][k] * n[a] + C[b][k] * n[b]) / t); n[a] += n[b]; C.splice(b, 1); n.splice(b, 1); }
    return C.map((c, j) => ({ c, part: n[j] })).sort((x, y) => y.part - x.part); };
  const Vd = petite(d, W, H), Vr = petite(r, RW, RH); if (Vd.l.length < 300 || Vr.l.length < 300) return { change: false, motif: 'vetement_introuvable' };
  const Td = tissus(Vd), Tr = tissus(Vr), G = Td.filter((x) => x.part >= 0.07), R = Tr.filter((x) => x.part >= 0.07), dit = { tissus: G.map((x) => x.c.map(Math.round).concat(Math.round(x.part * 100))), face: R.map((x) => x.c.map(Math.round).concat(Math.round(x.part * 100))) };
  const non = (motif) => Object.assign({ change: false, motif }, dit), pareil = (a, b) => teinte(a, b) < 4.5 && Math.abs(a[0] - b[0]) < 16;
  // chaque tissu avec son pareil le plus proche, une seule fois
  const pris = new Set(), seuls = [];
  for (const x of G) { let b = null, e = 1e9; for (const y of R) if (!pris.has(y) && pareil(x.c, y.c) && D2(x.c, y.c) < e) { e = D2(x.c, y.c); b = y; } if (b) pris.add(b); else seuls.push(x); }
  if (!seuls.length) return non('deja_pareilles');
  // (2026-12-29, sa capture : la photo 8 restée grise) sur une image nette, un denim a DEUX tons (moyen, foncé) : de la même teinte, c'est un seul tissu
  const fondre = (l) => { const n = l.reduce((a, x) => a + x.part, 0); return { c: [0, 1, 2].map((k) => l.reduce((a, x) => a + x.c[k] * x.part, 0) / n), part: n, tons: l.map((x) => x.c) }; };
  const memes = (l) => l.every((x) => l.every((y) => teinte(x.c, y.c) < 8.5 && Math.abs(x.c[0] - y.c[0]) < 40));
  if (!memes(seuls)) return non('plusieurs_ecarts');
  let libres = R.filter((y) => !pris.has(y)).sort((x, y) => y.part - x.part); if (!libres.length) return non('autre_tissu');
  if (!memes(libres)) { if (libres[0].part < 2.5 * libres.slice(1).reduce((a, x) => a + x.part, 0)) return non('ambigu'); libres = [libres[0]]; }   // une ombre, un reflet : petit à côté du tissu
  const t = fondre(seuls), u = fondre(libres), ec = teinte(t.c, u.c), dl = u.c[0] - t.c[0], ct = Math.hypot(t.c[1], t.c[2]), cu = Math.hypot(u.c[1], u.c[2]);
  if (ec > 22 || Math.abs(dl) > 24) return non('trop_loin');
  // deux vraies couleurs différentes (vert et bordeaux) ne sont pas une affaire d'éclairage ; un gris et un bleu, oui
  if (ct > 9 && cu > 9 && (t.c[1] * u.c[1] + t.c[2] * u.c[2]) / (ct * cu) < 0.72) return non('autre_couleur');
  const { w, h } = Vd, N = w * h, autres = Td.filter((x) => seuls.indexOf(x) < 0 && x.part >= 0.02).map((x) => x.c), haut = Math.max(...t.tons.map((c) => c[0])), plusClair = autres.some((c) => c[0] > haut + 12),
    // l'ombre d'un tissu clair descend vers le tissu sombre : entre les deux, le doute va au clair
    pour = (v) => { const a = Math.min(...t.tons.map((c) => D2(v, c))) * (plusClair && v[0] > haut + 5 ? 2.2 : 1); let o = 1e9; for (const c of autres) o = Math.min(o, D2(v, c)); return o > 1e8 ? (a < 30 ? 1 : 0) : Math.max(0, Math.min(1, 0.5 + 2.2 * (o - a) / (o + a + 1e-6))); };
  // un pli ombragé du tissu clair ressemble au tissu sombre : c'est le VOISINAGE qui dit dans quel tissu on est
  let M = new Float64Array(N), K = new Float64Array(N); for (const i of Vd.l) { M[i] = pour([Vd.P[i * 3], Vd.P[i * 3 + 1], Vd.P[i * 3 + 2]]); K[i] = 1; }
  const flou = (X, q) => { for (const hz of [true, false]) { const Z = new Float64Array(N), a = hz ? h : w, b = hz ? w : h; for (let v = 0; v < a; v++) { const at = (z) => (hz ? v * w + z : z * w + v); let s = 0; for (let z = 0; z < Math.min(b, q); z++) s += X[at(z)]; for (let z = 0; z < b; z++) { if (z + q < b) s += X[at(z + q)]; if (z - q - 1 >= 0) s -= X[at(z - q - 1)]; Z[at(z)] = s; } } X = Z; } return X; };
  const q = Math.max(2, Math.round(h * 0.014)); const Vm = [0, 1, 2].map((k) => { const X = new Float64Array(N); for (const i of Vd.l) X[i] = Vd.P[i * 3 + k]; return flou(X, q); }); M = flou(M, q); K = flou(K, q); const F = new Float32Array(N), Zn = new Float32Array(N), sur = new Uint8Array(N), pile = []; for (let i = 0; i < N; i++) { Zn[i] = K[i] > 0.5 ? Math.min(M[i] / K[i], pour(Vm.map((X) => X[i] / K[i]))) : 0;   // point par point ET en moyenne
    if (Zn[i] > 0.85) { sur[i] = 1; pile.push(i); } }
  // seulement ce qui touche une zone CERTAINE du tissu : l'ombre d'une manche blanche n'en est pas
  while (pile.length) { const i = pile.pop(), x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < N && !sur[j] && Zn[j] > 0.42) { sur[j] = 1; pile.push(j); } }
  for (let i = 0; i < N; i++) { let v = sur[i]; if (!v) { const x = i % w; v = (x && sur[i - 1]) || (x < w - 1 && sur[i + 1]) || (i >= w && sur[i - w]) || (i + w < N && sur[i + w]) ? 1 : 0; } if (!v) continue; const s = Math.max(0, Math.min(1, (Zn[i] - 0.36) / 0.26)); F[i] = s * s * (3 - 2 * s); }
  const lire = (gx, gy) => { const x0 = Math.max(0, Math.min(w - 2, Math.floor(gx))), y0 = Math.max(0, Math.min(h - 2, Math.floor(gy))), tx = Math.max(0, Math.min(1, gx - x0)), ty = Math.max(0, Math.min(1, gy - y0)), o = y0 * w + x0; return (F[o] * (1 - tx) + F[o + 1] * tx) * (1 - ty) + (F[o + w] * (1 - tx) + F[o + w + 1] * tx) * ty; };
  const out = new Uint8ClampedArray(d), da = u.c[1] - t.c[1], db = u.c[2] - t.c[2]; let touche = 0;
  for (let y = 0; y < H; y++) { const gy = (y + 0.5) * h / H - 0.5; for (let x = 0; x < W; x++) { const p = (y * W + x) * 4; if (d[p + 3] < 4 || Math.min(d[p], d[p + 1], d[p + 2]) > 250) continue;
    const n = lire((x + 0.5) * w / W - 0.5, gy); if (n < 0.02) continue; const c = lab(LIN[d[p]], LIN[d[p + 1]], LIN[d[p + 2]]), z = 70 / (c[0] + 20), a0 = c[1] * z, b0 = c[2] * z;
    // une pièce de métal, un fil de couleur : trop loin des tissus, laissés ; une surpiqûre claire suit à moitié
    const e = Math.hypot(a0 - t.c[1], b0 - t.c[2]), k = n * (e < 12 ? 1 : Math.max(0, 1 - (e - 12) / 8)); if (k < 0.02) continue; touche++;
    const Ln = Math.max(0, Math.min(100, c[0] + k * dl * 0.9 * Math.min(1, c[0] / 14) * Math.min(1, (100 - c[0]) / 30))), s = (Ln + 20) / 70, a = (a0 + da * k * 0.97) * s, b = (b0 + db * k * 0.97) * s, fy = (Ln + 16) / 116, X = fi(fy + a / 500) * 0.95047, Y = fi(fy), Z = fi(fy - b / 200) * 1.08883;
    out[p] = Math.round(enc(X * 3.2406 - Y * 1.5372 - Z * 0.4986)); out[p + 1] = Math.round(enc(-X * 0.9689 + Y * 1.8758 + Z * 0.0415)); out[p + 2] = Math.round(enc(X * 0.0557 - Y * 0.2040 + Z * 1.0570)); } }
  return Object.assign({ change: true, data: out, ecart: Math.round(ec * 10) / 10, clarte: Math.round(dl) }, dit);
}
const ACCORDER_VUES = `async (vue, face) => { const accorderVuesPixels = ${accorderVuesPixels.toString()};
  try {
    const lire = async (s) => { const im = new Image(); im.src = s; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return { c, g, id: g.getImageData(0, 0, c.width, c.height) }; };
    const v = await lire(vue), p = await lire(face), r = accorderVuesPixels(v.id.data, v.c.width, v.c.height, p.id.data, p.c.width, p.c.height);
    if (!r.change) return r;
    v.id.data.set(r.data); v.g.putImageData(v.id, 0, 0); return { image: v.c.toDataURL('image/png'), ecart: r.ecart, clarte: r.clarte };
  } catch (e) { return { err: 'photo_illisible' }; }
}`;
// une pièce DRAPÉE garde la pose de sa photo (tnb-proxy.php tnb_est_drape, le même)
function estDrape(v) {
  let s = String(v || ''); const m = /^([a-z]+) \(/.exec(s); if (m) s = m[1]; else if (s.indexOf('set of') === 0) return false;
  return /shawl|poncho|cape\b|stole|scarf|wrap\b|ch[âa]le|[ée]tole|foulard|[ée]char?p+es?(?![a-zé])|pashmina/i.test(s);
}
/* LE DERNIER MOT EST À L'ORIGINAL (2027-01-01, sa capture : un satin champagne rendu pâle et mat, « les couleurs ne sont pas fidèles »).
   L'accord haut/bas d'un ensemble « d'une seule couleur » prenait les reflets et les ombres du satin pour deux pièces : plus clair, lustre
   écrasé, APRÈS la correction de couleur. Ici un SEUL réglage pour tout le vêtement (clarté, contraste, teinte) : haut et bas restent accordés
   entre eux. Un vêtement à plusieurs couleurs n'est pas calé ainsi (plusieurs_couleurs). reste : l'écart final (clarté, teinte). */
function calerPixels(s, d) {
  const LIN = new Float64Array(256); for (let i = 0; i < 256; i++) { const v = i / 255; LIN[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  const f = (u) => (u > 0.008856 ? Math.cbrt(u) : 7.787 * u + 16 / 116), fi = (t) => (t > 0.206893 ? t * t * t : (t - 16 / 116) / 7.787);
  const enc = (u) => { u = u <= 0 ? 0 : (u >= 1 ? 1 : u); return 255 * (u <= 0.0031308 ? 12.92 * u : 1.055 * Math.pow(u, 1 / 2.4) - 0.055); };
  const lab = (r, g, b) => { const R = LIN[r], G = LIN[g], B = LIN[b], x = f((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047), y = f(R * 0.2126 + G * 0.7152 + B * 0.0722), z = f((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
  const mesure = (px) => { const n = px.length / 4, pas = Math.max(1, Math.floor(n / 90000)), T = [[], [], []]; for (let i = 0; i < n; i += pas) { if (px[i * 4 + 3] < 230) continue; const q = lab(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]); for (let c = 0; c < 3; c++) T[c].push(q[c]); }
    if (T[0].length < 300) return null; T.forEach((t) => t.sort((a, b) => a - b)); const r = (c, p) => T[c][Math.min(T[c].length - 1, Math.floor(T[c].length * p))];
    return { L: r(0, 0.5), a: r(1, 0.5), b: r(2, 0.5), large: r(0, 0.9) - r(0, 0.1), teintes: Math.max(r(1, 0.9) - r(1, 0.1), r(2, 0.9) - r(2, 0.1)) }; };
  const S = mesure(s), R = mesure(d); if (!S || !R) return { change: false, motif: 'vetement_introuvable' };
  const ecart = (x) => ({ clarte: Math.round(Math.abs(x.L - S.L) * 10) / 10, teinte: Math.round(Math.hypot(x.a - S.a, x.b - S.b) * 10) / 10 }), avant = ecart(R);
  if (S.teintes > 22 || R.teintes > 22) return { change: false, motif: 'plusieurs_couleurs' };
  const k = Math.max(0.85, Math.min(1.45, S.large / Math.max(4, R.large))), dL = Math.max(-22, Math.min(22, S.L - R.L)), da = S.a - R.a, db = S.b - R.b;
  // une teinte franchement autre : ce n'est pas un réglage, c'est une autre couleur (ou un mauvais masque) — dit, jamais forcé
  if (Math.hypot(da, db) > 28) return { change: false, motif: 'teinte_trop_loin', avant, reste: avant };
  if (Math.abs(dL) < 1.5 && Math.hypot(da, db) < 1.5 && Math.abs(k - 1) < 0.08) return { change: false, motif: 'deja_fidele', avant, reste: avant };
  const out = new Uint8ClampedArray(d), vus = new Map();
  for (let p = 0; p < d.length; p += 4) { if (d[p + 3] < 8) continue; const cle = d[p] << 16 | d[p + 1] << 8 | d[p + 2]; let z = vus.get(cle);
    if (!z) { const q = lab(d[p], d[p + 1], d[p + 2]), L = Math.max(0, Math.min(100, R.L + dL + (q[0] - R.L) * k)), w = Math.min(1, L / Math.max(1, S.L)), fy = (L + 16) / 116, X = fi(fy + (q[1] + da * w) / 500) * 0.95047, Y = fi(fy), Z = fi(fy - (q[2] + db * w) / 200) * 1.08883;
      z = [Math.round(enc(X * 3.2406 - Y * 1.5372 - Z * 0.4986)), Math.round(enc(-X * 0.9689 + Y * 1.8758 + Z * 0.0415)), Math.round(enc(X * 0.0557 - Y * 0.2040 + Z * 1.0570))]; vus.set(cle, z); }
    out[p] = z[0]; out[p + 1] = z[1]; out[p + 2] = z[2]; }
  return { change: true, data: out, avant, reste: ecart(mesure(out)) };
}
const CALER = `async (source, rendu) => { const calerPixels = ${calerPixels.toString()};
  try { const lire = async (u) => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return { c, g, id: g.getImageData(0, 0, c.width, c.height) }; };
    const s = await lire(source), d = await lire(rendu), r = calerPixels(s.id.data, d.id.data), dit = { motif: r.motif || '', avant: r.avant || null, reste: r.reste || null };
    if (r.change) { d.id.data.set(r.data); d.g.putImageData(d.id, 0, 0); dit.image = d.c.toDataURL('image/png'); } return dit;
  } catch (e) { return { err: String((e && e.message) || e) }; } }`;

module.exports = { calerPixels, CALER, accorderVuesPixels, ACCORDER_VUES, teindrePixels, TEINDRE, accorderPixels, aplombPixels, ACCORDER, estDrape };
