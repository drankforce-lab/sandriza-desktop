'use strict';
/* La sécurité des accès (étape 6) : les comptes du personnel (lecture, formulaire, création et modification, actif,
   suppression, invitation), les réglages (politique des mots de passe, inactivité, restriction géographique), les
   vérifications d'inactivité, la double authentification (état, enrôlement, confirmation TOTP, exemption,
   désactivation, réinitialisation, clés, sessions), et le GARDIEN (administrateur général : état, déverrouillage,
   réglages, panique, restauration). Portes dans pont.js ; cœur dans staff.js.
   ⚠ staff.js juge LUI-MÊME la personne d'après la session du personnel du magasin (elg_staff_session). Le serveur
   revérifie tout (staff_mfa, lock_admin, staff_users) : aucune décision de sécurité ne repose sur ce fichier seul.
   ⚠ Le journal d'audit (addLog) est copié TEL QUEL : comme dans la page, il nomme l'adresse IP du poste (demandée PAR LA PAGE au
   service externe, routine IP_POSTE) et nomme le navigateur de la page. « Ma localisation » est demandée à la page. */
module.exports = {
  env: ['localStorage', 'sessionStorage', 'Toast', 'window', 'fetch', 'navigator', 'Admin', 'QR', 'Date', 'Math', 'Intl', 'console'],
  turso: ['setConfig', 'configListUpsert', 'configListRemove', 'lastListError', 'marketing', 'staffUpsert', 'lockAdmin',
    'ecrireConfig', 'staffRemove', 'staffMfa', 'coffreDeposer', 'presence', 'gardien'],
  globaux: ['_logEchec'],
  modules: [
    // (2026-12-01) l'envoi des courriels : sans lui, ces branches ne s'exécutaient JAMAIS au moteur (garde typeof muette)
    { fichier: 'newsletter.js', global: 'Newsletter', coeurs: ['_wrap', 'apiSend', 'bilingualHtml', 'fromTransactionnel'] },
    { fichier: 'staff.js', global: 'Staff', coeurs: ['secDonnees', 'secPwPolicyEcrireCoeur', 'secInactiviteEcrireCoeur', 'secGeoEcrireCoeur',
      'secVerifInactiviteStaffCoeur', 'secVerifInactiviteClientCoeur', 'secFormDonnees', 'secCompteEcrireCoeur',
      'secSupprimerCoeur', 'secCompteActifCoeur', 'secInvitationCoeur', 'secMfaEtatCoeur', 'secMfaInitCoeur', 'secMfaExemptCoeur', 'secMfaDisableCoeur',
      'secMfaConfirmCoeur', 'secMfaReinitCoeur', 'secMfaClesRetirerCoeur', 'secMfaCleReproposerCoeur', 'secMfaSessionsCoeur',
      'gardienEtatCoeur', 'gardienDeverrouillerCoeur', 'gardienReglerCoeur', 'gardienPaniqueCoeur', 'gardienRestaurerCoeur',
      // ce que la fiche d'employé emprunte à staff.js
      'can', 'getStaffUsers', 'ROLES'],
      // l'adresse IP du poste : demandée PAR LA PAGE (admin-routines IP_POSTE), comme son journal d'audit
      exclure: ['_fetchIP'] },
    // un nouveau compte marqué « employé » : sa fiche d'employé (l'horaire, la paie, le portail RH)
    { fichier: 'employes.js', global: 'Employes', coeurs: ['employeAjouter'] },
    { fichier: 'pont.js', global: 'Pont', ouverture: '(() => {', coeurs: ['securiteDonnees', 'securitePwPolicyEcrire', 'securiteInactiviteEcrire',
      'securiteGeoEcrire', 'securiteVerifStaff', 'securiteVerifClient', 'securiteForm', 'securiteCompteEcrire',
      'securiteCompteSupprimer', 'securiteCompteActif', 'securiteCompteInvitation', 'securiteMfaEtat', 'securiteMfaInit', 'securiteMfaConfirmer',
      'securiteMfaExempter', 'securiteMfaDesactiver', 'securiteMfaReinit', 'securiteMfaClesRetirer', 'securiteMfaCleReproposer',
      'securiteMfaSessions', 'gardienEtat', 'gardienDeverrouiller', 'gardienRegler', 'gardienPanique', 'gardienRestaurer'],
      exclure: ['_session', '_droit', '_non'] },
  ],
};
