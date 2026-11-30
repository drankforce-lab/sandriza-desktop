'use strict';
/* ══ LE DOMAINE IMAGES DE LA BOUTIQUE (étape 3) — RÉÉCRIT d'après pont.js images* (sa décision : réécriture complète) ══
   Le manifeste `images_cfg` (chemin d'origine → adresse R2), réglage PUBLIABLE : depuis l'application, il s'écrit dans
   la boutique préparée, et « Publication » l'envoie en ligne. Remplacer, rétablir, revenir à la collection précédente,
   l'aperçu d'une nouvelle image (Flux Pro Ultra), les bannières par saison, et l'état de la collection générée.
   ⚠ PAS ICI (encore dans la page) : lancer / refaire / mettre en pause / animer la collection — ils pilotent le TRAVAIL
   DE FOND de la page (_colTour, une minuterie qui lit et écrit elg_img_collection). Deux travailleurs sur la même file se
   doubleraient : il passera au moteur en un bloc, avec les autres travaux de fond (étape des Générations). */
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
