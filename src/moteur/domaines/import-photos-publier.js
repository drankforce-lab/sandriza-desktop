'use strict';
/* ══ IMPORTATION DE PHOTOS — LOT 4 : LE RENDU, LA VÉRIFICATION, LA CRÉATION, LE RÉSUMÉ (2026-12-07) ═════════════════════
   Sa demande : « il te manque un contrôle de rendu et un système de vérification ». Maquettes validées : étapes 5 « Contrôle
   de rendu en boutique », 6 « Vérification finale », 7 « Résumé du lot ».

     · importphotos:rendu            la fiche DESSINÉE PAR LA BOUTIQUE (page-produit.js : Shop.renderProductDetail et
                                      Shop.renderProductCard, avec les feuilles entières du site), pas encore publiée ;
     · importphotos:renduControler   ce que le client verra, MESURÉ : cadrage 3:4 de la carte, longueur du nom, pastille
                                      de couleur, tailles épuisées, longueur de la description, poids des images, aperçu
                                      de partage ;
     · importphotos:verifier         la vérification finale : une ligne par fiche, huit colonnes (photos, qualité de
                                      l'image, contenu, étiquetage, prix et stock, rendu, doublon, cabine) ; un BLOQUANT
                                      empêche la publication de SA fiche, un AVERTISSEMENT se lit ;
     · importphotos:verifReglage     la double vérification (une SECONDE personne approuve avant la publication) ;
     · importphotos:approuver        l'approbation, refusée à la personne qui a vérifié ;
     · importphotos:publierUn        UNE fiche créée par produit:enregistrer (les mêmes règles que l'éditeur : composition,
                                      emplacement, cabine…) ; la fiche reçoit son SKU ;
     · importphotos:enLigne          la page relue sur le SITE DÉMO, test.sandriza.com (/produit/<id>, la page des robots de partage
                                      et de Google) : elle répond, porte le nom et le prix, l'image de partage ; chaque
                                      photo se charge depuis le stockage ;
     · importphotos:publication      l'état de ces trois étapes, et le RÉSUMÉ du lot ;
     · importphotos:terminer         le lot clos.

   ⚠ La création passe par produit:enregistrer, sans détour : un refus de l'éditeur est un refus ici.
   ⚠ Un échec en ligne n'efface rien : il est montré, avec « Ouvrir le produit ». */
const { non } = require('../outils');
const CLES = require('../cles.json');
const D = require('../donnees');
const PE = require('../produits-ecriture');
const CAB = require('../cabine');
const IP = () => require('./import-photos').interne;
const FI = () => require('./import-photos-fiche').interne;

const ETAPES = ['fiches_pretes', 'rendu', 'verification', 'publication', 'termine'];
/* (2026-12-27, sa remarque : « ce n'est pas publié ; si tu fais la vérification, tu dois la faire sur le site démo ») Une fiche
   créée ici attend dans la boutique de TEST jusqu'au bouton « Publier » : la vraie boutique répond 404, et c'est normal. */
const DEMO = 'https://test.sandriza.com';
// Une relecture d'avant (faite sur la vraie boutique) ne compte pas.
const relue = (f) => (f && f.enLigne && f.enLigne.demo ? f.enLigne : null);
const UA_ROBOT = 'Mozilla/5.0 (compatible; Slackbot-LinkExpanding 1.0; +https://www.sandriza.com) Sandriza-verification';
const COLONNES = {
  photos: ['photo', 'rangees', 'vues', 'ensemble'], qualite: ['qualite'], contenu: ['nom', 'categorie', 'description', 'couleur'],
  etiquetage: ['composition', 'entretien'], prix_stock: ['prix', 'tailles', 'stock', 'entrepot', 'poids'],
  rendu: ['rendu'], doublon: ['doublon'], cabine: ['cabine'],
};
const PIRE = (a, b) => (['non', 'att', 'ok', 'na'].indexOf(a) <= ['non', 'att', 'ok', 'na'].indexOf(b) ? a : b);

function relire(ctx, lotId) {
  const o = IP().lire(ctx), lot = IP().trouver(o, lotId);
  return { o, lot };
}
const gardees = (lot) => Object.keys(lot.fiches || {}).filter((k) => lot.fiches[k].creer !== false);
const aPublier = (lot) => gardees(lot).filter((k) => !lot.fiches[k].produitId);

// ── la personne connectée (la double vérification) ──
async function moi(ctx) {
  const s = await ctx.session();
  if (!s) return null;
  const nom = [s.firstName, s.lastName].filter(Boolean).join(' ').trim() || String(s.email || s.id || '');
  return { id: String(s.id || s.email || ''), nom: nom.slice(0, 80) };
}

