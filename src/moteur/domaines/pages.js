'use strict';
/* ══ LE DOMAINE PAGES, LIENS D'ACCÈS ET TABLEAU DE BORD (étape 7) — d'après pont.js pages:*, liens:*, tableau:* ══
   RIEN N'EST RÉÉCRIT : pages-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/pages.js) depuis pont.js (les
   portes), admin.js et ce que le tableau de bord lit (compta.js, backup.js, currency.js, livechat.js, expenses.js,
   payments.js, vehicules.js). La mécanique « temps réel » de la page (recharger sa mémoire, annoncer les messages)
   reste la sienne. Les systèmes de tailles du guide (window.SZG_SYSTEMES de shop.js) sont copiés tels quels.
   RESTENT À LA PAGE : l'ouverture d'une tuile du tableau, la boîte de réception (elle resynchronise la liste de la
   page). Les points d'attention sont dans le domaine poste. */
module.exports = require('../porte-pont').domaine('pages', (env) => require('../pages-coeur')(env), {
  'pages:donnees': 'pagesDonnees',
  'pages:sizes:ecrire': 'pagesSizesEcrire',
  'pages:politique:apercu': 'pagesPolitiqueApercu',
  'pages:faq:ecrire': 'pagesFaqEcrire',
  'pages:contact:ecrire': 'pagesContactEcrire',
  'pages:vedette:ajouter': 'pagesVedetteAjouter',
  'pages:vedette:retirer': 'pagesVedetteRetirer',
  'pages:footer': 'pagesFooter',
  'pages:custom:footer': 'pagesCustomFooter',
  'pages:custom:supprimer': 'pagesCustomSupprimer',
  'pages:inbox:supprimer': 'pagesInboxSupprimer',
  'pages:inbox:vider': 'pagesInboxVider',
  'pages:politique:ecrire': 'pagesPolitiqueEcrire',
  'pages:custom:donnees': 'pagesCustomDonnees',
  'pages:custom:ecrire': 'pagesCustomEcrire',
  'liens:paquets': 'liensPaquets',
  'liens:liste': 'liensListe',
  'liens:creer': 'liensCreer',
  'liens:revoquer': 'liensRevoquer',
  'liens:supprimer': 'liensSupprimer',
  'liens:motdepasse': 'liensMotDePasse',
  'liens:journal': 'liensJournal',
  'liens:comptes': 'liensComptes',
  'liens:courriel': 'liensCourriel',
  'tableau:lire': 'tableauLire',
  'tableau:etiquettesVu': 'tableauEtiquettesVu',
  'tableau:soldes': 'tableauSoldes',
  'tableau:verrous': 'tableauVerrous',
  'tableau:tuiles': 'tableauTuiles',
  'tableau:sauvegarde': 'tableauSauvegarde',
});
