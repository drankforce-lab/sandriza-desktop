'use strict';
/* ══ DOMAINE PRODUIT (étape 1) ══ Porté de assets/js/pont.js, opération par opération — mêmes contrôles, mêmes motifs,
   mêmes appels au serveur (prouvé par tools/parite/produit.js). */
const { non } = require('../outils');
const D = require('../donnees');
const ECR = require('../ecritures');

// pont.js _ajustementCalcul (+ _AJ_ORDRE) : le sens des retours « taille incorrecte » d'un produit.
const AJ_ORDRE = ['XXXS', 'XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', 'XXXL', '3XL', '4XL'];
function ajustementCalcul(produit, demandes, seuil) {
  const pid = String((produit && produit.id) || '');
  const tailles = ((produit && produit.sizes) || []).map((x) => String(x).trim().toUpperCase());
  const rang = (t) => {
    const u = String(t || '').trim().toUpperCase();
    if (!u) return null;
    const i = tailles.indexOf(u);
    if (i >= 0 && tailles.length > 1) return i;
    const j = AJ_ORDRE.indexOf(u);
    if (j >= 0) return j;
    const n = parseFloat(u.replace(',', '.'));
    return isFinite(n) ? n : null;
  };
  const sansAccents = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const motifTaille = (m) => ['taille incorrecte', 'wrong size'].includes(sansAccents(m).trim());
  const RE_PETIT = /\btrop (petit|petite|serre|serree|etroit|etroite|court|courte|juste)\b|\btoo (small|tight|short)\b|\bruns small\b/;
  const RE_GRAND = /\btrop (grand|grande|large|ample|long|longue)\b|\btoo (big|large|loose|long)\b|\bruns (big|large)\b/;
  let total = 0, petit = 0, grand = 0;
  (Array.isArray(demandes) ? demandes : []).forEach((r) => {
    if (!r || !motifTaille(r.reason)) return;
    const art = (r.items || []).find((it) => it && String(it.productId) === pid);
    if (!art) return;
    total++;
    let sens = null;
    const x = r.exchange;
    if (x && String(x.productId || pid) === pid && x.size && art.size) {
      const a = rang(art.size), b = rang(x.size);
      if (a != null && b != null && a !== b) sens = b > a ? 'petit' : 'grand';
    }
    if (!sens) {
      const c = sansAccents(r.description);
      const p1 = RE_PETIT.test(c), g1 = RE_GRAND.test(c);
      if (p1 !== g1) sens = p1 ? 'petit' : 'grand';
    }
    if (sens === 'petit') petit++; else if (sens === 'grand') grand++;
  });
  const s = Math.max(1, parseInt(seuil, 10) || 3);
  const fort = Math.max(petit, grand);
  const suggestion = (total >= s && fort > 0 && petit !== grand && fort / total >= 0.6) ? (petit > grand ? 'petit' : 'grand') : null;
  return { total, petit, grand, seuil: s, suggestion };
}
const droitProduits = async (ctx) => (await ctx.droit('products')) || (await ctx.droit('inventory'));

const { histFmt, histLisible } = require('../produits-format');
const CLES = require('../cles.json');
// pont.js _entrees / _journal
const entrees = (mg, r) => (Array.isArray(r && r.entries) ? r.entries : []).map((e) => ({
  ts: e.ts,
  par: String(e.by || ''),
  changements: (Array.isArray(e.changes) ? e.changes : []).map((c0) => {
    const c = histLisible(mg, c0) || c0;
    return { libelle: String(c.label == null ? '' : c.label), avant: String(c.old == null ? '' : c.old), apres: String(c.new == null ? '' : c.new) };
  }),
}));
const journalProduit = async (ctx, id, mode) => {
  if (!(await ctx.session())) return non('session');
  if (!(await droitProduits(ctx))) return non('droit');
  const pid = String(id || '');
  if (!pid) return { ok: true, entrees: [] };
  try {
    const r = await ctx.turso('product_history', { mode: mode === 'tout' ? 'list' : 'recent', pid });
    return { ok: true, entrees: entrees(ctx.magasin, r) };
  } catch (e) {
    return { ok: false, motif: 'reseau', detail: String((e && e.message) || 'erreur') };
  }
};

