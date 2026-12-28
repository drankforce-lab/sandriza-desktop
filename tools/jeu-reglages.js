'use strict';
/* La page Réglages telle que la coquille la compose : le menu natif d'un rôle (droits compris), puis reglages-groupes.js.
   Sert au jeu d'essai de la fenêtre et à banc-reglages-groupes.js. */
const os = require('os');
const path = require('path');
const { MemoireNative } = require('../src/moteur/memoire');

function menus(role, perms) {
  const memoire = new MemoireNative({ fichier: path.join(os.tmpdir(), 'sz-jeu-reglages-jamais-ecrit.bin'), coffre: null });
  memoire.set('elg_staff_users', JSON.stringify([{ id: 's1', username: 'banc', firstName: 'Banc', lastName: 'Essai', email: 'banc@exemple.ca', role, active: true, permAdd: [], permRemove: [] }]));
  memoire.set('elg_staff_session', JSON.stringify({ token: 't', id: 's1', role, email: 'banc@exemple.ca', firstName: 'Banc', lastName: 'Essai', permissions: perms, expiresAt: Date.now() + 3600000 }));
  const C = require('../src/moteur/contexte').creer({ siteWC: () => null, appUrl: () => 'https://admin.sandriza.com/', BrowserWindow: null, natif: { memoire, transport: async () => ({}), effets: {} } });
  const env = { Staff: C.identite(), localStorage: { getItem: (k) => memoire.get(k), setItem() {}, removeItem() {} },
    window: { matchMedia: () => ({ matches: false }), outerWidth: 1200, outerHeight: 800 },
    document: { documentElement: { getAttribute: () => null, classList: { contains: () => false } } },
    Admin: {}, D: { version: '99.9.9' }, location: { hostname: 'admin.sandriza.com' }, screen: { width: 1, height: 1 } };
  return require('../src/moteur/menu-natif').construire(env, { menuMode: 'haut', menuTaille: 1.15, sombre: false }).menus.filter((m) => !m.label.startsWith('__'));
}
const page = (role, perms, langue, tr) => require('../src/reglages-groupes').grouper(menus(role, perms), tr || ((x) => x), langue);
module.exports = { menus, page };
