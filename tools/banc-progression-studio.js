'use strict';
/* Banc de la PROGRESSION DU STUDIO (2026-12-29, son signalement : « la progression ne s'affiche plus, surtout quand on arrête et repart ») :
   la vraie lancerStudio, un faux moteur. Aucun navigateur.   node tools/banc-progression-studio.js */
const fs = require('fs'), path = require('path');
const s = fs.readFileSync(path.join(__dirname, '..', 'src', 'fenetres', 'import-photos.js'), 'utf8').replace(/\r/g, '');
const bloc = (d, f) => { const i = s.indexOf(d), j = s.indexOf(f, i); if (i < 0 || j < 0) throw new Error('introuvable : ' + d); return s.slice(i, j); };
let fautes = 0; const v = (n, ok, d) => { console.log((ok ? '  ✓ ' : '  ✗ ') + n + (ok ? '' : ' → ' + JSON.stringify(d))); if (!ok) fautes++; };
const code = (bloc('  function estimer(){', '  function studioChoisir') + bloc('  var PCT = {}, T_PCT = 0;', '  /* (2026-12-27, sa demande : « corrige toutes') + bloc('  function ordreStudio(liste){', '  /* ══ L ENSEMBLE DÉCOMPOSÉ')).replace(/\$\{T\("([^"]*)"\)\}/g, '$1');
const photos = () => ['a', 'b', 'c'].map((id) => ({ id, studio: { geste: 'humain', etat: 'a_faire' } }));
const base = photos(); const copie = () => ({ id: 'L', studio: { sansDecompo: true }, groupes: [], photos: JSON.parse(JSON.stringify(base)) });
const X = { vus: [], enAttente: [], copie };
const F = new Function('X', 'document', 'esc', `
  var LOT = X.copie(), OCCUPE = false, ARRET = false, VUE_ST = 'mannequin', ESTIME = null, DECOMPO = null, PROG = null, SEL_QC = '', T_EST = 0;
  function aFaire(){ return LOT.photos.filter(function(p){ return p.studio.etat === 'a_faire'; }); } function aRegarder(){ return LOT.photos.filter(function(p){ return p.studio.etat === 'fait'; }); } function nomPhoto(p){ return p.id; } function dire(){} function expliquer(){ return ''; } function dcActif(){ return false; }
  function charger(){ return appeler('charger', []).then(function(){ LOT = X.copie(); dessiner(); }); }
  function majPhoto(np){ LOT.photos.forEach(function(p, j){ if (p.id === np.id) LOT.photos[j] = np; }); }
  function dessiner(){ X.vus.push({ vue: VUE_ST, occupe: OCCUPE, tuile: LOT.photos.filter(function(p){ return EN_COURS === p.id || p.studio.etat === 'cours'; }).map(function(p){ return p.id; }) }); }
  function appeler(op, a){ return new Promise(function(ok){ X.enAttente.push({ op: op, a: a, ok: ok }); }); }
  ${code}
  X.lancer = function(l){ lancerStudio(l, ''); }; X.arreter = function(){ ARRET = true; }; X.lot = function(){ return LOT; }; X.estimer = estimer; X.relire = function(){ LOT = X.copie(); dessiner(); };`);
F(X, { querySelector: () => null }, String);
const tour = () => new Promise((r) => setTimeout(r, 5)), rendre = async (op, r) => { const i = X.enAttente.findIndex((x) => x.op === op); if (i < 0) return false; X.enAttente.splice(i, 1)[0].ok(r); await tour(); return true; };
const der = () => X.vus[X.vus.length - 1];
(async () => {
  X.estimer(); await new Promise((r) => setTimeout(r, 320));
  X.lancer(X.lot().photos); v('au lancement, la vue des photos s’ouvre, la photo en cours est marquée', der().vue === 'plan' && der().tuile.join() === 'a', der());
  await rendre('importphotos:studioEstimer', { ok: true, lot: copie(), lignes: [] }); X.relire();
  v('un lot relu pendant le travail : la marque reste', der().tuile.join() === 'a', der());
  await rendre('importphotos:studioUn', { ok: true, cout: 0, photo: { id: 'a', studio: { geste: 'humain', etat: 'fait' } } }); v('photo suivante marquée, malgré la relecture', der().tuile.join() === 'b', der());
  X.arreter(); await rendre('importphotos:studioUn', { ok: true, cout: 0, photo: { id: 'b', studio: { geste: 'humain', etat: 'fait' } } });
  base[0].studio.etat = base[1].studio.etat = 'fait'; X.lancer(X.lot().photos.filter((p) => p.id === 'c'));   // relancé AVANT que la relecture d'arrêt revienne
  await rendre('charger', {}); v('arrêté puis relancé : la photo en cours est marquée, dans la bonne vue', der().occupe && der().tuile.join() === 'c' && der().vue === 'plan', der());
  await rendre('importphotos:studioUn', { ok: true, cout: 0, photo: { id: 'c', studio: { geste: 'humain', etat: 'fait' } } }); base[2].studio.etat = 'fait'; await rendre('charger', {}); v('fini : plus aucune marque', !der().tuile.length && !der().occupe, der());
  const so = fs.readFileSync(path.join(__dirname, '..', 'src', 'fenetres', 'socle.js'), 'utf8'); v('la page de la photo en cours s’ouvre toute seule', /data-pages-suivre="' \+ esc\(EN_COURS\)/.test(s) && /getAttribute\('data-pages-suivre'\)/.test(so), '');
  console.log(fautes ? fautes + ' faute(s)' : 'TOUT EST BON'); process.exit(fautes ? 1 : 0);
})().catch((e) => { console.log('✗ ' + (e.stack || e)); process.exit(1); });
