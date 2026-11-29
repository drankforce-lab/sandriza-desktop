'use strict';
/* Scénarios de parité — domaine pilote « maintenance de la boutique ». Chaque branche de l'opération du site a le sien :
   sans session, sans droit, réponse correcte, refus du serveur (corps), erreur HTTP 403 / 500. */
const SESSION = { token: 'jeton-banc', staffId: 's1', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca' };
const ETAT = { ok: true, maintenance: false, planifiee: false, reglages: { manuel: false, debut: '', fin: '' }, serveur: '2026-11-29T20:00:00Z' };

module.exports = [
  { nom: 'sans session', op: 'config:boutique:maint', session: null, staff: null, serveur: [] },
  { nom: 'état lu', op: 'config:boutique:maint', session: SESSION, staff: STAFF,
    serveur: [{ fichier: 'turso-proxy.php', op: 'boutique_etat', json: ETAT }] },
  { nom: 'réponse sans ok', op: 'config:boutique:maint', session: SESSION, staff: STAFF,
    serveur: [{ fichier: 'turso-proxy.php', op: 'boutique_etat', json: { ok: false } }] },
  { nom: 'serveur en panne (500)', op: 'config:boutique:maint', session: SESSION, staff: STAFF,
    serveur: [{ fichier: 'turso-proxy.php', op: 'boutique_etat', status: 500, json: { error: 'base' } }] },

  { nom: 'écrire sans session', op: 'config:boutique:maintEcrire', args: [{ manuel: true }], session: null, staff: null, serveur: [] },
  { nom: 'écrire sans le droit', op: 'config:boutique:maintEcrire', args: [{ manuel: true }], session: SESSION, staff: STAFF, droits: ['products:edit'], serveur: [] },
  { nom: 'écrire : accepté', op: 'config:boutique:maintEcrire', args: [{ manuel: true, message: 'Inventaire' }], session: SESSION, staff: STAFF, droits: true,
    serveur: [{ fichier: 'turso-proxy.php', op: 'boutique_maint_ecrire', json: Object.assign({}, ETAT, { maintenance: true }) }] },
  { nom: 'écrire : refus motivé', op: 'config:boutique:maintEcrire', args: [{ debut: '2026-12-02', fin: '2026-12-01' }], session: SESSION, staff: STAFF, droits: true,
    serveur: [{ fichier: 'turso-proxy.php', op: 'boutique_maint_ecrire', json: { ok: false, motif: 'fin_avant_debut' } }] },
  { nom: 'écrire : 403 du serveur', op: 'config:boutique:maintEcrire', args: [{}], session: SESSION, staff: STAFF, droits: true,
    serveur: [{ fichier: 'turso-proxy.php', op: 'boutique_maint_ecrire', status: 403, json: { error: 'droit' } }] },
  { nom: 'écrire : 500 du serveur', op: 'config:boutique:maintEcrire', args: [null], session: SESSION, staff: STAFF, droits: true,
    serveur: [{ fichier: 'turso-proxy.php', op: 'boutique_maint_ecrire', status: 500, json: { error: 'base' } }] },
];
