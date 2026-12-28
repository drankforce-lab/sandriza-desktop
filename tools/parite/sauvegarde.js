'use strict';
/* Scénarios de parité — la sauvegarde (étape 7) : tout passe par backup.php, ici un FAUX serveur. Aucune sauvegarde réelle
   n'est créée, supprimée ni purgée ; le déménagement des photos n'est éprouvé qu'en mode « compter » et par son refus.
   Lectures, refus de droit (administrateur général requis), refus et réponses du serveur. Horloge : le 20 novembre 2026. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const SUPER = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'superadmin' };
const ADMIN = Object.assign({}, SUPER, { role: 'admin' });
const H = Date.UTC(2026, 10, 20, 15);
const B = (action, json, status) => ({ fichier: 'backup.php', action, json, status });
const LISTE = B('list', { ok: true, backups: [
  { id: 'bk_20261119', encKey: 'cle-1', createdAt: '2026-11-19T07:00:00.000Z', codeCommit: 'abcdef1234567', note: 'nuit', blobBytes: 109000, totalBytes: 52000000, appBytes: 51800000, appVersion: '9.2.65', counts: { orders: 12, products: 40 } },
  { id: 'bk_20261020', encKey: 'cle-2', createdAt: '2026-10-20T07:00:00.000Z', note: '', blobBytes: 98000, counts: {} }] });
const BASE = { elg_products: [], elg_orders: [], elg_staff_users: [Object.assign({ active: true }, SUPER)] };
// l'administrateur : sa fiche dit « admin » (staff.js isSuper relit la fiche de la personne de la session)
const AD = { staff: ADMIN, base: Object.assign({}, BASE, { elg_staff_users: [Object.assign({ active: true }, ADMIN)] }) };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: SUPER, base: BASE, serveur: [LISTE], horloge: H, graine: 53, effets: true, attente: 200 }, extra || {});
const SANS = { droits: ['orders'] };

module.exports = [
  S('sauvegarde:donnees', 'la liste', []),
  S('sauvegarde:donnees', 'administrateur (lecture)', [], AD),
  S('sauvegarde:donnees', 'le serveur refuse', [], { serveur: [B('list', { ok: false, error: 'Session expirée' }, 401)] }),
  S('sauvegarde:donnees', 'sans droit', [], SANS),
  S('sauvegarde:creer', 'créée (le serveur répond)', ['avant la mise à jour', 'a1b2c3d4e5'], { serveur: [B('create', { ok: true, backup: { blobBytes: 110000, totalBytes: 52100000, appBytes: 51990000, appVersion: '9.2.66', appFichiers: 5 } }), LISTE] }),
  S('sauvegarde:creer', 'jeton mal formé omis', ['x', 'PAS-UN-JETON'], { serveur: [B('create', { ok: true, backup: { blobBytes: 1024 } }), LISTE] }),
  S('sauvegarde:creer', 'administrateur refusé', ['x'], AD),
  S('sauvegarde:progres', 'jeton invalide', ['zz']),
  S('sauvegarde:progres', 'l’avancement', ['a1b2c3d4e5'], { serveur: [B('progress', { ok: true, progres: { etape: 'base', pct: 40 } })] }),
  S('sauvegarde:integrite', 'verdict négatif (appel réussi)', ['cle-1'], { serveur: [B('integrity', { ok: true, integrite: { ok: false, manquants: ['r2/photos/a.jpg'] } })] }),
  S('sauvegarde:integrite', 'administrateur refusé', ['cle-1'], AD),
  S('sauvegarde:supprimer', 'le serveur refuse', ['cle-9'], { serveur: [B('delete', { ok: false, error: 'introuvable' }, 404), LISTE] }),
  S('sauvegarde:supprimer', 'administrateur refusé', ['cle-1'], AD),
  S('sauvegarde:purger', 'purgée (le serveur répond)', [], { serveur: [B('prune', { ok: true, count: 2 }), LISTE] }),
  S('sauvegarde:purger', 'sans droit', [], SANS),
  S('sauvegarde:photosAdresse', 'compter', ['compter'], { serveur: [B('photos_adresse', { ok: true, mode: 'compter', ancien: 'https://ancien.exemple', nouveau: 'https://photos.sandriza.com', total: 7, parTable: { products: 7 } })] }),
  S('sauvegarde:photosAdresse', 'appliquer : refusé à l’administrateur', ['appliquer'], AD),
  // télécharger une sauvegarde chiffrée : le fichier part au dossier des exports (le lien de la page n'a pas d'objet au poste)
  S('sauvegarde:telecharger', 'le fichier chiffré', ['cle-chiffree-1', 'sauv-2026-11-30'], { serveur: [B('download', { ok: true, blobBase64: 'U0FORFJJWkEtQkFDS1VQ' })] }),
  S('sauvegarde:telecharger', 'refusé par le serveur', ['cle-x', 'sauv-x'], { serveur: [B('download', { ok: false, error: 'Clé inconnue.' }, 404)] }),
  S('sauvegarde:telecharger', 'sans droit', ['cle-chiffree-1', 'sauv-1'], { droits: ['orders'] }),
  // restaurer : les REFUS seulement — une restauration réussie recharge la page (2 s après), ce qui couperait le banc ;
  // côté moteur, elle recharge la mémoire de l'application (effet memoireRecharger, mode natif)
  S('sauvegarde:restaurer', 'pas administrateur général', ['cle-chiffree-1', 'abcdef12'], AD),
  S('sauvegarde:restaurer', 'refusée par le serveur', ['cle-chiffree-1', 'abcdef12'], { serveur: [B('restore', { ok: false, error: 'Confirmation absente.' }, 400)] }),
  S('sauvegarde:restaurer', 'sans droit', ['cle-chiffree-1'], { droits: ['orders'] }),
];
