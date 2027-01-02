'use strict';
/* ══ LES FONDS DES BIJOUX ET ACCESSOIRES (2027-01-02) ══ Sa demande : « 5 ou 6 fonds présélectionnés », « si un produit a plusieurs photos il faut qu'il
   ait un fond identique », puis « je ne veux pas de fond blanc pour les bijoux ».
   · L'IA refait le bijou sur BLANC (jamais livré tel quel), puis images-bijou.js le pose sur un décor fixe (decors-bijoux/) : le fond est le MÊME fichier
     pour toutes les photos. Essai réel : montrer à l'IA une photo déjà faite « pour le fond » lui fait REDESSINER le bijou — ne pas y revenir.
   · (même jour, « plus un style de présentoir, de quoi de vraiment professionnel », « les couleurs doivent obligatoirement mettre en valeur le bijou ») un socle
     de studio en cinq finitions, même angle et même lumière ; noir d'office (le meilleur des trois bijoux mesurés), le vert retiré.
   · COLLIERS ET PARURES : « le bijou doit être en angle dans un beau présentoir de velours », crème (son choix). La chaîne doit tomber autour du cou : là, c'est
     l'IA qui place le bijou, sur NOTRE buste vide envoyé en image 2 — vide, donc rien d'autre à copier. Essai réel fidèle (parure 5601060).
   · BRACELETS ET CHAÎNES DE CHEVILLE : photographiés couchés, ils tenaient debout comme un cerceau sur le socle ⇒ même méthode, sur un coussin de velours crème.
   · fondDe : le fond des autres photos du même produit passe avant celui demandé, sauf fondForce. Noms affichés : fenetres/socle.js (JS_FONDS_BIJOU). */
const SOCLES = ['noir', 'ivoire', 'beige', 'marbre', 'gris'], VELOURS = ['buste', 'coussin'], FONDS = SOCLES.concat(VELOURS);
// les fonds plats de la 9.5.43, remplacés le jour même : leurs photos mènent au socle le plus proche
const ANCIENS = { pierre: 'ivoire', satin: 'ivoire', ardoise: 'noir' };
const decor = (f) => require('./decors-bijoux/' + valide(f) + '.js');
const DEFAUT = 'noir';
const valide = (f) => (FONDS.indexOf(f) >= 0 ? f : '');
const duDecor = (d) => (/^bijou_/.test(String(d || '')) ? valide(String(d).slice(6)) || ANCIENS[String(d).slice(6)] || '' : '');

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
/* Un collier ou une parure : dit par l'IA de vision ou le type (s.collier), sinon par le nom. */
const estCollier = (s) => !!s && (s.collier === true || /\b(colliers?|parures?|pendentifs?|sautoirs?|ras[- ]de[- ]cou|necklaces?)\b/.test(String(s.produitNom || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')));
const BUSTE = `Two images. IMAGE 1 is the real supplier photo of a necklace or jewellery set: the only truth for the jewellery. IMAGE 2 is our empty velvet jeweller's display: keep this exact scene — same bust, velvet colour, three-quarter angle, camera, framing, backdrop and light.
Place the jewellery of IMAGE 1 on the display of IMAGE 2, as one professional jewellery-house product photograph in sharp high resolution.
The necklace is worn by the bust: the chain goes around the neck, disappears behind it on both sides, falls naturally with gravity in a clean V on the velvet, and the pendant or centre piece lies on the chest, following its angle. Show the pendant large, at least one fifth of the frame width, perfectly sharp. If, and only if, IMAGE 1 shows matching earrings, stand them on the small round plinth at a slight angle, entirely visible; otherwise leave the plinth empty.
Faithful copy, not a new design: same outline, same number, path and width of every line, stone, pearl and enamel area, same bail and links, same chain type and thickness, same size ratio between the pieces, same number of pieces. Do not simplify, regularise, mirror, add or remove anything. Same metal colour, neither paler nor whiter; same stone and enamel colours.
The whole outline of every piece must be closed and readable: the metal rim is visible all the way around, including the side in shadow, and never melts into the velvet; a thin soft contact shadow separates each piece from it.
Remove the support card, fabric, box, hand, text, reference number, watermark and any red or coloured marker blob of IMAGE 1, and complete what they hide as the natural continuation of the piece. No other props, no text, no person, no skin. Photorealistic.`;
/* Un bracelet ou une chaîne de cheville, sans collier. */
const estBracelet = (s) => !!s && (s.bracelet === true || /\b(bracelets?|joncs?|gourmettes?|chevilles?|chevilleres?|anklets?|bangles?)\b/.test(String(s.produitNom || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')));
const presentoir = (s) => (estCollier(s) ? 'buste' : estBracelet(s) ? 'coussin' : DEFAUT);
const COUSSIN = `Two images. IMAGE 1 is the real supplier photo of a bracelet or anklet: the only truth for the jewellery. IMAGE 2 is our empty velvet bracelet cushion: keep this exact scene — same cushion, velvet colour, three-quarter angle, camera, framing, backdrop and light.
Place the jewellery of IMAGE 1 on the cushion of IMAGE 2, as one professional jewellery-house product photograph in sharp high resolution.
The bracelet is closed and wrapped around the middle of the cushion, as around a wrist: it follows the rounded velvet with gravity and contact, its front part with the centre piece or charms faces the camera, large and perfectly sharp, and its back part disappears behind the cushion. The clasp and the extender chain are behind, hidden, unless they are the decorative part of the piece. A rigid bangle keeps its rigid oval shape around the cushion. Never show the bracelet standing upright by itself or floating.
Faithful copy, not a new design: same outline, same number of strands, same size, shape and spacing of beads, links, stones and charms, same centre piece, same chain type and thickness, same size ratio between the parts. Do not simplify, regularise, add or remove anything. Same metal colour, neither paler nor whiter; same stone and enamel colours.
The whole outline of every visible part must be closed and readable: the metal never melts into the velvet; a thin soft contact shadow separates it from the cushion.
Remove the support, box, fabric, hand, skin, text, reference number, watermark and any red or coloured marker blob of IMAGE 1. No other props, no text, no person. Photorealistic.`;
/* precedent : l'image 2 est l'essai à corriger, déjà sur le buste. */
const consigneVelours = (scene, nom, correction, precedent) => ((t) => (precedent ? t.replace(/IMAGE 2 is our empty ([^:]+): keep this exact scene/, 'IMAGE 2 is a previous attempt on our $1: correct its jewellery, and keep this exact display') : t))(scene === 'coussin' ? COUSSIN : BUSTE)
  + (correction ? `\nErrors to correct, reported by the owner of the piece (in French): « ${correction} »` : '') + (nom ? '\nThe piece is sold as (French name): ' + nom : '');
function fondDe(ctx, s) {
  const voulu = valide(s && s.fond), k = valide(s && s.fondGroupe) || connu(ctx, cleDe(s));
  if (!k || (s.fondForce && voulu)) return { fond: voulu || k || presentoir(s), garde: false, auto: !voulu && !k };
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
module.exports = { FONDS, SOCLES, DEFAUT, VELOURS, estCollier, estBracelet, consigneVelours, decor, garderRendu, renduDe, valide, duDecor, habiller, connu, fondDe, retenir, enFile, lier };
