'use strict';
/* Scénarios de parité — produit:enregistrer, PHASE a) (contrôles + fiche). Mode « capture » : des deux côtés, la routine
   d'enregistrement (Admin._pfDoSave / ctx.sauvegarderFiche) est remplacée par un capteur qui note (id, fiche, options)
   puis interrompt — le banc compare la fiche CHAMP PAR CHAMP, et chaque refus des contrôles. Créations (sans verrou). */
const SESSION = { token: 'jeton-banc', staffId: 's1', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca' };
const IMG = 'https://photos.sandriza.com/products/2026/face.webp';
const DOS = 'https://photos.sandriza.com/products/2026/dos.webp';
const BASE_OK = { name: 'Chandail Kamouraska', price: '75', acquisitionCost: '10', weight: '0.4', image: IMG, sizes: ['L', 'XL'], colors: ['camel'],
  stock: { 'L-camel': 5, 'XL-camel': '5' }, category: 'accessoires' };
const avec = (o) => Object.assign({}, BASE_OK, o);
const S = (nom, saisie, extra) => Object.assign({ nom, op: 'produit:enregistrer', args: [null, saisie], session: SESSION, staff: STAFF, capture: true, base: {}, serveur: [] }, extra || {});
const TNB = (json, status) => ({ fichier: 'tnb-proxy.php', action: 'cabineEtat', json, status });

module.exports = [
  S('sans session', BASE_OK, { session: null, staff: null }),
  S('sans droit d’ajout', BASE_OK, { droits: ['products:edit'] }),
  S('par inventory:add', BASE_OK, { droits: ['inventory:add'] }),
  S('nom vide', avec({ name: '   ' })),
  S('prix nul', avec({ price: '0' })),
  S('coût absent', avec({ acquisitionCost: '' })),
  S('poids négatif', avec({ weight: '-1' })),
  S('sans photo', avec({ image: '' })),
  S('sans couleurs', avec({ colors: [] })),
  S('saisie absente', null),
  S('fibre annoncée, composition vide', avec({ name: 'Chandail en coton', entretien: { codes: [], composition: '' } })),
  S('fibre contredite', avec({ description: 'Une soie légère et du LIN', entretien: { composition: '100 % polyester' } })),
  S('fibres conformes, codes filtrés', avec({ name: 'Robe en lin', entretien: { codes: ['lav_froid', 'inconnu', 'lav_froid'], autre: '  Repasser  ', composition: ' 100 % lin ' } })),
  S('aucun stock', avec({ stock: { 'L-camel': 0, 'XL-camel': '0' } })),
  S('entrepôts sans emplacement', BASE_OK, { base: { elg_warehouses: [{ id: 'w1', code: 'MTL' }] } }),
  S('emplacements valides seulement', avec({ stockLoc: { 'L-camel': 'Casier 1', 'XL-camel': 'Casier 2', 'M-noir': 'X', 'XL-camel2': '' } }), { base: { elg_warehouses: [{ id: 'w1' }] } }),
  S('cabine : vêtement sans dos → rien d’exigé', avec({ category: 'hauts' })),
  S('cabine : dos, prête', avec({ category: 'hauts', photoDos: DOS, additionalImages: { derriere: DOS } }), { serveur: [TNB({ ok: true, pret: true })] }),
  S('cabine : dos, à préparer', avec({ category: 'manteaux', additionalImages: { derriere: DOS } }), { serveur: [TNB({ ok: true, pret: false, aFaire: 2, face: { reconnue: true }, dos: {} })] }),
  S('cabine : mannequin absente', avec({ category: 'robes', photoDos: DOS }), { serveur: [TNB({ ok: false, motif: 'mannequin_absente' })] }),
  S('cabine : empreinte (6 vues)', avec({ category: 'robes', photoDos: DOS, cabineVues: '6' }), { serveur: [TNB({ ok: false, motif: 'empreinte' })] }),
  S('cabine : relais injoignable', avec({ category: 'robes', photoDos: DOS }), { serveur: [TNB(null, 502)] }),
  S('cabine : tête (chapeau) même en accessoires', avec({ name: 'Chapeau de paille', category: 'accessoires', photoDos: DOS }), { serveur: [TNB({ ok: true, pret: false, aFaire: 2 })] }),
  S('mannequin incomplet', avec({ mannequin: { prenom: 'Sophie', tailleCm: 300, taillePortee: 'L' } })),
  S('mannequin taille hors fiche', avec({ mannequin: { prenom: 'Sophie', tailleCm: '172', taillePortee: 'S' } })),
  S('vidéo au mauvais format', avec({ video: 'ftp://x' })),
  S('3D au mauvais format', avec({ modele3d: 'data:image/png;base64,AAA' })),
  S('360 : trop peu d’images', avec({ vue360: ['https://a', 'https://b'] })),
  S('360 : une image illisible', avec({ vue360: ['https://a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] })),
  S('accès anticipé sans date', avec({ accesAnticipe: true, publieLe: '2026-1-5' })),
  S('fiche complète : tous les champs', avec({
    name: '  Chandail Kamouraska — édition camel très très longue pour dépasser soixante-dix caractères de nom  ', price: '75.50', salePrice: '0', acquisitionCost: 12.3, weight: 0.45,
    category: 'accessoires', description: 'Doux et chaud', sku: 'MAN-000001', brand: 'Sandriza', tag: 'lbl:ete', genre: 'femme', ageGroup: 'adulte', style: 'casual',
    sizeGuideId: 'g1', colorHex: '#c19a6b', emoji: '🧥', active: false, regime: '3', retours: 'aucun', lowStock: '0', buyMaxClient: '2',
    sizes: ['L', 'XL', 7], colors: ['camel', 'noir'], stock: { 'L-camel': 5, 'XL-noir': 1 }, stockLoc: { 'L-camel': 'C1' },
    additionalImages: { devant: 'https://a', derriere: DOS, libre2: 'https://l2', libre10: 'https://l10', libre1: 'https://l1', coteG: '' },
    colorVariants: { camel: { principale: 'https://c1', autres: ['x'] }, noir: { main: 'https://n', principale: 'https://ignored' } },
    supplierId: 7, belowCost: 1, belowCostReason: 'liquidation', refFournisseur: '  REF-42  ', sourceFournisseur: 'https://fournisseur.ca/p/42',
    importId: 'imp_1', photoFibre: 'data:image/jpeg;base64,AAAA', cabineVues: '6', cabineType: '  Veston Long ', photoDos: DOS, ajustement: 'grand',
    secondeMain: { etat: 'tresbon' }, precommande: { actif: true, date: '2026-12-15', max: '50000' },
    entretien: { codes: ['lav_froid'], composition: '' },
    mesuresVetement: { type: 'haut', tailles: { L: { poitrine: '52.3', longueur: 0, manche: '61.74' }, XXL: { poitrine: 60 }, XL: {} } },
    mannequin: { prenom: '  Sophie ', tailleCm: '171.6', taillePortee: 'L' }, video: 'https://v.mp4', modele3d: '', vue360: [],
    anticipeExclu: 1, accesAnticipe: true, publieLe: '2026-12-01', photosNip: '1234567890123456',
  }), { base: { elg_warehouses: [] } }),
  S('régimes et retours (normal + aucun)', avec({ regime: 'normal', retours: 'aucun', additionalImages: ['https://1', '', 'https://2', 'https://3', 'https://4', 'https://5', 'https://6'] })),
  S('régime 4 (sans retour)', avec({ regime: '4', mesuresVetement: { type: 'chapeau' }, precommande: { actif: false }, secondeMain: { etat: 'use' }, cabineType: '<script>' })),
  // (2026-12-03) les mesures d un accessoire : au millimètre, ses propres clés (une clé de vêtement est écartée)
  S('mesures d un collier', avec({ mesuresVetement: { type: 'collier', tailles: { L: { longueur: '40', rallonge: 5, pendentif: '1.34', poitrine: 50, pendentifL: 0.04 } } } })),
];
