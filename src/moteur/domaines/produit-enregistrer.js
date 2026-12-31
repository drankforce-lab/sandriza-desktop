'use strict';
/* ══ PRODUIT:ENREGISTRER — PHASE a) : contrôles et fabrication de la fiche (porté de pont.js produitEnregistrer) ══
   À l'identique, branche par branche. La fiche part ensuite à ctx.sauvegarderFiche (phase b : la routine de
   l'administration, Admin._pfDoSave) ; ce qui suit l'enregistrement (phase c : verdict, coûts, import) est en bas. */
const { non } = require('../outils');
const D = require('../donnees');
const F = require('../fibres');
const CAB = require('../cabine');
const CLES = require('../cles.json');
const ENTRETIEN_CONNUS = new Set(CLES.ENTRETIEN.map((c) => c.cle));
const PE = require('../produits-ecriture');
const NOMS = require('../noms-produits');
const { histFmt } = require('../produits-format');

// pont.js _coutsRattacher : les coûts engagés pendant la saisie (« brouillon:… ») et ceux des photos liées passent au produit.
async function coutsRattacher(ctx, prodId, brouillon) {
  try {
    const p = D.produit(ctx.magasin, String(prodId));
    let emp = [];
    try { emp = ((await ctx.effets.photosLiees(p)) || []).map((x) => x && x.empreinte).filter(Boolean); } catch (e) {}
    const de = /^brouillon:[A-Za-z0-9_.-]{4,60}$/.test(String(brouillon || '')) ? [String(brouillon)] : [];
    if (!de.length && !emp.length) return;
    await ctx.post('fal-proxy.php?action=rattacher', { produit: String(prodId), de, photos: emp });
  } catch (e) { /* au mieux : un coût non rattaché reste au journal */ }
}

// ── PHASE c) : après l'enregistrement (pont.js, fin de produitEnregistrer) ──
async function apresEnregistrement(ctx, { modif, id, nom, d, verdict, impAvant, impCouleurs }) {
  let vId = '';
  try {
    const v = verdict;
    if (v && v.ok && v.id) vId = String(v.id);
    if (v && !v.ok && /^photos_nip_/.test(v.motif || '')) return { ok: false, motif: v.motif, restant: v.restant, minutes: v.minutes };
    if (v && !v.ok) return { ok: false, motif: 'non_enregistre', detail: v.detail || v.motif || '' };
  } catch (e) {}
  try {
    if (modif) {
      const apres = D.produit(ctx.magasin, String(id));
      if (!apres || apres.name !== nom) return non('non_enregistre');
      if (ctx.surEcrit) ctx.surEcrit();
      await coutsRattacher(ctx, apres.id, d.brouillonCouts);
    } else {
      const dernier = vId ? D.produit(ctx.magasin, vId) : null;
      if (!dernier || dernier.name !== nom) return non('non_enregistre');
      if (ctx.surEcrit) ctx.surEcrit();
      await coutsRattacher(ctx, dernier.id, d.brouillonCouts);
      if (impAvant) {
        let fin = null;
        try { fin = await ctx.effets.importFinaliser(String(d.importId), dernier.id, impAvant, impCouleurs); } catch (e) { fin = null; }
        return { ok: true, modifie: modif, id: dernier.id, import: fin || { ok: false, motif: 'echec' } };
      }
      return { ok: true, modifie: modif, id: dernier.id };
    }
  } catch (e) { return non('non_enregistre'); }
  return { ok: true, modifie: modif };
}

