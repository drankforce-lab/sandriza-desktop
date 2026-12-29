'use strict';
/* ══ LA PHOTOTHÈQUE DU MOTEUR (réécrite d'après photos.js) — les données ══
   La liste vit au serveur (clé photo_lib) et dans le magasin (elg_photo_lib). « Pas encore chargé » (clé ABSENTE) n'est
   pas « vide » (clé qui vaut []) : l'écran les distingue. */
const PE = require('./produits-ecriture');
const CLE = 'elg_photo_lib';

/* ⚠ LA MÉMOIRE DE SÉANCE (photos.js _items). Une photo modifiée SANS être rangée (un traitement qui échoue : statut
   « échec » / « en attente (plafond) », et le repli fait avant) vit dans la mémoire du module : le site l'ÉCRIT au prochain
   rangement d'une photo (_ecrireLocal écrit toute la liste), et l'OUBLIE à la prochaine relecture (_relire). La liste
   simple (Photos.liste) la lit telle quelle. Le moteur fait pareil, dans l'état de la séance. */
const memoire = (ctx) => (ctx.etat.photosMemoire || (ctx.etat.photosMemoire = new Map()));
const memoriser = (ctx, it) => { if (it && it.id) memoire(ctx).set(it.id, it); };
const oublierMemoire = (ctx) => { memoire(ctx).clear(); };
/* La liste telle que la page l'écrirait : les photos en mémoire par-dessus — puis la mémoire est vidée (écrite). */
function ecrireListe(ctx, l) {
  const m = memoire(ctx);
  m.forEach((x, id) => { const i = l.findIndex((y) => y && y.id === id); if (i >= 0) l[i] = x; });
  m.clear();
  ctx.magasin.set(CLE, JSON.stringify(l));
}
/* La liste lue AVEC la mémoire (Photos.liste : sans relecture). */
function lireAvecMemoire(ctx) {
  const r = lire(ctx.magasin);
  const m = memoire(ctx);
  if (m.size) r.items = r.items.map((x) => (x && m.has(x.id) ? m.get(x.id) : x));
  return r;
}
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
  oublierMemoire(ctx);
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

const estAdresse = (v) => /^https?:\/\//i.test(String(v || ''));
/* photos.js _indexFiches : les fiches produits par id, et par adresse de photo qu'elles citent. */
function indexFiches(produits) {
  const parId = new Map(), parUrl = new Map();
  (produits || []).forEach((p) => {
    if (!p || !p.id) return;
    parId.set(String(p.id), p);
    const cite = (u) => { if (estAdresse(u)) { if (!parUrl.has(u)) parUrl.set(u, []); parUrl.get(u).push(p); } };
    cite(p.image); cite(p.photoDos);
    Object.values(p.additionalImages || {}).forEach(cite);
    Object.values(p.colorVariants || {}).forEach((sl) => { if (sl && typeof sl === 'object') Object.values(sl).forEach(cite); });
    (Array.isArray(p.vue360) ? p.vue360 : []).forEach(cite);
  });
  return { parId, parUrl };
}
const urlsDe = (it) => ['src', 'transparent', 'result', 'fantome', 'humain', 'produitUrl'].map((c) => it && it[c])
  .concat((it && it.vues360) || []).filter(estAdresse);
/* photos.js _fichesDe : les fiches qui UTILISENT la photo (lien posé ou adresse citée) — [{ id, nom, sku }]. */
function fichesDe(it, ix) {
  if (!it) return [];
  const vus = new Map();
  [].concat(it.fiches || [], it.linkedId ? [it.linkedId] : []).forEach((id) => { const p = ix.parId.get(String(id)); if (p) vus.set(p.id, p); });
  urlsDe(it).forEach((u) => (ix.parUrl.get(u) || []).forEach((p) => vus.set(p.id, p)));
  return Array.from(vus.values()).map((p) => ({ id: p.id, nom: p.name || p.id, sku: p.sku || '' }));
}
/* (2026-12-28, sa capture : « elles sont d'origine, pourquoi sont-elles indiquées attachées ») LES ORIGINALES : la photo de départ d'un
   rendu « …-studio » (même projet, même nom), qu'aucune fiche ne montre. L'écran ne la dit plus « Attachée », et elle se supprime (sa règle :
   « je ne garde que les transformées ») — à condition que le rendu existe, seul de ce nom, et tienne les mêmes fiches. Une photo
   dont l'image EST dans une fiche reste attachée. Le serveur a la même règle (turso-proxy.php, photos_delier_originales). */
