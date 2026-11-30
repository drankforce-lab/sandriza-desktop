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
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
// Des fiches qui utilisent des photos : par lien (ph4 → p2) et par adresse citée (ph1 dans la galerie de p1).
const LIBP = LIB.map((x) => Object.assign({}, x)).concat([{ id: 'ph5', code: 'PH-000005', name: 'Robe', src: 'https://photos.sandriza.com/phototheque/2026/c.webp', status: 'ok', empreinte: 'emp-a', sizeBytes: 900 }]);
LIBP[0].empreinte = 'emp-a';
LIBP[2].transparent = 'https://photos.sandriza.com/phototheque/2026/b-detour.webp';
LIBP[4].result = 'https://photos.sandriza.com/phototheque/2026/c-fond.webp';
LIBP.push({ id: 'ph6', code: 'PH-000006', name: 'Jupe', src: 'https://photos.sandriza.com/phototheque/2026/d.webp', result: 'https://photos.sandriza.com/phototheque/2026/d-fond.webp' });
LIBP[3].linkedId = 'p2'; LIBP[3].rev = 2; LIBP[3].produitRev = 1;
const BASEP = { elg_photo_lib: LIBP, elg_products: [
  { id: 'p1', name: 'Robe Alizé', sku: 'ROB-000001', image: 'https://x/y.webp', additionalImages: ['https://photos.sandriza.com/phototheque/2026/a.webp'] },
  { id: 'p2', name: 'Chandail', sku: 'HAU-000002', active: false },
  { id: 'p3', sku: 'HAU-000003', image: 'data:image/png;base64,xx' }] };
const R2OK = { fichier: 'r2-upload.php', json: { ok: true } };
// Une photo détourée PROPRE à un scénario de fond (pfN) ; `resultat` : l'image rangée qu'elle porte déjà (filiation).
// ⚠ SA SOURCE EST UNE ADRESSE : photos.js garde en mémoire, d'un scénario à l'autre, les photos dont la source est encore
// une donnée (« en cours de dépôt ») — de vraies photos rangées n'en sont pas.
const FOND = (n, resultat) => ({ elg_photo_lib: LIB.concat([Object.assign({}, LIB[1], { id: 'pf' + n, code: 'PH-00020' + n,
  src: 'https://photos.sandriza.com/phototheque/2026/pf' + n + '.webp' }, resultat ? { result: resultat } : {})]) });
// ph2 PRÉVUE pour p2 (étiquette du Studio) : une génération sur p2 la retient aussi.
const BASEPV = Object.assign({}, BASEP, { elg_photo_lib: LIBP.map((x) => (x.id === 'ph2' ? Object.assign({}, x, { produitPrevu: 'p2', produitPrevuNom: 'Chandail' }) : x)) });
// La mémoire du module Photos relue, comme à chaque visite de l'écran (photos.js _relire, par _photosDonnees).
const AVANT = "if (typeof Photos !== 'undefined' && Photos._photosDonnees) Photos._photosDonnees({});";
// photos.js garde 1,5 s l'index des fiches : quand les produits changent d'un scénario à l'autre, on laisse passer ce délai.
/* ⚠ L'INDEX DES FICHES DE photos.js (gardé 1,5 s, daté par Date.now()) : une horloge figée d'un scénario (horloge : 2100…)
   le date dans le futur — il ne périme plus, et les scénarios suivants lisent les fiches d'un AUTRE scénario. La relecture
   se fait donc à un instant futur PROPRE à chaque scénario (croissant : la précédente est toujours périmée), puis l'horloge
   du scénario revient. Un scénario plus tardif encore (HTARD, attacher) trouve l'index périmé APRÈS l'écriture : il le
   reconstruit, comme le ferait le site laissé au repos. */
const AVANT_FICHES = "{ const h0 = window.__HORLOGE; window.__fIdx = (window.__fIdx || 0) + 1; window.__HORLOGE = 8e15 + window.__fIdx * 1e6; "
  + "try { " + AVANT + " } finally { window.__HORLOGE = h0; } }";