/* La mesure d'une image, dans la page d'images (une vraie fonction, envoyée par toString). */
const MESURER = async function (src) {
  const im = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  if (!im) return { err: 'illisible' };
  return { l: im.naturalWidth, h: im.naturalHeight };
};
async function mesurerPhoto(ctx, url) {
  let d = '';
  try { d = await PE.relireObjet(ctx, url); } catch (e) { d = ''; }
  if (!/^data:image\//.test(String(d || ''))) return { err: 'illisible' };
  const octets = Math.floor((d.length - d.indexOf(',') - 1) * 3 / 4);
  let m = null;
  try { m = await ctx.images.executer(MESURER.toString(), d); } catch (e) { m = null; }
  if (!m || m.err) return { err: 'illisible', octets };
  return { l: m.l, h: m.h, octets };
}

async function controlerRendu(ctx, lot, f) {
  const C = [];
  const c = (cle, r, v) => C.push({ cle, r, v: v || {} });
  const s = FI().versSaisie(lot, f);
  const ph = FI().photosFiche(lot, f).filter((p) => p.url);
  // 1. la photo dans la carte : la boutique la cadre en 3:4
  const mesures = await Promise.all(ph.map(async (p) => Object.assign({ id: p.id }, await mesurerPhoto(ctx, p.url))));   // ensemble : une à une, 23 pièces prenaient deux minutes
  const m0 = mesures[0];
  if (!m0 || m0.err) c('carte', 'non', { quoi: 'illisible' });
  else {
    const ratio = m0.h / m0.l;
    if (ratio < 1.15 || ratio > 1.5) c('carte', 'att', { quoi: 'recadree', l: m0.l, h: m0.h });
    else c('carte', 'ok', { l: m0.l, h: m0.h });
  }
  const illisibles = mesures.filter((m) => m.err).length;
  if (illisibles && m0 && !m0.err) c('photos', 'non', { quoi: 'illisibles', n: illisibles });
  // 2. le nom : 2 lignes dans la carte, environ 40 caractères
  const n = String(s.name || '').length;
  if (!n) c('nom', 'non'); else if (n > 48) c('nom', 'att', { n }); else c('nom', 'ok', { n });
  // 3. le prix
  if (!(s.price > 0)) c('prix', 'non'); else c('prix', 'ok', { prix: s.price });
  // 4. la pastille de couleur : la boutique doit connaître sa teinte
  const coul = s.colors[0] || '';
  const hex = coul ? D.couleurHex(ctx.magasin, coul) : '';
  if (!coul) c('couleur', 'non'); else if (String(hex).toUpperCase() === '#CCC') c('couleur', 'att', { quoi: 'sans_teinte', couleur: coul });
  else c('couleur', 'ok', { couleur: coul, hex });
  // 5. les tailles : une taille à zéro s'affiche barrée
  const zero = s.sizes.filter((t) => !(Number(s.stock[t + '-' + coul]) > 0));
  if (!s.sizes.length) c('tailles', 'non'); else if (zero.length) c('tailles', 'att', { quoi: 'barrees', tailles: zero }); else c('tailles', 'ok', { n: s.sizes.length });
  // 6. la description : pliée après trois lignes sur téléphone ; trop longue, personne ne la lit
  const ld = String(s.description || '').length;
  if (!ld) c('description', 'non'); else if (ld > 1400) c('description', 'att', { quoi: 'longue', n: ld }); else c('description', 'ok', { n: ld });
  // 7. le poids des images (la principale se charge la première)
  if (m0 && !m0.err) {
    const ko = Math.round(m0.octets / 1024), tot = Math.round(mesures.reduce((x, m) => x + (m.octets || 0), 0) / 1024);
    c('poids', ko > 900 ? 'att' : 'ok', { ko, total: tot });
  }
  // 8. l'aperçu de partage (et Google) : une image EN LIGNE, un nom, un prix
  if (!/^https:\/\//.test(String(s.image || ''))) c('partage', 'non', { quoi: 'image_locale' }); else c('partage', 'ok');
  // 8b. l'ensemble (2026-12-07) : le volet « L'ensemble » de la page produit montre la photo de face de chaque pièce,
  //     recadrée en 3:4. Une pièce sans photo de face : la fiche est créée en PIÈCE SIMPLE, sans volet (versSaisie) —
  //     un avertissement, pas un blocage ; une photo illisible, elle, casserait le volet.
  const ens = FI().ensembleDe(lot, f, true);
  if (ens) {
    const sans = [], recadrees = [], illis = [];
    for (const x of ens.pieces) {
      if (!x.faceId || !x.face) { sans.push(x.nom); continue; }
      const m = await mesurerPhoto(ctx, x.face);
      if (m.err) illis.push(x.nom);
      else { const ra = m.h / m.l; if (ra < 1.15 || ra > 1.5) recadrees.push(x.nom); }
    }
    const v = { n: ens.pieces.length, sans, illisibles: illis, recadrees };
    c('ensemble', illis.length ? 'non' : ((sans.length || recadrees.length) ? 'att' : 'ok'), v);
  }
  // 9. l'anglais : la boutique traduit le nom et la description à la première visite en anglais
  c('anglais', 'att', { quoi: 'auto' });
  return C;
}

// ── LA VÉRIFICATION : huit colonnes, la pire case de chaque ──
function verifierFiche(ctx, lot, f) {
  const C3 = FI().controler(ctx, lot, f);
  const ph = FI().photosFiche(lot, f);
  const qc = ph.filter((p) => p.studio);
  const qualite = qc.some((p) => p.qc === 'non') ? 'att' : (qc.some((p) => p.qc === 'att') ? 'att' : (qc.length ? 'ok' : 'na'));
  const rendu = f.rendu && Array.isArray(f.rendu.controles) ? f.rendu.controles : null;
  const vet = FI().familleDe(f.categorie) === 'vetements';
  const cases = {}, details = [];
  Object.keys(COLONNES).forEach((col) => {
    let r = 'na';
    COLONNES[col].forEach((cle) => {
      if (cle === 'qualite') { r = PIRE(r, qualite); if (qualite !== 'ok' && qualite !== 'na') details.push({ col, cle: 'qualite', r: qualite }); return; }
      if (cle === 'rendu') {
        if (!rendu) { r = PIRE(r, 'att'); details.push({ col, cle: 'rendu_pas_vu', r: 'att' }); return; }
        rendu.forEach((x) => { if (x.cle === 'anglais') return; r = PIRE(r, x.r); if (x.r !== 'ok') details.push({ col, cle: 'rendu_' + x.cle, r: x.r, v: x.v }); });
        if (r === 'na') r = 'ok';
        return;
      }
      C3.filter((x) => x.cle === cle).forEach((x) => { r = PIRE(r, x.r); if (x.r !== 'ok') details.push({ col, cle: x.cle, r: x.r, v: x.v }); });
    });
    // « sans objet » : l'étiquetage d'un bijou, la cabine d'une pièce qui ne l'exige pas, la qualité sans Studio
    if (col === 'etiquetage' && !vet) r = 'na';
    else if (r === 'na' && ['qualite', 'cabine'].indexOf(col) < 0) r = 'ok';
    cases[col] = r;
  });
  const bloque = Object.keys(cases).some((k) => cases[k] === 'non');
  return { cases, details, verdict: bloque ? 'bloquee' : 'prete' };
}

// ── LA PAGE EN LIGNE ──
const html2txt = (h) => String(h || '').replace(/&amp;/g, '&').replace(/&#0*39;|&apos;|&#x27;/g, "'").replace(/&quot;/g, '"')
  .replace(/&rsquo;|&#8217;/g, '’').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;|&#160;/g, ' ')
  .replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCodePoint(parseInt(n, 16))).replace(/\s+/g, ' ');
async function lire(url, init) {
  const f = global.fetch;
  if (typeof f !== 'function') return { status: 0, texte: '' };
  try {
    const r = await f(url, Object.assign({ redirect: 'manual', signal: (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) ? AbortSignal.timeout(20000) : undefined }, init || {}));
    const texte = (init && init.method === 'HEAD') ? '' : await r.text();
    return { status: r.status, texte, vers: r.headers && r.headers.get ? r.headers.get('location') || '' : '' };
  } catch (e) { return { status: 0, texte: '', erreur: String((e && e.message) || e).slice(0, 120) }; }
}
/* (2027-01-01, sa capture : « ✕ test.sandriza.com (page 301) » alors que la page répond) /produit/<identifiant> REDIRIGE vers
   l'adresse à référence publique (product-og.php) : on suit, mais seulement sur le site démo — jamais vers la boutique publique. */
async function lirePage(url, init) {
  let r, u = url;
  for (let n = 0; n < 4; n++) {
    r = await lire(u, init);
    if ([301, 302, 307, 308].indexOf(r.status) < 0 || !r.vers) return r;
    let v; try { v = new URL(r.vers, u); } catch (e) { return r; }
    if (v.hostname !== new URL(DEMO).hostname) return r;
    v.protocol = 'https:'; u = v.href;
  }
  return r;
}
async function verifierEnLigne(ctx, p) {
  const prix = Number(p.price) || 0;
  const formes = [prix.toFixed(2), prix.toFixed(2).replace('.', ','), String(prix)];
  const res = { le: ctx.maintenant(), demo: true, domaines: {}, photos: null };
  const urls = [p.image].concat(Array.isArray(p.additionalImages) ? p.additionalImages : Object.values(p.additionalImages || {})).filter((u) => /^https:\/\//.test(String(u || '')));
  const [r, ...tetes] = await Promise.all([lirePage(DEMO + '/produit/' + encodeURIComponent(p.id), { headers: { 'User-Agent': UA_ROBOT, 'Accept': 'text/html' } })]
    .concat(urls.map((u) => lire(u, { method: 'HEAD' }))));
  const t = html2txt(r.texte);
  const og = /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i.exec(r.texte) || /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i.exec(r.texte);
  res.domaines[DEMO.replace('https://', '')] = {
    page: r.status === 200 ? 'ok' : 'non', status: r.status,
    nom: r.status === 200 && t.indexOf(String(p.name || '')) >= 0 ? 'ok' : 'non',
    prix: r.status === 200 && formes.some((x) => t.indexOf(x) >= 0) ? 'ok' : 'non',
    partage: og ? 'ok' : 'non',
  };
  const rates = tetes.filter((x) => x.status !== 200).length;
  res.photos = { n: urls.length, rates, r: urls.length && !rates ? 'ok' : 'non' };
  // (2026-12-07) un ensemble : la photo de face (et de dos) de CHAQUE pièce, celles que montre le volet « L'ensemble »
  const ens = p.ensemble && Array.isArray(p.ensemble.pieces) ? p.ensemble.pieces : [];
  if (ens.length) {
    let n = 0, ratesE = 0;
    const sansFace = [];
    for (const x of ens) {
      if (!/^https:\/\//.test(String(x.face || ''))) sansFace.push(String(x.nom || ''));
      for (const u of [x.face, x.dos]) {
        if (!/^https:\/\//.test(String(u || ''))) continue;
        n++;
        const r = await lire(u, { method: 'HEAD' });
        if (r.status !== 200) ratesE++;
      }
    }
    res.ensemble = { pieces: ens.length, n, rates: ratesE, sansFace, r: !ratesE && !sansFace.length ? 'ok' : 'non' };
  }
  const tout = Object.keys(res.domaines).every((k) => ['page', 'nom', 'prix', 'partage'].every((x) => res.domaines[k][x] === 'ok')) && res.photos.r === 'ok'
    && (!res.ensemble || res.ensemble.r === 'ok');
  res.r = tout ? 'ok' : 'non';
  return res;
}

// ── LE RÉSUMÉ ──
function resumeDe(ctx, lot) {
  const lignes = [];
  let studio = 0, refaites = 0;
  lot.photos.forEach((p) => { const s = p.studio || {}; if (s.choix === 'resultat') { studio++; if (s.repris || (s.essais || 0) > 1) refaites++; } });
  Object.keys(lot.fiches || {}).forEach((k) => {
    const f = lot.fiches[k];
    const ph = FI().photosFiche(lot, f);
    const v = f.verif || null;
    const etat = f.creer === false ? 'laissee' : (f.produitId ? (relue(f) && relue(f).r === 'non' ? 'en_ligne_a_voir' : 'creee')
      : (f.publication && f.publication.motif ? 'refusee' : (v && v.verdict === 'bloquee' ? 'bloquee' : 'a_publier')));
    const faits = [];
    const g = ph.filter((p) => p.studio).length;
    if (g) faits.push({ c: 'studio', n: g });
    if (f.categorie) faits.push({ c: 'categorie', v: f.categorie });
    if (f.couleurs && f.couleurs[0]) faits.push({ c: 'couleur', v: f.couleurs[0] });
    if (f.entretien && f.entretien.confirmee && f.entretien.source === 'etiquette') faits.push({ c: 'composition' });
    if ((f.tailles || []).length) faits.push({ c: 'tailles', n: f.tailles.length, q: (f.tailles || []).reduce((x, t) => x + (Number(f.stock[t]) || 0), 0) });
    // la cabine se lit sur la FICHE (elle a pu être préparée depuis), pas sur ce qui était vrai à la création
    const pc = f.produitId ? D.produit(ctx.magasin, f.produitId) : null;
    const cabine = pc && ph.some((x) => x.role === 'dos') && CAB.cabineRequise(pc.category, pc.name) && !CAB.cabineEnsemble(pc) ? (pc.photoDos ? 'faite' : 'a_faire') : '';
    if (cabine) faits.push({ c: cabine === 'faite' ? 'cabine' : 'sans_cabine' });
    if (f.sku) faits.push({ c: 'sku', v: f.sku });
    // (2026-12-07) l'ensemble : vendu en ensemble (ses pièces), ou parti en pièce simple (pourquoi)
    const ens = FI().ensembleDe(lot, f, true);
    let ensN = 0;
    if (ens && ens.pieces.length >= 2) {
      const pe = f.publication && f.publication.ensemble;
      const perdu = !!(f.produitId && pe && pe.enregistre < pe.voulu);
      if (ens.pieces.every((x) => x.faceId) && !perdu) { ensN = ens.pieces.length; faits.unshift({ c: 'ensemble', pieces: ens.pieces.map((x) => x.nom) }); }
      else faits.unshift({ c: 'ens_simple', quoi: perdu ? 'perdu' : 'sans_face', sans: ens.pieces.filter((x) => !x.faceId).map((x) => x.nom) });
    }
    lignes.push({ groupe: k, nom: f.nom || '', etat, cabine, ensemble: ensN, produitId: f.produitId || '', photos: ph.length, studio: g, image: (ph[0] && ph[0].url) || '',
      motif: (f.publication && f.publication.motif) || '', detail: (f.publication && f.publication.detail) || '', faits,
      enLigne: relue(f), verif: v ? { cases: v.cases, details: v.details } : null });
  });
  const cout = (n) => Math.round((Number(n) || 0) * 100) / 100;
  return { lignes, totaux: { creees: lignes.filter((l) => l.produitId).length, ensembles: lignes.filter((l) => l.produitId && l.ensemble).length, aCompleter: lignes.filter((l) => !l.produitId && l.etat !== 'laissee').length,
    laissees: lignes.filter((l) => l.etat === 'laissee').length, studio, refaites, originaux: lot.photos.length,
    couts: { studio: cout(lot.coutStudio), fiches: cout(lot.coutFiches), analyse: cout((lot.cout || 0) - (lot.coutStudio || 0) - (lot.coutFiches || 0)), total: cout(lot.cout) } } };
}

async function reponse(ctx, lot, plus) {
  return Object.assign({ ok: true, lot, etat: FI().etatFiches(ctx, lot), ref: FI().referentiel(ctx), moi: await moi(ctx), resume: resumeDe(ctx, lot) }, plus || {});
}

/* (2026-12-27, sa demande : « ils devront pouvoir être compatibles à la cabine ») Une fiche importée est créée SANS photo de dos
   désignée (la cabine l'exigerait aussitôt). Le lot, lui, sait laquelle c'est : la fenêtre Produit la demande ici.
   lier : la face et le dos sont rattachés à leur rendu payé, au registre de la cabine — le recadrage, les franges et la
   luminosité ont changé leurs octets, et le serveur ne les reconnaîtrait plus. Gratuit. */
async function cabineDos(ctx, produitId, lier) {
  const id = String(produitId || ''), p = id && D.produit(ctx.magasin, id);
  if (!p) return non('produit_introuvable');
  for (const lot of IP().lire(ctx).lots) {
    const f = Object.values(lot.fiches || {}).find((x) => x && x.produitId === id);
    if (!f) continue;
    const ph = FI().photosFiche(lot, f).filter((x) => x.url), i = ph.findIndex((x) => x.role === 'dos');
    const autres = (Array.isArray(p.additionalImages) ? p.additionalImages : Object.values(p.additionalImages || {})).filter(Boolean);
    // les photos ont été ajoutées ou retirées depuis : on ne devine pas
    if (i < 1 || autres.length !== ph.length - 1) return non('dos_inconnu');
    const dos = autres[i - 1];
    let reconnues = 0;
    if (lier) for (const [x, image] of [[ph[0], p.image], [ph[i], dos]]) {
      const s = (lot.photos.find((y) => y.id === x.id) || {}).studio || {};
      if (s.choix !== 'resultat' || s.geste !== 'fantome') continue;
      const ST = require('./studio').interne;
      let tnb = s.tnbId || '';
      if (!tnb) { const d = await ST.dernierRendu(ctx, x.id); tnb = (d && d.ok && d.id) || ''; }
      if (!tnb) continue;
      const r = await ST.tnbAppel(ctx, 'cabineFiliation', { parent: 'tnb:' + tnb, image: String(image) });
      if (r && r.ok) reconnues++;
    }
    return { ok: true, dos, reconnues };
  }
  return non('dos_inconnu');
}

/* ══ LA CABINE, TOUTE SEULE (2026-12-27, sa demande : « mes photos de dos ne se sont pas définies automatiquement… et ça doit être
   automatisé aussi ») ══ Le serveur n'accepte un dos désigné que si la cabine est prête (lib-cabine.php) : la fiche est donc créée,
   les deux essayages partent (PAYANTS, au prix annoncé avant « Créer »), puis le dos est désigné. Un essayage raté n'est JAMAIS repris ici. */
const parFantome = (lot, id) => { const s = (lot.photos.find((x) => x.id === id) || {}).studio || {}; return s.choix === 'resultat' && s.geste === 'fantome'; };
/* (2026-12-27, « mes coûts d'achat… l'entrepôt non plus… dans les fiches à corriger aussi ») RÉTABLIR ce que le lot sait et que la fiche
   a perdu. Jugé sur la fiche RELUE AU SERVEUR (products_fetch_full), jamais sur la copie du poste ; seulement ce qui y est VIDE :
   une valeur ressaisie n'est pas touchée. Emplacement : les tailles en stock qui n'en ont pas. */
async function retablir(ctx, lot) {
  const voulues = gardees(lot).map((k) => lot.fiches[k]).filter((f) => f.produitId && (f.cout > 0 || f.entrepot));
  if (!voulues.length) return { ok: true, corrigees: [] };
  let j; try { j = await ctx.turso('products_fetch_full', {}); } catch (e) { return non('reseau'); }
  if (!j || !Array.isArray(j.products)) return non('reseau');
  const connus = new Set((D.entrepots(ctx.magasin) || []).map((w) => String(w.id))), corrigees = [], echecs = [];
  for (const f of voulues) {
    const p = j.products.find((x) => x && String(x.id) === String(f.produitId)); if (!p) continue;
    const patch = {};
    if (f.cout > 0 && (p.acquisitionCost == null || p.acquisitionCost === '')) patch.acquisitionCost = f.cout;
    if (f.entrepot && connus.has(String(f.entrepot))) {
      const l = Object.assign({}, p.warehouseLocations && !Array.isArray(p.warehouseLocations) ? p.warehouseLocations : {}); let n = 0;
      Object.keys(p.stock || {}).forEach((k) => { if (Number(p.stock[k]) > 0 && !l[k]) { l[k] = f.entrepot; n++; } });
      if (n) patch.warehouseLocations = l;
    }
    if (!Object.keys(patch).length) continue;
    const r = await PE.upsertPatch(ctx, 'products', p.id, patch, null);
    if (r && r.ok) { PE.produitLocal(ctx, p.id, patch); corrigees.push(p.name || p.id); } else echecs.push(p.name || p.id);
  }
  return { ok: true, corrigees, echecs };
}
async function cabineDevis(ctx, lot, creees) {
  const pieces = [], sans = [];
  for (const k of gardees(lot)) {
    const f = lot.fiches[k], p = f.produitId ? D.produit(ctx.magasin, f.produitId) : null;
    if (creees ? (!p || p.photoDos) : f.produitId) continue;
    if (!CAB.cabineRequise(p ? p.category : f.categorie, p ? p.name : f.nom)) continue;
    if (CAB.cabineEnsemble(p || { category: f.categorie, ensemble: FI().ensembleDe(lot, f) })) continue;   // (2026-12-29) facultative pour un ensemble : jamais comptée ni lancée d'office
    const ph = FI().photosFiche(lot, f).filter((x) => x.url), dos = ph.find((x) => x.role === 'dos');
    if (!dos || ph[0] === dos) continue;
    if (parFantome(lot, ph[0].id) && parFantome(lot, dos.id)) pieces.push({ id: k, face: ph[0].url, dos: dos.url }); else sans.push(f.nom || '');
  }
  const r = { ok: true, pieces: pieces.map((x) => x.id), sans, prix: null, credits: 0, dollars: 0 };
  for (const x of pieces.slice(0, 3)) {
    const t = await CAB.cabineTableau(ctx, x.face, x.dos, 'fd');
    if (t.ok && !t.ouverte) return Object.assign(r, { ouverte: false });
    if (!t.ok || t.prixParEssai == null) continue;
    const n = pieces.length * (t.angles || []).filter((a) => a.exige).length;
    return Object.assign(r, { ouverte: true, prix: t.prixParEssai, credits: n * t.creditsParEssai, dollars: Math.round(n * t.prixParEssai * 1000) / 1000 });
  }
  return r;   // aucun prix lu : rien ne peut être annoncé, donc rien ne se lance
}
/* UNE pièce, un pas à la fois ; rappelée tant que l'état est « cours ». lancer : la première fois seulement — un essayage échoué
   entre-temps n'est donc jamais relancé tout seul. Ce qui est déjà payé ne l'est pas deux fois (le serveur le refuse). */
async function cabinePiece(ctx, lotId, gid, opts) {
  const { lot } = relire(ctx, lotId), o = (opts && typeof opts === 'object') ? opts : {};
  if (!lot) return non('lot_introuvable');
  const f = (lot.fiches || {})[String(gid || '')], p = f && f.produitId ? D.produit(ctx.magasin, f.produitId) : null;
  if (!p) return non('produit_introuvable');
  const etat = (e) => ({ ok: true, etat: e });
  if (p.photoDos) return etat('faite');
  const d = await cabineDos(ctx, f.produitId, !!o.lancer);
  if (!d.ok) return etat('dos_inconnu');
  const q = { face: CAB.faceDe(p), dos: d.dos, vues: p.cabineVues }, OPS = require('./cabine');
  const designer = async () => {
    const r = await PE.upsertPatch(ctx, 'products', p.id, { photoDos: d.dos }, null);
    if (!(r && r.ok)) return non('dos_refuse', { detail: String((r && r.erreur) || '').slice(0, 200) });
    PE.produitLocal(ctx, p.id, { photoDos: d.dos });
    return etat('faite');
  };
  if (!CAB.cabineRequise(p.category, p.name) || CAB.cabineEnsemble(p)) return designer();
  const lire = () => CAB.cabineTableau(ctx, q.face, q.dos, q.vues);
  let t = await lire();
  if (!t.ok) return non('cabine_injoignable', { detail: t.detail || t.motif });
  if (!t.ouverte) return designer();
  if (t.photosManquantes || !(t.face && t.face.reconnue) || !(t.dos && t.dos.reconnue)) return etat('non_reconnue');
  if (t.identiques) return etat('identiques');
  const de = (e) => (t.angles || []).filter((a) => a.exige && a.etat === e);
  if (!t.pret) {
    if (de('rejete').length) return etat('ratee');
    if (o.lancer) {
      for (const a of de('a_faire')) {
        const r = await OPS['cabine:essayer'](ctx, Object.assign({ angle: a.angle, prixAnnonce: o.prix, produit: p.id }, q));
        if (!(r && r.ok)) return non((r && r.motif) || 'echec', { detail: (r && r.detail) || '' });
      }
      return etat('cours');
    }
    for (const a of de('cours')) if (a.tnb) await OPS['cabine:suivre'](ctx, { id: a.tnb });
    t = await lire();
    if (!t.ok) return non('cabine_injoignable', { detail: t.detail || t.motif });
    if (!t.pret) return etat(de('rejete').length ? 'ratee' : (de('cours').length ? 'cours' : 'echouee'));
  }
  const fin = await designer();
  // les calques (gratuits) : manqués ici, ils se refont à l'ouverture de la fiche
  if (fin.ok) try { await OPS['cabine:calquer'](ctx, Object.assign({ couleurs: [{ face: q.face, dos: q.dos }] }, q)); } catch (e) {}
  return fin;
}

module.exports = {
  'importphotos:cabineDevis': (ctx, lotId, creees) => IP().garde(ctx, async () => {
    const { lot } = relire(ctx, lotId);
    return lot ? cabineDevis(ctx, lot, !!creees) : non('lot_introuvable');
  }),
  'importphotos:retablir': (ctx, lotId) => IP().garde(ctx, async () => {
    const { lot } = relire(ctx, lotId);
    return lot ? retablir(ctx, lot) : non('lot_introuvable');
  }),
  'importphotos:cabinePiece': (ctx, lotId, gid, opts) => IP().garde(ctx, () => cabinePiece(ctx, lotId, gid, opts)),
  'importphotos:cabineDos': (ctx, produitId, lier) => IP().garde(ctx, () => cabineDos(ctx, produitId, !!lier)),

  'importphotos:publication': (ctx, lotId) => IP().garde(ctx, async () => {
    const { lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    if (ETAPES.indexOf(lot.etape) < 0) return non('fiches_pas_pretes');
    return reponse(ctx, lot);
  }),

  'importphotos:rendu': (ctx, lotId, gid, onglet, avecStyle) => IP().garde(ctx, async () => {
    const { o, lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    if (ETAPES.indexOf(lot.etape) < 0) return non('fiches_pas_pretes');
    const f = (lot.fiches || {})[String(gid || '')];
    if (!f) return non('piece_introuvable');
    const PP = require('./page-produit').interne;
    let r, css;
    try {
      r = await PP.dessiner(ctx, FI().versSaisie(lot, f), onglet === 'detail' ? 'detail' : 'card');
      if (avecStyle) css = await PP.feuilles(ctx);   // une fois par fenêtre : 1,2 Mo
    } catch (e) { return non('echec', { detail: String((e && e.message) || e).slice(0, 200) }); }
    if (lot.etape === 'fiches_pretes') { lot.etape = 'rendu'; IP().ecrire(ctx, o); }
    return { ok: true, html: r.html, fonds: r.fonds, css };
  }),

  'importphotos:renduControler': (ctx, lotId, gid) => IP().garde(ctx, async () => {
    const { lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    if (ETAPES.indexOf(lot.etape) < 0) return non('fiches_pas_pretes');
    const f = (lot.fiches || {})[String(gid || '')];
    if (!f) return non('piece_introuvable');
    const C = await controlerRendu(ctx, lot, f);
    const { o: o2, lot: lot2 } = relire(ctx, lotId);
    const f2 = lot2 && lot2.fiches[String(gid)];
    if (!f2) return non('piece_introuvable');
    f2.rendu = { le: ctx.maintenant(), controles: C };
    if (lot2.etape === 'fiches_pretes') lot2.etape = 'rendu';
    IP().ecrire(ctx, o2);
    return reponse(ctx, lot2);
  }),

  'importphotos:verifier': (ctx, lotId) => IP().garde(ctx, async () => {
    const { lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    if (ETAPES.indexOf(lot.etape) < 0 || lot.etape === 'termine') return non('fiches_pas_pretes');
    // une fiche dont le rendu n'a pas été regardé est mesurée maintenant
    const mesures = {};
    for (const k of aPublier(lot)) { if (!lot.fiches[k].rendu) mesures[k] = await controlerRendu(ctx, lot, lot.fiches[k]); }
    const { o: o2, lot: lot2 } = relire(ctx, lotId);
    if (!lot2) return non('lot_introuvable');
    const qui = await moi(ctx);
    Object.keys(mesures).forEach((k) => { if (lot2.fiches[k]) lot2.fiches[k].rendu = { le: ctx.maintenant(), controles: mesures[k] }; });
    aPublier(lot2).forEach((k) => { const f = lot2.fiches[k]; f.verif = Object.assign(verifierFiche(ctx, lot2, f), { le: ctx.maintenant() }); });
    const avant = lot2.verif || {};
    lot2.verif = { le: ctx.maintenant(), par: qui, double: !!avant.double, approuve: null };
    if (lot2.etape === 'fiches_pretes' || lot2.etape === 'rendu') lot2.etape = 'verification';
    IP().ecrire(ctx, o2);
    return reponse(ctx, lot2);
  }),

  'importphotos:verifReglage': (ctx, lotId, r) => IP().garde(ctx, async () => {
    const { o, lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    if (!lot.verif) return non('pas_verifie');
    lot.verif.double = !!(r && r.double);
    if (!lot.verif.double) lot.verif.approuve = null;
    IP().ecrire(ctx, o);
    return reponse(ctx, lot);
  }),

  'importphotos:approuver': (ctx, lotId) => IP().garde(ctx, async () => {
    const { o, lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    if (!lot.verif) return non('pas_verifie');
    const qui = await moi(ctx);
    if (!qui) return non('session');
    if (lot.verif.par && lot.verif.par.id === qui.id) return non('meme_personne');
    lot.verif.approuve = { id: qui.id, nom: qui.nom, le: ctx.maintenant() };
    IP().ecrire(ctx, o);
    return reponse(ctx, lot);
  }),

  'importphotos:publierUn': (ctx, lotId, gid, opts) => IP().garde(ctx, async () => {
    const { lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    if (['verification', 'publication'].indexOf(lot.etape) < 0 || !lot.verif) return non('pas_verifie');
    if (lot.verif.double && !lot.verif.approuve) return non('approbation_requise');
    const f = (lot.fiches || {})[String(gid || '')];
    if (!f || f.creer === false) return non('piece_introuvable');
    if (f.produitId) return { ok: true, deja: true, produitId: f.produitId };
    // les contrôles, REFAITS au moment de publier (la fiche a pu changer)
    const v = verifierFiche(ctx, lot, f);
    if (v.verdict === 'bloquee') return non('fiche_bloquee', { details: v.details.filter((d) => d.r === 'non') });
    const s = FI().versSaisie(lot, f);
    const o2 = (opts && typeof opts === 'object') ? opts : {};
    const saisie = Object.assign({}, s, { active: true, regime: 'normal', seuilAuto: true, sku: D.prochainSku(ctx.magasin, s.category) || '' });
    // le calque de la cabine n'existe jamais à l'importation : la photo de dos reste sur la fiche, la cabine se prépare après
    // (2026-12-27) un article que la cabine n'exige pas (écharpe, sac…) garde son dos dès la création
    const sansCabine = !!(o2.sansCabine && saisie.photoDos && CAB.cabineRequise(saisie.category, saisie.name) && !CAB.cabineEnsemble(saisie));
    if (sansCabine || !saisie.photoDos) delete saisie.photoDos;
    let r;
    try { r = await require('./produit-enregistrer')['produit:enregistrer'](ctx, null, saisie); }
    catch (e) { r = { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
    const { o: o3, lot: lot3 } = relire(ctx, lotId);
    const f3 = lot3 && lot3.fiches[String(gid)];
    if (!f3) return non('lot_introuvable');
    if (r && r.ok && r.id) {
      f3.produitId = String(r.id); f3.sku = saisie.sku;
      f3.publication = { ok: true, le: ctx.maintenant(), sansCabine };
      // (2026-12-07) l'ensemble voulu : relu dans la fiche enregistrée (produit-enregistrer peut le refuser en silence)
      if (s.ensemble && Array.isArray(s.ensemble.pieces)) {
        let pr = null;
        try { pr = D.produit(ctx.magasin, f3.produitId); } catch (e) { pr = null; }
        const eu = pr && pr.ensemble && Array.isArray(pr.ensemble.pieces) ? pr.ensemble.pieces.length : 0;
        f3.publication.ensemble = { voulu: s.ensemble.pieces.length, enregistre: eu };
      }
      lot3.etape = 'publication';
    } else {
      f3.publication = { ok: false, le: ctx.maintenant(), motif: (r && r.motif) || 'echec', detail: String((r && (r.detail || (r.mots || []).join(', '))) || '').slice(0, 200) };
    }
    IP().ecrire(ctx, o3);
    if (f3.produitId) require('../photos-donnees').lierLot(ctx, { photos: lot3.photos, fiches: { [String(gid)]: f3 } });   // (2026-12-28) originaux et rendus, liés à la fiche
    const rep = await reponse(ctx, lot3);
    if (!(r && r.ok)) return Object.assign(rep, { ok: false, motif: (r && r.motif) || 'echec', detail: f3.publication.detail, cabine: r && r.motif === 'cabine_requise' });
    return Object.assign(rep, { produitId: f3.produitId });
  }),

  'importphotos:enLigne': (ctx, lotId, gid) => IP().garde(ctx, async () => {
    const { lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    const f = (lot.fiches || {})[String(gid || '')];
    if (!f || !f.produitId) return non('pas_publiee');
    const p = D.produit(ctx.magasin, f.produitId);
    if (!p) return non('produit_introuvable');
    const res = await verifierEnLigne(ctx, p);
    const { o: o2, lot: lot2 } = relire(ctx, lotId);
    const f2 = lot2 && lot2.fiches[String(gid)];
    if (!f2) return non('lot_introuvable');
    f2.enLigne = res;
    IP().ecrire(ctx, o2);
    return reponse(ctx, lot2);
  }),

  'importphotos:terminer': (ctx, lotId) => IP().garde(ctx, async () => {
    const { o, lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    if (['verification', 'publication', 'termine'].indexOf(lot.etape) < 0) return non('pas_verifie');
    lot.etape = 'termine'; lot.termineLe = ctx.maintenant();
    IP().ecrire(ctx, o);
    IP().oublierAttente(ctx, lot.photos.filter((p) => p.local));   // les photos écartées ne servent plus
    return reponse(ctx, lot);
  }),
};
Object.defineProperty(module.exports, 'interne', { value: { controlerRendu, verifierFiche, verifierEnLigne, resumeDe }, enumerable: false });
