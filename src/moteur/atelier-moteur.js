'use strict';
/* ══ LE MOTEUR DE L'ATELIER — GÉNÉRÉ depuis assets/js/atelier.js par tools/atelier-moteur-generer.js : NE PAS MODIFIER ICI ══
   Le corps est celui du site, mot pour mot ; ses dépendances viennent du moteur (env) : TursoDB, Staff, DB, ImageTools,
   localStorage (le magasin), Date et Math (l'heure et le hasard du moteur, figés au banc), fetch, et PAGE (les passages au
   canevas, exécutés dans la page d'images avec le code du site). UNE instance par application (ESSAIS_NIP y dure). */
const ROUTINE_MOTIF = "async (d, tolerance) => {\n  const R = (v) => Math.round(v * 100) / 100;\n  const _num = (v, d) => { const n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : d; };\n  const im = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = d; });\n  if (!im) return { illisible: true };\n    const w = im.naturalWidth, h = im.naturalHeight, N = w * h;\n    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;\n    const g = cv.getContext('2d'); g.drawImage(im, 0, 0);\n    const data = g.getImageData(0, 0, w, h), px = data.data;\n    const bord = [];\n    for (let x = 0; x < w; x++) bord.push(x, (h - 1) * w + x);\n    for (let y = 0; y < h; y++) bord.push(y * w, y * w + w - 1);\n    const med = (k) => bord.map((i) => px[i * 4 + k]).sort((a, b) => a - b)[bord.length >> 1];\n    const fr = med(0), fg = med(1), fb = med(2), tol = Math.max(8, Math.min(120, _num(tolerance, 36)));\n    const dist = (i) => Math.max(Math.abs(px[i * 4] - fr), Math.abs(px[i * 4 + 1] - fg), Math.abs(px[i * 4 + 2] - fb));\n    const fond = new Uint8Array(N), pile = [];\n    bord.forEach((i) => { if (!fond[i] && dist(i) <= tol) { fond[i] = 1; pile.push(i); } });\n    while (pile.length) {\n      const i = pile.pop(), x = i % w;\n      const v = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];\n      for (let k = 0; k < 4; k++) { const j = v[k]; if (j >= 0 && j < N && !fond[j] && dist(j) <= tol) { fond[j] = 1; pile.push(j); } }\n    }\n    let retires = 0;\n    for (let i = 0; i < N; i++) {\n      if (fond[i]) { px[i * 4 + 3] = 0; retires++; continue; }\n      // le bord adouci : un pixel voisin du fond, proche de sa couleur, devient demi-transparent\n      const x = i % w;\n      if ((x > 0 && fond[i - 1]) || (x < w - 1 && fond[i + 1]) || (i >= w && fond[i - w]) || (i + w < N && fond[i + w])) {\n        const e = dist(i); if (e <= tol * 2) px[i * 4 + 3] = Math.round(px[i * 4 + 3] * Math.min(1, (e - tol) / tol + 0.35));\n      }\n    }\n    if (retires < N * 0.02) return { nonUni: true };\n    g.putImageData(data, 0, 0);\n  return { w, h, retires, png: cv.toDataURL('image/png') };\n}";
const ROUTINES_PHOTO = {
  "photoCharger": "async (d, max) => {\n  const im = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = d; });\n  if (!im) return null;\n  const f = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));\n  const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(im.naturalWidth * f)); cv.height = Math.max(1, Math.round(im.naturalHeight * f));\n  const g = cv.getContext('2d'); g.drawImage(im, 0, 0, cv.width, cv.height);\n  const A = window.__szAtl || (window.__szAtl = { n: 0 }), cle = 'p' + (++A.n);\n  A[cle] = { cv, g, data: g.getImageData(0, 0, cv.width, cv.height), fond: null };\n  return { cle, w: cv.width, h: cv.height };\n}",
  "photoSilhouette": "(cle, tolerance) => {\n  const R = (v) => Math.round(v * 100) / 100;\n  const _num = (v, d) => { const n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : d; };\n  const silhouette = (px, w, h, tolerance) => {\n    const N = w * h, bord = [];\n    for (let x = 0; x < w; x++) bord.push(x, (h - 1) * w + x);\n    for (let y = 0; y < h; y++) bord.push(y * w, y * w + w - 1);\n    const med = (k) => bord.map((i) => px[i * 4 + k]).sort((a, b) => a - b)[bord.length >> 1];\n    const fr = med(0), fg = med(1), fb = med(2), tol = Math.max(8, Math.min(120, _num(tolerance, 30)));\n    const dist = (i) => Math.max(Math.abs(px[i * 4] - fr), Math.abs(px[i * 4 + 1] - fg), Math.abs(px[i * 4 + 2] - fb));\n    const fond = new Uint8Array(N), pile = [];\n    bord.forEach((i) => { if (!fond[i] && (px[i * 4 + 3] < 20 || dist(i) <= tol)) { fond[i] = 1; pile.push(i); } });\n    while (pile.length) {\n      const i = pile.pop(), x = i % w;\n      const v = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];\n      for (let k = 0; k < 4; k++) { const j = v[k]; if (j >= 0 && j < N && !fond[j] && (px[j * 4 + 3] < 20 || dist(j) <= tol)) { fond[j] = 1; pile.push(j); } }\n    }\n    let n = 0, sx = 0, r = 0, g = 0, b = 0, haut = -1, bas = -1;\n    for (let i = 0; i < N; i++) if (!fond[i]) {\n      n++; sx += i % w; r += px[i * 4]; g += px[i * 4 + 1]; b += px[i * 4 + 2];\n      const y = Math.floor(i / w); if (haut < 0) haut = y; bas = y;\n    }\n    if (n < N * 0.03 || n > N * 0.97) return null;                 // rien de détaché du fond, ou tout\n    const cx = Math.round(sx / n);\n    const rangs = [];\n    for (let y = 0; y < h; y++) {\n      const o = y * w;\n      if (!fond[o + cx]) {\n        let x0 = cx, x1 = cx; while (x0 > 0 && !fond[o + x0 - 1]) x0--; while (x1 < w - 1 && !fond[o + x1 + 1]) x1++;\n        rangs.push({ x0, x1, ouvert: false });\n      } else {\n        let a = cx, c = cx; while (a > 0 && fond[o + a]) a--; while (c < w - 1 && fond[o + c]) c++;\n        if (fond[o + a] && fond[o + c]) { rangs.push(null); continue; }\n        let x0 = a, x1 = c; while (x0 > 0 && !fond[o + x0 - 1]) x0--; while (x1 < w - 1 && !fond[o + x1 + 1]) x1++;\n        rangs.push({ x0: fond[o + a] ? c : x0, x1: fond[o + c] ? a : x1, ouvert: true });\n      }\n    }\n    const hx = (v) => ('0' + Math.round(v / n).toString(16)).slice(-2);\n    return { fond, w, h, cx, haut, bas, rangs, couleur: ('#' + hx(r) + hx(g) + hx(b)).toUpperCase(), part: R(n / N) };\n  };\n  const ph = (window.__szAtl || {})[cle]; if (!ph) return null;\n  const sil = silhouette(ph.data.data, ph.cv.width, ph.cv.height, tolerance);\n  if (!sil) return null;\n  ph.fond = sil.fond;\n  const { fond, ...reste } = sil;\n  return reste;\n}",
  "photoDetourer": "(cle) => {\n  const ph = (window.__szAtl || {})[cle]; if (!ph || !ph.fond) throw new Error('photo perdue');\n  const px = ph.data.data, N = ph.cv.width * ph.cv.height;\n  for (let i = 0; i < N; i++) if (ph.fond[i]) px[i * 4 + 3] = 0;\n  ph.g.putImageData(ph.data, 0, 0);\n  return ph.cv.toDataURL('image/png');\n}",
  "photoJpeg": "(cle, max) => {\n  const ph = (window.__szAtl || {})[cle]; if (!ph) return '';\n  const f = Math.min(1, max / Math.max(ph.cv.width, ph.cv.height)), c2 = document.createElement('canvas');\n  c2.width = Math.round(ph.cv.width * f); c2.height = Math.round(ph.cv.height * f); c2.getContext('2d').drawImage(ph.cv, 0, 0, c2.width, c2.height);\n  return c2.toDataURL('image/jpeg', 0.85);\n}"
};

