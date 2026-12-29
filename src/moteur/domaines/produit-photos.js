'use strict';
/* ══ LES OPÉRATIONS PHOTO DE LA FICHE PRODUIT (pont.js) — mesures, détourage, fonds, aperçu, photo IA, teinte, gros plan ══
   Chacune passe par le relais fal (fal.js) : payantes, prix annoncé contrôlé au relais. Au banc, le relais est simulé. */
const { non } = require('../outils');
const { falAppel } = require('../fal');
const PE = require('../produits-ecriture');
const D = require('../donnees');
const CLES = require('../cles.json');
// La consigne du gros plan « pro » (pont.js GROS_PLAN_CONSIGNE), recopiée une fois dans le moteur (2026-11-30).
// (2026-12-28, son modèle : le gros plan du gilet, « exactement cela que je veux avoir comme rendu pour les autres vêtements ») des PLIS souples en
// diagonale, une lumière rasante, un grain FIN. Remplace la règle « à plat, fils énormes » du 2026-12-27. Jamais de motif ni de broderie.
const GROS_PLAN_CONSIGNE = "Turn this blurry crop into a professional high-resolution macro photograph of the exact same fabric, filling the whole frame. Keep exactly the same colour, shade and material type. The cloth is softly draped in two or three broad, smooth, rounded folds running diagonally from the lower left to the upper right, with soft raking studio light: gentle highlights on the crest of each fold and soft deep shadows in the hollows. The surface shows the true fine textile structure in sharp focus: tiny regular yarns, knit loops or woven threads, fine fibres and nap, small and delicate, never thick or oversized. One single uniform colour everywhere, varying only with light and shadow. No pattern, no motif, no print, no stripes, no embroidery, no embossing, no quilting, no second colour. Fabric only: no garment shape, no seams, no hems, no buttons, no zipper, no label, no text, no watermark, no logo.";
const droitPhotos = async (ctx) => (await ctx.droit('products:edit')) || (await ctx.droit('inventory:edit')) || (await ctx.droit('inventory:add'));

// Le détourage est gardé pour la DERNIÈRE image (pont.js produitDetourer._src / _transparente) : changer de décor
// réapplique sur la transparente déjà calculée.
const DET = { src: null, transparente: null };

/* pont.js _imageChargee, la partie hors canevas : une adresse https est relue dans R2 (fetchObjectDataUrl, avec son
   cache de séance) ; il faut ensuite une donnée image — la page d'images la décode. */
