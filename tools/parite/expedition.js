'use strict';
/* Scénarios de parité — l'expédition (étape 4, lot 1) : transporteurs et services, la commande à expédier (poids net,
   choix du client, coût réel), comparaison des tarifs, annulation d'étiquette, rapport, ramassages (lecture). */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const TL = (json, status) => ({ fichier: 'tarifs-livraison.php', json, status });
const PRODUITS = [
  { id: 'p1', name: 'Robe Alizé', sku: 'ROB-000001', price: 89.99, weight: 0.45, sizes: ['S', 'M'], colors: ['Bleu nuit'] },
  { id: 'p2', name: 'Chandail', sku: 'HAU-000002', price: 49.5, sizes: ['M'], colors: ['noir'] },
  { id: 'p3', name: 'Foulard', price: 20, weight: 0.1 },
];
const ADR = (ville, prov, extra) => Object.assign({ street: '12 rue des Lilas', city: ville, province: prov, postalCode: 'G1R 2B2' }, extra || {});
const I = (pid, size, color, qty) => ({ productId: pid, size, color, quantity: qty, price: 20 });
const COMMANDES = [
  { id: 'o1', orderNumber: 'ELG-1001', status: 'preparing', createdAt: '2026-11-20T14:00:00.000Z', total: 120, subtotal: 100, shippingCost: 14.5, shipService: 'DOM.EP', carrier: '',
    shipping: { firstName: 'Marie', lastName: 'Tremblay', phone: '418 555 0101', address: ADR('Québec', 'QC') },
    shipQuote: { transporteur: 'postes-canada', service: 'DOM.EP', nomService: 'Colis accéléré', prix: 14.5, quoteId: 'q-1' },
    items: [I('p1', 'S', 'Bleu nuit', 2), I('p2', 'M', 'noir', 1), I('p3', '', '', 3)] },
  { id: 'o2', orderNumber: 'ELG-1002', status: 'confirmed', createdAt: '2026-11-22T10:00:00.000Z', total: 60, subtotal: 60, shippingCost: 0,
    shipping: { firstName: 'Julie', lastName: 'Roy', address: ADR('Plattsburgh', 'NY', { country: 'États-Unis', postalCode: '12901' }) },
    labelR2Url: 'https://photos.sandriza.com/docs/etiquettes/o2.pdf', labelGeneratedAt: '2026-11-23T10:00:00.000Z', items: [I('p3', '', '', 1)] },
  { id: 'o3', orderNumber: 'ELG-1003', status: 'shipped', createdAt: '2026-11-10T09:00:00.000Z', shippedAt: '2026-11-11T09:00:00.000Z', total: 50, shippingCost: 12.25,
    carrier: 'fedex', trackingNumber: 'FX123', shipping: { firstName: 'Anne', lastName: 'Côté', address: ADR('Toronto', 'ON') }, items: [] },
  { id: 'o4', orderNumber: 'ELG-1004', status: 'shipped', createdAt: '2026-11-12T09:00:00.000Z', shippedAt: '2026-11-13T09:00:00.000Z', total: 40, shippingCost: 10,
    trackingNumber: 'CP777', shipping: { firstName: 'Léa', lastName: 'Gagnon', address: ADR('Laval', 'QC') }, items: [] },
  { id: 'o5', orderNumber: 'ELG-1005', status: 'delivered', createdAt: '2026-10-01T09:00:00.000Z', shippedAt: '2026-10-02T09:00:00.000Z', total: 80, shippingCost: 9.5,
    carrier: 'postes-canada', trackingNumber: 'CP555', pickupRequestedAt: '2026-10-02T12:00:00.000Z', shipping: {}, items: [] },
  { id: 'o6', orderNumber: 'ELG-1006', status: 'shipped', createdAt: '2026-11-14T09:00:00.000Z', shippedAt: '2026-11-14T15:00:00.000Z', total: 40, carrier: 'ups', trackingNumber: 'UPS1',
    shipping: { firstName: 'Zoé' }, items: [] },
];
const REMB = [{ id: 'r1', orderId: 'o1', type: 'original', items: [{ productId: 'p1', size: 'S', color: 'Bleu nuit', qty: 1 }] },
  { id: 'r2', orderId: 'o1', type: 'fees_refund', items: [{ productId: 'p3', size: '', color: '', qty: 3 }] }];
