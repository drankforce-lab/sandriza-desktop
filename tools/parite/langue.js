'use strict';
/* Scénarios de parité — traduire une saisie (étape 7) : le dictionnaire du site, puis le modèle PAR LE SERVEUR — ici un
   FAUX serveur : aucun appel réel au modèle. Refus : un chiffre perdu, une traduction identique, le serveur muet. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const H = Date.UTC(2026, 10, 20, 15);
const G = (content, status) => ({ fichier: 'turso-proxy.php', op: 'groq_chat', json: content == null ? { ok: false, error: 'indisponible' } : { ok: true, content }, status });
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: {}, serveur: [], horloge: H, graine: 59, effets: true, attente: 200 }, extra || {});

module.exports = [
  S('langue:traduire', 'vide', ['   ']),
  S('langue:traduire', 'le dictionnaire du site', ['Nouveautés']),
  S('langue:traduire', 'par le serveur', ['Robe fleurie en lin, 2 poches'], { serveur: [G('Floral linen dress, 2 pockets')] }),
  S('langue:traduire', 'un chiffre perdu : refusée', ['Livraison en 3 jours'], { serveur: [G('Delivery in a few days')] }),
  S('langue:traduire', 'identique : refusée', ['Bonjour Marie'], { serveur: [G('bonjour marie')] }),
  S('langue:traduire', 'le serveur refuse', ['Jupe plissée'], { serveur: [G(null, 503)] }),
];
