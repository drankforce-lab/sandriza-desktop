'use strict';
/* CORRIGER LES PHOTOS D'UNE FICHE (2026-12-29) — le vrai domaine produit-refaire ; génération, IA et images simulées, tout est COMPTÉ.
   Ce qu'il garde : une génération par demande et jamais avant le prix ni l'angle ; un rendu payé jamais repayé ; rien de gratuit qui paie. */
const R = require('../src/moteur/domaines/produit-refaire'), PH = require('../src/moteur/photos-donnees'), ST = require('../src/moteur/domaines/studio'), IP = require('../src/moteur/domaines/import-photos').interne, PE = require('../src/moteur/produits-ecriture');
let ko = 0, n = 0; const v = (nom, c, d) => { n++; if (!c) { ko++; console.log('  ✗ ' + nom + ' → ' + JSON.stringify(d)); } };
const img = (c) => 'data:image/png;base64,' + Buffer.alloc(60, c).toString('base64'), U = (x) => 'https://img.exemple.test/' + x + '.jpg';
const nuage = { [U('face')]: img(1), [U('dos')]: img(2), [U('cote')]: img(3), [U('porte')]: img(4), [U('orig')]: img(5) };
const items = [{ id: 'o', name: 'IMG_1.jpg', lotId: 'L', src: U('orig') }, { id: 'r', name: 'IMG_1-studio', lotId: 'L', src: U('x'), produitUrl: U('face') }, { id: 'p', name: 'z', src: U('porte'), decor: 'paris' }];
PH.lireAvecMemoire = () => ({ items }); PE.relireObjet = async (c, u) => { if (!nuage[u]) throw new Error('404'); return nuage[u]; };
let inconnues = [], gen = [], ia = [], ranges = 0, supprimes = [], filiation = [], angle = { vue: 'cote', detail: false }, depot = true, regard = {};
ST.interne.fantomeSuivi = async (c, image, corps, s) => { gen.push({ image, corps, s }); return { ok: true, image: img(9), transparent: true, empreinte: 'a'.repeat(64), accord: { symetrie: 0.97 } }; };
ST.interne.tnbAppel = async (c, a, x) => { filiation.push([a, x.parent]); return inconnues.indexOf(x.parent) >= 0 ? { ok: false, motif: 'parent_inconnu' } : { ok: true }; };
ST['studio:enregistrer'] = async () => (depot ? { ok: true, url: U('neuf' + (++ranges)), photo: { id: 'n' + ranges } } : { ok: true, depotDetail: 'nuage' });
ST['studio:teinte'] = async () => ({ ok: true, meme: true, teinte: 0 });
IP.demander = async (c, x) => { ia.push(x.geste); return /angle/.test(x.geste) ? { ok: true, s: angle } : { ok: true, s: Object.assign({ formeConservee: 97, plis: 'aucun', boite: [0, 0, 100, 100] }, regard) }; };
require('../src/moteur/domaines/photos')['photos:supprimer'] = async (c, id) => { supprimes.push(id); return { ok: true }; };
let mes = { symetrie: 0.7 }, droits = true, accords = [];
const ctx = { maintenant: () => Date.now(), session: async () => ({}), droit: async () => droits, etat: {}, magasin: { get: () => null }, images: { versJpeg: async (d) => d, eclaircir: async () => ({ nul: true }), accorder: async (d, o) => { accords.push(o); return mes; },
  accorderVues: async () => ({ motif: 'deja_pareilles' }), finirFantome: async (d) => ({ image: d }),
  executer: async (f) => (/fond:/.test(f) && !/netteteOrig/.test(f) ? { fond: '#FFFFFF' } : { largeur: 1500, hauteur: 2000, fondUni: 100, hauteurRel: 90, largeurRel: 80, nettete: 1, netteteOrig: 1 }) } };
