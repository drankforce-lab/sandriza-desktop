'use strict';
/* Scénarios de parité — produit:enregistrer COMPLET, MODIFICATIONS d'une fiche existante : verrou, différences contre la
   fiche lue, stock en différences, écriture partielle et ses refus (conflit, absente, NIP des photos, cabine, SKU),
   historique, photos devenues orphelines. Heure et hasard figés, avis et effets comparés. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca' };
const IMG = 'https://photos.sandriza.com/products/2026/face.webp';
const P = { id: 'prod_0042', ref: 'mkjj4apqhsf3', name: 'Chandail Kamouraska', price: 75, acquisitionCost: 10, weight: 0.4, image: IMG, sizes: ['L', 'XL'], colors: ['camel'],
  stock: { 'L-camel': 5, 'XL-camel': 5 }, category: 'accessoires', description: 'Doux', sku: 'ACC-000001', active: true, createdAt: '2026-11-01T00:00:00.000Z',
  additionalImages: { derriere: 'https://photos.sandriza.com/products/2026/dos-ancien.webp' }, warehouseLocations: { 'L-camel': 'C1' }, tag: '', genre: 'femme' };
// La saisie que la fenêtre renvoie pour cette fiche (inchangée)
const SAISIE = { name: P.name, price: '75', acquisitionCost: '10', weight: '0.4', image: IMG, sizes: ['L', 'XL'], colors: ['camel'], stock: { 'L-camel': 5, 'XL-camel': 5 },
  category: 'accessoires', description: 'Doux', sku: 'ACC-000001', genre: 'femme', additionalImages: { derriere: 'https://photos.sandriza.com/products/2026/dos-ancien.webp' } };
const avec = (o) => Object.assign({}, SAISIE, o);
const T = (op, json, status, max) => ({ fichier: 'turso-proxy.php', op, json, status, max });
const BASE = { elg_products: [P], elg_staff_users: [{ id: 's2', username: 'marie' }] };
const OK = [T('lock_acquire', { ok: true }), T('upsert', { ok: true }), T('stock_ajuster', { ok: true, stock: { 'L-camel': 8, 'XL-camel': 5 } }), T('product_history', { ok: true }),
  { fichier: 'r2-upload.php', action: 'delete', json: { ok: true } }, { fichier: 'fal-proxy.php', action: 'rattacher', json: { ok: true } }];
const S = (nom, saisie, extra) => Object.assign({ nom, op: 'produit:enregistrer', args: ['prod_0042', saisie], session: SESSION, staff: STAFF, effets: true,
  horloge: 4102444800000, graine: 11, base: BASE, observer: ['elg_products'], serveur: OK }, extra || {});

module.exports = [
  S('verrou tenu par une collègue', avec({ price: '79' }), { serveur: [T('lock_acquire', { ok: false, heldBy: { staffId: 's2', staffName: 'Marie Tremblay' } })] }),
  S('verrou tenu par une inconnue', avec({ price: '79' }), { serveur: [T('lock_acquire', { ok: false, heldBy: { staffId: 'zz', staffName: '' } })] }),
  S('verrou hors ligne : on continue', avec({ price: '79' }), { serveur: [T('lock_acquire', { error: 'reseau' }, 500)].concat(OK.slice(1)) }),
  S('aucune modification', SAISIE),
  S('stock seulement : différences', avec({ stock: { 'L-camel': 8, 'XL-camel': 5 } })),
  S('stock seulement : refusé', avec({ stock: { 'L-camel': 2 } }), { serveur: [T('lock_acquire', { ok: true }), T('stock_ajuster', { ok: false, erreur: 'stock' })] }),
  S('prix et description : écriture partielle et historique', avec({ price: '79.5', description: 'Très doux', genre: 'homme' })),
  S('prix et stock ensemble', avec({ price: '80', stock: { 'L-camel': 6, 'XL-camel': 4 } })),
  S('conflit : un collègue a modifié', avec({ price: '81', name: 'Chandail K.' }),
    { serveur: [T('lock_acquire', { ok: true }), T('upsert', { error: 'conflict', current: { price: 90 }, fields: ['price', 'name', 'description', 'sku', 'tag'] }, 409)] }),
  S('fiche absente du serveur : la ligne entière part', avec({ price: '82' }),
    { serveur: [T('lock_acquire', { ok: true }), T('upsert', { error: 'absent' }, 404, 1), T('upsert', { ok: true }), T('product_history', { ok: true })] }),
  S('photo retirée : NIP exigé', avec({ additionalImages: {} , photosNip: '1234' }),
    { serveur: [T('lock_acquire', { ok: true }), T('upsert', { error: 'photos_nip_faux', restant: 2, minutes: 0 }, 403)] }),
  S('SKU pris', avec({ sku: 'ACC-000009' }), { serveur: [T('lock_acquire', { ok: true }), T('upsert', { error: 'sku_pris' }, 409)] }),
  S('photo du dos remplacée : l’ancienne effacée', avec({ additionalImages: { derriere: 'https://photos.sandriza.com/products/2026/dos-nouveau.webp' } })),
  S('retirée de la vente : date de mise en vente gardée', avec({ active: false })),
];
