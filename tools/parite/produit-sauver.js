'use strict';
/* Scénarios de parité — produit:enregistrer COMPLET (phases a, b et c), CRÉATIONS. La vraie routine du site
   (Admin._pfDoSave) contre celle du moteur, devant le même faux serveur ; heure et hasard figés (référence publique,
   date de création) ; avis et effets (traduction, réseaux sociaux, photothèque) capturés et comparés. */
const SESSION = { token: 'jeton-banc', staffId: 's1', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca' };
const IMG = 'https://photos.sandriza.com/products/2026/face.webp';
const SAISIE = { name: 'Chandail Kamouraska', price: '75', acquisitionCost: '10', weight: '0.4', image: IMG, sizes: ['L', 'XL'], colors: ['camel'],
  stock: { 'L-camel': 5, 'XL-camel': '5' }, category: 'accessoires', description: 'Doux et chaud', sku: 'ACC-000001' };
const avec = (o) => Object.assign({}, SAISIE, o);
const T = (op, json, status, max) => ({ fichier: 'turso-proxy.php', op, json, status, max });
const OK = [T('upsert', { ok: true }), T('sync_seq', { ok: true }), T('prod_id_reserver', { ids: ['prod_0200', 'prod_0201', 'prod_0202'] }),
  { fichier: 'fal-proxy.php', action: 'rattacher', json: { ok: true } }];
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFUlEQVR4nGP8z8Dwn4GBgYmBgYEBAB0JAgD3wHJ8AAAAAElFTkSuQmCC';
const S = (nom, saisie, extra) => Object.assign({ nom, op: 'produit:enregistrer', args: [null, saisie], session: SESSION, staff: STAFF, effets: true,
  // heure figée dans le FUTUR : les anti-répétitions du site (avis de panne 15 s, de droit 8 s) se comparent à l'heure réelle des scénarios précédents
  horloge: 4102444800000, graine: 7, base: { elg_seq: { prod: 41 }, elg_products: [{ id: 'prod_0041', name: 'Ancien', ref: 'aaaaaaaaaaaa' }] },
  observer: ['elg_products', 'elg_seq', 'elg_prod_ids_reserves'], serveur: OK }, extra || {});

module.exports = [
  S('création : numéro du compteur, référence tirée, date figée', SAISIE),
  S('création : numéro pris dans la réserve du serveur', avec({ brouillonCouts: 'brouillon:abc123' }),
    { base: { elg_seq: { prod: 41 }, elg_products: [], elg_prod_ids_reserves: ['prod_0041', 'prod_0100', 'prod_0101'] } }),
  S('création : réserve d’un numéro déjà pris', SAISIE, { base: { elg_seq: { prod: 3 }, elg_products: [{ id: 'prod_0100' }], elg_prod_ids_reserves: ['prod_0100'] } }),
  S('création : photo neuve déposée dans R2 (compressée)', avec({ image: PNG, additionalImages: { derriere: PNG } , photoDos: PNG }),
    { serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/neuve.png' } }].concat(OK) }),
  S('création : photo de la photothèque recopiée, puis rattachée', avec({ image: 'https://photos.sandriza.com/phototheque/2026/p1.webp' }),
    { serveur: [{ fichier: 'r2-upload.php', action: 'fetch', json: { ok: true, dataUrl: PNG } }, { fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/copie.png' } }].concat(OK) }),
  S('création : téléversement refusé', avec({ image: PNG }), { serveur: [{ fichier: 'r2-upload.php', json: { ok: false, error: 'quota' } }].concat(OK) }),
  S('création : numéro pris au serveur, renuméroté', SAISIE,
    { serveur: [T('upsert', { error: 'id_existe', libre: 'prod_0050' }, 409, 1)].concat(OK) }),
  S('création : SKU pris, le premier libre est pris', SAISIE,
    { serveur: [T('upsert', { error: 'sku_pris', libre: 'ACC-000007', sku: 'ACC-000001' }, 409, 1)].concat(OK) }),
  S('création : refusée par le serveur (droit)', SAISIE, { serveur: [T('upsert', { error: 'droit_insuffisant' }, 403)].concat(OK) }),
  S('création : serveur en panne (nouvel essai, puis échec)', SAISIE, { serveur: [T('upsert', { error: 'base' }, 500)].concat(OK) }),
];
