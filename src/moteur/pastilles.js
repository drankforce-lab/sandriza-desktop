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
/* (2026-12-28, « plusieurs vêtements, il ne détecte qu'une seule couleur alors qu'il y en a plus ») LES TEINTES D'ABORD, LES NOMS ENSUITE.
   Avant, chaque pixel était nommé puis compté : un beige ou un brun DOUX, peu saturé, s'appelait « gris » et se perdait dans l'ombre du
   noir. Ici les pixels se regroupent par ressemblance ; chaque groupe reçoit UN nom, sur sa teinte moyenne. Réglé sur les 37 vraies
   photos de la boutique (tools/banc-pastilles.js en garde les groupes). */
function regrouper(G) {
  const d2 = (a, b) => { const l = 0.62 * (a[0] - b[0]), x = a[1] - b[1], y = a[2] - b[2]; return l * l + 1.7 * (x * x + y * y); };
  // les centres : le plus présent d'abord, puis à chaque fois le plus loin des autres, pesé par sa part
  const C = [G.slice().sort((a, b) => b.part - a.part)[0].l.slice()];
  while (C.length < 9) { let m = 0, q = null; for (const g of G) { const v = Math.min(...C.map((c) => d2(g.l, c))) * Math.sqrt(g.part); if (v > m) { m = v; q = g; } } if (!q) break; C.push(q.l.slice()); }
  let K = [];
  for (let t = 0; t < 14; t++) {
    K = C.map(() => ({ part: 0, m: [0, 0, 0] }));
    for (const g of G) { let k = 0, m = 1e9; C.forEach((c, i) => { const v = d2(g.l, c); if (v < m) { m = v; k = i; } }); K[k].part += g.part; for (let z = 0; z < 3; z++) K[k].m[z] += g.l[z] * g.part; }
    K.forEach((x, i) => { if (x.part) C[i] = x.m.map((v) => v / x.part); });
  }
  return K.map((x, i) => ({ part: x.part, l: C[i] })).filter((x) => x.part > 0);
}
function nommerTeinte(l, contraste) {
  const c = Math.hypot(l[1], l[2]), h = Math.atan2(l[2], l[1]) * 180 / Math.PI, chaud = l[2] > 0 && h > 35 && h < 125;
  if (l[0] < 21 && c < 12) return chaud && c >= 5 && l[1] >= 2.4 ? 'chocolat' : 'noir';
  if (chaud && c >= 5.5 && c < 27) {   // les bruns et les beiges doux : ni « gris », ni « kaki »
    if (l[0] < 47 && l[1] > 0.5) return l[0] < 30 ? 'chocolat' : 'brun';
    if (c < 22 && l[0] >= (l[1] > 0.5 ? 47 : 40)) return l[0] > 86 && c < 9 ? 'cr\u00e8me' : 'beige';
  }
  if (c < 9) return l[0] > (contraste ? 72 : 88) ? 'blanc' : l[0] < (contraste ? 26 : 19) ? 'noir' : nommerLab(l);
  if (l[0] < 42 && c < 48 && l[1] > 13 && Math.abs(l[2]) < l[1] * 0.75) return 'bordeaux';
  return nommerLab(c > 12 ? [l[0] + 5, l[1], l[2]] : l);
}
const PARENT = { crème: 'blanc', 'gris clair': 'gris', 'gris foncé': 'gris', 'gris anthracite': 'gris', chocolat: 'brun', camel: 'brun', 'bleu denim': 'bleu', 'bleu royal': 'bleu', 'bleu pétrole': 'bleu marine', 'vert foncé': 'vert', sauge: 'vert', menthe: 'turquoise',
  'rose vif': 'rose', rouille: 'orange', corail: 'orange', 'jaune moutarde': 'jaune', lavande: 'violet', mauve: 'violet' };
