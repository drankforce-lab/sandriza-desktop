'use strict';
/* ══ LES FONDS DES BIJOUX ET ACCESSOIRES (2027-01-02) ══ Sa demande : « 5 ou 6 fonds présélectionnés », « si un produit a plusieurs photos il faut qu'il
   ait un fond identique », puis « je ne veux pas de fond blanc pour les bijoux ».
   · L'IA refait le bijou sur BLANC (jamais livré tel quel), puis images-bijou.js le pose sur un décor fixe (decors-bijoux/) : le fond est le MÊME fichier
     pour toutes les photos. Essai réel : montrer à l'IA une photo déjà faite « pour le fond » lui fait REDESSINER le bijou — ne pas y revenir.
   · fondDe : le fond des autres photos du même produit passe avant celui demandé, sauf fondForce. Noms affichés : fenetres/socle.js (JS_FONDS_BIJOU). */
const FONDS = ['pierre', 'marbre', 'satin', 'beige', 'ardoise'];
const decor = (f) => require('./decors-bijoux/' + valide(f) + '.js');
const DEFAUT = 'pierre';
const valide = (f) => (FONDS.indexOf(f) >= 0 ? f : '');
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
/* consigne : celle de studio.js, sur fond blanc. */
function habiller(consigne) {
  return FIDELITE.reduce((t, [a, b]) => t.replace(a, () => b), consigne).replace('lean on the stone', 'lean on the surface').replace('polish and white background', 'and polish');
}

const memoire = (ctx) => (ctx.etat.fondsBijou = ctx.etat.fondsBijou || new Map());
const cleDe = (s) => String((s && (s.produit || s.cle)) || '');
const photosDe = (ctx, id) => { if (!id) return []; try { return require('./photos-donnees').lire(ctx.magasin).items.filter((i) => i && (i.linkedId === id || i.produitPrevu === id) && duDecor(i.decor) && i.src); } catch (e) { return []; } };
/* Le fond des photos déjà faites pour ce produit ; '' = aucune. */
function connu(ctx, cle) {
  if (!cle) return '';
  const i = memoire(ctx).get(cle) || duDecor((photosDe(ctx, cle).pop() || {}).decor); return i || '';
}
function fondDe(ctx, s) {
  const voulu = valide(s && s.fond), k = valide(s && s.fondGroupe) || connu(ctx, cleDe(s));
  if (!k || (s.fondForce && voulu)) return { fond: voulu || k || DEFAUT, garde: false };
  return { fond: k, garde: !!voulu && voulu !== k };
}
function retenir(ctx, s, fond) {
  const cle = cleDe(s); if (!cle || !valide(fond)) return;
  const M = memoire(ctx); M.delete(cle); M.set(cle, fond); while (M.size > 40) M.delete(M.keys().next().value);
}
/* Le rendu payé, gardé pour la séance : changer de fond le repose sans rien régénérer. */
const RENDUS = 4, rendus = (ctx) => (ctx.etat.bijouRendus = ctx.etat.bijouRendus || []);
const garderRendu = (ctx, image, r) => { const l = rendus(ctx); l.push({ image: String(image), r }); while (l.length > RENDUS) l.shift(); };
const renduDe = (ctx, image) => { const x = rendus(ctx).filter((y) => y.image === String(image)).pop(); return x ? x.r : null; };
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
module.exports = { FONDS, DEFAUT, decor, garderRendu, renduDe, valide, duDecor, habiller, connu, fondDe, retenir, enFile, lier };