// (2026-12-04) LES FICHES D'ENSEMBLE, lot 1 — ses choix : stock PROPRE, UNE taille pour tout l'ensemble, vendu en
// ENSEMBLE seulement. 2 ou 3 pièces { nom, type, face, dos } ; la photo de face est exigée, le dos facultatif.
// = pont.js _ensembleNormaliser (le même, ligne pour ligne).
const ENSEMBLE_TYPES = ['haut', 'bas', 'robe', 'jupe', 'pantalon', 'veste', 'manteau', 'accessoire'];
function ensembleNormaliser(e) {
  if (!e || typeof e !== 'object' || !Array.isArray(e.pieces)) return { ensemble: null };
  const photo = (v) => { const s = String(v || ''); return (/^data:image\/(jpeg|png|webp);base64,/.test(s) || /^https:\/\//.test(s)) ? s : ''; };
  const pieces = e.pieces.filter((x) => x && typeof x === 'object').map((x) => ({
    nom: String(x.nom || '').trim().slice(0, 60),
    type: ENSEMBLE_TYPES.indexOf(String(x.type)) >= 0 ? String(x.type) : '',
    face: photo(x.face), dos: photo(x.dos),
  }));
  if (pieces.length < 2 || pieces.length > 3) return { motif: 'ensemble_pieces' };
  if (pieces.some((x) => !x.nom || !x.type)) return { motif: 'ensemble_piece_incomplete' };
  if (pieces.some((x) => !x.face)) return { motif: 'ensemble_photo' };
  return { ensemble: Object.assign({ pieces }, ...['cabine', 'portee', 'montage'].map((k) => (photo(e[k]) ? { [k]: photo(e[k]) } : {}))) };   // (2026-12-28) l'image principale composée
}

/* (2026-12-27, sa règle : « le seuil doit, à la création de la fiche, être identique à la quantité du produit ») Le stock se compare au
   seuil TAILLE PAR TAILLE, et l'alerte sonne en dessous : chaque variante prend donc sa propre quantité (le total mettrait toute fiche
   à plusieurs tailles en alerte dès sa création). lowStock = la plus petite ; les autres à part (lowStockVar). */
function seuilsDeCreation(d) {
  const q = {};
  (Array.isArray(d.sizes) ? d.sizes : []).forEach((s) => (Array.isArray(d.colors) ? d.colors : []).forEach((c) => {
    const k = s + '-' + c, n = parseInt((d.stock || {})[k], 10) || 0; if (n > 0) q[k] = n; }));
  const l = Object.values(q); if (!l.length) return null;
  const bas = Math.min(...l), parVar = {};
  Object.keys(q).forEach((k) => { if (q[k] !== bas) parVar[k] = q[k]; });
  // une taille créée sans stock n'est pas « à commander »
  (Array.isArray(d.sizes) ? d.sizes : []).forEach((s) => (Array.isArray(d.colors) ? d.colors : []).forEach((c) => { const k = s + '-' + c; if (!q[k] && d.stock && k in d.stock) parVar[k] = 0; }));
  return Object.assign({ lowStock: bas }, Object.keys(parVar).length ? { lowStockVar: parVar } : {});
}

async function produitEnregistrer(ctx, id, saisie) {
  if (!(await ctx.session())) return non('session');
  const modif = !!id;
  if (!(await ctx.droit(modif ? 'products:edit' : 'products:add'))
      && !(await ctx.droit(modif ? 'inventory:edit' : 'inventory:add'))) return non('droit');
  const mg = ctx.magasin;
  const d = (saisie && typeof saisie === 'object') ? saisie : {};

  const nom = String(d.name || '').trim().slice(0, 70);
  if (!nom) return non('nom_requis');
  /* (2026-12-28, sa demande) un nom déjà porté par un autre article est refusé. Une fiche dont le nom ne CHANGE pas s'enregistre
     toujours : un doublon d'avant ne bloque ni son prix ni son stock. */
  {
    const avant = modif ? D.produit(mg, String(id)) : null;
    if (!avant || String(avant.name || '') !== nom) {
      const pris = NOMS.dejaPris(mg, nom, modif ? id : '');
      if (pris) return { ok: false, motif: 'nom_pris', nom: String(pris.name || ''), sku: String(pris.sku || '') };
    }
  }
  const prix = parseFloat(d.price);
  if (!(prix > 0)) return non('prix_invalide');
  const cout = parseFloat(d.acquisitionCost);
  if (!(cout > 0)) return non('cout_requis');
  const poids = parseFloat(d.weight);
  if (!(poids > 0)) return non('poids_requis');
  if (!String(d.image || '')) return non('photo_requise');
  if (!Array.isArray(d.sizes) || !d.sizes.length || !Array.isArray(d.colors) || !d.colors.length) return non('tailles_couleurs_requises');
  {
    let compo = '';
    if ('entretien' in d) compo = String((d.entretien && d.entretien.composition) || '');
    else if (id) { try { const p = D.produit(mg, String(id)); compo = String((p && p.entretien && p.entretien.composition) || ''); } catch (e) {} }
    const ex = F.exigenceComposition(nom, String(d.description || '').slice(0, 4000), compo.trim().slice(0, 200));
    if (ex.requise && ex.vide) return { ok: false, motif: 'composition_requise', mots: ex.mots };
    if (ex.manquantes.length) return { ok: false, motif: 'composition_contredite', mots: ex.manquantes };
  }
  const emplacements = (() => {
    const envoyes = (d.stockLoc && typeof d.stockLoc === 'object') ? d.stockLoc : {};
    let avant = {};
    if (modif) { try { avant = (D.produit(mg, String(id)) || {}).warehouseLocations || {}; } catch (e) { avant = {}; } }
    const valides = new Set();
    (Array.isArray(d.sizes) ? d.sizes : []).forEach((s) => { (Array.isArray(d.colors) ? d.colors : []).forEach((c) => valides.add(String(s) + '-' + String(c))); });
    const g = {};
    Object.keys(avant).forEach((k) => { if (valides.has(k) && avant[k]) g[k] = avant[k]; });
    Object.keys(envoyes).forEach((k) => { if (valides.has(k) && envoyes[k]) g[k] = envoyes[k]; });
    return g;
  })();
  const st = (d.stock && typeof d.stock === 'object') ? d.stock : {};
  const enStock = Object.keys(st).filter((k) => (parseInt(st[k], 10) || 0) > 0);
  if (!modif && !enStock.length) return non('stock_requis');
  let nbEntrepots = 0;
  try { nbEntrepots = (D.entrepots(mg) || []).length; } catch (e) { nbEntrepots = 0; }
  if (nbEntrepots > 0) {
    const manquants = enStock.filter((k) => !emplacements[k]);
    if (manquants.length) return { ok: false, motif: 'emplacement_requis', manquants: manquants.slice(0, 5) };
  }
  { const cab = await CAB.cabineGarde(ctx, d, modif ? id : null); if (cab) return cab; }
  const ens = ('ensemble' in d) ? ensembleNormaliser(d.ensemble) : null;
  if (ens && ens.motif) return non(ens.motif);

  const medias = {};
  if ('mannequin' in d) {
    const m = (d.mannequin && typeof d.mannequin === 'object') ? d.mannequin : {};
    const prenom = String(m.prenom || '').trim().slice(0, 40);
    const cm = Math.round(Number(m.tailleCm));
    const taille = String(m.taillePortee || '').trim();
    const rempli = !!(prenom || m.tailleCm || taille);
    if (rempli) {
      if (!prenom || !(cm >= 120 && cm <= 220) || !taille) return non('mannequin_incomplet');
      if (!(Array.isArray(d.sizes) ? d.sizes.map(String) : []).includes(taille)) return non('mannequin_taille');
      medias.mannequin = { prenom, tailleCm: cm, taillePortee: taille };
    } else medias.mannequin = null;
  }
  if ('video' in d) {
    const v = String(d.video || '');
    if (!v) medias.video = null;
    else if (/^data:video\/(mp4|webm);base64,/i.test(v)) {
      const octets = Math.floor((v.length - v.indexOf(',') - 1) * 3 / 4);
      if (octets > 5.5 * 1024 * 1024) return non('video_trop_lourde');
      medias.video = v;
    } else if (/^https?:\/\//i.test(v)) medias.video = v;
    else return non('video_format');
  }
  // L'aperçu 3D posé par une génération APRÈS l'ouverture de la fiche gagne (pont.js : _gen3dPoseLe / _pfOuvertLe).
  if ('modele3d' in d) {
    const gp = ((ctx.etat && ctx.etat.gen3dPoseLe) || {})[String(id)], ouv = ((ctx.etat && ctx.etat.ouvertLe) || {})[String(id)] || 0;
    if (gp && gp.t > ouv && String(d.modele3d || '') !== String(gp.url || '')) delete d.modele3d;
  }
  if ('modele3d' in d) {
    const g = String(d.modele3d || '');
    if (!g) medias.modele3d = null;
    else if (/^data:model\/gltf-binary;base64,/i.test(g)) {
      if (Math.floor((g.length - g.indexOf(',') - 1) * 3 / 4) > 5.5 * 1024 * 1024) return non('modele3d_trop_lourd');
      medias.modele3d = g;
    } else if (/^https?:\/\//i.test(g)) medias.modele3d = g;
    else return non('modele3d_format');
  }
  if ('vue360' in d) {
    const src = Array.isArray(d.vue360) ? d.vue360.map((x) => String(x || '')).filter(Boolean) : [];
    if (!src.length) medias.vue360 = null;
    else if (src.length < 8 || src.length > 36) return non('vue360_nombre');
    else if (src.some((x) => !/^data:image\/[\w.+-]+;base64,/i.test(x) && !/^https?:\/\//i.test(x))) return non('vue360_format');
    else medias.vue360 = src;
  }
  if ('anticipeExclu' in d) medias.anticipeExclu = !!d.anticipeExclu;
  if ('accesAnticipe' in d) {
    const le = String(d.publieLe || '').trim();
    if (d.accesAnticipe && !/^\d{4}-\d{2}-\d{2}$/.test(le)) return non('anticipe_date');
    medias.accesAnticipe = !!d.accesAnticipe;
    medias.publieLe = d.accesAnticipe ? le : null;
  }

  if (modif) {
    const v = await ctx.verrous.prendre(ctx, 'products', String(id));
    if (!v.ok) return v;
    if (!v.obtenu) return { ok: false, motif: 'verrou', parQui: v.parQui || '' };
  }

  const fiche = {
    name: nom, price: prix, acquisitionCost: cout, weight: poids,
    salePrice: (parseFloat(d.salePrice) > 0) ? parseFloat(d.salePrice) : null,
    category: String(d.category || ''),
    description: String(d.description || '').slice(0, 4000),
    sku: String(d.sku || ''),
    brand: String(d.brand || '').slice(0, 60),
    tag: String(d.tag || ''), genre: String(d.genre || ''), ageGroup: String(d.ageGroup || ''), style: String(d.style || ''),
    sizeGuideId: String(d.sizeGuideId || ''), colorHex: String(d.colorHex || ''), emoji: String(d.emoji || ''),
    active: d.active !== false,
    finalSale: d.regime === 'liq' || d.regime === 'final' || d.regime === '1' || d.regime === '3',
    liquidation: d.regime === 'liq' || d.regime === '3',
    noReturn: (d.regime === 'normal' || d.regime === '0' || !d.regime) ? (d.retours === 'aucun') : (d.regime === '4'),
    finalSaleReturnOk: false,
    lowStock: (parseInt(d.lowStock, 10) >= 0) ? parseInt(d.lowStock, 10) : null,
    buyMaxClient: (parseInt(d.buyMaxClient, 10) >= 1) ? parseInt(d.buyMaxClient, 10) : null,
    sizes: Array.isArray(d.sizes) ? d.sizes.map(String) : [],
    colors: Array.isArray(d.colors) ? d.colors.map(String) : [],
    image: String(d.image || ''),
    additionalImages: (() => {
      const src = (d.additionalImages && typeof d.additionalImages === 'object') ? d.additionalImages : {};
      if (Array.isArray(src)) return src.filter(Boolean).slice(0, 5);
      const libres = Object.keys(src).filter((k) => k.indexOf('libre') === 0).sort((a, b) => (parseInt(a.slice(5), 10) || 0) - (parseInt(b.slice(5), 10) || 0));
      if (!libres.length) return src;
      const angles = ['devant', 'derriere', 'coteG', 'coteD', 'autres'].map((k) => src[k]).filter(Boolean);
      return angles.concat(libres.map((k) => src[k])).filter(Boolean).slice(0, 5);
    })(),
    colorVariants: (() => {
      const src = (d.colorVariants && typeof d.colorVariants === 'object') ? d.colorVariants : {};
      const g = {};
      Object.keys(src).forEach((c) => { const v = Object.assign({}, src[c] || {}); if (v.principale && !v.main) v.main = v.principale; delete v.principale; g[c] = v; });
      return g;
    })(),
    stock: (d.stock && typeof d.stock === 'object') ? d.stock : {},
    warehouseLocations: emplacements,
    supplierId: String(d.supplierId || ''),
    belowCost: !!d.belowCost,
    belowCostReason: String(d.belowCostReason || ''),
  };
  /* (2026-12-28) LE NUMÉRO SUIT LA CATÉGORIE, jugé ICI d'après la fiche en base ; l'ancien reste lié à l'article (D.skuAnciens). */
  if (modif) {
    const av = D.produit(mg, String(id));
    if (av && av.sku) {
      fiche.sku = D.skuPour(mg, av, fiche.category);
      if (fiche.sku !== av.sku) fiche.skuAnciens = Array.from(new Set(D.skuAnciens(av).concat(String(av.sku)))).filter((s) => s !== fiche.sku);
    }
  }
  Object.assign(fiche, medias);
  if (!modif && d.seuilAuto) Object.assign(fiche, seuilsDeCreation(d) || {});
  if ('refFournisseur' in d) fiche.refFournisseur = String(d.refFournisseur || '').trim().slice(0, 60) || null;
  if ('sourceFournisseur' in d) { const sf = String(d.sourceFournisseur || '').trim(); fiche.sourceFournisseur = (/^https?:\/\/[^\s"'<>]+$/i.test(sf) && sf.length <= 1000) ? sf : null; }
  const impAvant = (!modif && d.importId) ? [fiche.image].concat(Array.isArray(fiche.additionalImages) ? fiche.additionalImages
    : (fiche.additionalImages && typeof fiche.additionalImages === 'object') ? Object.values(fiche.additionalImages) : []) : null;
  // (2026-12-07) la photo de chaque couleur, telle qu'envoyée : elle aussi entre dans la photothèque (pont.js, même règle)
  const impCouleurs = impAvant ? (() => { const o = {}, cv = (fiche.colorVariants && typeof fiche.colorVariants === 'object') ? fiche.colorVariants : {};
      Object.keys(cv).forEach((k) => { const m = cv[k] && (cv[k].main || cv[k].principale); if (typeof m === 'string' && m.indexOf('data:image/') === 0) o[k] = m; }); return o; })() : null;
  /* (2026-12-31, sa capture : la pastille « OR » gardait l'ancienne photo) LA 1re COULEUR N'A PAS DE PHOTO À ELLE : ses photos sont celles du
     produit. L'import lui en rangeait une, sans case pour la voir ni la changer, et la boutique et le panier la montraient d'abord.
     Après impCouleurs : la photo du fournisseur entre quand même dans la photothèque. */
  if (fiche.image && fiche.colors.length) delete fiche.colorVariants[fiche.colors[0]];
  if (modif && fiche.active === false) {
    try { const av = D.produit(mg, String(id)); if (av && av.active !== false && !av.misEnVenteLe && av.createdAt) fiche.misEnVenteLe = av.createdAt; } catch (e) {}
  }
  if (modif && !(d.stock && typeof d.stock === 'object')) delete fiche.stock;
  if ('photoFibre' in d) { const pf = String(d.photoFibre || ''); fiche.photoFibre = (/^data:image\/(jpeg|png|webp);base64,/.test(pf) || /^https:\/\//.test(pf)) ? pf : null; }
  if ('cabineVues' in d) fiche.cabineVues = CAB.cabineVues(d.cabineVues) === '6' ? '6' : null;
  if ('cabineType' in d) { const ct = String(d.cabineType || '').trim().toLowerCase().slice(0, 30); fiche.cabineType = /^[\p{L}0-9 -]{1,30}$/u.test(ct) ? ct : null; }
  if ('photoDos' in d) {
    const pd = String(d.photoDos || ''), ai = fiche.additionalImages;
    const liste = Array.isArray(ai) ? ai : (ai && typeof ai === 'object') ? Object.values(ai) : [];
    fiche.photoDos = (pd && liste.indexOf(pd) >= 0) ? pd : null;
  }
  if (ens) fiche.ensemble = ens.ensemble;
  if ('ajustement' in d) fiche.ajustement = (d.ajustement === 'petit' || d.ajustement === 'grand') ? d.ajustement : null;
  if ('secondeMain' in d) fiche.secondeMain = (d.secondeMain && typeof d.secondeMain === 'object'
    && ['neuf', 'tresbon', 'bon'].indexOf(String(d.secondeMain.etat)) >= 0) ? { etat: String(d.secondeMain.etat) } : null;
  if ('precommande' in d) fiche.precommande = (() => {
    const pc = d.precommande;
    if (!pc || typeof pc !== 'object' || !pc.actif) return null;
    const dt = String(pc.date || ''), mx = parseInt(pc.max, 10);
    return { actif: true, date: /^\d{4}-\d{2}-\d{2}$/.test(dt) ? dt : '', max: (mx >= 1 && mx <= 9999) ? mx : 0,
      delai: String(pc.delai || '') === '2-3' ? '2-3' : '' };   // (2026-12-03) livraison en 2 à 3 semaines
  })();
  if ('entretien' in d) fiche.entretien = (() => {
    const e = (d.entretien && typeof d.entretien === 'object') ? d.entretien : {};
    const codes = Array.from(new Set((Array.isArray(e.codes) ? e.codes : []).map(String).filter((k) => ENTRETIEN_CONNUS.has(k))));
    const autre = String(e.autre || '').trim().slice(0, 400), composition = String(e.composition || '').trim().slice(0, 200);
    return (codes.length || autre || composition) ? { codes, autre, composition } : null;
  })();
  if ('mesuresVetement' in d) fiche.mesuresVetement = (() => {
    const m = d.mesuresVetement;
    // (2026-12-03) les ACCESSOIRES, au millimètre — le miroir de pont.js (ImportFournisseur.MES_ACC)
    const ACC = { collier: ['longueur', 'rallonge', 'pendentif', 'pendentifL'], bracelet: ['longueur', 'rallonge', 'largeur'],
      boucles: ['hauteur', 'largeur'], bague: ['diametre', 'largeur'], sac: ['largeur', 'hauteur', 'profondeur', 'anse'],
      ceinture: ['longueur', 'largeur'], chapeau: ['tour', 'bord'], foulard: ['longueur', 'largeur'],
      montre: ['boitier', 'longueur', 'largeur'], lunettes: ['verre', 'pont', 'branche'], broche: ['hauteur', 'largeur'],
      cheveux: ['longueur', 'largeur'], gants: ['tour', 'longueur'], accessoire: ['longueur', 'largeur', 'hauteur'], };   // (n° 58)
    const VET = { haut: 1, bas: 1, robe: 1 };
    if (!m || typeof m !== 'object' || !(VET[m.type] || ACC[m.type])) return null;
    const acc = !VET[m.type];
    const CL = acc ? ACC[m.type] : ['poitrine', 'taille', 'hanches', 'longueur', 'manche', 'epaules', 'entrejambe'];
    const tailles = {}, ok = new Set((Array.isArray(d.sizes) ? d.sizes : []).map(String));
    Object.keys(m.tailles || {}).forEach((t) => {
      // (2026-12-03) un accessoire SANS taille se mesure sous << TU >> (taille unique)
      if (!ok.has(String(t)) && !(acc && !ok.size && String(t) === 'TU')) return;
      const r = {}; CL.forEach((k) => { const n = parseFloat((m.tailles[t] || {})[k]); if (n >= (acc ? 0.1 : 1) && n <= 300) r[k] = acc ? Math.round(n * 10) / 10 : Math.round(n * 2) / 2; });
      if (Object.keys(r).length) tailles[String(t)] = r;
    });
    return Object.keys(tailles).length ? { type: m.type, unite: 'cm', tailles } : null;
  })();

  // ── PHASE b) : la routine d'enregistrement (Admin._pfDoSave), qui rend son VERDICT ──
  let verdict = null;
  const sauver = ctx.sauvegarderFiche || ((i, f, o) => PE.sauvegarderFiche(ctx, i, f, o, histFmt));
  try { verdict = await sauver(modif ? String(id) : null, fiche, Object.assign({ pont: true }, d.photosNip ? { photosNip: String(d.photosNip).slice(0, 12) } : {})); }
  catch (e) { return non('echec'); }
  finally { try { if (modif && ctx.verrous && ctx.verrous.arreterRenouvellement) ctx.verrous.arreterRenouvellement(); } catch (e) {} }

  return apresEnregistrement(ctx, { modif, id, nom, d, verdict, impAvant, impCouleurs });
}

module.exports = { 'produit:enregistrer': produitEnregistrer };
Object.defineProperty(module.exports, 'interne', { value: { seuilsDeCreation }, enumerable: false });
