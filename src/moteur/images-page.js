'use strict';
/* ══ LE TRAVAIL D'IMAGE DU MOTEUR — exécuté dans une PAGE LOCALE (jamais une adresse web) ══
   Le canevas n'existe que dans un moteur de rendu : ce code tourne dans une page cachée livrée avec l'application
   (contexte.js) et, au banc de parité, dans l'onglet Chrome du banc — les octets produits doivent être IDENTIQUES à ceux
   du site. Chaque fonction est une CHAÎNE évaluée dans la page : elle ne doit rien emprunter au site.

   COMPRESSER — data.js _compressForUpload : une image de plus de 1 400 px est réduite, réencodée en WebP 0,82 (JPEG à
   défaut) ; on garde la plus légère des deux versions. Ce qui n'est pas une image passe tel quel. */
const COMPRESSER = `(dataUrl) => new Promise((resolve) => {
  const mm = /^data:([^;]+);base64,/.exec(dataUrl || '');
  const mime = mm ? mm[1].toLowerCase() : '';
  if (!/^image\\/(jpeg|jpg|png|webp|bmp)$/.test(mime)) { resolve(dataUrl); return; }
  try {
    const img = new Image();
    img.onload = () => {
      let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      if (!w || !h) { resolve(dataUrl); return; }
      const MAX = 1400;
      if (w > MAX || h > MAX) { const r = Math.min(MAX / w, MAX / h); w = Math.round(w * r); h = Math.round(h * r); }
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      let out = c.toDataURL('image/webp', 0.82);
      if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', 0.82);
      resolve(out.length < (dataUrl || '').length ? out : dataUrl);
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  } catch (e) { resolve(dataUrl); }
})`;

/* VERS_JPEG — admin.js _enDataUrl : la photo envoyée à l'IA d'écriture, 1 280 px au plus, sur fond blanc, JPEG 0,86.
   Rend null si l'image ne se lit pas (le moteur en fait « photo_illisible »). */
const VERS_JPEG = `(s) => new Promise((ok) => {
  const im = new Image();
  im.onload = () => {
    const k = Math.min(1, 1280 / Math.max(im.naturalWidth || 1, im.naturalHeight || 1));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round((im.naturalWidth || 1) * k)); c.height = Math.max(1, Math.round((im.naturalHeight || 1) * k));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    ok(c.toDataURL('image/jpeg', 0.86));
  };
  im.onerror = () => ok(null);
  im.src = s;
})`;

/* LE DÉTOURAGE LOCAL DE LA FICHE (imagetools.js removeBg, applyBg ; pont.js produitDetourer, la part transparente).
   Chaque routine RÉSOUT { err } au lieu de rejeter : la page d'images ne rend que des valeurs. */
const RETIRER_FOND = `(base64) => new Promise((resolve) => {
  const W = 1400, H = 1867;
  const img = new Image();
  let fait = false;
  const process = () => {
    if (fait) return; fait = true;
    setTimeout(() => {
    try {
      const MAX = 1000;
      const nw = img.naturalWidth || W, nh = img.naturalHeight || H;
      const scale = Math.min(1, MAX / Math.max(nw, nh));
      const cw = Math.round(nw * scale), ch = Math.round(nh * scale);
      const c = document.createElement('canvas');
      c.width = cw; c.height = ch;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, cw, ch);
      const imgData = ctx.getImageData(0, 0, cw, ch);
      const d = imgData.data, w = cw, h = ch;
      const pts = [];
      for (let x = 0; x < w; x += 6) { pts.push([x,0],[x,h-1]); }
      for (let y = 0; y < h; y += 6) { pts.push([0,y],[w-1,y]); }
      let rS=0, gS=0, bS=0;
      pts.forEach(([x,y]) => { const i=(y*w+x)*4; rS+=d[i]; gS+=d[i+1]; bS+=d[i+2]; });
      const bgR=rS/pts.length, bgG=gS/pts.length, bgB=bS/pts.length;
      const bright=(bgR+bgG+bgB)/3;
      const thr = bright>200 ? 45 : bright>150 ? 35 : 28;
      const thrSq = thr * thr;
      for (let i=0; i<d.length; i+=4) {
        const dr=d[i]-bgR, dg=d[i+1]-bgG, db=d[i+2]-bgB;
        const distSq = dr*dr + dg*dg + db*db;
        if (distSq < thrSq) {
          const dist = Math.sqrt(distSq);
          d[i+3] = Math.min(d[i+3], Math.round((dist/thr)*255*1.8));
        }
      }
      ctx.putImageData(imgData, 0, 0);
      resolve({ image: c.toDataURL('image/png') });
    } catch(e) { resolve({ err: String((e && e.message) || e) }); }
    }, 0);
  };
  img.onload = process;
  img.onerror = () => resolve({ err: 'Image invalide' });
  img.src = base64;
  if (img.complete && img.naturalWidth > 0) process();
})`;
const PART_TRANSPARENTE = `(transparente) => new Promise((res) => {
  const im = new Image();
  im.onload = () => {
    try {
      const c = document.createElement('canvas');
      const cw = Math.min(300, im.naturalWidth), chh = Math.min(300, im.naturalHeight);
      c.width = cw; c.height = chh;
      const cx = c.getContext('2d');
      cx.drawImage(im, 0, 0, cw, chh);
      const d = cx.getImageData(0, 0, cw, chh).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] < 128) n++;
      res(n / (d.length / 4));
    } catch (e) { res(1); }
  };
  im.onerror = () => res(1);
  im.src = transparente;
})`;
// Le décor en image est d'abord rapatrié en blob (une image d'une autre origine teinterait le canevas), gardé par adresse.
const POSER_FOND = `(transparentBase64, bg) => new Promise((resolve) => {
  const W = 1400, H = 1867, Q = 0.92;
  const cache = window.__szFonds || (window.__szFonds = new Map());
  const blobDe = async (url) => {
    if (cache.has(url)) return cache.get(url);
    const resp = await fetch(url);
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const u = URL.createObjectURL(await resp.blob());
    cache.set(url, u);
    return u;
  };
  if (!bg) { resolve({ err: 'Fond invalide' }); return; }
  const garment = new Image();
  let fait = false;
  garment.onload = () => {
    if (fait) return; fait = true;
    const composite = (blobUrlOrNull) => {
      try {
        const c = document.createElement('canvas');
        c.width = garment.naturalWidth || W; c.height = garment.naturalHeight || H;
        const ctx = c.getContext('2d');
        if (blobUrlOrNull) {
          const bgImg = new Image();
          bgImg.onload = () => { ctx.drawImage(bgImg, 0, 0, c.width, c.height); ctx.drawImage(garment, 0, 0); resolve({ image: c.toDataURL('image/webp', Q) }); };
          bgImg.onerror = () => { ctx.fillStyle = bg.fallback || '#EEE'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(garment, 0, 0); resolve({ image: c.toDataURL('image/webp', Q) }); };
          bgImg.src = blobUrlOrNull;
        } else {
          ctx.fillStyle = bg.color || '#FFF'; ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(garment, 0, 0);
          resolve({ image: c.toDataURL('image/webp', Q) });
        }
      } catch (e) { resolve({ err: String((e && e.message) || e) }); }
    };
    if (bg.url) blobDe(bg.url).then((u) => composite(u)).catch(() => composite(null));
    else composite(null);
  };
  garment.onerror = () => resolve({ err: 'Image vêtement invalide' });
  garment.src = transparentBase64;
  if (garment.complete && garment.naturalWidth > 0) garment.onload();
})`;

