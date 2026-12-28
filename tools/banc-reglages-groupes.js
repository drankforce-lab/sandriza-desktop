'use strict';
/* Banc du regroupement de la page Réglages (src/reglages-groupes.js), sans fenêtre : aucune entrée perdue, aucune en
   double, chaque chemin mène à SON entrée, les droits restent ceux du menu, les entrées déplacées ont leur nouvelle porte.
     node tools/banc-reglages-groupes.js */
const fs = require('fs');
const path = require('path');
const { menus, page } = require('./jeu-reglages');
const RG = require('../src/reglages-groupes');
let fautes = 0;
const acte = (nom, ok, d) => { console.log((ok ? '  ✓ ' : '  ✗ ') + nom + (ok || !d ? '' : ' — ' + d)); if (!ok) fautes++; };
const feuilles = (its, l = []) => { (its || []).forEach((x) => { if (!x || x.sep) return; if (x.sub) feuilles(x.sub, l); else l.push(x); }); return l; };
const suivre = (M, c) => { const p = c.indexOf('|'), i = c.slice(0, p).split('.').map(Number); let it = { sub: M[i[0]].items }; for (let k = 1; k < i.length && it; k++) it = (it.sub || [])[i[k]]; return it && it.label === c.slice(p + 1) ? it : null; };

const M = menus('superadmin', []), P = page('superadmin', [], 'fr'), E = page('superadmin', [], 'en');
const entrees = P.groupes.flatMap((g) => g.entrees.filter((e) => !e.choix));
const cfg = feuilles((M.find((m) => m.label === 'Configuration') || {}).items);
const suivies = entrees.map((e) => suivre(M, e.c));
acte('chaque entrée de la page mène à son entrée de menu', suivies.every(Boolean));
const apps = suivies.filter(Boolean).map((x) => x.app);
acte('aucune fenêtre en double', new Set(apps).size === apps.length);
const perdues = cfg.filter((x) => !apps.includes(x.app) && !RG.HORS_PAGE.has(x.app)).map((x) => x.label);
acte('aucune entrée de Configuration perdue', !perdues.length, perdues.join(', '));
const inconnues = apps.filter((a) => !RG.GROUPES.some((g) => g.apps.includes(a)));
acte('chaque entrée a une carte déclarée', !inconnues.length, inconnues.join(', '));
const mortes = RG.GROUPES.flatMap((g) => g.apps).filter((a) => !apps.includes(a));
acte('aucune action déclarée qui n’existe plus au menu', !mortes.length, mortes.join(', '));
acte('les entrées retirées ne sont plus dans l’application', !M.some((m) => feuilles(m.items).some((x) => x.app === 'config-models' || x.app === 'devtools')));
acte('« Clés API » et « Objectifs » gardent leur première porte', apps.includes('config-cles') && M.some((m) => m.label !== 'Configuration' && feuilles(m.items).some((x) => x.app === 'objectifs')));
acte('neuf cartes', P.groupes.length === 9, P.groupes.map((g) => g.nom).join(', '));
acte('l’anglais a les mêmes cartes et les mêmes chemins', JSON.stringify(E.groupes.map((g) => g.entrees.map((e) => e.c))) === JSON.stringify(P.groupes.map((g) => g.entrees.map((e) => e.c))));
const prof = fs.readFileSync(path.join(__dirname, '../src/fenetres/profil.js'), 'utf8');
acte('le poste a sa place dans Mon profil', /data-ong="poste"/.test(prof) && /'demarrage'/.test(prof) && /'veille'/.test(prof) && /po-choisir/.test(prof));
const g = page('gerant', ['dashboard:view', 'orders:view', 'products:view'], 'fr'), mg = menus('gerant', ['dashboard:view', 'orders:view', 'products:view']);
acte('un rôle restreint voit moins, et rien hors de son menu', g.groupes.flatMap((x) => x.entrees).length < entrees.length && g.groupes.flatMap((x) => x.entrees).every((e) => suivre(mg, e.c)));
if (process.argv.includes('--montrer')) P.groupes.forEach((x) => console.log(x.nom + ' (' + x.entrees.length + ') : ' + x.entrees.map((e) => e.t).join(' · ')));
console.log(fautes ? '✗ RÉGLAGES : ' + fautes + ' faute(s)' : '✓ RÉGLAGES : ' + entrees.length + ' entrées, tous les actes tiennent');
process.exit(fautes ? 1 : 0);
