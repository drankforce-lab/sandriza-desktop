'use strict';
/* LA COULEUR ÉGALE ET LE VÊTEMENT DROIT (2026-12-29, ses captures) — les vraies mesures du poste sur des vêtements dessinés, la vérité connue ;
   puis le vrai contrôle de qualité et les vraies consignes. Sans navigateur, sans réseau. */
const I = require('../src/moteur/images-controle'), Q = require('../src/moteur/domaines/import-photos-studio').interne;
let ko = 0, n = 0; const v = (nom, c, d) => { n++; if (!c) ko++; console.log((c ? '  ✓ ' : '  ✗ ') + nom + (c ? '' : ' → ' + JSON.stringify(d))); };
const W = 400, H = 600; let g = 9; const h = () => (g = (g * 16807) % 2147483647) / 2147483647 - 0.5;
const image = (f) => { const d = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = f(x, y); if (!c) continue; const b = h() * 10, p = (y * W + x) * 4; for (let k = 0; k < 3; k++) d[p + k] = c[k] + b; d[p + 3] = 255; } return d; };
const moy = (d, x0, y0, x1, y1) => { const s = [0, 0, 0]; let q = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const p = (y * W + x) * 4; for (let k = 0; k < 3; k++) s[k] += d[p + k]; q++; } return s.map((x) => Math.round(x / q)); };
const e = (a, b) => Math.max(...a.map((x, k) => Math.abs(x - b[k])));
const haut = (x, y) => x > 90 && x < 310 && y > 40 && y < 260, bas = (x, y) => y >= 260 && y < 570 && ((x > 110 && x < 195) || (x > 205 && x < 290));
{ // l'ensemble gris : le pantalon plus sombre et moins bleu
  const d = image((x, y) => (haut(x, y) ? [142, 147, 160] : (bas(x, y) ? [104, 105, 109] : null))), r = I.accorderPixels(d, W, H, { uni: true, couleurs: ['gris chiné'], reflets: false });
  const a = moy(r.data || d, 150, 80, 250, 220), b = moy(r.data || d, 130, 330, 180, 540);
  v('ensemble d’une couleur : le bas a la teinte du haut', r.change && e(a, b) <= 9, [a, b, r.pieces]);
  const s = I.accorderPixels(d, W, H, { uni: false }), t = moy(s.data || d, 130, 330, 180, 540); v('sans certitude, une pièce plus foncée reste plus foncée', t[1] < 118, t);
  const z = I.accorderPixels(image((x, y) => (haut(x, y) ? [240, 240, 238] : (bas(x, y) ? [30, 40, 90] : null))), W, H, { uni: false }); v('haut blanc, bas marine : rien ne change', !z.change, [z.part, z.ecart]); }
{ // la maille blanche et le reflet de peau
  const f = (x, y) => (!haut(x, y) ? null : (y < 110 && x > 150 && x < 250 ? [206, 172, 146] : [232, 231, 228])), d = image(f);
  let r = I.accorderPixels(d, W, H, { couleurs: ['blanc'] }), c = moy(r.data || d, 170, 60, 230, 95);
  v('reflet de peau sur du blanc : effacé, l’ombre reste', r.change && r.reflets > 5 && c[0] - c[2] < 12 && c[1] < 215, [c, r.reflets]);
  v('aucun bleu au bord du reflet', (() => { const q = moy(r.data, 135, 60, 149, 100); return q[2] - q[0] <= 4; })(), moy(r.data || d, 135, 60, 149, 100));
  r = I.accorderPixels(d, W, H, { couleurs: ['blanc', 'beige'] }); c = moy(r.data || d, 170, 60, 230, 95); v('un vrai empiècement beige annoncé : gardé', c[0] - c[2] > 45, c); }
{ const d = image((x, y) => (haut(x, y) ? [[200, 40, 40], [40, 80, 180], [240, 220, 60], [30, 130, 60], [240, 240, 240], [20, 20, 20]][(Math.floor(x / 22) + Math.floor(y / 22)) % 6] : null)), r = I.accorderPixels(d, W, H, {}); v('imprimé à plusieurs couleurs : rien ne change', !r.change, r.motif + r.part); }
{ const corps = (x, y) => (x > 130 && x < 270 && y > 80 && y < 460) || (x > 85 && x <= 130 && y > 95 && y < 430) || (x >= 270 && x < 315 && y > 95 && y < 430);
  const plie = (x, y) => (x > 130 && x < 270 && y > 80 && y < 460) || (x > 85 && x <= 130 && y > 95 && y < 430) || (x >= 270 && x < 380 && y > 95 && y < 260);
  const T = 5 * Math.PI / 180, penche = (x, y) => { const X = x - 200, Y = y - 270; return corps(X * Math.cos(T) + Y * Math.sin(T) + 200, -X * Math.sin(T) + Y * Math.cos(T) + 270); };
  const m = (f) => I.aplombPixels(image((x, y) => (f(x, y) ? [200, 200, 200] : null)), W, H), a = m(corps), b = m(plie), c = m(penche);
  v('vêtement droit : reconnu droit', a.symetrie > 0.95 && Math.abs(a.angle) < 1, a); v('bras plié : à redresser, et jamais tourné', b.symetrie < 0.84 && !(b.redresse >= 0.86), b); v('penché de 5° : l’angle est retrouvé', Math.abs(c.angle + 5) <= 1 && c.redresse > 0.93, c); }
