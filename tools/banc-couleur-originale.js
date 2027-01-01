'use strict';
/* L'ORIGINAL A LE DERNIER MOT SUR LA COULEUR, ET LE RANGEMENT PATIENTE (2027-01-01) — sans navigateur ni réseau. */
const M = require('module'), CT = require('../src/moteur/images-controle');
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + (JSON.stringify(d) || '').slice(0, 400))); if (!c) ko++; };
// un satin : reflets et ombres en bandes, haut plus éclairé que le bas ; W × H points, hors du vêtement = transparent
const W = 240, H = 320, tissu = (base, lustre, bas) => { const d = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 40; x < 200; x++) { const p = (y * W + x) * 4, k = 1 + lustre * Math.sin(x / 7 + y / 40) - (y > H / 2 ? bas : 0); for (let c = 0; c < 3; c++) d[p + c] = base[c] * k; d[p + 3] = 255; } return d; };
const stat = (d) => { const r = [[], [], []]; for (let p = 0; p < d.length; p += 4) if (d[p + 3] > 200) for (let c = 0; c < 3; c++) r[c].push(d[p + c]); r.forEach((l) => l.sort((a, b) => a - b)); return { m: r.map((l) => l[l.length >> 1]), e: r[0][Math.floor(r[0].length * 0.9)] - r[0][Math.floor(r[0].length * 0.1)] }; };
const pres = (a, b) => Math.max(...a.m.map((x, i) => Math.abs(x - b.m[i])));
const orig = tissu([146, 124, 105], 0.32, 0.08), pale = tissu([163, 145, 127], 0.16, 0);
const accorde = CT.accorderPixels(tissu([146, 124, 105], 0.12, 0.3), W, H, { reflets: false, uni: true });
const O = stat(orig);
v('la panne : l’accord haut/bas écrase le lustre du satin', accorde.change && stat(accorde.data).e < O.e * 0.8 && stat(accorde.data).m[0] > 0, [O, accorde.change && stat(accorde.data)]);
for (const [n, d] of [['rendu pâle et mat', pale], ['satin après l’accord', accorde.data]]) { const z = CT.calerPixels(orig, d), s = z.data && stat(z.data); v(n + ' : couleur et lustre de l’original', z.change && pres(s, O) <= 5 && (Math.abs(s.e - O.e) < O.e * 0.2 || s.e > stat(d).e * 1.3) &&   /* contraste renforcé de 45 % au plus */ z.reste.clarte < 1.5 && z.reste.teinte < 1.5, [z.motif, z.reste, s, O]); }
v('déjà fidèle : rien ne change', CT.calerPixels(orig, orig).motif === 'deja_fidele');
const deux = tissu([150, 40, 40], 0.1, 0); for (let p = 0; p < deux.length / 2; p += 4) { deux[p] = 40; deux[p + 1] = 60; deux[p + 2] = 150; }
v('deux couleurs : pas de réglage d’un bloc', CT.calerPixels(deux, pale).motif === 'plusieurs_couleurs');
v('une tout autre teinte : dite, jamais forcée', CT.calerPixels(tissu([30, 60, 170], 0.1, 0), tissu([180, 60, 30], 0.1, 0)).motif === 'teinte_trop_loin');
(async () => {
  const l0 = M._load; M._load = function (n, ...r) { return n === './fal' ? { falAppel: async () => ({ image: 'masque' }) } : l0.call(this, n, ...r); };
  const DC = require('../src/moteur/decors'); let pose = [], z = { image: 'cale', avant: { clarte: 9, teinte: 5 }, reste: { clarte: 0, teinte: 0 } };
  const ctx = { images: { versJpeg: async (i) => i, isolerMasque: async (i) => ({ image: 'iso:' + i, part: 0.3 }), assortirCouleur: async () => ({ image: 'assorti', avant: 11, apres: 6 }), accorder: async () => ({ image: 'accorde' }), caler: async (a, b) => { pose.push('caler ' + a + ' ' + b); return z; }, poserDessus: async (i, d) => { pose.push(d); return { image: 'final:' + d }; } } };
  let r = await DC.couleurMannequin(ctx, ['orig'], 'rendu', ['all'], {}, { uni: true });
  v('le calage vient APRÈS l’accord, et c’est lui qui est posé', r.image === 'final:cale' && pose[0] === 'caler iso:orig accorde' && r.corrigee && !r.motif, [r, pose]);
  z = { motif: 'teinte_trop_loin', reste: { clarte: 9, teinte: 31 } }; r = await DC.couleurMannequin(ctx, ['orig'], 'rendu', ['all'], {}, { uni: true });
  v('un écart qui demeure : signalé, jamais accepté d’office', r.motif === 'couleur_ecart', r);
  // LE RANGEMENT : un dépôt refusé trois fois, puis accepté
  const src = require('fs').readFileSync(require('path').join(__dirname, '../src/moteur/domaines/studio.js'), 'utf8'), a = src.indexOf('async function rangerEncore('), b = src.indexOf('\n}\n', a) + 2;
  const it = { code: 'PH-1', src: 'data:image/png;base64,AA' }; let n = 0, refus = 'HTTP 502', attentes = [];
  const f = new Function('PH', 'PE', 'attendre', src.slice(a, b) + '; return rangerEncore;')({ lireAvecMemoire: () => ({ items: [it] }), persister: async () => true }, { deposer: async () => { if (++n < 4) throw new Error(refus); return 'https://photos.test/1'; } }, async (ms) => { attentes.push(ms); });
  let q = { code: 'PH-1' }; await f({}, q); v('serveur absent un moment : réessayé, rangé', q.rangee && it.src === 'https://photos.test/1' && !q.depotDetail && attentes.length === 3, [q, attentes]);
  it.src = 'data:image/png;base64,AA'; n = 0; refus = 'Fichier trop volumineux (max 20 Mo).'; attentes = []; q = { code: 'PH-1' }; await f({}, q); v('refus sans appel : dit tout de suite', !q.rangee && /volumineux/.test(q.depotDetail) && !attentes.length, [q, attentes]);
  console.log(ko ? '✗ ' + ko + ' faute(s)' : '✓ COULEUR DE L’ORIGINAL ET RANGEMENT : tout est juste'); process.exit(ko ? 1 : 0);
})();
