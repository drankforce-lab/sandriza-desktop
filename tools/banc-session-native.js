'use strict';
/* Banc de la SESSION NATIVE (étape 8.2) — la surveillance d'inactivité de staff.js, copiée dans connexion-coeur.js, qui
   tourne DANS L'APPLICATION : l'avertissement (la fenêtre native du décompte), la déconnexion au bout du décompte, et
   « rester connecté » qui l'annule. Les délais sont ceux des RÉGLAGES DE SÉCURITÉ (elg_inactivity_cfg), posés ici très
   courts (quelques centaines de ms) ; tout le reste est le vrai code. Aucun réseau : un faux serveur répond « ok ».
     node tools/banc-session-native.js */
const MOTEUR = require('../src/moteur');
const { Magasin } = require('../src/moteur/magasin');

let fautes = 0;
const acte = (nom, ok) => { console.log((ok ? '  ✓ ' : '  ✗ ') + nom); if (!ok) fautes++; };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

const BOBBY = { id: 's1', username: 'bobby', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin', active: true };
const SESSION = { token: 'jeton-s1', id: 's1', role: 'admin', email: BOBBY.email, firstName: 'Bobby', lastName: 'Banc', permissions: ['dashboard:view'], expiresAt: Date.now() + 3600000 };
// avertissement après 1,5 s d'inactivité, décompte de 1 s — le DÉLAI plus long que le DÉCOMPTE, comme les vrais réglages
// (120 min, 60 s) : sinon le nouvel avertissement annulerait de lui-même l'ancien décompte et masquerait une faute
const CFG = { idleDeuxHeures: true, idleWarnMin: 1.5 / 60, idleLogoutSec: 1, idleMaxMin: 1.5 / 60 };

function contexte() {
  const magasin = new Magasin();
  magasin.set('elg_staff_users', JSON.stringify([BOBBY]));
  magasin.set('elg_inactivity_cfg', JSON.stringify(CFG));
  magasin.set('elg_staff_session', JSON.stringify(SESSION));
  const journal = [], vus = [];
  const ctx = {
    magasin, etat: {}, journalServeur: journal, vus,
    session: async () => null, droit: async () => false, jeton: async () => null, staff: () => null,
    maintenant: () => Date.now(), aleatoire: Math.random, aleaOctets: (t) => t,
    turso: async (op, p) => { journal.push(op); return { ok: true }; },
    post: async () => ({ ok: true }), brut: async () => ({ ok: true, status: 200, texte: '{"ok":true}' }),
    avis: (m) => { vus.push(['avis', m]); },
    effets: {
      pageLieu: async () => ({ origin: 'https://banc', hostname: 'banc', href: 'https://banc/' }),
      decompte: (sec) => { vus.push(['decompte', sec]); },
      attirerAttention: () => { vus.push(['attention']); },
      sessionFermee: () => { vus.push(['sessionFermee']); },
    },
  };
  return ctx;
}
const sessionPresente = (ctx) => !!ctx.magasin.get('elg_staff_session');
const a = (ctx, nom) => ctx.vus.some((v) => v[0] === nom);

(async () => {
  // 1. inactif : avertissement (fenêtre native du décompte), puis déconnexion au bout du décompte
  const c1 = contexte();
  const r1 = await MOTEUR.executer('session:activite', [], c1);
  acte('l’activité est notée', r1 && r1.ok === true);
  await attendre(1700);
  acte('après le délai : la fenêtre native du décompte s’ouvre (1 s)', c1.vus.some((v) => v[0] === 'decompte' && v[1] === 1));
  acte('pendant le décompte : la session tient encore', sessionPresente(c1));
  await attendre(1400);
  acte('au bout du décompte : la session est fermée au poste', !sessionPresente(c1));
  acte('et la coquille l’apprend (sessionFermee)', a(c1, 'sessionFermee'));
  acte('et la personne en est avisée', c1.vus.some((v) => v[0] === 'avis' && /inactivit/i.test(v[1])));

  // 2. « rester connecté » pendant le décompte : rien ne ferme
  const c2 = contexte();
  await MOTEUR.executer('session:activite', [], c2);
  await attendre(1700);
  acte('le décompte s’ouvre', a(c2, 'decompte'));
  const r2 = await MOTEUR.executer('session:rester', [], c2);
  acte('rester connecté : accepté', r2 && r2.ok === true);
  // t = 1,7 s : le premier décompte devait fermer à 2,5 s ; « rester » le relance (avertissement à 3,2 s, fin à 4,2 s)
  await attendre(1200);
  acte('après « rester connecté » : le premier décompte ne ferme rien', sessionPresente(c2) && !a(c2, 'sessionFermee'));
  await attendre(1600);
  acte('et un nouveau délai court : sans geste, il ferme à son tour', !sessionPresente(c2) && a(c2, 'sessionFermee'));

  // 3. (2026-12-29, son journal : fermée 60 s après « Rester connecté ») LA VRAIE COQUILLE : elle compte seule, ce minuteur-ci se tait
  const c3 = contexte(); c3.effets.compteInactivite = () => true;
  await MOTEUR.executer('session:activite', [], c3);
  await attendre(3300);
  acte('coquille : aucun second décompte, la session tient', !a(c3, 'decompte') && !a(c3, 'sessionFermee') && sessionPresente(c3));
  const main = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'main.js'), 'utf8');
  acte('coquille : elle déclare bien compter l’inactivité', /const effetsNatifs = \(\) => \(\{[\s\S]*?\n  compteInactivite: \(\) => true,/.test(main));

  // 4. fermer maintenant : session révoquée au serveur, fermée au poste
  const c4 = contexte();
  const r4 = await MOTEUR.executer('session:fermer', [], c4);
  acte('fermer maintenant : accepté', r4 && r4.ok === true);
  await attendre(200);   // comme la page : la déconnexion se termine après la réponse (journal, révocation)
  acte('la session est révoquée au serveur', c4.journalServeur.includes('session_revoke'));
  acte('et fermée au poste', !sessionPresente(c4) && a(c4, 'sessionFermee'));

  console.log(fautes ? '✗ SESSION NATIVE : ' + fautes + ' faute(s)' : '✓ SESSION NATIVE : tous les actes tiennent');
  process.exit(fautes ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
