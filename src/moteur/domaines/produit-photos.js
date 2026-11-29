'use strict';
/* ══ LES OPÉRATIONS PHOTO DE LA FICHE PRODUIT (pont.js) — mesures, détourage, fonds, aperçu, photo IA, teinte, gros plan ══
   Chacune passe par le relais fal (fal.js) : payantes, prix annoncé contrôlé au relais. Au banc, le relais est simulé. */
const { non } = require('../outils');
const { falAppel } = require('../fal');
const PE = require('../produits-ecriture');
const CLES = require('../cles.json');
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

module.exports = {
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
