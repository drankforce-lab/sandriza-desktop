'use strict';
/* Banc du MODE NATIF (étape 8.3) — l'application SANS PAGE, de bout en bout, sans navigateur ni Electron :
   la mémoire native (memoire.js, sans coffre : en mémoire vive), le contexte natif (contexte.js, natif), le moteur, et
   un FAUX serveur. On s'y connecte par mot de passe, on lit des données, on vérifie qu'un droit absent est refusé et
   que la fermeture de session ferme tout.
     node tools/banc-natif.js */
const path = require('path');
const os = require('os');
const MOTEUR = require('../src/moteur');
const { MemoireNative } = require('../src/moteur/memoire');

let fautes = 0;
const acte = (nom, ok) => { console.log((ok ? '  ✓ ' : '  ✗ ') + nom); if (!ok) fautes++; };

const BOBBY = { id: 's1', username: 'bobby', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'gerant', active: true,
  mfaEnabled: false, mfaExempt: true, createdAt: '2026-01-01T00:00:00.000Z', passwordChangedAt: new Date().toISOString(), permAdd: [], permRemove: [] };
const VIDE = { type: 'ok', response: { type: 'execute', result: { cols: [], rows: [] } } };
const res = (rows) => ({ type: 'ok', response: { type: 'execute', result: { cols: [], rows } } });
const FETCH_ALL = (() => {
  const r = []; for (let i = 0; i < 7; i++) r.push(VIDE);
  r.push(res([]), res([[{ type: 'text', value: JSON.stringify({ id: 'p1', name: 'Robe Alizé', price: 120, active: true }) }]]), res([]), res([]), res([]), res([]));
  r.push(VIDE, VIDE, VIDE, VIDE, VIDE);
  return { ok: true, elg_scope: 'staff', results: r };
})();

const journal = [];
const repondre = (corps) => {
  switch (corps.op) {
    case 'staff_verify_password': return corps.password === 'bon-mdp-banc' ? { ok: true, staffId: 's1', token: 'jeton-natif' } : { ok: false };
    case 'staff_fetch_full': return { ok: true, staff: [BOBBY] };
    case 'fetch_all': return FETCH_ALL;
    default: return { ok: true };
  }
};
const transport = async (url, init) => {
  let corps = {}; try { corps = JSON.parse((init && init.body) || '{}'); } catch (e) {}
  journal.push({ url: String(url), op: corps.op, session: corps.session });
  const t = JSON.stringify(repondre(corps));
  return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => JSON.parse(t), text: async () => t };
};

(async () => {
  const memoire = new MemoireNative({ fichier: path.join(os.tmpdir(), 'sz-banc-natif-jamais-ecrit.bin'), coffre: null });
  const vus = [];
  const C = require('../src/moteur/contexte').creer({
    siteWC: () => null, appUrl: () => 'https://admtest.sandriza.com/', BrowserWindow: null,
    natif: { memoire, transport, effets: {
      pageLieu: async () => ({ origin: 'https://admtest.sandriza.com', hostname: 'admtest.sandriza.com', href: 'https://admtest.sandriza.com/', ua: 'banc', cle: false, poste: 'BANC' }),
      sessionFermee: () => vus.push('sessionFermee'),
    } },
  });
  const op = async (nom, ...args) => { const ctx = await C.ouvrir(); try { return await MOTEUR.executer(nom, args, ctx); } finally { await ctx.fermer(); } };

  acte('sans session : une opération ordinaire est refusée', (await op('repertoire:donnees', '', '', '')).motif === 'session');
  acte('mauvais mot de passe : refusé, aucune session', (await op('connexion:entrer', 'bobby', 'faux', false)).ok === false && !(await C.session()));
  const e = await op('connexion:entrer', 'bobby', 'bon-mdp-banc', false);
  acte('bon mot de passe : il entre', e && e.ok === true && e.suite === 'entre');
  const s = await C.session();
  acte('la session est dans la mémoire de l’application (jeton du serveur)', !!s && s.token === 'jeton-natif' && s.id === 's1');
  acte('les données sont chargées dans la mémoire (fetch_all avec le NOUVEAU jeton)', journal.some((j) => j.op === 'fetch_all' && j.session === 'jeton-natif')
    && JSON.parse(memoire.get('elg_products') || '[]').some((p) => p.id === 'p1'));
  acte('un droit du rôle (gérant : fournisseurs) est accordé', await C.droit('suppliers'));
  acte('un droit hors du rôle (sauvegardes) est refusé', !(await C.droit('backups')));
  const rep = await op('repertoire:donnees', '', '', '');
  acte('une opération ordinaire passe, sans page', rep && rep.ok === true && Array.isArray(rep.entrees));
  acte('les requêtes portent la session de l’application', journal.filter((j) => j.op && j.op !== 'staff_verify_password' && j.op !== 'staff_fetch_full').every((j) => j.session === 'jeton-natif'));
  // le profil de la personne (staff.js setPref) : sans page, par l'identité native, jusqu'au serveur
  const avant = journal.length;
  const rp = await op('ui:repli', { nom: 'filtres', replie: true });
  await new Promise((r) => setTimeout(r, 100));
  const prefs = (() => { try { return (JSON.parse(memoire.get('elg_staff_users')).find((u) => u.id === 's1') || {}).adminPrefs || {}; } catch (e) { return {}; } })();
  acte('le profil : la préférence est posée dans la mémoire', rp && rp.ok === true && prefs.repli_filtres === true);
  acte('et portée au serveur avec la session', journal.slice(avant).some((j) => j.op && j.session === 'jeton-natif'));
  // les fonctions du site que la page exécutait pour le moteur (effets-coeur.js) : ici, sans page
  const cx = await C.ouvrir();
  let msg = ''; try { await cx.effets.factureCourriel('zz'); } catch (e) { msg = String(e.message || e); }
  acte('la facture par courriel : le code du site répond (« facture introuvable »), pas une page absente', msg === 'facture introuvable');
  acte('les photos liées : une liste, sans page', Array.isArray(await cx.effets.photosLiees({ id: 'p1' })));
  // les routines du site (admin-routines.js), dans leur bac à sable
  await cx.effets.bcVoeu('cours');
  const v1 = await cx.effets.bcVoeu(), v2 = await cx.effets.bcVoeu();
  acte('une routine : le vœu posé se relit UNE fois (puis vide), comme dans la page', v1 && v1.voeu === 'cours' && v2 && v2.voeu === '');
  acte('une routine de courriel : un billet inconnu est refusé sans planter', (await cx.effets.courrielBillet({ id: 'zz' })) === false);
  await cx.fermer();
  const f = await op('session:fermer');
  await new Promise((r) => setTimeout(r, 200));
  acte('fermer la session : acceptée, révoquée au serveur', f && f.ok === true && journal.some((j) => j.op === 'session_revoke' && j.session === 'jeton-natif'));
  acte('et plus aucune session, la coquille avisée', !(await C.session()) && vus.includes('sessionFermee'));
  acte('après la fermeture, une opération ordinaire est refusée', (await op('repertoire:donnees', '', '', '')).motif === 'session');

  console.log(fautes ? '✗ MODE NATIF : ' + fautes + ' faute(s)' : '✓ MODE NATIF : tous les actes tiennent');
  process.exit(fautes ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
