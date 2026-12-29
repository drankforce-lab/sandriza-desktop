'use strict';
/* « TOUT ACCEPTER » ET LE BILAN DU STUDIO (2026-12-27) — la vraie opération, puis le vrai vueFin() de la fenêtre. */
const vm = require('vm'), fs = require('fs'), path = require('path');
const IP = require('../src/moteur/domaines/import-photos').interne, D = require('../src/moteur/domaines/import-photos-studio');
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + JSON.stringify(d))); if (!c) ko++; };
const ph = (id, ordre, s, role) => ({ id, ordre, groupe: 'g1', role: role || 'face', apercu: 'https://x/' + id, studio: s });
const res = { id: 'r', apercu: 'https://x/res' };
const lot = { id: 'L', etape: 'studio', coutStudio: 6.04, groupes: [{ id: 'g1', nom: 'Poncho <b>' }, { id: 'g2', nom: 'Vide' }], photos: [
  ph('a', 1, { etat: 'fait', resultat: res, qc: { verdict: 'att' } }), ph('b', 2, { etat: 'fait', resultat: res, qc: { verdict: 'non' } }, 'dos'),
  ph('c', 3, { etat: 'fait', choix: 'original' }), ph('d', 4, { etat: 'echec' }), ph('e', 5, { etat: 'a_faire' }), ph('f', 6, { etat: 'fait', resultat: res }, 'ecarter')] };
const o = { lots: [lot] }; let ecrits = 0;
Object.assign(IP, { garde: (c, f) => f(), lire: () => o, trouver: (x, id) => x.lots.find((l) => l.id === id), ecrire: () => { ecrits++; } });
(async () => {
  const op = () => D['importphotos:qualiteToutAccepter']({}, 'L'), ch = (id) => lot.photos.find((p) => p.id === id).studio.choix;
  let r = await op();
  v('les photos à décider qui ont un résultat sont acceptées', r.ok && r.n === 2 && r.refusees === 1 && r.reste === 1 && ch('a') === 'resultat' && ch('b') === 'resultat' && ecrits === 1, r);
  v('original gardé, échec, photo à traiter et photo écartée : inchangés', ch('c') === 'original' && !ch('d') && !ch('e') && !ch('f'), lot.photos.map((p) => p.studio.choix));
  r = await op(); v('rien de plus à accepter : dit', !r.ok && r.motif === 'rien_a_accepter', r);
  lot.etape = 'studio_fini'; r = await op(); v('Studio terminé : refusé', r.motif === 'studio_ferme', r);
  const src = fs.readFileSync(path.join(__dirname, '../src/fenetres/import-photos.js'), 'utf8'), i = src.indexOf('  function vueFin(){'), j = src.indexOf('\n  }\n', i);
  const corps = {}, pied = {}, esc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  vm.runInNewContext(src.slice(i, j + 4).replace(/\$\{T\("([^"]*)"\)\}/g, '$1') + ';vueFin();', { LOT: lot, corps, pied, esc, VIGN: {}, ROLES: [], libDe: (l, x) => x, nomPhoto: (p) => p.id, dollars: (n) => n + ' $ US', btnFinition: () => '', btnDroites: () => '',
    aRegarder: () => lot.photos.filter((p) => p.studio.etat === 'fait' || p.studio.etat === 'echec') });
  const n = (re) => (corps.innerHTML.match(re) || []).length, h = corps.innerHTML;
  v('bilan : une carte par pièce qui a des photos, sans la photo écartée', n(/class="piece"/g) === 1 && n(/data-zph=/g) === 5, h);
  v('bilan : le résultat retenu, sinon l’original, est montré', n(/src="https:\/\/x\/res"/g) === 2 && n(/Original gardé/g) === 3, h);
  v('bilan : nom échappé, balises équilibrées, coût affiché', !/Poncho <b>/.test(h) && n(/<div/g) === n(/<\/div>/g) && n(/<span/g) === n(/<\/span>/g) && /6\.04/.test(h), h);
  v('les boutons du pied restent', /data-a="fiches"/.test(pied.innerHTML) && /st-rouvrir/.test(pied.innerHTML), pied);
  console.log(ko ? '✗ TOUT ACCEPTER : ' + ko + ' faute(s)' : '✓ TOUT ACCEPTER ET BILAN : tout est juste'); process.exit(ko ? 1 : 0);
})();
