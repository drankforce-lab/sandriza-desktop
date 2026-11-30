'use strict';
/* ══ LA COULEUR DU VÊTEMENT SANS MANNEQUIN — réécrite d'après couleurfantome.js (assortirImages) ══
   Le rendu « sans mannequin » de The New Black revient parfois d'une autre teinte (un suède caramel rendu kaki pâle).
   On reprend la couleur du vêtement ENVOYÉ : sur les seuls pixels du vêtement (le fond n'est jamais touché), un transfert
   de Reinhard en CIELAB — a, b entièrement (rapport d'écarts borné 0,5–2) ; L ramenée à 85 % (±30), son écart à moitié
   (0,8–1,25) : le modelé reste celui du rendu. Une source sur un DÉCOR non uni n'est jamais utilisée (on peindrait le
   vêtement de la couleur du décor). Rien à repeindre (décor non uni, vêtement introuvable, déjà fidèle) → { motif } sans image :
   le rendu reste tel quel, et la raison voyage (couleurfantome.js surRefus).
   Comme les autres routines du moteur : une CHAÎNE évaluée dans une page (le canevas n'existe que là), qui rend
   { image, avant, apres } ou null — et { err } si une image ne se lit pas. Les octets doivent être identiques au site. */
const ASSORTIR_COULEUR = `(srcSource, srcRendu) => new Promise((resolve) => {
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

  // Les statistiques CIELAB de l'intérieur du vêtement, resserrées autour du groupe dominant (la clarté compte moitié).
  const D_GROUPE = (p, c) => Math.hypot((p[0] - c[0]) * 0.5, p[1] - c[1], p[2] - c[2]);
  const N_MIN = 150;
  const statistiques = (img, masque) => {
    const d = img.data, N = img.width * img.height;
    let total = 0; for (let p = 0; p < N; p++) if (masque.interieur[p]) total++;
    if (total < N_MIN) return null;
    const pas = Math.max(1, Math.floor(total / 200000)), labs = [];
    for (let p = 0, k = 0; p < N; p++) {
      if (!masque.interieur[p]) continue;
      if ((k++ % pas) !== 0) continue;
      const i = p * 4; labs.push(versLab(d[i], d[i + 1], d[i + 2]));
    }
    const mediane = (sel) => [0, 1, 2].map((c) => { const v = sel.map((x) => x[c]).sort((a, b) => a - b); return v[v.length >> 1]; });
    let centre = mediane(labs), sel = labs;
    for (const r of [40, 30, 25]) {
      const s2 = labs.filter((x) => D_GROUPE(x, centre) <= r);
      if (s2.length < N_MIN / 2) break;
      sel = s2; centre = mediane(sel);
    }
    const groupe = sel.length >= labs.length * 0.35;
    if (!groupe) sel = labs;
    const moy = [0, 0, 0], ec = [0, 0, 0];
    sel.forEach((x) => { for (let c = 0; c < 3; c++) moy[c] += x[c]; });
    for (let c = 0; c < 3; c++) moy[c] /= sel.length;
    sel.forEach((x) => { for (let c = 0; c < 3; c++) ec[c] += (x[c] - moy[c]) * (x[c] - moy[c]); });
    for (let c = 0; c < 3; c++) ec[c] = Math.sqrt(ec[c] / sel.length);
    const rayon = Math.max(30, 2.5 * Math.hypot(ec[0] * 0.5, ec[1], ec[2]));
    return { moy, ecart: ec, centre, rayon, groupe, n: total };
  };
  const borne = (x, a, b) => Math.max(a, Math.min(b, x));
  const RG = { partL: 0.85, decalageLMax: 30, partEcartL: 0.5, ecartL: [0.8, 1.25], ecartAB: [0.5, 2], decalageABMax: 60 };
  const reglages = (src, ren) => {
    const k = [1, 1, 1];
    const kL = ren.ecart[0] > 1.5 ? borne(src.ecart[0] / ren.ecart[0], RG.ecartL[0], RG.ecartL[1]) : 1;
    k[0] = 1 + (kL - 1) * RG.partEcartL;
    for (const c of [1, 2]) k[c] = ren.ecart[c] > 1.5 ? borne(src.ecart[c] / ren.ecart[c], RG.ecartAB[0], RG.ecartAB[1]) : 1;
    let dA = src.moy[1] - ren.moy[1], dB = src.moy[2] - ren.moy[2];
    const nAB = Math.hypot(dA, dB); if (nAB > RG.decalageABMax) { dA *= RG.decalageABMax / nAB; dB *= RG.decalageABMax / nAB; }
    const cible = [ren.moy[0] + borne(src.moy[0] - ren.moy[0], -RG.decalageLMax, RG.decalageLMax) * RG.partL, ren.moy[1] + dA, ren.moy[2] + dB];
    return { k, cible, depart: ren.moy.slice() };
  };
  const transferer = (img, masque, ren, rg) => {
    const d = img.data, N = img.width * img.height, out = new Uint8ClampedArray(d);
    for (let p = 0; p < N; p++) {
      let w = masque.poids[p]; if (w <= 0) continue;
      const i = p * 4, lab = versLab(d[i], d[i + 1], d[i + 2]);
      if (ren.groupe) { const dc = D_GROUPE(lab, ren.centre); if (dc > ren.rayon) w *= 1 - lisse(dc, ren.rayon, ren.rayon + 30); }
      if (w <= 0.002) continue;
      const L = borne(rg.cible[0] + (lab[0] - rg.depart[0]) * rg.k[0], 0, 100);
      const a = borne(rg.cible[1] + (lab[1] - rg.depart[1]) * rg.k[1], -128, 127);
      const b = borne(rg.cible[2] + (lab[2] - rg.depart[2]) * rg.k[2], -128, 127);
      const rgb = depuisLab(L, a, b);
      for (let c = 0; c < 3; c++) out[i + c] = Math.round(d[i + c] + (rgb[c] - d[i + c]) * w);
    }
    return out;
  };
  const assortir = (source, rendu, renduMesure) => {
    const ms = masqueVetement(source);
    if (!ms.fiable) return { change: false, motif: 'source_decor_non_uni' };
    const ss = statistiques(source, ms);
    if (!ss) return { change: false, motif: 'source_sans_vetement' };
    const mesure = renduMesure || rendu, mm = mesure === rendu ? null : masqueVetement(mesure);
    const mr = masqueVetement(rendu), sr = statistiques(mesure, mm || mr);
    if (!sr) return { change: false, motif: 'rendu_sans_vetement' };
    const avant = deltaE2000(ss.moy, sr.moy);
    const rg = reglages(ss, sr);
    if (avant < 1 && rg.k.every((x) => Math.abs(x - 1) < 0.05)) return { change: false, motif: 'deja_fidele' };
    const data = transferer(rendu, mr, sr, rg);
    const sa = statistiques({ data, width: rendu.width, height: rendu.height }, mr);
    return { change: true, data, avant, apres: sa ? deltaE2000(ss.moy, sa.moy) : null };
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

module.exports = { ASSORTIR_COULEUR, FILIGRANER, DEJA_TRANSPARENCE, VIGNETTE_PNG, EMPREINTE_VISUELLE };
