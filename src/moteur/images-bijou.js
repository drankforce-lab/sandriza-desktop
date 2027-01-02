'use strict';
/* ══ LE BIJOU EN HD, AU POSTE (2026-12-31) ══
   Deux gestes gratuits autour de la génération payante (domaines/studio.js, bijouHD) :
   1. PREPARER : le bijou recadré de près d'après son détourage — sur une photo de fournisseur il occupe souvent le tiers du cadre ;
   2. ACCORDER : la couleur du métal ramenée à celle de la photo d'origine. Le modèle rend l'or trop pâle (mesuré sur ACC-000002 :
      b* 38 au lieu de 46) ; on décale a* et b* par tranche de clarté, sur les seuls pixels de la teinte du métal. */

/* PURE (éprouvée hors navigateur par tools/banc-bijou-hd.js) : modifie R en place. S = original détouré, R = rendu, en RGBA. */
function accorderMetal(S, R, seuil) {
  // seuil : la saturation à partir de laquelle un pixel est du métal — plus haute sur un fond de pierre, qu'on ne doit ni mesurer ni teinter
  const mini = seuil > 18 ? seuil : 18, bas = seuil > 18 ? seuil : 14;
  const LN = new Float64Array(256); for (let i = 0; i < 256; i++) { const v = i / 255; LN[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  const f = (u) => (u > 0.008856 ? Math.cbrt(u) : 7.787 * u + 16 / 116), g = (u) => (u > 0.2068966 ? u * u * u : (u - 16 / 116) / 7.787);
  const lab = (p, i, o) => { const r = LN[p[i]], v = LN[p[i + 1]], b = LN[p[i + 2]];
    const X = f((r * 0.4124 + v * 0.3576 + b * 0.1805) / 0.95047), Y = f(r * 0.2126 + v * 0.7152 + b * 0.0722), Z = f((r * 0.0193 + v * 0.1192 + b * 0.9505) / 1.08883);
    o[0] = 116 * Y - 16; o[1] = 500 * (X - Y); o[2] = 200 * (Y - Z); };
  const gam = (u) => { const v = u <= 0.0031308 ? 12.92 * u : 1.055 * Math.pow(u, 1 / 2.4) - 0.055; return v <= 0 ? 0 : (v >= 1 ? 255 : Math.round(v * 255)); };
  const ecart = (h, t) => { const d = Math.abs(h - t); return d > 180 ? 360 - d : d; }, deg = (a, b) => (Math.atan2(b, a) * 180 / Math.PI + 360) % 360;
  const o = [0, 0, 0], H = new Float64Array(36); let opaques = 0;
  const pasS = Math.max(1, Math.floor(S.length / 4 / 400000)) * 4, pasR = Math.max(1, Math.floor(R.length / 4 / 400000)) * 4;
  for (let i = 0; i < S.length; i += pasS) { if (S[i + 3] < 200) continue; opaques++; lab(S, i, o); if (Math.hypot(o[1], o[2]) > 18) H[Math.floor(deg(o[1], o[2]) / 10) % 36]++; }
  if (opaques < 200) return { motif: 'original_illisible' };
  let pic = 0, val = -1; for (let k = 0; k < 36; k++) { const v = H[(k + 35) % 36] + H[k] + H[(k + 1) % 36]; if (v > val) { val = v; pic = k; } }
  // argent, acier, perles, ou plusieurs couleurs : aucune teinte ne domine, on ne touche à rien
  if (val / opaques < 0.35) return { motif: 'sans_teinte_dominante' };
  const teinte = pic * 10 + 5, N = 12, L0 = 35, L1 = 92, pasL = (L1 - L0) / (N - 1), med = (l) => { l.sort((x, y) => x - y); return l[l.length >> 1]; };
  const courbe = (P, pas, alpha) => {
    const A = [], B = [], ga = [], gb = []; for (let k = 0; k < N; k++) { A.push([]); B.push([]); }
    for (let i = 0; i < P.length; i += pas) {
      if (alpha && P[i + 3] < 200) continue; lab(P, i, o);
      if (Math.hypot(o[1], o[2]) < mini || ecart(deg(o[1], o[2]), teinte) > 30) continue;
      ga.push(o[1]); gb.push(o[2]);
      const k = Math.round((o[0] - L0) / pasL); if (k >= 0 && k < N) { A[k].push(o[1]); B[k].push(o[2]); }
    }
    return { n: ga.length, a: A.map((l) => (l.length > 60 ? med(l) : null)), b: B.map((l) => (l.length > 60 ? med(l) : null)), ma: ga.length ? med(ga) : 0, mb: gb.length ? med(gb) : 0 };
  };
  const cs = courbe(S, pasS, true), cr = courbe(R, pasR, false);
  if (cs.n < 200 || cr.n < 200) return { motif: 'metal_introuvable' };
  // le décalage par tranche ; une tranche vide prend la plus proche ; jamais plus de 14
  const dec = (x, y) => { const d = x.map((v, k) => (v == null || y[k] == null ? null : Math.max(-14, Math.min(14, v - y[k]))));
    return d.map((v, k) => { if (v != null) return v; for (let q = 1; q < N; q++) { const u = d[k - q], w = d[k + q]; if (u != null) return u; if (w != null) return w; } return 0; }); };
  const da = dec(cs.a, cr.a), db = dec(cs.b, cr.b), lisse = (x) => (x <= 0 ? 0 : (x >= 1 ? 1 : x * x * (3 - 2 * x)));
  for (let i = 0; i < R.length; i += 4) {
    lab(R, i, o); const c = Math.hypot(o[1], o[2]); if (c < bas) continue;   // le fond blanc et l'ombre au sol
    const w = lisse((c - bas) / 12) * lisse((48 - ecart(deg(o[1], o[2]), teinte)) / 16); if (!w) continue;
    const t = Math.max(0, Math.min(N - 1.0001, (o[0] - L0) / pasL)), k = Math.floor(t), r = t - k;
    const a = o[1] + w * (da[k] * (1 - r) + da[k + 1] * r), b = o[2] + w * (db[k] * (1 - r) + db[k + 1] * r);
    const fy = (o[0] + 16) / 116, X = g(fy + a / 500) * 0.95047, Y = g(fy), Z = g(fy - b / 200) * 1.08883;
    R[i] = gam(3.2406 * X - 1.5372 * Y - 0.4986 * Z); R[i + 1] = gam(-0.9689 * X + 1.8758 * Y + 0.0415 * Z); R[i + 2] = gam(0.0557 * X - 0.2040 * Y + 1.0570 * Z);
  }
  const fin = courbe(R, pasR, false), dist = (x) => Math.round(Math.hypot(x.ma - cs.ma, x.mb - cs.mb) * 10) / 10;
  return { avant: dist(cr), apres: dist(fin) };
}

/* PURE : ce socle met-il le bijou en valeur ? L'écart de couleur (Lab) entre chaque partie du bijou (or, blanc ou argent, pierres) et ce qu'elle a derrière
   elle — le plateau ou le fond ; on rend le PIRE. Mesuré sur trois vrais bijoux : 44 et plus = net, 15 et moins = ça se fond. D : le décor AVANT l'ombre. */
function contrasteBijou(P, D, W, H) {
  const L = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, f = (u) => (u > 0.008856 ? Math.cbrt(u) : 7.787 * u + 16 / 116);
  const lab = (p, i) => { const r = L(p[i]), v = L(p[i + 1]), b = L(p[i + 2]), X = f((r * 0.4124 + v * 0.3576 + b * 0.1805) / 0.95047), Y = f(r * 0.2126 + v * 0.7152 + b * 0.0722), Z = f((r * 0.0193 + v * 0.1192 + b * 0.9505) / 1.08883); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; };
  const pas = Math.max(1, Math.round(W / 400)), moy = (x0, x1, y0, y1) => { const s = [0, 0, 0]; let n = 0; for (let y = Math.round(y0 * H); y < y1 * H; y += pas) for (let x = Math.round(x0 * W); x < x1 * W; x += pas) { const c = lab(D, (y * W + x) * 4); s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; n++; } return s.map((v) => v / n); };
  const derriere = [moy(0.2, 0.8, 0.1, 0.4), moy(0.25, 0.75, 0.5, 0.65)], T = {}; let n = 0;
  for (let y = 0; y < H; y += pas) for (let x = 0; x < W; x += pas) { const i = (y * W + x) * 4; if (P[i + 3] < 220) continue; n++; const c = lab(P, i), k = Math.hypot(c[1], c[2]), h = (Math.atan2(c[2], c[1]) * 180 / Math.PI + 360) % 360;
    const g = k <= 14 ? 'neutre' : h > 55 && h < 105 ? 'or' : h >= 105 && h < 200 ? 'vert' : h >= 200 && h < 330 ? 'bleu' : 'rouge', t = T[g] = T[g] || [0, 0, 0, 0]; t[0]++; t[1] += c[0]; t[2] += c[1]; t[3] += c[2]; }
  let pire = 999; for (const t of Object.values(T)) { if (t[0] < n * 0.08) continue; for (const d of derriere) pire = Math.min(pire, Math.hypot(t[1] / t[0] - d[0], t[2] / t[0] - d[1], t[3] / t[0] - d[2])); }
  return pire === 999 ? null : Math.round(pire);
}

/* PURE : le cadre serré d'une photo sur présentoir de velours, en parts du côté. P = le rendu, V = le présentoir VIDE, tous deux en N × N (256).
   Coussin : toujours le même cadre. Buste : seulement si rien n'est posé sur le petit socle — des boucles assorties ne se coupent jamais. null = tel quel. */
function cadreVelours(P, V, N, scene) {
  if (scene === 'coussin') return { x: 0.17, y: 0.27, c: 0.7 };
  const dif = (x, y) => { const i = (y * N + x) * 4; return Math.abs(P[i] - V[i]) + Math.abs(P[i + 1] - V[i + 1]) + Math.abs(P[i + 2] - V[i + 2]) > 105; };
  let socle = 0, bas = 0; for (let y = Math.round(0.6 * N); y < 0.84 * N; y++) for (let x = Math.round(0.64 * N); x < 0.985 * N; x++) if (dif(x, y)) socle++;
  if (socle > N * N * 0.0012) return null;
  for (let y = Math.round(0.2 * N); y < 0.9 * N; y++) { let n = 0; for (let x = Math.round(0.16 * N); x < 0.6 * N; x++) if (dif(x, y)) n++; if (n >= 2) bas = y; }
  const b = Math.max(0.74, bas / N + 0.035); if (!bas || b > 0.84) return null;
  return { x: 0.07, y: b - 0.67, c: 0.67, socle: 0.742 };
}

/* PURE : la boîte du bijou dans sa découpe ; les poussières (moins de 3 pixels par ligne ou colonne) ne comptent pas. */
function boiteBijou(P, W, H) {
  const X = new Uint32Array(W), Y = new Uint32Array(H); let n = 0;
  for (let y = 0, i = 3; y < H; y++) for (let x = 0; x < W; x++, i += 4) if (P[i] > 128) { X[x]++; Y[y]++; n++; }
  if (n < 400) return null;
  const b = (l) => { let a = 0, z = l.length - 1; while (a < z && l[a] < 3) a++; while (z > a && l[z] < 3) z--; return [a, z]; }, [x0, x1] = b(X), [y0, y1] = b(Y);
  return x1 - x0 < 8 || y1 - y0 < 2 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/* PURE : le carré à garder autour du bijou (alpha du détourage), avec 14 % d'air ; null = rien de net, ou déjà cadré de près. */
function carreBijou(P, W, H) {
  const X = new Uint32Array(W), Y = new Uint32Array(H); let n = 0;
  for (let y = 0, i = 3; y < H; y++) for (let x = 0; x < W; x++, i += 4) if (P[i] > 128) { X[x]++; Y[y]++; n++; }
  if (n < 400) return null;
  const min = 2, b = (l) => { let a = 0, z = l.length - 1; while (a < z && l[a] < min) a++; while (z > a && l[z] < min) z--; return [a, z]; };
  const [x0, x1] = b(X), [y0, y1] = b(Y), c = Math.round(Math.max(x1 - x0, y1 - y0) * 1.28);
  if (c >= Math.min(W, H) * 0.94) return null;
  const pose = (m, L) => Math.max(0, Math.min(L - c, Math.round(m - c / 2)));
  return { x: pose((x0 + x1) / 2, W), y: pose((y0 + y1) / 2, H), c };
}

/* PURE : sur un bijou VRAIMENT bicolore, une petite tache dorée isolée au milieu de l'argent est le reflet du fil voisin. Tout l'argent revient
   à une même teinte neutre, sa clarté reste. Trois taches ou plus de même taille : un motif voulu, on ne touche à rien. R modifié en place, A = son détourage. */
function nettoyerReflets(R, A, W, H) {
  const pas = Math.max(1, Math.round(W / 640)), w = Math.floor(W / pas), h = Math.floor(H / pas), C = new Uint8Array(w * h); let or = 0, ar = 0, fonce = 0, neutre = 0;
  const sat = (i) => { const r = R[i], v = R[i + 1], b = R[i + 2], M = Math.max(r, v, b), m = Math.min(r, v, b); return M > 90 && r >= v && v > b && (r - v) < 0.75 * (M - m) ? (M - m) / M : 0; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * pas * W + x * pas) * 4; if (A[i + 3] < 200) continue; const s = sat(i); if (s > 0.42) { C[y * w + x] = 2; or++; } else { C[y * w + x] = 1; ar++; if (Math.max(R[i], R[i + 1], R[i + 2]) - Math.min(R[i], R[i + 1], R[i + 2]) < 0.22 * Math.max(R[i], R[i + 1], R[i + 2])) neutre++; if (R[i] + R[i + 1] + R[i + 2] < 360 && Math.max(R[i], R[i + 1], R[i + 2]) - Math.min(R[i], R[i + 1], R[i + 2]) < 45) fonce++; } }
  // sans gris foncé, ce n'est pas de l'argent poli : perle, nacre, émail clair
  const t = or + ar; if (t < 400 || or / t < 0.15 || neutre / t < 0.15 || fonce < ar * 0.04) return { taches: 0 };
  const E = new Int32Array(w * h), L = [[]], P = [];
  const autour = (q, d, f) => { const x = q % w, y = (q / w) | 0; for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h) f(Y * w + X, Math.hypot(dx, dy)); } };
  for (let s = 0; s < w * h; s++) { if (C[s] !== 2 || E[s]) continue; const n = L.length, l = []; P.push(s); E[s] = n; while (P.length) { const q = P.pop(); l.push(q); autour(q, 1, (k) => { if (C[k] === 2 && !E[k]) { E[k] = n; P.push(k); } }); } L.push(l); }
  if (Math.max(...L.map((l) => l.length)) < or * 0.3) return { taches: 0 };
  const T = [];
  for (let n = 1; n < L.length; n++) { const l = L[n]; if (l.length < 12 || l.length >= or * 0.05) continue;
    let a = 0, o = 0; for (const q of l) autour(q, 2, (k) => { if (C[k] === 1) a++; else if (C[k] === 2 && E[k] !== n && L[E[k]].length >= or * 0.05) o++; });
    if (a && o <= a * 0.1) T.push(l); }
  const gr = T.filter((l) => l.length > or * 0.006); if (gr.length > 2) return { taches: 0, motif: 'motif_voulu' };
  if (!T.length) return { taches: 0 };
  // la distance à l'or gardé : ses bords ombrés restent à lui
  const garde = new Set(T.map((l) => E[l[0]])), dist = new Float32Array(w * h).fill(9);
  for (let k = 0; k < w * h; k++) if (C[k] === 2 && !garde.has(E[k]) && L[E[k]].length >= 12) autour(k, 6, (j, d) => { if (d < dist[j]) dist[j] = d; });
  for (let y = 0; y < h * pas; y++) for (let x = 0; x < w * pas; x++) { const k = ((y / pas) | 0) * w + ((x / pas) | 0), i = (y * W + x) * 4; if (A[i + 3] < 20) continue;
    const r = R[i], v = R[i + 1], b = R[i + 2]; if (!(r >= v - 3 && v >= b - 3)) continue;   // une pierre bleue, verte ou rose garde sa couleur
    const q = 0.98 * Math.max(0, Math.min(1, (dist[k] - 1.5) / 4)); if (!q) continue;
    const g = 0.299 * r + 0.587 * v + 0.114 * b; R[i] += q * (g * 1.006 - r); R[i + 1] += q * (g - v); R[i + 2] += q * (g * 0.985 - b); }
  return { taches: T.length, grosses: gr.length };
}
/* PURE : le bijou rendu sur blanc (R), son détourage (A), posé sur le décor (D), même taille. L'ombre du rendu assombrit le décor ; le contour prend la
   couleur du métal juste à l'intérieur, sans quoi un liseré blanc l'entoure sur un décor foncé. Rend la part du cadre que le bijou occupe. */
