'use strict';
/* ══ LES PASTILLES À PLUSIEURS COULEURS (2026-12-28, sa demande : « rouge et blanc, la pastille divisée en 2, en angle ») ══
   « Rouge et blanc », « noir/or », « rose, blanc et gris » : chaque couleur est cherchée, et la pastille est coupée en diagonale.
   La boutique lit les couleurs ajoutées (inv_meta.customColors) : la pastille y est donc ÉCRITE à l'enregistrement de la fiche. */
const D = require('./donnees');
const CLES = require('./cles.json');

/* composer(nom, chercher) → { nom, hex, parties } ou null. PURE et sans dépendance : la fenêtre de la fiche en reçoit le texte
   (toString). `chercher(nom)` rend la teinte unie d'UNE couleur connue, ou ''. Une seule partie inconnue → null. */
function composer(nom, chercher) {
  var brut = String(nom || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!brut || brut.length > 60) return null;
  var sans = function (s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  var SZ_DONNEES = { blanche: 'blanc', blanches: 'blanc', blancs: 'blanc', noire: 'noir', noires: 'noir', noirs: 'noir', grise: 'gris', grises: 'gris', verte: 'vert', vertes: 'vert',
    bleue: 'bleu', bleues: 'bleu', violette: 'violet', violettes: 'violet', brune: 'brun', brunes: 'brun', doree: 'dor\u00e9', dorees: 'dor\u00e9', argentee: 'argent\u00e9', argentees: 'argent\u00e9',
    creme: 'cr\u00e8me', ecrue: '\u00e9cru', beiges: 'beige', rouges: 'rouge', roses: 'rose', jaunes: 'jaune', bleus: 'bleu', verts: 'vert', bruns: 'brun',
    black: 'noir', white: 'blanc', red: 'rouge', blue: 'bleu', green: 'vert', yellow: 'jaune', pink: 'rose', grey: 'gris', gray: 'gris', brown: 'brun', purple: 'violet',
    navy: 'bleu marine', gold: 'or', silver: 'argent', cream: 'cr\u00e8me', ivory: 'ivoire', burgundy: 'bordeaux' };
  var une = function (p) {
    p = p.replace(/^(?:ray[eé]e?s?|rayures|carreaux|[aà] (?:pois|rayures|carreaux)|pois|motifs?|imprim[eé]e?s?|bicolore|striped)\s+/, '').trim();
    if (!p) return null;
    var f = SZ_DONNEES[sans(p)] || p, h = chercher(f);
    if (!h && f !== p) { f = p; h = chercher(p); }
    if (!h) { var mots = p.split(' '); if (SZ_DONNEES[sans(mots[0])]) { f = [SZ_DONNEES[sans(mots[0])]].concat(mots.slice(1)).join(' '); h = chercher(f); } }
    // « vert olive », « bleu turquoise » : la nuance connue par son second mot, le nom reste entier
    if (!h) { var d = p.split(' '); if (d.length === 2 && /^(?:vert|bleu|rouge|rose|jaune|gris|brun|violet)$/.test(d[0])) h = chercher(d[1]); }
    return (h && /^#[0-9a-f]{6}$/i.test(h) && h.toUpperCase() !== '#CCCCCC') ? { nom: f, hex: h } : null;
  };
  var bouts = brut.split(/\s*(?:[\/+&,;|]|\s-\s|\s(?:et|and|avec|with)\s)\s*/).filter(Boolean);
  if (bouts.length < 2) {
    // sans « et » : deux mots seulement, dont le noir ou le blanc (« rouge blanc » ; jamais « bleu turquoise » ni « or blanc »)
    var m = brut.split(/[ -]/), nb = function (x) { return /^(noire?s?|blanc|blancs|blanches?|black|white)$/.test(x); };
    if (m.length !== 2 || !(nb(m[0]) || nb(m[1])) || /^(or|gold)$/.test(m[0]) || /^(or|gold)$/.test(m[1])) return null;
    bouts = m;
  }
  if (bouts.length > 4) return null;
  var l = [];
  for (var i = 0; i < bouts.length; i++) { var u = une(bouts[i]); if (!u) return null; if (!l.some(function (x) { return x.nom === u.nom; })) l.push(u); }
  if (l.length < 2) return null;
  var pas = 100 / l.length, arr = function (n) { return Math.round(n * 100) / 100; };
  var noms = l.map(function (x) { return x.nom; });
  return { nom: noms.slice(0, -1).join(', ') + ' et ' + noms[noms.length - 1], parties: l,
    hex: 'linear-gradient(135deg,' + l.map(function (x, k) { return x.hex + ' ' + arr(k * pas) + '% ' + arr((k + 1) * pas) + '%'; }).join(',') + ')' };
}

const unie = (mg) => { const cc = D.invMeta(mg).customColors || {}; return (n) => { const h = CLES.COLOR_MAP[n] || cc[n] || ''; return /^#[0-9a-f]{6}$/i.test(h) ? h : ''; }; };
const melange = (mg, nom) => composer(nom, unie(mg));

/* Les nouveaux mélanges d'une fiche, écrits dans les couleurs de la boutique — avec un CODE à eux : « rouge et blanc » prendrait
   « RO », celui de « rouge », et le lecteur confondrait les deux. Une couleur déjà portée par un article garde son code (étiquettes
   imprimées). Au mieux : un refus n'empêche jamais d'enregistrer la fiche. */
async function ecrireMelanges(ctx, couleurs, idFiche) {
  try {
    const mg = ctx.magasin, C = require('./couleurs'), ECR = require('./ecritures');
    const meta = JSON.parse(JSON.stringify(D.invMeta(mg))), avant = JSON.stringify(D.invMeta(mg));
    meta.customColors = meta.customColors || {}; meta.colorCodes = meta.colorCodes || {};
    const portees = new Set(); D.produits(mg).forEach((p) => { if (p.id !== idFiche) (p.colors || []).forEach((c) => portees.add(C.cleCouleur(typeof c === 'string' ? c : c && c.name))); });
    const siennes = idFiche ? new Set(((D.produit(mg, String(idFiche)) || {}).colors || []).map((c) => C.cleCouleur(c))) : new Set();
    let pastilles = 0, codes = 0;
    for (const c of (couleurs || [])) {
      const k = C.cleCouleur(c); if (!k || CLES.COLOR_MAP[k] || meta.customColors[k]) continue;
      const m = melange(mg, k); if (!m) continue;
      meta.customColors[k] = m.hex; pastilles++;
      if (meta.colorCodes[k] || portees.has(k) || siennes.has(k)) continue;
      const pris = new Set(C.nomsConnus(mg).concat(Object.keys(meta.colorCodes)).filter((n) => n !== k).map((n) => C.code(mg, n)).concat(Object.values(meta.colorCodes).map((x) => String(x).toUpperCase())));
      const L = m.parties.map((x) => C.codeAuto(x.nom)), cand = [L.map((x) => x[0]).join(''), L[0][0] + L[1], L[0] + L[1][0], L[0] + L[1]];
      for (let i = 2; i < 100; i++) cand.push(L[0][0] + L[1][0] + i);
      meta.colorCodes[k] = cand.find((x) => !pris.has(x)); codes++;
    }
    if (!pastilles) return 0;
    for (const champ of ['customColors'].concat(codes ? ['colorCodes'] : [])) {
      mg.set('elg_inv_meta', JSON.stringify(meta));
      await ctx.turso('config_entree', { key: 'inv_meta', id: champ, valeur: meta[champ] }).catch((e) => { mg.set('elg_inv_meta', avant); throw e; });
    }
    return pastilles;
  } catch (e) { return 0; }
}

/* ══ LES COULEURS LUES SUR LA PHOTO ══ images.couleursLues rend des groupes { rgb, part } ; ici on les NOMME, avec les noms courants
   de la mode seulement (le référentiel en a 247 : « flave » ou « zinzolin » ne disent rien à personne). */
const COURANTES = ['noir', 'blanc', 'crème', 'beige', 'camel', 'gris clair', 'gris', 'gris foncé', 'gris anthracite', 'brun', 'chocolat', 'rouge', 'bordeaux', 'rose', 'rose vif', 'corail', 'orange',
  'rouille', 'jaune', 'jaune moutarde', 'vert', 'vert foncé', 'olive', 'sauge', 'menthe', 'turquoise', 'bleu', 'bleu denim', 'bleu marine', 'bleu ciel', 'bleu royal', 'bleu pétrole', 'violet', 'lavande', 'mauve', 'prune'];
const lab = (r, g, b) => {
  const f = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }, R = f(r), G = f(g), B = f(b);
  const h = (u) => (u > 0.008856 ? Math.cbrt(u) : 7.787 * u + 16 / 116);
  const x = h((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047), y = h(R * 0.2126 + G * 0.7152 + B * 0.0722), z = h((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
const nommer = (rgb) => nommerLab(lab(rgb[0], rgb[1], rgb[2]));
function nommerLab(p) {
  const cp = Math.hypot(p[1], p[2]); let mieux = '', d = 1e9;
  for (const n of COURANTES) {
    const h = CLES.COLOR_MAP[n]; if (!h || h[0] !== '#') continue;
    const q = lab(parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)), cq = Math.hypot(q[1], q[2]);
    let dh = 0; if (cp > 6 && cq > 6) { dh = Math.abs(Math.atan2(p[2], p[1]) - Math.atan2(q[2], q[1])) * 180 / Math.PI; if (dh > 180) dh = 360 - dh; }
    const e = Math.hypot(0.8 * (p[0] - q[0]), 0.8 * (cp - cq), 0.9 * dh * Math.min(1, Math.min(cp, cq) / 20), (cp < 6) !== (cq < 6) ? 6 : 0);
    if (e < d) { d = e; mieux = n; }
  }
  return mieux;
}
const FAMILLE = { crème: 'blanc', 'gris clair': 'gris', 'gris foncé': 'gris', chocolat: 'brun', camel: 'brun', 'bleu denim': 'bleu', 'bleu royal': 'bleu', 'bleu ciel': 'bleu clair', 'vert foncé': 'vert', menthe: 'turquoise',
  sauge: 'vert', 'rose vif': 'rose', corail: 'orange', rouille: 'orange', 'jaune moutarde': 'jaune', lavande: 'violet', mauve: 'violet', prune: 'violet', 'bleu pétrole': 'bleu marine' };
function lireGroupes(groupes) {
  const G = (groupes || []).map((g) => ({ part: g.part, rgb: g.rgb, l: lab(g.rgb[0], g.rgb[1], g.rgb[2]) })).filter((g) => g.part > 0); if (!G.length) return null;
  // un IMPRIMÉ : l'écart de clarté entre le dixième le plus sombre et le dixième le plus clair
  const T = G.slice().sort((a, b) => a.l[0] - b.l[0]), tt = T.reduce((s, g) => s + g.part, 0), q = (v) => { let c = 0; for (const g of T) { c += g.part; if (c >= v * tt) return g.l[0]; } return T[T.length - 1].l[0]; };
  const contraste = q(0.9) - q(0.1) > 30 && q(0.9) > 70;
  const par = new Map(); let total = 0;
  G.forEach((g) => {
    const neutre = Math.hypot(g.l[1], g.l[2]) < 9; let n = nommer(g.rgb);
    // dans un imprimé contrasté, le blanc est terni par l'ombre et le noir éclairci par la lumière
    if (neutre && g.l[0] > (contraste ? 70 : 88)) n = 'blanc'; else if (neutre && g.l[0] < (contraste ? 28 : 19)) n = 'noir';
    const f = FAMILLE[n] || n, x = par.get(f) || { part: 0, noms: {}, m: [0, 0, 0] }; x.part += g.part; for (let z = 0; z < 3; z++) x.m[z] += g.l[z] * g.part; x.noms[n] = (x.noms[n] || 0) + g.part; par.set(f, x); total += g.part;
  });
  // deux teintes voisines d'un même tissu (le rouge et son ombre « rouille ») n'en font qu'une : la plus présente
  { const V = [...par.entries()].sort((a, b) => b[1].part - a[1].part), moy = (x) => x.m.map((v) => v / (x.part || 1));
    V.forEach(([k, x], i) => { const p = moy(x), cp = Math.hypot(p[1], p[2]); if (cp < 14) return;
      const y = V.slice(0, i).find(([kk, z]) => { if (!par.has(kk) || !z.part) return false; const q = moy(z), cq = Math.hypot(q[1], q[2]); if (cq < 14) return false;
        let dh = Math.abs(Math.atan2(p[2], p[1]) - Math.atan2(q[2], q[1])) * 57.3; if (dh > 180) dh = 360 - dh; return dh < 20 && Math.abs(p[0] - q[0]) < 20 && Math.abs(cp - cq) < 26; });
      if (y) { y[1].part += x.part; for (let z = 0; z < 3; z++) y[1].m[z] += x.m[z]; par.delete(k); } }); }
  // entre le noir et le blanc d'un motif, le gris n'est que leur bord flou : il se partage entre les deux
  { const g = par.get('gris'), a = par.get('gris anthracite'), n = par.get('noir'), b = par.get('blanc');
    if (contraste && n && b && n.part > 0.12 && b.part > 0.12) [g, a].forEach((x) => { if (x) { n.part += x.part / 2; b.part += x.part / 2; x.part = 0; } }); }
  // le nom d'une teinte vive : celui de sa moyenne, un peu éclairée (un tissu se nomme par sa lumière, pas par ses plis)
  const nomDe = (x) => { const m = x.m.map((v) => v / (x.part || 1)); return Math.hypot(m[1], m[2]) > 12 ? nommerLab([m[0] + 5, m[1], m[2]]) : Object.keys(x.noms).sort((a, b) => x.noms[b] - x.noms[a])[0]; };
  const l = [...par.values()].filter((x) => x.part > 0).map((x) => ({ part: Math.round(x.part / total * 1000) / 1000, nom: nomDe(x) })).sort((a, b) => b.part - a.part);
  // un gris moyen à côté d'un noir ou d'un blanc plus présents est leur ombre, sauf s'il compte vraiment
  const gris = (n) => /^(gris|noir|blanc)/.test(n);   // sur un uni, une nuance de gris de plus n'est que l'ombre du pli
  const forts = l.filter((x, i) => i === 0 || (contraste || !gris(x.nom) || !gris(l[0].nom)) && x.part >= (/^gris/.test(x.nom) ? 0.27 : 0.11));
  if (forts.length >= 4) return { nom: 'multicolore', parts: l };
  const noms = forts.map((x) => x.nom);
  return { nom: noms.length > 1 ? noms.slice(0, -1).join(', ') + ' et ' + noms[noms.length - 1] : noms[0], parts: l };
}

module.exports = { composer, melange, ecrireMelanges, nommer, lireGroupes };
