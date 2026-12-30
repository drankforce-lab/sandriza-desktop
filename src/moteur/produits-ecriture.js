'use strict';
/* ══ PRODUIT:ENREGISTRER — PHASE b) : LA ROUTINE D'ENREGISTREMENT (portée de admin.js Admin._pfDoSave et des écritures
   de data.js qu'elle emploie) ══
   Chaque fonction cite sa source. Différences VOULUES, et seulement de forme :
     · le verdict est RENDU (le site le posait dans un global, _pfVerdict) ;
     · les avis (Toast.show) passent par ctx.avis(message, genre, durée) ;
     · les EFFETS qui suivent (traduction automatique, file des réseaux sociaux, rattachement à la photothèque) passent par
       ctx.effets — portés avec leurs domaines ; le banc exige qu'ils soient déclenchés avec les mêmes arguments ;
     · l'heure et le hasard viennent de ctx.maintenant() / ctx.aleatoire() (figés au banc). */
const D = require('./donnees');
const ECR = require('./ecritures');
const CLES = require('./cles.json');

// ── data.js : dépôt, relecture et effacement dans R2 ──
async function deposer(ctx, dataUrl, dossier) {                       // uploadObject
  dataUrl = await ctx.images.compresser(dataUrl);
  const m = /^data:([^;]+);base64,(.*)$/.exec(dataUrl || '');
  if (!m) throw new Error('Format de fichier invalide (data URL attendu).');
  const contentType = m[1];
  const ext = (contentType.split('/')[1] || 'bin').replace('jpeg', 'jpg').replace('gltf-binary', 'glb').split('+')[0];
  const r = await ctx.post('r2-upload.php', { session: (await ctx.jeton()) || null, folder: dossier || 'divers', ext, contentType, data: m[2] });
  const j = r.json;
  if (!j || !j.ok) throw new Error((j && j.error) || 'Téléversement R2 échoué.');
  return j.url;
}
const deposerSiDonnee = async (ctx, v, dossier) => (typeof v === 'string' && v.startsWith('data:')) ? deposer(ctx, v, dossier) : v;   // uploadObjectIfDataUrl
async function relireObjet(ctx, url) {                                 // fetchObjectDataUrl (+ _objCache, le temps de la séance)
  if (typeof url !== 'string' || !url || url.startsWith('data:')) return url;
  const cache = ctx.etat.objCache || (ctx.etat.objCache = new Map());
  if (cache.has(url)) return cache.get(url);
  const r = await ctx.post('r2-upload.php', { session: (await ctx.jeton()) || null, action: 'fetch', url });
  const j = r.json;
  if (!j || !j.ok || !j.dataUrl) throw new Error((j && j.error) || 'Relecture R2 échouée.');
  cache.set(url, j.dataUrl);
  return j.dataUrl;
}
const R2_DOSSIERS = /\/(receipts|products|logos|docs|backups|returns|divers|accounting|reviews|phototheque|brut3d|import-attente)\//;
async function effacerObjet(ctx, urlOuCle, groupe) {                   // deleteObject
  if (typeof urlOuCle !== 'string' || !urlOuCle || !R2_DOSSIERS.test(urlOuCle)) return false;
  try {
    // le jeton se lit APRÈS la prise de rang (serveur.post) : l'effacement part à sa place, comme sur le site
    const r = await ctx.post('r2-upload.php', Object.assign({ session: Promise.resolve(ctx.jeton()).then((j) => j || null), action: 'delete', url: urlOuCle }, groupe ? { groupe: String(groupe).slice(0, 64) } : {}));
    return !!(r.json && r.json.ok);
  } catch (e) { return false; }
}

// ── data.js : écrire une fiche ──
async function patch0(ctx, table, id, champs, attendu, extra) {        // _upsertPatch0
  try {
    await ctx.turso('upsert', Object.assign({}, extra || {}, { table, id, data: JSON.stringify(champs), patch: true, expect: attendu || null }));
    return { ok: true };
  } catch (e) {
    const corps = (e && e.data) || {};
    if (e && e.status === 409 && corps.error === 'conflict') return { conflit: true, actuel: corps.current || {}, champs: corps.fields || [] };
    if (e && e.status === 404) return { absent: true };
    if (corps.error && /^photos_nip_/.test(corps.error)) return { ok: false, erreur: corps.error, nip: corps };
    return { ok: false, erreur: corps.error === 'sku_pris' ? 'sku_pris' : ((e && e.message) || String(e)), libre: corps.libre || '' };
  }
}
function upsertPatch(ctx, table, id, champs, attendu, extra) {        // upsertPatch (son verdict au journal)
  const p = patch0(ctx, table, id, champs, attendu, extra);
  if (Array.isArray(ctx.journalEcritures)) ctx.journalEcritures.push(p.then((r) => !!(r && (r.ok || r.absent || r.conflit)), () => false)); // data.js : un conflit n'est pas un refus
  return p;
}
const upsert = (ctx, table, id, obj, billet, extra) =>                 // upsert (fiable)
  ECR.fiable(ctx, 'upsert', Object.assign({ table, id, data: JSON.stringify(obj) }, billet ? { emailBillet: billet } : {}, extra || {}), 'table ' + table);
