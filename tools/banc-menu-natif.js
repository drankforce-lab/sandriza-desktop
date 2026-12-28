'use strict';
/* Banc du MENU NATIF (src/moteur/menu-natif.js) — sans Electron : l'identité native (contexte natif sur une mémoire en
   mémoire vive) et les pièces d'appbar.js copiées (menu-coeur.js).
   · SÉCURITÉ : le menu natif n'AJOUTE rien au modèle filtré par les droits du site ; un rôle restreint ne voit pas ce
     qu'un administrateur général voit ;
   · ÉPURÉ : aucune entrée qui demanderait la page (run / section / tab) — traduite ou retirée ;
   · « Déconnexion » est là, et native.
     node tools/banc-menu-natif.js */
const os = require('os');
const path = require('path');
const { MemoireNative } = require('../src/moteur/memoire');
const MN = require('../src/moteur/menu-natif');

let fautes = 0;
const acte = (nom, ok) => { console.log((ok ? '  ✓ ' : '  ✗ ') + nom); if (!ok) fautes++; };

function identite(role, perms) {
  const memoire = new MemoireNative({ fichier: path.join(os.tmpdir(), 'sz-banc-menu-jamais-ecrit.bin'), coffre: null });
  if (role) {
    memoire.set('elg_staff_users', JSON.stringify([{ id: 's1', username: 'bobby', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role, active: true, permAdd: [], permRemove: [] }]));
    memoire.set('elg_staff_session', JSON.stringify({ token: 't', id: 's1', role, email: 'banc@exemple.ca', firstName: 'Bobby', lastName: 'Banc', permissions: perms, expiresAt: Date.now() + 3600000 }));
  }
  const C = require('../src/moteur/contexte').creer({ siteWC: () => null, appUrl: () => 'https://admtest.sandriza.com/', BrowserWindow: null,
    natif: { memoire, transport: async () => ({}), effets: {} } });
  return { Staff: C.identite(), memoire };
}
const env = (Staff, memoire) => ({ Staff, localStorage: { getItem: (k) => memoire.get(k), setItem: () => {}, removeItem: () => {} },
  window: { matchMedia: () => ({ matches: false }), outerWidth: 1200, outerHeight: 800 }, document: { documentElement: { getAttribute: () => null, classList: { contains: () => false } } },
  Admin: {}, D: { version: '9.9.9' }, location: { hostname: 'admtest.sandriza.com' }, screen: { width: 1, height: 1 } });
const REG = { menuMode: 'haut', menuTaille: 1.15, sombre: false };
const toutes = (menus) => { const l = []; const voir = (x) => (x || []).forEach((it) => { if (!it || it.sep) return; if (it.sub) return voir(it.sub); l.push(it); }); menus.forEach((m) => voir(m.items)); return l; };

const sup = identite('superadmin', []);
const ger = identite('gerant', ['dashboard:view', 'products:view', 'products:edit', 'orders:view', 'orders:edit']);
const pers = identite(null, []);
const mSup = MN.construire(env(sup.Staff, sup.memoire), REG);
const mGer = MN.construire(env(ger.Staff, ger.memoire), REG);
const mPers = MN.construire(env(pers.Staff, pers.memoire), REG);
const eSup = toutes(mSup.menus), eGer = toutes(mGer.menus);

acte('administrateur général : un menu complet (' + mSup.menus.length + ' menus, ' + eSup.length + ' entrées), connecté', mSup.menus.length >= 5 && eSup.length > 100 && mSup.connecte === true);
acte('ÉPURÉ : aucune entrée ne demande la page (run / section / tab)', eSup.concat(eGer).every((it) => !it.run && !it.section && !it.tab && it.app));
const deco = eSup.filter((it) => /D[ée]connexion/.test(it.label));
acte('« Déconnexion » est présente, et native', deco.length >= 1 && deco.every((it) => it.app === 'natif-deconnexion'));
acte('les réglages d’affichage sont natifs (menu:set)', eSup.some((it) => /^natif-regler:mode:/.test(it.app)) && eSup.some((it) => it.app === 'natif-sombre:jour') && eSup.some((it) => it.app === 'natif-sombre:nuit'));   // (2026-12-07) Affichage › Mode : Jour / Nuit
acte('les sections hôtes ont leur action native (conciliation bancaire)', eSup.some((it) => it.app === 'bankrec'));
// SÉCURITÉ : rien d'ajouté au filtre du site ; le gérant voit moins
const creerMC = require('../src/moteur/menu-coeur');
const brutGer = toutes(creerMC(env(ger.Staff, ger.memoire)).modeleFiltre().concat([]));
const libBrut = new Set(brutGer.map((it) => it.label));
acte('SÉCURITÉ : le menu natif du gérant n’ajoute AUCUNE entrée au modèle filtré du site', toutes(mGer.menus.filter((m) => m.label.indexOf('__') !== 0)).every((it) => libBrut.has(it.label)));
acte('SÉCURITÉ : le gérant voit moins que l’administrateur général', eGer.length < eSup.length && mGer.role !== mSup.role);
acte('sans session : le modèle le dit (connecté = faux)', mPers.connecte === false);

let v = 0; try { require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'menu-generer.js'), '--verifier'], { stdio: 'pipe' }); } catch (e) { v = 1; console.log(String(e.stdout || '')); }
acte('la copie d’appbar.js (menu-coeur.js) est à jour', v === 0);
console.log(fautes ? '✗ MENU NATIF : ' + fautes + ' faute(s)' : '✓ MENU NATIF : tous les actes tiennent');
process.exit(fautes ? 1 : 0);
