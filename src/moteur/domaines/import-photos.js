'use strict';
/* ══ IMPORTATION DE PHOTOS (2026-12-07, sa demande : « un module complet pour l'importation de photos, qui analyse mes
   photos, me demande de choisir — photo 1 et 2 c'est une pièce face/dos, photo 3 c'est un bijou —, puis une création de
   fiche automatisée… un game changer ») ═════════════════════════════════════════════════════════════════════════════
   LOT 1 — le dépôt, l'analyse et le regroupement :
     · importphotos:nouveau     un lot (son nom, sa date) — les photos déposées y sont rangées dans la Photothèque,
                                 sous le lot « Import photos — <date> » (le même timbre que lot:ouvrir) ;
     · importphotos:ajouter     UNE photo : importée dans la Photothèque (dédoublonnée au contenu), notée dans le lot ;
     · importphotos:analyser    jusqu'à 4 photos d'un coup, regardées par Claude : quel genre de pièce, quelle catégorie,
                                 quel rôle (face, dos, détail, portée, étiquette), sur mannequin ou non, couleurs, et ce
                                 qu'une étiquette dit (composition, taille) ;
     · importphotos:regrouper   les descriptions relues ENSEMBLE (texte seul, aucune image : bon marché) → les pièces,
                                 chacune avec ses photos et leur rôle, et une confiance ; repli sans IA : les photos
                                 qui se suivent et décrivent la même pièce ;
     · importphotos:modifier    ce qu'elle corrige : un rôle, une photo changée de pièce, deux pièces fusionnées, une
                                 pièce scindée, son nom ou sa catégorie ; « confirmer » fige le regroupement ;
     · importphotos:etat        les lots (les 20 derniers) et le lot ouvert ;
     · importphotos:retirerLot  le lot oublié — ses photos RESTENT dans la Photothèque.
   ⚠ RIEN N'EST CRÉÉ dans la boutique à ce stade : ni produit, ni fiche. Les photos sont dans la Photothèque.
   ⚠ L'ÉTAT DU LOT est gardé dans la mémoire de l'application (sz_import_photos), SANS aucune image : des adresses et des
     descriptions. Les images d'analyse vivent en mémoire vive le temps de la session (ctx.etat.__ipJpeg), sinon relues.
   ⚠ LE TRI AVANT L'IMPORT (2026-12-07, sa capture du dépôt : « il ne faut pas les importer avant de faire le tri… les
     analyser et ensuite ceux choisis on les importe ») : `ajouter` ne touche PLUS la Photothèque. La photo est LUE et
     gardée sur le poste (dossier de l'application, import-photos/<lot>/), avec sa vignette ; l'analyse et le
     regroupement la lisent là. C'est `deposer`, APRÈS la confirmation, qui importe dans la Photothèque les photos
     CHOISIES — une photo écartée n'y entre jamais. À ce moment, la photo prend l'identité de la Photothèque (id, code,
     adresse) : les étapes suivantes (Studio, fiches, publication) ne voient aucune différence. Le Studio refuse un lot
     dont une photo choisie n'est pas encore importée (depot_incomplet). Les fichiers du poste partent avec le lot.
   ⚠ UNE DESCRIPTION N'EST JAMAIS UN FAIT : la catégorie et le rôle sont des PROPOSITIONS, montrées avec leur confiance,
     et c'est elle qui confirme. */
const { non } = require('../outils');
const CLES = require('../cles.json');

const CLE = 'sz_import_photos', MAX_PHOTOS = 300, MODELE = 'claude-sonnet-5';
const GENRES = ['vetement', 'bijou', 'accessoire', 'chaussure', 'etiquette', 'autre'];
const ROLES = ['face', 'dos', 'detail', 'porte', 'etiquette', 'plat', 'ecarter'];
const CATS = () => Object.keys(CLES.CAT_LABELS || {});   // vivante : les catégories ajoutées par la boutique y sont
const TYPES = ['robe', 'haut', 'bas', 'collier', 'bracelet', 'boucles', 'bague', 'sac', 'ceinture', 'chapeau', 'foulard',
  'montre', 'lunettes', 'broche', 'cheveux', 'gants', 'accessoire', 'chaussure', 'manteau', 'autre'];

/* LES ENSEMBLES (2026-12-07, sa demande : « que tu sois en mesure de détecter les ensembles »). Deux cas, que l'analyse
   distingue : l'ENSEMBLE COORDONNÉ (2 ou 3 pièces assorties, vendues ENSEMBLE — la fiche d'ensemble du 2026-12-04, ses
   types ci-dessous, ceux de produit-enregistrer) et la photo de TENUE (des pièces différentes portées ensemble : c'est
   une photo, pas un article). Chaque photo d'un ensemble dit la pièce qu'elle montre SEULE (1, 2, 3) ou 0, l'ensemble. */
const ENS_TYPES = ['haut', 'bas', 'robe', 'jupe', 'pantalon', 'veste', 'manteau', 'accessoire'];
const ENS_NOMS = { haut: 'Haut', bas: 'Bas', robe: 'Robe', jupe: 'Jupe', pantalon: 'Pantalon', veste: 'Veste', manteau: 'Manteau', accessoire: 'Accessoire' };
function ensembleNet(e) {
  const l = (e && Array.isArray(e.pieces)) ? e.pieces : [];
  const pieces = l.slice(0, 3).map((x, i) => {
    const type = un(x && x.type, ENS_TYPES, i ? 'bas' : 'haut');
    return { nom: txt(x && x.nom, 50) || ENS_NOMS[type], type };
  });
  return pieces.length >= 2 ? { pieces } : null;
}
const FIGES = ['confirme', 'studio', 'studio_fini', 'fiches', 'fiches_pretes', 'rendu', 'verification', 'publication', 'termine'];
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
// le dossier d'attente du poste : les photos LUES, pas encore importées (le dossier de l'application ; hors Electron, le temporaire)
function racineAttente(ctx) {
  if (ctx && ctx.dossierImportPhotos) return ctx.dossierImportPhotos;
  let base = '';
  try { const e = require('electron'); base = e && e.app && e.app.getPath ? e.app.getPath('userData') : ''; } catch (e) { base = ''; }
  return path.join(base || os.tmpdir(), 'import-photos');
}
const dossierLot = (ctx, lotId) => path.join(racineAttente(ctx), String(lotId || '').replace(/[^a-z0-9_]/gi, ''));
function lireLocal(p) { try { return fs.readFileSync(p.fichier, 'utf8'); } catch (e) { return ''; } }
function oublierLocal(p) {
  try { if (p.fichier) fs.unlinkSync(p.fichier); } catch (e) {}
  try { if (p.fichier) fs.unlinkSync(p.fichier + '.v'); } catch (e) {}
}
function oublierDossier(ctx, lotId) { try { fs.rmSync(dossierLot(ctx, lotId), { recursive: true, force: true }); } catch (e) {} }
const aDeposer = (lot) => (lot.photos || []).filter((p) => p.local && p.role !== 'ecarter');
const un = (v, liste, d) => (liste.indexOf(String(v || '')) >= 0 ? String(v) : d);
const txt = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n || 200);
// (2026-12-08, sa demande) le nom d'une pièce commence par une MAJUSCULE (« Veste à capuche zippée »)
const maj = (v) => { const t = String(v == null ? '' : v); return t ? t.charAt(0).toUpperCase() + t.slice(1) : t; };

