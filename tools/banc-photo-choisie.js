'use strict';
/* LA PHOTO DU PRODUIT CHOISI SUR ALIBABA (2026-12-31) — sans Electron ni réseau. */
const vm = require('vm'), C = require('../src/import-fournisseur');
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + JSON.stringify(d))); if (!c) ko++; };
const im = (src, w, top) => ({ src, getBoundingClientRect: () => ({ width: w, height: w, top }) });
const page = (metas, ld, images) => JSON.parse(vm.runInNewContext('JSON.stringify((' + C.photosDeLaPage.toString() + ')())', { window: { scrollY: 0 },
  document: { images, querySelectorAll: (q) => (/^meta/.test(q) ? metas.map((content) => ({ content })) : ld.map((textContent) => ({ textContent }))) } }));
const A = 'https://s.alicdn.com/@sc04/kf/Aaa.jpg', B = 'https://s.alicdn.com/@sc04/kf/Bbb.png';
(async () => {
  let l = C.photosPropres(page([], [], [im(A + '_80x80.jpg', 60, 200), im(B + '_960x960q80.jpg', 600, 150), im('https://img.alicdn.com/imgextra/logo.png', 900, 0), im('https://s.alicdn.com/@sc04/kf/Zzz.jpg', 900, 3000)]));
  v('sans og:image : la grande photo affichée, en pleine taille', l[0] === B && l[1] === A && l.length === 2, l);
  l = C.photosPropres(page(['https://img.alicdn.com/imgextra/logo.png'], ['{oups', JSON.stringify({ '@type': 'Product', image: ['//s.alicdn.com/@sc04/kf/Aaa.jpg'] })], []));
  v('un logo en og:image passe après la photo de la fiche', l[0] === A && l.length === 2, l);
  v('page vide : rien, sans erreur', C.photosPropres(page([], [], [])).length === 0 && C.photosPropres(undefined).length === 0);
  const vrai = global.fetch;
  global.fetch = async (u) => ({ ok: true, headers: { get: () => 'image/jpeg' }, arrayBuffer: async () => new ArrayBuffer(u === A ? 1080 : 50000) });
  v('« No Photo » refusée, la suivante prise', await C.photoQuiRepond([A, B]) === B);
  global.fetch = async () => { throw new Error('hors ligne'); };
  v('aucune ne répond : la première relevée', await C.photoQuiRepond([A, B]) === A && await C.photoQuiRepond([]) === '');
  global.fetch = vrai;
  console.log(ko ? '✗ ' + ko + ' faute(s)' : '✓ PHOTO DU PRODUIT CHOISI : tout est juste'); process.exit(ko ? 1 : 0);
})();
