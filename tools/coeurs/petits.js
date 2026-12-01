'use strict';
/* Petits gestes encore liés à la page (étape 8.3, mode natif) : la boîte de réception du formulaire de contact (relue par relireListe, « lu » en un appel), les notes de version (la version de l'application par la coquille), le réassort prévu (le volet ancré, effet dockOuvrir) et l'impression d'un état de compte (effet etatCompteImprimer : la page d'impression native). Portes dans pont.js. */
module.exports = {
  env: ['localStorage', 'sessionStorage', 'Staff', 'Toast', 'window', 'Billing', 'fetch', 'navigator', 'crypto', 'Date', 'Math', 'Intl', 'console', 'setTimeout'],
  turso: ['setConfig', 'configListUpsert', 'configListRemove', 'lastListError', 'marketing'],
  globaux: ['_logEchec'],
  modules: [
    // ⚠ gardé par typeof dans la porte : sans lui, « ouvrir l'assistante » répondrait « indisponible » au moteur, en silence
    { fichier: 'assistante.js', global: 'Assistante', coeurs: ['_droit', 'CIBLES'] },
    { fichier: 'admin.js', global: 'Admin', coeurs: ['_contactInboxDonnees'] },
    { fichier: 'pont.js', global: 'Pont', ouverture: '(() => {', coeurs: ['pagesInbox', 'previsionReappro', 'etatImprimer', 'notesLire', 'maintenanceOuvrirOp', 'assistanteOuvrir', 'configOuvrir'],
      exclure: ['_session', '_droit', '_non', '_ouvrirFenetre'] },
  ],
};