/* ══ LES PROJETS VIVENT AU SERVEUR (2026-12-22) ══════════════════════════════════════════════════════════════════
   Son projet a disparu : il n'était que dans la mémoire du poste, et la fin de session l'oublie. Sa règle : « tout doit se
   stocker et se conserver côté serveur uniquement ». Le lot est une ligne versionnée (turso-proxy.php, import_lot) ; ses
   photos en attente sont au stockage (dossier import-attente). Ici, seulement une copie de travail en MÉMOIRE VIVE :
     · garde() relit les versions avant chaque opération, et n'en rend le résultat qu'une fois le lot PRIS par le serveur ;
     · lire()/ecrire() restent immédiats ; chaque écriture ne porte que CE QUE L'OPÉRATION A CHANGÉ (fusion à trois voies),
       si bien que deux opérations — ou deux postes — sur le même lot ne s'effacent pas ;
     · le MÊME champ changé des deux côtés : la version du serveur reste, et l'opération est refusée (lot_modifie). */
const MAG = (ctx) => ctx.etat.__ipLots || (ctx.etat.__ipLots = { lots: new Map(), lu: 0, file: Promise.resolve(), migre: false, refus: [] });
const estObjet = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const listeAId = (v) => Array.isArray(v) && v.every((x) => estObjet(x) && x.id != null);
const memeJson = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const COMPTEURS = ['cout', 'coutStudio'];
/** base = ce que nous avions lu ; nous, eux = les deux versions d'aujourd'hui. `conflits` reçoit les champs disputés. */
function fusion(base, nous, eux, conflits, chemin) {
  if (memeJson(nous, base) || memeJson(nous, eux)) return eux;
  if (memeJson(eux, base)) return nous;
  if (listeAId(nous) && listeAId(eux) && (base == null || listeAId(base))) {
    const B = new Map((base || []).map((x) => [x.id, x])), E = new Map(eux.map((x) => [x.id, x])), N = new Map(nous.map((x) => [x.id, x]));
    const out = [];
    nous.forEach((x) => {
      if (E.has(x.id)) out.push(fusion(B.get(x.id), x, E.get(x.id), conflits, chemin + '/' + x.id));
      else if (!B.has(x.id)) out.push(x);                                            // ajouté ici
      else if (!memeJson(x, B.get(x.id))) { conflits.push(chemin + '/' + x.id); }     // retiré là-bas, changé ici
    });
    eux.forEach((x) => { if (!N.has(x.id) && !B.has(x.id)) out.push(x); else if (!N.has(x.id) && !memeJson(x, B.get(x.id))) { conflits.push(chemin + '/' + x.id); out.push(x); } });
    return out;
  }
  if (estObjet(nous) && estObjet(eux) && (base == null || estObjet(base))) {
    const b = base || {}, out = {};
    new Set(Object.keys(eux).concat(Object.keys(nous))).forEach((k) => {
      if (COMPTEURS.indexOf(k) >= 0) { out[k] = Math.round(((Number(eux[k]) || 0) + (Number(nous[k]) || 0) - (Number(b[k]) || 0)) * 10000) / 10000; return; }
      const v = fusion(b[k], nous[k], eux[k], conflits, chemin + '/' + k);
      if (v !== undefined) out[k] = v;
    });
    return out;
  }
  conflits.push(chemin);
  return eux;
}
// une copie de travail : ce que l'opération lit, avec la version lue de chaque lot (pour n'écrire que ses changements)
function lire(ctx) {
  const L = [...MAG(ctx).lots.values()].filter((x) => x.json).map((x) => [x.json, JSON.parse(x.json)]);
  const o = { lots: L.map((x) => x[1]).sort((a, b) => (b.cree || 0) - (a.cree || 0)) };
  Object.defineProperty(o, '_lu', { value: new Map(L.map((x) => [x[1].id, x[0]])), enumerable: false });
  return o;
}
function ecrire(ctx, o) {
  const M = MAG(ctx);
  o.lots.forEach((lot) => {
    const j = JSON.stringify(lot), lu = o._lu.get(lot.id);
    if (j === lu) return;
    const la = M.lots.get(lot.id);
    if (!la) { if (lu) return; M.lots.set(lot.id, { json: j, serveur: '', version: 0 }); }        // lot neuf (un lot retiré entre-temps ne revient pas)
    else if (la.json === lu) la.json = j;
    // une autre opération de CE poste a écrit entre-temps : les deux changements tiennent ; même champ → le dernier geste
    else la.json = JSON.stringify(fusionLocale(lu ? JSON.parse(lu) : null, lot, JSON.parse(la.json)));
    o._lu.set(lot.id, j);
  });
  envoyer(ctx).catch(() => {});   // part tout de suite ; garde() en attend le verdict
}
const fusionLocale = (base, nous, eux) => { const c = []; const f = fusion(base, nous, eux, c, ''); return c.length ? nous : f; };
/** Pousser ce qui a changé ; rend '' ou le motif du refus. En file : un envoi à la fois. */
function envoyer(ctx) {
  const M = MAG(ctx);
  const tour = M.file.then(async () => {
    let motif = '';
    for (const [id, x] of [...M.lots]) {
      for (let essai = 0; x.json !== x.serveur; essai++) {
        if (essai > 5) { motif = 'lot_modifie'; break; }
        const part = x.json;
        let r;
        try { r = await ctx.turso('import_lot', { geste: 'ecrire', id, version: x.version, donnees: part }); }
        catch (e) {
          motif = /droit_insuffisant|lecture_seule/.test(String((e && e.message) || e)) ? 'droit' : 'serveur_injoignable';
          // le serveur ne le prendra jamais : la copie revient à la sienne
          if (motif === 'droit') { if (x.serveur) x.json = x.serveur; else M.lots.delete(id); M.refus.push(motif); }
          break; }
        if (!r || !r.ok) { motif = 'serveur_injoignable'; break; }
        if (!r.conflit) { x.serveur = part; x.version = r.version; continue; }
        if (r.retire || !r.donnees) { M.lots.delete(id); motif = 'lot_introuvable'; M.refus.push(motif); break; }   // oublié par un collègue
        const c = [];
        const f = fusion(x.serveur ? JSON.parse(x.serveur) : null, JSON.parse(x.json), JSON.parse(r.donnees), c, '');
        x.serveur = r.donnees; x.version = r.version; x.json = JSON.stringify(f);
        if (memeJson(f, JSON.parse(r.donnees))) x.json = x.serveur;
        if (c.length) { motif = 'lot_modifie'; M.refus.push(motif); }
      }
    }
    return motif;
  });
  M.file = tour.catch(() => '');
  return tour;
}
/** Les versions du serveur ; ne relit que ce qui a changé. Une copie qui attend d'être envoyée n'est jamais remplacée. */
async function synchro(ctx) {
  const M = MAG(ctx);
  if (M.lu && ctx.maintenant() - M.lu < 1500 && ctx.maintenant() >= M.lu) return;
  const r = await ctx.turso('import_lot', { geste: 'liste' });
  if (!r || !r.ok) throw new Error('import_lot');
  const vus = new Map((r.lots || []).map((l) => [l.id, l]));
  M.connus = new Set(vus.keys());
  const vivants = (r.lots || []).filter((l) => !l.retire);
  const aLire = vivants.filter((l) => { const x = M.lots.get(l.id); return !x || (x.version < l.version && x.json === x.serveur); }).map((l) => l.id);
  for (let i = 0; i < aLire.length; i += 5) {
    const q = await ctx.turso('import_lot', { geste: 'lire', ids: aLire.slice(i, i + 5) });
    if (!q || !q.ok) throw new Error('import_lot');
    (q.lots || []).forEach((l) => {
      const x = M.lots.get(l.id);
      if (l.retire || (x && (x.json !== x.serveur || x.version >= l.version))) return;
      try { JSON.parse(l.donnees); } catch (e) { return; }
      M.lots.set(l.id, { json: l.donnees, serveur: l.donnees, version: l.version });
    });
  }
  [...M.lots].forEach(([id, x]) => { const v = vus.get(id); if (v && v.retire) M.lots.delete(id); });
  M.lu = ctx.maintenant();
}
const DOSSIER_ATTENTE = 'import-attente';
const PEcr = () => require('../produits-ecriture');
// les fichiers d'une photo en attente, retirés du stockage (corbeille du serveur, 30 jours) — sans attendre
function oublierAttente(ctx, photos) {
  const urls = [];
  (photos || []).forEach((p) => { [p.src, p.apercu].forEach((u) => { if (u && String(u).indexOf('/' + DOSSIER_ATTENTE + '/') >= 0) urls.push(u); }); });
  (async () => { for (const u of urls) { try { await PEcr().effacerObjet(ctx, u); } catch (e) {} } })();
}

