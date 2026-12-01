'use strict';
const HB = Date.UTC(2026, 10, 30, 12, 0, 0); // horloge figée des brouillons (voir produit:brouillon*)
/* Scénarios de parité — domaine Produit (étape 1). Chaque branche de chaque opération du site a son scénario. */
const SESSION = { token: 'jeton-banc', staffId: 's1', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });

// Une base de magasin : des produits (stock à nettoyer : objets, chaînes), des catégories, des modèles, des retours.
const P1 = { id: 'prod_001', sku: 'MAN-000001', name: 'Chandail Kamouraska', category: 'manteaux', price: 75, sizes: ['L', 'XL'], colors: ['camel'],
  stock: { 'L-camel': 5, 'XL-camel': { qty: '3' }, 'M-camel': '2', 'S-camel': null }, ajustement: 'petit' };
const P2 = { id: 'prod_002', sku: 'ROB-000003', name: 'Robe cintrée', category: 'robes', price: 129.95, sizes: ['36', '38', '40'], colors: ['noir'] };
const P3 = { id: 'prod_003', sku: 'MAN-000004', name: 'Manteau', category: 'manteaux', price: 200, sizes: ['M'] };
const CATS = [{ id: 'ic_manteaux', catKey: 'manteaux', code: 'MAN' }, { id: 'ic_robes', catKey: 'robes', code: 'ROB' }, { id: 'ic_x', catKey: 'vestes', code: 'VES' }];
const RETOURS = [
  { reason: 'Taille incorrecte', items: [{ productId: 'prod_001', size: 'L' }], exchange: { size: 'XL' } },
  { reason: 'Wrong size', items: [{ productId: 'prod_001', size: 'XL' }], exchange: { productId: 'prod_001', size: 'L' } },
  { reason: 'taille incorrecte', items: [{ productId: 'prod_001', size: 'L' }], description: 'Beaucoup trop serré aux épaules' },
  { reason: 'Taille incorrecte', items: [{ productId: 'prod_001', size: 'L' }], description: 'too tight' },
  { reason: 'Défaut', items: [{ productId: 'prod_001', size: 'L' }], description: 'trop petit' },
  { reason: 'Taille incorrecte', items: [{ productId: 'prod_002', size: '38' }], exchange: { size: '40' } },
  { reason: 'Taille incorrecte', items: [{ productId: 'prod_001' }], description: 'pas à mon goût' },
  null,
];
const BASE = { elg_products: [P1, P2, P3], elg_inv_cats: CATS, elg_return_requests: RETOURS, elg_return_address: { ajustementSeuil: '2', windowDays: 31 },
  elg_model_photos: [{ id: 'm1', name: 'Sophia', image: 'https://img/m1.jpg' }, { id: 'm2' }], elg_fal_key: 'fal-xxx' };

