'use strict';
/* UN CRÉDIT PAR PHOTO (2026-12-27, sa règle) — le vrai importphotos:studioUn, Studio simulé : un résultat REFUSÉ au contrôle
   ne relance JAMAIS une génération tout seul, même dans un ancien lot où « Refaire si refusée » était coché. Aucun crédit. */
const ST = require('../src/moteur/domaines/studio'), IP = require('../src/moteur/domaines/import-photos');
let n = 0, ko = 0, lot; const paliers = [];
const v = (nom, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + nom + (c ? '' : ' → ' + JSON.stringify(d))); if (!c) ko++; };
const IMG = 'data:image/png;base64,AAAA';
ST['studio:traiter'] = async (ctx, s) => { n++; paliers.push(s.palier); return { ok: true, image: IMG }; };
ST['studio:enregistrer'] = async () => ({ ok: true, photo: { id: 'r' + n, code: 'R', apercu: IMG } });
ST['studio:teinte'] = async () => ({ ok: true, teinte: 0, meme: true });
const o = { lots: [] };
for (const [k, f] of Object.entries({ garde: (ctx, f) => f(), lire: () => o, trouver: (x, id) => x.lots.find((l) => l.id === id), ecrire: () => {}, jpegDe: async () => IMG,
  demander: async () => ({ ok: true, cout: 0.01, s: { restesMannequin: true, natureChangee: true, motifFidele: false, silhouetteChangee: true, formeConservee: 40, anomalie: true, boite: [10, 10, 90, 90] } }) })) {
  if (!IP.interne || typeof IP.interne[k] !== 'function') { console.log('✗ interne.' + k + ' introuvable'); process.exit(1); }
  IP.interne[k] = f;
}
const ctx = { etat: {}, droit: async () => true, session: async () => ({ id: 'x' }), maintenant: () => Date.now(), magasin: { get: () => null, set() {}, del() {} },
  images: { finirFantome: async (d) => ({ image: d }), versJpeg: async (d) => d, normaliser: async (d) => d,
    executer: async () => ({ largeur: 1572, hauteur: 2048, transparent: false, fondUni: 100, vide: false, coupe: false, hauteurRel: 80, largeurRel: 80, nettete: 9, netteteOrig: 9, oL: 2000, oH: 3000 }) } };
(async () => {
  for (const geste of ['fantome', 'plat', 'humain']) {
    n = 0; paliers.length = 0;
    lot = { id: 'L', etape: 'studio', groupes: [{ id: 'g', nom: 'Châle', genre: 'vetement' }], studio: { fond: 'blanc', reprise: true },
      photos: [{ id: 'p', nom: 'a.jpg', groupe: 'g', role: 'face', apercu: IMG, analyse: {}, studio: { geste, propose: geste, palier: 'standard', etat: 'a_faire', essais: 0, prixUnite: 0.07 } }] };
    o.lots = [lot];
    const r = await require('../src/moteur/domaines/import-photos-studio')['importphotos:studioUn'](ctx, 'L', 'p', '');
    v(geste + ' : refusée au contrôle, UNE génération, en 1K, et la photo attend la décision',
      r.ok && r.photo.studio.qc.verdict === 'non' && n === 1 && paliers[0] === 'standard' && !r.photo.studio.choix && lot.coutStudio < 0.1, { n, paliers, r });
  }
  console.log(ko ? '✗ UN CRÉDIT : ' + ko + ' faute(s)' : '✓ UN CRÉDIT PAR PHOTO : tout est juste'); process.exit(ko ? 1 : 0);
})();