/* LA ZONE DE TISSU (pont.js produitGrosPlanZone, la partie canevas) : la fonction pure (zoneTissu, recopiée une fois
   dans le moteur le 2026-11-30) sur l'image ramenée à 640 px, puis l'aperçu du carré à 480 px. Rend { motif } en cas d'échec. */
const ZONE_TISSU = `(d) => new Promise((ok) => {
  const zoneTissu = (px, w, h) => {
    const N = w * h;
    if (!px || !w || !h || px.length < N * 4) return null;
    let transp = 0;
    for (let i = 0; i < N; i++) if (px[i * 4 + 3] < 200) transp++;
    const alpha = transp > N * 0.03;
    let fr = 0, fgc = 0, fb = 0;
    if (!alpha) {                                         // la couleur du fond : médiane des bords
      const R = [], G = [], B = [];
      for (let x = 0; x < w; x++) [0, h - 1].forEach((y) => { const k = (y * w + x) * 4; R.push(px[k]); G.push(px[k + 1]); B.push(px[k + 2]); });
      for (let y = 0; y < h; y++) [0, w - 1].forEach((x) => { const k = (y * w + x) * 4; R.push(px[k]); G.push(px[k + 1]); B.push(px[k + 2]); });
      const med = (a) => a.sort((p, q) => p - q)[a.length >> 1];
      fr = med(R); fgc = med(G); fb = med(B);
    }
    let fg = new Uint8Array(N);
    const lum = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
      lum[i] = 0.299 * r + 0.587 * g + 0.114 * b;
      fg[i] = alpha ? (px[i * 4 + 3] >= 230 ? 1 : 0) : (Math.max(Math.abs(r - fr), Math.abs(g - fgc), Math.abs(b - fb)) > 30 ? 1 : 0);
    }
    for (let pass = 0; pass < 3; pass++) {                // ronger : les bords du vêtement ne sont pas du tissu « plein »
      const e = new Uint8Array(N);
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        e[i] = fg[i] && fg[i - 1] && fg[i + 1] && fg[i - w] && fg[i + w] ? 1 : 0;
      }
      fg = e;
    }
    let n = 0, bx0 = w, by0 = h, bx1 = 0, by1 = 0, sx = 0, sy = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (fg[y * w + x]) { n++; sx += x; sy += y; bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x); by1 = Math.max(by1, y); }
    if (n < N * 0.04) return null;
    const cx = sx / n, cy = sy / n, bw = bx1 - bx0 + 1, bh = by1 - by0 + 1;
    // tables cumulées : somme d'un rectangle en 4 lectures
    const W1 = w + 1;
    const cumul = (f) => { const I = new Float64Array(W1 * (h + 1)); for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += f(y * w + x); I[(y + 1) * W1 + x + 1] = I[y * W1 + x + 1] + s; } } return I; };
    const somme = (I, x, y, l, k) => I[(y + k) * W1 + x + l] - I[y * W1 + x + l] - I[(y + k) * W1 + x] + I[y * W1 + x];
    const IL = cumul((i) => lum[i]);
    const r0 = 2, flou = new Float32Array(N);           // flou 5 × 5
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r0), y0 = Math.max(0, y - r0), x1 = Math.min(w - 1, x + r0), y1 = Math.min(h - 1, y + r0);
      flou[y * w + x] = somme(IL, x0, y0, x1 - x0 + 1, y1 - y0 + 1) / ((x1 - x0 + 1) * (y1 - y0 + 1));
    }
    const pente = new Float32Array(N);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; pente[i] = Math.abs(flou[i + 1] - flou[i - 1]) + Math.abs(flou[i + w] - flou[i - w]); }
    const IF = cumul((i) => fg[i]), IP = cumul((i) => pente[i]), IV = cumul((i) => flou[i]), IV2 = cumul((i) => flou[i] * flou[i]);
    /* (2026-12-27, sa règle : « on ne veut voir que la fibre, pas une partie où il y a des mélanges de couleurs ») LE PLUS
       GRAND CARRÉ D'UNE SEULE COULEUR : on part de 22 % du vêtement et on rapetisse tant que la zone mêle des couleurs. Aucune
       zone vraiment unie (imprimé serré) : la moins mêlée. L'écart se mesure sur les TROIS couleurs, pas sur la clarté seule. */
    // sur l'image ADOUCIE (5 × 5) : le grain d'un tricot n'est pas un mélange de couleurs
    const canal = (q) => {
      const I = cumul((i) => px[i * 4 + q]), v = new Float32Array(N);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - r0), y0 = Math.max(0, y - r0), x1 = Math.min(w - 1, x + r0), y1 = Math.min(h - 1, y + r0);
        v[y * w + x] = somme(I, x0, y0, x1 - x0 + 1, y1 - y0 + 1) / ((x1 - x0 + 1) * (y1 - y0 + 1));
      }
      return [cumul((i) => v[i]), cumul((i) => v[i] * v[i])];
    };
    const C3 = [canal(0), canal(1), canal(2)];
    /* (2026-12-28, « base-toi sur la couleur prédominante ») LA COULEUR DOMINANTE DU TISSU. Les grandes plages unies d'une AUTRE matière
       (col et poignets de fourrure) sont d'abord mises de côté, si ce qui reste fait au moins 35 % de l'article ; puis la couleur
       portée par le plus de pixels. La zone est la plus pure de cette couleur-là, même petite (le fond d'un imprimé léopard). */
    const labs = new Float32Array(N * 3), lin = new Float32Array(256);
    for (let i = 0; i < 256; i++) { const v = i / 255; lin[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    const fl = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    for (let i = 0; i < N; i++) {
      if (!fg[i]) continue;
      const R = lin[px[i * 4]], G = lin[px[i * 4 + 1]], B = lin[px[i * 4 + 2]];
      const X = fl((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047), Y = fl(R * 0.2126 + G * 0.7152 + B * 0.0722), Z = fl((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883);
      labs[i * 3] = 0.6 * (116 * Y - 16); labs[i * 3 + 1] = 500 * (X - Y); labs[i * 3 + 2] = 200 * (Y - Z);
    }
    const proche = (i, q, t) => { const a = labs[i * 3] - q[0], b = labs[i * 3 + 1] - q[1], c = labs[i * 3 + 2] - q[2]; return a * a + b * b + c * c < t * t; };
    /* Les couleurs du tissu (quatre au plus, 12 % ou davantage) ; la dominante est celle du FOND : la plus grande plage D'UN SEUL TENANT
       (les taches d’un léopard, même plus nombreuses, sont séparées). Le noir des liserés et des ombres compte quatre fois moins. */
    const dominante = (ok) => {
      const l = []; for (let i = 0; i < N; i += 7) if (fg[i] && ok(i)) l.push(i);
      const p = Math.max(1, Math.floor(l.length / 220)), p2 = Math.max(1, Math.floor(l.length / 6000)), cand = [];
      for (let u = 0; u < l.length; u += p) { const q = [labs[l[u] * 3], labs[l[u] * 3 + 1], labs[l[u] * 3 + 2]]; let k = 0, t = 0; for (let v = 0; v < l.length; v += p2) { t++; if (proche(l[v], q, 7)) k++; } cand.push({ q, k: k / t }); }
      cand.sort((x, y) => y.k - x.k);
      const pris = []; cand.forEach((c) => { if (pris.length < 4 && (c.k >= 0.1 || !pris.length) && pris.every((o) => Math.hypot(o.q[0] - c.q[0], o.q[1] - c.q[1], o.q[2] - c.q[2]) > 13)) pris.push(c); });
      if (pris.length < 2) return pris.length ? pris[0].q : null;
      const file = new Int32Array(N); let mieux = null;
      pris.forEach((c) => {
        const vu = new Uint8Array(N); let max = 0;
        for (let i = 0; i < N; i++) {
          if (vu[i] || !fg[i] || !ok(i) || !proche(i, c.q, 13)) continue;
          let u = 0, v = 0; vu[i] = 1; file[v++] = i;
          while (u < v) { const j = file[u++]; for (const o of [j - 1, j + 1, j - w, j + w]) if (o >= 0 && o < N && !vu[o] && fg[o] && ok(o) && proche(o, c.q, 13)) { vu[o] = 1; file[v++] = o; } }
          if (v > max) max = v;
        }
        c.plage = c.k * max / n * (c.q[0] < 18 ? 0.25 : 1); if (!mieux || c.plage > mieux.plage) mieux = c;
      });
      return mieux.q;
    };
    const cote = Math.min(bw, bh), diag = Math.hypot(bw, bh) || 1;
    let dom = dominante(() => true);
    if (dom && dom[0] < 18) {   // une garniture sombre (fourrure) cache la vraie couleur du tissu
      const g = Math.max(12, Math.round(0.09 * cote)), IG = cumul((i) => (fg[i] && proche(i, dom, 13) ? 1 : 0)), uni = new Uint8Array(N); let nu = 0;
      for (let y = by0; y + g <= by1 + 1; y += 2) for (let x = bx0; x + g <= bx1 + 1; x += 2) if (somme(IG, x, y, g, g) > 0.93 * g * g) for (let v = y; v < y + g; v++) uni.fill(1, v * w + x, v * w + x + g);
      for (let i = 0; i < N; i++) if (fg[i] && uni[i]) nu++;
      if (nu > 0.04 * n && n - nu > 0.35 * n) dom = dominante((i) => !uni[i]) || dom;
    }
    const ID = cumul((i) => (dom && fg[i] && proche(i, dom, 8) ? 1 : 0));
    let repli = null;
    for (let c = Math.max(12, Math.round(0.22 * cote)); c >= Math.max(9, Math.round(0.025 * cote)); c = Math.min(c - 1, Math.round(c * 0.85))) {
      const pas = Math.max(1, Math.round(c / 6)), a = c * c;
      let best = null;
      for (let y = by0; y + c <= by1 + 1; y += pas) for (let x = bx0; x + c <= bx1 + 1; x += pas) {
        if (somme(IF, x, y, c, c) / a < 0.995) continue;
        const part = somme(ID, x, y, c, c) / a;
        if (repli && part < 0.95 && part <= repli.part) continue;
        let v3 = 0;
        for (let q = 0; q < 3; q++) { const m = somme(C3[q][0], x, y, c, c) / a; v3 += Math.max(0, somme(C3[q][1], x, y, c, c) / a - m * m); }
        const ecart = Math.sqrt(v3 / 3);
        const score = ecart + 0.5 * somme(IP, x, y, c, c) / a + 4 * Math.hypot(x + c / 2 - cx, y + c / 2 - cy) / diag;
        if (part >= 0.95 && (!best || score < best.score)) best = { x, y, c, score, ecart };
        if (!repli || part > repli.part) repli = { x, y, c, part };
      }
      if (best && best.ecart <= (c > 0.06 * cote ? 7 : 5)) return { x: best.x, y: best.y, c: best.c, alpha };
    }
    return repli ? { x: repli.x, y: repli.y, c: repli.c, alpha } : null;
  };
  if (!/^data:image\\//i.test(d)) { ok({ motif: 'photo_format' }); return; }
  const im = new Image();
  im.onload = () => {
    const W = im.naturalWidth, H = im.naturalHeight;
    const k = Math.min(1, 640 / Math.max(W, H)), aw = Math.max(1, Math.round(W * k)), ah = Math.max(1, Math.round(H * k));
    const cv = document.createElement('canvas'); cv.width = aw; cv.height = ah;
    const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0, aw, ah);
    const z = zoneTissu(cx.getImageData(0, 0, aw, ah).data, aw, ah);
    if (!z) { ok({ motif: 'zone_introuvable' }); return; }
    const zone = { x: Math.round(z.x / k), y: Math.round(z.y / k), c: Math.round(z.c / k) };
    const ap = document.createElement('canvas'); ap.width = 480; ap.height = 480;
    const a = ap.getContext('2d'); a.imageSmoothingQuality = 'high'; a.drawImage(im, zone.x, zone.y, zone.c, zone.c, 0, 0, 480, 480);
    ok({ zone, source: { l: W, h: H }, apercu: ap.toDataURL('image/jpeg', 0.9), detouree: !!z.alpha });
  };
  im.onerror = () => ok({ motif: 'photo_illisible' });
  im.src = d;
})`;

