'use strict';
/* Scénarios de parité — les opérations photo de la fiche (relais fal simulé : aucun appel payant). */
const SESSION = { token: 'jeton-banc', staffId: 's1', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca' };
const IMG = 'https://photos.sandriza.com/products/2026/face.webp';
const FAL = (json, status, extra) => Object.assign({ fichier: 'fal-proxy.php', json, status }, extra || {});
const { uni: UNI, bruit: BRUIT, tissu: TISSU, bleu: BLEU } = require('./images-banc.json');
const S = (op, nom, args, serveur, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, serveur }, extra || {});

module.exports = [
  // produit:detourer (le détourage de la dernière image est gardé : l'ordre des scénarios compte, des deux côtés pareil)
  S('produit:detourer', 'sans session', [UNI, 'studio'], [], { session: null, staff: null }),
  S('produit:detourer', 'sans droit', [UNI, 'studio'], [], { droits: ['products'] }),
  S('produit:detourer', 'sans photo', ['', 'studio'], []),
  S('produit:detourer', 'fond uni, décor studio', [UNI, 'studio'], []),
  S('produit:detourer', 'même photo, autre décor (gardée)', [UNI, 'jardin'], []),
  S('produit:detourer', 'décor inconnu : studio', [UNI, 'lune'], []),
  S('produit:detourer', 'fond non uni : refusé', [BRUIT, 'plage'], []),
  S('produit:detourer', 'image invalide', ['data:image/png;base64,AAAA', 'studio'], []),
  // produit:grosPlanZone
  S('produit:grosPlanZone', 'sans session', [UNI], [], { session: null, staff: null }),
  S('produit:grosPlanZone', 'sans droit', [UNI], [], { droits: ['products'] }),
  S('produit:grosPlanZone', 'petite photo', [UNI], []),
  S('produit:grosPlanZone', 'zone trouvée', [TISSU], []),
  S('produit:grosPlanZone', 'photo bruitée', [BRUIT], []),
  S('produit:grosPlanZone', 'photo R2 relue', ['https://photos.sandriza.com/products/2026/zone-a.webp'], [{ fichier: 'r2-upload.php', action: 'fetch', json: { ok: true, dataUrl: UNI } }]),
  S('produit:grosPlanZone', 'photo R2 introuvable', ['https://photos.sandriza.com/products/2026/zone-b.webp'], [{ fichier: 'r2-upload.php', action: 'fetch', json: { ok: false, error: 'absent' } }]),
  S('produit:grosPlanZone', 'pas une image', ['http://x/a.jpg'], []),
  S('produit:grosPlanZone', 'image illisible', ['data:image/png;base64,AAAA'], []),
  // produit:grosPlan (le rangement en photothèque est un effet comparé ; aucun appel payant)
  ...(() => {
    const Z = { x: 50, y: 60, c: 100 }, BASE = { elg_products: [{ id: 'prod_001', name: 'Chandail Kamouraska' }] };
    const KON = (json, status) => FAL(json, status, { si: { modele: 'fal-ai/flux-pro/kontext' } });
    const ESR = (json, status) => FAL(json, status, { si: { modele: 'fal-ai/esrgan' } });
    const G = (nom, args, serveur, extra) => S('produit:grosPlan', nom, args, serveur, Object.assign({ effets: true, base: BASE }, extra || {}));
    const MOD = KON({ ok: false, motif: 'fal', error: 'content_policy_violation: flagged (sexual)' }, 422);
    return [
      G('sans session', [TISSU, Z, false, 'prod_001'], [], { session: null, staff: null }),
      G('sans droit', [TISSU, Z, false, 'prod_001'], [], { droits: ['products'] }),
      G('recadrage seul', [TISSU, Z, false, 'prod_001'], []),
      G('recadrage, zone absente', [TISSU, null, false, ''], []),
      G('agrandi ×4', [TISSU, Z, true, 'prod_001', 0.002], [ESR({ ok: true, image: TISSU })]),
      G('agrandissement refusé', [TISSU, Z, true, 'prod_001'], [ESR({ ok: false, motif: 'plafond', error: 'Plafond atteint' }, 402)]),
      G('agrandissement : prix changé', [TISSU, Z, true, 'prod_001', 0.002], [ESR({ ok: false, motif: 'prix_change', prixReel: 0.003, prixAnnonce: 0.002 }, 409)]),
      G('agrandi : image illisible', [TISSU, Z, true, 'prod_001'], [ESR({ ok: true, image: 'data:image/png;base64,AAAA' })]),
      G('pro : macro et couleur ramenée', [TISSU, Z, 'pro', 'prod_001', 0.04], [KON({ ok: true, image: UNI })]),
      G('pro : filtre de contenu, repli agrandi', [TISSU, Z, 'pro', 'prod_001', 0.04], [MOD, ESR({ ok: true, image: TISSU })]),
      G('pro : filtre, puis agrandissement raté', [TISSU, Z, 'pro', 'prod_001', 0.04], [MOD, ESR({ ok: false, error: 'esrgan en panne' }, 500)]),
      G('pro : refus', [TISSU, Z, 'pro', 'prod_001'], [KON({ ok: false, motif: 'plafond', error: 'Plafond atteint' }, 402)]),
      G('pro : prix changé', [TISSU, Z, 'pro', 'prod_001', 0.04], [KON({ ok: false, motif: 'prix_change', prixReel: 0.05, prixAnnonce: 0.04 }, 409)]),
      G('pro : relais illisible', [TISSU, Z, 'pro', 'prod_001'], [KON(null, 502)]),
      G('photo R2 relue, produit inconnu', ['https://photos.sandriza.com/products/2026/gp-a.webp', Z, false, 'prod_zz'], [{ fichier: 'r2-upload.php', action: 'fetch', json: { ok: true, dataUrl: TISSU } }]),
      G('photo illisible', ['data:image/png;base64,AAAA', Z, false, 'prod_001'], []),
    ];
  })(),
  // produit:teinter
  S('produit:teinter', 'sans session', [BLEU, 'rouge'], [], { session: null, staff: null }),
  S('produit:teinter', 'sans droit', [BLEU, 'rouge'], [], { droits: ['products'] }),
  S('produit:teinter', 'sans photo', ['', 'rouge'], []),
  S('produit:teinter', 'sans couleur', [BLEU, '  '], []),
  S('produit:teinter', 'teinte rouge', [BLEU, 'Rouge'], []),
  S('produit:teinter', 'teinte achromatique (noir)', [BLEU, 'noir'], []),
  S('produit:teinter', 'couleur inconnue', [BLEU, 'licorne'], []),
  S('produit:teinter', 'couleur en dégradé', [BLEU, 'multicolore'], []),
  S('produit:teinter', 'couleur ajoutée par la boutique', [BLEU, 'saumon fumé'], [], { base: { elg_inv_meta: { customColors: { 'saumon fumé': '#e8967a' } } } }),
  S('produit:teinter', 'image illisible', ['data:image/png;base64,AAAA', 'rouge'], []),
  // produit:photoIa (essayage virtuel ; relais simulé)
  ...(() => {
    const MOD = [{ id: 'm1', name: 'Léa', image: 'https://photos.sandriza.com/modeles/lea.webp' }, { id: 'm2', name: 'Sans photo' }];
    const B = { elg_fal_key: 'cle-banc', elg_model_photos: MOD };
    const VT = (json, status) => FAL(json, status, { si: { modele: 'fal-ai/idm-vton' } });
    const P = (nom, args, serveur, extra) => S('produit:photoIa', nom, args, serveur, Object.assign({ base: B }, extra || {}));
    return [
      P('sans session', [BLEU, 'm1'], [], { session: null, staff: null }),
      P('sans droit', [BLEU, 'm1'], [], { droits: ['products'] }),
      P('clé absente', [BLEU, 'm1'], [], { base: { elg_model_photos: MOD } }),
      P('clé faite d’espaces', [BLEU, 'm1', 'upper_body'], [], { base: { elg_fal_key: '   ', elg_model_photos: MOD } }),
      P('sans vêtement', ['', 'm1'], []),
      P('modèle inconnu', [BLEU, 'm9'], []),
      P('modèle sans photo', [BLEU, 'm2'], []),
      P('photo générée et normalisée', [BLEU, 'm1', 'upper_body', '  Chandail  '], [VT({ ok: true, image: TISSU })]),
      P('catégorie inconnue', [BLEU, 'm1', 'chapeaux'], [VT({ ok: true, image: BLEU })]),
      P('résultat sans image', [BLEU, 'm1'], [VT({ ok: true })]),
      P('plafond', [BLEU, 'm1'], [VT({ ok: false, motif: 'plafond', error: 'Plafond atteint' }, 402)]),
      P('relais illisible', [BLEU, 'm1'], [VT(null, 502)]),
      P('image illisible : rendue telle quelle', [BLEU, 'm1'], [VT({ ok: true, image: 'data:image/png;base64,AAAA' })]),
    ];
  })(),
  // produit:fonds
  S('produit:fonds', 'sans session', [], [], { session: null, staff: null }),
  S('produit:fonds', 'sans droit', [], [], { droits: ['products'] }),
  S('produit:fonds', 'les décors', [], []),
  // produit:mesureMasque
  S('produit:mesureMasque', 'sans session', [IMG, 'haut'], [], { session: null, staff: null }),
  S('produit:mesureMasque', 'sans droit', [IMG, 'haut'], [], { droits: ['products'] }),
  S('produit:mesureMasque', 'droit inventaire seulement', [IMG, 'bas'], [FAL({ ok: true, image: 'data:image/png;base64,QQ==' })], { droits: ['inventory:add'] }),
  S('produit:mesureMasque', 'photo non https', ['http://x/a.jpg'], []),
  S('produit:mesureMasque', 'masque rendu (robe)', [IMG, 'robe'], [FAL({ ok: true, image: 'data:image/png;base64,QQ==' })]),
  S('produit:mesureMasque', 'quoi inconnu : le haut', ['data:image/png;base64,QQ==', 'chapeau'], [FAL({ ok: true, image: 'https://fal.media/m.png' })]),
  S('produit:mesureMasque', 'réponse sans image', [IMG], [FAL({ ok: true })]),
  S('produit:mesureMasque', 'plafond atteint', [IMG], [FAL({ ok: false, motif: 'plafond', error: 'Plafond de dépense atteint', budget: { reste: 0 } }, 402)]),
  S('produit:mesureMasque', 'prix changé', [IMG], [FAL({ ok: false, motif: 'prix_change', prixReel: 0.01, prixAnnonce: 0.005 }, 409)]),
  S('produit:mesureMasque', 'relais : page d’erreur', [IMG], [FAL(null, 502, { brut: '<html>Bad gateway</html>' })]),
  S('produit:mesureMasque', 'relais : JSON null', [IMG], [FAL(null, 200)]),
];