function originales(items, ix) {
  const cle = (x) => x.lotId + '|' + sansExt(x.name).replace(/-studio$/, ''), rendus = new Map(), nb = new Map(), s = new Set();
  const rendu = (x) => /-studio$/.test(sansExt(x.name)), liens = (x) => [].concat(x.fiches || [], x.linkedId ? [x.linkedId] : []).map(String);
  items.forEach((x) => {
    if (!x || !x.lotId) return; const k = cle(x);
    if (rendu(x)) { if (!rendus.has(k)) rendus.set(k, new Set()); liens(x).forEach((f) => rendus.get(k).add(f)); } else nb.set(k, (nb.get(k) || 0) + 1);
  });
  items.forEach((x) => {
    if (!x || !x.lotId || rendu(x)) return; const k = cle(x), l = liens(x), r = rendus.get(k);
    if (r && l.length && nb.get(k) === 1 && l.every((f) => r.has(f)) && !urlsDe(x).some((u) => ix.parUrl.has(u))) s.add(x.id);
  });
  return s;
}
/* photos.js _photoLigne : la ligne de l'écran Photos (l'image la plus récente d'abord). */
function ligne(x, ix, orig) {
  const img = x.humain || x.fantome || x.result || x.transparent || x.src || '';
  const adresse = estAdresse(img);
  const fiches = fichesDe(x, ix), f0 = fiches[0] || null;
  return {
    id: x.id, code: x.code, nom: x.name || x.code,
    apercu: adresse ? img : '', enAttente: !adresse, isole: !!x.transparent, fond: x.bgKey || '',
    lieId: (f0 && f0.id) || null, lieNom: (f0 && f0.nom) || '', lieSku: (f0 && f0.sku) || '',
    fiches: fiches.map((f) => f.nom),
    ...(orig && orig.has(x.id) && f0 ? { originale: true } : {}),
    genre: x.genre || '',
    prevuPour: x.produitPrevuNom || '', prevuId: x.produitPrevu || '', role: x.role || '',
    poids: x.sizeBytes || 0, poidsSrc: x.sizeSrc || 0, statut: x.status || '',
    lotId: x.lotId || '', lotNom: x.lotNom || '', faits: (x.faits || []).slice(),
    annulable: !!(x.precedent && x.precedent.etat), annulableQuoi: (x.precedent && x.precedent.quoi) || '',
    annulableLe: (x.precedent && x.precedent.ts) || 0, annulableRetabli: !!(x.precedent && x.precedent.retabli),
    produitPoussee: !!x.produitUrl, produitLe: x.produitLe || 0,
    produitEnRetard: !!(x.linkedId && (x.rev || 0) !== (x.produitRev || 0)),
  };
}
/* photos.js _filtered : recherche (code, nom, fiche liée, statut) et tri ; « récent » = l'ordre inverse de la liste. */
function filtrer(items, q, tri) {
  const qq = String(q || '').trim().toLowerCase();
  const ss = String(tri || 'recent');
  let arr = items.slice();
  if (qq) arr = arr.filter((it) => (it.code + ' ' + it.name + ' ' + (it.linkedName || '') + ' ' + (it.linkedSku || '') + ' ' + it.status).toLowerCase().indexOf(qq) >= 0);
  if (ss === 'code') arr.sort((a, b) => a.code.localeCompare(b.code));
  else if (ss === 'name') arr.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  else if (ss === 'linked') arr.sort((a, b) => (b.linkedId ? 1 : 0) - (a.linkedId ? 1 : 0));
  else if (ss === 'size') arr.sort((a, b) => (b.sizeBytes || 0) - (a.sizeBytes || 0));
  else arr.reverse();
  return arr;
}
/* ImageTools.applyBg : la routine du moteur rend { image } ou { err } — une erreur LÈVE, comme celle du site. */
async function appliquerFond(ctx, donnee, fond) {
  const rr = await ctx.images.poserFond(donnee, fond);
  if (!rr || rr.err != null) throw new Error((rr && rr.err) || 'Fond invalide');
  return rr.image;
}
// photos.js _cabImg : l'image courante d'une photo, si c'est une adresse https.
const cabImg = (x) => { const v = (x && (x.humain || x.fantome || x.result || x.transparent || x.src)) || ''; return /^https:\/\//.test(v) ? String(v) : ''; };
/* photos.js _persister : la photo rangée — au magasin, puis au serveur entrée par entrée (config_list_upsert photo_lib) ;
   le serveur peut rendre un AUTRE code PH- (deux postes qui importent en même temps) : on le reprend. Un échec se dit. */
async function persister(ctx, it) {
  const ECR = require('./ecritures');
  const ecrire = () => {
    const l = lire(ctx.magasin).items;
    const i = l.findIndex((x) => x && x.id === it.id);
    if (i >= 0) l[i] = it; else l.push(it);
    memoire(ctx).delete(it.id);
    ecrireListe(ctx, l);
  };
  // LA FILIATION POUR LA CABINE (photos.js _cabVu / _cabFiliation) : l'image courante AVANT ce rangement — celle que la
  // base tient (le magasin) — et celle d'APRÈS ; si elles diffèrent, on déclare au serveur « celle-ci descend de celle-là ».
  const avantImg = cabImg(lire(ctx.magasin).items.find((x) => x && x.id === it.id));
  ecrire();
  let rep = null;
  try { rep = (await ECR.fiable(ctx, 'config_list_upsert', { key: 'photo_lib', item: it, position: 'append' }, 'liste : photo_lib')) || {}; }
  catch (e) {
    // retirée pendant que nous la tenions (un collègue, ou cette fenêtre) : elle ne renaît pas dans la liste du poste
    if (e && e.data && e.data.error === 'entree_supprimee') { oter(ctx, it.id); return false; }
    rep = null;
  }
  if (rep && rep.code && rep.code !== it.code) { it.code = rep.code; ecrire(); }
  if (rep && it && it.id) {
    const apres = cabImg(it);
    if (apres && avantImg && avantImg !== apres) {
      try { await ctx.post('tnb-proxy.php?action=cabineFiliation', { action: 'cabineFiliation', parent: avantImg, image: apres }); } catch (e) { /* au mieux */ }
    }
  }
  if (!rep && ctx.avis) ctx.avis('⚠ ' + (it.code || 'Photo') + ' : enregistrement dans le nuage échoué.', 'error', 7000);
  return !!rep;
}

/* photos.js _lier : la photo rattachée à une fiche (lien posé, première fiche gardée comme « liée »). */
function lier(ctx, it, p, url) {
  if (!it || !p) return false;
  const f = (it.fiches || []).map(String);
  if (f.indexOf(String(p.id)) >= 0 && it.linkedId) {
    if (!url || it.produitUrl || String(it.linkedId) !== String(p.id)) return false;
    it.produitUrl = url; it.produitRev = it.rev || 0; it.produitLe = ctx.maintenant(); return true;
  }
  if (f.indexOf(String(p.id)) < 0) f.push(String(p.id));
  it.fiches = f;
  if (!it.linkedId) { it.linkedId = p.id; it.linkedName = p.name || p.id; it.linkedSku = p.sku || ''; }
  if (url && !it.produitUrl) { it.produitUrl = url; it.produitRev = it.rev || 0; it.produitLe = ctx.maintenant(); }
  it.status = 'liée';
  return true;
}
/* ══ LES PHOTOS LIÉES À LEUR FICHE (2026-12-28, sa capture : « les liaisons des photos après l'importation ne s'appliquent pas ») ══
   La fiche garde une COPIE de l'image (autre adresse) : sans lien posé, la photo d'origine paraît libre — et se supprime. La copie
   du module du site (effets-coeur.js, Photos) portait une liste jamais chargée : elle ne liait RIEN, sans le dire. Réécrit ici, sur
   la vraie liste, l'une après l'autre, hors du verdict de l'enregistrement en cours (il n'attend pas ces écritures). */
const sansExt = (n) => String(n || '').replace(/[.][a-z0-9]+$/i, '');
function enFile(ctx, f) {
  const c = Object.create(ctx, { journalEcritures: { value: null, writable: true } });
  const tour = (ctx.etat.__filLiens || Promise.resolve()).then(() => f(c)).catch(() => ({ ok: false, attachees: 0 }));
  ctx.etat.__filLiens = tour;
  return tour;
}
/* L'original d'un rendu « …-studio », et les rendus d'un original : même lot, même nom, un seul original de ce nom. */
function fratrie(items, it) {
  if (!it || !it.lotId) return [];
  const base = (x) => sansExt(x.name).replace(/-studio$/, ''), b = base(it);
  if (!b) return [];
  const l = items.filter((x) => x && x.lotId === it.lotId && base(x) === b);
  return l.filter((x) => !/-studio$/.test(sansExt(x.name))).length === 1 ? l.filter((x) => x.id !== it.id) : [];
}
/* poses : [{ id } ou { ph (adresse) }, url (la copie de la fiche) ] ; la fratrie suit. */
async function poserLiens(c, produitId, poses) {
  const D = require('./donnees');
  const p = D.produit(c.magasin, String(produitId || ''));
  if (!p) return { ok: false, motif: 'produit_introuvable', attachees: 0 };
  let n = 0;
  const vues = new Set();
  const une = async (id, url) => {
    const it = lire(c.magasin).items.find((x) => x && x.id === id);
    if (!it) return null;
    if (lier(c, it, p, url) && await persister(c, it)) n++;
    return it;
  };
  for (const o of (poses || [])) {
    const items = lire(c.magasin).items;
    const it = o.id ? items.find((x) => x && x.id === String(o.id)) : items.find((x) => x && o.ph && urlsDe(x).indexOf(String(o.ph)) >= 0);
    if (!it) continue;
    await une(it.id, o.url || '');
    if (vues.has(it.id)) continue; vues.add(it.id);
    for (const f of fratrie(items, it)) { if (!vues.has(f.id)) { vues.add(f.id); await une(f.id, ''); } }
  }
  return { ok: true, attachees: n };
}
/* Les photos de vêtement plié, par adresse : la leur ET celle de la copie que la fiche a gardée (enregistrer copie l'image). */
function pliees(mg) {
  const m = new Map();
  lire(mg).items.forEach((x) => { if (x && x.plie) [x.src, x.produitUrl].forEach((u) => { if (/^https?:/.test(String(u || ''))) m.set(String(u), x); }); });
  return m;
}
const plieeDe = (m, p) => { if (!m.size || !p) return ''; const l = [p.image].concat(Object.values(p.additionalImages || {})); return String(l.find((u) => m.has(String(u))) || ''); };
const attacherOrigines = (ctx, produitId, origines) => enFile(ctx, (c) => poserLiens(c, produitId, origines));
/* Les photos d'un projet d'importation dont les fiches existent : chaque photo gardée du groupe, et son rendu. */
const posesDuLot = (lot, gid) => [].concat(...(lot.photos || []).filter((p) => p && p.groupe === gid && p.role !== 'ecarter' && !p.local)
  .map((p) => [{ id: p.id }].concat(p.studio && p.studio.resultat && p.studio.resultat.id ? [{ id: p.studio.resultat.id }] : [])),
  // (2026-12-28) l'ensemble décomposé : ses pièces isolées, la planche de la cabine et l'image principale
  ...(lot.groupes || []).filter((g) => g && g.id === gid && g.decompo).map((g) => (g.decompo.pieces || []).concat([g.decompo.cabine, g.decompo.montage]).filter((x) => x && x.id).map((x) => ({ id: x.id }))));
const lierLot = (ctx, lot) => enFile(ctx, async (c) => {
  let n = 0;
  for (const gid of Object.keys((lot && lot.fiches) || {})) {
    const f = lot.fiches[gid];
    if (f && f.produitId) n += (await poserLiens(c, f.produitId, posesDuLot(lot, gid))).attachees || 0;
  }
  return { ok: true, attachees: n };
});
/* Les photos employées par une fiche (photos.js lieesAuProduit), l'empreinte comprise (les coûts la suivent). */
function liees(ctx, p) {
  if (!p || !p.id) return [];
  const ix = indexFiches([p]);
  return lire(ctx.magasin).items.filter((x) => x && fichesDe(x, ix).length).map((x) => ({ id: x.id, code: x.code, nom: x.name || x.code, empreinte: x.empreinte || '' }));
}
/* photos.js _retirerApresProduitCoeur : la fiche est partie ; une photo qu'une AUTRE fiche emploie reste. */
async function retirerApresProduit(ctx, id) {
  const D = require('./donnees');
  const it = lire(ctx.magasin).items.find((x) => x && x.id === String(id));
  if (!it || fichesDe(it, indexFiches(D.produits(ctx.magasin))).length) return false;
  return !!(await retirer(ctx, it.id, true)).ok;
}
/* photos.js _photoGrosPlanRangerCoeur : le gros plan rangé, destiné à sa fiche. */
async function grosPlanRanger(ctx, d) {
  const x = d || {};
  if (!/^data:image\//.test(String(x.image || ''))) return { ok: false, motif: 'image_absente' };
  try {
    const it = await ajouterImage(ctx, 'Gros plan fibre — ' + String(x.produitNom || 'nouveau produit'), String(x.image), 0, '');
    it.genre = 'grosplan'; it.produitPrevu = String(x.produit || '');
    await persister(ctx, it);
    return { ok: true, id: it.id, code: it.code, url: /^https?:/.test(String(it.src)) ? it.src : '' };
  } catch (e) { return { ok: false, motif: 'depot', detail: String((e && e.message) || e) }; }
}
/* (2026-12-28, sa demande : « que les photos de cabine soient dans les photos aussi, avec leur identification, et liées à la fiche »)
   UNE PHOTO DE CABINE PAR ARTICLE ET PAR ANGLE. L'identifiant se déduit des deux : deux postes, ou deux passages, n'en font jamais
   deux. Une découpe refaite remplace l'image, le code PH reste. c = { angle, nom, calque, image (donnée) }. */
const idCabine = (produit, angle) => 'ph_cab_' + String(produit).replace(/[^A-Za-z0-9_-]/g, '') + '_' + angle;
const cabinesDe = (ctx, produit) => lire(ctx.magasin).items.filter((x) => x && x.genre === 'cabine' && x.cabine && x.cabine.produit === String(produit));
const cabineRanger = (ctx, p, c) => enFile(ctx, async (cx) => {
  const PEx = require('./produits-ecriture');
  const url = await PEx.deposerSiDonnee(cx, c.image, 'phototheque');
  if (!estAdresse(url)) return { ok: false };
  const items = lire(cx.magasin).items, id = idCabine(p.id, c.angle), t = cx.maintenant(), nom = (p.name || p.id) + ' — Cabine, ' + c.nom;
  const vu = items.find((x) => x && x.id === id), avant = vu ? vu.src : '';
  const it = vu || { id, code: 'PH-' + pad6(items.reduce((m, x) => Math.max(m, parseInt(String((x && x.code) || '').replace(/[^0-9]/g, ''), 10) || 0), 0) + 1),
    transparent: null, result: null, bgKey: '', empreinte: '', lotId: '', lotNom: '', lotSource: '', lotTs: t, ts: t, genre: 'cabine' };
  Object.assign(it, { name: nom, src: url, sizeBytes: octets(c.image), sizeSrc: octets(c.image), status: 'liée', cabine: { produit: String(p.id), angle: c.angle, calque: c.calque, rendu: 2 },   // rendu 2 : les brins ne sont plus rognés
    fiches: [String(p.id)], linkedId: p.id, linkedName: p.name || p.id, linkedSku: p.sku || '' });
  if (!vu) { items.push(it); ecrireListe(cx, items); }
  const ok = await persister(cx, it);
  if (ok && avant && avant !== url) PEx.effacerObjet(cx, avant, id).catch(() => {});
  return { ok };
});
/* Un angle rejeté depuis : sa photo n'est plus celle de la fiche — déliée, puis retirée. */
const cabineRetirer = (ctx, id) => enFile(ctx, async (cx) => {
  const it = lire(cx.magasin).items.find((x) => x && x.id === id);
  if (!it || it.genre !== 'cabine') return { ok: false };
  Object.assign(it, { fiches: [], linkedId: null, linkedName: '', linkedSku: '' });
  return (await persister(cx, it)) ? retirer(cx, id) : { ok: false };
});
/* photos.js _effacerObjets : les fichiers de la photo retirés du stockage — sans attendre, un échec ne bloque rien. */
function effacerObjets(ctx, it, id) {
  if (!it) return;
  const PEx = require('./produits-ecriture');
  ['src', 'transparent', 'result', 'fantome', 'humain', 'video', 'modele3d', 'decoupe'].map((c) => it[c]).concat(it.vues360 || []).forEach((v) => {
    if (v && /^https?:\/\//i.test(String(v))) PEx.effacerObjet(ctx, v, id).catch(() => {});
  });
}
/* La photo ôtée du magasin. */
function oter(ctx, id) {
  const l = lire(ctx.magasin).items;
  const i = l.findIndex((x) => x.id === id);
  memoire(ctx).delete(id);
  if (i >= 0) { l.splice(i, 1); ecrireListe(ctx, l); }
}
/* photos.js retirer : config_list_remove (avec confirmeAttachee / photosNip / remplacePar), puis les fichiers et le
   magasin. Rend { ok, data } — data = le corps du refus (data.js lastListErrorData). */
async function retirer(ctx, id, confirmeAttachee, extra) {
  const ECR = require('./ecritures');
  const it = lire(ctx.magasin).items.find((x) => x.id === id);
  const x = Object.assign({}, confirmeAttachee ? { confirmeAttachee: true } : {});
  if (extra && extra.photosNip) x.photosNip = String(extra.photosNip);
  if (extra && extra.remplacePar) x.remplacePar = String(extra.remplacePar);
  try { await ECR.fiable(ctx, 'config_list_remove', Object.assign({ key: 'photo_lib', id }, Object.keys(x).length ? x : {}), 'liste : photo_lib'); }
  catch (e) { return { ok: false, data: (e && e.data) || null }; }
  effacerObjets(ctx, it, id);
  oter(ctx, id);
  return { ok: true, data: null };
}
/* data.js genVerrouListe : les produits dont une génération tient les photos — { ok, verrous: { id: … } }. */
async function genVerrous(ctx, produits) {
  try { return await ctx.turso('gen_verrou_liste', { produits }); } catch (e) { return { ok: false }; }
}

/* photos.js _bytes : le poids d'une image en donnée (base64), 0 sinon. */
const octets = (d) => { const m = /;base64,(.*)$/.exec(d || ''); if (!m) return 0; const b = m[1]; return Math.floor(b.length * 3 / 4) - (b.slice(-2) === '==' ? 2 : b.slice(-1) === '=' ? 1 : 0); };
/* photos.js _setSize : le poids de l'image courante, s'il se mesure. */
const poserPoids = (it) => { const n = octets(it.result || it.transparent || it.src); if (n) it.sizeBytes = n; };
/* photos.js _monter : une image encore en donnée est déposée (phototheque) ; un échec la garde et le DIT. */
async function monter(ctx, it, champ) {
  const v = it[champ];
  if (!v || String(v).indexOf('data:') !== 0) return true;
  const PEx = require('./produits-ecriture');
  try { it[champ] = await PEx.deposerSiDonnee(ctx, v, 'phototheque'); return true; }
  catch (e) {
    it.status = 'non rangée';
    if (ctx.avis) ctx.avis('Dépôt de ' + it.code + ' impossible : ' + ((e && e.message) || e), 'error', 7000);
    return false;
  }
}
/* photos.js _ecrireImagesProduit : les images d'une fiche écrites À LA VERSION DU SERVEUR — `construire(vue)` rend le
   patch ; un conflit rend la valeur tenue par le serveur, on reconstruit (3 essais). */
async function ecrireImagesProduit(ctx, pid, construire) {
  const D = require('./donnees');
  const PEx = require('./produits-ecriture');
  const p0 = D.produit(ctx.magasin, String(pid));
  if (!p0) return { ok: false, motif: 'produit_introuvable' };
  let vue = Object.assign({}, p0);
  for (let essai = 0; essai < 3; essai++) {
    const patch = construire(vue);
    if (!patch || !Object.keys(patch).length) return essai ? { ok: false, motif: 'conflit', detail: 'fiche modifiée par un autre utilisateur' } : { ok: true, patch: null };
    const attendu = {};
    Object.keys(patch).forEach((k) => { attendu[k] = vue[k] === undefined ? null : vue[k]; });
    const r = await PEx.upsertPatch(ctx, 'products', p0.id, patch, attendu);
    if (r && r.absent) { PEx.produitMaj(ctx, p0.id, patch); return { ok: true, patch }; }
    if (r && r.ok) { PEx.produitLocal(ctx, p0.id, patch); return { ok: true, patch }; }
    if (r && r.conflit) {
      const actuel = (r.actuel && typeof r.actuel === 'object') ? r.actuel : {};
      vue = Object.assign({}, vue, actuel);
      if (Object.keys(actuel).length) { try { PEx.produitLocal(ctx, p0.id, actuel); } catch (e) {} }
      continue;
    }
    return { ok: false, motif: 'nuage', detail: (r && r.erreur) || 'écriture refusée' };
  }
  return { ok: false, motif: 'conflit', detail: 'fiche modifiée par un autre utilisateur' };
}

/* photos.js _instantane : les adresses que la photo cite (ses états, et l'état PRÉCÉDENT que « Annuler » rétablirait). */
const ADRESSES = ['src', 'transparent', 'result', 'fantome', 'humain'];
const ETAT_CHAMPS = ['src', 'transparent', 'result'];
const precedentAdresses = (it) => { const p = it && it.precedent && it.precedent.etat; if (!p) return []; return ETAT_CHAMPS.map((c) => String(p[c] || '')).filter(estAdresse); };
const instantane = (it) => ADRESSES.map((c) => String(it[c] || '')).filter(estAdresse).concat(precedentAdresses(it));
/* photos.js _menage : efface ce que la photo ne cite PLUS — jamais tant qu'une nouvelle image n'est qu'en mémoire. */
function menage(ctx, it, avant) {
  if (!avant || !avant.length) return 0;
  if (['transparent', 'result'].some((c) => String(it[c] || '').indexOf('data:') === 0)) return 0;
  const restants = instantane(it);
  const morts = [];
  avant.forEach((a) => { if (restants.indexOf(a) < 0 && morts.indexOf(a) < 0) morts.push(a); });
  const PEx = require('./produits-ecriture');
  morts.forEach((a) => { PEx.effacerObjet(ctx, a, it.id).catch(() => {}); });
  return morts.length;
}
/* photos.js _replier : une photo portée ou sans mannequin devient son RÉSULTAT (les étapes intermédiaires partent). */
function replier(ctx, it) {
  if (!it) return false;
  if (!it.fantome && !it.humain) return false;
  const avant = instantane(it);
  if (it.humain) { it.result = it.humain; it.transparent = null; it.bgKey = ''; }
  else if (it.fantome) { it.result = it.fantome; it.transparent = null; it.bgKey = ''; }
  it.fantome = null; it.humain = null;
  poserPoids(it);
  menage(ctx, it, avant);
  return true;
}

/* photos.js _etatCourant / _etatRangeable : l'état d'une photo (ce que « Annuler » rétablit), et s'il a une adresse. */
const etatCourant = (it) => {
  const e = { bgKey: it.bgKey || '', faits: (it.faits || []).slice(), sizeBytes: it.sizeBytes || 0 };
  ETAT_CHAMPS.forEach((c) => { e[c] = String(it[c] || ''); });
  return e;
};
const etatRangeable = (e) => ETAT_CHAMPS.some((c) => estAdresse(e[c]));
/* photos.js _urlsProduit : toutes les adresses d'images qu'une fiche cite (principale, galerie, couleurs). */
function urlsProduit(p) {
  const u = [];
  if (p.image) u.push(p.image);
  const pousse = (o) => {
    if (!o || typeof o !== 'object') return;
    Object.values(o).forEach((v) => { if (typeof v === 'string') { if (v) u.push(v); } else pousse(v); });
  };
  pousse(p.additionalImages);
  pousse(p.colorVariants);
  return u;
}
/* photos.js _remplacerUrlProduit : une adresse remplacée partout où la fiche la cite (galerie en tableau OU en objet). */
function remplacerUrlProduit(p, ancienne, neuve) {
  const patch = {};
  let n = 0;
  if (ancienne && p.image === ancienne) { patch.image = neuve; n++; }
  const ai = p.additionalImages;
  if (ai && typeof ai === 'object') {
    const copie = Array.isArray(ai) ? ai.slice() : Object.assign({}, ai);
    let touche = false;
    Object.keys(copie).forEach((k) => { if (copie[k] && copie[k] === ancienne) { copie[k] = neuve; touche = true; n++; } });
    if (touche) patch.additionalImages = copie;
  }
  const cv = p.colorVariants;
  if (cv && typeof cv === 'object') {
    const copie = Object.assign({}, cv);
    let touche = false;
    Object.keys(copie).forEach((c) => {
      const sl = copie[c];
      if (!sl || typeof sl !== 'object') return;
      const s2 = Array.isArray(sl) ? sl.slice() : Object.assign({}, sl);
      let t2 = false;
      Object.keys(s2).forEach((k) => { if (s2[k] && s2[k] === ancienne) { s2[k] = neuve; t2 = true; n++; } });
      if (t2) { copie[c] = s2; touche = true; }
    });
    if (touche) patch.colorVariants = copie;
  }
  return { patch, n };
}

/* imagetools.js suivreTnb : une génération The New Black encore en cours se suit (toutes les 4 s, 60 fois au plus) ;
   un hoquet réseau ne l'arrête pas ; au délai, elle reste payée — on le DIT, sans relancer. */
async function suivreTnb(ctx, j, prog) {
  if (!j || j.motif !== 'tnb_en_cours' || !j.id) return j;
  if (prog) prog('The New Black travaille encore… le suivi continue (ne relancez pas).');
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 4000));
    let e = null;
    try { const r = await ctx.post('tnb-proxy.php', { action: 'etat', id: j.id }); e = r.illisible ? null : r.json; } catch (x) { e = null; }
    if (!e) continue;
    if (e.etat === 'failed' || (e.ok === false && e.motif)) return { ok: false, motif: e.motif || 'tnb_echec', error: e.error || "The New Black n'a pas pu générer l'image." };
    if (e.ok && e.image) return { ok: true, image: e.image, largeur: e.largeur || 0, hauteur: e.hauteur || 0, ignores: '', essai: false, appels: 1, voie: 'tnb', decorErreur: '', upNote: '' };
  }
  return { ok: false, motif: 'tnb_delai', error: 'The New Black tarde toujours (génération ' + j.id + ') : elle reste payée ; retrouvez-la plus tard, sans relancer.' };
}
/* imagetools.js _photoroom : un geste confié au relais (photoroom-proxy.php) — l'image, ou null si le relais n'est pas
   configuré ; un refus LÈVE avec son motif (et le budget) : un lot arrêté par le plafond ne se compte pas en échecs. */
