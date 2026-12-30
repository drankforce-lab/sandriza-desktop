'use strict';
/* LA PHOTO RECOPIÉE À L'ENREGISTREMENT RESTE CONNUE DE LA CABINE (2026-12-29) — la vraie routine d'enregistrement, un faux serveur qui juge comme le vrai :
   la face et le dos écrits doivent être au registre, par l'empreinte de leurs octets. */
const PE = require('../src/moteur/produits-ecriture'), { Magasin } = require('../src/moteur/magasin'), crypto = require('crypto');
let ko = 0, n = 0; const v = (nom, c, d) => { n++; if (!c) { ko++; console.log('  ✗ ' + nom + ' → ' + JSON.stringify(d)); } };
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex'), PH = (x) => 'https://photos.sandriza.com/phototheque/' + x + '.webp', du = (b) => 'data:image/webp;base64,' + b.toString('base64');
async function essai(fiche, avantMaj) {
  const nuage = {}, registre = new Set(), adr = [], ecrits = []; let k = 0;
  ['face', 'dos', 'cote'].forEach((x) => { nuage[PH(x)] = Buffer.from('octets de ' + x + '.'.repeat(80)); }); registre.add(sha(nuage[PH('face')])); registre.add(sha(nuage[PH('dos')]));
  const mg = new Magasin(); mg.set('elg_products', JSON.stringify([{ id: 'p1', name: 'Poncho', category: 'manteaux', image: 'https://photos.sandriza.com/products/vieux.webp', sizes: ['TU'], colors: ['brun'], stock: {} }]));
  const ctx = { magasin: mg, etat: {}, avis: () => {}, maintenant: () => 1798000000000, aleatoire: Math.random, droit: async () => true, session: async () => ({}), jeton: async () => 'j', effets: new Proxy({}, { get: () => () => {} }),
    images: { compresser: async (d) => du(Buffer.concat([Buffer.from('compresse '), Buffer.from(d.slice(d.indexOf(',') + 1), 'base64')])) },
    turso: async (op, c) => { if (op !== 'upsert' || c.table !== 'products') return { ok: true }; const f = JSON.parse(c.data); ecrits.push(f);
      for (const u of [f.image, f.photoDos].filter(Boolean)) if (!registre.has(sha(nuage[u] || Buffer.alloc(0)))) throw Object.assign(new Error('cabine_requise'), { status: 409, data: { error: 'cabine_requise', motif: 'photos_non_studio' } }); return { ok: true }; },
    post: async (u, c) => { if (/r2-upload/.test(u)) { if (c.action === 'fetch') return { json: { ok: true, dataUrl: du(nuage[c.url]) } }; if (c.action) return { json: { ok: true } }; const url = 'https://photos.sandriza.com/products/n' + (++k) + '.webp'; nuage[url] = Buffer.from(c.data, 'base64'); return { json: { ok: true, url } }; }
      if (/cabineFiliation/.test(u)) { adr.push(c.parent); const e = /^[0-9a-f]{64}$/.test(c.parent) ? c.parent : sha(nuage[c.parent] || Buffer.alloc(0)); if (!registre.has(e)) return { json: { ok: false, motif: 'parent_inconnu' } }; registre.add(sha(nuage[c.image])); return { json: { ok: true } }; }
      return { json: { ok: true } }; } };
  const r = await PE.sauvegarderFiche(ctx, 'p1', Object.assign({ name: 'Poncho', category: 'manteaux', sizes: ['TU'], colors: ['brun'] }, fiche(nuage)), { pont: true }, () => '');
  return { r, adr, ecrits };
}
(async () => {
  let t = await essai(() => ({ image: PH('face'), additionalImages: [PH('dos'), PH('cote')], photoDos: PH('dos') }));
  v('face et dos de la Photothèque : la fiche s’enregistre', t.r && t.r.ok && /products\/n/.test(t.ecrits[0].image) && /products\/n/.test(t.ecrits[0].photoDos), t);
  v('seuls la face et le dos sont déclarés', t.adr.length === 2, t.adr);
  t = await essai((n2) => { const d = du(n2[PH('dos')]); return { image: du(n2[PH('face')]), additionalImages: { libre0: d }, photoDos: d }; });
  v('photos pas encore déposées : reconnues aussi', t.r && t.r.ok && t.adr.length === 2, t);
  t = await essai(() => ({ image: PH('cote'), additionalImages: [PH('dos')], photoDos: PH('dos') })); v('une photo inconnue de la cabine reste refusée', t.r && !t.r.ok && t.r.motif === 'cabine_requise', t.r);
  console.log(ko ? '✗ ' + ko + ' / ' + n : '✓ ' + n + ' contrôles : la photo recopiée reste connue de la cabine'); process.exit(ko ? 1 : 0);
})();