v('un châle garde sa pose, une veste non', I.estDrape('shawl (Châle)') && I.estDrape('Écharpe rayée') && !I.estDrape('jacket (Veste en maille)') && !I.estDrape('dress (Robe à manches cape)'), 0);
{ const px = { largeur: 1500, hauteur: 2000, fondUni: 100, largeurRel: 80, hauteurRel: 90, nettete: 5, netteteOrig: 5, oL: 1000, oH: 1500 }, V = (x) => ({ ok: true, v: Object.assign({ formeConservee: 95, bordsPropres: true, couleurFidele: true, boite: [15, 10, 85, 90], net: true, plis: 'aucun' }, x) });
  const jg = (x, s) => Q.juger(px, null, V(x), null, 'fantome', s), dit = (q, c) => (q.controles.find((y) => y.cle === c) || {}).r;
  v('la pose du mannequin gardée : à refaire', jg({ poseGardee: true }, 0.8).verdict === 'non', jg({ poseGardee: true }, 0.8)); v('froissé : à refaire', jg({ plis: 'marques' }, 0.95).verdict === 'non', 0);
  v('droit et repassé : réussi', jg({}, 0.95).verdict === 'ok', jg({}, 0.95)); v('deux côtés différents : à regarder', dit(jg({}, 0.8), 'droit') === 'att', 0);
  v('la reprise dit ce qui n’allait pas', /straight/.test(Q.correctionDe(jg({ deTravers: true, plis: 'marques' }, 0.8))) && /steam/.test(Q.correctionDe(jg({ deTravers: true, plis: 'marques' }, 0.8))), 0);
  const L = (c2, m) => ({ groupes: [{ id: 'g', nom: 'Ensemble', ensemble: { pieces: [{ nom: 'Haut' }, { nom: 'Pantalon' }] } }], photos: [{ id: 'a', groupe: 'g', analyse: { couleurs: ['gris chiné'], motif: 'uni' }, studio: { geste: 'humain' } }, { id: 'b', groupe: 'g', analyse: { couleurs: c2, motif: m }, studio: { geste: 'humain' } }] }), u = (l) => Q.accordDe(l, l.photos[0]).uni;
  v('même couleur annoncée partout : pièces accordées ; sinon jamais', u(L(['gris chiné'], 'uni')) && !u(L(['noir'], 'uni')) && !u(L(['gris chiné'], 'rayures')), 0); }
{ // (2026-12-29, sa capture) LE VÊTEMENT PORTÉ prend la couleur de sa pièce : pantalon brun en haut, bleuté en bas
  const { teindrePixels } = require('../src/moteur/images-controle'), W = 200, H = 400, im = (f) => { const d = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = f(x, y); if (c) d.set([c[0], c[1], c[2], 255], (y * W + x) * 4); } return d; };
  const dans = (x, y) => x > 30 && x < 170 && y > 20 && y < 380, pli = (x) => (x % 40 < 6 ? -14 : 0), px = (d, x, y) => [...d.slice((y * W + x) * 4, (y * W + x) * 4 + 3)], pres = (a, b, t) => a.every((q, i) => Math.abs(q - b[i]) <= t);
  const piece = im((x, y) => (dans(x, y) ? [104, 108, 118].map((c) => c + pli(x)) : null)), or = (x, y) => Math.hypot(x - 100, y - 100) < 7;
  const porte = im((x, y) => (!dans(x, y) ? null : or(x, y) ? [205, 165, 70] : (y < 200 ? [103, 101, 99] : [90, 98, 116]).map((c) => c + pli(x)))), r = teindrePixels(porte, W, H, piece, W, H), z = r.data;
  v('teinte de la pièce, en haut comme en bas', r.change && pres(px(z, 60, 80), [104, 108, 118], 6) && pres(px(z, 60, 330), [104, 108, 118], 6), [r.motif, z && px(z, 60, 80), z && px(z, 60, 330)]);
  v('les plis restent', z && px(z, 60, 330)[1] - px(z, 82, 330)[1] > 9, z && [px(z, 60, 330), px(z, 82, 330)]); v('un bijou doré ne change pas de teinte', z && px(z, 100, 100)[0] - px(z, 100, 100)[2] > 100, z && px(z, 100, 100)); v('hors du vêtement : rien', z && z[3] === 0 && z[0] === 0, 0);
  v('une pièce à plusieurs couleurs : rien ne change', teindrePixels(porte, W, H, im((x, y) => (dans(x, y) ? (x < 100 ? [20, 20, 22] : [90, 120, 160]) : null)), W, H).motif === 'plusieurs_couleurs', 0);
  v('un masque trompé, trop loin : rien ne change', teindrePixels(porte, W, H, im((x, y) => (dans(x, y) ? [190, 30, 40] : null)), W, H).motif === 'trop_loin', 0); }
{ // (2026-12-29, sa capture) LES VUES D'UN MÊME VÊTEMENT : denim bleu de face, gris de côté
  const { accorderVuesPixels } = require('../src/moteur/images-controle'), W = 240, H = 320; let g = 7; const al = () => (g = (g * 16807) % 2147483647) / 2147483647;
  const im = (bas, denim, autre) => { const d = new Uint8ClampedArray(W * H * 4).fill(255); for (let y = 20; y < 300; y++) for (let x = 40; x < 200; x++) { const n = (al() - 0.5) * 22, c = x < 110 && y > 60 && y < 220 ? (Math.hypot(x - 75, y - 140) < 4 ? [205, 165, 70] : denim) : autre && y > 230 ? autre : bas, o = c === bas && x % 24 < 5 ? -45 : 0; d.set(c.map((v) => v + n + o), (y * W + x) * 4); } return d; };
  const zone = (d, x0, y0) => [0, 1, 2].map((k) => { let s = 0; for (let y = y0; y < y0 + 24; y++) for (let x = x0; x < x0 + 24; x++) s += d[(y * W + x) * 4 + k]; return Math.round(s / 576); }), pres = (a, b, t) => a.every((q, i) => Math.abs(q - b[i]) <= t);
  const BLANC = [214, 213, 210], BLEU = [112, 126, 150], GRIS = [100, 102, 105], J = (a, b) => accorderVuesPixels(a, W, H, b, W, H), cote = im(BLANC, GRIS), r = J(cote, im(BLANC, BLEU)), z = r.data;
  v('vue de côté grise : le denim prend le bleu de la face', r.change && pres(zone(z, 45, 180), BLEU, 9), [r.motif, r.tissus, r.face, z && zone(z, 45, 180)]);
  v('la maille blanche et ses plis ne bleuissent pas', z && pres(zone(z, 150, 100), zone(cote, 150, 100), 2) && z[(100 * W + 170) * 4] === cote[(100 * W + 170) * 4], z && zone(z, 150, 100)); v('un bouton doré et le fond restent', z && z[(140 * W + 75) * 4] - z[(140 * W + 75) * 4 + 2] > 90 && z[0] === 255, z && [...z.slice((140 * W + 75) * 4, (140 * W + 75) * 4 + 3)]);
  { const net = im(BLANC, GRIS); for (let y = 60; y < 220; y++) for (let x = 40; x < 110; x++) if ((x >> 3) % 3 === 0) { const p = (y * W + x) * 4; if (net[p] < 180) { net[p] -= 48; net[p + 1] -= 47; net[p + 2] -= 42; } }
    const q = J(net, im(BLANC, BLEU)); v('un denim net, à deux tons de gris : un seul tissu, accordé', q.change, [q.motif, q.tissus]); }
  v('un tissu noir ET un rouge, absents de face : laissés', !J(im(BLANC, [150, 40, 45], [30, 30, 34]), im(BLANC, BLEU)).change, 0);
  v('déjà pareilles : rien ne change', J(im(BLANC, BLEU), im(BLANC, BLEU)).motif === 'deja_pareilles', J(im(BLANC, BLEU), im(BLANC, BLEU)).motif);
  v('un dos tout blanc, sans denim : rien ne change', !J(im(BLANC, BLANC), im(BLANC, BLEU)).change, 0);
  v('un dos rouge et une face bleue : une autre couleur, laissée', !J(im(BLANC, [150, 40, 45]), im(BLANC, BLEU)).change, J(im(BLANC, [150, 40, 45]), im(BLANC, BLEU)).motif);
  v('un tissu de plus, qui n’est pas de face : laissé', !J(im(BLANC, BLEU, [40, 40, 42]), im(BLANC, BLEU)).change, 0); }
