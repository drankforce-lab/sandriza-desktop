'use strict';
/* Scénarios de parité — domaine Studio (étape 3, réécrit). L'ordre compte : le contexte du Studio et l'écoute des fiches
   durent d'une opération à l'autre (pont.js _stuCtx, _stuEcoute ; ctx.etat.studio côté moteur). */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca' };
const { tissu: TISSU, bleu: BLEU, caramel: CARAMEL, kaki: KAKI, ajoure: AJOURE, decale: DECALE } = require('./images-banc.json');
const U = (n) => 'https://photos.sandriza.com/phototheque/2026/' + n + '.webp';
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const PR = (json, status, extra) => Object.assign({ fichier: 'photoroom-proxy.php', json, status }, extra || {});
const EMP_TISSU = require('crypto').createHash('sha256').update(Buffer.from(TISSU.slice(TISSU.indexOf(',') + 1), 'base64')).digest('hex');
const TNBR = (action, json, status) => ({ fichier: 'tnb-proxy.php', action, json, status });
const FAL = (modele, json, status) => ({ fichier: 'fal-proxy.php', si: { modele }, json, status });
const R2D = (n) => ({ fichier: 'r2-upload.php', json: { ok: true, url: U('st-' + n) } });
const R2F = (url, img) => ({ fichier: 'r2-upload.php', action: 'fetch', si: { url }, json: img ? { ok: true, dataUrl: img } : { ok: false, error: 'objet introuvable' } });

const PRODUITS = [
  { id: 'p1', name: 'Robe Alizé', sku: 'ROB-000001', image: U('p1-devant'), photoDos: U('p1-dos'), sizes: ['M'], colors: ['Bleu nuit'], stock: { 'M-Bleu nuit': 2 } },
  { id: 'p2', name: 'Chandail robe-pull', sku: 'HAU-000002', image: 'data:image/png;base64,QQ==', additionalImages: { derriere: U('p2-dos') } },
  { id: 'p3', name: 'Jupe', sku: 'JUP-000003', additionalImages: [U('p3-a')] },
  { id: 'p4', name: 'Robe brouillon', sku: 'ROB-000004', _preview: true },
  { id: 'p5', name: 'Robe Céleste', sku: 'ROB-000005' },
];
const LIB = [
  { id: 'sa1', code: 'PH-002001', name: 'Robe devant', src: U('sa1'), result: U('sa1-r'), bgKey: 'studio', faits: ['detourage', 'fond'], linkedId: 'p1', rev: 2, produitRev: 1,
    precedent: { etat: { src: U('sa1') }, quoi: 'fond', ts: 5 } },
  { id: 'sa2', code: 'PH-002002', name: 'Tissu', src: U('sa2'), transparent: BLEU, faits: ['detourage'], lotId: 'l7', lotNom: 'Lot sept' },
  { id: 'sa3', code: 'PH-002003', name: 'Dos jupe', src: U('p3-a'), lotId: 'l7', lotNom: 'Lot sept' },
  { id: 'sa4', code: 'PH-002004', src: U('sa4'), humain: U('sa4-h'), faits: ['detourage', 'fantome', 'humain'], bgKey: 'marbre', lotId: 'l8' },
  { id: 'sa5', code: 'PH-002005', name: 'Prévue', src: U('sa5'), produitPrevu: 'p5', produitPrevuNom: 'Robe Céleste', role: 'dos' },
  { id: 'sa6', code: 'PH-002006', name: 'Prévue sans adresse', src: U('sa6'), transparent: TISSU, result: BLEU, produitPrevu: 'p5' },
  { id: 'sa7', code: 'PH-002007', name: 'Prévue déjà employée', src: U('p1-devant'), produitPrevu: 'p1', role: 'devant' },
];
const BASE = { elg_photo_lib: LIB, elg_products: PRODUITS };
// Beaucoup de photos : la pagination (photothèque, explorateur).
const LIBG = LIB.concat(Array.from({ length: 23 }, (_, i) => ({ id: 'sg' + i, code: 'PH-0030' + String(i).padStart(2, '0'), name: 'Série ' + i, src: U('sg' + i), faits: i % 3 ? [] : ['detourage'] })));
const BASEG = { elg_photo_lib: LIBG, elg_products: PRODUITS };

