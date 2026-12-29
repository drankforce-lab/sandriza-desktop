'use strict';
/* ══ IMPORTATION DE PHOTOS — LOT 3 : LA FICHE CONSTRUITE ET VALIDÉE (2026-12-07) ══════════════════════════════════════
   Maquette validée : étape 4 « Fiches » — à gauche les photos retenues et la qualité de la fiche, au centre les champs
   (chacun avec sa SOURCE : photos, étiquette, demandé pour le lot, estimé, à remplir), à droite « Avant de créer ».

     · importphotos:fichesPlan      une fiche par pièce, bâtie de ce que le lot sait déjà (regroupement, Studio) ;
     · importphotos:questions       ce qu'une photo ne peut pas savoir — tailles, stock par taille, prix, coût, marque,
                                     entrepôt — demandé UNE fois pour tout le lot, puis ajustable fiche par fiche ;
     · importphotos:rediger         UNE fiche rédigée par Claude d'après ses photos (payant) : nom, description, style,
                                     poids estimé, et — SEULEMENT si une photo d'étiquette est là — la composition et
                                     l'entretien LUS sur l'étiquette, jamais devinés ;
     · importphotos:ficheModifier   ce qu'elle change (un champ saisi n'est plus jamais écrasé par le lot ni par l'IA) ;
     · importphotos:ficheValider    les contrôles « Avant de créer » ; un contrôle BLOQUANT refuse la validation ;
     · importphotos:fichesTerminer  l'étape close quand chaque pièce gardée a sa fiche validée.

   ⚠ RIEN N'EST CRÉÉ dans la boutique : la création (avec le contrôle de rendu et la vérification) est le lot 4.
   ⚠ (2026-12-27, sa demande) SANS ÉTIQUETTE LUE : « 100 % Fibres Mixtes » (permis quand la fibre est inconnue), et l'entretien
     PROPOSÉ d'après le tissu vu sur les photos ; le tissu vu ne devient jamais une composition. Tout s'ajuste ensuite.
   ⚠ LA COMPOSITION, C'EST LA LOI (étiquetage des textiles) : elle n'est JAMAIS devinée d'après l'aspect. Lue sur une
     photo d'étiquette, elle reste « à confirmer » tant qu'elle ne l'a pas confirmée d'un clic. La description, elle, ne
     nomme AUCUNE fibre (la même règle que « Rédiger avec l'IA ») : une seconde demande si l'IA en nomme une.
   ⚠ Les contrôles partent en CODES (cle, r ok|att|non, v) : la fenêtre les écrit dans sa langue. */
const { non } = require('../outils');
const CLES = require('../cles.json');
const D = require('../donnees');
const FIB = require('../fibres');
const NOMS = require('../noms-produits');
const CAB = require('../cabine');
const PAST = require('../pastilles');
const IP = () => require('./import-photos').interne;
const FC = () => require('./fibres').interne;

const ETAPES_OK = ['studio_fini', 'fiches', 'fiches_pretes', 'rendu', 'verification', 'publication', 'termine'];
const CATS = () => Object.keys(CLES.CAT_LABELS || {});   // vivante : les catégories ajoutées par la boutique y sont
const ENTRETIEN = new Set((CLES.ENTRETIEN || []).map((c) => c.cle));
const TONS = ['chaleureux', 'sobre', 'court'];
const ORDRE_ROLES = ['face', 'plat', 'dos', 'detail', 'porte'];
const MAX_PHOTOS_FICHE = 6;   // 1 principale + 5, la règle de la boutique
const COUT_REDACTION = 0.03;  // l'estimation montrée AVANT (le coût réel vient du relais)

