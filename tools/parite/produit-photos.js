'use strict';
/* Scénarios de parité — les opérations photo de la fiche (relais fal simulé : aucun appel payant). */
const SESSION = { token: 'jeton-banc', staffId: 's1', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca' };
const IMG = 'https://photos.sandriza.com/products/2026/face.webp';
const FAL = (json, status, extra) => Object.assign({ fichier: 'fal-proxy.php', json, status }, extra || {});
const { uni: UNI, bruit: BRUIT, tissu: TISSU } = require('./images-banc.json');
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
