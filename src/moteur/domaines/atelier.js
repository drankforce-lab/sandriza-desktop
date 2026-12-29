'use strict';
/* ══ LE DOMAINE ATELIER (étape 3) — RÉÉCRIT d'après pont.js atelier* ══
   Les cœurs sont ceux du site (atelier-moteur.js, tiré d'atelier.js par tools/atelier-moteur-generer.js) ; ici, la porte
   (session, droit « products »), ce que la fenêtre dessine (résumés, pages), et les rendus The New Black — photo et
   construction 3D — suivis dans la file des Générations (../generations.js). */
const { non } = require('../outils');
const D = require('../donnees');
const SD = require('../site-data');
const PE = require('../produits-ecriture');
const PH = require('../photos-donnees');
const GN = require('../generations');
const C = require('../cabine');
const { atelier } = require('../atelier-env');

const msg = (e) => String((e && e.message) || e);
const echec = (e) => ({ ok: false, motif: 'echec', detail: msg(e) });
// pont.js _atelierGarde : session, droit « products » ; puis l'Atelier du moteur (ses droits lus d'avance).
async function garde(ctx) {
  if (!(await ctx.session())) return { g: non('session') };
  if (!(await ctx.droit('products'))) return { g: non('droit') };
  return { A: await atelier(ctx) };
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// pont.js _atelierLourd : l'estimation du tissu et la vignette (photo échappée, sinon le croquis).
const lourd = (A, m) => ({
  tissu: A.estimerTissu(m.pieces || [], 140),
  vignette: (m.vignettePhoto && /^(https:|data:image\/)/i.test(String(m.vignettePhoto)))
    ? '<img class="vigp" loading="lazy" decoding="async" src="' + esc(String(m.vignettePhoto)) + '" alt="">'
    : (A.croquisVignette ? A.croquisVignette(m) : ''),
});
const leger = (A, m) => ({
  id: m.id, nom: m.nom || '', ref: m.ref || '', categorie: m.categorie || '', etat: m.etat || 'brouillon',
  base: m.base || '', produitId: m.produitId || '', verrouille: !!m.verrou, version: m.version || 1,
  createdAt: m.createdAt || '', updatedAt: m.updatedAt || '', leger: true,
  vignette: lourd(A, m).vignette, vignetteSource: m.vignettePhoto ? (m.vignetteSource || 'moteur') : '',
});
const resume = (A, m) => ({
  id: m.id, nom: m.nom || '', ref: m.ref || '', categorie: m.categorie || '', etat: m.etat || 'brouillon',
  base: m.base || '', options: m.options || {}, tailleBase: m.tailleBase || 'M', tailles: m.tailles || [],
  tableau: m.tableau || {}, aisances: m.aisances || {}, pieces: m.pieces || [], produitId: m.produitId || '',
  notes: m.notes || '', edite: !!m.edite, assemblages: m.assemblages || [], motif: m.motif || null, design3d: m.design3d || null, photo3d: m.photo3d || null, planche: m.planche || null, verrouille: !!m.verrou, verrouDepuis: (m.verrou && m.verrou.depuis) || '', verrouRetire: m.verrouRetire || null, version: m.version || 1,
  versions: (m.versions || []).map((v) => Object.assign({}, v, { restaurable: (m.instantanes || []).some((x) => x.n === v.n) })),
  createdAt: m.createdAt || '', updatedAt: m.updatedAt || '',
  tissu: lourd(A, m).tissu,
  vignette: lourd(A, m).vignette,
  vignetteSource: m.vignettePhoto ? (m.vignetteSource || 'moteur') : '',
  rendusPhoto: m.rendusPhoto || null,
  tnb3d: m.tnb3d || null,
  construction3d: A.etatConstruction3d ? A.etatConstruction3d(m) : null,
});
const bases = (A) => A.BASES.map((b) => ({ cle: b.cle, nom: b.nom, famille: b.famille, categorie: b.categorie, pieces: b.pieces, options: b.options, choix: b.choix || {} }));
const superadmin = (ctx) => { try { const c = ctx.staff ? ctx.staff() : null; return !!(c && String(c.role || '').toLowerCase() === 'superadmin'); } catch (e) { return false; } };
const photosHttps = (p) => [p.image].concat(Array.isArray(p.additionalImages) ? p.additionalImages : []).filter((u) => /^https:/.test(String(u || ''))).slice(0, 8);
// pont.js _atelierCalcul : un calcul pur, une exception devient « echec ».
const calcul = (nom) => async (ctx, saisie) => {
  const { g, A } = await garde(ctx); if (g) return g;
  try { return await A[nom](saisie || {}); } catch (e) { return echec(e); }
};
// pont.js _atelierAppel : une écriture ; la réponse réduite à { ok, id }.
const appelEcrit = (fn) => async (ctx, ...a) => {
  const { g, A } = await garde(ctx); if (g) return g;
  let r;
  try { r = await fn(A, ...a); } catch (e) { return echec(e); }
  if (r && r.ok) return { ok: true, id: r.entree ? r.entree.id : '' };
  return non((r && r.motif) || 'echec');
};

/* photos.js _photoAtelierRangerCoeur : le rendu photo rangé dans la photothèque, étiqueté « Atelier ». */
async function rangerPhotoAtelier(ctx, d) {
  const x = d || {};
  if (!/^data:image\//.test(String(x.image || ''))) return { ok: false, motif: 'image_absente' };
  try {
    const it = await PH.ajouterImage(ctx, String(x.nom || 'Atelier'), String(x.image), PH.octets(String(x.image)), '');
    it.genre = 'atelier';
    await PH.persister(ctx, it);
    return { ok: true, id: it.id, code: it.code, url: /^https?:/.test(String(it.src)) ? it.src : '' };
  } catch (e) { return { ok: false, motif: 'depot', detail: msg(e) }; }
}
const atlImages = (ctx) => (ctx.etat.atlImages || (ctx.etat.atlImages = {}));
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));