// pont.js : le brouillon de l'assistant Produit (CLE_BROUILLON, BROUILLON_TTL, _brProfil/_brTout/_brPoser).
const CLE_BROUILLON = 'elg_pf_draft';
const BROUILLON_TTL = 15 * 60 * 1000;
const brProfil = (s) => 'app:' + ((s && s.id) || 'default');
const brTout = (mg) => { try { return JSON.parse(mg.get(CLE_BROUILLON) || '{}') || {}; } catch (e) { return {}; } };
// L'écriture passe par ecrireCle : elg_pf_draft est une clé SYNCHRONISÉE (pf_draft), poussée au serveur comme sur le site.
const brPoser = (ctx, tout) => { try { ECR.ecrireCle(ctx, CLE_BROUILLON, JSON.stringify(tout)); return true; } catch (e) { return false; } };
// pont.js : les vidéos par l'IA (_VID_LS, _vidLire/_vidEcrire, _vidDroit, VIDEO_PRIX).
const VID_LS = 'elg_videos_ia', VIDEO_PRIX = 0.42;
const vidLire = (mg) => { try { const v = JSON.parse(mg.get(VID_LS) || '{}'); return (v && typeof v === 'object') ? v : {}; } catch (e) { return {}; } };
const vidEcrire = (ctx, v) => { try { ECR.ecrireCle(ctx, VID_LS, JSON.stringify(v)); } catch (e) {} };
const vidDroit = async (ctx) => (!(await ctx.session()) ? non('session')
  : (!(await ctx.droit('products:edit')) && !(await ctx.droit('inventory:edit')) && !(await ctx.droit('inventory:add'))) ? non('droit') : null);

/* ══ LA VIDÉO PRODUIT PAR L'IA (pont.js : VIDEO_*, _vidFal, _vidMaj, _vidSonder, _vidArmer) ══
   Le suivi tourne dans le moteur (une minuterie par application) : la vidéo est payée à la soumission, fermer la fiche
   ne doit pas la perdre. Une seule ronde à la fois ; chaque mise à jour relit la liste et ne touche que SON produit. */
const VIDEO_MODELE = 'fal-ai/kling-video/v3/standard/image-to-video';
const VIDEO_CONSIGNE = 'Professional fashion e-commerce product video. Keep the garment EXACTLY as in the photo: same colours, print,'
  + ' fabric, texture, cut and details. Gentle, natural motion only: the fabric sways softly as if in a light breeze, with a slow,'
  + ' smooth camera push-in. If a person wears the garment, she moves subtly and naturally (a small turn, a relaxed pose). Keep the'
  + ' same background and lighting. No text, no logo, no watermark, no extra garments or accessories.';
const VIDEO_NEGATIF = 'blur, distort, low quality, colour change, different garment, extra clothing, text, watermark, logo, deformed hands';
const vidFal = async (ctx, corps) => {
  try {
    const r = await ctx.post('fal-proxy.php', Object.assign({ modele: VIDEO_MODELE }, corps));
    return r.json || { ok: false, error: 'HTTP ' + r.status };
  } catch (e) { return { ok: false, motif: 'injoignable', error: String((e && e.message) || e) }; }
};
const vidMaj = (ctx, pid, fn) => { const v = vidLire(ctx.magasin); if (!v[pid]) return; fn(v[pid]); vidEcrire(ctx, v); };
const VID = { minuterie: null, enCours: false, ctx: null };
async function vidSonder() {
  if (VID.enCours || !VID.ctx) return;
  VID.enCours = true;
  // Dans l'application, chaque ronde reprend un contexte FRAIS (le stockage a pu changer entre-temps) ; au banc, le même.
  let ctx = VID.ctx;
  try { if (ctx.renouveler) ctx = await ctx.renouveler(); } catch (e) { ctx = VID.ctx; }
  try {
    const v0 = vidLire(ctx.magasin); let actives = 0;
    for (const pid of Object.keys(v0)) {
      const t = v0[pid]; if (!t || t.etat !== 'en_cours') continue;
      actives++;
      if (!t.etatUrl) {
        if (ctx.maintenant() - (t.depuis || 0) > 3 * 60000) vidMaj(ctx, pid, (x) => { x.etat = 'echec'; x.erreur = 'lancement interrompu (rien de facturé si fal.ai ne l’a pas reçu)'; });
        continue;
      }
      const e = await vidFal(ctx, { file: 'etat', url: t.etatUrl });
      if (!e.ok) continue;
      const st = String(e.etat || '').toUpperCase();
      if (st === 'FAILED' || st === 'ERROR') { vidMaj(ctx, pid, (x) => { x.etat = 'echec'; x.erreur = 'fal.ai a échoué (rien n’est facturé)'; }); continue; }
      if (st !== 'COMPLETED') {
        if (ctx.maintenant() - (t.depuis || 0) > 30 * 60000) vidMaj(ctx, pid, (x) => { x.etat = 'echec'; x.erreur = 'délai dépassé chez fal.ai'; });
        else vidMaj(ctx, pid, (x) => { x.position = e.position; });
        continue;
      }
      const r = await vidFal(ctx, { file: 'video', url: t.resultatUrl, produit: pid });
      if (r.ok && r.url) { vidMaj(ctx, pid, (x) => { x.etat = 'prete'; x.url = r.url; x.octets = r.octets || 0; x.fini = ctx.maintenant(); }); continue; }
      if (r.motif === 'video_absente') continue;
      vidMaj(ctx, pid, (x) => {
        x.essaisRap = (x.essaisRap || 0) + 1;
        if (x.essaisRap >= 10) { x.etat = 'echec'; x.erreur = String(r.error || r.motif || 'échec') + ' — la vidéo est payée : réessayez plus tard (Réessayer le rapatriement).'; x.rapatriable = true; }
      });
    }
    if (!actives && VID.minuterie) { clearInterval(VID.minuterie); VID.minuterie = null; }
  } finally { VID.enCours = false; try { if (ctx.fermer) await ctx.fermer(); } catch (e) {} }
}
const vidArmer = (ctx) => {
  VID.ctx = ctx;
  if (!VID.minuterie) { VID.minuterie = setInterval(() => { vidSonder().catch(() => {}); }, 8000); if (VID.minuterie.unref) VID.minuterie.unref(); }
};