const ecrireProduits = (ctx, liste) => ECR.ecrireCle(ctx, 'elg_products', JSON.stringify(liste));     // saveProducts
const poserLocal = (ctx, liste) => ctx.magasin.set('elg_products', JSON.stringify(liste));             // setLocalOnly
function produitLocal(ctx, id, donnees) {                              // updateProductLocal
  const prods = D.produits(ctx.magasin); const i = prods.findIndex((p) => p.id === id);
  if (i < 0) return null;
  prods[i] = Object.assign({}, prods[i], donnees);
  poserLocal(ctx, prods);
  return prods[i];
}
function produitMaj(ctx, id, donnees) {                                // updateProduct
  try {
    const av = D.produits(ctx.magasin).find((x) => x.id === id);
    if (av && donnees && donnees.active === false && av.active !== false && !av.misEnVenteLe && av.createdAt) donnees = Object.assign({}, donnees, { misEnVenteLe: av.createdAt });
    if (av && donnees && donnees.active === true && !av.active && !av.misEnVenteLe && !(String(av.createdAt || '') < '2026-10-07')) donnees = Object.assign({}, donnees, { misEnVenteLe: new Date(ctx.maintenant()).toISOString() });
  } catch (e) {}
  const prods = D.produits(ctx.magasin); const i = prods.findIndex((p) => p.id === id);
  if (i < 0) return null;
  if (donnees.active === true && prods[i].active === false) donnees = Object.assign({}, donnees, { badgeResetAt: new Date(ctx.maintenant()).toISOString() });
  prods[i] = Object.assign({}, prods[i], donnees); ecrireProduits(ctx, prods);
  const ligne = prods[i];
  upsertPatch(ctx, 'products', id, donnees, null).then((r) => {
    if (r && r.absent) return upsert(ctx, 'products', id, ligne);
    // data.js : un refus se DIT (« Sauvegarde dans le nuage échouée (produit …) ») avant d'être levé
    if (r && !r.ok && !r.conflit) { ECR.signalerEchec(ctx, 'produit ' + (ligne.name || id), r.erreur); throw new Error(r.erreur || 'échec'); }
  }).catch(() => {});
  return prods[i];
}
/* (2026-12-28) Ce qu'il faut ôter pour ramener à zéro les variantes qui n'existent plus. Une fiche sans taille ou sans couleur n'est
   pas touchée (ses clés ne sont pas des variantes), ni un nombre négatif (des précommandes promises). */
function stockRetire(stock, tailles, couleurs) {
  const valides = new Set(), r = {};
  (tailles || []).forEach((t) => (couleurs || []).forEach((c) => valides.add(t + '-' + c)));
  if (!valides.size) return r;
  Object.keys(stock || {}).forEach((k) => {
    const v = stock[k], n = (v && typeof v === 'object') ? (parseInt(v.qty, 10) || 0) : (parseInt(v, 10) || 0);
    if (n > 0 && !valides.has(k)) r[k] = -n;
  });
  return r;
}
/* `geste` (2026-12-22, audit multi-poste) : le nom unique d'une remise en stock (retour, suppression). Le serveur ne l'applique qu'une fois,
   quel que soit le poste ou le nombre d'essais. */
async function stockAjuster(ctx, productId, deltas, motif, geste) {    // TursoDB.stockAjuster
  try { return await ECR.fiable(ctx, 'stock_ajuster', Object.assign({ productId, deltas, motif }, geste ? { geste } : {}), 'stock'); }
  catch (e) { return { ok: false, erreur: (e && e.message) || 'échec' }; }
}
async function ajusterStock(ctx, productId, deltas, motif, geste) {    // DB.ajusterStock
  const prods = D.produits(ctx.magasin); const i = prods.findIndex((p) => p.id === productId);
  if (i < 0) return false;
  const avant = prods[i].stock;
  const st = JSON.parse(JSON.stringify(avant || {}));
  Object.keys(deltas || {}).forEach((k) => {
    const v = st[k];
    const n = Math.max(0, ((v && typeof v === 'object') ? (parseInt(v.qty, 10) || 0) : (parseInt(v, 10) || 0)) + (parseInt(deltas[k], 10) || 0));
    st[k] = (v && typeof v === 'object') ? Object.assign({}, v, { qty: n }) : n;
  });
  produitLocal(ctx, productId, { stock: st });
  const r = await stockAjuster(ctx, productId, deltas, motif || 'ajustement', geste);
  if (r && r.ok) { if (r.stock && typeof r.stock === 'object') produitLocal(ctx, productId, { stock: r.stock }); return true; }
  produitLocal(ctx, productId, { stock: avant });
  return false;
}