module.exports = function creerAtelier(env) {
  const { TursoDB, Staff, DB, ImageTools, localStorage, Date, Math, fetch, crypto } = env;
  const PAGE = {
    motifDetourer: (d, t) => env.page(ROUTINE_MOTIF, d, t === undefined ? null : t),
    photoCharger: (d, max) => env.page(ROUTINES_PHOTO.photoCharger, d, max),
    photoSilhouette: (cle, t) => env.page(ROUTINES_PHOTO.photoSilhouette, cle, t === undefined ? null : t),
    photoDetourer: (cle) => env.page(ROUTINES_PHOTO.photoDetourer, cle),
    photoJpeg: (cle, max) => env.page(ROUTINES_PHOTO.photoJpeg, cle, max),
  };
  const LS = 'elg_atelier_modeles';
  const CFG_CLE = 'atelier_modeles';

  /* ── LES BASES (patrons de base) ──────────────────────────────────────────
     `options` : ce que la fenêtre propose pour chacune ; valeurs par défaut. */
  /* ⚠ LOT 8 (2026-10-17) : chaque base porte sa FAMILLE — « haut » (corsage sur le buste),
     « jupe », « bas » (pantalon à fourche), « lingerie », « tete » — et ses CHOIX (option →
     liste d'OPTIONS). La 3D, la photo et la fenêtre raisonnent sur la famille et les choix,
     jamais plus sur le nom d'une base. */
  const BASES = [
    { cle: 'robe', nom: 'Robe', famille: 'haut', categorie: 'robes', pieces: 'devant, dos, pinces de taille',
      options: { encolure: 'ronde', manche: 'sans', forme: 'droite', longueur: 58 }, choix: { encolure: 'encolure', manche: 'manche', forme: 'formeRobe' } },
    { cle: 'chemisier', nom: 'Chemisier', famille: 'haut', categorie: 'hauts', pieces: 'devant, dos, manche',
      options: { encolure: 'ronde', manche: 'longue', longueur: 20 }, choix: { encolure: 'encolure', manche: 'manche' } },
    { cle: 'tshirt', nom: 'T-shirt', famille: 'haut', categorie: 'hauts', pieces: 'devant, dos, manche, bande d’encolure',
      options: { encolure: 'ronde', manche: 'courte', longueur: 22 }, choix: { encolure: 'encolure', manche: 'manche' } },
    { cle: 'chemise', nom: 'Chemise', famille: 'haut', categorie: 'hauts', pieces: 'devant (patte), dos, empiècement, manche, poignet, col, pied de col',
      options: { encolure: 'ronde', manche: 'longue', col: 'classique', longueur: 24 }, choix: { manche: 'manche', col: 'col' } },
    { cle: 'debardeur', nom: 'Débardeur', famille: 'haut', categorie: 'hauts', pieces: 'devant, dos, biais',
      options: { encolure: 'ronde', manche: 'sans', longueur: 22 }, choix: { encolure: 'encolure' } },
    { cle: 'sweat', nom: 'Sweat', famille: 'haut', categorie: 'hauts', pieces: 'devant, dos, manche, bord-côte, poignets, capuche',
      options: { encolure: 'ronde', manche: 'longue', capuche: 'non', longueur: 20 }, choix: { manche: 'manche', capuche: 'ouiNon' } },
    { cle: 'jupe', nom: 'Jupe', famille: 'jupe', categorie: 'jupes', pieces: 'devant, dos, pinces',
      options: { forme: 'droite', longueur: 58 }, choix: { forme: 'formeJupe' } },
    { cle: 'pantalon', nom: 'Pantalon', famille: 'bas', categorie: 'pantalons', pieces: 'devant, dos',
      options: { forme: 'droit', longueur: 0 }, choix: { forme: 'formePantalon' } },
    { cle: 'jean', nom: 'Jean', famille: 'bas', categorie: 'pantalons', pieces: 'devant, dos, empiècement, ceinture, poches, garde-poches, patte',
      options: { forme: 'droit', longueur: 0 }, choix: { forme: 'formePantalon' } },
    { cle: 'short', nom: 'Short', famille: 'bas', categorie: 'pantalons', pieces: 'devant, dos, ceinture',
      options: { longueur: 12 }, choix: {} },
    { cle: 'legging', nom: 'Legging', famille: 'bas', categorie: 'pantalons', pieces: 'devant, dos, ceinture élastique',
      options: { longueur: 0 }, choix: {} },
    { cle: 'culotte', nom: 'Culotte', famille: 'lingerie', categorie: 'lingerie', pieces: 'devant, dos, fond',
      options: { forme: 'classique' }, choix: { forme: 'formeCulotte' } },
    { cle: 'brassiere', nom: 'Brassière', famille: 'lingerie', categorie: 'lingerie', pieces: 'bonnets, bande, bretelles',
      options: {}, choix: {} },
    { cle: 'casquette', nom: 'Casquette', famille: 'tete', categorie: 'accessoires', pieces: '6 panneaux, visière, renfort, bande',
      options: {}, choix: {} },
    { cle: 'bob', nom: 'Bob', famille: 'tete', categorie: 'accessoires', pieces: 'calotte, côtés, bord',
      options: { longueur: 6 }, choix: {} },
    { cle: 'tuque', nom: 'Tuque', famille: 'tete', categorie: 'accessoires', pieces: '4 fuseaux, revers',
      options: { revers: 'oui', longueur: 18 }, choix: { revers: 'ouiNon' } },
  ];
  const BASE_MAP = {}; BASES.forEach((b) => { BASE_MAP[b.cle] = b; });
  const famille = (base) => (BASE_MAP[base] || {}).famille || '';
  const CATEGORIES = [
    { cle: 'robes', nom: 'Robes' }, { cle: 'hauts', nom: 'Hauts' }, { cle: 'pantalons', nom: 'Pantalons' },
    { cle: 'jupes', nom: 'Jupes' }, { cle: 'manteaux', nom: 'Manteaux' }, { cle: 'lingerie', nom: 'Lingerie' },
    { cle: 'accessoires', nom: 'Accessoires' }, { cle: 'motifs', nom: 'Motifs' },
  ];
  const ETATS = [ { cle: 'brouillon', nom: 'Brouillon' }, { cle: 'pret', nom: 'Prêt à couper' }, { cle: 'archive', nom: 'Archivé' } ];
  const OPTIONS = {
    encolure: [ { cle: 'ronde', nom: 'Ronde' }, { cle: 'v', nom: 'En V' }, { cle: 'bateau', nom: 'Bateau' } ],
    manche: [ { cle: 'sans', nom: 'Sans manche' }, { cle: 'courte', nom: 'Courte' }, { cle: 'longue', nom: 'Longue' } ],
    formeJupe: [ { cle: 'droite', nom: 'Droite' }, { cle: 'crayon', nom: 'Crayon' }, { cle: 'evasee', nom: 'Évasée' } ],
    formePantalon: [ { cle: 'droit', nom: 'Droit' }, { cle: 'large', nom: 'Large' }, { cle: 'fusele', nom: 'Fuselé' } ],
    formeRobe: [ { cle: 'droite', nom: 'Droite' }, { cle: 'trapeze', nom: 'Trapèze' } ],
    col: [ { cle: 'classique', nom: 'Classique' }, { cle: 'mao', nom: 'Mao' } ],
    ouiNon: [ { cle: 'non', nom: 'Non' }, { cle: 'oui', nom: 'Oui' } ],
    formeCulotte: [ { cle: 'classique', nom: 'Classique' }, { cle: 'haute', nom: 'Taille haute' }, { cle: 'hipster', nom: 'Hipster' } ],
  };

  /* ── LES MESURES ──────────────────────────────────────────────────────── */
  const MESURES = [
    { cle: 'poitrine', nom: 'Tour de poitrine' },
    { cle: 'taille', nom: 'Tour de taille' },
    { cle: 'hanches', nom: 'Tour de hanches' },
    { cle: 'longDos', nom: 'Longueur taille-dos' },
    { cle: 'carrure', nom: 'Carrure dos' },
    { cle: 'hautPoitrine', nom: 'Hauteur de poitrine' },
    { cle: 'cou', nom: 'Tour de cou' },
    { cle: 'tourBras', nom: 'Tour de bras' },
    { cle: 'longBras', nom: 'Longueur de bras' },
    { cle: 'montant', nom: 'Hauteur de montant' },
    { cle: 'entrejambe', nom: 'Longueur d’entrejambe' },
    { cle: 'sousPoitrine', nom: 'Tour de dessous de poitrine' },
    { cle: 'tete', nom: 'Tour de tête' },
  ];
  const TAILLES = ['XS', 'S', 'M', 'L', 'XL'];
  // Point de départ, corrigeable (voir l'en-tête). Une colonne par taille, dans l'ordre de TAILLES.
  const STANDARD = {
    poitrine:     [80, 86, 92, 98, 104],
    taille:       [62, 68, 74, 80, 86],
    hanches:      [88, 94, 100, 106, 112],
    longDos:      [40, 41, 42, 43, 44],
    carrure:      [34, 35, 36, 37, 38],
    hautPoitrine: [24, 25, 26, 27, 28],
    cou:          [34, 35, 36, 37, 38],
    tourBras:     [25, 27, 29, 31, 33],
    longBras:     [58, 59, 60, 61, 62],
    montant:      [25, 26, 27, 28, 29],
    entrejambe:   [76, 77, 78, 79, 80],
    sousPoitrine: [68, 73, 78, 83, 88],
    tete:         [54, 55, 56, 57, 58],
  };
  /* LE MANNEQUIN HOMME (2026-10-18, sa demande : « il faut avoir un modèle homme et femme ») : le corps
     de l'aperçu 3D seulement — le patron garde ses propres mesures. Mesures de confection homme courantes
     (carrure plus large, taille moins marquée, hanches proches du tour de poitrine, cou et bras plus forts). */
  const STANDARD_HOMME = {
    poitrine:     [86, 92, 98, 104, 110],
    taille:       [72, 78, 84, 90, 96],
    hanches:      [86, 92, 98, 104, 110],
    longDos:      [43, 44, 45, 46, 47],
    carrure:      [39, 41, 43, 45, 47],
    hautPoitrine: [25, 26, 27, 28, 29],
    cou:          [36, 38, 40, 42, 44],
    tourBras:     [28, 30, 32, 34, 36],
    longBras:     [61, 62, 63, 64, 65],
    montant:      [26, 27, 28, 29, 30],
    entrejambe:   [79, 80, 81, 82, 83],
    sousPoitrine: [82, 88, 94, 100, 106],
    tete:         [56, 57, 58, 59, 60],
  };
  const STATURE = { femme: 165, homme: 178 };
  const GENRES = ['femme', 'homme'];
  const AISANCES = { poitrine: 6, taille: 4, hanches: 4 };
  const mesuresHomme = (tl) => {
    const k = TAILLES.indexOf(tl), i = k < 0 ? 2 : k, t = {};
    MESURES.forEach((m) => { t[m.cle] = STANDARD_HOMME[m.cle][i]; });
    return t;
  };
  const tableauStandard = () => {
    const t = {};
    TAILLES.forEach((tl, i) => { t[tl] = {}; MESURES.forEach((m) => { t[tl][m.cle] = STANDARD[m.cle][i]; }); });
    return t;
  };

  /* ── OUTILS DE GÉOMÉTRIE ──────────────────────────────────────────────── */
  const R = (v) => Math.round(v * 100) / 100;
  const P = (x, y) => ({ x: R(x), y: R(y) });
  const C = (x, y, c1x, c1y, c2x, c2y) => ({ x: R(x), y: R(y), c1: P(c1x, c1y), c2: P(c2x, c2y) });
  const _cubique = (a, b, c, d, t) => {
    const u = 1 - t;
    return { x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x,
             y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y };
  };
  /* Le contour en points serrés (les courbes échantillonnées) : sert aux
     longueurs, aux aires, à la boîte englobante et aux exports en segments. */
  const echantillonner = (contour, pas) => {
    const n = Math.max(4, pas || 24);
    const out = [];
    if (!Array.isArray(contour) || !contour.length) return out;
    for (let i = 0; i < contour.length; i++) {
      const a = contour[i === 0 ? contour.length - 1 : i - 1];
      const b = contour[i];
      if (i === 0) { out.push({ x: b.x, y: b.y }); continue; }
      if (b.c1 && b.c2) {
        for (let k = 1; k <= n; k++) out.push(_cubique(a, b.c1, b.c2, b, k / n));
      } else out.push({ x: b.x, y: b.y });
    }
    // Fermeture : du dernier au premier nœud (courbe si le premier en porte une).
    const f = contour[0], l = contour[contour.length - 1];
    if (f.c1 && f.c2) for (let k = 1; k < n; k++) out.push(_cubique(l, f.c1, f.c2, f, k / n));
    return out;
  };
  const longueurSegment = (a, b, pas) => {
    if (!(b.c1 && b.c2)) return Math.hypot(b.x - a.x, b.y - a.y);
    let L = 0, p = a; const n = pas || 40;
    for (let k = 1; k <= n; k++) { const q = _cubique(a, b.c1, b.c2, b, k / n); L += Math.hypot(q.x - p.x, q.y - p.y); p = q; }
    return L;
  };
  const boite = (contour) => {
    const pts = echantillonner(contour, 16);
    if (!pts.length) return { x: 0, y: 0, l: 0, h: 0 };
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    pts.forEach((p) => { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); });
    return { x: R(x0), y: R(y0), l: R(x1 - x0), h: R(y1 - y0) };
  };
  const aire = (contour) => {
    const pts = echantillonner(contour, 16);
    let s = 0;
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a.x * b.y - b.x * a.y; }
    return Math.abs(s) / 2;
  };
  const perimetre = (contour) => {
    let L = 0;
    for (let i = 0; i < contour.length; i++) L += longueurSegment(contour[i === 0 ? contour.length - 1 : i - 1], contour[i]);
    return L;
  };

  /* ── LES TRACÉS DE BASE ───────────────────────────────────────────────────
     Une fonction par base : (mesures d'UNE taille, options, aisances) → pièces.
     Construction par blocs, classique et volontairement lisible ; chaque
     longueur se rattache à une mesure. Demi-devant et demi-dos au pli
     (milieu devant / milieu dos à x = 0). */
  const _num = (v, d) => { const n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : d; };
  const _m = (mes, cle) => _num(mes && mes[cle], STANDARD[cle][2]);

  const _corsage = (mes, opt, ais, dos, longSousTaille, pinces) => {
    const Pq = (_m(mes, 'poitrine') + ais.poitrine) / 4 + (dos ? -0.5 : 0.5);   // demi-largeur à la poitrine
    const Tq = (_m(mes, 'taille') + ais.taille) / 4 + (dos ? -0.5 : 0.5);
    const Hq = (_m(mes, 'hanches') + ais.hanches) / 4 + (dos ? -0.5 : 0.5);
    const LD = _m(mes, 'longDos');
    const cou = _m(mes, 'cou');
    const nw = cou / 6 + 0.5 + (opt.encolure === 'bateau' ? 3 : 0);               // largeur d'encolure
    const ndF = opt.encolure === 'v' ? _m(mes, 'hautPoitrine') * 0.7 : cou / 6 + 2;
    const nd = dos ? 2 : ndF;                                                      // profondeur d'encolure
    const sw = opt.bretelle ? nw + opt.bretelle : _m(mes, 'carrure') / 2 + 1;       // point d'épaule (ou bout de bretelle)
    const pente = dos ? 4 : 4.5;
    const AD = _m(mes, 'poitrine') / 10 + 11.5 + (opt.bretelle ? 2.5 : 0);         // profondeur d'emmanchure
    const yT = LD, yH = LD + 20, yB = LD + longSousTaille;
    const ecart = Math.max(0, Pq - Tq);
    const d = pinces ? Math.min(ecart * 0.5, 3.5) : 0;                             // ampleur de la pince
    const xTs = Tq + d;                                                            // côté, à la taille
    const xH = Math.max(Hq, xTs);
    const xB = xH + (opt.evase || 0);
    const contour = [
      P(0, nd),
      C(nw, 0, nw * 0.6, nd, nw, nd * 0.45),                                       // encolure
      P(sw, pente),                                                                // épaule
      C(Pq, AD, sw - 0.8, AD * 0.55, sw + (Pq - sw) * 0.15, AD),                   // emmanchure
      P(xTs, yT),                                                                  // côté jusqu'à la taille
      C(xH, Math.min(yH, yB), xTs + (xH - xTs) * 0.3, yT + 8, xH, yH - 6),         // galbe de hanche
      ...(yB > yH ? [P(xB, yB)] : []),
      P(0, yB),                                                                    // bas
    ];
    const apX = dos ? Pq * 0.45 : _m(mes, 'poitrine') / 10;
    const pinceT = d > 0 ? { sommet: P(apX, dos ? AD - 2 : _m(mes, 'hautPoitrine') + 2),
      gauche: P(apX - d / 2, yT), droite: P(apX + d / 2, yT),
      bas: (yB > yT + 10) ? P(apX, Math.min(yT + 14, yB - 2)) : null } : null;
    return {
      contour, pinces: pinceT ? [pinceT] : [],
      crans: [P(Pq, AD - 0.01), P(xTs, yT)].concat(dos ? [P(sw - 2.5, AD * 0.55)] : [P(sw - 1, AD * 0.6)]),
      droitFil: { a: P(xH * 0.55, yT - 8), b: P(xH * 0.55, Math.min(yB - 4, yT + 20)) },
      pli: { a: P(0, nd), b: P(0, yB) },
      mesures: { emmanchure: R(longueurSegment(contour[2], contour[3])), cote: R(longueurSegment(contour[3], contour[4]) + longueurSegment(contour[4], contour[5])) },
    };
  };

  /* La manche. ⚠ La TÊTE se règle sur l'emmanchure réelle (devant + dos) : on cherche la hauteur de tête
     qui donne une tête de 5 % plus longue que l'emmanchure — l'embu d'une manche montée. Un embu fixe en
     hauteur donnait 13 %, impossible à résorber au montage. */
  const _teteManche = (w, ch) => perimetreOuvert([P(-w, ch), C(0, 0, -w * 0.55, ch * 0.85, -w * 0.45, 0), C(w, ch, w * 0.45, 0, w * 0.55, ch * 0.85)]);
  const _manche = (mes, opt, emmanchure) => {
    const bras = _m(mes, 'tourBras') + 5;                                          // tour de bras + aisance
    const w = bras / 2;
    const cible = emmanchure * 1.05;
    let lo = 4, hi = 24;
    for (let k = 0; k < 30; k++) { const mi = (lo + hi) / 2; if (_teteManche(w, mi) < cible) lo = mi; else hi = mi; }
    const ch = (lo + hi) / 2;                                                      // hauteur de tête
    const L = opt.manche === 'courte' ? 22 : _m(mes, 'longBras');
    const poignet = opt.manche === 'courte' ? bras - 2 : Math.max(20, bras * 0.72);
    const p = poignet / 2;
    return {
      contour: [
        P(-w, ch),
        C(0, 0, -w * 0.55, ch * 0.85, -w * 0.45, 0),
        C(w, ch, w * 0.45, 0, w * 0.55, ch * 0.85),
        P(p, L), P(-p, L),
      ],
      pinces: [], crans: [P(0, 0), P(-w * 0.62, ch * 0.62), P(w * 0.6, ch * 0.6), P(w * 0.64, ch * 0.66)],
      droitFil: { a: P(0, ch + 4), b: P(0, L - 4) }, pli: null,
      mesures: { tete: R(_teteManche(w, ch)), embu: R(_teteManche(w, ch) - emmanchure) },
    };
  };
  const perimetreOuvert = (noeuds) => { let L = 0; for (let i = 1; i < noeuds.length; i++) L += longueurSegment(noeuds[i - 1], noeuds[i]); return L; };

  const _jupe = (mes, opt, ais, dos) => {
    const Tq = (_m(mes, 'taille') + ais.taille) / 4 + (dos ? -0.5 : 0.5);
    const Hq = (_m(mes, 'hanches') + ais.hanches) / 4 + (dos ? -0.5 : 0.5);
    const L = Math.max(30, _num(opt.longueur, 58));
    const d = Math.min(Math.max(0, Hq - Tq) * 0.5, dos ? 3 : 2.5);
    const xT = Tq + d;
    const ev = opt.forme === 'evasee' ? 7 : (opt.forme === 'crayon' ? -2.5 : 0);
    const contour = [
      P(0, dos ? 1 : 0),
      C(xT, 0, xT * 0.5, dos ? 1 : 0, xT * 0.85, 0),
      C(Hq, 20, xT + (Hq - xT) * 0.6, 4, Hq, 14),
      P(Hq + ev, L),
      P(0, L),
    ];
    const apX = Hq * (dos ? 0.5 : 0.45);
    return {
      contour, pinces: d > 0 ? [{ sommet: P(apX, dos ? 14 : 10), gauche: P(apX - d / 2, 0.1), droite: P(apX + d / 2, 0.1), bas: null }] : [],
      crans: [P(Hq, 20)], droitFil: { a: P(Hq * 0.5, 24), b: P(Hq * 0.5, L - 6) }, pli: { a: P(0, dos ? 1 : 0), b: P(0, L) },
      mesures: { cote: R(longueurSegment(contour[1], contour[2]) + longueurSegment(contour[2], contour[3])) },
    };
  };

  const _pantalon = (mes, opt, ais, dos) => {
    const kx = opt.extensible ? 0.92 : 1;
    const Hq = ((_m(mes, 'hanches') + ais.hanches) / 4 + (dos ? 0.5 : -0.5)) * kx;
    const Tq = ((_m(mes, 'taille') + ais.taille) / 4 + (dos ? 0.5 : -0.5)) * kx;
    const mont = _m(mes, 'montant') + 1;
    const ext = _m(mes, 'hanches') / (dos ? 8 : 16) * kx;                          // fourche
    const jambe = _num(opt.longueur, 0) > 0 ? _num(opt.longueur, 0) : _m(mes, 'entrejambe');
    const L = mont + jambe;
    let genou = opt.forme === 'large' ? 30 : (opt.forme === 'fusele' ? 19 : 23);
    let bas = opt.forme === 'large' ? 32 : (opt.forme === 'fusele' ? 16 : 22);
    if (opt.court) { genou = (Hq + ext) * 0.93; bas = (Hq + ext) * 0.9; }         // le short : la cuisse, pas le genou
    if (opt.extensible) { genou = 17; bas = 13; }
    const mid = (Hq + ext) / 2;                                                     // pli de la jambe
    const d = opt.extensible ? 0 : Math.min(Math.max(0, Hq - Tq) * 0.5, 2.5);
    const yK = mont + jambe * 0.5;
    // x = 0 : côté ; la fourche part vers la droite (milieu devant / dos).
    const contour = [
      P(0, 0),                                                                     // taille, côté
      P(Tq + d, dos ? -2 : 0),                                                     // taille, milieu
      P(Hq, mont * 0.55),                                                          // milieu, jusqu'à la fourche
      C(Hq + ext, mont, Hq, mont * 0.85, Hq + ext * 0.4, mont),                    // courbe de fourche
      P(mid + genou / 2, yK),                                                      // entrejambe jusqu'au genou
      P(mid + bas / 2, L),
      P(mid - bas / 2, L),
      P(mid - genou / 2, yK),
      C(0, 0, -0.5, mont * 0.7, -0.4, mont * 0.25),                                // côté, galbe de hanche
    ];
    return {
      contour, pinces: d > 0 ? [{ sommet: P((Tq + d) * 0.5, dos ? 12 : 9), gauche: P((Tq + d) * 0.5 - d / 2, dos ? -1 : 0.1), droite: P((Tq + d) * 0.5 + d / 2, dos ? -1.2 : 0.1), bas: null }] : [],
      crans: [P(mid + genou / 2, yK), P(mid - genou / 2, yK)].concat(dos ? [P(Hq + ext * 0.5, mont * 0.96), P(Hq + ext * 0.3, mont * 0.9)] : [P(Hq + ext * 0.4, mont * 0.95)]),
      droitFil: { a: P(mid, mont + 4), b: P(mid, L - 6) }, pli: null,
      mesures: { fourche: R(longueurSegment(contour[2], contour[3])), entrejambe: R(longueurSegment(contour[3], contour[4]) + longueurSegment(contour[4], contour[5])) },
    };
  };


  /* ── LOT 8 : LES AUTRES TYPES DE VÊTEMENTS (2026-10-17) ─────────────────────
     Sa demande : « les planches de dessin et modèles pour la plupart des types de
     vêtements, comme chapeau, casquette, sous-vêtement, jean, chemise, robe,
     t-shirt… ». Chaque bloc reste lisible et rattaché à une mesure ; ce sont des
     PATRONS DE BASE, à retoucher dans l'éditeur comme les autres. */
  const _rect = (l, h) => [P(0, 0), P(l, 0), P(l, h), P(0, h)];
  const _infoRect = (l, h, pli) => ({ pinces: [], crans: [], droitFil: { a: P(l / 2, Math.min(1, h / 4)), b: P(l / 2, Math.max(h - 1, h * 3 / 4)) }, pli: pli ? { a: P(0, 0), b: P(0, h) } : null, mesures: { longueur: R(l), largeur: R(h) } });
  // un arc de cercle échantillonné (rayon r, centre cx, cy, angles a0 → a1 en degrés)
  const _arc = (cx, cy, r, a0, a1, n) => { const o = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; o.push(P(cx + r * Math.cos(a), cy + r * Math.sin(a))); } return o; };
  // un fuseau (casquette, tuque) : base l, hauteur h, sommet arrondi ; x centré sur 0
  /* ⚠ (2026-10-17, vu en 3D) La largeur d'un fuseau suit un SINUS le long du méridien — c'est ce qui fait une
     coupole ronde (w = l·sin(y/R) jusqu'au quart de méridien, puis droit). Les
     courbes de Bézier d'avant donnaient une casquette aplatie et une tuque en cône. */
  const _fuseau = (l, h, nb) => {
    // une CALOTTE ronde (rayon R = nb·l / 2π : le quart de méridien, πR/2) puis une partie DROITE jusqu'à h
    const n = 18, cote = [], Rc = nb * l / (2 * Math.PI);
    for (let k = 1; k <= n; k++) { const y = h * k / n; cote.push(P(l / 2 * Math.sin(Math.min(Math.PI / 2, y / Rc)), y)); }
    return [P(0, 0)].concat(cote).concat(cote.slice().reverse().map((q) => P(-q.x, q.y)));
  };

  /* La chemise : un devant COUPÉ DEUX FOIS avec sa patte de boutonnage (2,5 cm au-delà du
     milieu), un dos au pli coupé à l'EMPIÈCEMENT (9 cm), l'empiècement double, le col, le pied
     de col et les poignets. */
  const _chemise = (mes, o, a) => {
    const L = 20 + Math.max(0, _num(o.longueur, 24) - 20);
    const dv = _corsage(mes, o, a, false, L, false), ds = _corsage(mes, o, a, true, L, false);
    const PAT = 2.5;
    dv.contour = dv.contour.map((n) => (n.x === 0 ? { ...n, x: -PAT } : n));
    dv.pli = null;
    const sw = ds.contour[2].x, yE = 9;
    const emp = { contour: [ds.contour[0], ds.contour[1], ds.contour[2], P(sw - 0.6, yE), P(0, yE)], pinces: [], crans: [P(sw - 0.6, yE)],
      droitFil: { a: P(sw * 0.4, 2.5), b: P(sw * 0.4, yE - 1) }, pli: { a: P(0, ds.contour[0].y), b: P(0, yE) }, mesures: {} };
    ds.contour = [P(0, yE), P(sw - 0.6, yE)].concat(ds.contour.slice(3));
    ds.pli = { a: P(0, yE), b: P(0, ds.pli.b.y) };
    // l'encolure entière (devant + dos, les deux côtés) : le pied de col la suit
    const enc = 2 * (longueurSegment(dv.contour[0], dv.contour[1]) + longueurSegment(emp.contour[0], emp.contour[1]));   // sans la patte : le pied de col l'ajoute à chaque bout
    const col = o.col === 'mao' ? null : { contour: [P(0, 0), P(enc / 2 + 1.5, 0), C(enc / 2 + 3, 7.5, enc / 2 + 2.2, 2.5, enc / 2 + 3, 5), P(0, 7.5)], pinces: [], crans: [], droitFil: { a: P(enc / 4, 1.5), b: P(enc / 4, 6) }, pli: { a: P(0, 0), b: P(0, 7.5) }, mesures: { longueur: R(enc + 3) } };
    const pied = { contour: [P(0, 0), P(enc / 2, 0), C(enc / 2 + PAT, 3.5, enc / 2 + 1.5, 0.3, enc / 2 + PAT, 1.8), C(0, 3.2, enc / 2, 3.8, enc / 4, 3.2)], pinces: [], crans: [], droitFil: { a: P(enc / 4, 0.8), b: P(enc / 4, 2.8) }, pli: { a: P(0, 0), b: P(0, 3.2) }, mesures: { longueur: R(enc + 2 * PAT) } };
    const poignet = _num(mes && mes.tourBras, 29) * 0.62 + 4;
    return { dv, ds, emp, col, pied, poignet, emmanchure: dv.mesures.emmanchure + ds.mesures.emmanchure };
  };

  /* La capuche du sweat : hauteur ≈ cou → sommet du crâne, profondeur ≈ demi-tour de tête. */
  const _capuche = (mes) => {
    const T = _m(mes, 'tete'), h = T * 0.6 + 2, p = T / 2 - 3, b = _m(mes, 'cou') / 2 + 4;
    return { contour: [P(0, h), C(0, 0, -1, h * 0.55, -0.5, h * 0.15), C(p, 4, p * 0.35, -1.5, p * 0.8, -0.5), C(p + 1, h * 0.7, p + 1.5, h * 0.2, p + 1.5, h * 0.45), C(b, h, p + 0.5, h * 0.9, b + 4, h)],
      pinces: [], crans: [P(b * 0.5, h)], droitFil: { a: P(p * 0.5, h * 0.3), b: P(p * 0.5, h * 0.8) }, pli: null, mesures: { encolure: R(b) } };
  };

  /* Le jean : le pantalon ajusté, une ouverture de poche au devant, l'EMPIÈCEMENT du dos (sans
     pince), la ceinture, les poches arrière, les fonds de poche, les garde-poches, la patte. */
  const _jean = (mes, o, a) => {
    const dv = _pantalon(mes, o, a, false), ds = _pantalon(mes, o, a, true);
    // le devant : l'ouverture de poche, 10 cm sur la taille et 9 cm sur le côté
    dv.contour = [P(0, 9), C(10, 0, 4.5, 8.5, 8.5, 3)].concat(dv.contour.slice(1, 8)).concat([{ ...dv.contour[8], y: 9, c2: P(-0.3, 9 + (_m(mes, 'montant') - 9) * 0.25) }]);
    dv.pinces = [];
    // le dos : l'empiècement prend la pince (7 cm au milieu, 3 cm au côté)
    const mil = ds.contour[1];
    const emp = { contour: [P(0, 0), mil, P(mil.x + 0.8, 6), P(0, 3)], pinces: [], crans: [], droitFil: { a: P(mil.x * 0.5, 0.5), b: P(mil.x * 0.5, 3.5) }, pli: null, mesures: {} };
    ds.contour = [P(0, 3), P(mil.x + 0.8, 6)].concat(ds.contour.slice(2, 8)).concat([{ ...ds.contour[8], y: 3, c2: P(-0.3, 3 + (_m(mes, 'montant') - 3) * 0.25) }]);
    ds.pinces = [];
    const tour = _m(mes, 'taille') + a.taille + 4;
    return { dv, ds, emp, ceinture: { contour: _rect(tour, 8), ..._infoRect(tour, 8) },
      pocheAr: { contour: [P(0, 0), P(14, 0), P(14, 13), P(7, 15.5), P(0, 13)], pinces: [], crans: [], droitFil: { a: P(7, 2), b: P(7, 12) }, pli: null, mesures: {} },
      fond: { contour: [P(0, 0), P(17, 0), P(17, 20), C(0, 26, 17, 25, 6, 27)], pinces: [], crans: [], droitFil: { a: P(8, 3), b: P(8, 20) }, pli: null, mesures: {} },
      garde: { contour: [P(0, 0), P(15, 0), P(15, 19), P(0, 17)], pinces: [], crans: [], droitFil: { a: P(7, 2), b: P(7, 15) }, pli: null, mesures: {} },
      patte: { contour: [P(0, 0), P(4, 0), P(4, 16), C(0, 20, 4, 18.5, 2, 20)], pinces: [], crans: [], droitFil: { a: P(2, 1), b: P(2, 15) }, pli: null, mesures: {} } };
  };

  /* La culotte (jersey extensible : 12 % de moins que les hanches). x = 0 : le milieu, au pli. */
  const _culotte = (mes, o) => {
    const H = _m(mes, 'hanches') * 0.88, mont = _m(mes, 'montant');
    const haut = o.forme === 'haute' ? 6 : o.forme === 'hipster' ? -3 : 0;          // plus haut ou plus bas sur la hanche
    const cote = Math.max(3, 6 + haut), Lf = mont * 0.75 + haut, Lb = mont * 0.85 + haut, lf = H / 4 - 1, lb = H / 4 + 1;
    return {
      dv: { contour: [P(0, 0), P(lf, 0), P(lf, cote), C(3.5, Lf, lf * 0.95, Lf * 0.55, 4.5, Lf * 0.82), P(0, Lf)], pinces: [], crans: [], droitFil: { a: P(lf * 0.4, 2), b: P(lf * 0.4, Lf - 4) }, pli: { a: P(0, 0), b: P(0, Lf) }, mesures: {} },
      ds: { contour: [P(0, 0), P(lb, 0), P(lb, cote), C(3.5, Lb, lb, Lb * 0.75, 6, Lb * 0.98), P(0, Lb)], pinces: [], crans: [], droitFil: { a: P(lb * 0.4, 2), b: P(lb * 0.4, Lb - 4) }, pli: { a: P(0, 0), b: P(0, Lb) }, mesures: {} },
      fond: { contour: [P(0, 0), P(3.5, 0), C(3.5, 14, 5, 5, 5, 10), P(0, 14)], pinces: [], crans: [], droitFil: { a: P(1.5, 1), b: P(1.5, 13) }, pli: { a: P(0, 0), b: P(0, 14) }, mesures: {} },
      elastique: R(H * 0.85),
    };
  };

  /* La brassière triangle : deux bonnets, la bande sous la poitrine, les bretelles. */
  const _brassiere = (mes) => {
    const ecart = Math.max(8, _m(mes, 'poitrine') - _m(mes, 'sousPoitrine'));
    const W = _m(mes, 'poitrine') / 4 + ecart * 0.25, H = ecart * 0.9 + 9;
    const bande = _m(mes, 'sousPoitrine') * 0.9;
    return {
      bonnet: { contour: [P(0, H), P(W, H), C(W * 0.3, 0, W * 0.92, H * 0.5, W * 0.45, H * 0.08), C(0, H, W * 0.12, H * 0.3, -0.5, H * 0.7)], pinces: [], crans: [P(W * 0.3, 0)], droitFil: { a: P(W * 0.45, H * 0.4), b: P(W * 0.45, H - 1) }, pli: null, mesures: { base: R(W), hauteur: R(H) } },
      bande: { contour: _rect(bande / 2, 10), ..._infoRect(bande / 2, 10, true) },
      bretelle: { contour: _rect(42, 3), ..._infoRect(42, 3) },
    };
  };

  /* LA TÊTE : T = tour de tête + 1 cm d'aisance (chapeaux tissés), − 12 % pour la tuque (tricot). */
  const _casquette = (mes) => {
    const T = _m(mes, 'tete') + 1, l = T / 6, h = T / 4 + 1.5;          // une demi-sphère (quart du tour) un peu haute
    const a = T * 0.18, s = 3, d = 7;
    return {
      panneau: { contour: _fuseau(l, h, 6), pinces: [], crans: [P(0, 0)], droitFil: { a: P(0, 3), b: P(0, h - 2) }, pli: null, mesures: { base: R(l), hauteur: R(h) } },
      visiere: { contour: [P(-a, 0), C(a, 0, -a * 0.45, -s * 1.33, a * 0.45, -s * 1.33), C(-a, 0, a * 0.75, d * 1.33, -a * 0.75, d * 1.33)], pinces: [], crans: [P(0, -s)], droitFil: { a: P(0, -1), b: P(0, d - 1) }, pli: null, mesures: { corde: R(2 * a) } },
      bande: { contour: _rect(T, 3.5), ..._infoRect(T, 3.5) },
    };
  };
  const _bob = (mes, o) => {
    const T = _m(mes, 'tete') + 1, rx = T / (2 * Math.PI) * 1.08, rz = T / (2 * Math.PI) * 0.92, hC = 8;
    const bord = Math.max(3, Math.min(12, _num(o.longueur, 6)));
    const ri = T / (2 * Math.PI), ro = ri + bord;
    const calotte = []; for (let i = 0; i < 36; i++) { const t = 2 * Math.PI * i / 36; calotte.push(P(rx * Math.cos(t), rz * Math.sin(t))); }
    // le bord : une demi-couronne (coupée deux fois, ×2 pour la doublure)
    const bordC = _arc(0, 0, ro, 180, 360, 18).concat(_arc(0, 0, ri, 360, 180, 18));
    return {
      calotte: { contour: calotte, pinces: [], crans: [P(rx, 0), P(-rx, 0)], droitFil: { a: P(0, -rz * 0.6), b: P(0, rz * 0.6) }, pli: null, mesures: { tour: R(T) } },
      cote: { contour: [P(0, 0), P(T * 0.95 / 2, 0), P(T / 2, hC), P(-T * 0.025, hC)], pinces: [], crans: [], droitFil: { a: P(T / 8, 1), b: P(T / 8, hC - 1) }, pli: null, mesures: {} },
      bord: { contour: bordC, pinces: [], crans: [P(0, -ri)], droitFil: { a: P(0, -ro + 1), b: P(0, -ri - 1) }, pli: null, mesures: { largeur: R(bord) } },
    };
  };
  const _tuque = (mes, o) => {
    const T = _m(mes, 'tete') * 0.88, h = Math.max(14, Math.min(30, _num(o.longueur, 18)));
    return {
      fuseau: { contour: _fuseau(T / 4, h, 4), pinces: [], crans: [P(0, 0)], droitFil: { a: P(0, 3), b: P(0, h - 2) }, pli: null, mesures: { base: R(T / 4), hauteur: R(h) } },
      revers: o.revers === 'non' ? null : { contour: _rect(T, 8), ..._infoRect(T, 8, false) },
    };
  };


  /* ── LOT 8 : LA PLANCHE — le croquis technique à plat, devant et dos ───────────
     Dessiné DEPUIS LES PIÈCES de la taille de base (un patron retouché change le
     croquis) : le devant déplié, les manches posées à l'épaule, les détails du
     type (surpiqûres, boutons, col, poches, braguette, bord-côte, visière…).
     Repère : le cm, x = 0 au milieu du vêtement. La fenêtre dessine PAR-DESSUS
     (le calque « planche » du modèle, dans le même repère). */
  const _miroirC = (c, axe) => c.map((q) => {
    const f = (z) => { if (!axe) return { x: -z.x, y: z.y }; const dx = axe.b.x - axe.a.x, dy = axe.b.y - axe.a.y, l2 = dx * dx + dy * dy || 1, t = ((z.x - axe.a.x) * dx + (z.y - axe.a.y) * dy) / l2; return { x: 2 * (axe.a.x + t * dx) - z.x, y: 2 * (axe.a.y + t * dy) - z.y }; };
    const r = f(q); if (q.c1 && q.c2) { r.c1 = f(q.c1); r.c2 = f(q.c2); } return r;
  });
  // un contour parcouru À L'ENVERS : chaque courbe change de nœud porteur, ses deux poignées s'échangent
  const _inverse = (c) => { const n = c.length; return c.map((_, k) => { const q = c[n - 1 - k], nx = c[n - k]; const r = { x: q.x, y: q.y }; if (nx && nx.c1 && nx.c2) { r.c1 = nx.c2; r.c2 = nx.c1; } return r; }); };
  const _dC = (c, ferme) => {
    if (!c || !c.length) return '';
    let d = 'M' + _f(c[0].x) + ' ' + _f(c[0].y);
    for (let i = 1; i <= c.length - (ferme ? 0 : 1); i++) { const n = c[i % c.length]; d += n.c1 && n.c2 ? ' C' + _f(n.c1.x) + ' ' + _f(n.c1.y) + ' ' + _f(n.c2.x) + ' ' + _f(n.c2.y) + ' ' + _f(n.x) + ' ' + _f(n.y) : ' L' + _f(n.x) + ' ' + _f(n.y); }
    return d + (ferme ? ' Z' : '');
  };
  // une courbe (cubique a → b) décalée de « e » cm vers l'intérieur : la surpiqûre d'une encolure, d'une emmanchure
  const _decale = (a, b, e, sens) => {
    const pts = []; for (let k = 0; k <= 16; k++) pts.push(b.c1 && b.c2 ? _cubique(a, b.c1, b.c2, b, k / 16) : { x: a.x + (b.x - a.x) * k / 16, y: a.y + (b.y - a.y) * k / 16 });
    return pts.map((q, i) => { const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(16, i + 1)], dx = p1.x - p0.x, dy = p1.y - p0.y, l = Math.hypot(dx, dy) || 1; return { x: q.x - dy / l * e * sens, y: q.y + dx / l * e * sens }; });
  };
  const _dP = (pts) => 'M' + pts.map((q) => _f(q.x) + ' ' + _f(q.y)).join(' L');

  const croquisVues = (m) => {
    const base = m.base, fam = famille(base), o = m.options || {}, pcs = m.pieces || [];
    const pc = (id) => pcs.find((p) => p.id === id);
    const TRAIT = 'fill="#FFFFFF" stroke="#1C1B18" stroke-width="0.18" stroke-linejoin="round"';
    const DET = 'fill="none" stroke="#1C1B18" stroke-width="0.1"', SURP = DET + ' stroke-dasharray="0.45 0.3"';
    const vue = () => ({ el: [], x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 });
    const borne = (v, c) => c.forEach((q) => [q, q.c1, q.c2].forEach((z) => { if (!z) return; v.x0 = Math.min(v.x0, z.x); v.y0 = Math.min(v.y0, z.y); v.x1 = Math.max(v.x1, z.x); v.y1 = Math.max(v.y1, z.y); }));
    const forme = (v, c, attr, ferme) => { borne(v, c); v.el.push('<path d="' + _dC(c, ferme !== false) + '" ' + (attr || TRAIT) + '/>'); };
    const trait = (v, pts, attr) => { borne(v, pts); v.el.push('<path d="' + _dP(pts) + '" ' + (attr || DET) + '/>'); };
    const rond = (v, x, y, r, plein) => { borne(v, [{ x: x - r, y: y - r }, { x: x + r, y: y + r }]); v.el.push('<circle cx="' + _f(x) + '" cy="' + _f(y) + '" r="' + _f(r) + '" ' + (plein ? 'fill="#1C1B18"' : DET) + '/>'); };
    const D = vue(), B = vue();

    if (fam === 'haut' || fam === 'jupe' || base === 'culotte') {
      const corps = (v, p, dos) => {
        if (!p) return;
        let c = p.contour, axe = p.aupli && p.pli ? p.pli : (p.pli || { a: { x: 0, y: 0 }, b: { x: 0, y: 1 } });
        const em = dos && base === 'chemise' ? pc('empiecement') : null;
        if (em) c = em.contour.slice(0, 3).concat(c.slice(2));
        if (base === 'chemise' && !dos) axe = { a: { x: 0, y: 0 }, b: { x: 0, y: 1 } };
        const mc = fam === 'haut' ? pc('manche') : null;
        // les manches d'abord (le corps les recouvre à l'emmanchure), tombant à 16° de la verticale
        if (mc && c.length > 3) {
          const S = c[2], bm = boite(mc.contour), Lm = bm.h, a = (Lm < 35 ? 38 : 30) * Math.PI / 180, dx = Math.sin(a), dy = Math.cos(a);
          const S2 = { x: S.x + dx * Lm, y: S.y + dy * Lm };
          // à plat, une manche montre la MOITIÉ de son tour : le bras en haut, le poignet en bas ; le corps recouvre le reste
          const hem = Math.abs(mc.contour[3].x - mc.contour[4].x) / 2, bras = bm.l / 2, tete = Math.max(6, (mc.contour[0].y || 10));
          const A3 = { x: S2.x - dy * hem, y: S2.y + dx * hem }, A = { x: S.x - dy * bras + dx * tete, y: S.y + dx * bras + dy * tete };
          [1, -1].forEach((sg) => {
            const f = (q) => ({ x: q.x * sg, y: q.y });
            forme(v, [f(S), f(S2), f(A3), f(A)]);
            trait(v, [f({ x: S2.x - dx * 1.6, y: S2.y - dy * 1.6 }), f({ x: A3.x - dx * 1.6, y: A3.y - dy * 1.6 })], base === 'sweat' ? DET : SURP);
            if (base === 'sweat' || (base === 'chemise' && o.manche !== 'courte')) { const h = base === 'sweat' ? 6 : 5;
              forme(v, [f(S2), f({ x: S2.x + dx * h, y: S2.y + dy * h }), f({ x: A3.x + dx * h, y: A3.y + dy * h }), f(A3)]);
              if (base === 'chemise') rond(v, (A3.x + dx * 2.5 + (S2.x - A3.x) * 0.25) * sg, A3.y + dy * 2.5 + (S2.y - A3.y) * 0.25, 0.45); }
          });
        }
        forme(v, c.concat(_inverse(_miroirC(c, axe))).filter((q, i, l) => i === 0 || Math.hypot(q.x - l[i - 1].x, q.y - l[i - 1].y) > 0.01), TRAIT);
        (p.pinces || []).forEach((d) => [1, -1].forEach((sg) => trait(v, [{ x: d.gauche.x * sg, y: d.gauche.y }, { x: d.sommet.x * sg, y: d.sommet.y }, { x: d.droite.x * sg, y: d.droite.y }], DET)));
        const bb = boite(c), yB = bb.y + bb.h, X = Math.max.apply(null, c.filter((q) => q.y >= yB - 0.6).map((q) => q.x));
        if (base === 'sweat') { forme(v, [{ x: -X, y: yB }, { x: X, y: yB }, { x: X, y: yB + 6 }, { x: -X, y: yB + 6 }]); for (let x = -X + 0.8; x < X; x += 0.8) trait(v, [{ x, y: yB + 0.5 }, { x, y: yB + 5.5 }], DET); }
        else trait(v, [{ x: -X, y: yB - 1.6 }, { x: X, y: yB - 1.6 }], SURP);
        if (fam === 'haut' && c.length > 2) {
          // l'encolure : bande (t-shirt, sweat), biais (débardeur), sinon une surpiqûre
          const n0 = c[0], n1 = c[1];
          [1, -1].forEach((sg) => { const f = (q) => ({ x: q.x * sg, y: q.y });
            trait(v, _decale(n0, n1, base === 'tshirt' || base === 'sweat' ? 1.8 : 0.7, 1).map(f), base === 'tshirt' || base === 'sweat' ? DET : SURP);
            if (base === 'debardeur' && c[3]) trait(v, _decale(c[2], c[3], 0.7, 1).map(f), SURP); });
        }
        if (base === 'chemise') {
          if (!dos) {
            const n0 = c[0], yb = bb.y + bb.h;
            [1.25, -1.25].forEach((x) => trait(v, [{ x, y: n0.y }, { x, y: yb }], SURP));
            for (let y = n0.y + 2; y < yb - 4; y += 9) rond(v, 0, y, 0.55);
            if (o.col !== 'mao') [1, -1].forEach((sg) => forme(v, [{ x: c[1].x * sg, y: c[1].y }, { x: (c[1].x + 1.8) * sg, y: 6.5 }, { x: 1.2 * sg, y: n0.y + 3 }, { x: 0, y: n0.y }]));
            const px = -(c[3] ? c[3].x : 20) * 0.55, py = (c[3] ? c[3].y : 22) - 3;
            trait(v, [{ x: px - 5.5, y: py }, { x: px + 5.5, y: py }, { x: px + 5.5, y: py + 12 }, { x: px, y: py + 13.5 }, { x: px - 5.5, y: py + 12 }, { x: px - 5.5, y: py }], DET);
          } else if (em) { const yE = em.contour[3].y, xE = em.contour[3].x; trait(v, [{ x: -xE, y: yE }, { x: xE, y: yE }], DET); trait(v, [{ x: -xE, y: yE - 0.6 }, { x: xE, y: yE - 0.6 }], SURP); }
        }
        if (base === 'sweat' && o.capuche === 'oui') {
          const nw = c[1] ? c[1].x : 7;
          if (!dos) forme(v, [{ x: -nw, y: c[1].y }, { x: -nw - 3, y: -12 }, C(nw + 3, -12, -nw, -24, nw, -24), { x: nw, y: c[1].y }], DET, false);
          else forme(v, [{ x: -nw - 2, y: 0.5 }, C(nw + 2, 0.5, -nw - 3, 22, nw + 3, 22)]);
          if (!dos) trait(v, [{ x: -X * 0.55, y: yB - 20 }, { x: X * 0.55, y: yB - 20 }, { x: X * 0.7, y: yB - 6 }, { x: -X * 0.7, y: yB - 6 }, { x: -X * 0.55, y: yB - 20 }], DET);
        }
        // le DESIGN du modèle (lot 6) : les découpes (en miroir, comme au patron) et les éléments posés
        const d3 = m.design3d || {}, pid = dos ? 'dos' : 'devant';
        (d3.decoupes || []).filter((d) => d.piece === pid).forEach((d) => { const cd = contourDecoupe(d); [cd, _miroirC(cd, axe)].forEach((cc) => forme(v, cc, 'fill="#EFE8DD" stroke="#1C1B18" stroke-width="0.12"')); });
        (d3.elements || []).filter((x) => x.piece === pid).forEach((x) => rond(v, x.x, x.y, Math.max(0.3, x.taille / 2), ['anneau', 'oeillet'].indexOf(x.type) < 0));
        if (dos && (base === 'robe' || base === 'jupe')) trait(v, [{ x: 0, y: c[0].y }, { x: 0, y: c[0].y + (base === 'robe' ? 58 : 19) }], SURP);
        if (fam === 'jupe') { const xT = c[1] ? c[1].x : 18; forme(v, [{ x: -xT, y: c[1].y - 3.5 }, { x: xT, y: c[1].y - 3.5 }, { x: xT, y: c[1].y }, { x: -xT, y: c[1].y }]); }
        if (base === 'culotte') { [1, -1].forEach((sg) => trait(v, _decale(c[2], c[3], 0.8, -1).map((q) => ({ x: q.x * sg, y: q.y })), SURP)); trait(v, [{ x: -c[1].x, y: 0.8 }, { x: c[1].x, y: 0.8 }], SURP); }
      };
      corps(D, pc('devant'), false); corps(B, pc('dos'), true);
    } else if (fam === 'bas') {
      const jambe = (v, p, dos) => {
        if (!p) return;
        const c = p.contour;
        let im = 0; c.forEach((q, i) => { if (q.x > c[im].x) im = i; });
        const Hq = c[(im - 1 + c.length) % c.length].x, mont = c[im].y;
        const W = Math.max.apply(null, c.filter((q) => q.y <= 0.5 && q.x < Hq).map((q) => q.x).concat([Hq * 0.9]));
        const yB = Math.max.apply(null, c.map((q) => q.y)), bas = c.filter((q) => q.y >= yB - 0.3).map((q) => q.x), lb = Math.max.apply(null, bas) - Math.min.apply(null, bas);
        const gq = c.filter((q, i) => i > im && q.y > mont + 1 && q.y < yB - 1).map((q) => q.x), yK = (c.find((q, i) => i > im && q.y > mont + 1 && q.y < yB - 1) || { y: (mont + yB) / 2 }).y;
        const lg = gq.length >= 2 ? Math.max.apply(null, gq) - Math.min.apply(null, gq) : lb;
        const ax = -1 - lg / 2, ycm = dos ? -1.5 : 0;
        const g = [P(-W, 0), P(0, ycm), P(0, mont), P(ax + lg / 2, yK), P(ax + lb / 2, yB), P(ax - lb / 2, yB), P(ax - lg / 2, yK),
          C(-Hq, mont * 0.6, ax - lg / 2, yK - (yK - mont) * 0.5, -Hq, mont), C(-W, 0, -Hq, mont * 0.3, -W, mont * 0.12)];
        [1, -1].forEach((sg) => {
          const f2 = (q) => { const r = { x: q.x * sg, y: q.y }; if (q.c1 && q.c2) { r.c1 = { x: q.c1.x * sg, y: q.c1.y }; r.c2 = { x: q.c2.x * sg, y: q.c2.y }; } return r; };
          forme(v, g.map(f2));
          trait(v, [{ x: (ax - lb / 2) * sg, y: yB - 2 }, { x: (ax + lb / 2) * sg, y: yB - 2 }], SURP);
          if (base === 'jean' && !dos) trait(v, [{ x: -W * sg, y: 9 }, { x: (10 - W) * sg, y: 0 }], DET);
          if (base === 'jean' && dos) { const pa = pc('pochear'); if (pa) { const x0 = -W * 0.5 - 7; forme(v, pa.contour.map((q) => ({ x: (x0 + q.x) * sg, y: 9 + q.y })), 'fill="none" stroke="#1C1B18" stroke-width="0.12"'); } }
        });
        const ceint = base === 'legging' ? 6 : 4;
        forme(v, [{ x: -W, y: -ceint }, { x: W, y: -ceint }, { x: W, y: 0 }, { x: -W, y: 0 }]);
        if (base === 'jean') {
          [-0.9, -0.45, 0.45, 0.9].forEach((k) => trait(v, [{ x: W * k - 0.5, y: -ceint - 0.4 }, { x: W * k - 0.5, y: 0.6 }, { x: W * k + 0.5, y: 0.6 }, { x: W * k + 0.5, y: -ceint - 0.4 }], DET));
          if (!dos) { trait(v, [{ x: -3.5, y: 0 }, { x: -3.5, y: 15 }, { x: -2.4, y: 17.2 }, { x: 0, y: 18 }], SURP); rond(v, 0, -ceint / 2, 0.6); }
          else { trait(v, [{ x: -W, y: 3 }, { x: 0, y: 6 }, { x: W, y: 3 }], DET); trait(v, [{ x: -W, y: 3.6 }, { x: 0, y: 6.6 }, { x: W, y: 3.6 }], SURP); }
        } else if (base === 'legging') { for (let x = -W + 1; x < W; x += 1.2) trait(v, [{ x, y: -ceint + 0.6 }, { x, y: -0.6 }], DET); }
        else if (!dos) trait(v, [{ x: -2.5, y: 0 }, { x: -2.5, y: 15 }, { x: 0, y: 17 }], SURP);
      };
      jambe(D, pc('devant'), false); jambe(B, pc('dos'), true);
    } else if (base === 'brassiere') {
      const bo = pc('bonnet'), ba = pc('bande');
      if (bo) {
        const bb = boite(bo.contour), Wb = bb.l, Hb = bb.h, lb = ba ? boite(ba.contour).l : Wb * 2;
        // les deux bonnets, de part et d'autre du milieu (0,6 cm d'écart), posés sur la bande
        [1, -1].forEach((sg) => {
          const t = (z) => ({ x: sg * (z.x + 0.6), y: z.y - Hb });
          forme(D, bo.contour.map((q) => { const r = t(q); if (q.c1 && q.c2) { r.c1 = t(q.c1); r.c2 = t(q.c2); } return r; }));
          trait(D, [{ x: sg * (Wb * 0.3 + 0.6), y: -Hb }, { x: sg * (Wb * 0.4), y: -Hb - 16 }], 'fill="none" stroke="#1C1B18" stroke-width="0.35"');
        });
        forme(D, [{ x: -lb, y: 0 }, { x: lb, y: 0 }, { x: lb, y: 5 }, { x: -lb, y: 5 }]);
        forme(B, [{ x: -lb, y: 0 }, { x: lb, y: 0 }, { x: lb, y: 5 }, { x: -lb, y: 5 }]);
        [1, -1].forEach((sg) => trait(B, [{ x: sg * lb * 0.25, y: 0 }, { x: -sg * lb * 0.45, y: -18 }], 'fill="none" stroke="#1C1B18" stroke-width="0.35"'));
        [-1.2, 0, 1.2].forEach((x) => rond(B, x, 2.5, 0.35, true));
      }
    } else if (fam === 'tete') {
      const T = _m(m.tableau && m.tableau[m.tailleBase || 'M'], 'tete') + 1, Dm = T / Math.PI * 1.05;
      if (base === 'casquette') {
        [D, B].forEach((v, k) => {
          forme(v, [{ x: -Dm / 2, y: 0 }, C(0, -13, -Dm / 2, -9, -Dm * 0.3, -13), C(Dm / 2, 0, Dm * 0.3, -13, Dm / 2, -9)]);
          [-Dm / 6, Dm / 6].forEach((x) => trait(v, [{ x, y: 0 }, { x: x * 0.25, y: -12.6 }], DET));
          rond(v, 0, -13, 0.7);
          [-Dm * 0.33, Dm * 0.33].forEach((x) => rond(v, x, -8, 0.25));
          if (!k) forme(v, [{ x: -Dm * 0.42, y: 0 }, C(Dm * 0.42, 0, -Dm * 0.3, 7, Dm * 0.3, 7)]);
          else { forme(v, [{ x: -3, y: 0 }, C(3, 0, -3, -4.5, 3, -4.5)]); trait(v, [{ x: -4, y: -1 }, { x: 4, y: -1 }], 'fill="none" stroke="#1C1B18" stroke-width="0.3"'); }
        });
      } else if (base === 'bob') {
        const b = Math.max(3, Math.min(12, _num(o.longueur, 6)));
        [D, B].forEach((v) => {
          forme(v, [{ x: -Dm / 2 - b, y: 6 }, C(Dm / 2 + b, 6, -Dm / 3, 10, Dm / 3, 10), { x: Dm / 2, y: 0 }, { x: -Dm / 2, y: 0 }]);
          forme(v, [{ x: -Dm / 2, y: 0 }, { x: -Dm * 0.43, y: -8 }, C(Dm * 0.43, -8, -Dm * 0.2, -10, Dm * 0.2, -10), { x: Dm / 2, y: 0 }]);
          [1.2, 2.4, 3.6].filter((e) => e < b).forEach((e) => trait(v, [{ x: -Dm / 2 - e, y: 0.5 + e * 0.9 }, { x: 0, y: 1 + e * 1.15 }, { x: Dm / 2 + e, y: 0.5 + e * 0.9 }], SURP));
        });
      } else {
        [D, B].forEach((v) => {
          forme(v, [{ x: -Dm / 2, y: 0 }, C(Dm / 2, 0, -Dm / 2, -20, Dm / 2, -20)]);
          if (o.revers !== 'non') { forme(v, [{ x: -Dm / 2 - 0.5, y: -1 }, { x: Dm / 2 + 0.5, y: -1 }, { x: Dm / 2 + 0.5, y: 6 }, { x: -Dm / 2 - 0.5, y: 6 }]); for (let x = -Dm / 2 + 0.6; x < Dm / 2; x += 0.9) trait(v, [{ x, y: -0.4 }, { x, y: 5.4 }], DET); }
        });
      }
    }
    return { devant: D, dos: B };
  };
  /* Les deux vues côte à côte, dans un SVG en cm (la fenêtre et la PDF dessinent par-dessus). */
  const croquisSvg = (m, opt) => {
    const v = croquisVues(m), o = opt || {};
    if (!v.devant.el.length && !v.dos.el.length) return null;
    const M = 4, G = 10;
    const wD = Math.max(1, v.devant.x1 - v.devant.x0), wB = Math.max(1, v.dos.x1 - v.dos.x0), hC = Math.max(v.devant.y1 - v.devant.y0, v.dos.y1 - v.dos.y0);
    const fs = Math.max(1.4, Math.min(3.2, hC * 0.026)), t = o.sansTitres ? 0 : fs * 1.7;
    const H = hC + 2 * M + t;
    const W = wD + wB + 2 * M + G;
    const oxD = M - v.devant.x0, oyD = M + t - v.devant.y0, oxB = M + wD + G - v.dos.x0, oyB = M + t - v.dos.y0;
    const lab = (x, txt) => '<text x="' + _f(x) + '" y="' + _f(M + fs * 0.8) + '" font-size="' + _f(fs) + '" font-family="Arial" text-anchor="middle" fill="#3F3A32" letter-spacing="0.2">' + txt + '</text>';
    const corps = '<g transform="translate(' + _f(oxD) + ' ' + _f(oyD) + ')">' + v.devant.el.join('') + '</g><g transform="translate(' + _f(oxB) + ' ' + _f(oyB) + ')">' + v.dos.el.join('') + '</g>'
      + (o.sansTitres ? '' : lab(M + wD / 2, o.devant || 'DEVANT') + lab(M + wD + G + wB / 2, o.dos || 'DOS'));
    return { l: R(W), h: R(H), corps, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + _f(W) + ' ' + _f(H) + '">' + corps + '</svg>' };
  };
  /* La VIGNETTE d'un modèle (2026-10-17, sa demande : « les tuiles tu peux faire mieux ») : le croquis de
     FACE seul, cadré serré — c'est le vêtement qu'on reconnaît, pas ses pièces à plat. */
  const croquisVignette = (m) => {
    try {
      const v = croquisVues(m).devant;
      if (!v.el.length) return '';
      const p = 2, x0 = v.x0 - p, y0 = v.y0 - p, w = v.x1 - v.x0 + 2 * p, h = v.y1 - v.y0 + 2 * p;
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + _f(x0) + ' ' + _f(y0) + ' ' + _f(w) + ' ' + _f(h) + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' + v.el.join('') + '</svg>';
    } catch (e) { return ''; }
  };
  /* Le calque de dessin de la planche, nettoyé : des traits (couleur, épaisseur en cm, points). */
  const nettoyerPlanche = (pl) => {
    if (!pl || typeof pl !== 'object') return null;
    const traits = (Array.isArray(pl.traits) ? pl.traits : []).slice(0, 600).map((t) => {
      const pts = (Array.isArray(t && t.pts) ? t.pts : []).slice(0, 4000).map((v) => Math.round(_num(v, 0) * 10) / 10);
      if (pts.length < 4 || pts.length % 2) return null;
      return { c: _couleur(t.c, '#1C1B18'), e: _borne(t.e, 0.05, 3, 0.2), o: _borne(t.o, 0.1, 1, 1), pts };
    }).filter(Boolean);
    return { traits, note: _txt(pl.note, 2000) };
  };
  const _tracesPlanche = (pl) => ((pl && pl.traits) || []).map((t) => '<path d="M' + t.pts.reduce((s, v, i) => s + (i % 2 ? ' ' : (i ? ' L' : '')) + _f(v), '') + '" fill="none" stroke="' + t.c + '" stroke-width="' + _f(t.e) + '" stroke-opacity="' + _f(t.o) + '" stroke-linecap="round" stroke-linejoin="round"/>').join('');
  /* L'op de la fenêtre : le croquis du modèle (ou de pièces non enregistrées). */
  const croquisCoeur = (saisie) => {
    const s = saisie || {};
    const m = s.id ? getModele(s.id) : (BASE_MAP[s.base] ? { base: s.base, options: _options(s.base, s.options), pieces: s.pieces || tracer(s.base, _tableau(s.tableau)[TAILLES.indexOf(s.taille) >= 0 ? s.taille : 'M'], _options(s.base, s.options), _aisances(s.aisances)), tableau: _tableau(s.tableau), tailleBase: 'M' } : null);
    if (!m) return { ok: false, motif: 'introuvable' };
    const c = croquisSvg(m);
    if (!c) return { ok: false, motif: 'pieces' };
    return { ok: true, base: m.base, l: c.l, h: c.h, corps: c.corps, svg: c.svg, planche: m.planche || null };
  };

  /* Les pièces d'UNE taille. `ref` : le code du modèle, posé sur chaque pièce. */
  const tracer = (base, mesures, options, aisances) => {
    const o = { ...(BASE_MAP[base] ? BASE_MAP[base].options : {}), ...(options || {}) };
    const a = { ...AISANCES, ...(aisances || {}) };
    ['poitrine', 'taille', 'hanches'].forEach((k) => { a[k] = Math.max(0, Math.min(40, _num(a[k], AISANCES[k]))); });
    const piece = (id, nom, qte, tissu, g, aupli) => ({ id, nom, qte, tissu, couture: 1, ourlet: 3, aupli: !!aupli, ...g });
    if (base === 'robe') {
      const L = Math.max(20, _num(o.longueur, 58));
      if (o.forme === 'trapeze') o.evase = 8;                                      // la robe trapèze : 8 cm de plus à l'ourlet, par quart
      const dv = _corsage(mesures, o, a, false, L, true), ds = _corsage(mesures, o, a, true, L, true);
      return [
        piece('devant', 'Devant', 1, 'principal', dv, true),
        piece('dos', 'Dos', 2, 'principal', ds, false),
      ].concat(o.manche && o.manche !== 'sans' ? [piece('manche', 'Manche', 2, 'principal', _manche(mesures, o, dv.mesures.emmanchure + ds.mesures.emmanchure), false)] : []);
    }
    if (base === 'chemisier') {
      const L = 20 + Math.max(0, _num(o.longueur, 20) - 20);
      const a2 = { ...a, poitrine: Math.max(a.poitrine, 10), taille: Math.max(a.taille, 14), hanches: Math.max(a.hanches, 8) };
      const dv = _corsage(mesures, o, a2, false, L, false), ds = _corsage(mesures, o, a2, true, L, false);
      return [
        piece('devant', 'Devant', 1, 'principal', dv, true),
        piece('dos', 'Dos', 1, 'principal', ds, true),
      ].concat(o.manche !== 'sans' ? [piece('manche', 'Manche', 2, 'principal', _manche(mesures, o, dv.mesures.emmanchure + ds.mesures.emmanchure), false)] : []);
    }
    if (base === 'jupe') {
      return [
        piece('devant', 'Devant', 1, 'principal', _jupe(mesures, o, a, false), true),
        piece('dos', 'Dos', 2, 'principal', _jupe(mesures, o, a, true), false),
      ];
    }
    if (base === 'pantalon') {
      return [
        piece('devant', 'Devant', 2, 'principal', _pantalon(mesures, o, a, false), false),
        piece('dos', 'Dos', 2, 'principal', _pantalon(mesures, o, a, true), false),
      ];
    }
    const rect = (l, h, pli) => ({ contour: _rect(R(l), R(h)), ..._infoRect(R(l), R(h), pli) });
    if (base === 'tshirt' || base === 'debardeur' || base === 'sweat') {
      const L = 20 + Math.max(0, _num(o.longueur, 22) - 20);
      const min = base === 'sweat' ? { poitrine: 16, taille: 20, hanches: 14 } : base === 'tshirt' ? { poitrine: 8, taille: 12, hanches: 8 } : { poitrine: 4, taille: 8, hanches: 6 };
      const a2 = { ...a, poitrine: Math.max(a.poitrine, min.poitrine), taille: Math.max(a.taille, min.taille), hanches: Math.max(a.hanches, min.hanches) };
      const o2 = base === 'debardeur' ? { ...o, manche: 'sans', bretelle: 5 } : o;
      const dv = _corsage(mesures, o2, a2, false, L, false), ds = _corsage(mesures, o2, a2, true, L, false);
      const encol = 2 * (longueurSegment(dv.contour[0], dv.contour[1]) + longueurSegment(ds.contour[0], ds.contour[1]));
      const out = [piece('devant', 'Devant', 1, 'principal', dv, true), piece('dos', 'Dos', 1, 'principal', ds, true)];
      if (o2.manche !== 'sans') out.push(piece('manche', 'Manche', 2, 'principal', _manche(mesures, o2, dv.mesures.emmanchure + ds.mesures.emmanchure), false));
      if (base === 'debardeur') out.push(piece('biais', 'Biais (encolure et emmanchures)', 1, 'principal', rect(encol * 0.92 + 2 * (dv.mesures.emmanchure + ds.mesures.emmanchure) * 0.95 + 6, 3.5), false));
      else if (o.capuche !== 'oui') out.push(piece('bande', 'Bande d’encolure', 1, base === 'sweat' ? 'contraste' : 'principal', rect(encol * 0.85, 5), false));
      if (base === 'sweat') {
        out.push(piece('bordcote', 'Bord-côte (taille)', 1, 'contraste', rect((_m(mesures, 'hanches') + a2.hanches) * 0.85, 14), false));
        if (o2.manche !== 'sans') out.push(piece('poignet', 'Poignet', 2, 'contraste', rect(_m(mesures, 'tourBras') * 0.62, 14), false));
        if (o.capuche === 'oui') out.push(piece('capuche', 'Capuche', 2, 'principal', _capuche(mesures), false));
      }
      return out;
    }
    if (base === 'chemise') {
      const a2 = { ...a, poitrine: Math.max(a.poitrine, 12), taille: Math.max(a.taille, 16), hanches: Math.max(a.hanches, 10) };
      const c = _chemise(mesures, o, a2);
      const out = [piece('devant', 'Devant', 2, 'principal', c.dv, false), piece('dos', 'Dos', 1, 'principal', c.ds, true), piece('empiecement', 'Empiècement', 2, 'principal', c.emp, true)];
      if (o.manche !== 'sans') {
        const mc = _manche(mesures, o, c.emmanchure);
        if (o.manche !== 'courte') { const yb = mc.contour[3].y; mc.contour = mc.contour.map((n) => (n.y >= yb - 0.01 ? { ...n, y: R(n.y - 6) } : n)); mc.droitFil.b = P(0, R(mc.droitFil.b.y - 6)); }
        out.push(piece('manche', 'Manche', 2, 'principal', mc, false));
        if (o.manche !== 'courte') out.push(piece('poignet', 'Poignet', 2, 'principal', rect(c.poignet, 12), false));
      }
      if (c.col) out.push(piece('col', 'Col', 2, 'principal', c.col, true));
      out.push(piece('piedcol', 'Pied de col', 2, 'principal', c.pied, true));
      return out;
    }
    if (base === 'jean') {
      const j = _jean(mesures, o, { ...a, hanches: Math.min(a.hanches, 3), taille: Math.min(a.taille, 2) });
      return [piece('devant', 'Devant', 2, 'principal', j.dv, false), piece('dos', 'Dos', 2, 'principal', j.ds, false), piece('empiecement', 'Empiècement dos', 2, 'principal', j.emp, false),
        piece('ceinture', 'Ceinture', 1, 'principal', j.ceinture, false), piece('pochear', 'Poche arrière', 2, 'principal', j.pocheAr, false), piece('fond', 'Fond de poche', 2, 'doublure', j.fond, false),
        piece('garde', 'Garde-poche', 2, 'principal', j.garde, false), piece('patte', 'Patte de braguette', 1, 'principal', j.patte, false)];
    }
    if (base === 'short' || base === 'legging') {
      const leg = base === 'legging';
      const o2 = { ...o, forme: leg ? 'fusele' : 'droit', longueur: leg ? _num(o.longueur, 0) : Math.max(3, Math.min(30, _num(o.longueur, 12))), court: !leg, extensible: leg };
      const a2 = leg ? { ...a, hanches: 0, taille: 0 } : a;
      const tour = _m(mesures, 'taille') + a2.taille;
      return [piece('devant', 'Devant', 2, 'principal', _pantalon(mesures, o2, a2, false), false), piece('dos', 'Dos', 2, 'principal', _pantalon(mesures, o2, a2, true), false),
        piece('ceinture', leg ? 'Ceinture (élastique)' : 'Ceinture', 1, 'principal', rect(leg ? tour * 0.9 : tour + 4, leg ? 7 : 8), false)];
    }
    if (base === 'culotte') { const c = _culotte(mesures, o); return [piece('devant', 'Devant', 1, 'principal', c.dv, true), piece('dos', 'Dos', 1, 'principal', c.ds, true), piece('fond', 'Fond (gousset)', 2, 'doublure', c.fond, true)]; }
    if (base === 'brassiere') { const b = _brassiere(mesures); return [piece('bonnet', 'Bonnet', 4, 'principal', b.bonnet, false), piece('bande', 'Bande', 2, 'principal', b.bande, true), piece('bretelle', 'Bretelle', 2, 'principal', b.bretelle, false)]; }
    if (base === 'casquette') { const c = _casquette(mesures); return [piece('panneau', 'Panneau', 6, 'principal', c.panneau, false), piece('visiere', 'Visière', 2, 'principal', c.visiere, false), piece('renfort', 'Renfort de visière', 1, 'entoilage', { ...c.visiere, contour: c.visiere.contour.slice() }, false), piece('bande', 'Bande de propreté', 1, 'doublure', c.bande, false)]; }
    if (base === 'bob') { const b = _bob(mesures, o); return [piece('calotte', 'Calotte', 2, 'principal', b.calotte, false), piece('cote', 'Côté', 4, 'principal', b.cote, false), piece('bord', 'Bord', 4, 'principal', b.bord, false)]; }
    if (base === 'tuque') { const t = _tuque(mesures, o); return [piece('fuseau', 'Fuseau', 4, 'principal', t.fuseau, false)].concat(t.revers ? [piece('revers', 'Revers', 1, 'principal', t.revers, false)] : []); }
    return [];
  };

  /* Toutes les tailles d'un modèle : { M: [pièces], S: [...] … }. Retracées
     depuis le tableau du modèle (voir l'en-tête). Les pièces REDESSINÉES à la
     main dans l'éditeur (lot 2) sont gardées telles quelles pour la taille de
     base ; leur gradation viendra de l'éditeur. */
  const toutesTailles = (m) => {
    const out = {};
    const tab = (m && m.tableau) || tableauStandard();
    // Un patron RETOUCHÉ se gradue par ses règles (lot 2b) ; sinon chaque taille est retracée.
    if (m && m.edite && m.pieces && m.pieces.length) {
      const pr = preparerCoeur({ base: m.base, tableau: tab, options: m.options, aisances: m.aisances, tailleBase: m.tailleBase, pieces: m.pieces, assemblages: m.assemblages, sansAuto: true });
      return graduerCoeur({ tailleBase: m.tailleBase, tailles: m.tailles || TAILLES, pieces: pr.pieces }).tailles;
    }
    (m.tailles || TAILLES).forEach((tl) => { out[tl] = tracer(m.base, tab[tl] || {}, m.options, m.aisances); });
    if (m.pieces && m.pieces.length && m.tailleBase) out[m.tailleBase] = m.pieces;
    return out;
  };

  /* Le tissu, ESTIMÉ : aire des pièces (quantités comprises, valeur de couture
     ajoutée au périmètre) × 1,35 de chute, ÷ la laize. Un ordre de grandeur pour
     acheter — le vrai métrage sort du placement (lot 3). */
  const estimerTissu = (pieces, laize) => {
    const Lz = Math.max(60, _num(laize, 140));
    let s = 0;
    (pieces || []).forEach((p) => {
      const q = Math.max(1, parseInt(p.qte, 10) || 1) * (p.aupli ? 2 : 1);
      s += (aire(p.contour) + perimetre(p.contour) * (p.couture || 1)) * q;
    });
    return { metres: R(s * 1.35 / Lz / 100), laize: Lz };
  };

  /* ── L'ÉDITEUR DE PATRON (lot 2, 2026-10-17) ──────────────────────────────
     La fenêtre déplace les nœuds elle-même (le geste doit suivre la souris) ;
     tout ce qui se CALCULE — la ligne de coupe, la longueur des bords, le
     tissu — vient d'ici (`analyserCoeur`, op atelier:analyser), et tout ce qui
     s'ENREGISTRE passe par `nettoyerPieces` : une pièce reçue de la fenêtre
     n'est jamais crue sur parole.
     ── LES BORDS ── Le bord i va du nœud i − 1 au nœud i ; le bord 0 est la
     fermeture (du dernier nœud au premier). `coutures` donne, bord par bord,
     une valeur de couture qui remplace celle de la pièce (l'ourlet, une
     réserve de retouche au côté…). */
  const TISSUS = ['principal', 'doublure', 'entoilage', 'contraste'];
  const _coord = (v) => { const n = _num(v, NaN); return isFinite(n) && Math.abs(n) <= 1000 ? R(n) : NaN; };
  const _point = (q) => {
    if (!q || typeof q !== 'object') return null;
    const x = _coord(q.x), y = _coord(q.y);
    return isFinite(x) && isFinite(y) ? { x, y } : null;
  };
  const _borne = (v, min, max, d) => { const n = _num(v, NaN); return isFinite(n) ? R(Math.max(min, Math.min(max, n))) : d; };
  const nettoyerPieces = (pieces) => {
    if (!Array.isArray(pieces)) return [];
    const vus = new Set();
    const out = [];
    pieces.slice(0, 30).forEach((p, k) => {
      if (!p || typeof p !== 'object' || !Array.isArray(p.contour)) return;
      const contour = [], srcs = [];
      p.contour.slice(0, 300).forEach((n) => {
        const a = _point(n); if (!a) return;
        const c1 = _point(n.c1), c2 = _point(n.c2);
        contour.push(c1 && c2 ? { ...a, c1, c2 } : a); srcs.push(n);
      });
      if (contour.length < 3) return;
      let id = String(p.id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24) || ('piece' + (k + 1));
      while (vus.has(id)) id += '_';
      vus.add(id);
      const coutures = {};
      if (p.coutures && typeof p.coutures === 'object') {
        Object.keys(p.coutures).forEach((i) => {
          const n = parseInt(i, 10);
          if (n >= 0 && n < contour.length && String(n) === String(i)) coutures[n] = _borne(p.coutures[i], 0, 10, 1);
        });
      }
      const seg = (s) => { const a = _point(s && s.a), b = _point(s && s.b); return a && b ? { a, b } : null; };
      // Identité, nom de bord et règle de gradation de chaque nœud (lot 2b) : gardés, bornés.
      const vusK = new Set();
      contour.forEach((n, i) => {
        const src = srcs[i];
        let kk = String(src.k || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);
        if (kk && !vusK.has(kk)) { n.k = kk; vusK.add(kk); }
        const nom = _txt(src.nom, 30); if (nom) n.nom = nom;
        if (src.g && typeof src.g === 'object') {
          const g = {};
          TAILLES.forEach((t) => {
            const r = src.g[t];
            if (!Array.isArray(r) || (r.length !== 2 && r.length !== 6)) return;
            const v = r.map((x) => _num(x, NaN));
            if (v.every((x) => isFinite(x) && Math.abs(x) <= 50)) g[t] = v.map(R);
          });
          if (Object.keys(g).length) n.g = g;
        }
      });
      out.push({
        id, nom: _txt(p.nom, 40) || ('Pièce ' + (k + 1)),
        qte: Math.max(1, Math.min(20, parseInt(p.qte, 10) || 1)),
        tissu: TISSUS.indexOf(p.tissu) >= 0 ? p.tissu : 'principal',
        couture: _borne(p.couture, 0, 10, 1), ourlet: _borne(p.ourlet, 0, 15, 3),
        aupli: !!p.aupli, contour, coutures,
        pinces: (Array.isArray(p.pinces) ? p.pinces : []).slice(0, 12).map((d) => {
          const sommet = _point(d && d.sommet), gauche = _point(d && d.gauche), droite = _point(d && d.droite);
          return sommet && gauche && droite ? { sommet, gauche, droite, bas: _point(d.bas) } : null;
        }).filter(Boolean),
        crans: (Array.isArray(p.crans) ? p.crans : []).slice(0, 60).map(_point).filter(Boolean),
        droitFil: seg(p.droitFil), pli: seg(p.pli), mesures: {},
      });
    });
    return out;
  };

  /* Le contour échantillonné, chaque petit côté ÉTIQUETÉ du bord d'origine. */
  const _echantillonsBords = (contour, pas) => {
    const n = Math.max(4, pas || 16), pts = [];
    for (let i = 1; i <= contour.length; i++) {
      const a = contour[i - 1], b = contour[i % contour.length], bord = i % contour.length;
      if (b.c1 && b.c2) for (let k = 1; k <= n; k++) { const q = _cubique(a, b.c1, b.c2, b, k / n); pts.push({ x: q.x, y: q.y, bord }); }
      else pts.push({ x: b.x, y: b.y, bord });
    }
    // pts[j] termine un côté du bord pts[j].bord, commencé en pts[j − 1].
    return pts.filter((q, j) => { const p = pts[(j - 1 + pts.length) % pts.length]; return Math.hypot(q.x - p.x, q.y - p.y) > 1e-6; });
  };
  /* La LIGNE DE COUPE : chaque côté repoussé vers l'extérieur de SA valeur de
     couture, les côtés voisins recoupés à leur intersection (coin en onglet,
     plafonné pour ne pas filer à l'infini sur un angle aigu). */
  const ligneDeCoupe = (piece) => {
    const contour = (piece && piece.contour) || [];
    if (contour.length < 3) return [];
    const pts = _echantillonsBords(contour, 16);
    const N = pts.length; if (N < 3) return [];
    let s = 0;
    for (let i = 0; i < N; i++) { const a = pts[i], b = pts[(i + 1) % N]; s += a.x * b.y - b.x * a.y; }
    const sens = s > 0 ? 1 : -1;
    const base = _num(piece.couture, 1), cs = piece.coutures || {};
    // ⚠ Un bord posé SUR LE PLI ne prend jamais de couture : le tissu y est plié, pas cousu.
    const surPli = (q) => {
      const f = piece.aupli && piece.pli; if (!f) return false;
      const dx = f.b.x - f.a.x, dy = f.b.y - f.a.y, L = Math.hypot(dx, dy) || 1;
      return Math.abs((q.x - f.a.x) * dy - (q.y - f.a.y) * dx) / L < 0.05;
    };
    const plies = {};
    contour.forEach((n, i) => { if (surPli(n) && surPli(contour[(i - 1 + contour.length) % contour.length])) plies[i] = true; });
    const valeur = (bord) => (plies[bord] ? 0 : cs[bord] != null ? _num(cs[bord], base) : base);
    // côté j : de pts[j − 1] à pts[j], porté par le bord pts[j].bord
    const cotes = pts.map((q, j) => {
      const p = pts[(j - 1 + N) % N];
      const dx = q.x - p.x, dy = q.y - p.y, L = Math.hypot(dx, dy) || 1;
      const nx = sens * dy / L, ny = -sens * dx / L, d = valeur(q.bord);
      return { px: p.x + nx * d, py: p.y + ny * d, dx: dx / L, dy: dy / L, nx, ny, d };
    });
    const out = [];
    for (let j = 0; j < N; j++) {
      const c1 = cotes[j], c2 = cotes[(j + 1) % N], q = pts[j];
      const det = c1.dx * c2.dy - c1.dy * c2.dx;
      let x, y;
      if (Math.abs(det) < 1e-6) { x = q.x + c1.nx * c1.d; y = q.y + c1.ny * c1.d; }
      else {
        const t = ((c2.px - c1.px) * c2.dy - (c2.py - c1.py) * c2.dx) / det;
        x = c1.px + c1.dx * t; y = c1.py + c1.dy * t;
        const lim = 3 * Math.max(c1.d, c2.d, 0.1), e = Math.hypot(x - q.x, y - q.y);
        if (e > lim) { x = q.x + (x - q.x) * lim / e; y = q.y + (y - q.y) * lim / e; }
      }
      out.push(P(x, y));
    }
    return out;
  };

  /* ── LOT 2b : NOMS DES BORDS, GRADATION DES RETOUCHES, ASSEMBLAGES ─────────
     Chaque nœud d'une pièce retouchée porte :
       · `k`   son identité (stable quand on ajoute ou retire un point ailleurs) ;
       · `nom` le nom du bord qui FINIT sur lui (« Épaule », « Côté (taille) »…) ;
       · `g`   sa RÈGLE DE GRADATION : { S: [dx, dy], L: [dx, dy, c1dx, c1dy, c2dx, c2dy] … }
               — le déplacement du nœud (et de ses poignées) de la taille de base à
               chaque taille. Elle se calcule au départ DEPUIS LE TRACÉ (la différence
               entre la taille et la base, nœud par nœud : c'est la gradation exacte
               du bloc), puis se corrige à la main dans l'éditeur.
     Un ASSEMBLAGE relie deux bords cousus ensemble ({ a: { p, k }, b: { p, k } },
     p = id de pièce, k = nœud de fin du bord) : l'analyse donne leur écart. */
  const NOMS_BORDS = (base, id, L) => {
    if (base === 'chemise' && id === 'dos') return ['Milieu', 'Couture d’empiècement', 'Emmanchure', 'Côté (taille)', 'Côté (hanche)'].concat(L === 7 ? ['Côté (bas)'] : []).concat(['Ourlet']);
    if (base === 'jean' && id === 'devant') return ['', 'Ouverture de poche', 'Ligne de taille', 'Milieu (montant)', 'Fourche', 'Entrejambe', 'Entrejambe (bas)', 'Bas de jambe', 'Côté (bas)', 'Côté (hanche)'];
    if (base === 'jean' && id === 'dos') return ['', 'Couture d’empiècement', 'Milieu (montant)', 'Fourche', 'Entrejambe', 'Entrejambe (bas)', 'Bas de jambe', 'Côté (bas)', 'Côté (hanche)'];
    if (['devant', 'dos', 'manche'].indexOf(id) < 0) return [];
    if (famille(base) === 'haut') {
      if (id === 'manche') return ['Dessous de bras', 'Tête de manche', 'Tête de manche', 'Dessous de bras', 'Bas de manche'];
      const n = ['Milieu', 'Encolure', 'Épaule', 'Emmanchure', 'Côté (taille)', 'Côté (hanche)'];
      if (L === 8) n.push('Côté (bas)');
      n.push('Ourlet');
      return n;
    }
    if (base === 'jupe') return ['Milieu', 'Ligne de taille', 'Côté (hanche)', 'Côté', 'Ourlet'];
    if (base === 'culotte') return ['Milieu', 'Haut', 'Côté', 'Tour de jambe', 'Fourche'];
    if (famille(base) === 'bas') return ['', 'Ligne de taille', 'Milieu (montant)', 'Fourche', 'Entrejambe', 'Entrejambe (bas)', 'Bas de jambe', 'Côté (bas)', 'Côté (hanche)'];
    return [];
  };
  /* Les bords cousus ensemble, par base : [pièce a, pièce b, indices des bords]. */
  const ASSEMBLAGES_AUTO = {
    robe: [['devant', 'dos', [2, 4, 5, 6]]], chemisier: [['devant', 'dos', [2, 4, 5, 6]]],
    jupe: [['devant', 'dos', [2, 3]]], pantalon: [['devant', 'dos', [4, 5, 7, 8]]],
    tshirt: [['devant', 'dos', [2, 4, 5, 6]]], debardeur: [['devant', 'dos', [2, 4, 5, 6]]], sweat: [['devant', 'dos', [2, 4, 5, 6]]],
    short: [['devant', 'dos', [4, 5, 7, 8]]], legging: [['devant', 'dos', [4, 5, 7, 8]]], culotte: [['devant', 'dos', [2]]],
  };
  const _assemblages = (liste, pieces) => {
    if (!Array.isArray(liste)) return [];
    const existe = (r) => r && pieces.some((p) => p.id === r.p && p.contour.some((n) => n.k === r.k));
    const net = (r) => (r && typeof r === 'object' ? { p: String(r.p || '').slice(0, 24), k: String(r.k || '').slice(0, 12) } : null);
    const vus = new Set();
    return liste.slice(0, 40).map((x) => ({ a: net(x && x.a), b: net(x && x.b) }))
      .filter((x) => existe(x.a) && existe(x.b) && !(x.a.p === x.b.p && x.a.k === x.b.k))
      .filter((x) => { const c = [x.a.p + '/' + x.a.k, x.b.p + '/' + x.b.k].sort().join('|'); if (vus.has(c)) return false; vus.add(c); return true; });
  };
  const _bord = (pieces, r) => {
    const p = pieces.find((q) => q.id === r.p); if (!p) return null;
    const i = p.contour.findIndex((n) => n.k === r.k); if (i < 0) return null;
    return { p, i, L: longueurSegment(p.contour[(i - 1 + p.contour.length) % p.contour.length], p.contour[i]) };
  };

  /* Préparer des pièces pour l'éditeur : identités, noms de bords, règles de
     gradation et assemblages manquants — calculés depuis le tracé du modèle
     quand la pièce a encore la forme du tracé (même nombre de nœuds). */
  const preparerCoeur = (s) => {
    const sa = s || {};
    const base = BASE_MAP[sa.base] ? sa.base : '';
    const tab = _tableau(sa.tableau), opt = _options(base, sa.options), ais = _aisances(sa.aisances);
    const tb = TAILLES.indexOf(sa.tailleBase) >= 0 ? sa.tailleBase : 'M';
    const pieces = nettoyerPieces(sa.pieces);
    const traces = {};
    if (base) TAILLES.forEach((t) => { traces[t] = tracer(base, tab[t], opt, ais); });
    pieces.forEach((p) => {
      const tr = base ? traces[tb].find((q) => q.id === p.id) : null;
      const forme = !!(tr && tr.contour.length === p.contour.length);
      const noms = forme ? NOMS_BORDS(base, p.id, p.contour.length) : [];
      let nk = 0;
      p.contour.forEach((n, i) => {
        if (!n.k) { do { nk++; } while (p.contour.some((m) => m.k === 'n' + nk)); n.k = 'n' + nk; }
        if (!n.nom && noms[i]) n.nom = noms[i];
        if (!forme) return;
        TAILLES.forEach((t) => {
          if (t === tb || (n.g && n.g[t])) return;
          const q = traces[t].find((x) => x.id === p.id);
          if (!q || q.contour.length !== p.contour.length) return;
          const a = tr.contour[i], b = q.contour[i];
          const r = [R(b.x - a.x), R(b.y - a.y)];
          if (a.c1 && a.c2 && b.c1 && b.c2) r.push(R(b.c1.x - a.c1.x), R(b.c1.y - a.c1.y), R(b.c2.x - a.c2.x), R(b.c2.y - a.c2.y));
          n.g = n.g || {}; n.g[t] = r;
        });
      });
    });
    let assemblages = _assemblages(sa.assemblages, pieces);
    if (!assemblages.length && !sa.sansAuto && ASSEMBLAGES_AUTO[base]) {
      ASSEMBLAGES_AUTO[base].forEach(([pa, pb, bords]) => {
        const A = pieces.find((p) => p.id === pa), B = pieces.find((p) => p.id === pb);
        const ta = traces[tb] && traces[tb].find((q) => q.id === pa), tbb = traces[tb] && traces[tb].find((q) => q.id === pb);
        if (!A || !B || !ta || !tbb || A.contour.length !== ta.contour.length || B.contour.length !== tbb.contour.length) return;
        bords.forEach((i) => { if (i < A.contour.length - 1 && i < B.contour.length - 1) assemblages.push({ a: { p: pa, k: A.contour[i].k }, b: { p: pb, k: B.contour[i].k } }); });
      });
      assemblages = _assemblages(assemblages, pieces);
    }
    return { ok: true, pieces, assemblages };
  };

  /* Une pièce dans une autre taille : chaque nœud déplacé de sa règle ; les
     poignées suivent leur propre règle (6 nombres) ou, à défaut, c1 suit le
     nœud précédent et c2 le nœud ; un point intérieur (pince, droit-fil, cran
     hors nœud) suit la moyenne des nœuds pondérée par l'inverse du carré de la
     distance, et un point posé SUR un nœud suit exactement ce nœud. */
  const graderPiece = (p, t) => {
    const L = p.contour.length;
    const d = p.contour.map((n) => { const g = n.g && n.g[t]; return g ? [g[0], g[1]] : [0, 0]; });
    const contour = p.contour.map((n, i) => {
      const g = n.g && n.g[t], o = P(n.x + d[i][0], n.y + d[i][1]);
      if (n.c1 && n.c2) {
        const c1d = g && g.length === 6 ? [g[2], g[3]] : d[(i - 1 + L) % L], c2d = g && g.length === 6 ? [g[4], g[5]] : d[i];
        o.c1 = P(n.c1.x + c1d[0], n.c1.y + c1d[1]); o.c2 = P(n.c2.x + c2d[0], n.c2.y + c2d[1]);
      }
      if (n.k) o.k = n.k;
      if (n.nom) o.nom = n.nom;
      return o;
    });
    const bouge = (q) => {
      if (!q) return q;
      let sx = 0, sy = 0, sw = 0;
      for (let i = 0; i < L; i++) {
        const n = p.contour[i], e = Math.hypot(q.x - n.x, q.y - n.y);
        if (e < 0.05) return P(q.x + d[i][0], q.y + d[i][1]);
        const w = 1 / (e * e); sx += d[i][0] * w; sy += d[i][1] * w; sw += w;
      }
      return P(q.x + sx / sw, q.y + sy / sw);
    };
    const seg = (s) => (s ? { a: bouge(s.a), b: bouge(s.b) } : null);
    return { ...p, contour, crans: (p.crans || []).map(bouge),
      pinces: (p.pinces || []).map((x) => ({ sommet: bouge(x.sommet), gauche: bouge(x.gauche), droite: bouge(x.droite), bas: bouge(x.bas) })),
      droitFil: seg(p.droitFil), pli: seg(p.pli) };
  };
  /* Toutes les tailles d'un patron retouché, SANS écrire. */
  const graduerCoeur = (s) => {
    const sa = s || {};
    const tb = TAILLES.indexOf(sa.tailleBase) >= 0 ? sa.tailleBase : 'M';
    const tailles = Array.isArray(sa.tailles) ? TAILLES.filter((t) => sa.tailles.indexOf(t) >= 0) : TAILLES.slice();
    const pieces = nettoyerPieces(sa.pieces);
    const out = {};
    tailles.forEach((t) => { out[t] = t === tb ? pieces : pieces.map((p) => graderPiece(p, t)); });
    return { ok: true, tailleBase: tb, tailles: out };
  };

  /* ÉGALISER un assemblage : le bord b prend la longueur du bord a, en glissant
     son nœud de fin le long de sa tangente d'arrivée (les poignées et les crans
     posés sur ce nœud suivent). */
  const egaliserCoeur = (s) => {
    const sa = s || {};
    const pieces = nettoyerPieces(sa.pieces);
    const A = _bord(pieces, sa.a || {}), B = _bord(pieces, sa.b || {});
    if (!A || !B) return { ok: false, motif: 'assemblage' };
    const p = B.p, i = B.i, L = p.contour.length, n = p.contour[i], prev = p.contour[(i - 1 + L) % L], suiv = p.contour[(i + 1) % L];
    let tx = n.c1 && n.c2 ? n.x - n.c2.x : n.x - prev.x, ty = n.c1 && n.c2 ? n.y - n.c2.y : n.y - prev.y;
    if (Math.hypot(tx, ty) < 1e-6) { tx = n.x - prev.x; ty = n.y - prev.y; }
    const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const x0 = { x: n.x, y: n.y, c2: n.c2 ? { ...n.c2 } : null, s1: suiv.c1 ? { ...suiv.c1 } : null };
    const poser = (e) => {
      n.x = x0.x + tx * e; n.y = x0.y + ty * e;
      if (x0.c2) n.c2 = { x: x0.c2.x + tx * e, y: x0.c2.y + ty * e };
      if (x0.s1 && suiv !== n) suiv.c1 = { x: x0.s1.x + tx * e, y: x0.s1.y + ty * e };
      return longueurSegment(prev, n);
    };
    let lo = -B.L * 0.9, hi = Math.abs(A.L - B.L) * 3 + 1;
    for (let k = 0; k < 50; k++) { const mi = (lo + hi) / 2; if (poser(mi) < A.L) lo = mi; else hi = mi; }
    const e = (lo + hi) / 2; poser(e);
    n.x = R(n.x); n.y = R(n.y); if (n.c2) n.c2 = P(n.c2.x, n.c2.y); if (suiv.c1 && suiv !== n) suiv.c1 = P(suiv.c1.x, suiv.c1.y);
    (p.crans || []).forEach((c, j) => { if (Math.hypot(c.x - x0.x, c.y - x0.y) < 0.15) p.crans[j] = P(c.x + tx * e, c.y + ty * e); });
    return { ok: true, pieces, deplacement: R(e), ecart: R(longueurSegment(prev, n) - A.L) };
  };

  /* L'analyse de l'éditeur, SANS écrire : ligne de coupe, bords, tissu. */
  const analyserCoeur = (saisie) => {
    const pieces = nettoyerPieces(saisie && saisie.pieces);
    return {
      assemblages: _assemblages(saisie && saisie.assemblages, pieces).map((x) => {
        const A = _bord(pieces, x.a), B = _bord(pieces, x.b);
        return { a: x.a, b: x.b, la: R(A.L), lb: R(B.L), ecart: R(B.L - A.L) };
      }),
      ok: true,
      pieces: pieces.map((p) => ({
        id: p.id,
        coupe: ligneDeCoupe(p),
        bords: p.contour.map((n, i) => R(longueurSegment(p.contour[(i - 1 + p.contour.length) % p.contour.length], n))),
        perimetre: R(perimetre(p.contour)), aire: R(aire(p.contour)), boite: boite(p.contour),
      })),
      tissu: estimerTissu(pieces, saisie && saisie.laize),
    };
  };

  /* ── LOT 3 : IMPRESSION ET EXPORT (2026-10-17) ─────────────────────────────
     Tout ce qui sort de l'atelier se FABRIQUE ICI (la fenêtre transmet et
     enregistre) : la mise en place des pièces, le dessin à l'échelle 1, et le
     contenu de chaque fichier. Unités : la géométrie est en cm, les fichiers
     en mm (PDF, SVG, DXF) ou en unités de traceur (HPGL : 40 par mm).
     ⚠ L'ÉCHELLE EST SACRÉE : un patron imprimé à 97 % donne une robe trop
     petite d'une taille. Chaque PDF porte un CARRÉ DE CONTRÔLE de 10 × 10 cm
     et dit de le mesurer ; le PDF se rend à la taille de page exacte
     (@page en mm), jamais « ajusté à la page ».
     Ce que les fichiers contiennent :
       · la ligne de COUPE (trait plein) — c'est elle qu'on découpe ;
       · la ligne de COUTURE (tirets), les CRANS (un trait de la couture à la
         coupe), le DROIT-FIL (flèche), le PLI, les PINCES ;
       · le nom, la référence, la taille, « couper × n », le tissu. */
  const PAPIERS = {
    lettre: { l: 215.9, h: 279.4, nom: 'Lettre' }, legal: { l: 215.9, h: 355.6, nom: 'Légal' },
    a4: { l: 210, h: 297, nom: 'A4' }, a3: { l: 297, h: 420, nom: 'A3' }, tabloid: { l: 279.4, h: 431.8, nom: 'Tabloïd' },
  };
  const TRACEURS = {
    a0: { l: 841, h: 1189, nom: 'A0' }, r36: { l: 914.4, h: 0, nom: 'Rouleau 36 po' }, r60: { l: 1524, h: 0, nom: 'Rouleau 60 po' },
  };
  const FORMATS_EXPORT = ['tuiles', 'grand', 'plt', 'dxf', 'svg', 'fiche', 'planche', 'protection'];
  const MARGE = 10;                                     // mm non imprimables au bord d'une feuille
  const CONTROLE = 'controle';                          // l'élément « carré de contrôle » du rangement
  const _f = (v) => String(Math.round(v * 100) / 100);
  const _escX = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  /* La normale SORTANTE du contour au point le plus proche de q (pour les crans). */
  const _normaleSortante = (p, q) => {
    const pts = echantillonner(p.contour, 24);
    let s = 0;
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a.x * b.y - b.x * a.y; }
    const sens = s > 0 ? 1 : -1;
    let best = 0, bd = Infinity;
    pts.forEach((a, i) => { const d = Math.hypot(a.x - q.x, a.y - q.y); if (d < bd) { bd = d; best = i; } });
    const a = pts[(best - 1 + pts.length) % pts.length], b = pts[(best + 1) % pts.length];
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
    return { x: sens * dy / L, y: -sens * dx / L };
  };

  /* Les ÉLÉMENTS à placer : une pièce (avec une ou plusieurs tailles emboîtées),
     ou le carré de contrôle. Chaque élément a sa boîte (ligne de coupe comprise). */
  const _elements = (m, o) => {
    const tb = m.tailleBase || 'M';
    const toutes = toutesTailles(m);
    const tailles = o.tailles === 'base' ? [tb] : (m.tailles || TAILLES).filter((t) => toutes[t]);
    const choix = Array.isArray(o.pieces) && o.pieces.length ? o.pieces : null;
    const base = (toutes[tb] || m.pieces || []).filter((p) => !choix || choix.indexOf(p.id) >= 0);
    const groupes = o.tailles === 'separees' ? tailles.map((t) => [t]) : [o.tailles === 'base' ? [tb] : tailles];
    const els = [];
    groupes.forEach((g) => {
      base.forEach((p0) => {
        const jeux = g.map((t) => {
          const p = (toutes[t] || []).find((x) => x.id === p0.id);
          return p ? { taille: t, piece: p, coupe: ligneDeCoupe(p), base: t === tb } : null;
        }).filter(Boolean);
        if (!jeux.length) return;
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        jeux.forEach((j) => j.coupe.concat(echantillonner(j.piece.contour, 12)).forEach((q) => {
          x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); }));
        els.push({ id: p0.id, nom: p0.nom, jeux, b: { x0, y0, l: x1 - x0, h: y1 - y0 }, groupe: g.join(' ') });
      });
    });
    return els;
  };
  /* RANGER en rangées (le plus haut d'abord) dans une largeur donnée, en cm. */
  const ranger = (els, largeur, ecart) => {
    const e = ecart == null ? 2 : ecart;
    // Le carré de contrôle d'abord : il tombe ainsi toujours sur la première page (A1).
    const ordre = els.slice().sort((a, b) => (a.id === CONTROLE ? -1 : b.id === CONTROLE ? 1 : b.b.h - a.b.h));
    let x = 0, y = 0, hRangee = 0, lMax = 0;
    ordre.forEach((el) => {
      if (x > 0 && x + el.b.l > largeur) { x = 0; y += hRangee + e; hRangee = 0; }
      el.pos = { x, y };
      x += el.b.l + e; hRangee = Math.max(hRangee, el.b.h); lMax = Math.max(lMax, el.pos.x + el.b.l);
    });
    return { l: lMax, h: y + hRangee };
  };

  /* Le DESSIN d'un élément, en mm, à sa place (élément de SVG, sans <svg>). */
  const _dessinElement = (el, m, o) => {
    const cal = o.calques || {};
    const X = (x) => _f((x - el.b.x0 + el.pos.x) * 10), Y = (y) => _f((y - el.b.y0 + el.pos.y) * 10);
    if (el.id === CONTROLE) {
      return '<g><rect x="' + X(0) + '" y="' + Y(0) + '" width="100" height="100" fill="none" stroke="#000" stroke-width="0.5"/>'
        + '<text x="' + _f(+X(0) + 50) + '" y="' + _f(+Y(0) + 46) + '" font-size="6" text-anchor="middle" font-family="Arial">10 × 10 cm</text>'
        + '<text x="' + _f(+X(0) + 50) + '" y="' + _f(+Y(0) + 56) + '" font-size="3.4" text-anchor="middle" font-family="Arial">Mesurez-le : s’il ne fait pas 10 cm,</text>'
        + '<text x="' + _f(+X(0) + 50) + '" y="' + _f(+Y(0) + 61) + '" font-size="3.4" text-anchor="middle" font-family="Arial">l’impression n’est pas à 100 %.</text></g>';
    }
    const trait = o.encre ? 0.25 : 0.35;
    const chemin = (pts, ferme) => 'M' + pts.map((q) => X(q.x) + ' ' + Y(q.y)).join(' L') + (ferme ? ' Z' : '');
    const courbe = (c) => {
      let d = 'M' + X(c[0].x) + ' ' + Y(c[0].y);
      for (let i = 1; i <= c.length; i++) {
        const n = c[i % c.length];
        d += n.c1 && n.c2 ? ' C' + X(n.c1.x) + ' ' + Y(n.c1.y) + ' ' + X(n.c2.x) + ' ' + Y(n.c2.y) + ' ' + X(n.x) + ' ' + Y(n.y) : ' L' + X(n.x) + ' ' + Y(n.y);
      }
      return d + ' Z';
    };
    let s = '<g>';
    const tirets = ['', '6 1.5', '2 1.5', '8 2 2 2', '4 3'];
    el.jeux.forEach((j, k) => {
      const autre = !j.base && el.jeux.length > 1;
      s += '<path d="' + chemin(j.coupe, true) + '" fill="none" stroke="#000" stroke-width="' + (autre ? 0.2 : trait) + '"'
        + (autre ? ' stroke-dasharray="' + tirets[k % tirets.length || 1] + '"' : '') + '/>';
    });
    const jb = el.jeux.find((j) => j.base) || el.jeux[0], p = jb.piece;
    if (cal.couture !== false) s += '<path d="' + courbe(p.contour) + '" fill="none" stroke="#555" stroke-width="0.18" stroke-dasharray="2.5 1.5"/>';
    if (cal.crans !== false) el.jeux.forEach((j) => (j.piece.crans || []).forEach((c) => {
      const n = _normaleSortante(j.piece, c), lg = Math.max(0.4, (j.piece.couture == null ? 1 : j.piece.couture) + 0.1);
      s += '<path d="M' + X(c.x) + ' ' + Y(c.y) + ' L' + X(c.x + n.x * lg) + ' ' + Y(c.y + n.y * lg) + '" stroke="#000" stroke-width="0.3"/>';
    }));
    // les DÉCOUPES du design 3D (lot 6) : un trou se coupe — son contour est tracé dans la pièce
    ((m.design3d && m.design3d.decoupes) || []).filter((d) => d.piece === p.id).forEach((d) => {
      const pts = contourDecoupe(d).map((q) => ({ x: Math.abs(q.x), y: q.y }));    // la pièce est tracée du pli : |x|
      s += '<path d="' + chemin(pts, true) + '" fill="none" stroke="#000" stroke-width="' + trait + '"/>';
    });
    if (cal.constr !== false) (p.pinces || []).forEach((d) => {
      s += '<path d="M' + X(d.gauche.x) + ' ' + Y(d.gauche.y) + ' L' + X(d.sommet.x) + ' ' + Y(d.sommet.y) + ' L' + X(d.droite.x) + ' ' + Y(d.droite.y)
        + (d.bas ? ' M' + X(d.gauche.x) + ' ' + Y(d.gauche.y) + ' L' + X(d.bas.x) + ' ' + Y(d.bas.y) + ' L' + X(d.droite.x) + ' ' + Y(d.droite.y) : '') + '" fill="none" stroke="#000" stroke-width="0.25"/>';
    });
    if (cal.noms !== false) {
      if (p.droitFil) {
        const a = p.droitFil.a, b = p.droitFil.b, ang = Math.atan2(b.y - a.y, b.x - a.x), L = 0.6;
        const tete = (q, an) => ' M' + X(q.x - L * Math.cos(an - 0.4)) + ' ' + Y(q.y - L * Math.sin(an - 0.4)) + ' L' + X(q.x) + ' ' + Y(q.y)
          + ' L' + X(q.x - L * Math.cos(an + 0.4)) + ' ' + Y(q.y - L * Math.sin(an + 0.4));
        s += '<path d="M' + X(a.x) + ' ' + Y(a.y) + ' L' + X(b.x) + ' ' + Y(b.y) + tete(b, ang) + tete(a, ang + Math.PI) + '" fill="none" stroke="#000" stroke-width="0.3"/>';
      }
      if (p.aupli && p.pli) {
        s += '<path d="M' + X(p.pli.a.x) + ' ' + Y(p.pli.a.y) + ' L' + X(p.pli.b.x) + ' ' + Y(p.pli.b.y) + '" stroke="#000" stroke-width="0.5" stroke-dasharray="10 3 2 3"/>';
        const mx = (p.pli.a.x + p.pli.b.x) / 2 + 0.8, my = (p.pli.a.y + p.pli.b.y) / 2;
        s += '<text x="' + X(mx) + '" y="' + Y(my) + '" font-size="4" font-family="Arial" transform="rotate(90 ' + X(mx) + ' ' + Y(my) + ')">PLI — placer sur le pli du tissu</text>';
      }
      const bx = boite(p.contour), cx = bx.x + bx.l / 2, cy = bx.y + bx.h * 0.72;
      const qte = Math.max(1, parseInt(p.qte, 10) || 1);
      const lignes = [
        String(p.nom || p.id).toUpperCase(),
        (m.ref ? m.ref + ' · ' : '') + _txt(m.nom, 40),
        'Taille' + (el.jeux.length > 1 ? 's ' + el.jeux.map((j) => j.taille).join(' ') + ' (trait plein : ' + jb.taille + ')' : ' ' + jb.taille),
        'Couper × ' + qte + (p.aupli ? ' au pli' : '') + ' · ' + ({ principal: 'tissu principal', doublure: 'doublure', entoilage: 'entoilage', contraste: 'contraste' }[p.tissu] || 'tissu principal'),
        'Couture ' + _f(p.couture == null ? 1 : p.couture).replace('.', ',') + ' cm comprise',
      ];
      lignes.forEach((t, i) => {
        s += '<text x="' + X(cx) + '" y="' + _f(+Y(cy) + i * 6) + '" font-size="' + (i ? 3.6 : 6) + '" text-anchor="middle" font-family="Arial"' + (i ? '' : ' font-weight="bold"') + '>' + _escX(t) + '</text>';
      });
    }
    return s + '</g>';
  };

  /* Le plan complet : éléments rangés + carré de contrôle, dans une largeur (cm). */
  const _plan = (m, o, largeurCm) => {
    const els = _elements(m, o);
    if (o.controle !== false) els.push({ id: CONTROLE, jeux: [], b: { x0: 0, y0: 0, l: 10, h: 10 } });
    const larg = Math.max(largeurCm, Math.max(...els.map((e) => e.b.l)) + 0.01);
    const t = ranger(els, larg, 2);
    const corps = els.map((e) => _dessinElement(e, m, o)).join('');
    return { els, l: t.l, h: t.h, corps };
  };

  const _page = (lmm, hmm, contenu) => '<section class="pg" style="width:' + _f(lmm) + 'mm;height:' + _f(hmm) + 'mm">' + contenu + '</section>';
  const _html = (titre, lmm, hmm, pages) => '<!doctype html><html><head><meta charset="utf-8"><title>' + _escX(titre) + '</title>'
    + '<style>@page{size:' + _f(lmm) + 'mm ' + _f(hmm) + 'mm;margin:0}html,body{margin:0;padding:0;background:#fff}'
    + '.pg{position:relative;overflow:hidden;page-break-after:always;break-after:page}.pg:last-child{page-break-after:auto;break-after:auto}'
    + '.pg>svg{position:absolute;left:0;top:0}body{font-family:Arial,sans-serif;color:#000}'
    + 'table{border-collapse:collapse;font-size:9pt}td,th{border:0.3mm solid #999;padding:1mm 2mm;text-align:left}th{background:#eee}</style></head><body>'
    + pages.join('') + '</body></html>';

  /* PDF EN TUILES : le plan découpé en feuilles (zone utile = feuille − 10 mm
     de marge), avec chevauchement, cadre, nom de page (A1, B2…) et repères
     d'assemblage ; une première page donne le plan d'assemblage. */
  const _tuiles = (m, o, papier, chev) => {
    const pp = PAPIERS[papier] || PAPIERS.lettre;
    const zl = pp.l - 2 * MARGE, zh = pp.h - 2 * MARGE, c = Math.max(0, Math.min(30, chev));
    const pl = _plan(m, o, Math.max(60, Math.sqrt(_elements(m, o).reduce((s, e) => s + e.b.l * e.b.h, 0)) * 1.25));
    const Wmm = pl.l * 10, Hmm = pl.h * 10;
    const cols = Math.max(1, Math.ceil((Wmm - c) / (zl - c))), rangs = Math.max(1, Math.ceil((Hmm - c) / (zh - c)));
    const lettre = (i) => String.fromCharCode(65 + (i % 26)) + (i >= 26 ? String(Math.floor(i / 26)) : '');
    const defs = '<svg width="0" height="0" style="position:absolute"><defs><g id="plan">' + pl.corps + '</g></defs></svg>';
    const pages = [];
    // Page 1 : plan d'assemblage
    const ech = Math.min((pp.l - 30) / (cols * (zl - c) + c), (pp.h - 90) / (rangs * (zh - c) + c));
    let mini = '';
    for (let r = 0; r < rangs; r++) for (let k = 0; k < cols; k++) {
      const x = 15 + k * (zl - c) * ech, y = 60 + r * (zh - c) * ech;
      mini += '<rect x="' + _f(x) + '" y="' + _f(y) + '" width="' + _f(zl * ech) + '" height="' + _f(zh * ech) + '" fill="none" stroke="#888" stroke-width="0.25"/>'
        + '<text x="' + _f(x + zl * ech / 2) + '" y="' + _f(y + zh * ech / 2) + '" font-size="' + _f(Math.max(3, Math.min(9, zl * ech / 4))) + '" text-anchor="middle" fill="#888" font-family="Arial">' + lettre(k) + (r + 1) + '</text>';
    }
    pages.push(_page(pp.l, pp.h, defs + '<svg width="' + _f(pp.l) + 'mm" height="' + _f(pp.h) + 'mm" viewBox="0 0 ' + _f(pp.l) + ' ' + _f(pp.h) + '">'
      + '<text x="15" y="22" font-size="8" font-weight="bold" font-family="Arial">' + _escX((m.ref ? m.ref + ' · ' : '') + m.nom) + ' — patron à assembler</text>'
      + '<text x="15" y="31" font-size="4" font-family="Arial">' + _escX('Version ' + (m.version || 1) + ' · ' + cols * rangs + ' pages de patron ' + pp.nom + ' (' + cols + ' × ' + rangs + ') après ce plan · chevauchement ' + _f(c / 10).replace('.', ',') + ' cm') + '</text>'
      + '<text x="15" y="39" font-size="4" font-family="Arial">Imprimez à 100 % (« taille réelle »), JAMAIS « ajuster à la page ».</text>'
      + '<text x="15" y="45" font-size="4" font-family="Arial">Mesurez le carré de contrôle de la page A1 : il doit faire 10 cm.</text>'
      + '<text x="15" y="51" font-size="4" font-family="Arial">Assemblez dans l’ordre du plan : repères ◆ l’un sur l’autre, la bande grisée se recouvre.</text>'
      + '<g transform="translate(15 60) scale(' + ech + ')"><use href="#plan"/></g>' + mini + '</svg>'));
    for (let r = 0; r < rangs; r++) for (let k = 0; k < cols; k++) {
      const ox = k * (zl - c), oy = r * (zh - c), nom = lettre(k) + (r + 1);
      let marques = '<rect x="' + MARGE + '" y="' + MARGE + '" width="' + _f(zl) + '" height="' + _f(zh) + '" fill="none" stroke="#999" stroke-width="0.2" stroke-dasharray="3 2"/>';
      if (c > 0) {
        if (k < cols - 1) marques += '<rect x="' + _f(MARGE + zl - c) + '" y="' + MARGE + '" width="' + _f(c) + '" height="' + _f(zh) + '" fill="#000" fill-opacity="0.06"/>';
        if (r < rangs - 1) marques += '<rect x="' + MARGE + '" y="' + _f(MARGE + zh - c) + '" width="' + _f(zl) + '" height="' + _f(c) + '" fill="#000" fill-opacity="0.06"/>';
      }
      const losange = (x, y) => '<path d="M' + _f(x) + ' ' + _f(y - 2.5) + ' L' + _f(x + 2.5) + ' ' + _f(y) + ' L' + _f(x) + ' ' + _f(y + 2.5) + ' L' + _f(x - 2.5) + ' ' + _f(y) + ' Z" fill="#000"/>';
      // repères au milieu de chaque bord intérieur : ils tombent au même endroit sur la page voisine
      if (k > 0) marques += losange(MARGE + c / 2, MARGE + zh / 2);
      if (k < cols - 1) marques += losange(MARGE + zl - c / 2, MARGE + zh / 2);
      if (r > 0) marques += losange(MARGE + zl / 2, MARGE + c / 2);
      if (r < rangs - 1) marques += losange(MARGE + zl / 2, MARGE + zh - c / 2);
      marques += '<text x="' + _f(MARGE + 2) + '" y="' + _f(MARGE - 3) + '" font-size="5" font-weight="bold" font-family="Arial">' + nom + '</text>'
        + '<text x="' + _f(pp.l - MARGE) + '" y="' + _f(MARGE - 3) + '" font-size="3" text-anchor="end" font-family="Arial">' + _escX((m.ref || m.nom) + ' · page ' + (r * cols + k + 1) + ' / ' + cols * rangs) + '</text>';
      pages.push(_page(pp.l, pp.h, '<svg width="' + _f(pp.l) + 'mm" height="' + _f(pp.h) + 'mm" viewBox="0 0 ' + _f(pp.l) + ' ' + _f(pp.h) + '">'
        + '<svg x="' + MARGE + '" y="' + MARGE + '" width="' + _f(zl) + '" height="' + _f(zh) + '" viewBox="' + _f(ox) + ' ' + _f(oy) + ' ' + _f(zl) + ' ' + _f(zh) + '" overflow="hidden"><use href="#plan"/></svg>'
        + marques + '</svg>'));
    }
    return { pages, papier: pp, cols, rangs, plan: pl };
  };

  /* Le plan seul, en un SVG à l'échelle 1 (mm). */
  const _svgPlan = (pl, marge) => {
    const M = marge || 10, W = pl.l * 10 + 2 * M, H = pl.h * 10 + 2 * M;
    return { W, H, svg: '<svg xmlns="http://www.w3.org/2000/svg" width="' + _f(W) + 'mm" height="' + _f(H) + 'mm" viewBox="' + -M + ' ' + -M + ' ' + _f(W) + ' ' + _f(H) + '">' + pl.corps + '</svg>' };
  };

  /* HPGL (PLT) : 40 unités par mm ; l'axe X du traceur suit le ROULEAU (la
     longueur du plan), l'axe Y sa largeur. Plume 1 : coupe ; plume 2 : couture,
     crans, droit-fil, textes. */
  const _hpgl = (m, o, pl) => {
    const U = 40;
    const P2 = (x, y) => Math.round(y * 10 * U) + ',' + Math.round(x * 10 * U);   // (x, y) cm du plan → (X rouleau, Y largeur)
    let s = 'IN;IP;SC;PA;';
    pl.els.forEach((el) => {
      const loc = (q) => ({ x: q.x - el.b.x0 + el.pos.x, y: q.y - el.b.y0 + el.pos.y });
      const trace = (pts, plume, ferme) => {
        if (!pts.length) return;
        const L = ferme ? pts.concat([pts[0]]) : pts;
        s += 'SP' + plume + ';PU' + P2(loc(L[0]).x, loc(L[0]).y) + ';PD' + L.slice(1).map((q) => { const a = loc(q); return P2(a.x, a.y); }).join(',') + ';';
      };
      if (el.id === CONTROLE) {
        const q0 = { x: el.b.x0, y: el.b.y0 };
        trace([q0, { x: q0.x + 10, y: q0.y }, { x: q0.x + 10, y: q0.y + 10 }, { x: q0.x, y: q0.y + 10 }], 1, true);
        return;
      }
      el.jeux.forEach((j) => trace(j.coupe, 1, true));
      const jb = el.jeux.find((j) => j.base) || el.jeux[0], p = jb.piece;
      trace(echantillonner(p.contour, 16), 2, true);
      (p.crans || []).forEach((c) => { const n = _normaleSortante(p, c), lg = (p.couture == null ? 1 : p.couture) + 0.1; trace([c, { x: c.x + n.x * lg, y: c.y + n.y * lg }], 2, false); });
      if (p.droitFil) trace([p.droitFil.a, p.droitFil.b], 2, false);
      (p.pinces || []).forEach((d) => trace([d.gauche, d.sommet, d.droite], 2, false));
      const bx = boite(p.contour), a = loc({ x: bx.x + bx.l / 2 - 6, y: bx.y + bx.h * 0.72 });
      const lib = (String(p.nom || p.id).toUpperCase() + ' ' + (m.ref || '') + ' T ' + el.jeux.map((j) => j.taille).join('/') + ' X' + (p.qte || 1) + (p.aupli ? ' PLI' : ''))
        .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 /.-]/g, '');
      s += 'SP2;PU' + P2(a.x, a.y) + ';DI0,1;SI0.25,0.35;LB' + lib + String.fromCharCode(3) + ';';
    });
    return s + 'SP0;PU0,0;IN;';
  };

  /* DXF-AAMA (ASCII R12, mm) : un BLOC par pièce et par taille, aux calques
     AAMA — 1 contour (coupe), 14 ligne de couture, 4 crans, 7 droit-fil,
     6 pli (miroir), 8 lignes intérieures (pinces) ; textes « Piece Name »,
     « Size », « Quantity ». Les blocs sont insérés à leur place du plan. */
  const _dxf = (m, o, pl) => {
    const L = [];
    const g = (code, val) => { L.push(String(code)); L.push(String(val)); };
    const poly = (pts, calque, ferme) => {
      g(0, 'POLYLINE'); g(8, calque); g(66, 1); g(70, ferme ? 1 : 0);
      pts.forEach((q) => { g(0, 'VERTEX'); g(8, calque); g(10, _f(q.x * 10)); g(20, _f(-q.y * 10)); });
      g(0, 'SEQEND'); g(8, calque);
    };
    const texte = (t, x, y, calque) => { g(0, 'TEXT'); g(8, calque); g(10, _f(x * 10)); g(20, _f(-y * 10)); g(40, 4); g(1, t); };
    g(0, 'SECTION'); g(2, 'HEADER'); g(9, '$ACADVER'); g(1, 'AC1009'); g(9, '$INSUNITS'); g(70, 4); g(9, '$MEASUREMENT'); g(70, 1); g(0, 'ENDSEC');
    g(0, 'SECTION'); g(2, 'BLOCKS');
    const inserts = [];
    pl.els.forEach((el) => {
      if (el.id === CONTROLE) return;
      el.jeux.forEach((j) => {
        const p = j.piece, nom = (String(p.id) + '_' + j.taille).toUpperCase().replace(/[^A-Z0-9_]/g, '');
        g(0, 'BLOCK'); g(8, 0); g(2, nom); g(70, 0); g(10, 0); g(20, 0); g(30, 0);
        poly(j.coupe, 1, true);
        poly(echantillonner(p.contour, 16), 14, true);
        (p.crans || []).forEach((c) => { const n = _normaleSortante(p, c), lg = (p.couture == null ? 1 : p.couture) + 0.1; poly([c, { x: c.x + n.x * lg, y: c.y + n.y * lg }], 4, false); });
        if (p.droitFil) poly([p.droitFil.a, p.droitFil.b], 7, false);
        if (p.aupli && p.pli) poly([p.pli.a, p.pli.b], 6, false);
        (p.pinces || []).forEach((d) => poly([d.gauche, d.sommet, d.droite], 8, false));
        const bx = boite(p.contour);
        texte('Piece Name: ' + String(p.nom || p.id), bx.x + 1, bx.y + bx.h * 0.6, 1);
        texte('Size: ' + j.taille, bx.x + 1, bx.y + bx.h * 0.6 + 1, 1);
        texte('Quantity: ' + Math.max(1, parseInt(p.qte, 10) || 1), bx.x + 1, bx.y + bx.h * 0.6 + 2, 1);
        texte('Style Name: ' + (m.ref || m.nom), bx.x + 1, bx.y + bx.h * 0.6 + 3, 1);
        g(0, 'ENDBLK'); g(8, 0);
        inserts.push({ nom, x: el.pos.x - el.b.x0, y: el.pos.y - el.b.y0 });
      });
    });
    g(0, 'ENDSEC'); g(0, 'SECTION'); g(2, 'ENTITIES');
    inserts.forEach((i) => { g(0, 'INSERT'); g(8, 0); g(2, i.nom); g(10, _f(i.x * 10)); g(20, _f(-i.y * 10)); g(30, 0); });
    texte('Units: METRIC', 0, -2, 0);
    g(0, 'ENDSEC'); g(0, 'EOF');
    return L.join('\r\n') + '\r\n';
  };

  /* La FICHE TECHNIQUE (Lettre) : identité, croquis à plat des pièces,
     tableau de tailles, pièces et coupe, tissu estimé, notes, versions. */
  const _fiche = (m) => {
    const LTISSU = { principal: 'tissu principal', doublure: 'doublure', entoilage: 'entoilage', contraste: 'contraste' };
    const pp = PAPIERS.lettre;
    const pl = _plan(m, { tailles: 'base', controle: false, calques: { couture: false, crans: true, constr: true, noms: false } }, 200);
    const ech = Math.min(170 / (pl.l * 10), 90 / (pl.h * 10));
    const cq = croquisSvg(m), ecq = cq ? Math.min(186 / cq.l, 90 / cq.h) : 1;
    const mes = MESURES.filter((x) => (m.tableau && m.tableau[m.tailleBase || 'M'] && m.tableau[m.tailleBase || 'M'][x.cle] != null));
    const tl = m.tailles || TAILLES;
    const tableau = '<table><tr><th>Mesure (cm)</th>' + tl.map((t) => '<th>' + t + (t === m.tailleBase ? ' (base)' : '') + '</th>').join('') + '</tr>'
      + mes.map((x) => '<tr><td>' + _escX(x.nom) + '</td>' + tl.map((t) => '<td>' + _escX(String((m.tableau[t] || {})[x.cle] == null ? '' : m.tableau[t][x.cle]).replace('.', ',')) + '</td>').join('') + '</tr>').join('') + '</table>';
    const pieces = '<table><tr><th>Pièce</th><th>Couper</th><th>Tissu</th><th>Couture</th><th>Ourlet</th></tr>'
      + (m.pieces || []).map((p) => '<tr><td>' + _escX(p.nom || p.id) + '</td><td>× ' + (p.qte || 1) + (p.aupli ? ' au pli' : '') + '</td><td>' + _escX(LTISSU[p.tissu] || LTISSU.principal)
        + '</td><td>' + _f(p.couture == null ? 1 : p.couture).replace('.', ',') + ' cm</td><td>' + _f(p.ourlet == null ? 3 : p.ourlet).replace('.', ',') + ' cm</td></tr>').join('') + '</table>';
    const t = estimerTissu(m.pieces || [], 140);
    const o = m.options || {};
    const nomOpt = (liste, v) => ((OPTIONS[liste] || []).find((x) => x.cle === v) || {}).nom || v;
    const ch = (BASE_MAP[m.base] || {}).choix || {}, NOMCH = { encolure: 'encolure', manche: 'manches', forme: 'forme', col: 'col', capuche: 'capuche', revers: 'revers' };
    const opts = Object.keys(ch).filter((k) => o[k]).map((k) => NOMCH[k] + ' ' + nomOpt(ch[k], o[k]).toLowerCase())
      .concat(_num(o.longueur, 0) > 0 ? ['longueur ' + String(o.longueur).replace('.', ',') + ' cm'] : []).join(' · ');
    const contenu = '<div style="position:absolute;left:15mm;top:12mm;width:186mm">'
      + '<div style="font-size:16pt;font-weight:bold">' + _escX(m.nom) + '</div>'
      + '<div style="font-size:9pt;margin:1mm 0 4mm">' + _escX([m.ref, (BASE_MAP[m.base] || {}).nom, 'version ' + (m.version || 1), 'taille de base ' + (m.tailleBase || 'M'), opts].filter(Boolean).join(' · ')) + '</div>'
      // lot 8 : le CROQUIS TECHNIQUE (devant, dos) quand le type en a un ; sinon le plan des pièces, réduit (traits épaissis d'autant)
      + (cq ? '<svg width="' + _f(cq.l * ecq) + 'mm" height="' + _f(cq.h * ecq) + 'mm" viewBox="0 0 ' + _f(cq.l) + ' ' + _f(cq.h) + '">' + cq.corps + _tracesPlanche(m.planche) + '</svg>'
        : '<svg width="' + _f(pl.l * 10 * ech) + 'mm" height="' + _f(pl.h * 10 * ech) + 'mm" viewBox="0 0 ' + _f(pl.l * 10) + ' ' + _f(pl.h * 10) + '"><style>path{stroke-width:' + _f(0.45 / ech) + 'px}</style>' + pl.corps + '</svg>')
      + '<div style="font-size:11pt;font-weight:bold;margin:4mm 0 2mm">Tableau de tailles</div>' + tableau
      + '<div style="font-size:9pt;margin-top:1mm">Aisances : poitrine ' + _escX((m.aisances || {}).poitrine) + ' cm · taille ' + _escX((m.aisances || {}).taille) + ' cm · hanches ' + _escX((m.aisances || {}).hanches) + ' cm</div>'
      + '<div style="font-size:11pt;font-weight:bold;margin:4mm 0 2mm">Pièces et coupe</div>' + pieces
      + '<div style="font-size:9pt;margin-top:2mm">Tissu estimé (laize 140 cm) : ' + String(t.metres).replace('.', ',') + ' m — ordre de grandeur ; le placement donne le métrage exact.</div>'
      + (m.notes ? '<div style="font-size:11pt;font-weight:bold;margin:4mm 0 2mm">Notes</div><div style="font-size:9pt;white-space:pre-wrap">' + _escX(m.notes) + '</div>' : '')
      + '</div>';
    return { pages: [_page(pp.l, pp.h, contenu)], papier: pp };
  };

  const _nomFichier = (m, suffixe, ext) => (String(m.ref || m.nom || 'modele') + '-v' + (m.version || 1) + '-' + suffixe)
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/-+/g, '-').slice(0, 80) + '.' + ext;

  /* L'APERÇU pour la fenêtre : le plan en miniature, avec la grille des pages
     (tuiles) ou le cadre de la feuille (grand format). */
  const _apercu = (pl, grille) => {
    const W = pl.l * 10, H = pl.h * 10;
    let g = '';
    if (grille) {
      for (let r = 0; r < grille.rangs; r++) for (let k = 0; k < grille.cols; k++) {
        const x = k * (grille.zl - grille.c), y = r * (grille.zh - grille.c);
        g += '<rect x="' + _f(x) + '" y="' + _f(y) + '" width="' + _f(grille.zl) + '" height="' + _f(grille.zh) + '" fill="none" stroke="#2563EB" stroke-width="' + _f(Math.max(W, H) / 400) + '" stroke-dasharray="' + _f(Math.max(W, H) / 120) + '"/>'
          + '<text x="' + _f(x + grille.zl / 2) + '" y="' + _f(y + grille.zh / 2) + '" font-size="' + _f(Math.min(grille.zl, grille.zh) / 5) + '" text-anchor="middle" fill="#2563EB" fill-opacity="0.55" font-family="Arial">'
          + String.fromCharCode(65 + k) + (r + 1) + '</text>';
      }
    }
    const VW = grille ? Math.max(W, grille.cols * (grille.zl - grille.c) + grille.c) : W, VH = grille ? Math.max(H, grille.rangs * (grille.zh - grille.c) + grille.c) : H;
    return '<svg viewBox="-5 -5 ' + _f(VW + 10) + ' ' + _f(VH + 10) + '" preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%">' + pl.corps + g + '</svg>';
  };

  /* L'EXPORT. `s` : { id, format, papier, chevauchement (mm), traceur, tailles
     ('base' | 'toutes' | 'separees'), pieces (ids), calques, encre, apercu }.
     Rend le contenu (HTML à changer en PDF, ou texte) et, sur demande, l'aperçu
     seul — sans rien écrire. */
  const exporterCoeur = (s) => {
    const sa = s || {};
    const m = getModele(sa.id);
    if (!m) return { ok: false, motif: 'introuvable' };
    if (!(m.pieces || []).length) return { ok: false, motif: 'pieces' };
    const format = FORMATS_EXPORT.indexOf(sa.format) >= 0 ? sa.format : 'tuiles';
    const o = {
      tailles: ['base', 'toutes', 'separees'].indexOf(sa.tailles) >= 0 ? sa.tailles : 'base',
      pieces: Array.isArray(sa.pieces) ? sa.pieces.map(String) : null,
      calques: { couture: !(sa.calques && sa.calques.couture === false), crans: !(sa.calques && sa.calques.crans === false),
        constr: !(sa.calques && sa.calques.constr === false), noms: !(sa.calques && sa.calques.noms === false) },
      encre: !!sa.encre,
    };
    if (o.pieces && !_elements(m, o).length) return { ok: false, motif: 'aucune_piece' };
    const titre = (m.ref ? m.ref + ' · ' : '') + m.nom;
    if (format === 'tuiles') {
      const papier = PAPIERS[sa.papier] ? sa.papier : 'lettre';
      const chev = _num(sa.chevauchement, 10);
      const t = _tuiles(m, o, papier, chev);
      const pp = t.papier, zl = pp.l - 2 * MARGE, zh = pp.h - 2 * MARGE;
      const r = { ok: true, format, type: 'pdf', nom: _nomFichier(m, 'tuiles-' + papier, 'pdf'), pages: t.pages.length, page: { l: pp.l, h: pp.h },
        resume: { cols: t.cols, rangs: t.rangs, papier: pp.nom, largeur: R(t.plan.l), hauteur: R(t.plan.h) },
        apercu: _apercu(t.plan, { cols: t.cols, rangs: t.rangs, zl, zh, c: Math.max(0, Math.min(30, chev)) }) };
      if (!sa.apercu) r.contenu = _html(titre, pp.l, pp.h, t.pages);
      return r;
    }
    if (format === 'grand') {
      const tr = TRACEURS[sa.traceur] ? sa.traceur : 'a0', T = TRACEURS[tr];
      const pl = _plan(m, o, (T.l - 2 * MARGE) / 10);
      const lmm = T.l, hmm = T.h || (pl.h * 10 + 2 * MARGE + 15);
      const pages = [];
      const zh = hmm - 2 * MARGE - 8;
      const n = T.h ? Math.max(1, Math.ceil((pl.h * 10) / zh)) : 1;
      const defs = '<svg width="0" height="0" style="position:absolute"><defs><g id="plan">' + pl.corps + '</g></defs></svg>';
      for (let i = 0; i < n; i++) {
        pages.push(_page(lmm, hmm, (i ? '' : defs) + '<svg width="' + _f(lmm) + 'mm" height="' + _f(hmm) + 'mm" viewBox="0 0 ' + _f(lmm) + ' ' + _f(hmm) + '">'
          + '<text x="' + MARGE + '" y="' + _f(MARGE + 3) + '" font-size="5" font-family="Arial">' + _escX(titre + ' · v' + (m.version || 1) + ' · ' + T.nom + (n > 1 ? ' · feuille ' + (i + 1) + ' / ' + n : '') + ' · imprimer à 100 %') + '</text>'
          + '<svg x="' + MARGE + '" y="' + _f(MARGE + 8) + '" width="' + _f(lmm - 2 * MARGE) + '" height="' + _f(zh) + '" viewBox="0 ' + _f(i * zh) + ' ' + _f(lmm - 2 * MARGE) + ' ' + _f(zh) + '" overflow="hidden"><use href="#plan"/></svg></svg>'));
      }
      const r = { ok: true, format, type: 'pdf', nom: _nomFichier(m, 'traceur-' + tr, 'pdf'), pages: pages.length, page: { l: lmm, h: hmm },
        resume: { traceur: T.nom, largeur: R(pl.l), hauteur: R(pl.h), longueurRouleau: T.h ? 0 : R(hmm / 10) }, apercu: _apercu(pl, null) };
      if (!sa.apercu) r.contenu = _html(titre, lmm, hmm, pages);
      return r;
    }
    if (format === 'protection') {
      let marque = ''; try { marque = (typeof localStorage !== 'undefined' && localStorage.getItem('elg_brand_name')) || ''; } catch (e) { marque = ''; }
      const pages = _protection(m, marque);
      const r = { ok: true, format, type: 'pdf', nom: _nomFichier(m, 'dossier-protection', 'pdf'), pages: pages.length, page: { l: 215.9, h: 279.4 }, resume: { papier: 'Lettre' }, apercu: null, empreinte: empreinteModele(m) };
      if (!sa.apercu) r.contenu = _html(titre + ' — dossier de protection', 215.9, 279.4, pages);
      return r;
    }
    if (format === 'planche') {
      const cq = croquisSvg(m);
      if (!cq) return { ok: false, motif: 'pieces' };
      const L = 279.4, H = 215.9, pl = m.planche || {}, e = Math.min((L - 30) / cq.l, (H - 52) / cq.h);
      const contenu = '<div style="position:absolute;left:15mm;top:10mm;right:15mm"><div style="font-size:15pt;font-weight:bold">' + _escX(m.nom) + '</div>'
        + '<div style="font-size:9pt;margin-top:1mm">' + _escX([m.ref, (BASE_MAP[m.base] || {}).nom, 'version ' + (m.version || 1), 'planche de dessin', String(m.updatedAt || '').slice(0, 10)].filter(Boolean).join(' · ')) + '</div></div>'
        + '<svg style="position:absolute;left:15mm;top:24mm" width="' + _f(cq.l * e) + 'mm" height="' + _f(cq.h * e) + 'mm" viewBox="0 0 ' + _f(cq.l) + ' ' + _f(cq.h) + '">' + cq.corps + _tracesPlanche(pl) + '</svg>'
        + (pl.note ? '<div style="position:absolute;left:15mm;right:15mm;bottom:10mm;font-size:9pt;white-space:pre-wrap;border-top:0.3mm solid #999;padding-top:2mm">' + _escX(pl.note) + '</div>' : '');
      const r = { ok: true, format, type: 'pdf', nom: _nomFichier(m, 'planche', 'pdf'), pages: 1, page: { l: L, h: H }, resume: { papier: 'Lettre (italienne)' }, apercu: null };
      if (!sa.apercu) r.contenu = _html(titre, L, H, [_page(L, H, contenu)]);
      return r;
    }
    if (format === 'fiche') {
      const f = _fiche(m);
      const r = { ok: true, format, type: 'pdf', nom: _nomFichier(m, 'fiche-technique', 'pdf'), pages: 1, page: { l: f.papier.l, h: f.papier.h },
        resume: { papier: f.papier.nom }, apercu: _apercu(_plan(m, { tailles: 'base', controle: false, calques: o.calques }, 200), null) };
      if (!sa.apercu) r.contenu = _html(titre, f.papier.l, f.papier.h, f.pages);
      return r;
    }
    // Fichiers ouverts et machines : le plan dans la largeur d'un rouleau.
    const tr = TRACEURS[sa.traceur] ? sa.traceur : 'r36';
    const pl = _plan(m, { ...o, controle: format !== 'dxf' }, (TRACEURS[tr].l - 2 * MARGE) / 10);
    const r = { ok: true, format, type: 'texte', pages: 0, resume: { largeur: R(pl.l), hauteur: R(pl.h), traceur: TRACEURS[tr].nom }, apercu: _apercu(pl, null) };
    if (format === 'svg') { r.nom = _nomFichier(m, 'patron', 'svg'); if (!sa.apercu) r.contenu = '<?xml version="1.0" encoding="UTF-8"?>\n' + _svgPlan(pl).svg; }
    if (format === 'plt') { r.nom = _nomFichier(m, 'traceur-' + tr, 'plt'); if (!sa.apercu) r.contenu = _hpgl(m, o, pl); }
    if (format === 'dxf') { r.nom = _nomFichier(m, 'aama', 'dxf'); if (!sa.apercu) r.contenu = _dxf(m, o, pl); }
    return r;
  };

  /* ── LOT 4 : L'APERÇU 3D (2026-10-17) ─────────────────────────────────────
     ⚠ CE N'EST PAS UNE SIMULATION DE DRAPÉ. C'est un aperçu GÉOMÉTRIQUE, et il
     ne ment pas sur ce qu'il sait :
       · le MANNEQUIN est construit depuis le tableau de tailles (cou, carrure,
         poitrine, taille, hanches, bras, longueur taille-dos, montant…) : une
         suite d'anneaux elliptiques dont le TOUR est la mesure ;
       · le VÊTEMENT est posé autour, niveau par niveau, à sa LARGEUR RÉELLE :
         la somme des demi-largeurs des pièces à cette hauteur (ligne de
         couture, pinces déduites) × 2 ;
       · l'ÉCART vêtement − corps donne la carte : serré, ajusté, aisé.
     Le tombé du tissu (plis, poids, glissement) n'est PAS calculé ; la
     fenêtre le dit.
     Repère : y = hauteur depuis le sol (cm), x = vers la gauche du mannequin,
     z = vers l'avant. Un TUBE est une suite d'anneaux { c: centre, rx, rz }
     (demi-axes, le plan de l'anneau est perpendiculaire au tube). */
  const ETATS_AJUSTEMENT = [
    { cle: 'trop', max: 0, nom: 'trop serré' }, { cle: 'serre', max: 2, nom: 'serré' },
    { cle: 'ajuste', max: 8, nom: 'ajusté' }, { cle: 'aise', max: Infinity, nom: 'aisé' },
  ];
  const _etat = (e) => ETATS_AJUSTEMENT.find((x) => e < x.max).cle;
  // demi-grand axe d'une ellipse de TOUR c et de rapport k = b / a (Ramanujan)
  const _rayon = (c, k) => c / (Math.PI * (3 * (1 + k) - Math.sqrt((3 + k) * (1 + 3 * k))));
  const _ellipse = (c, k) => { const a = _rayon(Math.max(1, c), k); return { rx: R(a), rz: R(a * k) }; };
  const _interp = (pts, h) => {                       // pts : [[h, v]] triés par h croissant
    if (h <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (h <= pts[i][0]) { const [h0, v0] = pts[i - 1], [h1, v1] = pts[i]; return v0 + (v1 - v0) * (h - h0) / ((h1 - h0) || 1); }
    return pts[pts.length - 1][1];
  };

  /* Le CORPS, depuis les mesures d'une taille et la stature. */
  const mannequin = (mes, stature, genre) => {
    const homme = genre === GENRES[1];
    const H = Math.max(140, Math.min(200, _num(stature, homme ? STATURE.homme : STATURE.femme)));
    const m = (k) => _m(mes, k);
    const Hn = H * 0.84;                                // base du cou (7ᵉ cervicale)
    const yEp = Hn - 3, yPoit = Hn - m('hautPoitrine'), yT = Hn - m('longDos'), yH = yT - (homme ? 18 : 20), yE = yT - m('montant');
    /* L'homme : une poitrine LARGE et plate (pas de buste — rapport plus faible), des épaules plus larges, une
       taille peu marquée et des hanches étroites (ses mesures le disent déjà). */
    const tronc = homme ? [
      [yE - 4, m('hanches') * 0.9, 0.64], [yE, m('hanches') * 0.95, 0.66], [yH, m('hanches'), 0.68], [yT - 10, m('taille') + (m('hanches') - m('taille')) * 0.6, 0.7], [yT, m('taille'), 0.72],
      [yPoit - 8, m('taille') + (m('poitrine') - m('taille')) * 0.6, 0.69], [yPoit, m('poitrine'), 0.64],
      // le trapèze : l'épaule MONTE vers le cou (sans cet anneau, un palier plat se voyait par une encolure ouverte)
      [yEp - 2, m('poitrine') * 0.98, 0.55], [yEp, m('carrure') * 2 + 10, 0.42], [yEp + 1.6, m('cou') * 1.6, 0.66], [Hn, m('cou'), 1],
    ] : [                                                // [hauteur, tour, rapport profondeur / largeur]
      // le haut des hanches (10 cm sous la taille) : un corps s'arrondit vite sous la taille, pas en ligne droite
      [yE - 4, m('hanches') * 0.86, 0.62], [yE, m('hanches') * 0.93, 0.66], [yH, m('hanches'), 0.7], [yT - 10, m('taille') + (m('hanches') - m('taille')) * 0.6, 0.71], [yT, m('taille'), 0.72],
      [yPoit - 8, m('taille') + (m('poitrine') - m('taille')) * 0.6, 0.72], [yPoit, m('poitrine'), 0.75],
      [yEp - 2, m('poitrine') * 0.96, 0.6], [yEp, m('carrure') * 2 + 8, 0.42], [Hn, m('cou'), 1],
    ];
    const tour = (h) => _interp(tronc.map((t) => [t[0], t[1]]), h), rapport = (h) => _interp(tronc.map((t) => [t[0], t[2]]), h);
    const tubes = [];
    const anneaux = [];
    for (let h = yE - 4; h <= Hn + 0.01; h += 1.5) { const e = _ellipse(tour(h), rapport(h)); anneaux.push({ c: P(0, h), rx: e.rx, rz: e.rz }); }
    tubes.push({ nom: 'tronc', anneaux, fond: true });
    // cou et tête
    const rc = _ellipse(m('cou'), 1).rx;
    const tete = [{ c: P(0, Hn), rx: rc, rz: rc }, { c: P(0, Hn + 8), rx: R(rc * 0.95), rz: R(rc * 0.95) }];
    for (let k = 0; k <= 10; k++) { const a = -Math.PI / 2 + Math.PI * k / 10, y = Hn + 19 + Math.sin(a) * 11.5, r = Math.max(0.3, Math.cos(a) * 8.6); if (y > Hn + 8.5) tete.push({ c: P(0, y), rx: R(r), rz: R(r * 1.12) }); }
    tubes.push({ nom: 'tete', anneaux: tete, fond: true });
    // bras « en A » (20° de la verticale)
    const lb = m('longBras'), tb = m('tourBras');
    [-1, 1].forEach((s) => {
      const ox = s * (m('carrure') / 2 + 2.5), a = 20 * Math.PI / 180, an = [];
      for (let d = 0; d <= lb; d += 3) {
        const t = d / lb, c = tb * (t < 0.45 ? 1 - t * 0.35 : 0.84 - (t - 0.45) * 0.55);
        const e = _ellipse(c, 0.92);
        an.push({ c: { x: R(ox + s * Math.sin(a) * d), y: R(yEp - 4 - Math.cos(a) * d), z: 0 }, rx: e.rx, rz: e.rz });
      }
      tubes.push({ nom: s < 0 ? 'bras droit' : 'bras gauche', anneaux: an, fond: 'fin' });     // fermé au poignet seulement : l'épaule est dans le tronc
    });
    // jambes
    const hc = m('hanches') / 100;
    const jambe = [[0, 21 * hc], [yE * 0.08, 22 * hc], [yE * 0.3, 34 * hc], [yE * 0.55, 36 * hc], [yE * 0.88, m('hanches') * 0.58], [yE, m('hanches') * 0.6]];
    [-1, 1].forEach((s) => {
      const an = [];
      // ⚠ la jambe monte 4 cm DANS le tronc : bout à bout, ses disques de fermeture se voyaient sous le bassin
      for (let h = 0; h <= yE + 4.01; h += 3) {
        const e = _ellipse(_interp(jambe, Math.min(h, yE)) * (h > yE - 6 ? 0.9 : 1), 0.95), x = s * m('hanches') / (2 * Math.PI) * (0.42 + 0.14 * Math.min(1, h / yE));
        an.push({ c: { x: R(x), y: R(h), z: 0 }, rx: e.rx, rz: e.rz });
      }
      tubes.push({ nom: s < 0 ? 'jambe droite' : 'jambe gauche', anneaux: an, fond: 'debut' }); // fermée au pied seulement
    });
    return { H, Hn, yEp, yPoit, yT, yH, yE, tour, rapport, tubes, genre: GENRES[homme ? 1 : 0], bras: { tb, lb, yEp, carrure: m('carrure') } };
  };

  /* La demi-largeur d'une pièce à la hauteur y du patron : l'écart entre la
     plus petite et la plus grande abscisse du contour, PINCES DÉDUITES. */
  const largeurPiece = (p, y) => {
    const pts = echantillonner(p.contour, 24);
    let x0 = Infinity, x1 = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) { const x = a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    }
    if (!isFinite(x0)) return 0;
    let l = x1 - x0;
    (p.pinces || []).forEach((d) => {
      const ouv = Math.abs(d.droite.x - d.gauche.x), yb = (d.gauche.y + d.droite.y) / 2;
      const entre = (a, b) => (y - a) * (y - b) <= 0 && a !== b;
      if (entre(d.sommet.y, yb)) l -= ouv * Math.abs(y - d.sommet.y) / Math.abs(yb - d.sommet.y);
      else if (d.bas && entre(yb, d.bas.y)) l -= ouv * Math.abs(d.bas.y - y) / Math.abs(d.bas.y - yb);
    });
    return Math.max(0, l);
  };

  /* Les abscisses extrêmes d'une pièce à la hauteur y du patron (sans déduire les pinces). */
  const bornesX = (p, y) => {
    const pts = echantillonner(p.contour, 24);
    let x0 = Infinity, x1 = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) { const x = a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    }
    return isFinite(x0) ? { x0: R(x0), x1: R(x1) } : null;
  };

  /* L'APERÇU 3D d'un modèle enregistré, dans une taille.
     ⚠ LOT 6 (2026-10-17, sa décision « moteur 3D au poste ») : chaque anneau porte aussi `yp`
     (sa hauteur DANS LE PATRON) et `sf` / `sb` (l'abscisse du côté du devant et du dos à cette
     hauteur) ; la fenêtre y PLAQUE les pièces — un point de la surface est un point (x, y) du
     patron, le motif y tombe donc exactement où il est posé, et ce qui est hors de la pièce
     (encolure, emmanchures, découpes) n'est pas dessiné. Les pièces de la taille voyagent avec. */
  const apercu3dCoeur = (s) => {
    const sa = s || {};
    const m = getModele(sa.id);
    if (!m) return { ok: false, motif: 'introuvable' };
    const tl = (m.tailles || TAILLES).indexOf(sa.taille) >= 0 ? sa.taille : (m.tailleBase || 'M');
    const pieces = toutesTailles(m)[tl] || [];
    const mesP = (m.tableau && m.tableau[tl]) || tableauStandard()[tl];
    /* ⚠ DEUX JEUX DE MESURES (2026-10-18) : `mesP` trace le patron (la ligne de taille du patron se pose sur
       celle du corps) ; `mes` est le CORPS — celui du modèle (femme), ou le mannequin homme standard. Les
       zones jugent le vêtement contre ce corps-là. */
    const genre = GENRES[sa.genre === GENRES[1] ? 1 : 0];        // (une clé, jamais un libellé : la fenêtre la met en mots)
    const mes = genre === GENRES[1] ? mesuresHomme(tl) : mesP;
    const corps = mannequin(mes, sa.stature, genre);
    const pc = (id) => pieces.find((p) => p.id === id);
    const fam = famille(m.base);
    const dv = pc('devant'), mc = pc('manche');
    let ds = pc('dos');
    const em = m.base === 'chemise' ? pc('empiecement') : null;
    if (ds && em) ds = { ...ds, contour: em.contour.slice(0, 3).concat(ds.contour.slice(2)), pli: { a: em.pli.a, b: ds.pli.b } };
    /* LE JEAN EN 3D (2026-10-17) : le dos ENTIER (empiècement + dos) et le devant sans l'ouverture de poche
       (le garde-poche la ferme) — sinon la 3D montrerait deux trous. */
    let dvj = null;
    if (m.base === 'jean' && ds && dv) {
      const ej = pc('empiecement');
      if (ej) { const c2 = ds.contour; ds = { ...ds, contour: [ej.contour[0], ej.contour[1]].concat(c2.slice(2, c2.length - 1)).concat([{ ...c2[c2.length - 1], y: 0 }]) }; }
      const c1 = dv.contour; dvj = { ...dv, contour: [P(0, 0)].concat(c1.slice(2, c1.length - 1)).concat([{ ...c1[c1.length - 1], y: 0 }]) };
    }
    let fourche3d = null;
    const vetement = [], zones = [], nonPosees = pieces.filter((p) => ['devant', 'dos', 'manche'].indexOf(p.id) < 0 && !(em && p.id === 'empiecement')).map((p) => p.nom || p.id);
    // la lingerie et la tête n'ont pas (encore) de 3D : on le dit, sans rien inventer
    /* LES CHAPEAUX (2026-10-17) : la fenêtre les monte elle-même depuis leurs pièces (fuseaux, panneaux,
       visière, calotte, côtés, bord) autour d'une tête au tour du tableau. */
    if (fam === 'tete') return { ok: true, taille: tl, stature: corps.H, corps: [], vetement, zones, nonPosees: [], motif3d: 'tete', base: m.base, tete: R(_m(mesP, 'tete')),
      pieces: pieces.map((p) => ({ id: p.id, nom: p.nom, qte: p.qte, aupli: !!p.aupli, pli: p.pli || null, contour: p.contour })), plaquage: 'oui', pire: null };
    if (['haut', 'jupe', 'bas'].indexOf(fam) < 0) return { ok: true, taille: tl, stature: corps.H, corps: corps.tubes, vetement, zones, nonPosees: pieces.map((p) => p.nom || p.id), motif3d: 'type_sans_3d', base: m.base, pieces: [], plaquage: 'non', pire: null };
    if (!dv || !ds) return { ok: true, taille: tl, stature: corps.H, corps: corps.tubes, vetement, zones, nonPosees, motif3d: 'pieces_inconnues' };
    // hauteur du patron → hauteur sur le corps
    const haut = fam === 'jupe' || fam === 'bas'
      ? (y) => corps.yT - y                                         // y = 0 à la taille
      : (y) => corps.yT + (_m(mesP, 'longDos') - y);                 // la taille du patron (y = longueur taille-dos) sur la taille du corps
    const yMin = Math.min(boite(dv.contour).y, boite(ds.contour).y), yMax = Math.max(boite(dv.contour).y + boite(dv.contour).h, boite(ds.contour).y + boite(ds.contour).h);
    const ecart = (c, h) => c - corps.tour(h);
    /* ⚠ Au-dessus de la ligne d'épaule, le vêtement passe PAR-DESSUS l'épaule :
       ce n'est plus un anneau horizontal, l'écart n'y voudrait rien dire. On l'y
       pose contre le corps, sans le juger. */
    /* Et au-dessus du BAS D'EMMANCHURE, le devant n'a pas encore de bord au
       milieu (l'encolure est creusée) : les pièces n'y font pas un tour complet. */
    const corsage = fam === 'haut';
    // le bas d'emmanchure : le cran posé là par le tracé (le dos de la chemise n'a plus le même rang de nœud)
    const aisselle = (p) => (p.crans && p.crans[0] ? p.crans[0].y : (p.contour[3] ? p.contour[3].y : 0));
    const yAisselle = corsage ? haut(Math.max(aisselle(dv), aisselle(ds))) : corps.yEp - 1;
    const hautJuge = Math.min(corps.yEp - 1, yAisselle);
    const anneau = (c, h, k, cx) => {
      const sur = h >= corps.yE && h <= hautJuge;
      if (!sur && h > hautJuge && h <= corps.Hn) {
        const b = _ellipse(corps.tour(h), k), el = _ellipse(c, k);
        return { c: { x: R(cx || 0), y: R(h), z: 0 }, rx: R(Math.max(el.rx * 0, b.rx + 0.35)), rz: R(b.rz + 0.35), e: null, etat: 'libre' };
      }
      const e = sur ? ecart(c, h) : null;
      let el = _ellipse(c, k);
      if (sur) { const b = _ellipse(corps.tour(h), k); if (el.rx < b.rx + 0.35) el = { rx: R(b.rx + 0.35), rz: R(b.rz + 0.35) }; }
      return { c: { x: R(cx || 0), y: R(h), z: 0 }, rx: el.rx, rz: el.rz, e: e == null ? null : R(e), etat: e == null ? 'libre' : _etat(e) };
    };
    if (fam === 'bas') {
      // au-dessus de la fourche : un tube ; dessous : deux jambes (devant + dos d'une jambe)
      const fourche = Math.max(dv.contour[3] ? dv.contour[3].y : 28, ds.contour[3] ? ds.contour[3].y : 28);
      const haut2 = [], jd = [], jg = [];
      // ⚠ 1,5 cm sous la ceinture : le haut du dos est creusé, une ligne horizontale n'y coupe que la ceinture
      /* ⚠ Sous les hanches, la largeur des pièces compte l'ENFOURCHURE (elle passe entre les
         jambes) : le tube du haut s'y évasait en jupe, puis les jambes repartaient à part — un
         vide se voyait. Le haut garde la largeur des hanches, et descend 1 cm sous la fourche ;
         les jambes partent 3 cm au-dessus : les deux se chevauchent, sans trou. */
      const y0 = Math.max(boite(dv.contour).y, boite(ds.contour).y) + 1.5;
      let cHanches = 0;
      for (let y = y0; y <= fourche - 8; y += 1) cHanches = Math.max(cHanches, 2 * (largeurPiece(dv, y) + largeurPiece(ds, y)));
      // le plaquage (2026-10-17) : chaque anneau dit sa hauteur dans le patron et les bords du devant et du dos
      const dvP = dvj || dv, bords = (a, y) => { const bf = bornesX(dvP, y), bb = bornesX(ds, y); a.yp = R(y); a.wf = bf; a.wb = bb; return a; };
      for (let y = y0; y <= yMax - 0.5; y += 1) {
        const h = haut(y), larg = largeurPiece(dv, y) + largeurPiece(ds, y);
        if (y < fourche + 1) haut2.push(bords(anneau(Math.min(2 * larg, cHanches || 2 * larg), h, corps.rapport(Math.max(h, corps.yE))), y));
        if (y >= fourche - 3) [jd, jg].forEach((t, i) => {
          const cx = (i ? 1 : -1) * _num(mes.hanches, 100) / (2 * Math.PI) * (0.42 + 0.14 * Math.max(0, h) / corps.yE);
          // au-dessus de la fourche, la jambe est CACHÉE dans le haut : ni jugée (elle n'est pas un tour du corps), ni gonflée au corps
          if (y < fourche) { const el = _ellipse(larg, 0.95); t.push(bords({ c: { x: R(cx), y: R(h), z: 0 }, rx: el.rx, rz: el.rz, e: null, etat: 'libre' }, y)); }
          else t.push(bords(anneau(larg, h, 0.95, cx), y));
        });
      }
      vetement.push({ nom: 'pantalon (haut)', anneaux: haut2 }, { nom: 'jambe droite', anneaux: jd }, { nom: 'jambe gauche', anneaux: jg });
      fourche3d = R(fourche);
    } else {
      const an = [];
      // pas de 1 cm (le plaquage a besoin de détail) ; la jupe commence sous sa ceinture creusée
      for (let y = fam === 'jupe' ? Math.max(boite(dv.contour).y, boite(ds.contour).y) + 1.5 : yMin + 0.2; y <= yMax - 0.1; y += 1) {
        const h = haut(y), c = 2 * (largeurPiece(dv, y) + largeurPiece(ds, y));
        // sous le bassin, la section passe EN DOUCEUR à une jupe plus ronde (une marche se voyait aux hanches)
        const a = anneau(c, h, h >= corps.yE ? corps.rapport(h) : corps.rapport(corps.yE) + (0.78 - corps.rapport(corps.yE)) * Math.min(1, (corps.yE - h) / 20));
        const bf = bornesX(dv, y), bb = bornesX(ds, y);
        a.yp = R(y); a.sf = bf ? bf.x1 : 0; a.sb = bb ? bb.x1 : 0;
        an.push(a);
      }
      vetement.push({ nom: 'corps du vêtement', anneaux: an });
    }
    // manches : le long du bras, depuis le dessous de bras
    if (mc) {
      const bmc = boite(mc.contour), ch = Math.max(0, _num(mc.contour[0] && mc.contour[0].y, 10));
      const a = 20 * Math.PI / 180;
      [-1, 1].forEach((sg) => {
        const ox = sg * (corps.bras.carrure / 2 + 1), an = [];
        for (let y = ch; y <= bmc.y + bmc.h - 0.5; y += 2) {
          const d = y - ch + 3, c = largeurPiece(mc, y), tbr = corps.bras.tb;
          const tCorps = tbr * (d / corps.bras.lb < 0.45 ? 1 - d / corps.bras.lb * 0.35 : 0.84 - (d / corps.bras.lb - 0.45) * 0.55);
          const ec = c - tCorps, el0 = _ellipse(c, 0.92), b = _ellipse(tCorps, 0.92);
          const el = el0.rx < b.rx + 0.3 ? { rx: R(b.rx + 0.3), rz: R(b.rz + 0.3) } : el0;
          const bm = bornesX(mc, y);
          an.push({ c: { x: R(ox + sg * Math.sin(a) * d), y: R(corps.yEp - 4 - Math.cos(a) * d), z: 0 }, rx: el.rx, rz: el.rz, e: R(ec), etat: _etat(ec),
            yp: R(y), s0: bm ? bm.x0 : 0, s1: bm ? bm.x1 : 0 });
        }
        vetement.push({ nom: sg < 0 ? 'manche droite' : 'manche gauche', anneaux: an });
      });
    }
    // les ZONES : poitrine, taille, hanches, bras (et cuisse)
    const zone = (nom, h, mesure) => {
      if (fam === 'bas' || fam === 'jupe' ? h > corps.yT + 0.5 : false) return;
      const t = vetement[0].anneaux.reduce((b, x) => (Math.abs(x.c.y - h) < Math.abs(b.c.y - h) ? x : b), vetement[0].anneaux[0]);
      if (!t || Math.abs(t.c.y - h) > 2.5 || t.e == null) return;
      if (Math.abs(t.c.y - h) > 2.5) return;
      zones.push({ zone: nom, mesure: R(_num(mes[mesure], 0)), vetement: R(_num(mes[mesure], 0) + t.e), ecart: t.e, etat: t.etat });
    };
    zone('Poitrine', corps.yPoit, 'poitrine'); zone('Taille', corps.yT, 'taille'); zone('Hanches', corps.yH, 'hanches');
    if (mc && vetement[1] && vetement[1].anneaux[1]) { const b = vetement[1].anneaux[1]; zones.push({ zone: 'Bras', mesure: R(_num(mes.tourBras, 0)), vetement: R(_num(mes.tourBras, 0) + b.e), ecart: b.e, etat: b.etat }); }
    // le plus serré du vêtement, pour le conseil
    const tous = vetement.reduce((t, v) => t.concat(v.anneaux.filter((x) => x.e != null).map((x) => ({ ...x, piece: v.nom }))), []);
    const pire = tous.reduce((b, x) => (!b || x.e < b.e ? x : b), null);
    return { ok: true, taille: tl, stature: R(corps.H), genre, mesuresCorps: ['poitrine', 'taille', 'hanches', 'carrure', 'cou', 'tourBras'].reduce((o, k) => { o[k] = R(_m(mes, k)); return o; }, {}), corps: corps.tubes, vetement, zones, nonPosees, base: m.base,
      // le plaquage : les pièces de la taille (contours, pli) — la fenêtre en fait les textures
      pieces: [dvj || dv, ds, mc].filter(Boolean).map((p) => ({ id: p.id, nom: p.nom, aupli: !!p.aupli, pli: p.pli || null, contour: p.contour })),
      plaquage: 'oui', ...(fourche3d != null ? { fourche: fourche3d } : {}),
      pire: pire ? { hauteur: pire.c.y, ecart: pire.e, etat: pire.etat, piece: pire.piece } : null };
  };

  /* ── LOT 5 : L'ÉDITEUR DE MOTIF ET LES SORTIES TEXTILES (2026-10-17) ──────
     Un modèle porte UN motif (`motif`) :
       · mode « place » : une ZONE D'IMPRESSION posée sur une pièce (devant,
         dos, manche), en cm dans le repère de la pièce ; les calques s'y
         placent en cm depuis le coin haut-gauche de la zone ;
       · mode « raccord » : la zone est le MODULE d'un tissu au mètre, répété
         droit, en demi-goutte (décalé d'une demi-hauteur une colonne sur deux)
         ou en demi-brique (d'une demi-largeur un rang sur deux).
     Les calques : image (fichier dans R2, à pleine résolution, `px` = ses
     pixels), texte (taille en cm, couleur), forme (rectangle, ellipse).
     ⚠ LES CONTRÔLES AVANT IMPRESSION disent la vérité du procédé choisi : la
     résolution réelle de chaque image à sa taille posée, ce qui déborde de la
     zone, les traits trop fins pour le DTF, le nombre d'écrans d'une
     sérigraphie, ce qu'un procédé NE SAIT PAS faire (une photo en vinyle, une
     broderie sans numérisage). */
  const PROCEDES = [
    { cle: 'dtf', nom: 'DTF (film transfert)' }, { cle: 'dtg', nom: 'DTG (direct sur vêtement)' },
    { cle: 'sublimation', nom: 'Sublimation (polyester)' }, { cle: 'serigraphie', nom: 'Sérigraphie' },
    { cle: 'vinyle', nom: 'Vinyle / flex (découpe)' }, { cle: 'broderie', nom: 'Broderie' },
  ];
  const RACCORDS = ['droit', 'demigoutte', 'demibrique'];
  // Lot 5b : modes de fusion (ceux de Photoshop qu'un SVG imprimé rend à l'identique) et formes.
  const FUSIONS = ['normal', 'multiply', 'overlay', 'screen', 'darken', 'lighten'];
  const FORMES = ['rect', 'ellipse', 'arrondi', 'ligne', 'etoile'];
  /* Le style CSS d'un calque (fusion, réglages d'image) : le MÊME pour l'écran et pour le fichier. */
  const styleCalque = (c) => {
    const f = c.filtres, st = [];
    if (f) st.push('filter:brightness(' + f.lum / 100 + ') contrast(' + f.con / 100 + ') saturate(' + f.sat / 100 + ')' + (f.teinte ? ' hue-rotate(' + f.teinte + 'deg)' : '') + (f.gris ? ' grayscale(1)' : ''));
    if (c.fusion && c.fusion !== 'normal') st.push('mix-blend-mode:' + c.fusion);
    return st.join(';');
  };
  /* Les sommets d'une étoile à n branches, inscrite dans l'ellipse l × h (centre 0). */
  const sommetsEtoile = (n, l, h) => {
    const p = [];
    for (let i = 0; i < n * 2; i++) {
      const a = -Math.PI / 2 + i * Math.PI / n, r = i % 2 ? 0.45 : 1;
      p.push(_f(Math.cos(a) * l / 2 * r) + ',' + _f(Math.sin(a) * h / 2 * r));
    }
    return p.join(' ');
  };
  const _couleur = (c, d) => (/^#[0-9a-fA-F]{6}$/.test(String(c || '')) ? String(c).toUpperCase() : d);
  const _url = (u) => { const s = String(u || ''); return /^https:\/\/[^\s"'<>]+$/.test(s) ? s.slice(0, 600) : ''; };
  const nettoyerMotif = (mo, pieces) => {
    if (!mo || typeof mo !== 'object') return null;
    const ids = (pieces || []).map((p) => p.id);
    const z = mo.zone || {};
    const out = {
      mode: mo.mode === 'raccord' ? 'raccord' : 'place',
      piece: ids.indexOf(mo.piece) >= 0 ? mo.piece : (ids[0] || 'devant'),
      zone: { x: _borne(z.x, -200, 400, 5), y: _borne(z.y, -200, 400, 10), l: _borne(z.l, 2, 300, 30), h: _borne(z.h, 2, 300, 35) },
      raccord: RACCORDS.indexOf(mo.raccord) >= 0 ? mo.raccord : 'droit',
      procede: PROCEDES.some((p) => p.cle === mo.procede) ? mo.procede : 'dtf',
      ppp: mo.ppp === 600 ? 600 : 300,
      souscouche: ['auto', 'pleine', 'aucune'].indexOf(mo.souscouche) >= 0 ? mo.souscouche : 'auto',
      fond: mo.fond === 'blanc' ? 'blanc' : 'transparent',
      calques: [],
    };
    const vus = new Set();
    (Array.isArray(mo.calques) ? mo.calques : []).slice(0, 40).forEach((c, k) => {
      if (!c || typeof c !== 'object' || ['image', 'texte', 'forme'].indexOf(c.type) < 0) return;
      let id = String(c.id || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 20) || ('c' + (k + 1));
      while (vus.has(id)) id += '_';
      vus.add(id);
      const b = { id, type: c.type, nom: _txt(c.nom, 40), x: _borne(c.x, -300, 600, 0), y: _borne(c.y, -300, 600, 0),
        l: _borne(c.l, 0.2, 400, 10), h: _borne(c.h, 0.2, 400, 10), rot: _borne(c.rot, -360, 360, 0),
        opacite: _borne(c.opacite, 0, 1, 1), miroir: !!c.miroir, visible: c.visible !== false,
        // lot 5b (2026-10-17, « le maximum de fonctions, au même principe que Photoshop ») :
        retourneV: !!c.retourneV, verrou: !!c.verrou,
        fusion: FUSIONS.indexOf(c.fusion) >= 0 ? c.fusion : 'normal' };
      const fi = c.filtres || {};
      const filtres = { lum: _borne(fi.lum, 0, 200, 100), con: _borne(fi.con, 0, 200, 100), sat: _borne(fi.sat, 0, 300, 100),
        teinte: _borne(fi.teinte, -180, 180, 0), gris: !!fi.gris };
      if (filtres.lum !== 100 || filtres.con !== 100 || filtres.sat !== 100 || filtres.teinte !== 0 || filtres.gris) b.filtres = filtres;
      if (c.type === 'image') {
        b.url = _url(c.url); if (!b.url) return;
        b.px = { l: Math.max(1, Math.min(30000, parseInt(c.px && c.px.l, 10) || 1)), h: Math.max(1, Math.min(30000, parseInt(c.px && c.px.h, 10) || 1)) };
      }
      if (c.type === 'texte') {
        b.texte = String(c.texte == null ? '' : c.texte).slice(0, 200) || 'Texte';
        b.police = ['Arial', 'Georgia', 'Courier New', 'Trebuchet MS', 'Impact'].indexOf(c.police) >= 0 ? c.police : 'Arial';
        b.couleur = _couleur(c.couleur, '#1C1B18'); b.gras = !!c.gras;
        b.ajustement = c.ajustement === 'espacer' ? 'espacer' : 'etirer';
        b.contourEp = _borne(c.contourEp, 0, 2, 0); b.contourCouleur = _couleur(c.contourCouleur, '#FFFFFF');
      }
      if (c.type === 'forme') {
        b.forme = FORMES.indexOf(c.forme) >= 0 ? c.forme : 'rect';
        b.couleur = _couleur(c.couleur, '#B4583C'); b.contour = _borne(c.contour, 0, 5, 0);
        b.plein = c.forme === 'ligne' ? false : c.plein !== false;
        if (b.forme === 'arrondi') b.rayon = _borne(c.rayon, 0, 100, 1);
        if (b.forme === 'etoile') b.branches = Math.max(3, Math.min(12, parseInt(c.branches, 10) || 5));
        if (b.forme === 'ligne' && !b.contour) b.contour = 0.1;
      }
      out.calques.push(b);
    });
    return out;
  };

  /* La boîte d'un calque tourné, dans le repère de la zone. */
  const _boiteCalque = (c) => {
    const a = (c.rot || 0) * Math.PI / 180, cx = c.x + c.l / 2, cy = c.y + c.h / 2;
    const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => {
      const dx = sx * c.l / 2, dy = sy * c.h / 2;
      return { x: cx + dx * Math.cos(a) - dy * Math.sin(a), y: cy + dx * Math.sin(a) + dy * Math.cos(a) };
    });
    return { x0: Math.min(...pts.map((p) => p.x)), y0: Math.min(...pts.map((p) => p.y)), x1: Math.max(...pts.map((p) => p.x)), y1: Math.max(...pts.map((p) => p.y)) };
  };

  /* LES CONTRÔLES AVANT IMPRESSION. Chacun : { niveau: 'bon' | 'att' | 'err', cle, v, texte, calque? }.
     ⚠ La fenêtre compose la phrase dans SA langue à partir de `cle` et des
     valeurs `v` ; `texte` (français) ne sert qu'aux journaux et au banc. */
  const controlerMotif = (mo) => {
    const r = [], z = mo.zone, pr = mo.procede, vis = mo.calques.filter((c) => c.visible);
    if (!vis.length) { r.push({ niveau: 'att', cle: 'vide', v: {}, texte: 'Le motif est vide : ajoutez une image, un texte ou une forme.' }); return r; }
    // résolution réelle de chaque image, à sa taille posée
    vis.filter((c) => c.type === 'image').forEach((c) => {
      const ppp = Math.min(c.px.l / (c.l / 2.54), c.px.h / (c.h / 2.54));
      const cible = pr === 'broderie' || pr === 'vinyle' ? 0 : mo.ppp;
      const v = { nom: c.nom || 'image', ppp: Math.round(ppp), cible };
      if (cible && ppp < cible * 0.66) r.push({ niveau: 'err', cle: 'resolution', calque: c.id, v, texte: '« ' + (c.nom || 'image') + ' » : ' + Math.round(ppp) + ' ppp à cette taille — il en faut ' + cible + ' : l’impression sera floue. Réduisez-la ou fournissez un fichier plus grand.' });
      else if (cible && ppp < cible) r.push({ niveau: 'att', cle: 'resolution', calque: c.id, v, texte: '« ' + (c.nom || 'image') + ' » : ' + Math.round(ppp) + ' ppp à cette taille (' + cible + ' visés) — acceptable, un peu doux de près.' });
    });
    if (vis.some((c) => c.type === 'image') && !r.some((x) => x.cle === 'resolution') && pr !== 'broderie' && pr !== 'vinyle') r.push({ niveau: 'bon', cle: 'resolution', v: { cible: mo.ppp }, texte: 'Résolution suffisante partout (≥ ' + mo.ppp + ' ppp).' });
    // dans la zone
    const dehors = vis.filter((c) => { const b = _boiteCalque(c); return b.x0 < -0.05 || b.y0 < -0.05 || b.x1 > z.l + 0.05 || b.y1 > z.h + 0.05; });
    if (dehors.length) r.push({ niveau: mo.mode === 'raccord' ? 'att' : 'err', cle: 'zone', v: { noms: dehors.map((c) => (c.type === 'texte' ? c.texte.slice(0, 30) : (c.nom || c.type))) }, texte: dehors.map((c) => '« ' + (c.nom || c.type) + ' »').join(', ') + (mo.mode === 'raccord'
      ? ' dépasse le module : la partie qui déborde sera coupée au raccord.' : ' sort de la zone d’impression : ce qui dépasse ne sera pas imprimé.') });
    else r.push({ niveau: 'bon', cle: 'zone', v: {}, texte: 'Tout le design est dans la zone d’impression.' });
    // traits et textes trop fins
    const minTrait = pr === 'dtf' || pr === 'dtg' ? 0.05 : pr === 'vinyle' ? 0.1 : pr === 'serigraphie' ? 0.03 : 0;
    vis.filter((c) => (c.type === 'forme' && c.contour > 0 && !c.plein && c.contour < minTrait) || (c.type === 'texte' && c.contourEp > 0 && c.contourEp < minTrait)).forEach((c) => r.push({ niveau: 'err', cle: 'trait', calque: c.id, v: { nom: c.type === 'texte' ? c.texte.slice(0, 30) : (c.nom || 'forme'), mm: R((c.type === 'texte' ? c.contourEp : c.contour) * 10), min: R(minTrait * 10) },
      texte: '« ' + (c.nom || 'forme') + ' » : trait de ' + _f(c.contour * 10).replace('.', ',') + ' mm, trop fin pour ce procédé (min. ' + _f(minTrait * 10).replace('.', ',') + ' mm).' }));
    vis.filter((c) => c.type === 'texte' && c.h < (pr === 'vinyle' ? 1 : 0.4)).forEach((c) => r.push({ niveau: 'err', cle: 'texte', calque: c.id, v: { texte: c.texte.slice(0, 30), mm: R(c.h * 10), min: pr === 'vinyle' ? 10 : 4 },
      texte: '« ' + c.texte.slice(0, 30) + ' » : lettres de ' + _f(c.h * 10).replace('.', ',') + ' mm, trop petites pour ce procédé (min. ' + (pr === 'vinyle' ? 10 : 4) + ' mm).' }));
    // ce que chaque procédé sait faire
    const encres = Array.from(new Set(vis.filter((c) => c.type !== 'image').map((c) => c.couleur)));
    const images = vis.filter((c) => c.type === 'image');
    if (pr === 'serigraphie') {
      r.push({ niveau: 'bon', cle: 'encres', v: { n: encres.length }, texte: encres.length + ' encre' + (encres.length > 1 ? 's' : '') + ' : ' + encres.length + ' écran' + (encres.length > 1 ? 's' : '') + ', une séparation par encre avec repères de calage.' });
      if (images.length) r.push({ niveau: 'err', cle: 'image_serigraphie', v: {}, texte: 'Les images en couleurs continues ne se séparent pas en aplats : vectorisez-les, ou passez en DTF / DTG.' });
    }
    if (pr === 'vinyle' && images.length) r.push({ niveau: 'err', cle: 'image_vinyle', v: {}, texte: 'Le vinyle se DÉCOUPE : une image ne se découpe pas. Gardez des textes et des formes, ou passez en DTF.' });
    if (pr === 'broderie') r.push({ niveau: 'err', cle: 'broderie', v: {}, texte: 'Fichier de broderie (DST, PES) non produit : la broderie demande un numérisage point par point, à faire chez le brodeur à partir du PDF.' });
    if (pr === 'sublimation') r.push({ niveau: 'bon', cle: 'miroir', v: {}, texte: 'Sublimation : le fichier sort en MIROIR, pour un tissu clair à fort taux de polyester.' });
    if ((pr === 'dtf' || pr === 'dtg') && mo.souscouche !== 'aucune') r.push({ niveau: 'bon', cle: 'souscouche', v: { pleine: mo.souscouche === 'pleine' }, texte: 'Sous-couche blanche : ' + (mo.souscouche === 'pleine' ? 'pleine' : 'automatique (sous ce qui est imprimé)') + ' — à régler dans le logiciel de l’imprimante.' });
    return r;
  };

  /* Le motif dessiné en SVG, à l'échelle de la zone (mm). Les images y sont par
     leur URL : la fenêtre les remplace par leur donnée avant de rastériser.
     `encre` : ne garder que les calques de cette couleur, en noir (séparation). */
  const svgMotif = (mo, o) => {
    const opt = o || {}, z = mo.zone, W = z.l * 10, H = z.h * 10;
    const miroir = mo.procede === 'sublimation' && opt.sortie;
    let s = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' + _f(W) + 'mm" height="' + _f(H) + 'mm" viewBox="0 0 ' + _f(W) + ' ' + _f(H) + '">';
    if (mo.fond === 'blanc' && !opt.encre) s += '<rect width="' + _f(W) + '" height="' + _f(H) + '" fill="#FFFFFF"/>';
    s += '<g' + (miroir ? ' transform="translate(' + _f(W) + ' 0) scale(-1 1)"' : '') + '>';
    mo.calques.filter((c) => c.visible).forEach((c) => {
      if (opt.encre && (c.type === 'image' || c.couleur !== opt.encre)) return;
      const x = c.x * 10, y = c.y * 10, l = c.l * 10, h = c.h * 10, cx = x + l / 2, cy = y + h / 2;
      const tr = 'translate(' + _f(cx) + ' ' + _f(cy) + ') rotate(' + _f(c.rot || 0) + ')' + (c.miroir || c.retourneV ? ' scale(' + (c.miroir ? -1 : 1) + ' ' + (c.retourneV ? -1 : 1) + ')' : '');
      const coul = opt.encre ? '#000000' : c.couleur;
      const st = opt.encre ? '' : styleCalque(c);
      s += '<g transform="' + tr + '" opacity="' + _f(opt.encre ? 1 : c.opacite) + '"' + (st ? ' style="' + st + '"' : '') + '>';
      if (c.type === 'image') s += '<image href="' + _escX(c.url) + '" xlink:href="' + _escX(c.url) + '" x="' + _f(-l / 2) + '" y="' + _f(-h / 2) + '" width="' + _f(l) + '" height="' + _f(h) + '" preserveAspectRatio="none"/>';
      if (c.type === 'forme') {
        const st = c.plein ? 'fill="' + coul + '"' : 'fill="none" stroke="' + coul + '" stroke-width="' + _f(Math.max(0.1, c.contour * 10)) + '"';
        s += c.forme === 'ellipse' ? '<ellipse cx="0" cy="0" rx="' + _f(l / 2) + '" ry="' + _f(h / 2) + '" ' + st + '/>'
          : c.forme === 'ligne' ? '<line x1="' + _f(-l / 2) + '" y1="0" x2="' + _f(l / 2) + '" y2="0" stroke="' + coul + '" stroke-width="' + _f(Math.max(0.1, c.contour * 10)) + '" stroke-linecap="round"/>'
          : c.forme === 'etoile' ? '<polygon points="' + sommetsEtoile(c.branches || 5, l, h) + '" ' + st + '/>'
          : '<rect x="' + _f(-l / 2) + '" y="' + _f(-h / 2) + '" width="' + _f(l) + '" height="' + _f(h) + '"' + (c.forme === 'arrondi' ? ' rx="' + _f(Math.min(l, h) / 2 * Math.min(1, (c.rayon || 0) * 10 / (Math.min(l, h) / 2 || 1))) + '"' : '') + ' ' + st + '/>';
      }
      if (c.type === 'texte') {
        // la hauteur du calque est celle des capitales ; le texte est étiré à la largeur du calque
        // « étirer » : les lettres prennent la largeur ; « espacer » : elles gardent leur dessin, l'espace s'ouvre
        s += '<text x="0" y="' + _f(h * 0.36) + '" font-family="' + _escX(c.police) + '" font-size="' + _f(h * 1.0) + '" font-weight="' + (c.gras ? 700 : 400)
          + '" fill="' + coul + '"' + (c.contourEp && !opt.encre ? ' stroke="' + c.contourCouleur + '" stroke-width="' + _f(c.contourEp * 10) + '" paint-order="stroke" stroke-linejoin="round"' : '')
          + ' text-anchor="middle" textLength="' + _f(l) + '" lengthAdjust="' + (c.ajustement === 'espacer' ? 'spacing' : 'spacingAndGlyphs') + '">' + _escX(c.texte) + '</text>';
      }
      s += '</g>';
    });
    return s + '</g></svg>';
  };

  /* Les SORTIES. `format` : 'png' (DTF, DTG, sublimation — la fenêtre rastérise
     le SVG à la résolution voulue), 'pdf' (le motif à l'échelle), 'separations'
     (sérigraphie : une page par encre, repères de calage), 'svg' (découpe vinyle,
     fichier ouvert). Rien n'est écrit. */
  const motifExporterCoeur = (s) => {
    const sa = s || {};
    const m = getModele(sa.id);
    if (!m) return { ok: false, motif: 'introuvable' };
    const mo = nettoyerMotif(m.motif, m.pieces);
    if (!mo || !mo.calques.length) return { ok: false, motif: 'motif_vide' };
    const format = ['png', 'pdf', 'separations', 'svg'].indexOf(sa.format) >= 0 ? sa.format : 'png';
    const base = String((m.ref || m.nom) + '-v' + (m.version || 1) + '-motif-' + mo.procede).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9._-]+/g, '-');
    const z = mo.zone, W = z.l * 10, H = z.h * 10;
    if (format === 'png') {
      return { ok: true, format, type: 'raster', nom: base + '-' + mo.ppp + 'ppp.png', svg: svgMotif(mo, { sortie: true }),
        pixels: { l: Math.round(z.l / 2.54 * mo.ppp), h: Math.round(z.h / 2.54 * mo.ppp) }, ppp: mo.ppp, fond: mo.fond, controles: controlerMotif(mo) };
    }
    if (format === 'svg') return { ok: true, format, type: 'texte', nom: base + '.svg', contenu: '<?xml version="1.0" encoding="UTF-8"?>\n' + svgMotif(mo, { sortie: true }), controles: controlerMotif(mo) };
    const repere = (x, y) => '<g stroke="#000" stroke-width="0.25" fill="none"><circle cx="' + _f(x) + '" cy="' + _f(y) + '" r="3"/><path d="M' + _f(x - 6) + ' ' + _f(y) + ' L' + _f(x + 6) + ' ' + _f(y) + ' M' + _f(x) + ' ' + _f(y - 6) + ' L' + _f(x) + ' ' + _f(y + 6) + '"/></g>';
    const M2 = 15, PW = W + 2 * M2, PH = H + 2 * M2 + 8;
    const page = (svg, titre) => _page(PW, PH, '<svg width="' + _f(PW) + 'mm" height="' + _f(PH) + 'mm" viewBox="0 0 ' + _f(PW) + ' ' + _f(PH) + '">'
      + '<text x="' + M2 + '" y="7" font-size="3.6" font-family="Arial">' + _escX(titre) + '</text>'
      + repere(M2 / 2, M2 / 2 + 8) + repere(PW - M2 / 2, M2 / 2 + 8) + repere(M2 / 2, PH - M2 / 2) + repere(PW - M2 / 2, PH - M2 / 2)
      + '<svg x="' + M2 + '" y="' + (M2 + 8) + '" width="' + _f(W) + '" height="' + _f(H) + '" viewBox="0 0 ' + _f(W) + ' ' + _f(H) + '">' + svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') + '</svg></svg>');
    if (format === 'pdf') {
      return { ok: true, format, type: 'pdf', nom: base + '.pdf', page: { l: PW, h: PH }, pages: 1, controles: controlerMotif(mo),
        contenu: _html(m.nom, PW, PH, [page(svgMotif(mo, { sortie: true }), (m.ref ? m.ref + ' · ' : '') + m.nom + ' · motif ' + _f(z.l).replace('.', ',') + ' × ' + _f(z.h).replace('.', ',') + ' cm · échelle 1')]) };
    }
    const encres = Array.from(new Set(mo.calques.filter((c) => c.visible && c.type !== 'image').map((c) => c.couleur)));
    if (!encres.length) return { ok: false, motif: 'aucune_encre' };
    const pages = encres.map((e, i) => page(svgMotif(mo, { encre: e, sortie: true }), (m.ref || m.nom) + ' · écran ' + (i + 1) + ' / ' + encres.length + ' · encre ' + e + ' · film positif, repères de calage aux quatre coins'));
    return { ok: true, format, type: 'pdf', nom: base + '-separations.pdf', page: { l: PW, h: PH }, pages: pages.length, encres, controles: controlerMotif(mo), contenu: _html(m.nom, PW, PH, pages) };
  };

  /* Les CONTRÔLES seuls, pour la fenêtre qui retouche le motif SANS l'avoir
     enregistré (le motif voyage dans la saisie). */
  const motifControlerCoeur = (s) => {
    const sa = s || {};
    const m = getModele(sa.id);
    const mo = nettoyerMotif(sa.motif, (m && m.pieces) || []);
    if (!mo) return { ok: false, motif: 'motif_vide' };
    return { ok: true, controles: controlerMotif(mo), motif: mo };
  };

  /* RETIRER LE FOND d'une image de motif, À PLEINE RÉSOLUTION (lot 5b). Le
     détourage de la fiche produit ramène l'image à 1000 px — bien assez pour
     une vignette, pas pour imprimer. Ici : le fond UNI se remplit depuis les
     bords (tolérance de couleur), le bord est adouci d'un pixel ; le résultat,
     un PNG transparent, part dans R2. Refus si presque rien n'est retiré :
     ce n'était pas un fond uni. */
  const motifDetourerCoeur = async (url, tolerance) => {
    if (!_droit('edit')) return { ok: false, motif: 'droit' };
    if (typeof TursoDB === 'undefined' || !TursoDB.uploadObjectBrut) return { ok: false, motif: 'indisponible' };
    let d = String(url || '');
    try { if (/^https:/.test(d) && TursoDB.fetchObjectDataUrl) d = await TursoDB.fetchObjectDataUrl(d); } catch (e) { return { ok: false, motif: 'photo_illisible' }; }
    if (!/^data:image\//.test(d)) return { ok: false, motif: 'image_format' };
    const rr = await PAGE.motifDetourer(d, tolerance);   // la boucle de pixels, dans la page d'images
    if (!rr || rr.illisible) return { ok: false, motif: 'photo_illisible' };
    if (rr.nonUni) return { ok: false, motif: 'fond_non_uni' };
    const w = rr.w, h = rr.h, N = w * h, retires = rr.retires;
    try { return { ok: true, url: await TursoDB.uploadObjectBrut(rr.png, 'divers'), px: { l: w, h }, part: R(retires / N) }; }
    catch (e) { return { ok: false, motif: 'televersement', detail: String((e && e.message) || e) }; }
  };

  /* ── LOT 6 : LE DESIGN EN 3D — DÉCOUPES ET ÉLÉMENTS (2026-10-17) ─────────────
     Sa demande : « la possibilité de designer le vêtement, exemple faire des TROUS
     dans le vêtement ou insérer des éléments comme BIJOU ». Les deux se rangent
     dans le REPÈRE DES PIÈCES (cm du patron, la pièce dépliée au pli) :
       · une DÉCOUPE est un trou dans la pièce — elle se voit en 3D ET se trace
         dans le patron imprimé (sinon on ne saurait pas la couper) ;
       · un ÉLÉMENT (perle, bouton, strass, anneau, œillet, clou) est posé sur la
         pièce, d'une matière (or, argent, nacre, noir, cristal) et d'une taille. */
  const DECOUPES = ['rond', 'ovale', 'goutte', 'rect'];
  const ELEMENTS = ['perle', 'bouton', 'strass', 'anneau', 'oeillet', 'clou'];
  const MATIERES = ['or', 'argent', 'nacre', 'noir', 'cristal'];
  const nettoyerDesign3d = (d, pieces) => {
    const ids = (pieces || []).map((p) => p.id);
    const src = d && typeof d === 'object' ? d : {};
    const pos = (x) => ids.indexOf(x && x.piece) >= 0 && isFinite(_num(x.x, NaN)) && isFinite(_num(x.y, NaN));
    return {
      decoupes: (Array.isArray(src.decoupes) ? src.decoupes : []).filter(pos).slice(0, 60).map((x) => ({ piece: x.piece,
        forme: DECOUPES.indexOf(x.forme) >= 0 ? x.forme : 'rond', x: _borne(x.x, -200, 200, 0), y: _borne(x.y, -50, 250, 0),
        l: _borne(x.l, 0.3, 60, 3), h: _borne(x.h, 0.3, 60, 3) })),
      elements: (Array.isArray(src.elements) ? src.elements : []).filter(pos).slice(0, 300).map((x) => ({ piece: x.piece,
        type: ELEMENTS.indexOf(x.type) >= 0 ? x.type : 'perle', matiere: MATIERES.indexOf(x.matiere) >= 0 ? x.matiere : 'or',
        x: _borne(x.x, -200, 200, 0), y: _borne(x.y, -50, 250, 0), taille: _borne(x.taille, 0.2, 5, 0.8) })),
    };
  };
  /* Le contour d'une découpe, en points (cm de la pièce). */
  const contourDecoupe = (d) => {
    const pts = [], n = 32;
    for (let i = 0; i < n; i++) {
      const t = 2 * Math.PI * i / n;
      if (d.forme === 'rect') { const k = [[-1, -1], [1, -1], [1, 1], [-1, 1]][Math.floor(i / 8)], f = (i % 8) / 8, k2 = [[-1, -1], [1, -1], [1, 1], [-1, 1]][(Math.floor(i / 8) + 1) % 4];
        pts.push({ x: d.x + (k[0] + (k2[0] - k[0]) * f) * d.l / 2, y: d.y + (k[1] + (k2[1] - k[1]) * f) * d.h / 2 }); continue; }
      // la goutte : un cercle dont le haut s'effile en pointe
      const r = d.forme === 'goutte' ? 1 - 0.55 * Math.pow(Math.max(0, -Math.sin(t)), 3) : 1;
      pts.push({ x: d.x + Math.cos(t) * d.l / 2 * r, y: d.y + Math.sin(t) * d.h / 2 * (d.forme === 'goutte' && Math.sin(t) < 0 ? 1.25 : 1) });
    }
    return pts;
  };

  /* ── LOT 7 : LE PATRON DEPUIS UNE PHOTO (2026-10-17) ───────────────────────
     Sa demande : « regénérer un patron à partir d'une photo de vêtement sous
     mannequin fantôme, et ensuite utiliser le moteur 3D pour en générer un
     modèle 3D ». Ce que l'on sait faire HONNÊTEMENT d'une photo de face :
       · la SILHOUETTE (le fond uni retiré, comme motifDetourerCoeur) et, rang
         par rang, la largeur du vêtement ;
       · le TYPE et les OPTIONS (encolure, manche, forme), lus par l'IA de
         vision (Groq, le même modèle que la lecture des factures) ;
       · les AISANCES et la LONGUEUR, déduites des largeurs : l'échelle se prend
         à la poitrine (ou à la taille pour le bas) en SUPPOSANT l'aisance
         standard à cet endroit — une photo ne donne pas les centimètres.
     ⚠ C'est donc un patron de MÊME ALLURE, pas le patron du fournisseur : la
     fenêtre superpose le tracé à la photo pour qu'on l'ajuste à l'œil.
     La photo DÉTOURÉE est gardée (R2, « divers ») avec son repère (centre,
     haut, px par cm) : l'aperçu 3D la plaque sur le devant (et le dos). */
  const TYPES_PHOTO = { robe: 'robe', haut: 'chemisier', chemisier: 'chemisier', 't-shirt': 'tshirt', tshirt: 'tshirt', chemise: 'chemise', debardeur: 'debardeur',
    sweat: 'sweat', jupe: 'jupe', pantalon: 'pantalon', jean: 'jean', short: 'short', legging: 'legging' };
  const AIS_PHOTO = { robe: 6, chemisier: 10, tshirt: 8, chemise: 12, debardeur: 4, sweat: 16 };

  /* La silhouette : fond retiré par remplissage depuis les bords ; pour chaque
     rang, la COURSE qui passe par l'axe du vêtement (les manches détachées et
     l'ombre restent dehors). Sous la fourche ou dans l'encolure, l'axe tombe
     dans le vide : le rang est « ouvert » et prend les deux courses voisines. */
  const silhouette = (px, w, h, tolerance) => {
    const N = w * h, bord = [];
    for (let x = 0; x < w; x++) bord.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y++) bord.push(y * w, y * w + w - 1);
    const med = (k) => bord.map((i) => px[i * 4 + k]).sort((a, b) => a - b)[bord.length >> 1];
    const fr = med(0), fg = med(1), fb = med(2), tol = Math.max(8, Math.min(120, _num(tolerance, 30)));
    const dist = (i) => Math.max(Math.abs(px[i * 4] - fr), Math.abs(px[i * 4 + 1] - fg), Math.abs(px[i * 4 + 2] - fb));
    const fond = new Uint8Array(N), pile = [];
    bord.forEach((i) => { if (!fond[i] && (px[i * 4 + 3] < 20 || dist(i) <= tol)) { fond[i] = 1; pile.push(i); } });
    while (pile.length) {
      const i = pile.pop(), x = i % w;
      const v = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];
      for (let k = 0; k < 4; k++) { const j = v[k]; if (j >= 0 && j < N && !fond[j] && (px[j * 4 + 3] < 20 || dist(j) <= tol)) { fond[j] = 1; pile.push(j); } }
    }
    let n = 0, sx = 0, r = 0, g = 0, b = 0, haut = -1, bas = -1;
    for (let i = 0; i < N; i++) if (!fond[i]) {
      n++; sx += i % w; r += px[i * 4]; g += px[i * 4 + 1]; b += px[i * 4 + 2];
      const y = Math.floor(i / w); if (haut < 0) haut = y; bas = y;
    }
    if (n < N * 0.03 || n > N * 0.97) return null;                 // rien de détaché du fond, ou tout
    const cx = Math.round(sx / n);
    const rangs = [];
    for (let y = 0; y < h; y++) {
      const o = y * w;
      if (!fond[o + cx]) {
        let x0 = cx, x1 = cx; while (x0 > 0 && !fond[o + x0 - 1]) x0--; while (x1 < w - 1 && !fond[o + x1 + 1]) x1++;
        rangs.push({ x0, x1, ouvert: false });
      } else {
        let a = cx, c = cx; while (a > 0 && fond[o + a]) a--; while (c < w - 1 && fond[o + c]) c++;
        if (fond[o + a] && fond[o + c]) { rangs.push(null); continue; }
        let x0 = a, x1 = c; while (x0 > 0 && !fond[o + x0 - 1]) x0--; while (x1 < w - 1 && !fond[o + x1 + 1]) x1++;
        rangs.push({ x0: fond[o + a] ? c : x0, x1: fond[o + c] ? a : x1, ouvert: true });
      }
    }
    const hx = (v) => ('0' + Math.round(v / n).toString(16)).slice(-2);
    return { fond, w, h, cx, haut, bas, rangs, couleur: ('#' + hx(r) + hx(g) + hx(b)).toUpperCase(), part: R(n / N) };
  };

  /* Des largeurs aux options : l'échelle (px par cm), puis la taille, les
     hanches, la longueur et la forme. `mes` = les mesures de la taille
     photographiée. Rien n'est inventé : ce qui ne se voit pas garde sa valeur
     standard, et `notes` dit ce qui a été supposé. */
  const mesurerSilhouette = (sil, base, mes) => {
    const notes = [], H = sil.bas - sil.haut + 1;
    const larg = (y) => { const r = sil.rangs[y]; return r && !r.ouvert ? r.x1 - r.x0 + 1 : 0; };
    const lig = (f) => Math.max(sil.haut, Math.min(sil.bas, Math.round(sil.haut + f * H)));
    const plage = (y0, y1, plusGrand) => {
      let m = null; const a = Math.max(sil.haut, Math.round(y0)), b = Math.min(sil.bas, Math.round(y1));
      for (let y = a; y <= b; y++) { const l = larg(y); if (!l) continue; if (!m || (plusGrand ? l > m.l : l < m.l)) m = { y, l }; }
      return m;
    };
    const ais = { ...AISANCES }, options = {};
    const aisance = (wpx, k, mesure) => R(Math.max(0, Math.min(40, 2 * wpx / k - mesure)));
    let k = 0, yTaille = sil.haut;
    const fam = famille(base);
    if (fam === 'haut') {
      const aisP = AIS_PHOTO[base] || AISANCES.poitrine;
      const poi = plage(lig(0.06), lig(base === 'robe' ? 0.3 : 0.45), true);
      if (!poi) return null;
      k = poi.l / ((_m(mes, 'poitrine') + aisP) / 2);
      ais.poitrine = aisP; notes.push('echelle_poitrine');
      // la taille : le rang le plus étroit, entre la poitrine et un peu sous la taille du corps
      const t = plage(poi.y + 4 * k, Math.min(sil.bas, sil.haut + (_m(mes, 'longDos') + 8) * k), false);
      if (t && t.l < poi.l * 0.97) { yTaille = t.y; ais.taille = aisance(t.l, k, _m(mes, 'taille')); }
      else { yTaille = Math.round(sil.haut + _m(mes, 'longDos') * k); ais.taille = base === 'robe' ? AISANCES.taille : 14; notes.push('taille_supposee'); }
      const hs = plage(yTaille + 12 * k, yTaille + 24 * k, true);
      if (hs && sil.bas > yTaille + 16 * k) ais.hanches = aisance(hs.l, k, _m(mes, 'hanches'));
      else notes.push('hanches_non_vues');
      const L = R((sil.bas - yTaille) / k);
      options.longueur = base === 'robe' ? R(Math.max(20, Math.min(120, L))) : R(Math.max(20, L));
    } else if (base === 'jupe') {
      const t = plage(lig(0.01), lig(0.06), false);
      if (!t) return null;
      k = t.l / ((_m(mes, 'taille') + AISANCES.taille) / 2); notes.push('echelle_taille');
      const hs = plage(sil.haut + 14 * k, sil.haut + 26 * k, true);
      if (hs) ais.hanches = aisance(hs.l, k, _m(mes, 'hanches'));
      options.longueur = R(Math.max(30, Math.min(120, H / k)));
      const ourlet = larg(lig(0.97)) || larg(lig(0.93));
      if (hs && ourlet) options.forme = ourlet > hs.l * 1.15 ? 'evasee' : ourlet < hs.l * 0.92 ? 'crayon' : 'droite';
    } else if (fam === 'bas') {
      const t = plage(lig(0.01), lig(0.05), false);
      if (!t) return null;
      k = t.l / ((_m(mes, 'taille') + AISANCES.taille) / 2); notes.push('echelle_taille');
      // la fourche : le premier rang « ouvert » (l'axe tombe entre les jambes)
      let yF = -1; for (let y = lig(0.15); y <= sil.bas; y++) { const r = sil.rangs[y]; if (r && r.ouvert) { yF = y; break; } }
      const hs = plage(sil.haut + 10 * k, yF > 0 ? yF : sil.haut + 26 * k, true);
      if (hs) ais.hanches = aisance(hs.l, k, _m(mes, 'hanches'));
      if (yF > 0) {
        options.longueur = R(Math.max(40, Math.min(100, (sil.bas - yF) / k)));
        const r1 = sil.rangs[Math.round((yF + sil.bas) / 2)], r2 = sil.rangs[sil.bas - 2];
        const jambe = (r) => (r ? (r.x1 - r.x0) / 2 : 0);
        if (r1 && r2 && jambe(r1)) options.forme = jambe(r2) > jambe(r1) * 1.08 ? 'large' : jambe(r2) < jambe(r1) * 0.85 ? 'fusele' : 'droit';
      } else notes.push('fourche_non_vue');
    } else return null;
    return { k: Math.round(k * 1000) / 1000, yTaille, aisances: ais, options, notes };
  };

  /* L'IA DE VISION : le type et les options. Même service et même modèle que la
     lecture des factures (expenses.js — `qwen/qwen3.8-27b`, le seul prouvé
     multimodal : NE PAS le remplacer par un nom plausible sans la sonde). */
  const _iaVetement = async (dataUrl) => {
    let cle = ''; try { cle = localStorage.getItem('elg_gemini_key') || ''; } catch (e) { cle = ''; }
    if (!cle) return { ok: false, motif: 'cle_absente' };
    const consigne = 'Tu regardes la photo d’un vêtement de femme (souvent sur mannequin fantôme). Réponds UNIQUEMENT par un objet JSON, sans texte autour : '
      + '{"type":"robe|chemisier|t-shirt|chemise|debardeur|sweat|jupe|pantalon|jean|short|legging|autre","encolure":"ronde|v|bateau","manche":"sans|courte|longue","formeJupe":"droite|crayon|evasee","formePantalon":"droit|large|fusele","nom":"nom court en français (3 mots au plus)","couleur":"couleur principale en un mot"}. '
      /* ⚠ (2026-10-18, son chandail importé devenu « Chemisier ») l'ancienne phrase disait « une blouse, une chemise, un
         t-shirt ou un chandail est un haut » : l'IA répondait « haut », traduit en CHEMISIER — patron et 3D faux. On décrit
         chaque type par ce qui se VOIT. */
      + 'Choisis le type précis : « t-shirt » = maille souple (jersey), encolure ronde ou en V, sans boutons ni col — un chandail léger ou un tee en est un ; '
      + '« sweat » = maille épaisse ou molleton, souvent bord-côte aux poignets et à la taille, manches longues — un chandail chaud ou un coton ouaté ; '
      + '« chemisier » = blouse en tissu TISSÉ (pas de la maille), fluide, sans col de chemise ; « chemise » = boutonnée devant, avec un col ; '
      + '« debardeur » = sans manches. Une manche au-dessus du coude est « courte ». Si un champ ne s’applique pas, mets la première valeur.';
    try {
      const res = await fetch('groq-proxy.php', { // (2026-12-01) la clé reste au serveur : groq-proxy.php
        method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ model: 'qwen/qwen3.8-27b', max_tokens: 700, temperature: 0,
          messages: [{ role: 'user', content: [{ type: 'image_url', image_url: { url: dataUrl } }, { type: 'text', text: consigne }] }] }),
      });
      if (!res.ok) { const e = await res.json().catch(() => ({})); return { ok: false, motif: 'ia_refus', detail: (e.error && e.error.message) || String(res.status) }; }
      const j = await res.json();
      const c = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
      return { ok: true, ...lireReponseIa(typeof c === 'string' ? c : Array.isArray(c) ? c.map((x) => (x && x.text) || '').join(' ') : '') };
    } catch (e) { return { ok: false, motif: 'ia_reseau', detail: String((e && e.message) || e) }; }
  };
  /* Lire la réponse de l'IA : le PREMIER objet JSON, chaque champ contre sa liste (une valeur inconnue est écartée). */
  const lireReponseIa = (txt) => {
    const s = String(txt || '').replace(/<think>[\s\S]*?<\/think>/g, '');
    const m = s.match(/\{[\s\S]*?\}/); let o = {};
    try { o = m ? JSON.parse(m[0]) : {}; } catch (e) { o = {}; }
    const dans = (v, l) => (l.indexOf(String(v || '').toLowerCase()) >= 0 ? String(v).toLowerCase() : '');
    return {
      type: dans(o.type, ['robe', 'haut', 'chandail', 'chemisier', 't-shirt', 'tshirt', 'chemise', 'debardeur', 'sweat', 'jupe', 'pantalon', 'jean', 'short', 'legging', 'autre']),
      encolure: dans(o.encolure, OPTIONS.encolure.map((x) => x.cle)),
      manche: dans(o.manche, OPTIONS.manche.map((x) => x.cle)),
      formeJupe: dans(o.formeJupe, OPTIONS.formeJupe.map((x) => x.cle)),
      formePantalon: dans(o.formePantalon, OPTIONS.formePantalon.map((x) => x.cle)),
      nom: _txt(o.nom, 40), couleur: _txt(o.couleur, 20),
    };
  };

  /* Charger une photo (https ou data:) dans un canevas réduit à `max` px de côté. */
  const _chargerPhoto = async (src, max) => {
    let d = String(src || '');
    try { if (/^https:/.test(d) && typeof TursoDB !== 'undefined' && TursoDB.fetchObjectDataUrl) d = await TursoDB.fetchObjectDataUrl(d); } catch (e) { return null; }
    if (!/^data:image\//.test(d)) return null;
    const r = await PAGE.photoCharger(d, max);   // le canevas reste dans la page, sous une clé
    return r ? { cle: r.cle, cv: { width: r.w, height: r.h } } : null;
  };
  /* La photo DÉTOURÉE (le fond de sa dernière silhouette devient transparent), téléversée pour la 3D. */
  const _detourer = async (ph, sil) => TursoDB.uploadObjectBrut(await PAGE.photoDetourer(ph.cle), 'divers');

  /* L'opération : la photo de face (et de dos), la taille photographiée, la base
     si on la connaît. Rien n'est écrit dans les modèles : la fenêtre propose,
     la personne ajuste, puis « Créer le modèle » passe par modeleEcrireCoeur. */
  const photoPatronCoeur = async (saisie) => {
    const s = saisie || {};
    if (!_droit('add')) return { ok: false, motif: 'droit' };
    if (typeof TursoDB === 'undefined' || !TursoDB.uploadObjectBrut) return { ok: false, motif: 'indisponible' };
    const tl = TAILLES.indexOf(s.taille) >= 0 ? s.taille : 'M';
    const mes = _tableau(s.tableau)[tl];
    const face = await _chargerPhoto(s.face, 1600);
    if (!face) return { ok: false, motif: 'photo_illisible' };
    const sil = await PAGE.photoSilhouette(face.cle, s.tolerance);
    if (!sil) return { ok: false, motif: 'fond_non_uni' };
    // l'IA voit une image réduite (1024 px) : c'est assez pour le type, et moins lourd
    let ia = { ok: false, motif: 'non_demandee' };
    if (s.ia !== false) {
      ia = await _iaVetement(await PAGE.photoJpeg(face.cle, 1024));
    }
    /* « haut » ou « chandail » sans précision : un CHANDAIL, pas un chemisier — manche longue → sweat, sinon t-shirt */
    const typeIa = (ia.ok && (ia.type === 'haut' || ia.type === 'chandail')) ? (ia.manche === 'longue' ? 'sweat' : 'tshirt') : ia.type;
    const base = BASE_MAP[s.base] ? s.base : (ia.ok && TYPES_PHOTO[typeIa]) || '';
    if (!base) return { ok: false, motif: 'type_inconnu', ia };
    const me = mesurerSilhouette(sil, base, mes);
    if (!me) return { ok: false, motif: 'silhouette_illisible', ia };
    const options = { ...BASE_MAP[base].options, ...me.options };
    if (ia.ok) {
      const ch = BASE_MAP[base].choix || {};
      if (ia.encolure && ch.encolure) options.encolure = ia.encolure;
      if (ia.manche && ch.manche) options.manche = ia.manche;
      if (ch.forme === 'formeJupe' && ia.formeJupe && !me.options.forme) options.forme = ia.formeJupe;
      if (ch.forme === 'formePantalon' && ia.formePantalon && !me.options.forme) options.forme = ia.formePantalon;
    }
    let urlFace = '';
    try { urlFace = await _detourer(face, sil); } catch (e) { return { ok: false, motif: 'televersement', detail: String((e && e.message) || e) }; }
    const r = { ok: true, base, categorie: BASE_MAP[base].categorie, taille: tl, options: _options(base, options), aisances: _aisances(me.aisances), notes: me.notes,
      nom: (ia.ok && ia.nom) || '', ia: ia.ok ? { type: ia.type, couleur: ia.couleur } : { motif: ia.motif },
      face: { url: urlFace, l: sil.w, h: sil.h, cx: sil.cx, haut: sil.haut, k: me.k }, dos: null, couleur: sil.couleur };
    // le dos : sa propre silhouette, mise à la MÊME échelle par la hauteur du vêtement
    if (s.dos) {
      const dos = await _chargerPhoto(s.dos, 1600), sd = dos && await PAGE.photoSilhouette(dos.cle, s.tolerance);
      if (sd) {
        try { r.dos = { url: await _detourer(dos, sd), l: sd.w, h: sd.h, cx: sd.cx, haut: sd.haut, k: Math.round(me.k * (sd.bas - sd.haut + 1) / (sil.bas - sil.haut + 1) * 1000) / 1000 }; }
        catch (e) { r.notes.push('dos_non_televerse'); }
      } else r.notes.push('dos_illisible');
    }
    return r;
  };
  /* Le repère de la photo plaquée, nettoyé (il voyage dans le modèle). */
  const nettoyerPhoto3d = (p) => {
    if (!p || typeof p !== 'object') return null;
    const vue = (v) => {
      if (!v || typeof v !== 'object' || !_url(v.url)) return null;
      return { url: _url(v.url), l: _borne(v.l, 1, 20000, 1), h: _borne(v.h, 1, 20000, 1), cx: _borne(v.cx, -20000, 20000, 0), haut: _borne(v.haut, -20000, 20000, 0), k: _borne(v.k, 0.05, 500, 1) };
    };
    const face = vue(p.face); if (!face) return null;
    return { face, dos: vue(p.dos), couleur: _couleur(p.couleur, '#8FA58A') };
  };

  /* Téléverser une image de motif, À PLEINE RÉSOLUTION (dossier « divers » de
     R2 — que le balayeur des orphelins ne touche pas) : la photothèque, elle,
     ramène tout à 480 × 640, bien trop peu pour imprimer à 300 ppp. */
  const motifImageCoeur = async (dataUrl) => {
    if (!_droit('edit')) return { ok: false, motif: 'droit' };
    const d = String(dataUrl || '');
    if (!/^data:image\/(png|jpeg);base64,/.test(d)) return { ok: false, motif: 'image_format' };
    if (d.length > 26 * 1024 * 1024) return { ok: false, motif: 'image_lourde' };
    if (typeof TursoDB === 'undefined' || !TursoDB.uploadObjectBrut) return { ok: false, motif: 'televersement' };
    try { return { ok: true, url: await TursoDB.uploadObjectBrut(d, 'divers') }; }
    catch (e) { return { ok: false, motif: 'televersement', detail: String((e && e.message) || e) }; }
  };

  /* ── LECTURE ──────────────────────────────────────────────────────────── */
  const _lire = () => {
    try {
      const v = JSON.parse(localStorage.getItem(LS) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  };
  const getModeles = () => _lire();
  const getModele = (id) => _lire().find((m) => m.id === String(id || '')) || null;

  /* ── ÉCRITURE (entrée par entrée, le verdict du serveur fait foi) ─────── */
  const NOW = () => new Date().toISOString();
  const _droit = (geste) => (typeof Staff === 'undefined' || !Staff.can) ? true : !!Staff.can('products:' + geste);
  const _uid = () => 'atl_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const _txt = (t, n) => String(t == null ? '' : t).trim().slice(0, n || 80);
  const _ecrireLocal = (arr) => {
    try {
      if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) TursoDB.setLocalOnly(LS, arr);
      else localStorage.setItem(LS, JSON.stringify(arr));
    } catch (e) {}
  };
  const _pousser = async (e) => (await _pousserV(e)).ok;
  /* ══ À LA VERSION LUE, PAR MORCEAUX, SOUS 300 Ko (2026-10-21, audit) ════════
     · `attendu` = la version du modèle telle que le poste l'a lue : le serveur en tient une autre → refus
       « modele_modifie » (409), rien n'est écrasé ;
     · `_pousserPartiel(id, champs)` n'envoie QUE les champs touchés (vignette, rendus, aperçu 3D, NIP…) : le
       serveur les pose sur SON entrée — plus de modèle entier reconstruit depuis la copie du poste ;
     · une entrée qui dépasserait 300 Ko range sa vignette, puis ses instantanés, dans R2 (adresse gardée) AVANT
       l'envoi ; le serveur vérifie la taille de l'entrée fusionnée (413). Le verdict du serveur fait foi. */
  const ENTREE_MAX = 280000;
  const _b64 = (t) => btoa(unescape(encodeURIComponent(t)));
  const _taille = (e) => { try { return JSON.stringify(e).length; } catch (x) { return Infinity; } };
  const _alleger = async (e) => {
    if (_taille(e) <= ENTREE_MAX) return { ok: true, e, change: false };
    if (typeof TursoDB === 'undefined' || !TursoDB.uploadObjectIfDataUrl) return { ok: false, motif: 'entree_lourde' };
    const x = { ...e };
    try {
      if (/^data:/.test(String(x.vignettePhoto || ''))) {
        const u = await TursoDB.uploadObjectIfDataUrl(x.vignettePhoto, 'divers');
        if (!/^https?:\/\//.test(String(u || ''))) throw new Error('dépôt de la vignette refusé');
        x.vignettePhoto = u;
      }
      if (_taille(x) > ENTREE_MAX && Array.isArray(x.instantanes)) {
        const ins = [];
        for (const s of x.instantanes) {
          if (!s || s.url) { if (s) ins.push(s); continue; }
          const u = await TursoDB.uploadObjectIfDataUrl('data:application/json;base64,' + _b64(JSON.stringify({ pieces: s.pieces || [], assemblages: s.assemblages || [] })), 'divers');
          if (!/^https?:\/\//.test(String(u || ''))) throw new Error('dépôt d’un instantané refusé');
          ins.push({ n: s.n, url: u });
        }
        x.instantanes = ins;
      }
    } catch (er) { return { ok: false, motif: 'depot', detail: String((er && er.message) || er) }; }
    if (_taille(x) > ENTREE_MAX) return { ok: false, motif: 'entree_lourde' };
    return { ok: true, e: x, change: true };
  };
  const _verdict = (ok) => {
    if (ok) return { ok: true };
    const m = String((TursoDB.lastListError && TursoDB.lastListError()) || '');
    return { ok: false, motif: /modele_modifie/.test(m) ? 'modele_modifie' : (/modele_absent/.test(m) ? 'modele_absent' : 'nuage'), detail: m };
  };
  // Remplace l'entrée locale (après allègement : elle porte alors les adresses R2, comme le serveur).
  const _remplacerLocal = (e) => { const arr = _lire(), i = arr.findIndex((x) => x.id === e.id); if (i >= 0) { arr[i] = e; _ecrireLocal(arr); } };
  const _pousserV = async (e, attendu) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.configListUpsert) return { ok: true, e };
    const a = await _alleger(e);
    if (!a.ok) return a;
    let ok;
    try { ok = !!(await TursoDB.configListUpsert(CFG_CLE, attendu != null ? { ...a.e, _attendu: attendu } : a.e)); } catch (x) { ok = false; }
    const v = _verdict(ok);
    if (v.ok && a.change) _remplacerLocal(a.e);
    return v.ok ? { ok: true, e: a.e } : v;
  };
  const _pousserPartiel = async (id, champs) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.configListUpsert) return { ok: true };
    const loc = getModele(id);
    let envoi = { ...champs };
    let attendu = null;
    if (loc && _taille({ ...loc, ...champs }) > ENTREE_MAX) {
      // L'entrée fusionnée serait trop lourde : vignette et instantanés partent dans R2, et l'envoi les porte
      // (à la version lue — les instantanés ne changent qu'avec elle).
      const a = await _alleger({ ...loc, ...champs });
      if (!a.ok) return a;
      envoi = { ...envoi, vignettePhoto: a.e.vignettePhoto, instantanes: a.e.instantanes };
      attendu = parseInt(loc.version, 10) || 1;
      _remplacerLocal(a.e);
    }
    let ok;
    try { ok = !!(await TursoDB.configListUpsert(CFG_CLE, { ...envoi, id, _partiel: true, ...(attendu != null ? { _attendu: attendu } : {}) })); } catch (x) { ok = false; }
    const v = _verdict(ok);
    // Jamais poussé (créé hors ligne) : un morceau ne crée rien — l'entrée locale entière part, une fois.
    if (!v.ok && v.motif === 'modele_absent' && loc) return _pousserV({ ...loc, ...champs });
    return v;
  };
  // Défait un changement local refusé par le serveur : l'écran ne montre pas ce qui n'a pas eu lieu.
  const _defaireLocal = (avant) => { if (avant) _remplacerLocal(avant); };
  const _oter = async (id) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.configListRemove) return true;
    try { return !!(await TursoDB.configListRemove(CFG_CLE, id)); } catch (x) { return false; }
  };
  /* Le tableau de tailles nettoyé : nombres entre 1 et 300 cm, tailles connues. */
  const _tableau = (t) => {
    const out = tableauStandard();
    if (!t || typeof t !== 'object') return out;
    TAILLES.forEach((tl) => {
      MESURES.forEach((m) => {
        const v = _num(t[tl] && t[tl][m.cle], NaN);
        if (isFinite(v) && v >= 1 && v <= 300) out[tl][m.cle] = R(v);
      });
    });
    return out;
  };
  const _options = (base, o) => {
    const b = BASE_MAP[base]; const s = o || {};
    const out = { ...(b ? b.options : {}) };
    Object.keys((b && b.choix) || {}).forEach((k) => { if ((OPTIONS[b.choix[k]] || []).some((x) => x.cle === s[k])) out[k] = s[k]; });
    const L = _num(s.longueur, NaN); if (isFinite(L) && L >= 0 && L <= 160) out.longueur = R(L);
    return out;
  };
  const _aisances = (a) => {
    const out = { ...AISANCES }; const s = a || {};
    ['poitrine', 'taille', 'hanches'].forEach((k) => { const v = _num(s[k], NaN); if (isFinite(v) && v >= 0 && v <= 40) out[k] = R(v); });
    return out;
  };

  /* Créer ou modifier un modèle. À la création, les pièces sont TRACÉES depuis
     la base ; à la modification, `regenerer: true` les retrace (la fenêtre le
     demande quand on change la base, les options, le tableau ou les aisances). */
  const modeleEcrireCoeur = async (saisie) => {
    const s = saisie || {};
    const id = String(s.id || '');
    if (!_droit(id ? 'edit' : 'add')) return { ok: false, motif: 'droit' };
    const nom = _txt(s.nom, 80);
    if (!nom) return { ok: false, motif: 'nom' };
    const arr = _lire();
    const i = id ? arr.findIndex((m) => m.id === id) : -1;
    if (id && i < 0) return { ok: false, motif: 'introuvable' };
    const avant = i >= 0 ? arr[i] : null;
    // lot 9 : un modèle protégé ne se modifie qu'avec son NIP
    if (avant) { const vn = _nipOk(avant, s.nip); if (!vn.ok) return vn; }
    const base = BASE_MAP[s.base] ? s.base : (avant ? avant.base : '');
    if (!base) return { ok: false, motif: 'base' };
    /* (2026-10-25, audit) La référence (« RB-01 ») s'effaçait à CHAQUE enregistrement venu de l'éditeur de patron, de la
       planche, de la 3D, du motif ou d'une restauration : ces saisies n'envoient pas `ref`. Absente = on garde celle
       d'avant ; envoyée vide = on l'efface (le studio du modèle, seul à l'éditer, l'envoie toujours). */
    const ref = ('ref' in s ? _txt(s.ref, 24) : String((avant && avant.ref) || '')).toUpperCase();
    if (ref && arr.some((m) => m.id !== id && String(m.ref || '').toUpperCase() === ref)) return { ok: false, motif: 'ref_prise' };
    const categorie = CATEGORIES.some((c) => c.cle === s.categorie) ? s.categorie : (avant ? avant.categorie : BASE_MAP[base].categorie);
    const etat = ETATS.some((e) => e.cle === s.etat) ? s.etat : (avant ? avant.etat : 'brouillon');
    const tailleBase = TAILLES.indexOf(s.tailleBase) >= 0 ? s.tailleBase : (avant ? avant.tailleBase : 'M');
    const tailles = Array.isArray(s.tailles) ? TAILLES.filter((t) => s.tailles.indexOf(t) >= 0) : (avant ? avant.tailles : TAILLES.slice());
    if (!tailles.length || tailles.indexOf(tailleBase) < 0) return { ok: false, motif: 'tailles' };
    const options = _options(base, s.options || (avant && avant.options));
    const tableau = _tableau(s.tableau || (avant && avant.tableau));
    const aisances = _aisances(s.aisances || (avant && avant.aisances));
    /* Les pièces RETOUCHÉES dans l'éditeur (lot 2) : nettoyées, puis gardées
       telles quelles — un « retracer » demandé en même temps est refusé, parce
       qu'il effacerait la retouche qu'on vient d'envoyer. */
    const editees = s.piecesEditees ? nettoyerPieces(s.pieces) : null;
    if (editees && !editees.length) return { ok: false, motif: 'pieces' };
    if (editees && s.regenerer) return { ok: false, motif: 'retouche_et_retrace' };
    const regenerer = !editees && (!avant || !!s.regenerer || base !== avant.base);
    const pieces = editees || (regenerer ? tracer(base, tableau[tailleBase], options, aisances) : (avant.pieces || []));
    const edite = editees ? true : (regenerer ? false : !!(avant && avant.edite));
    const version = (avant ? (parseInt(avant.version, 10) || 1) : 0) + 1;
    /* Le MOTIF (lot 5) : nettoyé contre les pièces ; absent de la saisie, on garde celui d'avant. */
    const motif = s.motif !== undefined ? (s.motif ? nettoyerMotif(s.motif, pieces) : null) : ((avant && avant.motif) || null);
    const design3d = s.design3d !== undefined ? nettoyerDesign3d(s.design3d, pieces) : ((avant && avant.design3d) || null);
    /* La PHOTO plaquée (lot 7) : le repère de la photo détourée d'où le patron vient. */
    const photo3d = s.photo3d !== undefined ? nettoyerPhoto3d(s.photo3d) : ((avant && avant.photo3d) || null);
    /* La PLANCHE (lot 8) : le dessin fait par-dessus le croquis technique. */
    const planche = s.planche !== undefined ? nettoyerPlanche(s.planche) : ((avant && avant.planche) || null);
    const note = _txt(s.note, 120) || (s.planche !== undefined && !editees && !regenerer && avant ? 'planche dessinée' : '') || (s.design3d !== undefined && !editees && !regenerer && avant ? 'design 3D modifié' : '') || (s.motif !== undefined && !editees && !regenerer && avant ? 'motif modifié' : '') || (editees ? 'patron retouché dans l’éditeur'
      : avant ? (regenerer ? 'retracé depuis la base' : 'fiche modifiée') : 'généré (' + BASE_MAP[base].nom.toLowerCase() + ')');
    const rest = parseInt(s.restaure, 10);
    const versions = ((avant && avant.versions) || []).concat([{ n: version, date: NOW(), note, ...(rest > 0 ? { restaure: rest } : {}) }]).slice(-30);
    /* Les assemblages se rattachent aux nœuds (k) : un patron retracé n'en a plus. */
    const assemblages = regenerer ? [] : _assemblages(s.assemblages != null ? s.assemblages : (avant && avant.assemblages), pieces);
    /* Les INSTANTANÉS : les pièces des 5 dernières versions qui les ont changées
       (retouche, retracé, création) — ce qu'on peut restaurer. Une fiche modifiée
       sans toucher aux pièces n'en prend pas. */
    const changees = !!(editees || regenerer);
    const instantanes = (((avant && avant.instantanes) || []).concat(changees ? [{ n: version, pieces, assemblages }] : [])).slice(-5);
    const e = {
      ...(avant || { id: _uid(), createdAt: NOW() }),
      nom, ref, categorie, etat, base, options, tableau, aisances, tailleBase, tailles, pieces, edite, assemblages, instantanes, motif, design3d, photo3d, planche,
      produitId: _txt(s.produitId != null ? s.produitId : (avant && avant.produitId), 40),
      notes: _txt(s.notes != null ? s.notes : (avant && avant.notes), 600),
      version, versions, updatedAt: NOW(),
    };
    if (i >= 0) arr[i] = e; else arr.push(e);
    _ecrireLocal(arr);
    /* (2026-10-21, audit) À LA VERSION LUE : modifié ailleurs entre-temps → refus, la copie locale est défaite
       (sinon la version d'un collègue, retouche comprise, était écrasée par celle du poste). */
    const v = await _pousserV(e, avant ? (parseInt(avant.version, 10) || 1) : null);
    if (v.ok) return { ok: true, entree: v.e || e };
    if (v.motif === 'modele_modifie' || v.motif === 'entree_lourde' || v.motif === 'depot') { _defaireLocal(avant); return { ok: false, motif: v.motif, detail: v.detail || '' }; }
    return { ok: false, motif: 'nuage', entree: e };
  };


  /* ── LOT 9 : LA PROTECTION D'UN MODÈLE (2026-10-17) ─────────────────────────
     Sa demande : « une protection par NIP, si nécessaire, pour la modification du
     modèle — sur demande » et « une demande automatique de brevet que nous
     pourrions imprimer pour aller voir un juriste ».
     ⚠ LE NIP est un VERROU D'USAGE dans l'application (on ne modifie pas par
     mégarde ni sans le NIP) : pas un chiffrement — le modèle reste lisible.
     Le NIP n'est JAMAIS gardé : seulement son empreinte SHA-256, salée.
     5 essais faux → 5 minutes d'attente.
     ⚠ LE DOSSIER : l'apparence d'un vêtement ne se BREVÈTE pas au Canada ; elle
     s'enregistre comme DESSIN INDUSTRIEL (OPIC). Le dossier prépare cette demande
     et le dit ; ce n'est pas un avis juridique. */
  const _SHA = (() => {
    const p = []; for (let n = 2; p.length < 64; n++) if (p.every((q) => n % q)) p.push(n);
    const f = (x) => ((x - Math.floor(x)) * 0x100000000) >>> 0;
    return { K: p.map((q) => f(Math.cbrt(q))), H: p.slice(0, 8).map((q) => f(Math.sqrt(q))) };
  })();
  const sha256 = (txt) => {
    const s = String(txt == null ? '' : txt), b = [];
    for (let i = 0; i < s.length; i++) {
      let c = s.charCodeAt(i);
      if (c >= 0xd800 && c < 0xdc00 && i + 1 < s.length) c = 0x10000 + ((c - 0xd800) << 10) + (s.charCodeAt(++i) - 0xdc00);
      if (c < 0x80) b.push(c);
      else if (c < 0x800) b.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000) b.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else b.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    const l = b.length * 8; b.push(0x80); while (b.length % 64 !== 56) b.push(0);
    for (let i = 7; i >= 0; i--) b.push(i > 3 ? 0 : (l >>> (i * 8)) & 255);
    const H = _SHA.H.slice(), K = _SHA.K, w = new Array(64), r = (x, n) => (x >>> n) | (x << (32 - n));
    for (let o = 0; o < b.length; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = (b[o + 4 * i] << 24) | (b[o + 4 * i + 1] << 16) | (b[o + 4 * i + 2] << 8) | b[o + 4 * i + 3];
      for (let i = 16; i < 64; i++) { const s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0; }
      let a = H[0], bb = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + bb) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map((x) => ('00000000' + (x >>> 0).toString(16)).slice(-8)).join('');
  };
  const ESSAIS_NIP = {};
  const _nipOk = (m, nip) => {
    if (!m || !m.verrou) return { ok: true };
    const e = ESSAIS_NIP[m.id] || { n: 0, jusqua: 0 };
    if (e.jusqua > Date.now()) return { ok: false, motif: 'nip_bloque' };
    if (nip && sha256(m.verrou.sel + ':' + String(nip)) === m.verrou.h) { delete ESSAIS_NIP[m.id]; return { ok: true }; }
    if (!nip) return { ok: false, motif: 'nip_requis' };
    e.n += 1; if (e.n >= 5) { e.n = 0; e.jusqua = Date.now() + 5 * 60000; } ESSAIS_NIP[m.id] = e;
    return { ok: false, motif: e.jusqua > Date.now() ? 'nip_bloque' : 'nip' };
  };
  const _sel = () => { let s = ''; for (let i = 0; i < 16; i++) s += Math.floor(((typeof crypto !== 'undefined' && crypto.getRandomValues) ? crypto.getRandomValues(new Uint8Array(1))[0] / 256 : Math.random()) * 16).toString(16); return s; };
  /* Poser, changer ou retirer le NIP d'un modèle (le NIP actuel est exigé s'il y en a un). */
  const modeleVerrouCoeur = async (saisie) => {
    const s = saisie || {};
    if (!_droit('edit')) return { ok: false, motif: 'droit' };
    const arr = _lire(), i = arr.findIndex((m) => m.id === String(s.id || ''));
    if (i < 0) return { ok: false, motif: 'introuvable' };
    const m = arr[i];
    /* LE RETRAIT FORCÉ (2026-10-17, sa demande : « une fonction de retrait de NIP, visible
       uniquement par les administrateurs généraux ») : sans le NIP — le recours quand il est oublié.
       Refusé à tout autre rôle ; le modèle garde QUI l'a retiré, et QUAND. */
    if (s.forcer) {
      let c = null; try { c = (typeof Staff !== 'undefined' && Staff.getCurrentStaff) ? Staff.getCurrentStaff() : null; } catch (er) { c = null; }
      if (!c || String(c.role || '').toLowerCase() !== 'superadmin') return { ok: false, motif: 'superadmin_requis' };
      if (!m.verrou) return { ok: false, motif: 'pas_de_nip' };
      const e = { ...m, updatedAt: NOW(), verrouRetire: { par: _txt(c.name || c.email || c.id, 80), le: NOW() } };
      delete e.verrou; delete ESSAIS_NIP[m.id];
      arr[i] = e; _ecrireLocal(arr);
      // (2026-10-21) par morceaux : seuls le NIP retiré et sa trace partent ; refus → la copie locale est défaite
      const vf = await _pousserPartiel(m.id, { verrou: null, verrouRetire: e.verrouRetire, updatedAt: e.updatedAt });
      if (!vf.ok) { _defaireLocal(m); return { ok: false, motif: vf.motif === 'modele_modifie' ? vf.motif : 'nuage', entree: m }; }
      return { ok: true, entree: e };
    }
    const v = _nipOk(m, s.nip);
    if (!v.ok) return v;
    let e;
    if (s.retirer) { if (!m.verrou) return { ok: false, motif: 'pas_de_nip' }; e = { ...m, updatedAt: NOW() }; delete e.verrou; }
    else {
      const n = String(s.nouveau == null ? '' : s.nouveau);
      if (!/^[0-9]{4,8}$/.test(n)) return { ok: false, motif: 'nip_format' };
      const sel = _sel();
      e = { ...m, verrou: { sel, h: sha256(sel + ':' + n), depuis: NOW() }, updatedAt: NOW() };
    }
    arr[i] = e; _ecrireLocal(arr);
    // (2026-10-21) par morceaux : le NIP seul (null = retiré) ; refus → la copie locale est défaite
    const vv = await _pousserPartiel(m.id, { verrou: e.verrou || null, updatedAt: e.updatedAt });
    if (!vv.ok) { _defaireLocal(m); return { ok: false, motif: 'nuage', entree: m }; }
    return { ok: true, entree: e };
  };
  /* L'EMPREINTE du modèle : ce qui fait le dessin (forme, pièces, motif, design, planche). Une retouche la change. */
  const empreinteModele = (m) => sha256(JSON.stringify({ base: m.base, options: m.options, pieces: m.pieces, motif: m.motif || null, design3d: m.design3d || null, planche: m.planche || null }));

  /* LE DOSSIER DE PROTECTION (3 pages Lettre) : identification et empreinte, historique daté,
     vues, description, ce qu'il faut demander au juriste. */
  const _protection = (m, marque) => {
    const L = 215.9, H = 279.4, b = BASE_MAP[m.base] || {}, o = m.options || {}, jour = (d) => String(d || '').slice(0, 10) || '—';
    const pied = (n) => '<div style="position:absolute;left:15mm;right:15mm;bottom:8mm;font-size:7.5pt;color:#555;border-top:0.2mm solid #999;padding-top:1.5mm">Dossier de protection — ' + _escX(m.nom) + ' — version ' + (m.version || 1) + ' — préparé le ' + jour(NOW()) + ' — page ' + n + ' / 3</div>';
    const h2 = (t) => '<div style="font-size:11.5pt;font-weight:bold;margin:5mm 0 2mm">' + t + '</div>';
    const ligne = '<span style="display:inline-block;border-bottom:0.3mm solid #000;width:70mm">&nbsp;</span>';
    const ch = b.choix || {}, nomOpt = (liste, v) => ((OPTIONS[liste] || []).find((x) => x.cle === v) || {}).nom || v;
    const opts = Object.keys(ch).filter((k) => o[k]).map((k) => (k === 'manche' ? ({ sans: 'sans manches', courte: 'manches courtes', longue: 'manches longues' }[o[k]] || 'manches ' + o[k])
      : ({ encolure: 'encolure', forme: 'forme', col: 'col', capuche: 'capuche', revers: 'revers' }[k] || k) + ' ' + String(nomOpt(ch[k], o[k])).toLowerCase()));
    const d3 = m.design3d || {}, dec = d3.decoupes || [], el = d3.elements || [];
    const compte = (l, k) => { const c = {}; l.forEach((x) => { c[x[k]] = (c[x[k]] || 0) + 1; }); return Object.keys(c).map((x) => c[x] + ' × ' + x).join(', '); };
    const desc = [String(b.nom || m.base) + (opts.length ? ' — ' + opts.join(', ') : '') + (_num(o.longueur, 0) > 0 ? ', longueur ' + String(o.longueur).replace('.', ',') + ' cm' : '') + '.',
      dec.length ? dec.length + ' découpe(s) ajourée(s) : ' + compte(dec, 'forme') + '.' : '',
      el.length ? el.length + ' élément(s) ornementaux posés : ' + compte(el, 'type') + ' (' + compte(el, 'matiere') + ').' : '',
      m.motif && (m.motif.calques || []).length ? 'Motif imprimé ' + (m.motif.mode === 'raccord' ? 'au mètre (raccord ' + m.motif.raccord + ')' : 'placé sur la pièce « ' + m.motif.piece + ' »') + ', ' + m.motif.calques.length + ' calque(s), procédé ' + m.motif.procede + '.' : '',
      m.planche && (m.planche.traits || []).length ? 'Planche de dessin : ' + m.planche.traits.length + ' trait(s) de la créatrice ou du créateur' + (m.planche.note ? ' — note : « ' + m.planche.note.slice(0, 300) + ' »' : '') + '.' : ''].filter(Boolean);
    const p1 = '<div style="position:absolute;left:15mm;right:15mm;top:12mm;font-size:9.5pt">'
      + '<div style="font-size:17pt;font-weight:bold">Dossier de protection du modèle</div>'
      + '<div style="font-size:10pt;margin-top:1mm">Préparation d’une demande d’enregistrement de <b>dessin industriel</b> (Canada) — à remettre à votre juriste ou à votre agent de brevets</div>'
      + '<div style="margin-top:4mm;border:0.4mm solid #000;padding:2.5mm;font-size:8.5pt">Document préparé automatiquement par l’Atelier à partir du modèle enregistré. <b>Ce n’est ni un avis juridique ni une demande officielle.</b> Au Canada, l’apparence d’un vêtement (forme, configuration, motif, ornementation) se protège par l’<b>enregistrement d’un dessin industriel</b> auprès de l’Office de la propriété intellectuelle du Canada (OPIC) ; un <b>brevet</b> ne protège qu’une invention technique (une fonction nouvelle), pas l’apparence.</div>'
      + h2('1. Identification') + '<table style="width:100%">'
      + [['Titre du dessin', m.nom], ['Article auquel il s’applique', 'Vêtement — ' + String(b.nom || m.base).toLowerCase()], ['Référence interne', m.ref || '—'],
        ['Créatrice / créateur', 'à compléter : ' + ligne], ['Propriétaire du dessin', (marque || 'à compléter') + ' — à confirmer (une cession écrite est nécessaire si le dessin a été créé par une personne non salariée)'],
        ['Date de création (Atelier)', jour(m.createdAt)], ['Dernière modification', jour(m.updatedAt) + ' — version ' + (m.version || 1)],
        ['Empreinte numérique (SHA-256)', '<span style="font-family:Courier New,monospace;font-size:7.5pt;word-break:break-all">' + empreinteModele(m) + '</span><br><span style="font-size:7.5pt">Calculée sur la forme, les pièces, le motif, le design et la planche : toute modification du modèle la change. Conservez ce document daté.</span>']]
        .map((r) => '<tr><th style="width:52mm">' + r[0] + '</th><td>' + (r[0].indexOf('Empreinte') === 0 || r[0].indexOf('Créatrice') === 0 ? r[1] : _escX(r[1])) + '</td></tr>').join('') + '</table>'
      + h2('2. Historique daté des versions') + '<table style="width:100%"><tr><th>Version</th><th>Date</th><th>Changement</th></tr>'
      + (m.versions || []).slice(-14).map((v) => '<tr><td>' + v.n + '</td><td>' + jour(v.date) + '</td><td>' + _escX(v.note || '') + '</td></tr>').join('') + '</table>'
      + h2('3. Divulgation et délais') + '<div>Date de la <b>première divulgation publique</b> (mise en vente, publication en ligne, réseaux sociaux, salon, défilé) : ' + ligne + '</div>'
      + '<div style="margin-top:2mm;font-size:8.5pt">⚠ Au Canada, la demande doit être déposée <b>au plus tard 12 mois après la première divulgation publique</b>. Pour l’étranger, le délai de priorité de la Convention de Paris est de <b>6 mois</b> après le premier dépôt. Faites vérifier ces délais par votre juriste.</div>'
      + '</div>' + pied(1);
    const cq = croquisSvg(m, { devant: 'FIGURE 1 — VUE DE FACE', dos: 'FIGURE 2 — VUE DE DOS' });
    const pl = _plan(m, { tailles: 'base', controle: false, calques: { couture: false, crans: false, constr: false, noms: true } }, 180);
    const ecq = cq ? Math.min(186 / cq.l, 120 / cq.h) : 1, epl = Math.min(186 / (pl.l * 10), 85 / (pl.h * 10));
    const p2 = '<div style="position:absolute;left:15mm;right:15mm;top:12mm;font-size:9.5pt">' + h2('4. Vues du dessin')
      + (cq ? '<svg width="' + _f(cq.l * ecq) + 'mm" height="' + _f(cq.h * ecq) + 'mm" viewBox="0 0 ' + _f(cq.l) + ' ' + _f(cq.h) + '">' + cq.corps + _tracesPlanche(m.planche) + '</svg>' : '')
      + '<div style="font-size:8.5pt;margin:2mm 0 4mm">Croquis techniques tirés du patron, avec le design (découpes, éléments) et le dessin de la planche. La demande exige des dessins ou photographies montrant chaque vue utile (face, dos, côtés) : votre juriste dira s’ils suffisent ou s’il faut un dessinateur.</div>'
      + '<div style="font-weight:bold">Figure 3 — Pièces du patron (taille ' + _escX(m.tailleBase || 'M') + ')</div>'
      // ⚠ le style ne vaut QUE pour le plan des pièces : un « path{} » nu s'appliquait aussi aux croquis de la page
      + '<svg class="pcs" width="' + _f(pl.l * 10 * epl) + 'mm" height="' + _f(pl.h * 10 * epl) + 'mm" viewBox="0 0 ' + _f(pl.l * 10) + ' ' + _f(pl.h * 10) + '"><style>.pcs path{stroke-width:' + _f(0.4 / epl) + 'px}</style>' + pl.corps + '</svg>'
      + '</div>' + pied(2);
    const p3 = '<div style="position:absolute;left:15mm;right:15mm;top:12mm;font-size:9.5pt">' + h2('5. Description du dessin (à revoir)')
      + desc.map((t) => '<div style="margin-bottom:1.5mm">' + _escX(t) + '</div>').join('')
      + h2('6. Caractéristiques visuelles à revendiquer (à préciser avec votre juriste)')
      + ['la forme d’ensemble et la silhouette', dec.length ? 'la disposition et la forme des découpes' : '', el.length ? 'la disposition des éléments ornementaux' : '', m.motif ? 'le motif imprimé et sa position' : '', 'autre : ' + ligne]
        .filter(Boolean).map((t) => '<div>☐ ' + t + '</div>').join('')
      + h2('7. Autres protections à examiner') + '<div>• <b>Droit d’auteur</b> : un motif original est protégé dès sa création ; son enregistrement à l’OPIC est facultatif mais sert de preuve.</div>'
      + '<div>• <b>Marque de commerce</b> : pour le nom du modèle ou de la collection.</div><div>• <b>Brevet</b> : seulement si le vêtement comporte une invention technique.</div>'
      + h2('8. Questions à poser à votre juriste') + ['Le dessin est-il nouveau (recherche d’antériorités) ?', 'Qui en est propriétaire (cession à prévoir) ?', 'Quelles vues fournir, et sous quelle forme ?', 'Faut-il protéger aussi à l’étranger, et où ?', 'Combien coûtent le dépôt et le maintien ?', 'La protection d’un dessin enregistré dure au plus 15 ans après le dépôt (ou 10 ans après l’enregistrement, la date la plus tardive) : à confirmer.']
        .map((t) => '<div>☐ ' + t + '</div>').join('')
      + '<div style="margin-top:8mm">Signature : ' + ligne + ' &nbsp; Date : <span style="display:inline-block;border-bottom:0.3mm solid #000;width:35mm">&nbsp;</span></div>'
      + '</div>' + pied(3);
    return [_page(L, H, p1), _page(L, H, p2), _page(L, H, p3)];
  };


  /* ── ENVOYER LES RENDUS 3D VERS LA FICHE PRODUIT (2026-10-17) ─────────────────
     Sa question : « va-t-on pouvoir utiliser notre moteur 3D pour générer les photos
     des vêtements dans les fiches produit au lieu de payer fal.ai ? » — oui pour les
     vêtements de l'Atelier. La fenêtre rend les vues (fond blanc) ; le site les range
     parmi les photos du produit lié.
     ⚠ Les rendus envoyés la FOIS D'AVANT sont remplacés ; les photos de la personne ne
     sont JAMAIS écrasées : s'il n'y a plus de place (5 supplémentaires), on refuse et on
     dit combien de places restent. */
  const PHOTOS_SUPP_MAX = 5;
  const _photosSupp = (v) => (Array.isArray(v) ? v.filter(Boolean) : (v && typeof v === 'object' ? ['devant', 'derriere', 'coteG', 'coteD', 'autres'].map((k) => v[k]).concat(Object.keys(v).filter((k) => k.indexOf('libre') === 0).map((k) => v[k])).filter(Boolean) : []));
  const fusionnerPhotos = (s) => {
    const anciens = new Set(s.anciens || []);
    let image = String(s.image || ''), supp = _photosSupp(s.supp).filter((u) => !anciens.has(u));
    if (anciens.has(image)) image = '';
    const nouv = (s.nouvelles || []).filter(Boolean);
    let reste = nouv.slice();
    if (s.principale || !image) {
      if (image && s.principale) supp.unshift(image);           // l'ancienne principale reste, parmi les supplémentaires
      image = reste.shift() || image;
    }
    const libres = PHOTOS_SUPP_MAX - supp.length;
    if (reste.length > libres) return { ok: false, motif: 'trop_de_photos', places: Math.max(0, libres) + (nouv.length - reste.length) };
    return { ok: true, image, supp: supp.concat(reste) };
  };
  const envoyerFicheCoeur = async (saisie) => {
    const s = saisie || {};
    if (!_droit('edit')) return { ok: false, motif: 'droit' };
    const m = getModele(s.id);
    if (!m) return { ok: false, motif: 'introuvable' };
    const pid = String(s.produitId || m.produitId || '');
    if (typeof DB === 'undefined' || !DB.getProductById || !DB.updateProduct || typeof TursoDB === 'undefined' || !TursoDB.uploadObject) return { ok: false, motif: 'indisponible' };
    const prod = DB.getProductById(pid);
    if (!prod) return { ok: false, motif: 'produit_introuvable' };
    const imgs = (Array.isArray(s.images) ? s.images : []).filter((d) => /^data:image\/(jpeg|png);base64,/.test(String(d || ''))).slice(0, 4);
    if (!imgs.length) return { ok: false, motif: 'aucune_image' };
    const anciens = ((m.photosFiche || {})[pid]) || [];
    // la place se vérifie AVANT de téléverser (rien ne part pour rien)
    const essai = fusionnerPhotos({ image: prod.image, supp: prod.additionalImages, anciens, nouvelles: imgs, principale: !!s.principale });
    if (!essai.ok) return essai;
    const urls = [];
    try { for (const d of imgs) urls.push(await TursoDB.uploadObject(d, 'products')); }
    catch (e) { return { ok: false, motif: 'televersement', detail: String((e && e.message) || e) }; }
    const f = fusionnerPhotos({ image: prod.image, supp: prod.additionalImages, anciens, nouvelles: urls, principale: !!s.principale });
    DB.updateProduct(pid, f.image !== prod.image ? { image: f.image, additionalImages: f.supp } : { additionalImages: f.supp });
    // le modèle se souvient de ses rendus, par produit (pour les remplacer la prochaine fois) — sans nouvelle version
    const arr = _lire(), i = arr.findIndex((x) => x.id === m.id);
    if (i >= 0) { arr[i] = { ...arr[i], photosFiche: { ...(arr[i].photosFiche || {}), [pid]: urls }, produitId: arr[i].produitId || pid }; _ecrireLocal(arr); await _pousserPartiel(arr[i].id, { photosFiche: arr[i].photosFiche, produitId: arr[i].produitId }); }
    return { ok: true, produitId: pid, envoyees: urls.length, principale: f.image !== prod.image, urls };
  };

  /* LA VIGNETTE PHOTO d'un modèle (2026-10-17, sa remarque : « tu n'as pas mis la vraie vignette du vêtement
     avec le logo ») : le croquis ne porte pas le motif. La fenêtre 3D envoie un petit rendu du vêtement tel
     qu'il est (motif, logo, découpes) ; un rendu réaliste choisi par la personne (source « ia ») n'est pas
     remplacé par le rendu automatique du moteur. Sans nouvelle version : ce n'est pas le patron qui change. */
  const VIGNETTE_MAX = 200000;
  /* LES RENDUS PHOTO DU MODÈLE (2026-10-19, sa décision : le « Rendu photo » de The New Black devient la VUE PRINCIPALE
     de l'aperçu de l'Atelier) : un rendu par ANGLE (face, dos, trois-quarts), avec le style, la version du modèle qu'il
     représente et son adresse (rangé aussi dans la photothèque). Jamais régénéré automatiquement. */
  const rendusPhotoPoserCoeur = async (saisie) => {
    const s = saisie || {};
    if (!_droit('edit')) return { ok: false, motif: 'droit' };
    const m = getModele(s.id);
    if (!m) return { ok: false, motif: 'introuvable' };
    const angle = ['face', 'dos', 'tq'].indexOf(String(s.angle)) >= 0 ? String(s.angle) : '';
    if (!angle || !/^https:\/\//.test(String(s.url || ''))) return { ok: false, motif: 'rendu_absent' };
    const arr = _lire(), i = arr.findIndex((x) => x.id === m.id);
    if (i < 0) return { ok: false, motif: 'introuvable' };
    const r = Object.assign({}, arr[i].rendusPhoto || {});
    r[angle] = { url: String(s.url), style: String(s.style || ''), version: Number(s.version) || arr[i].version || 1, le: new Date().toISOString() };
    const avR = arr[i];
    arr[i] = { ...arr[i], rendusPhoto: r };
    _ecrireLocal(arr);
    const vR = await _pousserPartiel(m.id, { rendusPhoto: r });
    if (!vR.ok) { _defaireLocal(avR); return { ok: false, motif: vR.motif || 'nuage', detail: vR.detail || '' }; }
    return { ok: true, rendusPhoto: r };
  };
  /* L'APERÇU 3D CONSTRUIT PAR THE NEW BLACK (2026-10-19, sa demande : « la vue 3D des plans de l'Atelier devra produire
     une demande chez The New Black pour CONSTRUIRE l'aperçu 3D » — et des barrières « pour éviter des générations
     coûteuses à chaque fois »). Sur le modèle :
       · tnb3d : le GLB posé, la VERSION qu'il représente, et l'empreinte de chaque champ qui influence le rendu (pour
         dire, plus tard, CE QUI a changé depuis — et ne proposer « Régénérer » que si quelque chose a changé) ;
       · tnb3dHist : chaque construction LANCÉE (payée), réussie ou non — le plafond par 24 h et le total dépensé. */
  const CHAMPS_RENDU3D = ['base', 'options', 'pieces', 'motif', 'design3d'];
  const PLAFOND_3D_24H = 3;
  const empreintesRendu3d = (m) => {
    const o = {};
    CHAMPS_RENDU3D.forEach((k) => { o[k] = sha256(JSON.stringify(m && m[k] != null ? m[k] : null)).slice(0, 16); });
    return o;
  };
  // les champs changés depuis la dernière construction (null : jamais construit)
  const changementsRendu3d = (m) => {
    const a = m && m.tnb3d && m.tnb3d.empreintes;
    if (!a) return null;
    const b = empreintesRendu3d(m);
    return CHAMPS_RENDU3D.filter((k) => a[k] !== b[k]);
  };
  const etatConstruction3d = (m, maintenant) => {
    const t = maintenant || Date.now(), h = Array.isArray(m && m.tnb3dHist) ? m.tnb3dHist : [];
    const recentes = h.filter((x) => t - Date.parse(x.le || 0) < 24 * 3600000).length;
    return { total: +h.reduce((s2, x) => s2 + (Number(x.cout) || 0), 0).toFixed(3), constructions: h.length, recentes,
      plafond: PLAFOND_3D_24H, plafondAtteint: recentes >= PLAFOND_3D_24H, changements: changementsRendu3d(m) };
  };
  // chaque construction LANCÉE est inscrite AU LANCEMENT (le coût est engagé dès l'envoi, réussite ou non)
  const modele3dDepenseCoeur = async (saisie) => {
    const s = saisie || {};
    const arr = _lire(), i = arr.findIndex((x) => x.id === String(s.id || ''));
    if (i < 0) return { ok: false, motif: 'introuvable' };
    const h = (Array.isArray(arr[i].tnb3dHist) ? arr[i].tnb3dHist : []).slice(-49);
    // une construction = UNE entrée (ses deux étapes payées s'y additionnent) : le plafond compte des constructions
    const j = s.gen ? h.findIndex((x) => x.gen === String(s.gen)) : -1;
    if (j >= 0) h[j] = { ...h[j], cout: +((Number(h[j].cout) || 0) + (Number(s.cout) || 0)).toFixed(3) };
    else h.push({ le: new Date().toISOString(), cout: Number(s.cout) || 0, version: Number(s.version) || arr[i].version || 1, gen: String(s.gen || '') });
    arr[i] = { ...arr[i], tnb3dHist: h };
    _ecrireLocal(arr);
    const vH = await _pousserPartiel(arr[i].id, { tnb3dHist: h });
    if (!vH.ok) return { ok: false, motif: vH.motif || 'nuage' };
    return { ok: true };
  };
  const modele3dPoserCoeur = async (saisie) => {
    const s = saisie || {};
    if (!_droit('edit')) return { ok: false, motif: 'droit' };
    const m = getModele(s.id);
    if (!m) return { ok: false, motif: 'introuvable' };
    if (!/^https:\/\//.test(String(s.url || ''))) return { ok: false, motif: 'modele_absent' };
    const arr = _lire(), i = arr.findIndex((x) => x.id === m.id);
    if (i < 0) return { ok: false, motif: 'introuvable' };
    arr[i] = { ...arr[i], tnb3d: { url: String(s.url), version: Number(s.version) || arr[i].version || 1, le: new Date().toISOString(),
      cout: Number(s.cout) || 0, empreintes: s.empreintes || empreintesRendu3d(arr[i]), orientation: Number(s.orientation) || 0,
      uniformite: s.uniformite == null ? null : Number(s.uniformite), couleur: String(s.couleur || '').slice(0, 20) } };
    _ecrireLocal(arr);
    const vT = await _pousserPartiel(m.id, { tnb3d: arr[i].tnb3d });
    if (!vT.ok) return { ok: false, motif: vT.motif || 'nuage', detail: vT.detail || '', tnb3d: arr[i].tnb3d };
    return { ok: true, tnb3d: arr[i].tnb3d };
  };
  const vignetteCoeur = async (saisie) => {
    const s = saisie || {};
    if (!_droit('edit')) return { ok: false, motif: 'droit' };
    const m = getModele(s.id);
    if (!m) return { ok: false, motif: 'introuvable' };
    const img = String(s.image || ''), source = s.source === 'ia' ? 'ia' : 'moteur';
    if (!/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(img)) return { ok: false, motif: 'image_format' };
    if (img.length > VIGNETTE_MAX) return { ok: false, motif: 'image_lourde' };
    if (source === 'moteur' && m.vignetteSource === 'ia' && !s.forcer) return { ok: true, garde: true };
    const arr = _lire(), i = arr.findIndex((x) => x.id === m.id);
    if (i < 0) return { ok: false, motif: 'introuvable' };
    const avV = arr[i];
    arr[i] = { ...arr[i], vignettePhoto: img, vignetteSource: source };
    _ecrireLocal(arr);
    /* (2026-10-21, audit) LA VIGNETTE SEULE part ({ id, vignettePhoto, vignetteSource }) — le modèle n'est plus
       reconstruit depuis la copie du poste ; trop lourde pour l'entrée, elle va dans R2. Verdict du serveur vérifié. */
    const vV = await _pousserPartiel(m.id, { vignettePhoto: img, vignetteSource: source });
    if (!vV.ok) { _defaireLocal(avV); return { ok: false, motif: vV.motif || 'nuage', detail: vV.detail || '' }; }
    return { ok: true, source };
  };
  /* LE RENDU RÉALISTE (2026-10-17, sa demande : « la même précision que FAL.AI ») : le moteur du poste donne
     la FORME exacte (patron, motif, logo à sa place) ; FLUX Kontext, par le relais fal-proxy.php (la clé ne
     descend jamais ici, le plafond de dépense s'applique), en fait une photo de studio — tissu, coutures,
     plis — sans rien changer à la forme, aux couleurs ni au logo. Environ 0,04 $ le rendu. */
  const RENDU_COUT = 0.04;
  const consigneRendu = (m) => {
    const b = BASE_MAP[m.base] || {}, fam = famille(m.base);
    const quoi = ({ haut: 'top garment', jupe: 'skirt', bas: 'pair of pants', lingerie: 'lingerie piece', tete: 'hat' })[fam] || 'garment';
    return 'Turn this 3D render into a high-end photorealistic e-commerce product photograph of the exact same ' + quoi
      + (b.nom ? ' (' + String(b.nom).toLowerCase() + ')' : '') + (fam === 'tete' ? '' : ', shown on an invisible ghost mannequin')
      + '. Keep exactly the same silhouette, proportions, neckline, sleeve length, hem and colour. Keep every printed logo, text and pattern identical,'
      + ' same size, same position, perfectly legible. Real fabric with fine weave texture, natural soft folds, clean stitched seams and hems,'
      + ' the inside back of the neckline visible. Soft diffused studio lighting, subtle shadow, plain off-white seamless background.'
      + ' No person, no mannequin, no hanger, no added text, no added logo.';
  };
  const rendrePhotoCoeur = async (saisie) => {
    const s = saisie || {};
    if (!_droit('edit')) return { ok: false, motif: 'droit' };
    const m = getModele(s.id);
    if (!m) return { ok: false, motif: 'introuvable' };
    const img = String(s.image || '');
    if (!/^data:image\/(jpeg|png);base64,/.test(img)) return { ok: false, motif: 'image_format' };
    if (img.length > 8 * 1024 * 1024) return { ok: false, motif: 'image_lourde' };
    if (typeof ImageTools === 'undefined' || typeof ImageTools.falAppel !== 'function') return { ok: false, motif: 'indisponible' };
    let j;
    try {
      j = await ImageTools.falAppel('fal-ai/flux-pro/kontext', { prompt: consigneRendu(m), image_url: img, guidance_scale: 3.5, num_images: 1, output_format: 'jpeg', safety_tolerance: '2' },
        'atelier_rendu', true, { nom: 'Atelier · ' + String(m.nom || m.id).slice(0, 60) }, s.prixAnnonce);
    } catch (e) {
      // le contrôle du prix : rien n'est parti, le vrai montant revient à la fenêtre
      if (e && e.motif === 'prix_change') return { ok: false, motif: 'prix_change', prixReel: e.prixReel, prixAnnonce: e.prixAnnonce };
      return { ok: false, motif: (e && e.motif) || 'fal', detail: String((e && e.message) || e) };
    }
    const out = String((j && (j.image || j.url)) || '');
    if (!out) return { ok: false, motif: 'fal', detail: 'aucune image' };
    return { ok: true, image: out, cout: RENDU_COUT };
  };

  /* RESTAURER une version : ses pièces (et ses assemblages) deviennent une
     NOUVELLE version — rien n'est effacé, on peut revenir en avant. */
  const modeleRestaurerCoeur = async (id, n, nip) => {
    if (!_droit('edit')) return { ok: false, motif: 'droit' };
    const m = getModele(id);
    if (!m) return { ok: false, motif: 'introuvable' };
    const ins = (m.instantanes || []).find((x) => x.n === parseInt(n, 10));
    if (!ins) return { ok: false, motif: 'version' };
    // (2026-10-21) Un instantané rangé dans R2 (entrée trop lourde) se relit d'abord.
    let src = ins;
    if (ins.url && !ins.pieces) {
      try {
        const d = await TursoDB.fetchObjectDataUrl(ins.url);
        const mm = /;base64,(.*)$/.exec(String(d || ''));
        src = JSON.parse(mm ? decodeURIComponent(escape(atob(mm[1]))) : String(d));
      } catch (er) { return { ok: false, motif: 'instantane_illisible', detail: String((er && er.message) || er) }; }
      if (!src || !Array.isArray(src.pieces)) return { ok: false, motif: 'instantane_illisible' };
    }
    return modeleEcrireCoeur({ id: m.id, nom: m.nom, pieces: src.pieces, assemblages: src.assemblages || [], piecesEditees: true,
      note: 'retour à la version ' + ins.n, restaure: ins.n, nip });
  };

  const modeleDupliquerCoeur = async (id, nip) => {
    if (!_droit('add')) return { ok: false, motif: 'droit' };
    const m = getModele(id);
    if (!m) return { ok: false, motif: 'introuvable' };
    const vn = _nipOk(m, nip); if (!vn.ok) return vn;           // copier un modèle protégé, c'est le contourner : le NIP d'abord
    const arr = _lire();
    const e = { ...JSON.parse(JSON.stringify(m)), id: _uid(), nom: _txt(m.nom + ' (copie)', 80), ref: '',
      etat: 'brouillon', version: 1, versions: [{ n: 1, date: NOW(), note: 'copie de ' + (m.ref || m.nom) }],
      instantanes: [{ n: 1, pieces: m.pieces || [], assemblages: m.assemblages || [] }],
      createdAt: NOW(), updatedAt: NOW() };
    delete e.verrou;                                             // la copie est à soi : sans NIP
    arr.push(e);
    _ecrireLocal(arr);
    const ok = await _pousser(e);
    return ok ? { ok: true, entree: e } : { ok: false, motif: 'nuage', entree: e };
  };

  const modeleSupprimerCoeur = async (id, nip) => {
    if (!_droit('delete')) return { ok: false, motif: 'droit' };
    const arr = _lire();
    const i = arr.findIndex((m) => m.id === String(id || ''));
    if (i < 0) return { ok: false, motif: 'introuvable' };
    const e = arr[i];
    const vn = _nipOk(e, nip); if (!vn.ok) return vn;
    arr.splice(i, 1);
    _ecrireLocal(arr);
    const ok = await _oter(e.id);
    return ok ? { ok: true, entree: e } : { ok: false, motif: 'nuage' };
  };

  /* L'aperçu, SANS enregistrer : la fenêtre le redemande à chaque réglage. */
  const apercuCoeur = (saisie) => {
    const s = saisie || {};
    const base = BASE_MAP[s.base] ? s.base : 'robe';
    const tableau = _tableau(s.tableau);
    const tl = TAILLES.indexOf(s.taille) >= 0 ? s.taille : 'M';
    const options = _options(base, s.options);
    const aisances = _aisances(s.aisances);
    const pieces = tracer(base, tableau[tl], options, aisances);
    const r = { ok: true, base, taille: tl, pieces, tissu: estimerTissu(pieces, s.laize) };
    // Toutes les tailles, emboîtées dans la visionneuse : chacune retracée depuis SES mesures.
    if (s.toutes) { r.tailles = {}; TAILLES.forEach((t) => { r.tailles[t] = tracer(base, tableau[t], options, aisances); }); }
    return r;
  };

  return {
    BASES, BASE_MAP, famille, CATEGORIES, ETATS, OPTIONS, MESURES, TAILLES, STANDARD, AISANCES,
    tableauStandard, tracer, toutesTailles, estimerTissu, TISSUS,
    echantillonner, boite, aire, perimetre, longueurSegment, nettoyerPieces, ligneDeCoupe,
    getModeles, getModele,
    modeleEcrireCoeur, modeleDupliquerCoeur, modeleSupprimerCoeur, modeleRestaurerCoeur, apercuCoeur, analyserCoeur,
    preparerCoeur, graduerCoeur, egaliserCoeur, graderPiece,
    PAPIERS, TRACEURS, FORMATS_EXPORT, ranger, exporterCoeur,
    ETATS_AJUSTEMENT, mannequin, largeurPiece, apercu3dCoeur, STANDARD_HOMME, mesuresHomme,
    DECOUPES, ELEMENTS, MATIERES, nettoyerDesign3d, contourDecoupe,
    silhouette, mesurerSilhouette, lireReponseIa, photoPatronCoeur, nettoyerPhoto3d,
    croquisVues, croquisSvg, croquisCoeur, croquisVignette, nettoyerPlanche,
    sha256, empreinteModele, modeleVerrouCoeur, fusionnerPhotos, envoyerFicheCoeur, vignetteCoeur, rendrePhotoCoeur, consigneRendu, RENDU_COUT, rendusPhotoPoserCoeur,
    modele3dPoserCoeur, modele3dDepenseCoeur, empreintesRendu3d, changementsRendu3d, etatConstruction3d, PLAFOND_3D_24H,
    PROCEDES, RACCORDS, FUSIONS, FORMES, styleCalque, sommetsEtoile, motifDetourerCoeur, nettoyerMotif, controlerMotif, svgMotif, motifExporterCoeur, motifControlerCoeur, motifImageCoeur,
  };
};
module.exports.ROUTINES = Object.assign({ motifDetourer: ROUTINE_MOTIF }, ROUTINES_PHOTO);
