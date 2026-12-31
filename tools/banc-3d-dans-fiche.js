'use strict';
/* L'APERÇU 3D SE SUIT DANS LA FICHE (2026-12-31) — vraie table du service, vraie page produit, sans Electron ni réseau. */
const vm = require('vm'), fs = require('fs'), path = require('path');
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + JSON.stringify(d))); if (!c) ko++; };
const T = require('../src/taches'), t = 1e12, L = [{ id: 'a', genre: '3d', produit: 'p1', etat: 'cours' }, { id: 'b', genre: '3d', produit: 'p2', etat: 'cours' }, { id: 'c', genre: 'fantome', produit: 'p1', etat: 'cours' }];
const ids = (m) => T.horsFiche(L, m).map((g) => g.id).join();
v('aucune fiche ouverte : la carte montre tout', ids(t) === 'a,b,c');
T.ficheSuit('p1', 0, t); v('fiche p1 ouverte : son aperçu 3D quitte la carte, les autres restent', ids(t + 3000) === 'b,c', ids(t + 3000));
v('fiche fermée ou réduite : la carte reprend en 6 s', ids(t + 6001) === 'a,b,c');
T.ficheSuit('p1', 60, t); v('au départ, elle se tait le temps de l’envoi', ids(t + 40000) === 'b,c'); T.ficheSuit('p1', 0, t + 1000); v('puis la règle ordinaire', ids(t + 7001) === 'a,b,c');
const main = fs.readFileSync(path.join(__dirname, '../src/main.js'), 'utf8'); v('main.js reçoit le signal de la fiche', /opN === 'generations:etat' && args && args\[0\] && args\[0\]\.fiche/.test(main));
const m = require('../src/fenetres/produit'), page = (m.pageProduit || Object.values(m).find((f) => typeof f === 'function'))('p1');
let n = 0, mal = ''; page.replace(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g, (_, c) => { n++; try { new vm.Script(c); } catch (e) { mal = String(e); } }); v('page produit : scripts lisibles', n > 0 && !mal, [n, mal]);
const a = page.indexOf('  var ETAPES_3D = ['), z = page.indexOf('  // Le verrou des photos : posé par une génération', a);
const el = () => ({ style: {}, textContent: '', title: '' }), C = {}, at = {}, cl = new Set(); let bati = 0, ops = [], conf = null;
const bande = { getAttribute: (k) => at[k] || null, setAttribute: (k, x) => { at[k] = x; }, removeAttribute: (k) => { delete at[k]; }, classList: { add: (x) => cl.add(x), remove: (x) => cl.delete(x) },
  set innerHTML(h) { bati++; ['.b3d-t', '.b3d-d', '.b3d-a', '.b3d-j i'].forEach((k) => { C[k] = el(); }); }, querySelector: (k) => C[k] };
const s = { ID: 'p1', G3D: { etapes: null }, document: { visibilityState: 'visible', getElementById: () => null, querySelector: (q) => (q === '.pf-photos > .p-verrou-photos' ? bande : null) }, esc: String, dire() {}, expliquer: String,
  prixUS: (x) => '≈ ' + x.toFixed(2).replace('.', ',') + ' $ US', szConfirmer: (o) => { conf = o; return Promise.resolve(true); }, P: { appeler: (...x) => { ops.push(x); return Promise.resolve({ ok: true }); } } };
vm.runInNewContext(page.slice(a, z) + '\nthis.B=bande3d;this.E=etat3d;', s);
const now = Date.now(), g = { id: 'a', etat: 'cours', cout: 0.65, dureeEstimee: 150, etapeCourante: 1, etapes: [{ lib: 'Envoi', etat: 'fait' }, { lib: 'Génération 3D chez The New Black', etat: 'cours', t0: now - 15000 }].concat(Array.from({ length: 9 }, () => ({ lib: 'x', etat: 'att' }))) };
(async () => {
  s.B(g); s.B(g); const txt = C['.b3d-t'].textContent; console.log('    « ' + txt + ' »');
  v('étape, temps restant et montant, sur une ligne', /^Aperçu 3D \d+ % · étape 2\/11 : Génération 3D chez The New Black · environ 2 min \d\d s restantes · 0,65 \$ US engagés$/.test(txt), txt);
  v('la jauge avance, la bande n’est bâtie qu’une fois', /%$/.test(C['.b3d-j i'].style.width) && bati === 1, bati);
  C['.b3d-a'].onclick(); await new Promise((r) => setTimeout(r, 10)); v('Annuler dit le montant perdu, puis arrête', /0,65 \$ US engagés, non remboursables/.test(conf.texte) && ops.some((o) => o[0] === 'generations:agir' && o[2] === 'interrompre'), [conf, ops]);
  ops = []; s.E(); s.document.visibilityState = 'hidden'; s.E(); v('fiche réduite : elle ne se signale plus', ops[0][1].fiche === 'p1' && !ops[1][1].fiche, ops);
  s.B(null); v('finie : la bande se vide', !cl.has('b3d'));
  v('ligne unique garantie par le style', /\.b3d-l\{[^}]*white-space:nowrap/.test(page) && /#p-3dg-etat\{white-space:nowrap/.test(page) && !/Suivi : Générations/.test(page));
  console.log(ko ? '✗ ' + ko + ' faute(s)' : '✓ APERÇU 3D DANS LA FICHE : tout est juste'); process.exit(ko ? 1 : 0);
})();