// ── data.js : les numéros (réserve du serveur, compteur, référence publique) ──
const RESERVE = 'elg_prod_ids_reserves';
const reserveLire = (mg) => { try { const a = JSON.parse(mg.get(RESERVE) || '[]'); return Array.isArray(a) ? a.filter((x) => /^prod_\d{4,}$/.test(String(x))) : []; } catch (e) { return []; } };
const seqLire = (mg) => { try { return JSON.parse(mg.get('elg_seq')) || {}; } catch (e) { return {}; } };
function reservePrendre(ctx, pris) {                                    // _prodReservePrendre
  const a = reserveLire(ctx.magasin);
  let id = '';
  while (a.length && !id) { const x = a.shift(); if (!pris.has(x)) id = x; }
  try { ECR.ecrireCle(ctx, RESERVE, JSON.stringify(a)); } catch (e) {}
  if (id) { try { const s = seqLire(ctx.magasin), n = parseInt(id.slice(5), 10); if (n > (s.prod || 0)) { s.prod = n; ECR.ecrireCle(ctx, 'elg_seq', JSON.stringify(s)); } } catch (e) {} }
  return id;
}
function reserverIds(ctx) {                                            // reserverIdsProduits (sans attendre)
  if (ctx.etat.reserveEnCours) return ctx.etat.reserveEnCours;
  if (!ctx.personnel()) return Promise.resolve(0);
  const manque = 3 - reserveLire(ctx.magasin).length;
  if (manque <= 0) return Promise.resolve(0);
  ctx.etat.reserveEnCours = ctx.turso('prod_id_reserver', { n: manque || 1 }).then((r) => (r && Array.isArray(r.ids)) ? r.ids : [], () => []).then((ids) => {
    const a = reserveLire(ctx.magasin);
    ids.forEach((x) => { if (/^prod_\d{4,}$/.test(String(x)) && a.indexOf(x) < 0) a.push(String(x)); });
    try { ECR.ecrireCle(ctx, RESERVE, JSON.stringify(a)); } catch (e) {}
    return ids.length;
  }).catch(() => 0).finally(() => { ctx.etat.reserveEnCours = null; });
  return ctx.etat.reserveEnCours;
}
const aleaSuffixe = (ctx) => { const b = ctx.aleaOctets(new Uint8Array(4)); return Array.from(b, (x) => x.toString(36).padStart(2, '0')).join('').slice(0, 6); };   // _alea
function prochainId(ctx, prefixe, pris) {                              // nextId
  const s = seqLire(ctx.magasin); let n = (s[prefixe] || 0) + 1;
  if (pris) { while (pris.has(prefixe + '_' + String(n).padStart(4, '0'))) n++; }
  s[prefixe] = n; ECR.ecrireCle(ctx, 'elg_seq', JSON.stringify(s));
  ECR.fiable(ctx, 'sync_seq', { seq: s }, 'séquences').catch(() => {});
  if (prefixe === 'prod') return prefixe + '_' + String(n).padStart(4, '0');
  return prefixe + '_' + String(n).padStart(4, '0') + '_' + aleaSuffixe(ctx);
}
function nouvelleRef(ctx, prises) {                                    // _nouvelleRef
  for (;;) {
    const a = ctx.aleaOctets(new Uint32Array(12));
    const r = Array.from(a, (n) => CLES.REF_ALPHA[n % CLES.REF_ALPHA.length]).join('');
    if (!prises || !prises.has(r)) return r;
  }
}
async function creerEnBase(ctx, table, id, lire, renumeroter) {         // _creerEnBase
  let cur = id;
  for (let essai = 0; ; essai++) {
    const rec = lire(cur);
    if (!rec) throw new Error('fiche_locale_absente');
    try { return await upsert(ctx, table, cur, rec, null, table === 'products' ? { creer: true } : null); }
    catch (e) {
      const code = String((e && e.message) || '');
      if (essai < 3 && (code === 'numero_pris' || code === 'id_existe' || code === 'sku_pris')) { cur = renumeroter(cur, e) || cur; continue; }
      try { const t = ECR.refusLisible(e); if (t) ctx.avis('⛔ ' + t, 'error', 12000); } catch (x) {}
      throw e;
    }
  }
}
function noterRefus(ctx, e) {                                          // _noterRefus (TursoDB.dernierRefus)
  try { const d = e && e.data; ctx.etat.dernierRefus = d && d.error ? String(d.error) + (d.motif ? ' : ' + String(d.motif) : '') : String((e && e.message) || e || ''); }
  catch (x) { ctx.etat.dernierRefus = ''; }
}
function creerProduit(ctx, donnees) {                                  // DB.createProduct
  const prods = D.produits(ctx.magasin);
  const pris = new Set(prods.map((x) => x.id));
  const idServeur = reservePrendre(ctx, pris);
  setTimeout(() => { reserverIds(ctx); }, 0);
  const p = Object.assign({ id: idServeur || prochainId(ctx, 'prod', pris), ref: nouvelleRef(ctx, new Set(prods.map((x) => x.ref).filter(Boolean))),
    createdAt: new Date(ctx.maintenant()).toISOString(), active: true, featured: false }, donnees);
  if (p.active && !p.misEnVenteLe) p.misEnVenteLe = p.createdAt;
  prods.push(p); ecrireProduits(ctx, prods);
  const creation = creerEnBase(ctx, 'products', p.id, (id) => D.produits(ctx.magasin).find((x) => x.id === id), (ancien, err) => {
    const libre = (err && err.data && err.data.libre) || '';
    const toutes = D.produits(ctx.magasin);
    if (err && err.data && err.data.error === 'sku_pris') {
      const j = toutes.findIndex((x) => x.id === ancien);
      const prisSku = new Set(D.skusDe(toutes));
      if (j >= 0 && libre && !prisSku.has(libre)) { toutes[j] = Object.assign({}, toutes[j], { sku: libre }); ecrireProduits(ctx, toutes); p.sku = libre; }
      else if (j >= 0) { toutes[j] = Object.assign({}, toutes[j], { sku: '' }); ecrireProduits(ctx, toutes); p.sku = ''; }
      return ancien;
    }
    const ids = new Set(toutes.map((x) => x.id));
    const neuf = (libre && !ids.has(libre)) ? libre : prochainId(ctx, 'prod', ids);
    const i = toutes.findIndex((x) => x.id === ancien);
    if (i >= 0) { toutes[i] = Object.assign({}, toutes[i], { id: neuf }); ecrireProduits(ctx, toutes); }
    p.id = neuf;
    return neuf;
  });
  const enBase = creation.then(() => true, (e) => { noterRefus(ctx, e); return false; });
  return { p, enBase };
}

