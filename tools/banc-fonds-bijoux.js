'use strict';
/* LES FONDS DES BIJOUX (2027-01-02) — cinq fonds fixes, jamais de blanc, un seul par produit. Vrais modules, relais simulés : aucun appel payant, aucun navigateur. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const FB = require('../src/moteur/fonds-bijoux'), ST = require('../src/moteur/domaines/studio'), PD = require('../src/moteur/photos-donnees');
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + String(JSON.stringify(d)).slice(0, 500))); if (!c) ko++; };
const D = 'data:image/png;base64,', ORIG = D + 'T1JJRw==', P1 = D + 'UFJFVQ==', P2 = D + 'UFJFRA==';
const IBJ = require('../src/moteur/images-bijou');
const monter = (items, o) => { const gens = [], poses = [], dets = []; o = o || {}; let k = 0;
  const ctx = { etat: {}, session: async () => true, droit: async () => true, maintenant: () => Date.now(), aleatoire: () => 0.5, magasin: { get: () => null, set() {} },
    images: { bijouPreparer: async () => ({ image: D + 'UFJFVA==' }), versJpeg: async (x) => x, bijouAccorder: async (d, r) => ({ image: r, largeur: 2048, hauteur: 2048, avant: 5, apres: 1 }),
      retirerFond: async () => (o.local ? { image: D + 'TE9DQQ==' } : { err: 'panne' }),
      bijouPoser: async (r, a, d) => { if (o.pose) return o.pose(a); poses.push({ r, a, d }); return { image: D + Buffer.from('POSE' + poses.length + '!').toString('base64'), largeur: 2048, hauteur: 2048, taches: o.taches || 0 }; } },
    post: async (ch, c) => { let j = { ok: true, image: D + 'REVU' }; if (ch === 'photoroom-proxy.php') { ctx.est = c; j = { ok: true, geste: 'bijou', coutMax: 0.154, coutModele: 0.15 }; }
      else if (/nano-banana/.test(c.modele)) { gens.push(c); j = { ok: true, image: k++ ? P2 : P1 }; } else { dets.push(c); if (o.det && dets.length > 1) j = { ok: false, error: 'panne' }; } return { json: j, httpOk: j.ok, status: j.ok ? 200 : 502 }; } };
  PD.lire = () => ({ items: items || [] }); PD.lireAvecMemoire = PD.lire; PD.persister = async () => {};
  return { ctx, gens, poses, dets, T: (x) => ST['studio:traiter'](ctx, Object.assign({ geste: 'bijou', image: ORIG, produitNom: 'Bague', prixAnnonce: 0.154 }, x)) }; };
const decor = (f) => require('../src/moteur/decors-bijoux/' + f + '.js');
(async () => {
  const noms = FB.FONDS; v('cinq fonds, aucun blanc', noms.length === 5 && noms.indexOf('blanc') < 0 && FB.valide('blanc') === '' && FB.duDecor('bijou_blanc') === '', noms);
  const socle = fs.readFileSync(path.join(__dirname, '../src/fenetres/socle.js'), 'utf8'), liste = [...socle.slice(socle.indexOf('var SZ_FONDS_BIJOU'), socle.indexOf('function szFondsBijou')).matchAll(/\['([a-z]+)', /g)].map((x) => x[1]);
  v('la liste affichée est celle du moteur', liste.join() === noms.join(), liste);
  v('un décor par fond, tous différents', noms.every((f) => /^data:image\/jpeg;base64,\/9j/.test(decor(f)) && decor(f).length > 40000) && new Set(noms.map(decor)).size === 5);
  for (const f of noms) { const m = monter(), r = await m.T({ fond: f }), q = m.gens[0].entree.prompt;
    v(f + ' : posé sur SON décor, consigne fidèle', r.ok && r.fond === f && r.decor === 'bijou_' + f && m.poses.length === 1 && m.poses[0].d === decor(f) && m.poses[0].r === P1 && /Pure white background/.test(q) && /line for line/.test(q) && /ONE metal colour/.test(q) && /coloured marker/.test(q) && !/stone at the same tilt/.test(q) && q.length < 4000, [r, q.length]); }
  { const m = monter(), r = await m.T({ fond: 'pierre' }); v('prix : la pose demandée au relais, la génération à son prix', m.ctx.est.pose === true && m.gens[0].prixAnnonce === 0.15 && m.dets.length === 2, [m.ctx.est, m.gens[0].prixAnnonce]); v('la couleur accordée reste sue', (await ST['studio:teinte'](m.ctx, { image: r.image, reference: ORIG })).dejaAccordee === true); }
  { const m = monter(), r = await m.T({ fond: 'blanc' }), r2 = await m.T({}); v('blanc demandé ou rien : pierre claire', r.fond === 'pierre' && r2.fond === 'pierre'); }
  { const m = monter(); await m.T({ fond: 'marbre', produit: 'p1' }); const b = await m.T({ fond: 'marbre', produit: 'p1' });
    v('2e photo : le même décor, et JAMAIS la 1re photo envoyée à l’IA', b.fond === 'marbre' && m.poses[1].d === m.poses[0].d && m.gens[1].entree.image_urls.length === 1, m.gens[1]);
    const c = await m.T({ fond: 'ardoise', produit: 'p1' }); v('autre fond demandé : celui du produit est gardé, et dit', c.fond === 'marbre' && c.fondGarde === true, c);
    const d = await m.T({ fond: 'ardoise', produit: 'p1', fondForce: true }), e = await m.T({ fond: 'pierre', produit: 'p1' }); v('changé exprès : les suivantes suivent', d.fond === 'ardoise' && e.fond === 'ardoise', [d.fond, e.fond]);
    const g = await m.T({ fond: 'satin', produit: 'p2' }); v('un autre produit garde son choix', g.fond === 'satin'); }
  { const m = monter(), l = await Promise.all([m.T({ fond: 'pierre', produit: 'p1' }), m.T({ fond: 'beige', produit: 'p1' })]); v('deux photos lancées ensemble : même fond', l.every((x) => x.fond === 'pierre'), l); }
  { const m = monter([{ id: 'i1', linkedId: 'p9', decor: 'bijou_satin', src: P1 }, { id: 'i2', linkedId: 'p9', decor: 'set_rose', src: P2 }]), r = await m.T({ fond: 'pierre', produit: 'p9' });
    v('photo faite un autre jour : son fond est repris', r.fond === 'satin', r); v('la fiche connaît ce fond', (await ST['studio:fondBijou'](m.ctx, 'p9')).fond === 'satin'); }
  { const m = monter(), r = await m.T({ fond: 'pierre' }), F = ST['studio:fondBijou'], a = await F(m.ctx, { image: r.image, fond: 'ardoise' }), b = await F(m.ctx, { image: a.image, fond: 'satin' });
    v('changer de fond : ni génération ni découpe de plus, toujours depuis le rendu d’origine', a.ok && b.ok && b.decor === 'bijou_satin' && m.gens.length === 1 && m.dets.length === 2 && m.poses.every((p) => p.r === P1) && m.poses[2].d === decor('satin'), [a, b]);
    v('image inconnue ou fond blanc : refusé', (await F(m.ctx, { image: 'x', fond: 'satin' })).motif === 'rendu_oublie' && (await F(m.ctx, { image: b.image, fond: 'blanc' })).ok === false); }
  { const m = monter(null, { det: true, local: true }), r = await m.T({ fond: 'pierre' }); v('découpe en ligne en panne : celle du poste prend la relève', r.ok && r.fond === 'pierre', r); }
  { const m = monter(null, { pose: () => ({ motif: 'decoupe_illisible' }) }), r = await m.T({ fond: 'pierre', produit: 'p1' }); v('pose impossible : l’image PAYÉE est rendue, et c’est dit', r.ok && r.image === P1 && r.sansDecor && !r.decor && /sans refaire le bijou/.test(r.upNote), r);
    m.ctx.images.bijouPoser = async () => ({ image: P2, largeur: 9, hauteur: 9 }); v('… et le fond se pose ensuite, sans régénérer', (await ST['studio:fondBijou'](m.ctx, { image: r.image, fond: 'beige' })).ok && m.gens.length === 1); }
  { const m = monter(null, { taches: 2 }), r = await m.T({ fond: 'pierre' }); v('reflets retirés : c’est dit', /Reflets dorés retirés/.test(r.upNote)); }
  { const L = [{ id: 'a', linkedId: 'n1', src: P1 }, { id: 'b', linkedId: 'n2', src: P1 }], m = monter(L), r = await ST['studio:fondLier'](m.ctx, { fond: 'marbre', produit: 'n1' }); v('produit créé de l’import : ses photos portent le fond', r.ok && r.photos === 1 && L[0].decor === 'bijou_marbre' && !L[1].decor, [r, L]); }
  // les pixels : 640 × 640, un fil doré et un fil argenté (clair et foncé), des taches au choix
  { const W = 640, N = W * W, OR = [205, 160, 60], fil = (taches, clair, fond) => { const R = new Uint8ClampedArray(N * 4).fill(255), A = new Uint8ClampedArray(N * 4);
      const rect = (x0, y0, x1, y1, c) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * W + x) * 4; R[i] = c[0]; R[i + 1] = c[1]; R[i + 2] = c[2]; A[i + 3] = 255; } };
      rect(100, 100, 540, 180, OR); rect(100, 300, 540, 360, clair); rect(100, 360, 540, 380, fond); for (const [x, y, c] of taches) rect(x, y, x + 20, y + 20, c || OR); return { R, A }; };
    const px = (R, x, y) => Array.from(R.slice((y * W + x) * 4, (y * W + x) * 4 + 3)), gris = (p) => Math.max(...p) - Math.min(...p) < 12, AR = [196, 188, 180], FO = [80, 76, 74];
    { const { R, A } = fil([[300, 320]], AR, FO), r = IBJ.nettoyerReflets(R, A, W, W); v('une tache dorée sur l’argent : retirée, l’or intact', r.taches === 1 && gris(px(R, 310, 330)) && gris(px(R, 200, 330)) && px(R, 310, 140).join() === OR.join(), [r, px(R, 310, 330)]); }
    { const { R, A } = fil([[150, 320], [250, 320], [350, 320], [450, 320]], AR, FO), r = IBJ.nettoyerReflets(R, A, W, W); v('quatre pastilles dorées : un motif voulu, intact', r.taches === 0 && px(R, 160, 330).join() === OR.join(), r); }
    { const { R, A } = fil([[300, 320]], [240, 232, 220], [225, 215, 200]), r = IBJ.nettoyerReflets(R, A, W, W); v('perle ou nacre : intacte', r.taches === 0 && px(R, 310, 330).join() === OR.join(), r); }
    { const { R, A } = fil([[300, 320], [200, 320, [40, 130, 80]]], AR, FO); IBJ.nettoyerReflets(R, A, W, W); v('une pierre verte garde sa couleur', px(R, 210, 330).join() === '40,130,80', px(R, 210, 330)); }
    { const { R, A } = fil([], AR, FO), Dk = new Uint8ClampedArray(N * 4).fill(60), i = (250 * W + 50) * 4; R[i] = R[i + 1] = R[i + 2] = 125; for (let x = 100; x < 540; x++) { const b = (99 * W + x) * 4; R[b] = R[b + 1] = R[b + 2] = 240; A[b + 3] = 128; }
      const r = IBJ.poserBijou(R, A, Dk, W, W); v('pose : décor derrière, ombre gardée, bijou intact', px(R, 20, 20).join() === '60,60,60' && R[i] === 30 && px(R, 300, 140).join() === OR.join() && R[3] === 255, [r, R[i]]); v('aucun liseré blanc au contour', R[(99 * W + 300) * 4 + 2] < 75, px(R, 300, 99)); }
    { const R = new Uint8ClampedArray(N * 4).fill(255), r = IBJ.poserBijou(R, new Uint8ClampedArray(N * 4), R.slice(), W, W); v('découpe vide : refusée', r.motif === 'decoupe_illisible'); }
    let e = ''; try { new vm.Script('(' + IBJ.POSER + ')'); } catch (x) { e = String(x); } v('la pose se lit dans la page d’images', !e, e); }
  // le contrôle de qualité n'exige pas un fond uni derrière un bijou posé sur un décor
  const IS = require('../src/moteur/domaines/import-photos-studio').interne || {};
  if (IS.juger) { const px = { largeur: 2048, hauteur: 2048, fondUni: 20, hauteurRel: 99, largeurRel: 99, coupe: true, nettete: 1, netteteOrig: 9 };
    v('décor : ni fond uni ni cadrage exigés ; blanc : toujours', !IS.juger(px, null, null, null, 'bijou', null, true).controles.some((c) => /fond|cadrage|nettete/.test(c.cle)) && IS.juger(px, null, null, null, 'bijou', null, false).controles.some((c) => c.cle === 'fond')); } else v('juger exporté', false);
  // les quatre fenêtres : leur script se lit, et la liste y est
  for (const f of ['import', 'studio', 'produit', 'import-photos']) { const fab = Object.values(require('../src/fenetres/' + f + '.js')).find((x) => typeof x === 'function'); let h = '', e = ''; try { h = String(fab('')); } catch (x) { e = String(x); }
    for (const s of h.matchAll(/<script>([\s\S]*?)<\/script>/g)) try { new vm.Script(s[1]); } catch (x) { e = String(x); }
    v('fenêtre ' + f + ' : script lisible, fonds présents', !e && /function szFondsBijou/.test(h), e); }
  const main = fs.readFileSync(path.join(__dirname, '../src/main.js'), 'utf8'); v('opérations permises par la coquille', /'studio:fondBijou'/.test(main) && /'studio:fondLier'/.test(main));
  console.log(ko ? '\n✗ ' + ko + ' ÉCHEC(S)' : '\nTOUT EST BON'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