function poserBijou(R, A, D, W, H) {
  const N = W * H, a = new Float32Array(N), src = new Int32Array(N).fill(-1); let plein = 0;
  for (let p = 0; p < N; p++) { a[p] = Math.max(0, Math.min(1, (A[p * 4 + 3] / 255 - 0.12) / 0.8)); if (a[p] >= 0.99) { src[p] = p; plein++; } }
  const part = plein / N; if (part < 0.004 || part > 0.9) return { part, motif: 'decoupe_illisible' };
  // deux pixels vers l'intérieur : le bord franc porte encore un peu de blanc
  const bord = new Uint8Array(N); for (let t = 0; t < 2; t++) { const f = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const p = y * W + x; if (src[p] >= 0 && (src[p - 1] < 0 || src[p + 1] < 0 || src[p - W] < 0 || src[p + W] < 0)) f.push(p); } for (const p of f) { src[p] = -1; bord[p] = 1; } }
  for (let t = 0; t < 7; t++) { const f = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const p = y * W + x; if (src[p] >= 0 || (a[p] <= 0 && !bord[p])) continue; const s = Math.max(src[p - 1], src[p + 1], src[p - W], src[p + W]); if (s >= 0) f.push(p, s); } for (let i = 0; i < f.length; i += 2) src[f[i]] = f[i + 1]; }
  const X = new Uint8ClampedArray(R.length);
  for (let p = 0; p < N; p++) { const i = p * 4, s = src[p] >= 0 ? src[p] * 4 : i, al = a[p];
    const om = al > 0 ? 1 : Math.min(1, Math.min(R[i], R[i + 1], R[i + 2]) / 250);
    // un détail plus sombre que l'intérieur (rainure, chaton) reste lui-même
    const sombre = bord[p] && R[i] + R[i + 1] + R[i + 2] < R[s] + R[s + 1] + R[s + 2];
    for (let c = 0; c < 3; c++) X[i + c] = al * (sombre ? R[i + c] : R[s + c]) + (1 - al) * D[i + c] * om; X[i + 3] = 255; }
  R.set(X); return { part };
}

