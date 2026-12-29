'use strict';
/* LA COULEUR FIDÈLE (2026-12-27) — la vraie routine ASSORTIR_COULEUR, canevas imité. La vérité est CONNUE : le rendu est
   l'original dont on a dévié la couleur ; la routine doit s'en rapprocher, et ne jamais abîmer un rendu déjà juste. */
const fs = require('fs');
const code = require(process.argv[2] ? require('path').resolve(process.argv[2]) : '../src/moteur/images-couleur').ASSORTIR_COULEUR;
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + ' — ' + d); if (!c) ko++; };
const R = {}; let nr = 0; const poser = (im) => { const k = 'data:image/png;base64,' + (++nr); R[k] = im; return k; };
class Image { set src(s) { const im = R[s]; Object.assign(this, { im, naturalWidth: im.width, naturalHeight: im.height }); setImmediate(() => this.onload()); } }
const document = { createElement: () => { const c = { width: 0, height: 0 }; let im = null;
  c.getContext = () => ({ drawImage: (s, x, y, w, h) => { const a = s.im, o = new Uint8ClampedArray(w * h * 4);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = (Math.floor(j * a.height / h) * a.width + Math.floor(i * a.width / w)) * 4; for (let k = 0; k < 4; k++) o[(j * w + i) * 4 + k] = a.data[p + k]; } im = { data: o, width: w, height: h }; },
    getImageData: () => im, putImageData: (x) => { im = x; } });
  c.toDataURL = () => poser(im); return c; } };
