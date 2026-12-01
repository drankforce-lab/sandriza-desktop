'use strict';
/* Le document fiscal (étape 8.3, mode natif) : impot:document — admin.js _printDoc compose le HTML (remise TPS/TVQ, T2125, TP-80, grand livre, inventaire) et l'ouvrait dans une fenêtre du navigateur. Sans page, le HTML est capturé (window.open de remplacement) et devient un VRAI PDF dans le dossier des exports. */
module.exports = {
  env: ['localStorage', 'sessionStorage', 'Staff', 'Toast', 'window', 'document', 'fetch', 'navigator', 'crypto', 'Date', 'Math', 'Intl', 'console', 'setTimeout'],
  turso: ['setConfig', 'configListUpsert', 'configListRemove', 'lastListError', 'marketing'],
  globaux: ['_logEchec'],
  db: ['getOrders', 'getProducts', 'getRefunds'],
  modules: [
    { fichier: 'tax.js', global: 'Tax', coeurs: ['gstHst', 'qst'] },
    { fichier: 'compta.js', global: 'Compta', coeurs: ['rabaisDe', 'venteNetteDe', 'estVente', 'resultatCoeur'] },
    { fichier: 'expenses.js', global: 'Expenses', coeurs: ['CATS', 'CAT_MAP', 'getExpenses', 'getExpensesByYear', 'sumByTaxLine', 'totalTps', 'totalTpsTrim', 'totalTvq', 'totalTvqTrim', 'tpsAdmissible', 'tvqAdmissible'] },
    // ⚠ les branches GARDÉES (typeof X) du document : sans ces modules, elles ne s'exécuteraient jamais au moteur
    { fichier: 'vehicules.js', global: 'Vehicules', coeurs: ['bilanCoeur', 'dpaCoeur', 'partDepense'] },
    { fichier: 'payments.js', global: 'Payments', coeurs: ['getSquareSummary'] },
    { fichier: 'grandlivre.js', global: 'GrandLivre', coeurs: ['livreCoeur'] },
    { fichier: 'admin.js', global: 'Admin', coeurs: ['_impotDocumentCoeur'] },
    { fichier: 'pont.js', global: 'Pont', ouverture: '(() => {', coeurs: ['impotDocument'],
      exclure: ['_session', '_droit', '_non', '_ouvrirFenetre'] },
  ],
};
