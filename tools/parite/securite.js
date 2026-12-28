'use strict';
/* Scénarios de parité — la sécurité des accès et le gardien (étape 6) : la lecture, les réglages (bornes, repli sur
   la valeur enregistrée), les comptes (formulaire, création, modification, actif — jamais soi-même —, suppression —
   jamais soi-même ni le dernier administrateur général —, invitation), la double authentification (état, exemption,
   réinitialisation, enrôlement et confirmation refusés par le serveur), le gardien (le serveur décide).
   ⚠ Aucun vrai secret : les mots de passe d'essai ne vont qu'au faux serveur ; aucune clé Resend (aucun courriel). */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const SUPER = Object.assign({}, STAFF, { role: 'superadmin' });
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const H = Date.UTC(2026, 10, 20, 15);
const HF = Date.UTC(2027, 0, 5, 12);
const USERS = [
  { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', username: 'bobby', role: 'admin', active: true, lastLogin: '2026-11-20T14:00:00.000Z' },
  { id: 's2', firstName: 'Julie', lastName: 'Côté', email: 'julie@exemple.ca', username: 'julie', role: 'gerant', active: true, mfaEnabled: true, lastLogin: '2026-03-01T10:00:00.000Z' },
  { id: 's3', firstName: 'Patron', lastName: 'Unique', email: 'patron@exemple.ca', username: 'patron', role: 'superadmin', active: true },
  { id: 's4', firstName: 'Ancien', lastName: 'Commis', email: 'ancien@exemple.ca', username: 'ancien', role: 'staff', active: false }];
const BASE = { elg_staff_users: USERS,
  elg_inactivity_cfg: { staffEnabled: true, staffDays: 120, custEnabled: false, custDays: 730, idleWarnMin: 45, idleLogoutSec: 60 } };
const OK = { fichier: 'turso-proxy.php', json: { ok: true } };
const TOUS = ['staff', 'staff:view', 'staff:edit'];
// staff.js juge la personne d'après SA session (rôle, permissions) : la session suit les droits et la personne du scénario.
const S = (op, nom, args, extra) => {
  const x = extra || {}, st = x.staff || STAFF;
  const session = Object.assign({}, SESSION, { id: st.id, staffId: st.id, role: st.role, permissions: x.droits || TOUS });
  return Object.assign({ nom, op, args, session, staff: STAFF, base: BASE, serveur: [OK], horloge: H, graine: 7, effets: true, droits: TOUS, attente: 300 }, x);
};
const LIRE = ['staff', 'staff:view'];

module.exports = [
  S('securite:donnees', 'les comptes et les réglages', []),
  S('securite:donnees', 'sans droit', [], { droits: ['orders'] }),
  S('securite:pwpolicy:ecrire', 'politique bornée', [{ expiryEnabled: true, expiryDays: 3, historyCount: 99, minLength: 12, requireUpper: true, requireNumber: 1 }]),
  S('securite:pwpolicy:ecrire', 'en lecture seule', [{ minLength: 10 }], { droits: LIRE }),
  S('securite:pwpolicy:ecrire', 'le serveur refuse', [{ minLength: 10 }], { horloge: HF, serveur: [T('set_config', { error: 'droit_insuffisant' }, 403), T('ecrire_config', { error: 'droit_insuffisant' }, 403), OK] }),
  S('securite:inactivite:ecrire', 'champ vidé : la valeur enregistrée reste', [{ staffEnabled: true, staffDays: '', idleWarnMin: '', custEnabled: true, custDays: 5000 }]),
  S('securite:geo:ecrire', 'pays nettoyés, Canada par défaut', [{ enabled: true, allowedCountries: [' ca', 'us', ''], ipExceptions: [' 10.0.0.1 '], exemptStaffIds: ['s2'] }]),
  S('securite:geo:ecrire', 'aucun pays : le Canada', [{ enabled: true, allowedCountries: [] }]),
  S('securite:geo:malocalisation', 'sans droit', [], { droits: ['orders'] }),
  S('securite:form', 'le formulaire d’un compte', ['s2']),
  S('securite:form', 'un nouveau compte', ['']),
  S('securite:form', 'en lecture seule', ['s2'], { droits: LIRE }),
  S('securite:compte:actif', 'désactiver un commis', ['s2', false]),
  S('securite:compte:actif', 'déjà dans cet état', ['s4', false]),
  S('securite:compte:actif', 'jamais soi-même', ['s1', false]),
  S('securite:compte:actif', 'introuvable', ['zz', true]),
  S('securite:compte:supprimer', 'supprimer un ancien', ['s4']),
  S('securite:compte:supprimer', 'jamais soi-même', ['s1']),
  S('securite:compte:supprimer', 'jamais le dernier administrateur général', ['s3']),
  S('securite:mfa:etat', 'l’état de Julie', ['s2']),
  S('securite:mfa:etat', 'introuvable', ['zz']),
  S('securite:mfa:exempter', 'exemptée', ['s2', true]),
  S('securite:mfa:reinit', 'à refaire à la prochaine connexion', ['s2', true]),
  S('securite:mfa:init', 'le serveur refuse', ['s1'], { serveur: [T('staff_mfa', { error: 'interdit' }, 403), OK] }),
  S('securite:mfa:desactiver', 'le serveur refuse', ['s2'], { serveur: [T('staff_mfa', { error: 'interdit' }, 403), OK] }),
  S('securite:mfa:sessions', 'fermer les sessions de Julie', ['s2'], { serveur: [T('presence', { ok: true, fermees: 2 }), OK] }),
  S('gardien:etat', 'l’état (le serveur décide)', [{}], { staff: SUPER, serveur: [T('gardien_etat', { ok: true, verrous: [], corbeille: [], cfg: { seuil: 5 } }), OK] }),
  S('gardien:deverrouiller', 'jamais soi-même', ['s1'], { staff: SUPER }),
  S('gardien:deverrouiller', 'Julie déverrouillée', ['s2'], { staff: SUPER, serveur: [T('gardien_deverrouiller', { ok: true, verrous: [] }), OK] }),
  S('gardien:regler', 'réglages absents', [null], { staff: SUPER }),
  S('gardien:panique', 'le serveur refuse sans la bonne phrase', ['oui'], { staff: SUPER, serveur: [T('gardien_panique', { error: 'confirmation' }, 400), OK] }),
];