// ── admin.js : l'historique des modifications (_prodHistRecord), la comparaison stable (_jsonStable) ──
function jsonStable(v) {
  const norm = (x) => {
    if (Array.isArray(x)) return x.map(norm);
    if (x && typeof x === 'object') { const o = {}; Object.keys(x).sort().forEach((k) => { o[k] = norm(x[k]); }); return o; }
    return x;
  };
  // « absent » et « vide » sont égaux (undefined → null) ; une valeur non sérialisable se compare en texte.
  try { return JSON.stringify(norm(v === undefined ? null : v)); } catch (e) { return String(v); }
}
/* (2026-12-28, « les modifications ne s'enregistrent pas ») LE RESTE DE LA FICHE : l'historique ne suivait qu'une quinzaine de
   champs. Photos, fibre, cabine, poids, stock, mesures, entretien… sont écrits en mots simples (jamais une adresse). */
const _histPlus = (avant, apres) => {
  const l = [], vide = (v) => v == null || v === '' || v === false || (typeof v === 'object' && !Object.keys(v).length);
  const tri = (v) => (v && typeof v === 'object' && !Array.isArray(v)) ? Object.keys(v).sort().reduce((o, k) => { if (!vide(v[k])) o[k] = tri(v[k]); return o; }, {}) : v;
  const pareil = (a, b) => (vide(a) && vide(b)) || JSON.stringify(tri(a)) === JSON.stringify(tri(b));
  const dire = (field, label, old, neuf) => l.push({ field, label, old: old || '—', new: neuf || '—' });
  const photo = (f, label) => { const a = avant[f], b = apres[f]; if (!pareil(a, b)) dire(f, label, vide(a) ? '' : (vide(b) ? 'présente' : 'ancienne'), vide(b) ? 'retirée' : (vide(a) ? 'ajoutée' : 'remplacée')); };
  photo('image', 'Photo principale');
  const suite = (v) => Object.values(v || {}).filter(Boolean);
  if (JSON.stringify(suite(avant.additionalImages)) !== JSON.stringify(suite(apres.additionalImages))) { const a = suite(avant.additionalImages).length, b = suite(apres.additionalImages).length; dire('additionalImages', 'Photos supplémentaires', String(a), a === b ? b + ' (modifiées)' : String(b)); }
  photo('photoDos', 'Photo du dos'); photo('photoFibre', 'Photo de la fibre'); photo('video', 'Vidéo'); photo('modele3d', 'Aperçu 3D'); photo('vue360', 'Vue 360°');
  const simple = (f, label, fmt) => { const a = avant[f], b = apres[f]; if (!pareil(a, b) && String(a == null ? '' : a) !== String(b == null ? '' : b)) dire(f, label, vide(a) && a !== false ? '' : fmt ? fmt(a) : String(a), vide(b) && b !== false ? '' : fmt ? fmt(b) : String(b)); };
  const on = (v) => (v ? 'Oui' : 'Non');
  simple('weight', 'Poids'); simple('sku', 'SKU'); simple('colorHex', 'Couleur (code)'); simple('lowStock', 'Seuil d’alerte'); simple('buyMaxClient', 'Maximum par client');
  simple('refFournisseur', 'Référence du fournisseur'); simple('noReturn', 'Sans retour', on); simple('accesAnticipe', 'Accès anticipé', on); simple('publieLe', 'Date de mise en vente');
  simple('cabineVues', 'Cabine — angles'); simple('cabineType', 'Cabine — type'); simple('ajustement', 'Ajustement');
  const qte = (v) => ((v && typeof v === 'object') ? parseInt(v.qty, 10) : parseInt(v, 10)) || 0, sa = avant.stock || {}, sb = apres.stock || {};
  Object.keys(Object.assign({}, sa, sb)).forEach((k) => { if (qte(sa[k]) !== qte(sb[k])) dire('stock', 'Inventaire — ' + k, String(qte(sa[k])), String(qte(sb[k]))); });
  [['colorVariants', 'Photos par couleur'], ['warehouseLocations', 'Emplacements'], ['supplierId', 'Fournisseur'], ['sourceFournisseur', 'Lien du fournisseur'], ['mesuresVetement', 'Mesures'], ['entretien', 'Composition et entretien'],
    ['ensemble', 'Ensemble'], ['secondeMain', 'Seconde main'], ['precommande', 'Précommande']].forEach(([f, label]) => { if (!pareil(avant[f], apres[f])) dire(f, label, vide(avant[f]) ? '' : 'rempli', vide(apres[f]) ? 'retiré' : (vide(avant[f]) ? 'ajouté' : 'modifié')); });
  return l;
};
function histEnregistrer(ctx, id, avant, apres, histFmt) {
  if (!id || !avant || !apres) return;
  const changes = [];
  CLES.PROD_HIST_FIELDS.forEach(([f, label]) => {
    if (String(avant[f] ?? '') !== String(apres[f] ?? '')) changes.push({ field: f, label, old: histFmt(ctx.magasin, f, avant[f]), new: histFmt(ctx.magasin, f, apres[f]) });
  });
  const egaux = (a, b) => JSON.stringify(a || []) === JSON.stringify(b || []);
  if (!egaux(avant.sizes, apres.sizes)) changes.push({ field: 'sizes', label: 'Tailles', old: (avant.sizes || []).join(', ') || '—', new: (apres.sizes || []).join(', ') || '—' });
  if (!egaux(avant.colors, apres.colors)) changes.push({ field: 'colors', label: 'Couleurs', old: (avant.colors || []).join(', ') || '—', new: (apres.colors || []).join(', ') || '—' });
  _histPlus(avant, apres).forEach((c) => changes.push(c));
  if (!changes.length) return;
  const by = ctx.acteurNom();
  return (async () => {
    try { await ECR.fiable(ctx, 'product_history', { mode: 'append', pid: id, author: by, changes }, 'historique des modifications du produit'); }
    catch (e) { ctx.avis('⚠ Modification enregistrée, mais absente de l\'historique (' + (e.message || 'erreur') + ').', 'error', 9000); }
  })();
}
const libelleChamp = (k) => CLES.PROD_LABELS[k] || k;                  // _prodLabel

