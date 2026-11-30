'use strict';
/* Scénarios de parité — transferts de stock entre emplacements (étape 2) : le module du site rejoué par le moteur. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const P = { id: 'p1', name: 'Robe Alizé', sku: 'ROB-000001', sizes: ['M', 'L'], colors: ['rouge'], stock: { 'M-rouge': 5, 'L-rouge': 0 },
  warehouseLocations: { 'M-rouge': 'w1', 'L-rouge': 'w1' } };
const TR = { id: 'trf_1', etat: 'transit', productId: 'p1', cle: 'M-rouge', sku: 'ROB-000001-M-RO', quantite: 3, de: 'w1', vers: 'w2', creeLe: '2026-11-20T10:00:00.000Z' };
const BASE = { elg_products: [P, { id: 'p2', name: 'Sans place', sku: 'X-1', stock: { 'U-noir': 2 } }],
  elg_warehouses: [{ id: 'w1', code: 'Boutique - C1 - A', lieuId: 'l1', casier: 'C1', section: 'A' }, { id: 'w2', code: 'Entrepôt' }],
  elg_lieux: [{ id: 'l1', nom: 'Boutique' }], elg_stock_transferts: [TR, Object.assign({}, TR, { id: 'trf_0', etat: 'recu', cle: 'L-rouge' })],
  elg_stock_notifs: [] };
const S = (op, nom, args, serveur, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: serveur || [],
  effets: true, horloge: 4102444800000, graine: 3, observer: ['elg_products', 'elg_stock_transferts'] }, extra || {});
const OKP = (tr, stock, emplacement, avis, ecart) => [T('transfert_appliquer', { ok: true, transfert: tr, stock, emplacement, avis, ecart })];

module.exports = [
  S('transfert:donnees', 'liste et motifs', []),
  S('transfert:donnees', 'sans droit', [], [], { droits: ['orders'] }),
  S('transfert:donnees', 'lecture seule', [], [], { droits: ['inventory'] }),
  S('transfert:candidats', 'tous', [{}]),
  S('transfert:candidats', 'filtrés', [{ q: 'robe', de: 'w1' }]),
  S('transfert:partir', 'parti', [{ productId: 'p1', cle: 'M-rouge', vers: 'w2', note: 'pour la vitrine' }],
    OKP(Object.assign({}, TR, { id: 'trf_2', quantite: 5 }), { 'M-rouge': 0, 'L-rouge': 0 }), { base: Object.assign({}, BASE, { elg_stock_transferts: [] }) }),
  S('transfert:partir', 'déjà en transit', [{ productId: 'p1', cle: 'M-rouge', vers: 'w2' }], [], { base: Object.assign({}, BASE) }),
  S('transfert:partir', 'sans stock', [{ productId: 'p1', cle: 'L-rouge', vers: 'w2' }]),
  S('transfert:partir', 'sans origine', [{ productId: 'p2', cle: 'U-noir', vers: 'w2' }]),
  S('transfert:partir', 'destination inconnue', [{ productId: 'p1', cle: 'M-rouge', vers: 'w9' }], [], { base: Object.assign({}, BASE, { elg_stock_transferts: [] }) }),
  S('transfert:partir', 'même emplacement', [{ productId: 'p1', cle: 'M-rouge', vers: 'w1' }], [], { base: Object.assign({}, BASE, { elg_stock_transferts: [] }) }),
  S('transfert:partir', 'refusé par le serveur', [{ productId: 'p1', cle: 'M-rouge', vers: 'w2' }], [T('transfert_appliquer', { error: 'deja_en_transit' }, 409)],
    { base: Object.assign({}, BASE, { elg_stock_transferts: [] }) }),
  S('transfert:partir', 'sans droit d’écrire', [{ productId: 'p1', cle: 'M-rouge', vers: 'w2' }], [], { droits: ['inventory'] }),
  S('transfert:recevoir', 'tout reçu, avis à prévenir', [{ id: 'trf_1', quantiteRecue: 3 }],
    OKP(Object.assign({}, TR, { etat: 'recu', recue: 3 }), { 'M-rouge': 3, 'L-rouge': 0 }, 'w2', [{ email: 'a@x.ca', size: 'M', color: 'rouge' }], 0)),
  S('transfert:recevoir', 'écart sans motif', [{ id: 'trf_1', quantiteRecue: 1 }]),
  S('transfert:recevoir', 'écart d’une seule unité sans motif', [{ id: 'trf_1', quantiteRecue: 2 }]),
  S('transfert:recevoir', 'écart avec motif', [{ id: 'trf_1', quantiteRecue: 1, motifEcart: 'casse', noteEcart: 'boîte écrasée' }],
    OKP(Object.assign({}, TR, { etat: 'recu', recue: 1 }), { 'M-rouge': 1 }, 'w2', [], 2)),
  S('transfert:recevoir', 'plus que parti', [{ id: 'trf_1', quantiteRecue: 9 }]),
  S('transfert:recevoir', 'déjà clos', [{ id: 'trf_0', quantiteRecue: 1 }]),
  S('transfert:recevoir', 'quantité invalide', [{ id: 'trf_1', quantiteRecue: 'x' }]),
  S('transfert:recevoir', 'avis envoyés (infolettre configurée)', [{ id: 'trf_1', quantiteRecue: 3 }],
    OKP(Object.assign({}, TR, { etat: 'recu', recue: 3 }), { 'M-rouge': 3 }, 'w2', [{ email: 'a@x.ca' }, { email: 'b@x.ca' }], 0),
    { base: Object.assign({}, BASE, { elg_nl_cfg: { apiKey: 're_x', fromEmail: 'b@x.ca' } }) }),
  S('transfert:annuler', 'annulé', [{ id: 'trf_1' }], OKP(Object.assign({}, TR, { etat: 'annule' }), { 'M-rouge': 8 }, 'w1', [])),
  S('transfert:annuler', 'introuvable', [{ id: 'trf_9' }]),
];
