'use strict';
/* (2026-12-28) LA COULEUR DES FICHES IMPORTÉES : lue sur la photo principale, mélanges compris — les vraies opérations. */
const IP = require('../src/moteur/domaines/import-photos').interne;
let ko = 0; const j = JSON.stringify, v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + j(d))); if (!c) ko++; };
const base = { id: 'L', etape: 'studio_fini', groupes: ['a', 'b', 'c', 'd'].map((id) => ({ id, nom: 'Cape', categorie: 'manteaux', couleur: 'brun' })),
  photos: ['a', 'b', 'c', 'd'].map((g, i) => ({ id: 'p' + g, ordre: i + 1, groupe: g, role: 'face', apercu: 'https://x/' + g })).concat([{ id: 'pa2', ordre: 9, groupe: 'a', role: 'dos', apercu: 'https://x/a2' }]) };
let disque = j({ lots: [base] });
const N = [[25, 23, 21], 0.6], B = [[110, 80, 60], 0.4], R = [[200, 40, 45], 1];
const vues = { 'https://x/a': [N, B], 'https://x/a2': [R], 'https://x/b': [R], 'https://x/c': 'panne', 'https://x/d': null };
let lectures = 0;
Object.assign(IP, { garde: (c, f) => f(), lire: () => JSON.parse(disque), trouver: (x, id) => x.lots.find((l) => l.id === id), ecrire: (c, o) => { disque = j(o); }, jpegDe: async (c, p) => p.apercu });
const F = require('../src/moteur/domaines/import-photos-fiche');
const m = new Map([['elg_inv_meta', '{}'], ['elg_products', '[]']]);
const ctx = { etat: {}, maintenant: () => 1, magasin: { get: (k) => (m.has(k) ? m.get(k) : null), set: (k, x) => m.set(k, x), del: (k) => m.delete(k) },
  images: { couleursLues: async (u) => { lectures++; const g = vues[u]; if (g === 'panne') throw new Error('panne'); return { groupes: g && g.map(([rgb, part]) => ({ rgb, part })) }; } } };
(async () => {
  let r = await F['importphotos:fichesPlan'](ctx, 'L');
  const c = (g) => r.lot.fiches[g].couleurs[0], ctl = (g) => r.etat[g].controles.find((x) => x.cle === 'couleur');
  v('la cape brune à motif noir : « noir et brun »', c('a') === 'noir et brun' && r.lot.fiches.a.sources.couleurs === 'photos', r.lot.fiches.a);
  v('sa pastille coupée en deux part à la fenêtre', /^linear-gradient\(135deg/.test(r.teintes['noir et brun']), r.teintes);
  v('un mélange de couleurs connues n’est pas un avertissement', ctl('a').r === 'ok', ctl('a'));
  v('la fiche qui part porte le mélange', j(F.interne.versSaisie(r.lot, r.lot.fiches.a).colors) === '["noir et brun"]');
  v('une couleur unie', c('b') === 'rouge', c('b'));
  v('photo illisible ou sans couleur nette : celle du regroupement reste', c('c') === 'brun' && c('d') === 'brun', [c('c'), c('d')]);
  lectures = 0; r = await F['importphotos:fichesPlan'](ctx, 'L');
  v('une photo déjà lue ne se relit pas ; la panne se réessaie', lectures === 1, lectures);
  r = await F['importphotos:ficheModifier'](ctx, 'L', 'a', { principale: 'pa2' }); v('photo principale changée : couleur relue', c('a') === 'rouge', c('a'));
  r = await F['importphotos:ficheModifier'](ctx, 'L', 'a', { couleur: 'vert' }); r = await F['importphotos:ficheModifier'](ctx, 'L', 'a', { principale: 'pa' }); r = await F['importphotos:fichesPlan'](ctx, 'L');
  v('une couleur choisie ne change plus', c('a') === 'vert' && r.lot.fiches.a.saisi.couleurs, r.lot.fiches.a);
  r = await F['importphotos:ficheModifier'](ctx, 'L', 'a', { couleur: '@photo' }); v('« Détecter sur la photo » la relit', c('a') === 'noir et brun' && r.couleurLue === true, [c('a'), r.couleurLue]);
  r = await F['importphotos:ficheModifier'](ctx, 'L', 'd', { couleur: '@photo' }); v('rien de net : dit, et la couleur reste', c('d') === 'brun' && r.couleurLue === false, [c('d'), r.couleurLue]);
  console.log(ko ? '✗ ' + ko + ' faute(s)' : '✓ COULEUR DES FICHES IMPORTÉES : tout est juste'); process.exit(ko ? 1 : 0);
})();
