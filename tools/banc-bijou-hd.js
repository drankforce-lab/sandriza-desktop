'use strict';
/* LE BIJOU EN HD (2026-12-31) — le vrai studio:traiter, le vrai accord de couleur ; relais simulés, aucun appel payant, aucun navigateur.
   node tools/banc-bijou-hd.js */
const vm = require('vm'), fs = require('fs'), path = require('path');
const B = require('../src/moteur/images-bijou'), ST = require('../src/moteur/domaines/studio');
let ko = 0, n = 0; const v = (quoi, ok, dit) => { n++; if (!ok) { ko++; console.log('  ✗ ' + quoi + (dit !== undefined ? ' — ' + JSON.stringify(dit) : '')); } else console.log('  ✓ ' + quoi); };
// une image unie en dégradé de clarté, dans une couleur donnée ; un fond blanc et une ombre grise sur la moitié du bas
const W = 200, H = 200, bijou = (c, fond) => { const p = new Uint8ClampedArray(W * H * 4); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
  const dedans = y < 100, k = 0.55 + 0.45 * x / W, q = dedans ? c.map((u) => u * k) : (y > 180 ? [205, 203, 200] : [255, 255, 255]); p[i] = q[0]; p[i + 1] = q[1]; p[i + 2] = q[2]; p[i + 3] = dedans || fond ? 255 : 0; } return p; };
const OR = [230, 180, 60], PALE = [232, 192, 110], ARGENT = [200, 202, 205];
{ const S = bijou(OR), R = bijou(PALE, true), a = B.accorderMetal(S, R); v('or trop pâle : ramené à l’original', !a.motif && a.avant > 10 && a.apres < 4, a);
  const i = (150 * W + 50) * 4, o = (190 * W + 50) * 4; v('fond blanc et ombre intacts', R[i] === 255 && R[i + 2] === 255 && R[o] === 205 && R[o + 2] === 200, [R[i], R[o]]); }
{ const R = bijou(ARGENT, true), avant = Buffer.from(R).toString('hex'), a = B.accorderMetal(bijou(ARGENT), R); v('argent : aucune correction', a.motif === 'sans_teinte_dominante' && Buffer.from(R).toString('hex') === avant, a); }
{ const P = new Uint8ClampedArray(800 * 800 * 4), pose = (x0, y0, x1, y1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) P[(y * 800 + x) * 4 + 3] = 255; };
  v('rien de détouré : photo entière', B.carreBijou(P, 800, 800) === null);
  pose(230, 180, 530, 480); const c = B.carreBijou(P, 800, 800); v('petit bijou : recadré autour, dans la photo', c && c.x <= 230 && c.y <= 180 && c.x + c.c >= 530 && c.y + c.c >= 480 && c.x + c.c <= 800 && c.c < 450, c);
  pose(5, 5, 795, 795); v('bijou déjà plein cadre : photo entière', B.carreBijou(P, 800, 800) === null); }
