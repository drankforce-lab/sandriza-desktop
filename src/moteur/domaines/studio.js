'use strict';
/* ══ LE DOMAINE STUDIO (étape 3) — RÉÉCRIT d'après pont.js studio* (sa décision : réécriture complète) ══════════════
   Le Studio virtuel : les ambiances et le compte du relais d'images, l'estimation d'un lot, la photothèque et son
   explorateur, le rattachement au produit (contexte, boîte aux lettres de la fiche, article provisoire), les recettes
   de mise en scène, la logothèque et le filigrane.
   ⚠ L'ÉTAT DE LA SÉANCE (pont.js _stuCtx, _stuEcoute) vit dans ctx.etat : il dure d'une opération à l'autre, comme les
   variables de la page.
   ⚠ « Traiter » (le vêtement sans mannequin) écrit dans la file des Générations (../generations.js). */
const { non } = require('../outils');
const SD = require('../site-data');
const D = require('../donnees');
const PH = require('../photos-donnees');
const PE = require('../produits-ecriture');
const ECR = require('../ecritures');

const msg = (e) => String((e && e.message) || e);
const echec = (e) => ({ ok: false, motif: 'echec', detail: msg(e) });
const etatStu = (ctx) => (ctx.etat.studio || (ctx.etat.studio = { ctx: null, ecoute: {} }));

/* pont.js _studioAppel : le relais photoroom-proxy.php ; une génération The New Black plus longue que l'attente du relais
   se SUIT (sans relancer) ; un refus rend son motif — et le vrai prix quand il a changé. */
async function appel(ctx, corps) {
  // le bijou est découpé une seconde fois pour être posé sur son décor : le relais l'ajoute au prix affiché
  if (corps && corps.action === 'estimer' && corps.geste === 'bijou') corps.pose = true;
  try {
    const r = await ctx.post('photoroom-proxy.php', corps);
    let j = r.illisible ? null : r.json;
    if (j && j.motif === 'tnb_en_cours') j = await PH.suivreTnb(ctx, j);
    if ((!r.httpOk && !(j && j.ok)) || !j || !j.ok) {
      const out = { ok: false, motif: (j && j.motif) || 'echec', detail: (j && j.error) || ('HTTP ' + r.status) };
      if (j && j.motif === 'prix_change') { out.prixReel = j.prixReel; out.prixAnnonce = j.prixAnnonce; out.appels = j.appels; }
      return out;
    }
    return j;
  } catch (e) { return echec(e); }
}

// pont.js : session, puis le droit nommé.
const garde = async (ctx, perm) => {
  if (!(await ctx.session())) return non('session');
  if (!(await ctx.droit(perm))) return non('droit');
  return null;
};
// pont.js _stuDroit / _stuDroitFiche
const stuDroit = (ctx) => garde(ctx, 'photos:edit');
const stuDroitFiche = async (ctx) => {
  if (!(await ctx.session())) return non('session');
  if (!(await ctx.droit('products:edit')) && !(await ctx.droit('inventory:edit')) && !(await ctx.droit('inventory:add'))) return non('droit');
  return null;
};

// pont.js _stuLigne : une fiche telle que le Studio la montre (devant, dos : des adresses seulement).
const stuUrl = (u) => (typeof u === 'string' && /^https?:/.test(u) ? u : '');
const stuDos = (p) => stuUrl(p.photoDos) || stuUrl(p.additionalImages && !Array.isArray(p.additionalImages) ? p.additionalImages.derriere : '');
const stuLigne = (p) => ({ id: p.id, nom: p.name || p.id, sku: p.sku || '', cat: p.category || '', devant: stuUrl(p.image), dos: stuDos(p) });

// La boîte aux lettres des fiches (pont.js _STU_CLE) : survit à la fermeture.
const STU_CLE = 'sz_studio_retours';
const boiteLire = (ctx) => { try { const o = JSON.parse(ctx.magasin.get(STU_CLE) || '{}'); return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {}; } catch (e) { return {}; } };
const boiteEcrire = (ctx, o) => { try { ctx.magasin.set(STU_CLE, JSON.stringify(o)); } catch (e) {} };

/* pont.js studioOuvrir : la coquille ancre (ou détache) la vue « studio ». Sans la coquille : on le dit. */
async function ouvrirStudio(ctx, etat) {
  const g = await garde(ctx, 'photos'); if (g) return g;
  if (!ctx.effets || !ctx.effets.dockOuvrir) return non('version_coquille');
  try {
    const r = await ctx.effets.dockOuvrir('studio', etat === 'detache' ? 'detache' : undefined);
    if (r === 'absent') return non('version_coquille');
    return (r === false || r === 'echec') ? non('echec') : { ok: true };
  } catch (e) { return non('echec'); }
}

// photos.js EXPL_FILTRES / _explTient : un filtre inconnu ne laisse RIEN passer.
const EXPL_FILTRES = {
  traitee: 'A déjà reçu un traitement', nonTraitee: 'Jamais traitée', isolee: 'Détourée (fond transparent)', nonIsolee: 'Fond d’origine',
  liee: 'Rattachée à un produit', orpheline: 'Aucun produit', enAttente: 'Téléversement en cours',
};
const explTient = (p, f) => {
  switch (f) {
    case 'traitee': return (p.faits || []).length > 0;
    case 'nonTraitee': return (p.faits || []).length === 0;
    case 'isolee': return !!p.isole;
    case 'nonIsolee': return !p.isole;
    case 'liee': return !!p.lieId;
    case 'orpheline': return !p.lieId;
    case 'enAttente': return !!p.enAttente;
    default: return false;
  }
};

// pont.js les recettes : des champs CHOISIS, jamais d'image (300 caractères au plus par réglage texte).
const RECETTES_CLE = 'elg_studio_recettes', RECETTES_MAX = 40, RECETTE_TXT_MAX = 300;
const RECETTE_CHAMPS = ['voie', 'preset', 'modele', 'pose', 'formMode'], RECETTE_BLOCS = ['av', 'fil'];
const recettesLire = (ctx) => {
  try { const b = ctx.magasin.get(RECETTES_CLE); const l = b ? JSON.parse(b) : []; return Array.isArray(l) ? l.filter((x) => x && typeof x === 'object') : []; }
  catch (e) { return []; }
};
const recetteBloc = (o) => {
  const s = {};
  if (!o || typeof o !== 'object') return s;
  Object.keys(o).forEach((k) => {
    const v = o[k];
    if (typeof v === 'boolean' || typeof v === 'number') { s[k] = v; return; }
    if (typeof v === 'string' && v.length <= RECETTE_TXT_MAX) s[k] = v;
  });
  return s;
};
const recetteReglages = (r) => {
  const s = {};
  if (!r || typeof r !== 'object') return s;
  RECETTE_CHAMPS.forEach((k) => { const v = r[k]; if (typeof v === 'string' && v.length <= RECETTE_TXT_MAX) s[k] = v; });
  RECETTE_BLOCS.forEach((k) => { s[k] = recetteBloc(r[k]); });
  return s;
};
// Le nuage D'ABORD (set_config, son verdict compte), le magasin ensuite.
async function recettesEcrire(ctx, liste) {
  const brut = JSON.stringify(liste);
  try { await ECR.fiable(ctx, 'set_config', { key: 'studio_recettes', value: brut }, 'configuration : studio_recettes'); }
  catch (e) { return { ok: false, motif: 'nuage', detail: msg(e) }; }
  try { ECR.ecrireCle(ctx, RECETTES_CLE, brut); } catch (e) {}
  return { ok: true, recettes: liste };
}

