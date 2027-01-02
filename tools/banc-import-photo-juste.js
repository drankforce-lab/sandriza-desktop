'use strict';
/* LA PHOTO DE NOTRE PIÈCE, ET ELLE SEULE (2027-01-02) — vrais modules et vraies fonctions de la fenêtre, services simulés : aucun crédit, aucun navigateur. */
const fs = require('fs'), path = require('path'), vm = require('vm');
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + String(JSON.stringify(d)).slice(0, 500))); if (!c) ko++; };
const D = 'data:image/jpeg;base64,', REF = D + 'UkVG', IMP = require('../src/moteur/domaines/import'), ST = require('../src/moteur/domaines/studio');
const ctxDe = (rep, droit) => { const envois = []; return { envois, etat: {}, session: async () => ({ id: 'x' }), droit: async () => droit !== false,
  images: { executer: async (f, s) => ({ image: s }) }, post: async (ch, c) => { envois.push([ch, c]); const k = envois.length - 1; return { json: typeof rep === 'function' ? rep(k, c) : rep }; } }; };
const ph = (n) => Array.from({ length: n }, (_, i) => D + Buffer.from('P' + i).toString('base64'));
(async () => {
  let c = ctxDe({ ok: true, structure: { reference: { propre: false }, photos: [{ n: 2, piece: 'avec_autres', confiance: 99 }, { n: 3, piece: 'seule', confiance: 92 }, { n: 4, piece: 'autre', confiance: 90 }] } });
  let r = await IMP['import:trierPhotos'](c, { reference: REF, photos: ph(3), nom: 'Bague' });
  v('photo de groupe écartée, pièce seule gardée', r.ok && r.gardees.join() === '1' && r.propre === false, r);
  v('la référence part en image 1', c.envois[0][1].images[0] === REF && c.envois[0][1].images.length === 4, c.envois[0]);
  c = ctxDe((k, q) => ({ ok: true, structure: { reference: { propre: true }, photos: q.images.slice(1).map((x, i) => ({ n: i + 2, piece: i === 0 ? 'seule' : 'autre', confiance: 90 })) } }));
  r = await IMP['import:trierPhotos'](c, { reference: REF, photos: ph(7) });
  v('sept photos : trois appels, positions justes', c.envois.length === 3 && r.gardees.join() === '0,3,6', r);
  c = ctxDe({ ok: true, structure: { reference: {}, photos: [{ n: 2, piece: 'seule', confiance: 50 }, { n: 3, piece: 'seule', confiance: 95, texte: true }] } });
  r = await IMP['import:trierPhotos'](c, { reference: REF, photos: ph(2) });
  v('hésitation ou numéro imprimé : pas gardée', r.ok && !r.gardees.length, r);
  c = ctxDe((k) => (k ? { ok: false, motif: 'budget' } : { ok: true, structure: { reference: {}, photos: [{ n: 2, piece: 'autre', confiance: 99 }] } }));
  r = await IMP['import:trierPhotos'](c, { reference: REF, photos: ph(5) });
  v('un lot en échec : échec dit, jamais « aucune »', !r.ok && r.motif === 'budget', r);
  r = await IMP['import:trierPhotos'](ctxDe({}, false), { reference: REF, photos: [] }); v('sans droit : refusé', r.motif === 'droit', r);

  // la règle du cœur : importModifier, tel que généré
  const coeur = fs.readFileSync(path.join(__dirname, '../src/moteur/import-coeur.js'), 'utf8'), i0 = coeur.indexOf('const importModifier = '), i1 = coeur.indexOf('\n  };', i0) + 5;
  const mo = path.join(__dirname, '../src/moteur'), figes = fs.readdirSync(mo).filter((f) => /-coeur\.js$/.test(f) && /^const _?CAT_LABELS = \{/m.test(fs.readFileSync(path.join(mo, f), 'utf8')));
  v('aucun cœur ne fige la liste des catégories', !figes.length, figes);
  const G = 'https://f.test/groupe.jpg', A = 'https://f.test/seule.jpg', N = 'https://r2.test/products/n.jpg';
  const fiche = () => ({ id: 'F1', statut: 'attente', categorie: 'accessoires', photoCouleur: { Or: G }, fiche: { nom: 'Bague', images: [G, A], photos: [G, A], photosCouleur: { Or: G, Argent: A }, photosCouleurF: { gold: G } } });
  let garde = null;
  const modifier = vm.runInNewContext('(() => {' + coeur.slice(i0, i1) + '; return importModifier; })()', { _impGarde: () => null, _non: (m) => ({ ok: false, motif: m }), _impLigne: (x) => x, _impQui: () => '', _impFournisseur: () => null,
    ImportFournisseur: { getFiche: fiche, variantesDe: () => [], ecrireCoeur: async (x) => { garde = x; return { ok: true, fiche: x }; } } });
  r = await modifier('F1', { photos: [A], photosSeules: true });
  v('la photo de groupe ne revient pas par les couleurs', r.ok && garde.fiche.photos.join() === A && JSON.stringify(garde.fiche.photosCouleur) === JSON.stringify({ Argent: A }) && !Object.keys(garde.fiche.photosCouleurF).length && !Object.keys(garde.photoCouleur).length, r);
  r = await modifier('F1', { photoFichier: N, photosSeules: true });
  v('la photo du fichier devient la seule retenue', r.ok && garde.fiche.photos.join() === N && garde.fiche.images[0] === N && garde.fiche.images.length === 3, r);
  r = await modifier('F1', { photoFichier: 'https://f.test/x.jpg' }); v('une adresse hors de notre stockage est refusée', r.motif === 'photo_invalide', r);

  // l'enchaînement de la fenêtre
  const page = fs.readFileSync(path.join(__dirname, '../src/fenetres/import.js'), 'utf8'), p0 = page.indexOf('  function photosJustes('), p1 = page.indexOf('\n  }\n', p0) + 5;
  const code = page.slice(p0, p1).replace(/\$\{T\("([^"]*)"\)\}/g, '$1');
  const metalVu = {};
  const fct = (nom) => { const a = page.indexOf('  function ' + nom + '('); if (a < 0) throw new Error(nom); return page.slice(a, page.indexOf('\n  }\n', a) + 4).replace(/\$\{T\("([^"]*)"\)\}/g, '$1').trim(); };
  const jouer = async (tri, pose, ligne, reg, duF, telecharge, vu) => { const appels = [];
    const f = vm.runInNewContext('(() => { ' + fct('lireRef') + '\n' + fct('poser') + '\nreturn (' + code.trim() + '); })()', { Promise, METAL_VU: metalVu, remplacer() {}, expliquer: (x) => 'motif:' + (x && x.motif), P: { importFournisseur: { images: async (u) => ({ ok: true, images: u.map((x) => (telecharge === false ? { ok: false } : { ok: true, data: D + 'QQ==' })) }) } },
      appeler: async (op, a) => { appels.push([op, a]); return op === 'import:trierPhotos' ? tri : op === 'import:modifier' ? { ok: true, fiche: { id: 'F1', m: 1 } } : pose; } });
    return { r: await f(fiche(), ligne, reg, () => {}, duF, vu), appels }; };
  const L = { image: REF, nom: 'Bague' }, R = { iso: true, prix: 0.152 };
  let j = await jouer({ ok: true, gardees: [1], propre: false }, null, L, R, false);
  v('une bonne photo : gardée, rien de payant', j.appels.length === 2 && j.appels[1][1][1].photos.join() === A && !j.r.note, j);
  j = await jouer({ ok: true, gardees: [], propre: false }, { ok: true, fiche: { id: 'F1' }, refaite: true, iso: '' }, L, R, false);
  v('aucune : photo du fichier refaite au prix annoncé, à comparer', j.appels[1][0] === 'import:photoFichier' && j.appels[1][1][1].isoler && j.appels[1][1][1].prixAnnonce === 0.152 && /comparez/.test(j.r.note), j);
  j = await jouer({ ok: true, gardees: [], propre: false }, { ok: true, fiche: { id: 'F1' }, refaite: false, iso: 'non_demande' }, L, {}, false);
  v('case décochée : rien de payant, numéro signalé', j.appels[1][1][1].isoler === false && /à retirer/.test(j.r.note), j);
  j = await jouer({ ok: false, motif: 'ia_injoignable' }, null, L, R, false); v('IA muette : rien de payant, à vérifier', j.appels.length === 1 && /à vérifier/.test(j.r.note), j);
  j = await jouer({ ok: true, gardees: [], propre: false }, { ok: true, fiche: { id: 'F1' }, refaite: true, iso: '' }, L, R, false, false); v('photos du fournisseur illisibles : celle du fichier', j.appels.length === 2 && j.appels[0][1][0].photos.length === 0 && j.appels[1][0] === 'import:photoFichier', j);
  j = await jouer({ ok: true, gardees: [], propre: true }, null, L, {}, true); v('fiche du fichier déjà propre, case décochée : rien', j.appels.length === 1 && !j.r.note, j);
  j = await jouer(null, { ok: true, fiche: { id: 'F1' }, refaite: true, iso: '' }, L, R, true, true, { ok: true, gardees: [], propre: true, metal: 'or' });
  v('fiche du fichier : un seul regard (déjà fait), puis isolée', j.appels.length === 1 && j.appels[0][0] === 'import:photoFichier' && j.appels[0][1][1].isoler === true && /comparez/.test(j.r.note), j);
  j = await jouer(null, { ok: true, fiche: { id: 'F1' }, refaite: true, iso: '' }, L, R, true, true, { ok: false }); v('regard impossible : la photo du fichier sert quand même', j.appels.length === 1 && j.appels[0][0] === 'import:photoFichier', j);
  await jouer({ ok: true, gardees: [1], metal: 'acier', metalLigne: 'Métal : Acier inoxydable' }, null, L, R, false); v('le métal vu est retenu pour la fiche', metalVu.F1 === 'Métal : Acier inoxydable', metalVu);
  // exact, ou fait avec le fichier : plus jamais « à choisir »
  const decider = vm.runInNewContext('(' + fct('deciderLigne') + ')', {}), dl = (c9) => { const x9 = { cands: c9 }; decider(x9); return x9; };
  let e9 = dl([{ final: 0.89 }, { final: 0.5 }]); v('89 % : pas exact, pistes gardées', e9.etat === 'introuvable' && e9.choix === null && !e9.cands.length && e9.faibles.length === 2, e9);
  e9 = dl([{ final: 0.95 }, { final: 0.93 }]); v('deux jumeaux à 95 et 93 % : pas de choix demandé', e9.etat === 'introuvable' && e9.choix === null, e9);
  e9 = dl([{ final: 0.95 }, { final: 0.7 }]); v('95 %, loin devant : trouvé', e9.etat === 'trouve' && e9.choix === 0, e9);
  e9 = dl([{ final: 0.4, parRef: true }]); v('même référence : trouvé', e9.etat === 'trouve', e9);
  e9 = dl([]); v('rien : introuvable', e9.etat === 'introuvable', e9);
  j = await jouer(null, null, null, R, false); v('produit choisi hors fichier : rien ne change', !j.appels.length && !j.r.note, j);
  j = await jouer(null, null, 'perdue', R, false); v('fenêtre rouverte depuis : dit, pas tu', /à vérifier/.test(j.r.note), j);

  // photoFichier, avec la vraie porte du cœur
  const { Magasin } = require('../src/moteur/magasin');
  const essai = async (cat, o, stu) => { const m = new Magasin(), f = Object.assign(fiche(), { categorie: cat, fournisseurId: 'S1', cree: '2027-01-01' }); let stuN = 0;
    m.set('elg_import_fiches', JSON.stringify([f]));
    ST['studio:traiter'] = async () => { stuN++; return stu; };
    const x = Object.assign(ctxDe({}), { magasin: m, maintenant: () => Date.now(), aleatoire: () => 0.5, turso: async () => ({ ok: true }) }); let r2;
    try { r2 = await IMP['import:photoFichier'](x, 'F1', o); } catch (e) { r2 = { leve: String(e && e.stack || e) }; } return { r: r2, stuN }; };
  const PE = require('../src/moteur/produits-ecriture'), poses = []; PE.deposer = async (c2, d) => { poses.push(d); return N; };
  const HD = D + 'SEQ=', bon = { ok: true, image: HD }, O = { image: REF, isoler: true, prixAnnonce: 0.152 };
  let t = await essai('accessoires', O, bon);
  v('bijou : UNE génération, rangée, seule photo de la fiche', t.r.ok && t.r.refaite && t.stuN === 1 && poses.pop() === HD && t.r.fiche.fiche.photos.join() === N, t);
  t = await essai('accessoires', { image: REF, propre: true }, bon); v('déjà propre, sans la case : telle quelle, rien de payant', t.r.ok && !t.r.refaite && !t.stuN && poses.pop() === REF, t);
  t = await essai('accessoires', Object.assign({}, O, { propre: true }), bon); v('déjà propre, case cochée : isolée quand même', t.r.ok && t.r.refaite && t.stuN === 1 && poses.pop() === HD, t);
  t = await essai('robes', O, bon); v('pas un bijou : rien de payant, dit', t.r.ok && !t.stuN && t.r.iso === 'pas_un_bijou', t);
  t = await essai('accessoires', { image: REF, isoler: true }, bon); v('sans prix annoncé : rien de payant', t.r.ok && !t.stuN && t.r.iso === 'non_demande', t);
  t = await essai('accessoires', O, { ok: false, motif: 'plafond' }); v('plafond : photo brute posée, motif dit', t.r.ok && !t.r.refaite && t.r.iso === 'plafond', t);
  t = await essai('accessoires', { image: 'https://x.test/a.jpg', isoler: true, prixAnnonce: 1 }, bon); v('image invalide : refusée', t.r.motif === 'photo_invalide' && !t.stuN, t);

  // le parcours : une bague Alibaba sans couleur, retenue depuis le fichier
  const prep = async (brut, ligne) => { const m = new Magasin(); m.set('elg_suppliers', JSON.stringify([{ id: 'S1', name: 'Liberty', active: true, importSite: 'https://liberty.en.alibaba.com', importType: 'accessoires' }]));
    const x = Object.assign(ctxDe({}), { magasin: m, maintenant: () => Date.now(), aleatoire: () => 0.5, turso: async () => ({ ok: true }), brut: async () => ({ ok: false, status: 500, texte: '{}' }) });
    return IMP['import:preparer'](x, { fournisseurId: 'S1', categorie: 'accessoires', recherche: 'x', brut, ligne }); };
  const BR = { url: 'https://liberty.en.alibaba.com/p/1', titre: 'Bagues Géométriques Tendance En Acier Inoxydable, Personnalisées - Buy Product on Alibaba.com', description: 'Bague en acier inoxydable. Poids : 10 g', prix: 1.2, devise: 'CAD', images: ['https://s.alicdn.com/a.jpg'], tailles: [], couleurs: [], variantes: [] };
  let q = await prep(BR, { nom: 'Bague ondulée bicolore' });
  v('la fiche porte le nom du fichier', q.ok && q.fiche.fiche.nom === 'Bague ondulée bicolore', q);
  v('sans couleur déclarée : celle du métal, variantes comprises', q.ok && q.fiche.fiche.couleurs.length === 1 && q.fiche.fiche.variantes.length === 1 && q.fiche.fiche.variantes[0].dispo !== false, q.ok && [q.fiche.fiche.couleurs, q.fiche.fiche.variantes]);
  q = await prep(BR, null);
  v('hors fichier : titre du fournisseur sans « Buy … », couleur laissée à la personne', q.ok && /Personnalisées$/.test(q.fiche.fiche.nom) && !q.fiche.fiche.couleurs.length, q);
  // completerEtCreer, la vraie fonction
  const k0 = page.indexOf('  function completerEtCreer('), code2 = page.slice(k0, page.indexOf('\n  }\n', k0) + 4).replace(/\$\{T\("([^"]*)"\)\}/g, '$1').trim();
  const finir = async (V, reg, note, refus, plus) => { let pose = null, cree = 0, nPose = 0, courante = Object.assign({ id: 'F1', fiche: { nom: 'Bague', variantes: V } }, (plus && plus.x) || {});
    const fn = vm.runInNewContext('(() => { ' + fct('poser') + '\nreturn (' + code2 + '); })()', { Promise, SELC: {}, setTimeout: (g9) => g9(), METAL_VU: (plus && plus.metal) || {}, chargerEntrepots: async () => {}, locDefaut: () => 'maison', CTX: { peutCreer: true }, remplacer: (y) => { courante = y; }, fiche: () => courante, calculQte: (y) => ({ q: Object.values(y.commande || {}).reduce((t2, n2) => t2 + n2, 0) }), aRegler: (y, k2) => (k2.q ? [] : ['les quantités (le stock)']),
      expliquer: () => 'refus', detailCree: () => 'd', creerProduit: async () => { cree++; return { ok: true, pid: 'P1', d: {}, ton: 'bon' }; },
      appeler: async (op, a2) => { pose = a2[1]; nPose++; return (refus === true || nPose <= (refus || 0)) ? { ok: false, motif: 'nuage' } : { ok: true, fiche: Object.assign({}, courante, a2[1]) }; } });
    return { r: await fn(courante, reg, () => {}, note), pose, cree, nPose }; };
  let z = await finir([{ id: 'v1', dispo: true }], { q: 2, fic: true, info: 'Couleur déduite : Argent.' }, 'Photo refaite.');
  v('photo à comparer : produit créé, HORS LIGNE, et dit', z.cree === 1 && z.r.etat === 'cree' && z.pose.enLigne === false && /Hors ligne/.test(z.r.texte) && z.r.att === true, z);
  z = await finir([{ id: 'v1', dispo: false }], { q: 2, fic: true }, ''); v('une seule variante dite épuisée : quantité du fichier', z.cree === 1 && z.pose.commande.v1 === 2 && !('enLigne' in z.pose), z);
  z = await finir([{ id: 'v1', dispo: false }, { id: 'v2', dispo: false }], { q: 2, fic: true }, ''); v('plusieurs variantes épuisées : rien n’est deviné', !z.cree && z.r.etat === 'completer', z);
  z = await finir([{ id: 'v1', dispo: true }], { q: 2, fic: true }, 'Photo refaite.', true); v('réglage refusé trois fois : pas créé (il pourrait partir en vente)', !z.cree && z.nPose === 3 && z.r.etat === 'completer', z);
  z = await finir([{ id: 'v1', dispo: true }], { q: 2, fic: true }, '', 1); v('panne passagère : réessayé, quantités et emplacement posés', z.cree === 1 && z.nPose === 2 && z.pose.emplacement === 'maison' && z.pose.commande.v1 === 2, z);
  z = await finir([{ id: 'v1', dispo: true }], { q: 2, loc: 'ent2' }, ''); v('l’emplacement choisi passe avant celui par défaut', z.pose.emplacement === 'ent2', z);
  const AC = (d9) => ({ metal: { F1: 'Métal : Acier inoxydable plaqué or' }, x: { categorie: 'accessoires', fiche: { nom: 'Bague', description: d9, variantes: [{ id: 'v1', dispo: true }] } } });
  z = await finir([], { q: 1 }, '', 0, AC('Jolie bague.')); v('or vu, fiche muette : « plaqué or » ajouté', z.pose.description === 'Jolie bague.\nMétal : Acier inoxydable plaqué or', z);
  z = await finir([], { q: 1 }, '', 0, AC('Argent 925.')); v('métal déclaré par le fournisseur : jamais contredit', !('description' in z.pose), z);
  // le regard sur la photo, puis la fiche faite avec le fichier
  c = ctxDe({ ok: true, structure: { reference: { propre: false, bijou: true, or: true, vue: 'Parure  en losanges.' }, photos: [] } });
  r = await IMP['import:trierPhotos'](c, { reference: REF, photos: [] }); v('l’or se voit : métal et description rendus', r.ok && r.metal === 'or' && r.metalLigne === 'Métal : Acier inoxydable plaqué or' && r.vue === 'Parure en losanges.', r);
  r = await IMP['import:trierPhotos'](ctxDe({ ok: true, structure: { reference: { bijou: false, or: false }, photos: [] } }), { reference: REF, photos: [] }); v('pas un bijou : aucun métal inventé', r.ok && r.metal === '', r);
  const duF2 = async (ligne) => { const m = new Magasin(); m.set('elg_suppliers', JSON.stringify([{ id: 'S1', name: 'Liberty', active: true, importSite: 'https://liberty.en.alibaba.com', importType: 'accessoires' }]));
    const x = Object.assign(ctxDe({}), { magasin: m, maintenant: () => Date.now(), aleatoire: () => 0.5, turso: async () => ({ ok: true }), brut: async () => ({ ok: false, status: 500, texte: '{}' }) });
    return IMP['import:depuisFichier'](x, { fournisseurId: 'S1', categorie: 'accessoires', fichier: 'f.xlsx', ligne: Object.assign({ nom: 'Parure losanges', ref: '1-1', prix: 5, devise: 'USD', imageUrl: 'https://s.alicdn.com/b.jpg' }, ligne) }); };
  for (const [m9, t9] of [['or', 'Acier inoxydable plaqué or'], ['acier', 'Acier inoxydable']]) { q = await duF2({ metal: m9, vue: 'Parure en losanges.' });
    v('fiche du fichier : « Métal : ' + t9 + ' »', q.ok && q.fiche.fiche.description.split('\n').pop() === 'Métal : ' + t9 && /losanges/.test(q.fiche.fiche.description), q.ok ? q.fiche.fiche.description : q); }
  q = await duF2({ metal: 'or', composition: 'Argent 925', compositionSure: true }); v('composition déclarée : gardée', q.ok && !/plaqué or/.test(q.fiche.fiche.description), q.ok ? q.fiche.fiche.description : q);
  console.log(ko ? '\n' + ko + ' ÉCHEC(S)' : '\nTOUT EST BON'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
