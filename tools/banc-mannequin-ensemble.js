'use strict';
/* LE MANNEQUIN VIRTUEL ET LES ENSEMBLES, LE VÊTEMENT PLIÉ (2026-12-28) — le vrai code, le Studio simulé : aucun réseau, aucun crédit.
   Un haut et un bas partent ENSEMBLE et nommés ; une pièce sans photo se refuse avant de payer ; la pose varie, le décor non. */
const ST = require('../src/moteur/domaines/studio'), IP = require('../src/moteur/domaines/import-photos'), IS = require('../src/moteur/domaines/import-photos-studio'), PP = require('../src/moteur/domaines/produit-photos');
const ENREG = require('../src/moteur/domaines/studio')['studio:enregistrer'];   // la vraie, avant les remplacements
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + JSON.stringify(d).slice(0, 700))); if (!c) ko++; };
const U = (x) => 'data:image/png;base64,' + Buffer.from(x).toString('base64');
const vrai = ST['studio:traiter']; let envois = [], ranges = [], teintes = 0, regards = [];
ST['studio:traiter'] = async (c, s) => { envois.push(s); return { ok: true, image: U('rendu') }; };
ST['studio:enregistrer'] = async (c, s) => { ranges.push(s); return { ok: true, url: 'https://x/p.webp', code: 'PH-1', photo: { id: 'r', code: 'R', apercu: U('r') } }; };
ST['studio:teinte'] = async () => { teintes++; return { ok: true, teinte: 0, meme: true }; };
const o = { lots: [] }; let presentes = 2;
Object.assign(IP.interne, { garde: (c, f) => f(), lire: () => o, trouver: (x, id) => x.lots.find((l) => l.id === id), ecrire: () => {}, jpegDe: async (c, p) => U('jpeg-' + p.id),
  demander: async (c, q) => { regards.push(q); return { ok: true, cout: 0.01, s: { piecesPresentes: presentes, natureChangee: false, motifFidele: true, couleurFidele: true, silhouetteChangee: false, formeConservee: 95, anomalie: false, boite: [10, 10, 90, 90] } }; } });
const ctx = { etat: {}, droit: async () => true, session: async () => ({ id: 'x' }), maintenant: () => Date.now(), magasin: { get: () => null, set() {}, del() {} }, post: async (u, c) => { posts.push([u, c]); return { ok: true, json: { ok: true, image: U('R') }, status: 200 }; },
  images: { finirFantome: async (d) => ({ image: d }), versJpeg: async (d) => d, normaliser: async (d) => d,
    executer: async (src, a, b) => (/fond_present/.test(src) ? { image: 'data:image/jpeg;base64,AA', cadre: b.cadre, largeur: 1500, hauteur: 2000 } : { largeur: 1536, hauteur: 2048, transparent: false, fondUni: 60, hauteurRel: 90, largeurRel: 50, nettete: 9, netteteOrig: 9, oL: 2000, oH: 3000 }) } };