const familleDe = (cat) => (cat === 'accessoires' ? 'accessoires' : cat === 'chaussures' ? 'chaussures' : 'vetements');
const nombre = (v, max) => { const n = parseFloat(String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.')); return (n > 0 && n <= (max || 1e6)) ? Math.round(n * 100) / 100 : null; };
const entier = (v, max) => { const n = parseInt(v, 10); return (n >= 0 && n <= (max || 1e5)) ? n : null; };
const sansAccent = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const normal = (t) => sansAccent(t).replace(/[^a-z0-9]+/g, ' ').trim();

const ANGLICISMES = CLES.ANGLICISMES || [];
const anglicismesDans = (t) => {
  const txt = ' ' + String(t || '').toLowerCase() + ' ';
  return ANGLICISMES.filter(([m]) => new RegExp('(^|[^a-zà-ÿ-])' + m.replace(/[-\s]/g, '[-\\s]?') + '([^a-zà-ÿ-]|$)', 'i').test(txt)).map(([m]) => m);
};

// ── ce que la boutique connaît : tailles, couleurs, styles, genres, entrepôts ──
function referentiel(ctx) {
  const mg = ctx.magasin, meta = D.invMeta(mg);
  return {
    tailles: (meta.sizes || []).map(String), taillesPar: D.taillesParSection(mg),
    couleurs: D.nomsCouleurs(mg),
    styles: (meta.styles || []).map((s) => ({ cle: String(s.key), libelle: String(s.label || s.key) })),
    genres: (meta.genres || []).map((g) => ({ cle: String(g.key), libelle: String(g.label || g.key) })),
    entrepots: (D.entrepots(mg) || []).map((w) => ({ id: String(w.id), nom: nomEntrepot(mg, w) })),
    categories: CATS().map((c) => ({ cle: c, libelle: CLES.CAT_LABELS[c] })),
    entretien: (CLES.ENTRETIEN || []).map((c) => ({ cle: c.cle, fr: c.fr, en: c.en, groupe: c.groupe })),
  };
}

// Le nom d'un entrepôt comme dans la fiche produit : son libellé (lieu - casier - section) et sa référence ; jamais son code interne.
function nomEntrepot(mg, w) {
  const nom = [w.code, w.reference].map((x) => String(x || '').trim()).filter(Boolean).join(' — ') || String(w.name || w.nom || '').trim();
  if (nom) return nom;
  let lieux = []; try { lieux = JSON.parse(mg.get('elg_lieux')) || []; } catch (e) { lieux = []; }
  const l = (Array.isArray(lieux) ? lieux : []).find((x) => x && x.id === w.lieuId);
  return [l && l.nom, w.casier, w.section].map((x) => String(x || '').trim()).filter(Boolean).join(' - ') || String(w.id);
}

/* ══ LA COMPOSITION ET L'ENTRETIEN PAR DÉFAUT (2026-12-27, sa demande) ══
   Composition : « 100 % Fibres Mixtes » tant qu'aucune étiquette n'est lue et que rien n'est saisi (vidée par elle : reste vide).
   Entretien : les fibres de la composition connue, sinon le tissu VU sur les photos (e.tissus, rendu par la rédaction), sinon les
   mots de la fiche (« denim », « tricot »…), sinon le plus prudent. Des consignes lues ou saisies ne sont jamais remplacées. */
const MIXTE = '100 % Fibres Mixtes';
const TISSUS = [
  [/tricot|maille|lainage|boucle|feutre/, ['laine', 'acrylique']],
  [/satin|soyeu|dentelle|mousseline|voile|tulle|crepe|organza|velours|broderie/, ['viscose']],
  [/denim|\bjeans?\b|chino|popeline|gabardine|cotele|gaufre/, ['coton']],
  [/jersey|molleton|t-shirt/, ['coton', 'polyester']],
];
function fibresDe(compo) {
  const l = [];
  String(compo || '').split(/[,;/+]| et /i).forEach((p) => {
    const m = /(\d+(?:[.,]\d+)?)\s*%/.exec(p), pct = m ? parseFloat(m[1].replace(',', '.')) : 100;
    FIB.fibresNommees(p).forEach((x) => l.push({ fibre: x.cle, pct }));
  });
  return l.filter((x) => FC().FIBRE[x.fibre]);
}
function completerEntretien(lot, f) {
  if (['studio_fini', 'fiches', 'fiches_pretes'].indexOf(lot.etape) < 0 || f.produitId || familleDe(f.categorie) !== 'vetements') return;
  const e = f.entretien = f.entretien || { codes: [], autre: '', composition: '', source: '', confirmee: false };
  if (!e.composition && !f.saisi.compoVide) { e.composition = MIXTE; e.source = 'defaut'; e.confirmee = true; }
  if ((e.codes || []).length && !e.codesSource) e.codesSource = e.source === 'etiquette' ? 'etiquette' : 'saisi';   // une fiche d'avant
  if (f.saisi.codes || e.codesSource === 'etiquette' || e.codesSource === 'saisi') return;
  const g = (lot.groupes || []).find((x) => x.id === f.groupe) || {};
  const mots = sansAccent([f.nom, f.description, g.nom].concat(photosDe(lot, f.groupe).map((p) => (p.analyse ? (p.analyse.piece || '') + ' ' + (p.analyse.signature || '') : ''))).join(' '));
  if (/\bcuir\b|similicuir|suede|\bdaim\b/.test(mots)) { e.codes = ['pas_lavage', 'pas_javel', 'pas_sech', 'pas_rep'].filter((k) => ENTRETIEN.has(k)); e.codesSource = 'tissu'; return; }
  const connues = fibresDe(e.composition);
  if (connues.length) { e.codes = FC().entretienPropose(connues); e.codesSource = 'composition'; return; }
  const vus = (e.tissus && e.tissus.length) ? e.tissus : [].concat(...TISSUS.filter(([re]) => re.test(mots)).map(([, l]) => l));
  e.codes = FC().entretienPropose([{ fibre: 'mixte', pct: 100 }], { principale: vus[0], possibles: vus.slice(1) });
  e.codesSource = vus.length ? 'tissu' : 'prudent';
}

// ── les photos d'une pièce, telles qu'elles iront sur la fiche ──
function urlRetenue(p) {
  const s = p.studio || {};
  if (s.choix === 'resultat' && s.resultat && s.resultat.apercu) return String(s.resultat.apercu);
  return String(p.apercu || '');
}
function photosDe(lot, gid) {
  return lot.photos.filter((p) => p.groupe === gid && p.role !== 'ecarter');
}
// (2026-12-28) l'image de l'ensemble (la personne et ses pièces), composée au Studio : la principale, tant qu'une autre n'est pas choisie
const decompoFiche = (lot, f) => { const g = (lot.groupes || []).find((x) => x.id === f.groupe), d = g && g.ensemble && !f.sansEnsemble && g.decompo; return d && d.montage && d.montage.url ? d : null; };
const montageDe = (lot, f) => { const d = decompoFiche(lot, f), id = d ? d.montage.id || 'montage' : ''; return d && (f.exclues || []).indexOf(id) < 0 ? { id, role: 'face', url: d.montage.url, studio: true, montage: true, qc: '' } : null; };
function photosFiche(lot, f) {
  const ex = new Set(f.exclues || []);
  const ph = photosDe(lot, f.groupe).filter((p) => p.role !== 'etiquette' && !ex.has(p.id));
  const rang = (p) => { const i = ORDRE_ROLES.indexOf(p.role); return i < 0 ? 9 : i; };
  ph.sort((a, b) => (rang(a) - rang(b)) || ((a.ordre || 0) - (b.ordre || 0)));
  if (f.principale) { const i = ph.findIndex((p) => p.id === f.principale); if (i > 0) ph.unshift(ph.splice(i, 1)[0]); }
  const mt = montageDe(lot, f), L = ph.slice(0, MAX_PHOTOS_FICHE - (mt ? 1 : 0)).map((p) => ({ id: p.id, role: p.role, url: urlRetenue(p), studio: !!(p.studio && p.studio.choix === 'resultat'),
    qc: (p.studio && p.studio.choix === 'resultat' && p.studio.qc) ? p.studio.qc.verdict : '' }));
  if (mt) L.splice(f.principale && L[0] && L[0].id === f.principale ? 1 : 0, 0, mt);
  return L;
}
const etiquettesDe = (lot, gid) => photosDe(lot, gid).filter((p) => p.role === 'etiquette' || (p.analyse && p.analyse.genre === 'etiquette'));

/* ══ LA COULEUR, LUE SUR LA PHOTO PRINCIPALE (2026-12-28, sa demande : « elle devrait utiliser aussi notre nouvelle détection de
   pastille mixte ») ══ La même lecture que le bouton « Détecter » de la fiche produit, sur le poste, sans crédit : « noir et brun »
   au lieu de la seule couleur devinée au regroupement. Une couleur choisie par elle ne change jamais ; chaque photo est lue une
   fois (f.couleurPhoto), et relue si la photo principale change. */
const aLire = (lot, f) => {
  if (['studio_fini', 'fiches'].indexOf(lot.etape) < 0 || f.produitId || f.validee || f.creer === false || f.saisi.couleurs) return '';
  const u = (photosFiche(lot, f).find((p) => !p.montage) || {}).url || '';   // la couleur se lit sur le vêtement, pas sur le montage
  return u && u !== f.couleurPhoto ? u : '';
};
async function poserCouleurs(ctx, lotId, gid) {
  const { lot } = relire(ctx, lotId);
  if (!lot || !lot.fiches) return;
  const file = Object.keys(lot.fiches).filter((k) => !gid || k === gid).map((k) => ({ k, u: aLire(lot, lot.fiches[k]) })).filter((x) => x.u);
  if (!file.length) return;
  const lues = [];
  const suivre = async () => {
    for (let x = file.shift(); x; x = file.shift()) {
      try {
        const j = await IP().jpegDe(ctx, { id: 'fiche:' + x.u, apercu: x.u });
        const r = j ? await ctx.images.couleursLues(j) : null;
        if (!r || r.err) continue;                       // photo pas lue : on réessaiera
        const l = PAST.lireGroupes(r.groupes);
        lues.push({ k: x.k, u: x.u, nom: l ? l.nom : '' });
      } catch (e) {}
    }
  };
  await Promise.all([suivre(), suivre(), suivre()]);
  if (!lues.length) return;
  // relu APRÈS les lectures : une autre écriture du lot ne se perd pas
  const { o, lot: l2 } = relire(ctx, lotId);
  if (!l2 || !l2.fiches) return;
  lues.forEach((x) => {
    const f = l2.fiches[x.k];
    if (!f || aLire(l2, f) !== x.u) return;
    f.couleurPhoto = x.u;
    if (x.nom) { f.couleurs = [x.nom]; f.sources.couleurs = 'photos'; }
  });
  IP().ecrire(ctx, o);
}

// ── une fiche neuve, d'après le regroupement ──
function ficheNeuve(lot, g) {
  return { groupe: g.id, creer: true, nom: '', description: '', categorie: g.categorie || null, genre: 'femme', style: '',
    couleurs: g.couleur ? [String(g.couleur).toLowerCase()] : [], tailles: [], stock: {}, prix: null, cout: null, poidsG: null,
    poidsSource: '', marque: '', entrepot: '', entretien: { codes: [], autre: '', composition: '', source: '', confirmee: false },
    redigee: false, saisi: {}, principale: '', exclues: [], validee: false, coutIA: 0, sources: {} };
}

/* Les réponses du lot, posées sur chaque fiche — SAUF sur un champ qu'elle a saisi dans la fiche. */
function appliquerQuestions(ctx, lot, f) {
  const q = lot.questions || {};
  const pose = (k, v, src) => { if (f.saisi[k]) return; f[k] = v; f.sources[k] = src; };
  const fam = familleDe(f.categorie);
  const tailles = fam === 'accessoires' ? ['TU'] : (fam === 'chaussures' ? (q.taillesChaussures || []) : (q.taillesVetements || []));
  pose('tailles', tailles.slice(), fam === 'accessoires' ? 'taille_unique' : 'lot');
  if (!f.saisi.stock) {
    const n = qteCommune(lot, f);
    const st = {}; if (n != null) f.tailles.forEach((t) => { st[t] = n; });
    f.stock = st; f.sources.stock = 'lot';
  }
  if (q.prix != null) pose('prix', q.prix, 'lot');
  if (q.cout != null) pose('cout', q.cout, 'lot');
  if (q.marque) pose('marque', q.marque, 'lot');
  if (q.entrepot) pose('entrepot', q.entrepot, 'lot');
  if (q.genre) pose('genre', q.genre, 'lot');
  if (!(f.poidsG > 0) && !f.saisi.poidsG) {
    const kg = D.poidsDefaut(ctx.magasin, { category: f.categorie });
    f.poidsG = Math.round(kg * 1000); f.poidsSource = 'categorie'; f.sources.poidsG = 'categorie';
  }
}

/* (2026-12-27) LA QUANTITÉ D'UNE PIÈCE, valable pour chacune de ses tailles : f.qte la garde tant qu'aucune taille n'a la
   sienne — sinon une quantité saisie AVANT les tailles se perdait. */
/* (2026-12-27, sa demande : « la quantité différente par taille sur chaque carte ») f.qteT = la quantité propre à une taille ;
   sans elle, celle de la pièce (f.qte), sinon la réponse commune. */
function qteCommune(lot, f) {
  const q = lot.questions || {};
  return entier(familleDe(f.categorie) === 'accessoires' && q.stockAccessoires != null ? q.stockAccessoires : q.stock, 9999);
}
const aQteT = (f) => !!f.qteT && Object.keys(f.qteT).length > 0;
function etalerQte(lot, f) {
  if (!f.saisi.stock || (f.qte == null && !aQteT(f))) return;
  const st = {}, reste = f.qte != null ? f.qte : qteCommune(lot, f);
  f.tailles.forEach((t) => { const n = f.qteT && f.qteT[t] != null ? f.qteT[t] : reste; if (n != null) st[t] = n; });
  f.stock = st;
}
/* Les réponses d'UNE pièce : remplie = à elle (« saisi ») ; vide = elle reprend la réponse commune. */
function repondrePiece(f, d, tailles) {
  const poser = (k, v, vide) => { if (v == null) { delete f.saisi[k]; delete f.sources[k]; f[k] = vide; } else { f[k] = v; f.saisi[k] = true; f.sources[k] = 'saisi'; } };
  if (d.tailles !== undefined) { const l = tailles(d.tailles); poser('tailles', l.length ? l : null, []); }
  if (d.stock !== undefined) f.qte = entier(d.stock, 9999);
  if (d.stockT && typeof d.stockT === 'object') {
    const T = Object.assign({}, f.qteT || {});
    Object.keys(d.stockT).forEach((t) => { if (!tailles([t]).length) return; const n = entier(d.stockT[t], 9999); if (n == null) delete T[t]; else T[t] = n; });
    f.qteT = T;
  }
  if (d.stock !== undefined || d.stockT) poser('stock', f.qte == null && !aQteT(f) ? null : {}, {});
  ['prix', 'cout'].forEach((k) => { if (d[k] !== undefined) poser(k, nombre(d[k], 100000), null); });
}

function construire(ctx, lot) {
  lot.fiches = (lot.fiches && typeof lot.fiches === 'object') ? lot.fiches : {};
  const vus = {};
  (lot.groupes || []).forEach((g) => {
    if (!photosDe(lot, g.id).length) return;
    vus[g.id] = 1;
    let f = lot.fiches[g.id];
    if (!f) {
      f = lot.fiches[g.id] = ficheNeuve(lot, g);
      // ce que l'analyse a LU sur une étiquette (lot 1) : une proposition, à confirmer
      const et = etiquettesDe(lot, g.id).map((p) => p.analyse && p.analyse.etiquette).filter(Boolean);
      const compo = (et.find((e) => e.composition && e.composition.length) || {}).composition;
      if (compo && compo.length) {
        f.entretien.composition = compo.map((c) => (c.pct ? c.pct + ' % ' : '') + c.fibre).join(', ');
        f.entretien.source = 'etiquette';
      }
      const marque = (et.find((e) => e.marque) || {}).marque;
      if (marque) { f.marque = marque; f.sources.marque = 'etiquette'; }
    }
    appliquerQuestions(ctx, lot, f);
    completerEntretien(lot, f);
  });
  Object.keys(lot.fiches).forEach((k) => { if (!vus[k]) delete lot.fiches[k]; });
}

/* (2026-12-07) L'ENSEMBLE d'une pièce : chaque morceau prend sa photo de face (la vue qui le montre SEUL : face, plat ou
   portée) et son dos s'il y en a un — la forme de la fiche d'ensemble (produit-enregistrer, ensembleNormaliser). */
const montageSaisie = (lot, f) => { const d = decompoFiche(lot, f); return d ? { cabine: (d.cabine && d.cabine.url) || '', portee: d.porteeUrl || '', montage: montageDe(lot, f) ? d.montage.url : '' } : {}; };
function ensembleSaisie(lot, f) {
  const e = ensembleDe(lot, f);
  // une pièce sans sa photo seule : la fiche part en pièce simple (le contrôle « Ensemble » l'a dit avant)
  return (e && e.pieces.every((x) => x.face)) ? { ensemble: { pieces: e.pieces.map((x) => ({ nom: x.nom, type: x.type, face: x.face, dos: x.dos })), ...montageSaisie(lot, f) } } : {};
}
/* (2026-12-07, l'étape Fiche) Ce que la fiche a retouché passe AVANT le regroupement : le nom et le type d'une pièce,
   la photo de face ou de dos choisie pour elle (f.ensPieces[i]) ; « vendre en pièce simple » (f.sansEnsemble). */
function ensembleDe(lot, f, avecIds) {
  const g = (lot.groupes || []).find((x) => x.id === f.groupe);
  if (!g || !g.ensemble || !Array.isArray(g.ensemble.pieces) || f.sansEnsemble) return null;
  const ex = new Set(f.exclues || []);
  const ph = photosDe(lot, f.groupe).filter((p) => p.role !== 'etiquette' && !ex.has(p.id));
  const parId = (id) => ph.find((p) => p.id === id) || null;
  const R = f.ensPieces || [];
  /* (2026-12-28, sa capture : trois photos de l'ensemble porté au complet, et « photo manquante ») UNE PHOTO DE L'ENSEMBLE
     COMPLET MONTRE CHAQUE PIÈCE : elle sert de face (et de dos) à celles qui n'ont pas la leur. Avant, la fiche partait en
     pièce simple. */
  const entier = ph.filter((p) => !(p.piece > 0));
  const faceE = ['face', 'porte', 'plat'].map((q) => entier.find((p) => p.role === q)).find(Boolean) || null, dosE = entier.find((p) => p.role === 'dos') || null;
  const pieces = g.ensemble.pieces.map((x, i) => {
    const r = R[i] || {};
    const siennes = ph.filter((p) => p.piece === i + 1);
    const face = (r.face && parId(r.face)) || ['face', 'plat', 'porte', 'detail'].map((q) => siennes.find((p) => p.role === q)).find(Boolean) || faceE;
    const dos = r.dos === '' ? null : ((r.dos && parId(r.dos)) || siennes.find((p) => p.role === 'dos') || (face === faceE ? dosE : null));
    const o = { nom: r.nom || x.nom, type: r.type || x.type, face: face ? urlRetenue(face) : '', dos: dos ? urlRetenue(dos) : '' };
    // la pièce isolée au Studio la montre SEULE : elle passe avant la photo de l'ensemble complet
    const iso = !r.face && (!face || face === faceE) && g.decompo && g.decompo.faces && g.decompo.faces[i]; if (iso) o.face = iso;
    if (avecIds) { o.faceId = face ? face.id : (iso ? 'decompo' : ''); o.dosId = dos ? dos.id : ''; }
    return o;
  });
  return { pieces };
}

// ── la fiche, telle que produit:enregistrer l'attend (le lot 4 l'envoie ; ici elle sert aux contrôles) ──
function versSaisie(lot, f) {
  const ph = photosFiche(lot, f).filter((p) => p.url);
  const couleur = (f.couleurs || [])[0] || '';
  const stock = {}, stockLoc = {};
  (f.tailles || []).forEach((t) => { const n = entier(f.stock[t], 9999) || 0; if (couleur) { stock[t + '-' + couleur] = n; if (f.entrepot && n > 0) stockLoc[t + '-' + couleur] = f.entrepot; } });
  const dos = ph.find((p) => p.role === 'dos');
  const e = f.entretien || {};
  return {
    name: String(f.nom || '').trim().slice(0, 70), price: f.prix, acquisitionCost: f.cout, weight: f.poidsG > 0 ? Math.round(f.poidsG) / 1000 : null,
    image: ph[0] ? ph[0].url : '', additionalImages: ph.slice(1).map((p) => p.url), sizes: (f.tailles || []).slice(), colors: couleur ? [couleur] : [],
    stock, stockLoc, category: f.categorie || '', description: String(f.description || ''), brand: f.marque || '', genre: f.genre || '',
    style: f.style || '', photoDos: dos ? dos.url : '',
    entretien: { codes: (e.codes || []).slice(), autre: e.autre || '', composition: e.confirmee ? (e.composition || '') : '' },
    ...ensembleSaisie(lot, f),
  };
}

// ── LES CONTRÔLES « AVANT DE CRÉER » : { cle, r, v } ──
function controler(ctx, lot, f) {
  const ref = referentiel(ctx);
  const C = [];
  const c = (cle, r, v) => C.push({ cle, r, v: v || {} });
  const ph = photosFiche(lot, f);
  const p0 = ph[0];
  const fam = familleDe(f.categorie);
  const vet = fam === 'vetements';
  // 1. la photo principale
  if (!p0) c('photo', 'non', { quoi: 'aucune' });
  else if (!p0.url) c('photo', 'non', { quoi: 'pas_rangee' });
  else if (p0.qc === 'non') c('photo', 'att', { quoi: 'qc_refusee' });
  else c('photo', p0.qc === 'att' ? 'att' : 'ok', { studio: p0.studio, qc: p0.qc });
  const nonRangees = ph.filter((p) => !p.url).length;
  if (nonRangees && p0 && p0.url) c('rangees', 'att', { n: nonRangees });
  // 2. les autres vues
  const dos = ph.some((p) => p.role === 'dos');
  if (ph.length <= 1) c('vues', 'att', { n: ph.length, dos });
  else if (vet && !dos) c('vues', 'att', { n: ph.length, dos: false });
  else c('vues', 'ok', { n: ph.length, dos });
  // 2 bis. l'ensemble : chaque pièce a besoin de sa photo seule (la règle de la fiche d'ensemble)
  const ens = ensembleDe(lot, f, true);
  if (ens) {
    const sans = ens.pieces.filter((x) => !x.faceId).map((x) => x.nom);
    c('ensemble', sans.length ? 'att' : 'ok', { n: ens.pieces.length, noms: ens.pieces.map((x) => x.nom), sans });
  }
  // 3. le nom et la catégorie
  if (!String(f.nom || '').trim()) c('nom', 'non', { quoi: 'vide' });
  else c('nom', 'ok', { n: String(f.nom).trim().length });
  if (!f.categorie) c('categorie', 'non'); else c('categorie', 'ok', { cat: f.categorie });
  // 4. la description (et la règle des fibres, celle de produit:enregistrer)
  const desc = String(f.description || '').trim();
  const mots = desc ? desc.split(/\s+/).length : 0;
  const e = f.entretien || {};
  const compo = e.confirmee ? String(e.composition || '') : '';
  const ex = FIB.exigenceComposition(f.nom, desc, compo);
  const angl = anglicismesDans(String(f.nom || '') + ' ' + desc);
  if (!desc) c('description', 'non', { quoi: 'vide' });
  else if (ex.requise && ex.vide) c('description', 'non', { quoi: 'fibre_sans_composition', mots: ex.mots });
  else if (ex.manquantes.length) c('description', 'non', { quoi: 'fibre_contredite', mots: ex.manquantes });
  else if (angl.length) c('description', 'att', { quoi: 'anglicismes', mots: angl });
  else if (mots < 20) c('description', 'att', { quoi: 'courte', n: mots });
  else c('description', 'ok', { n: mots, redigee: !!f.redigee });
  // 5. composition et entretien : lus sur l'étiquette, jamais devinés
  if (vet) {
    if (e.composition && !e.confirmee) c('composition', 'att', { quoi: 'a_confirmer', source: e.source });
    else if (e.composition && e.confirmee) c('composition', 'ok', { source: e.source });
    else c('composition', 'att', { quoi: etiquettesDe(lot, f.groupe).length ? 'illisible' : 'sans_etiquette' });
    if ((e.codes || []).length) c('entretien', 'ok', { n: e.codes.length, source: e.codesSource || e.source });
    else c('entretien', 'att', { quoi: 'vide' });
  }
  // 6. ce qu'une photo ne peut pas savoir
  if (!(f.prix > 0) || !(f.cout > 0)) c('prix', 'non', { prix: !!(f.prix > 0), cout: !!(f.cout > 0) });
  else if (f.prix <= f.cout) c('prix', 'att', { quoi: 'sous_cout', prix: f.prix, cout: f.cout });
  else c('prix', 'ok', { marge: Math.round((1 - f.cout / f.prix) * 100) });
  if (!(f.tailles || []).length) c('tailles', 'non');
  else {
    const inconnues = f.tailles.filter((t) => ref.tailles.indexOf(t) < 0);
    if (inconnues.length) c('tailles', 'non', { quoi: 'inconnues', tailles: inconnues });
    else c('tailles', 'ok', { tailles: f.tailles });
  }
  const total = (f.tailles || []).reduce((s, t) => s + (entier(f.stock[t], 9999) || 0), 0);
  if (!total) c('stock', 'non'); else c('stock', 'ok', { n: total });
  if (ref.entrepots.length) {
    if (!f.entrepot) c('entrepot', 'non');
    else if (!ref.entrepots.some((w) => w.id === f.entrepot)) c('entrepot', 'non', { quoi: 'inconnu' });
    else c('entrepot', 'ok');
  }
  if (!(f.couleurs || []).length) c('couleur', 'non');
  else if (ref.couleurs.indexOf(f.couleurs[0]) < 0 && !PAST.melange(ctx.magasin, f.couleurs[0])) c('couleur', 'att', { quoi: 'nouvelle', couleur: f.couleurs[0] });
  else c('couleur', 'ok', { couleur: f.couleurs[0] });
  if (!(f.poidsG > 0)) c('poids', 'non');
  else c('poids', f.poidsSource === 'saisi' || f.poidsSource === 'etiquette' ? 'ok' : 'att', { g: Math.round(f.poidsG), source: f.poidsSource });
  // 7. la cabine d'essayage : un vêtement AVEC photo de dos l'exigera à la création
  if (CAB.cabineRequise(f.categorie, f.nom) && dos && !CAB.cabineEnsemble({ category: f.categorie, ensemble: ensembleDe(lot, f) })) c('cabine', 'att', { quoi: 'a_generer' });
  // 8. un doublon dans la boutique : même catégorie, même couleur, nom presque pareil
  // (2026-12-28) le MÊME nom qu'un article, ou qu'une autre fiche du lot : bloquant — l'enregistrement le refuserait
  const pris = f.produitId ? null : NOMS.dejaPris(ctx.magasin, f.nom, '')
    || Object.values(lot.fiches || {}).filter((x) => x && x !== f && !x.produitId && x.creer !== false && x.nom && NOMS.semblables(x.nom, f.nom)).map((x) => ({ name: x.nom }))[0] || null;
  const doublon = pris || doublonDe(ctx, f);
  if (pris) c('doublon', 'non', { nom: pris.name, sku: pris.sku || '', id: pris.id || '' });
  else if (doublon) c('doublon', 'att', { nom: doublon.name, sku: doublon.sku || '', id: doublon.id });
  else c('doublon', 'ok');
  return C;
}
function doublonDe(ctx, f) {
  const n = normal(f.nom);
  if (!n) return null;
  const mots = new Set(n.split(' ').filter((m) => m.length > 2));
  let prods = [];
  try { prods = D.produits(ctx.magasin) || []; } catch (e) { prods = []; }
  return prods.find((p) => {
    if (!p || p.category !== f.categorie) return false;
    const pn = normal(p.name);
    if (pn === n) return true;
    const pm = pn.split(' ').filter((m) => m.length > 2);
    if (!pm.length || !mots.size) return false;
    const communs = pm.filter((m) => mots.has(m)).length;
    const memeCouleur = (p.colors || []).map((x) => String(x).toLowerCase()).indexOf((f.couleurs || [])[0]) >= 0;
    return memeCouleur && communs / Math.max(pm.length, mots.size) >= 0.75;
  }) || null;
}
const noteDe = (C) => {
  const tot = C.length || 1, ok = C.filter((x) => x.r === 'ok').length, att = C.filter((x) => x.r === 'att').length;
  return { pct: Math.round(((ok + att * 0.5) / tot) * 100), bloquants: C.filter((x) => x.r === 'non').length, avertissements: att };
};
function etatFiches(ctx, lot) {
  const out = {};
  Object.keys(lot.fiches || {}).forEach((k) => {
    const f = lot.fiches[k];
    const C = controler(ctx, lot, f);
    const g = (lot.groupes || []).find((x) => x.id === k);
    out[k] = { controles: C, note: noteDe(C), photos: photosFiche(lot, f), etiquettes: etiquettesDe(lot, k).map((p) => ({ id: p.id, url: p.apercu || '' })),
      // (2026-12-07) l'ensemble de la fiche : ses pièces, la photo de chacune, et toutes les photos où la choisir
      ensembleDispo: !!(g && g.ensemble), ensemble: ensembleDe(lot, f, true),
      choixPhotos: (g && g.ensemble) ? photosDe(lot, k).filter((p) => p.role !== 'etiquette').map((p) => ({ id: p.id, url: urlRetenue(p), role: p.role, piece: p.piece || 0, ordre: p.ordre })) : [] };
  });
  return out;
}

// ── LA RÉDACTION (Claude, d'après les photos) ──
const CONSIGNE = (o) => `Tu prépares la fiche d'un produit pour ${o.marque}, une boutique de mode québécoise. `
  + `Voici ${o.n} photo${o.n > 1 ? 's' : ''} ${o.ensemble ? 'du MÊME ensemble' : 'de LA MÊME pièce'}, numérotée${o.n > 1 ? 's' : ''} de 1 à ${o.n} : ${o.roles}. `
  + (o.ensemble ? `Cette fiche vend un ENSEMBLE de ${o.ensemble.length} pièces, vendues ensemble seulement, une taille pour tout l'ensemble : `
    + `${o.ensemble.join(' + ')}. Le nom présente l'ENSEMBLE (« Ensemble Alizé », « Duo Tadoussac ») ; la description présente chaque `
    + `pièce, puis la façon de les porter ensemble ; poidsGrammes = le poids de l'ensemble complet.
` : '')
  + `Catégorie : ${o.categorie}. Couleur : ${o.couleur || 'à voir sur la photo'}.\n`
  + `Propose, en français québécois soigné :\n`
  + `- nom : un NOM DE PRODUIT ORIGINAL, à la manière de la boutique (« Chemise Walla », « Robe Alizé », « Veste Tadoussac ») : `
  + `le type de pièce suivi d'un nom propre évocateur ; jamais une simple description ; 2 à 4 mots, 40 caractères au plus, sans `
  + `la marque, sans émoji, sans guillemets ;\n`
  + `- description : ${o.ton}. Décris la coupe, l'aspect et le toucher, et une occasion de la porter, d'après ce qui SE VOIT. `
  + `N'invente rien d'invérifiable (prix, provenance). Ne commence pas par le nom ;\n`
  + `- style : une clé de cette liste, ou null : ${o.styles} ;\n`
  + `- poidsGrammes : ton estimation réaliste du poids d'UNE pièce, sans emballage ;\n`
  + `- tissus : 1 à 3 clés, de la plus probable à la moins probable, du tissu tel qu'il SE VOIT, parmi ${o.fibres} ; sert seulement `
  + `à proposer l'entretien, jamais affiché ; [] si rien ne se distingue ;\n`
  + (o.etiquette
    ? `- etiquette : la photo n° ${o.etiquette} montre une étiquette. Recopie EXACTEMENT ce qui y est écrit et lisible : `
      + `{"composition": la composition telle qu'écrite (ex. « 95 % viscose, 5 % élasthanne ») ou null si illisible, `
      + `"entretien": les clés des symboles ou consignes d'entretien VISIBLES sur l'étiquette, parmi ${o.codes}, `
      + `"autre": une consigne d'ENTRETIEN écrite qui n'a pas de clé (jamais la provenance ni un numéro), ou ""}. N'écris RIEN qui ne soit pas sur l'étiquette ;\n`
    : `- etiquette : null (aucune photo d'étiquette : ne propose AUCUNE composition ni consigne d'entretien) ;\n`)
  + ` RÈGLE ABSOLUE, pour le nom comme pour la description : ne nomme AUCUNE fibre ni matière textile (ni coton, lin, laine, `
  + `soie, viscose, rayonne, polyester, nylon, élasthanne, etc.), même lue sur l'étiquette — la composition a son propre `
  + `champ. Décris plutôt l'aspect et le toucher (fluide, soyeux, doux, léger, texturé, mat, satiné) ou le tissage s'il se `
  + `voit (satin, jersey, tricot, denim, velours, dentelle, côtelé).`
  + ` RÈGLE DE LANGUE : sans aucun anglicisme (` + ANGLICISMES.slice(0, 40).map(([m, fr]) => `« ${m} » → ${fr}`).join(', ') + `).`
  + `\nRéponds par {"nom": …, "description": …, "style": …, "poidsGrammes": …, "tissus": […], "etiquette": …}.`;

const TONS_DESC = CLES.TONS_DESC || {};

async function rediger(ctx, lot, f) {
  const IPI = IP();
  const ph = photosFiche(lot, f).filter((p) => p.url);
  const vues = [];
  const prendre = (p) => { if (p && vues.length < 4 && !vues.some((v) => v.id === p.id)) vues.push(p); };
  // (2026-12-07) un ensemble : l'ensemble complet, puis la face de chaque pièce — Claude voit chacune avant de la décrire
  const ensR = ensembleDe(lot, f, true);
  prendre(ph[0]);
  if (ensR) ensR.pieces.forEach((x) => prendre(ph.find((p) => p.id === x.faceId)));
  prendre(ph.find((p) => p.role === 'dos')); prendre(ph.find((p) => p.role === 'detail'));
  const et = etiquettesDe(lot, f.groupe)[0] || null;
  if (vues.length >= 4 && et) vues.pop();
  const images = [], roles = [];
  for (const p of vues) {
    let j = '';
    try { j = await IPI.jpegDe(ctx, { id: 'fiche:' + p.url, apercu: p.url }); } catch (e) { j = ''; }
    if (j) { images.push(j); roles.push(p.role); }
  }
  if (!images.length) return non('photo_illisible');
  let nEt = 0;
  if (et) {
    let j = '';
    try { j = await IPI.jpegDe(ctx, et); } catch (e) { j = ''; }
    if (j) { images.push(j); roles.push('etiquette'); nEt = images.length; }
  }
  const ref = referentiel(ctx);
  const o = { marque: ctx.magasin.get('elg_brand_name') || 'SANDRIZA', n: images.length,
    roles: roles.map((r, i) => (i + 1) + ' = ' + ({ face: 'face', dos: 'dos', detail: 'détail', plat: 'à plat', porte: 'portée', etiquette: 'étiquette' }[r] || r)).join(', '),
    categorie: CLES.CAT_LABELS[f.categorie] || f.categorie || 'à voir', couleur: (f.couleurs || [])[0] || '',
    ton: TONS_DESC[(lot.questions || {}).ton] || TONS_DESC.chaleureux || 'un ton chaleureux',
    styles: ref.styles.map((s) => s.cle + ' (' + s.libelle + ')').join(', ') || 'aucune',
    etiquette: nEt, codes: Array.from(ENTRETIEN).join(', '), fibres: Object.keys(FC().FIBRE).filter((k) => k !== 'mixte').join(', '),
    ensemble: ensR ? ensR.pieces.map((x) => x.nom) : null };
  // (2026-12-28) jamais un nom déjà porté, en boutique ou par une autre fiche du lot
  const noms = NOMS.pourIa(ctx.magasin, f.produitId || '', Object.values(lot.fiches || {}).filter((x) => x && x !== f).map((x) => x.nom));
  const consigne = CONSIGNE(o) + noms.regle;
  let cout = 0;
  const une = async (txt) => {
    const r = await IPI.demander(ctx, { consigne: txt, images, plafondJetons: 1100, geste: 'import-photos:fiche' });
    if (r.ok) cout += r.cout;
    return r;
  };
  let r = await une(consigne);
  if (!r.ok) return r;
  const net = (t, n) => String(t || '').trim().replace(/^["«\s]+|["»\s]+$/g, '').slice(0, n);
  let nom = net(r.s.nom, 70).replace(/[.!]+$/, ''), desc = net(r.s.description, 4000);
  let fib = FIB.fibresNommees(nom + ' ' + desc).map((x) => x.mot), angl = anglicismesDans(nom + ' ' + desc);
  let pris = noms.pris(nom);
  for (let tour = 0; tour < 2 && (pris || (!tour && (fib.length || angl.length))); tour++) {
    const r2 = await une(consigne
      + (fib.length ? ` ⚠ Ta proposition précédente nommait « ${fib.join(' », « ')} » : c'est interdit. Réécris sans aucun nom de fibre ni de matière textile.` : '')
      + (angl.length ? ` ⚠ Ta proposition précédente employait des anglicismes (« ${angl.join(' », « ')} ») : remplace-les.` : '')
      + (pris ? ` ⚠ Le nom « ${nom} » est déjà pris : choisis un tout autre nom propre.` : ''));
    if (!r2.ok) break;
    r = r2; nom = net(r.s.nom, 70).replace(/[.!]+$/, ''); desc = net(r.s.description, 4000);
    fib = FIB.fibresNommees(nom + ' ' + desc).map((x) => x.mot); angl = anglicismesDans(nom + ' ' + desc); pris = noms.pris(nom);
  }
  return { ok: true, nom, description: desc, style: ref.styles.some((s) => s.cle === r.s.style) ? String(r.s.style) : '',
    poidsG: nombre(r.s.poidsGrammes, 30000), etiquette: nEt ? r.s.etiquette : null, cout,
    tissus: (Array.isArray(r.s.tissus) ? r.s.tissus : []).map((x) => String(x || '').trim().toLowerCase()).filter((k, i, a) => k !== 'mixte' && FC().FIBRE[k] && a.indexOf(k) === i).slice(0, 3) };
}

function relire(ctx, lotId) {
  const o = IP().lire(ctx), lot = IP().trouver(o, lotId);
  return { o, lot };
}
const reponse = (ctx, lot, plus) => Object.assign({ ok: true, lot, etat: etatFiches(ctx, lot), ref: referentiel(ctx), estimeParFiche: COUT_REDACTION,
  teintes: Object.values(lot.fiches || {}).reduce((t, f) => { const c = (f.couleurs || [])[0]; if (c) t[c] = D.couleurHex(ctx.magasin, c); return t; }, {}) }, plus || {});

const CHAMPS_TEXTE = { nom: 70, description: 4000, marque: 60 };

module.exports = {
  'importphotos:fichesPlan': (ctx, lotId) => IP().garde(ctx, async () => {
    const { o, lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    if (ETAPES_OK.indexOf(lot.etape) < 0) return non('studio_pas_fini');
    construire(ctx, lot);
    if (lot.etape === 'studio_fini') lot.etape = 'fiches';
    IP().ecrire(ctx, o);
    await poserCouleurs(ctx, lotId);
    return reponse(ctx, relire(ctx, lotId).lot || lot);
  }),

  'importphotos:questions': (ctx, lotId, q) => IP().garde(ctx, async () => {
    const { o, lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    if (lot.etape !== 'fiches') return non('fiches_figees');
    const ref = referentiel(ctx);
    const d = q || {};
    const tailles = (v) => (Array.isArray(v) ? v : []).map(String).filter((t, i, a) => ref.tailles.indexOf(t) >= 0 && a.indexOf(t) === i).slice(0, 20);
    const nq = {
      taillesVetements: tailles(d.taillesVetements), taillesChaussures: tailles(d.taillesChaussures),
      stock: entier(d.stock, 9999), stockAccessoires: entier(d.stockAccessoires, 9999),
      prix: nombre(d.prix, 100000), cout: nombre(d.cout, 100000), marque: IP().txt(d.marque, 60),
      entrepot: ref.entrepots.some((w) => w.id === String(d.entrepot || '')) ? String(d.entrepot) : '',
      genre: ref.genres.some((g) => g.cle === String(d.genre || '')) ? String(d.genre) : 'femme',
      ton: TONS.indexOf(String(d.ton || '')) >= 0 ? String(d.ton) : 'chaleureux',
      repondu: true,
    };
    lot.questions = nq;
    construire(ctx, lot);
    const P = d.pieces && typeof d.pieces === 'object' ? d.pieces : {};
    Object.keys(lot.fiches).forEach((k) => {
      const f = lot.fiches[k];
      if (f.produitId) return;
      // une quantité unie, saisie avant dans la fiche, suit aussi les nouvelles tailles
      const v = Object.values(f.stock || {});
      if (f.saisi.stock && f.qte == null && !aQteT(f) && v.length) { if (v.every((x) => x === v[0])) f.qte = v[0]; else f.qteT = Object.assign({}, f.stock); }
      if (Object.prototype.hasOwnProperty.call(P, k) && P[k] && typeof P[k] === 'object') repondrePiece(f, P[k], tailles);
      appliquerQuestions(ctx, lot, f);
      etalerQte(lot, f);
    });
    Object.keys(lot.fiches).forEach((k) => { lot.fiches[k].validee = false; });
    IP().ecrire(ctx, o);
    return reponse(ctx, lot);
  }),

  'importphotos:rediger': (ctx, lotId, gid) => IP().garde(ctx, async () => {
    const { lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    if (lot.etape !== 'fiches') return non('fiches_figees');
    construire(ctx, lot);
    const f = lot.fiches[String(gid || '')];
    if (!f) return non('piece_introuvable');
    if (f.produitId) return non('deja_creee');
    const r = await rediger(ctx, lot, f);
    if (!r.ok) return r;
    // relu APRÈS l'appel (de longues secondes) : une autre écriture du lot ne se perd pas
    const { o: o2, lot: lot2 } = relire(ctx, lotId);
    if (!lot2) return non('lot_introuvable');
    construire(ctx, lot2);
    const f2 = lot2.fiches[String(gid)];
    if (!f2) return non('piece_introuvable');
    if (!f2.saisi.nom && r.nom) { f2.nom = r.nom; f2.sources.nom = 'photos'; }
    if (!f2.saisi.description && r.description) { f2.description = r.description; f2.sources.description = 'photos'; }
    if (!f2.saisi.style && r.style) { f2.style = r.style; f2.sources.style = 'photos'; }
    if (!f2.saisi.poidsG && r.poidsG) { f2.poidsG = r.poidsG; f2.poidsSource = 'estime'; f2.sources.poidsG = 'estime'; }
    const et = r.etiquette && typeof r.etiquette === 'object' ? r.etiquette : null;
    const e = f2.entretien;
    if (r.tissus.length) e.tissus = r.tissus;
    if (et && !f2.saisi.entretien) {
      const compo = IP().txt(et.composition, 200);
      // une composition lue SANS aucune fibre reconnue n'en est pas une (« Made in China », un code)
      if (compo && FIB.fibresNommees(compo).length) { e.composition = compo; e.source = 'etiquette'; e.confirmee = false; }
      const codes = Array.from(new Set((Array.isArray(et.entretien) ? et.entretien : []).map(String).filter((k) => ENTRETIEN.has(k))));
      if (codes.length && !f2.saisi.codes && e.codesSource !== 'saisi') { e.codes = codes; e.codesSource = 'etiquette'; }
      const autre = IP().txt(et.autre, 300);
      // une consigne d'ENTRETIEN seulement : ni fibre, ni provenance (« Made in China » n'en est pas une)
      if (autre && !FIB.fibresNommees(autre).length && !/made in|fabriqu|fait (au|en)|import|origine|\bRN\b|CA\s?\d/i.test(autre)) e.autre = autre;
    }
    completerEntretien(lot2, f2);
    f2.redigee = true; f2.validee = false;
    f2.coutIA = Math.round(((f2.coutIA || 0) + r.cout) * 10000) / 10000;
    lot2.cout = Math.round(((lot2.cout || 0) + r.cout) * 10000) / 10000;
    lot2.coutFiches = Math.round(((lot2.coutFiches || 0) + r.cout) * 10000) / 10000;
    IP().ecrire(ctx, o2);
    return reponse(ctx, lot2, { cout: r.cout });
  }),

  'importphotos:ficheModifier': (ctx, lotId, gid, ch) => IP().garde(ctx, async () => {
    const { o, lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    if (lot.etape !== 'fiches') return non('fiches_figees');
    construire(ctx, lot);
    const f = lot.fiches[String(gid || '')];
    if (!f) return non('piece_introuvable');
    if (f.produitId) return non('deja_creee');
    const ref = referentiel(ctx);
    const c = ch || {};
    const saisir = (k) => { f.saisi[k] = true; f.sources[k] = 'saisi'; };
    Object.keys(CHAMPS_TEXTE).forEach((k) => { if (c[k] != null) { f[k] = String(c[k]).replace(/\r/g, '').trim().slice(0, CHAMPS_TEXTE[k]); saisir(k); } });
    if (c.categorie !== undefined) { f.categorie = CATS().indexOf(String(c.categorie)) >= 0 ? String(c.categorie) : null; saisir('categorie'); }
    if (c.genre != null && ref.genres.some((g) => g.cle === String(c.genre))) { f.genre = String(c.genre); saisir('genre'); }
    if (c.style != null) { f.style = ref.styles.some((s) => s.cle === String(c.style)) ? String(c.style) : ''; saisir('style'); }
    if (c.couleur === '@photo') { delete f.saisi.couleurs; delete f.sources.couleurs; f.couleurPhoto = ''; }
    else if (c.couleur != null) { const v = IP().txt(c.couleur, 40).toLowerCase(); f.couleurs = v ? [v] : []; saisir('couleurs'); }
    if (c.tailles != null) {
      f.tailles = (Array.isArray(c.tailles) ? c.tailles : []).map(String).filter((t, i, a) => ref.tailles.indexOf(t) >= 0 && a.indexOf(t) === i).slice(0, 20);
      saisir('tailles');
      const st = {}; f.tailles.forEach((t) => { if (f.stock[t] != null) st[t] = f.stock[t]; }); f.stock = st; etalerQte(lot, f);
    }
    if (c.stock != null) {
      f.qte = null; f.qteT = null;
      const st = {};
      if (typeof c.stock === 'object') f.tailles.forEach((t) => { const n = entier(c.stock[t], 9999); if (n != null) st[t] = n; });
      else { const n = entier(c.stock, 9999); if (n != null) f.tailles.forEach((t) => { st[t] = n; }); }
      f.stock = st; saisir('stock');
    }
    if (c.prix !== undefined) { f.prix = nombre(c.prix, 100000); saisir('prix'); }
    if (c.cout !== undefined) { f.cout = nombre(c.cout, 100000); saisir('cout'); }
    if (c.poidsG !== undefined) { f.poidsG = nombre(c.poidsG, 30000); f.poidsSource = 'saisi'; saisir('poidsG'); }
    if (c.entrepot != null) { f.entrepot = ref.entrepots.some((w) => w.id === String(c.entrepot)) ? String(c.entrepot) : ''; saisir('entrepot'); }
    if (c.composition != null) {
      f.entretien.composition = IP().txt(c.composition, 200);
      f.entretien.source = f.entretien.composition ? 'saisi' : ''; f.entretien.confirmee = !!f.entretien.composition; f.saisi.entretien = true; f.saisi.compoVide = !f.entretien.composition;
    }
    if (c.confirmerComposition) { if (!f.entretien.composition) return non('composition_vide'); f.entretien.confirmee = true; f.saisi.entretien = true; }
    if (c.codes != null) { f.entretien.codes = Array.from(new Set((Array.isArray(c.codes) ? c.codes : []).map(String).filter((k) => ENTRETIEN.has(k)))); f.entretien.codesSource = 'saisi'; f.saisi.codes = true; }
    if (c.principale != null && decompoFiche(lot, f) && String(c.principale) === (decompoFiche(lot, f).montage.id || 'montage')) { f.principale = ''; f.exclues = (f.exclues || []).filter((x) => x !== String(c.principale)); }
    else if (c.principale != null) { if (!photosDe(lot, f.groupe).some((p) => p.id === String(c.principale))) return non('photo_introuvable'); f.principale = String(c.principale); f.exclues = (f.exclues || []).filter((x) => x !== f.principale); }
    if (c.exclure != null) {
      const id = String(c.exclure), mt = decompoFiche(lot, f);
      if (!(mt && id === (mt.montage.id || 'montage')) && !photosDe(lot, f.groupe).some((p) => p.id === id)) return non('photo_introuvable');
      const ex = new Set(f.exclues || []); if (ex.has(id)) ex.delete(id); else ex.add(id);
      f.exclues = Array.from(ex);
      if (f.principale === id) f.principale = '';
    }
    if (c.creer != null) f.creer = !!c.creer;
    // (2026-12-07) l'ensemble, à l'étape Fiche : vendu en ensemble ou en pièce simple ; une pièce renommée, retypée, sa photo
    if (c.ensemble != null) f.sansEnsemble = !c.ensemble;
    if (c.ensPiece && typeof c.ensPiece === 'object') {
      const g = (lot.groupes || []).find((x) => x.id === f.groupe);
      const i = parseInt(c.ensPiece.i, 10);
      if (!g || !g.ensemble || !(i >= 0 && i < g.ensemble.pieces.length)) return non('piece_introuvable');
      const R = f.ensPieces = Array.isArray(f.ensPieces) ? f.ensPieces : [];
      const r = R[i] = Object.assign({}, R[i] || {});
      const v = c.ensPiece;
      if (v.nom != null) r.nom = IP().txt(v.nom, 50);
      if (v.type != null) r.type = IP().un(v.type, IP().ENS_TYPES, r.type || g.ensemble.pieces[i].type);
      const sienne = (id) => photosDe(lot, f.groupe).some((p) => p.id === id && p.role !== 'etiquette');
      if (v.face != null) { if (v.face && !sienne(String(v.face))) return non('photo_introuvable'); r.face = String(v.face); }
      if (v.dos != null) { if (v.dos && !sienne(String(v.dos))) return non('photo_introuvable'); r.dos = String(v.dos); }
    }
    f.validee = false;
    appliquerQuestions(ctx, lot, f);
    completerEntretien(lot, f);
    IP().ecrire(ctx, o);
    if (c.couleur !== '@photo' && c.principale == null && c.exclure == null) return reponse(ctx, lot);
    await poserCouleurs(ctx, lotId, String(gid));
    const l2 = relire(ctx, lotId).lot || lot, f2 = l2.fiches[String(gid)] || f;
    return reponse(ctx, l2, c.couleur === '@photo' ? { couleurLue: f2.sources.couleurs === 'photos' } : {});
  }),

  'importphotos:ficheValider': (ctx, lotId, gid) => IP().garde(ctx, async () => {
    const { o, lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    if (lot.etape !== 'fiches') return non('fiches_figees');
    construire(ctx, lot);
    const f = lot.fiches[String(gid || '')];
    if (!f) return non('piece_introuvable');
    const C = controler(ctx, lot, f);
    const bloquants = C.filter((x) => x.r === 'non');
    if (bloquants.length) { IP().ecrire(ctx, o); return non('fiche_incomplete', { controles: bloquants }); }
    f.validee = true; f.valideeLe = ctx.maintenant();
    IP().ecrire(ctx, o);
    return reponse(ctx, lot);
  }),

  'importphotos:fichesTerminer': (ctx, lotId) => IP().garde(ctx, async () => {
    const { o, lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    if (lot.etape !== 'fiches') return non('fiches_figees');
    construire(ctx, lot);
    const gardees = Object.keys(lot.fiches).filter((k) => lot.fiches[k].creer !== false && !lot.fiches[k].produitId);
    if (!gardees.length && !Object.keys(lot.fiches).some((k) => lot.fiches[k].produitId)) return non('aucune_fiche');
    const reste = gardees.filter((k) => {
      const f = lot.fiches[k];
      return !f.validee || controler(ctx, lot, f).some((x) => x.r === 'non');
    });
    if (reste.length) return non('fiches_a_valider', { n: reste.length });
    lot.etape = 'fiches_pretes'; lot.fichesPretesLe = ctx.maintenant();
    IP().ecrire(ctx, o);
    return reponse(ctx, lot);
  }),

  'importphotos:fichesRouvrir': (ctx, lotId) => IP().garde(ctx, async () => {
    const { o, lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    // (lot 4) aussi depuis le rendu, la vérification ou une publication en cours : une fiche DÉJÀ créée reste figée
    if (['fiches_pretes', 'rendu', 'verification', 'publication'].indexOf(lot.etape) < 0) return non('fiches_pas_pretes');
    lot.etape = 'fiches';
    IP().ecrire(ctx, o);
    return reponse(ctx, lot);
  }),
};
// Pour le lot 4 (rendu, vérification, création) — non énumérables : ce ne sont pas des opérations.
Object.defineProperty(module.exports, 'interne', { value: { versSaisie, controler, photosFiche, construire, referentiel, familleDe, etatFiches, ensembleDe }, enumerable: false });
