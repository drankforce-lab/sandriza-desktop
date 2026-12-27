'use strict';
/* LES FRANGES (2026-12-27) — le vrai affinerContour() sur des franges de synthèse (brins 4-7 px, vides 2-4 px, rendu 1K).
   Aucun crédit, aucun navigateur : le flou du canevas est refait ici. */
const { affinerContour, FINIR_FANTOME } = require('../src/moteur/images-studio');
const W = 1024, H = 1024, N = W * H; let ko = 0;
const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (d ? ' — ' + d : '')); if (!c) ko++; };
let g = 7; const al = (a, b) => { g = (g * 16807) % 2147483647; return a + g % (b - a + 1); };
const vrai = new Float32Array(N);
for (let y = 200; y < 600; y++) for (let x = 300; x < 700; x++) vrai[y * W + x] = 1;
for (let x = 300; x < 694;) { const l = al(4, 7), h = al(60, 85), p = al(-5, 5);
  for (let y = 600; y < 600 + h; y++) { const d = x + p * (y - 600) / h; for (let k = Math.floor(d); k <= d + l; k++) vrai[y * W + k] = Math.max(vrai[y * W + k], Math.max(0, Math.min(1, Math.min(k + 1 - d, d + l - k)))); }
  x += l + al(2, 4); }
function flou(a, s) { const r = Math.ceil(3 * s), K = []; let t = 0; for (let i = -r; i <= r; i++) { K.push(Math.exp(-i * i / (2 * s * s))); t += K[i + r]; }
  let o = a; for (const pas of [1, W]) { const q = new Float32Array(N); for (let i = 0; i < N; i++) { if (!(i % W > r && i % W < W - r && i > r * W && i < N - r * W)) continue; let u = 0; for (let k = -r; k <= r; k++) u += o[i + k * pas] * K[k + r]; q[i] = u / t; } o = q; } return o; }
const jouer = (alpha, rvb) => { const px = new Uint8ClampedArray(N * 4), bl = new Uint8ClampedArray(N * 4), f = flou(alpha, 3);
  for (let i = 0; i < N; i++) { const c = rvb(i); px[i * 4] = c[0]; px[i * 4 + 1] = c[1]; px[i * 4 + 2] = c[2]; px[i * 4 + 3] = alpha[i] * 255; bl[i * 4] = f[i] * 255; }
  const t0 = Date.now(), r = affinerContour(px, W, H, bl); r.ms = Date.now() - t0;
  r.avant = new Float32Array(N); for (let i = 0; i < N; i++) { const t = Math.max(0, Math.min(1, (bl[i * 4] / 255 - 0.3) / 0.4)); r.avant[i] = 255 * t * t * (3 - 2 * t); } return r; };
const bilan = (a) => { let vi = 0, bo = 0, pl = 0, pe = 0; for (let y = 606; y < 690; y++) for (let x = 292; x < 706; x++) { const i = y * W + x; if (vrai[i] < 0.05) { vi++; if (a[i] > 127) bo++; } else if (vrai[i] > 0.95) { pl++; if (a[i] < 128) pe++; } } return [100 * bo / vi, 100 * pe / pl]; };
const dit = (b) => b.map((x) => x.toFixed(1) + ' %').join(' / ');
const brun = () => [150, 125, 90];
let r = jouer(vrai, brun), b0 = bilan(r.avant), b = bilan(r.alpha);
v('détourage net : vides bouchés / brins perdus', b[0] < 1.5 && b[1] < 1.5, 'avant ' + dit(b0) + ' → ' + dit(b) + ' (' + r.ms + ' ms)');
const mou = flou(vrai, 2).map((x) => Math.max(0, Math.min(1, (x - 0.25) / 0.5)));
r = jouer(mou, (i) => (vrai[i] < 0.5 ? [250, 250, 249] : brun())); b0 = bilan(r.avant); b = bilan(r.alpha);
v('détourage mou, fond blanc resté entre les brins', b[0] < 2 && b[1] < 4, 'avant ' + dit(b0) + ' → ' + dit(b));
r = jouer(mou, () => [248, 246, 244]); let m = 0; for (let i = 0; i < N; i++) if (mou[i] > 0.98 && r.alpha[i] < 100) m++;
v('pièce BLANCHE : rien n’est retiré', m === 0, m + ' pixel(s)');
// un bord droit dentelé (le défaut que le lissage corrige) reste lissé
const dent = new Float32Array(N); for (let y = 200; y < 800; y++) for (let x = 300 + al(0, 1); x < 700; x++) dent[y * W + x] = 1;
r = jouer(dent, brun); let e = 0; for (let y = 260; y < 740; y++) for (let x = 290; x < 312; x++) e = Math.max(e, Math.abs(r.alpha[y * W + x] - r.avant[y * W + x]));
v('un bord droit reste lissé comme avant', e <= 2, 'écart max ' + e.toFixed(0) + ' / 255');
// LE DÉTOURAGE QUI REMPLIT LES VIDES (sa 2e capture) : le rendu sur fond blanc fait foi
const surBlanc = (rvb) => { const b = new Uint8ClampedArray(N * 4); for (let i = 0; i < N; i++) { const c = rvb(i); for (let k = 0; k < 3; k++) b[i * 4 + k] = c[k] * vrai[i] + 254 * (1 - vrai[i]); b[i * 4 + 3] = 255; } return b; };
const voile = flou(vrai, 5).map((x) => Math.max(0, Math.min(1, (x - 0.1) / 0.3)));
const avecRendu = (rvb) => { const b = surBlanc(rvb), px = b.slice(), bl = new Uint8ClampedArray(N * 4), q = flou(voile, 3); for (let i = 0; i < N; i++) { px[i * 4 + 3] = voile[i] * 255; bl[i * 4] = q[i] * 255; }
  const t0 = Date.now(), r0 = affinerContour(px, W, H, bl), o = affinerContour(px, W, H, bl, b); o.ms = Date.now() - t0; o.sans = r0.alpha; return o; };