const HTARD = 8500000000000000;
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
  S('photos:donnees', 'première page', [{}], { avant: AVANT_FICHES }),
  S('photos:donnees', 'recherche, tri par code, page 2 de 2', [{ q: 'ph-', tri: 'code', taille: 2, page: 1 }], { avant: AVANT_FICHES }),
  S('photos:donnees', 'attachées seulement', [{ attache: 'attachees' }], { base: BASEP, avant: AVANT_FICHES }),
  S('photos:donnees', 'libres seulement, tri par nom', [{ attache: 'libres', tri: 'name' }], { base: BASEP, avant: AVANT_FICHES }),
  S('photos:donnees', 'tri par poids, page hors bornes', [{ tri: 'size', taille: 3, page: 9 }], { avant: AVANT_FICHES }),
  S('photos:donnees', 'grande page (300 par page)', [{ taille: 300 }], { avant: AVANT_FICHES }),
  S('photos:donnees', 'recherche par le SKU lié', [{ q: 'rob-0' }], { avant: AVANT_FICHES }),
  S('photos:donnees', 'aperçus et compteurs (détourée + résultat)', [{ tri: 'code' }], { base: BASEP, avant: AVANT_FICHES }),
  S('photos:donnees', 'sans droit', [{}], { droits: ['orders'] }),
  S('photos:donnees', 'consultation seule', [{}], { droits: ['photos'] , avant: AVANT_FICHES }),
  S('photos:produits', 'recherche', ['robe'], { base: BASEP, avant: AVANT_FICHES }),
  S('photos:produits', 'par SKU', ['hau-'], { base: BASEP, avant: AVANT_FICHES }),
  S('photos:produits', 'tout', [''], { base: BASEP, avant: AVANT_FICHES }),
  S('photos:renommer', 'renommée', ['ph3', '  Dos — nouveau nom  '], { serveur: [T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib'] , avant: AVANT_FICHES }),
  S('photos:renommer', 'le serveur rend un autre code', ['ph3', 'Dos'], { serveur: [T('config_list_upsert', { ok: true, code: 'PH-000099' })], observer: ['elg_photo_lib'] , avant: AVANT_FICHES }),
  S('photos:renommer', 'serveur en panne', ['ph3', 'Dos'], { serveur: [T('config_list_upsert', { error: 'boom' }, 500)], observer: ['elg_photo_lib'], effets: true, attente: 2500,
    horloge: 4102444800000   /* l'anti-répétition des avis de panne (15 s) compte sur l'horloge : la même des deux côtés */ , avant: AVANT_FICHES }),
  S('photos:renommer', 'nom de 150 caractères coupé à 120', ['ph3', 'N'.repeat(150)], { serveur: [T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib'], avant: AVANT_FICHES }),
  S('photos:renommer', 'nom vide', ['ph3', '   '], { avant: AVANT_FICHES }),
  S('photos:renommer', 'introuvable', ['ph9', 'x'], { avant: AVANT_FICHES }),
  S('photos:renommer', 'consultation seule', ['ph3', 'x'], { droits: ['photos'] , avant: AVANT_FICHES }),
  S('photos:fraisEtat', 'détourage : jamais payant', [['ph1', 'ph2'], 'detourage']),
  S('photos:fraisEtat', 'sans mannequin : une empreinte partagée déjà traitée', [['ph1', 'ph5', 'ph2', 'ph9', 'ph1'], 'fantome'],
    { base: BASEP, serveur: [{ fichier: 'photoroom-proxy.php', max: 1, json: { ok: true, photo: { dejaTraite: true, nb: 2, dernier: '2026-11-20' } } },
      { fichier: 'photoroom-proxy.php', json: { ok: true, photo: { dejaTraite: false } } }] }),
  S('photos:fraisEtat', 'porté : relais en panne', [['ph1'], 'humain'], { serveur: [{ fichier: 'photoroom-proxy.php', json: { error: 'x' }, status: 502 }] }),
  S('photos:fraisEtat', 'liste vide', [[], 'humain']),
  // Supprimer : ph1 est citée par la galerie de p1 (attachée par adresse), ph4 liée à p2, ph2/ph3/ph5 libres.
  S('photos:supprimer', 'libre : retirée, fichiers effacés', ['ph3'], { base: BASEP, avant: AVANT_FICHES, serveur: [T('config_list_remove', { ok: true }), R2OK], observer: ['elg_photo_lib'], attente: 600 }),
  S('photos:supprimer', 'attachée sans confirmation', ['ph1'], { base: BASEP, avant: AVANT_FICHES, serveur: [T('gen_verrou_liste', { ok: true, verrous: {} })] }),
  S('photos:supprimer', 'attachée confirmée : le lien est écrit d’abord', ['ph1', true, '1234'],
    { base: BASEP, avant: AVANT_FICHES, serveur: [T('gen_verrou_liste', { ok: true, verrous: {} }), T('config_list_upsert', { ok: true }), T('config_list_remove', { ok: true }), R2OK], observer: ['elg_photo_lib'], attente: 600 }),
  S('photos:supprimer', 'génération en cours', ['ph4', true], { base: BASEP, avant: AVANT_FICHES, serveur: [T('gen_verrou_liste', { ok: true, verrous: { p2: { par: 'Marie' } } })] }),
  S('photos:supprimer', 'NIP faux', ['ph4', true, '0000'],
    { base: BASEP, avant: AVANT_FICHES, serveur: [T('gen_verrou_liste', { ok: true, verrous: {} }), T('config_list_remove', { error: 'photos_nip_faux', restant: 2 }, 403)], observer: ['elg_photo_lib'], attente: 600 }),
  S('photos:supprimer', 'refus du serveur', ['ph5'], { base: BASEP, avant: AVANT_FICHES, serveur: [T('config_list_remove', { error: 'conflit' }, 409)], observer: ['elg_photo_lib'] }),
  S('photos:supprimer', 'introuvable', ['ph9']),
  S('photos:supprimer', 'consultation seule', ['ph3'], { droits: ['photos'] }),
  S('photos:supprimerLot', 'lot mêlé', [['ph1', 'ph2', 'ph4', 'ph9', 'ph2', 'ph5']],
    { base: BASEPV, avant: AVANT_FICHES, serveur: [T('gen_verrou_liste', { ok: true, verrous: { p2: 1 } }),
      T('config_list_remove', { ok: true, retirees: ['ph2'], absentes: ['ph5'], refusees: {} }), R2OK], observer: ['elg_photo_lib'], attente: 600 }),
  S('photos:supprimerLot', 'confirmé, un refus du serveur', [['ph1', 'ph3'], true, '1234'],
    { base: BASEP, avant: AVANT_FICHES, serveur: [T('gen_verrou_liste', { ok: true, verrous: {} }), T('config_list_upsert', { ok: true }),
      T('config_list_remove', { ok: true, retirees: ['ph3'], refusees: { ph1: { motif: 'photos_nip_faux', restant: 1 } } }), R2OK], observer: ['elg_photo_lib'], attente: 600 }),
  S('photos:supprimerLot', 'tranche refusée en bloc', [['ph2', 'ph3']], { base: BASEP, avant: AVANT_FICHES, serveur: [T('config_list_remove', { error: 'verrou' }, 423)], observer: ['elg_photo_lib'], attente: 600 }),
  S('photos:supprimerLot', 'trop grand', [Array.from({ length: 201 }, (_, i) => 'x' + i)]),
  S('photos:supprimerLot', 'vide', [['', null]]),
  S('photos:vider', 'les libres retirées, une échoue', [], { base: BASEP, avant: AVANT_FICHES,
    serveur: [{ fichier: 'turso-proxy.php', op: 'config_list_remove', si: { id: 'ph3' }, json: { error: 'x' }, status: 409 }, T('config_list_remove', { ok: true }), R2OK], observer: ['elg_photo_lib'], attente: 600 }),
  S('photos:vider', 'consultation seule', [], { droits: ['photos'] }),
  // Attacher : ph1 (adresse), ph2 (données détourées : relue, normalisée, déposée).
  S('photos:attacher', 'image principale d’une fiche sans image', ['ph1', 'p2'],
    { base: BASEP, avant: AVANT_FICHES, horloge: HTARD, serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/n.webp', dataUrl: TISSU } },
      T('upsert', { ok: true }), T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib', 'elg_products'], effets: true }),
  S('photos:attacher', 'ajoutée à la galerie (donnée déposée)', ['ph2', 'p1'],
    { base: BASEP, avant: AVANT_FICHES, horloge: HTARD, serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/m.webp', dataUrl: TISSU } },
      T('upsert', { ok: true }), T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib', 'elg_products'], effets: true }),
  S('photos:attacher', 'conflit puis réussite (une image ajoutée ailleurs)', ['ph3', 'p1'],
    { base: BASEP, avant: AVANT_FICHES, horloge: HTARD, serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/c.webp', dataUrl: TISSU } },
      { fichier: 'turso-proxy.php', op: 'upsert', max: 1, json: { error: 'conflict', fields: ['additionalImages'], current: { additionalImages: ['https://photos.sandriza.com/phototheque/2026/a.webp', 'https://x/autre.webp'] } }, status: 409 },
      T('upsert', { ok: true }), T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib', 'elg_products'], effets: true }),
  S('photos:attacher', 'fiche absente au serveur', ['ph3', 'p2'],
    { base: BASEP, avant: AVANT_FICHES, horloge: HTARD, serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/c.webp', dataUrl: TISSU } },
      { fichier: 'turso-proxy.php', op: 'upsert', si: { patch: true }, json: { error: 'not_found' }, status: 404 }, T('upsert', { ok: true }), T('set_config', { ok: true }), T('config_list_upsert', { ok: true })],
      observer: ['elg_photo_lib', 'elg_products'], effets: true, attente: 600 }),
  S('photos:attacher', 'refus du serveur', ['ph3', 'p1'],
    { base: BASEP, avant: AVANT_FICHES, serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/c.webp', dataUrl: TISSU } }, T('upsert', { error: 'droit_insuffisant' }, 403)],
      observer: ['elg_photo_lib', 'elg_products'], effets: true }),
  S('photos:attacher', 'dépôt raté', ['ph2', 'p1'], { base: BASEP, avant: AVANT_FICHES, serveur: [{ fichier: 'r2-upload.php', json: { ok: false, error: 'quota' } }], observer: ['elg_photo_lib'] }),
  S('photos:attacher', 'produit introuvable', ['ph1', 'p9'], { base: BASEP, avant: AVANT_FICHES, serveur: [R2OK] }),
  S('photos:attacher', 'sans droit sur les produits', ['ph1', 'p1'], { droits: ['photos', 'photos:edit'] }),
  S('photos:attacher', 'introuvable', ['ph9', 'p1'], { droits: ['photos', 'photos:edit', 'products:edit'] }),
  // Fond : ph2 détourée (donnée).
  S('photos:fond', 'une scène', ['pf1', 'studio'], { base: FOND(1), serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/phototheque/2026/s.webp' } }, T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib'], avant: AVANT_FICHES }),
  S('photos:fond', 'aucun fond (la détourée), filiation déclarée à la cabine', ['pf2', '__transp'], { base: FOND(2, 'https://photos.sandriza.com/phototheque/2026/r0.webp'), serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/phototheque/2026/t.webp' } }, T('config_list_upsert', { ok: true }), { fichier: 'tnb-proxy.php', json: { ok: true } }], observer: ['elg_photo_lib'], avant: AVANT_FICHES }),
  S('photos:fond', 'une image donnée', ['pf3', '__custom', TISSU], { base: FOND(3), serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/phototheque/2026/u.webp' } }, T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib'], avant: AVANT_FICHES }),
  S('photos:fond', 'image donnée absente', ['pf4', '__custom', 'https://x/y.jpg'], { base: FOND(4) }),
  S('photos:fond', 'scène inconnue = la détourée', ['pf5', 'lune'], { base: FOND(5), serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/phototheque/2026/v.webp' } }, T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib'], avant: AVANT_FICHES }),
  S('photos:fond', 'dépôt raté : gardée en donnée, dit', ['pf6', 'jardin'], { base: FOND(6), serveur: [{ fichier: 'r2-upload.php', json: { ok: false, error: 'quota' } }, T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib'], effets: true, avant: AVANT_FICHES }),
  S('photos:fond', 'pas détourée', ['ph1', 'studio']),
  S('photos:fond', 'consultation seule', ['pf7', 'studio'], { base: FOND(7), droits: ['photos'] }),
  // Enregistrer sur le poste
  S('photos:enregistrer', 'adresse relue puis enregistrée', ['ph3'], { serveur: [{ fichier: 'r2-upload.php', json: { ok: true, dataUrl: TISSU } }], effets: true }),
  S('photos:enregistrer', 'donnée enregistrée', ['ph2'], { effets: true }),
  S('photos:enregistrer', 'code d’export refusé', ['ph2'], { effets: true, exportRefus: true }),
  S('photos:enregistrer', 'introuvable', ['ph9'], { effets: true }),
];