const D = 'data:image/png;base64,', ORIG = D + 'T1JJRw==', RENDU = D + 'UkVORFU=', DET = D + 'REVU';
function monter(o) {
  const envois = [];
  const ctx = { etat: {}, session: async () => true, droit: async () => true, maintenant: () => Date.now(), magasin: { get: () => null, set() {} },
    images: { bijouPreparer: async (a, d) => ({ image: D + 'UFJFVA==', recadre: !!d, vu: d }), versJpeg: async (x) => x, bijouPoser: async (r) => ({ image: r, largeur: 2048, hauteur: 2048, taches: 0 }), bijouAccorder: async (d, r) => (o.accord ? o.accord(d, r) : { image: D + 'RklOSQ==', largeur: 2048, hauteur: 2048, avant: 8.5, apres: 1.8 }) },
    post: async (chemin, c) => { envois.push([chemin, c]); const j = chemin === 'photoroom-proxy.php' ? (o.est || { ok: true, geste: 'bijou', coutMin: 0.152, coutMax: 0.152 })
      : c.modele === 'fal-ai/nano-banana-pro/edit' ? (o.gen || { ok: true, image: RENDU }) : (o.det || { ok: true, image: DET }); return { json: j, httpOk: j.ok !== false, status: j.ok === false ? 502 : 200 }; } };
  return { ctx, envois, gen: () => envois.filter((e) => e[1].modele === 'fal-ai/nano-banana-pro/edit') };
}
(async () => {
  const T = ST['studio:traiter'];
  { const m = monter({}), r = await T(m.ctx, { geste: 'bijou', image: ORIG, produitNom: 'Bague ouverte sculpturale', prixAnnonce: 0.152, produit: 'p1' }), g = m.gen();
    v('un essai = UNE génération', r.ok && g.length === 1, r); v('la photo recadrée part seule', g[0][1].entree.image_urls.length === 1);
    v('le prix annoncé au relais est celui de la génération', g[0][1].prixAnnonce === 0.15, g[0][1].prixAnnonce); v('le nom du bijou est dit', /Bague ouverte sculpturale/.test(g[0][1].entree.prompt));
    v('l’image accordée revient', r.image === D + 'RklOSQ==' && r.largeur === 2048 && r.couleurCorrigee.apres === 1.8);
    v('la fiche ne crie pas à l’écart de couleur', (await ST['studio:teinte'](m.ctx, { image: r.image, reference: ORIG })).meme === true); }
  { const m = monter({}); await T(m.ctx, { geste: 'bijou', image: ORIG, correction: 'les gouttes se touchent', precedent: RENDU }); const e = m.gen()[0][1].entree;
    v('correction : l’original d’abord, puis l’essai', e.image_urls.length === 2 && e.image_urls[1] === RENDU && /les gouttes se touchent/.test(e.prompt) && /IMAGE 1 is the real/.test(e.prompt)); }
  { const m = monter({ est: { ok: true, geste: 'bijou', coutMax: 0.302 } }), r = await T(m.ctx, { geste: 'bijou', image: ORIG, prixAnnonce: 0.152 }); v('prix changé : rien ne part', r.motif === 'prix_change' && r.prixReel === 0.302 && m.envois.length === 1, r); }
  { const m = monter({ est: { ok: true, geste: 'fantome', coutMax: 0.067 } }), r = await T(m.ctx, { geste: 'bijou', image: ORIG }); v('serveur pas à jour : rien ne part', r.motif === 'bijou_indisponible' && m.envois.length === 1, r); }
  { const m = monter({ est: { ok: true, geste: 'bijou', coutMax: 0.152, depasse: true } }), r = await T(m.ctx, { geste: 'bijou', image: ORIG }); v('plafond : rien ne part', r.motif === 'plafond' && m.envois.length === 1); }
  { const m = monter({ det: { ok: false, error: 'panne' } }), r = await T(m.ctx, { geste: 'bijou', image: ORIG }); v('détourage en panne : la photo part entière', r.ok && m.gen().length === 1, r); }
  { const m = monter({ accord: () => ({ err: 'panne' }) }), r = await T(m.ctx, { geste: 'bijou', image: ORIG }); v('couleur en panne : l’image PAYÉE est rendue, et c’est dit', r.ok && r.image === RENDU && /à vérifier/.test(r.upNote), r); }
  { const m = monter({ gen: { ok: false, error: 'Crédit épuisé' } }), r = await T(m.ctx, { geste: 'bijou', image: ORIG }); v('échec : dit, jamais relancé tout seul', !r.ok && r.detail === 'Crédit épuisé' && m.gen().length === 1, r); }
  // les scripts injectés dans la page d'images, et la page du Studio rendue, se lisent
  for (const k of ['PREPARER', 'ACCORDER']) { let ok = true; try { new vm.Script('(' + B[k] + ')'); } catch (e) { ok = String(e); } v('script ' + k + ' lisible', ok === true, ok); }
  const src = fs.readFileSync(path.join(__dirname, '../src/fenetres/studio.js'), 'utf8');
  v('la quatrième voie est dans le Studio, sans ambiance exigée', /cle: 'bijou'/.test(src) && /!!PRESET \|\| sansAmbiance\(\)/.test(src));
  console.log(ko ? '\n✗ ' + ko + ' échec(s) sur ' + n : '\n✓ BIJOU HD : ' + n + ' vérifications justes'); process.exit(ko ? 1 : 0);
})();