async function photoroom(ctx, geste, base64, extra, prog) {
  if (prog) prog(geste === 'humain' ? 'Mise en scène (The New Black)…' : (geste === 'plat' ? 'Produit à plat (The New Black)…' : 'Retrait du mannequin (The New Black)…'));
  let j = null;
  try { const r = await ctx.post('photoroom-proxy.php', Object.assign({ image: base64, geste }, extra || {})); j = r.illisible ? null : r.json; } catch (e) { j = null; }
  if (!j) return null;
  j = await suivreTnb(ctx, j, prog);
  if (!j.ok) {
    if (j.motif === 'non_configure') return null;
    const err = new Error(j.error || 'Photoroom a refusé la demande.');
    if (j.motif) err.motif = j.motif;
    if (j.budget) err.budget = j.budget;
    throw err;
  }
  if (j.ignores && prog) prog('Photoroom a ignoré : ' + j.ignores);
  if (j.essai && prog) prog('⚠ Clé d’essai : l’image porte un filigrane Photoroom.');
  return j.image || null;
}
// photos.js _metaPhoto : ce que le relais note de la photo (son empreinte, son code, son nom).
const metaPhoto = (it) => ({ photo: (it && (it.empreinte || it.id)) || '', code: (it && it.code) || '', nom: (it && it.name) || '' });