/* LE GROS PLAN (pont.js produitGrosPlan, les parties canevas). Le recadrage est GARDÉ dans la page (window.__szGp, par
   jeton) : la fin le reprend tel quel, sans repasser par un PNG — à l'octet près comme le site, qui garde son canevas. */
const GP_RECADRER = `(d, zone, jeton, pro) => new Promise((ok) => {
  if (!/^data:image\\//i.test(d)) { ok({ motif: 'photo_format' }); return; }
  const im = new Image();
  im.onload = () => {
    const W = im.naturalWidth, H = im.naturalHeight, z = zone || {};
    const c = Math.round(Math.min(W, H, Math.max(16, parseInt(z.c, 10) || 0)));
    const x = Math.round(Math.max(0, Math.min(W - c, parseInt(z.x, 10) || 0))), y = Math.round(Math.max(0, Math.min(H - c, parseInt(z.y, 10) || 0)));
    const cc = Math.min(c, 600), rec = document.createElement('canvas'); rec.width = cc; rec.height = cc;
    const r = rec.getContext('2d'); r.imageSmoothingQuality = 'high'; r.drawImage(im, x, y, c, c, 0, 0, cc, cc);
    (window.__szGp || (window.__szGp = {}))[jeton] = rec;
    const out = { x, y, c };
    if (pro) {
      const big = document.createElement('canvas'); big.width = 1024; big.height = 1024;
      const bg = big.getContext('2d'); bg.imageSmoothingQuality = 'high'; { const s = Math.max(Math.min(cc, 48), Math.round(cc * 0.4)), o = Math.round((cc - s) / 2); bg.drawImage(rec, o, o, s, s, 0, 0, 1024, 1024); }   // le cœur de la zone : l'IA garde l'échelle qu'on lui montre
      out.grand = big.toDataURL('image/jpeg', 0.92);
    }
    out.png = rec.toDataURL('image/png');
    ok(out);
  };
  im.onerror = () => ok({ motif: 'photo_illisible' });
  im.src = d;
})`;
const GP_FINIR = `(jeton, image, pro) => new Promise((ok) => {
  const _gpLab = (r, g, b) => {
    const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    const R = f(r), G = f(g), B = f(b);
    const X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047, Y = R * 0.2126 + G * 0.7152 + B * 0.0722, Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
    const h = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const fx = h(X), fy = h(Y), fz = h(Z);
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  };
  const _gpRgb = (L, a, b) => {
    const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200;
    const h = (t) => (t * t * t > 0.008856 ? t * t * t : (t - 16 / 116) / 7.787);
    const X = h(fx) * 0.95047, Y = h(fy), Z = h(fz) * 1.08883;
    const g = (v) => { v = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; return Math.max(0, Math.min(255, Math.round(v * 255))); };
    return [g(X * 3.2406 - Y * 1.5372 - Z * 0.4986), g(-X * 0.9689 + Y * 1.8758 + Z * 0.0415), g(X * 0.0557 - Y * 0.2040 + Z * 1.0570)];
  };
  const _gpMoyenneLab = (d) => {
    let n = 0, L = 0, A = 0, B = 0;
    for (let i = 0; i < d.length; i += 16) {   // un pixel sur quatre suffit pour une moyenne
      if (d[i + 3] < 250) continue;
      const l = _gpLab(d[i], d[i + 1], d[i + 2]); L += l[0]; A += l[1]; B += l[2]; n++;
    }
    return n < 50 ? null : [L / n, A / n, B / n];
  };
  /* (2026-12-27, « on ne voit pas bien la fibre, ça doit être plus zoomé ») À PLAT, AU CALCUL : la lumière des plis
     (moyenne par carreaux de 60 px, interpolée) est retirée ; il ne reste que le dessin des fils autour de la couleur moyenne. */
  const _gpAplanir = (cv) => {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, img = g.getImageData(0, 0, W, H), d = img.data, P = 60;
    const nx = Math.ceil(W / P), ny = Math.ceil(H / P), m = new Float64Array(nx * ny * 3), n = new Float64Array(nx * ny), tout = [0, 0, 0];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, b = Math.floor(y / P) * nx + Math.floor(x / P); n[b]++; for (let q = 0; q < 3; q++) { m[b * 3 + q] += d[i + q]; tout[q] += d[i + q]; } }
    for (let b = 0; b < n.length; b++) for (let q = 0; q < 3; q++) m[b * 3 + q] /= n[b];
    for (let q = 0; q < 3; q++) tout[q] /= W * H;
    for (let y = 0; y < H; y++) {
      const v = Math.max(0, Math.min(ny - 1, (y + 0.5) / P - 0.5)), y0 = Math.floor(v), y1 = Math.min(ny - 1, y0 + 1), fy = v - y0;
      for (let x = 0; x < W; x++) {
        const u = Math.max(0, Math.min(nx - 1, (x + 0.5) / P - 0.5)), x0 = Math.floor(u), x1 = Math.min(nx - 1, x0 + 1), fx = u - x0, i = (y * W + x) * 4;
        for (let q = 0; q < 3; q++) {
          const bas = (m[(y0 * nx + x0) * 3 + q] * (1 - fx) + m[(y0 * nx + x1) * 3 + q] * fx) * (1 - fy) + (m[(y1 * nx + x0) * 3 + q] * (1 - fx) + m[(y1 * nx + x1) * 3 + q] * fx) * fy;
          d[i + q] = Math.round(d[i + q] - bas + tout[q]);
        }
      }
    }
    g.putImageData(img, 0, 0);
  };
  const _gpAccorderCouleur = (srcCanvas, finCanvas) => {
    try {
      const ms = _gpMoyenneLab(srcCanvas.getContext('2d').getImageData(0, 0, srcCanvas.width, srcCanvas.height).data);
      const g = finCanvas.getContext('2d'), img = g.getImageData(0, 0, finCanvas.width, finCanvas.height), d = img.data;
      const mr = _gpMoyenneLab(d);
      if (!ms || !mr) return null;
      const dL = ms[0] - mr[0], dA = ms[1] - mr[1], dB = ms[2] - mr[2];
      const avant = Math.sqrt(dL * dL + dA * dA + dB * dB);
      if (avant < 1) return { avant: Math.round(avant * 10) / 10, apres: Math.round(avant * 10) / 10 };
      for (let i = 0; i < d.length; i += 4) {
        const l = _gpLab(d[i], d[i + 1], d[i + 2]), o = _gpRgb(l[0] + dL, l[1] + dA, l[2] + dB);
        d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2];
      }
      g.putImageData(img, 0, 0);
      const m2 = _gpMoyenneLab(d), apres = m2 ? Math.hypot(ms[0] - m2[0], ms[1] - m2[1], ms[2] - m2[2]) : avant;
      return { avant: Math.round(avant * 10) / 10, apres: Math.round(apres * 10) / 10 };
    } catch (e) { return null; }   // une mesure impossible laisse le rendu de l'IA tel quel
  };
  const rec = (window.__szGp || {})[jeton];
  if (window.__szGp) delete window.__szGp[jeton];
  if (!rec) { ok({ motif: 'fal' }); return; }
  const finir = (source) => {
    const fin = document.createElement('canvas'); fin.width = 900; fin.height = 1200;
    const f = fin.getContext('2d'); f.imageSmoothingQuality = 'high';
    if (pro) {
      { const sw = source.naturalWidth || source.width, sh = source.naturalHeight || source.height, cw = Math.min(sw, sh * 3 / 4);
        f.drawImage(source, (sw - cw) / 2, 0, cw, sh, 0, 0, 900, 1200); }
      _gpAplanir(fin); const accord = _gpAccorderCouleur(rec, fin);
      ok({ image: fin.toDataURL('image/jpeg', 0.93), accord });
      return;
    }
    { const sw = source.width || source.naturalWidth, sh = source.height || source.naturalHeight, cw = Math.min(sw, sh * 3 / 4);
      f.drawImage(source, (sw - cw) / 2, 0, cw, sh, 0, 0, 900, 1200); }
    ok({ image: fin.toDataURL('image/jpeg', 0.92) });
  };
  if (!image) { finir(rec); return; }
  if (!/^data:image\\//i.test(image)) { ok({ motif: 'fal' }); return; }
  const im = new Image();
  im.onload = () => finir(im);
  im.onerror = () => ok({ motif: 'fal' });
  im.src = image;
})`;

