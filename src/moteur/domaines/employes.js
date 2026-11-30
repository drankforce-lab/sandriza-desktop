'use strict';
/* ══ LE DOMAINE EMPLOYÉS (étape 6) — d'après pont.js employes* ══
   RIEN N'EST RÉÉCRIT : employes-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/employes.js) depuis pont.js
   (les portes), employes.js (horaires, pointage, congés, paie) et staff.js (la personne, les rôles — staff.js lit sa
   propre session du personnel dans le magasin). La gestion demande staff:edit (revérifiée au cœur ET au serveur) ;
   le pointage de la personne connectée ne demande qu'une session : chacun pointe pour soi.
   Le portail RH (politiques, dossier, documents, feuillets) passe par le serveur (rh) : le NAS et la banque ne sont
   révélés que par code, au serveur. */
const E = require('../site-env');
const { non } = require('../outils');

const DROITS = ['staff', 'staff:view', 'staff:edit'];
const inst = (ctx) => E.instance(ctx, 'employes', DROITS, (env) => require('../employes-coeur')(env), (env) => ({
  // pont.js _session / _droit / _non : la session est vérifiée par le domaine AVANT la porte ; les droits, relus d'avance
  _session: () => true, _droit: (p) => env.Staff.can(p), _non: (motif) => ({ ok: false, motif }),
}));
const porte = (nom) => async (ctx, ...a) => {
  if (!(await ctx.session())) return non('session');
  return (await E.preparer(ctx, inst(ctx))).Pont[nom](...a);
};

module.exports = {
  'employes:donnees': porte('employesDonnees'),
  'employes:paie': porte('employesPaie'),
  'employes:paieCsv': porte('employesPaieCsv'),
  'employes:periode': porte('employesPeriode'),
  'employes:fiche': porte('employesFiche'),
  'employes:ajouter': porte('employesAjouter'),
  'employes:retirer': porte('employesRetirer'),
  'employes:reglages': porte('employesReglages'),
  'employes:quart': porte('employesQuart'),
  'employes:quartSupprimer': porte('employesQuartSupprimer'),
  'employes:copierSemaine': porte('employesCopierSemaine'),
  'employes:pointage': porte('employesPointage'),
  'employes:pointageSupprimer': porte('employesPointageSupprimer'),
  'employes:taux': porte('employesTaux'),
  'employes:conge': porte('employesConge'),
  'employes:congeSupprimer': porte('employesCongeSupprimer'),
  'employes:approuver': porte('employesApprouver'),
  'employes:rouvrir': porte('employesRouvrir'),
  'employes:publier': porte('employesPublier'),
  'employes:demander': porte('employesDemander'),
  'employes:demandeAnnuler': porte('employesDemandeAnnuler'),
  'employes:mesDemandes': porte('employesMesDemandes'),
  'employes:demandeTraiter': porte('employesDemandeTraiter'),
  'employes:politiques': porte('employesPolitiques'),
  'employes:politiqueEcrire': porte('employesPolitiqueEcrire'),
  'employes:politiqueRetirer': porte('employesPolitiqueRetirer'),
  'employes:dossier': porte('employesDossier'),
  'employes:dossierEcrire': porte('employesDossierEcrire'),
  'employes:dossierReveler': porte('employesDossierReveler'),
  'employes:docs': porte('employesDocs'),
  'employes:docTeleverser': porte('employesDocTeleverser'),
  'employes:docOuvrir': porte('employesDocOuvrir'),
  'employes:docJournal': porte('employesDocJournal'),
  'employes:docRetirer': porte('employesDocRetirer'),
  'employes:feuillets': porte('employesFeuillets'),
  'employes:monEtat': porte('employesMonEtat'),
  'employes:pointer': porte('employesPointer'),
};
