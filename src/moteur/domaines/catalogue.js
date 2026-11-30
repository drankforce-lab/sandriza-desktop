'use strict';
/* ══ LE DOMAINE BOÎTE ET CATALOGUE CSV (étape 7) — d'après pont.js boite:*, catalogio:* ══
   RIEN N'EST RÉÉCRIT : catalogue-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/catalogue.js) depuis pont.js (les
   portes), catalogio.js, admin.js (l'historique d'un produit) et cart.js (les avis de retour en stock en attente).
   À LA PAGE : l'écran du site qui se redessine, la barre de progression dessinée dans l'écran, les courriels « de retour
   en stock ». La boîte est une opération du serveur (boite). */
module.exports = require('../porte-pont').domaine('catalogue', (env) => require('../catalogue-coeur')(env), {
  'boite:saison': 'boiteSaison',
  'boite:proposer': 'boiteProposer',
  'boite:composer': 'boiteComposer',
  'boite:valider': 'boiteValider',
  'boite:devalider': 'boiteDevalider',
  'boite:prelever': 'boitePrelever',
  'boite:reglages': 'boiteReglages',
  'boite:reglagesEcrire': 'boiteReglagesEcrire',
  'boite:produits': 'boiteProduits',
  'catalogio:etat': 'catalogioEtat',
  'catalogio:exporter': 'catalogioExporter',
  'catalogio:modele': 'catalogioModele',
  'catalogio:analyser': 'catalogioAnalyser',
  'catalogio:lignes': 'catalogioLignes',
  'catalogio:appliquer': 'catalogioAppliquer',
  'catalogio:rapport': 'catalogioRapport',
  'catalogio:avis': 'catalogioAvis',
  'catalogio:reinit': 'catalogioReinit',
}, (env) => {
  const fx = () => env.C().effets || {};
  return {
    renderSection: (sec) => { if (fx().rafraichirSections) fx().rafraichirSections([sec]); },
    _sendBackInStockEmails: async (notifs, id) => (fx().courrielsRetourStock ? fx().courrielsRetourStock(notifs, id) : { sent: 0, failed: 0 }),
    _progres: () => {},
  };
});
