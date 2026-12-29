'use strict';
/* (2026-12-28) LES PHOTOS DE CABINE DANS LA PHOTOTHÈQUE — le vrai moteur, un faux serveur : nommées, liées, une par article et par angle, remplacées sans doublon. */
const PEx = require('../src/moteur/produits-ecriture'); let dep = 0; const effaces = [];
PEx.deposerSiDonnee = async () => 'https://photos.sandriza.com/phototheque/2026/cab' + (++dep) + '.webp'; PEx.effacerObjet = async (c, u) => { effaces.push(u); };
const CB = require('../src/moteur/domaines/cabine'), PH = require('../src/moteur/photos-donnees'), D = require('../src/moteur/donnees');
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + JSON.stringify(d))); if (!c) ko++; };
const U = (n) => 'https://photos.sandriza.com/' + n, P = { id: 'p1', name: 'Cape Glenfinnan', sku: 'MAN-000031', category: 'manteaux', image: U('f.webp'), photoDos: U('d.webp') };
let paires = { a000: { [U('f.webp')]: U('c0-v10-.png') }, a180: { [U('d.webp')]: U('c180-v10-.png') } };
const m = new Map([['elg_products', JSON.stringify([P, { id: 'p2', name: 'Cape Sans', category: 'manteaux', image: U('x.webp') }])], ['elg_photo_lib', JSON.stringify([{ id: 'z', code: 'PH-000418', name: 'IMG', src: U('z.webp'), status: 'importée' }])]]);
const serveur = [], hauts = [], nets = [];
const mk = () => ({ etat: {}, maintenant: () => Date.now(), aleatoire: Math.random, droit: async () => true, jeton: async () => 'x', session: async () => ({ id: 'x' }), fichierSite: async () => 'data:image/webp;base64,AA==',
  images: { cabPorte: async (b, s, c, h, net) => { hauts.push(h); nets.push(net); return { image: 'data:image/jpeg;base64,AAAA' }; } },
  magasin: { get: (k) => m.get(k), set: (k, x) => { m.set(k, x); }, del: () => {} }, turso: async (op, c) => { serveur.push([op, c]); return { ok: true, version: 1 }; }, post: async () => ({ status: 200, json: { ok: true } }),
  get: async (u) => ({ status: 200, json: /etats=1/.test(u) ? { ok: true, etats: [2, 0], vieux: [0, 0] } : /f\[\]/.test(u) ? { ok: true, version: 'm1', paires: [paires, {}] } : { ok: true, bases: { a000: 'b0', a180: 'b1' }, basesSport: {}, silhouettes: { a000: 's0', a180: 's1' } } }) });
PEx.relireObjet = async () => 'data:image/png;base64,AA==';
const passe = async () => { const c = mk(); const r = await CB['cabine:rafraichir'](c); for (let i = 0; i < 40; i++) await new Promise((k) => setImmediate(k)); await c.etat.cabRangement; await c.etat.__filLiens; return r; };
const cab = () => PH.lire({ get: (k) => m.get(k) }).items.filter((x) => x.genre === 'cabine');
(async () => {
  await passe(); let l = cab();
  v('face et dos rangés, nommés, avec leur code', l.map((x) => x.code + ' ' + x.name).join() === 'PH-000419 Cape Glenfinnan — Cabine, face,PH-000420 Cape Glenfinnan — Cabine, dos', l);
  const ix = PH.indexFiches(JSON.parse(m.get('elg_products')));
  v('liés à la fiche', l.every((x) => PH.fichesDe(x, ix)[0].sku === 'MAN-000031' && x.linkedName === P.name), l);
  v('en pleine taille', hauts.join() === '1264,1264', hauts);
  v('une découpe v10 n’est pas rognée : les franges restent', nets.join() === 'true,true', nets);
  { const s = require('../src/moteur/images-cabine').CAB_PORTE; v('…et la page d’images respecte la consigne', /if \(!net\) \[\[1, 0\]/.test(s) && /haut, net\) =>/.test(s), 0); }
  await passe(); v('un second passage n’ajoute rien', cab().length === 2 && dep === 2, [cab().length, dep]);
  paires = { a000: { [U('f.webp')]: U('c0bis-v10-.png') }, a180: paires.a180 }; await passe(); l = cab();
  v('découpe refaite : même code, nouvelle image, l’ancienne effacée', l.length === 2 && l[0].code === 'PH-000419' && /cab3/.test(l[0].src) && effaces.join() === U('phototheque/2026/cab1.webp'), [l, effaces]);
  { const it = JSON.parse(m.get('elg_photo_lib')); it.forEach((x) => { if (x.cabine) delete x.cabine.rendu; }); m.set('elg_photo_lib', JSON.stringify(it)); await passe(); v('une photo rangée avec l’ancien rendu est refaite, même code', dep === 5 && cab().length === 2 && cab()[0].code === 'PH-000419', [dep]); }
  paires = { a000: paires.a000 }; await passe(); l = cab();
  v('angle rejeté : sa photo part, les autres restent', l.length === 1 && l[0].cabine.angle === 'a000' && serveur.some(([op, c]) => op === 'config_list_remove' && c.id === 'ph_cab_p1_a180'), l);
  v('les autres photos ne bougent pas', PH.lire({ get: (k) => m.get(k) }).items[0].id === 'z', 0);
  console.log(ko ? '✗ ' + ko : '✓ CABINE DANS LA PHOTOTHÈQUE : tout est juste'); process.exit(ko ? 1 : 0);
})();