module.exports = [
  // produit:contexte
  { nom: 'contexte complet (couleurs perso, entrepôts, fournisseurs triés, catégories à modes)', op: 'produit:contexte', session: SESSION, staff: STAFF,
    base: { elg_inv_meta: { customColors: { 'cassis': '#5b1a3a', rouge: '#ff0000' }, colorCodes: { cassis: 'CS' }, labels: [{ key: 'ete', label: 'Été' }, { key: 'x' }], lowStockDefault: '4', sizes: ['S', 2] },
      elg_warehouses: [{ id: 'w1', code: 'MTL', reference: 'Casier 1' }, { id: 'w2' }], elg_suppliers: [{ id: 'f2', name: 'Zara' }, { id: 'f1', name: 'Électro' }, { id: 'f3', name: 'Off', active: false }],
      elg_inv_cats: [{ catKey: 'robes', code: 'ROB', photoMode: 'standard', aiColorGen: false }, { catKey: 'hauts', code: 'HAU' }, { code: 'SANS' }], elg_size_guides: [{ id: 'g1', name: 'Robes' }, { id: 'g2' }] }, serveur: [] },
  { nom: 'contexte d’un magasin vide (défauts posés)', op: 'produit:contexte', session: SESSION, staff: STAFF, droits: ['inventory', 'inventory:add'], base: {}, observer: ['elg_inv_cats'], serveur: [] },
  { nom: 'contexte sans droit', op: 'produit:contexte', session: SESSION, staff: STAFF, droits: ['orders'], base: {}, serveur: [] },
  // produit:changements / historique — les valeurs rendues lisibles (catégorie, oui/non, prix, étiquette, genre, guide des tailles)
  { nom: 'journal récent, valeurs traduites', op: 'produit:changements', args: ['prod_001'], session: SESSION, staff: STAFF,
    base: { elg_inv_meta: { labels: [{ key: 'ete2026', label: 'Été 2026' }], genres: [{ key: 'femme', label: 'Femme' }] }, elg_size_guides: [{ id: 'sg_0003', name: 'Guide robes' }, { id: 'sg_x', nameEN: 'Tops' }] },
    serveur: [T('product_history', { ok: true, entries: [
      { ts: 1700000000000, by: 'Bobby', changes: [
        { field: 'category', label: 'Catégorie', old: 'robes', new: 'manteaux' }, { field: 'active', label: 'Visible', old: false, new: 1 },
        { field: 'price', label: 'Prix', old: '75', new: 79.5 }, { field: 'salePrice', label: 'Solde', old: 'abc', new: '' },
        { field: 'tag', label: 'Étiquette', old: 'lbl:ete2026', new: 'lbl:inconnue' }, { field: 'genre', label: 'Genre', old: 'femme', new: 'Femme' },
        { field: 'sizeGuideId', label: 'Guide', old: 'sg_0003', new: 'sg_x' }, { field: 'style', label: 'Style', old: 'chic', new: null },
        { field: 'name', label: 'Nom', old: 'A', new: 'B' }, { label: 'Sans champ', old: 1, new: 2 }, null] },
      { ts: 1700000001000, changes: 'pas une liste' }] })] },
  { nom: 'historique complet, métadonnées par défaut', op: 'produit:historique', args: ['prod_001'], session: SESSION, staff: STAFF, base: {},
    serveur: [T('product_history', { ok: true, entries: [{ ts: 1, by: null, changes: [{ field: 'ageGroup', label: 'Âge', old: 'adulte', new: 'bebe' }, { field: 'genre', old: 'homme' }] }] })] },
  { nom: 'id vide', op: 'produit:changements', args: [''], session: SESSION, staff: STAFF, base: {}, serveur: [] },
  { nom: 'réponse sans entrées', op: 'produit:historique', args: ['p9'], session: SESSION, staff: STAFF, base: {}, serveur: [T('product_history', { ok: true })] },
  { nom: 'réseau en panne', op: 'produit:changements', args: ['p9'], session: SESSION, staff: STAFF, base: {}, serveur: [T('product_history', { error: 'base' }, 500)] },
  { nom: 'sans droit', op: 'produit:historique', args: ['p9'], session: SESSION, staff: STAFF, droits: ['orders'], base: {}, serveur: [] },
  // produit:brouillon* (la clé de profil vient de la session : « app:<id> » ou « app:default »)
  // ⚠ (2026-12-01) HORLOGE FIGÉE (HB) : l'âge se calculait avec Date.now() au CHARGEMENT du fichier ; dans le banc entier,
  // le scénario passe ~45 min plus tard — le brouillon « récent » avait expiré (TTL 30 min) et l'écart dépendait de l'heure.
  { nom: 'aucun brouillon', op: 'produit:brouillonLire', session: SESSION, staff: STAFF, base: {}, observer: ['elg_pf_draft'], serveur: [] },
  { nom: 'brouillon récent', op: 'produit:brouillonLire', session: Object.assign({ id: 's1' }, SESSION), staff: STAFF,
    horloge: HB, base: { elg_pf_draft: { 'app:s1': { ts: HB - 5 * 60000 - 20000, nom: 'Chandail' }, 'app:autre': { ts: 1 } } }, serveur: [] },
  { nom: 'brouillon périmé : retiré', op: 'produit:brouillonLire', session: SESSION, staff: STAFF,
    horloge: HB, base: { elg_pf_draft: { 'app:default': { ts: HB - 40 * 60000 }, 'app:s9': { ts: 2 } } }, serveur: [], attente: 1300 },
  { nom: 'brouillons illisibles', op: 'produit:brouillonLire', session: SESSION, staff: STAFF, base: { elg_pf_draft: 'pas du json' }, serveur: [] },
  { nom: 'sans session', op: 'produit:brouillonLire', session: null, staff: null, base: {}, serveur: [] },
  { nom: 'écrire', op: 'produit:brouillonEcrire', args: [{ ts: 1700000000000, nom: 'Robe', photos: ['data:image/png;base64,AAAA'] }], session: SESSION, staff: STAFF,
    base: { elg_pf_draft: { 'app:autre': { ts: 3 } } }, serveur: [] },
  { nom: 'écrire sans droit d’ajout', op: 'produit:brouillonEcrire', args: [{ ts: 1 }], session: SESSION, staff: STAFF, droits: ['products:edit'], base: {}, observer: ['elg_pf_draft'], serveur: [] },
  { nom: 'écrire rien', op: 'produit:brouillonEcrire', args: ['texte'], session: SESSION, staff: STAFF, base: {}, observer: ['elg_pf_draft'], serveur: [] },
  { nom: 'jeter', op: 'produit:brouillonJeter', session: Object.assign({ id: 's1' }, SESSION), staff: STAFF, base: { elg_pf_draft: { 'app:s1': { ts: 4 }, 'app:s2': { ts: 5 } } }, serveur: [] },
  { nom: 'jeter sans brouillon', op: 'produit:brouillonJeter', session: SESSION, staff: STAFF, base: {}, observer: ['elg_pf_draft'], serveur: [] },
  // produit:videoLancer / videoReessayer (et le suivi de fond : une ronde à 8 s, d'où les attentes de 9 s)
  ...(() => {
    const H = 4102444800000, IMG = 'https://photos.sandriza.com/products/2026/face.webp';
    const F = (json, si, status) => ({ fichier: 'fal-proxy.php', json, si, status });
    const LANCE = F({ ok: true, id: 'req1', etat_url: 'https://queue.fal.run/e1', resultat_url: 'https://queue.fal.run/r1' }, { geste: 'video_produit' });
    const V = (nom, args, serveur, extra) => Object.assign({ nom, op: 'produit:videoLancer', args, session: SESSION, staff: STAFF, droits: true, horloge: H,
      base: {}, observer: ['elg_videos_ia'], serveur }, extra || {});
    return [
      V('sans session', ['p1', IMG, 0.42], [], { session: null, staff: null }),
      V('sans droit', ['p1', IMG, 0.42], [], { droits: false }),
      V('sans produit', ['', IMG, 0.42], []),
      V('photo absente', ['p1', 'http://x/a.jpg', 0.42], []),
      V('déjà en cours', ['p1', IMG, 0.42], [], { base: { elg_videos_ia: { p1: { etat: 'en_cours', depuis: H } } } }),
      V('avertissement (déjà 2 vidéos)', ['p1', IMG, 0.42], [F({ ok: false, avertir: true, deja: 2, deja_cout: 0.84 })]),
      V('limite atteinte', ['p1', IMG, '0.42', true], [F({ ok: false, limite: true })]),
      V('prix changé', ['p1', IMG, 0.42], [F({ ok: false, motif: 'prix_change', prixReel: 0.5, prixAnnonce: 0.42 })]),
      V('relais illisible', ['p1', IMG, null], [F(null, undefined, 502)]),
      V('refus du relais', ['p1', IMG, 'abc'], [F({ ok: false, motif: 'quota', error: 'x'.repeat(300) })]),
      V('lancée, puis prête et rapatriée', ['p1', IMG, 0.42],
        [LANCE, F({ ok: true, etat: 'COMPLETED' }, { file: 'etat' }), F({ ok: true, url: 'https://photos.sandriza.com/videos/p1/v.mp4', octets: 1234 }, { file: 'video' })], { attente: 9000 }),
      V('lancée, encore en file', ['p1', IMG, 0.42], [LANCE, F({ ok: true, etat: 'IN_QUEUE', position: 3 }, { file: 'etat' })], { attente: 9000 }),
      V('lancée, échouée chez fal.ai', ['p1', IMG, 0.42], [LANCE, F({ ok: true, etat: 'FAILED' }, { file: 'etat' })], { attente: 9000 }),
      V('lancée, rapatriement raté', ['p1', IMG, 0.42], [LANCE, F({ ok: true, etat: 'COMPLETED' }, { file: 'etat' }), F({ ok: false, motif: 'r2', error: 'quota' }, { file: 'video' })], { attente: 9000 }),
      V('réessayer : sans droit', ['p1'], [], { op: 'produit:videoReessayer', droits: false }),
      V('réessayer : rien à rapatrier', ['p1'], [], { op: 'produit:videoReessayer', base: { elg_videos_ia: { p1: { etat: 'echec', rapatriable: false } } } }),
      V('réessayer : relancé puis prêt', ['p1'], [F({ ok: true, etat: 'COMPLETED' }, { file: 'etat' }), F({ ok: true, url: 'https://photos.sandriza.com/videos/p1/w.mp4' }, { file: 'video' })],
        { op: 'produit:videoReessayer', attente: 9000, base: { elg_videos_ia: { p1: { etat: 'echec', rapatriable: true, etatUrl: 'https://queue.fal.run/e1', resultatUrl: 'https://queue.fal.run/r1', essaisRap: 10, erreur: 'x', depuis: 1 } } } }),
    ];
  })(),
  // produit:videoEtat / videoOublier
  { nom: 'aucune vidéo', op: 'produit:videoEtat', args: ['p1'], session: SESSION, staff: STAFF, base: {}, serveur: [] },
  { nom: 'vidéo prête', op: 'produit:videoEtat', args: ['p1'], session: SESSION, staff: STAFF,
    base: { elg_videos_ia: { p1: { etat: 'prete', url: 'https://v/p1.mp4', depuis: 1700000000000 }, p2: { etat: 'en_cours', position: 0 } } }, serveur: [] },
  { nom: 'vidéo en file (position 0)', op: 'produit:videoEtat', args: ['p2'], session: SESSION, staff: STAFF,
    base: { elg_videos_ia: { p2: { etat: 'en_cours', position: 0, rapatriable: 1, erreur: '' } } }, serveur: [] },
  { nom: 'sans droit', op: 'produit:videoEtat', args: ['p1'], session: SESSION, staff: STAFF, droits: ['products'], base: {}, serveur: [] },
  { nom: 'oublier une vidéo prête', op: 'produit:videoOublier', args: ['p1'], session: SESSION, staff: STAFF,
    base: { elg_videos_ia: { p1: { etat: 'prete' }, p2: { etat: 'en_cours' } } }, serveur: [] },
  { nom: 'oublier une vidéo en cours : refusé', op: 'produit:videoOublier', args: ['p2'], session: SESSION, staff: STAFF,
    base: { elg_videos_ia: { p2: { etat: 'en_cours' } } }, serveur: [] },
  { nom: 'oublier sans rien', op: 'produit:videoOublier', args: [''], session: SESSION, staff: STAFF, base: {}, observer: ['elg_videos_ia'], serveur: [] },
  // produit:lire
  { nom: 'sans session', op: 'produit:lire', args: ['prod_001'], session: null, staff: null, base: BASE, serveur: [] },
  { nom: 'sans droit', op: 'produit:lire', args: ['prod_001'], session: SESSION, staff: STAFF, droits: ['orders'], base: BASE, serveur: [] },
  { nom: 'par inventory seulement, stock nettoyé', op: 'produit:lire', args: ['prod_001'], session: SESSION, staff: STAFF, droits: ['inventory'], base: BASE, serveur: [] },
  { nom: 'id vide : fiche neuve', op: 'produit:lire', args: [''], session: SESSION, staff: STAFF, base: BASE, serveur: [] },
  { nom: 'introuvable', op: 'produit:lire', args: ['prod_999'], session: SESSION, staff: STAFF, base: BASE, serveur: [] },
  { nom: 'id numérique', op: 'produit:lire', args: [2], session: SESSION, staff: STAFF, base: { elg_products: [{ id: '2', name: 'x' }] }, serveur: [] },
  { nom: 'magasin vide', op: 'produit:lire', args: ['prod_001'], session: SESSION, staff: STAFF, base: {}, serveur: [] },
  // produit:sku
  { nom: 'prochain numéro libre (trou)', op: 'produit:sku', args: ['manteaux'], session: SESSION, staff: STAFF, base: BASE, serveur: [] },
  { nom: 'catégorie sans code', op: 'produit:sku', args: ['chaussures'], session: SESSION, staff: STAFF, base: BASE, serveur: [] },
  { nom: 'catégories absentes : les défauts sont posés', op: 'produit:sku', args: ['robes'], session: SESSION, staff: STAFF, base: { elg_products: [P2] }, observer: ['elg_inv_cats'], serveur: [] },
  { nom: 'catégorie vide', op: 'produit:sku', args: [null], session: SESSION, staff: STAFF, base: BASE, serveur: [] },
  { nom: 'sans droit', op: 'produit:sku', args: ['robes'], session: SESSION, staff: STAFF, droits: [], base: BASE, serveur: [] },
  // produit:modeles
  { nom: 'modèles et clé', op: 'produit:modeles', session: SESSION, staff: STAFF, base: BASE, serveur: [] },
  { nom: 'rien de configuré', op: 'produit:modeles', session: SESSION, staff: STAFF, droits: ['inventory:add'], base: {}, serveur: [] },
  { nom: 'liste illisible', op: 'produit:modeles', session: SESSION, staff: STAFF, base: { elg_model_photos: '{pas du json' }, serveur: [] },
  { nom: 'sans droit', op: 'produit:modeles', session: SESSION, staff: STAFF, droits: ['products'], base: BASE, serveur: [] },
  // produit:ajustement
  { nom: 'retours dans les deux sens (seuil 2)', op: 'produit:ajustement', args: ['prod_001'], session: SESSION, staff: STAFF, base: BASE, serveur: [] },
  { nom: 'tailles numériques', op: 'produit:ajustement', args: ['prod_002'], session: SESSION, staff: STAFF, base: BASE, serveur: [] },
  { nom: 'produit introuvable', op: 'produit:ajustement', args: ['prod_404'], session: SESSION, staff: STAFF, base: BASE, serveur: [] },
  { nom: 'sans retours ni politique', op: 'produit:ajustement', args: ['prod_003'], session: SESSION, staff: STAFF, base: { elg_products: [P3] }, serveur: [] },
  { nom: 'politique illisible', op: 'produit:ajustement', args: ['prod_001'], session: SESSION, staff: STAFF, base: Object.assign({}, BASE, { elg_return_address: '{oups' }), serveur: [] },
  // produit:nip
  { nom: 'sans session', op: 'produit:nip', args: ['1234'], session: null, staff: null, serveur: [] },
  { nom: 'NIP valide', op: 'produit:nip', args: ['1234'], session: SESSION, staff: STAFF, serveur: [T('fee_pin_check', { ok: true, valide: true, exige: true, restant: 5 })] },
  { nom: 'NIP faux', op: 'produit:nip', args: [4321], session: SESSION, staff: STAFF, serveur: [T('fee_pin_check', { ok: true, valide: false, exige: true, restant: 2 })] },
  { nom: 'NIP bloqué', op: 'produit:nip', args: ['0000'], session: SESSION, staff: STAFF, serveur: [T('fee_pin_check', { ok: false, motif: 'bloque', minutes: 15 })] },
  { nom: 'NIP bloqué sans minutes', op: 'produit:nip', args: ['0000'], session: SESSION, staff: STAFF, serveur: [T('fee_pin_check', { ok: false, motif: 'bloque' })] },
  { nom: 'refus non motivé', op: 'produit:nip', args: [null], session: SESSION, staff: STAFF, serveur: [T('fee_pin_check', { ok: false })] },
  { nom: 'panne du serveur', op: 'produit:nip', args: ['1'], session: SESSION, staff: STAFF, serveur: [T('fee_pin_check', { error: 'base' }, 500)] },
  // produit:photosVerrou (le verrou vu du serveur ; la file locale des générations relève de l'étape 3)
  { nom: 'sans session', op: 'produit:photosVerrou', args: ['prod_001'], session: null, staff: null, serveur: [] },
  { nom: 'sans produit', op: 'produit:photosVerrou', args: [''], session: SESSION, staff: STAFF, serveur: [] },
  { nom: 'tenu sur un autre poste', op: 'produit:photosVerrou', args: ['prod_001'], session: SESSION, staff: STAFF,
    serveur: [T('gen_verrou_liste', { ok: true, verrous: { prod_001: { par: 'marie', etape: '3/11 · Téléchargement du modèle' } } })] },
  { nom: 'tenu, sans nom ni étape', op: 'produit:photosVerrou', args: ['prod_001'], session: SESSION, staff: STAFF,
    serveur: [T('gen_verrou_liste', { ok: true, verrous: { prod_001: {} } })] },
  { nom: 'libre', op: 'produit:photosVerrou', args: ['prod_001'], session: SESSION, staff: STAFF, serveur: [T('gen_verrou_liste', { ok: true, verrous: {} })] },
  { nom: 'serveur en panne', op: 'produit:photosVerrou', args: ['prod_001'], session: SESSION, staff: STAFF, serveur: [T('gen_verrou_liste', { error: 'base' }, 500)] },
  { nom: 'réponse refusée', op: 'produit:photosVerrou', args: ['prod_001'], session: SESSION, staff: STAFF, serveur: [T('gen_verrou_liste', { ok: false })] },
  // produit:nipExige
  { nom: 'sans session', op: 'produit:nipExige', session: null, staff: null, serveur: [] },
  { nom: 'exigé', op: 'produit:nipExige', session: SESSION, staff: STAFF, serveur: [T('fee_pin_etat', { ok: true, exige: true })] },
  { nom: 'pas exigé', op: 'produit:nipExige', session: SESSION, staff: STAFF, serveur: [T('fee_pin_etat', { ok: true })] },
  { nom: 'réponse sans ok', op: 'produit:nipExige', session: SESSION, staff: STAFF, serveur: [T('fee_pin_etat', { exige: true })] },
  { nom: 'panne', op: 'produit:nipExige', session: SESSION, staff: STAFF, serveur: [T('fee_pin_etat', { error: 'x' }, 502)] },
  // produit:couts
  { nom: 'sans session', op: 'produit:couts', args: [['p1']], session: null, staff: null, serveur: [] },
  { nom: 'sans droit', op: 'produit:couts', args: [['p1']], session: SESSION, staff: STAFF, droits: ['orders'], serveur: [] },
  { nom: 'par products:edit seulement', op: 'produit:couts', args: [['p1', 'p2']], session: SESSION, staff: STAFF, droits: ['products:edit'],
    serveur: [{ fichier: 'fal-proxy.php', action: 'couts', json: { ok: true, couts: { p1: { total: 0.13 } } } }] },
  { nom: 'un seul id, nombre', op: 'produit:couts', args: [42], session: SESSION, staff: STAFF, droits: true,
    serveur: [{ fichier: 'fal-proxy.php', action: 'couts', json: { ok: true } }] },
  { nom: 'ids vides et doublons nuls', op: 'produit:couts', args: [['', null, 'p3', 0]], session: SESSION, staff: STAFF, droits: true,
    serveur: [{ fichier: 'fal-proxy.php', action: 'couts', json: { ok: true, couts: {} } }] },
  { nom: 'refus du relais', op: 'produit:couts', args: [['p1']], session: SESSION, staff: STAFF, droits: true,
    serveur: [{ fichier: 'fal-proxy.php', action: 'couts', json: { ok: false, error: 'droit' } }] },
  { nom: 'relais en panne (réponse illisible)', op: 'produit:couts', args: [['p1']], session: SESSION, staff: STAFF, droits: true,
    serveur: [{ fichier: 'fal-proxy.php', action: 'couts', status: 500, json: null }] },
];
