'use strict';
/* Les verrous de fiche que les FENÊTRES prennent et rendent (étape 8.3, mode natif) : pont.js verrouPrendreOp (portée en
   liste blanche, droit d'ÉCRIRE dans cette portée) et verrouRendre (portée et id exigés). Copiés tels quels ; la prise et
   la libération sont celles du gestionnaire de verrous du moteur (ctx.verrous : lock_acquire/renew/release au serveur).
   ⚠ ACTIFS EN MODE NATIF SEULEMENT (index.js NATIF_SEUL) : tant que la page du site vit, ses verrous et ceux du moteur se
   croiseraient (deux renouvellements, un rendu qui ne libère pas la bonne prise). */
module.exports = {
  env: ['Admin', 'Staff', 'Date', 'Math', 'console'],
  turso: [],
  globaux: [],
  modules: [
    { fichier: 'pont.js', global: 'Pont', ouverture: '(() => {', coeurs: ['verrouPrendreOp', 'verrouRendre'],
      exclure: ['_session', '_droit', '_non', '_ouvrirFenetre', 'verrouPrendre'] },
  ],
};
