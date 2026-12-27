'use strict';
/* LES RÉPONSES PIÈCE PAR PIÈCE (2026-12-27) — la vraie opération « questions », puis le vrai écran (vueQuestions). */
const vm = require('vm'), fs = require('fs'), path = require('path');
const IP = require('../src/moteur/domaines/import-photos').interne;
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + JSON.stringify(d))); if (!c) ko++; };
const lot = { id: 'L', etape: 'fiches', groupes: [['a', 'manteaux'], ['b', 'pantalons'], ['c', 'accessoires'], ['d', 'robes']].map(([id, categorie]) => ({ id, nom: 'P ' + id, categorie })),
  photos: ['a', 'b', 'c', 'd'].map((g, i) => ({ id: 'p' + g, ordre: i + 1, groupe: g, role: 'face', apercu: 'https://x/' + g })) };
const o = { lots: [lot] };
Object.assign(IP, { garde: (c, f) => f(), lire: () => o, trouver: (x, id) => x.lots.find((l) => l.id === id), ecrire: () => {} });
const D = require('../src/moteur/domaines/import-photos-fiche');
const m = new Map([['elg_inv_meta', JSON.stringify({ sizes: ['TU', 'S', 'M', 'L', '36', '38'], genres: [{ key: 'femme', label: 'Femme' }] })]]);
const ctx = { etat: {}, magasin: { get: (k) => (m.has(k) ? m.get(k) : null), set: (k, x) => m.set(k, x), del: (k) => m.delete(k) } };
const j = (x) => JSON.stringify(x);
(async () => {
  const Q = (x) => D['importphotos:questions'](ctx, 'L', x), F = (g) => lot.fiches[g];
  let r = await D['importphotos:fichesPlan'](ctx, 'L'); v('les fiches s’ouvrent', r.ok, r);
  if (r.ref.tailles.length < 6) { console.log('  tailles de la boutique : ' + j(r.ref.tailles)); }
  const com = { taillesVetements: ['M'], stock: '2', prix: '89,00', cout: '' };
  r = await Q(Object.assign({}, com, { pieces: { a: { tailles: ['S', 'L', 'zz'], stock: '3', prix: '1 249,50', cout: '40' }, b: { stock: '5' }, zz: { prix: '1' } } }));
  v('une pièce a ses tailles, sa quantité, son prix, son coût', r.ok && j(F('a').tailles) === '["S","L"]' && j(F('a').stock) === '{"S":3,"L":3}' && F('a').prix === 1249.5 && F('a').cout === 40, F('a'));
  v('une autre garde les tailles communes avec sa quantité', j(F('b').stock) === '{"M":5}' && F('b').prix === 89, F('b'));
  v('sans réponse à elle : la réponse commune', j(F('d').stock) === '{"M":2}' && !F('d').saisi.prix, F('d'));
  v('accessoire : taille unique', j(F('c').stock) === '{"TU":2}', F('c'));
  await Q(Object.assign({}, com, { taillesVetements: ['36', '38'], stock: '1' }));
  v('réponse commune changée : les champs propres restent', j(F('a').stock) === '{"S":3,"L":3}' && j(F('d').stock) === '{"36":1,"38":1}', [F('a').stock, F('d').stock]);
  v('la quantité propre suit les nouvelles tailles communes', j(F('b').stock) === '{"36":5,"38":5}', F('b').stock);
  await Q(Object.assign({}, com, { pieces: { a: { tailles: [], stock: '', prix: '', cout: '' } } }));
  v('champs vidés : la pièce reprend la réponse commune', j(F('a').stock) === '{"M":2}' && F('a').prix === 89 && F('a').cout === null, F('a'));
  await Q({ pieces: { d: { stock: '4' } } });
  v('quantité saisie avant les tailles : gardée', F('d').tailles.length === 0 && F('d').qte === 4, F('d'));
  await D['importphotos:ficheModifier'](ctx, 'L', 'd', { tailles: ['S', 'M'] });
  v('… et posée dès que les tailles arrivent', j(F('d').stock) === '{"S":4,"M":4}', F('d').stock);
  await D['importphotos:ficheModifier'](ctx, 'L', 'd', { stock: { S: 1, M: 7 } });
  r = await Q(Object.assign({}, com, { pieces: { a: { tailles: ['S'] } } }));
  v('des quantités différentes par taille ne sont pas écrasées', j(F('d').stock) === '{"S":1,"M":7}', F('d').stock);

  await Q(Object.assign({}, com, { pieces: { a: { tailles: ['S', 'M', 'L'], stock: '', stockT: { S: '2', M: '5', zz: '9' } } } }));
  v('une quantité par taille ; la taille laissée vide prend la commune', j(F('a').stock) === '{"S":2,"M":5,"L":2}' && !('zz' in F('a').qteT), F('a'));
  await Q(Object.assign({}, com, { stock: '1', pieces: { a: { stock: '8' } } }));
  v('« même quantité partout » ne touche que les tailles sans la leur', j(F('a').stock) === '{"S":2,"M":5,"L":8}', F('a').stock);
  await Q(Object.assign({}, com, { pieces: { a: { stock: '', stockT: { M: '' } } } }));
  v('une taille vidée revient à la réponse commune, S garde la sienne', j(F('a').stock) === '{"S":2,"M":2,"L":2}' && F('a').saisi.stock, F('a'));
  await D['importphotos:ficheModifier'](ctx, 'L', 'a', { stock: { S: 1, M: 2, L: 3 } });
  await Q(Object.assign({}, com, { pieces: { a: { stockT: { L: '0' } } } }));
  v('quantités changées dans la fiche : reprises ici, zéro permis', j(F('a').stock) === '{"S":1,"M":2,"L":0}', F('a').stock);
  await Q(Object.assign({}, com, { pieces: { a: { stock: '', stockT: { S: '', M: '', L: '' }, tailles: ['S'] } } }));
  v('tout vidé : la pièce ne garde rien', !F('a').saisi.stock && j(F('a').stock) === '{"S":2}', F('a'));

  // L'ÉCRAN : le vrai code, un faux document réduit à ce qu'il lit
  const src = fs.readFileSync(path.join(__dirname, '../src/fenetres/import-photos.js'), 'utf8').replace(/\r\n/g, '\n');
  const i = src.indexOf('  var QB = null;'), k = src.indexOf('  function vueFiche(){', i);
  const corps = { addEventListener() {} }, pied = {}, esc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const E = { LOT: lot, FI: { ref: r.ref }, corps, pied, esc, VIGN: {}, OCCUPE: false, PROG: null, TONS: [['sobre', 'Sobre']], document: { querySelector: () => null, querySelectorAll: () => [], getElementById: (id) => (id === 'q-stock' ? { value: '2' } : null) },
    fiches: () => lot.fiches, ordreFiches: () => lot.groupes.map((g) => g.id), famille: (c) => (c === 'accessoires' ? c : c === 'chaussures' ? c : 'vetements'), barreProg: () => '', nomPhoto: (p) => p.id, nomPieceF: (x) => 'P <' + x,
    aRediger: () => ['a'], dollars: (n) => n + ' $', opts: () => '', prixTxt: (n) => (n > 0 ? String(n.toFixed(2)).replace('.', ',') : '') };
  vm.createContext(E); vm.runInContext(src.slice(i, k).replace(/\$\{T\("([^"]*)"\)\}/g, '$1') + ';vueQuestions();', E);
  const h = corps.innerHTML, n = (re) => (h.match(re) || []).length;
  v('écran : une carte par pièce, avec sa photo et ses trois champs', n(/data-qp="/g) === 4 && n(/data-zph=/g) === 4 && n(/data-qpk=/g) === 12, h);
  v('écran : tailles à choisir sauf pour l’accessoire', n(/data-qpt=/g) === 3 * r.ref.tailles.length && n(/data-v="TU"/g) === 4 && /Taille unique/.test(h), h);
  v('écran : balises équilibrées, noms échappés', ['div', 'span', 'label', 'button', 'select'].every((b) => n(new RegExp('<' + b + '[ >]', 'g')) === n(new RegExp('</' + b + '>', 'g'))) && !/P <a/.test(h), h);
  const X = (c) => vm.runInContext(c, E);
  v('écran : ce qui manque est nommé', j(X("qManque('b')")) === '["coût"]', X("qManque('b')"));
  X("var c0 = { getAttribute: function(){ return 'b'; } }; qSaisie({ value: ' 12,5 ', getAttribute: function(a){ return a === 'data-qpk' ? 'cout' : null; }, closest: function(){ return c0; } });");
  X("qSaisie({ getAttribute: function(a){ return a === 'data-v' ? 'L' : null; }, closest: function(){ return c0; } });");
  v('écran : la saisie est gardée, une taille s’ajoute à celles montrées', j(X('QB.p')) === '{"b":{"cout":"12,5","tailles":["M","L"]}}', X('QB.p'));
  X("QB.q.stock = ''; QB.p = {}; lot0 = LOT.fiches.b; delete lot0.saisi.stock; lot0.qte = null; lot0.qteT = null; qSaisie({ value: '4', getAttribute: function(a){ return a === 'data-qps' ? 'M' : null; }, closest: function(){ return c0; } });");
  v('écran : quantité par taille gardée, et « quantité » ne manque plus', j(X('QB.p.b.stockT')) === '{"M":"4"}' && X("qManque('b')").indexOf('quantité') < 0, [X('QB.p'), X("qManque('b')")]);
  X("QB.p.b.tailles = ['M','L']"); v('écran : une taille sans quantité est signalée', X("qManque('b')").indexOf('quantité') >= 0, X("qManque('b')"));
  // la vraie rangée de cases, telle que qMaj l'écrit
  X("var Z = { a: {}, getAttribute: function(k){ return this.a[k]; }, setAttribute: function(k, x){ this.a[k] = x; }, querySelectorAll: function(){ return []; } }; var EE = {}; document.querySelector = function(s){ return s === '[data-qp=\"b\"]' ? { querySelectorAll: function(){ return []; }, querySelector: function(s2){ return s2 === '.qp-s' ? Z : EE; } } : null; }; qMaj();");
  v('écran : une case par taille choisie, avec sa valeur', /data-qps="M" value="4"/.test(X('Z.innerHTML')) && /data-qps="L" value=""/.test(X('Z.innerHTML')), X('Z.innerHTML'));
  X("QB.p.b.cout = '12,5'");
  X('vueQuestions()'); v('écran redessiné : rien de perdu', /value="12,5"/.test(corps.innerHTML), 0);
  // la taille des cartes et le bloc commun : bornés, gardés sur le poste
  X("var GL = {}; localStorage = { getItem: function(k){ return k in GL ? GL[k] : null; }, setItem: function(k, v){ GL[k] = v; } }; var pg = 0; window = { szPagesTout: function(){ pg++; } }; var PZ = {}; var B1 = {}, B2 = {}; document.querySelector = function(s){ return s === '.qp-l' ? { style: { setProperty: function(k, v){ PZ[k] = v; } } } : s.indexOf('q-moins') > 0 ? B1 : s.indexOf('q-plus') > 0 ? B2 : null; }; qZoom(0); var z0 = PZ['--qz']; for (var iz = 0; iz < 9; iz++) qZoom(1); var z1 = PZ['--qz'], d1 = B2.disabled; for (iz = 0; iz < 9; iz++) qZoom(-1);");
  v('cartes : agrandies, réduites, bornées, gardées', X('z0') === 0.9 && X('z1') === 1.35 && X('d1') === true && X("PZ['--qz']") === 0.75 && X('B1.disabled') && X("GL.sz_ip_tuiles") === '0' && X('pg') === 18, [X('z0'), X('z1'), X('PZ'), X('GL'), X('pg')]);
  X("GL.sz_ip_commun = '1'; vueQuestions();"); v('bloc commun replié : retenu, ses champs restent dans la page', /class="qc-com plie"/.test(corps.innerHTML) && /id="q-stock"/.test(corps.innerHTML), 0);
  v('taille unique : seule, et remplacée par une vraie taille', j(X("basculerTaille(['S','M'],'TU')")) === '["TU"]' && j(X("basculerTaille(['TU'],'M')")) === '["M"]' && j(X("basculerTaille(['S','M'],'S')")) === '["M"]', 0);
  await Q(Object.assign({}, com, { pieces: { a: { tailles: ['TU'], stock: '3', stockT: { S: '', M: '', L: '' } } } }));
  v('un vêtement en taille unique est enregistré', j(F('a').stock) === '{"TU":3}', F('a'));
  console.log(ko ? '✗ RÉPONSES PAR PIÈCE : ' + ko + ' faute(s)' : '✓ RÉPONSES PAR PIÈCE : tout est juste'); process.exit(ko ? 1 : 0);
})();
