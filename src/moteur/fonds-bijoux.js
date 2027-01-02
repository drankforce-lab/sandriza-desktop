'use strict';
/* ══ LES FONDS DES BIJOUX ET ACCESSOIRES (2027-01-02) ══ Sa demande : « parmi 5 ou 6 fonds présélectionnés », et « si un produit a plusieurs
   photos il faut qu'il ait un fond identique ».
   · FONDS : ce que la génération reçoit en mots ; les noms affichés sont dans fenetres/socle.js (JS_FONDS_BIJOU) ;
   · fondDe : le fond des autres photos du MÊME produit passe avant celui demandé (sauf fondForce), et la dernière photo faite part en
     image de RÉFÉRENCE : des mots seuls donneraient deux pierres différentes. */
const SURFACE = ' One natural soft contact shadow. The surface does not tint or hide any part of the metal. The piece is centred and fills about 70% of a square frame. No props, no plants, no text, no person.';
const FONDS = {
  blanc: 'Pure white background (#FFFFFF), one soft contact shadow, the piece centred and filling about 75% of a square frame. No props, no text, no person.',
  // approuvé sur un essai réel (bague 4603214, gouttes 1611014, parure 5601060) : ne pas retoucher sans un nouvel essai
  pierre: 'Background: the piece rests on a smooth matte slab of pale limestone, very light and almost neutral beige (low saturation, much paler than gold), same stone softly out of focus behind it. Warm soft daylight from the upper left, one natural soft contact shadow. The stone does not tint or hide any part of the metal. The piece is centred and fills about 70% of a square frame. No props, no plants, no fabric, no text, no person.',
  marbre: 'Background: the piece rests on a honed white marble slab with a few thin, very pale grey veins, same marble softly out of focus behind it. Clear soft daylight from the upper left.' + SURFACE,
  satin: 'Background: the piece rests on ivory satin with two or three wide, soft, low folds, almost neutral cream (low saturation, much paler than gold), softly out of focus towards the back. Soft daylight from the upper left.' + SURFACE,
  beige: 'Background: a seamless plain studio backdrop, smooth gradient from very pale warm beige to off-white, no texture, no horizon line. Soft studio light from the upper left.' + SURFACE,
  ardoise: 'Background: the piece rests on a smooth matte slab of dark charcoal slate, neutral grey-black, same slate softly out of focus behind it. Soft studio light from the upper left that keeps every edge of the metal bright and readable.' + SURFACE,
};
const DEFAUT = 'pierre';
const valide = (f) => (Object.prototype.hasOwnProperty.call(FONDS, f) ? f : '');
const duDecor = (d) => (/^bijou_/.test(String(d || '')) ? valide(String(d).slice(6)) : '');

/* FIDÉLITÉ, fil pour fil (essai réel approuvé) ; ses marques rouges sont des annotations ; et sa capture du même jour (« les couleurs se mélangent ») : un
   reflet doré sur un fil argenté n'est pas du placage. */