/* ══ CE QUI ÉTAIT RESTÉ AU POSTE, REPRIS UNE FOIS ════════════════════════════════════════════════════════════════
   1. les lots de l'ancienne mémoire locale ; 2. les projets PERDUS : un dossier import-photos/<lot> dont plus aucun lot ne
   parle (la fin de session avait effacé le lot, jamais ses photos). Le lot renaît avec ses photos en attente, celles déjà
   entrées dans la Photothèque sous son numéro, et les rendus du Studio déjà payés. Le regroupement, lui, est à refaire.
   Les fichiers montent ensuite au stockage, un à un ; chacun ne quitte le poste qu'une fois le serveur à jour. */
function projetPerdu(ctx, dossier, maintenant) {
  const m = /^ip_([a-z0-9]{8})([a-z0-9]{1,2})$/.exec(dossier);
  if (!m) return null;
  const cree = parseInt(m[1], 36);
  if (!(cree > 1.6e12 && cree <= maintenant)) return null;
  const base = path.join(racineAttente(ctx), dossier);
  let fichiers = [];
  try { fichiers = fs.readdirSync(base).filter((f) => /^ipl_[a-z0-9]+\.txt$/.test(f)).sort(); } catch (e) { return null; }
  const PH = require('../photos-donnees');
  const lotPh = 'lot_' + m[1];
  const items = PH.lire(ctx.magasin).items.filter((x) => x && x.lotId === lotPh && !x.linkedId).sort((a, b) => (a.ts || 0) - (b.ts || 0));
  if (!fichiers.length && !items.length) return null;
  const sansExt = (n) => String(n || '').replace(/[.][a-z0-9]+$/i, '');
  const estRendu = (x) => /-studio$/.test(sansExt(x.name));
  const url = (x) => { const u = String(x.humain || x.fantome || x.result || x.transparent || x.src || ''); return /^https:/.test(u) ? u : ''; };
  const originaux = items.filter((x) => !estRendu(x));
  const photos = originaux.map((x) => {
    const p = { id: x.id, code: x.code || '', nom: x.name || 'photo', apercu: url(x), ordre: 0, analyse: null, groupe: null, role: '', doublon: false };
    const n = sansExt(x.name);
    const rendus = items.filter((y) => estRendu(y) && sansExt(y.name) === n + '-studio');
    if (rendus.length && originaux.filter((y) => sansExt(y.name) === n).length === 1) {
      const y = rendus[rendus.length - 1];
      p.studio = { geste: 'fantome', propose: 'fantome', raison: '', palier: 'standard', etat: 'fait', essais: 1,
        resultat: { id: y.id, code: y.code || '', apercu: url(y) }, qc: { verdict: 'att', controles: [{ cle: 'regard', r: 'att', v: {} }] } };
    }
    return p;
  });
  fichiers.forEach((f, i) => {
    // le tri était fait (des photos sont déjà en Photothèque) : celles restées au poste étaient les écartées
    photos.push({ id: f.replace(/\.txt$/, ''), code: '', nom: 'photo ' + (i + 1), apercu: '', ordre: 0, analyse: null, groupe: null, role: '',
      doublon: false, local: true, fichier: path.join(base, f), ecarteeAvant: originaux.length > 0 });
  });
  photos.forEach((p, i) => { p.ordre = i + 1; });
  const d = new Date(cree);
  const date = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  return { id: dossier, nom: 'Import photos — ' + date + ' (retrouvé)', cree, etape: 'depot', photos: photos.slice(0, MAX_PHOTOS), groupes: [], cout: 0,
    seq: 0, lotPhototheque: lotPh, retrouve: true };
}
async function reprendrePoste(ctx) {
  const M = MAG(ctx);
  if (M.migre) return;
  // la Photothèque doit être chargée : un projet reconstruit sans elle serait amputé
  if (!require('../photos-donnees').lire(ctx.magasin).charge) return;
  M.migre = true;
  const o = lire(ctx);
  let vieux = [];
  try { const v = JSON.parse(ctx.magasin.get(CLE) || 'null'); vieux = v && Array.isArray(v.lots) ? v.lots : []; } catch (e) { vieux = []; }
  const connu = (id) => (M.connus && M.connus.has(id)) || M.lots.has(id);
  const neufs = vieux.filter((l) => l && l.id && Array.isArray(l.photos) && !connu(l.id));
  let dossiers = [];
  try { dossiers = fs.readdirSync(racineAttente(ctx)); } catch (e) { dossiers = []; }
  dossiers.forEach((d) => {
    if (connu(d) || neufs.some((l) => l.id === d)) return;
    const l = projetPerdu(ctx, d, ctx.maintenant());
    if (l) neufs.push(l);
  });
  if (neufs.length) { neufs.forEach((l) => o.lots.push(l)); ecrire(ctx, o); }
  if ((await envoyer(ctx)) === 'serveur_injoignable') { M.migre = false; return; }
  if (vieux.length) ctx.magasin.del(CLE);
  monterFichiers(ctx).catch(() => {});
}
async function monterFichiers(ctx) {
  for (const l of lire(ctx).lots) {
    for (const p of l.photos.filter((x) => x.local && x.fichier)) {
      const brut = lireLocal(p);
      if (!brut) continue;   // le fichier est sur un autre poste : c'est lui qui le montera
      let src = '', apercu = '';
      try {
        src = await PEcr().deposer(ctx, await normal(ctx, brut), DOSSIER_ATTENTE);
        let v = ''; try { v = fs.readFileSync(p.fichier + '.v', 'utf8'); } catch (e) { v = ''; }
        apercu = /^data:image\//.test(v) ? await PEcr().deposer(ctx, v, DOSSIER_ATTENTE) : src;
      } catch (e) { return; }    // réseau coupé : la suite au prochain démarrage, les fichiers sont intacts
      const o = lire(ctx), lot = trouver(o, l.id), q = lot && lot.photos.find((x) => x.id === p.id);
      if (!q || !q.local || !q.fichier) { oublierAttente(ctx, [{ src, apercu }]); continue; }
      q.src = src; q.apercu = apercu; q.empPhoto = require('../photos-donnees').empreinte(brut); delete q.fichier;
      ecrire(ctx, o);
      if (await envoyer(ctx)) return;
      oublierLocal(p);
    }
    try { fs.rmdirSync(dossierLot(ctx, l.id)); } catch (e) {}   // vide seulement
  }
}
const normal = async (ctx, d) => { try { return (await ctx.images.normaliser(d)) || d; } catch (e) { return d; } };
const trouver = (o, id) => o.lots.find((l) => l.id === String(id || '')) || null;
const resume = (l) => ({ id: l.id, nom: l.nom, cree: l.cree, etape: l.etape, photos: l.photos.length,
  pieces: (l.groupes || []).length, analysees: l.photos.filter((p) => p.analyse).length, cout: l.cout || 0 });