const CFG = {
  'postes-canada': { enabled: true, mode: 'production', apiUsername: 'u', apiPassword: 'p', customerNumber: '123', originPostal: 'G1R1A1', originAddress: '1 rue Saint-Jean', originCity: 'Québec' },
  fedex: { enabled: true, clientId: 'c', clientSecret: 's', accountNumber: '' },
  purolator: { enabled: true, jeuxEtat: { sandbox: { complet: true } } },
  intelcom: { enabled: false, apiKey: 'k' },
  eshipper: { enabled: true, mode: 'production', jeuxEtat: { sandbox: { complet: true }, production: { complet: false } } },
};
const RAMASSAGES = [{ id: 'pk1', carrier: 'postes-canada', date: '2026-11-25', packageCount: 3, confirmationCode: 'C-9', createdBy: 'Bobby', orderNumbers: ['ELG-1004'] },
  { id: 'pk2', carrier: 'zz', status: 'cancelled', cancelledBy: 'Alice' }];
const BASE = { elg_products: PRODUITS, elg_orders: COMMANDES, elg_refunds: REMB, elg_carriers_cfg: CFG, elg_pickups: RAMASSAGES, elg_last_ship_carrier: 'fedex' };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [] }, extra || {});
const H_VEN = Date.UTC(2026, 10, 27, 15), H_SAM = Date.UTC(2026, 10, 28, 15);

// lot 2a : expédier
const HX = Date.UTC(2026, 10, 30, 18, 0, 0);
const VERROU = T('lock_acquire', { ok: true });
const OK = [VERROU, T('upsert', { ok: true }), T('lock_renew', { ok: true })];

// lot 2b : les étiquettes (facturées)
const PDF = 'JVBERi0xLjQKJcOkw7zDtsOfCjEgMCBvYmoKPDw+PgplbmRvYmoKdHJhaWxlcgo8PD4+CiUlRU9GCg==';
const CP_PROD = { enabled: true, mode: 'production', api: 'soa', apiUsername: '●●●●1234', apiPassword: '●●●●5678', customerNumber: '0009', originPostal: 'g1r 1a1',
  originAddress: '1 rue Saint-Jean', originCity: 'Québec', originPhone: '(418) 555-0100', originName: 'Sandriza & Cie' };
const CFG_ETQ = { 'postes-canada': CP_PROD, fedex: { enabled: true, mode: 'production', clientId: '●●●●a', clientSecret: '●●●●b', accountNumber: '●●●●c' } };
const FULL = (c) => T('carriers_fetch_full', { ok: true, carriers: c || CFG_ETQ });
const CPX = (brut, status, max) => ({ fichier: 'carrier-proxy.php', brut, status, max: max || 1 });
const XML_OK = '<?xml version="1.0"?><shipment-info xmlns="http://www.canadapost.ca/ws/shipment-v8"><shipment-id>SH123</shipment-id><tracking-pin>7023210039414604</tracking-pin>'
  + '<links><link rel="self" href="https://ct.soa-gw.canadapost.ca/rs/0009/0009/shipment/SH123"/><link rel="label" href="https://ct.soa-gw.canadapost.ca/ers/artifact/abc/4/0" media-type="application/pdf"/></links></shipment-info>';