/* LA TEINTE (shop.js _canvasSrcColorize, recopiée dans cles.json SRC) : rend l'image colorisée, ou null. */
const TEINTER = `(src, hex) => new Promise((res) => {
  function _hexToHsl(hex) {
  const r = parseInt(hex.slice(1,3),16)/255, g = parseInt(hex.slice(3,5),16)/255, b = parseInt(hex.slice(5,7),16)/255;
  const max = Math.max(r,g,b), min = Math.min(r,g,b), d = max-min;
  const l = (max+min)/2, s = d===0 ? 0 : d/(1-Math.abs(2*l-1));
  let h = 0;
  if (d>0) { if (max===r) h=((g-b)/d+6)%6; else if (max===g) h=(b-r)/d+2; else h=(r-g)/d+4; h*=60; }
  return {h, s:s*100, l:l*100};
}
  function _hslToRgb(h, s, l) {
  s /= 100; l /= 100;
  const a = s * Math.min(l, 1-l);
  const f = n => { const k=(n+h/30)%12; return Math.round((l - a*Math.max(Math.min(k-3,9-k,1),-1))*255); };
  return [f(0), f(8), f(4)];
}
  function _canvasSrcColorize(src, targetHex, cb) {
  const tHsl = _hexToHsl(targetHex);
  const isTgtAchrom = tHsl.s < 12;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const W = img.naturalWidth, H = img.naturalHeight;
    if (!W || !H) { cb(null); return; }
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.drawImage(img, 0, 0);
    try {
      const id = ctx.getImageData(0, 0, W, H), d = id.data;

      // ── 1. Couleur de fond : échantillon des 4 coins (immune aux pixels de robe sur les bords) ──
      const cs = Math.max(8, Math.floor(Math.min(W, H) * 0.07));
      let bgR=0,bgG=0,bgB=0,bgCnt=0;
      [[0,0],[W-cs,0],[0,H-cs],[W-cs,H-cs]].forEach(([ox,oy])=>{
        for(let cy=0;cy<cs;cy++){for(let cx=0;cx<cs;cx++){
          const p=((oy+cy)*W+(ox+cx))*4;
          bgR+=d[p];bgG+=d[p+1];bgB+=d[p+2];bgCnt++;
        }}
      });
      bgR=Math.round(bgR/bgCnt);bgG=Math.round(bgG/bgCnt);bgB=Math.round(bgB/bgCnt);

      // Variance des coins → tolérance adaptative (généreux : fond photo souvent pas parfaitement uniforme)
      let varSum=0;
      [[0,0],[W-cs,0],[0,H-cs],[W-cs,H-cs]].forEach(([ox,oy])=>{
        for(let cy=0;cy<cs;cy++){for(let cx=0;cx<cs;cx++){
          const p=((oy+cy)*W+(ox+cx))*4;
          const dr=d[p]-bgR,dg=d[p+1]-bgG,db=d[p+2]-bgB;
          varSum+=dr*dr+dg*dg+db*db;
        }}
      });
      const tol=Math.min(110,Math.max(55,Math.sqrt(varSum/bgCnt)*4));
      const tol2=tol*tol;

      // ── 2. Masque candidat global : tous les pixels proches de la couleur fond ──
      // (ne nécessite PAS de connectivité → capture le fond même en zones déconnectées)
      const cand=new Uint8Array(W*H);
      for(let idx=0;idx<W*H;idx++){
        const pi=idx*4,dr=d[pi]-bgR,dg=d[pi+1]-bgG,db=d[pi+2]-bgB;
        if(dr*dr+dg*dg+db*db<tol2) cand[idx]=1;
      }

      // ── 3. BFS depuis les 4 bords à travers les candidats uniquement ──
      // → exclut les pixels clairs/neutres DANS le vêtement (non connectés aux bords)
      const bgMask=new Uint8Array(W*H);
      const bfsQ=new Int32Array(W*H*2);let qH=0,qT=0;
      const enq=(x,y)=>{
        if(x<0||x>=W||y<0||y>=H)return;
        const idx=y*W+x;
        if(bgMask[idx]||!cand[idx])return;
        bgMask[idx]=1;bfsQ[qT++]=x;bfsQ[qT++]=y;
      };
      for(let x=0;x<W;x++){enq(x,0);enq(x,H-1);}
      for(let y=1;y<H-1;y++){enq(0,y);enq(W-1,y);}
      while(qH<qT){const x=bfsQ[qH++],y=bfsQ[qH++];enq(x+1,y);enq(x-1,y);enq(x,y+1);enq(x,y-1);}

      // Dilation 2px du bgMask → agrandit le fond de 2px, retire le halo colorisé aux bords
      for(let pass=0;pass<2;pass++){
        const prev=new Uint8Array(bgMask);
        for(let y2=1;y2<H-1;y2++){for(let x2=1;x2<W-1;x2++){
          const k=y2*W+x2;
          if(prev[k])continue; // déjà fond
          if(prev[k-1]||prev[k+1]||prev[k-W]||prev[k+W])bgMask[k]=1;
        }}
      }

      // ── 4. Auto-détection teinte dominante (pixels vêtement uniquement) ──
      const hBins=new Float32Array(36);
      for(let y=Math.floor(H*0.05);y<Math.floor(H*0.95);y+=4){
        for(let x=Math.floor(W*0.1);x<Math.floor(W*0.9);x+=4){
          const idx=y*W+x;if(bgMask[idx])continue;
          const pi=idx*4,rn=d[pi]/255,gn=d[pi+1]/255,bn=d[pi+2]/255;
          const max=Math.max(rn,gn,bn),min=Math.min(rn,gn,bn),delta=max-min;
          if(delta<0.012)continue;
          const lc=(max+min)/2,sc=lc>0.5?delta/(2-max-min):delta/(max+min);
          if(sc<0.18)continue;
          let hc;if(max===rn)hc=((gn-bn)/delta)%6;else if(max===gn)hc=(bn-rn)/delta+2;else hc=(rn-gn)/delta+4;
          hc=hc*60;if(hc<0)hc+=360;if(hc>=360)hc-=360;
          hBins[Math.floor(hc/10)%36]+=sc;
        }
      }
      let domBin=0,maxScore=0;
      for(let b=0;b<36;b++){const score=hBins[(b+34)%36]+hBins[(b+35)%36]+hBins[b]+hBins[(b+1)%36]+hBins[(b+2)%36];if(score>maxScore){maxScore=score;domBin=b;}}
      const garmentH=maxScore>0.2?domBin*10+5:-1;

      // ── 5. Colorisation + fond transparent ──
      for(let idx=0;idx<W*H;idx++){
        const i=idx*4;
        if(bgMask[idx]){d[i]=d[i+1]=d[i+2]=0;d[i+3]=0;continue;} // fond → transparent

        const r=d[i],g=d[i+1],b=d[i+2];
        const rn=r/255,gn=g/255,bn=b/255;
        const max=Math.max(rn,gn,bn),min=Math.min(rn,gn,bn);
        const lc=(max+min)/2,delta=max-min,origLPct=lc*100;
        let weight=1.0;

        if(garmentH>=0&&delta>=0.05){
          const sc=lc>0.5?delta/(2-max-min):delta/(max+min);
          if(sc>=0.22){
            let hc;if(max===rn)hc=((gn-bn)/delta)%6;else if(max===gn)hc=(bn-rn)/delta+2;else hc=(rn-gn)/delta+4;
            hc=hc*60;if(hc<0)hc+=360;
            let hd=Math.abs(hc-garmentH);if(hd>180)hd=360-hd;
            if(hd>60){d[i+3]=255;continue;} // logo/impression : couleur originale opaque
            if(hd>35)weight=1-(hd-35)/25;
          }
        }

        // Protection peau YCbCr
        const Cb=-0.168736*r-0.331264*g+0.5*b+128,Cr=0.5*r-0.418688*g-0.081312*b+128;
        if(Cb>80&&Cb<122&&Cr>133&&Cr<173){d[i+3]=255;continue;}

        let nr,ng,nb;
        if(isTgtAchrom){const factor=tHsl.l<30?0.48:(tHsl.l>70?1.45:1);const v=Math.round(Math.min(255,origLPct*factor*2.55));nr=v;ng=v;nb=v;}
        else [nr,ng,nb]=_hslToRgb(tHsl.h,tHsl.s,origLPct);

        if(weight<1.0){d[i]=Math.round(r+(nr-r)*weight);d[i+1]=Math.round(g+(ng-g)*weight);d[i+2]=Math.round(b+(nb-b)*weight);}
        else{d[i]=nr;d[i+1]=ng;d[i+2]=nb;}
        d[i+3]=255;
      }

      ctx.putImageData(id,0,0);
      // WebP avec alpha ou PNG — jamais JPEG (perd la transparence)
      const webp=cv.toDataURL('image/webp',0.92);
      cb(webp.startsWith('data:image/webp')?webp:cv.toDataURL('image/png'));
    } catch(e){ cb(null); }
  };
  img.onerror=()=>cb(null);
  img.src=src;
}
  try { _canvasSrcColorize(src, hex, (u) => res(u || null)); } catch (e) { res(null); }
})`;

