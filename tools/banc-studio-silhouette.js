'use strict';
/* LA SILHOUETTE MESURÉE (2026-12-22) — le vrai juger() ; aucun appel payant, aucun navigateur. */
const { juger, proportions, boiteNette } = require('../src/moteur/domaines/import-photos-studio').interne;
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + JSON.stringify(d))); if (!c) ko++; };
const px = (o) => Object.assign({ largeur: 1572, hauteur: 2048, transparent: false, fondUni: 100, vide: false, coupe: false, hauteurRel: 81, largeurRel: 81, nettete: 9, netteteOrig: 9, oL: 3000, oH: 2000 }, o);
const vu = (o) => ({ ok: true, v: Object.assign({ restesMannequin: false, partieManquante: false, ajoutInvente: false, formeConservee: 95, bordsPropres: true, couleurFidele: true, motifFidele: true,
  detailsPerdus: false, vueChangee: false, natureChangee: false, silhouetteChangee: false, boite: [14, 6, 81, 96], resume: '' }, o) });
const t = { ok: true, teinte: 0, meme: true };
const sil = (q) => q.controles.find((c) => c.cle === 'silhouette');
let q = juger(px(), t, vu(), null, 'fantome');            // sa capture : châle noir, 1,12 large pour 1 de haut → 0,75
v('le châle noir de sa capture (large et court → étroit et long) est REFUSÉ', q.verdict === 'non' && sil(q).r === 'non' && sil(q).v.etroit, q);
q = juger(px({ largeurRel: 88, hauteurRel: 61 }), t, vu(), null, 'fantome');
v('les mêmes proportions passent', q.verdict === 'ok' && sil(q).r === 'ok', q);
q = juger(px({ largeurRel: 88, hauteurRel: 61 }), t, vu({ silhouetteChangee: true }), null, 'fantome');
v('proportions justes, différence vue par l’IA seule : à regarder, pas refusé', q.verdict === 'att', q);
q = juger(px(), t, vu({ boite: [0, 5, 100, 97] }), null, 'fantome');
v('original coupé par le cadre : proportions non mesurées, photo réussie', q.verdict === 'ok' && sil(q).v.coupee, q);
q = juger(px(), t, vu({ boite: null }), null, 'fantome');
v('non mesurable : à regarder, jamais « réussie » d’office', q.verdict === 'att', q);
v('une boîte absurde est écartée', boiteNette([90, 0, 10, 100]) === null && boiteNette('x') === null && proportions(px({ coupe: true }), [0, 0, 100, 100]) === null);
console.log(ko ? '✗ SILHOUETTE : ' + ko + ' faute(s)' : '✓ SILHOUETTE : tout est juste'); process.exit(ko ? 1 : 0);
