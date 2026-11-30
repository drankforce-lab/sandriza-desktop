'use strict';
/* ══ LE DOMAINE RÉSEAUX SOCIAUX (étape 5) — d'après pont.js sociaux* / patron* ══
   ⚠ PUBLIER ENGAGE L'EXTÉRIEUR : le verdict est RÉSEAU PAR RÉSEAU — annoncer « publié » sur un envoi partiel serait un
   mensonge. RIEN N'EST RÉÉCRIT : sociaux-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/sociaux.js) depuis
   social.js — la file, l'historique, la planification, les liens suivis, les statistiques, le recyclage, les meilleurs
   moments, la configuration des réseaux (aucun jeton ne repart vers la fenêtre), les patrons de publication.
   ⚠ Les appels aux réseaux (graph.facebook.com, api.pinterest.com) partent tels quels, comme de la page ; les autres
   (s.php, fal-proxy.php…) par le serveur du site.
   La mise en scène (FLUX Kontext, ≈ 0,04 $ US l'image, prix annoncé au relais) et la vidéo d'un produit sont, comme au
   pont, du code du pont lui-même : la vidéo réutilise le domaine Produit du moteur. */
const { non } = require('../outils');
const E = require('../site-env');
const D = require('../donnees');
const PE = require('../produits-ecriture');
const PRODUIT = require('./produit');

const inst = (ctx) => E.instance(ctx, 'sociaux', ['sociaux', 'sociaux:edit'], (env) => require('../sociaux-coeur')(env), (env) => {
  const C = env.C;
  const lieu = () => C().etat.__lieuPage || {};
  const location = { get hostname() { return lieu().hostname || ''; }, get origin() { return lieu().origin || ''; }, get protocol() { return lieu().protocol || 'https:'; }, get hash() { return ''; } };
  // fetch de la page : une adresse absolue part telle quelle (les réseaux) ; une adresse du site, par son serveur
  const fetch = async (url, init) => {
    const u = String(url);
    if (/^https?:\/\//i.test(u)) {
      const r = await global.fetch(u, init);
      const texte = await r.text();
      return { ok: r.ok, status: r.status, text: async () => texte, json: async () => JSON.parse(texte) };
    }
    const r = await C().brut(u, Object.assign({}, init || {}));
    return { ok: r.ok, status: r.status, text: async () => r.texte, json: async () => JSON.parse(r.texte) };
  };
  return { fetch, location, window: { location },
    turso: Object.assign(env.turso, { uploadObjectIfDataUrl: (v, dossier) => PE.deposerSiDonnee(C(), v, dossier) }) };
});
async function S(ctx) {
  try { ctx.etat.__lieuPage = (ctx.effets && ctx.effets.pageLieu ? await ctx.effets.pageLieu() : null) || {}; } catch (e) { ctx.etat.__lieuPage = {}; }
  return (await E.preparer(ctx, inst(ctx))).Social;
}
const garde = async (ctx) => (!(await ctx.session()) ? non('session') : (!(await ctx.droit('sociaux')) ? non('droit') : null));
// Les formes de porte du pont : `nul` (r || échec), `socOp` (r || échec ; module requis), `socCoeur` (r || { ok: true } ; exception → détail)
const nul = (nom, prep) => async (ctx, ...a) => { const g = await garde(ctx); if (g) return g; let r = null; try { r = await (await S(ctx))[nom](...(prep ? prep(...a) : a)); } catch (e) { r = null; } return r || non('echec'); };
const socCoeur = (nom, prep) => async (ctx, ...a) => {
  const g = await garde(ctx); if (g) return g;
  try { return (await (await S(ctx))[nom](...(prep ? prep(...a) : a))) || { ok: true }; }
  catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
};

// pont.js : la mise en scène d'une photo de produit (FLUX Kontext) — consigne et formats tels quels
const SCENE_PRIX = 0.04;
const SCENE_BASE = 'Keep the garment EXACTLY as in the photo: same colours, print, fabric, texture, cut, length and details.'
  + ' Change ONLY the background and the lighting. Professional fashion e-commerce photography, natural soft light, sharp focus on the garment.'
  + ' No text, no logo, no watermark, no extra garments, no extra accessories. ';
const SCENES = {
  studio: 'Place the garment in a minimal studio with a warm ivory seamless backdrop and soft diffused light.',
  automne: 'Place the garment outdoors in a Quebec autumn setting: golden and red maple leaves, soft warm late-afternoon light.',
  hiver: 'Place the garment in a cosy winter setting: soft snow outside a window, warm interior light, Scandinavian decor.',
  printemps: 'Place the garment in a fresh spring setting: blossoming trees, pale green garden, gentle morning light.',
  ete: 'Place the garment in a bright summer setting: sunny terrace, light stone, clear sky, crisp daylight.',
  fetes: 'Place the garment in an elegant holiday setting: warm golden bokeh lights, subtle festive decor, evening glow.',
  urbain: 'Place the garment in a chic city street in Old Montreal: stone buildings, cobblestones, soft overcast light.',
};
const SCENE_FORMAT = { pinterest: '2:3', instagram: '3:4', facebook: '16:9', tiktok: '9:16' };

