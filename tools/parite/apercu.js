'use strict';
/* Scénarios de parité — produit:apercu (l'aperçu d'une fiche : la carte de la boutique et la page produit, avec les règles de
   style VIVANTES). Le moteur relit les feuilles du site par sa page d'images ; ici, les VRAIS index.html et feuilles CSS du
   site lui sont fournis — ceux que la page du banc a chargés. */
const fs = require('fs'), path = require('path');
const SITE = path.resolve(__dirname, '..', '..', '..', 'Sandriza');
const lire = (c, type) => 'data:' + type + ';base64,' + fs.readFileSync(path.join(SITE, c)).toString('base64');
const FICHIERS = { 'index.html': lire('index.html', 'text/html') };
for (const f of fs.readdirSync(path.join(SITE, 'assets', 'css')).filter((x) => x.endsWith('.css'))) FICHIERS['assets/css/' + f] = lire('assets/css/' + f, 'text/css');
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const H = Date.UTC(2026, 10, 20, 15);
const D = { name: 'Robe Margaux', category: 'robes', price: '89.99', description: 'Une robe fluide en viscose.', active: true, sizes: ['S', 'M', 'L'], colors: ['Noir', 'Camel'], brand: 'Sandriza' };
const S = (nom, args, extra) => Object.assign({ nom, op: 'produit:apercu', args, session: SESSION, staff: STAFF, base: { elg_lang: 'fr' }, serveur: [], horloge: H, graine: 61,
  fichiers: FICHIERS }, extra || {});
module.exports = [
  S('la carte de la boutique', [D, 'card']),
  S('la page produit', [D, 'detail']),
  S('soldé, inactif', [Object.assign({}, D, { salePrice: '69.99', active: false }), 'card']),
  S('la page produit soldée', [Object.assign({}, D, { salePrice: '69.99', tag: 'nouveau' }), 'detail']),
  S('sans données', [null, 'card']),
  S('sans droit', [D, 'card'], { droits: ['orders'] }),
  S('sans session', [D, 'card'], { session: null, staff: null }),
];
