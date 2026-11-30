'use strict';
/* Scénarios de parité — domaine Photos (étape 3, réécrit). */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca' };
const { tissu: TISSU, bleu: BLEU, ajoure: AJOURE, caramel: CARAMEL, kaki: KAKI, decale: DECALE } = require('./images-banc.json');   // CARAMEL/KAKI : le même vêtement, deux teintes   // AJOURE : un vêtement sur fond TRANSPARENT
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
const U = (n) => 'https://photos.sandriza.com/phototheque/2026/' + n + '.webp';
// Toutes : une en cours, une prévue au Studio, une traitée, une citée par une fiche.
const BASET = Object.assign({}, BASEP, { elg_photo_lib: LIBP.map((x) => Object.assign({}, x)).concat([
  { id: 'pt1', code: 'PH-000301', src: U('t1'), status: 'isolation…', lotId: 'l1', lotNom: 'Lot 1', lotSource: 'usb', lotTs: 5 },
  { id: 'pt2', code: 'PH-000302', src: U('t2'), produitPrevu: 'p3', faits: ['detourage'], ts: 9 }]) });
// Pivoter : pv1 en donnée avec ses variantes ; pv2 à une adresse, avec un précédent (« Annuler ») qui cite un fichier.
const BASEPV2 = { elg_photo_lib: LIB.concat([
  { id: 'pv1', code: 'PH-000401', src: U('pv1'), transparent: U('pv1-t'), result: U('pv1-r'), bgKey: 'studio' },
  { id: 'pv2', code: 'PH-000402', src: U('pv2'), result: U('pv2-r'), precedent: { etat: { src: U('pv2-ancien') } } }]) };
// Annuler : pa1 a un précédent (fond posé → détourée seule) ; pa2 un précédent EN DONNÉE (pas rangeable) ; pa3 un état
// courant en donnée (le rétablissement ne se promet pas) ; pa4 aucun précédent.
const BASEA = { elg_photo_lib: LIB.concat([
  { id: 'pa1', code: 'PH-000601', name: 'Veste', src: U('pa1'), transparent: U('pa1-t'), result: U('pa1-r'), bgKey: 'studio', faits: ['detourage', 'fond'], rev: 3,
    precedent: { etat: { src: U('pa1'), transparent: U('pa1-t'), result: '', bgKey: '', faits: ['detourage'], sizeBytes: 999 }, quoi: 'fond', ts: 7 } },
  { id: 'pa2', code: 'PH-000602', src: U('pa2'), precedent: { etat: { src: TISSU }, quoi: 'pivot' } },
  { id: 'pa3', code: 'PH-000603', src: U('pa3'), result: TISSU, precedent: { etat: { src: U('pa3-ancien'), result: U('pa3-r0') }, quoi: 'detourage' } },
  { id: 'pa4', code: 'PH-000604', src: U('pa4') }]) };
// Le lot : des COPIES (pb*) — photos.js se souvient de la dernière image rangée de chaque photo (filiation de la cabine).
const BASEAL = { elg_photo_lib: BASEA.elg_photo_lib.map((x) => (/^pa/.test(x.id) ? Object.assign({}, x, { id: x.id.replace('pa', 'pb'), code: x.code.replace('PH-0006', 'PH-0008') }) : x)) };
// Appliquer : des fiches aux images variées, et des photos liées à elles.
const BASEAP = { elg_photo_lib: LIB.concat([
  { id: 'pp1', code: 'PH-000701', src: U('pp1'), result: U('pp1-r'), linkedId: 'q1', produitUrl: 'https://photos.sandriza.com/products/2026/q1-a.webp', rev: 2, produitRev: 1 },
  { id: 'pp2', code: 'PH-000702', src: U('pp2'), result: U('pp2-r'), linkedId: 'q2' },
  { id: 'pp3', code: 'PH-000703', src: U('pp3'), result: U('pp3-r'), linkedId: 'q3' },
  { id: 'pp4', code: 'PH-000704', src: U('pp4'), linkedId: 'q4' },
  { id: 'pp5', code: 'PH-000705', src: U('pp5') },
  { id: 'pp6', code: 'PH-000706', src: U('pp6'), linkedId: 'q9' },
  { id: 'pp7', code: 'PH-000707', src: U('pp7'), result: U('pp7-r'), linkedId: 'q5', produitUrl: 'https://photos.sandriza.com/products/2026/q5-retiree.webp' }]),
  elg_products: [
    { id: 'q1', name: 'Manteau', sku: 'MAN-000001', image: 'https://photos.sandriza.com/products/2026/q1-0.webp',
      additionalImages: { 0: 'https://photos.sandriza.com/products/2026/q1-a.webp', 1: 'https://photos.sandriza.com/products/2026/q1-b.webp' },
      colorVariants: { noir: ['https://photos.sandriza.com/products/2026/q1-a.webp'] } },
    { id: 'q2', name: 'Jupe', sku: 'JUP-000002', image: 'https://photos.sandriza.com/products/2026/q2-0.webp' },
    { id: 'q3', name: 'Haut', sku: 'HAU-000003', image: 'https://photos.sandriza.com/products/2026/q3-0.webp', additionalImages: ['https://photos.sandriza.com/products/2026/q3-1.webp'] },
    { id: 'q4', name: 'Sac', sku: 'ACC-000004' },
    { id: 'q5', name: 'Robe', sku: 'ROB-000005', image: 'https://photos.sandriza.com/products/2026/q5-0.webp' }] };
