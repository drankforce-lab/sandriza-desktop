#!/usr/bin/env node
'use strict';
/* ══ LES MODULES « SANS DOM » DU SITE, REPRIS TELS QUELS DANS LE MOTEUR ══
   Certains modules du site ont été écrits sans toucher à la page (leurs cœurs ne parlent qu'à leurs dépendances) : le
   moteur les reprend mot pour mot, emballés dans une fabrique qui reçoit ces dépendances (env). Pour l'Atelier, qui a
   deux passages au canevas, voir tools/atelier-moteur-generer.js.
     node tools/moteur-porter.js            (tous)
   ⚠ À RELANCER quand le module du site change — le banc de parité dit si le moteur rend encore la même chose. */
const fs = require('fs');
const path = require('path');
const SITE = path.resolve(__dirname, '..', '..', 'Sandriza', 'assets', 'js');
const MODULES = [
  { src: 'images.js', global: 'Images', dest: 'images-migration.js', deps: ['DB', 'Staff', 'TursoDB'] },
  // les taxes par destination (tax.js) et la TVA de l'Union (conformite.js, préparée éteinte) : la caisse et la boutique
  { src: 'tax.js', ouverture: 'const Tax = (() => {', dest: 'taxes.js', deps: ['DB', 'localStorage'], stockage: true },
  // le compte de paiement (comptepaiement.js) : le fil, le solde, le contrôle — aucune dépendance
  { src: 'comptepaiement.js', ouverture: 'const ComptePaiement = (() => {', dest: 'comptepaiement.js', deps: [] },
  { src: 'conformite.js', ouverture: 'const Conformite = (() => {', dest: 'conformite.js', deps: ['DB', 'TursoDB', 'localStorage'], stockage: true },
  // la comptabilité (étape 4) : la part d'affaires d'un véhicule (vehicules.js, lue par les dépenses), les rapports et le
  // budget (compta.js), le livre en partie double (grandlivre.js) — l'arithmétique comptable, mot pour mot
  { src: 'vehicules.js', global: 'Vehicules', dest: 'vehicules.js', deps: ['Expenses', 'Staff', 'TursoDB', 'localStorage', 'Date', 'Math'], stockage: true },
  { src: 'compta.js', global: 'Compta', dest: 'compta.js', deps: ['Expenses', 'DB', 'Payments', 'TursoDB', 'localStorage', 'Date', 'Math'], stockage: true },
  { src: 'grandlivre.js', global: 'GrandLivre', dest: 'grandlivre.js', deps: ['Compta', 'Expenses', 'DB', 'Payments', 'TursoDB', 'localStorage', 'Date', 'Math'], stockage: true },
  // la clientèle 360 (étape 5) : tout ce que la boutique sait d'un client, pour les onglets de sa fiche
  { src: 'clientele.js', global: 'Clientele', dest: 'clientele.js', deps: ['DB', 'Staff', 'localStorage', 'Date'], stockage: true },
];
for (const m of MODULES) {
  const texte = fs.readFileSync(path.join(SITE, m.src), 'utf8').replace(/\r\n/g, '\n');
  const ouv = (m.ouverture || ('window.' + m.global + ' = (() => {')) + '\n';
  const debut = texte.indexOf(ouv), fin = texte.lastIndexOf('})();');
  if (debut < 0 || fin < 0) throw new Error(m.src + ' : bornes introuvables');
  const corps = texte.slice(debut + ouv.length, fin);
  const page = m.stockage ? /document\.|new Image\(|getContext|toDataURL|window\./ : /document\.|new Image\(|getContext|toDataURL|localStorage|window\./;
  if (page.test(corps)) throw new Error(m.src + ' : le corps touche la page — à porter à la main');
  const sortie = `'use strict';
/* ══ ${m.src.toUpperCase()} — GÉNÉRÉ depuis assets/js/${m.src} par tools/moteur-porter.js : NE PAS MODIFIER ICI ══
   Le corps est celui du site, mot pour mot ; ses dépendances (${m.deps.join(', ')}) viennent du moteur. */
module.exports = function creer(env) {
  const { ${m.deps.join(', ')} } = env;
${corps}};
`;
  fs.writeFileSync(path.resolve(__dirname, '..', 'src', 'moteur', m.dest), sortie);
  console.log('✓ src/moteur/' + m.dest);
}
