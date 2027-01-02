'use strict';
/* ══ LES PHOTOS D'UNE FICHE REPASSÉES AUX CONTRÔLES DE L'IMPORTATION (2026-12-29, sa demande : « un bouton de regénération des photos
   d'une fiche pour appliquer les mêmes contrôles que sur l'importation : encore croche, format mannequin, froissé ») ══
   1. photoVerifier : au poste, SANS FRAIS — reflets, taches, luminosité, aplomb, couleur de la face ; dit si la pose du mannequin reste ;
   2. photoRefaire : UNE génération (jamais relancée toute seule), droite et défroissée, puis LE MÊME contrôle de qualité (juger) ;
   3. photoPoser / photoRefuser : la correction choisie est rangée ; un rendu refusé quitte la Photothèque.
   Rien ici ne touche la fiche : la fenêtre place la photo, et la personne enregistre. */
const { non } = require('../outils');
const D = require('../donnees'), PE = require('../produits-ecriture'), PH = require('../photos-donnees'), IK = require('../images-controle');
const IS = () => require('./import-photos-studio').interne, ST = () => require('./studio');
const VUES = ['face', 'trois_quarts', 'cote', 'dos'];
const garde = async (ctx) => (!(await ctx.session()) ? non('session')
  : (!((await ctx.droit('products:edit')) || (await ctx.droit('inventory:edit')) || (await ctx.droit('inventory:add'))) || !(await ctx.droit('photos:edit')) ? non('droit') : null));
