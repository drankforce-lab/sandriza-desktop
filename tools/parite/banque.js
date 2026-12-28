'use strict';
/* Scénarios de parité — la conciliation bancaire (étape 4) : les données (purge à 6 ans, aperçu du cache Square), créer,
   supprimer (même verrouillée), les lignes du relevé et les dépôts (verrou, administrateur général), apparier, notes,
   compléter (à écart nul seulement), verrouiller, les imports (Square par mois, dépenses en sorties — sans doublons),
   le CSV rendu en texte ; et l'envoi À LA VERSION ATTENDUE (409 → la version courante ; 423 → la dernière prise).
   Les documents composés par la page (PDF, CSV téléchargé, archive) sont neutres au banc : des fonctions internes. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const SUPER = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'superadmin' };
const ADMIN = Object.assign({}, SUPER, { role: 'admin' });
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const OK = [T('set_config', { ok: true })];
const OCT = { id: 'rec_oct', year: 2026, label: 'Octobre', status: 'open', createdAt: '2026-11-01T00:00:00Z', updatedAt: '2026-11-01T00:00:00Z', lockedAt: null,
  bankEntries: [{ id: 'be_1', date: '2026-10-31', description: 'Dépôt SQ', amount: 95, status: 'matched', matchedPayoutId: 'sp_1', notes: '' },
    { id: 'be_2', date: '2026-10-15', description: 'Frais "mensuels"', amount: -3.5, type: 'frais', status: 'unmatched', matchedPayoutId: null }],
  squarePayouts: [{ id: 'sp_1', arrivalDate: '2026-10-31', description: 'Dépôt', amount: 95, status: 'matched', matchedEntryId: 'be_1', txIds: [] },
    { id: 'sp_2', arrivalDate: '2026-10-20', amount: 40, status: 'unmatched', matchedEntryId: null, txIds: [], source: 'square_cache', periodFrom: '2026-10-01' }],
  adjustments: [{ amount: -1 }], notes: 'à revoir' };
const SEPT = { id: 'rec_sep', year: 2026, label: 'Septembre', status: 'locked', createdAt: '2026-10-01T00:00:00Z', updatedAt: '2026-10-05T00:00:00Z', lockedAt: '2026-10-05T00:00:00Z',
  bankEntries: [{ id: 'be_9', date: '2026-09-30', amount: 10, status: 'unmatched', matchedPayoutId: null }], squarePayouts: [], adjustments: [], notes: '' };
const EQUI = { id: 'rec_eq', year: 2026, label: 'Août', status: 'open', createdAt: '2026-09-01T00:00:00Z', updatedAt: '2026-09-01T00:00:00Z', lockedAt: null,
  bankEntries: [{ id: 'be_5', date: '2026-08-31', amount: 50, status: 'unmatched', matchedPayoutId: null }],
  squarePayouts: [{ id: 'sp_5', arrivalDate: '2026-08-31', amount: 50, status: 'unmatched', matchedEntryId: null, txIds: [] }], adjustments: [], notes: '' };
const SQ = { data: [
  { id: 't1', created_at: '2026-10-03T10:00:00Z', total_money: { amount: 10000 }, processing_fee: [{ amount_money: { amount: 290 } }] },
  { id: 't2', created_at: '2026-10-09T10:00:00Z', total_money: { amount: 2500 }, processing_fee: [{ amount_money: { amount: 73 } }] },
  { id: 't3', created_at: '2026-11-03T10:00:00Z', total_money: { amount: 5000 } },
  { id: 't4', created_at: '' }], ts: 1 };
const DEP = [{ id: 'exp1', date: '2026-10-10', amount: 100, tps: 5, tvq: 9.98, category: 'loyer', supplier: 'Proprio', description: 'loyer oct' },
  { id: 'exp2', date: '2026-11-02', amount: '20.5', category: 'inconnue' },
  { id: 'exp3', date: '2025-12-31', amount: 7, category: 'web' }];
const BASE = { elg_bankrec_2026: [OCT, SEPT, EQUI], elg_bankrec_2020: [{ id: 'rec_vieux', year: 2020, bankEntries: [], squarePayouts: [] }],
  elg_sq_pmts_2026: SQ, elg_expenses: DEP };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: SUPER, base: BASE, serveur: OK, horloge: Date.UTC(2026, 10, 30, 12), graine: 11, effets: true }, extra || {});
// « Pas super » : la fiche du personnel doit EXISTER (staff.js isSuper lit getStaffById ; sans fiche, il répond « super »)
const NON_SUPER = { staff: ADMIN, base: Object.assign({}, BASE, { elg_staff_users: [Object.assign({ active: true }, ADMIN)] }) };
const sans = (k) => { const b = Object.assign({}, BASE); delete b[k]; return b; };

module.exports = [
  // ── les données ──
  S('banque:donnees', 'sans droit « bankrec »', [{}], { droits: ['orders'] }),
  S('banque:donnees', 'la liste de l’année (purge de 2020, à la limite des 6 ans)', [{}]),
  S('banque:donnees', 'une conciliation : l’aperçu du cache Square', [{ annee: '2026', id: 'rec_oct' }]),
  S('banque:donnees', 'introuvable', [{ annee: 2026, id: 'zz' }]),
  S('banque:donnees', 'année hors de la fenêtre (2015), sans être super', [{ annee: 2015 }], NON_SUPER),
  S('banque:donnees', 'cache Square ancien (tableau brut)', [{ annee: 2026, id: 'rec_eq' }], { base: Object.assign({}, BASE, { elg_sq_pmts_2026: SQ.data.slice(0, 1) }) }),
  // ── créer, supprimer ──
  S('banque:creer', 'avec un libellé', [2026, ' Novembre ']),
  S('banque:creer', 'libellé vide : la date du jour', ['2026', '']),
  S('banque:creer', 'sans être administrateur général', [2026, 'x'], NON_SUPER),
  S('banque:creer', 'refus 423 : la dernière version prise', [2026, 'x'], { serveur: [T('set_config', { error: 'verrouillee' }, 423)] }),
  S('banque:creer', 'refus 409 : la version courante', [2026, 'x'], { serveur: [T('set_config', { error: 'config_stale', current: [EQUI] }, 409)] }),
  S('banque:creer', 'refus du serveur (500)', [2026, 'x'], { serveur: [T('set_config', { error: 'panne' }, 500)] }),
  S('banque:supprimer', 'une conciliation verrouillée', [2026, 'rec_sep']),
  S('banque:supprimer', 'introuvable', [2026, 'zz']),
  // ── le relevé ──
  S('banque:entree', 'ajout', [2026, 'rec_oct', '', { date: '2026-10-16', description: 'Retrait', amount: '-12.345', type: 'retrait', notes: 'n', autre: 'x' }]),
  S('banque:entree', 'modification (l’appariement reste)', [2026, 'rec_oct', 'be_1', { date: '2026-10-30', amount: 'abc' }]),
  S('banque:entree', 'sur une conciliation verrouillée', [2026, 'rec_sep', '', { amount: 1 }]),
  S('banque:entree', 'conciliation introuvable', [2026, 'zz', '', { amount: 1 }]),
  S('banque:entree', 'sans être super', [2026, 'rec_oct', '', { amount: 1 }], NON_SUPER),
  S('banque:entree-jeter', 'appariée : le dépôt est libéré', [2026, 'rec_oct', 'be_1']),
  S('banque:entree-jeter', 'verrouillée', [2026, 'rec_sep', 'be_9']),
  // ── les dépôts ──
  S('banque:versement', 'ajout', [2026, 'rec_oct', '', { arrivalDate: '2026-10-28', periodFrom: '2026-10-01', periodTo: '2026-10-27', amount: '33.10', description: 'Virement' }]),
  S('banque:versement', 'modification', [2026, 'rec_oct', 'sp_2', { amount: 41, notes: 'corrigé' }]),
  S('banque:versement-jeter', 'apparié : la ligne est libérée', [2026, 'rec_oct', 'sp_1']),
  // ── apparier ──
  S('banque:apparier', 'défait les anciens liens', [2026, 'rec_oct', 'be_2', 'sp_1']),
  S('banque:apparier', 'dépôt introuvable : rien ne part', [2026, 'rec_oct', 'be_2', 'zz']),
  S('banque:desapparier', 'défait', [2026, 'rec_oct', 'be_1']),
  S('banque:desapparier', 'déjà libre : rien ne part', [2026, 'rec_oct', 'be_2']),
  S('banque:notes', 'notes', [2026, 'rec_oct', 'vérifié avec la banque']),
  // ── compléter, verrouiller ──
  S('banque:completer', 'à écart nul : complétée', [2026, 'rec_eq']),
  S('banque:completer', 'avec un écart : en cours', [2026, 'rec_oct']),
  S('banque:completer', 'un écart de quelques cents : en cours', [2026, 'rec_eq'], { base: Object.assign({}, BASE, { elg_bankrec_2026: [Object.assign({}, EQUI, { bankEntries: [Object.assign({}, EQUI.bankEntries[0], { amount: 50.4 })] })] }) }),
  S('banque:verrouiller', 'verrouiller', [2026, 'rec_eq']),
  S('banque:verrouiller', 'déjà verrouillée', [2026, 'rec_sep']),
  // ── les imports ──
  S('banque:importer', 'Square : un dépôt par mois, octobre déjà là', [2026, 'rec_oct', 'square']),
  S('banque:importer', 'Square : dans une conciliation neuve', [2026, 'rec_eq', 'square']),
  S('banque:importer', 'Square : cache vide', [2026, 'rec_eq', 'square'], { base: sans('elg_sq_pmts_2026') }),
  S('banque:importer', 'dépenses : en sorties négatives, une seule écriture', [2026, 'rec_eq', 'depenses']),
  S('banque:importer', 'dépenses : aucune', [2026, 'rec_eq', 'depenses'], { base: sans('elg_expenses') }),
  S('banque:importer', 'dépenses : déjà importées', [2026, 'rec_eq', 'depenses'], { base: Object.assign({}, BASE, { elg_bankrec_2026: [Object.assign({}, EQUI, { squarePayouts: EQUI.squarePayouts.concat([{ id: 'sp_x', amount: -114.98, expId: 'exp1', status: 'unmatched' }]) })] }) }),
  S('banque:importer', 'dépenses : sur verrouillée', [2026, 'rec_sep', 'depenses']),
  // ── le document rendu en texte (les autres sont composés par la page) ──
  S('banque:document', 'CSV en texte', [2026, 'rec_oct', 'csvtexte']),
  S('banque:document', 'CSV : introuvable', [2026, 'zz', 'csvtexte']),
  S('banque:document', 'sans être super', [2026, 'rec_oct', 'csvtexte'], NON_SUPER),
];
