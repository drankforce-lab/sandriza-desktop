'use strict';
/* Les employés (étape 6) : horaires (quarts, copie de semaine, publication), pointage (par la gestion, et chacun pour
   soi), taux datés, congés et demandes, approbation et réouverture d'une période, rapport de paie (et son CSV),
   réglages ; le portail RH par le serveur (politiques, dossier — NAS et banque révélés par code —, documents,
   feuillets). Portes dans pont.js ; cœur dans employes.js ; la personne et les rôles, de staff.js (qui lit sa propre
   session du personnel dans le magasin). */
module.exports = {
  env: ['localStorage', 'sessionStorage', 'Toast', 'window', 'fetch', 'navigator', 'Date', 'Math', 'Intl', 'console'],
  turso: ['setConfig', 'configListUpsert', 'configListRemove', 'lastListError', 'marketing', 'empHorairePublier', 'staffUpsert', 'rh'],
  globaux: ['_logEchec'],
  modules: [
    { fichier: 'staff.js', global: 'Staff', coeurs: ['ROLES', 'can', 'getCurrentStaff', 'getStaffUsers'] },
    { fichier: 'employes.js', global: 'Employes', coeurs: ['donnees', 'paie', 'paieCsv', 'periode', 'ficheEcrire', 'tauxEcrire', 'reglagesEcrire',
      'employeAjouter', 'employeRetirer', 'publierHoraire', 'demandeEcrire', 'demandeAnnuler', 'mesDemandes', 'demandeTraiter', 'horaireEcrire',
      'horaireSupprimer', 'horairesCopier', 'congeEcrire', 'congeSupprimer', 'pointageEcrire', 'pointageSupprimer', 'approuver', 'rouvrir',
      'monEtat', 'pointer'] },
    { fichier: 'pont.js', global: 'Pont', ouverture: '(() => {', coeurs: ['employesDonnees', 'employesPaie', 'employesPaieCsv', 'employesPeriode', 'employesFiche', 'employesAjouter', 'employesRetirer', 'employesReglages', 'employesQuart', 'employesQuartSupprimer', 'employesCopierSemaine', 'employesPointage', 'employesPointageSupprimer', 'employesTaux', 'employesConge', 'employesCongeSupprimer', 'employesApprouver', 'employesRouvrir', 'employesPublier', 'employesDemander', 'employesDemandeAnnuler', 'employesMesDemandes', 'employesDemandeTraiter', 'employesPolitiques', 'employesPolitiqueEcrire', 'employesPolitiqueRetirer', 'employesDossier', 'employesDossierEcrire', 'employesDossierReveler', 'employesDocs', 'employesDocTeleverser', 'employesDocOuvrir', 'employesDocJournal', 'employesDocRetirer', 'employesFeuillets', 'employesMonEtat', 'employesPointer'],
      exclure: ['_session', '_droit', '_non'] },
  ],
};
