'use strict';
/* Banc de la SESSION PROLONGÉE (2026-12-28) : 30 h de travail simulées sans Electron ni réseau. Un faux serveur tient sa propre
   échéance de 12 h ; la session doit tenir, et sa perte ramener à la connexion avec une raison.   node tools/banc-session-prolongee.js */
const { creer, DUREE } = require('../src/session-native');
let fautes = 0; const acte = (n, ok) => { console.log((ok ? '  ✓ ' : '  ✗ ') + n); if (!ok) fautes++; };
const MIN = 60000;
function poste() {
  const p = { t: 1e12, s: null, srv: null, ferme: [], avis: [], journal: [], reseau: true, prolonge: true, revoque: null, appels: 0 };
  p.connecter = () => { p.s = { token: 'j1', id: 's1', expiresAt: p.t + DUREE }; p.srv = p.t + DUREE; };
  p.lire = () => (p.s && p.s.expiresAt > p.t ? p.s : null);
  p.n = creer({ allume: () => true, maintenant: () => p.t, dire: (x) => p.journal.push(x), lire: p.lire, ecrire: (x) => { p.s = x; }, temoin: async () => true,
    appeler: async (op) => { p.appels++; if (!p.reseau) throw new Error('réseau');
      const bon = !p.revoque && p.srv > p.t;
      if (op === 'session_validate') return { ok: true, valid: bon, fermeture: p.revoque || undefined };
      if (!bon || !p.prolonge) return { ok: false }; p.srv = p.t + DUREE; return { ok: true }; },
    aviser: (m) => p.avis.push(m), fermer: async (r, f, j) => { p.ferme.push([r, j]); p.s = null; p.n.oublier(); } });
  p.passer = async (min) => { for (let i = 0; i < min; i += 2) { p.t += 2 * MIN; await p.n.verifier(); } };
  return p;
}
(async () => {
  let p = poste(); await p.passer(10); acte('personne de connecté : rien ne se ferme, aucun appel', !p.ferme.length && !p.appels);
  p.connecter(); await p.passer(30 * 60);
  acte('30 h d’activité : la session tient', !!p.lire() && !p.ferme.length && p.srv > p.t); acte('et aucun avis', !p.avis.length);
  p = poste(); p.connecter(); p.prolonge = false; await p.passer(12 * 60 - 4);
  acte('prolongation refusée : UN avis avant la fin', p.avis.length === 1 && p.avis[0] <= 10);
  await p.passer(10); acte('puis retour à la connexion, une fois, raison « expiree »', p.ferme.length === 1 && p.ferme[0][0] === 'expiree');
  p = poste(); p.connecter(); await p.passer(4); p.s = null; await p.n.verifier('refus');
  acte('session disparue : le premier refus ramène à la connexion aussitôt', p.ferme.length === 1 && p.ferme[0][1] === false);
  p = poste(); p.connecter(); await p.passer(4); p.revoque = { raison: 'autre_poste', le: 'x' }; await p.passer(2);
  acte('ouverte sur un autre poste : la raison du serveur est rendue', p.ferme.length === 1 && p.ferme[0][0] === 'autre_poste');
  p = poste(); p.connecter(); await p.passer(4); p.reseau = false; await p.passer(120);
  acte('réseau coupé 2 h : la session n’est pas fermée', !p.ferme.length); p.reseau = true; await p.passer(4);
  acte('réseau revenu : prolongée de nouveau', p.s.expiresAt - p.t > DUREE - 5 * MIN);
  p = poste(); p.connecter(); await p.passer(4); p.s = null; p.n.oublier(); await p.passer(6); acte('déconnexion voulue : aucun faux « session expirée »', !p.ferme.length);
  p = poste(); p.connecter(); await p.n.verifier(); const a = p.appels; for (let i = 0; i < 20; i++) await p.n.verifier('refus'); acte('rafale de refus : pas de rafale d’appels', p.appels === a);
  console.log(fautes ? fautes + ' faute(s)' : 'TOUT EST BON'); process.exit(fautes ? 1 : 0);
})();
