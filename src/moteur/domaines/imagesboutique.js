'use strict';
/* ══ LE DOMAINE IMAGES DE LA BOUTIQUE (étape 3) — RÉÉCRIT d'après pont.js images* (sa décision : réécriture complète) ══
   Le manifeste `images_cfg` (chemin d'origine → adresse R2), réglage PUBLIABLE : depuis l'application, il s'écrit dans
   la boutique préparée, et « Publication » l'envoie en ligne. Remplacer, rétablir, revenir à la collection précédente,
   l'aperçu d'une nouvelle image (Flux Pro Ultra), les bannières par saison, et l'état de la collection générée.
   Le TRAVAIL de la collection (lancer, refaire, pause, animer) tourne ici, une minuterie par application, comme celui de la
   page (_colTour). ⚠ MIGRER N'EST PAS BASCULER : à la bascule, la page devra s'effacer (sa minuterie, sa reprise au
   chargement) — la reprise du moteur est colReprendre, à appeler au démarrage de l'application. */
const { non } = require('../outils');
const D = require('../donnees');
const ECR = require('../ecritures');

const msg = (e) => String((e && e.message) || e).slice(0, 200);
const peutEcrire = (ctx) => ctx.droit('config-appearance:edit');

// ── le manifeste ──
const imgCfg = (ctx) => { try { const m = JSON.parse(ctx.magasin.get('elg_images_cfg') || 'null'); return (m && typeof m === 'object') ? m : {}; } catch (e) { return {}; } };
const imgChemin = (c) => (typeof c === 'string' && /^assets\/(img|video)\/[A-Za-z0-9/_.-]+\.(webp|jpg|png|mp4)$/.test(c) && c.indexOf('..') < 0) ? c : '';
// Le nuage d'abord (son refus LÈVE), puis la clé du poste (synchronisée comme celle du site).
async function imgEcrire(ctx, m) {
  const s = JSON.stringify(m);
  await ECR.fiable(ctx, 'set_config', { key: 'images_cfg', value: s }, 'configuration : images_cfg');
  try { ECR.ecrireCle(ctx, 'elg_images_cfg', s); } catch (e) {}
}
// data.js uploadObjectBrut : SANS compression (le dossier boutique garde la qualité des bannières).
async function deposerBrut(ctx, dataUrl, dossier) {
  const m = /^data:([^;]+);base64,(.*)$/.exec(dataUrl || '');
  if (!m) throw new Error('Format de fichier invalide (data URL attendu).');
  const contentType = m[1];
  const ext = (contentType.split('/')[1] || 'bin').replace('jpeg', 'jpg').split('+')[0];
  const r = await ctx.post('r2-upload.php', { session: (await ctx.jeton()) || null, folder: dossier || 'divers', ext, contentType, data: m[2] });
  const j = r.json;
  if (!j || !j.ok) throw new Error((j && j.error) || 'Téléversement R2 échoué.');
  return j.url;
}
// pont.js _colFal : le relais fal-proxy.php ; illisible : { ok:false, error:'HTTP n' }.
async function colFal(ctx, corps) {
  try {
    const r = await ctx.post('fal-proxy.php', corps);
    return (r.illisible ? null : r.json) || { ok: false, error: 'HTTP ' + r.status };
  } catch (e) { return { ok: false, motif: 'injoignable', error: String((e && e.message) || e) }; }
}
// pont.js _colWebp : WebP 2400 px au plus (qualité 0,88) ; un échec rend l'image telle quelle.
const webp = async (ctx, d) => { try { const r = await ctx.images.colWebp(d); return (typeof r === 'string' && r) ? r : d; } catch (e) { return d; } };

// ── la collection générée (l'état seulement ; le travail de fond reste dans la page) ──
const COL_LS = 'elg_img_collection';
const COL_PRIX_IMG = 0.06, COL_PRIX_VID = 0.42;
const colLire = (ctx) => { try { const v = JSON.parse(ctx.magasin.get(COL_LS) || 'null'); return (v && typeof v === 'object' && Array.isArray(v.taches)) ? v : null; } catch (e) { return null; } };
const colEcrire = (ctx, v) => { try { if (v) ECR.ecrireCle(ctx, COL_LS, JSON.stringify(v)); else ctx.magasin.del(COL_LS); } catch (e) {} };
const colMaj = (ctx, fn) => { const v = colLire(ctx); if (!v) return null; fn(v); colEcrire(ctx, v); return v; };
const colDroit = async (ctx) => (!(await ctx.session()) ? non('session') : (!(await peutEcrire(ctx)) ? non('droit') : null));
const colVue = (v) => {
  if (!v) return { ok: true, etat: 'aucune', prixImage: COL_PRIX_IMG, prixVideo: COL_PRIX_VID };
  return { ok: true, etat: v.etat, phase: v.phase || '', annee: v.annee, depense: v.depense || 0, erreur: v.erreur || '', ecrite: v.ecrite || '',
    prixImage: COL_PRIX_IMG, prixVideo: COL_PRIX_VID,
    taches: v.taches.map((t) => ({ id: t.id, titre: t.titre, groupe: t.groupe, saison: t.saison, plan: t.plan, format: t.format, etat: t.etat, url: t.url,
      erreur: t.erreur, depuis: t.depuis || '', reprise: !!t.reprise,
      video: t.video ? { etat: t.video.etat, url: t.video.url || '', erreur: t.video.erreur || '' } : null })) };
};

