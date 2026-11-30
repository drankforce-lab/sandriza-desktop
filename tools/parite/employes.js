'use strict';
/* Scénarios de parité — les employés (étape 6) : la semaine, la paie (et son CSV), la période, la fiche (commission,
   taux, salaire minimum), choisir et retirer un employé, les quarts (heures, chevauchement, congé), la copie de
   semaine, les pointages (entrée, sortie, trop long), les congés (motif, durée), la demande de la personne connectée
   (dans le passé refusée, annulée), le pointage pour soi (entrée puis sortie), l'approbation d'une période (pas finie,
   pointage ouvert), le portail RH (le serveur répond ; aucun NAS ni numéro de banque ici).
   Horloge : le vendredi 20 novembre 2026. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const H = Date.UTC(2026, 10, 20, 15);
const HF = Date.UTC(2027, 0, 5, 12);
const USERS = [
  { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin', active: true },
  { id: 's2', firstName: 'Julie', lastName: 'Côté', email: 'julie@exemple.ca', role: 'vendeur', active: true },
  { id: 's3', firstName: 'Marc', lastName: 'Roy', email: 'marc@exemple.ca', role: 'vendeur', active: true }];
const FICHES = [
  { id: 's1', employe: true, taux: 25, commission: 0, inclus: true, embauche: '2024-01-15' },
  { id: 's2', employe: true, taux: 17.5, commission: 3, inclus: true, embauche: '2025-03-01', poste: 'Conseillère' },
  { id: '_reglages', salaireMin: 16.10, vacancesMode: 'chaque_paie', periodicite: 'deux_semaines', debutPeriode: '2026-11-08' }];
const HORAIRES = [
  { id: 'qt_1', staffId: 's2', date: '2026-11-18', debut: '10:00', fin: '18:00', note: '' },
  { id: 'qt_2', staffId: 's2', date: '2026-11-19', debut: '12:00', fin: '20:00', note: 'Inventaire' },
  { id: 'cg_1', staffId: 's2', date: '2026-11-24', type: 'conge', motif: 'vacances', paye: false },
  { id: 'dm_1', type: 'demande', staffId: 's1', debut: '2026-12-22', fin: '2026-12-24', motif: 'vacances', statut: 'attente', le: '2026-11-10T10:00:00.000Z' }];
const POINTAGES = [
  { id: 'pt_1', staffId: 's2', entree: '2026-11-18T15:02:00.000Z', sortie: '2026-11-18T23:05:00.000Z', source: 'caisse' },
  { id: 'pt_2', staffId: 's2', entree: '2026-11-19T17:00:00.000Z', sortie: '2026-11-20T01:10:00.000Z', source: 'caisse', sansPause: true }];
const COMMANDES = [{ id: 'o1', posById: 's2', status: 'delivered', subtotal: 200, total: 229.95, createdAt: '2026-11-18T18:00:00.000Z', items: [] }];
const BASE = { elg_staff_users: USERS, elg_emp_fiches: FICHES, elg_emp_horaires: HORAIRES, elg_emp_pointages: POINTAGES, elg_orders: COMMANDES };
const OK = { fichier: 'turso-proxy.php', json: { ok: true } };
const TOUS = ['staff', 'staff:view', 'staff:edit'];
// staff.js juge la personne d'après SA session (rôle, permissions) : la session suit les droits du scénario.
const S = (op, nom, args, extra) => {
  const x = extra || {};
  const session = Object.assign({}, SESSION, { role: STAFF.role, permissions: x.droits || TOUS });
  return Object.assign({ nom, op, args, session, staff: STAFF, base: BASE, serveur: [OK], horloge: H, graine: 9, effets: true, droits: TOUS }, x);
};
const LIRE = ['staff', 'staff:view'];

module.exports = [
  S('employes:donnees', 'la semaine', ['2026-11-15']),
  S('employes:donnees', 'sans le droit de gérer', ['2026-11-15'], { droits: LIRE }),
  S('employes:paie', 'la paie de la période', ['2026-11-08', '2026-11-21']),
  S('employes:paieCsv', 'le CSV de la paie', ['2026-11-08', '2026-11-21']),
  S('employes:periode', 'la période précédente', ['2026-11-20', -1]),
  S('employes:fiche', 'commission et taux', [{ id: 's2', commission: 4, taux: 18, poste: 'Conseillère principale' }]),
  S('employes:fiche', 'sous le salaire minimum', [{ id: 's2', taux: 12 }]),
  S('employes:fiche', 'commission trop haute', [{ id: 's2', commission: 80 }]),
  S('employes:fiche', 'introuvable', [{ id: 'zz' }]),
  S('employes:ajouter', 'Marc devient employé', ['s3']),
  S('employes:ajouter', 'un identifiant réservé', ['_reglages']),
  S('employes:retirer', 'Julie retirée', ['s2']),
  S('employes:quart', 'un quart', [{ staffId: 's2', date: '2026-11-21', debut: '09:00', fin: '17:00' }]),
  S('employes:quart', 'qui chevauche', [{ staffId: 's2', date: '2026-11-18', debut: '17:00', fin: '21:00' }]),
  S('employes:quart', 'un jour de congé', [{ staffId: 's2', date: '2026-11-24', debut: '09:00', fin: '17:00' }]),
  S('employes:quart', 'fin avant le début', [{ staffId: 's2', date: '2026-11-21', debut: '17:00', fin: '09:00' }]),
  S('employes:quartSupprimer', 'supprimé', ['qt_2']),
  S('employes:copierSemaine', 'copier la semaine', [{ de: '2026-11-15', vers: '2026-11-22' }]),
  S('employes:pointage', 'un oubli corrigé', [{ staffId: 's2', entree: '2026-11-17T15:00:00.000Z', sortie: '2026-11-17T21:00:00.000Z', note: 'oubli' }]),
  S('employes:pointage', 'plus de 16 heures', [{ staffId: 's2', entree: '2026-11-17T05:00:00.000Z', sortie: '2026-11-17T23:00:00.000Z' }]),
  S('employes:pointage', 'sortie avant l’entrée', [{ staffId: 's2', entree: '2026-11-17T15:00:00.000Z', sortie: '2026-11-17T10:00:00.000Z' }]),
  S('employes:pointageSupprimer', 'supprimé', ['pt_1']),
  S('employes:conge', 'un congé de maladie non payé', [{ staffId: 's2', debut: '2026-11-25', fin: '2026-11-26', motif: 'maladie' }]),
  S('employes:conge', 'motif inconnu', [{ staffId: 's2', debut: '2026-11-25', motif: 'zz' }]),
  S('employes:demander', 'une demande de congé', [{ debut: '2026-12-29', fin: '2026-12-31', motif: 'vacances', note: 'Les Fêtes' }]),
  S('employes:demander', 'dans le passé', [{ debut: '2026-11-01', motif: 'vacances' }]),
  S('employes:mesDemandes', 'mes demandes', []),
  S('employes:demandeAnnuler', 'annulée', ['dm_1']),
  S('employes:demandeTraiter', 'acceptée', ['dm_1', true, '']),
  S('employes:pointer', 'j’entre', []),
  S('employes:monEtat', 'mon état', []),
  S('employes:approuver', 'une période pas finie', ['2026-11-08']),
  S('employes:approuver', 'la période précédente', ['2026-10-25']),
  S('employes:quart', 'le serveur refuse', [{ staffId: 's2', date: '2026-11-21', debut: '09:00', fin: '12:00' }], { horloge: HF, serveur: [T('config_list_upsert', { error: 'droit_insuffisant' }, 403), OK] }),
  S('employes:politiques', 'les politiques (le serveur répond)', [], { serveur: [T('rh', { ok: true, politiques: [{ id: 'pol1', titre: 'Code vestimentaire' }] }), OK] }),
  S('employes:dossierReveler', 'le serveur refuse le code', ['s2', 'nas', '0000'], { serveur: [T('rh', { error: 'code' }, 403), OK] }),
];
