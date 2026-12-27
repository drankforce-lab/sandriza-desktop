'use strict';
/* LES GROUPES DE TAILLES (2026-12-27) : les vraies opérations invmeta:groupes / groupeGeste, ce qu'en reçoivent les fiches,
   et le barème des numéros de version (75 au plus). */
const D = require('../src/moteur/donnees'), O = require('../src/moteur/domaines/invmeta'), V = require('../src/correctifs-canal').versionDe;
let ko = 0; const j = JSON.stringify, v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + j(d))); if (!c) ko++; };
const m = new Map([['elg_inv_meta', j({ sizes: ['TU', 'S', 'M', 'L', '36', '38'], genres: [] })],
  ['elg_products', j([{ id: 'p1', name: 'Robe', category: 'robes', sizes: ['S'] }, { id: 'p2', name: 'Sac', category: 'accessoires', sizes: ['TU'] }])]]);
let droits = ['inventory:edit', 'inventory'], panne = false, h = 1e12;
require('../src/moteur/ecritures').fiable = async () => { if (panne) throw new Error('coupure'); };   // le serveur
const ctx = { magasin: { get: (k) => (m.has(k) ? m.get(k) : null), set: (k, x) => m.set(k, x), del: (k) => m.delete(k) }, droit: async (d) => droits.includes(d), session: async () => ({ id: 's1' }), maintenant: () => ++h, effets: {} };
(async () => {
  const G = (a) => O['invmeta:groupeGeste'](ctx, a), L = () => O['invmeta:groupes'](ctx), meta = () => JSON.parse(m.get('elg_inv_meta')), S = () => D.taillesParSection(ctx.magasin);
  let r = await L(); v('groupes de départ', r.ok && r.groupes.length === 3 && !r.sans.length, r);
  v('vêtements : TU compris ; accessoires : TU seul', S().robes.includes('TU') && S().robes.length === 6 && j(S().accessoires) === '["TU"]', S());
  r = await G({ quoi: 'taille_moins', id: 'vetements', sz: 'S' }); v('taille utilisée dans sa section : refus', r.motif === 'utilise' && r.used === 1, r);
  r = await G({ quoi: 'taille_moins', id: 'vetements', sz: 'TU' }); v('TU retirée des vêtements, gardée aux accessoires', r.ok && !S().robes.includes('TU') && meta().sizes.includes('TU'), [r, S()]);
  r = await G({ quoi: 'creer', nom: 'Bagues', serie: 'bagues' }); const id = r.id;
  v('groupe créé avec sa série, sizes complétée', r.ok && meta().sizes.includes('7') && meta().sizeGroups.length === 4, [r, meta()]);
  r = await G({ quoi: 'creer', nom: 'bagues' }); v('nom en double : refus', r.motif === 'existe', r);
  await G({ quoi: 'section_plus', id, section: 'accessoires' }); v('section partagée : les tailles des deux groupes', S().accessoires.includes('TU') && S().accessoires.includes('10'), S().accessoires);
  await G({ quoi: 'section_moins', id, section: 'accessoires' }); v('section retirée', j(S().accessoires) === '["TU"]', S().accessoires);
  r = await G({ quoi: 'section_plus', id, section: 'zz' }); v('section inconnue : refus', r.motif === 'introuvable', r);
  r = await G({ quoi: 'taille_plus', id: 'vetements', text: 'xxl, s, xs' }); v('ajout trié, sans doublon', r.added === 2 && j(meta().sizeGroups[0].tailles.slice(0, 5)) === '["XS","S","M","L","XXL"]', [r, meta().sizeGroups[0]]);
  panne = true; const avantP = m.get('elg_inv_meta'); r = await G({ quoi: 'nommer', id, nom: 'Anneaux' }); v('serveur en panne : refusé, rien de changé', !r.ok && j(JSON.parse(m.get('elg_inv_meta')).sizeGroups) === j(JSON.parse(avantP).sizeGroups), r); panne = false;
  r = await G({ quoi: 'supprimer', id }); v('groupe supprimé : ses tailles inutilisées partent', r.ok && !meta().sizes.includes('7'), meta().sizes);
  await G({ quoi: 'section_moins', id: 'accessoires', section: 'accessoires' }); v('section sans groupe : toutes les tailles', S().accessoires.length === meta().sizes.length, S());
  await G({ quoi: 'supprimer', id: 'accessoires' }); await G({ quoi: 'supprimer', id: 'chaussures' });
  r = await G({ quoi: 'supprimer', id: 'vetements' }); v('dernier groupe : refus', r.motif === 'dernier_groupe', r);
  r = await L(); v('TU encore utilisée, sans groupe : montrée à placer', r.sans.some((x) => x.nom === 'TU' && x.used === 1), r.sans);
  droits = ['inventory']; r = await G({ quoi: 'nommer', id: 'vetements', nom: 'X' }); v('lecture seule : refus', !r.ok && r.motif === 'droit', r);
  v('version : 9.3.75, 9.3.141, puis 9.4.0, 9.4.75, 9.5.0', j([75, 141, 142, 217, 218].map((n) => V('9.3.0', n))) === '["9.3.75","9.3.141","9.4.0","9.4.75","9.5.0"]' && V('9.4.10', 66) === '9.5.0', [75, 141, 142, 217, 218].map((n) => V('9.3.0', n)));
  console.log(ko ? '✗ ' + ko + ' faute(s)' : '✓ GROUPES DE TAILLES : tout est juste'); process.exit(ko ? 1 : 0);
})();