async function imageDonnee(ctx, src) {
  let d = String(src || '');
  if (/^https:\/\//i.test(d)) d = await PE.relireObjet(ctx, d);
  if (!/^data:image\//i.test(d)) throw Object.assign(new Error('photo_format'), { motif: 'photo_format' });
  return d;
}

/* pont.js _grosPlanRanger : le gros plan rangé dans la photothèque (domaine Photos — `ctx.effets.grosPlanRanger`) ; la
   fenêtre reçoit son ADRESSE. Dépôt raté : l'image reste en donnée. */
async function grosPlanRanger(ctx, res, produit) {
  try {
    if (!ctx.effets || !ctx.effets.grosPlanRanger) return res;
    const p = D.produit(ctx.magasin, String(produit || '')) || null;
    const ph = await ctx.effets.grosPlanRanger({ image: res.image, produit: p ? p.id : '', produitNom: p ? (p.name || p.id) : '' });
    if (ph && ph.ok && ph.url) { res.image = ph.url; res.photo = ph.code; }
  } catch (e) {}
  return res;
}
// Le relais du gros plan : l'appel brut du site (pas _falAppel) — un JSON illisible vaut null.
async function gpFal(ctx, corps) {
  try { const r = await ctx.post('fal-proxy.php', corps); return r.illisible ? null : r.json; } catch (e) { return null; }
}
let gpRang = 0;

/* ══ LE VÊTEMENT PLIÉ, DANS UN CADRE VENDEUR (2026-12-28) ══ 1. plier : UNE génération (1 crédit), couleur reprise de la photo principale,
   détourée ; 2. encadrer : au poste, gratuit, autant de fois qu'on veut ; 3. poser : rangée, étiquetée (plie), dans les photos de la fiche —
   donc dans la galerie de la boutique. Le rendu payé reste au serveur : rouvrir la fiche plus tard ne repaie rien. */
const clePlie = (id) => 'plie:' + String(id || '').slice(0, 120);
async function plier(ctx, x, tnbId) {
  const ST = require('./studio').interne, s = x || {}, p = s.produit ? D.produit(ctx.magasin, String(s.produit)) : null;
  let image; try { image = await imageDonnee(ctx, s.image); } catch (e) { return non(e.motif || 'photo_illisible'); }
  const nom = String(s.nom || (p && p.name) || '').trim(), mv = p && p.mesuresVetement && p.mesuresVetement.type;
  const en = ST.pieceEn(nom, mv === 'foulard' ? 'foulard' : '', (p && p.description) || s.description, s.categorie);
  const r = await ST.fantomeSuivi(ctx, image, Object.assign({ geste: 'fantome', plie: true, defroisser: true, palier: 'standard', fondTransparent: true, photo: clePlie(s.cle || s.produit), photoNom: nom,
    vetement: (en ? en + ' (' + (nom || en) + ')' : nom).slice(0, 260) }, s.correction ? { correction: String(s.correction).slice(0, 400) } : {}, tnbId ? { tnbId } : (s.prixAnnonce != null && isFinite(Number(s.prixAnnonce)) ? { prixAnnonce: Number(s.prixAnnonce) } : {})),
    { produit: s.produit || '', produitNom: nom, produitSku: s.sku || '', discret: true, photo: clePlie(s.cle || s.produit) });   // suivie dans la fiche, jamais dans la bulle du bas (2026-12-28)
  if (!r || !r.ok) return r || non('echec');
  return { ok: true, decoupe: r.image, tnbId: r.tnbId || '', couleurMotif: r.couleurMotif || '' };
}
const ENS_IM = require('../images-ensemble');
const gardePlie = async (ctx) => (!(await ctx.session()) ? non('session') : (!(await droitPhotos(ctx)) || !(await ctx.droit('photos:edit')) ? non('droit') : null));

const pieceNette = async (ctx, d) => { const r = await ctx.images.executer(ENS_IM.PIECE_NETTE.toString(), await imageDonnee(ctx, d)); return (r && r.image) || ''; };
module.exports = {
  'produit:plier': async (ctx, x) => (await gardePlie(ctx)) || plier(ctx, x, ''),
  // le dernier rendu payé de cette fiche, relu : aucun crédit
  'produit:plierReprendre': async (ctx, x) => {
    const g = await gardePlie(ctx); if (g) return g;
    const l = await require('./studio').interne.dernierRendu(ctx, clePlie(x && (x.cle || x.produit)), true);
    return l && l.ok ? plier(ctx, x, l.id) : (l || non('rendu_introuvable'));
  },
  'produit:plierCadre': async (ctx, x) => {
    const g = await gardePlie(ctx); if (g) return g;
    const s = x || {}; let fibre = '', piece = '';
    try { piece = await imageDonnee(ctx, s.decoupe); } catch (e) { return non('photo_illisible'); }
    if (s.fibre) { try { fibre = await imageDonnee(ctx, s.fibre); } catch (e) { fibre = ''; } }
    const r = await ctx.images.executer(require('../images-plie').CADRE_VENDEUR.toString(), String(piece || ''), { cadre: String(s.cadre || 'clair'), pastilles: !!s.pastilles, fibre });
    return r && r.image ? Object.assign({ ok: true }, r) : non((r && r.motif) || 'photo_illisible');
  },
  'produit:plierPoser': async (ctx, x) => {
    const g = await gardePlie(ctx); if (g) return g;
    const s = x || {};
    const r = await require('./studio')['studio:enregistrer'](ctx, { image: s.image, nom: String(s.sku || s.nom || 'article') + '-plie', cadrer: false, produit: String(s.produit || ''), produitNom: String(s.nom || ''), role: 'autre' });
    if (!r || !r.ok || !r.url) return r && r.ok === false ? r : non('depot');
    // chaque photo garde SA copie de la pièce détourée : supprimer l'une ne prive jamais l'autre
    let decoupe = '';
    try { if (s.decoupe) decoupe = await require('../produits-ecriture').deposerSiDonnee(/^https:/.test(String(s.decoupe)) ? Object.create(ctx, { images: { value: { compresser: async (d) => d } } }) : ctx, await imageDonnee(ctx, s.decoupe), 'phototheque')   /* déjà compressée une fois : recopiée telle quelle */; } catch (e) { decoupe = ''; }
    try { await require('./studio').interne.etiqueter(ctx, r.code, Object.assign({ plie: { cadre: String(s.cadre || 'clair'), pastilles: s.pastilles !== false, fibre: !!s.fibre } }, /^https:/.test(decoupe) ? { decoupe } : {})); } catch (e) { /* l'étiquette seule manque */ }
    return { ok: true, url: r.url, code: r.code };
  },
  /* (2026-12-28) la fiche rouverte retrouve SA génération : en cours (depuis quand), ou prête et pas encore placée. La file du
     poste répond, aucun appel au dehors. */
  'produit:plierEtat': async (ctx, cle) => {
    const g = await gardePlie(ctx); if (g) return g;
    const k = clePlie(cle), l = require('../generations').charger(ctx).filter((q) => q && q.plie && q.photo === k);
    const c = l.find((q) => q.etat === 'cours');
    return { ok: true, cours: !!c, ecoule: c ? Math.max(0, ctx.maintenant() - c.debut) : 0, pret: !c && l.some((q) => q.etat === 'fini') };
  },
  /* ══ L'IMAGE PRINCIPALE D'UN ENSEMBLE (2026-12-28, sa demande : « tu devras décomposer l'ensemble aussi et l'additionner dans l'image ») ══
     ensEtat : quelles pièces sont déjà seules sur un fond net (gratuit) ; ensPiece : UNE pièce isolée (1 crédit), rangée dans la
     Photothèque ; ensMontage : la composition, au poste, gratuite ; ensPoser : le montage et la planche de la cabine rangés. */
  'produit:ensEtat': async (ctx, faces) => {
    const g = await gardePlie(ctx); if (g) return g;
    const nettes = [];
    for (const f of (Array.isArray(faces) ? faces : []).slice(0, 3)) {
      if (!f) { nettes.push(false); continue; }
      try { const r = await ctx.images.executer(ENS_IM.PIECE_NETTE.toString(), await imageDonnee(ctx, f)); nettes.push(!!(r && r.image)); } catch (e) { nettes.push(false); }
    }
    return { ok: true, nettes };
  },
  'produit:ensPiece': async (ctx, x) => {
    const g = await gardePlie(ctx); if (g) return g;
    const ST = require('./studio'), s = x || {}, P = Array.isArray(s.pieces) ? s.pieces.slice(0, 3) : [], i = parseInt(s.i, 10) || 0;
    if (!P[i]) return non('ensemble_pieces');
    let image; try { image = await imageDonnee(ctx, s.image); } catch (e) { return non(e.motif || 'photo_illisible'); }
    const en = ST.interne.piecesEn(P), mot = (n) => String(n || '').replace(/ \(.*$/, ''), autres = en.filter((q, k) => k !== i).map(mot).join(' and the ');
    const corps = { geste: 'fantome', defroisser: true, palier: 'standard', fondTransparent: true, vetement: en[i], photoNom: String(P[i].nom || ''), photo: 'ens:' + String(s.cle || s.produit || '').slice(0, 100) + ':' + i };
    if (s.prixAnnonce != null && isFinite(Number(s.prixAnnonce))) corps.prixAnnonce = Number(s.prixAnnonce);
    if (s.deLEnsemble) {
      corps.correction = ('the image still showed the complete outfit. Show ONLY the ' + mot(en[i]) + ', alone, entire and uncovered; the ' + autres + ' must be completely absent. '
        + 'Where another piece covered it, complete it naturally in the same fabric, colour and knit').slice(0, 400);
      try { const r = await require('../decors').isoler(ctx, image, 'the ' + mot(en[i]) + ', without skin, hair, hands or shoes', { nom: String(P[i].nom || '') }); if (r) corps.refCouleur = r; } catch (e) { /* la tenue entière servira de référence */ }
    }
    // (2026-12-29) UNE PIÈCE PAYÉE QUI N'A PAS PU ÊTRE RANGÉE attend ici : l'essai suivant la range, sans la repayer
    const payees = ctx.etat.piecesPayees || (ctx.etat.piecesPayees = new Map()), cleP = s.cle ? corps.photo + ':' + String(P[i].nom || '') : '';
    const r = (cleP && payees.get(cleP)) || await ST.interne.fantomeSuivi(ctx, image, corps, { produit: s.produit || '', produitNom: String(P[i].nom || s.nom || ''), produitSku: s.sku || '', discret: true, photo: corps.photo });
    if (!r || !r.ok || !r.image) return r && r.ok === false ? r : non('echec');
    const e = await ST['studio:enregistrer'](ctx, { image: r.image, nom: String(s.sku || s.nom || 'ensemble') + '-' + (mot(en[i]) || 'piece'), produit: String(s.produit || ''), produitNom: String(s.nom || ''), role: 'autre', parentTnb: r.empreinte || '' });
    if (cleP) { if (e && e.ok && e.url) payees.delete(cleP); else payees.set(cleP, r); }
    return { ok: true, detail: (e && (e.depotDetail || e.detail)) || '', url: (e && e.ok && e.url) || r.image, id: (e && e.ok && e.photo && e.photo.id) || '', rangee: !!(e && e.ok && e.url), couleurMotif: r.couleurMotif || '' };
  },
  'produit:ensMontage': async (ctx, x) => {
    const g = await gardePlie(ctx); if (g) return g;
    const s = x || {}, P = Array.isArray(s.pieces) ? s.pieces.slice(0, 3) : [], l = [];
    if (P.length < 2) return non('ensemble_pieces');
    let portee = '';
    try {
      portee = await imageDonnee(ctx, s.portee);
      for (const p of P) { const r = await ctx.images.executer(ENS_IM.PIECE_NETTE.toString(), await imageDonnee(ctx, p.face)); if (!r || !r.image) return non('ensemble_a_isoler'); l.push({ image: r.image, type: String(p.type || '') }); }
    } catch (e) { return non(e.motif || 'photo_illisible'); }
    const r = await ctx.images.executer(ENS_IM.MONTAGE_ENSEMBLE.toString(), portee, l, { cx: s.cx });
    return r && r.image ? Object.assign({ ok: true }, r) : non((r && r.motif) || 'photo_illisible');
  },
  'produit:ensPoser': async (ctx, x) => {
    const g = await gardePlie(ctx); if (g) return g;
    const s = x || {}, ST = require('./studio'), nom = String(s.sku || s.nom || 'ensemble'), o = { cadrer: false, produit: String(s.produit || ''), produitNom: String(s.nom || '') };
    const c = await ST['studio:enregistrer'](ctx, Object.assign({ image: s.planche, nom: nom + '-pieces', role: 'autre' }, o));
    if (!c || !c.ok || !c.url) return c && c.ok === false ? c : non('depot', { detail: (c && c.depotDetail) || '' });
    const m = await ST['studio:enregistrer'](ctx, Object.assign({ image: s.image, nom: nom + '-ensemble', role: 'devant' }, o));
    return m && m.ok && m.url ? { ok: true, url: m.url, id: (m.photo && m.photo.id) || '', cabine: c.url, cabineId: (c.photo && c.photo.id) || '' } : (m && m.ok === false ? m : non('depot', { detail: (m && m.depotDetail) || '' }));
  },
  // les adresses des photos « pliées » connues : la fiche reconnaît la sienne parmi ses photos
  'produit:plierDe': async (ctx, urls) => {
    const g = await gardePlie(ctx); if (g) return g;
    const m = require('../photos-donnees').pliees(ctx.magasin), u = (Array.isArray(urls) ? urls : []).map(String).find((q) => m.has(q)) || '';
    return { ok: true, url: u, cadre: u ? String(m.get(u).plie.cadre || '') : '', pastilles: u ? m.get(u).plie.pastilles !== false : true, fibre: !!(u && m.get(u).plie.fibre), decoupe: u ? String(m.get(u).decoupe || '') : '' };
  },
  /* pont.js produitPhotoIa (+ imagetools generateFashionPhoto) : essayage virtuel IDM-VTON — le vêtement porté par un
     modèle de la photothèque des modèles. ⚠ De l'argent sort : la fenêtre confirme par « Générer ». */
  'produit:photoIa': async (ctx, vetement, modeleId, categorie, description) => {
    if (!(await ctx.session())) return non('session');
    if (!(await droitPhotos(ctx))) return non('droit');
    const apiKey = ctx.magasin.get('elg_fal_key') || '';
    if (!apiKey) return non('cle_absente');
    const garment = String(vetement || '');
    if (!garment) return non('photo_absente');
    let modeles = [];
    try { modeles = JSON.parse(ctx.magasin.get('elg_model_photos') || '[]'); } catch (e) { modeles = []; }
    const modele = modeles.filter((m) => m.id === String(modeleId || ''))[0];
    if (!modele || !modele.image) return non('modele_absent');
    const cats = ['one-pieces', 'upper_body', 'lower_body'];
    const category = cats.indexOf(String(categorie || '')) >= 0 ? String(categorie) : 'one-pieces';
    try {
      let brut;
      if (!String(apiKey).trim()) throw new Error('Clé API Fal.ai manquante');
      try {
        const j = await falAppel(ctx, 'fal-ai/idm-vton', {
          human_image_url: modele.image, garment_image_url: garment,
          category, description: String(description || '').trim() || 'fashion garment',
        }, 'essayage');
        if (!j.image) throw new Error('Le résultat n’a pas pu être rapatrié.');
        brut = j.image;
      } catch (e) {
        throw new Error('Fal.ai : ' + ((e && e.message) || e));
      }
      let image = brut;
      try { image = await ctx.images.normaliser(brut); } catch (e) { image = brut; }
      return { ok: true, image };
    } catch (e) { return { ok: false, motif: 'generation', detail: String((e && e.message) || e) }; }
  },
  // (2026-12-28, sa demande : « un bouton de détection de la couleur et du bon mélange dans les fiches ») sur le poste, sans crédit.
  'produit:couleurDetecter': async (ctx, image) => {
    if (!(await ctx.session())) return non('session');
    if (!(await droitPhotos(ctx))) return non('droit');
    if (!String(image || '')) return non('photo_absente');
    let r;
    try { r = await ctx.images.couleursLues(await imageDonnee(ctx, image)); } catch (e) { return non(e.motif || 'photo_illisible'); }
    if (!r || r.err) return non('photo_illisible');
    const l = require('../pastilles').lireGroupes(r.groupes);
    if (!l) return non('introuvable');
    return { ok: true, nom: l.nom, parts: l.parts.slice(0, 6), hex: D.couleurHex(ctx.magasin, l.nom) };
  },
  // pont.js produitTeinter : la photo recolorée dans la teinte unie de la couleur (refus motivé sans teinte unie).
  'produit:teinter': async (ctx, image, couleur) => {
    if (!(await ctx.session())) return non('session');
    if (!(await droitPhotos(ctx))) return non('droit');
    const src = String(image || '');
    if (!src) return non('photo_absente');
    const nom = String(couleur || '').trim();
    if (!nom) return non('couleur_absente');
    const hex = D.couleurHex(ctx.magasin, nom) || '';
    if (!hex || hex === '#CCC' || hex.indexOf('linear-gradient') === 0) {
      return { ok: false, motif: 'couleur_non_mappee',
        detail: '« ' + nom + ' » n’a pas de teinte unie attribuée — attribuez-lui '
          + 'un code couleur dans Inventaire → Références, ou déposez sa photo à la main.' };
    }
    try {
      const resultat = await ctx.images.teinter(src, hex);
      if (!resultat) return non('echec');
      return { ok: true, image: resultat, hex };
    } catch (e) { return { ok: false, motif: 'teinte', detail: String((e && e.message) || e) }; }
  },
  /* pont.js produitGrosPlan : le carré choisi, recadré ; « pro » = macro refaite par FLUX Kontext (couleur ramenée sur la
     vraie), sinon agrandi ×4 (Real-ESRGAN) sous 1 200 px ; repli sur l'agrandissement si le filtre de contenu refuse. */
  'produit:grosPlan': async (ctx, image, zone, agrandir, produit, prix) => {
    if (!(await ctx.session())) return non('session');
    if (!(await droitPhotos(ctx))) return non('droit');
    let d;
    try { d = await imageDonnee(ctx, image); } catch (e) { return non(e.motif || 'photo_illisible'); }
    const jeton = 'gp' + (++gpRang);
    const rc = await ctx.images.gpRecadrer(d, zone || {}, jeton, agrandir === 'pro');
    if (!rc || rc.motif) return non((rc && rc.motif) || 'photo_illisible');
    const { x, y, c } = rc;
    let repliModeration = false, source = null;
    if (agrandir === 'pro') {
      const j = await gpFal(ctx, Object.assign({ modele: 'fal-ai/flux-pro/kontext', geste: 'gros_plan_pro', produit: String(produit || ''), rapatrier: true },
        (prix != null && isFinite(Number(prix))) ? { prixAnnonce: Number(prix) } : {},
        { entree: { image_url: rc.grand, prompt: GROS_PLAN_CONSIGNE, guidance_scale: 3.5, num_images: 1, output_format: 'jpeg', safety_tolerance: '5', aspect_ratio: '1:1' } }));
      if (j && j.motif === 'prix_change') { await ctx.images.gpFinir(jeton, null, false).catch(() => {}); return { ok: false, motif: 'prix_change', prixReel: j.prixReel, prixAnnonce: j.prixAnnonce }; }
      const modere = !!(j && !j.ok && /content_policy_violation|content checker|flagged/i.test(String(j.error || '') + ' ' + String(j.motif || '')));
      if (modere) { agrandir = true; prix = null; repliModeration = true; }
      else if (!j || !j.ok || !j.image) { await ctx.images.gpFinir(jeton, null, false).catch(() => {}); return { ok: false, motif: (j && j.motif) || 'fal', detail: String((j && j.error) || '') }; }
      else {
        let im;
        try { im = await imageDonnee(ctx, j.image); } catch (e) { await ctx.images.gpFinir(jeton, null, false).catch(() => {}); return non('fal'); }
        const f = await ctx.images.gpFinir(jeton, im, true);
        if (!f || f.motif) return non('fal');
        return grosPlanRanger(ctx, Object.assign({ ok: true, image: f.image, agrandi: true, pro: true, zone: { x, y, c } },
          f.accord ? { ecartAvant: f.accord.avant, ecartApres: f.accord.apres } : {}), produit);
      }
    }
    let agrandi = false;
    if (agrandir && c < 1200) {
      const j = await gpFal(ctx, Object.assign({ modele: 'fal-ai/esrgan', geste: 'gros_plan', produit: String(produit || ''), rapatrier: true },
        (prix != null && isFinite(Number(prix))) ? { prixAnnonce: Number(prix) } : {},
        { entree: { image_url: rc.png, scale: 4, model: 'RealESRGAN_x4plus', output_format: 'png' } }));
      if (j && j.motif === 'prix_change') { await ctx.images.gpFinir(jeton, null, false).catch(() => {}); return { ok: false, motif: 'prix_change', prixReel: j.prixReel, prixAnnonce: j.prixAnnonce }; }
      if (!j || !j.ok || !j.image) { await ctx.images.gpFinir(jeton, null, false).catch(() => {}); return { ok: false, motif: (j && j.motif) || 'fal', detail: repliModeration
        ? 'Le filtre de contenu du service a refusé ce tissu, et l’agrandissement simple a échoué aussi : ' + String((j && j.error) || '')
        : String((j && j.error) || '') }; }
      try { source = await imageDonnee(ctx, j.image); } catch (e) { await ctx.images.gpFinir(jeton, null, false).catch(() => {}); return non('fal'); }
      agrandi = true;
    }
    const f = await ctx.images.gpFinir(jeton, source, false);
    if (!f || f.motif) return non('fal');
    return grosPlanRanger(ctx, Object.assign({ ok: true, image: f.image, agrandi, zone: { x, y, c } },
      repliModeration ? { repli: 'moderation', note: 'Le filtre de contenu du service a refusé la reconstitution IA de ce tissu : gros plan fait par agrandissement simple.' } : {}), produit);
  },
  // pont.js produitGrosPlanZone : la zone de tissu proposée pour le gros plan (aucun appel payant).
  'produit:grosPlanZone': async (ctx, image) => {
    if (!(await ctx.session())) return non('session');
    if (!(await droitPhotos(ctx))) return non('droit');
    let d;
    try { d = await imageDonnee(ctx, image); } catch (e) { return non(e.motif || 'photo_illisible'); }
    const r = await ctx.images.zoneTissu(d);
    if (!r || r.motif) return non((r && r.motif) || 'photo_illisible');
    return { ok: true, zone: r.zone, source: r.source, apercu: r.apercu, detouree: r.detouree };
  },
  // pont.js produitDetourer : retrait LOCAL du fond (fonds unis seulement, mesuré), puis le décor choisi.
  'produit:detourer': async (ctx, image, fondCle) => {
    if (!(await ctx.session())) return non('session');
    if (!(await droitPhotos(ctx))) return non('droit');
    const src = String(image || '');
    if (!src) return non('photo_absente');
    const fond = CLES.BG_SCENES[String(fondCle || 'studio')] || CLES.BG_SCENES.studio;
    try {
      let transparente;
      if (DET.src === src && DET.transparente) {
        transparente = DET.transparente;
      } else {
        const r = await ctx.images.retirerFond(src);
        if (!r || r.err != null) throw new Error((r && r.err) || 'Image invalide');
        transparente = r.image;
        const part = await ctx.images.partTransparente(transparente);
        if (part < 0.03) {
          return { ok: false, motif: 'fond_non_uni',
            detail: 'L’arrière-plan de cette photo n’est pas assez uni pour le détourage '
              + 'local : il fonctionne sur un fond simple (studio, mur blanc). '
              + 'Ici, presque rien ne serait retiré — le décor ne paraîtrait pas.' };
        }
        DET.src = src; DET.transparente = transparente;
      }
      const rr = await ctx.images.poserFond(transparente, fond);
      if (!rr || rr.err != null) throw new Error((rr && rr.err) || 'Fond invalide');
      return { ok: true, image: rr.image };
    } catch (e) { return { ok: false, motif: 'detourage', detail: String((e && e.message) || e) }; }
  },
  // pont.js produitFonds : les décors offerts au détourage.
  'produit:fonds': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await droitPhotos(ctx))) return non('droit');
    return { ok: true, fonds: Object.keys(CLES.BG_SCENES).map((k) => {
      const f = CLES.BG_SCENES[k];
      return { cle: k, libelle: f.label || k, couleur: f.color || f.fallback || '#ddd' };
    }) };
  },
  /* pont.js produitMesureMasque : le contour du vêtement (evf-sam, 0,005 $ US) pour les mesures. Rend le masque. */
  'produit:mesureMasque': async (ctx, src, quoi) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('products:edit')) && !(await ctx.droit('inventory:edit')) && !(await ctx.droit('inventory:add'))) return non('droit');
    const image = String(src || '');
    if (!/^(https:\/\/|data:image\/)/.test(image)) return non('photo');
    const PROMPTS = { haut: 'the top garment (shirt, sweater, jacket or coat), without the mannequin',
      bas: 'the pants or skirt, without the mannequin', robe: 'the dress, without the mannequin' };
    try {
      const j = await falAppel(ctx, 'fal-ai/evf-sam',
        { prompt: PROMPTS[quoi] || PROMPTS.haut, image_url: image, mask_only: true, fill_holes: true },
        'mesures', true, null, 0.005);
      if (!j || !j.image) return non('vide');
      return { ok: true, masque: j.image };
    } catch (e) {
      return { ok: false, motif: (e && e.motif) || 'echec', detail: String((e && e.message) || '') };
    }
  },
};
Object.defineProperty(module.exports, 'interne', { value: { pieceNette }, enumerable: false });