// photos.js _TRAITEMENTS : ce que l'écran nomme (et la garde anti-relance compte).
const TRAITEMENTS = {
  detourage: { libelle: 'Détourage', champ: 'transparent' },
  fantome: { libelle: 'Mannequin retiré', champ: 'fantome' },
  humain: { libelle: 'Porté par un mannequin', champ: 'humain' },
  filigrane: { libelle: 'Filigrane / logo', champ: 'filigrane' },
  accord: { libelle: 'Couleur et aplomb', champ: 'result' },
};
/* photos.js _compose : la scène posée sur la détourée (le décor choisi), sinon la détourée elle-même. */
async function composer(ctx, it) {
  const SC = require('./cles.json').BG_SCENES;
  if (it.bgKey && it.bgKey !== '__transp' && it.bgKey !== '__custom' && SC[it.bgKey]) it.result = await appliquerFond(ctx, await donneeLocale(ctx, it.transparent), SC[it.bgKey]);
  else if (it.bgKey !== '__custom') it.result = it.transparent;
  poserPoids(it);
}
/* photos.js _monterTout : les champs qui portent la MÊME donnée ne font qu'un dépôt (et reçoivent la même adresse). */
async function monterTout(ctx, it) {
  const groupes = new Map();
  ['src', 'transparent', 'result'].forEach((c) => {
    const v = String(it[c] || '');
    if (v.indexOf('data:') !== 0) return;
    if (!groupes.has(v)) groupes.set(v, []);
    groupes.get(v).push(c);
  });
  for (const [donnee, champs] of groupes) {
    it[champs[0]] = donnee;
    await monter(ctx, it, champs[0]);
    const adresse = it[champs[0]];
    champs.slice(1).forEach((c) => { it[c] = adresse; });
  }
}
// imagetools.js _metaExtra / _reglages : ce que le relais note ; preset et finition SORTIS des options (à la racine).
const metaExtra = (meta) => ({ photo: (meta && meta.photo) || '', photoCode: (meta && meta.code) || '', photoNom: (meta && meta.nom) || '' });
function reglagesTnb(options) {
  const o = Object.assign({}, options || {});
  const preset = o.preset ? String(o.preset) : '';
  const finition = (o.finition && typeof o.finition === 'object') ? o.finition : null;
  delete o.preset; delete o.finition;
  const extra = {};
  if (preset) extra.preset = preset;
  if (finition) extra.finition = finition;
  return { options: o, extra };
}
/* imagetools.js removeBgIA : deux modèles, l'un après l'autre ; une réponse sans image n'est pas un succès ; le PLAFOND
   n'est pas une panne — le second refuserait pareil : on s'arrête. */
