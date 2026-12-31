'use strict';
/* ══ LA FILE DES GÉNÉRATIONS — RÉÉCRITE d'après pont.js (_gen*, _tnb3d*, generations*) ══════════════════════════════
   Ce qui se génère chez The New Black et se termine au poste, suivi dans un panneau qui suit la personne : l'aperçu 3D
   d'un produit (lancé, sondé à tour de rôle, puis travaillé au poste dans un fil de la coquille : téléchargement,
   recalage, projection, relief, couleur, compression, contrôle, dépôt, pose), et le vêtement sans mannequin du Studio.
   ⚠ LA FILE VIT EN MÉMOIRE (ctx.etat.gen.liste), chargée UNE fois du stockage (sz_generations) puis gardée — comme la page
   (_gens) — et réécrite à chaque changement. Le battement est UNE minuterie par application (2,5 s).
   ⚠ MIGRER N'EST PAS BASCULER : tant que la page garde son propre battement, une seule des deux doit tourner. La bascule
   de ces opérations exigera que la page s'efface (son rattrapage au démarrage, son battement, ses reprises). */
const { non } = require('./outils');
const D = require('./donnees');
const PE = require('./produits-ecriture');
const C = require('./cabine');

const GEN_CLE = 'sz_generations', MAX_TNB = 4, SONDE_MS = 2500, RENOUVELER_MS = 45000, HISTORIQUE = 200;
const SEUIL_CONFORMITE = 0.85, SEUIL_TEINTE = 4, SEUIL_STRUCTURE = 0.15;
const ETAPES = ['Envoi des photos', 'Génération 3D chez The New Black', 'Téléchargement du modèle',
  'Détourage et recalage des photos devant/dos', 'Projection des photos sur le modèle', 'Relief inventé effacé sous les photos',
  'Couleur fidèle', 'Compression', 'Contrôle de conformité', 'Dépôt (R2 et photothèque)', 'Posé sur la fiche'];
const E_DEPOT = 9, E_POSE = 10;
const BRUT3D_JOURS = 30;
const GENRES = ['3d', 'fantome', 'atelier', 'atelier3d'];

const msg = (e) => String((e && e.message) || e);
const G = (ctx) => (ctx.etat.gen || (ctx.etat.gen = { liste: null, tic: null, rang: 0, local: false, rattrapeLe: 0, ctx: null, quota: false }));

/* pont.js _genCharger : la file, chargée une fois du stockage (les genres connus) — puis la mémoire fait foi.
   Au premier chargement, la reprise d'après un redémarrage (pont.js, au chargement de la page) : le travail au poste
   repart du téléchargement ; un « sans mannequin » interrompu par la fermeture est dit en échec. */