/* NORMALISER (imagetools.js normalizeImage) : redressée selon l'EXIF, réduite à 1 400 × 1 867, rehaussée, WebP 0,92.
   Une image illisible revient telle quelle. Les aides sont recopiées du site (cles.json SRC). */
/* fidele : redressée et réduite SEULEMENT. _enhance vise une photo d'appareil : sur une image FINIE (fond blanc), il assombrit
   le tout, et d'autant plus que le blanc domine — chaque photo sortait à un niveau différent (2026-12-27). */
const NORMALISER = `(base64, fidele) => new Promise((resolve) => {
  const W = 1400, H = 1867, Q = 0.92;
  const _exifOrientation = (donnee) => {
    try {
      let octets;
      if (typeof donnee === 'string') {
        const i = donnee.indexOf(',');
        if (i < 0) return 1;
        const bin = atob(donnee.slice(i + 1));
        // ⚠ On ne lit que les 128 premiers Ko : l'EXIF vit au tout début du
        // fichier, et décoder 5 Mo pour trouver deux octets serait absurde.
        const n = Math.min(bin.length, 131072);
        octets = new Uint8Array(n);
        for (let k = 0; k < n; k++) octets[k] = bin.charCodeAt(k);
      } else {
        octets = new Uint8Array(donnee, 0, Math.min(donnee.byteLength, 131072));
      }
      const v = new DataView(octets.buffer, octets.byteOffset, octets.byteLength);
      if (v.getUint16(0, false) !== 0xFFD8) return 1;      // pas un JPEG
      let d = 2;
      while (d < v.byteLength - 4) {
        const marque = v.getUint16(d, false);
        const taille = v.getUint16(d + 2, false);
        if (marque === 0xFFE1) {                            // APP1 = EXIF
          if (v.getUint32(d + 4, false) !== 0x45786966) return 1;   // « Exif »
          const t = d + 10;
          const petitBout = v.getUint16(t, false) === 0x4949;
          const debut = t + v.getUint32(t + 4, !petitBout);
          const nb = v.getUint16(debut, !petitBout);
          for (let k = 0; k < nb; k++) {
            const e = debut + 2 + k * 12;
            if (v.getUint16(e, !petitBout) === 0x0112) {    // Orientation
              const o = v.getUint16(e + 8, !petitBout);
              return (o >= 1 && o <= 8) ? o : 1;
            }
          }
          return 1;
        }
        if ((marque & 0xFF00) !== 0xFF00) break;
        d += 2 + taille;
      }
      return 1;
    } catch (e) { return 1; }
  };
  const _redresser = (canevas, orientation) => {
    const o = parseInt(orientation, 10) || 1;
    if (o === 1) return canevas;
    const l = canevas.width, h = canevas.height;
    const tourne = (o >= 5 && o <= 8);
    const c = document.createElement('canvas');
    c.width = tourne ? h : l;
    c.height = tourne ? l : h;
    const x = c.getContext('2d');
    switch (o) {
      case 2: x.translate(l, 0); x.scale(-1, 1); break;
      case 3: x.translate(l, h); x.rotate(Math.PI); break;
      case 4: x.translate(0, h); x.scale(1, -1); break;
      case 5: x.rotate(0.5 * Math.PI); x.scale(1, -1); break;
      case 6: x.rotate(0.5 * Math.PI); x.translate(0, -h); break;
      case 7: x.rotate(0.5 * Math.PI); x.translate(l, -h); x.scale(-1, 1); break;
      case 8: x.rotate(-0.5 * Math.PI); x.translate(-l, 0); break;
      default: break;
    }
    x.drawImage(canevas, 0, 0);
    return c;
  };
  const _canevasDe = (img) => {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth || img.width;
    c.height = img.naturalHeight || img.height;
    c.getContext('2d').drawImage(img, 0, 0);
    return c;
  };
  const _resize = (img) => {
    const nw = img.naturalWidth || img.width;
    const nh = img.naturalHeight || img.height;
    const scale = Math.min(1, W / nw, H / nh);
    const cw = Math.round(nw * scale);
    const ch = Math.round(nh * scale);
    const c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    c.getContext('2d').drawImage(img, 0, 0, cw, ch);
    return c;
  };
  const _enhance = (canvas) => {
    const ctx = canvas.getContext('2d');
    const d = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const px = d.data;
    let sum = 0, lo = 255, hi = 0;
    for (let i = 0; i < px.length; i += 4) {
      const v = px[i] * 0.299 + px[i+1] * 0.587 + px[i+2] * 0.114;
      sum += v; if (v < lo) lo = v; if (v > hi) hi = v;
    }
    const avg = sum / (px.length / 4);
    const br  = (128 - avg) * 0.28;
    const range = hi - lo || 1;
    const cont  = range < 190 ? Math.min(1.45, 190 / range) : 1;
    const mid   = (lo + hi) / 2;
    for (let i = 0; i < px.length; i += 4) {
      for (let ch = 0; ch < 3; ch++) {
        let v = (px[i+ch] - mid) * cont + mid + br;
        px[i+ch] = v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
      }
    }
    ctx.putImageData(d, 0, 0);
    return canvas;
  };
  const orient = _exifOrientation(base64);
  const img = new Image();
  let fait = false;
  const draw = () => {
    if (fait) return; fait = true;
    try { const c = _resize(_redresser(_canevasDe(img), orient)); resolve((fidele ? c : _enhance(c)).toDataURL('image/webp', Q)); }
    catch (e) { resolve(base64); }
  };
  img.onload = draw;
  img.onerror = () => resolve(base64);
  img.src = base64;
  if (img.complete && img.naturalWidth > 0) draw();
})`;