// ── le rendu photo (pont.js _atelierSuivre) ──
const ATL_ETAPES = ['Capture de la vue 3D', 'Contrôle du prix', 'Génération chez The New Black', 'Rangement dans la photothèque'];
async function suivreRendu(ctx, g) {
  const fin = ctx.maintenant() + 15 * 60000;
  while (ctx.maintenant() < fin) {
    await attendre(3000);
    if (g.etat !== 'cours' || g._abandon) return;
    const e = await C.tnbAppel(ctx, 'etat', { id: g.tnbId });
    if (g.etat !== 'cours' || g._abandon) return;
    if (!e.ok && e.motif !== 'tnb_injoignable') { await GN.finir(ctx, g, 'echec', e.detail || e.error || e.motif || 'échec'); return; }
    if (e.ok && e.image) {
      GN.etape(ctx, g, 2, 'fait'); GN.etape(ctx, g, 3, 'cours');
      atlImages(ctx)[g.id] = e.image;
      try {
        let d = String(e.image || '');
        if (/^https:\/\//i.test(d)) d = await PE.relireObjet(ctx, d);
        const v = await ctx.images.vignetteAtelier(d);
        if (v && v.image) g.vignetteLocale = v.image;
      } catch (er) {}
      try {
        const ph = await rangerPhotoAtelier(ctx, { image: e.image, nom: g.produitNom });
        if (ph && ph.ok) { g.resultat = ph.url; g.photo = ph.code; }
      } catch (er) {}
      try { if (g.resultat) { const A = await atelier(ctx); await A.rendusPhotoPoserCoeur({ id: g.modeleAtelier, angle: g.angle || 'face', url: g.resultat, style: g.rendu, version: g.version }); } } catch (er) {}
      GN.etape(ctx, g, 3, 'fait');
      await GN.finir(ctx, g, 'fini', 'Rendu photo prêt' + (g.photo ? ' · rangé ' + g.photo + ' dans la photothèque' : '') + '.');
      return;
    }
  }
  if (g.etat === 'cours') await GN.finir(ctx, g, 'echec', 'The New Black n’a pas rendu l’image en 15 minutes.');
}

// ── la construction 3D (pont.js _atelier3dSuivre) : sans mannequin, puis Image to 3D, puis le poste ──
const ATL3_ETAPES = [['Capture de la vue de face', 2], ['Contrôle du prix et des barrières', 2], ['Sans mannequin chez The New Black', 40],
  ['Modèle 3D chez The New Black', 150], ['Téléchargement du modèle', 8], ['Allègement, matière et orientation de face', 45], ['Dépôt', 5], ['Posé sur le modèle', 2]];
async function suivre3d(ctx, g) {
  const fin = ctx.maintenant() + 25 * 60000;
  while (ctx.maintenant() < fin) {
    await attendre(3500);
    if (g.etat !== 'cours' || g._abandon) return;
    if (!g.tnbId3d) {
      const e = await C.tnbAppel(ctx, 'etat', { id: g.tnbId });
      if (g.etat !== 'cours' || g._abandon) return;
      if (!e.ok && e.motif !== 'tnb_injoignable') { await GN.finir(ctx, g, 'echec', 'Sans mannequin : ' + (e.detail || e.error || e.motif || 'échec')); return; }
      if (!(e.ok && e.image)) continue;
      GN.etape(ctx, g, 2, 'fait'); GN.etape(ctx, g, 3, 'cours');
      atlImages(ctx)[g.id] = e.image;
      try { await rangerPhotoAtelier(ctx, { image: e.image, nom: g.produitNom + ' · sans mannequin' }); } catch (er) {}
      const r = await C.tnbAppel(ctx, 'atelier3d', { image: e.image, modele: g.nomModele || '', prixAnnonce: Number(g.prix3d),
        modeleId: g.modeleAtelier, source: g.tnbId });
      if (g.etat !== 'cours' || g._abandon) return;
      if (!r || !r.ok) { await GN.finir(ctx, g, 'echec', 'Image to 3D : ' + ((r && (r.error || r.detail || r.motif)) || 'échec') + ' (le sans-mannequin, déjà payé, est dans la photothèque).'); return; }
      g.tnbId3d = r.id; g.cout = +((Number(g.cout) || 0) + (Number(r.cout) || 0)).toFixed(3); GN.sauver(ctx);
      try { const A = await atelier(ctx); await A.modele3dDepenseCoeur({ id: g.modeleAtelier, cout: Number(r.cout) || 0, version: g.version, gen: g.id }); } catch (er) {}
      continue;
    }
    const e = await C.tnbAppel(ctx, 'etat', { id: g.tnbId3d });
    if (g.etat !== 'cours' || g._abandon) return;
    if (!e.ok && e.motif !== 'tnb_injoignable') { await GN.finir(ctx, g, 'echec', 'Image to 3D : ' + (e.detail || e.error || e.motif || 'échec')); return; }
    if (!(e.ok && e.glb)) continue;
    GN.etape(ctx, g, 3, 'fait'); GN.etape(ctx, g, 4, 'cours');
    if (!ctx.effets || !ctx.effets.modele3dPresent || !(await ctx.effets.modele3dPresent())) { await GN.finir(ctx, g, 'echec', 'Cette version de l’application ne sait pas traiter le modèle 3D.'); return; }
    const jeton = 'a' + g.id.replace(/[^A-Za-z0-9]/g, '').slice(0, 40) + 'x';
    GN.etape(ctx, g, 4, 'fait'); GN.etape(ctx, g, 5, 'cours');
    let t = null;
    try { t = await ctx.effets.modele3d('atelier', jeton, e.glb, atlImages(ctx)[g.id] || ''); } catch (er) { t = null; }
    if (g.etat !== 'cours' || g._abandon) return;
    if (!t || !t.ok || !t.glb) { await GN.finir(ctx, g, 'echec', 'Traitement du modèle : ' + ((t && t.detail) || 'échec')); return; }
    GN.etape(ctx, g, 5, 'fait'); GN.etape(ctx, g, 6, 'cours');
    let url = '';
    try { url = await PE.deposerSiDonnee(ctx, t.glb, 'atelier'); } catch (er) { url = ''; }
    if (!/^https:/.test(String(url || ''))) { await GN.finir(ctx, g, 'echec', 'Dépôt du modèle impossible.'); return; }
    GN.etape(ctx, g, 6, 'fait'); GN.etape(ctx, g, 7, 'cours');
    const A = await atelier(ctx);
    const p = await A.modele3dPoserCoeur({ id: g.modeleAtelier, url, version: g.version, cout: g.cout,
      empreintes: g.empreintes || null, orientation: t.orientation, uniformite: t.uniformite, couleur: g.couleur || '' });
    if (!p || !p.ok) { await GN.finir(ctx, g, 'echec', 'Le modèle de l’Atelier a refusé l’aperçu 3D.'); return; }
    GN.etape(ctx, g, 7, 'fait');
    g.modele = url;
    if (t.vignette) g.vignetteLocale = t.vignette;
    await GN.finir(ctx, g, 'fini', 'Aperçu 3D construit (' + Math.round((t.octets || 0) / 1024) + ' Ko, tourné de ' + Math.round(t.orientation || 0)
      + '° pour faire face' + (t.uniformite != null ? ', uniformité ΔE ' + String(t.uniformite).replace('.', ',') : '') + ') — affiché dans la vue 3D de l’Atelier.');
    return;
  }
  if (g.etat === 'cours') await GN.finir(ctx, g, 'echec', 'The New Black n’a pas rendu le modèle en 25 minutes.');
}
// La reprise d'après un redémarrage (pont.js, au chargement) : les suivis de l'Atelier repartent (l'identifiant est gardé).
GN.surReprise = (ctx, l) => {
  l.forEach((g) => { if (g.genre === 'atelier' && GN.active(g) && g.tnbId) setTimeout(() => { suivreRendu(ctx, g); }, 6000); });
  l.forEach((g) => { if (g.genre === 'atelier3d' && GN.active(g) && (g.tnbId || g.tnbId3d)) setTimeout(() => { suivre3d(ctx, g); }, 6000); });
};

module.exports = {
  /* La bibliothèque : { leger } → la PAGE de résumés légers (tri, filtres, recherche) ; sinon tout, avec les produits. */
  'atelier:donnees': async (ctx, f) => {
    const { g, A } = await garde(ctx); if (g) return g;
    const commun = {
      categories: require('../donnees').avecCategories(A.CATEGORIES), etats: A.ETATS, options: A.OPTIONS,
      mesures: A.MESURES, tailles: A.TAILLES, standard: A.tableauStandard(), aisances: A.AISANCES,
      tissus: A.TISSUS,
    };
    const droits = { peutAjouter: !!(await ctx.droit('products:add')), peutModifier: !!(await ctx.droit('products:edit')), peutSupprimer: !!(await ctx.droit('products:delete')) };
    if (f && typeof f === 'object' && f.leger) {
      const tous = A.getModeles().slice().sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
      const cat = String(f.categorie || ''), et = String(f.etat || '');
      const vue = tous.filter((m) => (!cat || m.categorie === cat) && (!et || (m.etat || 'brouillon') === et)
        && !(f.sansArchive && !et && m.etat === 'archive') && SD.qTient(f.q, m.nom, m.ref));
      const triCle = { nom: (m) => String(m.nom || '').toLowerCase(), ref: (m) => String(m.ref || '').toLowerCase(),
        type: (m) => { const b = A.BASES.find((x) => x.cle === m.base); return String((b && b.nom) || m.base || '').toLowerCase(); },
        cree: (m) => String(m.createdAt || ''), version: (m) => Number(m.version) || 1 }[String(f.tri || '')];
      if (triCle) {
        const sens = Number(f.sens) > 0 ? 1 : -1;
        vue.sort((a, b) => { const x = triCle(a), y = triCle(b); return (x < y ? -1 : x > y ? 1 : 0) * sens; });
      } else if (Number(f.sens) > 0) vue.reverse();
      const pg = SD.couper(vue, f, 24); const lignes = pg.lignes; delete pg.lignes;
      return Object.assign({ ok: true }, pg, { modeles: lignes.map((m) => leger(A, m)), nbModeles: tous.length, leger: true, bases: bases(A) }, commun, droits, { superadmin: superadmin(ctx) });
    }
    let produits = [];
    try { produits = D.produits(ctx.magasin).map((p) => ({ id: p.id, nom: p.name || '', categorie: p.category || '', photos: photosHttps(p) })); } catch (e) { produits = []; }
    return Object.assign({ ok: true,
      modeles: A.getModeles().slice().sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))).map((m) => resume(A, m)),
      bases: bases(A) }, commun, { produits }, droits, { superadmin: superadmin(ctx) });
  },
  'atelier:modele': async (ctx, id) => {
    const { g, A } = await garde(ctx); if (g) return g;
    const m = (A.getModeles() || []).find((x) => String(x.id) === String(id || ''));
    if (!m) return non('introuvable');
    return { ok: true, modele: resume(A, m) };
  },
  // Les produits CHERCHÉS (nom, SKU), `max` au plus (20, plafonné à 50), avec leurs photos https.
  'atelier:produits': async (ctx, f) => {
    const { g } = await garde(ctx); if (g) return g;
    const o = (f && typeof f === 'object') ? f : { q: f };
    const max = Math.max(1, Math.min(50, parseInt(o.max, 10) || 20));
    let ps = []; try { ps = D.produits(ctx.magasin) || []; } catch (e) { ps = []; }
    const out = []; let trouves = 0;
    for (const p of ps) {
      if (!p || (o.id && String(p.id) !== String(o.id)) || (!o.id && !SD.qTient(o.q, p.name, p.sku))) continue;
      trouves++;
      if (out.length < max) out.push({ id: p.id, nom: p.name || '', categorie: p.category || '', photos: photosHttps(p) });
    }
    return { ok: true, lignes: out, trouves };
  },
  'atelier:apercu': calcul('apercuCoeur'),
  'atelier:analyser': calcul('analyserCoeur'),
  'atelier:preparer': calcul('preparerCoeur'),
  'atelier:graduer': calcul('graduerCoeur'),
  'atelier:egaliser': calcul('egaliserCoeur'),
  'atelier:exporter': calcul('exporterCoeur'),
  'atelier:apercu3d': calcul('apercu3dCoeur'),
  'atelier:motifControler': calcul('motifControlerCoeur'),
  'atelier:motifExporter': calcul('motifExporterCoeur'),
  'atelier:croquis': calcul('croquisCoeur'),
  'atelier:depuisPhoto': calcul('photoPatronCoeur'),
  'atelier:motifDetourer': async (ctx, url, tolerance) => {
    const { g, A } = await garde(ctx); if (g) return g;
    try { return await A.motifDetourerCoeur(url, tolerance); } catch (e) { return echec(e); }
  },
  'atelier:motifImage': async (ctx, dataUrl) => {
    const { g, A } = await garde(ctx); if (g) return g;
    try { return await A.motifImageCoeur(dataUrl); } catch (e) { return echec(e); }
  },
  'atelier:ecrire': appelEcrit((A, s) => A.modeleEcrireCoeur(s || {})),
  'atelier:dupliquer': appelEcrit((A, id, nip) => A.modeleDupliquerCoeur(id, nip)),
  'atelier:supprimer': appelEcrit((A, id, nip) => A.modeleSupprimerCoeur(id, nip)),
  'atelier:restaurer': appelEcrit((A, id, n, nip) => A.modeleRestaurerCoeur(id, n, nip)),
  'atelier:verrou': appelEcrit((A, s) => A.modeleVerrouCoeur(s || {})),
  // Les rendus 3D vers la fiche produit liée (droit de modifier les fiches).
  'atelier:envoyerFiche': async (ctx, saisie) => {
    const { g, A } = await garde(ctx); if (g) return g;
    if (!(await ctx.droit('products:edit'))) return non('droit');
    try { return await A.envoyerFicheCoeur(saisie || {}); } catch (e) { return echec(e); }
  },
  // La vignette d'un modèle : { ok, garde, source } (la réaliste choisie peut être gardée par le site).
  'atelier:vignette': async (ctx, saisie) => {
    const { g, A } = await garde(ctx); if (g) return g;
    let r;
    try { r = await A.vignetteCoeur(saisie || {}); } catch (e) { return echec(e); }
    if (r && r.ok) return { ok: true, garde: !!r.garde, source: r.source || '' };
    return non((r && r.motif) || 'echec');
  },
  'atelier:rendrePhoto': async (ctx, saisie) => {
    const { g, A } = await garde(ctx); if (g) return g;
    try { return await A.rendrePhotoCoeur(saisie || {}); } catch (e) { return echec(e); }
  },
  // ── les rendus The New Black (dans la file des Générations) ──
  'atelier:renduPrix': async (ctx) => { const { g } = await garde(ctx); if (g) return g; return C.tnbAppel(ctx, 'atelierPrix', {}); },
  'atelier:modele3dPrix': async (ctx) => { const { g } = await garde(ctx); if (g) return g; return C.tnbAppel(ctx, 'atelier3dPrix', {}); },
  'atelier:renduTnb': async (ctx, saisie) => {
    const { g: g0 } = await garde(ctx); if (g0) return g0;
    if (!(await ctx.droit('photos:edit'))) return non('droit');
    const x = saisie || {};
    const rendu = ['porte', 'fantome', 'plat'].indexOf(String(x.rendu)) >= 0 ? String(x.rendu) : '';
    if (!rendu) return non('rendu_inconnu');
    if (!/^data:image\/(jpeg|png|webp);base64,/.test(String(x.image || ''))) return non('photo_absente');
    const palier = ['standard', 'pro', 'ultra'].indexOf(String(x.palier)) >= 0 ? String(x.palier) : 'standard';
    const maintenant = ctx.maintenant();
    const g = { id: GN.idNeuf(ctx, maintenant), genre: 'atelier', rendu, palier,
      produit: '', produitNom: 'Atelier · ' + String(x.nom || 'modèle').slice(0, 120) + ({ dos: ' · dos', tq: ' · 3/4' }[String(x.angle)] || ''),
      modeleAtelier: String(x.id || ''),
      par: await GN.parQui(ctx),
      etat: 'cours', phase: 'atelier', debut: maintenant, cout: 0, etapeCourante: 1,
      dureeEstimee: palier === 'ultra' ? 90 : (palier === 'pro' ? 60 : 35),
      etapes: ATL_ETAPES.map((l, i) => ({ lib: l, etat: i === 0 ? 'fait' : 'att', t0: i === 0 ? maintenant : 0, t1: i === 0 ? maintenant : 0 })) };
    const liste = GN.charger(ctx); liste.push(g); GN.etape(ctx, g, 1, 'cours');
    const angle = ['face', 'dos', 'tq'].indexOf(String(x.angle)) >= 0 ? String(x.angle) : 'face';
    g.angle = angle; g.version = Number(x.version) || 1;
    const r = await C.tnbAppel(ctx, 'atelier', { image: String(x.image), rendu, palier, genre: x.genre === 'homme' ? 'homme' : 'femme',
      modele: String(x.nom || ''), angle, prixAnnonce: Number(x.prixAnnonce) });
    if (!r || !r.ok) {
      if (r && r.motif === 'prix_change') { liste.splice(liste.indexOf(g), 1); GN.sauver(ctx); return r; }
      await GN.finir(ctx, g, 'echec', (r && (r.detail || r.error || r.motif)) || 'échec');
      return r || non('echec');
    }
    g.tnbId = r.id; g.cout = Number(r.cout) || 0;
    GN.etape(ctx, g, 1, 'fait'); GN.etape(ctx, g, 2, 'cours');
    suivreRendu(ctx, g);
    return { ok: true, id: g.id, cout: g.cout };
  },
  /* CONSTRUIRE l'aperçu 3D d'un modèle : les barrières (modèle enregistré à cette version, déjà construit sauf
     « Reconstruire », plafond des 24 h, une à la fois) — rejouées au serveur avant tout appel payant. */
  'atelier:modele3dLancer': async (ctx, saisie) => {
    const { g: g0, A } = await garde(ctx); if (g0) return g0;
    if (!(await ctx.droit('photos:edit'))) return non('droit');
    const x = saisie || {};
    if (!/^data:image\/(jpeg|png|webp);base64,/.test(String(x.image || ''))) return non('photo_absente');
    if (!ctx.effets || !ctx.effets.modele3dPresent || !(await ctx.effets.modele3dPresent())) return non('version_coquille');
    const id = String(x.id || ''), m = A.getModele ? A.getModele(id) : null;
    if (!m) return non('introuvable');
    const version = Number(m.version) || 1;
    if (Number(x.version) !== version) return { ok: false, motif: 'non_enregistre', version };
    const liste = GN.charger(ctx);
    const deja = liste.find((y) => y.genre === 'atelier3d' && y.modeleAtelier === id && GN.active(y));
    if (deja) return { ok: true, id: deja.id, deja: true };
    if (m.tnb3d && Number(m.tnb3d.version) === version && !x.reconstruire) {
      return { ok: false, motif: 'deja_construit', version, cout: Number(m.tnb3d.cout) || 0, le: m.tnb3d.le || '' };
    }
    const ec = A.etatConstruction3d ? A.etatConstruction3d(m) : null;
    if (ec && ec.plafondAtteint) return { ok: false, motif: 'plafond', plafond: ec.plafond, recentes: ec.recentes, total: ec.total };
    const maintenant = ctx.maintenant();
    const g = { id: GN.idNeuf(ctx, maintenant), genre: 'atelier3d',
      produit: '', produitNom: 'Atelier 3D · ' + String(m.nom || x.nom || 'modèle').slice(0, 120), nomModele: String(m.nom || ''),
      modeleAtelier: id, version, prix3d: Number(x.prix3d), couleur: String(x.couleur || '').slice(0, 20),
      empreintes: A.empreintesRendu3d ? A.empreintesRendu3d(m) : null,
      par: await GN.parQui(ctx),
      etat: 'cours', phase: 'atelier', debut: maintenant, cout: 0, etapeCourante: 1, dureeEstimee: 150, palier: 'standard',
      etapes: ATL3_ETAPES.map((l, i) => ({ lib: l[0], d: l[1], etat: i === 0 ? 'fait' : 'att', t0: i === 0 ? maintenant : 0, t1: i === 0 ? maintenant : 0 })) };
    liste.push(g); GN.etape(ctx, g, 1, 'cours');
    const r = await C.tnbAppel(ctx, 'atelier3dFantome', { image: String(x.image), modele: String(m.nom || ''), vetement: String(x.vetement || ''),
      prixAnnonce: Number(x.prixAnnonce), modeleId: id, version, reconstruire: !!x.reconstruire });
    if (!r || !r.ok) {
      if (r && r.motif === 'plafond' && r.budget) r.motif = 'plafond_mensuel';
      if (r && r.motif === 'plafond_3d') r.motif = 'plafond';
      if (r && ['prix_change', 'non_enregistre', 'deja_construit', 'plafond', 'en_cours', 'introuvable', 'serveur_indisponible', 'plafond_mensuel'].indexOf(r.motif) >= 0) {
        liste.splice(liste.indexOf(g), 1); GN.sauver(ctx); return r;
      }
      await GN.finir(ctx, g, 'echec', (r && (r.detail || r.error || r.motif)) || 'échec');
      return r || non('echec');
    }
    g.tnbId = r.id; g.cout = Number(r.cout) || 0;
    try { await A.modele3dDepenseCoeur({ id, cout: g.cout, version, gen: g.id }); } catch (er) {}
    GN.etape(ctx, g, 1, 'fait'); GN.etape(ctx, g, 2, 'cours');
    suivre3d(ctx, g);
    return { ok: true, id: g.id, cout: g.cout, total: Number(r.total) || 0 };
  },
  'atelier:renduResultat': async (ctx, id) => {
    const { g: g0 } = await garde(ctx); if (g0) return g0;
    const g = GN.charger(ctx).find((x) => x.id === String(id || ''));
    if (!g) return non('introuvable');
    return { ok: true, etat: g.etat, image: atlImages(ctx)[g.id] || '', url: g.resultat || '', photo: g.photo || '', message: g.message || '', angle: g.angle || 'face' };
  },
};
