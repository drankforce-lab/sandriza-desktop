'use strict';
/* LA PASTILLE DE LA 1re COULEUR SUIT LA PHOTO PRINCIPALE (2026-12-31) — le vrai produit:enregistrer, un faux destinataire. */
const { Magasin } = require('../src/moteur/magasin'), PE = require('../src/moteur/domaines/produit-enregistrer');
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + JSON.stringify(d))); if (!c) ko++; };
(async () => {
  const H = 'https://exemple.test/', envoyer = async (plus) => {
    const m = new Magasin(); let recu = null; m.set('elg_products', JSON.stringify([{ id: 'P1', name: 'Bague', category: 'accessoires', sku: 'ACC-000002', image: H + 'vieille.jpg' }]));
    const ctx = { magasin: m, etat: {}, session: async () => ({ id: 'x' }), droit: async () => true, maintenant: () => Date.now(), verrous: { prendre: async () => ({ ok: true, obtenu: true }), arreterRenouvellement() {} },
      post: async () => ({ json: { ok: true }, httpOk: true, status: 200 }), turso: async () => ({}), sauvegarderFiche: async (i, f) => { recu = JSON.parse(JSON.stringify(f)); return { ok: false, motif: 'banc' }; } };
    const r = await PE['produit:enregistrer'](ctx, 'P1', Object.assign({ name: 'Bague', price: 10.99, acquisitionCost: 2, weight: 0.1, category: 'accessoires', image: H + 'neuve.png', sizes: ['TU'], colors: ['OR'], stock: { 'TU-OR': 1 } }, plus));
    return recu || { refus: r };
  };
  const a = await envoyer({ colorVariants: { OR: { main: H + 'vieille.jpg' } } });
  v('une couleur : la photo cachée de l’import part, la nouvelle reste', a.image === H + 'neuve.png' && a.colorVariants && !a.colorVariants.OR, a);
  const b = await envoyer({ colors: ['OR', 'ARGENT'], colorVariants: { OR: { main: H + 'vieille.jpg' }, ARGENT: { main: H + 'argent.jpg' } } });
  v('deux couleurs : la 2e garde SA photo', b.colorVariants && !b.colorVariants.OR && b.colorVariants.ARGENT.main === H + 'argent.jpg', b);
  console.log(ko ? '✗ ' + ko + ' faute(s)' : '✓ PHOTO PAR COULEUR : tout est juste'); process.exit(ko ? 1 : 0);
})();