const routine = new Function('Image', 'document', 'return ' + code)(Image, document);
let g = 9; const al = () => (g = (g * 16807) % 2147483647) / 2147483647;
const W = 600, H = 600, dans = (x, y) => x > 70 && x < 530 && y > 70 && y < 530;
const peindre = (f, fond) => { const d = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, c = dans(x, y) ? f(x, y) : fond; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c[3] === undefined ? 255 : c[3]; } return { data: d, width: W, height: H }; };
const tache = (x, y, e) => Math.sin(x / e) * Math.cos(y / (e * 1.3)) + Math.sin((x + y) / (e * 1.7));
const grain = (c, n) => { const k = (al() - 0.5) * n; return c.map((x) => Math.max(0, Math.min(255, x + k))); };
const T = {
  'toile rouge et crème, fourrure blanche': (x, y) => grain(Math.abs(x - 300) < 55 ? [240, 238, 236] : (y > 450 && y < 500) || tache(x, y, 14) > 0.1 ? [150, 28, 50] : [226, 216, 200], 16),
  'camel, écru et noir': (x, y) => grain(tache(x, y, 9) > 1 ? [28, 28, 38] : ((x / 120 | 0) + (y / 120 | 0)) % 2 ? [150, 110, 66] : [214, 200, 178], 14),
  'léopard brun': (x, y) => grain(tache(x, y, 11) > 0.7 ? [25, 20, 18] : tache(x, y, 11) > 0.3 ? [95, 68, 48] : [215, 185, 150], 14),
  'caramel uni': () => grain([172, 116, 68], 20), 'noir uni': () => grain([26, 26, 30], 12), 'blanc uni': () => grain([238, 236, 232], 10),
};
const DEV = { 'rendu juste': (c) => c, 'rendu verdi': (c) => [c[0] * 0.93, c[1] * 1.0, c[2] * 0.97], 'rendu kaki pâle': (c) => [c[0] * 0.95 + 12, c[1] * 1.04 + 12, c[2] * 0.98 + 12], 'rendu jauni': (c) => [c[0], c[1] * 0.97, c[2] * 0.84] };
const ab = (r, gg, b) => { const f = (u) => { u /= 255; return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); }, h = (u) => (u > 0.008856 ? Math.cbrt(u) : 7.787 * u + 16 / 116); const A = f(r), B = f(gg), C = f(b), x = h((A * 0.4124 + B * 0.3576 + C * 0.1805) / 0.95047), y = h(A * 0.2126 + B * 0.7152 + C * 0.0722), z = h((A * 0.0193 + B * 0.1192 + C * 0.9505) / 1.08883); return [500 * (x - y), 200 * (y - z)]; };
const ecart = (a, b) => { const l = []; for (let y = 80; y < 520; y += 3) for (let x = 80; x < 520; x += 3) { const i = (y * W + x) * 4, p = ab(a.data[i], a.data[i + 1], a.data[i + 2]), q = ab(b.data[i], b.data[i + 1], b.data[i + 2]); l.push(Math.hypot(p[0] - q[0], p[1] - q[1])); } l.sort((p, q) => p - q); return [l.reduce((s, x) => s + x, 0) / l.length, l[Math.floor(l.length * 0.95)]]; };
(async () => {
  { // (2026-12-29, ses captures : poches de denim clair et manches blanches devenues couleur PEAU) le mannequin est encore dans l'original détouré
    const peauM = [236, 186, 136], tissu = { 'tricot marine, poches de denim clair': [[52, 58, 78], [150, 168, 200]], 'veste blanche et denim': [[214, 213, 210], [104, 116, 140]], 'tricot beige, poches de denim': [[196, 178, 150], [70, 84, 112]] };
    for (const n of Object.keys(tissu)) { const [a, b] = tissu[n], poche = (x, y) => y > 300 && y < 440 && ((x > 130 && x < 240) || (x > 360 && x < 470)), f = (x, y) => grain(poche(x, y) ? b : a, 12);
      const src = peindre((x, y) => (y > 455 || (Math.abs(x - 300) < 60 && y < 190) ? grain(peauM, 8) : f(x, y)), [0, 0, 0, 0]), rendu = peindre((x, y) => f(x, y).map((c, i) => c * [1.03, 1, 0.97][i]), [255, 255, 255]);
      const r = await routine(poser(src), poser(rendu)), im = r.image ? R[r.image] : rendu, med = (x0, y0) => [0, 1, 2].map((k) => { const l = []; for (let y = y0; y < y0 + 40; y++) for (let x = x0; x < x0 + 40; x++) l.push(im.data[(y * W + x) * 4 + k]); return l.sort((p, q) => p - q)[l.length >> 1]; });
      const e = Math.max(...[[med(160, 350), b], [med(280, 350), a], [med(100, 100), a]].map(([m, c]) => { const p = ab(...m), q = ab(...c); return Math.hypot(p[0] - q[0], p[1] - q[1]); }));
      v('la peau du mannequin ne teinte jamais « ' + n + ' »', e < 5, 'écart de teinte ' + e.toFixed(1) + ' · poches ' + med(160, 350) + ' · corps ' + med(100, 100)); } }
  let ms = 0;
  for (const [n, f] of Object.entries(T)) for (const [dn, dv] of Object.entries(DEV)) {
    g = 9; const vrai = peindre(f, [255, 255, 255]);
    // l'original détouré : la même pièce, moins de fourrure et une ombre d'un côté
    g = 77; const src = peindre((x, y) => f(300 + (x - 300) * 1.12, y).map((c) => c * (x < 200 ? 0.86 : 1)), [0, 0, 0, 0]);
    const ren = { data: vrai.data.slice(), width: W, height: H }; for (let i = 0; i < W * H; i++) { const y = i / W | 0, x = i % W; if (dans(x, y)) { const c = dv([vrai.data[i * 4], vrai.data[i * 4 + 1], vrai.data[i * 4 + 2]]); for (let k = 0; k < 3; k++) ren.data[i * 4 + k] = c[k]; } }
    const t0 = Date.now(), r = await routine(poser(src), poser(ren)); ms = Math.max(ms, Date.now() - t0);
    const fin = r.image ? R[r.image] : ren, a = ecart(ren, vrai), b = ecart(fin, vrai);
    // du blanc sur le fond blanc du rendu : rien à mesurer, l'image reste telle quelle
    if (n === 'blanc uni' && !r.image) { v(n + ' · ' + dn, r.motif === 'rendu_sans_vetement' || r.motif === 'deja_fidele', 'laissé tel quel'); continue; }
    v(n + ' · ' + dn, !r.err && (dn === 'rendu juste' ? b[0] < 1.5 && b[1] < 4 : b[0] <= Math.max(a[0] * 0.75, 1.5) && b[1] <= Math.max(a[1] * 1.05, 4)), 'écart de teinte ' + a.map((x) => x.toFixed(1)).join('/') + ' → ' + b.map((x) => x.toFixed(1)).join('/') + (r.image ? '' : ' (' + (r.motif || r.err) + ')'));
    const i0 = fin.data[0]; if (i0 !== 255) v('fond intact', false, i0);
  }
  console.log((ko ? '✗ COULEUR FIDÈLE : ' + ko + ' faute(s)' : '✓ COULEUR FIDÈLE : tout est juste') + ' (' + ms + ' ms au plus)'); process.exit(ko ? 1 : 0);
})();
