'use strict';
/* LES FONDS DES BIJOUX (2027-01-02) — socles et buste de velours, jamais de blanc, un seul par produit. Vrais modules, relais simulés : aucun appel payant, aucun navigateur. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const FB = require('../src/moteur/fonds-bijoux'), ST = require('../src/moteur/domaines/studio'), PD = require('../src/moteur/photos-donnees');
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + String(JSON.stringify(d)).slice(0, 500))); if (!c) ko++; };
const D = 'data:image/png;base64,', ORIG = D + 'T1JJRw==', P1 = D + 'UFJFVQ==', P2 = D + 'UFJFRA==';
const IBJ = require('../src/moteur/images-bijou');
const monter = (items, o) => { const gens = [], poses = [], dets = []; o = o || {}; let k = 0;
  const ctx = { etat: {}, session: async () => true, droit: async () => true, maintenant: () => Date.now(), aleatoire: () => 0.5, magasin: { get: () => null, set() {} },
    images: { bijouPreparer: async () => ({ image: D + 'UFJFVA==' }), versJpeg: async (x) => x, bijouAccorder: async (d, r) => ({ image: r, largeur: 2048, hauteur: 2048, avant: 5, apres: 1 }),
      bijouCadrer: async (r, v, sc) => { ctx.cadre = [v, sc]; return o.cadre ? o.cadre() : { image: r, largeur: 2048, hauteur: 2048 }; },
      retirerFond: async () => (o.local ? { image: D + 'TE9DQQ==' } : { err: 'panne' }),
      bijouPoser: async (r, a, d) => { if (o.pose) return o.pose(a); poses.push({ r, a, d }); return { image: D + Buffer.from('POSE' + poses.length + '!').toString('base64'), largeur: 2048, hauteur: 2048, taches: o.taches || 0, contraste: o.contraste ? o.contraste(d) : 50 }; } },
    post: async (ch, c) => { let j = { ok: true, image: D + 'REVU' }; if (ch === 'photoroom-proxy.php') { ctx.est = c; j = { ok: true, geste: 'bijou', coutMax: 0.154, coutModele: 0.15 }; }
      else if (/nano-banana/.test(c.modele)) { gens.push(c); j = { ok: true, image: k++ ? P2 : P1 }; } else { dets.push(c); if (o.det && dets.length > 1) j = { ok: false, error: 'panne' }; } return { json: j, httpOk: j.ok, status: j.ok ? 200 : 502 }; } };
  PD.lire = () => ({ items: items || [] }); PD.lireAvecMemoire = PD.lire; PD.persister = async () => {};
  return { ctx, gens, poses, dets, T: (x) => ST['studio:traiter'](ctx, Object.assign({ geste: 'bijou', image: ORIG, produitNom: 'Bague', prixAnnonce: 0.154 }, x)) }; };
const ctxCadre = (m) => m.ctx.cadre && m.ctx.cadre[1];
const decor = (f) => require('../src/moteur/decors-bijoux/' + f + '.js');
(async () => {
  const noms = FB.FONDS; v('cinq socles, un buste et un coussin, ni blanc ni vert', noms.length === 7 && noms.indexOf('vert') < 0 && noms.indexOf('blanc') < 0 && FB.valide('blanc') === '' && FB.duDecor('bijou_blanc') === '', noms);
  const socle = fs.readFileSync(path.join(__dirname, '../src/fenetres/socle.js'), 'utf8'), liste = [...socle.slice(socle.indexOf('var SZ_FONDS_BIJOU'), socle.indexOf('function szFondsBijou')).matchAll(/\['([a-z]+)', /g)].map((x) => x[1]);
  v('la liste affichée est celle du moteur, l’automatique d’abord', liste.join() === ['auto'].concat(noms).join(), liste);
  v('un décor par fond, tous différents', noms.every((f) => /^data:image\/jpeg;base64,\/9j/.test(decor(f)) && decor(f).length > 40000) && new Set(noms.map(decor)).size === 7);
  for (const f of FB.SOCLES) { const m = monter(), r = await m.T({ fond: f }), q = m.gens[0].entree.prompt;
    v(f + ' : posé sur SON décor, consigne fidèle', r.ok && r.fond === f && r.decor === 'bijou_' + f && m.poses.length === 1 && m.poses[0].d === decor(f) && m.poses[0].r === P1 && /Pure white background/.test(q) && /line for line/.test(q) && /ONE metal colour/.test(q) && /coloured marker/.test(q) && !/stone at the same tilt/.test(q) && q.length < 4000, [r, q.length]); }
  { const m = monter(), r = await m.T({ fond: 'noir' }); v('prix : la pose demandée au relais, la génération à son prix', m.ctx.est.pose === true && m.gens[0].prixAnnonce === 0.15 && m.dets.length === 2, [m.ctx.est, m.gens[0].prixAnnonce]); v('la couleur accordée reste sue', (await ST['studio:teinte'](m.ctx, { image: r.image, reference: ORIG })).dejaAccordee === true); }
  { const m = monter(), r = await m.T({ fond: 'blanc' }), r2 = await m.T({}); v('blanc demandé ou rien : socle noir', r.fond === 'noir' && r2.fond === 'noir'); }
  { const m = monter(), T = (n, x) => m.T(Object.assign({ produitNom: n }, x)); const a = await T('Parure dorée émaillée', { produit: 'c1' }), e = m.gens[0].entree;
    v('parure : sur le buste, NOTRE buste vide en image 2, sans socle', a.fond === 'buste' && a.decor === 'bijou_buste' && e.image_urls.length === 2 && e.image_urls[1] === decor('buste') && /empty velvet/.test(e.prompt) && /all the way around/.test(e.prompt) && /Parure dorée/.test(e.prompt) && e.prompt.length < 4000 && !m.poses.length && m.dets.length === 1 && /comparez le pendentif/.test(a.upNote), [a, e.prompt.length]);
    const b = await T('Photo 2', { produit: 'c1', fond: 'auto' }); v('2e photo de la parure : le buste aussi', b.fond === 'buste');
    const c = await T('Bijou 5601060', { collier: true }), d = await T('Bague ondulée', { fond: 'auto' }), f = await T('Collier fin', { fond: 'ivoire' }), h = await T('Boucles d’oreilles chaîne'), i = await T('Sac à chaîne'); v('reconnu par l’IA sans le nom ; les autres sur socle ; un choix exprès passe', [c, d, f, h, i].map((x) => x.fond).join() === 'buste,noir,ivoire,noir,noir', [c, d, f, h, i].map((x) => x.fond));
    const g = await T('Collier', { correction: 'chaîne trop grosse', precedent: a.image }), k = m.gens[m.gens.length - 1].entree; v('correction sur le buste : l’essai en image 2', g.ok && k.image_urls.length === 2 && k.image_urls[1] !== decor('buste') && /previous attempt/.test(k.prompt) && /chaîne trop grosse/.test(k.prompt), k.prompt);
    const z = await T('Bracelet de billes dorées', { produit: 'b1' }), y = m.gens[m.gens.length - 1].entree, w = await T('Bijou', { bracelet: true }), u = await T('Chaîne de cheville dorée'), t = await T('Parure collier et bracelet'), b2 = await T('Photo 2', { produit: 'b1' });
    v('bracelet et cheville : sur NOTRE coussin vide ; parure avec bracelet : sur le buste', [z, w, u, t, b2].map((x) => x.fond).join() === 'coussin,coussin,coussin,buste,coussin' && y.image_urls[1] === decor('coussin') && /bracelet cushion/.test(y.prompt) && y.prompt.length < 4000 && /breloques/.test(z.upNote), [[z, w, u, t, b2].map((x) => x.fond), y.prompt.length]);
    await T('Jonc', { produit: 'b3', correction: 'trop mince', precedent: z.image }); const x3 = m.gens[m.gens.length - 1].entree; v('correction sur le coussin', /previous attempt on our velvet bracelet cushion/.test(x3.prompt) && ctxCadre(m) === 'coussin', x3.prompt.slice(0, 300));
    { const n2 = monter(null, { cadre: () => ({ err: 'panne' }) }), q = await n2.T({ produitNom: 'Collier' }); v('cadrage en panne : l’image payée est rendue entière', q.ok && q.image === P1 && q.fond === 'buste', q); }
    const F = ST['studio:fondBijou']; v('buste ↔ socle : demande une génération, et c’est dit', (await F(m.ctx, { image: d.image, fond: 'buste' })).motif === 'buste' && (await F(m.ctx, { image: a.image, fond: 'noir', produit: 'c1' })).motif === 'buste'); }
  { const faible = { contraste: (d) => (d === decor('noir') ? 8 : d === decor('ivoire') ? 50 : 12) }, m = monter(null, faible), a = await m.T({}), b = await m.T({ fond: 'noir' }), c = await ST['studio:fondBijou'](m.ctx, { image: b.image, fond: 'gris' });
    v('automatique : un bijou que le noir avale passe sur l’ivoire', a.fond === 'ivoire' && a.decor === 'bijou_ivoire' && m.gens.length === 2 && !/peu ressortir/.test(a.upNote), a); v('couleur choisie qui le dessert : gardée, et dite', b.fond === 'noir' && /peu ressortir/.test(b.upNote) && c.faible === true, [b, c]); }
  v('les fonds de la 9.5.43 mènent au socle le plus proche', FB.duDecor('bijou_pierre') === 'ivoire' && FB.duDecor('bijou_ardoise') === 'noir' && FB.duDecor('bijou_vert') === '');
  { const m = monter(); await m.T({ fond: 'marbre', produit: 'p1' }); const b = await m.T({ fond: 'marbre', produit: 'p1' });
    v('2e photo : le même décor, et JAMAIS la 1re photo envoyée à l’IA', b.fond === 'marbre' && m.poses[1].d === m.poses[0].d && m.gens[1].entree.image_urls.length === 1, m.gens[1]);
    const c = await m.T({ fond: 'gris', produit: 'p1' }); v('autre fond demandé : celui du produit est gardé, et dit', c.fond === 'marbre' && c.fondGarde === true, c);
    const d = await m.T({ fond: 'gris', produit: 'p1', fondForce: true }), e = await m.T({ fond: 'noir', produit: 'p1' }); v('changé exprès : les suivantes suivent', d.fond === 'gris' && e.fond === 'gris', [d.fond, e.fond]);
    const g = await m.T({ fond: 'ivoire', produit: 'p2' }); v('un autre produit garde son choix', g.fond === 'ivoire'); }
  { const m = monter(), l = await Promise.all([m.T({ fond: 'noir', produit: 'p1' }), m.T({ fond: 'beige', produit: 'p1' })]); v('deux photos lancées ensemble : même fond', l.every((x) => x.fond === 'noir'), l); }
  { const m = monter([{ id: 'i1', linkedId: 'p9', decor: 'bijou_ivoire', src: P1 }, { id: 'i2', linkedId: 'p9', decor: 'set_rose', src: P2 }]), r = await m.T({ fond: 'noir', produit: 'p9' });
    v('photo faite un autre jour : son fond est repris', r.fond === 'ivoire', r); v('la fiche connaît ce fond', (await ST['studio:fondBijou'](m.ctx, 'p9')).fond === 'ivoire'); }
  { const m = monter(), r = await m.T({ fond: 'noir' }), F = ST['studio:fondBijou'], a = await F(m.ctx, { image: r.image, fond: 'gris' }), b = await F(m.ctx, { image: a.image, fond: 'ivoire' });
    v('changer de fond : ni génération ni découpe de plus, toujours depuis le rendu d’origine', a.ok && b.ok && b.decor === 'bijou_ivoire' && m.gens.length === 1 && m.dets.length === 2 && m.poses.every((p) => p.r === P1) && m.poses[2].d === decor('ivoire'), [a, b]);
    v('image inconnue ou fond blanc : refusé', (await F(m.ctx, { image: 'x', fond: 'ivoire' })).motif === 'rendu_oublie' && (await F(m.ctx, { image: b.image, fond: 'blanc' })).ok === false); }
  { const m = monter(null, { det: true, local: true }), r = await m.T({ fond: 'noir' }); v('découpe en ligne en panne : celle du poste prend la relève', r.ok && r.fond === 'noir', r); }
  { const m = monter(null, { pose: () => ({ motif: 'decoupe_illisible' }) }), r = await m.T({ fond: 'noir', produit: 'p1' }); v('pose impossible : l’image PAYÉE est rendue, et c’est dit', r.ok && r.image === P1 && r.sansDecor && !r.decor && /sans refaire le bijou/.test(r.upNote), r);
    m.ctx.images.bijouPoser = async () => ({ image: P2, largeur: 9, hauteur: 9 }); v('… et le fond se pose ensuite, sans régénérer', (await ST['studio:fondBijou'](m.ctx, { image: r.image, fond: 'beige' })).ok && m.gens.length === 1); }
  { const m = monter(null, { taches: 2 }), r = await m.T({ fond: 'noir' }); v('reflets retirés : c’est dit', /Reflets dorés retirés/.test(r.upNote)); }
  { const L = [{ id: 'a', linkedId: 'n1', src: P1 }, { id: 'b', linkedId: 'n2', src: P1 }], m = monter(L), r = await ST['studio:fondLier'](m.ctx, { fond: 'marbre', produit: 'n1' }); v('produit créé de l’import : ses photos portent le fond', r.ok && r.photos === 1 && L[0].decor === 'bijou_marbre' && !L[1].decor, [r, L]); }
  { const N = 256, uni = () => new Uint8ClampedArray(N * N * 4).fill(170), rect = (P, x0, y0, x1, y1) => { for (let y = Math.round(y0 * N); y < y1 * N; y++) for (let x = Math.round(x0 * N); x < x1 * N; x++) { const i = (y * N + x) * 4; P[i] = 60; P[i + 1] = 60; P[i + 2] = 60; } return P; }, C = (P) => IBJ.cadreVelours(P, uni(), N, 'buste');
    const seul = C(rect(uni(), 0.4, 0.55, 0.5, 0.75)), boucles = C(rect(rect(uni(), 0.4, 0.55, 0.5, 0.75), 0.7, 0.7, 0.78, 0.78)), petites = C(rect(rect(uni(), 0.4, 0.55, 0.5, 0.75), 0.74, 0.74, 0.79, 0.77)), long = C(rect(uni(), 0.4, 0.5, 0.5, 0.88));
    v('collier seul : cadre serré qui contient tout le pendentif', seul && seul.y + seul.c > 0.77 && seul.x < 0.38 && seul.y >= 0, seul); v('boucles sur le petit socle, même petites : photo entière', boucles === null && petites === null, [boucles, petites]); v('sautoir trop long : photo entière', long === null, long); v('rien de lisible : photo entière', C(uni()) === null);
    for (const k of ['CADRER', 'POSER']) { let e = ''; try { new vm.Script('(' + IBJ[k] + ')'); } catch (x) { e = String(x); } v(k + ' se lit dans la page d’images', !e, e); } }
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
    { const { R, A } = fil([[300, 320]], [40, 150, 70], [30, 110, 50]), r = IBJ.nettoyerReflets(R, A, W, W); v('or et pierre verte, sans argent : rien n’est retiré', r.taches === 0, r); }
    { const { A, R } = fil([], AR, FO), P = R.map((x, i) => (i % 4 === 3 ? A[i] : x)), uni = (c) => { const D = new Uint8ClampedArray(N * 4); for (let i = 0; i < N * 4; i += 4) { D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = 255; } return D; }, c = (x) => IBJ.contrasteBijou(P, uni(x), W, W);
      v('contraste : le noir fait ressortir or et argent, un gris argent les noie', c([18, 18, 18]) > 40 && c([190, 184, 178]) < 20, [c([18, 18, 18]), c([190, 184, 178])]); v('boîte du bijou', JSON.stringify(IBJ.boiteBijou(A, W, W)) === '{"x":100,"y":100,"w":440,"h":280}', IBJ.boiteBijou(A, W, W)); }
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