/* LA VIGNETTE D'UNE PHOTO (photos.js _vignetteDe) : jamais agrandie, WebP 0,72 ; '' si l'image ne se lit pas. */
const VIGNETTE = `(donnee, cote) => new Promise((resolve) => {
  try {
    const img = new Image();
    img.onload = () => {
      try {
        const r = Math.min(cote / img.width, cote / img.height, 1);
        const cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(img.width * r));
        cv.height = Math.max(1, Math.round(img.height * r));
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        resolve(cv.toDataURL('image/webp', 0.72));
      } catch (e) { resolve(''); }
    };
    img.onerror = () => resolve('');
    img.src = donnee;
  } catch (e) { resolve(''); }
})`;

/* PIVOTER — imagetools.js pivoter : un quart de tour (90, 180, 270), réencodé en WebP 0,92 ; une image illisible est
   rendue telle quelle. */
const PIVOTER = `(base64, degres) => new Promise((resolve) => {
  const Q = 0.92;
  const img = new Image();
  const faire = () => {
    try {
      const d = ((parseInt(degres, 10) || 90) % 360 + 360) % 360;
      const l = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      const quart = (d === 90 || d === 270);
      const c = document.createElement('canvas');
      c.width = quart ? h : l;
      c.height = quart ? l : h;
      const x = c.getContext('2d');
      x.translate(c.width / 2, c.height / 2);
      x.rotate(d * Math.PI / 180);
      x.drawImage(img, -l / 2, -h / 2);
      resolve(c.toDataURL('image/webp', Q));
    } catch (e) { resolve(base64); }
  };
  img.onload = faire;
  img.onerror = () => resolve(base64);
  img.src = base64;
  if (img.complete && img.naturalWidth > 0) faire();
})`;


