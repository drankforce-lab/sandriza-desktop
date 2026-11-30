'use strict';
/* Scénarios de parité — domaine Fibres (étape 3) : le module fibres.js et les opérations du pont rejoués par le moteur.
   L'analyse par l'IA passe par le relais simulé : aucun appel payant. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca' };
const T = (op, json, status, max) => ({ fichier: 'turso-proxy.php', op, json, status, max });
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFUlEQVR4nGP8z8Dwn4GBgYmBgYEBAB0JAgD3wHJ8AAAAAElFTkSuQmCC';
const A1 = { id: 'fib_a', no: 'F-0001', composition: [{ fibre: 'coton', pct: 60 }, { fibre: 'laine', pct: 40 }], entretien: ['lavage-30'], fond: 'fonce',
  pays: 'CN', produitId: 'p1', nomProvisoire: '', remarque: '', impressions: [], creeLe: '2026-11-01T10:00:00.000Z', creePar: 'Bobby', majLe: '2026-11-02T10:00:00.000Z',
  lecture: { estimation: [{ fibre: 'coton', pct: 60 }], certitude: 0.8 } };
const A2 = Object.assign({}, A1, { id: 'fib_b', no: 'F-0002', produitId: '', nomProvisoire: 'Chandail beige', composition: [], majLe: '2026-11-03T10:00:00.000Z' });
const BASE = { elg_products: [{ id: 'p1', name: 'Robe Alizé', ref: 'aaaaaaaaaaaa', sku: 'ROB-000001', sizes: ['M'] }, { id: 'p2', name: 'Chandail', sku: 'HAU-000002' }],
  elg_fibres_analyses: [A1, A2], elg_fibres_impressions: [], elg_biz_ca_no: 'CA 69924' };
const OK = [T('config_list_upsert', { ok: true }), T('config_list_remove', { ok: true }), T('upsert', { ok: true })];
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: OK, effets: true,
  horloge: 4102444800000, graine: 9, observer: ['elg_fibres_analyses', 'elg_fibres_impressions', 'elg_products'] }, extra || {});
const IA = (json, status) => ({ fichier: 'ia-texte-proxy.php', json, status });

module.exports = [
  S('fibres:donnees', 'tout', []),
  S('fibres:donnees', 'sans numéro CA', [], { base: Object.assign({}, BASE, { elg_biz_ca_no: '' }) }),
  S('fibres:donnees', 'sans droit', [], { droits: ['orders'] }),
  S('fibres:produits', 'recherche', ['robe']),
  S('fibres:produits', 'tout', ['']),
  S('fibres:apercu', 'composition valide', [{ composition: [{ fibre: 'coton', pct: 70 }, { fibre: 'lin', pct: 30 }], pays: 'VN', fond: 'pale' }, 'grande']),
  S('fibres:apercu', 'total faux', [{ composition: [{ fibre: 'coton', pct: 70 }] }]),
  S('fibres:analyser', 'lecture rendue', [[PNG]], { serveur: [IA({ ok: true, structure: { estimation: [{ fibre: 'coton', pct: 100 }], morphologie: 'fibres torsadées' }, modele: 'claude-sonnet-5', cout: 0.012 })] }),
  S('fibres:analyser', 'sans photo', [[]]),
  S('fibres:analyser', 'relais en refus', [[PNG]], { serveur: [IA({ ok: false, motif: 'plafond', error: 'Plafond atteint' }, 402)] }),
  S('fibres:ecrire', 'nouvelle analyse', [{ composition: [{ fibre: 'coton', pct: 100 }], produitId: 'p2', entretien: ['lavage-30', 'inconnu'], pays: 'XX' }]),
  S('fibres:ecrire', 'modifier', [{ id: 'fib_a', composition: [{ fibre: 'laine', pct: 100 }], produitId: 'p1', remarque: '  doux  ' }]),
  S('fibres:ecrire', 'ni produit ni nom', [{ composition: [{ fibre: 'coton', pct: 100 }] }]),
  S('fibres:ecrire', 'produit inconnu', [{ produitId: 'p9' }]),
  S('fibres:ecrire', 'refusée par le serveur', [{ nomProvisoire: 'Essai', composition: [] }], { serveur: [T('config_list_upsert', { error: 'droit_insuffisant' }, 403)] }),
  S('fibres:reserver', 'numéro réservé', []),
  S('fibres:supprimer', 'supprimée', ['fib_b']),
  S('fibres:supprimer', 'introuvable', ['fib_z']),
  S('fibres:imprimee', 'planche notée', [{ ids: ['fib_a'], mode: Object.keys({ a4: 1 })[0], feuilles: 1 }]),
  S('fibres:etiquetteTemp', 'imprimée', ['fib_a', 2], { agent: { n: 2 } }),
  S('fibres:etiquetteTemp', 'imprimante absente', ['fib_a', 1], { agent: { pf: { ok: false, reason: 'aucune' } } }),
  S('fibres:etiquetteTemp', 'introuvable', ['fib_z', 1]),
  S('fibres:scanner', 'numéro scanné', ['F-0001']),
  S('fibres:scanner', 'inconnu', ['F-9999']),
  S('fibres:planche', 'planche', [{ ids: ['fib_a', 'fib_b'] }]),
];
