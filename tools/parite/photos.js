'use strict';
/* Scénarios de parité — domaine Photos (étape 3, réécrit). */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca' };
const { tissu: TISSU, bleu: BLEU } = require('./images-banc.json');
const LIB = [
  { id: 'ph1', code: 'PH-000001', name: 'Robe devant', src: 'https://photos.sandriza.com/phototheque/2026/a.webp', linkedName: 'Robe Alizé', linkedSku: 'ROB-000001', sizeBytes: 1200 },
  { id: 'ph2', code: 'PH-000002', src: TISSU, transparent: BLEU },
  { id: 'ph3', code: 'PH-000003', name: 'Dos', src: 'https://photos.sandriza.com/phototheque/2026/b.webp', result: 'https://photos.sandriza.com/phototheque/2026/b-fond.webp' },
  { id: 'ph4', code: 'PH-000004', name: 'Gros plan', src: TISSU },
];
const BASE = { elg_photo_lib: LIB };
// La mémoire du module Photos relue, comme à chaque visite de l'écran (photos.js _relire, par _photosDonnees).
const AVANT = "if (typeof Photos !== 'undefined' && Photos._photosDonnees) Photos._photosDonnees({});";
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [], avant: AVANT }, extra || {});

module.exports = [
  // EN TÊTE : le module du site garde en mémoire les photos « en cours de dépôt » (données) d'un scénario à l'autre.
  S('photos:liste', 'pas encore chargée', [], { base: {} }),
  S('photos:liste', 'toute la liste', []),
  S('photos:liste', 'sans droit', [], { droits: ['orders'] }),
  S('photos:liste', 'une page avec vignettes', [{ page: 0, parPage: 5 }]),
  S('photos:liste', 'recherche', [{ parPage: 10, q: 'rob' }]),
  S('photos:source', 'photo entière', ['ph2']),
  S('photos:source', 'introuvable', ['ph9']),
];