async function donnee(ctx, src) {
  let d = String(src || ''); if (/^https:\/\//i.test(d)) d = await PE.relireObjet(ctx, d);
  if (!/^data:image\//i.test(d)) throw Object.assign(new Error('photo_format'), { motif: 'photo_format' });
  return d;
}
/* La photo de la Photothèque derrière celle de la fiche, et sa photo de DÉPART si elle est encore là : on refait depuis elle, jamais
   depuis une copie de copie. Une photo portée ou pliée ne passe pas ici. */
function connue(ctx, src) {
  const L = PH.lireAvecMemoire(ctx).items, it = /^https?:/i.test(String(src || '')) ? L.find((x) => x && PH.urlsDe(x).indexOf(String(src)) >= 0) : null;
  if (!it) return { it: null, depart: null, genre: '' };
  const genre = it.plie ? 'pliee' : ((it.decor && !/^bijou_/.test(it.decor)) || (it.faits || []).indexOf('humain') >= 0 || it.humain ? 'portee' : (it.genre === 'rendu3d' ? 'portee' : ''));
  const rendu = (x) => /-studio$/.test(String(x.name || '').replace(/[.][a-z0-9]+$/i, '')), d = rendu(it) ? PH.fratrie(L, it).filter((x) => !rendu(x)) : [];
  return { it, depart: d.length === 1 ? d[0] : null, genre };
}
function pieceDe(ctx, s) {
  const p = s.produit ? D.produit(ctx.magasin, String(s.produit)) : null, nom = String(s.nom || (p && p.name) || '').trim(), mv = p && p.mesuresVetement && p.mesuresVetement.type;
  if (s.piece && (s.piece.nom || s.piece.type)) return ST().interne.piecesEn([s.piece])[0];
  const en = ST().interne.pieceEn(nom, mv === 'foulard' ? 'foulard' : '', (p && p.description) || s.description, s.categorie);
  return (en ? en + ' (' + (nom || en) + ')' : nom).slice(0, 240);
}
const accordDe = (s, vue, drape) => ({ uni: false, couleurs: (Array.isArray(s.couleurs) ? s.couleurs : []).map(String).filter(Boolean).slice(0, 12), droit: !drape && ['face', 'dos'].indexOf(vue) >= 0 });
/* (2026-12-29, sa capture : une cape payée trois fois, revenue pareille — « à peine modifiées, pas droites ») UNE PIÈCE DRAPÉE partait avec la consigne de
   l'importation, « ne redrape pas, garde la silhouette » : ici on demande le contraire (droit : tnb-proxy.php, TNB_DRAPE_DROIT). */
const DRAPEE = 'the piece kept the pose, lean, folds and shoulder shape of the mannequin. Re-drape it straight and even, edges vertical, hem level';
/* L'angle, lu AVANT de payer : sans lui, un côté reviendrait de face, inventé. Un gros plan ne se refait pas ainsi. */
async function lireVue(ctx, image) {
  const r = await require('./import-photos').interne.demander(ctx, { consigne: 'Voici une photo d’un vêtement ou accessoire. Donne l’ANGLE sous lequel la pièce est photographiée : face (de devant), '
    + 'trois_quarts, cote (de profil), dos (de derrière) ; et detail (true si c’est un gros plan, une étiquette ou une partie seulement de la pièce). Réponds par {"vue": …, "detail": …}.',
  images: [await ctx.images.versJpeg(image)], plafondJetons: 120, geste: 'import-photos:angle' });
  if (!r.ok) return r;
  if (r.s.detail === true) return non('photo_detail');
  return VUES.indexOf(String(r.s.vue)) >= 0 ? { ok: true, vue: String(r.s.vue) } : non('angle_illisible');
}
// le fond de la photo remplacée : le neuf le garde ('' = transparent)
const FOND = async (d) => {
  const i = new Image(); i.src = d; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight;
  const g = c.getContext('2d'); g.drawImage(i, 0, 0); const P = [[3, 3], [c.width - 4, 3], [3, c.height - 4], [c.width - 4, c.height - 4]].map((p) => [].slice.call(g.getImageData(p[0], p[1], 1, 1).data));
  if (P.every((p) => p[3] < 12)) return { fond: '' };
  const m = P[0], uni = P.every((p) => p[3] > 250 && [0, 1, 2].every((k) => Math.abs(p[k] - m[k]) < 8)) && Math.min(m[0], m[1], m[2]) > 200;
  return { fond: uni ? '#' + m.slice(0, 3).map((x) => ('0' + x.toString(16)).slice(-2)).join('') : '#FFFFFF' };
};
const FB = require('../fonds-bijoux');
async function ranger(ctx, image, s, parent, decor) {
  const e = await ST()['studio:enregistrer'](ctx, { image, nom: String(s.sku || s.nom || 'photo') + '-' + (['devant', 'dos'].indexOf(s.role) >= 0 ? s.role : 'photo') + '-refaite', cadrer: decor && decor !== 'bijou_blanc' ? false : undefined });
  if (!e || !e.ok || !e.url) return e && e.ok === false ? e : non('depot', { detail: (e && e.depotDetail) || '' });
  /* (2026-12-29, sa demande : « que la cabine conserve ses photos même après avoir régénéré ») LA NOUVELLE PHOTO EST LA SUITE DE L'ANCIENNE : ses essayages payés
     lui restent, seul le calque se recale sur la nouvelle photo (gratuit). Ancienne photo inconnue de la cabine : le rendu neuf. La première acceptée fait foi. */
  for (const p of [/^https:/i.test(String(s.src || '')) ? String(s.src) : '', parent].filter(Boolean)) {
    try { const f = await ST().interne.tnbAppel(ctx, 'cabineFiliation', { parent: p, image: e.url }); if (f && f.ok) break; } catch (er) { /* la suivante ; sinon la cabine le dira */ }
  }
  const id = (e.photo && e.photo.id) || '';
  if (id && decor) try { await ST().interne.etiqueter(ctx, id, Object.assign({ decor }, s.produit ? { produit: String(s.produit), produitNom: String(s.nom || '') } : {})); } catch (er) { /* la mémoire de la séance garde le fond */ }
  if (id && !e.doublon) (ctx.etat.refaites = ctx.etat.refaites || new Set()).add(id);
  return { ok: true, url: e.url, id };
}
async function refairePhoto(ctx, x, pas) {
  const s = x || {}; if (s.prixAnnonce == null || !isFinite(Number(s.prixAnnonce))) return non('prix_non_annonce');
  const k = connue(ctx, s.src); if (k.genre) return non('photo_portee');
  const piece = pieceDe(ctx, s), drape = IK.estDrape(piece), I = IS(), S = ST();
  let actuelle, depart; try { actuelle = await donnee(ctx, s.src); } catch (e) { return non(e.motif || 'photo_illisible'); }
  // la photo de départ d'un ensemble montre toutes ses pièces : pour UNE pièce, on part de sa photo isolée
  depart = actuelle; if (k.depart && !s.piece) try { depart = await donnee(ctx, k.depart.src); } catch (e) { depart = actuelle; }
  /* UN RENDU PAYÉ QUI N'A PAS PU ÊTRE RANGÉ attend ici : l'essai suivant le range, sans le repayer. */
  const payees = ctx.etat.photosPayees || (ctx.etat.photosPayees = new Map()), cle = String(s.produit || s.cle || '') + '|' + PH.empreinte(actuelle);
  let r = payees.get(cle), vue = r ? r.vue : 'dos';
  if (!r) {
    if (s.bijou) vue = s.role === 'dos' ? 'dos' : 'face';
    else if (s.role !== 'dos') { const v = await lireVue(ctx, depart); if (!v.ok) return v; vue = v.vue; }
    const corps = { geste: 'fantome', defroisser: true, palier: 'standard', fondTransparent: true, vetement: piece, photoNom: String(s.nom || ''), photo: 'fiche:' + String(s.produit || s.cle || '').slice(0, 80) + ':' + String(s.role || ''),
      prixAnnonce: Number(s.prixAnnonce), accord: accordDe(s, vue, false), correction: I.correctionDe(s.qc && Array.isArray(s.qc.controles) ? s.qc : null, drape ? DRAPEE : true) };
    if (drape) corps.droit = true;
    if (vue !== 'face') corps.vue = vue;
    pas('generation'); const t0 = ctx.maintenant();
    // (2026-12-31) un bijou ou un accessoire : la photo refaite en HD, ce qu'on avait refusé nommé
    r = s.bijou ? await S['studio:traiter'](ctx, { geste: 'bijou', fond: FB.valide(s.fond) || FB.DEFAUT, fondForce: !!s.fondForce, cle: String(s.cle || ''), image: depart, produit: String(s.produit || ''), produitNom: String(s.nom || ''), photo: corps.photo, photoNom: corps.photoNom, prixAnnonce: corps.prixAnnonce,
      correction: s.qc && Array.isArray(s.qc.controles) ? I.correctionDe(s.qc) : '' }) : await S.interne.fantomeSuivi(ctx, depart, corps, { produit: s.produit || '', produitNom: String(s.nom || ''), produitSku: s.sku || '', discret: true, photo: corps.photo });
    if (!r || !r.ok || !r.image) return r && r.ok === false ? r : non('echec');
    ctx.etat.refaireDuree = Math.max(15000, ctx.maintenant() - t0);
    r = Object.assign({}, r, { vue }); payees.set(cle, r);
  }
  pas('controle');
  let fini = r.image, vues = false;
  try { if (r.transparent && !s.bijou) { const c = await ctx.images.executer(FOND.toString(), actuelle), fond = c && c.fond != null ? c.fond : '#FFFFFF'; if (fond) { const f = await ctx.images.finirFantome(fini, fond, true); if (f && f.image) fini = f.image; } } } catch (e) { /* le rendu reste */ }
  if (s.face && vue !== 'face' && !s.bijou) try { const v = await ctx.images.accorderVues(fini, await donnee(ctx, s.face)); if (v && v.image) { fini = v.image; vues = true; } } catch (e) { /* la couleur de sa photo reste */ }
  const en = await ranger(ctx, fini, s, r.empreinte, s.bijou ? r.decor : ''); if (!en.ok) return en;   // reste dans « payees »
  payees.delete(cle);
  let px = null, teinte = null, vu = null;
  try { px = await ctx.images.executer(I.QUALITE_PIXELS.toString(), fini, depart); } catch (e) { px = { err: 'executer' }; }
  try { teinte = await S['studio:teinte'](ctx, { image: fini, reference: depart }); } catch (e) { teinte = null; }
  try { vu = await I.regardIA(ctx, await ctx.images.versJpeg(depart), await ctx.images.versJpeg(fini), s.bijou ? 'bijou' : 'fantome', null, piece, false, '', !s.bijou); } catch (e) { vu = { ok: false, motif: 'echec' }; }
  const scene = !!s.bijou && !!r.fond && r.fond !== 'blanc'; if (scene && teinte && !teinte.dejaAccordee) teinte = null;
  const qc = I.juger(px, teinte, vu, null, s.bijou ? 'bijou' : 'fantome', ['face', 'dos'].indexOf(vue) >= 0 && r.accord ? r.accord.symetrie : null, scene);
  const voir = (c) => { qc.controles.push({ cle: c, r: 'att', v: {} }); if (qc.verdict === 'ok') qc.verdict = 'att'; };
  if ((r.couleurMotif || (s.bijou && r.upNote)) && !qc.controles.some((c) => /^couleur/.test(c.cle) && c.r !== 'ok')) voir('couleurVue');
  if (vues) voir('vues');
  return { ok: true, url: en.url, id: en.id, qc, vue, fond: r.fond || '', fondGarde: !!r.fondGarde };
}
module.exports = {
  'produit:photoVerifier': async (ctx, x) => {
    const g = await garde(ctx); if (g) return g;
    const s = x || {}, k = connue(ctx, s.src); if (k.genre) return { ok: true, genre: k.genre };
    if (s.bijou) return { ok: true, genre: 'isolee', bijou: true };   // les corrections de vêtement (aplomb, plis) n'ont rien à y faire
    const drape = IK.estDrape(pieceDe(ctx, s)), droit = !drape && (s.role === 'devant' || s.role === 'dos');
    try {
      const base = await donnee(ctx, s.src), o = accordDe(s, droit ? 'face' : '', drape);
      let a = await ctx.images.accorder(base, o), im = '', vues = false;
      if (!a || a.err) return non('photo_illisible');
      if (a.motif === 'decor') return { ok: true, genre: 'decor' };
      const f = await ctx.images.eclaircir(base).catch(() => null);
      if (f && f.image) { im = f.image; const b = await ctx.images.accorder(im, o); if (b && !b.err) a = b; }
      if (a.image) im = a.image;
      if (s.face && s.role !== 'devant') { const v = await ctx.images.accorderVues(im || base, await donnee(ctx, s.face)).catch(() => null); if (v && v.image) { im = v.image; vues = true; } }
      return { ok: true, genre: 'isolee', drape, image: im, vues, aRedresser: droit && a.symetrie != null && a.symetrie < IS().TORDU };
    } catch (e) { return non((e && e.motif) || 'photo_illisible'); }
  },
  /* PAYANT : une génération au prix annoncé. */
  /* (2026-12-29, sa remarque : « tu n'as pas mis le pourcentage de génération sur les photos ») OÙ EN EST LA PHOTO : l'étape est la vraie ; dans la
     génération, le temps écoulé sur la durée de la précédente — plus longue que d'habitude, la barre ralentit, elle ne se fige pas. */
  'produit:photoAvance': async (ctx) => {
    const a = ctx.etat.refaireOu; if (!a) return { ok: true, pct: null, phase: '' };
    const s = Math.max(0, ctx.maintenant() - a.t0), d = ctx.etat.refaireDuree || 45000, monte = (de, a2, ms) => de + Math.round((a2 - de) * (1 - Math.exp(-1.7 * s / ms)));
    return { ok: true, phase: a.phase, pct: a.phase === 'preparation' ? monte(1, 8, 6000) : a.phase === 'generation' ? monte(8, 82, d) : monte(83, 98, 12000) };
  },
  'produit:photoRefaire': async (ctx, x) => {
    const g = await garde(ctx); if (g) return g;
    const pas = (phase) => { ctx.etat.refaireOu = { phase, t0: ctx.maintenant() }; };
    pas('preparation'); try { return await refairePhoto(ctx, x, pas); } finally { ctx.etat.refaireOu = null; }
  },
  // la correction SANS FRAIS choisie par la personne : rangée, et reconnue par la cabine comme la retouche de l'ancienne
  'produit:photoPoser': async (ctx, x) => { const g = await garde(ctx); if (g) return g; const s = x || {};
    try { return await ranger(ctx, await donnee(ctx, s.image), s, ''); } catch (e) { return non((e && e.motif) || 'echec'); } },
  // seulement une photo rangée ICI, dans cette séance
  'produit:photoRefuser': async (ctx, id) => { const g = await garde(ctx); if (g) return g; const R = ctx.etat.refaites;
    if (!R || !R.has(String(id || ''))) return non('introuvable');
    const r = await require('./photos')['photos:supprimer'](ctx, String(id), true); if (r && r.ok) R.delete(String(id)); return r || non('echec'); },
};
Object.defineProperty(module.exports, 'interne', { value: { connue, FOND }, enumerable: false });
