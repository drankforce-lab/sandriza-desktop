'use strict';
/* LE CONTRÔLE DE RENDU MONTRE LA VRAIE PAGE (2026-12-27) — le vrai cœur, les vraies feuilles du site, sans navigateur ;
   puis la vérification pièce par pièce et la création sans question (le vrai code de l'écran, un faux document). */
const fs = require('fs'), path = require('path'), vm = require('vm');
const SITE = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'Sandriza'));
if (!fs.existsSync(path.join(SITE, 'index.html'))) { console.log('dépôt du site absent : banc sauté'); process.exit(0); }
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + String(JSON.stringify(d)).slice(0, 400))); if (!c) ko++; };
const P = require('../src/moteur/domaines/page-produit').interne;
const m = new Map(); let ecrits = 0; const quoi = [];
const voisine = { id: 'p1', name: 'Veste', category: 'manteaux', price: 20, active: true, image: 'https://x/v.webp', sizes: ['S'], colors: ['noir'], stock: { 'S-noir': 1 } };
m.set('elg_products', JSON.stringify([voisine]));
m.set('elg_inv_cats', JSON.stringify([{ id: 'c1', catKey: 'manteaux', name: 'Manteaux & Vestes', code: 'MAN' }, { id: 'c2', catKey: 'robes', name: 'Robes', code: 'ROB' }]));
const ctx = { etat: {}, maintenant: () => Date.now(), aleatoire: Math.random, droit: async () => true, jeton: async () => 'x', session: async () => ({ id: 'x' }),
  magasin: { get: (k) => (m.has(k) ? m.get(k) : undefined), set: (k) => { ecrits++; quoi.push(k); }, del: () => { ecrits++; } }, turso: async (op) => { ecrits++; quoi.push(op); return {}; },
  post: async () => ({ json: { ok: true, dataUrl: 'data:image/png;base64,AA==' } }), images: { executer: async () => 'rgb(255,255,255)' },
  fichierSite: async (c) => 'data:x;base64,' + fs.readFileSync(path.join(SITE, c)).toString('base64') };
const S = { name: 'Cape <x>', category: 'manteaux', price: 49.99, description: 'Une cape ample.', image: 'https://x/1.webp', additionalImages: ['https://x/2.webp', 'https://x/3.webp'],
  sizes: ['TU'], colors: ['noir'], stock: { 'TU-noir': 2 }, entretien: { codes: ['main'], composition: '100 % Fibres Mixtes' } };
