'use strict';
/* Scénarios de parité — les imprimantes et les étiquettes (étape 8.3) : les portes de pont.js copiées, exécutées là où
   vit PrintAgent (au banc : la page), avec la session et les droits jugés par le moteur. Aucune impression réelle :
   lectures (état, liste), refus de droit, genre inconnu, étiquettes absentes. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const H = Date.UTC(2026, 10, 20, 15);
const OK = { fichier: 'turso-proxy.php', json: { ok: true } };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: {}, serveur: [OK], horloge: H, graine: 71, effets: true, attente: 200 }, extra || {});
module.exports = [
  S('imprimantes:etat', 'l’état', []),
  S('imprimantes:etat', 'sans droit', [], { droits: ['orders'] }),
  S('imprimantes:liste', 'sans droit', [], { droits: ['orders'] }),
  // imprimantes:choisir (natif seulement : la fenêtre Imprimantes) — les refus, identiques ; le choix lui-même ouvre une boîte
  S('imprimantes:choisir', 'sans droit', ['etiquette'], { droits: ['orders'] }),
  S('imprimantes:choisir', 'sans session', ['etiquette'], { session: null, staff: null }),
  S('imprimantes:definir', 'genre inconnu', ['zz', 'Zebra']),
  S('imprimantes:definir', 'lecture seule', ['barcode', 'Zebra'], { droits: ['config-shipping'] }),
  S('etiquettes:lisibilite', 'aucune étiquette', [[{ nom: 'sans sku' }]]),
  S('etiquettes:lisibilite', 'sans droit', [[{ sku: 'RA-S' }]], { droits: ['orders'] }),
  S('etiquettes:planche', 'sans droit', [], { droits: ['orders'] }),
  S('imprimantes:tester', 'sans droit', ['barcode'], { droits: ['config-shipping'] }),
  S('imprimantes:tester', 'aucune imprimante choisie : l’avis du site', ['invoice']),
];
