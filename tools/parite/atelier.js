'use strict';
/* Scénarios de parité — domaine Atelier (étape 3). Les modèles de la base sont tracés par atelier.js lui-même
   (atelier-modeles.json : une robe, une jupe, un pantalon, un t-shirt ; atelier-preparees.json : les pièces de la robe
   préparées pour l'éditeur, bords nommés et assemblages). */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const SUPER = Object.assign({}, STAFF, { role: 'superadmin', name: 'Bobby' });
const { tissu: TISSU, bleu: BLEU, caramel: CARAMEL, kaki: KAKI, ajoure: AJOURE } = require('./images-banc.json');
const MODELES = require('./atelier-modeles.json');
const PREP = require('./atelier-preparees.json');
const [ROBE, JUPE, PANT, TEE] = MODELES;
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const TNB = (action, json, status, extra) => Object.assign({ fichier: 'tnb-proxy.php', action, json, status }, extra || {});
const R2 = { fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/divers/2026/atl.png' } };
const R2F = (url, img) => ({ fichier: 'r2-upload.php', action: 'fetch', si: { url }, json: img ? { ok: true, dataUrl: img } : { ok: false, error: 'introuvable' } });
const UPS = T('config_list_upsert', { ok: true });
const PRODUITS = [{ id: 'p1', name: 'Robe Alizé', sku: 'ROB-000001', category: 'robes', image: 'https://photos.sandriza.com/products/2026/p1.webp', additionalImages: ['https://photos.sandriza.com/products/2026/p1-b.webp', 'data:image/png;base64,QQ=='] },
  { id: 'p2', name: 'Jupe', sku: 'JUP-000002', category: 'jupes' }];
const avec = (m, x) => Object.assign({}, m, x);
const MOTIF = { mode: 'place', piece: 'devant', zone: { x: 5, y: 10, l: 30, h: 35 }, procede: 'dtf', calques: [
  { id: 't1', type: 'texte', texte: 'SANDRIZA', x: 4, y: 6, l: 20, h: 5, couleur: '#222222' },
  { id: 'f1', type: 'forme', forme: 'etoile', x: 10, y: 15, l: 8, h: 8, couleur: '#C33' },
  { id: 'i1', type: 'image', url: 'https://photos.sandriza.com/divers/2026/logo.png', x: 2, y: 2, l: 12, h: 12 }] };
const LISTE = [ROBE, JUPE, avec(PANT, { etat: 'archive', ref: 'PAN-9' }), avec(TEE, { etat: 'valide', motif: MOTIF, produitId: 'p1' })];
const BASE = { elg_atelier_modeles: LISTE, elg_products: PRODUITS };
// La photothèque du site garde son compteur de codes (photos.js _seq) en mémoire : relue avant chaque scénario.
const AVANT = "{ const h0 = window.__HORLOGE; window.__aIdx = (window.__aIdx || 0) + 1; window.__HORLOGE = 9.7e15 + window.__aIdx * 1e6; "
  + "try { if (typeof Photos !== 'undefined' && Photos._photosDonnees) Photos._photosDonnees({}); } finally { window.__HORLOGE = h0; } }";
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [], avant: AVANT }, extra || {});
const H = 1767268800000;

