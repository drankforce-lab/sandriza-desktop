'use strict';
/* Scénarios de parité — les cartes-cadeaux (étape 4) : la liste (tuiles sur TOUTES les cartes, page, filtre, recherche),
   le détail (transactions), créer (née au serveur), activer de force, supprimer (le serveur d'abord), la récompense
   (bornée comme au serveur). */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const CARTES = [
  { id: 'gc1', code: 'SZ-AAAA-1111', recipientName: 'Marie Tremblay', recipientEmail: 'marie@example.com', senderName: 'Julie', initialBalance: 50, currentBalance: 20, status: 'active',
    purchasedAt: '2026-10-01T10:00:00Z', emailSent: true, personalMessage: 'Bonne fête', note: 'achat boutique',
    transactions: [{ at: '2026-10-05T10:00:00Z', orderNumber: 'ELG-1', amount: 30, balanceAfter: 20 }, { date: '2026-10-06T10:00:00Z', orderId: 'o2', amount: 0, balanceAfter: 20 }, { amount: 0 }] },
  { id: 'gc2', code: 'SZ-BBBB-2222', recipientName: 'Julie Roy', recipientEmail: 'julie@example.com', initialBalance: 100, currentBalance: 0, status: 'used', purchasedAt: '2026-11-01T10:00:00Z' },
  { id: 'gc3', code: 'SZ-CCCC-3333', recipientName: 'Paul', senderEmail: 'p@example.com', initialBalance: 25, currentBalance: 25, status: 'pending', activationToken: 'tok', purchasedAt: '2026-11-20T10:00:00Z' },
  { id: 'gc4', code: 'SZ-DDDD-4444', recipientName: 'Ancienne', initialBalance: 10, currentBalance: 10, status: 'expired', purchasedAt: '2025-01-01T10:00:00Z' }];
const BASE = { elg_giftcards: CARTES, elg_brand_name: 'Sandriza', elg_gc_reward_cfg: { enabled: true, type: 'percent', value: 15 } };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [], horloge: Date.UTC(2026, 10, 30, 12), effets: true }, extra || {});
const HF = Date.UTC(2027, 0, 5, 12);   // après l'heure réelle : l'alerte de synchro de la page n'est pas bloquée (voir retours.js)

module.exports = [
  // ── la liste ──
  S('cartescadeaux:liste', 'sans droit', [{}], { droits: ['orders'] }),
  S('cartescadeaux:liste', 'tout (sans page demandée)', [{}]),
  S('cartescadeaux:liste', 'une page, filtrée « active »', [{ page: 0, parPage: 10, statut: 'active' }]),
  S('cartescadeaux:liste', 'recherche', [{ page: 0, parPage: 10, q: 'JULIE' }]),
  S('cartescadeaux:liste', 'récompense par défaut, sans modifier ni supprimer', [{ page: 0 }], { base: Object.assign({}, BASE, { elg_gc_reward_cfg: null }), droits: ['giftcards'] }),
  // ── le détail ──
  S('cartescadeaux:lire', 'transactions (date manquante : vide)', ['gc1']),
  S('cartescadeaux:lire', 'introuvable', ['zz']),
  // ── créer ──
  S('cartescadeaux:creer', 'née au serveur', [{ montant: '49.999', destinataire: ' Léa ', courriel: 'lea@example.com', expediteur: '', note: ' merci ', theme: 'or' }],
    { serveur: [T('gc_create', { ok: true, card: { id: 'gc9', code: 'SZ-NEUF-9999', status: 'active', initialBalance: 50, currentBalance: 50, purchasedAt: '2026-11-30T12:00:00Z' } })] }),
  S('cartescadeaux:creer', 'en attente d’activation', [{ montant: 20, destinataire: 'Léa', courriel: 'lea@example.com', statut: 'pending' }],
    { serveur: [T('gc_create', { ok: true, card: { id: 'gc8', code: 'SZ-ATT-8888', status: 'pending', purchasedAt: '2026-11-30T12:00:00Z' } })] }),
  S('cartescadeaux:creer', 'montant sous 1 $', [{ montant: '0,5', destinataire: 'Léa', courriel: 'lea@example.com' }]),
  S('cartescadeaux:creer', 'courriel invalide', [{ montant: 20, destinataire: 'Léa', courriel: 'lea@' }]),
  S('cartescadeaux:creer', 'refus du serveur : rien n’est émis', [{ montant: 20, destinataire: 'Léa', courriel: 'lea@example.com' }], { serveur: [T('gc_create', { error: 'droit_insuffisant' }, 403)] }),
  S('cartescadeaux:creer', 'réponse sans carte', [{ montant: 20, destinataire: 'Léa', courriel: 'lea@example.com' }], { serveur: [T('gc_create', { ok: false, error: 'plafond' })] }),
  S('cartescadeaux:creer', 'sans giftcards:edit', [{ montant: 20, destinataire: 'Léa', courriel: 'lea@example.com' }], { droits: ['giftcards'] }),
  // ── activer ──
  S('cartescadeaux:activer', 'de force', ['gc3'], { serveur: [T('config_list_upsert', { ok: true })] }),
  S('cartescadeaux:activer', 'refus du serveur : reste en attente', ['gc3'], { horloge: HF, serveur: [T('config_list_upsert', { error: 'x' }, 409)] }),
  S('cartescadeaux:activer', 'introuvable', ['zz']),
  // ── supprimer ──
  S('cartescadeaux:supprimer', 'le serveur d’abord', ['gc2'], { serveur: [T('config_list_remove', { ok: true })] }),
  S('cartescadeaux:supprimer', 'refus : la carte reste', ['gc2'], { horloge: HF + 60000, serveur: [T('config_list_remove', { error: 'x' }, 409)] }),
  S('cartescadeaux:supprimer', 'sans giftcards:delete', ['gc2'], { droits: ['giftcards', 'giftcards:edit'] }),
  // ── la récompense ──
  S('cartescadeaux:recompense', '150 % refusé', [{ type: 'percent', value: 150 }]),
  S('cartescadeaux:recompense', '2000 $ refusé', [{ type: 'fixed', value: 2000 }]),
  S('cartescadeaux:recompense', 'montant fixe arrondi au cent', [{ enabled: 1, type: 'fixed', value: '12.345', expiryDays: '60' }], { serveur: [T('set_config', { ok: true })] }),
  S('cartescadeaux:recompense', 'valeurs par défaut', [{}], { serveur: [T('set_config', { ok: true })] }),
];
