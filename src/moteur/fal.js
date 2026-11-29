'use strict';
/* ══ L'APPEL IA D'IMAGE DU MOTEUR (imagetools.js _falAppel) ══
   Tout passe par fal-proxy.php, qui lit la clé au serveur, compare le prix AFFICHÉ (`prix`) au vrai, tient le plafond et
   journalise le GESTE. `rapatrier: false` ne demande que l'adresse du résultat. Un refus LÈVE une erreur qui garde le
   motif du relais (plafond ≠ panne), son budget, et les deux prix quand il a changé. */
async function falAppel(ctx, modele, entree, geste, rapatrier, meta, prix) {
  const r = await ctx.post('fal-proxy.php', Object.assign(
    { modele, entree, geste: geste || '', rapatrier: (rapatrier === false ? false : true) },
    (prix != null && isFinite(Number(prix))) ? { prixAnnonce: Number(prix) } : {},
    meta ? { photo: meta.photo || '', photoCode: meta.code || '', photoNom: meta.nom || '' } : {}));
  const j = r.illisible ? null : r.json;
  if (!r.httpOk || !j || !j.ok) {
    const err = new Error((j && j.error) || ('Fal.ai a répondu ' + r.status));
    if (j && j.motif) { err.motif = j.motif; }
    if (j && j.budget) { err.budget = j.budget; }
    if (j && j.motif === 'prix_change') { err.prixReel = j.prixReel; err.prixAnnonce = j.prixAnnonce; }
    throw err;
  }
  return j;
}

module.exports = { falAppel };