(async () => {   // LA PHOTOTHÈQUE : la vraie opération « accord », puis « appliquer », sur une photothèque de papier
  const PH = require('../src/moteur/photos-donnees'), PE = require('../src/moteur/produits-ecriture'), D = require('../src/moteur/donnees'), OP = require('../src/moteur/domaines/photos');
  const U = (x) => 'https://photos.exemple.test/' + x + '.webp', it = { id: 'a', code: 'A', name: 'a-studio', src: U('a'), result: U('a'), status: 'prête', faits: [], role: 'dos', rev: 0 }, fiche = { id: 'p1', name: 'Veste', colors: ['Blanc'], image: U('autre'), additionalImages: [U('a')] };
  let rend = null, vu = null, ecrit = null; const depots = [];
  PH.lire = () => ({ items: [it] }); PH.donneeLocale = async (c, u) => u; PH.persister = async () => {}; PH.menage = () => 0; PH.poserPoids = () => {}; PH.memoriser = () => {};
  PH.monterTout = async () => { ['src', 'result', 'transparent'].forEach((c) => { if (/^data:/.test(it[c] || '')) it[c] = U('neuve'); }); };
  PH.ecrireImagesProduit = async (c, id, f) => { ecrit = f(fiche); return { ok: true, patch: ecrit }; }; D.produits = () => [fiche]; D.produit = (m, id) => (id === 'p1' ? fiche : null);
  PE.deposerSiDonnee = async (c, d) => { depots.push(d); return U('deposee'); }; PE.effacerObjet = async () => {};
  const ctx = { session: async () => ({}), droit: async () => true, maintenant: () => 5, magasin: {}, etat: {}, images: { normaliser: async (d) => d, accorder: async (d, o) => { vu = o; return rend; } } };
  { // (2026-12-29, sa capture) le ROSE du mannequin noté « beige » : les autres vues tranchent
    const im = (n) => 'data:image/png;base64,' + n, ph = (id, c) => ({ id, groupe: 'g', analyse: { couleurs: c }, studio: { geste: 'fantome', etat: 'fait', resultat: { id: 'r' + id, apercu: im(id) } } });
    const lot = { groupes: [{ id: 'g', nom: 'Veste' }], photos: [ph('AAAA', ['beige', 'bleu']), ph('BBBB', ['blanc'])] }, li = PH.lireAvecMemoire; PH.lireAvecMemoire = () => ({ items: [] });
    const c2 = (rgb) => ({ images: { couleursLues: async () => ({ groupes: [{ rgb, part: 0.9 }] }) } }), a = (c) => Q.accordVu(c, lot, lot.photos[0]).then((x) => x.couleurs.join());
    const n = await a(c2([205, 207, 206])), b = await a(c2([205, 180, 150])); v('l’autre vue est blanche : le beige est un reflet', n === 'bleu,blanc,neutre', n); v('l’autre vue est beige aussi : c’est le tissu', b === 'beige,bleu,blanc', b);
    lot.photos.pop(); const seul = await a(c2([205, 207, 206])); v('une seule vue : l’analyse fait foi', seul === 'beige,bleu', seul); PH.lireAvecMemoire = li; }
  const go = () => OP['photos:traiter'](ctx, 'a', 'accord', {});
  rend = { motif: 'deja_egale', symetrie: 0.95 }; let r = await go(); v('photo en ordre : intacte, rien à annuler', r.ok && r.rien && !it.precedent && it.status === 'prête' && it.result === U('a'), r);
  v('les couleurs de la fiche et le dos guident la mesure', vu.couleurs[0] === 'Blanc' && vu.droit === true, vu);
  rend = { motif: 'decor' }; r = await go(); v('photo d’origine sur un décor : laissée, sans frais', r.rien && r.motif === 'decor' && !it.precedent, r);
  rend = { image: 'data:image/png;base64,AA', reflets: 12, symetrie: 0.8, transparent: false }; r = await go();
  v('corrigée : l’ancienne reste pour « Annuler », la pose est signalée', r.ok && !r.rien && r.mesures.aRedresser && it.result === U('neuve') && it.precedent && it.precedent.etat.result === U('a'), r);
  r = await OP['photos:appliquer'](ctx, 'a'); v('fiche à plusieurs images : seule la photo corrigée est remplacée', r.ok && ecrit && !ecrit.image && ecrit.additionalImages[0] === U('deposee'), [r, ecrit]);
  console.log(ko ? '✗ ACCORD DES PHOTOS : ' + ko + ' faute(s) sur ' + n : '✓ ACCORD DES PHOTOS : ' + n + ' contrôles'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('✗ ' + e.stack); process.exit(1); });
