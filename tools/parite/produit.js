'use strict';
/* Scénarios de parité — domaine Produit (étape 1). Chaque branche de chaque opération du site a son scénario. */
const SESSION = { token: 'jeton-banc', staffId: 's1', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });

module.exports = [
  // produit:nip
  { nom: 'sans session', op: 'produit:nip', args: ['1234'], session: null, staff: null, serveur: [] },
  { nom: 'NIP valide', op: 'produit:nip', args: ['1234'], session: SESSION, staff: STAFF, serveur: [T('fee_pin_check', { ok: true, valide: true, exige: true, restant: 5 })] },
  { nom: 'NIP faux', op: 'produit:nip', args: [4321], session: SESSION, staff: STAFF, serveur: [T('fee_pin_check', { ok: true, valide: false, exige: true, restant: 2 })] },
  { nom: 'NIP bloqué', op: 'produit:nip', args: ['0000'], session: SESSION, staff: STAFF, serveur: [T('fee_pin_check', { ok: false, motif: 'bloque', minutes: 15 })] },
  { nom: 'NIP bloqué sans minutes', op: 'produit:nip', args: ['0000'], session: SESSION, staff: STAFF, serveur: [T('fee_pin_check', { ok: false, motif: 'bloque' })] },
  { nom: 'refus non motivé', op: 'produit:nip', args: [null], session: SESSION, staff: STAFF, serveur: [T('fee_pin_check', { ok: false })] },
  { nom: 'panne du serveur', op: 'produit:nip', args: ['1'], session: SESSION, staff: STAFF, serveur: [T('fee_pin_check', { error: 'base' }, 500)] },
  // produit:nipExige
  { nom: 'sans session', op: 'produit:nipExige', session: null, staff: null, serveur: [] },
  { nom: 'exigé', op: 'produit:nipExige', session: SESSION, staff: STAFF, serveur: [T('fee_pin_etat', { ok: true, exige: true })] },
  { nom: 'pas exigé', op: 'produit:nipExige', session: SESSION, staff: STAFF, serveur: [T('fee_pin_etat', { ok: true })] },
  { nom: 'réponse sans ok', op: 'produit:nipExige', session: SESSION, staff: STAFF, serveur: [T('fee_pin_etat', { exige: true })] },
  { nom: 'panne', op: 'produit:nipExige', session: SESSION, staff: STAFF, serveur: [T('fee_pin_etat', { error: 'x' }, 502)] },
  // produit:couts
  { nom: 'sans session', op: 'produit:couts', args: [['p1']], session: null, staff: null, serveur: [] },
  { nom: 'sans droit', op: 'produit:couts', args: [['p1']], session: SESSION, staff: STAFF, droits: ['orders'], serveur: [] },
  { nom: 'par products:edit seulement', op: 'produit:couts', args: [['p1', 'p2']], session: SESSION, staff: STAFF, droits: ['products:edit'],
    serveur: [{ fichier: 'fal-proxy.php', action: 'couts', json: { ok: true, couts: { p1: { total: 0.13 } } } }] },
  { nom: 'un seul id, nombre', op: 'produit:couts', args: [42], session: SESSION, staff: STAFF, droits: true,
    serveur: [{ fichier: 'fal-proxy.php', action: 'couts', json: { ok: true } }] },
  { nom: 'ids vides et doublons nuls', op: 'produit:couts', args: [['', null, 'p3', 0]], session: SESSION, staff: STAFF, droits: true,
    serveur: [{ fichier: 'fal-proxy.php', action: 'couts', json: { ok: true, couts: {} } }] },
  { nom: 'refus du relais', op: 'produit:couts', args: [['p1']], session: SESSION, staff: STAFF, droits: true,
    serveur: [{ fichier: 'fal-proxy.php', action: 'couts', json: { ok: false, error: 'droit' } }] },
  { nom: 'relais en panne (réponse illisible)', op: 'produit:couts', args: [['p1']], session: SESSION, staff: STAFF, droits: true,
    serveur: [{ fichier: 'fal-proxy.php', action: 'couts', status: 500, json: null }] },
];