function charger(ctx) {
  const st = G(ctx);
  if (st.liste) return st.liste;
  try { const l = JSON.parse(ctx.magasin.get(GEN_CLE) || '[]'); st.liste = (Array.isArray(l) ? l : []).filter((g) => g && GENRES.indexOf(g.genre) >= 0); }
  catch (e) { st.liste = []; }
  // la reprise d'après un redémarrage (pont.js, au chargement de la page) — une file vide n'a rien à reprendre
  if (st.liste.length && reprendre(ctx)) setTimeout(() => demarrer(ctx), 8000);
  return st.liste;
}
function reprendre(ctx) {
  const l = charger(ctx), t = ctx.maintenant();
  l.forEach((g) => { if (active(g) && g.phase === 'local') { g.etapes.forEach((e, i) => { if (i >= 2 && e.etat !== 'att') { e.etat = 'att'; e.t0 = e.t1 = 0; } }); } });
  l.forEach((g) => { if (g.genre === 'fantome' && active(g)) { g.etat = 'echec'; g.fin = t;
    g.etapes.forEach((e) => { if (e.etat === 'cours') { e.etat = 'err'; e.t1 = t; } });
    g.message = 'Interrompu par la fermeture de l’application — le rendu reste visible dans votre compte The New Black.'; } });
  sauver(ctx);
  if (module.exports.surReprise) { try { module.exports.surReprise(ctx, l); } catch (e) {} }   // l'Atelier : ses suivis repartent
  return l.some(active);
}
// pont.js _genSauver : la file entière (sans le drapeau d'abandon, qui ne vit qu'en mémoire).
function sauver(ctx) {
  try { ctx.magasin.set(GEN_CLE, JSON.stringify(charger(ctx).map((g) => Object.assign({}, g, { _abandon: undefined })))); G(ctx).quota = false; return true; }
  catch (e) { return false; }
}
const active = (g) => g.etat === 'cours';
function etape(ctx, g, i, etat) {
  const e = g.etapes[i]; if (!e) return;
  if (etat === 'cours') { e.t0 = ctx.maintenant(); g.etapeCourante = i; }
  if (etat === 'fait' || etat === 'err') e.t1 = ctx.maintenant();
  e.etat = etat;
  sauver(ctx);
}
// data.js genVerrouPrendre / genVerrouRendre : jamais bloquants hors ligne (un refus est RENDU).
async function verrouPrendre(ctx, produit, jeton, genre, et, name) {
  try { return await ctx.turso('gen_verrou_prendre', { produit, jeton, genre: genre || '', etape: et || '', name: name || '' }); }
  catch (e) { return { ok: false, horsLigne: !e.status, erreur: msg(e) || 'hors ligne' }; }
}
async function rendreVerrou(ctx, g) { try { await ctx.turso('gen_verrou_rendre', { produit: g.produit, jeton: g.jeton }); } catch (e) {} }
// pont.js _genVerrou : le nom dit l'étape en cours.
function verrou(ctx, g) {
  const i = g.etapeCourante || 0, e = g.etapes[i];
  return verrouPrendre(ctx, g.produit, g.jeton, g.genre, 'étape ' + (i + 1) + '/' + g.etapes.length + ' · ' + (e ? e.lib : ''), g.par);
}
async function finir(ctx, g, etat, message) {
  g.etat = etat; g.fin = ctx.maintenant(); if (message) g.message = String(message);
  if (etat !== 'fini') g.etapes.forEach((e) => { if (e.etat === 'cours') { e.etat = 'err'; e.t1 = ctx.maintenant(); } });
  sauver(ctx);
  if (g.genre !== '3d') return;
  try { if (ctx.effets && ctx.effets.modele3dPresent && (await ctx.effets.modele3dPresent())) ctx.effets.modele3d('fermer', g.jeton); } catch (e) {}
  await rendreVerrou(ctx, g);
}
const pct = (x) => (x == null ? null : Math.round(Number(x) * 100));
const brutVivant = (ctx, g) => !!(g && g.glbBrut && g.brutLe && ctx.maintenant() - g.brutLe < BRUT3D_JOURS * 86400000);
// pont.js _genPublique : ce que voient les fenêtres (jamais de fichier).
const publique = (ctx, g) => ({
  id: g.id, genre: g.genre, produit: g.produit, produitNom: g.produitNom, par: g.par, etat: g.etat,
  etapes: g.etapes.map((e) => ({ lib: e.lib, etat: e.etat, t0: e.t0 || 0, t1: e.t1 || 0, d: e.d || 0 })),
  etapeCourante: g.etapeCourante || 0, cout: g.cout || 0, debut: g.debut, fin: g.fin || 0, message: g.message || '',
  conformite: g.conformite || null, modele3d: (g.etat === 'fini' || g.etat === 'attente') ? (g.modele || '') : '',
  vignette: g.vignette || g.vignetteLocale || '', imageProduit: g.imageProduit || '', sku: g.sku || '', vu: !!g.vu,
  refaite: !!g.refaite, teinte: g.teinte || null,
  peutRefaire: g.genre === '3d' && !active(g) && g.etat !== 'attente' && g.etat !== 'rejete' && !!g.produit && brutVivant(ctx, g),
  refaireRaison: (g.genre === '3d' && g.etat === 'fini' && !!g.produit && !brutVivant(ctx, g)) ? (g.brutLe ? 'original_supprime' : 'original_absent') : '',
  brutExpireLe: g.brutLe ? g.brutLe + BRUT3D_JOURS * 86400000 : 0,
  palier: g.palier || '',
  /* (2026-12-21, sa capture : la bulle du bas s'affichait encore pour l'importation) le marqueur DISCRET suit
     jusqu'au panneau des tâches, qui l'écarte (aMontrer) — sans lui, la génération de l'importation y paraissait. */
  discret: !!g.discret, photo: g.photo || '',
  dureeEstimee: g.genre === '3d' ? 150 : (g.genre === 'fantome' ? 45 : 30), seuil: pct(SEUIL_CONFORMITE),
});
// pont.js : le jeton d'une génération (g + heure + 12 octets au hasard) et son identifiant.
const jetonNeuf = (ctx) => 'g' + ctx.maintenant().toString(36) + Array.from(ctx.aleaOctets(new Uint8Array(12))).map((b) => b.toString(16).padStart(2, '0')).join('');
const idNeuf = (ctx, t) => 'gen_' + t.toString(36) + ctx.aleatoire().toString(36).slice(2, 6);
// pont.js _verrouNom : prénom.initiale (staff_users), sinon le repli.
function verrouNom(ctx, staffId, repli) {
  try {
    const l = JSON.parse(ctx.magasin.get('elg_staff_users') || '[]');
    const s = (Array.isArray(l) ? l : []).find((x) => x && x.id === staffId);
    if (s) return require('./auteur').nomAffiche(s, repli);
  } catch (e) {}
  return require('./auteur').nomAffiche(null, repli);
}
const parQui = async (ctx) => { const ses = await ctx.session(); return verrouNom(ctx, ses.id, [ses.firstName, ses.lastName].filter(Boolean).join(' ')) || 'vous'; };
const stuUrl = (u) => (typeof u === 'string' && /^https?:/.test(u) ? u : '');
const stuDos = (p) => stuUrl(p.photoDos) || stuUrl(p.additionalImages && !Array.isArray(p.additionalImages) ? p.additionalImages.derriere : '');
const imageProduit = (p) => [p.image].concat(Array.isArray(p.images) ? p.images : []).filter((u) => typeof u === 'string' && /^https?:/.test(u))[0] || '';