// ── admin.js Admin._pfDoSave ── rend le verdict.
async function sauvegarderFiche(ctx, id, data, opts, histFmt) {
  if (Array.isArray(data.colors)) await require('./pastilles').ecrireMelanges(ctx, data.colors, id);   // les mélanges nouveaux : leur pastille et leur code
  const phOrigines = [];
  if (data.colorVariants && Array.isArray(data.colors)) {
    const valides = new Set(data.colors);
    Object.keys(data.colorVariants).forEach((c) => { if (!valides.has(c)) delete data.colorVariants[c]; });
  }
  try {
    const up = async (v) => {
      if (typeof v === 'string' && v.indexOf('/phototheque/') >= 0) {
        try { const d = await relireObjet(ctx, v); if (d) { const u = await deposerSiDonnee(ctx, d, 'products'); phOrigines.push({ ph: v, url: u }); return u; } } catch (e) {}
        phOrigines.push({ ph: v, url: v });
        return v;
      }
      return deposerSiDonnee(ctx, v, 'products');
    };
    /* (2026-12-29, sa capture : cabine « prête », puis « cabine requise » à l'enregistrement) LA COPIE DÉPOSÉE EST RECOMPRESSÉE : ses octets changent, et le
       serveur, qui reconnaît la photo à son empreinte, ne la connaissait plus. Elle est déclarée comme la suite de l'originale AVANT d'écrire la fiche. */
    const suite = async (avant, apres) => {
      if (apres === avant || typeof avant !== 'string' || !/^https:/.test(String(apres || ''))) return;
      try {
        let parent = avant; const m = /^data:image\/[a-z+]+;base64,/.exec(avant);
        if (m) parent = require('crypto').createHash('sha256').update(Buffer.from(avant.slice(m[0].length), 'base64')).digest('hex');
        await ctx.post('tnb-proxy.php?action=cabineFiliation', { action: 'cabineFiliation', parent, image: String(apres) });
      } catch (e) { /* au mieux : le serveur dira si la cabine manque */ }
    };
    if (data.image) { const avant = data.image; data.image = await up(avant); await suite(avant, data.image); }
    if (data.photoFibre) data.photoFibre = await up(data.photoFibre);
    if (data.additionalImages) for (const k of Object.keys(data.additionalImages)) {
      const avant = data.additionalImages[k];
      data.additionalImages[k] = await up(avant);
      if (data.photoDos ? data.photoDos === avant : k === 'derriere') { if (data.photoDos) data.photoDos = data.additionalImages[k]; await suite(avant, data.additionalImages[k]); }
    }
    if (data.colorVariants) for (const c of Object.keys(data.colorVariants)) {
      const slots = data.colorVariants[c];
      if (slots && typeof slots === 'object') for (const s of Object.keys(slots)) slots[s] = await up(slots[s]);
    }
    if (data.video) data.video = await up(data.video);
    if (data.modele3d) data.modele3d = await up(data.modele3d);
    if (Array.isArray(data.vue360)) for (let i = 0; i < data.vue360.length; i++) data.vue360[i] = await up(data.vue360[i]);
    if (data.ensemble && Array.isArray(data.ensemble.pieces)) for (const pc of data.ensemble.pieces) { if (pc.face) pc.face = await up(pc.face); if (pc.dos) pc.dos = await up(pc.dos); }   // (2026-12-04) fiches d'ensemble
    if (data.ensemble) for (const k of ['cabine', 'portee', 'montage']) if (data.ensemble[k]) { const avant = data.ensemble[k]; data.ensemble[k] = await up(avant); if (k === 'cabine') await suite(avant, data.ensemble[k]); }
  } catch (e) { ctx.avis('Échec du téléversement d\'une image vers R2 : ' + e.message, 'error', 7000); return { ok: false, motif: 'televersement', detail: e.message }; }

  const orphelines = [];
  const menager = () => { orphelines.forEach((u) => { try { effacerObjet(ctx, u).catch(() => {}); } catch (e) {} }); orphelines.length = 0; };
  if (id) {
    const urls = (o) => {
      const l = [];
      if (o && o.image) l.push(o.image);
      Object.values((o && o.additionalImages) || {}).forEach((v) => { if (v) l.push(v); });
      Object.values((o && o.colorVariants) || {}).forEach((sl) => { if (sl && typeof sl === 'object') Object.values(sl).forEach((v) => { if (v) l.push(v); }); });
      if (o && o.video && 'video' in data) l.push(o.video);
      if (o && o.modele3d && 'modele3d' in data) l.push(o.modele3d);
      if (o && o.photoFibre && 'photoFibre' in data) l.push(o.photoFibre);
      if (o && Array.isArray(o.vue360) && 'vue360' in data) o.vue360.forEach((v) => { if (v) l.push(v); });
      if (o && o.ensemble && Array.isArray(o.ensemble.pieces) && 'ensemble' in data) o.ensemble.pieces.forEach((pc) => { if (pc && pc.face) l.push(pc.face); if (pc && pc.dos) l.push(pc.dos); });
      if (o && o.ensemble && 'ensemble' in data) ['cabine', 'portee', 'montage'].forEach((k) => { if (o.ensemble[k]) l.push(o.ensemble[k]); });
      return l.filter((u) => typeof u === 'string');
    };
    const nouvelles = new Set(urls(data));
    urls(D.produit(ctx.magasin, id) || {}).forEach((u) => { if (!nouvelles.has(u) && String(u).indexOf('/phototheque/') < 0) orphelines.push(u); });
  }
  let idEnregistre;
  if (id) {
    const avant = D.produit(ctx.magasin, id);
    const bases = ctx.etat.basesProduits || (ctx.etat.basesProduits = {});
    const ref = bases[id] || (avant || {});
    const modifs = {}, attendu = {};
    Object.keys(data).forEach((k) => {
      const a = ref[k];
      if (jsonStable(data[k]) === jsonStable(a)) return;
      modifs[k] = data[k];
      if (a !== undefined) attendu[k] = a;
    });
    let deltas = null;
    if ('stock' in modifs) {
      const q = (v) => (v && typeof v === 'object') ? (parseInt(v.qty, 10) || 0) : (parseInt(v, 10) || 0);
      const a = ref.stock || {}, n = modifs.stock || {};
      deltas = {};
      Object.keys(Object.assign({}, a, n)).forEach((k) => { if (!(k in n)) return; const dd = q(n[k]) - q(a[k]); if (dd) deltas[k] = dd; });
      delete modifs.stock; delete attendu.stock;
      if (!Object.keys(deltas).length) deltas = null;
    }
    /* (2026-12-28, constat : 1 unité saisie, 53 comptées) LES VARIANTES RETIRÉES. La ligne ci-dessus ignore toute clé absente
       de l'envoi : le stock d'une taille ou d'une couleur retirée restait en base, compté partout et visible nulle part. */
    if (Array.isArray(data.sizes) && Array.isArray(data.colors)) {
      const retirees = stockRetire(avant && avant.stock, data.sizes, data.colors);
      if (Object.keys(retirees).length) deltas = Object.assign({}, deltas || {}, retirees);
    }
    if (deltas && !Object.keys(modifs).length) {
      const okS = await ajusterStock(ctx, id, deltas, 'fiche produit');
      delete bases[id];
      const v = okS ? { ok: true, id } : { ok: false, motif: 'serveur', detail: 'stock non enregistré' };
      if (okS) menager();
      if (okS) { try { histEnregistrer(ctx, id, avant, D.produit(ctx.magasin, id), histFmt); } catch (e) {} }
      ctx.avis(okS ? 'Stock mis à jour.' : '⚠ Stock NON enregistré. Réessayez.', okS ? 'success' : 'error', okS ? 4000 : 12000);
      return v;
    }
    if (!Object.keys(modifs).length) {
      ctx.avis('Aucune modification.', '');
      delete bases[id];
      return { ok: true, motif: 'inchange' };
    }
    const poster = () => upsertPatch(ctx, 'products', id, modifs, attendu, (opts && opts.photosNip) ? { photosNip: String(opts.photosNip) } : null);
    let r = await poster();
    // (2026-12-28) numéro donné par un changement de catégorie, pris entre-temps par un autre poste : le premier libre du serveur
    if (r && r.erreur === 'sku_pris' && r.libre && modifs.skuAnciens) { modifs.sku = String(r.libre); r = await poster(); }
    if (r && r.conflit) {
      const noms = (r.champs || []).map(libelleChamp);
      ctx.avis('Fiche non enregistrée. Champs modifiés par un autre utilisateur : ' + noms.slice(0, 4).join(', ') + (noms.length > 4 ? ' (…)' : '') + '.', 'error', 20000);
      return { ok: false, motif: 'conflit', detail: 'champs modifiés par un autre utilisateur : ' + noms.slice(0, 4).join(', ') };
    }
    if (r && r.absent) { produitMaj(ctx, id, data); deltas = null; }
    else if (r && /^photos_nip_/.test(r.erreur || '')) {
      if (!(opts && opts.pont)) ctx.avis('⚠ Fiche NON enregistrée — retirer une photo d’un article exige le NIP des photos (fenêtre de la fiche).', 'error', 12000);
      return { ok: false, motif: r.erreur, restant: r.nip && r.nip.restant, minutes: r.nip && r.nip.minutes };
    } else if (r && r.erreur === 'cabine_requise') {
      if (!(opts && opts.pont)) ctx.avis('⚠ Fiche NON enregistrée — la cabine d’essayage de cet article n’est pas prête (fenêtre de la fiche, étape Photos).', 'error', 12000);
      return { ok: false, motif: 'cabine_requise' };
    } else if (r && r.erreur === 'sku_pris') {
      ctx.avis('⚠ Fiche NON enregistrée — ce SKU est déjà porté par un autre article. Choisissez-en un autre.', 'error', 12000);
      return { ok: false, motif: 'sku_pris', detail: 'ce SKU est déjà porté par un autre article' };
    } else if (!r || !r.ok) {
      ctx.avis('⚠ Fiche NON enregistrée (' + ((r && r.erreur) || 'réseau') + '). Réessayez.', 'error', 12000);
      return { ok: false, motif: 'serveur', detail: (r && r.erreur) || 'réseau' };
    } else produitLocal(ctx, id, modifs);
    if (deltas && !(await ajusterStock(ctx, id, deltas, 'fiche produit'))) {
      ctx.avis('⚠ Fiche enregistrée, mais le STOCK ne l’a pas été. Rouvrez la fiche et réessayez.', 'error', 14000);
      delete bases[id];
      return { ok: false, motif: 'serveur', detail: 'fiche enregistrée, stock non enregistré' };
    }
    delete bases[id];
    try { histEnregistrer(ctx, id, avant, D.produit(ctx.magasin, id), histFmt); } catch (e) {}
    idEnregistre = id;
    ctx.avis('Produit mis à jour.', 'success');
  } else {
    const stock = {};
    (data.sizes || []).forEach((s) => (data.colors || []).forEach((c) => { stock[s + '-' + c] = 0; }));
    const cree = creerProduit(ctx, Object.assign({}, data, { stock: Object.assign({}, stock, data.stock || {}), featured: false }));
    const creeOk = await cree.enBase;
    idEnregistre = cree.p.id;
    if (!creeOk) {
      ctx.avis('⚠ Produit enregistré ICI SEULEMENT — le nuage a refusé la création. Reconnectez-vous et ré-enregistrez.', 'error', 13000);
      return { ok: false, motif: 'serveur', detail: String(ctx.etat.dernierRefus || 'création refusée'), id: idEnregistre };
    }
    /* admin.js : Social.triggerPattern('new_product') — réparé le 2026-12-01 (sa décision : « avec un interrupteur ») ; le
       patron « Nouveau produit » est éteint par défaut, la file n'est remplie que s'il l'a activé. */
    { const np = D.produit(ctx.magasin, idEnregistre); if (np) ctx.effets.social('new_product', { product: np, imageUrl: np.image || '' }); }
    ctx.avis('Produit créé.', 'success');
  }
  if (idEnregistre) ctx.effets.traduire(idEnregistre, data.name, data.description);
  const verdict = { ok: true, id: idEnregistre };
  menager();
  if (phOrigines.length && idEnregistre) ctx.effets.attacherOrigines(idEnregistre, phOrigines);
  return verdict;
}