r = avecRendu(brun); b0 = bilan(r.sans); b = bilan(r.alpha);
v('vides remplis par le détourage : découpés sur le rendu', r.pris && b[0] < 1 && b[1] < 1, 'avant ' + dit(b0) + ' → ' + dit(b) + ' (' + r.ms + ' ms)');
let sale = 0, tot = 0; for (let i = 0; i < N; i++) if (r.pris[i] && r.alpha[i] > 60 && ++tot) for (let k = 0; k < 3; k++) if (Math.abs(r.rvb[i * 3 + k] - brun()[k]) > 45) { sale++; break; }
v('la couleur des brins est la leur (ni liseré, ni point de couleur)', sale / tot < 0.03, (100 * sale / tot).toFixed(1) + ' % des pixels, aux croisements');
r = avecRendu((i) => (Math.floor(i / W) % 40 < 8 ? [253, 253, 252] : brun())); let perce = 0; for (let y = 230; y < 540; y++) for (let x = 340; x < 660; x++) if (r.alpha[y * W + x] < 250) perce++;
v('rayures blanches du tissu : jamais percées', perce === 0, perce + ' pixel(s)');
r = avecRendu(() => [251, 250, 249]); v('pièce blanche : cette découpe s’abstient', !r.pris);
// la routine ENTIÈRE, sur un canevas imité (pixels non prémultipliés, flou, agrandissement au plus proche)
(async () => {
  class Toile { constructor() { this.width = 0; this.height = 0; } get d() { if (!this._d || this._d.length !== this.width * this.height * 4) this._d = new Uint8ClampedArray(this.width * this.height * 4); return this._d; }
    getContext() { const c = this; return { filter: '', fillStyle: '', imageSmoothingQuality: '',
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), getImageData: () => ({ data: c.d.slice() }), putImageData: (im) => { c.d.set(im.data); }, fillRect() { const h = parseInt(this.fillStyle.slice(1), 16); for (let k = 0; k < c.d.length; k += 4) { c.d[k] = h >> 16; c.d[k + 1] = (h >> 8) & 255; c.d[k + 2] = h & 255; c.d[k + 3] = 255; } },
      drawImage(s, ...p) { let sx = 0, sy = 0, sw = s.width, sh = s.height, dx = p[0], dy = p[1], dw = sw, dh = sh; if (p.length === 8) [sx, sy, sw, sh, dx, dy, dw, dh] = p;
        const S = s.d; let src = S; const m = /blur\((\d+)px/.exec(this.filter);
        if (m) { const A = flou(Float32Array.from({ length: N }, (_, k) => S[k * 4 + 3]), +m[1]); src = new Uint8ClampedArray(N * 4); for (const o of [0, 1, 2]) { const q = flou(Float32Array.from({ length: N }, (_, k) => S[k * 4 + o] * S[k * 4 + 3] / 255), +m[1]); for (let k = 0; k < N; k++) src[k * 4 + o] = A[k] > 0.5 ? q[k] * 255 / A[k] : 0; } for (let k = 0; k < N; k++) src[k * 4 + 3] = A[k]; }
        for (let y = 0; y < dh; y++) for (let x = 0; x < dw; x++) { const e = ((sy + Math.floor(y * sh / dh)) * s.width + sx + Math.floor(x * sw / dw)) * 4, f = ((dy + y) * c.width + dx + x) * 4, al = src[e + 3] / 255; for (const o of [0, 1, 2]) c.d[f + o] = src[e + o] * al + c.d[f + o] * (c.d[f + 3] ? 1 - al : 0) + (c.d[f + 3] ? 0 : src[e + o] * (1 - al)); c.d[f + 3] = Math.max(src[e + 3], c.d[f + 3]); } } }; }
    toDataURL() { return this; } }
  const im = new Toile(); im.width = W; im.height = H; for (let k = 0; k < N; k++) { im.d.set(vrai[k] < 0.5 ? [250, 250, 249] : [150, 125, 90], k * 4); im.d[k * 4 + 3] = mou[k] * 255; }
  im.naturalWidth = W; im.naturalHeight = H;
  const faire = new Function('document', 'Image', 'return (' + FINIR_FANTOME + ')')({ createElement: () => new Toile() }, class { set src(x) { Object.setPrototypeOf(this, im); this.onload(); } });
  const f0 = await faire('data:image/png;base64,A', '', false, 'data:image/png;base64,B'); v('la routine entière accepte le rendu', !f0.err && f0.hauteur > 900, f0.err);
  const f1 = await faire('data:image/png;base64,A', ''), f2 = f1.err ? f1 : await faire('data:image/png;base64,A', '#FFFFFF', true);
  v('la routine entière rend une image cadrée', !f1.err && f1.hauteur > 900 && f1.largeur > 700, f1.err || f1.largeur + ' × ' + f1.hauteur);
  v('… et « contour déjà fait » pose seulement le fond', !f2.err && f2.image.d[3] === 255 && f2.image.d[0] === 255, f2.err);
  console.log(ko ? '✗ FRANGES : ' + ko + ' faute(s)' : '✓ FRANGES : tout est juste'); process.exit(ko ? 1 : 0);
})();