/* (2026-12-01) LES ICÔNES (admin.js _iconeAjouterCoeur, _iconeIcoCoeur, _icoConvertirCoeur) — copiées de imagetools.js :
   ICONE = processIconData (96 px au plus, PNG) ; PNG_ICO = pngToIco (un .ico multi-résolution, chaque taille en PNG depuis
   l'ORIGINAL). Elles RÉSOLVENT { err } au lieu de rejeter : la page d'images ne rend que des valeurs. */
const ICONE = `(dataUrl) => new Promise((resolve) => {
  if (!/^data:image\\//i.test(String(dataUrl || ''))) { resolve({ err: 'Format non supporté (PNG/JPG/WebP requis)' }); return; }
  const img = new Image();
  img.onerror = () => resolve({ err: 'Image invalide ou corrompue' });
  img.onload = () => {
    try {
      const MAX = 96;
      const nw = img.naturalWidth || img.width, nh = img.naturalHeight || img.height;
      const scale = Math.min(1, MAX / nw, MAX / nh);
      const cw = Math.max(1, Math.round(nw * scale)), ch = Math.max(1, Math.round(nh * scale));
      const c = document.createElement('canvas'); c.width = cw; c.height = ch;
      c.getContext('2d').drawImage(img, 0, 0, cw, ch);
      resolve(c.toDataURL('image/png'));
    } catch (err) { resolve({ err: err.message || 'Erreur de traitement' }); }
  };
  img.src = dataUrl;
})`;
const PNG_ICO = `(base64Png, sizes) => new Promise((resolve) => {
  const _dataUrlToBytes = (dataUrl) => { const bin = atob(dataUrl.split(',')[1]); const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); return bytes; };
  sizes = (sizes && sizes.length) ? sizes : [16, 32, 48, 64, 128, 256];
  const img = new Image();
  let fait = false;
  img.onerror = () => resolve({ err: 'Image invalide' });
  const build = () => {
    if (fait) return; fait = true;
    try {
      const nw = img.naturalWidth || img.width, nh = img.naturalHeight || img.height;
      const pngBlocks = sizes.map(size => {
        const c = document.createElement('canvas');
        c.width = size; c.height = size;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        const scale = Math.min(size / nw, size / nh);
        const dw = Math.max(1, Math.round(nw * scale)), dh = Math.max(1, Math.round(nh * scale));
        ctx.drawImage(img, Math.round((size - dw) / 2), Math.round((size - dh) / 2), dw, dh);
        return _dataUrlToBytes(c.toDataURL('image/png'));
      });
      const headerSize = 6 + 16 * sizes.length;
      const buf = new Uint8Array(headerSize + pngBlocks.reduce((s,b)=>s+b.length,0));
      const dv = new DataView(buf.buffer);
      dv.setUint16(2, 1, true);
      dv.setUint16(4, sizes.length, true);
      let offset = headerSize;
      sizes.forEach((size, i) => {
        const e = 6 + i * 16;
        const dim = size >= 256 ? 0 : size;
        buf[e] = dim; buf[e+1] = dim; buf[e+2] = 0; buf[e+3] = 0;
        dv.setUint16(e+4, 1, true); dv.setUint16(e+6, 32, true);
        dv.setUint32(e+8, pngBlocks[i].length, true);
        dv.setUint32(e+12, offset, true);
        buf.set(pngBlocks[i], offset);
        offset += pngBlocks[i].length;
      });
      let bin = ''; for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
      resolve('data:image/x-icon;base64,' + btoa(bin));
    } catch (e) { resolve({ err: (e && e.message) || String(e) }); }
  };
  img.onload = build;
  img.src = base64Png;
  if (img.complete && img.naturalWidth > 0) build();
})`;