const FIDELITE = [
  ['re-photograph this same piece in sharp high resolution. Do not redesign it.',
    'restore this same piece in sharp high resolution. This is a faithful retouch, not a new design: laid over the reference, the piece must match it line for line.\nDo not rotate, straighten, tilt, level, regularise or make symmetrical. Every wire, band and edge keeps its own path, its own uneven thickness and the exact places where it meets, crosses or merges with the others. The piece may rest or lean on the stone at the same tilt as in the reference.'],
  ['with the same thickness, curve and finish.',
    'with the same thickness, curve and finish. Show no more of a hidden part than this camera angle requires, and never invent an opening, a gap or a loose end: the hidden back of a ring is a plain closed band unless an opening is visible.'],
  ['Remove the support, fabric, box, hand, text and watermark, and',
    'Remove the support, fabric, box, display card, hand, text, reference number and watermark. Red or coloured marker blobs drawn over the picture are annotations, not part of the piece: remove them, and complete whatever they cover as the natural continuation of the piece. Also remove'],
  ['neither paler nor whiter than in the reference.',
    'neither paler nor whiter than in the reference. On a two-tone piece each wire, band or part is ONE metal colour along its whole length, with a clean boundary only where two parts meet: a yellow spot on a silver wire (or a silver spot on a gold one) in the reference is the reflection of its neighbour, never plating. Do not reproduce these coloured spots or the reflections of the fabric; silver stays neutral silver.'],
];
/* consigne : celle de studio.js, sur fond blanc. o.reference : l'image 2 montre le fond à reprendre ; o.change : l'essai corrigé était sur un autre fond. */
function habiller(consigne, fond, o) {
  const f = valide(fond); if (!f) return consigne;
  let c = FIDELITE.reduce((t, [a, b]) => t.replace(a, () => b), consigne).replace(/Pure white background \(#FFFFFF\)[^\n]*/, () => FONDS[f]);
  if (f !== 'pierre') c = c.replace('lean on the stone', 'lean on the surface');
  c = c.replace('polish and white background', o && o.change ? 'and polish' : 'polish and background');
  if (o && o.reference) c = 'Two images. IMAGE 1 is the piece to restore: the only reference for the jewellery. IMAGE 2 is another finished photo of the same product: reproduce ONLY its background, so that both photos look taken in one session — the same surface, texture, colour, light direction, blur and shadow softness. Take no jewellery, shape or part from IMAGE 2.\n' + c + '\nThe background of IMAGE 2 prevails over the background described above.';
  return c;
}

const memoire = (ctx) => (ctx.etat.fondsBijou = ctx.etat.fondsBijou || new Map());
const cleDe = (s) => String((s && (s.produit || s.cle)) || '');
const photosDe = (ctx, id) => { if (!id) return []; try { return require('./photos-donnees').lire(ctx.magasin).items.filter((i) => i && (i.linkedId === id || i.produitPrevu === id) && duDecor(i.decor) && i.src); } catch (e) { return []; } };
/* { fond, ref } des photos déjà faites pour ce produit ; fond vide = aucune. */
function connu(ctx, cle) {
  if (!cle) return { fond: '', ref: '' };
  const m = memoire(ctx).get(cle); if (m) return m;
  const i = photosDe(ctx, cle).pop(); if (i) return { fond: duDecor(i.decor), ref: String(i.src) };
  return { fond: '', ref: '' };
}
function fondDe(ctx, s) {
  const voulu = valide(s && s.fond), k = s && s.fondGroupe && valide(s.fondGroupe.fond) ? s.fondGroupe : connu(ctx, cleDe(s));
  if (!k.fond) return { fond: voulu, ref: '', garde: false };
  if (s.fondForce && voulu && voulu !== k.fond) return { fond: voulu, ref: '', garde: false, change: true };
  return { fond: k.fond, ref: k.fond === 'blanc' ? '' : String(k.ref || ''), garde: !!voulu && voulu !== k.fond };
}
function retenir(ctx, s, fond, image) {
  const cle = cleDe(s); if (!cle || !valide(fond)) return;
  const M = memoire(ctx); M.delete(cle); M.set(cle, { fond, ref: String(image || '') }); while (M.size > 12) M.delete(M.keys().next().value);
}
/* Deux photos du même produit lancées ensemble : l'une après l'autre, sinon la seconde ne verrait pas le fond de la première. */
async function enFile(ctx, s, faire) {
  const cle = cleDe(s); if (!cle) return faire();
  const F = ctx.etat.fondsFile = ctx.etat.fondsFile || new Map(), avant = F.get(cle) || Promise.resolve(), moi = avant.then(faire, faire);
  F.set(cle, moi); try { return await moi; } finally { if (F.get(cle) === moi) F.delete(cle); }
}
/* Le produit créé à partir d'une fiche d'import (x.fondBijou) : ses photos de la photothèque portent le fond, sur tous les postes. */
async function lier(ctx, fond, produit, etiqueter) {
  const f = valide(fond), id = String(produit || ''); if (!f || !id) return { ok: true, fond: '', photos: 0 };
  let n = 0; for (const i of require('./photos-donnees').lireAvecMemoire(ctx).items.filter((x) => x && x.linkedId === id && !x.decor)) { const r = await etiqueter(ctx, i.id || i.code, { decor: 'bijou_' + f }); if (r && r.ok) n++; }
  return { ok: true, fond: f, photos: n };
}
module.exports = { FONDS, DEFAUT, valide, duDecor, habiller, connu, fondDe, retenir, enFile, lier };