// ── les bannières par saison (data.js SZ_BAN_CLES, szSaisonCle, szBanChemin, szBan ; index.html __szSaisons) ──
const SZ_BAN_CLES = ['robes', 'hauts', 'pantalons', 'jupes', 'manteaux', 'chaussures', 'accessoires', 'tout', 'nouveautes', 'soldes', 'promo'];
const SZ_SAISONS = ['printemps', 'ete', 'automne', 'hiver'];
const SAISONS_DATES = { printemps: { du: 320, au: 620 }, ete: { du: 621, au: 921 }, automne: { du: 922, au: 1220 }, hiver: { du: 1221, au: 319 } };
// La saison des bannières, UNE SEMAINE D'AVANCE (heure du poste).
const saisonCle = (ctx) => {
  const d = new Date(ctx.maintenant() + 7 * 864e5), x = (d.getMonth() + 1) * 100 + d.getDate();
  for (const k in SAISONS_DATES) { const s = SAISONS_DATES[k]; if (s.du <= s.au ? (x >= s.du && x <= s.au) : (x >= s.du || x <= s.au)) return k; }
  return 'hiver';
};
const banChemin = (cle, saison) => 'assets/img/pages/ban-' + cle + '-' + saison + '.webp';
const szImg = (ctx, chemin) => { const m = imgCfg(ctx); const u = m && m.images && m.images[chemin]; return (typeof u === 'string' && /^https:\/\/[^\s"'<>]+$/.test(u)) ? u : chemin; };
function szBan(ctx, cle, saison) {
  const s = saison || saisonCle(ctx), k = String(cle || 'tout').replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'tout';
  const chemin = banChemin(k, s), u = szImg(ctx, chemin);
  if (u !== chemin) return u;
  if (SZ_BAN_CLES.indexOf(k) >= 0) return s === 'hiver' ? szImg(ctx, 'assets/img/pages/ban-' + k + '.webp') : chemin;
  return k === 'tout' ? chemin : szBan(ctx, 'tout', s);
}
const BAN_PRIX = 0.06;
const BAN_GRADE = {
  printemps: 'soft spring color grade in blush, cream, sage green and warm white tones, fresh morning light',
  ete: 'warm summer color grade in sand, cream, golden and soft turquoise tones, golden-hour sunlight',
  automne: 'warm autumn color grade in rust, amber, camel and deep brown tones, soft late-afternoon light',
  hiver: 'refined winter color grade in snow white, cream, deep burgundy and night blue tones, soft blue-hour light' };
const BAN_LIEU = { printemps: 'a street or garden with blooming trees and spring flowers', ete: 'a sunny seaside promenade or a bright summer street',
  automne: 'a park or old street with golden and red autumn leaves', hiver: 'a snowy old-town street at dusk with warm window lights' };
const BAN_SUJET = {
  robes: 'an elegant woman wearing a beautiful dress, the dress clearly visible; waist-up framing',
  hauts: 'an elegant woman wearing a refined blouse or knit top, the top clearly visible; waist-up framing',
  pantalons: 'a confident woman walking, wearing tailored trousers clearly visible; framed from head to knees',
  jupes: 'wide full-length shot from a distance of a graceful woman wearing a midi skirt, small in the frame, face and whole skirt visible',
  manteaux: 'an elegant woman wearing a long tailored coat, the coat clearly visible; waist-up framing',
  chaussures: 'low close-up at street level with no face visible: a woman\'s feet in elegant seasonal shoes, sharp and detailed',
  accessoires: 'a stylish woman in three-quarter profile wearing a silk scarf, gold jewelry and holding a structured leather handbag; waist-up framing',
  tout: 'two stylish women friends walking and laughing together in layered seasonal outfits, both fully inside the frame; framed from head to knees',
  nouveautes: 'a smiling woman by a bright window lifting a new garment out of a cream gift box with tissue paper, no logo; waist-up framing',
  soldes: 'a stylish woman walking with a confident stride carrying several paper shopping bags without logos; framed from head to knees',
  promo: 'a delighted woman inside an elegant boutique holding up a silk blouse on a hanger; waist-up framing' };
const BAN_STYLE = 'Wide cinematic 21:9 composition: the subject is placed on the RIGHT side of the frame, entirely between 58 and 82 percent '
  + 'of the image width, the full head with generous headroom above it, nothing of the face or hair cut by the frame edges; the LEFT 50 percent '
  + 'of the image is calm, softly out-of-focus background with no person, gently falling into shadow toward the left edge. Luxury fashion '
  + 'e-commerce campaign photograph, full-frame camera, 85mm lens, %G, crisp fabric texture, impeccable tailoring, photorealistic, natural skin '
  + 'texture, elegant and understated. No text, no lettering, no signage, no brand names, no logos, no watermark, no black bars.';
const banCle = (c) => String(c || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40);
// Les clés de bannière : celles livrées, puis chaque catégorie d'inventaire (avant « tout »), avec leurs noms.
function banCles(ctx) {
  const l = SZ_BAN_CLES.slice(), noms = {};
  try { (D.categoriesInventaire(ctx.magasin) || []).forEach((c) => { const k = banCle(c && c.catKey); if (k && l.indexOf(k) < 0) l.splice(l.indexOf('tout') >= 0 ? l.indexOf('tout') : l.length, 0, k); if (k) noms[k] = { fr: String(c.name || k), en: String(c.nameEN || c.name || k) }; }); } catch (e) {}
  return { l, noms };
}
const banniereConsigne = (cle, saison, nom) => {
  const k = banCle(cle), s = BAN_GRADE[saison] ? saison : 'hiver';
  const sujet = BAN_SUJET[k] || ('an elegant woman wearing a piece from the "' + String(nom || k).replace(/["<>]/g, '').slice(0, 60)
    + '" category of a women\'s fashion boutique, that piece clearly visible as the hero of the image; framed from head to knees');
  return 'In ' + BAN_LIEU[s] + ', ' + sujet + '. ' + BAN_STYLE.replace('%G', BAN_GRADE[s]);
};

// ── le TRAVAIL de la collection (pont.js _colTour, _colArmer, _colReprises, _colTache) : une minuterie par application ──
const COL_VID_NEG = 'blur, distort, low quality, text, watermark, logo, deformed hands, extra limbs, morphing face, different outfit';
const COL = { minuterie: null, enCours: false, ctx: null, suite: null };
// pont.js _colDerive : une bannière de saison reprise d'un plan (21:9, le HAUT gardé, retournée si besoin) — 0 $.
const deriver = async (ctx, d, miroir) => { try { const r = await ctx.images.colDerive(d, !!miroir); return (typeof r === 'string') ? r : ''; } catch (e) { return ''; } };
async function colReprises(ctx, source, dataUrl) {
  const v = colLire(ctx); if (!v) return;
  for (const r of v.taches.filter((x) => x.depuis === source && x.etat !== 'faite')) {
    let url = '';
    try { const d = await deriver(ctx, dataUrl, r.miroir); if (d) url = await deposerBrut(ctx, d, 'boutique'); } catch (e) { url = ''; }
    colMaj(ctx, (x) => { const y = x.taches.find((z) => z.id === r.id); if (!y) return;
      if (url) { y.etat = 'faite'; y.url = url; y.erreur = ''; y.reprise = true; y.fini = ctx.maintenant(); }
      else { y.depuis = ''; y.etat = 'attente'; y.erreur = 'reprise impossible : générée'; } });
  }
}
function colTache(t) {
  const chemins = (Array.isArray(t && t.chemins) ? t.chemins : []).map(imgChemin).filter(Boolean).slice(0, 6);
  const id = String((t && t.id) || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 60);
  const saison = SZ_SAISONS.indexOf(String(t && t.saison)) >= 0 ? String(t.saison) : '';
  if (!id || (!chemins.length && !saison)) return null;
  const format = ['16:9', '3:4', '4:3', '1:1', '21:9'].indexOf(String(t.format)) >= 0 ? String(t.format) : '16:9';
  const depuis = String((t && t.depuis) || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 60);
  return { id, titre: String(t.titre || '').slice(0, 80), groupe: String(t.groupe || '').slice(0, 20), chemins, saison,
    depuis: (depuis && !saison) ? depuis : '', miroir: !!(t && t.miroir),
    plan: Math.max(1, Math.min(6, parseInt(t.plan, 10) || 1)), cx: Math.max(0, Math.min(1, Number(t.cx) || 0.5)), format,
    consigne: String(t.consigne || '').replace(/\s+/g, ' ').trim().slice(0, 2500),
    consigneVideo: String(t.consigneVideo || '').replace(/\s+/g, ' ').trim().slice(0, 1400),
    etat: 'attente', url: '', erreur: '', essais: 0, video: saison ? { etat: 'attente', url: '', erreur: '' } : null };
}
function colArmer(ctx) {
  COL.ctx = ctx;
  if (!COL.minuterie) { COL.minuterie = setInterval(() => { colTourFrais().catch(() => {}); }, 6000); if (COL.minuterie.unref) COL.minuterie.unref(); }
  colTour(ctx).catch(() => {});
}
function colDesarmer() { if (COL.minuterie) { clearInterval(COL.minuterie); COL.minuterie = null; } }
const colPause = (ctx, raison) => colMaj(ctx, (v) => { v.etat = 'pause'; v.pauseDe = v.pauseDe || v.phase; v.erreur = String(raison || '').slice(0, 300); });
// Les tours de la minuterie reprennent un contexte FRAIS (le stockage a pu changer) ; le premier, lui, part tout de suite.
async function colTourFrais() {
  let ctx = COL.ctx; if (!ctx) return;
  try { if (ctx.renouveler) { const c2 = await ctx.renouveler(); if (c2) { ctx = c2; COL.ctx = c2; } } } catch (e) {}
  return colTour(ctx);
}
async function colTour(ctx) {
  if (COL.enCours) return;
  COL.enCours = true;
  try {
    const v = colLire(ctx);
    if (!v || (v.etat !== 'images' && v.etat !== 'videos')) { colDesarmer(); return; }
    if (v.etat === 'images') {
      v.taches.filter((x) => x.depuis && x.etat === 'attente').forEach((x) => {
        const src = v.taches.find((z) => z.id === x.depuis);
        if (!src || src.etat === 'echec') colMaj(ctx, (w) => { const y = w.taches.find((z) => z.id === x.id); if (y) { y.depuis = ''; } });
      });
      const v2 = colLire(ctx) || v;
      const t = v2.taches.find((x) => x.etat === 'attente' && !x.depuis);
      if (!t) { colMaj(ctx, (x) => { x.etat = 'revue'; x.phase = 'revue'; }); colDesarmer(); return; }
      colMaj(ctx, (x) => { const y = x.taches.find((z) => z.id === t.id); if (y) { y.etat = 'en_cours'; y.depuis = ctx.maintenant(); } });
      const j = await colFal(ctx, { modele: 'fal-ai/flux-pro/v1.1-ultra', geste: 'images-boutique:collection', rapatrier: true, prixAnnonce: COL_PRIX_IMG,
        entree: { prompt: t.consigne, aspect_ratio: t.format, num_images: 1, output_format: 'jpeg', safety_tolerance: '2' } });
      const img = j && j.ok ? (j.dataUrl || j.image || (j.images && j.images[0]) || '') : '';
      if (!img) {
        if (j && (j.motif === 'plafond' || j.motif === 'prix_change' || j.motif === 'injoignable')) {
          colMaj(ctx, (x) => { const y = x.taches.find((z) => z.id === t.id); if (y) y.etat = 'attente'; });
          colPause(ctx, j.error || j.motif); colDesarmer(); return;
        }
        colMaj(ctx, (x) => { const y = x.taches.find((z) => z.id === t.id); if (!y) return; y.essais = (y.essais || 0) + 1;
          y.etat = y.essais >= 2 ? 'echec' : 'attente'; y.erreur = String((j && (j.error || j.motif)) || 'échec').slice(0, 200); });
        return;
      }
      let url = '';
      try { url = await deposerBrut(ctx, await webp(ctx, img), 'boutique'); } catch (e) { url = ''; }
      if (url) { try { await colReprises(ctx, t.id, img); } catch (e) {} }
      colMaj(ctx, (x) => {
        x.depense = Math.round(((x.depense || 0) + COL_PRIX_IMG) * 100) / 100;
        const y = x.taches.find((z) => z.id === t.id); if (!y) return;
        if (url) { y.etat = 'faite'; y.url = url; y.erreur = ''; y.fini = ctx.maintenant(); if (y.video) y.video = { etat: 'attente', url: '', erreur: '' }; }
        else { y.essais = (y.essais || 0) + 1; y.etat = y.essais >= 2 ? 'echec' : 'attente'; y.erreur = 'dépôt sur le stockage impossible'; }
      });
      return;
    }
    // LES VIDÉOS : chaque plan de saison retenu est soumis (payé à la soumission), puis sondé, puis rapatrié sur R2.
    let restent = 0;
    for (const t of v.taches) {
      if (!t.video || t.etat !== 'faite' || !t.url) continue;
      const vd = t.video;
      if (vd.etat === 'prete' || vd.etat === 'echec') continue;
      restent++;
      if (vd.etat === 'attente') {
        colMaj(ctx, (x) => { const y = x.taches.find((z) => z.id === t.id); if (y) y.video = { etat: 'soumise', depuis: ctx.maintenant(), url: '', erreur: '' }; });
        const j = await colFal(ctx, { modele: 'fal-ai/kling-video/v3/standard/image-to-video', geste: 'images-boutique:video', prixAnnonce: COL_PRIX_VID,
          entree: { start_image_url: t.url, prompt: t.consigneVideo || 'Slow cinematic camera push-in, gentle natural motion, no text.', negative_prompt: COL_VID_NEG } });
        if (j.ok && j.etat_url && j.resultat_url) {
          colMaj(ctx, (x) => { x.depense = Math.round(((x.depense || 0) + COL_PRIX_VID) * 100) / 100;
            const y = x.taches.find((z) => z.id === t.id); if (y) y.video = { etat: 'en_cours', etatUrl: j.etat_url, resultatUrl: j.resultat_url, depuis: ctx.maintenant(), url: '', erreur: '' }; });
        } else if (j.motif === 'plafond' || j.motif === 'prix_change' || j.motif === 'injoignable') {
          colMaj(ctx, (x) => { const y = x.taches.find((z) => z.id === t.id); if (y) y.video = { etat: 'attente', url: '', erreur: '' }; });
          colPause(ctx, j.error || j.motif); colDesarmer(); return;
        } else {
          colMaj(ctx, (x) => { const y = x.taches.find((z) => z.id === t.id); if (y) y.video = { etat: 'echec', url: '', erreur: String(j.error || j.motif || 'échec').slice(0, 200) }; });
        }
        continue;
      }
      if (vd.etat === 'soumise') { if (ctx.maintenant() - (vd.depuis || 0) > 3 * 60000) colMaj(ctx, (x) => { const y = x.taches.find((z) => z.id === t.id); if (y) y.video = { etat: 'attente', url: '', erreur: '' }; }); continue; }
      if (vd.etat !== 'en_cours') continue;
      const e = await colFal(ctx, { modele: 'fal-ai/kling-video/v3/standard/image-to-video', file: 'etat', url: vd.etatUrl });
      if (!e.ok) continue;
      const st = String(e.etat || '').toUpperCase();
      if (st === 'FAILED' || st === 'ERROR') { colMaj(ctx, (x) => { const y = x.taches.find((z) => z.id === t.id); if (y) y.video = { etat: 'echec', url: '', erreur: 'fal.ai a échoué (rien n’est facturé)' }; }); continue; }
      if (st !== 'COMPLETED') { if (ctx.maintenant() - (vd.depuis || 0) > 40 * 60000) colMaj(ctx, (x) => { const y = x.taches.find((z) => z.id === t.id); if (y && y.video) { y.video.etat = 'echec'; y.video.erreur = 'délai dépassé chez fal.ai'; } }); continue; }
      const r = await colFal(ctx, { modele: 'fal-ai/kling-video/v3/standard/image-to-video', file: 'video', url: vd.resultatUrl });
      if (r.ok && r.url) colMaj(ctx, (x) => { const y = x.taches.find((z) => z.id === t.id); if (y && y.video) { y.video.etat = 'prete'; y.video.url = r.url; } });
      else if (r.motif !== 'video_absente') colMaj(ctx, (x) => { const y = x.taches.find((z) => z.id === t.id); if (!y || !y.video) return; y.video.essaisRap = (y.video.essaisRap || 0) + 1;
        if (y.video.essaisRap >= 10) { y.video.etat = 'echec'; y.video.erreur = String(r.error || r.motif || 'échec').slice(0, 200); } });
    }
    if (!restent) { colMaj(ctx, (x) => { x.etat = 'prete'; x.phase = 'prete'; }); colDesarmer(); }
  } finally {
    COL.enCours = false;
    // les images s'enchaînent sans attendre le tic suivant (une image prend 10 à 20 s)
    const w = colLire(ctx); if (w && w.etat === 'images') { if (COL.suite) clearTimeout(COL.suite); COL.suite = setTimeout(() => { COL.suite = null; colTour(ctx).catch(() => {}); }, 300); }
  }
}
/* Application rouverte pendant un travail : il reprend (une image interrompue en plein vol est refaite) — pont.js le fait
   au chargement de la page ; le moteur, à la première opération du domaine. */
function colReprendre(ctx) {
  if (ctx.etat.colRepris) return;
  ctx.etat.colRepris = true;
  const v0 = colLire(ctx);
  if (v0 && (v0.etat === 'images' || v0.etat === 'videos')) {
    colMaj(ctx, (x) => { x.taches.forEach((t) => { if (t.etat === 'en_cours') t.etat = 'attente'; }); });
    setTimeout(() => colArmer(ctx), 7000);
  }
}

/* (2026-12-01) exposé au démarrage du mode natif (main.js moteurDemarrageNatif) : sans page, personne d'autre ne le reprend. */
const _colReprendre = colReprendre;
module.exports = {
  'imagesboutique:donnees': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    const m = imgCfg(ctx);
    return { ok: true, collection: String(m.collection || '2026'), images: (m.images && typeof m.images === 'object') ? m.images : {},
      saisons: (m.saisons && typeof m.saisons === 'object') ? m.saisons : {},
      precedente: (m.precedente && typeof m.precedente === 'object') ? String(m.precedente.collection || '2026') : '',
      site: ctx.origine() || 'https://www.sandriza.com', peutModifier: !!(await peutEcrire(ctx)) };
  },
  // Une image remplacée : déposée telle quelle (boutique/), et l'adresse posée sur son chemin et ses autres tailles (6 au plus).
  'imagesboutique:remplacer': async (ctx, chemin, dataUrl, autres) => {
    if (!(await ctx.session())) return non('session');
    if (!(await peutEcrire(ctx))) return non('droit');
    const c = imgChemin(chemin); if (!c) return non('parametre');
    const tous = [c].concat((Array.isArray(autres) ? autres : []).map(imgChemin).filter(Boolean)).slice(0, 6);
    if (!/^data:image\/(webp|jpeg|png);base64,/.test(String(dataUrl || ''))) return non('format');
    try {
      const url = await deposerBrut(ctx, String(dataUrl), 'boutique');
      const m = imgCfg(ctx); m.images = (m.images && typeof m.images === 'object') ? m.images : {};
      if (!m.collection) m.collection = '2026';
      tous.forEach((x) => { m.images[x] = url; }); m.maj = new Date(ctx.maintenant()).toISOString();
      await imgEcrire(ctx, m);
      return { ok: true, url };
    } catch (e) { return { ok: false, motif: 'echec', detail: msg(e) }; }
  },
  // Rétablir l'image d'origine : le manifeste n'est réécrit que s'il change.
  'imagesboutique:retablir': async (ctx, chemin, autres) => {
    if (!(await ctx.session())) return non('session');
    if (!(await peutEcrire(ctx))) return non('droit');
    const c = imgChemin(chemin); if (!c) return non('parametre');
    const tous = [c].concat((Array.isArray(autres) ? autres : []).map(imgChemin).filter(Boolean)).slice(0, 6);
    try {
      const m = imgCfg(ctx);
      let fait = false;
      tous.forEach((x) => { if (m.images && m.images[x]) { delete m.images[x]; fait = true; } });
      if (fait) { m.maj = new Date(ctx.maintenant()).toISOString(); await imgEcrire(ctx, m); }
      return { ok: true };
    } catch (e) { return { ok: false, motif: 'echec', detail: msg(e) }; }
  },
  // L'APERÇU : UNE image Flux Pro Ultra par le relais (modèle, format et prix imposés ici ; la fenêtre ne donne que la consigne).
  'imagesboutique:apercu': async (ctx, consigne, format) => {
    if (!(await ctx.session())) return non('session');
    if (!(await peutEcrire(ctx))) return non('droit');
    const prompt = String(consigne || '').replace(/\s+/g, ' ').trim().slice(0, 2500);
    if (prompt.length < 20) return non('parametre');
    const ar = ['16:9', '3:4', '4:3', '1:1', '9:16'].indexOf(String(format)) >= 0 ? String(format) : '16:9';
    try {
      const r = await ctx.post('fal-proxy.php', { modele: 'fal-ai/flux-pro/v1.1-ultra', geste: 'images-boutique:apercu', rapatrier: true, prixAnnonce: 0.06,
        entree: { prompt, aspect_ratio: ar, num_images: 1, output_format: 'jpeg', safety_tolerance: '2' } });
      const j = r.illisible ? null : r.json;
      if (!j || !j.ok) return { ok: false, motif: (j && j.motif) || 'echec', detail: String((j && (j.error || j.message)) || r.status).slice(0, 200) };
      const img = j.dataUrl || j.image || (j.images && j.images[0]) || '';
      if (!img) return { ok: false, motif: 'echec', detail: 'aucune image' };
      return { ok: true, image: img, cout: j.cout || 0.06 };
    } catch (e) { return { ok: false, motif: 'echec', detail: msg(e) }; }
  },
  'imagesboutique:collection': async (ctx) => { const g = await colDroit(ctx); if (g) return g; return colVue(colLire(ctx)); },
  /* LANCER : l'année, la liste (140 au plus), et les images GARDÉES de l'aperçu (déposées tout de suite, jamais gardées en
     base64) ; le prix annoncé vérifié (les reprises ne coûtent rien) ; puis le travail part. */
  'imagesboutique:lancer': async (ctx, annee, taches, gardees, prixAnnonce) => {
    const g = await colDroit(ctx); if (g) return g;
    const v0 = colLire(ctx);
    if (v0 && (v0.etat === 'images' || v0.etat === 'videos')) return non('deja_en_cours');
    const a = /^20[2-9][0-9]$/.test(String(annee)) ? String(annee) : '';
    const l = (Array.isArray(taches) ? taches : []).slice(0, 140).map(colTache).filter(Boolean);
    l.forEach((t) => { if (t.depuis && !l.some((z) => z.id === t.depuis && z.saison)) t.depuis = ''; });
    if (!a || !l.length || l.some((t) => t.consigne.length < 20)) return non('parametre');
    const aFaire = l.filter((t) => !t.depuis).length - Object.keys(gardees || {}).filter((k) => l.some((t) => t.id === k && !t.depuis)).length;
    if (prixAnnonce != null && Math.abs(Number(prixAnnonce) - Math.round(aFaire * COL_PRIX_IMG * 100) / 100) > 0.005)
      return { ok: false, motif: 'prix_change', prixReel: Math.round(aFaire * COL_PRIX_IMG * 100) / 100, prixAnnonce: Number(prixAnnonce) };
    for (const t of l) {
      const d = gardees && gardees[t.id];
      if (typeof d === 'string' && /^data:image\/(webp|jpeg|png);base64,/.test(d)) {
        try { t.url = await deposerBrut(ctx, await webp(ctx, d), 'boutique'); t.etat = 'faite'; } catch (e) { /* refaite par la génération */ }
      }
    }
    colEcrire(ctx, { annee: a, etat: 'images', phase: 'images', depuis: ctx.maintenant(), depense: 0, taches: l });
    for (const t of l) { const d = gardees && gardees[t.id]; if (t.etat === 'faite' && typeof d === 'string') { try { await colReprises(ctx, t.id, d); } catch (e) {} } }
    colArmer(ctx);
    return colVue(colLire(ctx));
  },
  // REFAIRE une image (consigne ajustée si elle est assez longue) ; ses reprises repartent avec elle.
  'imagesboutique:refaire': async (ctx, id, consigne) => {
    const g = await colDroit(ctx); if (g) return g;
    const v = colLire(ctx); if (!v) return non('parametre');
    if (v.etat === 'videos') return non('deja_en_cours');
    const t = v.taches.find((x) => x.id === String(id || '')); if (!t) return non('parametre');
    if (t.etat === 'en_cours') return non('deja_en_cours');
    colMaj(ctx, (x) => { x.taches.forEach((r) => { if (r.depuis === t.id && r.reprise) { r.etat = 'attente'; r.url = ''; r.reprise = false; } });
      const y = x.taches.find((z) => z.id === t.id); y.etat = 'attente'; y.essais = 0; y.erreur = '';
      const c = String(consigne || '').replace(/\s+/g, ' ').trim(); if (c.length >= 20) y.consigne = c.slice(0, 2500);
      if (x.etat !== 'images') { x.etat = 'images'; x.phase = 'images'; x.erreur = ''; } });
    colArmer(ctx);
    return colVue(colLire(ctx));
  },
  // PAUSE / REPRISE.
  'imagesboutique:pause': async (ctx) => {
    const g = await colDroit(ctx); if (g) return g;
    const v = colLire(ctx); if (!v) return non('parametre');
    if (v.etat === 'images' || v.etat === 'videos') { colPause(ctx, ''); colDesarmer(); }
    else if (v.etat === 'pause') { colMaj(ctx, (x) => { x.etat = x.pauseDe || 'images'; x.phase = x.etat; x.pauseDe = ''; x.erreur = ''; }); colArmer(ctx); }
    return colVue(colLire(ctx));
  },
  // ANIMER : les vidéos des plans de saison retenus (prix annoncé vérifié ; celles en échec repartent).
  'imagesboutique:animer': async (ctx, prixAnnonce) => {
    const g = await colDroit(ctx); if (g) return g;
    const v = colLire(ctx); if (!v || v.etat !== 'revue') return non('parametre');
    const n = v.taches.filter((t) => t.video && t.etat === 'faite' && t.video.etat !== 'prete').length;
    if (prixAnnonce != null && Math.abs(Number(prixAnnonce) - Math.round(n * COL_PRIX_VID * 100) / 100) > 0.005)
      return { ok: false, motif: 'prix_change', prixReel: Math.round(n * COL_PRIX_VID * 100) / 100, prixAnnonce: Number(prixAnnonce) };
    colMaj(ctx, (x) => { x.etat = 'videos'; x.phase = 'videos'; x.erreur = ''; x.taches.forEach((t) => { if (t.video && t.video.etat === 'echec') t.video = { etat: 'attente', url: '', erreur: '' }; }); });
    colArmer(ctx);
    return colVue(colLire(ctx));
  },
  /* Écrire la nouvelle collection dans le manifeste : une image en échec garde celle d'aujourd'hui ; une saison a ses plans
     si 2 au moins ont leur vidéo. L'ancien manifeste est gardé ENTIER (« Revenir »). */
  'imagesboutique:ecrire': async (ctx) => {
    const g = await colDroit(ctx); if (g) return g;
    const v = colLire(ctx); if (!v || (v.etat !== 'revue' && v.etat !== 'prete')) return non('parametre');
    const ancien = imgCfg(ctx); const prec = Object.assign({}, ancien); delete prec.precedente;
    const m = { collection: v.annee, images: {}, saisons: {}, maj: new Date(ctx.maintenant()).toISOString(), precedente: prec };
    v.taches.forEach((t) => { if (t.etat === 'faite' && t.url && !t.saison) t.chemins.forEach((c) => { m.images[c] = t.url; }); });
    SZ_SAISONS.forEach((s) => {
      const p = v.taches.filter((t) => t.saison === s && t.etat === 'faite' && t.url && t.video && t.video.etat === 'prete' && t.video.url)
        .sort((a, b) => a.plan - b.plan).map((t) => ({ video: t.video.url, poster: t.url, cx: t.cx }));
      if (p.length >= 2) m.saisons[s] = p;
    });
    try { await imgEcrire(ctx, m); } catch (e) { return { ok: false, motif: 'echec', detail: msg(e) }; }
    colMaj(ctx, (x) => { x.ecrite = new Date(ctx.maintenant()).toISOString(); });
    return { ok: true, images: Object.keys(m.images).length, saisons: Object.keys(m.saisons).length };
  },
  'imagesboutique:revenir': async (ctx) => {
    const g = await colDroit(ctx); if (g) return g;
    const m = imgCfg(ctx);
    if (!m.precedente || typeof m.precedente !== 'object') return non('parametre');
    const p = Object.assign({}, m.precedente, { maj: new Date(ctx.maintenant()).toISOString() });
    try { await imgEcrire(ctx, p); } catch (e) { return { ok: false, motif: 'echec', detail: msg(e) }; }
    return { ok: true, collection: String(p.collection || '2026') };
  },
  'imagesboutique:oublier': async (ctx) => {
    const g = await colDroit(ctx); if (g) return g;
    const v = colLire(ctx);
    if (v && (v.etat === 'images' || v.etat === 'videos')) return non('deja_en_cours');
    colEcrire(ctx, null);
    return { ok: true, etat: 'aucune' };
  },
  // Les bannières : chaque clé × chaque saison — générée (manifeste), livrée avec le site, ou manquante.
  'imagesboutique:bannieres': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    const m = imgCfg(ctx), im = (m.images && typeof m.images === 'object') ? m.images : {}, { l, noms } = banCles(ctx);
    const cases = [];
    l.forEach((k) => SZ_SAISONS.forEach((s) => {
      const ch = banChemin(k, s), gen = typeof im[ch] === 'string' && /^https:\/\//.test(im[ch]);
      const etat = gen ? 'generee' : (SZ_BAN_CLES.indexOf(k) >= 0 ? 'livree' : 'manquante');
      cases.push({ cle: k, saison: s, etat, chemin: ch, url: gen ? im[ch] : (etat === 'livree' ? (ctx.origine() || '') + '/' + szBan(ctx, k, s) : '') });
    }));
    return { ok: true, cles: l, noms, saison: saisonCle(ctx), cases, prix: BAN_PRIX, peutModifier: !!(await peutEcrire(ctx)) };
  },
  // UNE bannière de saison : Flux Pro Ultra 21:9 (prix vérifié par le relais), WebP sur R2, posée dans le manifeste.
  'imagesboutique:banniere': async (ctx, cle, saison, nom, prixAnnonce) => {
    const g = await colDroit(ctx); if (g) return g;
    const k = banCle(cle), s = String(saison || '');
    if (!k || SZ_SAISONS.indexOf(s) < 0) return non('parametre');
    const j = await colFal(ctx, { modele: 'fal-ai/flux-pro/v1.1-ultra', geste: 'images-boutique:banniere', rapatrier: true,
      prixAnnonce: prixAnnonce != null ? Number(prixAnnonce) : BAN_PRIX,
      entree: { prompt: banniereConsigne(k, s, nom), aspect_ratio: '21:9', num_images: 1, output_format: 'jpeg', safety_tolerance: '2' } });
    const img = j && j.ok ? (j.dataUrl || j.image || (j.images && j.images[0]) || '') : '';
    if (!img) return { ok: false, motif: (j && j.motif) || 'echec', detail: String((j && (j.error || j.message)) || '').slice(0, 200) };
    try {
      const url = await deposerBrut(ctx, await webp(ctx, img), 'boutique');
      const m = imgCfg(ctx); m.images = (m.images && typeof m.images === 'object') ? m.images : {};
      if (!m.collection) m.collection = '2026';
      m.images[banChemin(k, s)] = url; m.maj = new Date(ctx.maintenant()).toISOString();
      await imgEcrire(ctx, m);
      return { ok: true, url, cle: k, saison: s, cout: j.cout || BAN_PRIX };
    } catch (e) { return { ok: false, motif: 'echec', detail: msg(e) }; }
  },
};
Object.defineProperty(module.exports, 'reprendre', { enumerable: false, value: (ctx) => _colReprendre(ctx) });