/* data.js updateProductsLot : UNE écriture locale, une file de QUATRE envois, et le compte de ce que le SERVEUR a pris.
   changes : [{ id, data }] → { ok, demandes, confirmes, echecs:[ids], local }. */
async function produitsLot(ctx, changes) {
  const prods = D.produits(ctx.magasin);
  const rang = new Map(); prods.forEach((p, i) => rang.set(p.id, i));
  const faits = [], avant = new Map();
  (Array.isArray(changes) ? changes : []).forEach((c) => {
    const i = c && rang.get(c.id);
    if (i === undefined || !c.data || typeof c.data !== 'object') return;
    if (!avant.has(c.id)) avant.set(c.id, prods[i]);
    prods[i] = Object.assign({}, prods[i], c.data);
    faits.push({ id: c.id, data: c.data, ligne: prods[i] });
  });
  if (!faits.length) return { ok: true, demandes: 0, confirmes: 0, echecs: [], local: true };
  let local = true;
  try { poserLocal(ctx, prods); } catch (e) { local = false; }
  let k = 0, confirmes = 0;
  const echecs = [];
  const travailleur = async () => {
    while (k < faits.length) {
      const f = faits[k++];
      try {
        let r = await upsertPatch(ctx, 'products', f.id, f.data, null);
        if (r && r.absent) { await upsert(ctx, 'products', f.id, f.ligne); r = { ok: true }; }
        if (!r || r.ok !== true) throw new Error((r && r.erreur) || (r && r.conflit ? 'conflit' : 'échec'));
        confirmes++;
      } catch (e) { echecs.push(f.id); }
    }
  };
  await Promise.all([0, 1, 2, 3].map(travailleur));
  /* (2026-12-22, audit multi-poste) CE QUE LE SERVEUR A REFUSÉ NE RESTE PAS À L'ÉCRAN : un SKU pris par un collègue restait affiché ici
     comme s'il était le bon (étiquettes imprimées en double). Seuls les champs envoyés reviennent, s'ils n'ont pas rechangé. */
  if (echecs.length) {
    try {
      const cur = D.produits(ctx.magasin);
      faits.filter((f) => echecs.includes(f.id)).forEach((f) => {
        const i = cur.findIndex((p) => p.id === f.id), av = avant.get(f.id); if (i < 0 || !av) return;
        const l = Object.assign({}, cur[i]);
        Object.keys(f.data).forEach((k) => { if (jsonStable(l[k]) !== jsonStable(f.data[k])) return; if (k in av) l[k] = av[k]; else delete l[k]; });
        cur[i] = l;
      });
      poserLocal(ctx, cur);
    } catch (e) {}
  }
  if (echecs.length) { try { ECR.signalerEchec(ctx, echecs.length + ' produit(s) d’un lot', 'non confirmés par le serveur'); } catch (e) {} }
  return { ok: echecs.length === 0 && local, demandes: faits.length, confirmes, echecs, local };
}
module.exports = { produitsLot, prochainId, sauvegarderFiche, deposer, deposerSiDonnee, relireObjet, effacerObjet, upsertPatch, upsert, ajusterStock, produitLocal, produitMaj, creerProduit, jsonStable, stockRetire };
