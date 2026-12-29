'use strict';
/* Banc des AVIS EN BARRE D'ÉTAT et de la FERMETURE D'UNE SESSION MORTE (2026-12-29).   node tools/banc-avis-etat.js
   Sans Electron : l'avis va dans la barre, jamais dans une notification Windows ; une session déjà fermée par le serveur
   n'écrit plus au journal d'audit et n'alerte plus — mais une VRAIE écriture perdue alerte toujours. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const A = require('../src/avis-etat'), ECR = require('../src/moteur/ecritures');
let fautes = 0; const acte = (n, ok) => { console.log((ok ? '  ✓ ' : '  ✗ ') + n); if (!ok) fautes++; };
function cadre(barre) {
  const els = {}, minuteries = [];
  const el = () => { const e = { style: {}, enfants: [], attr: {}, appendChild(c) { this.enfants.push(c); this.firstChild = this.enfants[0]; this.lastChild = c; if (c.id) els[c.id] = c; }, setAttribute(k, v) { this.attr[k] = v; }, remove() { delete els[this.id]; } }; return e; };
  const document = { getElementById: (i) => (i === 'sz-statut' ? (barre ? { offsetHeight: 26 } : null) : els[i] || null), createElement: el, body: el() };
  const bac = vm.createContext({ document, clearTimeout: () => {}, setTimeout: (f, d) => { minuteries.push([f, d]); return minuteries.length; } });
  return { els, minuteries, wc: { executeJavaScript: async (s) => vm.runInContext(s, bac) } };
}
(async () => {
  const jeu = (barre, cnx) => { const c = cadre(barre), j = [], d = []; return { c, j, d, avis: A.creer({ cadre: () => c.wc, connexion: () => !!cnx, journal: (g, t) => j.push([g, t]), dialogue: async (t) => { d.push(t); }, attirer: () => {}, nettoyer: (s) => String(s), fermer: () => 'Fermer' }) }; };
  let x = jeu(true); acte('une erreur va dans la barre d’état', (await x.avis('⚠ Échec <b>"x"</b>', 'error')) === 'barre' && !x.d.length);
  let e = x.c.els['sz-avis-etat']; acte('le texte est posé tel quel, sans le pictogramme', !!e && e.firstChild.textContent === 'Échec <b>"x"</b>');
  acte('elle reste 60 s', x.c.minuteries[0][1] === 60000); e.lastChild.onclick(); acte('et le × la ferme', !x.c.els['sz-avis-etat']);
  acte('un succès ne dit rien', (await x.avis('Enregistré', 'success')) === '' && x.j.length === 1);
  x = jeu(false); acte('barre masquée : la boîte de Windows, jamais le silence', (await x.avis('Échec', 'error')) === 'dialogue' && x.d.length === 1);
  x = jeu(true, true); acte('à la connexion : au journal seulement', (await x.avis('Échec', 'error')) === 'journal' && !x.c.els['sz-avis-etat'] && x.j.length === 1);

  const ctx = (fin) => { const c = { appels: 0, vus: [], etat: { __szFermeture: fin }, maintenant: () => 1e12, personnel: () => ({ id: 's' }), avis: (t) => c.vus.push(t), turso: async () => { c.appels++; const er = new Error('unauthorized'); er.status = 401; throw er; } }; return c; };
  const ecrire = async (c, key) => { try { await ECR.fiable(c, 'config_list_upsert', { key, item: {} }, 'liste : ' + key); return true; } catch (er) { return false; } };
  let c = ctx('morte'); acte('session morte : l’audit ne part pas, aucune alerte', (await ecrire(c, 'audit_logs')) && !c.appels && !c.vus.length);
  c = ctx('voulue'); await ecrire(c, 'audit_logs'); acte('déconnexion voulue : l’audit part, son refus n’alerte pas', c.appels === 2 && !c.vus.length);
  c = ctx('morte'); await ecrire(c, 'expenses'); acte('une vraie donnée perdue alerte TOUJOURS', c.appels === 2 && c.vus.length === 1);
  c = ctx(''); await ecrire(c, 'audit_logs'); acte('hors fermeture, l’audit perdu alerte toujours', c.vus.length === 1);

  const M = fs.readFileSync(path.join(__dirname, '..', 'src', 'main.js'), 'utf8').replace(/\r/g, '');
  const bloc = M.slice(M.indexOf('  avis: (message, genre) =>'), M.indexOf("  voeuFal: async"));
  acte('main.js : l’avis du moteur ne fait plus de notification Windows', /avisEtat\(message, genre\)/.test(bloc) && !/new Notification/.test(bloc));
  acte('main.js : les deux fermetures par le serveur sont dites « mortes »', /'refusée par le serveur', true\)/.test(M) && /'expirée à l’ouverture', true\)/.test(M));
  acte('main.js : le drapeau est levé puis retiré', /__szFermeture = morte \? 'morte' : 'voulue'/.test(M) && /finally \{ _fermetureNatifEnCours = false; try \{ ctxMoteur\(\)\.etat\.__szFermeture = ''/.test(M));
  console.log(fautes ? fautes + ' faute(s)' : 'TOUT EST BON'); process.exit(fautes ? 1 : 0);
})();