// ── l'aperçu 3D chez The New Black ──
async function chargeable(ctx, src) {
  let d = String(src || '');
  if (/^https:\/\//i.test(d)) d = await PE.relireObjet(ctx, d);
  if (!/^data:image\//i.test(d)) throw new Error('photo_format');
  return d;
}
// pont.js _tnbPreparer : JPEG (15 Mo au plus), `cote` px au plus, jamais agrandie ; le format le plus proche.
async function tnbPreparer(ctx, image, cote) {
  const r = await ctx.images.tnbPreparer(await chargeable(ctx, image), cote || 4096);
  if (!r || r.err != null) throw new Error((r && r.err) || 'photo_illisible');
  return r;
}
/* (2026-12-31, sa demande : « pour les bijoux et accessoires la génération 3D doit être fonctionnelle aussi sans dos ») La photo du dos ne part jamais chez
   The New Black : elle sert à la PROJECTION au poste. Un accessoire sans dos saute la projection et garde le modèle tel que construit, allégé et tourné de face. */
const sansDos = (ctx, produit, dos) => { if (dos) return false; const p = D.produit(ctx.magasin, String(produit || '')); return !!p && p.category === 'accessoires'; };
async function tnb3dLancer(ctx, image, produit, forcer, dos, prix) {
  const src = String(image || ''), srcDos = String(dos || '');
  const forme = (v) => /^https:\/\//i.test(v) || /^data:image\/[\w.+-]+;base64,/i.test(v);
  if (!src) return non('photo_absente');
  if (!forme(src)) return non('photo_format');
  const seul = sansDos(ctx, produit, srcDos);
  if (!srcDos && !seul) return non('photo_dos_absente');
  if (!seul && !forme(srcDos)) return non('photo_dos_format');
  if (srcDos === src) return non('photo_dos_identique');
  let a, b;
  try { a = await tnbPreparer(ctx, src, 2048); } catch (e) { return non('photo_format'); }
  if (!seul) try { b = await tnbPreparer(ctx, srcDos, 1024); } catch (e) { return non('photo_dos_format'); }
  const j = await C.tnbAppel(ctx, 'lancer3d', Object.assign(seul ? { sansDos: true } : { dos: b.image }, { devant: a.image, produit: String(produit || ''), forcer: !!forcer },
    (prix != null && isFinite(Number(prix))) ? { prixAnnonce: Number(prix) } : {}));
  if (j.ok) return { ok: true, id: String(j.id || ''), cout: j.cout };
  if (j.motif === 'avertir') return { ok: false, motif: 'avertir', deja: j.deja || 0, dejaCout: j.deja_cout || 0, detail: String(j.error || '') };
  if (j.motif === 'prix_change') return { ok: false, motif: 'prix_change', prixReel: j.prixReel, prixAnnonce: j.prixAnnonce };
  return { ok: false, motif: String(j.motif || 'tnb_erreur'), detail: String(j.detail || j.error || '') };
}
async function tnb3dSuivre(ctx, id) {
  const e = await C.tnbAppel(ctx, 'etat', { id: String(id) });
  if (!e.ok) return { ok: false, motif: e.motif || 'tnb_echec', detail: String(e.detail || e.error || '') };
  if (e.etat !== 'succeeded') return { ok: true, pret: false, etat: String(e.etat || '') };
  if (!e.glb) return non('tnb_erreur');
  return { ok: true, pret: true, glb: String(e.glb), vignette: String(e.vignette || '') };
}

// ── le battement : UN sondage à tour de rôle, le renouvellement des verrous, le travail au poste ──
async function battre() {
  const st0 = BAT.ctx && G(BAT.ctx);
  if (!st0 || BAT.enCours) return;
  BAT.enCours = true;
  let ctx = BAT.ctx;
  try { if (ctx.renouveler) { const c2 = await ctx.renouveler(); if (c2) ctx = c2; } } catch (e) { ctx = BAT.ctx; }
  try {
    const st = G(ctx), liste = charger(ctx);
    const actives = liste.filter((x) => active(x) && x.genre === '3d');
    if (!actives.length) { arreter(); return; }
    if (!(await ctx.session())) return;
    const now = ctx.maintenant();
    actives.forEach((g) => { if (now - (g.verrouLe || 0) > RENOUVELER_MS) { g.verrouLe = now; verrou(ctx, g).catch(() => {}); } });
    const enTnb = actives.filter((g) => g.phase === 'tnb');
    if (enTnb.length) {
      const g = enTnb[st.rang++ % enTnb.length];
      const r = await tnb3dSuivre(ctx, g.tnbId);
      if (g.etat !== 'cours' || g.phase !== 'tnb') return;
      if (!r || !r.ok) {
        if (r && (r.motif === 'tnb_echec' || r.motif === 'cle_absente')) await finir(ctx, g, 'echec', r.detail || r.motif);
        else if (now - g.etapes[1].t0 > 900000) await finir(ctx, g, 'echec', 'The New Black n’a pas fini en 15 minutes.');
        return;
      }
      if (r.pret) { g.glbSource = r.glb; g.phase = 'local'; etape(ctx, g, 1, 'fait'); }
      else if (now - g.etapes[1].t0 > 900000) await finir(ctx, g, 'echec', 'The New Black n’a pas fini en 15 minutes.');
    }
    if (!st.local) {
      const g = actives.find((x) => x.phase === 'local');
      if (g) { st.local = true; poste(ctx, g).catch((e) => finir(ctx, g, 'echec', msg(e))).then(() => { st.local = false; }); }
    }
  } finally { BAT.enCours = false; }
}
const BAT = { minuterie: null, enCours: false, ctx: null };
function demarrer(ctx) {
  BAT.ctx = ctx;
  if (!BAT.minuterie) { BAT.minuterie = setInterval(() => { battre().catch(() => {}); }, SONDE_MS); if (BAT.minuterie.unref) BAT.minuterie.unref(); }
}
function arreter() { if (BAT.minuterie) { clearInterval(BAT.minuterie); BAT.minuterie = null; } }
const arret = (g) => g._abandon || g.etat !== 'cours';

// Une étape au poste : la coquille répond { ok, … } ; un refus arrête la génération en le disant.
async function pas(ctx, g, i, et, a, b) {
  etape(ctx, g, i, 'cours');
  let r = null;
  try { r = await ctx.effets.modele3d(et, g.jeton, a, b); } catch (e) { r = null; }
  if (arret(g)) return null;
  if (!r || !r.ok) { await finir(ctx, g, 'echec', g.etapes[i].lib + ' : ' + ((r && r.detail) || 'échec')); return null; }
  etape(ctx, g, i, 'fait');
  return r;
}
// pont.js _photoPourPoste : JPEG, 1600 px au plus, sur fond blanc (la coquille ne lit pas le WebP).
async function photoPourPoste(ctx, src) {
  const r = await ctx.images.photoPoste(await chargeable(ctx, src));
  if (!r || r.err != null) throw new Error((r && r.err) || 'photo_illisible');
  return r.image;
}
/* photos.js _rendu3dAjouterCoeur : le rendu (modèle + vignette) rangé dans la photothèque, « liée » au produit. */
async function rendu3dAjouter(ctx, x) {
  const PH = require('./photos-donnees');
  if (!/^data:model\/gltf-binary;base64,/.test(String(x.glb || ''))) return { ok: false, motif: 'modele_absent' };
  try {
    const modele = await PE.deposerSiDonnee(ctx, x.glb, 'phototheque');
    const vignette = x.vignette ? await PE.deposerSiDonnee(ctx, x.vignette, 'phototheque') : '';
    const items = PH.lireAvecMemoire(ctx).items;
    const seq = items.reduce((m, y) => { const n = parseInt(String((y && y.code) || '').replace(/[^0-9]/g, ''), 10); return (n > m) ? n : m; }, 0) + 1;
    const t = ctx.maintenant();
    const it = {
      id: 'ph_' + t.toString(36) + '_' + seq, code: 'PH-' + String(seq).padStart(6, '0'),
      name: 'Rendu 3D — ' + String(x.produitNom || x.produit || ''),
      genre: 'rendu3d', src: vignette, transparent: null, result: null, bgKey: '',
      modele3d: modele, conformite: x.conformite || null,
      status: 'liée', fiches: x.produit ? [String(x.produit)] : [], linkedId: String(x.produit || '') || null,
      linkedName: String(x.produitNom || ''), linkedSku: String(x.sku || ''),
      sizeBytes: Number(x.poids) || 0, sizeSrc: Number(x.poids) || 0, empreinte: '',
      lotId: '', lotNom: '', lotSource: 'rendu3d', lotTs: t, ts: t,
    };
    await PH.persister(ctx, it);
    return { ok: true, id: it.id, code: it.code, modele, vignette };
  } catch (e) { return { ok: false, motif: 'depot', detail: msg(e) }; }
}
// Un accessoire sans photo du dos : le modèle est allégé, tourné de face et mesuré d'un coup (modele3d.js, étape « atelier »).
async function posteSansDos(ctx, g) {
  let devant = '';
  try { devant = await photoPourPoste(ctx, g.image); } catch (e) { await finir(ctx, g, 'echec', 'Photo principale illisible.'); return; }
  const r = await pas(ctx, g, 2, 'atelier', g.glbSource, devant); if (!r) return;
  if (!r.glb) { await finir(ctx, g, 'echec', 'Le modèle 3D est vide.'); return; }
  for (let i = 3; i < E_DEPOT; i++) { g.etapes[i].lib = ETAPES[i] + ' — sans objet (une seule photo)'; etape(ctx, g, i, 'fait'); }
  g.poids = r.octets; g.conformite = { devant: null, dos: null, sansDos: true, poids: r.octets };
  etape(ctx, g, E_DEPOT, 'cours');
  try {
    g.modele = await PE.deposerSiDonnee(ctx, r.glb, 'products');
    const ph = await rendu3dAjouter(ctx, { produit: g.produit, produitNom: g.produitNom, sku: g.sku, glb: r.glb, vignette: r.vignette, conformite: g.conformite, poids: r.octets });
    if (ph && ph.ok) { g.photo = ph.code; g.photoId = ph.id; g.vignette = ph.vignette || ''; }
  } catch (e) { await finir(ctx, g, 'echec', 'Dépôt impossible : ' + msg(e)); return; }
  if (arret(g)) return;
  etape(ctx, g, E_DEPOT, 'fait');
  await poser(ctx, g);
}
// Le travail au poste (étapes 3 à 10) — une génération à la fois.
async function poste(ctx, g) {
  if (sansDos(ctx, g.produit, g.dos)) return posteSansDos(ctx, g);
  if (!(await pas(ctx, g, 2, 'telecharger', g.glbSource, g.glbRepli || ''))) return;
  let devant, dos;
  try { devant = await photoPourPoste(ctx, g.image); dos = await photoPourPoste(ctx, g.dos); }
  catch (e) { await finir(ctx, g, 'echec', 'Photos devant/dos illisibles.'); return; }
  const rc = await pas(ctx, g, 3, 'recaler', devant, dos); if (!rc) return;
  g.recalage = rc.recalage;
  if (rc.brut) {
    try {
      const u = await PE.deposerSiDonnee(ctx, rc.brut, 'brut3d');
      let w;
      try { w = await ctx.turso('gen_brut_poser', { produit: g.produit, url: u, tnbId: g.tnbId || '' }); } catch (e) { w = { ok: false, erreur: msg(e) || 'hors ligne' }; }
      if (w && w.ok) { g.glbBrut = u; g.brutLe = ctx.maintenant(); } else g.brutErreur = (w && w.erreur) || 'lien non mémorisé';
    } catch (e) { g.brutErreur = msg(e); }
    sauver(ctx);
  }
  if (!(await pas(ctx, g, 4, 'projeter'))) return;
  const ap = await pas(ctx, g, 5, 'aplanir'); if (!ap) return;
  const co = await pas(ctx, g, 6, 'couleur'); if (!co) return;
  g.couleur = { ecartAvant: co.ecartAvant, ecartApres: co.ecartApres };
  const R0 = co.rendu || {};
  g.teinte = R0.indisponible ? { indisponible: true } : { uniformite: R0.uniformite, ecartPhoto: R0.ecartPhoto, iterations: R0.iterations,
    avant: R0.premier ? R0.premier.uniformite : null };
  const cp = await pas(ctx, g, 7, 'compresser'); if (!cp) return;
  g.poids = cp.octets;
  const ct = await pas(ctx, g, 8, 'controler'); if (!ct) return;
  const A = ct.apres || {};
  g.conformite = { devant: pct(A.devant && A.devant.iou), dos: pct(A.dos && A.dos.iou),
    motifDos: A.dos ? Math.round(A.dos.motif * 100) : null, motifDosAvant: ct.avant && ct.avant.dos ? Math.round(ct.avant.dos.motif * 100) : null,
    ecartDos: A.dos ? A.dos.ecartCouleur : null, poids: cp.octets,
    reliefAvant: ap.avant ? ap.avant.moyenne : null, reliefApres: ap.apres ? ap.apres.moyenne : null,
    reliefEfface: (ap.avant && ap.avant.moyenne > 0) ? Math.round((1 - ap.apres.moyenne / ap.avant.moyenne) * 100) : null,
    teinteUniformite: g.teinte && g.teinte.uniformite != null ? g.teinte.uniformite : null,
    teinteEcartPhoto: g.teinte && g.teinte.ecartPhoto != null ? g.teinte.ecartPhoto : null,
    structureDevant: ct.structure && ct.structure.devant ? ct.structure.devant.contours : null,
    structureDos: ct.structure && ct.structure.dos ? ct.structure.dos.contours : null };
  const teinteOk = !g.teinte || g.teinte.indisponible || ((g.teinte.uniformite == null || g.teinte.uniformite < SEUIL_TEINTE)
    && (g.teinte.ecartPhoto == null || g.teinte.ecartPhoto < SEUIL_TEINTE));
  const structureOk = g.conformite.structureDos == null || g.conformite.structureDos >= SEUIL_STRUCTURE;
  const conforme = (A.devant && A.devant.iou >= SEUIL_CONFORMITE) && (A.dos && A.dos.iou >= SEUIL_CONFORMITE) && structureOk;
  g.teinteAlerte = teinteOk ? null : { uniformite: g.teinte.uniformite, ecartPhoto: g.teinte.ecartPhoto };
  etape(ctx, g, E_DEPOT, 'cours');
  try {
    g.modele = await PE.deposerSiDonnee(ctx, ct.glb, 'products');
    const ph = await rendu3dAjouter(ctx, { produit: g.produit, produitNom: g.produitNom, sku: g.sku, glb: ct.glb, vignette: ct.vignette,
      conformite: g.conformite, poids: ct.octets });
    if (ph && ph.ok) { g.photo = ph.code; g.photoId = ph.id; g.vignette = ph.vignette || ''; }
  } catch (e) { await finir(ctx, g, 'echec', 'Dépôt impossible : ' + msg(e)); return; }
  if (arret(g)) return;
  etape(ctx, g, E_DEPOT, 'fait');
  if (!conforme) {
    g.etat = 'attente'; g.etapeCourante = E_POSE; g.etapes[E_POSE].etat = 'attente'; g.etapes[E_POSE].t0 = ctx.maintenant();
    g.message = (!structureOk ? 'Le dos du modèle 3D ne reprend pas les coutures de la photo du dos (structure ' + String(g.conformite.structureDos).replace('.', ',') + ', seuil 0,15)'
      : !teinteOk ? 'La teinte du modèle 3D n’est pas uniforme tout autour (écart ΔE ' + g.teinte.uniformite + ', face/photo ΔE ' + g.teinte.ecartPhoto + ')'
      : 'Le modèle 3D ne correspond pas bien à la photo ' + ((A.dos && A.dos.iou < SEUIL_CONFORMITE) ? 'du dos' : 'du devant')
      + ' (conforme au devant : ' + g.conformite.devant + ' %, au dos : ' + g.conformite.dos + ' %)') + ' — en attente de votre confirmation.';
    sauver(ctx);
    await rendreVerrou(ctx, g);
    return;
  }
  await poser(ctx, g);
}
// 10. posé sur la fiche — par la génération, avec SON jeton : le garde des photos la laisse passer.
async function poser(ctx, g) {
  etape(ctx, g, E_POSE, 'cours');
  const p = D.produit(ctx.magasin, g.produit);
  const avant = p && typeof p.modele3d === 'string' ? p.modele3d : '';
  let w;
  try { await ctx.turso('upsert', { table: 'products', id: g.produit, data: JSON.stringify({ modele3d: g.modele }), patch: true, genJeton: g.jeton }); w = { ok: true }; }
  catch (e) { w = { ok: false, statut: e && e.status, erreur: (e && e.data && e.data.error) || (e && e.message) || String(e) }; }
  if (!w.ok) { await finir(ctx, g, 'echec', 'La fiche a refusé l’aperçu 3D : ' + w.erreur); return; }
  try { PE.produitLocal(ctx, g.produit, { modele3d: g.modele }); } catch (e) {}
  // la fiche ouverte suit : sa référence d'ouverture apprend le modèle posé (produit-enregistrer lit gen3dPoseLe)
  try { (ctx.etat.gen3dPoseLe || (ctx.etat.gen3dPoseLe = {}))[g.produit] = { t: ctx.maintenant(), url: g.modele };
    const B = ctx.etat.basesProduits; if (B && B[g.produit]) B[g.produit].modele3d = g.modele; } catch (e) {}
  if (/^https?:/.test(avant) && avant !== g.modele) { try { PE.effacerObjet(ctx, avant).catch(() => {}); } catch (e) {} }
  etape(ctx, g, E_POSE, 'fait');
  await finir(ctx, g, 'fini', 'Aperçu 3D posé sur la fiche (' + Math.round((g.poids || 0) / 1024) + ' Ko)' + (g.conformite.sansDos ? ' · dos déduit par l’IA, à vérifier'
    : ' · conforme au devant : ' + g.conformite.devant + ' %, au dos : ' + g.conformite.dos + ' %')
    + (g.conformite.reliefEfface != null ? ' · relief inventé effacé à ' + g.conformite.reliefEfface + ' %' : '')
    + (g.conformite.teinteUniformite != null ? ' · teinte uniforme à ΔE ' + g.conformite.teinteUniformite + ' (face/photo ΔE ' + g.conformite.teinteEcartPhoto + ')' : '')
    + (g.conformite.structureDos != null ? ' · structure du dos ' + String(g.conformite.structureDos).replace('.', ',') : '')
    + (g.photo ? ' · rendu ' + g.photo + ' dans la photothèque' : '') + '.');
  if (g.teinteAlerte) {
    const v = (x) => (x == null ? '—' : String(x).replace('.', ','));
    try {
      const ECR = require('./ecritures');
      await ECR.fiable(ctx, 'product_history', { mode: 'append', pid: g.produit, author: 'Génération 3D', changes: [{ field: 'modele3d_teinte', label: 'Aperçu 3D — couleur à vérifier',
        old: '', new: 'Écart au-dessus du seuil (ΔE ' + SEUIL_TEINTE + ') : uniformité ΔE ' + v(g.teinteAlerte.uniformite)
          + ', face/photo ΔE ' + v(g.teinteAlerte.ecartPhoto) + ' — modèle posé ; vérifiez la vue 3D' }] }, 'historique des modifications du produit');
      g.message = (g.message || '') + ' Couleur au-dessus du seuil (ΔE ' + SEUIL_TEINTE + ') : notée dans l’historique du produit.';
      sauver(ctx);
    } catch (e) {}
  }
  await remplacerRendus(ctx, g);
}
/* Le nouveau rendu REMPLACE les anciens rendus 3D de ce produit (photos.js _rendu3dRemplacerCoeur, par le chemin du bouton
   Supprimer, confirmé, « remplacé par ») — sauf ceux d'une génération encore en cours ou en attente. */
async function remplacerRendus(ctx, g) {
  if (!g || g.genre !== '3d' || !g.photoId) return;
  try {
    const PH = require('./photos-donnees');
    const epargner = new Set(charger(ctx).filter((x) => x !== g && x.produit === g.produit && x.photoId && (active(x) || x.etat === 'attente')).map((x) => String(x.photoId)));
    const items = PH.lireAvecMemoire(ctx).items, pid = String(g.produit);
    const garde = items.find((x) => x.id === String(g.photoId));
    if (!garde || garde.genre !== 'rendu3d' || !((Array.isArray(garde.fiches) && garde.fiches.map(String).indexOf(pid) >= 0) || String(garde.linkedId || '') === pid)) return;
    const anciens = items.filter((x) => x && x.genre === 'rendu3d' && String(x.id) !== garde.id && !epargner.has(String(x.id))
      && ((Array.isArray(x.fiches) && x.fiches.map(String).indexOf(pid) >= 0) || String(x.linkedId || '') === pid));
    const retires = [], echecs = [];
    for (const it of anciens) {
      const r = await supprimerPhoto(ctx, it.id, true, '', { remplacePar: garde.id });
      if (r && r.ok) retires.push(it.code); else echecs.push({ code: it.code, motif: (r && r.motif) || 'echec' });
    }
    if (retires.length || echecs.length) {
      g.message = (g.message || '') + (retires.length ? ' Ancien rendu ' + retires.join(', ') + ' mis à la corbeille (30 jours).' : '')
        + (echecs.length ? ' Non retiré : ' + echecs.map((x) => x.code).join(', ') + '.' : '');
      sauver(ctx);
    }
  } catch (e) {}
}
// photos.js _photoSupprimerCoeur (avec « remplacé par » : l'opération du système, sans NIP).
async function supprimerPhoto(ctx, id, confirme, nip, opts) {
  const PH = require('./photos-donnees');
  if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
  const it = PH.lireAvecMemoire(ctx).items.find((x) => x.id === String(id || ''));
  if (!it) return { ok: false, motif: 'introuvable' };
  const ix = PH.indexFiches(D.produits(ctx.magasin));
  const fiches = PH.originales(PH.lireAvecMemoire(ctx).items, ix).has(it.id) ? [] : PH.fichesDe(it, ix);
  if (fiches.length) {
    const v = await PH.genVerrous(ctx, fiches.map((f) => f.id));
    const en = (v && v.ok && v.verrous) ? fiches.filter((f) => v.verrous[f.id]) : [];
    if (en.length) return { ok: false, motif: 'generation_en_cours', produits: en.map((f) => f.nom), code: it.code };
  }
  if (fiches.length && (!confirme || it.genre !== 'rendu3d')) return { ok: false, motif: 'photo_attachee', produits: fiches.map((f) => f.nom), code: it.code };
  if (fiches.length && !(it.fiches || []).length) { fiches.forEach((f) => PH.lier(ctx, it, D.produit(ctx.magasin, f.id))); await PH.persister(ctx, it); }
  const code = it.code, lie = fiches.length > 0;
  const r = await PH.retirer(ctx, it.id, !!confirme, { photosNip: nip ? String(nip) : '', remplacePar: (opts && opts.remplacePar) || '' });
  if (!r.ok) {
    const d = r.data || {};
    if (d.error && /^photos_nip_/.test(d.error)) return { ok: false, motif: d.error, restant: d.restant, minutes: d.minutes, code, produits: fiches.map((f) => f.nom) };
    return { ok: false, motif: 'nuage' };
  }
  return { ok: true, code, lie };
}

/* LE RATTRAPAGE DES APERÇUS PAYÉS ET PERDUS : les lancements payés des 7 derniers jours (payes3d) ; le plus récent de
   chaque produit, de moins de 24 h, que ce poste ne suit pas (ou suit mais en échec) est REPRIS là où il en est. */
async function rattraper(ctx, force) {
  const st = G(ctx);
  if (!(await ctx.session()) || (!force && ctx.maintenant() - st.rattrapeLe < 5 * 60000)) return;
  if (!ctx.effets || !ctx.effets.modele3dPresent || !(await ctx.effets.modele3dPresent())) return;
  st.rattrapeLe = ctx.maintenant();
  const r = await C.tnbAppel(ctx, 'payes3d', {});
  if (!r || !r.ok || !Array.isArray(r.payes)) return;
  const liste = charger(ctx);
  let repris = 0;
  const vus = new Set();
  const repriseLe = ctx.maintenant();
  for (const x of r.payes) {
    if (!x.produit || vus.has(x.produit)) continue;
    vus.add(x.produit);
    if (ctx.maintenant() - (Date.parse(x.au) || 0) > 24 * 3600000) continue;
    if (!x.tnbId) continue;
    const suivie = liste.find((g) => g.tnbId === x.tnbId);
    if (suivie) {
      if (suivie.etat !== 'echec' && suivie.etat !== 'interrompu') continue;
      suivie.etat = 'cours'; suivie.phase = 'tnb'; suivie.message = ''; suivie.fin = 0; suivie.repris = true; suivie.etapeCourante = 1;
      suivie.jeton = jetonNeuf(ctx);
      suivie.etapes = ETAPES.map((l, i) => ({ lib: l, etat: i === 0 ? 'fait' : (i === 1 ? 'cours' : 'att'), t0: i === 1 ? repriseLe : 0, t1: 0 }));
      const v0 = await verrou(ctx, suivie);
      if (v0 && v0.ok === false && v0.tenu) { suivie.etat = 'echec'; continue; }
      repris++; continue;
    }
    const p = D.produit(ctx.magasin, x.produit);
    if (!p) continue;
    if (liste.some((g) => g.genre === '3d' && g.produit === x.produit && (active(g) || g.etat === 'attente'))) continue;
    const jeton = jetonNeuf(ctx);
    const g = { id: idNeuf(ctx, ctx.maintenant()), genre: '3d', produit: x.produit,
      produitNom: p.name || x.produit, sku: p.sku || '', par: await parQui(ctx),
      jeton, etat: 'cours', phase: 'tnb', debut: Date.parse(x.au) || ctx.maintenant(), cout: Number(x.cout) || 0, tnbId: x.tnbId, repris: true,
      image: String(p.image || ''), dos: String(stuDos(p) || ''), etapeCourante: 1,
      imageProduit: imageProduit(p),
      etapes: ETAPES.map((l, i) => ({ lib: l, etat: i === 0 ? 'fait' : (i === 1 ? 'cours' : 'att'), t0: i === 1 ? repriseLe : 0, t1: 0 })) };
    const v = await verrou(ctx, g);
    if (v && v.ok === false && v.tenu) continue;
    liste.push(g); repris++;
  }
  if (repris) { sauver(ctx); demarrer(ctx); }
}

module.exports = { GEN_CLE, MAX_TNB, HISTORIQUE, ETAPES, E_POSE, BRUT3D_JOURS, G, charger, reprendre, sauver, active, etape, verrou, rendreVerrou, finir,
  publique, jetonNeuf, idNeuf, parQui, imageProduit, stuDos, brutVivant, tnbPreparer, tnb3dLancer, demarrer, arreter, poser, rattraper, supprimerPhoto,
  BAT, battre };