(async () => {
  const n = (h, re) => (h.match(re) || []).length;
  let h = (await P.dessiner(ctx, S, 'detail')).html;
  v('la page produit du site : toutes les photos', n(h, /class="gallery-thumb /g) === 3 && /id="pdp-main-img"/.test(h), h);
  v('prix, bouton d’achat, composition, livraison, avis', /49[.,]99/.test(h) && /Ajouter au panier/.test(h) && /Fibres Mixtes/.test(h) && /Livraison et retours/.test(h) && /pdp-avis-bloc/.test(h));
  v('nom échappé, rien d’indéfini', !/<x>/.test(h) && !/undefined|NaN/.test(h));
  v('pas la maquette de l’éditeur', !/pf-prev/.test(h));
  h = (await P.dessiner(ctx, Object.assign({}, S, { ensemble: { pieces: [{ nom: 'Haut', type: 'haut', face: 'https://x/a' }, { nom: 'Jupe', type: 'jupe', face: 'https://x/b' }] } }), 'detail')).html;
  v('un ensemble montre ses pièces', /id="pdp-ensemble"/.test(h) && n(h, /https:\/\/x\/[ab]/g) >= 2);
  const c = await P.dessiner(ctx, S, 'card');
  v('la carte, avec sa photo et ses voisines', n(c.html, /class="product-card/g) === 2 && /src="https:\/\/x\/1\.webp"/.test(c.html) && c.fonds['https://x/1.webp'] === 'rgb(255,255,255)', c);
  for (const cat of ['accessoires', 'chaussures', 'robes']) v('catégorie ' + cat, (await P.dessiner(ctx, Object.assign({}, S, { category: cat, sizes: ['36', '37'], stock: { '36-noir': 1 } }), 'detail')).html.length > 5000);
  const a = await require('../src/moteur/domaines/apercu')['produit:apercu'](ctx, S, 'card');
  v('l’aperçu de la fenêtre Produit dessine aussi sa carte', a.ok && /1\.webp/.test(a.html), a);
  v('regarder une fiche n’écrit rien', ecrits === 0, quoi);
  const f = await P.feuilles(ctx);
  v('les feuilles entières et les polices', f.length > 1e6 && n(f, /@font-face/g) >= 8 && !/url\(assets\/fonts/.test(f) && /sz-vitrine \.product-gallery/.test(f), f.length);

  // L'ÉCRAN
  const src = fs.readFileSync(path.join(__dirname, '../src/fenetres/import-photos.js'), 'utf8').replace(/\r\n/g, '\n');
  const bout = (d, e) => { const i = src.indexOf(d), k = src.indexOf(e, i); if (i < 0 || k < 0) throw new Error('introuvable : ' + d); return src.slice(i, k).replace(/\$\{T\("([^"]*)"\)\}/g, '$1'); };
  const code = bout('  function verifierLot(){', '\n  /* (2026-12-07) la fiche sera-t-elle') + bout('  function publierListe(ids){', '  function finPublication(');
  const F = {}; for (let i = 0; i < 5; i++) F['g' + i] = { rendu: i === 0 ? {} : null };
  const E = { OCCUPE: false, ARRET: false, PROG: null, VUE_P: 'rendu', RD_V: 0, LOT: { id: 'L' }, vus: [], ops: [], msgs: [], fiches: () => F, gardeesP: () => Object.keys(F), nomPieceF: (x) => x,
    dessiner: () => { E.vus.push(E.PROG ? [E.VUE_P, E.PROG.i, E.PROG.n] : [E.VUE_P]); }, recevoirP: (r, s) => { if (!s) E.dessiner(); return !!(r && r.ok); }, dire: (x) => E.msgs.push(x), expliquer: (r) => r.motif, finPublication: () => { E.fini = true; },
    appeler: async (op, x) => { E.ops.push([op, x[1], x[2]]); if (op === 'importphotos:renduControler') { if (E.casse) return { ok: false, motif: 'reseau' }; F[x[1]].rendu = {}; if (E.stop) E.ARRET = true; } return { ok: true }; } };
  vm.createContext(E); vm.runInContext(code, E);
  const attendre = () => new Promise((r) => setTimeout(r, 30));
  vm.runInContext('verifierLot(); verifierLot();', E);
  v('dès le clic : l’écran de vérification et sa barre, un second clic ne fait rien', E.vus.length >= 1 && E.vus[0][0] === 'verif' && E.OCCUPE && E.ops.length === 1, [E.vus, E.ops]);
  await attendre();
  v('une pièce à la fois, puis la vérification', E.ops.map((o) => o[0].split(':')[1]).join() === 'renduControler,renduControler,renduControler,renduControler,verifier' && !E.OCCUPE && E.VUE_P === 'verif', E.ops);
  v('la barre avance', E.vus.some((x) => x[1] === 3), E.vus);
  for (const k in F) F[k].rendu = null; Object.assign(E, { ops: [], VUE_P: 'rendu', stop: true });
  vm.runInContext('verifierLot();', E); await attendre();
  v('« Arrêter » : on revient au rendu, le reste n’est pas lancé', E.ops.length === 1 && E.VUE_P === 'rendu' && !E.OCCUPE, E.ops);
  Object.assign(E, { ops: [], stop: false, casse: true }); vm.runInContext('verifierLot();', E); await attendre();
  v('un refus libère l’écran', !E.OCCUPE && E.VUE_P === 'rendu' && E.ops.length === 1, E.ops);
  Object.assign(E, { ops: [], casse: false }); vm.runInContext("publierListe(['g0', 'g1']);", E); await attendre();
  v('la création ne pose plus la question de la cabine', E.fini && E.ops.length === 2 && E.ops.every((o) => o[2].sansCabine === true), E.ops);
  // LA CABINE, APRÈS : le lot sait quelle photo est le dos
  const IP = require('../src/moteur/domaines/import-photos').interne, envois = [];
  const ph = (id, role) => ({ id, role, groupe: 'g', ordre: 1, apercu: 'https://x/' + id, studio: { choix: 'resultat', geste: 'fantome', tnbId: 'T' + id, resultat: { apercu: 'https://x/r' + id } } });
  const lot = { id: 'L', groupes: [{ id: 'g' }], photos: [ph('f', 'face'), ph('z', 'detail'), ph('d', 'dos')], fiches: { g: { groupe: 'g', produitId: 'P9' } } };
  Object.assign(IP, { garde: (c, f2) => f2(), lire: () => ({ lots: [lot] }) });
  const rangs = require('../src/moteur/domaines/import-photos-fiche').interne.photosFiche(lot, lot.fiches.g).map((x) => x.role);
  const prod = { id: 'P9', name: 'Cape', category: 'manteaux', image: 'https://p/0', additionalImages: ['https://p/1', 'https://p/2'], active: true };
  m.set('elg_products', JSON.stringify([prod])); ctx.post = async (u, c2) => { envois.push(c2); return { json: { ok: true } }; };
  const D2 = require('../src/moteur/domaines/import-photos-publier')['importphotos:cabineDos'], att = 'https://p/' + rangs.indexOf('dos');
  let r = await D2(ctx, 'P9');
  v('le dos d’une fiche importée est retrouvé, sans rien envoyer', r.ok && r.dos === att && !envois.length, [r, rangs]);
  r = await D2(ctx, 'P9', true);
  v('face et dos rattachés à leur rendu payé', r.reconnues === 2 && envois.map((x) => x.parent + '>' + x.image).join() === 'tnb:Tf>https://p/0,tnb:Td>' + att, envois);
  prod.additionalImages.push('https://p/3'); m.set('elg_products', JSON.stringify([prod])); delete ctx.etat.__produits;
  v('photos changées depuis : on ne devine pas', (await D2(Object.assign({}, ctx, { etat: {} }), 'P9')).motif === 'dos_inconnu');
  // LA RELECTURE : sur le site démo seulement, une fiche créée n'est pas publiée
  const VL = require('../src/moteur/domaines/import-photos-publier').interne.verifierEnLigne, f0 = global.fetch, lus = []; let statut = 200;
  global.fetch = async (u) => { lus.push(u); return { status: /produit/.test(u) ? statut : 200, text: async () => '<meta property="og:image" content="https://p/0"><h1>Cape</h1>49,99 $' }; };
  const pv = { id: 'P9', name: 'Cape', price: 49.99, image: 'https://p/0', additionalImages: ['https://p/1'] };
  r = await VL(ctx, pv);
  v('relue sur test.sandriza.com, jamais sur la vraie boutique', r.r === 'ok' && r.demo && lus.length === 3 && lus[0] === 'https://test.sandriza.com/produit/P9' && !lus.some((u) => /www\.sandriza/.test(u)), [r, lus]);
  statut = 403; r = await VL(ctx, pv); v('accès refusé : dit, pas « réussi »', r.r === 'non' && r.domaines['test.sandriza.com'].status === 403, r);
  global.fetch = f0;
  if (process.env.SZ_PAGE) fs.writeFileSync(process.env.SZ_PAGE, JSON.stringify({ html: (await P.dessiner(ctx, S, 'detail')).html, carte: c, css: f }));
  console.log(ko ? '✗ ' + ko + ' faute(s)' : '✓ PAGE PRODUIT : tout est juste'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('✗ ' + e.stack); process.exit(1); });
