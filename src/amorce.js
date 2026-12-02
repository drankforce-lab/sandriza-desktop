'use strict';
/* ══ L'AMORCE (2026-12-02) — le PREMIER fichier chargé (package.json « main ») ══
   Elle applique le correctif actif de cette version (src/correctifs.js : retour arrière d'abord, puis le correctif en attente,
   enfin la SUBSTITUTION À LA LECTURE), puis charge main.js — qui peut donc lui-même être corrigé.
   ⚠ JAMAIS BLOQUANTE : une panne des correctifs n'empêche pas l'application de démarrer — elle démarre sans correctif.
   ⚠ Elle ne se corrige pas par correctif (ni correctifs.js) : un changement ici demande une version complète. */
const path = require('path');
try {
  const { app } = require('electron');
  const C = require('./correctifs');
  const base = app.getVersion();
  const canal = require('./essai').actif ? 'essai' : 'production';
  const userData = app.getPath('userData');
  const numero = C.demarrage(userData, base);
  const fichiers = C.appliquer(userData, base, numero, path.join(__dirname, '..'));
  global.__szCorrectif = { base, canal, numero, fichiers };
} catch (e) {
  global.__szCorrectif = { erreur: String((e && e.message) || e) };
}
require('./main');