const R2 = { fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/docs/2026/etq.gz' } };
const BASE_ETQ = Object.assign({}, BASE, { elg_carriers_cfg: CFG_ETQ, elg_return_address: { name: 'Sandriza', street: '1020 rue Bouvier, suite 400', city: 'Québec', province: 'QC', postal: 'G2K 1L4' } });
const ETQ = (nom, args, extra) => S('expedition:etiquette', nom, args, Object.assign({ base: BASE_ETQ, horloge: Date.UTC(2026, 10, 30, 19), effets: true }, extra || {}));
const X = { prixCents: 1450.4, quoteId: 'q-1', dims: { l: '30', w: 20, h: 'x' } };

// lot 2c : les ramassages
const BASE_RM = Object.assign({}, BASE, { elg_carriers_cfg: Object.assign({}, CFG_ETQ, { 'postes-canada': Object.assign({}, CP_PROD, { originProvince: 'QC' }) }),
  elg_orders: COMMANDES.concat([{ id: 'o7', orderNumber: 'ELG-1007', status: 'shipped', carrier: 'fedex', trackingNumber: 'FX7', shipping: { firstName: 'Eve' }, items: [] }]),
  elg_pickups: RAMASSAGES.concat([{ id: 'pk3', carrier: 'fedex', date: '2026-12-01', confirmationCode: 'FDX-1', packageCount: 1, orderIds: ['o5'], orderNumbers: ['ELG-1005'] },
    { id: 'pk4', carrier: 'postes-canada', date: '2026-12-01', confirmationCode: 'CP-4', cpCustomerNumber: '0009', packageCount: 2, orderIds: ['o4'] },
    { id: 'pk5', carrier: 'ups', date: '2026-12-01' }]) });
const RM = (op, nom, args, extra) => S(op, nom, args, Object.assign({ base: BASE_RM, horloge: Date.UTC(2026, 10, 27, 15), graine: 3, effets: true }, extra || {}));
const RSV = (ids) => T('ramassage_reserver', { ok: true, ids });
const PK_OK = [T('config_list_upsert', { ok: true }), T('upsert', { ok: true }), T('ramassage_liberer', { ok: true })];

module.exports = [
  // ── les transporteurs ──
  S('expedition:contexte', 'sans session', [], { session: null, staff: null }),
  S('expedition:contexte', 'sans droit', [], { droits: ['products'] }),
  S('expedition:contexte', 'lecture par les commandes', [], { droits: ['orders'] }),
  S('expedition:contexte', 'complet (prêts, cotables, dernier choisi)', []),
  S('expedition:contexte', 'rien de configuré', [], { base: {} }),
  // (témoins) Postes Canada sans code postal d'origine : pas prêt ; un transporteur cotable par son SEUL jeu de production
  S('expedition:contexte', 'prêt exige l’origine ; cotable par le jeu de production', [], { base: Object.assign({}, BASE, { elg_carriers_cfg: {
    'postes-canada': Object.assign({}, CFG['postes-canada'], { originPostal: '' }),
    purolator: { enabled: true, mode: 'sandbox', jeuxEtat: { production: { complet: true }, sandbox: { complet: false } } } } }) }),
  S('commande:contexte', 'sans droit', [], { droits: ['shipping'] }),
  S('commande:contexte', 'préparer sans expédier', [], { droits: ['orders', 'orders:edit'] }),
  S('commande:contexte', 'complet', []),

  // ── la commande à expédier ──
  S('expedition:lire', 'introuvable', ['zz']),
  S('expedition:lire', 'sans droit', ['o1'], { droits: ['products'] }),
  S('expedition:lire', 'poids net (remboursés déduits, sans poids estimé), choix du client et coût réel', ['o1'],
    { serveur: [TL({ ok: true, couts: { 'q-1': { reel: 11.2, facture: 14.5 } } })] }),
  S('expedition:lire', 'coût réel en panne : sans la ligne', ['o1'], { serveur: [TL({ error: 'x' }, 500)] }),
  S('expedition:lire', 'étiquette déjà achetée, livraison offerte, États-Unis', ['o2']),

  // ── la comparaison ──
  S('expedition:comparer', 'sans droit', ['o1', 1], { droits: [] }),
  S('expedition:comparer', 'introuvable', ['zz', 1]),
  S('expedition:comparer', 'du moins cher au plus cher', ['o1', '1.2', { transporteurs: ['postes-canada', 'fedex'], dims: { l: 30, w: 20, h: 5 }, jeu: 'actif' }],
    { serveur: [TL({ ok: true, poidsKg: 1.2, resultats: [{ transporteur: 'postes-canada', ok: true, reel: 11.2 }, { transporteur: 'fedex', ok: false, motif: 'adresse' }] })] }),
  S('expedition:comparer', 'poids calculé, livraison offerte, pays des États-Unis', ['o2', 0], { serveur: [TL({ ok: true, poidsKg: 0.1, resultats: [] })] }),
  S('expedition:comparer', 'refusé (session)', ['o1', 1], { serveur: [TL({ ok: false, motif: 'session' })] }),
  S('expedition:comparer', 'réponse illisible', ['o1', 1], { serveur: [{ fichier: 'tarifs-livraison.php', brut: 'pas du json', status: 502 }] }),

  // ── annuler l'étiquette ──
  S('expedition:annulerEtiquette', 'sans droit', ['o2'], { droits: ['shipping'] }),
  S('expedition:annulerEtiquette', 'annulée, la fiche du serveur reprise, remboursement demandé', ['o2'],
    { serveur: [T('etiquette_annuler', { ok: true, detail: 'annulée', remboursement: { montant: 14.2 }, commande: Object.assign({}, COMMANDES[1], { labelR2Url: null, trackingNumber: null }) })] }),
  S('expedition:annulerEtiquette', 'refusée par le transporteur', ['o2'], { serveur: [T('etiquette_annuler', { ok: false, motif: 'transporteur', detail: 'déjà scannée' })] }),
  S('expedition:annulerEtiquette', 'panne', ['o2'], { serveur: [T('etiquette_annuler', { error: 'panne' }, 500)] }),

  // ── rapport et ramassages ──
  S('expeditions:rapport', 'sans droit', [], { droits: ['orders'] }),
  S('expeditions:rapport', 'par transporteur, 60 dernières', []),
  S('expeditions:rapport', 'aucune expédition', [], { base: {} }),
  S('ramassages:liste', 'les ramassages', []),
  S('ramassages:liste', 'sans droit', [], { droits: ['shipping:edit'] }),
  S('ramassages:preparer', 'un vendredi : lundi par défaut', [], { horloge: H_VEN }),
  S('ramassages:preparer', 'un samedi', [], { horloge: H_SAM }),
  S('ramassages:preparer', 'Postes Canada non configuré', [], { horloge: H_VEN, base: Object.assign({}, BASE, { elg_carriers_cfg: {} }) }),
  S('ramassages:preparer', 'un colis déjà demandé : écarté', [], { horloge: H_VEN, base: Object.assign({}, BASE, { elg_orders: COMMANDES.concat([
    { id: 'o8', orderNumber: 'ELG-1008', status: 'shipped', trackingNumber: 'CP8', pickupRequestedAt: '2026-11-26T10:00:00Z', shipping: {}, items: [] }]) }) }),

  // ══ LOT 2a — expédier ══
  S('expedition:confirmer', 'sans droit', ['o1', { carrier: 'fedex', tracking: 'FX9' }], { droits: ['shipping'] }),
  S('expedition:confirmer', 'expédiée (suivi, complétée par)', ['o1', { carrier: 'fedex', tracking: ' FX9 ' }], { horloge: HX, effets: true, serveur: OK }),
  S('expedition:confirmer', 'transporteur par défaut, sans numéro avoué', ['o2', { sansNumero: true }], { horloge: HX, effets: true, serveur: OK }),
  S('expedition:confirmer', 'sans numéro et sans aveu : refusé', ['o1', {}], { effets: true, serveur: OK }),
  S('expedition:confirmer', 'déjà expédiée : refusé', ['o3', { tracking: 'X' }], { effets: true, serveur: OK }),
  S('expedition:confirmer', 'introuvable', ['zz', { tracking: 'X' }], { effets: true, serveur: OK }),
  S('expedition:confirmer', 'tenue par un collègue', ['o1', { tracking: 'X' }], { effets: true,
    serveur: [T('lock_acquire', { ok: false, heldBy: { staffId: 's2', staffName: 'Alice B.' } })], base: Object.assign({}, BASE, { elg_staff_users: [{ id: 's2', username: 'alice' }] }) }),
  S('expedition:confirmer', 'refusée par le serveur : rien d’expédié', ['o1', { tracking: 'X' }], { horloge: HX, effets: true, serveur: [VERROU, T('upsert', { error: 'record_locked' }, 423)] }),
  S('commande:expedier', 'sans droit', ['o1', 'fedex', 'FX1'], { droits: ['orders:edit'] }),
  S('commande:expedier', 'sans numéro ni aveu', ['o1', 'fedex', '  ']),
  S('commande:expedier', 'étiquette bloquée', ['o4b', 'postes-canada', 'CP1'], { base: Object.assign({}, BASE, { elg_orders: COMMANDES.concat([{ id: 'o4b', orderNumber: 'ELG-1044', status: 'preparing', etiquetteBloquee: 'prix facturé 18,20 $ ≠ 14,50 $' }]) }) }),
  S('commande:expedier', 'expédiée', ['o1', 'postes-canada', 'CP1'], { horloge: HX, effets: true, serveur: OK }),
  S('commande:expedier', 'sans suivi, avoué', ['o1', 'postes-canada', '', true], { horloge: HX, effets: true, serveur: OK }),
  S('commande:expedier', 'déjà expédiée', ['o3', 'fedex', 'FX1'], { effets: true, serveur: OK }),
  S('commande:expedier', 'refusée par le serveur', ['o1', 'fedex', 'FX1'], { horloge: HX, effets: true, serveur: [VERROU, T('upsert', { error: 'panne' }, 500)] }),

  // ══ LOT 2b — les étiquettes ══
  ETQ('sans droit', ['o1', 'postes-canada', 'DOM.EP', 1, false, X], { droits: ['shipping'] }),
  ETQ('poids invalide', ['o1', 'postes-canada', 'DOM.EP', '0,4', false, X]),
  ETQ('transporteur sans étiquette (cotation seulement)', ['o1', 'purolator', 'X', 1, false, X]),
  ETQ('introuvable', ['zz', 'postes-canada', 'DOM.EP', 1, false, X]),
  ETQ('déjà étiquetée : l’historique, rien n’est racheté', ['o2', 'postes-canada', 'DOM.EP', 1, false, X]),
  ETQ('transporteurs non rechargés (session expirée)', ['o1', 'postes-canada', 'DOM.EP', 1, false, X], { serveur: [T('carriers_fetch_full', { error: 'unauthorized' }, 401)] }),
  ETQ('configuration incomplète', ['o1', 'postes-canada', 'DOM.EP', 1, false, X], { serveur: [FULL({ 'postes-canada': { enabled: true, apiUsername: 'u' } })] }),
  ETQ('téléphone de l’expéditeur manquant', ['o1', 'postes-canada', 'DOM.EP', 1, false, X], { serveur: [FULL({ 'postes-canada': Object.assign({}, CP_PROD, { originPhone: '555' }) })] }),
  ETQ('Postes Canada (ancienne API) : créée, PDF relu et rangé, adresse des retours', ['o1', 'postes-canada', 'DOM.XP', '1.005', false, X],
    { serveur: [FULL(), CPX(XML_OK), { fichier: 'carrier-proxy.php', json: { pdf: PDF } }, R2, T('upsert', { ok: true })] }),
  ETQ('Postes Canada refuse les identifiants (AA004)', ['o1', 'postes-canada', 'DOM.EP', 1, false, X],
    { serveur: [FULL(), CPX('<messages><message><code>AA004</code><description>Échec d&apos;authentification</description></message></messages>', 401)] }),
  ETQ('le relais refuse : prix différent', ['o1', 'postes-canada', 'DOM.EP', 1, false, X], { serveur: [FULL(), CPX(JSON.stringify({ motif: 'prix_different', error: 'Le prix a changé : 15,10 $' }), 409)] }),
  ETQ('reprise d’un envoi déjà créé : relu, rien de racheté', ['o1', 'postes-canada', 'DOM.EP', 1, false, X],
    { serveur: [FULL(), CPX(JSON.stringify({ motif: 'etiquette_a_reprendre', envoi: 'SH9' }), 409), CPX(XML_OK), { fichier: 'carrier-proxy.php', json: { pdf: PDF } }, R2, T('upsert', { ok: true })] }),
  ETQ('PDF refusé (pas un 4 × 6) : étiquette bloquée', ['o1', 'postes-canada', 'DOM.EP', 1, false, X],
    { serveur: [FULL(), CPX(XML_OK), { fichier: 'carrier-proxy.php', json: { motif: 'pas_4x6', error: 'format lettre' }, status: 422 }, T('upsert', { ok: true })] }),
  ETQ('Postes Canada (nouvelle API) : prix facturé et blocage', ['o1', 'postes-canada', 'DOM.EP', 2, true, { prixCents: 1450, dims: { l: 30, w: 20, h: 5 } }],
    { serveur: [FULL({ 'postes-canada': Object.assign({}, CP_PROD, { api: 'oauth', contractId: '42' }) }),
      CPX(JSON.stringify({ shipmentId: 'S1', trackingPin: 'P1', links: [{ rel: 'label', href: 'https://x/l/1' }], _sz: { avantTaxes: 18.2, bloque: 'prix facturé 18,20 $ ≠ 14,50 $', service: 'DOM.EP', jeu: 'production' } })),
      T('upsert', { ok: true })] }),
  ETQ('FedEx : créée, rangée', ['o1', 'fedex', 'FEDEX_GROUND', 1.2, false, X],
    { serveur: [{ fichier: 'fedex-proxy.php', json: { ok: true, trackingNumber: '7946', labelPdf: PDF, prixFacture: 1234 } }, R2, T('upsert', { ok: true })] }),
  ETQ('FedEx refuse', ['o1', 'fedex', 'FEDEX_GROUND', 1.2, false, X], { serveur: [{ fichier: 'fedex-proxy.php', json: { ok: false, motif: 'prix_different', error: 'Le prix a changé' }, status: 409 }] }),
  ETQ('FedEx : réponse illisible', ['o1', 'fedex', 'FEDEX_GROUND', 1.2, false, X], { serveur: [{ fichier: 'fedex-proxy.php', brut: '<html>502</html>', status: 502 }] }),
  ETQ('FedEx non configuré', ['o1', 'fedex', 'FEDEX_GROUND', 1.2, false, X], { base: Object.assign({}, BASE_ETQ, { elg_carriers_cfg: { fedex: { enabled: true } } }) }),

  // ══ LOT 2c — les ramassages ══
  RM('ramassages:planifier', 'sans droit', [{}], { droits: ['shipping'] }),
  RM('ramassages:planifier', 'sans saisie : l’assistant du site', []),
  RM('ramassages:planifier', 'aucun colis prêt', [{ transporteurs: ['purolator'] }]),
  RM('ramassages:planifier', 'tous déjà réservés ailleurs', [{}], { serveur: [RSV([])] }),
  RM('ramassages:planifier', 'réservation en panne', [{}], { serveur: [T('ramassage_reserver', { error: 'x' }, 500)] }),
  RM('ramassages:planifier', 'Postes Canada (XML) et FedEx, date et plage choisies', [{ date: '2026-12-02', de: '10:00', a: '15:30', poids: '1.25', endroit: ' Quai B ' }],
    { serveur: [RSV(['o4', 'o7', 'o6']), { fichier: 'carrier-proxy.php', brut: '<pickup-request-info><pickup-request-header><request-id>REQ-88</request-id></pickup-request-header></pickup-request-info>' },
      { fichier: 'fedex-proxy.php', json: { ok: true, confirmationCode: 'FDX-9' } }].concat(PK_OK) }),
  RM('ramassages:planifier', 'date hors bornes, plage trop courte : défauts', [{ date: '2027-03-01', de: '16:00', a: '17:00', commandes: ['o4'] }],
    { serveur: [RSV(['o4']), { fichier: 'carrier-proxy.php', brut: '<x><pickup-request-id>P-1</pickup-request-id></x>' }].concat(PK_OK) }),
  RM('ramassages:planifier', 'Postes Canada refuse : réservation rendue', [{ transporteurs: ['postes-canada'] }],
    { serveur: [RSV(['o4']), { fichier: 'carrier-proxy.php', brut: '<messages><message><code>7000</code><description>Date invalide</description></message></messages>', status: 400 }].concat(PK_OK) }),
  RM('ramassages:planifier', 'FedEx refuse', [{ transporteurs: ['fedex'] }], { serveur: [RSV(['o7']), { fichier: 'fedex-proxy.php', json: { ok: false, error: 'Adresse inconnue' }, status: 400 }].concat(PK_OK) }),
  RM('ramassages:annuler', 'sans droit', ['pk3'], { droits: ['shipping'] }),
  RM('ramassages:annuler', 'introuvable', ['zz']),
  RM('ramassages:annuler', 'déjà annulé', ['pk2']),
  RM('ramassages:annuler', 'FedEx : annulé, commandes libérées', ['pk3'], { serveur: [{ fichier: 'fedex-proxy.php', json: { ok: true } }].concat(PK_OK) }),
  RM('ramassages:annuler', 'Postes Canada : annulé', ['pk4'], { serveur: [{ fichier: 'carrier-proxy.php', brut: '', status: 200 }].concat(PK_OK) }),
  RM('ramassages:annuler', 'Postes Canada refuse', ['pk4'], { serveur: [{ fichier: 'carrier-proxy.php', brut: '<messages><message><code>9</code><description>Trop tard</description></message></messages>', status: 400 }] }),
  RM('ramassages:annuler', 'transporteur sans annulation', ['pk5']),

  // ══ LOT 3 — l'impression ══
  S('expedition:pdf', 'sans droit', ['o2'], { droits: [] }),
  S('expedition:pdf', 'introuvable', ['zz']),
  S('expedition:pdf', 'aucune étiquette', ['o1']),
  S('expedition:pdf', 'relue par le relais (brute)', ['o2'], { serveur: [{ fichier: 'r2-upload.php', action: 'fetch', json: { ok: true, dataUrl: 'data:application/pdf;base64,' + PDF } }] }),
  S('expedition:pdf', 'relais refusé : le motif', ['o2'], { serveur: [{ fichier: 'r2-upload.php', action: 'fetch', json: { ok: false, error: 'interdit' } }, { fichier: 'r2-upload.php', json: { ok: false } }] }),
  S('expedition:pdf', 'gardée sur la commande (base64)', ['o9'], { base: Object.assign({}, BASE, { elg_orders: [{ id: 'o9', orderNumber: 'X', cpLabelPdf: PDF }] }) }),
  S('expedition:vignettes', 'les pages d’un 4 × 6 reçu', ['o1', PDF], { effets: true }),
  S('expedition:vignettes', 'pas un 4 × 6 en production : refusé', ['o1', PDF], { effets: true, pages: [{ widthIn: 8.5, heightIn: 11 }] }),
  S('expedition:vignettes', 'pas un 4 × 6 en bac à sable : montré', ['o3', PDF], { effets: true, pages: [{ widthIn: 8.5, heightIn: 11 }] }),
  S('expedition:vignettes', 'sans PDF ni étiquette', ['o1'], { effets: true }),
  S('expedition:imprimer', 'sans droit', ['o1'], { droits: ['shipping'], effets: true }),
  S('expedition:imprimer', 'étiquette bloquée', ['o4b', PDF], { effets: true, base: Object.assign({}, BASE, { elg_orders: [{ id: 'o4b', etiquetteBloquee: 'prix facturé ≠ affiché' }] }) }),
  S('expedition:imprimer', 'imprimée avec le bordereau', ['o1', PDF], { effets: true }),
  S('expedition:imprimer', 'imprimante absente : le motif', ['o1'], { effets: true, impression: { ok: false, detail: 'aucune imprimante d’expédition choisie' } }),
  S('expedition:imprimer', 'bordereau non imprimé', ['o1', PDF], { effets: true, impression: { ok: true, etat: 'partiel', imprimante: 'Zebra', bordereau: false, bordereauMotif: 'papier' } }),
  S('expedition:bordereau', 'imprimé', ['o1'], { effets: true }),
  S('expedition:bordereau', 'sans droit', ['o1'], { droits: ['orders'], effets: true }),
  S('commande:bon', 'bon de prélèvement', ['o1'], { effets: true }),
  S('commande:bon', 'bordereau de colisage', ['o1', 'colisage'], { effets: true }),
  S('commande:bon', 'non imprimé : le motif exact', ['o1'], { effets: true, docRefus: 'aucune imprimante choisie' }),
  S('commande:bon', 'sans droit', ['o1'], { droits: ['orders'], effets: true }),
  S('commande:etiquette', 'étiquette maison, le suivi relu', ['o3', 'fedex'], { effets: true }),
  S('commande:etiquette', 'sans droit', ['o3'], { droits: ['orders:edit'], effets: true }),
];
