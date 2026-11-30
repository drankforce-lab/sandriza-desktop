#!/usr/bin/env node
'use strict';
/* ══ LES TÉMOINS DU BANC DE PARITÉ ══
   Chaque règle réécrite dans le moteur doit avoir un témoin : une faute injectée (remplacement de texte dans le code
   du moteur) qui DOIT faire rougir le banc de parité. Un témoin resté vert = un scénario trop faible : on le dit.
   Le fichier est TOUJOURS restauré (même en cas d'arrêt), et le banc tourne UN À LA FOIS (un seul Chrome).
     node tools/temoins-moteur.js <domaine>          (les témoins de tools/parite/temoins/<domaine>.js)
   ⚠ Ne pas lancer pendant une livraison (le banc de livraison lit le même dossier de travail). */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const RACINE = path.join(__dirname, '..');
const domaine = process.argv[2];
if (!domaine) { console.error('usage : node tools/temoins-moteur.js <domaine>'); process.exit(2); }
// 2e argument (facultatif) : seulement les témoins de ces opérations — « photos:toutes,photos:pivoter ».
const SEULES = String(process.argv[3] || '').split(',').map((x) => x.trim()).filter(Boolean);
const TEMOINS = require(path.join(__dirname, 'parite', 'temoins', domaine + '.js'))
  .filter((t) => !SEULES.length || [].concat(t.ops || []).some((o) => SEULES.includes(o)));

/* ⚠ UN ARRÊT BRUTAL (tâche tuée) NE PASSE PAS PAR process.on('exit') : le fichier faussé resterait faussé. La copie
   d'origine est donc AUSSI posée sur le disque, et reprise au lancement suivant. */
const GARDE = path.join(RACINE, '.temoin-en-cours.json');
if (fs.existsSync(GARDE)) {
  try { const g = JSON.parse(fs.readFileSync(GARDE, 'utf8')); fs.writeFileSync(g.fichier, g.texte); console.log('  (restauré après un arrêt brutal : ' + path.relative(RACINE, g.fichier) + ')'); } catch (e) {}
  try { fs.unlinkSync(GARDE); } catch (e) {}
}
let enCours = null;   // { fichier, texte } à restaurer
const restaurer = () => { if (enCours) { fs.writeFileSync(enCours.fichier, enCours.texte); enCours = null; try { fs.unlinkSync(GARDE); } catch (e) {} } };
process.on('exit', restaurer);
process.on('SIGINT', () => { restaurer(); process.exit(130); });

let muets = 0;
for (const t of TEMOINS) {
  const f = path.join(RACINE, t.fichier);
  const texte = fs.readFileSync(f, 'utf8');
  const n = texte.split(t.de).length - 1;
  if (n !== 1) { console.log('  ✗ « ' + t.nom + ' » : le texte à fausser apparaît ' + n + ' fois (il faut 1)'); muets++; continue; }
  enCours = { fichier: f, texte };
  fs.writeFileSync(GARDE, JSON.stringify(enCours));
  fs.writeFileSync(f, texte.replace(t.de, () => t.a));
  // Seulement les scénarios de l'opération visée (t.ops), sinon tout le domaine.
  const env = Object.assign({}, process.env, t.ops ? { PARITE_OPS: [].concat(t.ops).join(',') } : {});
  const r = spawnSync(process.execPath, [path.join(__dirname, 'banc-parite-moteur.js'), domaine], { cwd: RACINE, encoding: 'utf8', timeout: 900000, env });
  restaurer();
  const sortie = (r.stdout || '') + (r.stderr || '');
  const rouge = /✗ PARITÉ/.test(sortie);
  const qui = (sortie.match(/✗ ([^\n]+)\n\s+ancien/) || [])[1] || '';
  if (rouge) console.log('  ✓ « ' + t.nom + ' » attrapé' + (qui ? ' (' + qui.trim().slice(0, 70) + ')' : ''));
  else { console.log('  ✗ « ' + t.nom + ' » RESTÉ VERT — scénario trop faible'); muets++; }
}
if (muets) { console.log('✗ ' + muets + ' témoin(s) muet(s) sur ' + TEMOINS.length); process.exit(1); }
console.log('✓ ' + TEMOINS.length + ' témoins, tous attrapés');