const posts = [];
const ph = (id, piece, role, vue, x) => Object.assign({ id, nom: id + '.jpg', groupe: 'g', piece, role, apercu: U(id), analyse: { vue }, studio: { geste: 'humain', propose: 'humain', palier: 'standard', etat: 'a_faire', essais: 0, prixUnite: 0.07 } }, x);
const lot = (photos) => ({ id: 'L', etape: 'studio', studio: { fond: 'blanc' }, photos, groupes: [{ id: 'g', nom: 'Ensemble Luna', genre: 'vetement', ensemble: { pieces: [{ nom: 'Blouse Luna', type: 'haut' }, { nom: 'Pantalon Luna', type: 'pantalon' }] } }] });
const lancer = async (photos, id) => { envois = []; ranges = []; regards = []; teintes = 0; o.lots = [lot(photos)]; return IS['importphotos:studioUn'](ctx, 'L', id, ''); };
(async () => {
  let r = await lancer([ph('haut', 1, 'face', 'face'), ph('bas', 2, 'face', 'face')], 'haut'), e = envois[0] || {};
  v('photo du haut : le bas part avec, une génération', r.ok && envois.length === 1 && e.imagesEnsemble && e.imagesEnsemble.length === 1 && e.imagesEnsemble[0] !== e.image, { r, e });
  v('les deux pièces sont nommées, dans l’ordre des images', e.pieces && e.pieces.map((x) => x.nom).join() === 'Blouse Luna,Pantalon Luna', e.pieces);
  v('contrôle : les deux originales et le résultat, 2 pièces attendues', regards.length === 1 && regards[0].images.length === 3, regards.map((q) => q.images && q.images.length));
  v('la scène n’est pas recadrée, ni sa couleur jugée sur une seule pièce', ranges[0] && ranges[0].cadrer === false && teintes === 0, { ranges, teintes });
  r = await lancer([ph('haut', 1, 'face', 'face'), ph('bas', 2, 'face', 'face')], 'bas');
  v('photo du bas : elle est en tête, le haut suit', envois[0] && envois[0].pieces.map((x) => x.nom).join() === 'Pantalon Luna,Blouse Luna', envois[0] && envois[0].pieces);
  r = await lancer([ph('haut', 1, 'face', 'face')], 'haut'); v('le bas n’a pas de photo : refus AVANT de payer', envois.length === 0 && JSON.stringify(r).indexOf('ensemble_piece_photo') > 0, { r, n: envois.length });
  r = await lancer([ph('hd', 1, 'dos', 'dos'), ph('bas', 2, 'face', 'face')], 'hd'); v('dos du haut sans dos du bas : refus nommé', envois.length === 0 && JSON.stringify(r).indexOf('ensemble_piece_dos') > 0, r);
  r = await lancer([ph('tout', 0, 'face', 'face'), ph('haut', 1, 'face', 'face')], 'tout'); e = envois[0] || {};
  v('photo de l’ensemble complet : seule, pièces nommées', envois.length === 1 && e.pieces && e.pieces.length === 2 && !(e.imagesEnsemble || []).length, e);
  presentes = 1; r = await lancer([ph('haut', 1, 'face', 'face'), ph('bas', 2, 'face', 'face')], 'haut'); presentes = 2;
  v('une pièce a disparu : refusé au contrôle, aucune seconde génération', envois.length === 1 && r.photo && r.photo.studio.qc.verdict === 'non', r.photo && r.photo.studio.qc);
  const L = lot([ph('a', 0, 'face', 'face'), ph('b', 0, 'face', 'face'), ph('c', 0, 'face', 'face')]), T = L.photos.map((p) => IS.interne.tirageDe(L, p));
  v('même article : même décor, trois poses', new Set(T.map((t) => t.tirageDecor)).size === 1 && new Set(T.map((t) => t.tirage % 6)).size === 3, T);
  const q = IS.interne.mannequinDe ? IS.interne.mannequinDe({ genre: 'femme', age: 42, pose: '34turn', decor: 'studio_gris' }) : null;
  if (q) { v('âge admis ; anciens réglages d’office → au hasard, professionnel', q.age % 5 === 0 && q.pose === 'hasard' && q.decor === 'pro', q); const z = IS.interne.mannequinDe(Object.assign({}, q, { pose: '34turn', decor: 'studio_gris' })); v('un choix fait à la main ne bouge plus', z.pose === '34turn' && z.decor === 'studio_gris', z); }
  { // (2026-12-29, ses captures) LE CÔTÉ PART AVEC LE DEVANT ; LA MÊME PERSONNE DANS L'ARTICLE, UNE AUTRE AU SUIVANT
    const F3 = [ph('f', 0, 'face', 'face'), ph('c', 0, 'porte', 'cote'), ph('d', 0, 'dos', 'dos')];
    r = await lancer(F3, 'c'); e = envois[0] || {}; v('photo de côté : la photo de face du même ensemble part avec', envois.length === 1 && e.autresVues && e.autresVues.length === 1 && e.autresVues[0].vue === 'face' && e.autresVues[0].image !== e.image && e.vue === 'cote', { r, e });
    v('contrôle : le côté, le devant et le résultat, et le devant est nommé', regards[0] && regards[0].images.length === 3 && /DE FACE/.test(regards[0].consigne), regards[0] && regards[0].consigne);
    r = await lancer([ph('f', 0, 'face', 'face'), ph('c', 0, 'porte', 'cote'), ph('d', 0, 'dos', 'dos')], 'f'); v('photo de face : seule, comme avant', !envois[0].autresVues, envois[0]);
    r = await lancer([ph('h', 1, 'face', 'face'), ph('b', 2, 'face', 'face'), ph('c', 0, 'porte', 'cote')], 'c'); v('ensemble de côté, pièces de face séparées : les deux devants partent', envois[0].autresVues && envois[0].autresVues.length === 2, envois[0]);
    posts.length = 0; r = await vrai(ctx, { geste: 'humain', image: U('h'), vue: 'cote', autresVues: [{ image: U('devant'), vue: 'face' }], options: {}, preset: 'pro' });
    const cv = (posts.find((x) => x[1].image) || [])[1] || {}; v('le relais reçoit le devant', cv.autresVues && cv.autresVues[0].image === U('devant') && cv.vue === 'cote', cv);
    posts.length = 0; r = await vrai(ctx, { geste: 'humain', image: U('h'), vue: 'cote', autresVues: [{ image: 'https://perdue/x.webp', vue: 'face' }], options: {} }); v('devant illisible : rien ne part', !r.ok && !posts.some((x) => x[1].image), r);
    const I = IS.interne, sg = I.sigMq({ v: 2 }), fait = (id, vue, verdict, cs, x) => ({ id, groupe: 'g', role: vue, analyse: { vue }, studio: Object.assign({ geste: 'humain', vue, mannequin: { v: 2 }, etat: 'fait', resultat: { id: 'r' + id }, sigMq: sg, mqCouleur: 2, qc: { verdict, controles: cs || [] } }, x) });
    const nou = { id: '5', groupe: 'g', role: 'porte', analyse: { vue: 'cote' }, studio: { geste: 'humain', vue: 'cote', mannequin: { v: 2 }, etat: 'a_faire' } }, M = (l) => (I.modeleDe({ id: 'L', groupes: [{ id: 'g' }], photos: l.concat(nou) }, nou) || {}).id;
    v('« à refaire » pour le vêtement : sa personne sert quand même de modèle', M([fait('4', 'face', 'non', [{ cle: 'forme', r: 'non' }])]) === '4', '');
    v('défaut de la personne : jamais modèle', !M([fait('4', 'face', 'non', [{ cle: 'anomalie', r: 'non' }])]), '');
    v('une photo acceptée passe avant', M([fait('4', 'face', 'non', [{ cle: 'forme', r: 'non' }]), fait('6', 'face', 'att', [], { choix: 'resultat' })]) === '6', '');
    const GL = { id: 'LOT', groupes: Array.from({ length: 12 }, (_, i) => ({ id: 'g' + i })), photos: Array.from({ length: 12 }, (_, i) => ({ id: 'p' + i, groupe: 'g' + i, studio: { geste: 'humain' } })) }, pers = () => GL.photos.map((q) => I.tirageDe(GL, q).tiragePersonne % 12);
    const p1 = pers(); v('douze vêtements : douze personnes', new Set(p1).size === 12, p1); GL.groupes[3].personne = I.personneDe(GL, GL.photos[3]); GL.groupes.reverse(); v('notée : elle ne change plus si l’ordre change', I.personneDe(GL, GL.photos[3]) % 12 === p1[3], '');
    const vr = await I.regardHumain(ctx, [U('a')], U('b'), null, false, 0, U('m')); v('contrôle : la personne est comparée à la photo modèle', vr.ok && regards[regards.length - 1].images.length === 3 && /memePersonne/.test(regards[regards.length - 1].consigne), ''); }
  // LA FICHE : le vrai studio:traiter
  posts.length = 0; r = await vrai(ctx, { geste: 'humain', image: U('h'), imagesEnsemble: [U('b')], pieces: [{ nom: 'Blouse Luna', type: 'haut' }, { nom: 'Pantalon Luna', type: 'pantalon' }], options: { pose: 'hasard' }, preset: 'pro' });
  const c = (posts.find((x) => /photoroom/.test(x[0]) && x[1].image) || [])[1] || {};
  v('fiche : pièces en anglais avec leur nom, image jointe, pas de pièce unique contradictoire', (c.pieces || []).length === 2 && /Blouse Luna/.test(c.pieces[0]) && /pants/i.test(c.pieces[1]) && c.imagesEnsemble.length === 1 && !c.vetement, c);
  posts.length = 0; r = await vrai(ctx, { geste: 'humain', image: U('h'), imagesEnsemble: ['https://perdue/x.webp'], options: {} });
  v('fiche : une pièce illisible arrête tout avant de payer', r.motif === 'ensemble_piece_illisible' && !posts.some((x) => /photoroom/.test(x[0])), r);
  // (2026-12-28, sa capture) LE DÉCOR PAR ARTICLE, LA COULEUR RAMENÉE À L'ORIGINAL
  { const DC = require('../src/moteur/decors'), F = require('../src/moteur/fal'), fa = F.falAppel, im = ctx.images, sv = Object.assign({}, im), po = ctx.post; let masques = 0, sources = [];
    F.falAppel = async (c0, m, x) => { masques++; sources.push(x.prompt); return { image: U('m') }; };
    Object.assign(im, { isolerMasque: async (d) => ({ image: d + 'x', part: 0.3 }), assortirCouleur: async (a, b, o2) => ({ image: U('juste' + (o2 && o2.clarte)), avant: 12, apres: 4 }), poserDessus: async (a, b) => ({ image: b }) });
    const T2 = L.photos.map((p) => IS.interne.tirageDe(L, p).decor); v('les photos d’un article : un seul décor coloré', new Set(T2).size === 1 && !!DC.DECORS[T2[0]], T2);
    const L3 = JSON.parse(JSON.stringify(L)); L3.groupes[0].decor = 'set_ocre'; L3.groupes[0].couleur = 'brun'; v('le décor noté ne change plus, même si la couleur est corrigée', IS.interne.tirageDe(L3, L3.photos[0]).decor === 'set_ocre', '');
    v('d’un article à l’autre, les décors varient', new Set(Array.from({ length: 60 }, (_, i) => DC.decorPour('art' + i, 'blanc'))).size >= 8, '');
    v('jamais un décor de la couleur du vêtement', Array.from({ length: 200 }, (_, i) => DC.decorPour('a' + i, 'caramel')).every((k) => !/terracotta|ocre|peche/.test(k)) && Array.from({ length: 200 }, (_, i) => DC.decorPour('a' + i, 'rouge et vert')).every((k) => !/terracotta|rose|prune|sauge|emeraude|canard/.test(k)), '');
    v('un choix fait à la main passe tel quel', IS.interne.optionsMannequin({ v: 2, decor: 'set_rose' }, { decor: 'set_ocre' }).decor === 'set_rose' && /beach/.test(IS.interne.optionsMannequin({ v: 2, decor: 'plage' }, { decor: 'set_ocre' }).decor) && IS.interne.optionsMannequin({ v: 2, decor: 'pro' }, { decor: 'set_ocre' }).decor === 'set_ocre', '');
    const php = require('fs').readFileSync(require('path').join(__dirname, '../../sandriza/tnb-proxy.php'), 'utf8'); v('chaque décor est décrit au relais', Object.keys(DC.DECORS).every((k) => new RegExp("'" + k + "' => '[^']{60,}").test(php)), Object.keys(DC.DECORS).filter((k) => !new RegExp("'" + k + "' => '[^']{60,}").test(php)));
    { // (2026-12-28) LES SAISONS, LA MÊME PERSONNE
      const I = IS.interne, mq = (o) => I.mannequinDe(Object.assign({ v: 2 }, o));
      const ph = (id, g, vue, o, fait) => ({ id, groupe: g, role: vue === 'dos' ? 'dos' : 'porte', analyse: { vue }, studio: Object.assign({ geste: 'humain', vue, mannequin: mq(o) }, fait ? { etat: 'fait', resultat: { id: 'r' + id }, sigMq: I.sigMq(o), choix: 'resultat' } : { etat: 'a_faire' }) });
      const H = { decor: 'hiver_route' }, S = { id: 's1', groupes: [{ id: 'g' }, { id: 'h' }], photos: [ph('1', 'g', 'dos', H, 1), ph('2', 'g', 'face', H, 1), ph('3', 'g', 'face', H), ph('4', 'g', 'face', { decor: 'ete_plage' }), ph('5', 'h', 'face', H)] };
      v('modèle : le devant du même vêtement, mêmes choix', (I.modeleDe(S, S.photos[2]) || {}).id === '2', I.modeleDe(S, S.photos[2]));
      v('autre décor ou autre vêtement : pas de modèle', !I.modeleDe(S, S.photos[3]) && !I.modeleDe(S, S.photos[4]), '');
      v('la pose ne change pas le modèle, l’âge oui', I.sigMq({ v: 2, pose: 'back' }) === I.sigMq({ v: 2, pose: 'standing' }) && I.sigMq({ v: 2, age: 50 }) !== I.sigMq({ v: 2, age: 25 }), '');
      v('le décor choisi passe tel quel', I.tirageDe(S, S.photos[2]).decor === 'hiver_route' && I.optionsMannequin(S.photos[2].studio.mannequin, I.tirageDe(S, S.photos[2])).decor === 'hiver_route', '');
      const au = Array.from({ length: 60 }, (_, i) => DC.decorPour('x' + i, 'noir', 'automne_auto')); v('saison au choix : un décor de la saison, varié', au.every((k) => k.indexOf('automne_') === 0) && new Set(au).size >= 5, au);
      const plats = new Function(require('../src/fenetres/socle').JS_DECORS() + 'return szDecorsPlats();')().map((x) => x[0]);
      v('chaque décor offert est connu du moteur, une seule fois', new Set(plats).size === plats.length && plats.every((k) => mq({ decor: k }).decor === k) && Object.keys(DC.DECORS).every((k) => plats.includes(k)), plats);
    }
    posts.length = 0; r = await vrai(ctx, { geste: 'humain', image: U('h'), vetement: 'jacket (Veste Odalia)', produitSku: 'VES-1', produitNom: 'Veste', options: { pose: 'hasard' }, preset: 'pro', prixAnnonce: 0.08 });
    const e1 = (posts.find((x) => x[1].image) || [])[1] || {}; v('fiche : décor envoyé, couleur corrigée, la veste seule isolée', r.ok && DC.DECORS[e1.options.decor] && r.image === U('juste0.85') && masques === 3 && /face, neck, hair, hands/.test(sources[0]) && /^the jacket,/.test(sources[1]), { r, e1, sources });
    v('le prix contrôlé au relais est le sien (sans la correction)', Math.abs(e1.prixAnnonce - 0.065) < 1e-9, e1.prixAnnonce);
    masques = 0; sources = []; r = await vrai(ctx, { geste: 'humain', image: U('h'), imagesEnsemble: [U('b')], pieces: [{ nom: 'Blouse Luna', type: 'haut' }, { nom: 'Pantalon Luna', type: 'pantalon' }], options: {}, preset: 'pro' });
    v('ensemble en deux photos : chaque pièce suit la sienne', r.ok && masques === 5 && /face, neck/.test(sources[0]) && /blouse/.test(sources[1]) && /pants/.test(sources[3]), sources);
    { const im0 = im.isolerMasque; let vus = []; im.isolerMasque = async (d, m, p) => { vus.push(p || ''); return { image: d + 'x', part: 0.3, peauDouteuse: vus.length === 2 }; };
      const f1 = F.falAppel; F.falAppel = async (c0, m, x) => ({ image: /face, neck/.test(x.prompt) ? U('personne') : U('m') });
      r = await vrai(ctx, { geste: 'humain', image: U('h'), options: {}, preset: 'pro' }); v('la personne du rendu protège la correction ; tissu couleur peau et personne introuvable : rien n’est repeint', r.ok && vus.length === 2 && vus.filter((x) => x === U('personne')).length === 1 && r.image !== U('juste0.85') && /peau/.test(r.couleurMotif), { r, vus });
      F.falAppel = f1; im.isolerMasque = im0; }
    masques = 0; F.falAppel = async () => { throw Object.assign(new Error('panne'), { motif: 'fal' }); }; r = await vrai(ctx, { geste: 'humain', image: U('h'), options: {}, preset: 'pro' }); v('isolement en panne : le rendu payé reste, la raison est dite', r.ok && r.image && r.couleurMotif, r);
    ctx.post = async () => ({ ok: true, httpOk: true, status: 200, json: { ok: true, coutMin: 0.07, coutMax: 0.07 } }); r = await ST['studio:estimer'](ctx, { geste: 'humain', nb: 2 }); v('le prix affiché comprend la correction', Math.abs(r.coutMax - 0.10) < 1e-9, r); ctx.post = po;
    { // (2026-12-28) la 2e photo part avec la 1re : même personne, même lieu
      const PD = require('../src/moteur/photos-donnees'), li = PD.lire, dernier = () => (posts.filter((x) => x[1].image).pop() || [])[1] || {};
      const it = (id, decor, role) => ({ id, linkedId: 'p9', decor, role, src: U('src-' + id) });
      PD.lire = () => ({ items: [it('a', 'ete_plage', 'devant'), it('b', 'hiver_lac', 'devant'), it('c', 'hiver_lac', 'dos')] });
      const gen = async (x) => { posts.length = 0; return vrai(ctx, Object.assign({ geste: 'humain', image: U('h'), produit: 'p9', preset: 'pro', options: { decor: 'hiver_lac' } }, x)); };
      await gen(); v('fiche : la photo devant du même décor sert de modèle', dernier().modeleRef === U('src-b') && dernier().options.decor === 'hiver_lac', dernier());
      await gen({ options: { decor: 'automne_pont' } }); v('autre décor : aucune photo modèle', dernier().image && !dernier().modeleRef, dernier());
      await gen({ memeModele: false }); v('case décochée : une autre personne', dernier().image && !dernier().modeleRef, dernier());
      await gen({ options: { decor: 'ete_auto' } }); v('saison au choix : le décor déjà fait de l’article', dernier().options.decor === 'ete_plage' && dernier().modeleRef === U('src-a'), dernier());
      const vj = im.versJpeg; im.versJpeg = async () => ''; const rr = await gen(); im.versJpeg = vj; v('photo modèle illisible : rien ne part', !rr.ok && !dernier().image, rr);
      v('le décor des photos faites est rendu à la fiche', (await ST['studio:decorDe'](ctx, 'p9')).decor === 'hiver_lac', ''); PD.lire = li; }
    F.falAppel = fa; ['isolerMasque', 'assortirCouleur', 'poserDessus'].forEach((k) => { delete im[k]; if (sv[k]) im[k] = sv[k]; }); }
  // (2026-12-28) L'ENSEMBLE DÉCOMPOSÉ, L'IMAGE PRINCIPALE, LA CABINE
  { const f0 = ST.interne.fantomeSuivi, ex = ctx.images.executer, DC = require('../src/moteur/decors'), F2 = require('../src/moteur/fal'), fa2 = F2.falAppel, im2 = ctx.images.isolerMasque; let l = [], sa = [], net = true;
    ST.interne.fantomeSuivi = async (c2, i2, corps, s2) => { l.push([i2, corps, s2]); return { ok: true, image: U('iso'), empreinte: 'e' }; };
    ctx.images.executer = async (src) => (/PIECE_NETTE|vides/.test(src) ? { image: net ? U('net') : '' } : { image: U('montage'), planche: U('planche') });
    F2.falAppel = async (c0, m, x) => { sa.push(x.prompt); return { image: U('m') }; }; ctx.images.isolerMasque = async () => ({ image: U('jupe-seule'), part: 0.3 });
    const P2 = [{ nom: 'Tricot Mila', type: 'haut' }, { nom: 'Pantalon Mila', type: 'pantalon' }];
    r = await PP['produit:ensPiece'](ctx, { image: U('tenue'), i: 1, deLEnsemble: true, pieces: P2, prixAnnonce: 0.07, produit: 'p1', cle: 'p1' });
    const c1 = (l[0] || [])[1] || {}; v('décomposer : le bas seul, le haut nommé absent, une génération au prix annoncé', r.ok && r.url && l.length === 1 && /ONLY the pants/.test(c1.correction) && c1.correction.length <= 400 && !/undefined/.test(c1.correction) && c1.prixAnnonce === 0.07 && c1.fondTransparent, { r, c1 });
    v('sa couleur se compare à cette pièce seulement', c1.refCouleur === U('jupe-seule') && /pants/.test(sa[0]), [c1.refCouleur, sa]);
    r = await PP['produit:ensPiece'](ctx, { image: U('haut'), i: 0, pieces: P2, prixAnnonce: 0.07 }); v('pièce photographiée seule : isolée sans consigne de tenue', r.ok && !l[1][1].correction && sa.length === 1, l[1] && l[1][1]);
    r = await PP['produit:ensMontage'](ctx, { portee: U('p'), pieces: [{ face: U('a'), type: 'haut' }, { face: U('b'), type: 'pantalon' }] }); v('montage composé au poste', r.ok && r.image && r.planche, r);
    net = false; r = await PP['produit:ensMontage'](ctx, { portee: U('p'), pieces: [{ face: U('a') }, { face: U('b') }] }); v('pièce non isolée : dite', r.motif === 'ensemble_a_isoler', r);
    r = await PP['produit:ensPoser'](ctx, { image: U('montage'), planche: U('planche'), produit: 'p1' }); v('montage et planche rangés', r.ok && r.url && r.cabine, r);
    const CB = require('../src/moteur/cabine'); v('cabine : les pièces seules, jamais le montage', CB.faceDe({ image: 'm', ensemble: { cabine: 'c' } }) === 'c' && CB.faceDe({ image: 'm', ensemble: { pieces: [] } }) === 'm' && CB.faceDe({ image: 'm' }) === 'm', '');
    ST.interne.fantomeSuivi = f0; ctx.images.executer = ex; F2.falAppel = fa2; ctx.images.isolerMasque = im2; }
  // LE VÊTEMENT PLIÉ
  const F = ST.interne.fantomeSuivi; let plie = [];
  ST.interne.fantomeSuivi = async (c2, im, corps) => { plie.push(corps); return { ok: true, image: U('decoupe'), tnbId: 'g1' }; };
  if (ST.interne.fantomeSuivi !== F) {
    r = await PP['produit:plier'](ctx, { image: U('a'), produit: 'p1', cle: 'p1', nom: 'Blouse Luna', prixAnnonce: 0.07 });
    v('plier : une génération, au prix annoncé, hors cabine', r.ok && r.decoupe && plie.length === 1 && plie[0].plie && plie[0].photo === 'plie:p1' && plie[0].prixAnnonce === 0.07 && !plie[0].tnbId, { r, plie });
    ctx.post = async (u, c3) => { posts.push([u, c3]); return { ok: true, status: 200, json: { ok: true, id: 'g1' } }; }; posts.length = 0; plie = [];
    r = await PP['produit:plierReprendre'](ctx, { image: U('a'), produit: 'p1', cle: 'p1', nom: 'Blouse Luna' });
    v('changer le cadre plus tard : le rendu payé est relu', r.ok && plie[0] && plie[0].tnbId === 'g1' && JSON.stringify(posts).indexOf('"plie":true') > 0, { r, posts });
  } else v('fantomeSuivi remplaçable au banc', false, '');
  r = await PP['produit:plierCadre'](ctx, { decoupe: U('d'), cadre: 'sombre', pastilles: true }); v('le cadre se compose au poste', r.ok && r.cadre === 'sombre' && /^data:image\/jpeg/.test(r.image), r);
  ranges = []; r = await PP['produit:plierPoser'](ctx, { image: 'data:image/jpeg;base64,AA', produit: 'p1', nom: 'Blouse Luna', sku: 'BLO-1', cadre: 'clair' });
  v('la photo pliée est rangée, liée à la fiche, sans recadrage', r.ok && r.url === 'https://x/p.webp' && ranges[0].produit === 'p1' && ranges[0].cadrer === false, { r, ranges });
  // (2026-12-28) le filtre et l'icône de l'inventaire : la copie gardée par la fiche est reconnue, comme l'original
  {
  const mem = { elg_photo_lib: JSON.stringify([{ id: 'a', plie: { cadre: 'bois' }, src: 'https://x/phototheque/a.webp', produitUrl: 'https://x/products/a.webp' }, { id: 'b', src: 'https://x/phototheque/b.webp' }]),
    elg_products: JSON.stringify([{ id: 'p1', name: 'Un', sku: 'A1', sizes: [], colors: [], stock: {}, image: 'https://x/z.webp', additionalImages: { devant: 'https://x/products/a.webp' } }, { id: 'p2', name: 'Deux', sku: 'A2', sizes: [], colors: [], stock: {}, image: 'https://x/phototheque/b.webp' }]) };
  const c2 = Object.assign(Object.create(ctx), { droit: async () => true, session: async () => ({ id: 's' }), magasin: { get: (k) => (k in mem ? mem[k] : null), set: (k, x) => { mem[k] = x; } } });
  const e = await PP['produit:plierDe'](c2, ['https://x/z.webp', 'https://x/products/a.webp']); v('photo pliée reconnue après l’enregistrement', e.url === 'https://x/products/a.webp' && e.cadre === 'bois', e);
  const SK = require('../src/moteur/domaines/stock'), op = Object.keys(SK).find((k) => /lignes: vue/.test(String(SK[k])));
  const l = async (f) => (await SK[op](c2, f)).lignes; const t = await l({}), o = await l({ plie: 'oui' }), n = await l({ plie: 'non' });
  v('inventaire : icône et filtre « vêtement plié »', t.length === 2 && t.find((x) => x.id === 'p1').plie && !t.find((x) => x.id === 'p2').plie && o.map((x) => x.id).join() === 'p1' && n.map((x) => x.id).join() === 'p2', { t, o, n });
  }
  // (2026-12-28, sa capture) suivie DANS la fiche : jamais la bulle du bas, et la fiche rouverte la retrouve
  {
  const GN = require('../src/moteur/generations'), file = [], g0 = GN.charger; GN.charger = () => file; let e;
  e = await PP['produit:plierEtat'](ctx, 'p1'); v('plié : rien en file', e.ok && !e.cours && !e.pret, e);
  file.push({ plie: true, photo: 'plie:p1', etat: 'cours', debut: ctx.maintenant() - 20000 }, { plie: true, photo: 'plie:p2', etat: 'fini' });
  e = await PP['produit:plierEtat'](ctx, 'p1'); v('plié : en cours, depuis quand', e.cours && e.ecoule >= 20000 && e.ecoule < 25000 && !e.pret, e);
  file[0].etat = 'fini'; e = await PP['produit:plierEtat'](ctx, 'p1'); v('plié : prêt, à placer', !e.cours && e.pret, e);
  file[0].etat = 'echec'; e = await PP['produit:plierEtat'](ctx, 'p1'); v('plié : échec, rien à placer', !e.cours && !e.pret, e); GN.charger = g0;
  }
  v('plié : marqué discret, à sa fiche', /discret: true, photo: clePlie\(/.test(require('fs').readFileSync(require('path').join(__dirname, '../src/moteur/domaines/produit-photos.js'), 'utf8')));
  ctx.droit = async () => false; r = await PP['produit:plier'](ctx, { image: U('a') }); v('sans droit : refusé', r.motif === 'droit', r);
  // (2026-12-28, sa capture) trois photos de l'ensemble porté au complet, aucune pièce seule : la fiche reste un ENSEMBLE
  {
  const FE = require('../src/moteur/domaines/import-photos-fiche').interne.ensembleDe;
  const ph = (id, role, piece) => ({ id, groupe: 'g1', role, piece: piece || 0, ordre: 1, url: 'https://x/' + id + '.webp', analyse: {}, studio: { geste: 'aucun', choix: 'original' } });
  const lotE = (l) => ({ groupes: [{ id: 'g1', nom: 'Jogging', genre: 'vetement', ensemble: { pieces: [{ nom: 'Veste', type: 'haut' }, { nom: 'Pantalon', type: 'pantalon' }] } }], photos: l });
  const fiE = (l, f) => FE(lotE(l), Object.assign({ groupe: 'g1' }, f), true).pieces.map((x) => x.faceId + '/' + x.dosId).join(' ');
  let e = fiE([ph('F', 'face'), ph('C', 'detail'), ph('D', 'dos')]); v('photo complète : face et dos de chaque pièce', e === 'F/D F/D', e);
  e = fiE([ph('F', 'face'), ph('D', 'dos'), ph('V', 'face', 1), ph('W', 'dos', 1)]); v('une pièce qui a ses photos garde les siennes', e === 'V/W F/D', e);
  e = fiE([ph('F', 'face'), ph('D', 'dos'), ph('V', 'face', 1)]); v('sa face seule : jamais le dos d’une autre photo', e === 'V/ F/D', e);
  e = fiE([ph('F', 'face'), ph('D', 'dos')], { ensPieces: [{ dos: '' }] }); v('dos retiré à la main : respecté', e === 'F/ F/D', e);
  e = fiE([ph('X', 'detail'), ph('E', 'etiquette')]); v('ni face ni ensemble complet : la photo manque encore', e === '/ /', e);
  }
  { // (2026-12-28) L'ENSEMBLE DÉCOMPOSÉ À L'IMPORTATION : prix annoncé, une génération par pièce, montage sans frais, repris par la fiche
    const sauve = [ST.interne.fantomeSuivi, ST['studio:estimer'], ctx.images.executer, ST['studio:enregistrer']]; let gen = [], nR = 0; ctx.droit = async () => true;
    ST.interne.fantomeSuivi = async (c, im, corps) => { gen.push(corps); return { ok: true, image: U('piece') }; };
    ST['studio:estimer'] = async () => ({ ok: true, coutMax: 0.07, credits: 1 });
    ST['studio:enregistrer'] = async (c, s) => { nR++; return { ok: true, url: 'data:image/png;base64,' + Buffer.from('r' + nR + s.nom).toString('base64'), photo: { id: 'E' + nR, code: 'E' + nR } }; };
    ctx.images.executer = async (src) => (/planche/.test(src) ? { image: U('montage'), planche: U('planche') } : { image: U('nette') });
    const FI = require('../src/moteur/domaines/import-photos-fiche').interne;
    const p = ph('ens', 0, 'porte', 'face'); p.studio = Object.assign(p.studio, { etat: 'fait', choix: 'resultat', resultat: { id: 'R1', apercu: U('portee') }, qc: { verdict: 'ok' } });
    const DCT = require('../src/moteur/decors'), t0 = DCT.teindreDesPieces; let teint = []; DCT.teindreDesPieces = async (c, im, P5) => { teint.push(P5.map((x) => x.quoi).join()); return { image: U('teint'), faites: P5.length, cout: 0.015, motif: '' }; };
    const L = lot([p]); o.lots = [L];
    let q = await IS['importphotos:decompoPlan'](ctx, 'L'); v('décomposer : deux pièces à isoler, 2 crédits annoncés', q.ok && q.decompo.n === 2 && q.decompo.credits === 2 && q.decompo.total === 0.14 && q.decompo.teinte === 0.015 && q.decompo.groupes[0].prete, q);
    q = await IS['importphotos:decomposerPiece'](ctx, 'L', 'g', 0); v('sans prix annoncé : rien ne part', !q.ok && gen.length === 0, q);
    q = await IS['importphotos:decomposerMontage'](ctx, 'L', 'g'); v('montage refusé tant qu’une pièce manque', q.motif === 'ensemble_a_isoler', q);
    for (const i of [0, 1]) { q = await IS['importphotos:decomposerPiece'](ctx, 'L', 'g', i, 0.07); if (!q.ok) v('pièce ' + i, false, q); }
    v('une génération par pièce, chacune la sienne, au prix annoncé', gen.length === 2 && /ONLY the top|ONLY the blouse/i.test(gen[0].correction) && /ONLY the pants/i.test(gen[1].correction) && gen.every((x) => x.prixAnnonce === 0.07), gen);
    q = await IS['importphotos:decomposerMontage'](ctx, 'L', 'g'); const d = L.groupes[0].decompo; v('montage rangé, planche pour la cabine', q.ok && d.montage.url && d.cabine.url && d.portee === p.studio.resultat.id, q);
    v('le mannequin prend la couleur de chaque pièce, une fois', teint.length === 1 && /pants/.test(teint[0]) && teint[0].split(',').length === 2 && p.studio.resultat.id !== 'R1' && !q.teinteRatee, [teint, p.studio.resultat]);
    L.groupes[0].decompo.compo = 1; q = await IS['importphotos:decompoPlan'](ctx, 'L'); v('ancienne mise en page : à recomposer, sans frais', q.decompo.groupes.length === 1 && q.decompo.n === 0 && q.decompo.teinte === 0, q); L.groupes[0].decompo.compo = 2;
    q = await IS['importphotos:decompoPlan'](ctx, 'L'); v('à jour : plus rien à payer ni à refaire', q.decompo.groupes.length === 0 && gen.length === 2, q);
    const f = { groupe: 'g', stock: {}, tailles: [], couleurs: [] }, s1 = FI.versSaisie(L, f);
    v('la fiche : montage en principale, pièces seules, cabine sur la planche', s1.image === d.montage.url && s1.ensemble && s1.ensemble.cabine === d.cabine.url && s1.ensemble.montage === d.montage.url && s1.ensemble.pieces[0].face === d.faces[0] && s1.ensemble.pieces[1].face === d.faces[1] && s1.additionalImages.length === 1, s1);
    v('le montage écarté : la photo portée redevient principale', FI.versSaisie(L, Object.assign({}, f, { exclues: [d.montage.id] })).image === p.studio.resultat.apercu);
    v('vendu en pièce simple : aucun montage', FI.versSaisie(L, Object.assign({}, f, { sansEnsemble: true })).image === p.studio.resultat.apercu);
    p.studio.resultat = { id: 'R2', apercu: U('portee2') }; q = await IS['importphotos:decompoPlan'](ctx, 'L'); v('photo portée refaite : montage à refaire, sans crédit', q.decompo.groupes.length === 1 && q.decompo.n === 0, q);
    DCT.teindreDesPieces = async () => ({ image: U('x'), faites: 0, cout: 0.015, motif: 'peau_touchee' }); p.studio.teintePieces = 'vieux'; q = await IS['importphotos:decomposerMontage'](ctx, 'L', 'g'); v('couleur refusée : la photo reste, dite, jamais refacturée', q.ok && q.teinteRatee === 1 && p.studio.resultat.id === 'R2' && (await IS['importphotos:decompoPlan'](ctx, 'L')).decompo.groupes.length === 0, q); DCT.teindreDesPieces = t0;
    // le pourcentage du mannequin virtuel
    let vu = []; const vr = ST['studio:traiter']; ST['studio:traiter'] = async (c, s) => { vu.push(await IS['importphotos:avancement'](ctx, 'L', 'x1')); c.etat.avanceMq.x1 = { phase: 'generation', t0: Date.now() - 30000 }; vu.push(await IS['importphotos:avancement'](ctx, 'L', 'x1')); return { ok: true, image: U('rendu') }; };
    await lancer([ph('x1', 0, 'porte', 'face')], 'x1'); ST['studio:traiter'] = vr;
    v('mannequin virtuel : un pourcentage qui avance, effacé à la fin', vu[0].phase === 'preparation' && vu[1].phase === 'generation' && vu[1].pct > 40 && vu[1].pct < 81 && !ctx.etat.avanceMq.x1, vu);
    [ST.interne.fantomeSuivi, ST['studio:estimer'], ctx.images.executer, ST['studio:enregistrer']] = sauve;
  }
  { // (2026-12-29, sa capture) LE NUAGE REFUSE UNE FOIS : au nouvel essai la même image est redéposée, la pièce payée n'est pas repayée
    const PH2 = require('../src/moteur/domaines/photos').interne, PE2 = require('../src/moteur/produits-ecriture'), PD2 = require('../src/moteur/photos-donnees');
    const sv = [PH2.importerUn, PE2.deposer, PD2.lireAvecMemoire, PD2.persister, ST.interne.fantomeSuivi], e0 = ST['studio:enregistrer']; ST['studio:enregistrer'] = ENREG; const it = { id: 'k', code: 'PH-9', src: U('x') }; let panne = true, dep = 0, gen = 0, ecrit = 0; ctx.droit = async () => true;
    PH2.importerUn = async () => ({ ok: true, doublon: true, code: 'PH-9', photo: { id: 'k' } }); PD2.lireAvecMemoire = () => ({ items: [it] }); PD2.persister = async () => { ecrit++; return true; };
    PE2.deposer = async () => { dep++; if (panne) throw new Error('Téléversement R2 échoué.'); return 'https://x/phototheque/k.webp'; }; ST.interne.fantomeSuivi = async () => { gen++; return { ok: true, image: U('iso') }; };
    const P3 = [{ nom: 'Veste', type: 'haut' }, { nom: 'Pantalon', type: 'pantalon' }], un = () => PP['produit:ensPiece'](ctx, { image: U('h'), i: 0, pieces: P3, prixAnnonce: 0.07, cle: 'L:g' });
    let q = await un(); v('nuage en panne : pièce non rangée, la raison dite', q.ok && !q.rangee && /R2/.test(q.detail) && gen === 1, q);
    q = await PP['produit:ensPoser'](ctx, { image: U('m'), planche: U('p') }); v('montage non rangé : la raison dite', q.motif === 'depot' && /R2/.test(q.detail), q);
    panne = false; q = await un(); v('nouvel essai : rangée, sans repayer', q.rangee && q.url === 'https://x/phototheque/k.webp' && gen === 1 && ecrit === 1, [q, gen, ecrit]);
    q = await un(); v('« Refaire » ensuite : une vraie génération', gen === 2, gen);
    q = await PP['produit:ensPoser'](ctx, { image: U('m'), planche: U('p') }); v('montage rangé au nouvel essai', q.ok && /^https/.test(q.url), q);
    [PH2.importerUn, PE2.deposer, PD2.lireAvecMemoire, PD2.persister, ST.interne.fantomeSuivi] = sv; ST['studio:enregistrer'] = e0; }
  { // (2026-12-28, sa capture) LE DÉCOR, par vêtement ou par photo ; la personne reste
    const h = (id, g) => { const p = ph(id, 0, 'porte', 'face'); p.groupe = g; return p; }, L = lot([h('a1', 'g'), h('a2', 'g'), h('a3', 'g'), h('b1', 'k')]); L.groupes.push({ id: 'k', nom: 'Robe', genre: 'vetement' }); o.lots = [L];
    L.groupes[0].ensemble = null; const C = (c) => IS['importphotos:studioChoisir'](ctx, 'L', c), d = () => L.photos.map((p) => (p.studio.mannequin || {}).decor).join();
    for (const p of L.photos) await C({ photo: p.id, geste: 'humain' });
    await C({ photo: 'a1', mannequin: { decor: 'hiver_lac' } }); v('décor du vêtement : ses photos, pas l’autre vêtement', d() === 'hiver_lac,hiver_lac,hiver_lac,pro', d());
    await C({ photo: 'a2', mannequin: { decorLibre: true } }); await C({ photo: 'a2', mannequin: { decor: 'ete_plage' } }); v('décor d’une seule pose', d() === 'hiver_lac,ete_plage,hiver_lac,pro', d());
    await C({ photo: 'a1', mannequin: { decor: 'hiver_route' } }); v('… que le décor du vêtement ne remplace pas', d() === 'hiver_route,ete_plage,hiver_route,pro', d());
    await C({ mannequinTous: Object.assign({}, L.photos[0].studio.mannequin, { age: 45 }) }); v('personne copiée partout, décors gardés', d() === 'hiver_route,ete_plage,hiver_route,pro' && L.photos.every((p) => p.studio.mannequin.age === 45), d());
    envois = []; await IS['importphotos:studioUn'](ctx, 'L', 'a1', ''); L.photos[0].studio.choix = 'resultat'; await IS['importphotos:studioUn'](ctx, 'L', 'a2', ''); await IS['importphotos:studioUn'](ctx, 'L', 'a3', '');
    v('autre décor : la même personne, sans son lieu ; même décor : les deux', envois.length === 3 && !envois[0].modeleRef && envois[1].modeleRef && envois[1].modeleLieu === false && envois[1].options.decor === 'ete_plage' && envois[2].modeleRef && envois[2].modeleLieu === undefined, envois.map((x) => [!!x.modeleRef, x.modeleLieu, x.options.decor]));
    L.photos[2].studio.etat = 'a_faire'; await C({ photo: 'a3', mannequin: { cadrage: 'rapproche' } }); envois = []; regards = []; await IS['importphotos:studioUn'](ctx, 'L', 'a3', ''); v('cadrage rapproché : cette photo seulement, envoyé, et dit au contrôle', envois[0].options.cadrage === 'rapproche' && L.photos[1].studio.mannequin.cadrage === 'entier' && /RAPPROCHÉ, VOULU/.test(regards[0].consigne), [envois[0].options, L.photos[1].studio.mannequin]);
    await C({ photo: 'b1', mannequin: { decorLibre: true } }); L.photos[1].studio.etat = 'a_faire'; await C({ photo: 'a2', mannequin: { decorLibre: false } }); v('case recochée : le décor du vêtement revient', d() === 'hiver_route,hiver_route,hiver_route,pro', d());
  }
  console.log(ko ? '✗ ' + ko + ' faute(s)' : '✓ ENSEMBLES, MANNEQUIN ET PLIÉ : tout est juste'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('✗ ' + (e && e.stack)); process.exit(1); });
