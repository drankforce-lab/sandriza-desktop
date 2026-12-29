'use strict';
/* ══ LE DOMAINE PHOTOS (étape 3) — RÉÉCRIT d'après pont.js photos* et photos.js (sa décision : réécriture complète) ══ */
const { non } = require('../outils');
const SD = require('../site-data');
const PH = require('../photos-donnees');

// pont.js _photosVue : la photothèque n'est servie qu'aux droits qui ouvrent la fiche produit ou la photothèque.
const vue = async (ctx) => (await ctx.droit('photos')) || (await ctx.droit('products')) || (await ctx.droit('inventory'));

const D = require('../donnees');
const ECR = require('../ecritures');
const PE = require('../produits-ecriture');
const CLES = require('../cles.json');
// pont.js : session, droit « photos » ; les cœurs vérifient « photos:edit » eux-mêmes.
const garde = async (ctx) => {
  if (!(await ctx.session())) return non('session');
  if (!(await ctx.droit('photos'))) return non('droit');
  return null;
};
// photos.js _LOT_CHAINE : les étapes d'un traitement par lot.
/* photos.js _photoAnnulerCoeur : l'état PRÉCÉDENT rétabli ; l'état courant devient le précédent (« Rétablir ») s'il a une
   adresse — une image qui n'existe qu'en mémoire ne se promet pas. */
async function annulerUn(ctx, id) {
  if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
  const it = PH.lire(ctx.magasin).items.find((x) => x.id === id);
  if (!it) return { ok: false, motif: 'introuvable' };
  const p = it.precedent;
  if (!p || !p.etat || !PH.etatRangeable(p.etat)) return { ok: false, motif: 'aucun_precedent' };
  const avant = PH.instantane(it);
  const courant = PH.etatCourant(it);
  const quoiDefait = String(p.quoi || '');
  ['src', 'transparent', 'result'].forEach((c) => { it[c] = p.etat[c] || (c === 'transparent' ? null : ''); });
  it.bgKey = p.etat.bgKey || '';
  it.faits = (p.etat.faits || []).slice();
  if (p.etat.sizeBytes) it.sizeBytes = p.etat.sizeBytes;
  it.precedent = PH.etatRangeable(courant) ? { etat: courant, quoi: quoiDefait, ts: ctx.maintenant(), retabli: true } : null;
  it.status = 'revenue en arrière';
  it.rev = (it.rev || 0) + 1;
  it.traiteLe = ctx.maintenant();
  const jetes = PH.menage(ctx, it, avant);
  await PH.persister(ctx, it);
  return { ok: true, jetes, defait: quoiDefait, photo: PH.ligne(it, PH.indexFiches(D.produits(ctx.magasin))) };
}
/* photos.js _photoAppliquerCoeur : la version retraitée PORTÉE dans la fiche liée, à la place de l'ancienne — celle que
   la photo y a posée (produitUrl), sinon l'unique image de la fiche ; plusieurs images sans lien sûr : REFUS (jamais
   deviner). L'ancienne copie n'est effacée qu'APRÈS l'écriture réussie. */