const LIRE = "const lire = (s) => new Promise((ok, non) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => non(new Error('image illisible')); i.src = s; });"
  + ' const toile = (w, h) => { const t = document.createElement("canvas"); t.width = w; t.height = h; return t; };';
const PREPARER = `async (source, detouree) => { try { ${LIRE} ${carreBijou.toString()}
  const a = await lire(source), W = a.naturalWidth, H = a.naturalHeight; let z = null;
  if (detouree) { const d = await lire(detouree), t = toile(W, H), g = t.getContext('2d', { willReadFrequently: true }); g.drawImage(d, 0, 0, W, H); z = carreBijou(g.getImageData(0, 0, W, H).data, W, H); }
  const x = z ? z.x : 0, y = z ? z.y : 0, w = z ? z.c : W, h = z ? z.c : H, k = Math.min(2048 / Math.max(w, h), Math.max(1, 1080 / Math.max(w, h)));
  const s = toile(Math.round(w * k), Math.round(h * k)), c = s.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, s.width, s.height); c.imageSmoothingQuality = 'high';
  c.drawImage(a, x, y, w, h, 0, 0, s.width, s.height);
  return { image: s.toDataURL('image/jpeg', 0.95), recadre: !!z }; } catch (e) { return { err: String((e && e.message) || e) }; } }`;