const AVANT = "if (typeof Photos !== 'undefined' && Photos._photosDonnees) Photos._photosDonnees({});";
// photos.js garde 1,5 s l'index des fiches (daté par Date.now()) : relu à un instant futur PROPRE à chaque scénario.
const AVANT_FICHES = "{ const h0 = window.__HORLOGE; window.__fIdx = (window.__fIdx || 0) + 1; window.__HORLOGE = 9e15 + window.__fIdx * 1e6; "
  + "try { " + AVANT + " } finally { window.__HORLOGE = h0; } }";
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [], avant: AVANT_FICHES }, extra || {});
const PRESETS = { ok: true, presets: [{ cle: 'studio', nom: 'Studio', couleur: 'F4F2EE' }, { cle: 'marbre', nom: 'Marbre' }] };
const RECETTES = [
  { id: 'rc_a', nom: 'Fantôme blanc', maj: '2026-11-01T00:00:00.000Z', r: { voie: 'fantome', preset: 'studio', av: {}, fil: {} } },
  { id: 'rc_b', nom: 'Mannequin', maj: '2026-11-02T00:00:00.000Z', r: { voie: 'humain', modele: 'm1', av: { pose: 'face' }, fil: { actif: true } } },
];
const SETCFG = T('set_config', { ok: true });
const LOGOS = [
  { id: 'lg1', name: 'Ancien', url: 'data:image/png;base64,QUJD', uploadedAt: 10 },
  { id: 'lg2', name: 'Récent', url: 'https://photos.sandriza.com/logos/2026/lg2.png', uploadedAt: 30 },
  { id: 'lg3', name: 'Illisible', url: 'https://photos.sandriza.com/logos/2026/lg3.png', uploadedAt: 20 },
  { id: 'lg4', url: '' },
  { id: 'lg5', url: 'https://photos.sandriza.com/logos/2026/lg5.png', uploadedAt: 5 },
];