module.exports = {
  'sociaux:liste': async (ctx) => { const g = await garde(ctx); if (g) return g; let d = null; try { d = (await S(ctx))._sociauxDonnees(); } catch (e) { d = null; } return d ? Object.assign({ ok: true }, d) : non('echec'); },
  'sociaux:publier': nul('_sociauxPublierCoeur'),
  'sociaux:publierTout': nul('_sociauxPublierToutCoeur', () => []),
  'sociaux:ignorer': nul('_sociauxIgnorerCoeur'),
  'sociaux:viderHistorique': nul('_sociauxViderHistoriqueCoeur', () => []),
  'sociaux:planifier': nul('_sociauxPlanifierCoeur', (pub) => [pub || {}]),
  'sociaux:replanifier': nul('_sociauxReplanifierCoeur'),
  'sociaux:retenir': nul('_sociauxRetenirCoeur'),
  'sociaux:liens': nul('_liensSuivisCoeur', (d) => [d || []]),
  'sociaux:stats': nul('_sociauxStatsCoeur', () => []),
  'sociaux:recyclage': nul('_sociauxRecyclageCoeur', () => []),
  'sociaux:moments': async (ctx) => { const g = await garde(ctx); if (g) return g; try { return Object.assign({ ok: true }, (await S(ctx))._meilleursMoments()); } catch (e) { return non('echec'); } },
  'sociaux:config:donnees': socCoeur('_sociauxConfigDonnees', () => []),
  'sociaux:config:ecrire': socCoeur('_sociauxConfigEcrireCoeur'),
  'sociaux:config:tester': socCoeur('_sociauxTesterCoeur'),
  'patrons:liste': socCoeur('_patronsDonnees', () => []),
  'patrons:ecrire': socCoeur('_patronEcrireCoeur'),
  'patrons:basculer': socCoeur('_patronBasculerCoeur'),
  'patrons:supprimer': socCoeur('_patronSupprimerCoeur'),
  'patrons:apercu': socCoeur('_patronApercuCoeur'),
  // La mise en scène : le vêtement doit rester IDENTIQUE ; rien n'est attaché au produit.
  'sociaux:miseEnScene': async (ctx, produitId, ambiance, reseau) => {
    const g = await garde(ctx); if (g) return g;
    const p = (D.produits(ctx.magasin) || []).find((x) => x && String(x.id) === String(produitId || ''));
    if (!p) return non('produit');
    const img = String(p.image || '');
    if (!/^https:\/\//i.test(img) && !/^data:image\//i.test(img)) return non('photo_absente');
    const sc = SCENES[String(ambiance || 'studio')] || SCENES.studio;
    let j = null;
    try {
      const r = await ctx.post('fal-proxy.php', { modele: 'fal-ai/flux-pro/kontext', geste: 'pub_scene', produit: String(p.id), rapatrier: true, prixAnnonce: SCENE_PRIX,
        entree: { image_url: img, prompt: SCENE_BASE + sc, guidance_scale: 3.5, num_images: 1, output_format: 'jpeg', safety_tolerance: '2', aspect_ratio: SCENE_FORMAT[String(reseau || '')] || '3:4' } });
      j = r.illisible ? null : r.json;
    } catch (e) { return non('injoignable'); }
    if (j && j.motif === 'prix_change') return { ok: false, motif: 'prix_change', prixReel: j.prixReel, prixAnnonce: j.prixAnnonce };
    if (!j || !j.ok) return { ok: false, motif: (j && j.motif) || 'fal', detail: String((j && j.error) || '').slice(0, 200) };
    let image = j.image || '';
    if (!image && j.url) { try { image = await PE.relireObjet(ctx, j.url); } catch (e) { image = ''; } }
    if (!image) return non('fal');
    return { ok: true, image, cout: SCENE_PRIX };
  },
  // La vidéo d'un produit : le domaine Produit du moteur (le suivi reste celui de la page — elg_videos_ia)
  'sociaux:videoLancer': async (ctx, produitId, image, prix, forcer) => {
    if (!(await ctx.droit('sociaux'))) return non('droit');
    const p = (D.produits(ctx.magasin) || []).find((x) => x && String(x.id) === String(produitId || ''));
    if (!p) return non('produit');
    return PRODUIT['produit:videoLancer'](ctx, String(p.id), String(image || p.image || ''), prix, forcer);
  },
  'sociaux:videoEtat': async (ctx, produitId) => {
    if (!(await ctx.droit('sociaux'))) return non('droit');
    return PRODUIT['produit:videoEtat'](ctx, String(produitId || ''));
  },
  // La vidéo prête, en données : la fenêtre l'enregistre dans le dossier des exports.
  'sociaux:videoDonnees': async (ctx, url) => {
    const g = await garde(ctx); if (g) return g;
    const u = String(url || '');
    if (!/^https:\/\//i.test(u)) return non('adresse');
    try { const d = await PE.relireObjet(ctx, u); return d ? { ok: true, donnees: d } : non('video_absente'); } catch (e) { return non('video_absente'); }
  },
};