module.exports = [
  // ── la porte et la bibliothèque ──
  S('atelier:donnees', 'sans session', [], { session: null, staff: null }),
  S('atelier:donnees', 'sans droit', [], { droits: ['orders'] }),
  S('atelier:donnees', 'tout (avec les produits), lecture seule', [], { droits: ['products'] }),
  S('atelier:donnees', 'page légère, tri par nom', [{ leger: true, tri: 'nom', sens: 1, parPage: 2 }], { staff: SUPER }),
  S('atelier:donnees', 'légère : sans les archivés, recherche', [{ leger: true, sansArchive: true, q: 'modèle' }]),
  S('atelier:donnees', 'légère : une catégorie, un état', [{ leger: true, categorie: 'hauts', etat: 'valide' }]),
  S('atelier:donnees', 'légère : par version, du plus ancien', [{ leger: true, tri: 'version' }]),
  S('atelier:donnees', 'légère : modifiés du plus ancien', [{ leger: true, sens: 1, page: 1, parPage: 3 }]),
  S('atelier:modele', 'le modèle entier', [TEE.id]),
  S('atelier:modele', 'introuvable', ['atl_x']),
  S('atelier:produits', 'recherche', [{ q: 'robe' }]),
  S('atelier:produits', 'par identifiant', [{ id: 'p2' }]),
  S('atelier:produits', 'un seul (max)', [{ q: '0', max: 1 }]),
  S('atelier:produits', 'chaîne simple', ['jupe']),

  // ── les calculs purs ──
  S('atelier:apercu', 'robe M', [{ base: 'robe' }]),
  S('atelier:apercu', 'pantalon XL, options et aisances', [{ base: 'pantalon', taille: 'XL', options: { forme: 'large', longueur: 102 }, aisances: { hanches: 6 }, laize: 150 }]),
  S('atelier:apercu', 'base inconnue : robe', [{ base: 'cape', tableau: { M: { poitrine: '96,5' } } }]),
  S('atelier:analyser', 'les pièces de la robe', [{ pieces: PREP.pieces, assemblages: PREP.assemblages }]),
  S('atelier:analyser', 'rien', [{}]),
  S('atelier:preparer', 'préparer la robe', [{ base: ROBE.base, tableau: ROBE.tableau, options: ROBE.options, aisances: ROBE.aisances, tailleBase: 'M', pieces: ROBE.pieces }]),
  S('atelier:graduer', 'graduer S et L', [{ base: ROBE.base, tableau: ROBE.tableau, tailleBase: 'M', tailles: ['S', 'L', 'ZZ'], pieces: PREP.pieces }]),
  S('atelier:egaliser', 'égaliser une couture', [{ pieces: PREP.pieces, a: { p: 'devant', k: 'n3' }, b: { p: 'dos', k: 'n3' } }]),
  S('atelier:egaliser', 'bord inconnu', [{ pieces: PREP.pieces, a: { p: 'devant', k: 'n99' }, b: { p: 'dos', k: 'n3' } }]),
  S('atelier:exporter', 'SVG', [{ id: ROBE.id, format: 'svg' }]),
  S('atelier:exporter', 'DXF, toutes les tailles, sans crans', [{ id: ROBE.id, format: 'dxf', tailles: 'toutes', calques: { crans: false } }]),
  S('atelier:exporter', 'tuiles en aperçu', [{ id: JUPE.id, format: 'tuiles', apercu: true }]),
  S('atelier:exporter', 'fiche technique', [{ id: TEE.id, format: 'fiche' }]),
  S('atelier:exporter', 'introuvable', [{ id: 'atl_x' }]),
  S('atelier:apercu3d', 'robe en L', [{ id: ROBE.id, taille: 'L' }]),
  S('atelier:apercu3d', 'introuvable', [{ id: 'atl_x' }]),
  S('atelier:motifControler', 'le motif en cours', [{ id: TEE.id, motif: MOTIF }]),
  S('atelier:motifControler', 'motif vide', [{ id: TEE.id }]),
  S('atelier:motifExporter', 'le motif enregistré', [{ id: TEE.id }]),
  S('atelier:motifExporter', 'sans motif', [{ id: ROBE.id }]),
  S('atelier:croquis', 'croquis du modèle', [{ id: PANT.id }]),
  S('atelier:croquis', 'croquis d’une base', [{ base: 'jupe', options: { forme: 'evasee' } }]),
  S('atelier:croquis', 'introuvable', [{ id: 'atl_x' }]),

  // ── les images ──
  S('atelier:motifImage', 'déposée à pleine résolution', [TISSU], { serveur: [R2] }),
  S('atelier:motifImage', 'format refusé', ['data:image/gif;base64,R0lG']),
  S('atelier:motifImage', 'lecture seule : refusé', [TISSU], { droits: ['products'] }),
  S('atelier:motifDetourer', 'fond uni retiré', [BLEU, 40], { serveur: [R2] }),
  S('atelier:motifDetourer', 'adresse relue, fond non uni', ['https://photos.sandriza.com/divers/2026/m.png'], { serveur: [R2F('https://photos.sandriza.com/divers/2026/m.png', TISSU)] }),
  S('atelier:motifDetourer', 'adresse illisible', ['https://photos.sandriza.com/divers/2026/x.png'], { serveur: [R2F('https://photos.sandriza.com/divers/2026/x.png', null)] }),
  S('atelier:motifDetourer', 'pas une image', ['data:text/plain;base64,QQ==']),
  S('atelier:depuisPhoto', 'sans photo', [{ ia: false }]),
  S('atelier:depuisPhoto', 'robe d’après une photo (sans IA), le dos aussi', [{ face: CARAMEL, dos: KAKI, base: 'robe', taille: 'M', ia: false }], { serveur: [R2] }),
  S('atelier:depuisPhoto', 'type inconnu sans IA', [{ face: CARAMEL, ia: false }], { serveur: [R2] }),
  S('atelier:depuisPhoto', 'IA sans clé', [{ face: KAKI, base: 'jupe' }], { serveur: [R2] }),
  S('atelier:depuisPhoto', 'fond non uni', [{ face: TISSU, base: 'robe', ia: false }]),

  // ── l'écriture des modèles ──
  S('atelier:ecrire', 'lecture seule : refusé', [{ nom: 'X' }], { droits: ['products'] }),
  S('atelier:ecrire', 'sans nom', [{ nom: '  ' }]),
  S('atelier:ecrire', 'nouveau modèle', [{ nom: 'Veste courte', base: 'chemise', categorie: 'hauts', tailles: ['M', 'L'] }], { horloge: H, graine: 3, serveur: [UPS], observer: ['elg_atelier_modeles'] }),
  S('atelier:ecrire', 'modifier et retracer', [{ id: ROBE.id, nom: 'Robe longue', base: 'robe', options: { longueur: 90 }, regenerer: true, version: 1 }], { horloge: H + 1000, graine: 4, serveur: [UPS], observer: ['elg_atelier_modeles'] }),
  S('atelier:ecrire', 'modifié ailleurs : refusé, rien n’est écrasé', [{ id: JUPE.id, nom: 'Jupe 2', version: 1 }], { horloge: H + 2000, serveur: [T('config_list_upsert', { error: 'modele_modifie' }, 409)], observer: ['elg_atelier_modeles'] }),
  S('atelier:ecrire', 'introuvable', [{ id: 'atl_x', nom: 'Y' }]),
  S('atelier:dupliquer', 'dupliqué', [JUPE.id], { horloge: H + 3000, graine: 5, serveur: [UPS], observer: ['elg_atelier_modeles'] }),
  S('atelier:dupliquer', 'introuvable', ['atl_x']),
  S('atelier:supprimer', 'supprimé', [JUPE.id], { serveur: [T('config_list_remove', { ok: true })], observer: ['elg_atelier_modeles'] }),
  S('atelier:supprimer', 'sans droit de supprimer', [JUPE.id], { droits: ['products', 'products:edit'] }),
  S('atelier:restaurer', 'version absente', [ROBE.id, 7]),
  S('atelier:verrou', 'poser un NIP', [{ id: ROBE.id, nouveau: '4821' }], { horloge: H + 4000, graine: 6, serveur: [UPS], observer: ['elg_atelier_modeles'] }),
  S('atelier:verrou', 'NIP mal formé', [{ id: ROBE.id, nouveau: '12' }]),
  S('atelier:verrou', 'retrait forcé : pas administrateur général', [{ id: ROBE.id, forcer: true }]),
  S('atelier:verrou', 'retrait forcé sans NIP posé', [{ id: ROBE.id, forcer: true }], { staff: SUPER }),
  S('atelier:verrou', 'retrait forcé', [{ id: TEE.id, forcer: true }], { staff: SUPER, horloge: H + 5000, base: { elg_atelier_modeles: [avec(TEE, { verrou: { sel: 'ab', h: 'cd', depuis: 'x' } })], elg_products: PRODUITS },
    serveur: [UPS], observer: ['elg_atelier_modeles'] }),
  S('atelier:vignette', 'vignette posée', [{ id: JUPE.id, image: AJOURE, source: 'ia' }], { horloge: H + 6000, serveur: [UPS], observer: ['elg_atelier_modeles'] }),
  S('atelier:vignette', 'format refusé', [{ id: JUPE.id, image: 'data:image/webp;base64,UklG' }]),
  S('atelier:envoyerFiche', 'sans droit de fiche', [{ id: TEE.id, images: [TISSU] }], { droits: ['products'] }),
  S('atelier:envoyerFiche', 'produit introuvable', [{ id: ROBE.id, produitId: 'p9', images: [TISSU] }]),
  S('atelier:envoyerFiche', 'aucune image', [{ id: TEE.id, images: ['x'] }]),
  S('atelier:envoyerFiche', 'rendus envoyés à la fiche liée', [{ id: TEE.id, images: [AJOURE, KAKI] }], { horloge: H + 7000, serveur: [R2, UPS, T('upsert', { ok: true })], observer: ['elg_products', 'elg_atelier_modeles'] }),
  S('atelier:rendrePhoto', 'format refusé', [{ id: ROBE.id, image: 'x' }]),
  S('atelier:rendrePhoto', 'rendu réaliste', [{ id: ROBE.id, image: CARAMEL, prixAnnonce: 0.04 }], { serveur: [{ fichier: 'fal-proxy.php', json: { ok: true, image: KAKI } }] }),
  S('atelier:rendrePhoto', 'prix changé', [{ id: ROBE.id, image: CARAMEL, prixAnnonce: 0.01 }], { serveur: [{ fichier: 'fal-proxy.php', status: 409, json: { ok: false, motif: 'prix_change', prixReel: 0.04, prixAnnonce: 0.01, error: 'prix' } }] }),

  // ── les rendus The New Black (dans la file des Générations) ──
  S('atelier:renduPrix', 'le barème', [], { serveur: [TNB('atelierPrix', { ok: true, prix: { standard: 0.3 } })] }),
  S('atelier:modele3dPrix', 'le barème 3D', [], { serveur: [TNB('atelier3dPrix', { ok: true, prix: 1.2 })] }),
  S('atelier:renduTnb', 'rendu inconnu', [{ rendu: 'x', image: CARAMEL }]),
  S('atelier:renduTnb', 'sans droit photos', [{ rendu: 'porte', image: CARAMEL }], { droits: ['products'] }),
  S('atelier:renduTnb', 'prix changé : retiré de la file', [{ id: ROBE.id, rendu: 'porte', image: CARAMEL, prixAnnonce: 0.2 }],
    { horloge: H + 8000, graine: 7, serveur: [TNB('atelier', { ok: false, motif: 'prix_change', prixReel: 0.3, prixAnnonce: 0.2 }, 409)], observer: ['sz_generations'] }),
  S('atelier:renduTnb', 'rendu porté : généré, rangé, gardé sur le modèle', [{ id: ROBE.id, nom: 'Robe', rendu: 'porte', palier: 'pro', angle: 'dos', image: CARAMEL, prixAnnonce: 0.3, version: 1 }],
    { horloge: H + 9000, graine: 8, attente: 4000, serveur: [TNB('atelier', { ok: true, id: 'ar1', cout: 0.3 }), TNB('etat', { ok: true, image: KAKI }), R2, UPS], observer: ['sz_generations', 'elg_photo_lib', 'elg_atelier_modeles'] }),
  S('atelier:renduResultat', 'introuvable', ['gen_x']),
  S('atelier:modele3dLancer', 'pas enregistré à cette version', [{ id: ROBE.id, version: 4, image: CARAMEL }], { modele3d: { atelier: { ok: true } } }),
  S('atelier:modele3dLancer', 'sans la coquille 3D', [{ id: ROBE.id, version: 1, image: CARAMEL }]),
  S('atelier:modele3dLancer', 'déjà construit', [{ id: TEE.id, version: 1, image: CARAMEL }], { modele3d: { atelier: { ok: true } },
    base: { elg_atelier_modeles: [avec(TEE, { tnb3d: { version: 1, cout: 1.5, le: '2026-01-01' } })], elg_products: PRODUITS } }),
  S('atelier:modele3dLancer', 'barrière du serveur : rien n’a coûté', [{ id: ROBE.id, version: 1, image: CARAMEL, prixAnnonce: 1.2, prix3d: 1 }], { modele3d: { atelier: { ok: true } },
    horloge: H + 10000, graine: 9, serveur: [TNB('atelier3dFantome', { ok: false, motif: 'plafond_3d', error: 'plafond' }, 409)], observer: ['sz_generations'] }),
  S('atelier:modele3dLancer', 'construit : sans mannequin, Image to 3D, traité au poste, posé', [{ id: ROBE.id, version: 1, image: CARAMEL, prixAnnonce: 0.3, prix3d: 1.2, couleur: '#AA8866', vetement: 'robe' }],
    { modele3d: { atelier: { ok: true, glb: 'data:model/gltf-binary;base64,Z2xURgIAAAA=', orientation: 12.4, uniformite: 2.5, octets: 81920, vignette: AJOURE } },
      horloge: H + 11000, graine: 10, attente: 8500, observer: ['sz_generations', 'elg_atelier_modeles'],
      serveur: [TNB('atelier3dFantome', { ok: true, id: 'af1', cout: 0.3 }), TNB('etat', { ok: true, image: KAKI }, 200, { si: { id: 'af1' } }),
        TNB('etat', { ok: true, glb: 'https://tnb.example/a.glb' }, 200, { si: { id: 'a3' } }), TNB('atelier3d', { ok: true, id: 'a3', cout: 1.2 }), R2, UPS] }),
];
