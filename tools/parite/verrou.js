'use strict';
/* Scénarios de parité — les verrous de fiche que les FENÊTRES prennent et rendent (étape 8.3, natif seulement) : portée en
   liste blanche, droit d'ÉCRIRE la portée, la fiche tenue par un collègue (son NOM D'UTILISATEUR), hors ligne, rendre
   (portée et id exigés). Le site les tient par Admin._lockTake/_lockDrop ; le moteur, par ctx.verrous. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin', username: 'bobby' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const H = Date.UTC(2026, 10, 20, 15);
const BASE = { elg_staff_users: [{ id: 's1', username: 'bobby', firstName: 'Bobby' }, { id: 's2', username: 'alice', firstName: 'Alice' }],
  elg_orders: [{ id: 'o1', orderNumber: 'C-1', status: 'confirmed', items: [] }] };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [T('lock_acquire', { ok: true }), { fichier: 'turso-proxy.php', json: { ok: true } }],
  horloge: H, effets: true, attente: 200 }, extra || {});

module.exports = [
  S('verrou:prendre', 'une commande : obtenue', ['orders', 'o1']),
  S('verrou:prendre', 'tenue par une collègue (son nom d’utilisateur)', ['orders', 'o1'], { serveur: [T('lock_acquire', { ok: false, heldBy: { staffId: 's2', staffName: 'Alice B.' } })] }),
  S('verrou:prendre', 'une portée hors liste', ['staff_users', 's1']),
  S('verrou:prendre', 'sans le droit d’écrire', ['orders', 'o1'], { droits: ['orders'] }),
  S('verrou:prendre', 'sans dire quelle fiche', ['orders', '']),
  S('verrou:prendre', 'un fournisseur (ajout permis)', ['suppliers', 'f1'], { droits: ['suppliers', 'suppliers:add'] }),
  S('verrou:rendre', 'une commande tenue puis rendue', ['orders', 'o1']),
  S('verrou:rendre', 'sans dire quelle fiche', ['orders', '']),
  S('verrou:rendre', 'sans session', ['orders', 'o1'], { session: null }),
];
