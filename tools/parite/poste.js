'use strict';
/* Scénarios de parité — le poste (étape 7) : répertoire des fournisseurs, présence des collègues (le serveur répond,
   aucun message réel), maintenance exclusive (le serveur répond ; poser n'est éprouvé que par ses refus), points
   d'attention du tableau de bord. Horloge : le 20 novembre 2026. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status, extra) => Object.assign({ fichier: 'turso-proxy.php', op, json, status }, extra || {});
const H = Date.UTC(2026, 10, 20, 15);
const PRODUITS = [
  { id: 'p1', name: 'Robe Alizé', sku: 'RA', category: 'robes', price: 120, cost: 48, active: true, sizes: ['S'], colors: ['Bleu'], stock: { 'S-Bleu': 2 }, createdAt: '2025-01-10T10:00:00.000Z' }];
const COMMANDES = [
  { id: 'o1', orderNumber: 'SZ-1001', userId: 'u1', status: 'confirmed', total: 137.97, subtotal: 120, createdAt: '2026-11-10T15:00:00.000Z', items: [{ productId: 'p1', name: 'Robe Alizé', size: 'S', color: 'Bleu', quantity: 1, price: 120, subtotal: 120 }] },
  { id: 'o2', orderNumber: 'SZ-1002', userId: 'u1', status: 'pending', total: 40.24, subtotal: 35, createdAt: '2026-11-17T15:00:00.000Z', items: [] }];
const BASE = { elg_products: PRODUITS, elg_orders: COMMANDES,
  elg_users: [{ id: 'u1', role: 'customer', firstName: 'Léa', lastName: 'Tremblay', email: 'lea@exemple.ca' }],
  elg_suppliers: [{ id: 'sup1', name: 'Joseph Ribkoff', country: 'CA' }] };
const OK = { fichier: 'turso-proxy.php', json: { ok: true } };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [OK], horloge: H, graine: 47, effets: true, attente: 200 }, extra || {});
const SANS = { droits: ['orders'] };
const PRES = (mode, json, status) => T('presence', json, status, { si: { mode } });
const MAINT = (mode, json, status) => T('maintenance_exclusif', json, status, { si: { mode } });

module.exports = [
  S('repertoire:donnees', 'tout le répertoire', ['', '', '']),
  S('repertoire:donnees', 'Montréal, prêt-à-porter', ['montréal', 'Prêt-à-porter', 'CA']),
  S('repertoire:donnees', 'sans droit', ['', '', ''], SANS),
  S('repertoire:ajouter', 'déjà présent', ['Joseph Ribkoff']),
  S('repertoire:ajouter', 'introuvable', ['Inconnu inc.']),
  S('repertoire:ajouter', 'sans droit', ['Arianne — Grossiste Mode'], SANS),
  S('presence:liste', 'les sessions (le serveur répond)', [], { serveur: [PRES('list', { ok: true, sessions: [{ staffId: 's2', nom: 'Zoé', role: 'admin', vu: 30 }], fraisSec: 90 }), OK] }),
  S('presence:liste', 'le serveur refuse', [], { serveur: [PRES('list', { error: 'droit' }, 403), OK] }),
  S('presence:deconnecter', 'sans collègue', ['']),
  S('presence:deconnecter', 'déconnecté (le serveur répond)', ['s2'], { serveur: [PRES('revoke', { ok: true, nom: 'Zoé' }), OK] }),
  S('presence:message', 'message vide', ['s2', '  ']),
  S('presence:message', 'trop long', ['s2', 'x'.repeat(501)]),
  S('presence:message', 'envoyé (le serveur répond)', ['s2', 'On ferme à 17 h'], { serveur: [PRES('message', { ok: true, nom: 'Zoé' }), OK] }),
  S('maintenance:etat', 'inactive (le serveur répond)', [], { serveur: [MAINT('etat', { ok: true, actif: false, phrase: 'JE COMPRENDS' }), OK] }),
  S('maintenance:etat', 'le serveur refuse', [], { serveur: [MAINT('etat', { error: 'droit' }, 403), OK] }),
  S('maintenance:ecrire', 'mode inconnu', ['zz', {}]),
  S('maintenance:ecrire', 'poser refusé par le serveur', ['poser', { nip: '123' }], { serveur: [MAINT('poser', { error: 'nip_court' }, 400), OK] }),
  S('tableau:attention', 'les points', [], { serveur: [T('fiabilite_rapport', { ok: true, rapports: [{ total: 2 }] }), T('risque_commandes', { ok: true, risques: {} }), { fichier: 'twilio-api.php', action: 'voicemails', json: { voicemails: [{ id: 'v1', read: false }] } }, OK] }),
  S('tableau:attention', 'commandes seulement', [], SANS),
];