const OPS = {
  /* pont.js produitVideoLancer : produit, image (https ou data:), prix AFFICHÉ, forcer. Réservé AVANT l'envoi. */
  'produit:videoLancer': async (ctx, produit, image, prix, forcer) => {
    const g = await vidDroit(ctx); if (g) return g;
    const pid = String(produit || ''); if (!pid) return non('produit');
    const img = String(image || '');
    if (!(/^https:\/\//i.test(img) || /^data:image\//i.test(img))) return non('photo_absente');
    const v = vidLire(ctx.magasin);
    if (v[pid] && v[pid].etat === 'en_cours') return non('deja_en_cours');
    v[pid] = { etat: 'en_cours', depuis: ctx.maintenant(), cout: VIDEO_PRIX };
    vidEcrire(ctx, v);
    const j = await vidFal(ctx, Object.assign({ geste: 'video_produit', produit: pid, forcer: !!forcer },
      (prix != null && isFinite(Number(prix))) ? { prixAnnonce: Number(prix) } : {},
      { entree: { start_image_url: img, prompt: VIDEO_CONSIGNE, negative_prompt: VIDEO_NEGATIF } }));
    if (j.ok && j.etat_url && j.resultat_url) {
      const v2 = vidLire(ctx.magasin);
      v2[pid] = { etat: 'en_cours', id: String(j.id || ''), etatUrl: j.etat_url, resultatUrl: j.resultat_url, depuis: ctx.maintenant(), cout: VIDEO_PRIX };
      vidEcrire(ctx, v2); vidArmer(ctx);
      return { ok: true, etat: 'en_cours' };
    }
    { const v3 = vidLire(ctx.magasin); if (v3[pid] && !v3[pid].etatUrl) { delete v3[pid]; vidEcrire(ctx, v3); } }
    if (j.avertir) return { ok: false, motif: 'avertir', deja: j.deja || 0, dejaCout: j.deja_cout || 0 };
    if (j.limite) return { ok: false, motif: 'limite' };
    if (j.motif === 'prix_change') return { ok: false, motif: 'prix_change', prixReel: j.prixReel, prixAnnonce: j.prixAnnonce };
    return { ok: false, motif: String(j.motif || 'fal'), detail: String(j.error || '').slice(0, 200) };
  },
  // pont.js produitVideoReessayer : réessayer le rapatriement d'une vidéo PAYÉE.
  'produit:videoReessayer': async (ctx, produit) => {
    const g = await vidDroit(ctx); if (g) return g;
    const pid = String(produit || '');
    let ok = false;
    vidMaj(ctx, pid, (x) => { if (x.etat === 'echec' && x.rapatriable && x.resultatUrl) { x.etat = 'en_cours'; x.essaisRap = 0; x.erreur = ''; x.depuis = ctx.maintenant(); ok = true; } });
    if (!ok) return non('echec');
    vidArmer(ctx);
    return { ok: true, etat: 'en_cours' };
  },
  // pont.js produitContexte : tout ce que la fiche affiche avant la saisie (listes, couleurs, entretien, fibres, droits).
  // (2026-12-27) les tailles offertes selon la section — à part de produit:contexte, comparé mot pour mot à l'ancien moteur
  'produit:taillesSections': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await droitProduits(ctx))) return non('droit');
    return { ok: true, sections: D.taillesParSection(ctx.magasin) };
  },
  'produit:contexte': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await droitProduits(ctx))) return non('droit');
    const mg = ctx.magasin;
    let meta = { sizes: [], genres: [], ageGroups: [], styles: [], customColors: {}, colorCodes: {}, labels: [] };
    try { meta = D.invMeta(mg) || meta; } catch (e) {}
    const cats = CLES.CAT_LABELS;
    let couleurs = [];
    try { couleurs = (D.nomsCouleurs(mg) || []).map((nom) => ({ nom, libelle: nom, hex: D.couleurHex(mg, nom) || '', code: (meta.colorCodes || {})[nom] || '' })); } catch (e) { couleurs = []; }
    let entrepots = [], guides = [], fournisseurs = [], etiquettes = [];
    try { entrepots = (D.entrepots(mg) || []).map((w) => ({ id: w.id, nom: [w.code, w.reference].filter(Boolean).join(' — ') || w.id })); } catch (e) {}
    let modesPhoto = {};
    try { (D.categoriesInventaire(mg) || []).forEach((c) => { if (c && c.catKey) modesPhoto[c.catKey] = (c.photoMode === 'standard') ? 'standard' : 'angles'; }); } catch (e) { modesPhoto = {}; }
    let couleursAuto = {};
    try { (D.categoriesInventaire(mg) || []).forEach((c) => { if (c && c.catKey) couleursAuto[c.catKey] = (c.aiColorGen !== false); }); } catch (e) { couleursAuto = {}; }
    try { guides = (D.guidesTailles(mg) || []).map((g) => ({ id: g.id, nom: g.name || g.id })); } catch (e) {}
    try {
      fournisseurs = (D.fournisseurs(mg) || []).filter((f) => f && f.active !== false).map((f) => ({ id: f.id, nom: f.name }))
        .sort((a, b) => String(a.nom).localeCompare(String(b.nom), 'fr'));
    } catch (e) {}
    try { etiquettes = (meta.labels || []).map((l) => ({ cle: 'lbl:' + l.key, libelle: l.label || l.key })); } catch (e) {}
    return {
      ok: true,
      categories: Object.entries(cats).map(([cle, libelle]) => ({ cle, libelle })),
      tailles: (meta.sizes || []).map(String),
      couleurs, guides, entrepots, fournisseurs, etiquettes, modesPhoto, couleursAuto,
      vuesAngles: ['devant', 'derriere', 'coteG', 'coteD', 'autres'],
      genres: (meta.genres || []).map((g) => ({ cle: g.key, libelle: g.label })),
      groupesAge: (meta.ageGroups || []).map((g) => ({ cle: g.key, libelle: g.label })),
      styles: (meta.styles || []).map((g) => ({ cle: g.key, libelle: g.label })),
      seuilDefaut: (() => { try { return D.seuilStockDefaut(mg); } catch (e) { return 3; } })(),
      entretien: CLES.ENTRETIEN.map((c) => Object.assign({}, c)),
      entretienGroupes: CLES.ENTRETIEN_GROUPES.map((g) => Object.assign({}, g)),
      entretienModeles: CLES.ENTRETIEN_MODELES.map((m) => ({ cle: m.cle, fr: m.fr, en: m.en, codes: m.codes.slice() })),
      motsFibres: CLES.MOTS_FIBRES.map((f) => ({ cle: f.cle, mots: f.mots.slice() })),
      peutAjouter: (await ctx.droit('products:add')) || (await ctx.droit('inventory:add')),
      peutModifier: (await ctx.droit('products:edit')) || (await ctx.droit('inventory:edit')),
    };
  },

  // pont.js produitChangements / produitHistorique
  'produit:changements': (ctx, id) => journalProduit(ctx, id, 'recent'),
  'produit:historique': (ctx, id) => journalProduit(ctx, id, 'tout'),

  // pont.js produitBrouillonLire / Ecrire / Jeter
  'produit:brouillonLire': async (ctx) => {
    const s = await ctx.session(); if (!s) return non('session');
    const tout = brTout(ctx.magasin), cle = brProfil(s), d = tout[cle] || null;
    if (!d) return { ok: true, brouillon: null };
    const age = ctx.maintenant() - (d.ts || 0);
    if (age > BROUILLON_TTL) { delete tout[cle]; brPoser(ctx, tout); return { ok: true, brouillon: null }; }
    return { ok: true, brouillon: d, ilYaMin: Math.max(1, Math.round(age / 60000)) };
  },
  'produit:brouillonEcrire': async (ctx, brouillon) => {
    const s = await ctx.session(); if (!s) return non('session');
    if (!(await ctx.droit('products:add')) && !(await ctx.droit('inventory:add'))) return non('droit');
    const d = (brouillon && typeof brouillon === 'object') ? brouillon : null;
    if (!d) return non('echec');
    const tout = brTout(ctx.magasin); tout[brProfil(s)] = d;
    return brPoser(ctx, tout) ? { ok: true } : non('quota');
  },
  'produit:brouillonJeter': async (ctx) => {
    const s = await ctx.session(); if (!s) return non('session');
    const tout = brTout(ctx.magasin); delete tout[brProfil(s)]; brPoser(ctx, tout);
    return { ok: true };
  },

  // pont.js produitVideoEtat / produitVideoOublier
  'produit:videoEtat': async (ctx, produit) => {
    const g = await vidDroit(ctx); if (g) return g;
    const t = vidLire(ctx.magasin)[String(produit || '')];
    if (!t) return { ok: true, etat: 'aucune', prix: VIDEO_PRIX };
    return { ok: true, etat: t.etat, url: t.url || '', erreur: t.erreur || '', rapatriable: !!t.rapatriable, position: t.position == null ? null : t.position,
      depuis: t.depuis || 0, prix: VIDEO_PRIX };
  },
  'produit:videoOublier': async (ctx, produit) => {
    const g = await vidDroit(ctx); if (g) return g;
    const v = vidLire(ctx.magasin), pid = String(produit || '');
    if (v[pid] && v[pid].etat === 'en_cours') return non('deja_en_cours');
    delete v[pid]; vidEcrire(ctx, v);
    return { ok: true };
  },

  /* pont.js produitPhotosVerrou : le verrou des photos d'un produit (une génération 3D en cours ici ou sur un autre poste).
     La file des générations est celle du moteur (../generations.js : chargée une fois, gardée en mémoire, comme _gens). */
  'produit:photosVerrou': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    const produit = String(id || '');
    if (!produit) return { ok: true, verrou: null };
    // la file des générations de CE poste (le moteur la tient : ../generations.js)
    const gens = require('../generations').charger(ctx);
    const local = gens.find((x) => x.genre === '3d' && x.produit === produit && x.etat === 'cours');
    if (local) return { ok: true, verrou: { par: local.par, etape: (local.etapeCourante + 1) + '/' + local.etapes.length + ' · ' + local.etapes[local.etapeCourante].lib, ici: true, id: local.id } };
    let r = null;
    try { r = await ctx.turso('gen_verrou_liste', { produits: [produit] }); }
    catch (e) { r = { ok: false, erreur: (e && e.message) || 'hors ligne' }; }
    const v = r && r.ok && r.verrous ? r.verrous[produit] : null;
    return { ok: true, verrou: v ? { par: v.par || '', etape: v.etape || '', ici: false } : null };
  },

  // pont.js produitLire. La référence de la fiche (détection d'un conflit à l'enregistrement) est gardée par le moteur.
  'produit:lire': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await droitProduits(ctx))) return non('droit');
    if (!id) return { ok: true, fiche: null };
    let p = null;
    try { p = D.produit(ctx.magasin, String(id)) || null; } catch (e) { p = null; }
    if (!p) return non('introuvable');
    try { ctx.etat.basesProduits = ctx.etat.basesProduits || {}; ctx.etat.basesProduits[String(p.id)] = JSON.parse(JSON.stringify(p)); ctx.etat.ouvertLe = ctx.etat.ouvertLe || {}; ctx.etat.ouvertLe[String(p.id)] = ctx.maintenant(); } catch (e) {}
    return { ok: true, fiche: p };
  },

  // pont.js produitSku : « null » n'est pas une erreur, il dit qu'aucun code n'est configuré pour la catégorie.
  // (2026-12-28) `id` : une fiche existante garde le sien si la catégorie porte le même code, sinon en reçoit un nouveau (D.skuPour).
  'produit:sku': async (ctx, categorie, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await droitProduits(ctx))) return non('droit');
    let code = null;
    try { code = D.prochainSku(ctx.magasin, String(categorie || '')); } catch (e) { code = null; }
    const p = id ? D.produit(ctx.magasin, String(id)) : null;
    if (p) return { ok: true, sku: D.skuPour(ctx.magasin, p, String(categorie || '')), configure: !!code };
    return { ok: true, sku: code || '', configure: !!code };
  },

  // pont.js produitModeles
  'produit:modeles': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('products:edit')) && !(await ctx.droit('inventory:edit')) && !(await ctx.droit('inventory:add'))) return non('droit');
    let modeles = [];
    try { modeles = JSON.parse(ctx.magasin.get('elg_model_photos') || '[]'); } catch (e) { modeles = []; }
    return { ok: true, cleConfiguree: !!ctx.magasin.get('elg_fal_key'), modeles: modeles.map((m) => ({ id: m.id, nom: m.name || '', image: m.image || '' })) };
  },

  // pont.js produitAjustement : proposer « taille petit / grand » d'après les retours (la liste privée reste ici).
  'produit:ajustement': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await droitProduits(ctx))) return non('droit');
    let p = null;
    try { p = id ? (D.produit(ctx.magasin, String(id)) || null) : null; } catch (e) { p = null; }
    if (!p) return { ok: true, total: 0, petit: 0, grand: 0, seuil: 3, suggestion: null, actuel: '' };
    let demandes = [];
    try { demandes = JSON.parse(ctx.magasin.get('elg_return_requests') || '[]') || []; } catch (e) { demandes = []; }
    let seuil = 3;
    try { seuil = D.politiqueRetours(ctx.magasin).ajustementSeuil || 3; } catch (e) { seuil = 3; }
    return Object.assign({ ok: true, actuel: p.ajustement || '' }, ajustementCalcul(p, demandes, seuil));
  },

  // pont.js produitNip : le NIP des frais. On REFUSE quand on ne sait pas (une panne ne doit pas valoir « valide »).
  'produit:nip': async (ctx, saisi) => {
    if (!(await ctx.session())) return non('session');
    try {
      const r = await ctx.turso('fee_pin_check', { nip: String(saisi == null ? '' : saisi) });
      if (!r || r.ok !== true) {
        if (r && r.motif === 'bloque') return { ok: false, motif: 'bloque', minutes: r.minutes || 1 };
        return { ok: false, motif: 'nip' };
      }
      return { ok: true, valide: !!r.valide, exige: !!r.exige, restant: r.restant };
    } catch (e) {
      return { ok: false, motif: 'nip', detail: (e && e.message) || String(e) };
    }
  },

  // pont.js produitNipExige : savoir si un NIP sera exigé, sans le connaître.
  'produit:nipExige': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    try {
      const r = await ctx.turso('fee_pin_etat', {});
      if (!r || r.ok !== true) return { ok: false, motif: 'nip' };
      return { ok: true, exige: !!r.exige };
    } catch (e) { return { ok: false, motif: 'nip' }; }
  },

  // pont.js produitCouts (+ _coutsLire) : les coûts numériques par article, au journal des appels payants.
  'produit:couts': async (ctx, ids) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('products:view')) && !(await ctx.droit('products:edit')) && !(await ctx.droit('inventory:edit'))) return non('droit');
    const l = (Array.isArray(ids) ? ids : [ids]).map(String).filter(Boolean).slice(0, 500);
    let c = null;
    try {
      const r = await ctx.post('fal-proxy.php?action=couts', { produits: l });
      c = (r.json && r.json.ok) ? (r.json.couts || {}) : null;
    } catch (e) { c = null; }
    if (c === null) return non('echec');
    return { ok: true, couts: c };
  },
};
/* Au démarrage de l'application (main.js, quand ce domaine est basculé) : une vidéo payée et en cours reprend son suivi.
   Non énumérable : ce n'est pas une opération. */
Object.defineProperty(OPS, 'reprendreVideos', { enumerable: false, value: (ctx) => {
  try { if (Object.values(vidLire(ctx.magasin)).some((t) => t && t.etat === 'en_cours')) setTimeout(() => vidArmer(ctx), 5000); } catch (e) {}
} });
module.exports = OPS;