(async () => {
  const base = { nom: 'Veste zippée', couleurs: ['Bleu'], sku: 'V1', produit: 'p1' };
  let r = await R['produit:photoVerifier'](ctx, Object.assign({ src: U('face'), role: 'devant' }, base));
  v('vérifier : de travers, vu', r.ok && r.genre === 'isolee' && r.aRedresser === true, r);
  v('vérifier ne paie rien', !gen.length && !ia.length && !ranges, [gen.length, ia]);
  r = await R['produit:photoVerifier'](ctx, Object.assign({ src: U('cote'), role: 'autre' }, base)); v('un côté n’est jamais dit de travers', r.ok && !r.aRedresser && accords[accords.length - 1].droit === false, r);
  r = await R['produit:photoVerifier'](ctx, Object.assign({ src: U('porte'), role: 'devant' }, base)); v('mannequin virtuel reconnu', r.genre === 'portee', r);
  mes = { motif: 'decor' }; r = await R['produit:photoVerifier'](ctx, Object.assign({ src: U('dos'), role: 'dos' }, base)); v('photo sur décor reconnue', r.genre === 'decor', r); mes = { symetrie: 0.97 };
  const refaire = (x) => R['produit:photoRefaire'](ctx, Object.assign({ prixAnnonce: 0.069 }, base, x));
  { const vus = [], f0 = ST.interne.fantomeSuivi, a0 = ctx.images.finirFantome, av = async () => vus.push(await R['produit:photoAvance'](ctx));
    ST.interne.fantomeSuivi = async () => { await av(); const h = ctx.maintenant; ctx.maintenant = () => h() + 30000; await av(); ctx.maintenant = () => h() + 300000; await av(); ctx.maintenant = h; return { ok: false, motif: 'echec' }; };
    await R['produit:photoRefaire'](ctx, Object.assign({ src: U('dos'), role: 'dos', prixAnnonce: 0.069 }, base)); ST.interne.fantomeSuivi = f0; await av();
    v('le pourcentage : monte avec le temps, jamais 100 avant la fin, rien une fois fini', vus[0].phase === 'generation' && vus[0].pct < vus[1].pct && vus[1].pct > 40 && vus[1].pct < vus[2].pct && vus[2].pct <= 82 && vus[3].pct === null, vus); }
  { const g0 = gen.length; r = await R['produit:photoRefaire'](ctx, Object.assign({}, base, { nom: 'Cape Glenfinnan', cle: 'cape', produit: '', src: U('dos'), role: 'dos', prixAnnonce: 0.069, qc: { controles: [{ cle: 'silhouette', r: 'non', v: { ecart: 5 } }] } }));
    const c = (gen[g0] || {}).corps || {}; v('une cape : UNE génération, qui demande de la redresser, jamais de garder sa forme', gen.length === g0 + 1 && c.droit === true && c.accord.droit === true && /Re-drape/.test(c.correction) && !/as in the source|sleeve/.test(c.correction), c);
    gen.length = g0; r = await R['produit:photoVerifier'](ctx, Object.assign({}, base, { nom: 'Cape Glenfinnan', produit: '', src: U('dos'), role: 'dos' })); v('une cape : jamais annoncée « sans défaut »', r.ok && r.drape === true, r); ranges = 0; supprimes = []; filiation = []; ia = []; }
  r = await R['produit:photoRefaire'](ctx, Object.assign({ src: U('dos'), role: 'dos' }, base)); v('sans prix annoncé : rien ne part', r.motif === 'prix_non_annonce' && !gen.length, r);
  r = await refaire({ src: U('porte'), role: 'devant' }); v('une photo portée ne se regénère pas', r.motif === 'photo_portee' && !gen.length, r);
  angle = { vue: 'face', detail: true }; r = await refaire({ src: U('cote'), role: 'autre' }); v('un gros plan est refusé AVANT de payer', r.motif === 'photo_detail' && !gen.length, r);
  angle = { vue: '?' }; r = await refaire({ src: U('cote'), role: 'autre' }); v('un angle illisible aussi', r.motif === 'angle_illisible' && !gen.length, r);
  angle = { vue: 'face' }; r = await refaire({ src: U('face'), role: 'devant' });
  v('refaire : une seule génération, depuis la photo de départ', r.ok && gen.length === 1 && gen[0].image === img(5), [r, gen.length]);
  v('la consigne demande un vêtement droit', /show it straight/.test(gen[0].corps.correction) && gen[0].corps.defroisser === true && gen[0].corps.prixAnnonce === 0.069, gen[0].corps);
  v('contrôle : réussie, droite et sans plis', r.qc && r.qc.verdict === 'ok' && r.qc.controles.some((c) => c.cle === 'droit' && c.r === 'ok') && r.qc.controles.some((c) => c.cle === 'plis'), r.qc);
  v('la cabine déjà payée est conservée : la photo neuve est la suite de l’ANCIENNE', filiation.length === 1 && /^https:/.test(filiation[0][1]), filiation);
  regard = { deTravers: true, plis: 'marques' }; r = await refaire({ src: U('dos'), role: 'dos' });
  v('encore croche ou froissée : refusée, jamais relancée seule', r.ok && r.qc.verdict === 'non' && gen.length === 2 && gen[1].corps.vue === 'dos', [r.qc, gen.length]);
  const qc = r.qc, id = r.id; regard = {}; r = await refaire({ src: U('dos'), role: 'dos', qc }); v('l’essai suivant dit ce qui a été refusé', /wrinkled/.test(gen[2].corps.correction), gen[2].corps.correction);
  angle = { vue: 'cote' }; depot = false; r = await refaire({ src: U('cote'), role: 'autre' }); v('rangement raté : dit', r.motif === 'depot' && gen.length === 4 && gen[3].corps.vue === 'cote', r);
  depot = true; r = await refaire({ src: U('cote'), role: 'autre' }); v('…et l’essai suivant la range SANS la repayer', r.ok && gen.length === 4, [r.ok, gen.length]);
  r = await R['produit:photoRefuser'](ctx, id); v('un rendu refusé quitte la photothèque', r.ok && supprimes.join() === id, supprimes);
  r = await R['produit:photoRefuser'](ctx, 'o'); v('une autre photo n’est jamais supprimée', !r.ok && supprimes.length === 1, supprimes);
  r = await R['produit:photoPoser'](ctx, Object.assign({ src: U('face'), image: img(7), role: 'devant' }, base)); v('la correction gratuite garde la filiation', r.ok && filiation[filiation.length - 1][1] === U('face') && gen.length === 4, filiation);
  r = await refaire({ src: U('face'), role: 'devant', nom: 'Poncho frangé' }); v('un poncho ne reçoit pas la consigne « droit »', !/sleeves/.test(gen[4].corps.correction), gen[4].corps.correction);
  droits = false; r = await refaire({ src: U('face'), role: 'devant' }); v('sans droit : refusé', r.motif === 'droit' && gen.length === 5, r);
  droits = true; filiation = []; inconnues = [U('dos')]; r = await refaire({ src: U('dos'), role: 'dos' }); v('ancienne photo inconnue de la cabine : rattachée au rendu neuf', r.ok && filiation.map((x) => x[1]).join() === U('dos') + ',' + 'a'.repeat(64), [r, filiation]);
  console.log(ko ? '✗ ' + ko + ' / ' + n : '✓ ' + n + ' contrôles : les photos d’une fiche repassées aux contrôles de l’importation'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('✗ ' + e.stack); process.exit(1); });
