'use strict';
/* ══ LA PHOTOTHÈQUE DU MOTEUR (réécrite d'après photos.js) — les données ══
   La liste vit au serveur (clé photo_lib) et dans le magasin (elg_photo_lib). « Pas encore chargé » (clé ABSENTE) n'est
   pas « vide » (clé qui vaut []) : l'écran les distingue. */
const PE = require('./produits-ecriture');
const CLE = 'elg_photo_lib';

function lire(mg) {
  const brut = mg.get(CLE);
  if (brut === null || brut === undefined) return { items: [], charge: false };
  try { const l = JSON.parse(brut); return { items: Array.isArray(l) ? l : [], charge: true }; } catch (e) { return { items: [], charge: true }; }
}
// photos.js liste() : la ligne publique d'une photo.
const ligneListe = (x) => ({ id: x.id, code: x.code, nom: x.name || x.code, src: x.transparent || x.result || x.src,
  rattacheA: x.linkedName || '', codeProduit: x.linkedSku || '', poids: x.sizeBytes || 0 });
// photos.js _donneeLocale : une adresse R2 relue en donnée ; un échec rend l'adresse telle quelle.
async function donneeLocale(ctx, v) {
  const s = String(v || '');
  if (!s || s.indexOf('data:') === 0) return s;
  try { return await PE.relireObjet(ctx, s); } catch (e) { return s; }
}
/* photos.js _photosVignettesCoeur : la vignette (ou l'image pleine) de chaque photo demandée, dans l'ordre de la ligne. */
async function vignettes(ctx, saisie) {
  const s = saisie || {};
  const ids = (Array.isArray(s.ids) ? s.ids : []).slice(0, 120).map(String);
  const plein = !!s.plein;
  const cote = Math.max(48, Math.min(2048, parseInt(s.cote, 10) || 220));
  if (!ids.length) return { ok: true, vignettes: {}, cote };
  const { items } = lire(ctx.magasin);
  const out = {};
  for (const id of ids) {
    const it = items.find((x) => x.id === id);
    if (!it) continue;
    const ref = (s.ordre === 'liste') ? (it.transparent || it.result || it.src || '')
      : (it.humain || it.fantome || it.result || it.transparent || it.src || '');
    if (!ref) continue;
    if (/^https?:\/\//i.test(String(ref))) { out[id] = String(ref); continue; }
    let donnee = '';
    try { donnee = await donneeLocale(ctx, ref); } catch (e) { donnee = ''; }
    if (!donnee) continue;
    if (plein) { out[id] = donnee; continue; }
    const petite = await ctx.images.vignette(donnee, cote);
    out[id] = petite || donnee;
  }
  return { ok: true, vignettes: out, cote, plein };
}

module.exports = { CLE, lire, ligneListe, donneeLocale, vignettes };
