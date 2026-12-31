'use strict';
/* BIJOUX ET ACCESSOIRES À L'IMPORTATION, ET LA 3D SANS DOS (2026-12-31) — vrais modules, services simulés : aucun crédit, aucun navigateur. */
const vm = require('vm');
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + String(JSON.stringify(d)).slice(0, 500))); if (!c) ko++; };
const { Magasin } = require('../src/moteur/magasin'), I = require('../src/moteur/domaines/import-photos-studio').interne, GN = require('../src/moteur/generations');
const D = 'data:image/png;base64,', ORIG = D + 'T1JJRw==', RENDU = D + 'UkVORFU=';
(async () => {
  const P = (a, role) => I.proposer({ role: role || 'face', analyse: a }, null).geste;
  v('bijou sur présentoir → Bijou HD', P({ genre: 'bijou', type: 'bague', fond: 'encombre' }) === 'bijou');
  v('sac sur fond uni → Bijou HD', P({ genre: 'accessoire', type: 'sac', fond: 'uni' }) === 'bijou');
  v('foulard (imprimé) → détourage, comme avant', P({ genre: 'accessoire', type: 'foulard', fond: 'uni' }) === 'detourage');
  v('déjà sur fond blanc → rien de payant', P({ genre: 'bijou', type: 'bague', fond: 'blanc' }) === 'aucun');
  v('vêtement sur mannequin : inchangé', P({ genre: 'vetement', mannequin: true }) === 'fantome');
  const px = { largeur: 2048, hauteur: 2731, fondUni: 100, hauteurRel: 60, largeurRel: 80, nettete: 9, netteteOrig: 9, oL: 800, oH: 800 };
  const vu = { ok: true, v: { formeConservee: 99, bordsPropres: true, couleurFidele: true, motifFidele: true, boite: [10, 10, 90, 90] } };
  const q = I.juger(px, { ok: true, meme: true }, vu, null, 'bijou', null);
  v('même parfait, un bijou se compare avant d’être accepté', q.verdict !== 'ok' && q.controles.some((c) => c.cle === 'integrite'), q);
  // la fiche (import fournisseur)
  const envois = [], m = new Magasin(); m.set('elg_products', JSON.stringify([{ id: 'B1', name: 'Bague', category: 'accessoires', sku: 'ACC-1', image: 'https://x.test/a.jpg' }, { id: 'V1', name: 'Robe', category: 'robes', image: 'https://x.test/b.jpg' }]));
  const ctx = { magasin: m, etat: {}, session: async () => ({ id: 'x' }), droit: async () => true, maintenant: () => Date.now(),
    images: { bijouPreparer: async () => ({ image: ORIG }), bijouAccorder: async (d, r) => ({ image: r, largeur: 2048, hauteur: 2048, avant: 8, apres: 1 }), versJpeg: async (x) => x, executer: async () => px,
      tnbPreparer: async () => ({ image: D + 'QQ==' }), photoPoste: async () => ({ image: D + 'QQ==' }) },
    post: async (ch, c) => { envois.push([ch, c]); return { httpOk: true, status: 200, json: ch === 'photoroom-proxy.php' ? { ok: true, geste: 'bijou', coutMax: 0.152 } : c.modele === 'fal-ai/nano-banana-pro/edit' ? { ok: true, image: RENDU } : { ok: true, image: ORIG, id: 't1', cout: 0.65 } }; } };
  const ST = require('../src/moteur/domaines/studio'), ranges = []; ST['studio:enregistrer'] = async (c, s) => { ranges.push(s); return { ok: true, url: 'https://x.test/n.png', photo: { id: 'ph1' } }; };
  const RF = require('../src/moteur/domaines/produit-refaire');
  const pv = await RF['produit:photoVerifier'](ctx, { src: ORIG, role: 'devant', bijou: true });
  v('bijou : aucune « correction » de vêtement', pv.ok && pv.genre === 'isolee' && !pv.image, pv);
  const r = await RF['produit:photoRefaire'](ctx, { src: ORIG, role: 'devant', bijou: true, nom: 'Bague ouverte', cle: 'imp:1', prixAnnonce: 0.152 }), gen = envois.filter((e) => e[1].modele === 'fal-ai/nano-banana-pro/edit');
  v('photo du fournisseur refaite en HD : UNE génération, rangée', r.ok && gen.length === 1 && ranges.length === 1 && ranges[0].image === RENDU, [r, gen.length]);
  v('à comparer, jamais « réussie » d’office', r.qc && r.qc.verdict !== 'ok', r.qc);
  await RF['produit:photoRefaire'](ctx, { src: RENDU, role: 'devant', bijou: true, nom: 'Bague', prixAnnonce: 0.152, qc: { controles: [{ cle: 'forme', r: 'non', v: { manque: true } }] } });
  const g2 = envois.filter((e) => e[1].modele === 'fal-ai/nano-banana-pro/edit')[1];
  v('refaire nomme le défaut refusé', g2 && /a part of the piece was missing/.test(g2[1].entree.prompt), g2 && g2[1].entree.prompt.slice(0, 200));
  const pr = await RF['produit:photoRefaire'](ctx, { src: D + 'QUFB', role: 'devant', bijou: true, prixAnnonce: 0.1 }); v('prix changé : rien ne part', pr.motif === 'prix_change', pr);
  // la 3D
  envois.length = 0; const a = await GN.tnb3dLancer(ctx, ORIG, 'B1', false, '', 0.65), e3 = envois.find((e) => e[1].devant);
  v('accessoire sans dos : lancé, et dit au serveur', a.ok && e3 && e3[1].sansDos === true && !('dos' in e3[1]), [a, e3 && Object.keys(e3[1])]);
  envois.length = 0; const b = await GN.tnb3dLancer(ctx, ORIG, 'V1', false, '', 0.65); v('vêtement sans dos : refusé, rien ne part', b.motif === 'photo_dos_absente' && !envois.length, b);
  const c = await GN.tnb3dLancer(ctx, ORIG, 'B1', false, RENDU, 0.65), e4 = envois.find((e) => e[1].devant); v('accessoire AVEC dos : la chaîne d’avant', c.ok && e4 && !!e4[1].dos && !e4[1].sansDos, c);
  // au poste : une seule étape, puis posé sur la fiche
  const pas = [], PE = require('../src/moteur/produits-ecriture'); PE.deposerSiDonnee = async () => 'https://x.test/m.glb'; PE.produitLocal = () => {};
  ctx.turso = async (op, x) => { pas.push([op, x]); return { ok: true }; }; ctx.effets = { modele3d: async (et) => { pas.push([et]); return et === 'atelier' ? { ok: true, glb: 'data:model/gltf-binary;base64,QQ==', octets: 900000, vignette: '' } : { ok: true }; } };
  ctx.avis = () => {}; const g = { id: 'g1', genre: '3d', produit: 'B1', produitNom: 'Bague', jeton: 'jeton-123456', etat: 'cours', phase: 'local', image: ORIG, dos: '', glbSource: 'https://cloud.thenewblack.ai/x.glb', etapeCourante: 2, debut: Date.now(), etapes: GN.ETAPES.map((l) => ({ lib: l, etat: 'att', t0: 0, t1: 0 })) };
  GN.G(ctx).liste = [g]; GN.BAT.ctx = ctx; await GN.battre(); for (let i = 0; i < 60 && g.etat === 'cours'; i++) await new Promise((ok) => setTimeout(ok, 50));
  v('modèle posé sur la fiche, sans projection', g.etat === 'fini' && g.modele && !pas.some((x) => /recaler|projeter|aplanir/.test(x[0])) && pas.some((x) => x[0] === 'upsert'), [g.etat, g.message, pas.map((x) => x[0])]);
  v('le message ne dit pas « null % »', !/null|undefined/.test(g.message || ''), g.message);
  // les pages rendues se lisent
  for (const f of ['produit', 'import-photos']) { const M = require('../src/fenetres/' + f + '.js'), fn = Object.values(M).find((x) => typeof x === 'function'); let h = fn({}); h = typeof h === 'string' ? h : (h && h.html) || ''; let ok = h.length > 1000;
    for (const s of h.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)) try { new vm.Script(s[1]); } catch (e) { ok = String(e); } v('page ' + f + ' lisible', ok === true, ok); }
  console.log(ko ? '✗ ' + ko + ' faute(s)' : '✓ BIJOUX À L’IMPORTATION ET 3D SANS DOS : tout est juste'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('✗ ' + e.stack); process.exit(1); });
