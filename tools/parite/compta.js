'use strict';
/* Scénarios de parité — la comptabilité (étape 4) : le rapport pluriannuel (ventes nettes, coût des marchandises,
   charges à leur part, frais Square, budget et écarts), le budget écrit au serveur (sur ce qui a été affiché), les
   clôtures (administrateur général vérifié au serveur), le livre en partie double (écritures dérivées + manuelles,
   balance, bilan, rapprochement), les écritures manuelles (validées, au serveur d'abord), les coûts d'IA, l'imprimé. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'superadmin' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const H = Date.UTC(2026, 10, 15, 12);
const it = (productId, quantity, price, name) => ({ productId, quantity, price, name: name || productId });
const ORDERS = [
  { id: 'o1', createdAt: '2026-03-10T12:00:00.000Z', status: 'delivered', subtotal: 100, discount: 20, couponDiscount: 20, autoDiscount: 0, shippingCost: 10, tps: 4.5, tvq: 8.98, total: 103.48, items: [it('p1', 2, 50)] },
  { id: 'o2', createdAt: '2026-07-02T12:00:00.000Z', status: 'confirmed', subtotal: 80, discount: 0, shippingCost: 0, tps: 4, tvq: 7.98, total: 91.98, items: [it('p2', 1, 45), it('p3', 1, 35, 'Foulard sans coût')] },
  { id: 'o3', createdAt: '2026-08-02T12:00:00.000Z', status: 'cancelled', subtotal: 999, items: [it('p1', 9, 111)] },
  { id: 'o4', createdAt: '2025-11-20T12:00:00.000Z', status: 'delivered', subtotal: 60, discount: 0, shippingCost: 5, items: [it('p2', 1, 60)] }];
const REFUNDS = [{ id: 'r1', orderId: 'o1', createdAt: '2026-03-20T12:00:00.000Z', subtotal: 50, shippingRefund: 0, tps: 2.5, tvq: 4.99, items: [it('p1', 1, 50)] }];
const PRODUITS = [{ id: 'p1', name: 'Robe', acquisitionCost: 20 }, { id: 'p2', name: 'Jupe', acquisitionCost: '35' }, { id: 'p3', name: 'Foulard' }];
const DEP = [
  { id: 'e1', date: '2026-02-01', category: 'loyer', amount: 1000, tps: 50, tvq: 99.75 },
  { id: 'e2', date: '2026-04-11', category: 'repas', amount: 80, tps: 4, tvq: 7.98 },
  { id: 'e3', date: '2026-05-05', category: 'telecom', amount: 100, tps: 5, tvq: 9.98, partAffaires: 60 },
  { id: 'e4', date: '2026-06-06', category: 'vehicule', amount: 70, tps: 3.5, tvq: 6.98 },
  { id: 'e5', date: '2026-09-09', category: 'assurance', amount: 300, tps: 15 },
  { id: 'e6', date: '2026-10-10', category: 'stock', amount: 500, tps: 25, tvq: 49.88 },
  { id: 'e7', date: '2025-12-12', category: 'pub', amount: 200, tps: 10, tvq: 19.95 }];
const SQ = { data: [{ id: 'q1', created_at: '2026-03-10T12:00:00Z', total_money: { amount: 10348 }, processing_fee: [{ amount_money: { amount: -310 } }] },
  { id: 'q2', created_at: '2026-07-02T12:00:00Z', total_money: { amount: 9198 }, processing_fee: [{ amount_money: { amount: 276 } }] }], ts: H - 60000 };
const BUDGETS = { 2026: { ventes: [1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000], pub: 1200 } };
const ECRITURES = [{ id: 'ec_1', date: '2026-12-31', libelle: 'Amortissement', lignes: [{ compte: '5600', debit: 120, credit: 0 }, { compte: '1590', debit: 0, credit: 120 }], note: '', par: 's1', cree: '2026-11-01T00:00:00.000Z' },
  { id: 'ec_2', date: '2025-06-30', libelle: 'Apport', lignes: [{ compte: '1000', debit: 500, credit: 0 }, { compte: '3000', debit: 0, credit: 500 }] }];
const BASE = { elg_orders: ORDERS, elg_refunds: REFUNDS, elg_products: PRODUITS, elg_expenses: DEP, elg_sq_pmts_2026: SQ, elg_budgets: BUDGETS, elg_ecritures: ECRITURES };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [], horloge: H, graine: 5, effets: true }, extra || {});
const sans = (k) => { const b = Object.assign({}, BASE); delete b[k]; return b; };
const BONNE = { date: '2026-11-14', libelle: ' Retrait du propriétaire ', lignes: [{ compte: '3100', debit: '250.005', credit: 0 }, { compte: '1000', debit: 0, credit: 250.01 }, { compte: '', debit: 9 }], note: 'n' };

module.exports = [
  // ── le rapport ──
  S('compta:donnees', 'sans droit « compta »', [{}], { droits: ['impot'] }),
  S('compta:donnees', 'l’année courante (budget, écarts au mois)', [{}]),
  S('compta:donnees', 'deux exercices comparés, sans droit d’écrire', [{ annees: ['2025', 2026, 2026, 1990] }], { droits: ['compta'] }),
  S('compta:donnees', 'frais Square inconnus, aucun budget', [{ annees: [2025] }], { base: sans('elg_budgets') }),
  S('compta:donnees', 'cache Square périmé (plus d’une heure)', [{}], { base: Object.assign({}, BASE, { elg_sq_pmts_2026: Object.assign({}, SQ, { ts: H - 3600001 }) }) }),
  S('compta:donnees', 'paiements masqués retirés des frais', [{}], { base: Object.assign({}, BASE, { elg_sq_hidden_pmts: ['q2'] }) }),
  S('compta:donnees', 'un véhicule au registre : sa part d’affaires', [{ annees: [2026] }], { base: Object.assign({}, BASE, {
    elg_expenses: DEP.map((e) => (e.id === 'e4' ? Object.assign({}, e, { vehiculeId: 'v1' }) : e)),
    elg_vehicules: [{ id: 'v1', nom: 'Fourgon', odometres: { 2026: { debut: 10000, fin: 20000 } } }],
    elg_deplacements: [{ id: 'd1', vehiculeId: 'v1', date: '2026-06-01', km: 2500, but: 'livraisons' }] }) }),
  S('compta:donnees', 'magasin vide', [{}], { base: {} }),
  S('compta:donnees', 'l’exercice courant suit l’horloge (2027)', [{}], { horloge: Date.UTC(2027, 1, 10, 12) }),
  S('compta:donnees', 'plus de dix exercices : les dix derniers', [{ annees: [2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2025] }]),
  // ── le budget ──
  S('compta:budgetEcrire', 'sans compta:edit', [2026, {}], { droits: ['compta'] }),
  S('compta:budgetEcrire', 'année absurde', [1999, { pub: 1 }]),
  S('compta:budgetEcrire', 'saisie absente', [2026, null]),
  S('compta:budgetEcrire', 'écrit au serveur, postes vidés retirés', [2026, { pub: [100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '50.555'], loyer: 0, ventes: 24000 }],
    { serveur: [T('budget_ecrire', { ok: true, budgets: { 2026: { pub: [100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 50.56], ventes: [2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000] } } })] }),
  S('compta:budgetEcrire', 'avec ce qui a été affiché (avant)', ['2027', { pub: 12 }, { pub: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] }], { serveur: [T('budget_ecrire', { ok: true, budgets: {} })] }),
  S('compta:budgetEcrire', 'modifié ailleurs (409)', [2026, { pub: 12 }], { serveur: [T('budget_ecrire', { error: 'budget_modifie' }, 409)] }),
  S('compta:budgetEcrire', 'refus en réponse', [2026, { pub: 12 }], { serveur: [T('budget_ecrire', { ok: false, error: 'budget_modifie', courant: { pub: [5] } })] }),
  S('compta:budgetEcrire', 'panne du serveur', [2026, { pub: 12 }], { serveur: [T('budget_ecrire', { error: 'x' }, 500)] }),
  // ── les clôtures ──
  S('compta:cloturesDonnees', 'lire', [], { serveur: [T('compta_cloturer', { ok: true, clotures: { 2025: '2025-12-31' }, superadmin: 1 })] }),
  S('compta:cloturesDonnees', 'le serveur ne dit pas « super »', [], { serveur: [T('compta_cloturer', { ok: true, clotures: {} })] }),
  S('compta:cloturesDonnees', 'refus du serveur', [], { serveur: [T('compta_cloturer', { error: 'forbidden' }, 403)] }),
  S('compta:cloturer', 'clore 2025', ['2025', '2025-12-31'], { serveur: [T('compta_cloturer', { ok: true, clotures: { 2025: '2025-12-31' } })] }),
  S('compta:cloturer', 'rouvrir (sans date)', [2025, '', true], { serveur: [T('compta_cloturer', { ok: true })] }),
  S('compta:cloturer', 'date mal formée', [2025, '31/12/2025']),
  S('compta:cloturer', 'exercice absurde', ['abc', '2025-12-31']),
  S('compta:cloturer', 'pas administrateur général (serveur)', [2025, '2025-12-31'], { serveur: [T('compta_cloturer', { error: 'superadmin_required' }, 403)] }),
  S('compta:cloturer', 'rôle périmé', [2025, '2025-12-31'], { serveur: [T('compta_cloturer', { error: 'role_perime' }, 403)] }),
  S('compta:cloturer', 'date refusée', [2025, '2025-12-31'], { serveur: [T('compta_cloturer', { error: 'date' }, 400)] }),
  // ── le livre ──
  S('compta:livreDonnees', 'l’année courante', [{}]),
  S('compta:livreDonnees', '2025, sans droit d’écrire', [{ annee: '2025' }], { droits: ['compta'] }),
  S('compta:livreDonnees', 'année absurde : l’année courante', [{ annee: 1800 }], { base: sans('elg_ecritures') }),
  S('compta:livreDonnees', 'sans droit', [{}], { droits: [] }),
  S('compta:livreDonnees', 'l’exercice courant suit l’horloge (2027)', [{}], { horloge: Date.UTC(2027, 1, 10, 12) }),
  // ── les écritures manuelles ──
  S('compta:ecritureAjouter', 'au serveur d’abord', [BONNE], { serveur: [T('config_list_upsert', { ok: true })] }),
  // horloge APRÈS l'heure réelle : l'avis « sauvegarde échouée » de la page n'est pas bloqué par son anti-répétition (voir retours.js)
  S('compta:ecritureAjouter', 'refus du serveur (en mots)', [BONNE], { horloge: Date.UTC(2027, 0, 5, 12), serveur: [T('config_list_upsert', { error: 'conflit' }, 409)] }),
  S('compta:ecritureAjouter', 'déséquilibrée', [{ date: '2026-11-14', libelle: 'x', lignes: [{ compte: '3100', debit: 10 }, { compte: '1000', credit: 9 }] }]),
  S('compta:ecritureAjouter', 'compte inconnu', [{ date: '2026-11-14', libelle: 'x', lignes: [{ compte: '3100', debit: 10 }, { compte: '0042', credit: 10 }] }]),
  S('compta:ecritureAjouter', 'une ligne à deux sens', [{ date: '2026-11-14', libelle: 'x', lignes: [{ compte: '3100', debit: 10, credit: 10 }, { compte: '1000', debit: 0, credit: 0 }] }]),
  S('compta:ecritureAjouter', 'sans libellé', [{ date: '2026-11-14', libelle: '  ', lignes: [] }]),
  S('compta:ecritureAjouter', 'date mal formée', [{ date: '14/11/2026', libelle: 'x' }]),
  S('compta:ecritureAjouter', 'saisie absente', [null]),
  S('compta:ecritureAjouter', 'sans compta:edit', [BONNE], { droits: ['compta'] }),
  S('compta:ecritureSupprimer', 'le serveur accepte', ['ec_1'], { serveur: [T('config_list_remove', { ok: true })] }),
  S('compta:ecritureSupprimer', 'plus de 24 heures : refusée', ['ec_1'], { serveur: [T('config_list_remove', { error: 'trop_tard' }, 423)] }),
  S('compta:ecritureSupprimer', 'introuvable', ['ec_9']),
  S('compta:ecritureSupprimer', 'sans identifiant', ['']),
  // ── les coûts d'IA ──
  S('compta:coutsIa', 'les lignes du mois, taux par défaut', [], { serveur: [{ fichier: 'ia-texte-proxy.php', action: 'mois', json: { ok: true, lignes: [{ mois: '2026-11', fonction: 'photo', usd: 1.25 }], budget: { usd: 20 } } }] }),
  S('compta:coutsIa', 'relais muet', [], { serveur: [{ fichier: 'ia-texte-proxy.php', action: 'mois', json: { ok: false } }] }),
  S('compta:coutsIa', 'sans droit', [], { droits: ['impot'] }),
  // ── l'imprimé (composé par la page) ──
  S('compta:livreDocument', 'document inconnu', ['facture', 2026]),
  S('compta:livreDocument', 'sans droit', ['livre-journal', 2026], { droits: [] }),
];
