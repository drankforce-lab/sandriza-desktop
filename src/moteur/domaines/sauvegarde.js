'use strict';
/* ══ LE DOMAINE SAUVEGARDE (étape 7) ══
   RIEN N'EST RÉÉCRIT : sauvegarde-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/sauvegarde.js) depuis pont.js
   et backup.js. Tout passe par backup.php : le serveur tranche (administrateur général), le moteur ne fait que transmettre.
   TÉLÉCHARGER (2026-12-01) : le fichier chiffré part au dossier des exports (saveExport → effet enregistrerExport) ; le lien de
   téléchargement de la page est factice sans page. RESTAURER : la page se rechargeait pour tout relire ; sans page, la mémoire est rechargée (effet memoireRecharger). */
module.exports = require('../porte-pont').domaine('sauvegarde', (env) => require('../sauvegarde-coeur')(env), {
  'sauvegarde:donnees': 'sauvegardeDonnees',
  'sauvegarde:creer': 'sauvegardeCreer',
  'sauvegarde:progres': 'sauvegardeProgres',
  'sauvegarde:integrite': 'sauvegardeIntegrite',
  'sauvegarde:supprimer': 'sauvegardeSupprimer',
  'sauvegarde:purger': 'sauvegardePurger',
  'sauvegarde:photosAdresse': 'sauvegardePhotosAdresse',
  'sauvegarde:telecharger': 'sauvegardeTelecharger',
  // restaurer : le serveur réécrit la base (administrateur général) ; ensuite la mémoire de l'application est relue
  'sauvegarde:restaurer': 'sauvegardeRestaurer',
}, (env) => ({
  // backup.js _sauvegardeRestaurerCoeur → location.reload() 2 s après : sans page, la mémoire est rechargée (effet)
  location: { reload: () => { const c = env.C(); if (c.effets && c.effets.memoireRecharger) c.effets.memoireRecharger(); } },
  // backup.js _sauvegardeTelechargerCoeur : le lien de téléchargement de la PAGE (cliqué puis retiré) — sans page, il n'y a
  // rien à cliquer ; le fichier part au dossier des exports par _deposerDossier (window.sandrizaDesktop.saveExport).
  document: { createElement: () => ({ click: () => {}, remove: () => {} }), body: { appendChild: () => {} } },
  URL: { createObjectURL: () => 'blob:moteur', revokeObjectURL: () => {} },
  Blob: global.Blob, atob: global.atob,
}), { bureau: true });