module.exports = [
  // ── le contexte, AVANT toute ouverture pour un article : rien ──
  S('studio:contexte', 'aucun contexte encore', []),
  S('studio:contexte', 'lecture seule : refusé', [], { droits: ['photos'] }),

  // ── presets / compte / estimer : le relais ──
  S('studio:presets', 'sans session', [], { session: null, staff: null }),
  S('studio:presets', 'sans droit', [], { droits: ['products'] }),
  S('studio:presets', 'lecture seule : peutEcrire faux', [], { droits: ['photos'], serveur: [PR(PRESETS)] }),
  S('studio:presets', 'tous droits : peutEcrire vrai', [], { serveur: [PR(PRESETS)] }),
  S('studio:presets', 'le relais refuse (plafond)', [], { serveur: [PR({ ok: false, motif: 'plafond', error: 'Plafond atteint' }, 402)] }),
  S('studio:presets', 'réponse illisible', [], { serveur: [PR(null, 502, { brut: '<html>panne</html>' })] }),
  S('studio:presets', 'HTTP 200 sans ok', [], { serveur: [PR({ presets: [] })] }),
  S('studio:compte', 'le compte', [], { serveur: [PR({ ok: true, restant: 41, sandbox: true })] }),
  S('studio:compte', 'non configuré', [], { serveur: [PR({ ok: false, motif: 'non_configure', error: 'Clé absente' }, 503)] }),
  S('studio:compte', 'sans droit', [], { droits: [] }),
  S('studio:compte', 'génération The New Black encore en cours : suivie', [], { serveur: [PR({ ok: false, motif: 'tnb_en_cours', id: 'g1' }, 202),
    { fichier: 'tnb-proxy.php', json: { ok: true, image: TISSU, largeur: 4, hauteur: 4 } }] }),
  S('studio:estimer', 'tout fourni', [{ geste: 'humain', palier: 'ultra', preset: 'marbre', finition: { ombre: true }, options: { pose: 'face' }, nb: '3', defroisser: 1 }],
    { serveur: [PR({ ok: true, coutMax: 2.25, appelsMax: 3 })] }),
  S('studio:estimer', 'défauts (palier inconnu, nb nul)', [{ palier: 'géant', nb: 0 }], { serveur: [PR({ ok: true, coutMax: 0.5 })] }),
  S('studio:estimer', 'sans saisie', [], { serveur: [PR({ ok: true, coutMax: 0.5 })] }),
  S('studio:estimer', 'prix changé : le vrai montant voyage', [{ nb: 2 }], { serveur: [PR({ ok: false, motif: 'prix_change', prixReel: 3, prixAnnonce: 2, appels: 4, error: 'prix' }, 409)] }),

  // ── la photothèque du Studio ──
  S('studio:phototheque', 'sans droit', [{}], { droits: [] }),
  S('studio:phototheque', 'première page', [{}], { base: BASEG }),
  S('studio:phototheque', 'taille 5 → 10, deuxième page', [{ page: 1, taille: 5 }], { base: BASEG }),
  S('studio:phototheque', 'page au-delà de la fin', [{ page: 9, taille: 10 }], { base: BASEG }),
  S('studio:phototheque', 'recherche', [{ q: 'robe' }]),
  S('studio:phototheque', 'photothèque jamais chargée', [{}], { base: { elg_products: PRODUITS } }),

  // ── l'explorateur ──
  S('studio:explorer', 'sans droit', [{}], { droits: ['products'] }),
  S('studio:explorer', 'sans critère (lecture seule)', [{}], { droits: ['photos'] }),
  S('studio:explorer', 'liées seulement', [{ filtres: ['liee'] }]),
  S('studio:explorer', 'jamais traitées + fond d’origine', [{ filtres: ['nonTraitee', 'nonIsolee'] }]),
  S('studio:explorer', 'filtre inconnu : rien', [{ filtres: ['magique'] }]),
  S('studio:explorer', 'détourées, en attente, orphelines', [{ filtres: ['isolee', 'enAttente', 'orpheline'] }]),
  S('studio:explorer', 'traitées, sans mannequin', [{ filtres: ['traitee'], sansTraitement: 'fantome' }]),
  S('studio:explorer', 'avec le détourage, tri par code', [{ avecTraitement: 'detourage', tri: 'code' }]),
  S('studio:explorer', 'traitement inconnu ignoré', [{ sansTraitement: 'magie', avecTraitement: 'rien' }]),
  S('studio:explorer', 'un fond', [{ fond: 'marbre' }]),
  S('studio:explorer', 'un lot', [{ lot: 'l7' }]),
  S('studio:explorer', 'pages de 10, la troisième', [{ taille: 3, page: 2 }], { base: BASEG }),
  S('studio:explorer', 'recherche', [{ q: 'prévue' }]),

  // ── les vignettes ──
  S('studio:vignettes', 'sans droit', [{ ids: ['sa1'] }], { droits: [] }),
  S('studio:vignettes', 'aucun id', [{}]),
  S('studio:vignettes', 'adresse et donnée réduite', [{ ids: ['sa1', 'sa2', 'inconnue', 'sa4'], cote: 64 }]),
  S('studio:vignettes', 'pleine', [{ ids: ['sa2'], plein: true }]),
  S('studio:vignettes', 'ordre de la liste', [{ ids: ['sa1', 'sa2'], ordre: 'liste', cote: 10 }]),

  // ── ouvrir ──
  S('studio:ouvrir', 'sans droit', [], { droits: [] }),
  S('studio:ouvrir', 'ancré', [], { effets: true }),
  S('studio:ouvrir', 'détaché', ['detache'], { effets: true }),
  S('studio:ouvrir', 'la coquille refuse', [], { effets: true, dockRefus: true }),

  // ── chercher un produit ──
  S('studio:produits', 'lecture seule : refusé', ['robe'], { droits: ['photos'] }),
  S('studio:produits', 'vide', ['   ']),
  S('studio:produits', 'code-barres de variante', ['rob-000001-m-bl']),
  S('studio:produits', 'une lettre', ['r']),
  S('studio:produits', 'nom (le brouillon écarté)', ['robe']),
  S('studio:produits', 'SKU', ['hau-0000']),
  S('studio:produits', 'huit au plus', ['e'.repeat(1) + 'r'], { base: { elg_products: Array.from({ length: 11 }, (_, i) => ({ id: 'z' + i, name: 'Article ' + i, sku: 'ER-' + i })) } }),
  S('studio:produit', 'trouvé (dos par la galerie)', ['p2']),
  S('studio:produit', 'trouvé (devant et dos)', ['p1']),
  S('studio:produit', 'introuvable', ['p9']),
  S('studio:produit', 'sans session', ['p1'], { session: null, staff: null }),

  // ── ouvrir pour un article ──
  S('studio:ouvrirPour', 'sans droit de fiche', [{ produit: 'p1' }], { droits: ['photos', 'photos:edit'] }),
  S('studio:ouvrirPour', 'sans produit', [{ nom: 'x' }]),
  S('studio:ouvrirPour', 'pour la fiche p1 (droit inventaire)', [{ produit: 'p1', nom: 'Robe Alizé', sku: 'ROB-000001', devant: U('p1-devant'), role: 'dos' }],
    { droits: ['inventory:add', 'photos'], effets: true, horloge: 1700000000000 }),
  S('studio:contexte', 'le contexte posé', []),
  S('studio:ouvrirPour', 'article provisoire, rôle inconnu', [{ produit: 'tmp_9', provisoire: 1, nom: 'N'.repeat(200), sku: 'S'.repeat(80), role: 'cote' }],
    { effets: true, horloge: 1700000005000 }),
  S('studio:contexte', 'le contexte provisoire', []),

  // ── la boîte aux lettres ──
  S('studio:retours', 'sans droit de fiche', ['p1'], { droits: ['photos:edit'] }),
  S('studio:retours', 'sans clé', ['']),
  S('studio:retours', 'boîte vide', ['p5'], { horloge: 1700000010000 }),
  S('studio:retours', 'boîte et prévues (celle déjà déposée écartée)', ['p5', { prevues: true }],
    { base: Object.assign({}, BASE, { sz_studio_retours: { p5: [{ id: 'r1', code: 'PH-002005', url: U('sa5'), role: 'dos', ts: 3 }], p1: [{ id: 'r2', code: 'X' }] } }) }),
  S('studio:retours', 'prévues : employée par la fiche → écartée', ['p1', { prevues: true }]),
  S('studio:retourPris', 'retire le dernier : la clé disparaît', ['p5', 'r1'],
    { base: Object.assign({}, BASE, { sz_studio_retours: { p5: [{ id: 'r1', code: 'A' }], p1: [{ id: 'r2' }, { id: 'r3' }] } }), observer: ['sz_studio_retours'] }),
  S('studio:retourPris', 'retire un parmi deux', ['p1', 'r3'],
    { base: Object.assign({}, BASE, { sz_studio_retours: { p1: [{ id: 'r2' }, { id: 'r3' }] } }), observer: ['sz_studio_retours'] }),
  S('studio:retourPris', 'clé absente : rien n’est écrit', ['p7', 'r1'], { observer: ['sz_studio_retours'] }),
  S('studio:retourPris', 'sans droit', ['p1', 'r1'], { droits: [] }),

  // ── l'article provisoire enregistré ──
  S('studio:lierProvisoire', 'vrai produit introuvable', ['tmp_9', 'p9']),
  S('studio:lierProvisoire', 'sans provisoire', ['', 'p1']),
  S('studio:lierProvisoire', 'boîte fusionnée, étiquettes reprises, contexte suivi', ['tmp_9', 'p5', 'Robe Céleste (nouvelle)'],
    { base: Object.assign({}, BASE, { elg_photo_lib: LIB.concat([{ id: 'sl1', code: 'PH-002101', src: U('sl1'), produitPrevu: 'tmp_9', produitPrevuNom: 'Brouillon' },
      { id: 'sl2', code: 'PH-002102', src: U('sl2'), produitPrevu: 'tmp_9' }]),
      sz_studio_retours: { tmp_9: [{ id: 'r5', code: 'PH-002101' }], p5: [{ id: 'r4', code: 'Z' }] } }),
      serveur: [T('config_list_upsert', { ok: true })], horloge: 1700000020000, observer: ['sz_studio_retours'] }),
  S('studio:contexte', 'le contexte suit le vrai identifiant', []),
  S('studio:lierProvisoire', 'sans boîte ni photo, sans nom', ['tmp_x', 'p3'], { observer: ['sz_studio_retours'] }),

  // ── recettes ──
  S('studio:recettes', 'aucune', []),
  S('studio:recettes', 'la liste (entrées invalides écartées)', [], { base: { elg_studio_recettes: RECETTES.concat([null, 'x', 4]) } }),
  S('studio:recettes', 'illisible', [], { base: { elg_studio_recettes: '{pas du json' } }),
  S('studio:recetteEnregistrer', 'lecture seule : refusé', [{ nom: 'A' }], { droits: ['photos'] }),
  S('studio:recetteEnregistrer', 'sans nom', [{ nom: '   ' }]),
  S('studio:recetteEnregistrer', 'nouvelle (aucune image n’entre)', [{ nom: '  Lot de printemps  ', r: { voie: 'fantome', preset: 'studio', interieur: TISSU, image: TISSU,
    modele: 'x'.repeat(301), av: { ombre: true, force: 3, long: 'y'.repeat(400), obj: { a: 1 } }, fil: 'pas un bloc' } }],
    { base: { elg_studio_recettes: RECETTES }, serveur: [SETCFG], horloge: 1700000030000, graine: 7, observer: ['elg_studio_recettes'] }),
  S('studio:recetteEnregistrer', 'même nom (casse) : remplacée', [{ nom: 'FANTÔME BLANC', r: { voie: 'plat' } }],
    { base: { elg_studio_recettes: RECETTES }, serveur: [SETCFG], horloge: 1700000031000, observer: ['elg_studio_recettes'] }),
  S('studio:recetteEnregistrer', 'par identifiant (renommée)', [{ id: 'rc_b', nom: 'Mannequin 2' }],
    { base: { elg_studio_recettes: RECETTES }, serveur: [SETCFG], horloge: 1700000032000, observer: ['elg_studio_recettes'] }),
  S('studio:recetteEnregistrer', 'nom tronqué à 60', [{ nom: 'N'.repeat(90) }], { serveur: [SETCFG], horloge: 1700000033000, graine: 3, observer: ['elg_studio_recettes'] }),
  S('studio:recetteEnregistrer', 'limite de 40 atteinte', [{ nom: 'Une de plus' }],
    { base: { elg_studio_recettes: Array.from({ length: 40 }, (_, i) => ({ id: 'r' + i, nom: 'R' + i })) }, observer: ['elg_studio_recettes'] }),
  S('studio:recetteEnregistrer', 'limite atteinte, mais remplacement permis', [{ nom: 'r3' }],
    { base: { elg_studio_recettes: Array.from({ length: 40 }, (_, i) => ({ id: 'r' + i, nom: 'R' + i })) }, serveur: [SETCFG], horloge: 1700000034000, observer: ['elg_studio_recettes'] }),
  S('studio:recetteEnregistrer', 'le nuage refuse : rien en local', [{ nom: 'Refusée' }],
    { base: { elg_studio_recettes: RECETTES }, serveur: [T('set_config', { error: 'droit_insuffisant' }, 403)], horloge: 1700000035000, graine: 5, observer: ['elg_studio_recettes'] }),
  S('studio:recetteRetirer', 'sans identifiant', [{}]),
  S('studio:recetteRetirer', 'lecture seule : refusé', [{ id: 'rc_a' }], { droits: ['photos'] }),
  S('studio:recetteRetirer', 'déjà absente : rien n’est écrit', [{ id: 'rc_z' }], { base: { elg_studio_recettes: RECETTES }, observer: ['elg_studio_recettes'] }),
  S('studio:recetteRetirer', 'retirée', [{ id: 'rc_a' }], { base: { elg_studio_recettes: RECETTES }, serveur: [SETCFG], observer: ['elg_studio_recettes'] }),
  S('studio:recetteRetirer', 'le nuage en panne', [{ id: 'rc_b' }], { base: { elg_studio_recettes: RECETTES }, serveur: [T('set_config', { error: 'panne' }, 500)], observer: ['elg_studio_recettes'] }),

  // ── logothèque et filigrane ──
  S('studio:logos', 'sans droit', [], { droits: [] }),
  S('studio:logos', 'aucun logo', []),
  S('studio:logos', 'les plus récents d’abord, illisibles écartés', [], { base: { elg_logo_library: LOGOS },
    serveur: [R2F(LOGOS[1].url, BLEU), R2F(LOGOS[2].url, null), R2F(LOGOS[4].url, 'pas une donnée')] }),
  S('studio:filigraner', 'sans droit', [{ image: TISSU, logo: BLEU }], { droits: [] }),
  S('studio:filigraner', 'sans image', [{ logo: BLEU }]),
  S('studio:filigraner', 'sans logo', [{ image: TISSU }]),
  S('studio:filigraner', 'posé (données)', [{ image: TISSU, logo: BLEU, position: 'bas-droite', taille: 20, opacite: 0.6 }]),
  S('studio:filigraner', 'image en adresse, relue', [{ image: U('fg1'), logo: BLEU }], { serveur: [R2F(U('fg1'), TISSU)] }),
  S('studio:filigraner', 'logo illisible', [{ image: TISSU, logo: U('fg-logo') }], { serveur: [R2F(U('fg-logo'), null)] }),
  S('studio:filigraner', 'image corrompue', [{ image: 'data:image/png;base64,AAAA', logo: BLEU }]),

  // ── teinte et harmoniser (la couleur du vêtement) ──
  S('studio:teinte', 'lecture seule : refusé', [{ image: KAKI, reference: CARAMEL }], { droits: ['photos'] }),
  S('studio:teinte', 'une image manque', [{ image: KAKI }]),
  S('studio:teinte', 'caramel rendu kaki', [{ image: KAKI, reference: CARAMEL }]),
  S('studio:teinte', 'le même vêtement', [{ image: CARAMEL, reference: CARAMEL }]),
  S('studio:teinte', 'référence en adresse (relue)', [{ image: DECALE, reference: U('ref-t1') }], { serveur: [R2F(U('ref-t1'), CARAMEL)] }),
  S('studio:teinte', 'référence introuvable au stockage', [{ image: KAKI, reference: U('ref-t2') }], { serveur: [R2F(U('ref-t2'), null)] }),
  S('studio:teinte', 'référence pas une image', [{ image: KAKI, reference: 'http://x/y.png' }]),
  S('studio:teinte', 'référence corrompue', [{ image: KAKI, reference: 'data:image/png;base64,AAAA' }]),
  S('studio:teinte', 'référence sans vêtement (fond uni)', [{ image: KAKI, reference: BLEU }]),
  S('studio:teinte', 'résultat sans vêtement', [{ image: BLEU, reference: CARAMEL }]),
  S('studio:teinte', 'détourée contre pleine', [{ image: AJOURE, reference: TISSU }]),
  S('studio:harmoniser', 'sans droit', [{ image: KAKI, reference: CARAMEL }], { droits: [] }),
  S('studio:harmoniser', 'une image manque', [{ reference: CARAMEL }]),
  S('studio:harmoniser', 'kaki ramené au caramel', [{ image: KAKI, reference: CARAMEL }]),
  S('studio:harmoniser', 'résultat en adresse', [{ image: U('har-1'), reference: CARAMEL }], { serveur: [R2F(U('har-1'), DECALE)] }),
  S('studio:harmoniser', 'résultat corrompu', [{ image: 'data:image/png;base64,AAAA', reference: CARAMEL }]),
  S('studio:harmoniser', 'référence sans vêtement', [{ image: KAKI, reference: BLEU }]),
  S('studio:harmoniser', 'résultat sans vêtement', [{ image: BLEU, reference: KAKI }]),
  S('studio:harmoniser', 'détourée', [{ image: AJOURE, reference: KAKI }]),

  // ── enregistrer dans la photothèque ──
  S('studio:enregistrer', 'lecture seule : refusé', [{ image: TISSU }], { droits: ['photos'] }),
  S('studio:enregistrer', 'sans image', [{ nom: 'x' }]),
  S('studio:enregistrer', 'pas une image', [{ image: 'https://x/y.jpg', cadrer: false }], { observer: ['elg_photo_lib'] }),
  S('studio:enregistrer', 'sans fiche, sans cadrage', [{ image: CARAMEL, nom: 'rendu-1', cadrer: false, octets: '5000' }],
    { horloge: 1700000101000, serveur: [R2D('en1'), T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib'] }),
  S('studio:enregistrer', 'cadrée au gabarit, étiquetée pour p1', [{ image: KAKI, produit: 'p1', produitNom: 'Robe Alizé', role: 'devant' }],
    { horloge: 1700000102000, serveur: [R2D('en2'), T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib'] }),
  S('studio:enregistrer', 'doublon au contenu : étiqueté quand même', [{ image: TISSU, cadrer: false, produit: 'p3', role: 'cote' }],
    { base: Object.assign({}, BASE, { elg_photo_lib: LIB.concat([{ id: 'sd1', code: 'PH-002050', src: U('sd1'), empreinte: EMP_TISSU }]) }), horloge: 1700000103000, serveur: [T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib'] }),
  S('studio:enregistrer', 'parente The New Black déclarée', [{ image: DECALE, cadrer: false, parentTnb: 'a'.repeat(64) }],
    { horloge: 1700000104000, serveur: [R2D('en4'), T('config_list_upsert', { ok: true }), { fichier: 'tnb-proxy.php', action: 'cabineFiliation', json: { ok: true, empreinte: 'b'.repeat(64) } }], observer: ['elg_photo_lib'] }),
  S('studio:enregistrer', 'parente refusée par le serveur', [{ image: AJOURE, cadrer: false, parentTnb: 'c'.repeat(64) }],
    { horloge: 1700000105000, serveur: [R2D('en5'), T('config_list_upsert', { ok: true }), { fichier: 'tnb-proxy.php', action: 'cabineFiliation', status: 404, json: { ok: false, motif: 'parent_inconnu', error: 'Parente inconnue' } }], observer: ['elg_photo_lib'] }),
  S('studio:enregistrer', 'parente illisible (pas 64 hex) : rien n’est déclaré', [{ image: BLEU, cadrer: false, parentTnb: 'xyz' }],
    { horloge: 1700000106000, serveur: [R2D('en6'), T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib'] }),

  // ── placer dans la fiche ──
  S('studio:placer', 'sans droit', [{ produit: 'p1', code: 'PH-002001' }], { droits: ['photos'] }),
  S('studio:placer', 'sans produit', [{ code: 'PH-002001' }]),
  S('studio:placer', 'code inconnu', [{ produit: 'p1', code: 'PH-999999' }]),
  S('studio:placer', 'l’assistant écoute (moins de 7 s)', [{ produit: 'p5', code: 'PH-002005', role: 'dos', produitNom: 'Robe Céleste' }],
    { horloge: 1700000011000, graine: 11, serveur: [T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib', 'sz_studio_retours'], effets: true }),
  S('studio:placer', 'la fiche est ouverte pour elle', [{ produit: 'p1', code: 'sa1', role: 'devant' }],
    { horloge: 1700000200000, graine: 12, serveur: [T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib', 'sz_studio_retours'], effets: true }),
  S('studio:placer', 'article provisoire : étiquetée, elle attend', [{ produit: 'tmp_new', code: 'PH-002003', role: 'cote' }],
    { horloge: 1700000300000, graine: 13, serveur: [T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib', 'sz_studio_retours'], effets: true }),
  S('studio:placer', 'sans code : enregistrée puis placée', [{ produit: 'p3', image: CARAMEL, role: 'autre' }],
    { horloge: 1700000400000, graine: 14, serveur: [R2D('pl1'), T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib', 'sz_studio_retours'], effets: true }),
  S('studio:placer', 'sans code, enregistrement refusé', [{ produit: 'p3', image: 'pas une image' }], { observer: ['elg_photo_lib'] }),

  // ── recadrer les photos déjà en place ──
  S('studio:recadrerExistants', 'sans droit produits', [], { droits: ['photos', 'photos:edit'] }),
  S('studio:recadrerExistants', 'principale, galerie, couleurs ; ignorées, illisibles', [], {
    base: { elg_products: [
      { id: 'k1', name: 'Pantalon', image: 'https://photos.sandriza.com/products/2026/k1.webp', additionalImages: ['https://photos.sandriza.com/phototheque/2026/k1-b.webp', 'https://ailleurs.com/products/x.webp', 'data:image/png;base64,QQ=='],
        colorVariants: { caramel: { main: 'https://photos.sandriza.com/products/2026/k1-c.webp' }, kaki: { main: 'https://photos.sandriza.com/products/2026/k1-mal.webp' }, vide: null } },
      { id: 'k2', name: 'Veste', image: 'https://photos.sandriza.com/products/2026/k2.webp', additionalImages: { derriere: 'https://photos.sandriza.com/products/2026/k2-d.webp', cote: 'http://photos.sandriza.com/products/2026/k2-x.webp' } },
      { id: 'k3', name: 'Sans photo' }] },
    serveur: [R2F('https://photos.sandriza.com/products/2026/k1.webp', KAKI), R2F('https://photos.sandriza.com/phototheque/2026/k1-b.webp', BLEU),
      R2F('https://photos.sandriza.com/products/2026/k1-c.webp', CARAMEL), R2F('https://photos.sandriza.com/products/2026/k1-mal.webp', null),
      R2F('https://photos.sandriza.com/products/2026/k2.webp', DECALE), R2F('https://photos.sandriza.com/products/2026/k2-d.webp', 'data:image/png;base64,AAAA'),
      { fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/recadree.webp' } }, T('upsert', { ok: true })],
    observer: ['elg_products'], horloge: 1700000500000 }),
  // ── traiter (le relais ; le vêtement sans mannequin, suivi dans la file des Générations) ──
  S('studio:traiter', 'lecture seule : refusé', [{ image: KAKI }], { droits: ['photos'] }),
  S('studio:traiter', 'sans photo', [{ geste: 'plat' }]),
  S('studio:traiter', 'photo de la photothèque inconnue', [{ photoId: 'zz' }]),
  S('studio:traiter', 'photo de la photothèque illisible au stockage', [{ photoId: 'sa3' }], { serveur: [R2F(U('p3-a'), null)] }),
  S('studio:traiter', 'à plat : couleur reprise de l’original', [{ image: CARAMEL, geste: 'plat', preset: 'marbre', finition: { ombre: true }, options: { a: 1 }, photo: 'emp', photoCode: 'PH-1', photoNom: 'n', palier: 'pro', prixAnnonce: '0.4', apercu: 1 }],
    { serveur: [PR({ ok: true, image: KAKI, appels: 1 })] }),
  S('studio:traiter', 'mannequin (photothèque) : couleur laissée', [{ photoId: 'sa3', geste: 'humain', interieur: U('int'), defroisser: 1 }],
    { serveur: [R2F(U('p3-a'), DECALE), PR({ ok: true, image: KAKI })] }),
  S('studio:traiter', 'relais : plafond', [{ image: CARAMEL, geste: 'plat' }], { serveur: [PR({ ok: false, motif: 'plafond', error: 'Plafond', budget: { reste: 0 } }, 402)] }),
  S('studio:traiter', 'sans mannequin : prix changé, rien ne part (retiré de la file)', [{ image: CARAMEL, prixAnnonce: 0.5 }],
    { horloge: 1700000600000, graine: 21, serveur: [PR({ ok: true, coutMax: 0.7, appelsMax: 1 }, 200, { action: 'estimer' })], observer: ['sz_generations'] }),
  S('studio:traiter', 'sans mannequin : refusé chez The New Black', [{ image: CARAMEL, palier: 'ultra', produit: 'p1', produitNom: 'Robe Alizé', produitSku: 'ROB-000001' }],
    { horloge: 1700000610000, graine: 22, serveur: [PR({ ok: true, coutMax: 1.2 }, 200, { action: 'estimer' }), TNBR('lancer', { ok: false, motif: 'plafond', error: 'Plafond', budget: { reste: 0 } }, 402)], observer: ['sz_generations'] }),
  S('studio:traiter', 'sans mannequin : prêt (couleur reprise, détouré, fini sur le fond de l’ambiance)', [{ image: KAKI, preset: 'studio', prixAnnonce: 0.5, photo: 'emp-k', photoCode: 'PH-9', photoNom: 'kaki', defroisser: 1 }],
    { horloge: 1700000620000, graine: 23, attente: 200, observer: ['sz_generations'],
      serveur: [PR({ ok: true, coutMax: 0.5, appelsMax: 1 }, 200, { action: 'estimer' }), PR(PRESETS, 200, { action: 'presets' }), TNBR('lancer', { ok: true, id: 'tf1', cout: 0.5 }),
        TNBR('etat', { ok: true, image: CARAMEL, empreinte: 'f'.repeat(64), largeur: 60, hauteur: 80 }), FAL('fal-ai/birefnet', { ok: true, image: AJOURE })] }),
  S('studio:teinte', 'après un traitement : mesurée normalement', [{ image: KAKI, reference: CARAMEL }]),
  S('studio:traiter', 'sans mannequin, fond transparent : le détourage du rendu échoue', [{ image: KAKI, preset: 'transparent' }],
    { horloge: 1700000630000, graine: 24, observer: ['sz_generations'],
      serveur: [PR({ ok: true, coutMax: 0.5 }, 200, { action: 'estimer' }), TNBR('lancer', { ok: true, id: 'tf2' }), TNBR('etat', { ok: true, image: DECALE }),
        Object.assign(FAL('fal-ai/birefnet', { ok: true, image: AJOURE }), { max: 1 }), FAL('fal-ai/birefnet', { ok: false, motif: 'plafond', error: 'Plafond' }, 402)] }),
  S('studio:traiter', 'sans mannequin : l’original ne se détoure pas (dit), fond de The New Black gardé', [{ image: CARAMEL }],
    { horloge: 1700000640000, graine: 25, observer: ['sz_generations'],
      serveur: [PR({ ok: true, coutMax: 0.5 }, 200, { action: 'estimer' }), TNBR('lancer', { ok: true, id: 'tf3' }), TNBR('etat', { ok: true, image: KAKI }),
        FAL('fal-ai/birefnet', { ok: false, motif: 'plafond', error: 'Plafond' }, 402)] }),
  S('studio:traiter', 'sans mannequin : la génération échoue au sondage', [{ image: CARAMEL }],
    { horloge: 1700000650000, graine: 26, observer: ['sz_generations'],
      serveur: [PR({ ok: true, coutMax: 0.5 }, 200, { action: 'estimer' }), TNBR('lancer', { ok: true, id: 'tf4' }), TNBR('etat', { ok: false, motif: 'tnb_echec', error: 'refus' }, 200)] }),

  // ⚠ EN DERNIER : une photo dont la source est une donnée reste « en vol » dans la mémoire du site (photos.js _relire).
  S('studio:placer', 'photo encore en donnée : pas au stockage', [{ produit: 'p1', code: 'PH-002090', role: 'dos' }],
    { base: Object.assign({}, BASE, { elg_photo_lib: LIB.concat([{ id: 'sv9', code: 'PH-002090', src: TISSU }]) }), serveur: [T('config_list_upsert', { ok: true })], observer: ['elg_photo_lib', 'sz_studio_retours'] }),
];