/* pont.js _imageChargee : une adresse https relue en donnée (r2-upload.php) ; ce qui n'est pas une image : photo_format. */
async function chargeable(ctx, src) {
  let d = String(src || '');
  if (/^https:\/\//i.test(d)) d = await PE.relireObjet(ctx, d);
  if (!/^data:image\//i.test(d)) throw Object.assign(new Error('photo_format'), { motif: 'photo_format' });
  return d;
}
const leve = (r) => { if (r && r.err != null) throw new Error(r.err); return r; };
// pont.js _stuCouleur / _coulDePhoto : la couleur du vêtement d'une photo ({ c, part, fond } ou null).
const couleurDe = async (ctx, src, guide) => leve(await ctx.images.coulMesure(await chargeable(ctx, src), guide || null)).v || null;
// pont.js _coulLab / _coulEcartTeinte : l'écart de TEINTE en Lab (la lumière à part) ; deux gris : le même vêtement.
function coulLab(c) {
  const f = (u) => { u /= 255; return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); };
  const r = f(c[0]), g = f(c[1]), b = f(c[2]);
  const X = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047, Y = r * 0.2126 + g * 0.7152 + b * 0.0722, Z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
  const t = (u) => u > 0.008856 ? Math.cbrt(u) : 7.787 * u + 16 / 116;
  return [116 * t(Y) - 16, 500 * (t(X) - t(Y)), 200 * (t(Y) - t(Z))];
}
const SEUIL_TEINTE = 30;
function ecartTeinte(c1, c2) {
  const a = coulLab(c1), b = coulLab(c2);
  const C1 = Math.hypot(a[1], a[2]), C2 = Math.hypot(b[1], b[2]);
  if (C1 < 8 && C2 < 8) return { teinte: 0, chroma: Math.round(Math.abs(C1 - C2)), meme: true };
  let dh = Math.abs(Math.atan2(a[2], a[1]) - Math.atan2(b[2], b[1])) * 180 / Math.PI; if (dh > 180) dh = 360 - dh;
  const chr = Math.min(C1, C2) < 8 ? Math.max(C1, C2) : 0;
  return { teinte: Math.round(dh), chroma: Math.round(Math.abs(C1 - C2)), meme: dh <= SEUIL_TEINTE && chr < 20 };
}
/* pont.js _accordees : les images dont la couleur a DÉJÀ été accordée par le vêtement sans mannequin (six dernières) —
   teinte les dit fidèles, harmoniser les rend intactes. */
const accordees = (ctx) => (ctx.etat.accordees || (ctx.etat.accordees = []));
const marquerAccordee = (ctx, img) => { const l = accordees(ctx); l.push(String(img)); if (l.length > 6) l.shift(); };
const estAccordee = (ctx, img) => accordees(ctx).indexOf(String(img)) >= 0;
// pont.js _cadrerVetement : { image, echelle } ou null (fond chargé, déjà au gabarit…) ; une image illisible LÈVE.
const cadrer = async (ctx, src) => { const r = leve(await ctx.images.cadrer(await chargeable(ctx, src))); return r && r.image ? r : null; };
/* pont.js _tnbAppel : tnb-proxy.php (l'action dans l'adresse ET dans le corps) ; un refus garde son corps, motif nommé. */
async function tnbAppel(ctx, action, corps) {
  try {
    const r = await ctx.post('tnb-proxy.php?action=' + action, Object.assign({ action }, corps || {}));
    const j = r.illisible ? null : r.json;
    if (!j) return { ok: false, motif: 'tnb_injoignable', detail: 'HTTP ' + r.status };
    if (!j.ok) return Object.assign({}, j, { ok: false, motif: j.motif || 'tnb_erreur', detail: j.error || ('HTTP ' + r.status) });
    return j;
  } catch (e) { return { ok: false, motif: 'tnb_injoignable', detail: msg(e) }; }
}
/* photos.js _photoEtiqueterCoeur : la fiche DESTINÉE et le rôle, sur la photo (par code ou id, dans la liste en mémoire) ;
   n'attache pas. Rend l'adresse de la photo quand elle a atteint le stockage. */
async function etiqueter(ctx, code, e) {
  const it = PH.lireAvecMemoire(ctx).items.find((x) => x.code === String(code || '') || x.id === String(code || ''));
  if (!it) return { ok: false, motif: 'introuvable' };
  const x = e || {};
  if ('produit' in x) it.produitPrevu = String(x.produit || '');
  if ('produitNom' in x) it.produitPrevuNom = String(x.produitNom || '').slice(0, 160);
  if ('plie' in x) it.plie = x.plie;   // le vêtement plié et son cadre : la fiche le retrouve à la réouverture
  if (x.decor) it.decor = String(x.decor).slice(0, 40);   // le décor du mannequin virtuel : les photos suivantes du même article le reprennent
  if (x.decoupe) it.decoupe = String(x.decoupe);   // la pièce pliée détourée : changer de fond ne coûte rien (gardée par cron-maintenance.php)
  if ('role' in x) it.role = ['devant', 'dos', 'autre'].indexOf(String(x.role)) >= 0 ? String(x.role) : '';
  await PH.persister(ctx, it);
  return { ok: true, id: it.id, code: it.code, url: /^https?:/.test(String(it.src)) ? it.src : '' };
}
/* pont.js studioEnregistrer : le RÉSULTAT rangé dans la photothèque (au gabarit de la fiche, sauf fond chargé), étiqueté
   pour sa fiche, son adresse rendue ; une photo « sans mannequin » déclare sa PARENTE The New Black (cabine d'essayage). */
/* (2026-12-29, sa capture : « n'a pas pu être rangé ») UN DÉPÔT REFUSÉ PAR LE NUAGE laisse la photo en donnée dans la liste ;
   au nouvel essai, la même image est un « doublon » : cette copie revenait sans adresse, à jamais. On la redépose. */
async function rangerEncore(ctx, r) {
  const it = PH.lireAvecMemoire(ctx).items.find((x) => x && x.code === r.code);
  if (!it || !/^data:/.test(String(it.src || '')) || it.transparent || it.result) return;
  /* (2027-01-01, sa capture : « Ensemble non décomposé : le résultat n'a pas pu être rangé ») deux essais de suite ne couvrent pas un serveur qui
     redémarre (une mise en ligne) : on attend un peu plus à chaque fois. Un refus sans appel (droit, session, poids) ne se réessaie pas. */
  let u = '';
  for (const ms of [0, 2000, 6000, 15000, 25000]) {
    if (ms) await (ctx.patienter || attendre)(ms);
    try { u = await PE.deposer(ctx, it.src, 'phototheque'); delete r.depotDetail; break; }
    catch (e) { r.depotDetail = String((e && e.message) || e).slice(0, 160); if (/volumineu|invalide|accept|reconnue|droit|session|non autoris/i.test(r.depotDetail)) return; }
  }
  if (!/^https?:/.test(String(u))) return;
  it.src = u; it.status = 'importée'; r.rangee = true;
  await PH.persister(ctx, it);
}
async function enregistrer(ctx, saisie) {
  if (!(await ctx.session())) return non('session');
  if (!(await ctx.droit('photos:edit'))) return non('droit');
  const s = saisie || {};
  let image = String(s.image || '');
  if (!image) return non('photo_absente');
  try {
    if (s.cadrer !== false) { try { const c = await cadrer(ctx, image); if (c) image = c.image; } catch (e) { /* telle quelle */ } }
    const r = await require('./photos').interne.importerUn(ctx, String(s.nom || 'studio'), image, parseInt(s.octets, 10) || 0, '', true);
    if (r && r.ok && r.code) await rangerEncore(ctx, r);
    if (r && r.ok && r.code && s.produit) {
      const e = await etiqueter(ctx, r.code, { produit: String(s.produit), produitNom: String(s.produitNom || ''), role: String(s.role || ''), decor: String(s.decor || '') });
      if (e && e.ok) r.url = e.url;
    }
    if (r && r.ok && r.code && !r.url) {
      try { const it = PH.lireAvecMemoire(ctx).items.map(PH.ligneListe).filter((p) => p.code === r.code)[0]; if (it && /^https?:/.test(String(it.src))) r.url = String(it.src); } catch (e) { /* la donnée reste */ }
    }
    if (r && r.ok && r.url && /^[0-9a-f]{64}$/.test(String(s.parentTnb || ''))) {
      const f = await tnbAppel(ctx, 'cabineFiliation', { parent: String(s.parentTnb), image: String(r.url) });
      r.cabine = f && f.ok ? { ok: true, empreinte: f.empreinte } : { ok: false, motif: (f && f.motif) || 'echec', detail: (f && f.detail) || '' };
    }
    return r || { ok: true };
  } catch (e) { return echec(e); }
}

/* pont.js _studioSource : une photo de la photothèque (par id) en donnée — sa meilleure image (liste : détourée, résultat,
   source) ; une adresse relue au stockage. */
async function studioSource(ctx, photoId) {
  const it = PH.lireAvecMemoire(ctx).items.map(PH.ligneListe).filter((p) => p.id === String(photoId))[0];
  if (!it) return { motif: 'photo_absente' };
  const src = String(it.src || '');
  if (/^data:/i.test(src)) return { image: src };
  if (/^https?:/i.test(src)) {
    try { return { image: await PE.relireObjet(ctx, src) }; }
    catch (e) { return { motif: 'echec', detail: 'image illisible' }; }
  }
  return { motif: 'photo_absente' };
}

/* ══ LE VÊTEMENT SANS MANNEQUIN PAR THE NEW BLACK (pont.js _fantomeSuivi, _fantomeParTnb) ══
   1. le contrôle des coûts (le prix redemandé au relais ; différent : rien ne part) ; 2. la génération au palier choisi,
   sondée toutes les 3 s ; 3. la COULEUR reprise de l'original DÉTOURÉ (transfert en CIELAB) — la raison d'un refus est dite ;
   4. le détourage du rendu et la finition au poste. Suivi dans la file des Générations (quatre étapes, son coût). */
const FANT_ETAPES = ['Contrôle du prix', 'Retrait du mannequin chez The New Black', 'Couleur fidèle', 'Détourage et finition'];
const COULEUR_REFUS = { source_decor_non_uni: 'décor de la photo d’origine trop chargé', source_sans_vetement: 'vêtement introuvable sur la photo d’origine', rendu_sans_vetement: 'vêtement introuvable sur le rendu', couleur_partielle: 'correction partielle refusée', couleur_ecart: 'le vêtement reste d’une autre teinte ou clarté que sur l’original', peau_touchee: 'correction refusée : elle aurait teinté la peau' };
/* CE QU'EST LA PIÈCE, en anglais, d'après un ou plusieurs textes (nom de vente, puis description) : le mot trouvé le PLUS TÔT
   dans le premier texte parlant — « Robe à manches cape » est une robe, « Nuit de velours » passe à la description. */
const MOTS_EN = [[/ch[âa]le|[ée]tole|pashmina/i, 'shawl'], [/poncho/i, 'poncho'], [/\bcape\b/i, 'cape'], [/foulard|[ée]char?p+es?(?![a-zà-ÿ])/i, 'scarf'],
  [/kimono/i, 'kimono'], [/gilet|cardigan/i, 'cardigan'], [/manteau|parka|trench/i, 'coat'], [/veste|blazer|blouson/i, 'jacket'], [/combinaison|combishort/i, 'jumpsuit'],
  [/salopette/i, 'overalls'], [/robe/i, 'dress'], [/jupe/i, 'skirt'], [/bermuda|\bshort/i, 'shorts'], [/legging/i, 'leggings'], [/pantalon|jean/i, 'pants'],
  [/chandail|pull|tricot/i, 'sweater'], [/tunique/i, 'tunic'], [/chemisier|blouse|chemise/i, 'blouse'], [/\bhauts?\b|t-shirt|camisole|d[ée]bardeur|\btop\b/i, 'top']];
function pieceEn(...textes) {
  for (const t of textes) {
    let quoi = '', ou = 1e9;
    MOTS_EN.forEach(([r, en]) => { const m = r.exec(String(t || '')); if (m && m.index < ou) { ou = m.index; quoi = en; } });
    if (quoi) return quoi;
  }
  return '';
}
/* LES PIÈCES D'UN ENSEMBLE, dites au générateur dans l'ordre des images : « top (Blouse Luna) », « pants (Pantalon Luna) ». */
const TYPES_EN = { haut: 'top', bas: 'bottoms', robe: 'dress', jupe: 'skirt', pantalon: 'pants', veste: 'jacket', manteau: 'coat', accessoire: 'accessory' };
const piecesEn = (l) => (Array.isArray(l) ? l : []).slice(0, 3).map((x) => { const nom = String((x && x.nom) || '').trim(), type = String((x && x.type) || '');
  const en = pieceEn(nom) || TYPES_EN[type] || 'garment'; return (en + (nom ? ' (' + nom + ')' : '')).slice(0, 110); });
async function fantomeSuivi(ctx, image, corps, s) {
  const GN = require('../generations');
  const t0 = ctx.maintenant();
  const g = { id: GN.idNeuf(ctx, t0), genre: 'fantome',
    produit: String((s && s.produit) || ''), produitNom: String((s && s.produitNom) || '') || 'Studio virtuel', sku: String((s && s.produitSku) || ''), plie: corps.plie ? true : undefined,
    par: await GN.parQui(ctx),
    etat: 'cours', phase: 'studio', debut: ctx.maintenant(), cout: 0, palier: corps.palier || 'standard', etapeCourante: 0,
    dureeEstimee: corps.palier === 'ultra' ? 120 : (corps.palier === 'pro' ? 75 : 45),
    etapes: FANT_ETAPES.map((l, i) => ({ lib: corps.plie && i === 1 ? 'Pliage du vêtement chez The New Black' : l, etat: 'att', t0: 0, t1: 0 })) };
  /* (2026-12-20, sa demande : « pas besoin de voir les 4 étapes passer dans le bas, juste un pourcentage sur la photo »)
     une génération DISCRÈTE (l'importation de photos) reste dans la file, mais le panneau des tâches ne la montre pas ;
     la fenêtre qui l'a lancée lit son avancement elle-même (photo). */
  if (s && s.discret) { g.discret = true; g.photo = String(s.photo || ''); }
  GN.charger(ctx).push(g); GN.etape(ctx, g, 0, 'cours');
  const suivi = { pas: (i, etat, extra) => { if (extra && extra.cout != null) g.cout = Number(extra.cout) || 0; GN.etape(ctx, g, i, etat); },
    arret: () => !!g._abandon };
  let r;
  try { r = await fantomeParTnb(ctx, image, Object.assign({}, corps, { produit: String((s && s.produit) || '') }), suivi); }
  catch (e) { r = { ok: false, motif: 'echec', detail: msg(e) }; }
  if (g._abandon) return { ok: false, motif: 'interrompu' };
  if (r && r.ok) {
    g.etapes.forEach((e) => { if (e.etat !== 'fait') { e.etat = 'fait'; e.t0 = e.t0 || ctx.maintenant(); e.t1 = ctx.maintenant(); } });
    try { const v = await ctx.images.vignetteFile(await chargeable(ctx, r.image)); if (v && v.image) g.vignetteLocale = v.image; } catch (e) {}
    await GN.finir(ctx, g, 'fini', (corps.plie ? 'Vêtement plié prêt (' : 'Vêtement sans mannequin prêt dans le Studio (') + (r.largeur ? r.largeur + ' × ' + r.hauteur + ' px' : 'image') + ')'
      + (r.couleurCorrigee ? ' · couleur réajustée sur l’original' : (r.couleurMotif ? ' · ⚠ COULEUR NON CORRIGÉE : ' + r.couleurMotif : '')) + (corps.plie ? ' — à encadrer dans la fiche.' : ' — à enregistrer ou placer depuis le Studio.'));
  } else if (r && r.motif === 'prix_change') {
    const l = GN.charger(ctx); l.splice(l.indexOf(g), 1); GN.sauver(ctx);
  } else {
    await GN.finir(ctx, g, 'echec', (r && (r.detail || r.motif)) || 'échec');
  }
  return r;
}
/* ══ LE BIJOU EN HD (2026-12-31, sa demande : « un travail digne des grandes IA ») ══ Une petite photo de fournisseur refaite en photo de
   catalogue par Nano Banana Pro. La photo d'origine est la seule vérité ; une correction repart d'elle ET de l'essai précédent, en
   nommant ce qui cloche. Le prix est vérifié AVANT le premier appel ; la couleur du métal est ramenée au poste (images-bijou.js). */
const BIJOU_CONSIGNE = `Professional high-end jewelry and accessory catalogue photograph of the exact same piece shown in the reference photo. The reference is a small, compressed supplier photo: re-photograph this same piece in sharp high resolution. Do not redesign it.
Keep exactly: the type of piece, its outline, proportions, thickness, camera angle and tilt; the number, shape, size, cut, colour and position of every stone, pearl, link, engraving and clasp; the exact metal colour, neither paler nor whiter than in the reference. Add nothing and remove nothing.
Contacts and gaps: parts that touch or overlap in the reference must still touch or overlap; parts that are separate stay separate, with the same spacing. Joints stay as discreet as in the reference: no new notch, collar, bead or seam.
If a part is hidden by a holder, a fabric, a hand or the edge of the picture, complete it as the natural continuation of what is visible, with the same thickness, curve and finish.
Finish: clean continuous studio softbox reflections, crisp edges, realistic metal, stones, leather or other material exactly as in the reference. No pixelation, no compression blocks, no blotchy patches. Remove the support, fabric, box, hand, text and watermark, and the colours they reflect on the metal.
Pure white background (#FFFFFF), one soft contact shadow, the piece centred and filling about 75% of a square frame. No props, no text, no person.`;
const FB = require('../fonds-bijoux');
const bijouConsigne = (nom, correction, deux) => (correction && !deux ? `A previous attempt was refused. Do not repeat this error: « ${correction} »
` : correction ? `Two reference images of the same piece. IMAGE 1 is the real product photo: the only truth for shape, spacing, proportions and colour. IMAGE 2 is a previous retouch: use it only for its sharpness, polish and white background, and correct its errors.
Errors to correct, reported by the owner of the piece (in French): « ${correction} »
` : '') + BIJOU_CONSIGNE + (nom ? '\nThe piece is sold as (French name): ' + nom : '');
// un produit = un fond : ses photos se font l'une après l'autre (fonds-bijoux.js)
const bijouHD = (ctx, image, s) => FB.enFile(ctx, s, () => bijouUn(ctx, image, s));
async function bijouUn(ctx, image, s) {
  const F = FB.fondDe(ctx, s), velours = FB.VELOURS.indexOf(F.fond) >= 0 ? F.fond : '';
  const est = await appel(ctx, { action: 'estimer', geste: 'bijou', nb: 1 });
  if (!est || !est.ok) return { ok: false, motif: (est && est.motif) || 'estimation', detail: (est && est.detail) || '' };
  // un relais plus ancien ne connaît pas ce geste et chiffrerait autre chose : rien ne part
  if (est.geste !== 'bijou') return non('bijou_indisponible');
  if (s.prixAnnonce != null && Math.abs(Number(est.coutMax) - Number(s.prixAnnonce)) >= 0.001) return { ok: false, motif: 'prix_change', prixReel: est.coutMax, prixAnnonce: Number(s.prixAnnonce), appels: 1 };
  if (est.depasse) return { ok: false, motif: 'plafond', budget: est.budget };
  const meta = { photo: String(s.photo || s.photoId || ''), code: String(s.photoCode || ''), nom: String(s.photoNom || s.produitNom || '') };
  const correction = String(s.correction || '').trim().slice(0, 400), envoi = [];
  let detouree = '', pret;
  try {
    image = await chargeable(ctx, image);
    // le détourage cadre le bijou et dit sa couleur ; sans lui, la photo part entière et la couleur reste celle du modèle
    try { detouree = await chargeable(ctx, await PH.detourerIA(ctx, image, meta)); } catch (e) { if (e && e.motif === 'plafond') throw e; detouree = ''; }
    pret = leve(await ctx.images.bijouPreparer(image, detouree)); envoi.push(pret.image);
    if (velours && !(correction && s.precedent)) envoi.push(FB.decor(velours));
    if (correction && s.precedent) envoi.push(await ctx.images.versJpeg(await chargeable(ctx, s.precedent)));
  } catch (e) { return { ok: false, motif: e && e.motif === 'plafond' ? 'plafond' : 'photo_absente', detail: msg(e), budget: e && e.budget }; }
  const nom = String(s.produitNom || '').trim().slice(0, 120);
  let j;
  try {
    const r = await ctx.post('fal-proxy.php', { modele: 'fal-ai/nano-banana-pro/edit', geste: 'bijou', rapatrier: true, produit: String(s.produit || ''), prixAnnonce: est.coutModele != null ? Number(est.coutModele) : Math.round((Number(est.coutMax) - 0.002) * 1000) / 1000,
      photo: meta.photo, photoCode: meta.code, photoNom: meta.nom, entree: { image_urls: envoi, prompt: velours ? FB.consigneVelours(velours, nom, correction, !!(correction && s.precedent)) : FB.habiller(bijouConsigne(nom, correction, !!(correction && s.precedent))) } });
    j = r.illisible ? null : r.json;
    if (!j || !j.ok) return { ok: false, motif: (j && j.motif) || 'fal', detail: (j && j.error) || ('HTTP ' + r.status), prixReel: j && j.prixReel, prixAnnonce: j && j.prixAnnonce, budget: j && j.budget };
  } catch (e) { return { ok: false, motif: 'fal', detail: msg(e) }; }
  // payé : à partir d'ici, l'image se rend toujours, même si la couleur n'a pas pu être ramenée
  let accordee = false;
  const res = { ok: true, voie: 'fal', image: j.image || j.url, essai: false, largeur: 0, hauteur: 0, upNote: '' };
  if (!res.image) return { ok: false, motif: 'fal', detail: 'aucune image reçue' };
  try {
    res.image = await chargeable(ctx, res.image);
    const c = leve(await ctx.images.bijouAccorder(detouree, res.image, velours ? 24 : 0));
    res.image = c.image; res.largeur = c.largeur; res.hauteur = c.hauteur;
    if (c.motif) res.upNote = c.motif === 'sans_teinte_dominante' ? 'Bijou argenté ou de plusieurs couleurs : comparez la couleur à l’original.' : 'La couleur n’a pas pu être comparée à l’original : à vérifier.';
    else { res.couleurCorrigee = { avant: c.avant, apres: c.apres }; accordee = c.apres <= 5; }
  } catch (e) { res.upNote = 'La couleur n’a pas pu être comparée à l’original : à vérifier.'; }
  // le velours porte déjà le bijou : rien à découper ni à poser, seulement un cadre plus serré
  if (velours) {
    try { const c = leve(await ctx.images.bijouCadrer(res.image, FB.decor(velours), velours)); if (c.image) { res.image = c.image; res.largeur = c.largeur; res.hauteur = c.hauteur; } } catch (e) { /* l'image entière reste bonne */ }
    if (accordee) marquerAccordee(ctx, res.image);
    FB.retenir(ctx, s, velours); Object.assign(res, { fond: velours, decor: 'bijou_' + velours, fondGarde: F.garde });
    res.upNote = [res.upNote, velours === 'coussin' ? 'Bracelet placé par l’IA sur le coussin : comparez les maillons et les breloques à votre photo.' : 'Collier placé par l’IA sur le buste : comparez le pendentif et la chaîne à votre photo.'].filter(Boolean).join(' '); return res;
  }
  const rendu = { rendu: res.image, decoupe: '', meta, accordee }; let p = await bijouPoser(ctx, rendu, F.fond);
  // au choix automatique, un bijou que le noir avale (onyx, acier noirci) passe sur l'ivoire s'il y ressort mieux
  if (p.ok && F.auto && p.contraste != null && p.contraste < FAIBLE) { const q = await bijouPoser(ctx, rendu, 'ivoire'); if (q.ok && q.contraste > p.contraste) { p = q; F.fond = 'ivoire'; } }
  if (p.ok) { Object.assign(res, { image: p.image, largeur: p.largeur, hauteur: p.hauteur, fond: F.fond, decor: 'bijou_' + F.fond, fondGarde: F.garde }); FB.retenir(ctx, s, F.fond); }
  else { res.sansDecor = true; }
  const avis = !p.ok ? 'Le fond n’a pas pu être posé : la photo est restée sur blanc. Rechoisissez un fond pour réessayer, sans refaire le bijou.' : [p.taches ? 'Reflets dorés retirés des parties argentées : vérifiez-les.' : '', p.contraste != null && p.contraste < FAIBLE ? 'Cette couleur fait peu ressortir le bijou : essayez-en une autre.' : ''].filter(Boolean).join(' ');
  if (avis) res.upNote = [res.upNote, avis].filter(Boolean).join(' ');
  return res;
}
const FAIBLE = 20;
/* Le bijou rendu sur blanc, posé sur le décor. La découpe est gardée avec le rendu : un autre fond se repose sans frais. */
async function bijouPoser(ctx, r, fond) {
  const essai = async (f) => { const d = await chargeable(ctx, await f()), p = leve(await ctx.images.bijouPoser(r.rendu, d, FB.decor(fond))); if (p.motif) throw new Error(p.motif); r.decoupe = d; return p; };
  let p = null, detail = '';
  const voies = r.decoupe ? [() => r.decoupe] : [() => PH.detourerIA(ctx, r.rendu, r.meta), () => PH.detourerLocal(ctx, r.rendu)];
  for (const f of voies) { try { p = await essai(f); break; } catch (e) { detail = msg(e); } }
  const image = p ? p.image : r.rendu;
  FB.garderRendu(ctx, image, r); if (r.accordee) marquerAccordee(ctx, image);
  return p ? { ok: true, image, largeur: p.largeur, hauteur: p.hauteur, taches: p.taches || 0, contraste: p.contraste } : { ok: false, motif: 'fond_non_pose', detail };
}
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function fantomeParTnb(ctx, image, corps, suivi) {
  const palier = corps.palier || 'standard';
  // (2026-12-27) tnbId : le rendu DÉJÀ PAYÉ est relu, seule la finition est refaite — aucune génération, aucun crédit
  const relu = corps.tnbId || '';
  const est = relu ? null : await appel(ctx, { action: 'estimer', geste: 'fantome', nb: 1, preset: corps.preset || '', palier, defroisser: !!corps.defroisser });
  if (est && est.ok && corps.prixAnnonce != null && Math.abs(Number(est.coutMax) - Number(corps.prixAnnonce)) >= 0.001) {
    return { ok: false, motif: 'prix_change', prixReel: est.coutMax, prixAnnonce: corps.prixAnnonce, appels: est.appelsMax };
  }
  if (suivi) { suivi.pas(0, 'fait', { cout: est && est.ok ? est.coutMax : null }); suivi.pas(1, 'cours'); }
  const meta3 = { photo: corps.photo || '', code: corps.photoCode || '', nom: corps.photoNom || '' };
  const GN = require('../generations');
  let envoi;
  if (!relu) try { envoi = await GN.tnbPreparer(ctx, image); } catch (e) { return { ok: false, motif: 'photo_absente', detail: 'image illisible' }; }
  const lance = relu ? { ok: true, id: relu } : await tnbAppel(ctx, 'lancer', { image: envoi.image, ratio: envoi.ratio, palier,
    prixAnnonce: corps.prixAnnonce != null ? Number(corps.prixAnnonce) : undefined,
    defroisser: corps.defroisser ? true : undefined, plie: corps.plie ? true : undefined, droit: corps.droit ? true : undefined, vue: corps.vue || undefined, vetement: corps.vetement || undefined, correction: corps.correction || undefined,
    photo: meta3.photo, photoCode: meta3.code, photoNom: meta3.nom, produit: String(corps.produit || '') });
  if (!lance.ok) return lance.motif === 'prix_change'
    ? { ok: false, motif: 'prix_change', prixReel: lance.prixReel, prixAnnonce: lance.prixAnnonce }
    : { ok: false, motif: lance.motif, detail: lance.detail, budget: lance.budget };
  let rendu = null;
  const fin = ctx.maintenant() + 270000;
  while (ctx.maintenant() < fin) {
    if (!relu) await attendre(3000);
    if (suivi && suivi.arret()) return { ok: false, motif: 'interrompu' };
    const e = await tnbAppel(ctx, 'etat', { id: lance.id });
    if (!e.ok && e.motif !== 'tnb_injoignable') return { ok: false, motif: e.motif || 'tnb_echec', detail: e.detail };
    if (e.ok && e.image) { rendu = e; break; }
    if (relu) await attendre(3000);
  }
  if (!rendu) return { ok: false, motif: 'tnb_delai', detail: 'génération ' + lance.id };
  const emp = /^[0-9a-f]{64}$/.test(String(rendu.empreinte || '')) ? String(rendu.empreinte) : '';
  let couleurCorrigee = null, couleurMotif = '';
  if (suivi) { suivi.pas(1, 'fait'); suivi.pas(2, 'cours'); }
  try {
    let srcCouleur = null;
    for (let essai = 0; essai < 2 && !srcCouleur; essai++) {
      try {
        // une pièce tirée d'un ensemble : la couleur se compare à CETTE pièce, pas à toute la tenue
        if (corps.refCouleur) { srcCouleur = corps.refCouleur; break; }
        const petite = await GN.tnbPreparer(ctx, image, 1600);
        srcCouleur = await PH.detourerIA(ctx, petite.image, meta3); couleurMotif = '';
      } catch (e) { couleurMotif = 'détourage de l’original impossible (' + String((e && (e.motif || e.message)) || e).slice(0, 120) + ')'; }
    }
    const [a, b] = await Promise.all([chargeable(ctx, srcCouleur || image), chargeable(ctx, rendu.image)]);
    const c = await ctx.images.assortirCouleur(a, b);
    if (c && c.err != null) throw new Error(c.err);
    if (c && c.image) { rendu.image = c.image; couleurCorrigee = { avant: c.avant, apres: c.apres }; couleurMotif = ''; }
    else if (c && c.motif && c.motif !== 'deja_fidele') couleurMotif = couleurMotif || COULEUR_REFUS[c.motif] || c.motif;
  } catch (e) { couleurMotif = 'erreur (' + msg(e).slice(0, 120) + ')'; }
  if (suivi) { suivi.pas(2, 'fait'); suivi.pas(3, 'cours'); }
  let png;
  try { png = await PH.detourerIA(ctx, rendu.image, meta3); }
  catch (e) {
    if (corps.fondTransparent) return { ok: false, motif: (e && e.motif) || 'detourage', detail: 'Image générée, mais le détourage a échoué : ' + msg(e) };
    return { ok: true, image: rendu.image, voie: 'tnb', palier, essai: false, largeur: rendu.largeur, hauteur: rendu.hauteur, empreinte: emp, couleurCorrigee, couleurMotif,
      upNote: 'Détourage indisponible : le fond de The New Black est conservé.' };
  }
  // la couleur de l'ambiance (fond uni), lue une fois au relais ; sans elle, un blanc cassé
  if (!ctx.etat.couleursAmbiances || (corps.preset && !ctx.etat.couleursAmbiances[corps.preset])) {   // une ambiance ajoutée depuis : on relit
    ctx.etat.couleursAmbiances = {};
    try { const pr = await appel(ctx, { action: 'presets' }); ((pr && pr.presets) || []).forEach((x) => { if (x.couleur) ctx.etat.couleursAmbiances[x.cle] = '#' + x.couleur; }); } catch (e) {}
  }
  const fond = corps.fondTransparent ? '' : (ctx.etat.couleursAmbiances[corps.preset] || (corps.preset === 'fond-blanc' ? '#FFFFFF' : '#F4F2EE'));
  try {
    // (2026-12-27) le rendu lui-même, sur son fond blanc uni, sert à découper les franges brin par brin
    let surBlanc = ''; try { surBlanc = await chargeable(ctx, rendu.image); } catch (e) {}
    const f = leve(await ctx.images.finirFantome(await chargeable(ctx, png), fond, false, surBlanc));
    /* (2026-12-29, ses captures) les reflets de peau, les taches et l'aplomb, corrigés au poste, sans frais */
    let accord = null;
    if (ctx.images.accorder) try {
      const droit = (!corps.vue || corps.vue === 'face' || corps.vue === 'dos') && !require('../images-controle').estDrape(corps.vetement);
      const a = await ctx.images.accorder(f.image, Object.assign({ droit }, corps.accord));
      if (a && !a.err) { accord = { reflets: a.reflets, angle: a.angle, symetrie: a.symetrie }; if (a.image) f.image = a.image; }
    } catch (e) { /* le rendu reste */ }
    marquerAccordee(ctx, f.image);
    return { ok: true, tnbId: lance.id, image: f.image, voie: 'tnb', palier, essai: false, largeur: f.largeur, hauteur: f.hauteur, transparent: !fond, accord, couleurCorrigee, couleurMotif, empreinte: emp,
      upNote: (corps.finition && (corps.finition.upscale || corps.finition.fond || corps.finition.ombre || corps.finition.lumiere))
        ? 'Vêtement sans mannequin par The New Black : fond uni de l’ambiance ; décor, ombre, lumière et agrandissement IA ne s’appliquent pas à ce traitement.' : '' };
  } catch (e) { return { ok: true, tnbId: lance.id, image: png, voie: 'tnb', palier, essai: false, empreinte: emp }; }
}

/* Le numéro de la dernière génération payée d'une photo (journal du serveur) : { ok, id }. */
const dernierRendu = (ctx, photo, plie, humain) => tnbAppel(ctx, 'dernierRendu', Object.assign({ photo }, plie ? { plie: true } : {}, humain ? { humain: true } : {}));
async function relireRendu(ctx, id) {
  const e = await tnbAppel(ctx, 'etat', { id });
  return e && e.ok && e.image ? { ok: true, image: e.image, tnbId: id, voie: 'tnb' } : { ok: false, motif: (e && e.motif) || 'rendu_expire', detail: (e && e.detail) || '' };
}

module.exports = {
  // le fond des photos de bijou déjà faites pour ce produit ('' : aucune) ; et son passage de la fiche d'import au produit créé
  'studio:fondBijou': async (ctx, cle) => {
    const g = await garde(ctx, 'photos'); if (g) return g;
    // { image, fond, produit } : le bijou déjà payé, reposé sur un autre fond — aucune génération
    if (cle && typeof cle === 'object') {
      const r = FB.renduDe(ctx, cle.image), f = FB.valide(cle.fond); if (FB.VELOURS.indexOf(f) >= 0 || FB.VELOURS.indexOf(FB.connu(ctx, String(cle.produit || ''))) >= 0) return non('buste'); if (!r || !f) return non('rendu_oublie');
      const p = await bijouPoser(ctx, r, f); if (p.ok) { FB.retenir(ctx, { produit: cle.produit }, f); p.fond = f; p.decor = 'bijou_' + f; p.faible = p.contraste != null && p.contraste < FAIBLE; } return p;
    }
    return { ok: true, fond: FB.connu(ctx, String(cle || '')), defaut: FB.DEFAUT };
  },
  'studio:fondLier': async (ctx, x) => { const g = await garde(ctx, 'photos'); if (g) return g; return FB.lier(ctx, x && x.fond, x && x.produit, etiqueter); },
  // le décor des photos portées déjà faites pour cet article (la fiche le propose d'office)
  'studio:decorDe': async (ctx, id) => {
    const g = await garde(ctx, 'photos'); if (g) return g;
    const DC = require('../decors'), decor = DC.dernierDecor(ctx, id);
    return { ok: true, decor, photo: decor ? DC.referenceProduit(ctx, id, decor) : '' };
  },
  'studio:presets': async (ctx) => {
    const g = await garde(ctx, 'photos'); if (g) return g;
    const r = await appel(ctx, { action: 'presets' });
    if (r && r.ok) r.peutEcrire = !!(await ctx.droit('photos:edit'));
    return r;
  },
  'studio:compte': async (ctx) => {
    const g = await garde(ctx, 'photos'); if (g) return g;
    return appel(ctx, { action: 'compte' });
  },
  // Le prix d'un lot vient du RELAIS (lui seul sait combien d'appels une voie demande).
  'studio:estimer': async (ctx, saisie) => {
    const g = await garde(ctx, 'photos'); if (g) return g;
    const s = saisie || {};
    const est = await appel(ctx, {
      action: 'estimer',
      geste: String(s.geste || 'fantome'),
      palier: ['pro', 'ultra'].indexOf(String(s.palier || '')) >= 0 ? String(s.palier) : 'standard',
      preset: String(s.preset || ''),
      finition: s.finition || {},
      options: s.options || {},
      nb: Math.max(1, parseInt(s.nb, 10) || 1),
      defroisser: !!s.defroisser,
    });
    // le mannequin virtuel : la couleur ramenée à l'original (deux isolements) fait partie du prix affiché
    if (est && est.ok && s.geste === 'humain') { const n = require('../decors').COUT_COULEUR * Math.max(1, parseInt(s.nb, 10) || 1);
      ['coutMin', 'coutMax'].forEach((k) => { if (est[k] != null) est[k] = Math.round((Number(est[k]) + n) * 10000) / 10000; }); }
    return est;
  },
  /* pont.js studioPhototheque : la page de la photothèque (photos.js _photosDonnees, tri récent) réduite à la grille :
     id, nom, l'ADRESSE de l'aperçu ; `total` = ce que la recherche a retenu. */
  'studio:phototheque': async (ctx, saisie) => {
    const g = await garde(ctx, 'photos'); if (g) return g;
    try {
      const s = saisie || {};
      const page = Math.max(0, parseInt(s.page, 10) || 0);
      const taille = Math.min(120, Math.max(10, parseInt(s.taille, 10) || 60));
      PH.oublierMemoire(ctx);
      const { items, charge } = PH.lire(ctx.magasin);
      const ix = PH.indexFiches(D.produits(ctx.magasin));
      const arr = PH.filtrer(items, String(s.q || ''), 'recent');
      const t2 = Math.max(1, Math.min(500, taille));
      const pages = Math.max(1, Math.ceil(arr.length / t2));
      const p2 = Math.max(0, Math.min(pages - 1, page));
      const photos = arr.slice(p2 * t2, p2 * t2 + t2).map((x) => PH.ligne(x, ix))
        .map((p) => ({ id: p.id, nom: p.nom || p.code || '', apercu: p.apercu || '', enAttente: !!p.enAttente }));
      return { ok: true, charge, total: arr.length, page, taille, photos };
    } catch (e) { return echec(e); }
  },
  /* photos.js _photosExplorerCoeur : la photothèque FILTRABLE (filtres cumulés, traitement fait ou pas, fond, lot) ; les
     identifiants de TOUT le résultat voyagent (« tout sélectionner »), et de quoi garnir les menus. */
  'studio:explorer': async (ctx, saisie) => {
    const g = await garde(ctx, 'photos'); if (g) return g;
    try {
      const s = saisie || {};
      PH.oublierMemoire(ctx);
      const { items, charge } = PH.lire(ctx.magasin);
      const ix = PH.indexFiches(D.produits(ctx.magasin));
      let arr = PH.filtrer(items, s.q || '', s.tri || 'recent').map((x) => PH.ligne(x, ix));
      const filtres = (Array.isArray(s.filtres) ? s.filtres : []).filter(Boolean);
      if (filtres.length) arr = arr.filter((p) => filtres.every((f) => explTient(p, f)));
      const sans = String(s.sansTraitement || '');
      if (sans && PH.TRAITEMENTS[sans]) arr = arr.filter((p) => (p.faits || []).indexOf(sans) < 0);
      const avec = String(s.avecTraitement || '');
      if (avec && PH.TRAITEMENTS[avec]) arr = arr.filter((p) => (p.faits || []).indexOf(avec) >= 0);
      const fond = String(s.fond || '');
      if (fond) arr = arr.filter((p) => String(p.fond || '') === fond);
      const lot = String(s.lot || '');
      if (lot) arr = arr.filter((p) => String(p.lotId || '') === lot);
      const taille = Math.min(500, Math.max(10, parseInt(s.taille, 10) || 60));
      const page = Math.max(0, parseInt(s.page, 10) || 0);
      return {
        ok: true, charge, peutModifier: !!(await ctx.droit('photos:edit')),
        total: items.length, trouvees: arr.length,
        page, taille, pages: Math.max(1, Math.ceil(arr.length / taille)),
        photos: arr.slice(page * taille, page * taille + taille),
        tousLesIds: arr.map((p) => p.id),
        marques: { annulables: arr.filter((p) => p.annulable).map((p) => p.id), lies: arr.filter((p) => p.lieId).map((p) => p.id),
          enRetard: arr.filter((p) => p.produitEnRetard).map((p) => p.id) },
        filtres: Object.entries(EXPL_FILTRES).map(([cle, nom]) => ({ cle, nom })),
        traitements: Object.entries(PH.TRAITEMENTS).map(([cle, t]) => ({ cle, nom: t.libelle })),
        fonds: [...new Set(items.map((x) => x.bgKey).filter(Boolean))],
        lots: [...new Map(items.filter((x) => x.lotId).map((x) => [x.lotId, { cle: x.lotId, nom: x.lotNom || x.lotId }])).values()],
      };
    } catch (e) { return echec(e); }
  },
  // Les vignettes des cases AFFICHÉES, par petits paquets (photos.js _photosVignettesCoeur).
  'studio:vignettes': async (ctx, saisie) => {
    const g = await garde(ctx, 'photos'); if (g) return g;
    try { return await PH.vignettes(ctx, saisie || {}); } catch (e) { return echec(e); }
  },
  'studio:ouvrir': (ctx, etat) => ouvrirStudio(ctx, etat),
  // Chercher un produit : le CODE-BARRES d'une variante gagne ; sinon nom et SKU (deux caractères, huit fiches au plus).
  'studio:produits': async (ctx, q) => {
    const d0 = await stuDroit(ctx); if (d0) return d0;
    const t = String(q || '').trim();
    let prods = []; try { prods = (D.produits(ctx.magasin) || []).filter((p) => p && !p._preview); } catch (e) { prods = []; }
    if (!t) return { ok: true, produits: [] };
    const vs = SD.aides(ctx.magasin).varianteDuCode(t, prods);
    if (vs) return { ok: true, exact: true, produits: [stuLigne(vs.p)] };
    if (t.length < 2) return { ok: true, produits: [], court: true };
    const bas = t.toLowerCase();
    return { ok: true, produits: prods.filter((p) => String(p.name || '').toLowerCase().indexOf(bas) >= 0 || String(p.sku || '').toLowerCase().indexOf(bas) >= 0)
      .slice(0, 8).map(stuLigne) };
  },
  'studio:produit': async (ctx, id) => {
    const d0 = await stuDroit(ctx); if (d0) return d0;
    const p = D.produit(ctx.magasin, String(id || ''));
    return p ? { ok: true, produit: stuLigne(p) } : non('introuvable');
  },
  // L'assistant ouvre le Studio POUR un article (enregistré, ou provisoire) : le contexte attend le Studio, détaché.
  'studio:ouvrirPour': async (ctx, c0) => {
    const d0 = await stuDroitFiche(ctx); if (d0) return d0;
    const c = c0 || {};
    const produit = String(c.produit || '');
    if (!produit) return non('produit_absent');
    const st = etatStu(ctx), t = ctx.maintenant();
    st.ctx = { produit, provisoire: !!c.provisoire, nom: String(c.nom || '').slice(0, 160), sku: String(c.sku || '').slice(0, 60),
      devant: String(c.devant || ''), dos: String(c.dos || ''), role: ['devant', 'dos', 'autre'].indexOf(String(c.role)) >= 0 ? String(c.role) : '',
      depuis: t, n: t };
    st.ecoute[produit] = t;
    return ouvrirStudio(ctx, 'detache');
  },
  'studio:contexte': async (ctx) => {
    const d0 = await stuDroit(ctx); if (d0) return d0;
    return { ok: true, contexte: etatStu(ctx).ctx };
  },
  /* L'assistant relève sa boîte aux lettres (et dit qu'il écoute) ; `prevues` : les photos étiquetées pour lui, pas encore
     employées par la fiche, avec une adresse (photos.js _photosPrevuesCoeur — la liste en mémoire, sans relecture). */
  'studio:retours': async (ctx, cle, opts) => {
    const d0 = await stuDroitFiche(ctx); if (d0) return d0;
    const k = String(cle || ''); if (!k) return { ok: true, retours: [] };
    etatStu(ctx).ecoute[k] = ctx.maintenant();
    const r = { ok: true, retours: (boiteLire(ctx)[k] || []).slice() };
    if (opts && opts.prevues) {
      const dans = new Set(r.retours.map((x) => x.code));
      const ix = PH.indexFiches(D.produits(ctx.magasin));
      r.prevues = PH.lireAvecMemoire(ctx).items.filter((x) => x.produitPrevu === k && !PH.fichesDe(x, ix).some((f) => String(f.id) === k))
        .map((x) => ({ id: x.id, code: x.code, role: x.role || 'autre', url: /^https?:/.test(String(x.result || x.transparent || x.src)) ? String(x.result || x.transparent || x.src) : '' }))
        .filter((x) => x.url)
        .filter((x) => !dans.has(x.code));
    }
    return r;
  },
  'studio:retourPris': async (ctx, cle, id) => {
    const d0 = await stuDroitFiche(ctx); if (d0) return d0;
    const b = boiteLire(ctx), k = String(cle || '');
    if (b[k]) { b[k] = b[k].filter((x) => x.id !== String(id || '')); if (!b[k].length) delete b[k]; boiteEcrire(ctx, b); }
    return { ok: true };
  },
  // L'article provisoire vient d'être enregistré : sa boîte, son écoute, le contexte et ses étiquettes prennent le vrai id.
  'studio:lierProvisoire': async (ctx, prov, id, nom) => {
    const d0 = await stuDroitFiche(ctx); if (d0) return d0;
    const a = String(prov || ''), b = String(id || '');
    if (!a || !b || !D.produit(ctx.magasin, b)) return non('introuvable');
    const boite = boiteLire(ctx);
    if (boite[a]) { boite[b] = (boite[b] || []).concat(boite[a]); delete boite[a]; boiteEcrire(ctx, boite); }
    const st = etatStu(ctx);
    if (st.ecoute[a]) { st.ecoute[b] = st.ecoute[a]; delete st.ecoute[a]; }
    if (st.ctx && st.ctx.produit === a) { st.ctx.produit = b; st.ctx.provisoire = false; if (nom) st.ctx.nom = String(nom); st.ctx.n = ctx.maintenant(); }
    // photos.js _photosReetiqueterCoeur : chaque photo étiquetée pour l'article provisoire, rangée sous le vrai.
    let n = 0;
    for (const it of PH.lireAvecMemoire(ctx).items.filter((x) => x.produitPrevu === a)) {
      it.produitPrevu = b; if (nom) it.produitPrevuNom = String(nom).slice(0, 160);
      await PH.persister(ctx, it); n++;
    }
    return { ok: true, n };
  },
  /* pont.js studioLogos : la logothèque (les plus récents d'abord, 40 au plus), chaque logo RELU en donnée — un logo
     illisible est écarté, jamais rendu avec une adresse. */
  'studio:logos': async (ctx) => {
    const g = await garde(ctx, 'photos'); if (g) return g;
    let tous = [];
    try { const a = JSON.parse(ctx.magasin.get('elg_logo_library') || '[]'); tous = Array.isArray(a) ? a : []; } catch (e) { tous = []; }
    const liste = tous.slice().sort((a, b) => (b.uploadedAt || 0) - (a.uploadedAt || 0)).slice(0, 40);
    const sortie = [];
    for (const l of liste) {
      const adr = String((l && l.url) || '');
      if (!adr) continue;
      let pix = adr;
      if (adr.indexOf('data:') !== 0) { try { pix = await PE.relireObjet(ctx, adr); } catch (e) { continue; } }
      if (String(pix || '').indexOf('data:') !== 0) continue;
      sortie.push({ id: String(l.id || ''), nom: String(l.name || 'logo'), image: pix });
    }
    return { ok: true, logos: sortie };
  },
  // Le collage du logo : une seule mise en œuvre (celle du traitement en lot) ; les deux images relues en données d'abord.
  'studio:filigraner': async (ctx, saisie) => {
    const g = await garde(ctx, 'photos'); if (g) return g;
    const s = saisie || {};
    if (!s.image) return non('photo_absente');
    if (!s.logo) return { ok: false, motif: 'echec', detail: 'aucun logo choisi' };
    try {
      const image = await PE.relireObjet(ctx, String(s.image || '')), logo = await PE.relireObjet(ctx, String(s.logo || ''));
      return { ok: true, image: await PH.filigraner(ctx, image, logo, s) };
    } catch (e) { return echec(e); }
  },
  /* TRAITER une photo : le mannequin virtuel ou le produit à plat par le relais (photoroom-proxy.php ; la couleur reprise
     sur l'original, sauf pour le mannequin) ; le vêtement SANS MANNEQUIN par The New Black, suivi dans la file des
     Générations (fantomeSuivi). Une photo de la photothèque se résout ICI (le pont ne porte pas ses mégaoctets). */
  'studio:traiter': async (ctx, saisie) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('photos:edit'))) return non('droit');
    const s = saisie || {};
    let image = String(s.image || '');
    if (!image && s.photoId) {
      const r = await studioSource(ctx, s.photoId);
      if (!r.image) return { ok: false, motif: r.motif || 'photo_absente', detail: r.detail || '' };
      image = r.image;
    }
    if (!image) return non('photo_absente');
    if (s.geste === 'bijou') return bijouHD(ctx, image, s);
    const corps = {
      action: 'traiter',
      image,
      geste: (['humain', 'fantome', 'plat'].indexOf(String(s.geste || '')) >= 0) ? s.geste : 'fantome',
      apercu: !!s.apercu,
    };
    if (s.preset === 'transparent') s.fondTransparent = true;
    // (2026-12-28, « le décor aussi professionnel ») « pro » : un décor de catalogue tiré par le relais (tnb-proxy.php TNB_DECORS_PRO)
    else if (s.preset && !(s.preset === 'pro' && s.geste === 'humain')) corps.preset = String(s.preset);
    if (s.finition && typeof s.finition === 'object') corps.finition = s.finition;
    if (s.options && typeof s.options === 'object') corps.options = s.options;
    if (s.interieur) corps.interieur = String(s.interieur);
    if (s.photo) corps.photo = String(s.photo);
    if (s.photoCode) corps.photoCode = String(s.photoCode);
    if (s.photoNom) corps.photoNom = String(s.photoNom);
    if (s.fondTransparent) corps.fondTransparent = true;
    if (s.defroisser) corps.defroisser = true;
    // (2026-12-20) L'ANGLE de la photo d'origine (cote, trois_quarts, dos) : The New Black la refait EN GARDANT cet angle
    // (2026-12-22) le Studio et la fiche disent le RÔLE de la photo : « dos » donne son angle, le nom du produit dit la pièce
    if (['cote', 'trois_quarts', 'dos'].indexOf(String(s.vue || '')) >= 0) corps.vue = String(s.vue);
    else if (!s.vue && String(s.role || '') === 'dos') corps.vue = 'dos';
    if (/^[A-Za-z0-9_-]{8,80}$/.test(String(s.tnbId || ''))) corps.tnbId = String(s.tnbId);
    if (s.correction) corps.correction = String(s.correction).slice(0, 400);
    if (!s.vetement && s.produitNom && s.produitNom !== 'Importation de photos') {
      // (2026-12-28, sa capture : une écharpe au nom mal lu traitée en vêtement, un dos inventé) un nom qui ne dit pas la pièce : ses mesures, puis sa description
      const pf = s.produit ? D.produit(ctx.magasin, String(s.produit)) : null, mv = pf && pf.mesuresVetement && pf.mesuresVetement.type;
      const en = pieceEn(s.produitNom, mv === 'foulard' ? 'foulard' : '', pf && pf.description);
      if (en) corps.vetement = (en + ' (' + String(s.produitNom).trim() + ')').slice(0, 260); }
    if (s.vetement) corps.vetement = String(s.vetement).slice(0, 260);   // (2026-12-20) ce qu'est la pièce : un châle n'est pas un gilet
    /* = pont.js studioTraiter. (2026-12-04) FICHES D'ENSEMBLE, lot 2 : le mannequin virtuel porte TOUTES les pièces — la face des pièces 2 et 3
       part avec la principale, dans la MÊME génération (product_images de The New Black). Données locales seulement. */
    if (corps.geste === 'humain' && Array.isArray(s.imagesEnsemble)) {
      const ie = s.imagesEnsemble.map(String).filter((x) => /^data:image\/[a-z0-9.+-]+;base64,/i.test(x)).slice(0, 2);
      // (2026-12-28) une pièce perdue en route : rien ne part (la génération, payée, aurait inventé le bas)
      if (ie.length !== Math.min(2, s.imagesEnsemble.length)) return non('ensemble_piece_illisible');
      if (ie.length) corps.imagesEnsemble = ie;
    }
    if (corps.geste === 'humain' && Array.isArray(s.pieces) && s.pieces.length > 1) { corps.pieces = piecesEn(s.pieces); delete corps.vetement; }
    // (2026-12-29) une photo de côté part avec le DEVANT du même vêtement : sans lui, fermeture, col et poches étaient inventés
    if (corps.geste === 'humain' && !corps.tnbId && Array.isArray(s.autresVues) && s.autresVues.length) {
      corps.autresVues = [];
      for (const a of s.autresVues.slice(0, Math.max(0, 2 - (corps.imagesEnsemble || []).length))) {
        let im = ''; try { im = await ctx.images.versJpeg(await chargeable(ctx, a && a.image)); } catch (e) { im = ''; }
        if (!/^data:image\//.test(String(im || ''))) return { ok: false, motif: 'echec', detail: 'la photo de face de ce vêtement est illisible ; rien n’a été lancé' };
        corps.autresVues.push({ image: im, vue: String(a.vue || 'face') });
      }
    }
    corps.palier = ['pro', 'ultra'].indexOf(String(s.palier || '')) >= 0 ? String(s.palier) : 'standard';
    if (s.prixAnnonce != null && isFinite(Number(s.prixAnnonce))) corps.prixAnnonce = Number(s.prixAnnonce);
    if (corps.geste === 'fantome') return fantomeSuivi(ctx, image, corps, s);
    const DC = require('../decors'), humain = corps.geste === 'humain';
    let decor = '';
    if (humain) {
      const o = corps.options = Object.assign({}, corps.options || {}), d = String(o.decor || '');
      const art = { produit: s.produit, sku: s.produitSku, nom: s.produitNom };
      if (DC.DECORS[d] != null) decor = d;
      else if (DC.AUTRES[d]) o.decor = DC.AUTRES[d];
      else if (/_auto$/.test(d) || ((!d || d === 'pro') && !corps.preset)) { decor = DC.decorProduit(ctx, art, d); if (decor) o.decor = decor; }
      if (!('tirageDecor' in o)) { const c0 = s.produitSku || s.produit || s.produitNom; if (c0) o.tirageDecor = DC.graine(c0); }
      // la même personne, au même endroit, que les photos déjà faites de cet article
      if (s.modeleRef && s.modeleLieu === false) corps.modeleLieu = false;
      const ref = s.modeleRef || (s.memeModele !== false && decor ? DC.referenceProduit(ctx, s.produit, decor) : '');
      if (ref) { try { corps.modeleRef = await ctx.images.versJpeg(await chargeable(ctx, ref)); } catch (e) { corps.modeleRef = ''; }
        if (!/^data:image\//.test(String(corps.modeleRef || ''))) return { ok: false, motif: 'echec', detail: 'la photo qui sert de modèle pour ce vêtement est illisible ; rien n’a été lancé' }; }
      if (corps.prixAnnonce != null) corps.prixAnnonce = Math.max(0, Math.round((corps.prixAnnonce - DC.COUT_COULEUR) * 10000) / 10000);
    }
    // (2026-12-28, sa capture : « préparation » du début à la fin) où en est le mannequin virtuel, pour le pourcentage sur la photo
    const suit = humain && corps.photo ? (ctx.etat.avanceMq = ctx.etat.avanceMq || {}) : null, t0 = ctx.maintenant();
    if (suit) suit[corps.photo] = { phase: 'generation', t0 };
    // (2026-12-29) tnbId : le rendu DÉJÀ PAYÉ est relu, seule la couleur est refaite — aucune génération
    const r = humain && corps.tnbId ? await relireRendu(ctx, corps.tnbId) : await appel(ctx, corps);
    if (suit && r && r.ok) { ctx.etat.dureeMq = Math.round(((ctx.etat.dureeMq || 45000) + (ctx.maintenant() - t0)) / 2); suit[corps.photo] = { phase: 'couleur', t0: ctx.maintenant() }; }
    if (humain && r && r.motif === 'prix_change' && r.prixReel != null) r.prixReel = Math.round((Number(r.prixReel) + DC.COUT_COULEUR) * 10000) / 10000;
    if (humain && r && r.ok && r.image) {
      if (decor) r.decor = decor;
      try {
        const sources = []; for (const u of [image].concat(corps.imagesEnsemble || [])) sources.push(await chargeable(ctx, u));
        const c = await DC.couleurMannequin(ctx, sources, await chargeable(ctx, r.image), corps.pieces || [corps.vetement || ''], { photo: corps.photo || '', code: corps.photoCode || '', nom: corps.photoNom || '' }, corps.accord);
        r.coutCouleur = c.cout; if (c.corrigee || c.accorde) r.image = c.image; if (c.corrigee) r.couleurCorrigee = c.corrigee; if (c.motif) r.couleurMotif = COULEUR_REFUS[c.motif] || c.motif;
      } catch (e) { r.couleurMotif = msg(e); }
    }
    if (r && r.ok && r.image && corps.geste !== 'humain') {
      try {
        const [a, b] = await Promise.all([chargeable(ctx, image), chargeable(ctx, r.image)]);
        const c = await ctx.images.couleurFidele(a, b);
        if (c && c.image) { r.image = c.image; r.couleurCorrigee = c.gains; }
      } catch (e) { /* l'image du relais reste */ }
    }
    return r;
  },
  /* (2026-12-28) LE RENDU D'UN ENSEMBLE, REGARDÉ : toutes les pièces y sont-elles, fidèles ? (≈ 1 ¢ ; un regard raté n'empêche rien) */
  'studio:verifierEnsemble': async (ctx, x) => {
    const d0 = await stuDroit(ctx); if (d0) return d0;
    const s = x || {}, P = Array.isArray(s.pieces) ? s.pieces.slice(0, 3) : [];
    if (!s.image || P.length < 2 || !Array.isArray(s.sources) || s.sources.length < 1) return non('photo_absente');
    try {
      const petites = []; for (const u of s.sources.slice(0, 3)) petites.push(await ctx.images.versJpeg(await chargeable(ctx, u)));
      const apres = await ctx.images.versJpeg(await chargeable(ctx, s.image)), noms = P.map((q) => String(q.nom || q.type || ''));
      const r = await require('./import-photos-studio').interne.regardHumain(ctx, petites, apres, { seule: '', total: P.length, noms }, s.cadrage === 'rapproche');
      if (!r.ok) return r;
      const v = r.v, n = v.piecesPresentes == null ? P.length : Math.min(P.length, v.piecesPresentes);
      return { ok: true, n, total: P.length, bon: n >= P.length && !v.partieManquante && !v.ajoutInvente && !v.anomalie && v.couleurFidele, resume: v.resume, ou: v.ou };
    } catch (e) { return echec(e); }
  },
  /* La COULEUR du vêtement dans deux images et l'écart (ΔE en Lab ; écart de TEINTE en degrés, la lumière à part). La
     référence est mesurée SEULE, le résultat cherché autour d'elle. Une image déjà accordée : fidèle. */
  'studio:teinte': async (ctx, x) => {
    const d0 = await stuDroit(ctx); if (d0) return d0;
    const a = String((x && x.image) || ''), b = String((x && x.reference) || '');
    if (!a || !b) return non('photo_absente');
    if (estAccordee(ctx, a)) return { ok: true, meme: true, deltaE: 0, dejaAccordee: true };
    try {
      const vs = await couleurDe(ctx, b); if (!vs) return non('reference_illisible');
      const vr = await couleurDe(ctx, a, vs.c); if (!vr) return non('vetement_introuvable');
      const L1 = coulLab(vr.c), L2 = coulLab(vs.c), e = ecartTeinte(vr.c, vs.c);
      return { ok: true, resultat: vr.c, reference: vs.c, deltaE: Math.round(Math.hypot(L1[0] - L2[0], L1[1] - L2[1], L1[2] - L2[2]) * 10) / 10,
        teinte: e.teinte, meme: e.meme };
    } catch (e) { return echec(e); }
  },
  // HARMONISER : la couleur du vêtement du résultat ramenée sur celle de la référence (gains bornés, fond épargné).
  'studio:harmoniser': async (ctx, x) => {
    const d0 = await stuDroit(ctx); if (d0) return d0;
    const a = String((x && x.image) || ''), b = String((x && x.reference) || '');
    if (!a || !b) return non('photo_absente');
    if (estAccordee(ctx, a)) return { ok: true, image: a, dejaAccordee: true };
    try {
      const vs = await couleurDe(ctx, b); if (!vs) return non('reference_illisible');
      const h = leve(await ctx.images.harmoniser(await chargeable(ctx, a), vs.c));
      if (!h || h.nul) return non('vetement_introuvable');
      return { ok: true, image: h.image, gains: h.gains, avant: h.avant, reference: vs.c };
    } catch (e) { return echec(e); }
  },
  /* PLACER DANS LA FICHE : la photo rangée (étiquetée) puis déposée dans la boîte aux lettres de la fiche ; `envoye` :
     'assistant' (il écoute — moins de 7 s), 'fiche' (sa fenêtre vient d'être ouverte) ou 'etiquete' (article provisoire). */
  'studio:placer': async (ctx, x) => {
    const d0 = await stuDroit(ctx); if (d0) return d0;
    const c = x || {}, produit = String(c.produit || ''), role = ['devant', 'dos', 'autre'].indexOf(String(c.role)) >= 0 ? String(c.role) : 'autre';
    if (!produit) return non('produit_absent');
    const etq = { produit, produitNom: String(c.produitNom || ''), role, decor: FB.duDecor(c.decor) ? String(c.decor) : '' };
    let code = String(c.code || '');
    if (!code) {
      const r = await enregistrer(ctx, { image: c.image, nom: c.nom || ('studio-' + role), produit, produitNom: etq.produitNom, role, decor: etq.decor, cadrer: etq.decor && etq.decor !== 'bijou_blanc' ? false : undefined });
      if (!r || !r.ok) return r || non('echec');
      code = r.code;
    }
    const e = await etiqueter(ctx, code, etq);
    if (!e || !e.ok) return e || non('echec');
    if (!e.url) return { ok: false, motif: 'depot', detail: 'la photo n’a pas encore atteint le stockage — réessayez dans un instant' };
    const boite = boiteLire(ctx), t = ctx.maintenant();
    (boite[produit] = boite[produit] || []).push({ id: 'r' + t.toString(36) + ctx.aleatoire().toString(36).slice(2, 5), code, url: e.url, role, ts: t });
    boiteEcrire(ctx, boite);
    if (ctx.maintenant() - (etatStu(ctx).ecoute[produit] || 0) < 7000) return { ok: true, code, envoye: 'assistant' };
    if (D.produit(ctx.magasin, produit)) { try { await ctx.effets.ouvrirFenetre('produit', produit); } catch (er) {} return { ok: true, code, envoye: 'fiche' }; }
    return { ok: true, code, envoye: 'etiquete' };
  },
  'studio:enregistrer': (ctx, saisie) => enregistrer(ctx, saisie),
  /* LES PHOTOS DÉJÀ EN PLACE ramenées au gabarit : principale, galerie (liste ou par angle), photo de chaque couleur — nos
     adresses seulement ; une photo recadrée est déposée et remplace l'adresse ; l'ancienne reste au stockage. */
  'studio:recadrerExistants': async (ctx) => {
    const d0 = await stuDroit(ctx); if (d0) return d0;
    if (!(await ctx.droit('products:edit'))) return non('droit');
    let examinees = 0, recadrees = 0, ignorees = 0, echecs = 0, touches = 0;
    const nouv = async (url) => {
      examinees++;
      try {
        const r = await cadrer(ctx, url);
        if (!r) { ignorees++; return null; }
        const u = await PE.deposer(ctx, r.image, 'products');
        recadrees++;
        return u;
      } catch (e) { echecs++; return null; }
    };
    const estNotre = (u) => typeof u === 'string' && /^https:\/\//.test(u) && /\/(products|phototheque)\//.test(u);
    for (const p of D.produits(ctx.magasin)) {
      const patch = {};
      if (estNotre(p.image)) { const u = await nouv(p.image); if (u) patch.image = u; }
      const ai = p.additionalImages;
      if (Array.isArray(ai)) {
        const out = ai.slice(); let ch = false;
        for (let i = 0; i < out.length; i++) if (estNotre(out[i])) { const u = await nouv(out[i]); if (u) { out[i] = u; ch = true; } }
        if (ch) patch.additionalImages = out;
      } else if (ai && typeof ai === 'object') {
        const out = Object.assign({}, ai); let ch = false;
        for (const cle of Object.keys(out)) if (estNotre(out[cle])) { const u = await nouv(out[cle]); if (u) { out[cle] = u; ch = true; } }
        if (ch) patch.additionalImages = out;
      }
      const cv = p.colorVariants;
      if (cv && typeof cv === 'object') {
        const out = JSON.parse(JSON.stringify(cv)); let ch = false;
        for (const cle of Object.keys(out)) if (out[cle] && estNotre(out[cle].main)) { const u = await nouv(out[cle].main); if (u) { out[cle].main = u; ch = true; } }
        if (ch) patch.colorVariants = out;
      }
      if (Object.keys(patch).length) { PE.produitMaj(ctx, p.id, patch); touches++; }
    }
    return { ok: true, produits: touches, examinees, recadrees, ignorees, echecs };
  },
  'studio:recettes': async (ctx) => {
    const g = await garde(ctx, 'photos'); if (g) return g;
    return { ok: true, recettes: recettesLire(ctx) };
  },
  // Écrase par IDENTIFIANT, sinon par NOM (sans casse) ; 40 recettes au plus.
  'studio:recetteEnregistrer': async (ctx, saisie) => {
    const g = await garde(ctx, 'photos:edit'); if (g) return g;
    const s = saisie || {};
    const nom = String(s.nom || '').trim().slice(0, 60);
    if (!nom) return { ok: false, motif: 'echec', detail: 'un nom est attendu' };
    const liste = recettesLire(ctx);
    const cmp = nom.toLowerCase();
    let i = s.id ? liste.findIndex((x) => String(x.id) === String(s.id)) : -1;
    if (i < 0) i = liste.findIndex((x) => String(x.nom || '').trim().toLowerCase() === cmp);
    if (i < 0 && liste.length >= RECETTES_MAX) return { ok: false, motif: 'echec', detail: 'la limite de ' + RECETTES_MAX + ' recettes est atteinte — retirez-en une' };
    const t = ctx.maintenant();
    const entree = {
      id: (i >= 0 && liste[i].id) ? String(liste[i].id) : ('rc_' + t.toString(36) + ctx.aleatoire().toString(36).slice(2, 7)),
      nom,
      maj: new Date(t).toISOString(),
      r: recetteReglages(s.r),
    };
    if (i >= 0) liste[i] = entree; else liste.push(entree);
    const w = await recettesEcrire(ctx, liste);
    return w.ok ? { ok: true, id: entree.id, recettes: liste } : w;
  },
  'studio:recetteRetirer': async (ctx, saisie) => {
    const g = await garde(ctx, 'photos:edit'); if (g) return g;
    const id = String((saisie || {}).id || '');
    if (!id) return { ok: false, motif: 'echec', detail: 'identifiant attendu' };
    const liste = recettesLire(ctx);
    const reste = liste.filter((x) => String(x.id) !== id);
    if (reste.length === liste.length) return { ok: true, recettes: liste };
    return recettesEcrire(ctx, reste);
  },
};
// outils partagés (non énumérables : ce ne sont pas des opérations)
Object.defineProperty(module.exports, 'interne', { value: { pieceEn, piecesEn, dernierRendu, tnbAppel, fantomeSuivi, etiqueter }, enumerable: false });