const ACCORDER = `async (detouree, rendu, seuil) => { try { ${LIRE} ${accorderMetal.toString()}
  const px = async (s, max) => { const i = await lire(s), k = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight)), t = toile(Math.round(i.naturalWidth * k), Math.round(i.naturalHeight * k)), g = t.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, t.width, t.height); return { t, g, d: g.getImageData(0, 0, t.width, t.height) }; };
  const b = await px(rendu, 4096); let m = { motif: 'original_illisible' };
  if (detouree) { const a = await px(detouree, 1600); m = accorderMetal(a.d.data, b.d.data, seuil); if (!m.motif) b.g.putImageData(b.d, 0, 0); }
  return Object.assign(m, { image: b.t.toDataURL('image/jpeg', 0.95), largeur: b.t.width, hauteur: b.t.height }); } catch (e) { return { err: String((e && e.message) || e) }; } }`;
/* 3. POSER (2027-01-02) : le rendu sur blanc, sa découpe, et le décor commun à toutes les photos du produit. */
const POSER = `async (rendu, decoupe, decor) => { try { ${LIRE} ${nettoyerReflets.toString()} ${boiteBijou.toString()} ${contrasteBijou.toString()} ${poserBijou.toString()}
  const a = await lire(rendu), k = Math.min(1, 2048 / Math.max(a.naturalWidth, a.naturalHeight)), W = Math.round(a.naturalWidth * k), H = Math.round(a.naturalHeight * k);
  const px = async (s, couvre) => { const i = typeof s === 'string' ? await lire(s) : s, t = toile(W, H), g = t.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high';
    if (couvre) { const q = Math.max(W / i.naturalWidth, H / i.naturalHeight); g.drawImage(i, (W - i.naturalWidth * q) / 2, (H - i.naturalHeight * q) / 2, i.naturalWidth * q, i.naturalHeight * q); } else g.drawImage(i, 0, 0, W, H);
    return { t, g, d: g.getImageData(0, 0, W, H) }; };
  const r = await px(a), m = await px(decoupe), d = await px(decor, true), contraste = contrasteBijou(m.d.data, d.d.data, W, H), n = nettoyerReflets(r.d.data, m.d.data, W, H); r.g.putImageData(r.d, 0, 0);
  // le bijou, à sa taille sur le socle : centré, son bas un peu en avant du milieu du plateau
  const z = boiteBijou(m.d.data, W, H); if (!z) return { motif: 'decoupe_illisible', part: 0 };
  const q = Math.min(W * 0.6 / z.w, H * 0.545 / z.h), bas = H * 0.642, ox = W / 2 - (z.x + z.w / 2) * q, oy = bas - (z.y + z.h) * q;
  const mettre = (s, blanc) => { const t = toile(W, H), g = t.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; if (blanc) { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); } g.drawImage(s, ox, oy, W * q, H * q); return { t, g, d: g.getImageData(0, 0, W, H) }; };
  const R2 = mettre(r.t, true), M2 = mettre(m.t), l = z.w * q, h = z.h * q;
  // l'ombre au sol : la silhouette couchée, très douce ; puis, serrée, celle du seul bas du bijou, là où il touche le socle
  for (const [part, haut, flou, force, dx, monte] of [[1, 0.2, 0.034, 0.34, 0.04, 0.15], [0.16, 0.06, 0.012, 0.5, 0.01, 0.045], [0.05, 0.025, 0.004, 0.55, 0.003, 0.018]]) { d.g.save(); d.g.filter = 'brightness(0) blur(' + Math.max(1, Math.round(W * flou)) + 'px)'; d.g.globalAlpha = force; d.g.drawImage(M2.t, (W - l) / 2, bas - h * part, l, h * part, (W - l) / 2 + l * dx, bas - h * monte, l, h * haut); d.g.restore(); }
  d.d = d.g.getImageData(0, 0, W, H);
  const p = poserBijou(R2.d.data, M2.d.data, d.d.data, W, H);
  if (p.motif) return { motif: p.motif, part: p.part };
  R2.g.putImageData(R2.d, 0, 0); return { image: R2.t.toDataURL('image/jpeg', 0.95), largeur: W, hauteur: H, taches: n.taches, contraste }; } catch (e) { return { err: String((e && e.message) || e) }; } }`;
