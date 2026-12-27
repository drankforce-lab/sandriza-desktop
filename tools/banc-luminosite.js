'use strict';
/* LA MÊME LUMINOSITÉ (2026-12-27) — les vraies routines NORMALISER et ECLAIRCIR : une image finie garde son fond blanc et ses
   couleurs ; une image déjà assombrie y revient, quel que soit son assombrissement. */
const P = require('../src/moteur/images-page'), S = require('../src/moteur/images-studio');
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + ' — ' + d); if (!c) ko++; };
const R = {}; let nr = 0; const poser = (im) => { const k = 'data:image/png;base64,' + (++nr); R[k] = im; return k; };
class Image { set src(s) { const im = R[s]; Object.assign(this, { im, naturalWidth: im.width, naturalHeight: im.height, complete: false }); setImmediate(() => this.onload()); } }
const document = { createElement: () => { const c = { width: 0, height: 0 }; let im = null; Object.defineProperty(c, 'im', { get: () => im });
  c.getContext = () => ({ drawImage: (s) => { im = { data: s.im.data.slice(), width: s.im.width, height: s.im.height }; }, getImageData: () => im, putImageData: (x) => { im = x; } });
  c.toDataURL = () => poser(im); return c; } };
const f = (code) => new Function('Image', 'document', 'atob', 'return ' + code)(Image, document, atob);
const nor = f(P.NORMALISER), ecl = f(S.ECLAIRCIR), W = 300, H = 400;
const piece = (part, c) => { const d = new Uint8ClampedArray(W * H * 4).fill(255), h = H * part; for (let y = 10; y < 10 + h; y++) for (let x = 20; x < 280; x++) { const q = x < 60 ? [20, 20, 24] : c; for (let k = 0; k < 3; k++) d[(y * W + x) * 4 + k] = q[k]; } return { data: d, width: W, height: H }; };
const lire = (k, y, x) => [...R[k].data.slice((y * W + x) * 4, (y * W + x) * 4 + 3)];
(async () => {
  const fonds = [];
  for (const [n, part, c] of [['petite pièce claire', 0.3, [214, 200, 178]], ['grande pièce brune', 0.85, [120, 80, 50]], ['grande pièce rouge', 0.6, [150, 28, 50]]]) {
    const im = poser(piece(part, c)), a = await nor(im), b = await nor(im, true), e = await ecl(a);
    fonds.push(lire(a, 0, 0)[0]);
    v(n + ' : rangée fidèle', lire(b, 0, 0)[0] === 255 && lire(b, 50, 150).join() === c.join(), 'fond ' + lire(a, 0, 0)[0] + ' avant, ' + lire(b, 0, 0)[0] + ' maintenant');
    v(n + ' : déjà assombrie, remise au niveau', lire(a, 0, 0)[0] >= 253 ? e.nul === true : e.image && lire(e.image, 0, 0)[0] === 255 && Math.max(...lire(e.image, 50, 150).map((x, k) => Math.abs(x - c[k]))) <= 26, JSON.stringify(e.image ? lire(e.image, 50, 150) : e) + ' pour ' + JSON.stringify(c));
    v(n + ' : fond déjà blanc, rien à faire', (await ecl(b)).nul === true, 'nul');
  }
  v('le défaut est bien reproduit (niveaux différents)', new Set(fonds).size > 1, fonds.join(' / '));
  console.log(ko ? '✗ LUMINOSITÉ : ' + ko + ' faute(s)' : '✓ LUMINOSITÉ : tout est juste'); process.exit(ko ? 1 : 0);
})();
