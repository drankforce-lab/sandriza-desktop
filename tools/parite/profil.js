'use strict';
/* Scénarios de parité — Mon profil (étape 6) : ses données (clés résumées), son mot de passe (trop court, saisies
   différentes, actuel refusé ou accepté par le serveur, déjà utilisé), ses questions (incomplètes, identiques, mêmes
   réponses, enregistrées), son prénom et son nom (inchangés, vides, changés — la session suit), ses clés (retirer sans
   la nommer, renommer sans nom, renommer — le serveur répond).
   ⚠ Mots de passe d'ESSAI, au faux serveur seulement ; l'ajout d'une clé (WebAuthn) n'est pas éprouvé ici. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999, role: 'admin', permissions: [] };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const H = Date.UTC(2026, 10, 20, 15);
const USERS = [
  { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', username: 'bobby', role: 'admin', active: true, lastLogin: '2026-11-20T14:00:00.000Z',
    securityQ1: 'Votre premier animal ?', securityQ2: 'Votre ville natale ?', mfaEnabled: true,
    mfaClesResume: [{ id: 'k1', nom: 'Caisse', creeLe: '2026-10-01T10:00:00.000Z', vuLe: '2026-11-19T10:00:00.000Z' }] },
  { id: 's2', firstName: 'Julie', lastName: 'Côté', email: 'julie@exemple.ca', role: 'vendeur', active: true }];
const BASE = { elg_staff_users: USERS };
const OK = { fichier: 'turso-proxy.php', json: { ok: true } };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [OK], horloge: H, graine: 13, effets: true, attente: 200 }, extra || {});

module.exports = [
  S('profil:donnees', 'mes données', []),
  S('profil:motdepasse', 'trop court', ['ancien-essai', 'court', 'court']),
  S('profil:motdepasse', 'saisies différentes', ['ancien-essai', 'NouveauEssai-2026', 'NouveauEssai-2027']),
  S('profil:motdepasse', 'l’actuel est refusé', ['mauvais-essai', 'NouveauEssai-2026', 'NouveauEssai-2026'], { serveur: [T('staff_pw_check', { error: 'mot_de_passe' }, 403), OK] }),
  S('profil:motdepasse', 'changé', ['ancien-essai', 'NouveauEssai-2026', 'NouveauEssai-2026']),
  S('profil:motdepasse', 'déjà utilisé', ['ancien-essai', 'NouveauEssai-2026', 'NouveauEssai-2026'], { serveur: [T('staff_pw_check', { ok: true }), T('config_list_upsert', { error: 'password_reused' }, 400), OK] }),
  S('profil:questions', 'incomplètes', ['Votre premier animal ?', 'Minou', '', '']),
  S('profil:questions', 'deux fois la même question', ['Votre premier animal ?', 'Minou', 'Votre premier animal ?', 'Pitou']),
  S('profil:questions', 'deux fois la même réponse', ['Votre premier animal ?', 'Minou', 'Votre ville natale ?', ' minou ']),
  S('profil:questions', 'enregistrées', ['Votre premier animal ?', 'Minou', 'Votre ville natale ?', 'Gaspé']),
  S('profil:nom', 'inchangé', ['Bobby', 'Banc']),
  S('profil:nom', 'prénom vide', ['  ', 'Banc']),
  S('profil:nom', 'changé (la session suit)', ['  Robert ', 'Banc-Tremblay']),
  S('profil:cleRetirer', 'sans la nommer', ['']),
  S('profil:cleRetirer', 'la dernière clé (le serveur répond)', ['k1'], { serveur: [T('staff_mfa', { ok: true, cles: [] }), OK] }),
  S('profil:cleRenommer', 'sans nom', ['k1', '  ']),
  S('profil:cleRenommer', 'renommée', ['k1', 'Caisse principale'], { serveur: [T('staff_mfa', { ok: true, cles: [{ id: 'k1', nom: 'Caisse principale', creeLe: '2026-10-01T10:00:00.000Z' }] }), OK] }),
  S('profil:cleRenommer', 'elle n’existe plus', ['k9', 'X'], { serveur: [T('staff_mfa', { ok: false, motif: 'inconnue' }), OK] }),
];
