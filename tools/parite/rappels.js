'use strict';
/* Scénarios de parité — les rappels (étape 6) : la liste (actifs d'abord, modèles déjà pris), les rappels DUS (seulement
   à qui a le droit des dépenses ; fermés d'office quand le travail est saisi), écrire (titre, date, fréquence inconnue),
   ajouter un modèle (déjà pris), fait (unique → inactif ; mensuel → l'échéance suivante), reporter (jours, date passée),
   supprimer, refus du serveur. Horloge : le 20 novembre 2026. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const H = Date.UTC(2026, 10, 20, 15);
const HF = Date.UTC(2027, 0, 5, 12);
const RAPPELS = [
  { id: 'rap_1', titre: 'Payer le loyer', frequence: 'mensuel', prochaine: '2026-11-15', jour: 15, module: 'depenses', actif: true, createdAt: '2026-01-02T10:00:00.000Z' },
  { id: 'rap_2', titre: 'Conciliation bancaire du mois', modele: 'conciliation-mois', frequence: 'mensuel', prochaine: '2026-12-05', jour: 5, module: '', actif: true },
  { id: 'rap_3', titre: 'Renouveler l’assurance', frequence: 'unique', prochaine: '2026-11-18', module: '', actif: true, note: 'Courtier : 514-555-0199' },
  { id: 'rap_4', titre: 'Ancien rappel', frequence: 'unique', prochaine: '2026-06-01', actif: false, dernierFait: '2026-06-01' }];
const DEPENSES = [{ id: 'exp_1', date: '2026-11-15', description: 'Loyer novembre', amount: 1800, category: 'loyer' }];
const BASE = { elg_rappels: RAPPELS, elg_expenses: DEPENSES };
const OK = { fichier: 'turso-proxy.php', json: { ok: true } };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [OK], horloge: H, graine: 5, effets: true }, extra || {});
const VUE = ['expenses:view'];

module.exports = [
  S('rappels:donnees', 'la liste et les modèles', []),
  S('rappels:donnees', 'en lecture seule', [], { droits: VUE }),
  S('rappels:etat', 'les rappels dus (le loyer saisi se ferme seul)', []),
  S('rappels:etat', 'sans le droit des dépenses : rien', [], { droits: ['orders'] }),
  S('rappels:etat', 'rien à saisir : le loyer reste dû', [], { base: Object.assign({}, BASE, { elg_expenses: [] }) }),
  S('rappels:ecrire', 'un nouveau rappel trimestriel', [{ titre: '  Remise TPS/TVQ  ', prochaine: '2027-01-31', frequence: 'trimestriel', module: 'impot', courriel: true, note: 'Formulaire FPZ-500' }]),
  S('rappels:ecrire', 'modifier le loyer (fréquence inconnue → une seule fois)', [{ id: 'rap_1', titre: 'Loyer', prochaine: '2026-12-15', frequence: 'zz', module: 'zz', jour: 40 }]),
  S('rappels:ecrire', 'sans titre', [{ titre: ' ', prochaine: '2026-12-01' }]),
  S('rappels:ecrire', 'date mal formée', [{ titre: 'X', prochaine: '15/12/2026' }]),
  S('rappels:ecrire', 'sans le droit d’ajouter', [{ titre: 'X', prochaine: '2026-12-01' }], { droits: VUE }),
  S('rappels:ecrire', 'le serveur refuse', [{ titre: 'Refusé', prochaine: '2026-12-01' }], { horloge: HF, serveur: [T('config_list_upsert', { error: 'droit_insuffisant' }, 403), OK] }),
  S('rappels:modele', 'les acomptes provisionnels', ['acomptes']),
  S('rappels:modele', 'modèle déjà pris', ['conciliation-mois']),
  S('rappels:modele', 'modèle inconnu', ['zz']),
  S('rappels:fait', 'unique : devient inactif', ['rap_3']),
  S('rappels:fait', 'mensuel : l’échéance suivante', ['rap_1']),
  S('rappels:fait', 'introuvable', ['zz']),
  S('rappels:reporter', 'de 7 jours', ['rap_3', 7]),
  S('rappels:reporter', 'à une date', ['rap_1', null, '2026-12-01']),
  S('rappels:reporter', 'à une date passée', ['rap_1', null, '2026-11-01']),
  S('rappels:supprimer', 'supprimé', ['rap_4']),
  S('rappels:supprimer', 'sans le droit de supprimer', ['rap_4'], { droits: ['expenses:view', 'expenses:edit'] }),
];