const CADRER = `async (rendu, vide, scene) => { try { ${LIRE} ${cadreVelours.toString()}
  const a = await lire(rendu), v = await lire(vide), N = 256, W = a.naturalWidth, H = a.naturalHeight, px = (i) => { const t = toile(N, N), g = t.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, N, N); return g.getImageData(0, 0, N, N).data; };
  const z = cadreVelours(px(a), px(v), N, scene); if (!z) return { image: rendu, largeur: W, hauteur: H, serre: false };
  const t = toile(W, H), g = t.getContext('2d'); g.drawImage(a, 0, 0);
  // le coin du petit socle vide qui entrerait dans le cadre : le fond juste au-dessus le recouvre
  if (z.socle && z.y + z.c > z.socle) { const x = Math.round(0.605 * W), y = Math.round(z.socle * H), h = Math.ceil((z.y + z.c) * H) - y; const f = toile(16, 1), q = f.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(a, x, y - Math.round(H * 0.02), W - x, Math.round(H * 0.02), 0, 0, 16, 1); g.imageSmoothingQuality = 'high'; g.drawImage(f, 0, 0, 16, 1, x, y, W - x, h); }
  const s = toile(2048, 2048), c = s.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(t, z.x * W, z.y * H, z.c * W, z.c * H, 0, 0, 2048, 2048);
  return { image: s.toDataURL('image/jpeg', 0.95), largeur: 2048, hauteur: 2048, serre: true }; } catch (e) { return { err: String((e && e.message) || e) }; } }`;
module.exports = { PREPARER, ACCORDER, CADRER, cadreVelours, POSER, accorderMetal, carreBijou, nettoyerReflets, boiteBijou, contrasteBijou, poserBijou };
