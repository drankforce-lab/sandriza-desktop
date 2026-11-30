'use strict';
/* La mémoire native (étape 8) : le chargement complet des données (data.js TursoDB.fetchAll), copié par fermeture, qui
   remplit le magasin du moteur comme il remplit le stockage de la page — même portée (personnel / client / anonyme),
   même fusion non destructive. */
module.exports = {
  env: ['localStorage', 'sessionStorage', 'Staff', 'Toast', 'window', 'fetch', 'navigator', 'crypto', 'Date', 'Math', 'Intl', 'console', 'setTimeout'],
  turso: ['fetchAll'],
  db: ['resetHotCache'],
  globaux: ['_logEchec'],
  modules: [],
};