/* (2026-12-01) LES RÈGLES DE STYLE DU SITE, LUES PAR UN MOTEUR DE RENDU (pont.js produitApercu lit document.styleSheets) : les
   feuilles du site, dans l'ordre de la page, posées dans des <style> le temps de les lire — chaque règle de premier niveau
   { sel, txt } telle que le navigateur la sérialise (comme dans la page) — et l'accent calculé (--c-accent). Retirées ensuite. */
const REGLES_CSS = `(feuilles) => new Promise((resolve) => {
  const poses = [];
  try {
    const regles = [];
    for (const t of (feuilles || [])) { const el = document.createElement('style'); el.textContent = String(t || ''); document.head.appendChild(el); poses.push(el); }
    for (const el of poses) { const l = (el.sheet && el.sheet.cssRules) || []; for (const r of l) regles.push({ sel: r.selectorText || '', txt: r.cssText }); }
    const accent = (getComputedStyle(document.documentElement).getPropertyValue('--c-accent') || '').trim();
    resolve({ regles, accent });
  } catch (e) { resolve({ err: String((e && e.message) || e) }); }
  finally { poses.forEach((el) => { try { el.remove(); } catch (e) {} }); }
})`;

module.exports = { REGLES_CSS, ICONE, PNG_ICO, PIVOTER, VIGNETTE, COMPRESSER, VERS_JPEG, RETIRER_FOND, PART_TRANSPARENTE, POSER_FOND, ZONE_TISSU, GP_RECADRER, GP_FINIR, TEINTER, NORMALISER };