// Aperçu : pq1 avec une photo d'intérieur ; pq2 sans.
const BASEQ = { elg_photo_lib: LIB.concat([
  { id: 'pq1', code: 'PH-000901', name: 'Chemise', src: U('pq1'), interieur: U('pq1-int'), empreinte: 'emp-q1' },
  { id: 'pq2', code: 'PH-000902', src: U('pq2'), result: U('pq2-r') }]) };
// Traiter : chaque scénario a SA photo (photos.js se souvient de la dernière image rangée de chaque photo).
const TR = (n, extra) => ({ elg_photo_lib: LIB.concat([Object.assign({ id: 'tr' + n, code: 'PH-0011' + String(n).padStart(2, '0'), name: 'Pièce ' + n, src: U('tr' + n), empreinte: 'emp-tr' + n }, extra || {})]) });
const FAL = (modele, json, status) => ({ fichier: 'fal-proxy.php', si: { modele }, json, status });
const R2F = (img) => ({ fichier: 'r2-upload.php', action: 'fetch', json: { ok: true, dataUrl: img } });
const R2D = (n) => ({ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/phototheque/2026/tr-' + n + '.webp' } });
const TNB = { fichier: 'tnb-proxy.php', json: { ok: true } };
const OKTR = [T('config_list_upsert', { ok: true }), TNB];
// Fond du catalogue : des fiches aux images grises (à retirer), déjà ajourées (laissées), illisibles (échec).
const PR = (n) => 'https://photos.sandriza.com/products/2026/fc-' + n + '.webp';
const BASEFC = { elg_photo_lib: LIB.concat([{ id: 'pfc', code: 'PH-001201', src: U('pfc'), produitUrl: PR('a1'), linkedId: 'f1' }]),
  elg_products: [
    { id: 'f1', name: 'Robe grise', sku: 'ROB-000101', image: PR('a1'), additionalImages: [PR('a2'), PR('aj')] },
    { id: 'f2', name: 'Jupe', sku: 'JUP-000102', image: PR('b1') },
    { id: 'f3', name: 'Supprimée', sku: 'X', image: PR('c1'), deleted: true },
    { id: 'f4', name: 'Illisible', sku: 'Y', image: PR('mal') }] };
const R2U = (u, img) => ({ fichier: 'r2-upload.php', action: 'fetch', si: { url: u }, json: { ok: true, dataUrl: img } });
const FETCH_FC = [R2U(PR('a1'), TISSU), R2U(PR('a2'), CARAMEL), R2U(PR('aj'), AJOURE), R2U(PR('b1'), KAKI), R2U(PR('mal'), 'data:image/png;base64,AAAA')];
// Rattraper : des photos LIBRES dont une est la même image qu'une fiche.
// (toute la LIB : ph2/ph4, des données, sinon restent dans la mémoire du site — elles n'ont pas d'adresse, donc pas examinées)
const BASERT = { elg_photo_lib: LIB.concat([
  { id: 'rt1', code: 'PH-001301', src: U('rt1') }, { id: 'rt2', code: 'PH-001302', src: U('rt2') },
  { id: 'rt3', code: 'PH-001303', src: U('rt3'), genre: 'rendu360' }, { id: 'rt4', code: 'PH-001304', src: U('rt4') }]),
  elg_products: [{ id: 'g1', name: 'Pull', sku: 'HAU-000201', image: PR('g1'), additionalImages: { 0: PR('g1b') } }] };
const FETCH_RT = [R2U(PR('g1'), CARAMEL), R2U(PR('g1b'), BLEU), R2U(U('rt1'), CARAMEL), R2U(U('rt2'), TISSU), R2U(U('rt3'), CARAMEL), R2U(U('rt4'), DECALE),
  R2U('https://photos.sandriza.com/phototheque/2026/a.webp', KAKI)];
// Import et lots : les lecteurs USB simulés (chemins → données).
const USB = { lecteurs: [{ drive: 'E:', photos: [{ path: 'E:/DCIM/a.jpg', name: 'a.jpg', size: 1200, mtime: 5 }, { path: 'E:/DCIM/b.jpg', name: 'b.jpg', size: 900, mtime: 6 },
  { path: 'E:/DCIM/mal.jpg', name: 'mal.jpg', size: 10, mtime: 7 }] }, { drive: 'F:', photos: [{ path: 'F:/c.png', name: 'c.png' }] }],
  fichiers: { 'E:/DCIM/a.jpg': CARAMEL, 'E:/DCIM/b.jpg': KAKI, 'F:/c.png': CARAMEL },
  vignettes: { 'E:/DCIM/a.jpg': { image: BLEU, orientation: 6 }, 'E:/DCIM/b.jpg': TISSU } };
const EMP_CARAMEL = require('crypto').createHash('sha256').update(Buffer.from(CARAMEL.split(',')[1], 'base64')).digest('hex');
const R2I = (n) => ({ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/phototheque/2026/imp-' + n + '.webp' } });
// Lots : des photos de deux lots et d'avant le suivi.
const BASEL = { elg_photo_lib: LIB.concat([
  { id: 'lt1', code: 'PH-001401', src: U('lt1'), lotId: 'lot_a', lotNom: 'Clé du 3', lotSource: 'usb', lotTs: 30, sizeBytes: 500, faits: ['detourage'] },
  { id: 'lt2', code: 'PH-001402', src: U('lt2'), lotId: 'lot_a', lotNom: 'Clé du 3', lotSource: 'usb', lotTs: 31, sizeBytes: 700, linkedId: 'p1' },
  { id: 'lt3', code: 'PH-001403', src: U('lt3'), lotId: 'lot_b', lotNom: 'Studio', lotSource: 'studio', lotTs: 50, transparent: U('lt3-t') },
  { id: 'lt4', code: 'PH-001404', src: U('lt4'), lotId: 'lot_b', lotNom: 'Studio', lotSource: 'studio', lotTs: 45, fantome: U('lt4-f'), transparent: U('lt4-t'), result: U('lt4-f'), faits: ['detourage', 'fantome'] }]),
  elg_products: [{ id: 'p1', name: 'Robe Alizé', sku: 'ROB-000001', image: 'https://x/y.webp' }] };
// Ranger : une portée (humain), une sans mannequin (fantome), une rien à replier.
const BASER = { elg_photo_lib: LIB.concat([
  { id: 'pr1', code: 'PH-000501', src: U('pr1'), transparent: U('pr1-t'), fantome: U('pr1-f'), humain: U('pr1-h'), bgKey: 'studio' },
  { id: 'pr2', code: 'PH-000502', src: U('pr2'), transparent: U('pr2-t'), fantome: U('pr2-f'), precedent: { etat: { src: U('pr2-t') } } },
  { id: 'pr3', code: 'PH-000503', src: U('pr3'), transparent: U('pr3-t') },
  { id: 'pr4', code: 'PH-000504', src: U('pr4'), transparent: U('pr4-t'), fantome: U('pr4-f'), humain: TISSU }]) };
// Une photo détourée PROPRE à un scénario de fond (pfN) ; `resultat` : l'image rangée qu'elle porte déjà (filiation).
// ⚠ SA SOURCE EST UNE ADRESSE : photos.js garde en mémoire, d'un scénario à l'autre, les photos dont la source est encore
// une donnée (« en cours de dépôt ») — de vraies photos rangées n'en sont pas.
const FOND = (n, resultat) => ({ elg_photo_lib: LIB.concat([Object.assign({}, LIB[1], { id: 'pf' + n, code: 'PH-00020' + n,
  src: 'https://photos.sandriza.com/phototheque/2026/pf' + n + '.webp' }, resultat ? { result: resultat } : {})]) });
// ph2 PRÉVUE pour p2 (étiquette du Studio) : une génération sur p2 la retient aussi.
// (p3 : une fiche qu'aucune autre photo du lot ne cite — sa demande de verrou ne vient QUE de l'étiquette.)
const BASEPV = Object.assign({}, BASEP, { elg_photo_lib: LIBP.map((x) => (x.id === 'ph2' ? Object.assign({}, x, { produitPrevu: 'p3', produitPrevuNom: 'Haut' }) : x)) });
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
// Chacun la sienne (croissante) : deux scénarios à la MÊME heure se passeraient l'index (périmé seulement après 1,5 s).
let _htard = 8500000000000000;
const HT = () => (_htard += 1e7);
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
  S('photos:supprimerLot', 'lot mêlé', [['ph1', 'ph2', 'ph4', 'ph9', 'ph2', 'ph5', 'ph5', 'ph3']],
    { base: BASEPV, avant: AVANT_FICHES, serveur: [T('gen_verrou_liste', { ok: true, verrous: { p2: 1, p3: 1 } }),
      T('config_list_remove', { ok: true, retirees: ['ph3'], absentes: ['ph5'], refusees: {} }), R2OK], observer: ['elg_photo_lib'], attente: 600 }),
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
    { base: BASEP, avant: AVANT_FICHES, horloge: HT(), serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/n.webp', dataUrl: TISSU } },
      T('upsert', { ok: true }), T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib', 'elg_products'], effets: true }),
  S('photos:attacher', 'ajoutée à la galerie (donnée déposée)', ['ph2', 'p1'],
    { base: BASEP, avant: AVANT_FICHES, horloge: HT(), serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/m.webp', dataUrl: TISSU } },
      T('upsert', { ok: true }), T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib', 'elg_products'], effets: true }),
  S('photos:attacher', 'conflit puis réussite (une image ajoutée ailleurs)', ['ph3', 'p1'],
    { base: BASEP, avant: AVANT_FICHES, horloge: HT(), serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/c.webp', dataUrl: TISSU } },
      { fichier: 'turso-proxy.php', op: 'upsert', max: 1, json: { error: 'conflict', fields: ['additionalImages'], current: { additionalImages: ['https://photos.sandriza.com/phototheque/2026/a.webp', 'https://x/autre.webp'] } }, status: 409 },
      T('upsert', { ok: true }), T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib', 'elg_products'], effets: true }),
  S('photos:attacher', 'fiche absente au serveur', ['ph3', 'p2'],
    { base: BASEP, avant: AVANT_FICHES, horloge: HT(), serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/c.webp', dataUrl: TISSU } },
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
  S('photos:fond', 'image donnée illisible : repli gris', ['pf8', '__custom', 'data:image/png;base64,AAAA'], { base: { elg_photo_lib: FOND(8).elg_photo_lib.map((x) => (x.id === 'pf8' ? Object.assign({}, x, { transparent: AJOURE }) : x)) }, serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/phototheque/2026/w.webp' } }, T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib'], avant: AVANT_FICHES }),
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
  // Toutes, espace
  S('photos:toutes', 'toutes, attachées et en cours', [], { base: BASET, avant: AVANT_FICHES }),
  S('photos:toutes', 'consultation seule', [], { droits: ['photos'] }),
  S('photos:espace', 'l’espace occupé', [], { droits: ['photos', 'photos:view'], serveur: [{ fichier: 'adm-espace.php', json: { ok: true, total: 123456, parDossier: { phototheque: 100000 } } }] }),
  S('photos:espace', 'refusé', [], { droits: ['photos', 'photos:view'], serveur: [{ fichier: 'adm-espace.php', json: { ok: false, error: 'quota' } }] }),
  S('photos:espace', 'serveur en panne', [], { droits: ['photos', 'photos:view'], serveur: [{ fichier: 'adm-espace.php', brut: '<html>502</html>', status: 502 }] }),
  S('photos:espace', 'sans le droit de voir', [], { droits: ['photos'] }),
  // Pivoter : pv1 (donnée, détourée et résultat qui partent), pv2 (adresse relue).
  S('photos:pivoter', 'un quart de tour d’une adresse, les variantes partent', ['pv1', 90], { base: BASEPV2, avant: AVANT_FICHES,
    serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/phototheque/2026/pv1-p.webp', dataUrl: TISSU } }, T('config_list_upsert', { ok: true }), { fichier: 'tnb-proxy.php', json: { ok: true } }], observer: ['elg_photo_lib'], attente: 600 }),
  S('photos:pivoter', 'un demi-tour, le précédent épargné', ['pv2', '180'], { base: BASEPV2, avant: AVANT_FICHES,
    serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/phototheque/2026/pv2-p.webp', dataUrl: TISSU } }, T('config_list_upsert', { ok: true }), { fichier: 'tnb-proxy.php', json: { ok: true } }],
    observer: ['elg_photo_lib'], attente: 600 }),
  S('photos:pivoter', 'introuvable', ['pv9', 90]),
  // Ranger : pr1 portée, pr2 sans mannequin, pr3 rien à replier.
  S('photos:ranger', 'trois repliées (une au résultat en mémoire : rien d’effacé pour elle)', [], { base: BASER, avant: AVANT_FICHES, serveur: [T('config_list_upsert', { ok: true }), R2OK, { fichier: 'tnb-proxy.php', json: { ok: true } }], observer: ['elg_photo_lib'], attente: 600 }),
  S('photos:ranger', 'consultation seule', [], { droits: ['photos'] }),
  // Annuler
  S('photos:annuler', 'le fond défait, « Rétablir » proposé', ['pa1'], { base: BASEA, avant: AVANT_FICHES, horloge: HT(),
    serveur: [T('config_list_upsert', { ok: true }), R2OK, { fichier: 'tnb-proxy.php', json: { ok: true } }], observer: ['elg_photo_lib'], attente: 600 }),
  S('photos:annuler', 'précédent qui n’est qu’en mémoire', ['pa2'], { base: BASEA, avant: AVANT_FICHES }),
  S('photos:annuler', 'état courant en mémoire : pas de « Rétablir »', ['pa3'], { base: BASEA, avant: AVANT_FICHES, horloge: HT(),
    serveur: [T('config_list_upsert', { ok: true }), R2OK], observer: ['elg_photo_lib'], attente: 600 }),
  S('photos:annuler', 'aucun précédent', ['pa4'], { base: BASEA, avant: AVANT_FICHES }),
  S('photos:annuler', 'consultation seule', ['pa1'], { base: BASEA, droits: ['photos'] }),
  S('photos:annulerLot', 'mêlé', [['pb1', 'pb4', 'pb2', 'zz', 'pb3']], { base: BASEAL, avant: AVANT_FICHES, horloge: HT(),
    serveur: [{ fichier: 'turso-proxy.php', op: 'config_list_upsert', json: { ok: true } }, T('config_list_upsert', { ok: true }), R2OK, { fichier: 'tnb-proxy.php', json: { ok: true } }],
    observer: ['elg_photo_lib'], attente: 600 }),
  S('photos:annulerLot', 'pas une liste', ['pa1'], { base: BASEA }),
  // Appliquer
  S('photos:appliquer', 'remplace l’adresse posée (galerie objet + couleur)', ['pp1'], { base: BASEAP, avant: AVANT_FICHES, horloge: HT(),
    serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/q1-neuve.webp', dataUrl: TISSU } }, T('upsert', { ok: true }), T('config_list_upsert', { ok: true }), { fichier: 'tnb-proxy.php', json: { ok: true } }],
    observer: ['elg_photo_lib', 'elg_products'], attente: 600 }),
  S('photos:appliquer', 'l’unique image de la fiche', ['pp2'], { base: BASEAP, avant: AVANT_FICHES, horloge: HT(),
    serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/q2-neuve.webp', dataUrl: TISSU } }, T('upsert', { ok: true }), T('config_list_upsert', { ok: true })],
    observer: ['elg_photo_lib', 'elg_products'], attente: 600 }),
  S('photos:appliquer', 'plusieurs images sans lien sûr : refus', ['pp3'], { base: BASEAP, avant: AVANT_FICHES }),
  S('photos:appliquer', 'fiche sans image : la principale', ['pp4'], { base: BASEAP, avant: AVANT_FICHES, horloge: HT(),
    serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/q4-neuve.webp', dataUrl: TISSU } }, T('upsert', { ok: true }), T('config_list_upsert', { ok: true })],
    observer: ['elg_photo_lib', 'elg_products'], attente: 600 }),
  S('photos:appliquer', 'conflit : l’ancienne a disparu de la fiche', ['pp2'], { base: BASEAP, avant: AVANT_FICHES,
    serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/q2-neuve.webp', dataUrl: TISSU } },
      { fichier: 'turso-proxy.php', op: 'upsert', json: { error: 'conflict', fields: ['image'], current: { image: 'https://x/autre.webp' } }, status: 409 }],
    observer: ['elg_photo_lib', 'elg_products'] }),
  S('photos:appliquer', 'dépôt raté', ['pp2'], { base: BASEAP, avant: AVANT_FICHES, serveur: [{ fichier: 'r2-upload.php', action: 'fetch', json: { ok: true, dataUrl: TISSU } }, { fichier: 'r2-upload.php', json: { ok: false, error: 'quota' } }] }),
  S('photos:appliquer', 'non liée', ['pp5'], { base: BASEAP }),
  S('photos:appliquer', 'fiche disparue', ['pp6'], { base: BASEAP }),
  S('photos:appliquer', 'sans droit sur la vitrine', ['pp2'], { base: BASEAP, droits: ['photos', 'photos:edit'] }),
  S('photos:appliquerLot', 'mêlé', [['pp2', 'pp3', 'pp5', 'pp6', 'zz']], { base: BASEAP, avant: AVANT_FICHES, horloge: HT(),
    serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/q2-neuve.webp', dataUrl: TISSU } }, T('upsert', { ok: true }), T('config_list_upsert', { ok: true })],
    observer: ['elg_photo_lib', 'elg_products'], attente: 600 }),
  S('photos:appliquer', 'l’adresse posée retirée à la main : l’unique image', ['pp7'], { base: BASEAP, avant: AVANT_FICHES, horloge: HT(),
    serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/q5-neuve.webp', dataUrl: TISSU } }, T('upsert', { ok: true }), T('config_list_upsert', { ok: true })],
    observer: ['elg_photo_lib', 'elg_products'], attente: 600 }),
  // Aperçu (relais SIMULÉ : aucun appel payant)
  S('photos:apercu', 'sans mannequin, avec la photo d’intérieur', ['pq1', 'fantome'], { base: BASEQ, serveur: [{ fichier: 'r2-upload.php', action: 'fetch', json: { ok: true, dataUrl: TISSU } },
    { fichier: 'photoroom-proxy.php', json: { ok: true, image: BLEU } }] }),
  S('photos:apercu', 'porté, avec ses options', ['pq2', 'humain', { pose: 'face', teint: 'clair' }], { base: BASEQ, serveur: [{ fichier: 'r2-upload.php', action: 'fetch', json: { ok: true, dataUrl: TISSU } },
    { fichier: 'photoroom-proxy.php', json: { ok: true, image: BLEU, ignores: 'pose', essai: true } }] }),
  S('photos:apercu', 'The New Black en cours puis prête', ['pq2', 'humain'], { base: BASEQ, serveur: [{ fichier: 'r2-upload.php', action: 'fetch', json: { ok: true, dataUrl: TISSU } },
    { fichier: 'photoroom-proxy.php', json: { ok: false, motif: 'tnb_en_cours', id: 'g42' } }, { fichier: 'tnb-proxy.php', json: { ok: true, image: BLEU, largeur: 800, hauteur: 1000 } }] }),
  S('photos:apercu', 'The New Black échoue', ['pq2', 'humain'], { base: BASEQ, serveur: [{ fichier: 'r2-upload.php', action: 'fetch', json: { ok: true, dataUrl: TISSU } },
    { fichier: 'photoroom-proxy.php', json: { ok: false, motif: 'tnb_en_cours', id: 'g43' } }, { fichier: 'tnb-proxy.php', json: { etat: 'failed' } }] }),
  S('photos:apercu', 'plafond atteint', ['pq2', 'fantome'], { base: BASEQ, serveur: [{ fichier: 'r2-upload.php', action: 'fetch', json: { ok: true, dataUrl: TISSU } },
    { fichier: 'photoroom-proxy.php', json: { ok: false, motif: 'plafond', error: 'Plafond du mois atteint', budget: { reste: 0 } } }] }),
  S('photos:apercu', 'relais non configuré', ['pq2', 'fantome'], { base: BASEQ, serveur: [{ fichier: 'r2-upload.php', action: 'fetch', json: { ok: true, dataUrl: TISSU } },
    { fichier: 'photoroom-proxy.php', json: { ok: false, motif: 'non_configure' } }] }),
  S('photos:apercu', 'relais illisible', ['pq2', 'fantome'], { base: BASEQ, serveur: [{ fichier: 'r2-upload.php', action: 'fetch', json: { ok: true, dataUrl: TISSU } },
    { fichier: 'photoroom-proxy.php', brut: '<html>502</html>', status: 502 }] }),
  S('photos:apercu', 'geste non applicable', ['pq2', 'detourage'], { base: BASEQ }),
  S('photos:apercu', 'introuvable', ['pq9', 'humain'], { base: BASEQ }),
  // Traiter (relais SIMULÉS)
  S('photos:traiter', 'détourage par le modèle, décor reposé', ['tr1', 'detourage'], { base: TR(1, { bgKey: 'studio' }), avant: AVANT_FICHES, horloge: HT(),
    serveur: [R2F(TISSU), FAL('fal-ai/birefnet', { ok: true, image: AJOURE }), R2D(1)].concat(OKTR), observer: ['elg_photo_lib'], attente: 600 }),
  S('photos:traiter', 'détourage : premier modèle en panne, le second répond', ['tr2', 'detourage'], { base: TR(2), avant: AVANT_FICHES, horloge: HT(),
    serveur: [R2F(TISSU), FAL('fal-ai/birefnet', { ok: false, error: 'surcharge' }, 503), FAL('fal-ai/imageutils/rembg', { ok: true, image: AJOURE }), R2D(2)].concat(OKTR), observer: ['elg_photo_lib'], attente: 600 }),
  S('photos:traiter', 'détourage : modèles en panne, repli local', ['tr3', 'detourage'], { base: TR(3), avant: AVANT_FICHES, horloge: HT(),
    serveur: [R2F(TISSU), FAL('fal-ai/birefnet', { ok: false, error: 'panne' }, 500), FAL('fal-ai/imageutils/rembg', { ok: true }), R2D(3)].concat(OKTR), observer: ['elg_photo_lib'], attente: 600 }),
  S('photos:traiter', 'détourage : plafond (rien de facturé, rien de rangé)', ['tr4', 'detourage'], { base: TR(4), avant: AVANT_FICHES, horloge: HT(),
    serveur: [R2F(TISSU), FAL('fal-ai/birefnet', { ok: false, motif: 'plafond', error: 'Plafond du mois', budget: { reste: 0 } }, 402)], observer: ['elg_photo_lib'] }),
  S('photos:traiter', 'sans mannequin, couleur reprise sur l’original', ['tr5', 'fantome', { preset: 'studio', finition: { decor: 'blanc' }, ambiance: 'douce' }],
    { base: TR(5, { interieur: U('tr5-int'), precedent: { etat: { src: U('tr5-0') }, quoi: 'pivot' } }), avant: AVANT_FICHES, horloge: HT(),
    serveur: [{ fichier: 'r2-upload.php', action: 'fetch', si: { url: U('tr5-int') }, json: { ok: true, dataUrl: TISSU } }, R2F(CARAMEL),
      { fichier: 'photoroom-proxy.php', json: { ok: true, image: KAKI } }, FAL('fal-ai/birefnet', { ok: true, image: CARAMEL }), R2D(5)].concat(OKTR), observer: ['elg_photo_lib'], attente: 600 }),
  S('photos:traiter', 'sans mannequin : clé absente', ['tr6', 'fantome'], { base: TR(6), avant: AVANT_FICHES, horloge: HT(),
    serveur: [R2F(TISSU), { fichier: 'photoroom-proxy.php', json: { ok: false, motif: 'non_configure' } }], observer: ['elg_photo_lib'] }),
  S('photos:traiter', 'porté, réglages sortis des options', ['tr7', 'humain', { preset: 'sophia', finition: { fond: 'rue' }, pose: 'face' }], { base: TR(7, { transparent: U('tr7-t'), result: U('tr7-t') }), avant: AVANT_FICHES, horloge: HT(),
    serveur: [R2F(TISSU), { fichier: 'photoroom-proxy.php', json: { ok: true, image: BLEU } }, R2D(7)].concat(OKTR), observer: ['elg_photo_lib'], attente: 600 }),
  S('photos:traiter', 'filigrane', ['tr8', 'filigrane', { logo: BLEU, position: 'hg', taille: 30, marge: 5, opacite: 0.5 }], { base: TR(8), avant: AVANT_FICHES, horloge: HT(),
    serveur: [R2F(CARAMEL), R2D(8)].concat(OKTR), observer: ['elg_photo_lib'], attente: 600 }),
  S('photos:traiter', 'filigrane sans logo', ['tr9', 'filigrane', {}], { base: TR(9), avant: AVANT_FICHES, horloge: HT(), serveur: [R2F(TISSU)], observer: ['elg_photo_lib'] }),
  S('photos:traiter', 'traitement inconnu', ['tr1', 'sepia'], { base: TR(1) }),
  S('photos:traiter', 'consultation seule', ['tr1', 'detourage'], { base: TR(1), droits: ['photos'] }),
  // Lot : 2 photos, une traitée, une introuvable ; et plus de 60 demandées.
  S('photos:lot', 'deux, une introuvable', [['tr10', 'zz'], 'detourage'], { base: TR(10), avant: AVANT_FICHES, horloge: HT(),
    serveur: [R2F(TISSU), FAL('fal-ai/birefnet', { ok: true, image: AJOURE }), R2D(10)].concat(OKTR), observer: ['elg_photo_lib'], attente: 600 }),
  S('photos:lot', 'la première au plafond, la seconde passe : le statut de la première écrit aussi', [['tr15', 'tr16'], 'detourage'],
    { base: { elg_photo_lib: TR(15).elg_photo_lib.concat(TR(16).elg_photo_lib.slice(-1)) }, avant: AVANT_FICHES, horloge: HT(),
    serveur: [R2F(TISSU), Object.assign(FAL('fal-ai/birefnet', { ok: false, motif: 'plafond', error: 'Plafond', budget: { reste: 0 } }, 402), { max: 1 }), FAL('fal-ai/birefnet', { ok: true, image: AJOURE }), R2D(16)].concat(OKTR),
    observer: ['elg_photo_lib'], attente: 600 }),
  S('photos:lot', '61 demandées : 60 traitées au plus', [Array.from({ length: 61 }, (_, k) => 'nx' + k), 'humain'], { base: TR(11), horloge: HT() }),
  S('photos:lot', 'aucune photo', [[], 'detourage']),
  S('photos:lot', 'traitement inconnu', [['tr1'], 'x']),
  // Isoler
  S('photos:isoler', 'déjà détourée : rien de repayé', ['tr12'], { base: TR(12, { transparent: U('tr12-t'), result: U('tr12-t'), bgKey: '__transp' }), avant: AVANT_FICHES }),
  S('photos:isoler', 'détourée par le modèle', ['tr13'], { base: TR(13), avant: AVANT_FICHES, horloge: HT(),
    serveur: [R2F(TISSU), FAL('fal-ai/birefnet', { ok: true, image: AJOURE }), R2D(13)].concat(OKTR), observer: ['elg_photo_lib'], attente: 600 }),
  S('photos:isoler', 'plafond', ['tr14'], { base: TR(14), avant: AVANT_FICHES, horloge: HT(),
    serveur: [R2F(TISSU), FAL('fal-ai/birefnet', { ok: false, motif: 'plafond', error: 'Plafond' }, 402)], observer: ['elg_photo_lib'] }),
  // Fond du catalogue : l'aperçu PUIS l'application (l'aperçu est gardé entre les deux, comme sur le site)
  S('photos:fondApercu', 'aperçu : à retirer, déjà ajourée, illisible, supprimée ignorée', [], { base: BASEFC, serveur: FETCH_FC }),
  S('photos:fondAppliquer', 'les cochées, l’originale gardée', [[0, 2, 1, 99]], { base: BASEFC, horloge: HT(), effets: true,
    serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/fc-neuve.webp' } }, TNB, T('upsert', { ok: true }), T('config_list_upsert', { ok: true })],
    observer: ['elg_photo_lib', 'elg_products'], attente: 600 }),
  S('photos:fondApercu', 'aperçu pour le cas « déplacée »', [], { base: BASEFC, serveur: FETCH_FC }),
  S('photos:fondAppliquer', 'une image n’est plus à sa place', [[0, 3]], { base: Object.assign({}, BASEFC, { elg_products: BASEFC.elg_products.map((p) => (p.id === 'f1' ? Object.assign({}, p, { image: PR('autre') }) : p)) }),
    horloge: HT(), effets: true, serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/fc-neuve2.webp' } }, TNB, T('upsert', { ok: true }), T('config_list_upsert', { ok: true })],
    observer: ['elg_products'], attente: 600 }),
  S('photos:fondAppliquer', 'rien de coché', [[]], { base: BASEFC }),
  S('photos:fondApercu', 'sans droit sur la vitrine', [], { base: BASEFC, droits: ['photos', 'photos:edit'] }),
  // Rattraper (une fois par jour)
  S('photos:rattraper', 'une photo libre reconnue et attachée', [], { base: BASERT, avant: AVANT_FICHES, horloge: HT(), serveur: FETCH_RT.concat([T('config_list_upsert', { ok: true })]), observer: ['elg_photo_lib', 'sz_photos_rattrapage'] }),
  S('photos:rattraper', 'déjà fait aujourd’hui', [], { base: Object.assign({}, BASERT, { sz_photos_rattrapage: '2299-12-31' }), horloge: Date.UTC(2299, 11, 31, 12) }),
  S('photos:rattraper', 'aucune photo libre', [], { base: { elg_photo_lib: [], elg_products: BASERT.elg_products }, horloge: HT(), observer: ['sz_photos_rattrapage'] }),
  // Lots
  S('lot:sources', 'les lecteurs et leurs photos', [], { usb: USB }),
  S('lot:sources', 'lecteurs en panne', [], { usb: { panne: true } }),
  S('lot:liste', 'trois lots, les plus récents d’abord', [], { base: BASEL, avant: AVANT_FICHES }),
  S('lot:vignette', 'vignette orientée', ['E:/DCIM/a.jpg'], { usb: USB }),
  S('lot:vignette', 'vignette simple', ['E:/DCIM/b.jpg'], { usb: USB }),
  S('lot:vignette', 'illisible', ['E:/DCIM/mal.jpg'], { usb: USB }),
  S('lot:traiter', 'chaîne sans mannequin : le détourage déjà fait sauté', ['lt1', 'fantome'], { base: BASEL, avant: AVANT_FICHES, horloge: HT(),
    serveur: [R2F(TISSU), { fichier: 'photoroom-proxy.php', json: { ok: true, image: KAKI } }, FAL('fal-ai/birefnet', { ok: true, image: KAKI }), R2D('lt1')].concat(OKTR), observer: ['elg_photo_lib'], attente: 600 }),
  S('lot:traiter', 'chaîne arrêtée au plafond', ['lt3', 'humain'], { base: BASEL, avant: AVANT_FICHES, horloge: HT(),
    serveur: [R2F(TISSU), { fichier: 'photoroom-proxy.php', json: { ok: false, motif: 'plafond', error: 'Plafond' } }], observer: ['elg_photo_lib'] }),
  S('lot:traiter', 'tout déjà fait', ['lt4', 'fantome'], { base: BASEL, avant: AVANT_FICHES }),
  S('lot:traiter', 'but inconnu', ['lt1', 'x'], { base: BASEL }),
  S('lot:jeter', 'le lot retiré, l’attachée gardée', ['lot_a'], { base: BASEL, avant: AVANT_FICHES, serveur: [T('config_list_remove', { ok: true }), R2OK], observer: ['elg_photo_lib'], attente: 600 }),
  S('lot:jeter', 'lot vide', ['lot_z'], { base: BASEL }),
  // Ouvrir un lot, importer, clore — LE LOT COURANT voyage d'une opération à l'autre (dans cet ordre).
  S('lot:ouvrir', 'un lot ouvert', ['  Clé du 30 novembre  ', 'usb'], { horloge: 4102444800000 }),
  S('lot:importer', 'importée dans le lot ouvert', ['E:/DCIM/a.jpg', 'a.jpg'], { usb: USB, horloge: 4102444800000, serveur: [R2I('a'), T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib'], avant: AVANT_FICHES }),
  S('lot:importer', 'doublon au contenu', ['F:/c.png', 'c.png'], { base: { elg_photo_lib: LIB.concat([{ id: 'dbl', code: 'PH-001501', src: U('dbl'), empreinte: EMP_CARAMEL }]) }, usb: USB, avant: AVANT_FICHES }),
  S('lot:importer', 'illisible', ['E:/DCIM/mal.jpg', 'mal.jpg'], { usb: USB }),
  S('lot:clore', 'le lot fermé', []),
  S('photos:importer', 'pas une image', ['x', 'https://x/y.jpg']),
  S('photos:usb', 'deux importées, un doublon, une illisible', [], { usb: USB, horloge: HT(),   /* son heure : sinon ses photos reprendraient les identifiants (heure + rang) d'un scénario précédent */
    serveur: [R2I('u'), T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib'], avant: AVANT_FICHES }),
  S('photos:usb', 'aucun lecteur', [], { usb: { lecteurs: [] } }),
  // ⚠ EN DERNIER : un dépôt raté laisse la photo EN DONNÉE, et photos.js la garde en mémoire pour tous les scénarios suivants.
  S('photos:pivoter', 'dépôt raté : rien n’est effacé', ['pv2', 270], { base: BASEPV2, avant: AVANT_FICHES,
    serveur: [{ fichier: 'r2-upload.php', action: 'fetch', json: { ok: true, dataUrl: TISSU } }, { fichier: 'r2-upload.php', json: { ok: false, error: 'quota' } }, T('config_list_upsert', { ok: true })],
    observer: ['elg_photo_lib'], effets: true, attente: 600 }),
  // (pv2 dans sa base : sa version rangée remplace la copie EN DONNÉE que le pivot raté a laissée dans la mémoire du site)
  S('photos:annuler', 'état courant tout en mémoire : pas de « Rétablir »', ['pz1'], { base: { elg_photo_lib: LIB.concat(BASEPV2.elg_photo_lib.filter((x) => x.id === 'pv2'), [
    { id: 'pz1', code: 'PH-000991', src: TISSU, result: TISSU, precedent: { etat: { src: U('pz1-ancien'), result: U('pz1-r0') }, quoi: 'fond' } }]) },
    avant: AVANT_FICHES, horloge: HT(), serveur: [T('config_list_upsert', { ok: true }), R2OK], observer: ['elg_photo_lib'], attente: 600 }),
  // (dernier de tous : son dépôt raté laisse la photo importée EN DONNÉE dans la mémoire du site)
  S('photos:importer', 'hors lot, dépôt raté : gardée en mémoire (dit)', ['studio.png', KAKI, 4321], { base: { elg_photo_lib: LIB.concat(BASEPV2.elg_photo_lib.filter((x) => x.id === 'pv2'), [{ id: 'pz1', code: 'PH-000991', src: U('pz1-ancien') }]) }, horloge: 4102444800000,
    serveur: [{ fichier: 'r2-upload.php', json: { ok: false, error: 'quota' } }, T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib'], effets: true, avant: AVANT_FICHES }),
];
