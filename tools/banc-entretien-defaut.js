'use strict';
/* COMPOSITION, ENTRETIEN ET ENTREPÔT DES FICHES IMPORTÉES (2026-12-27) — les vraies opérations. */
const IP = require('../src/moteur/domaines/import-photos').interne;
let ko = 0; const j = JSON.stringify, v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + j(d))); if (!c) ko++; };
const noms = { a: ['robes', 'Robe satinée'], b: ['pantalons', 'Jean droit'], c: ['hauts', 'Haut'], d: ['accessoires', 'Collier'], e: ['manteaux', 'Veste en cuir'], g: ['hauts', 'Pull'] };
const lot = { id: 'L', etape: 'fiches', groupes: Object.keys(noms).map((id) => ({ id, categorie: noms[id][0], nom: noms[id][1] })),
  photos: Object.keys(noms).map((g, i) => ({ id: 'p' + g, ordre: i + 1, groupe: g, role: 'face', apercu: 'https://x/' + g })).concat([{ id: 'eg', ordre: 9, groupe: 'g', role: 'etiquette', apercu: 'https://x/eg' }]) };
const o = { lots: [lot] };
let ia = {};
Object.assign(IP, { garde: (c, f) => f(), lire: () => o, trouver: (x, id) => x.lots.find((l) => l.id === id), ecrire: () => {}, jpegDe: async () => 'x', demander: async () => ({ ok: true, cout: 0.01, s: ia }) });
const F = require('../src/moteur/domaines/import-photos-fiche');
const m = new Map([['elg_inv_meta', j({ sizes: ['S'] })], ['elg_lieux', j([{ id: 'l1', nom: 'Local' }])],
  ['elg_warehouses', j([{ id: 'wh_0001', code: 'Boutique - A - 1', reference: 'Rayon robes' }, { id: 'wh_0002', lieuId: 'l1', casier: 'B' }])]]);
const ctx = { etat: {}, maintenant: () => 1, magasin: { get: (k) => (m.has(k) ? m.get(k) : null), set: (k, x) => m.set(k, x), del: (k) => m.delete(k) } };
(async () => {
  const E = (g) => lot.fiches[g].entretien, mod = (g, c) => F['importphotos:ficheModifier'](ctx, 'L', g, c);
  // une fiche d'avant : composition tapée, aucune consigne
  lot.fiches = {};
  let r = await F['importphotos:fichesPlan'](ctx, 'L');
  v('entrepôts : leur nom, jamais le code', j(r.ref.entrepots.map((w) => w.nom)) === '["Boutique - A - 1 — Rayon robes","Local - B"]', r.ref.entrepots);
  v('composition par défaut, qui part sur la fiche', E('a').composition === '100 % Fibres Mixtes' && F.interne.versSaisie(lot, lot.fiches.a).entretien.composition === '100 % Fibres Mixtes', E('a'));
  v('satin : lavage à la main', E('a').codes.includes('lav_main') && E('a').codesSource === 'tissu', E('a'));
  v('denim : machine à froid', E('b').codes.includes('lav_froid') && !E('b').codes.includes('lav_main'), E('b'));
  v('rien de reconnu : le plus prudent', E('c').codes.length > 0 && E('c').codesSource === 'prudent', E('c'));
  v('cuir : ne pas laver', E('e').codes.includes('pas_lavage'), E('e'));
  v('accessoire : rien d’imposé', !E('d').composition && !E('d').codes.length, E('d'));
  ia = { nom: 'Haut Alizé', description: 'Une coupe droite et douce.', tissus: ['polyester', 'zz', 'mixte'], etiquette: null };
  r = await F['importphotos:rediger'](ctx, 'L', 'c');
  v('le tissu vu par la rédaction décide', r.ok && j(E('c').tissus) === '["polyester"]' && E('c').codes.includes('sech_bas') && E('c').composition === '100 % Fibres Mixtes', [r.motif, E('c')]);
  await mod('c', { codes: ['pas_rep'] }); await F['importphotos:fichesPlan'](ctx, 'L');
  v('consignes ajustées : gardées, composition intacte', j(E('c').codes) === '["pas_rep"]' && E('c').source === 'defaut', E('c'));
  await F['importphotos:rediger'](ctx, 'L', 'c'); v('… même après une nouvelle rédaction', j(E('c').codes) === '["pas_rep"]', E('c'));
  await mod('c', { codes: [] }); v('toutes retirées : reste vide', !E('c').codes.length, E('c'));
  await mod('b', { composition: '95 % laine, 5 % élasthanne' }); v('composition saisie : l’entretien suit', E('b').codes.includes('sech_plat') && E('b').codesSource === 'composition', E('b'));
  await mod('b', { composition: '' }); v('composition vidée : reste vide', E('b').composition === '', E('b'));
  ia = { nom: 'Pull Tadoussac', description: 'Un pull doux.', tissus: ['laine'], etiquette: { composition: '100 % coton', entretien: ['lav_30'] } };
  await F['importphotos:rediger'](ctx, 'L', 'g');
  v('l’étiquette lue l’emporte, à confirmer', E('g').composition === '100 % coton' && !E('g').confirmee && j(E('g').codes) === '["lav_30"]', E('g'));
  Object.assign(lot.fiches.a, { entretien: { codes: [], autre: '', composition: '100% Fibre Mixtes', source: 'saisi', confirmee: true }, saisi: { entretien: true } });
  await F['importphotos:fichesPlan'](ctx, 'L'); v('fiche d’avant : sa composition gardée, entretien proposé', E('a').composition === '100% Fibre Mixtes' && E('a').codes.length > 0, E('a'));
  console.log(ko ? '✗ ' + ko + ' faute(s)' : '✓ COMPOSITION ET ENTRETIEN : tout est juste'); process.exit(ko ? 1 : 0);
})();