async function appliquerUn(ctx, id) {
  if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
  const it = PH.lire(ctx.magasin).items.find((x) => x.id === id);
  if (!it) return { ok: false, motif: 'introuvable' };
  // (2026-12-29) la fiche peut montrer la photo telle qu'elle était AVANT son dernier traitement : cette adresse-là est la sienne
  const E = (it.precedent && it.precedent.etat) || {}, avantT = [it.produitUrl, E.result, E.transparent, E.src].filter((u) => /^https?:/i.test(String(u || '')));
  const L = it.linkedId ? [] : D.produits(ctx.magasin).filter((x) => x && PH.urlsProduit(x).some((u) => avantT.indexOf(u) >= 0));
  if (!it.linkedId && L.length !== 1) return { ok: false, motif: L.length ? 'lien_incertain' : 'non_liee' };
  const p = it.linkedId ? D.produit(ctx.magasin, String(it.linkedId)) : L[0];
  if (!p) return { ok: false, motif: 'produit_introuvable' };
  let ancienne = String(it.produitUrl || '');
  const citees = PH.urlsProduit(p);
  if (ancienne && citees.indexOf(ancienne) < 0) ancienne = '';
  if (!ancienne) ancienne = avantT.find((u) => citees.indexOf(u) >= 0) || '';
  if (!ancienne) {
    if (citees.length === 1 && p.image) ancienne = p.image;
    else if (citees.length === 0) ancienne = '';
    else return { ok: false, motif: 'lien_incertain', images: citees.length };
  }
  try {
    let data = await PH.donneeLocale(ctx, it.result || it.transparent || it.src);
    try { data = await ctx.images.normaliser(data); } catch (e) { /* telle quelle */ }
    const neuve = await PE.deposerSiDonnee(ctx, data, 'products');
    if (!/^https?:\/\//i.test(String(neuve))) return { ok: false, motif: 'depot' };
    const r = ancienne ? PH.remplacerUrlProduit(p, ancienne, neuve) : { patch: { image: neuve }, n: 1 };
    if (!r.n) return { ok: false, motif: 'lien_incertain', images: citees.length };
    const ecrit = await PH.ecrireImagesProduit(ctx, p.id, (v) => {
      if (!ancienne) return v.image ? null : { image: neuve };
      const r2 = PH.remplacerUrlProduit(v, ancienne, neuve);
      return r2.n ? r2.patch : null;
    });
    if (!ecrit.ok) return { ok: false, motif: ecrit.motif, detail: ecrit.detail || '' };
    if (!ecrit.patch) return { ok: false, motif: 'lien_incertain', images: citees.length };
    if (ancienne && ancienne !== neuve) PE.effacerObjet(ctx, ancienne).catch(() => {});
    it.produitUrl = neuve; it.produitRev = it.rev || 0; it.produitLe = ctx.maintenant();
    await PH.persister(ctx, it);
    return { ok: true, code: it.code, produit: p.name || p.id, sku: p.sku || '', remplacees: r.n, photo: PH.ligne(it, PH.indexFiches(D.produits(ctx.magasin))) };
  } catch (e) { return { ok: false, motif: 'appliquer', detail: String((e && e.message) || e) }; }
}
/* photos.js _photoTraiterCoeur : un traitement sur CE QU'ON VOIT (l'image courante) — détourage (modèle, repli local sur
   panne, jamais sur plafond), sans mannequin, porté, filigrane. Le PRÉCÉDENT n'est posé qu'en cas de succès ; un plafond
   n'est pas un échec (rien n'a été tenté ni facturé) : son motif part avec la réponse. */
/* (2026-12-29, sa demande : « repasse ces contrôles sur tous les articles en inventaire ») LA COULEUR ET L'APLOMB d'une photo déjà faite, au
   poste, sans crédit : reflets de peau, taches, pièces d'une même couleur, vêtement penché. Une photo PORTÉE (décor) passe par ses masques ;
   une photo d'origine, sur un décor, n'est pas touchée. */
async function accorderUne(ctx, it, source) {
  const IK = require('../images-controle'), p = PH.fichesDe(it, PH.indexFiches(D.produits(ctx.magasin))).map((f) => D.produit(ctx.magasin, f.id)).find(Boolean) || {};
  const couleurs = (Array.isArray(p.colors) ? p.colors : []).map((c) => String((c && (c.name || c.nom)) || c || '')).filter(Boolean);
  const pieces = (p.ensemble && p.ensemble.pieces) || [], uni = pieces.length > 1 && couleurs.length === 1 && !/imprim|ray|carreau|fleur|motif|multi/i.test(p.name + ' ' + couleurs[0]);
  const drape = IK.estDrape([p.name, p.type, p.subcategory, it.name].join(' ')), droit = !drape && (!it.role || it.role === 'face' || it.role === 'dos');
  const a = await ctx.images.accorder(source, { couleurs, uni, droit });
  if (!a || a.err) throw new Error((a && a.err) || 'mesure impossible');
  if (a.motif !== 'decor') return Object.assign(a, { aRedresser: droit && a.symetrie != null && a.symetrie < 0.84 });
  const DC = require('../decors'), portee = (it.faits || []).indexOf('humain') >= 0 || DC.DECORS[it.decor] != null;
  return portee ? DC.accorderPorte(ctx, source, PH.metaPhoto(it), { uni }) : { motif: 'decor' };
}
async function traiterUn(ctx, id, quoi, options) {
  if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
  const t = PH.TRAITEMENTS[String(quoi || '')];
  if (!t) return { ok: false, motif: 'traitement_inconnu' };
  const it = PH.lire(ctx.magasin).items.find((x) => x.id === id);
  if (!it) return { ok: false, motif: 'introuvable' };
  PH.replier(ctx, it);
  const t0 = ctx.maintenant();
  const avant = PH.instantane(it);
  const etatAvant = PH.etatCourant(it);
  let par = 'modèle', repli = '', mesures = null; const statutAvant = it.status;
  try {
    it.status = t.libelle.toLowerCase() + '…';
    const source = await PH.donneeLocale(ctx, it.result || it.transparent || it.src);
    if (quoi === 'detourage') {
      try { it.transparent = await PH.detourerIA(ctx, source, PH.metaPhoto(it)); }
      catch (e1) {
        if (e1 && e1.motif === 'plafond') throw e1;
        par = 'canevas';
        repli = String((e1 && e1.message) || e1);
        it.transparent = await PH.detourerLocal(ctx, source);
      }
      it.src = it.transparent;
      await PH.composer(ctx, it);
    } else if (quoi === 'fantome') {
      const dedans = it.interieur ? await PH.donneeLocale(ctx, it.interieur) : '';
      it.transparent = await PH.mannequinFantome(ctx, source, dedans, PH.metaPhoto(it), options || {});
      it.src = it.transparent;
      it.bgKey = '__transp';
      await PH.composer(ctx, it);
    } else if (quoi === 'accord') {
      par = 'poste';
      const scene = !!it.transparent && !!it.bgKey && it.bgKey !== '__transp' && it.bgKey !== '__custom';
      const a = await accorderUne(ctx, it, scene ? await PH.donneeLocale(ctx, it.transparent) : source);
      mesures = { reflets: a.reflets || 0, ecart: a.ecart || 0, pieces: a.pieces || 0, angle: a.angle || 0, aRedresser: !!a.aRedresser };
      if (!a.image) {   // rien à corriger : la photo reste telle quelle, et « Annuler » garde ce qu'il avait
        it.status = statutAvant;
        return { ok: true, quoi, par, rien: true, motif: a.motif || '', mesures, ms: ctx.maintenant() - t0, photo: PH.ligne(it, PH.indexFiches(D.produits(ctx.magasin))) };
      }
      if (scene) { it.transparent = a.image; it.src = a.image; await PH.composer(ctx, it); }
      else { it.result = a.image; it.src = a.image; it.transparent = a.transparent ? a.image : null; it.bgKey = a.transparent ? '__transp' : ''; }
    } else if (quoi === 'filigrane') {
      const fl = options || {};
      if (!fl.logo) throw new Error('Aucun logo choisi pour le filigrane.');
      it.result = await PH.filigraner(ctx, source, String(fl.logo), fl);
      it.src = it.result;
      it.bgKey = '__custom';
    } else {
      it.result = await PH.mannequinHumain(ctx, source, options || {}, PH.metaPhoto(it), { produit: it.linkedId || '', sku: it.linkedSku || '', nom: it.linkedName || it.code || it.id });
      it.src = it.result;
      it.transparent = null;
      it.bgKey = '';
    }
    PH.poserPoids(it);
    it.status = (par === 'modèle' || par === 'poste') ? t.libelle : (t.libelle + ' (local)');
  } catch (e) {
    const motif = (e && e.motif) ? e.motif : 'traitement';
    it.status = (motif === 'plafond') ? 'en attente (plafond)' : 'échec';
    const out = { ok: false, motif, quoi, detail: String((e && e.message) || e), ms: ctx.maintenant() - t0 };
    if (e && e.budget) out.budget = e.budget;
    PH.memoriser(ctx, it);
    return out;
  }
  it.faits = (it.faits || []).filter((x) => x !== quoi).concat([quoi]);
  await PH.monterTout(ctx, it);
  if (PH.etatRangeable(etatAvant)) it.precedent = { etat: etatAvant, quoi, ts: ctx.maintenant() };
  it.rev = (it.rev || 0) + 1;
  it.traiteLe = ctx.maintenant();
  const jetes = PH.menage(ctx, it, avant);
  await PH.persister(ctx, it);
  return { ok: true, quoi, par, repli, ...(mesures ? { mesures } : {}), ms: ctx.maintenant() - t0, jetes, photo: PH.ligne(it, PH.indexFiches(D.produits(ctx.magasin))) };
}
/* photos.js _photoImporterCoeur : une image donnée importée — compressée (les chiffres rendus), refusée si DÉJÀ là (au
   contenu, avant tout travail : on rend le code de celle qui existe), déposée, rangée ; les étapes rendues. */
// fidele : une image FINIE par le Studio, rangée sans retouche de lumière
async function importerUn(ctx, nom, image, octetsOrigine, empConnue, fidele) {
  if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
  const brut = String(image || '');
  if (brut.indexOf('data:image/') !== 0) return { ok: false, motif: 'image_absente' };
  const etapes = [];
  const t0 = ctx.maintenant();
  let img = brut;
  const avant = PH.octets(brut);
  try {
    img = await (fidele ? ctx.images.normaliser(brut, true) : ctx.images.normaliser(brut));
    etapes.push({ nom: 'compression', ok: true, avant, apres: PH.octets(img), ms: ctx.maintenant() - t0 });
  } catch (e) {
    img = brut;
    etapes.push({ nom: 'compression', ok: false, avant, apres: avant, ms: ctx.maintenant() - t0, detail: 'image gardée telle quelle' });
  }
  const emp = empConnue || PH.empreinte(brut);   // l'importation connaît l'empreinte du fichier d'origine (avant sa mise au net)
  const vieille = emp ? (PH.lire(ctx.magasin).items.find((x) => x.empreinte === emp) || null) : null;
  if (vieille) return { ok: true, doublon: true, code: vieille.code, nom: vieille.name, photo: PH.ligne(vieille, PH.indexFiches(D.produits(ctx.magasin))) };
  let it = null;
  try { it = await PH.ajouterImage(ctx, nom || 'photo', img, octetsOrigine > 0 ? octetsOrigine : PH.octets(brut), emp); }
  catch (e) { return { ok: false, motif: 'import', detail: String((e && e.message) || e) }; }
  if (!it) return { ok: false, motif: 'echec' };
  const rangee = String(it.src || '').indexOf('data:') !== 0;
  etapes.push({ nom: 'dépôt', ok: rangee, ms: ctx.maintenant() - t0, detail: rangee ? '' : 'gardée en mémoire, le nuage n’a pas répondu' });
  return { ok: true, photo: PH.ligne(it, PH.indexFiches(D.produits(ctx.magasin))), rangee, code: it.code, etapes };
}
// photos.js _lotDejaFait : une étape déjà faite (notée, ou son image est là) ne se repaie pas.
const lotDejaFait = (it, e) => {
  if (!it) return false;
  if ((it.faits || []).indexOf(e) >= 0) return true;
  if (e === 'detourage') return !!it.transparent;
  if (e === 'fantome') return !!it.fantome;
  if (e === 'humain') return !!it.humain;
  return false;
};
/* pont.js _lotCoeur : session, droit « photos », puis le cœur ; une exception devient { ok:false, motif:'echec' }. */
const enLot = async (ctx, f) => {
  if (!(await ctx.session())) return non('session');
  if (!(await ctx.droit('photos'))) return non('droit');
  try { return (await f()) || { ok: true }; } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
};
const PONT_VERSION = '2026-08-09c';   // pont.js : la version du module qui a répondu (voyage avec lot:liste)
// pont.js _droitVitrine : porter à la fiche change l'image vendue.
const vitrine = async (ctx) => (await ctx.droit('products:edit')) || (await ctx.droit('inventory:edit'));
const LOT_CHAINE = { detourage: ['detourage'], fantome: ['detourage', 'fantome'], humain: ['detourage', 'fantome', 'humain'] };

module.exports = {
  /* pont.js photosListe : toute la liste (session: true), ou { page, parPage, q } : la page seule, une adresse https
     telle quelle, sinon une vignette de 160 px (la photo entière se demande avec photos:source). */
  'photos:liste': async (ctx, f) => {
    if (!(await ctx.session())) return non('session');
    if (!(await vue(ctx))) return non('droit');
    const items = PH.lireAvecMemoire(ctx).items.map(PH.ligneListe);
    if (!SD.pageDemandee(f)) return { ok: true, photos: items, session: true };
    const v = items.filter((x) => SD.qTient(f.q, x.code, x.nom, x.rattacheA, x.codeProduit));
    const pg = SD.couper(v, f, 24);
    const ids = pg.lignes.filter((x) => !/^https?:\/\//i.test(String(x.src || ''))).map((x) => x.id);
    let vig = {};
    if (ids.length) { try { vig = ((await PH.vignettes(ctx, { ids, cote: 160, ordre: 'liste' })) || {}).vignettes || {}; } catch (e) { vig = {}; } }
    const lignes = pg.lignes.map((x) => {
      const url = /^https?:\/\//i.test(String(x.src || '')) ? String(x.src) : '';
      return Object.assign({}, x, { src: url, vignette: url || vig[x.id] || '', entiere: !url });
    });
    return Object.assign({ ok: true, session: true }, pg, { lignes, photos: lignes });
  },
  // pont.js photosSource : la photo ENTIÈRE d'une ligne du sélecteur.
  'photos:source': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await vue(ctx))) return non('droit');
    const x = PH.lireAvecMemoire(ctx).items.map(PH.ligneListe).find((p) => String(p.id) === String(id || ''));
    if (!x || !x.src) return non('introuvable');
    return { ok: true, id: x.id, src: x.src };
  },

  /* photos.js _photosDonnees : la page de l'écran Photos — recherche, tri, filtre attachées/libres, compteurs, fonds. */
  'photos:donnees': async (ctx, saisie) => {
    const g = await garde(ctx); if (g) return g;
    const s = saisie || {};
    PH.oublierMemoire(ctx);
    const { items, charge } = PH.lire(ctx.magasin);
    const ix = PH.indexFiches(D.produits(ctx.magasin));
    let arr = PH.filtrer(items, s.q || '', s.tri || 'recent');
    const orig = PH.originales(items, ix);   // les photos de départ des rendus du Studio : liées, mais absentes de la fiche
    if (s.attache === 'attachees') arr = arr.filter((x) => !orig.has(x.id) && PH.fichesDe(x, ix).length > 0);
    else if (s.attache === 'cabine') arr = arr.filter((x) => x.genre === 'cabine');
    else if (s.attache === 'originales') arr = arr.filter((x) => orig.has(x.id) && PH.fichesDe(x, ix).length > 0);
    else if (s.attache === 'libres') arr = arr.filter((x) => !PH.fichesDe(x, ix).length);
    const taille = Math.max(1, Math.min(500, parseInt(s.taille, 10) || 24));
    const pages = Math.max(1, Math.ceil(arr.length / taille));
    const page = Math.max(0, Math.min(pages - 1, parseInt(s.page, 10) || 0));
    return {
      ok: true, charge,
      peutModifier: !!(await ctx.droit('photos:edit')),
      bureau: true,   // l'application de bureau, toujours (window.sandrizaDesktop.isDesktop)
      total: items.length, trouvees: arr.length,
      liees: items.filter((x) => !orig.has(x.id) && PH.fichesDe(x, ix).length > 0).length,
      isolees: items.filter((x) => x.transparent).length,
      poidsTotal: items.reduce((n, x) => n + (x.sizeBytes || 0), 0),
      page, pages, taille,
      lignes: arr.slice(page * taille, page * taille + taille).map((x) => PH.ligne(x, ix, orig)),
      fonds: Object.keys(CLES.BG_SCENES).map((k) => ({ cle: k, libelle: CLES.BG_SCENES[k].label || k })),
    };
  },

  /* photos.js _photosProduitsCoeur : les fiches à qui attacher une photo (nom ou SKU), 50 au plus. */
  'photos:produits': async (ctx, q) => {
    const g = await garde(ctx); if (g) return g;
    if (ctx.effets && ctx.effets.produitsComplets) { try { await ctx.effets.produitsComplets(); } catch (e) {} }
    const qq = String(q || '').trim().toLowerCase();
    const tous = D.produits(ctx.magasin);
    const trouves = qq ? tous.filter((p) => (p.name || '').toLowerCase().indexOf(qq) >= 0 || (p.sku || '').toLowerCase().indexOf(qq) >= 0) : tous;
    return { ok: true, total: tous.length, hitsTotal: trouves.length, produits: trouves.slice(0, 50).map((p) => ({
      id: p.id, nom: p.name || '(sans nom)', sku: p.sku || '',
      image: /^https?:\/\//i.test(String(p.image || '')) ? p.image : '', enVente: p.active !== false,
    })) };
  },

  /* photos.js _photoRenommerCoeur : 120 caractères au plus, jamais vide. */
  'photos:renommer': async (ctx, id, nom) => {
    const g = await garde(ctx); if (g) return g;
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    const it = PH.lire(ctx.magasin).items.find((x) => x.id === String(id || ''));
    if (!it) return { ok: false, motif: 'introuvable' };
    const n = String(nom || '').trim().slice(0, 120);
    if (!n) return { ok: false, motif: 'nom_vide' };
    it.name = n;
    await PH.persister(ctx, it);
    return { ok: true, photo: PH.ligne(it, PH.indexFiches(D.produits(ctx.magasin))) };
  },

  /* photos.js _photosFraisCoeur : avant un lot PAYANT (sans mannequin, porté), les photos déjà traitées — une question
     par empreinte, en parallèle, au relais Photoroom ; un échec vaut « pas traitée ». */
  'photos:fraisEtat': async (ctx, ids, quoi) => {
    const g = await garde(ctx); if (g) return g;
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    const chaine = LOT_CHAINE[String(quoi || '')] || [String(quoi || '')];
    if (!chaine.some((e) => e === 'fantome' || e === 'humain')) return { ok: true, dejaTraitees: [] };
    const liste = (ids || []).map(String).filter(Boolean).slice(0, 60);
    if (!liste.length) return { ok: true, dejaTraitees: [] };
    const items = PH.lire(ctx.magasin).items;
    const parEmp = new Map();
    liste.forEach((id) => {
      const it = items.find((x) => x.id === id); if (!it) return;
      const emp = (it.empreinte || it.id) || ''; if (!emp) return;
      if (!parEmp.has(emp)) parEmp.set(emp, []);
      parEmp.get(emp).push(it);
    });
    const entrees = []; parEmp.forEach((its, emp) => entrees.push({ emp, its }));
    const etat = async (emp) => {
      let j = null;
      try { const r = await ctx.post('photoroom-proxy.php', { action: 'etat', photo: emp }); j = r.illisible ? null : r.json; } catch (e) { j = null; }
      return (!j || !j.ok || !j.photo) ? { dejaTraite: false, nb: 0, dernier: '' } : j.photo;
    };
    const etats = await Promise.all(entrees.map((x) => etat(x.emp).catch(() => null)));
    const dejaTraitees = [];
    entrees.forEach((x, i) => {
      const e = etats[i];
      if (e && e.dejaTraite) x.its.forEach((it) => dejaTraitees.push({ id: it.id, code: it.code, nom: it.name || '', nb: e.nb || 0, dernier: e.dernier || '' }));
    });
    return { ok: true, dejaTraitees };
  },

  /* photos.js _photoSupprimerCoeur : refusée pendant une génération sur une de ses fiches ; une photo ATTACHÉE demande
     confirmation (et le NIP des photos, jugé au serveur) ; le lien déduit d'une adresse est d'abord écrit, pour que le
     serveur refasse le contrôle. */
  'photos:supprimer': async (ctx, id, confirme, nip) => {
    const g = await garde(ctx); if (g) return g;
    confirme = confirme === true; nip = nip ? String(nip).slice(0, 12) : '';
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    const it = PH.lire(ctx.magasin).items.find((x) => x.id === String(id || ''));
    if (!it) return { ok: false, motif: 'introuvable' };
    const ix = PH.indexFiches(D.produits(ctx.magasin));
    const fiches = PH.originales(PH.lire(ctx.magasin).items, ix).has(it.id) ? [] : PH.fichesDe(it, ix);   // une originale, son rendu gardé, se supprime
    if (fiches.length) {
      const v = await PH.genVerrous(ctx, fiches.map((f) => f.id));
      const en = (v && v.ok && v.verrous) ? fiches.filter((f) => v.verrous[f.id]) : [];
      if (en.length) return { ok: false, motif: 'generation_en_cours', produits: en.map((f) => f.nom), code: it.code };
    }
    // (2026-12-28, sa règle) une photo liée à une fiche ne se supprime pas, pour qui que ce soit ; un rendu 3D garde son chemin
    if (fiches.length && (!confirme || it.genre !== 'rendu3d')) return { ok: false, motif: 'photo_attachee', produits: fiches.map((f) => f.nom), code: it.code };
    if (fiches.length && !(it.fiches || []).length) { fiches.forEach((f) => PH.lier(ctx, it, D.produit(ctx.magasin, f.id))); await PH.persister(ctx, it); }
    const code = it.code, lie = fiches.length > 0;
    const r = await PH.retirer(ctx, it.id, confirme, { photosNip: nip });
    if (!r.ok) {
      const d = r.data || {};
      if (d.error && /^photos_nip_/.test(d.error)) return { ok: false, motif: d.error, restant: d.restant, minutes: d.minutes, code, produits: fiches.map((f) => f.nom) };
      return { ok: false, motif: 'nuage' };
    }
    return { ok: true, code, lie };
  },

  /* photos.js _photosSupprimerLotCoeur : jusqu'à 200, par tranches de 50 (un aller-retour par tranche) ; chaque photo
     refusée l'est avec son motif (génération, attachée sans confirmation, refus du serveur). */
  'photos:supprimerLot': async (ctx, ids, confirme, nip) => {
    const g = await garde(ctx); if (g) return g;
    if (!Array.isArray(ids) || !ids.length || ids.length > 200) return non('parametres');
    confirme = confirme === true; nip = nip ? String(nip).slice(0, 12) : '';
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    const liste = Array.from(new Set(ids.map((x) => String(x || '')).filter(Boolean)));
    if (!liste.length) return { ok: false, motif: 'vide' };
    const items = PH.lire(ctx.magasin).items;
    const trouver = (id) => items.find((x) => x.id === id);
    const ix = PH.indexFiches(D.produits(ctx.magasin));
    const orig = PH.originales(items, ix);
    const refusees = {}, codes = {}, retirees = [], aEnvoyer = [], fichesDe = {};
    const toutes = new Set();
    liste.forEach((id) => {
      const it = trouver(id);
      if (!it) { refusees[id] = { motif: 'introuvable' }; return; }
      codes[id] = it.code || '';
      fichesDe[id] = orig.has(id) ? [] : PH.fichesDe(it, ix);
      fichesDe[id].forEach((f) => toutes.add(String(f.id)));
      if (it.produitPrevu) toutes.add(String(it.produitPrevu));
    });
    let verrous = {};
    if (toutes.size) { const v = await PH.genVerrous(ctx, Array.from(toutes)); verrous = (v && v.ok && v.verrous) ? v.verrous : {}; }
    for (const id of liste) {
      if (refusees[id]) continue;
      const it = trouver(id), fiches = fichesDe[id] || [];
      const enGen = fiches.filter((f) => verrous[f.id]);
      if (enGen.length || (it.produitPrevu && verrous[it.produitPrevu])) {
        refusees[id] = { motif: 'generation_en_cours', produits: enGen.length ? enGen.map((f) => f.nom) : [it.produitPrevuNom || it.produitPrevu], code: it.code };
        continue;
      }
      if (fiches.length && (!confirme || it.genre !== 'rendu3d')) { refusees[id] = { motif: 'photo_attachee', produits: fiches.map((f) => f.nom), code: it.code }; continue; }
      if (fiches.length && !(it.fiches || []).length) { fiches.forEach((f) => PH.lier(ctx, it, D.produit(ctx.magasin, f.id))); await PH.persister(ctx, it); }
      aEnvoyer.push(id);
    }
    const extra = Object.assign({}, confirme ? { confirmeAttachee: true } : {}, nip ? { photosNip: nip } : {});
    for (let k = 0; k < aEnvoyer.length; k += 50) {
      const tranche = aEnvoyer.slice(k, k + 50);
      let r;
      try {
        const rep = await ECR.fiable(ctx, 'config_list_remove', Object.assign({ key: 'photo_lib', ids: tranche.map(String) }, extra), 'liste : photo_lib');
        r = Object.assign({ retirees: [], absentes: [], refusees: {} }, rep || {}, { ok: true });
      } catch (e) { r = { ok: false, status: (e && e.status) || 0, error: (e && e.data && e.data.error) || (e && e.message) || 'echec' }; }
      if (!r.ok) { tranche.forEach((id) => { refusees[id] = { motif: r.error || 'nuage', code: codes[id] }; }); continue; }
      (r.retirees || []).concat(r.absentes || []).forEach((id) => {
        const it = PH.lire(ctx.magasin).items.find((x) => x.id === id);
        if (it) PH.effacerObjets(ctx, it, id);
        PH.oter(ctx, id);
        retirees.push(id);
      });
      Object.keys(r.refusees || {}).forEach((id) => {
        const d = r.refusees[id] || {};
        refusees[id] = Object.assign({}, d, { motif: d.motif || 'refus', code: codes[id], produits: d.produits || (fichesDe[id] || []).map((f) => f.nom) });
      });
    }
    return { ok: true, retirees, refusees, codes };
  },

  /* photos.js _photosViderCoeur : toutes les photos LIBRES retirées, une à une ; les attachées sont gardées. */
  'photos:vider': async (ctx) => {
    const g = await garde(ctx); if (g) return g;
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    const items = PH.lire(ctx.magasin).items;
    const ix = PH.indexFiches(D.produits(ctx.magasin));
    const ids = items.filter((x) => !PH.fichesDe(x, ix).length).map((x) => x.id);
    const gardees = items.length - ids.length;
    let retirees = 0, echecs = 0;
    for (const id of ids) { const r = await PH.retirer(ctx, id); if (r.ok) retirees++; else echecs++; }
    return { ok: true, retirees, echecs, gardees };
  },

  /* photos.js _photoAttacherCoeur : l'image finale (fond posé, sinon détourée, sinon l'originale), normalisée, déposée
     dans « products » (un objet DISTINCT de la photothèque), puis écrite dans la fiche à la version du serveur : image
     principale si la fiche n'en a pas, sinon une de plus dans la galerie. L'adresse posée est retenue (produitUrl). */
  'photos:attacher': async (ctx, id, produitId) => {
    const g = await garde(ctx); if (g) return g;
    if (!(await ctx.droit('products:edit')) && !(await ctx.droit('inventory:edit'))) return non('droit_produit');
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    const it = PH.lire(ctx.magasin).items.find((x) => x.id === String(id || ''));
    if (!it) return { ok: false, motif: 'introuvable' };
    try {
      let data = await PH.donneeLocale(ctx, it.result || it.transparent || it.src);
      try { data = await ctx.images.normaliser(data); } catch (e) { /* telle quelle */ }
      it.sizeBytes = PH.octets(data) || it.sizeBytes;
      const url = await PE.deposerSiDonnee(ctx, data, 'products');
      const p = D.produit(ctx.magasin, String(produitId || ''));
      if (!p) return { ok: false, motif: 'produit_introuvable' };
      const ec = await PH.ecrireImagesProduit(ctx, p.id, (v) => ((!v.image) ? { image: url } : { additionalImages: [].concat(v.additionalImages || [], [url]) }));
      if (!ec.ok) return { ok: false, motif: ec.motif, detail: ec.detail || '' };
      it.linkedId = p.id; it.linkedName = p.name || p.id; it.linkedSku = p.sku || ''; it.status = 'liée';
      it.produitUrl = url; it.produitRev = it.rev || 0; it.produitLe = ctx.maintenant();
      await PH.persister(ctx, it);
      return { ok: true, code: it.code, produit: p.name || p.id, sku: p.sku || '', photo: PH.ligne(it, PH.indexFiches(D.produits(ctx.magasin))) };
    } catch (e) { return { ok: false, motif: 'attache', detail: String((e && e.message) || e) }; }
  },

  /* photos.js _photoFondCoeur : un fond sur une photo DÉTOURÉE — une scène, aucun (« __transp » : la détourée), ou une
     image donnée (« __custom », repli #EEE) ; le résultat est déposé puis rangé. */
  'photos:fond': async (ctx, id, cle, image) => {
    const g = await garde(ctx); if (g) return g;
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    const it = PH.lire(ctx.magasin).items.find((x) => x.id === String(id || ''));
    if (!it) return { ok: false, motif: 'introuvable' };
    if (!it.transparent) return { ok: false, motif: 'non_isolee' };
    const k = String(cle || '__transp');
    try {
      if (k === '__custom') {
        const fond = String(image || '');
        if (fond.indexOf('data:image/') !== 0) return { ok: false, motif: 'image_absente' };
        it.result = await PH.appliquerFond(ctx, await PH.donneeLocale(ctx, it.transparent), { url: fond, fallback: '#EEE' });
        it.bgKey = '__custom';
      } else {
        it.bgKey = k;
        if (k !== '__transp' && CLES.BG_SCENES[k]) it.result = await PH.appliquerFond(ctx, await PH.donneeLocale(ctx, it.transparent), CLES.BG_SCENES[k]);
        else it.result = it.transparent;
      }
      PH.poserPoids(it);
    } catch (e) { return { ok: false, motif: 'fond', detail: String((e && e.message) || e) }; }
    await PH.monter(ctx, it, 'result');
    await PH.persister(ctx, it);
    return { ok: true, photo: PH.ligne(it, PH.indexFiches(D.produits(ctx.magasin))) };
  },

  /* photos.js _photoEnregistrerCoeur : l'image finale enregistrée sur le poste (dossier des exports, code d'export
     exigé par l'application) sous « CODE.png ». */
  'photos:enregistrer': async (ctx, id) => {
    const g = await garde(ctx); if (g) return g;
    const it = PH.lire(ctx.magasin).items.find((x) => x.id === String(id || ''));
    if (!it) return { ok: false, motif: 'introuvable' };
    if (!ctx.effets || !ctx.effets.enregistrerExport) return { ok: false, motif: 'export_hors_app' };
    try {
      const data = await PH.donneeLocale(ctx, it.result || it.transparent || it.src);
      const r = await ctx.effets.enregistrerExport(it.code + '.png', data);
      if (!r || !r.ok) return { ok: false, motif: 'export', detail: (r && r.error) || '' };
      return { ok: true, code: it.code, fichier: (r && r.path) || (it.code + '.png') };
    } catch (e) { return { ok: false, motif: 'export', detail: String((e && e.message) || e) }; }
  },

  /* photos.js _photosToutesCoeur : toutes les photos, pour les choix en lot (« effacer les non liées »…). */
  'photos:toutes': async (ctx) => {
    const g = await garde(ctx); if (g) return g;
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    PH.oublierMemoire(ctx);
    const items = PH.lire(ctx.magasin).items;
    const ix = PH.indexFiches(D.produits(ctx.magasin)), orig = PH.originales(items, ix);
    return { ok: true, photos: items.map((x) => ({
      id: x.id, code: x.code, nom: x.name || x.code,
      lotId: x.lotId || '', lotNom: x.lotNom || '', lotSource: x.lotSource || '', lotTs: x.lotTs || x.ts || 0,
      poids: x.sizeBytes || 0, lie: !!x.linkedId,
      attachee: !orig.has(x.id) && PH.fichesDe(x, ix).length > 0,
      enCours: /…$/.test(String(x.status || '')),
      prevuId: x.produitPrevu || '',
      traite: !!((x.faits || []).length || x.transparent || x.fantome || x.humain),
    })) };
  },

  /* photos.js _photosEspaceCoeur : l'espace occupé dans le stockage (adm-espace.php). */
  'photos:espace': async (ctx) => {
    const g = await garde(ctx); if (g) return g;
    if (!(await ctx.droit('photos:view'))) return { ok: false, motif: 'droit' };
    try {
      const r = await ctx.post('adm-espace.php', {});
      const j = r.illisible ? null : r.json;
      if (!r.httpOk || !j) return { ok: false, motif: 'stockage', detail: 'Le serveur a répondu ' + r.status + '.' };
      if (!j.ok) return { ok: false, motif: 'stockage', detail: String(j.error || '') };
      return j;
    } catch (e) { return { ok: false, motif: 'stockage', detail: String((e && e.message) || e) }; }
  },

  /* photos.js _photoPivoterCoeur : l'originale pivotée ; les variantes calculées sur l'ancienne orientation partent ;
     l'ancien fichier n'est effacé qu'APRÈS le dépôt du nouveau (et jamais ce que « Annuler » cite encore). */
  'photos:pivoter': async (ctx, id, degres) => {
    const g = await garde(ctx); if (g) return g;
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    const it = PH.lire(ctx.magasin).items.find((x) => x.id === String(id || ''));
    if (!it) return { ok: false, motif: 'introuvable' };
    const perdus = ['transparent', 'result', 'fantome', 'humain'].filter((c) => !!it[c]);
    const avantPivot = PH.instantane(it);
    try {
      const source = await PH.donneeLocale(ctx, it.src);
      it.src = await ctx.images.pivoter(source, parseInt(degres, 10) || 90);
      perdus.forEach((c) => { it[c] = null; });
      it.bgKey = ''; it.status = 'pivotée';
      it.sizeBytes = PH.octets(it.src);
    } catch (e) { return { ok: false, motif: 'pivot', detail: String((e && e.message) || e) }; }
    await PH.monter(ctx, it, 'src');
    await PH.persister(ctx, it);
    PH.menage(ctx, it, avantPivot);
    return { ok: true, photo: PH.ligne(it, PH.indexFiches(D.produits(ctx.magasin))), perdus: perdus.length };
  },

  /* photos.js _photosRangerCoeur : chaque photo portée ou sans mannequin repliée sur son résultat, puis rangée. */
  'photos:ranger': async (ctx) => {
    const g = await garde(ctx); if (g) return g;
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    let repliees = 0;
    PH.oublierMemoire(ctx);
    for (const it of PH.lire(ctx.magasin).items) {
      if (PH.replier(ctx, it)) { repliees++; await PH.persister(ctx, it); }
    }
    return { ok: true, repliees };
  },

  'photos:annuler': async (ctx, id) => { const g = await garde(ctx); if (g) return g; return annulerUn(ctx, String(id || '')); },
  /* photos.js _photosAnnulerLotCoeur : une à une ; sans précédent = compté à part, le reste nommé. */
  'photos:annulerLot': async (ctx, ids) => {
    const g = await garde(ctx); if (g) return g;
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    const liste = Array.isArray(ids) ? ids : [];
    let faites = 0, sansPrecedent = 0;
    const echecs = [];
    for (const id of liste) {
      const r = await annulerUn(ctx, id);
      if (r.ok) { faites++; continue; }
      if (r.motif === 'aucun_precedent') { sansPrecedent++; continue; }
      const it = PH.lire(ctx.magasin).items.find((x) => x.id === id);
      echecs.push({ id, nom: (it && (it.name || it.code)) || String(id), detail: r.detail || r.motif || 'échec' });
    }
    return { ok: true, total: liste.length, faites, sansPrecedent, echecs };
  },
  'photos:appliquer': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('photos')) || !(await vitrine(ctx))) return non('droit');
    return appliquerUn(ctx, String(id || ''));
  },
  /* photos.js _photosAppliquerLotCoeur : une à une ; non liées et liens incertains comptés à part. */
  'photos:appliquerLot': async (ctx, ids) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('photos')) || !(await vitrine(ctx))) return non('droit');
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    const liste = Array.isArray(ids) ? ids : [];
    let faites = 0, nonLiees = 0, incertaines = 0;
    const echecs = [];
    for (const id of liste) {
      const r = await appliquerUn(ctx, id);
      if (r.ok) { faites++; continue; }
      if (r.motif === 'non_liee') { nonLiees++; continue; }
      if (r.motif === 'lien_incertain') { incertaines++; continue; }
      const it = PH.lire(ctx.magasin).items.find((x) => x.id === id);
      echecs.push({ id, nom: (it && (it.name || it.code)) || String(id), detail: r.detail || r.motif || 'échec' });
    }
    return { ok: true, total: liste.length, faites, nonLiees, incertaines, echecs };
  },

  /* photos.js _photoApercuCoeur : l'APERÇU (non facturé comme un traitement) d'un retrait de mannequin ou d'une mise en
     scène, sur l'image courante ; la photo d'intérieur accompagne le retrait. Rien n'est rangé. */
  'photos:apercu': async (ctx, id, quoi, options) => {
    const g0 = await garde(ctx); if (g0) return g0;
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    const g = String(quoi || '');
    if (g !== 'fantome' && g !== 'humain') return { ok: false, motif: 'apercu_non_applicable' };
    const it = PH.lire(ctx.magasin).items.find((x) => x.id === String(id || ''));
    if (!it) return { ok: false, motif: 'introuvable' };
    try {
      const source = await PH.donneeLocale(ctx, it.result || it.transparent || it.src);
      const m = PH.metaPhoto(it);
      const meta = { photo: m.photo, photoCode: m.code, photoNom: m.nom };
      const extra = (g === 'fantome')
        ? Object.assign({ interieur: it.interieur ? await PH.donneeLocale(ctx, it.interieur) : '' }, meta)
        : Object.assign({ options: options || {} }, meta);
      const img = await PH.photoroom(ctx, g, source, Object.assign({ apercu: true }, extra), null);
      if (!img) return { ok: false, motif: 'non_configure', code: it.code, nom: it.name || '' };
      return { ok: true, image: img, code: it.code, nom: it.name || '' };
    } catch (e) { return { ok: false, motif: 'apercu', detail: String((e && e.message) || e), code: it.code, nom: it.name || '' }; }
  },

  'photos:traiter': async (ctx, id, quoi, options) => {
    const g = await garde(ctx); if (g) return g;
    return traiterUn(ctx, String(id || ''), String(quoi || ''), options || {});
  },
  /* photos.js _photosLotCoeur : 60 photos au plus (chaque photo est un appel PAYANT) — les demandées et les ignorées
     partent avec le compte rendu. */
  'photos:lot': async (ctx, ids, quoi, options) => {
    const g = await garde(ctx); if (g) return g;
    quoi = String(quoi || ''); options = options || {};
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    if (!PH.TRAITEMENTS[quoi]) return { ok: false, motif: 'traitement_inconnu' };
    const demandees = (ids || []).map(String).filter(Boolean);
    const liste = demandees.slice(0, 60);
    if (!liste.length) return { ok: false, motif: 'aucune_photo' };
    const lignes = [];
    for (const id of liste) {
      const r = await traiterUn(ctx, id, quoi, options);
      const it = PH.lire(ctx.magasin).items.find((x) => x.id === id);
      lignes.push({ id, code: it ? it.code : id, nom: it ? it.name : '', ok: !!r.ok, par: r.par || '', repli: r.repli || '', detail: r.detail || '', ms: r.ms || 0 });
    }
    const faites = lignes.filter((l) => l.ok).length;
    return { ok: true, quoi, total: lignes.length, faites, echecs: lignes.length - faites, lignes, listeTotal: demandees.length, ignorees: demandees.length - liste.length };
  },
  /* photos.js _photoIsolerCoeur : « déjà détourée » se juge sur l'image COURANTE (transparente, sans décor) — on ne
     repaie pas un modèle pour refaire ce qui est fait. */
  'photos:isoler': async (ctx, id) => {
    const g = await garde(ctx); if (g) return g;
    id = String(id || '');
    const it0 = PH.lire(ctx.magasin).items.find((x) => x.id === id);
    const deja = !!(it0 && it0.transparent && (it0.bgKey === '__transp' || !it0.bgKey) && it0.result === it0.transparent);
    if (deja) return { ok: true, photo: PH.ligne(it0, PH.indexFiches(D.produits(ctx.magasin))), deja: true };
    const r = await traiterUn(ctx, id, 'detourage');
    return r.ok ? { ok: true, photo: r.photo, par: r.par, repli: r.repli } : r;
  },

  /* photos.js _fondCatalogueApercuCoeur (+ pont.js photosFondApercu) : le fond uni retiré des photos DÉJÀ sur les fiches
     (image et galerie), au détourage LOCAL et gratuit — en APERÇU : rien n'est remplacé sans être vu. Une photo qui a
     déjà de la transparence est laissée. L'aperçu est gardé (etat) pour « Appliquer ». */
  'photos:fondApercu': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('photos')) || !(await vitrine(ctx))) return non('droit');
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    const cibles = [];
    D.produits(ctx.magasin).filter((p) => p && !p.deleted).forEach((p) => {
      if (p.image) cibles.push({ produitId: p.id, nom: p.name || p.id, champ: 'image', index: -1, avant: p.image });
      (Array.isArray(p.additionalImages) ? p.additionalImages : []).forEach((u, i) => { if (u) cibles.push({ produitId: p.id, nom: p.name || p.id, champ: 'additionalImages', index: i, avant: u }); });
    });
    const lot = [];
    for (const c of cibles) {
      try {
        c.avantData = await PH.donneeLocale(ctx, c.avant);
        if (await ctx.images.dejaTransparence(c.avantData)) c.statut = 'deja';
        else { c.apresData = await PH.detourerLocal(ctx, c.avantData); c.statut = 'pret'; }
      } catch (e) { c.statut = 'echec'; c.detail = String((e && e.message) || e); }
      lot.push(c);
    }
    ctx.etat.fondLot = lot;
    const lignes = [];
    for (let i = 0; i < lot.length; i++) {
      const c = lot[i];
      lignes.push({ i, nom: c.nom, champ: c.champ, index: c.index, statut: c.statut, detail: c.detail || '',
        avant: /^https?:/i.test(String(c.avant || '')) ? c.avant : '',
        apres: c.statut === 'pret' && c.apresData ? await ctx.images.vignettePng(c.apresData, 320) : '' });
    }
    return { ok: true, total: lot.length, prets: lot.filter((c) => c.statut === 'pret').length, lignes };
  },

  /* photos.js _fondCatalogueAppliquerCoeur : les photos COCHÉES, fiche par fiche, à la version du serveur ; une image qui
     n'est plus à sa place n'est pas remplacée ; l'ORIGINALE reste citée (imagesAvantFond : le retour reste possible et
     le balayeur ne l'efface pas) ; la photothèque suit l'adresse posée. */
  'photos:fondAppliquer': async (ctx, indices) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('photos')) || !(await vitrine(ctx))) return non('droit');
    const idx = (Array.isArray(indices) ? indices : []).map(Number).filter((n) => Number.isInteger(n) && n >= 0);
    if (!idx.length) return non('vide');
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    const lot = ctx.etat.fondLot || [];
    const parProduit = {};
    idx.forEach((i) => { const c = lot[i]; if (c && c.statut === 'pret') (parProduit[c.produitId] = parProduit[c.produitId] || []).push(c); });
    let faits = 0; const echecs = [];
    for (const pid of Object.keys(parProduit)) {
      const p = D.produit(ctx.magasin, pid);
      if (!p) { echecs.push(pid); continue; }
      const prets = [];
      for (const c of parProduit[pid]) {
        try {
          if (c.champ === 'image' ? p.image !== c.avant : (p.additionalImages || [])[c.index] !== c.avant) { c.statut = 'change'; continue; }
          let data = c.apresData;
          try { data = await ctx.images.normaliser(data); } catch (e) { /* telle quelle */ }
          const url = await PE.deposerSiDonnee(ctx, data, 'products');
          if (!url || String(url).indexOf('data:') === 0) throw new Error('téléversement refusé');
          c.apres = url; prets.push(c);
          if (c.avant && url && c.avant !== url) { try { await ctx.post('tnb-proxy.php?action=cabineFiliation', { action: 'cabineFiliation', parent: String(c.avant), image: String(url) }); } catch (e) { /* au mieux */ } }
        } catch (e) { c.statut = 'echec'; c.detail = String((e && e.message) || e); echecs.push(c.nom); }
      }
      if (!prets.length) continue;
      const posees = new Set();
      const ec = await PH.ecrireImagesProduit(ctx, pid, (v) => {
        posees.clear();
        let image = v.image; const add = Array.isArray(v.additionalImages) ? v.additionalImages.slice() : [];
        const avant = Object.assign({}, v.imagesAvantFond || {});
        prets.forEach((c) => {
          if (c.champ === 'image') { if (image === c.avant) { image = c.apres; avant[c.apres] = c.avant; posees.add(c); } }
          else if (add[c.index] === c.avant) { add[c.index] = c.apres; avant[c.apres] = c.avant; posees.add(c); }
        });
        if (!posees.size) return null;
        const patch = { imagesAvantFond: avant };
        if (image !== v.image) patch.image = image;
        if (JSON.stringify(add) !== JSON.stringify(v.additionalImages || [])) patch.additionalImages = add;
        return patch;
      });
      prets.forEach((c) => {
        if (ec.ok && ec.patch && posees.has(c)) { c.statut = 'fait'; faits++; }
        else if (ec.ok || ec.motif === 'conflit') { c.statut = 'change'; }
        else { c.statut = 'echec'; c.detail = ec.detail || ec.motif; echecs.push(c.nom); }
      });
      for (const c of prets) {
        if (c.statut !== 'fait') continue;
        for (const it of PH.lire(ctx.magasin).items) {
          if (it.produitUrl !== c.avant) continue;
          it.produitUrl = c.apres;
          try { if (!(await PH.persister(ctx, it))) echecs.push(it.code || it.id); } catch (e) { echecs.push(it.code || it.id); }
        }
      }
    }
    try { if (ctx.effets && ctx.effets.journalPersonnel) ctx.effets.journalPersonnel('action', 'Fond uni retiré de ' + faits + ' photo(s) du catalogue (originales conservées).'); } catch (e) {}
    return { ok: true, faits, echecs };
  },

  /* photos.js _rattraperAttachesCoeur : UNE FOIS PAR JOUR, les photos LIBRES comparées (empreinte visuelle 24 × 32) aux
     images des fiches ; ressemblance ≥ 0,97 (et même proportion, ±0,12) → la photo est attachée. Rien n'est détaché. */
  'photos:rattraper': async (ctx) => {
    const g = await garde(ctx); if (g) return g;
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    const jour = new Date(ctx.maintenant()).toISOString().slice(0, 10);
    if (ctx.magasin.get('sz_photos_rattrapage') === jour + '|2') return { ok: true, examinees: 0, attachees: [], deja: true };
    ctx.magasin.set('sz_photos_rattrapage', jour + '|2');
    PH.oublierMemoire(ctx);
    // (2026-12-28) d'abord les projets d'importation : le lien y est connu, sans comparer d'images
    let parProjet = 0;
    try {
      const IP = require('./import-photos');
      const l = await IP['importphotos:etat'](ctx);
      if (l && l.ok) for (const lot of IP.interne.lire(ctx).lots) parProjet += (await PH.lierLot(ctx, lot)).attachees || 0;
    } catch (e) { /* au mieux : la ressemblance ci-dessous reste */ }
    const items = PH.lire(ctx.magasin).items;
    const ix = PH.indexFiches(D.produits(ctx.magasin));
    const libres = items.filter((x) => !PH.fichesDe(x, ix).length && PH.urlsDe(x).length && x.genre !== 'rendu360');
    const prods = D.produits(ctx.magasin);
    if (!libres.length || !prods.length) return { ok: true, examinees: libres.length, attachees: [], parProjet };
    const cibles = [];
    prods.forEach((p) => { if (!p) return; [p.image].concat(Object.values(p.additionalImages || {})).filter(PH.estAdresse).forEach((u) => cibles.push({ p, u })); });
    const memo = new Map();
    const emp = async (u) => {
      if (!memo.has(u)) {
        let e = null;
        try {
          let d = String(u || '');
          if (/^https?:/i.test(d)) d = await PE.relireObjet(ctx, d);
          e = await ctx.images.empreinteVisuelle(d);
        } catch (er) { e = null; }
        memo.set(u, e);
      }
      return memo.get(u);
    };
    for (const c of cibles) c.e = await emp(c.u);
    const faites = [];
    for (const it0 of libres) {
      const it = PH.lire(ctx.magasin).items.find((x) => x && x.id === it0.id);   // retirée ou liée pendant la comparaison
      if (!it || it.linkedId) continue;
      const e = await emp(it.result || it.transparent || it.src);
      if (!e) continue;
      let mieux = null, score = -1;
      for (const c of cibles) {
        if (!c.e || Math.abs(c.e.ratio - e.ratio) > 0.12) continue;
        let s2 = 0; for (let k = 0; k < 768; k++) s2 += c.e.v[k] * e.v[k];
        if (s2 > score) { score = s2; mieux = c; }
      }
      if (mieux && score >= 0.97 && PH.lier(ctx, it, mieux.p, mieux.u)) { await PH.persister(ctx, it); faites.push({ code: it.code, produit: mieux.p.name || mieux.p.id, ressemblance: +score.toFixed(3) }); }
    }
    return { ok: true, examinees: libres.length, attachees: faites, parProjet };
  },

  'photos:importer': async (ctx, nom, image, octets) => {
    const g = await garde(ctx); if (g) return g;
    return importerUn(ctx, String(nom || ''), String(image || ''), parseInt(octets, 10) || 0);
  },
  /* photos.js _photosUsbCoeur / _importUsbList : toutes les photos des lecteurs (200 au plus), une à une — doublon au
     contenu sauté, illisible compté. */
  'photos:usb': async (ctx) => {
    const g = await garde(ctx); if (g) return g;
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    if (!ctx.effets || !ctx.effets.usbLecteurs) return { ok: false, motif: 'usb_hors_app' };
    let lecteurs = [];
    try { lecteurs = (await ctx.effets.usbLecteurs()) || []; } catch (e) { lecteurs = []; }
    const toutes = [].concat.apply([], (lecteurs || []).map((d) => d.photos || []));
    if (!toutes.length) return { ok: true, trouvees: 0, importees: 0 };
    let ok = 0, doublons = 0, echecs = 0;
    for (const p of toutes.slice(0, 200)) {
      try {
        const d = await ctx.effets.usbLire(p.path);
        if (!d) { echecs++; continue; }
        const emp = PH.empreinte(d);
        if (emp && PH.lire(ctx.magasin).items.find((x) => x.empreinte === emp)) { doublons++; continue; }
        const brut = PH.octets(d);
        let img = d;
        try { img = await ctx.images.normaliser(d); } catch (e) { img = d; }
        await PH.ajouterImage(ctx, p.name, img, brut, emp); ok++;
      } catch (e) { echecs++; }
    }
    return { ok: true, trouvees: toutes.length, importees: ok, doublons, echecs, lecteur: ((lecteurs || [])[0] || {}).drive || '' };
  },

  // ── Les LOTS d'import (photos.js : le lot courant, son tri, son retrait) ──
  'lot:sources': (ctx) => enLot(ctx, async () => {
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    if (!ctx.effets || !ctx.effets.usbLecteurs) return { ok: false, motif: 'usb_hors_app' };
    let lecteurs = [];
    try { lecteurs = (await ctx.effets.usbLecteurs()) || []; } catch (e) { lecteurs = []; }
    return { ok: true, lecteurs: (lecteurs || []).map((x) => ({ lecteur: x.drive,
      photos: (x.photos || []).map((f) => ({ chemin: f.path, nom: f.name, octets: f.size || 0, modifie: f.mtime || 0 })) })) };
  }),
  /* photos.js _lotsCoeur : les lots (les photos d'avant le suivi regroupées), les plus récents d'abord. */
  'lot:liste': async (ctx) => {
    const r = await enLot(ctx, async () => {
      if (!(await ctx.droit('photos'))) return { ok: false, motif: 'droit' };
      PH.oublierMemoire(ctx);
      const par = {};
      PH.lire(ctx.magasin).items.forEach((x) => {
        const id = x.lotId || '@avant';
        if (!par[id]) par[id] = { id, nom: x.lotNom || '', source: x.lotSource || '', ts: x.lotTs || x.ts || 0, nombre: 0, poids: 0, liees: 0, traitees: 0 };
        const l = par[id];
        l.nombre++; l.poids += (x.sizeBytes || 0);
        if (x.linkedId) l.liees++;
        if ((x.faits || []).length || x.transparent || x.fantome || x.humain) l.traitees++;
        if ((x.lotTs || 0) > l.ts) l.ts = x.lotTs;
      });
      if (par['@avant']) { par['@avant'].nom = 'Avant le suivi des lots'; par['@avant'].source = 'origine inconnue'; }
      return { ok: true, lots: Object.keys(par).map((k) => par[k]).sort((a, b) => (b.ts || 0) - (a.ts || 0)) };
    });
    if (r && r.ok) r.moduleVersion = PONT_VERSION;
    return r;
  },
  /* photos.js _lotSupprimerCoeur : les photos d'un lot retirées — les ATTACHÉES gardées. */
  'lot:jeter': (ctx, lotId) => enLot(ctx, async () => {
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    const id = String(lotId || '');
    if (!id) return { ok: false, motif: 'lot_inconnu' };
    PH.oublierMemoire(ctx);
    const ix = PH.indexFiches(D.produits(ctx.magasin));
    const cible = PH.lire(ctx.magasin).items.filter((x) => (x.lotId || '@avant') === id);
    if (!cible.length) return { ok: false, motif: 'lot_vide' };
    let retirees = 0, gardees = 0, echecs = 0;
    for (const it of cible) {
      if (PH.fichesDe(it, ix).length) { gardees++; continue; }
      const r = await module.exports['photos:supprimer'](ctx, it.id);
      if (r && r.ok) retirees++; else echecs++;
    }
    return { ok: true, retirees, gardees, echecs };
  }),
  'lot:ouvrir': (ctx, nom, source) => enLot(ctx, async () => {
    const t = ctx.maintenant();
    ctx.etat.lotCourant = { id: 'lot_' + t.toString(36), nom: String(nom || '').trim(), source: String(source || ''), ts: t };
    return { ok: true, id: ctx.etat.lotCourant.id };
  }),
  'lot:clore': (ctx) => enLot(ctx, async () => { ctx.etat.lotCourant = null; return { ok: true }; }),
  'lot:vignette': (ctx, chemin) => enLot(ctx, async () => {
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    if (!ctx.effets || !ctx.effets.usbVignette) return { ok: false, motif: 'usb_hors_app' };
    try {
      const v = await ctx.effets.usbVignette(String(chemin || ''), 240);
      if (!v) return { ok: false, motif: 'illisible' };
      if (typeof v === 'string') return { ok: true, image: v, orientation: 1 };
      return { ok: true, image: v.image, orientation: v.orientation || 1 };
    } catch (e) { return { ok: false, motif: 'illisible' }; }
  }),
  'lot:importer': (ctx, chemin, nom) => enLot(ctx, async () => {
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    if (!ctx.effets || !ctx.effets.usbLire) return { ok: false, motif: 'usb_hors_app' };
    let brut = '';
    try { brut = await ctx.effets.usbLire(String(chemin || '')); } catch (e) { brut = ''; }
    if (!brut) return { ok: false, motif: 'illisible' };
    return importerUn(ctx, String(nom || '') || 'photo', brut, PH.octets(brut));
  }),
  /* photos.js _lotTraiterCoeur : la CHAÎNE d'un lot, étape par étape ; une étape déjà faite est sautée (jamais repayée) ;
     la première qui échoue arrête la chaîne et la nomme. */
  'lot:traiter': (ctx, id, but, options) => enLot(ctx, async () => {
    if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };
    const chaine = LOT_CHAINE[String(but || '')];
    if (!chaine) return { ok: false, motif: 'traitement_inconnu' };
    id = String(id || '');
    if (!PH.lire(ctx.magasin).items.find((x) => x.id === id)) return { ok: false, motif: 'introuvable' };
    const etapes = [];
    for (const e of chaine) {
      const it = PH.lire(ctx.magasin).items.find((x) => x.id === id);
      if (lotDejaFait(it, e)) { etapes.push({ etape: e, ok: true, saute: true, raison: 'déjà fait' }); continue; }
      const r = await traiterUn(ctx, id, e, options || {});
      etapes.push({ etape: e, ok: !!r.ok, saute: false, par: r.par || '', repli: r.repli || '', raison: r.ok ? '' : (r.detail || r.motif || 'échec'), ms: r.ms || 0 });
      if (!r.ok) return { ok: false, motif: 'chaine', etapes, arretA: e };
    }
    return { ok: true, etapes, photo: PH.ligne(PH.lire(ctx.magasin).items.find((x) => x.id === id), PH.indexFiches(D.produits(ctx.magasin))) };
  }),
};
// Les cœurs partagés avec d'autres domaines (le Studio importe comme la photothèque) — NON énumérables : pas des opérations.
Object.defineProperty(module.exports, 'interne', { value: { importerUn, traiterUn }, enumerable: false });