async function detourerIA(ctx, base64, meta) {
  const { falAppel } = require('./fal');
  let derniere = null;
  for (const m of ['fal-ai/birefnet', 'fal-ai/imageutils/rembg']) {
    try {
      const j = await falAppel(ctx, m, { image_url: base64 }, 'detourage', undefined, meta);
      if (j.image) return j.image;
      derniere = new Error('Le résultat n’a pas pu être rapatrié.');
    } catch (e) { derniere = e; if (e && e.motif === 'plafond') break; }
  }
  throw derniere || new Error('Détourage indisponible.');
}
/* imagetools.js removeBg : le détourage local (canevas) — le repli d'une PANNE des modèles. */
async function detourerLocal(ctx, base64) {
  const rr = await ctx.images.retirerFond(base64);
  if (!rr || rr.err != null) throw new Error((rr && rr.err) || 'Image invalide');
  return rr.image;
}
/* imagetools.js mannequinFantome : The New Black, seul fournisseur ; puis la COULEUR reprise sur l'original (le vêtement
   détouré si possible) — illisible ou rien à corriger : le rendu reste tel quel. Sans clé : on le dit. */
async function mannequinFantome(ctx, base64, interieur, meta, options) {
  const g = reglagesTnb(options);
  const rendu = await photoroom(ctx, 'fantome', base64, Object.assign({ interieur: interieur || '' }, g.extra, metaExtra(meta)), null);
  if (rendu) {
    try {
      let srcCouleur = base64;
      try { srcCouleur = await detourerIA(ctx, base64, meta); } catch (e) { srcCouleur = base64; }
      const c = await ctx.images.assortirCouleur(srcCouleur, rendu);
      if (c && c.image) return c.image;
    } catch (e) { /* la couleur de The New Black reste */ }
    return rendu;
  }
  throw new Error('Le retrait de mannequin requiert la clé The New Black. Ajoutez-la dans Configuration, puis relancez.');
}
/* imagetools.js mannequinHumain : la mise en scène (modèle, pose, décor) — The New Black seulement. */
async function mannequinHumain(ctx, base64, options, meta, article) {
  const g = reglagesTnb(options), DC = require('./decors');
  if (g.extra.preset === 'pro') delete g.extra.preset;
  if (!g.extra.preset && article && (!g.options.decor || g.options.decor === 'pro')) g.options.decor = DC.decorProduit(ctx, article);
  const rendu = await photoroom(ctx, 'humain', base64, Object.assign({ options: g.options }, g.extra, metaExtra(meta)), null);
  if (rendu) { try { return (await DC.couleurMannequin(ctx, [base64], rendu, ['all'], meta)).image; } catch (e) { return rendu; } }
  throw new Error('La mise en scène sur mannequin requiert la clé The New Black. Ajoutez-la dans Configuration, puis relancez.');
}
/* imagetools.js filigraner : au canevas, aucun appel ; une image ou un logo illisible LÈVE. */
async function filigraner(ctx, source, logo, opts) {
  const rr = await ctx.images.filigraner(source, logo, opts || {});
  if (!rr || rr.err != null) throw new Error((rr && rr.err) || 'Image illisible');
  return rr.image;
}