function lireGroupes(groupes) {
  const G = (groupes || []).map((g) => ({ part: g.part, l: lab(g.rgb[0], g.rgb[1], g.rgb[2]) })).filter((g) => g.part > 0); if (!G.length) return null;
  const T = G.slice().sort((a, b) => a.l[0] - b.l[0]), tt = T.reduce((s, g) => s + g.part, 0), q = (v) => { let c = 0; for (const g of T) { c += g.part; if (c >= v * tt) return g.l[0]; } return T[T.length - 1].l[0]; };
  const contraste = q(0.9) - q(0.1) > 30 && q(0.9) > 70;
  const par = new Map();
  regrouper(G).forEach((g) => { const n = nommerTeinte(g.l, contraste), f = PARENT[n] || n, x = par.get(f) || { part: 0, m: [0, 0, 0], noms: {} };
    x.part += g.part / tt; x.noms[n] = (x.noms[n] || 0) + g.part; for (let z = 0; z < 3; z++) x.m[z] += g.l[z] * g.part / tt; par.set(f, x); });
  if (typeof global !== 'undefined' && global.DBG) console.log('  ', [...par.entries()].sort((a, b) => b[1].part - a[1].part).map(([k, x]) => k + ' ' + x.part.toFixed(2) + ' (' + x.m.map((v) => Math.round(v / x.part)) + ')').join(' ; '));
  const moy = (x) => x.m.map((v) => v / x.part), P = (n) => (par.get(n) || { part: 0 }).part, verser = (de, vers, k) => { const a = par.get(de), b = par.get(vers); if (!a || !b) return; const avant = b.part; b.part += a.part * k; for (let z = 0; z < 3; z++) b.m[z] *= b.part / avant; };   // la couleur reçoit la PART ; sa teinte ne bouge pas
  // entre deux couleurs d'un motif, la teinte du milieu n'est que leur bord : elle se partage
  const partager = (n, a, b, max) => { if (P(n) && P(a) > 0.1 && P(b) > 0.1 && P(n) < 0.8 * (P(a) + P(b)) && P(n) < (max || 0.3)) { verser(n, a, 0.5); verser(n, b, 0.5); par.delete(n); } };
  const angle = (p, r) => { let d = Math.abs(Math.atan2(p[2], p[1]) - Math.atan2(r[2], r[1])) * 57.3; return d > 180 ? 360 - d : d; };
  const vif = ['bordeaux', 'rouge', 'rose', 'orange', 'bleu', 'bleu marine', 'vert', 'violet', 'prune'].filter((n) => P(n) > 0.15).sort((a, b) => P(b) - P(a))[0];
  if (vif) {   // le noir et le gris TEINTÉS d'une couleur vive sont son ombre, ou son mélange avec le blanc
    const v = moy(par.get(vif)), teinte = (n) => { if (!P(n) || n === vif) return false; const p = moy(par.get(n)); return Math.hypot(p[1], p[2]) > 6.5 && angle(p, v) < 30; };
    if (teinte('noir')) { verser('noir', vif, 1); par.delete('noir'); }
    if (teinte('gris')) { if (P('blanc') > 0.1) partager('gris', vif, 'blanc'); else { verser('gris', vif, 1); par.delete('gris'); } }
    if (/^(rouge|bordeaux)$/.test(vif) && P('rose') < 0.6 * P(vif) && moy(par.get('rose') || { part: 1, m: [99, 0, 0] })[0] > 58) partager('rose', vif, 'blanc');
  }
  // le creux d'une fourrure ou d'un tissu brun foncé : presque noir, mais ce n'est pas une couleur de plus
  if (P('noir') && P('noir') < 0.45 * P('brun') && moy(par.get('noir'))[0] < 6 && moy(par.get('brun'))[0] < 24) { verser('noir', 'brun', 1); par.delete('noir'); }
  if (contraste) partager('gris', 'noir', 'blanc');
  if (P('beige') > 0.15) partager('gris', 'noir', 'beige', 0.4);
  // deux teintes vives voisines (le rouge et son ombre) n'en font qu'une : la plus présente
  { const V = [...par.entries()].sort((a, b) => b[1].part - a[1].part);
    V.forEach(([k, x], i) => { const p = moy(x), cp = Math.hypot(p[1], p[2]); if (cp < 14) return;
      const y = V.slice(0, i).find(([kk, z]) => { if (!par.has(kk)) return false; const r = moy(z), cr = Math.hypot(r[1], r[2]); if (cr < 14) return false;
        const dh = angle(p, r); return (dh < 20 && Math.abs(p[0] - r[0]) < 20 && Math.abs(cp - cr) < 26) || (dh < 14 && p[0] < 26 && r[0] > p[0] && r[0] - p[0] < 32); });   // … ou son ombre profonde
      if (y) { verser(k, y[0], 1); par.delete(k); } }); }
  const nomDe = (x) => { const m = moy(x); if (Math.hypot(m[1], m[2]) >= 22) return nommerTeinte(m, contraste); return Object.keys(x.noms).sort((a, b) => x.noms[b] - x.noms[a])[0]; };
  const l = [...par.values()].map((x) => ({ part: Math.round(x.part * 1000) / 1000, nom: nomDe(x), c: Math.hypot(moy(x)[1], moy(x)[2]), L: moy(x)[0] })).filter((x) => x.part > 0).sort((a, b) => b.part - a.part);
  // sur un uni, une nuance de gris de plus n'est que l'ombre du pli ; un carreau noir et gris, lui, s'écarte franchement en clarté
  const gris = (n) => /^(gris|noir|blanc)/.test(n), ombre = (x) => !contraste && gris(x.nom) && gris(l[0].nom) && !(Math.abs(x.L - l[0].L) > 28 && x.part >= 0.16);
  const forts = l.filter((x, i) => i === 0 || (!ombre(x) && x.part >= (/^gris/.test(x.nom) ? (contraste ? 0.2 : 0.16) : x.c > 25 ? 0.08 : 0.11)));
  if (forts.length >= 4) return { nom: 'multicolore', parts: l.map(({ nom, part }) => ({ nom, part })) };
  const noms = forts.map((x) => x.nom);
  return { nom: noms.length > 1 ? noms.slice(0, -1).join(', ') + ' et ' + noms[noms.length - 1] : noms[0], parts: l.map(({ nom, part }) => ({ nom, part })) };
}

module.exports = { composer, melange, ecrireMelanges, nommer, lireGroupes };