// la mémoire vive des images d'analyse : photo → JPEG 1 280 px, 80 au plus (le reste se relit au stockage)
function cache(ctx) { return ctx.etat.__ipJpeg || (ctx.etat.__ipJpeg = new Map()); }
function garderJpeg(ctx, id, j) {
  const c = cache(ctx); c.delete(id); c.set(id, j);
  while (c.size > 80) c.delete(c.keys().next().value);
}
async function jpegDe(ctx, p) {
  const c = cache(ctx);
  if (c.has(p.id)) return c.get(p.id);
  let s = p.fichier ? lireLocal(p) : String(p.src || p.apercu || '');
  if (!s) return '';
  if (!/^data:/.test(s)) {
    const r = await ctx.post('r2-upload.php', { session: (await ctx.jeton()) || null, action: 'fetch', url: s });
    const j = r && r.json;
    if (!j || !j.ok || !j.dataUrl) return '';
    s = j.dataUrl;
  }
  const out = await ctx.images.versJpeg(s);
  if (out) garderJpeg(ctx, p.id, out);
  return out || '';
}

async function garde(ctx, f) {
  if (!(await ctx.session())) return non('session');
  if (!(await ctx.droit('products:add'))) return non('droit');
  try { await synchro(ctx); } catch (e) { return non('serveur_injoignable'); }
  try { await reprendrePoste(ctx); } catch (e) {}
  // un refus peut tomber dans l'envoi lancé par ecrire(), avant celui qu'on attend ici : on les compte depuis le début
  const M = MAG(ctx), nRefus = M.refus.length;
  let r;
  try { r = (await f()) || { ok: true }; } catch (e) { r = { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  // rien n'est « fait » tant que le serveur ne l'a pas pris
  const motif = (await envoyer(ctx)) || M.refus.slice(nRefus).pop() || '';
  return motif && r.ok ? non(motif) : r;
}

async function demander(ctx, corps) {
  let r;
  try { r = await ctx.post('ia-texte-proxy.php', Object.assign({ modele: MODELE, json: true }, corps)); }
  catch (e) { return { ok: false, motif: 'ia_injoignable' }; }
  const rep = r && !r.illisible ? r.json : null;
  if (!rep) return { ok: false, motif: 'ia_injoignable' };
  if (!rep.ok) {
    if (rep.motif === 'budget') return { ok: false, motif: 'budget' };
    if (rep.motif === 'cle_absente' || /cl[ée].*(absente|manquante)/i.test(String(rep.error || ''))) return { ok: false, motif: 'cle_absente' };
    return { ok: false, motif: 'ia', detail: txt(rep.error || rep.motif, 300) };
  }
  return { ok: true, s: rep.structure || {}, cout: Number(rep.cout) || 0 };
}

const COULEURS = Object.keys(CLES.COLOR_MAP || {});
const CONSIGNE_ANALYSE = (n) => `Tu aides une boutique de mode québécoise à ranger une séance photo de produits. `
  + `Voici ${n} photo${n > 1 ? 's' : ''}, numérotée${n > 1 ? 's' : ''} de 1 à ${n} dans l'ordre reçu. Pour CHACUNE, décris ce que tu vois, `
  + `sans rien inventer. Champs :\n`
  + `- genre : ${GENRES.join(' | ')} (« etiquette » = la photo montre surtout une étiquette ou un carton de prix) ;\n`
  + `- categorie : ${CATS().join(' | ')} (la catégorie de boutique de la pièce ; null pour une étiquette seule) ;\n`
  + `- type : ${TYPES.join(' | ')} (haut = chemisier, chandail, t-shirt, veste légère ; bas = pantalon, jean, jupe, short) ;\n`
  + `- piece : la pièce en 2 à 5 mots, en français (« robe midi portefeuille », « collier chaîne à pendentif ») ;\n`
  + `- role : ${ROLES.filter((r) => r !== 'ecarter').join(' | ')} (face = vue de devant entière ; dos = vue de derrière ; detail = gros plan `
  + `d'une partie ; porte = portée par une personne ; plat = posée à plat ; etiquette = étiquette) ;\n`
  + `- vue : face | trois_quarts | cote | dos (l'ANGLE sous lequel la pièce est photographiée : de face, de trois-quarts, de `
  + `profil, de dos) ;\n`
  + `- mannequin : true si la pièce est sur un mannequin de vitrine (buste, mannequin entier) ;\n`
  + `- fond : blanc | uni | encombre ;\n`
  + `- couleurs : 1 à 3 couleurs de la pièce, choisies d'abord dans cette liste : ${COULEURS.slice(0, 160).join(', ')} ;\n`
  + `- motif : uni | raye | carreaux | fleuri | imprime | texture | autre ;\n`
  + `- signature : ce qui distingue CETTE pièce d'une autre de même type (col, boutons, longueur, détails), 15 mots au plus ;\n`
  + `- etiquette : seulement si une étiquette est lisible : {"texte": ce qui est écrit (120 caractères au plus), "composition": `
  + `[{"fibre": "coton", "pct": 95}], "taille": "M" ou null, "marque": … ou null} ; sinon null ;\n`
  + `- ensemble : "coordonne" si la photo montre un ENSEMBLE COORDONNÉ — 2 ou 3 pièces assorties (même tissu, même motif `
  + `ou même couleur travaillée), pensées pour être vendues ensemble (ex. un haut et une jupe dans le même lin) ; "tenue" si elle `
  + `montre plusieurs pièces DIFFÉRENTES portées ou posées ensemble sans être assorties (ex. chemisier, jean et collier) ; null si `
  + `une seule pièce ;\n`
  + `- autres : seulement si ensemble n'est pas null — les pièces visibles, chacune en 2 à 4 mots, 3 au plus ; sinon [] ;\n`
  + `- nette : false si la photo est floue ; eclairage : bon | sombre | surexpose ; coupee : true si la pièce sort du cadre.\n`
  + `Réponds par {"photos": [{"n": 1, "genre": …, "categorie": …, "type": …, "piece": …, "role": …, "mannequin": …, "fond": …, `
  + `"vue": …, "couleurs": […], "motif": …, "signature": …, "etiquette": …, "ensemble": …, "autres": […], "nette": …, "eclairage": …, "coupee": …}, …]}.`;

function nettoyerAnalyse(a) {
  const x = a || {};
  const et = x.etiquette && typeof x.etiquette === 'object' ? {
    texte: txt(x.etiquette.texte, 160),
    composition: (Array.isArray(x.etiquette.composition) ? x.etiquette.composition : []).slice(0, 6)
      .map((c) => ({ fibre: txt(c && c.fibre, 30).toLowerCase(), pct: Math.max(0, Math.min(100, Math.round(Number(c && c.pct) || 0))) }))
      .filter((c) => c.fibre),
    taille: txt(x.etiquette.taille, 12) || null, marque: txt(x.etiquette.marque, 40) || null } : null;
  const genre = un(x.genre, GENRES, 'autre');
  return {
    genre, categorie: un(x.categorie, CATS(), null), type: un(x.type, TYPES, 'autre'), piece: txt(x.piece, 60),
    role: genre === 'etiquette' ? 'etiquette' : un(x.role, ROLES, 'face'), mannequin: !!x.mannequin,
    vue: un(x.vue, ['face', 'trois_quarts', 'cote', 'dos'], (x.role === 'dos' ? 'dos' : 'face')),
    fond: un(x.fond, ['blanc', 'uni', 'encombre'], 'uni'),
    couleurs: (Array.isArray(x.couleurs) ? x.couleurs : []).slice(0, 3).map((c) => txt(c, 30).toLowerCase()).filter(Boolean),
    motif: txt(x.motif, 20), signature: txt(x.signature, 140), etiquette: et,
    ensemble: un(x.ensemble, ['coordonne', 'tenue'], null),
    autres: (Array.isArray(x.autres) ? x.autres : []).slice(0, 3).map((t) => txt(t, 40)).filter(Boolean),
    nette: x.nette !== false, eclairage: un(x.eclairage, ['bon', 'sombre', 'surexpose'], 'bon'), coupee: !!x.coupee,
  };
}

/* LE REPLI SANS IA : une étiquette rejoint la pièce qui la précède ; une photo rejoint la précédente si elles décrivent la
   même pièce (même type et première couleur), sinon elle en commence une. Confiance modeste : c'est un repli. */
function typeDevine(t) {
  const x = String(t || '').toLowerCase();
  if (/jupe/.test(x)) return 'jupe';
  if (/pantalon|jean|short/.test(x)) return 'pantalon';
  if (/robe/.test(x)) return 'robe';
  if (/manteau/.test(x)) return 'manteau';
  if (/veste|blazer|gilet/.test(x)) return 'veste';
  if (/collier|bracelet|sac|ceinture|foulard|chapeau|boucle|bague/.test(x)) return 'accessoire';
  if (/bas/.test(x)) return 'bas';
  return 'haut';
}
function regrouperSimple(photos) {
  const G = [];
  let cour = null;
  photos.forEach((p) => {
    const a = p.analyse || {};
    const meme = cour && (a.genre === 'etiquette' || (a.type === cour.type && (a.couleurs || [])[0] === cour.couleur));
    if (!meme) {
      cour = { photos: [], type: a.type || 'autre', couleur: (a.couleurs || [])[0] || '', nom: a.piece || '', genre: a.genre,
        categorie: a.categorie || null, confiance: 55, raison: 'Photos qui se suivent et décrivent la même pièce.' };
      G.push(cour);
    }
    // (2026-12-07) le repli voit aussi un ensemble coordonné, d'après ce que l'analyse a nommé sur la photo
    if (a.ensemble === 'coordonne' && (a.autres || []).length >= 2 && !cour.ensemble) {
      cour.ensemble = { pieces: a.autres.map((t) => ({ nom: t, type: typeDevine(t) })) };
      cour.raison = 'Ensemble coordonné vu sur la photo : à confirmer.';
    }
    cour.photos.push({ id: p.id, role: a.role || 'face', piece: 0 });
  });
  return G;
}

function poserGroupes(lot, bruts) {
  const vus = {};
  const parId = {}; lot.photos.forEach((p) => { parId[p.id] = p; });
  let k = 0;
  const groupes = [];
  bruts.forEach((g) => {
    const ph = (g.photos || []).filter((x) => parId[x.id] && !vus[x.id]);
    if (!ph.length) return;
    const id = 'g' + (++k);
    const ens = ensembleNet(g.ensemble);
    ph.forEach((x) => {
      const q = parId[x.id];
      vus[x.id] = 1; q.groupe = id; q.role = un(x.role, ROLES, 'face');
      const n = parseInt(x.piece, 10);
      if (ens) q.piece = (n >= 1 && n <= ens.pieces.length) ? n : 0; else delete q.piece;
    });
    const a0 = (parId[ph[0].id].analyse) || {};
    const genre = un(g.genre, GENRES, a0.genre || 'autre');
    groupes.push({ id, nom: maj(txt(g.nom || a0.piece, 70)), genre: genre === 'etiquette' ? 'autre' : genre,
      categorie: (ens && require('../donnees').categorieEnsemble()) || un(g.categorie, CATS(), a0.categorie || null), type: un(g.type, TYPES, a0.type || 'autre'),
      couleur: txt(g.couleur || (a0.couleurs || [])[0], 30), confiance: Math.max(0, Math.min(100, Math.round(Number(g.confiance) || 0))),
      raison: txt(g.raison, 200), ensemble: ens });
  });
  // une photo oubliée par la réponse : sa propre pièce, à confirmer
  lot.photos.forEach((p) => {
    if (vus[p.id]) return;
    const a = p.analyse || {};
    const id = 'g' + (++k);
    p.groupe = id; p.role = a.role || 'face'; delete p.piece;
    groupes.push({ id, nom: maj(a.piece || p.nom), genre: a.genre === 'etiquette' ? 'autre' : (a.genre || 'autre'), categorie: a.categorie || null,
      type: a.type || 'autre', couleur: (a.couleurs || [])[0] || '', confiance: 30, raison: 'Photo restée seule : à rattacher ou à garder telle quelle.' });
  });
  // (2026-12-22) un projet retrouvé : les photos écartées au premier tri le restent, à portée de main
  lot.photos.forEach((p) => { if (p.ecarteeAvant) p.role = 'ecarter'; });
  lot.groupes = groupes;
  lot.seq = Math.max(lot.seq || 0, k);
}

// les photos d'une pièce, dans l'ordre du lot ; une pièce vidée disparaît
function ranger(lot) {
  const n = {}; lot.photos.forEach((p) => { if (p.groupe) n[p.groupe] = (n[p.groupe] || 0) + 1; });
  lot.groupes = (lot.groupes || []).filter((g) => n[g.id]);
}

/* ══ LE LECTEUR HEIC (2026-12-07, sa demande : « pour le HEIC ajoute un lecteur aussi pour pouvoir les lire ») ══
   Chromium ne décode pas le HEIC/HEIF des iPhone. Le décodeur libheif (src/heic/libheif-bundle.js, WebAssembly, LGPL-3.0)
   tourne ICI, dans le processus principal ; l'image décodée (orientation de l'appareil appliquée par libheif) est
   ré-encodée en JPEG par Electron (nativeImage), ramenée à 3 000 px au plus. La fenêtre envoie ensuite ce JPEG comme
   n'importe quelle photo. ⚠ Chargé à la PREMIÈRE photo HEIC seulement (2 Mo), puis gardé. */
let _heif = null;
function heif() { if (!_heif) _heif = require('../../heic/libheif-bundle.js')(); return _heif; }
const HEIC_MAX_OCTETS = 40 * 1024 * 1024, HEIC_COTE = 3000;
function decoderHeic(octets) {
  let nativeImage = null;
  try { nativeImage = require('electron').nativeImage; } catch (e) { nativeImage = null; }
  if (!nativeImage || typeof nativeImage.createFromBitmap !== 'function') return Promise.resolve(non('heic_indisponible'));
  const L = heif();
  const images = new L.HeifDecoder().decode(octets);
  if (!images || !images.length) return Promise.resolve(non('heic_illisible'));
  const im = images[0];
  const w = im.get_width(), h = im.get_height();
  if (!(w > 0 && h > 0) || w * h > 80e6) return Promise.resolve(non('heic_illisible'));
  const data = new Uint8ClampedArray(w * h * 4);
  return new Promise((ok) => {
    im.display({ data, width: w, height: h }, (r) => {
      try {
        if (!r) { ok(non('heic_illisible')); return; }
        // RGBA → BGRA (l'ordre de nativeImage.createFromBitmap)
        const b = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
        for (let i = 0; i < b.length; i += 4) { const t = b[i]; b[i] = b[i + 2]; b[i + 2] = t; }
        let ni = nativeImage.createFromBitmap(b, { width: w, height: h });
        const grand = Math.max(w, h);
        if (grand > HEIC_COTE) ni = ni.resize(w >= h ? { width: HEIC_COTE, quality: 'best' } : { height: HEIC_COTE, quality: 'best' });
        const jpg = ni.toJPEG(90);
        if (!jpg || !jpg.length) { ok(non('heic_illisible')); return; }
        const t = ni.getSize();
        ok({ ok: true, image: 'data:image/jpeg;base64,' + jpg.toString('base64'), largeur: t.width, hauteur: t.height, octets: jpg.length });
      } catch (e) { ok(non('heic_illisible', { detail: String((e && e.message) || e) })); }
    });
  });
}

module.exports = {
  'importphotos:heic': (ctx, dataUrl) => garde(ctx, async () => {
    const m = /^data:[^;,]*;base64,(.+)$/.exec(String(dataUrl || ''));
    if (!m) return non('heic_illisible');
    const octets = Buffer.from(m[1], 'base64');
    if (octets.length > HEIC_MAX_OCTETS) return non('heic_lourd');
    try { return await decoderHeic(octets); }
    catch (e) { return non('heic_illisible', { detail: String((e && e.message) || e) }); }
  }),

  'importphotos:etat': (ctx, lotId) => garde(ctx, async () => {
    const o = lire(ctx);
    const lot = lotId ? trouver(o, lotId) : null;
    return { ok: true, lots: o.lots.map(resume), lot, categories: CATS().map((c) => ({ cle: c, libelle: CLES.CAT_LABELS[c] })),
      couleurs: COULEURS.map((c) => ({ cle: c, hex: CLES.COLOR_MAP[c] })) };
  }),

  'importphotos:nouveau': (ctx, nom) => garde(ctx, async () => {
    const o = lire(ctx), t = ctx.maintenant();
    const d = new Date(t);
    const date = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const suffixe = Math.floor(((ctx.aleatoire || Math.random)()) * 1296).toString(36);
    const lot = { id: 'ip_' + t.toString(36) + suffixe, nom: txt(nom, 60) || ('Import photos — ' + date), cree: t, etape: 'depot',
      photos: [], groupes: [], cout: 0, seq: 0, lotPhototheque: 'lot_' + t.toString(36) };
    o.lots.unshift(lot);
    ecrire(ctx, o);
    return { ok: true, lot };
  }),

  'importphotos:ajouter': (ctx, lotId, nom, image, octets, vign) => garde(ctx, async () => {
    const o = lire(ctx), lot = trouver(o, lotId);
    if (!lot) return non('lot_introuvable');
    if (FIGES.indexOf(lot.etape) >= 0) return non('lot_fige');
    if (lot.photos.length >= MAX_PHOTOS) return non('lot_plein');
    const brut = String(image || '');
    const m = /^data:image\/[a-z0-9.+-]+;base64,(.+)$/i.exec(brut);
    if (!m) return non('image_absente');
    // LUE, PAS IMPORTÉE : gardée sur le poste jusqu'au tri (voir l'en-tête)
    const empreinte = crypto.createHash('sha256').update(Buffer.from(m[1], 'base64')).digest('hex');
    const deja = lot.photos.find((p) => p.empreinte === empreinte);
    if (deja) return { ok: true, photo: deja, dejaDansLeLot: true };
    // au stockage AVANT d'entrer dans le lot : une photo du lot a toujours son fichier, sur tous les postes
    let src = '', apercu = '';
    try {
      src = await PEcr().deposer(ctx, await normal(ctx, brut), DOSSIER_ATTENTE);
      apercu = /^data:image\//.test(String(vign || '')) ? await PEcr().deposer(ctx, String(vign), DOSSIER_ATTENTE) : src;
    } catch (e) { return non('lecture', { detail: String((e && e.message) || e).slice(0, 160) }); }
    // relu APRÈS l'envoi (plusieurs secondes)
    const o2 = lire(ctx), lot2 = trouver(o2, lotId);
    const refus = !lot2 ? 'lot_introuvable' : FIGES.indexOf(lot2.etape) >= 0 ? 'lot_fige' : '';
    const deja2 = lot2 && lot2.photos.find((p) => p.empreinte === empreinte);
    if (refus || deja2) { oublierAttente(ctx, [{ src, apercu }]); return refus ? non(refus) : { ok: true, photo: deja2, dejaDansLeLot: true }; }
    const id = 'ipl_' + ctx.maintenant().toString(36) + Math.floor((ctx.aleatoire || Math.random)() * 1679616).toString(36).padStart(4, '0');
    const ph = { id, code: '', nom: txt(nom, 120) || 'photo', src, apercu, ordre: lot2.photos.reduce((n, p) => Math.max(n, p.ordre || 0), 0) + 1,
      analyse: null, groupe: null, role: '', doublon: false, local: true, empreinte, empPhoto: require('../photos-donnees').empreinte(brut), octets: parseInt(octets, 10) || 0 };
    lot2.photos.push(ph);
    lot2.etape = 'depot';
    ecrire(ctx, o2);
    try { const j = await ctx.images.versJpeg(brut); if (j) garderJpeg(ctx, id, j); } catch (e) {}
    return { ok: true, photo: ph, dejaDansLeLot: false };
  }),

  // les vignettes des photos gardées sur le poste (une fenêtre rouverte ne les a plus en mémoire)
  'importphotos:vignettes': (ctx, lotId, ids) => garde(ctx, async () => {
    const o = lire(ctx), lot = trouver(o, lotId);
    if (!lot) return non('lot_introuvable');
    const out = {};
    (Array.isArray(ids) ? ids : []).slice(0, 60).forEach((id) => {
      const p = lot.photos.find((x) => x.id === String(id)); if (!p || !p.fichier) return;
      try { out[p.id] = fs.readFileSync(p.fichier + '.v', 'utf8'); } catch (e) {}
    });
    return { ok: true, vignettes: out };
  }),

  /* (2026-12-20, « à cette étape, on doit pouvoir agrandir les photos pour mieux voir ») Une photo en GRAND : le JPEG de
     1 280 px de l'analyse (gardé en mémoire, sinon refait depuis le fichier local ou le stockage). */
  // (2026-12-23) quoi = 'resultat' : l'image rendue par le Studio, lue dans la Photothèque, au lieu de l'original
  'importphotos:grande': (ctx, lotId, photoId, quoi) => garde(ctx, async () => {
    const o = lire(ctx), lot = trouver(o, lotId);
    if (!lot) return non('lot_introuvable');
    const p = lot.photos.find((x) => x.id === String(photoId || ''));
    if (!p) return non('photo_introuvable');
    let vise = p;
    if (quoi === 'resultat') {
      const s = p.studio && p.studio.resultat;
      if (!s) return non('photo_introuvable');
      const it = require('../photos-donnees').lireAvecMemoire(ctx).items.find((x) => x.id === s.id);
      vise = { id: 'res:' + s.id, src: (it && it.src) || s.apercu || '' };
    }
    let j = '';
    try { j = await jpegDe(ctx, vise); } catch (e) { j = ''; }
    return j ? { ok: true, image: j } : non('photo_illisible');
  }),

  // APRÈS le tri : UNE photo choisie entre dans la Photothèque, sous le lot de cet import, et prend son identité
  'importphotos:deposer': (ctx, lotId, photoId) => garde(ctx, async () => {
    if (!(await ctx.droit('photos:edit'))) return non('droit_photos');
    const o = lire(ctx), lot = trouver(o, lotId);
    if (!lot) return non('lot_introuvable');
    if (lot.etape !== 'confirme') return non('lot_pas_confirme');
    const p = lot.photos.find((x) => x.id === String(photoId || ''));
    if (!p) return non('photo_introuvable');
    if (!p.local) return { ok: true, ancien: p.id, photo: p, deja: true };
    if (p.role === 'ecarter') return non('photo_ecartee');
    let brut = '';
    try { brut = p.fichier ? lireLocal(p) : await PEcr().relireObjet(ctx, p.src); } catch (e) { brut = ''; }
    if (!brut) return non('photo_absente');
    const avant = ctx.etat.lotCourant || null;
    ctx.etat.lotCourant = { id: lot.lotPhototheque, nom: lot.nom, source: 'Import photos', ts: lot.cree };
    let r;
    try { r = await require('./photos').interne.importerUn(ctx, p.nom, brut, p.octets || 0, p.empPhoto); }
    finally { ctx.etat.lotCourant = avant; }
    if (!r || !r.ok || !r.photo) return r || non('import');
    // relu APRÈS l'import (plusieurs secondes) : une autre écriture du lot ne se perd pas
    const o2 = lire(ctx), lot2 = trouver(o2, lotId);
    if (!lot2) return non('lot_introuvable');
    const q = lot2.photos.find((x) => x.id === p.id);
    if (!q) return non('photo_introuvable');
    const ancien = q.id, ph = r.photo;
    const local = { fichier: q.fichier }, attente = { src: q.src, apercu: q.apercu };
    q.id = ph.id; q.code = ph.code || ''; q.apercu = ph.apercu || ''; q.doublon = !!r.doublon;
    delete q.local; delete q.fichier; delete q.src; delete q.empPhoto; delete q.ecarteeAvant;
    ecrire(ctx, o2);
    if (await envoyer(ctx) === 'serveur_injoignable') return non('serveur_injoignable');   // les fichiers d'attente restent
    const c = cache(ctx); if (c.has(ancien)) { garderJpeg(ctx, q.id, c.get(ancien)); c.delete(ancien); }
    if (local.fichier) oublierLocal(local); else oublierAttente(ctx, [attente]);
    return { ok: true, ancien, photo: q, doublon: !!r.doublon, reste: aDeposer(lot2).length };
  }),

  'importphotos:analyser': (ctx, lotId, ids) => garde(ctx, async () => {
    const o = lire(ctx), lot = trouver(o, lotId);
    if (!lot) return non('lot_introuvable');
    const voulues = (Array.isArray(ids) ? ids : []).slice(0, 4).map(String);
    const ph = voulues.map((id) => lot.photos.find((p) => p.id === id)).filter(Boolean);
    if (!ph.length) return non('rien_a_analyser');
    const images = [];
    const lisibles = [];
    for (const p of ph) {
      let j = '';
      try { j = await jpegDe(ctx, p); } catch (e) { j = ''; }
      if (j) { images.push(j); lisibles.push(p); }
    }
    if (!lisibles.length) return non('photo_illisible');
    const r = await demander(ctx, { consigne: CONSIGNE_ANALYSE(lisibles.length), images, plafondJetons: 400 * lisibles.length + 300, geste: 'import-photos:analyse' });
    if (!r.ok) return r;
    const liste = Array.isArray(r.s.photos) ? r.s.photos : [];
    const o2 = lire(ctx), lot2 = trouver(o2, lotId);
    if (!lot2) return non('lot_introuvable');
    const faites = [];
    lisibles.forEach((p, i) => {
      const a = liste.find((x) => Number(x && x.n) === i + 1) || liste[i];
      const cible = lot2.photos.find((q) => q.id === p.id);
      if (!cible || !a) return;
      cible.analyse = nettoyerAnalyse(a);
      cible.role = cible.analyse.role;
      faites.push(cible);
    });
    lot2.cout = Math.round(((lot2.cout || 0) + r.cout) * 10000) / 10000;
    lot2.etape = 'analyse';
    ecrire(ctx, o2);
    return { ok: true, photos: faites, illisibles: ph.length - lisibles.length, cout: r.cout };
  }),

  'importphotos:regrouper': (ctx, lotId) => garde(ctx, async () => {
    const o = lire(ctx), lot = trouver(o, lotId);
    if (!lot) return non('lot_introuvable');
    if (FIGES.indexOf(lot.etape) >= 0) return non('lot_fige');
    const ph = lot.photos.filter((p) => p.analyse);
    if (!ph.length) return non('rien_a_regrouper');
    const lignes = ph.map((p) => {
      const a = p.analyse;
      return `${p.id} · n°${p.ordre} · ${a.genre} · ${a.type} · ${a.piece} · rôle ${a.role} · ${(a.couleurs || []).join('/')} · ${a.motif}`
        + `${a.mannequin ? ' · mannequin' : ''} · ${a.signature}${a.etiquette ? ' · étiquette : ' + a.etiquette.texte : ''}`
        + `${a.ensemble === 'coordonne' ? ' · ENSEMBLE COORDONNÉ : ' + (a.autres || []).join(' + ') : ''}`
        + `${a.ensemble === 'tenue' ? ' · TENUE (plusieurs pièces) : ' + (a.autres || []).join(' + ') : ''}`;
    });
    const consigne = `Une séance photo de produits d'une boutique de mode, photos décrites une par une (dans l'ordre de la prise). `
      + `Regroupe-les par PIÈCE VENDUE : toutes les vues d'un même article (face, dos, détails, portée, son étiquette) vont ensemble. `
      + `Deux articles de même type mais de couleur ou de détails différents sont DEUX pièces. Une photo d'étiquette rejoint la pièce `
      + `qu'elle décrit (souvent celle photographiée juste avant ou juste après). Une même pièce est le plus souvent photographiée `
      + `d'affilée. Donne à chaque pièce un NOM DE VENTE original et accrocheur en français (3 à 6 mots), qui donne envie de l'acheter et la distingue des autres, commençant par une majuscule — p. ex. « Veste Caramel Douceur à capuche » plutôt que « veste à capuche zippée » ; n'y mets ni matière ni détail qu'on ne voit pas sur les photos, ni marque. Puis son genre (${GENRES.filter((g) => g !== 'etiquette').join(' | ')}), `
      + `sa catégorie (${CATS().join(' | ')}), son type (${TYPES.join(' | ')}), sa couleur principale, le rôle de chaque photo `
      + `(${ROLES.join(' | ')} ; « ecarter » pour une photo ratée ou en double), une confiance de 0 à 100 dans le regroupement, et en `
      + `une phrase la raison s'il y a un doute.\n`
      + `LES ENSEMBLES : un ENSEMBLE COORDONNÉ (2 ou 3 pièces assorties, pensées pour être vendues ensemble) est UNE pièce vendue : `
      + `donne-lui "ensemble": {"pieces": [{"nom": …, "type": ${ENS_TYPES.join(' | ')}}]} (2 ou 3 pièces, du haut vers le bas), et pour `
      + `chaque photo de ce groupe "piece" = le numéro (1, 2 ou 3) de la pièce qu'elle montre SEULE, ou 0 si elle montre l'ensemble `
      + `complet. Si chaque morceau a sa propre étiquette de prix, ce sont des pièces vendues séparément : pas d'ensemble. Une photo de `
      + `TENUE (pièces différentes, non assorties, portées ensemble) rejoint la pièce qu'elle met le plus en valeur, et "raison" nomme `
      + `les autres pièces visibles. Sans ensemble : "ensemble": null.\nPhotos :\n${lignes.join('\n')}\n`
      + `Réponds par {"groupes": [{"photos": [{"id": …, "role": …, "piece": …}], "nom": …, "genre": …, "categorie": …, "type": …, "couleur": …, `
      + `"confiance": …, "raison": …, "ensemble": …}]}. Chaque photo dans un seul groupe.`;
    const r = await demander(ctx, { consigne, plafondJetons: Math.min(4000, 300 + ph.length * 60), geste: 'import-photos:regroupement' });
    const o2 = lire(ctx), lot2 = trouver(o2, lotId);
    if (!lot2) return non('lot_introuvable');
    let parIa = false;
    if (r.ok && Array.isArray(r.s.groupes) && r.s.groupes.length) {
      poserGroupes(lot2, r.s.groupes); parIa = true;
      lot2.cout = Math.round(((lot2.cout || 0) + r.cout) * 10000) / 10000;
    } else {
      poserGroupes(lot2, regrouperSimple(lot2.photos.filter((p) => p.analyse)));
    }
    lot2.etape = 'regroupement';
    ecrire(ctx, o2);
    return { ok: true, lot: lot2, parIa, motifIa: r.ok ? '' : r.motif };
  }),

  'importphotos:modifier': (ctx, lotId, ch) => garde(ctx, async () => {
    const o = lire(ctx), lot = trouver(o, lotId);
    if (!lot) return non('lot_introuvable');
    const c = ch || {};
    const photo = (id) => lot.photos.find((p) => p.id === String(id || '')) || null;
    const groupe = (id) => (lot.groupes || []).find((g) => g.id === String(id || '')) || null;
    if (FIGES.indexOf(lot.etape) >= 0 && c.quoi !== 'rouvrir') return non('lot_fige');
    if (c.quoi === 'role') {
      const p = photo(c.photo); if (!p) return non('photo_introuvable');
      p.role = un(c.role, ROLES, p.role); delete p.ecarteeAvant;
    } else if (c.quoi === 'deplacer') {
      const p = photo(c.photo); if (!p) return non('photo_introuvable');
      if (c.groupe === 'nouveau') {
        const a = p.analyse || {};
        const id = 'g' + (++lot.seq);
        lot.groupes.push({ id, nom: maj(a.piece || p.nom), genre: a.genre === 'etiquette' ? 'autre' : (a.genre || 'autre'), categorie: a.categorie || null,
          type: a.type || 'autre', couleur: (a.couleurs || [])[0] || '', confiance: 100, raison: '' });
        p.groupe = id;
      } else {
        if (!groupe(c.groupe)) return non('piece_introuvable');
        p.groupe = String(c.groupe);
      }
      delete p.piece;
    } else if (c.quoi === 'fusionner') {
      const a = groupe(c.dans), b = groupe(c.depuis);
      if (!a || !b || a === b) return non('piece_introuvable');
      lot.photos.forEach((p) => { if (p.groupe === b.id) { p.groupe = a.id; if (a.ensemble) p.piece = 0; else delete p.piece; } });
      a.confiance = 100; a.raison = '';
    } else if (c.quoi === 'piece') {
      const g = groupe(c.groupe); if (!g) return non('piece_introuvable');
      const v = c.champs || {};
      if (v.nom != null) g.nom = txt(v.nom, 70);
      if (v.categorie !== undefined) g.categorie = un(v.categorie, CATS(), null);
      if (v.genre != null) g.genre = un(v.genre, GENRES, g.genre);
      if (v.type != null) g.type = un(v.type, TYPES, g.type);
      if (v.couleur != null) g.couleur = txt(v.couleur, 30);
      g.confiance = 100; g.raison = '';
    } else if (c.quoi === 'ensemble') {
      // vendre en ensemble (ou plus) : 2 pièces par défaut, haut et bas, à renommer
      const g = groupe(c.groupe); if (!g) return non('piece_introuvable');
      if (c.actif) {
        g.ensemble = g.ensemble || ensembleNet({ pieces: [{ type: 'haut' }, { type: 'bas' }] });
        lot.photos.forEach((p) => { if (p.groupe === g.id && !(p.piece >= 0)) p.piece = 0; });
      } else {
        g.ensemble = null;
        lot.photos.forEach((p) => { if (p.groupe === g.id) delete p.piece; });
      }
      g.confiance = 100; g.raison = '';
    } else if (c.quoi === 'ensemblePiece') {
      const g = groupe(c.groupe); if (!g || !g.ensemble) return non('piece_introuvable');
      const i = parseInt(c.i, 10), x = g.ensemble.pieces[i];
      if (c.ajouter) { if (g.ensemble.pieces.length < 3) g.ensemble.pieces.push({ nom: ENS_NOMS.accessoire, type: 'accessoire' }); }
      else if (c.retirer) {
        if (!x || g.ensemble.pieces.length <= 2) return non('ensemble_pieces');
        g.ensemble.pieces.splice(i, 1);
        lot.photos.forEach((p) => { if (p.groupe === g.id && p.piece > 0) { if (p.piece === i + 1) p.piece = 0; else if (p.piece > i + 1) p.piece -= 1; } });
      } else {
        if (!x) return non('piece_introuvable');
        if (c.nom != null) x.nom = txt(c.nom, 50) || ENS_NOMS[x.type];
        if (c.type != null) x.type = un(c.type, ENS_TYPES, x.type);
      }
    } else if (c.quoi === 'photoPiece') {
      const p = photo(c.photo); if (!p) return non('photo_introuvable');
      const g = groupe(p.groupe); if (!g || !g.ensemble) return non('piece_introuvable');
      const n = parseInt(c.piece, 10);
      p.piece = (n >= 1 && n <= g.ensemble.pieces.length) ? n : 0;
    } else if (c.quoi === 'separer') {
      // l'ensemble défait : chaque pièce devient une pièce vendue seule, avec les photos qui la montrent
      const g = groupe(c.groupe); if (!g || !g.ensemble) return non('piece_introuvable');
      const ids = [g.id];
      g.ensemble.pieces.forEach((x, i) => {
        if (!i) { g.nom = maj(x.nom); return; }
        const id = 'g' + (++lot.seq);
        lot.groupes.push({ id, nom: maj(x.nom), genre: g.genre, categorie: g.categorie, type: g.type, couleur: g.couleur, confiance: 100, raison: '', ensemble: null });
        ids.push(id);
      });
      lot.photos.forEach((p) => { if (p.groupe !== g.id) return; if (p.piece > 1 && ids[p.piece - 1]) p.groupe = ids[p.piece - 1]; delete p.piece; });
      g.ensemble = null; g.confiance = 100; g.raison = '';
    } else if (c.quoi === 'ok') {
      const g = groupe(c.groupe); if (!g) return non('piece_introuvable');
      g.confiance = 100; g.raison = '';
    } else if (c.quoi === 'retirerPhoto') {
      const p = photo(c.photo); if (p && p.local) { if (p.fichier) oublierLocal(p); else oublierAttente(ctx, [p]); }
      lot.photos = lot.photos.filter((p) => p.id !== String(c.photo || ''));
    } else if (c.quoi === 'confirmer') {
      ranger(lot);
      if (!lot.photos.some((p) => p.role !== 'ecarter')) return non('rien_a_importer');
      if (lot.photos.some((p) => !p.groupe && p.role !== 'ecarter')) return non('photo_sans_piece');
      // (2026-12-07, le tri) une pièce dont TOUTES les photos sont écartées n'est pas choisie : elle quitte le lot
      const vides = lot.groupes.filter((g) => !lot.photos.some((p) => p.groupe === g.id && p.role !== 'ecarter'));
      lot.photos.forEach((p) => { if (vides.some((g) => g.id === p.groupe)) p.groupe = null; });
      lot.groupes = lot.groupes.filter((g) => vides.indexOf(g) < 0);
      lot.etape = 'confirme'; lot.confirmeLe = ctx.maintenant();
    } else if (c.quoi === 'rouvrir') {
      lot.etape = 'regroupement';
    } else return non('changement_inconnu');
    ranger(lot);
    ecrire(ctx, o);
    return { ok: true, lot };
  }),

  'importphotos:retirerLot': (ctx, lotId) => garde(ctx, async () => {
    const lot = trouver(lire(ctx), lotId);
    if (!lot) return non('lot_introuvable');
    await envoyer(ctx);
    let r = null;
    try { r = await ctx.turso('import_lot', { geste: 'retirer', id: lot.id }); } catch (e) { r = null; }
    if (!r || !r.ok) return non('serveur_injoignable');
    MAG(ctx).lots.delete(lot.id);
    oublierAttente(ctx, lot.photos.filter((p) => p.local));
    oublierDossier(ctx, lotId);
    return { ok: true };
  }),
};
// Les outils du lot 1, pour le lot 2 (import-photos-studio.js) — non énumérables : ce ne sont pas des opérations.
Object.defineProperty(module.exports, 'interne', { value: { ENS_TYPES, lire, ecrire, trouver, garde, demander, jpegDe, garderJpeg, txt, un, aDeposer, oublierDossier, oublierAttente, fusion, MAG }, enumerable: false });