/* photos.js _empreinte : le SHA-256 des octets (hex) — le doublon se reconnaît au CONTENU ; '' si illisible. */
function empreinte(donnee) {
  try {
    if (!donnee) return '';
    const sd = String(donnee), i = sd.indexOf(',');
    const b64 = i >= 0 ? sd.slice(i + 1) : sd;
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(b64.replace(/\s/g, ''))) return '';
    return require('crypto').createHash('sha256').update(Buffer.from(b64, 'base64')).digest('hex');
  } catch (e) { return ''; }
}
const pad6 = (n) => String(n).padStart(6, '0');
/* photos.js _addImage : une photo neuve (code PH- suivant, lot courant s'il y en a un), déposée puis rangée. */
async function ajouterImage(ctx, nom, donnee, octetsOrigine, emp) {
  const items = lire(ctx.magasin).items;
  const seq = items.reduce((m, x) => { const n = parseInt(String((x && x.code) || '').replace(/[^0-9]/g, ''), 10); return (n > m) ? n : m; }, 0) + 1;
  const L = ctx.etat.lotCourant || null;
  const t = ctx.maintenant();
  const poids = octets(donnee);
  const it = {
    id: 'ph_' + t.toString(36) + '_' + seq,
    code: 'PH-' + pad6(seq), name: nom || 'photo',
    src: donnee, transparent: null, result: null, bgKey: '',
    status: 'à ranger…', linkedId: null, linkedName: '', linkedSku: '',
    sizeBytes: poids, sizeSrc: (octetsOrigine > 0 ? octetsOrigine : poids),
    empreinte: emp || '',
    lotId: L ? L.id : '', lotNom: L ? L.nom : '', lotSource: L ? L.source : '', lotTs: L ? L.ts : t,
    ts: t,
  };
  items.push(it);
  ecrireListe(ctx, items);
  await monter(ctx, it, 'src');
  it.status = 'importée';
  await persister(ctx, it);
  return it;
}

module.exports = { fratrie, memoriser, oublierMemoire, lireAvecMemoire, empreinte, ajouterImage, urlsDe, TRAITEMENTS, composer, monterTout, detourerIA, detourerLocal, mannequinFantome, mannequinHumain, filigraner, suivreTnb, photoroom, metaPhoto, etatCourant, etatRangeable, urlsProduit, remplacerUrlProduit, instantane, menage, replier, appliquerFond, cabImg, octets, poserPoids, monter, ecrireImagesProduit, CLE, lire, originales, ligneListe, donneeLocale, vignettes, estAdresse, indexFiches, fichesDe, ligne, filtrer, persister,
  cabinesDe, cabineRanger, cabineRetirer, lier, pliees, plieeDe, attacherOrigines, lierLot, liees, retirerApresProduit, grosPlanRanger, effacerObjets, oter, retirer, genVerrous };
