'use strict';
/* ══ LE DOMAINE IMPORT DE PRODUITS (étape 6) — d'après pont.js import* ══
   RIEN N'EST RÉÉCRIT : import-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/import.js) depuis pont.js (les
   portes), importfournisseur.js, admin.js (les catégories) et shop.js (les couleurs). La coquille lit le site du
   fournisseur ; ici on garde les droits, on normalise la fiche et on tient la liste des fiches en attente. La création
   du produit passe par la fiche Produit (produit:enregistrer).
   ⚠ Une adresse EXTERNE (le taux de la Banque du Canada) est appelée PAR LA PAGE, comme le site le fait ; la traduction
   passe par le serveur (groq_chat : l'IA du site, déclenchée par la personne seulement). */
const E = require('../site-env');
const { non } = require('../outils');

const DROITS = ['products', 'products:add', 'inventory', 'inventory:add', 'suppliers:add', 'suppliers:edit'];
const inst = (ctx) => E.instance(ctx, 'import', DROITS, (env) => require('../import-coeur')(env), (env) => {
  const C = env.C;
  return {
    // pont.js _session : la session du personnel (la page la lit dans sa mémoire ; le magasin du moteur la porte aussi)
    // — vérifiée par le domaine AVANT la porte ; _impQui en tire le nom de la personne.
    _session: () => { try { return JSON.parse(C().magasin.get('elg_staff_session')) || true; } catch (e) { return true; } },
    _droit: (p) => env.Staff.can(p), _non: (motif) => ({ ok: false, motif }),
    _ouvrirFenetre: async (quoi, id) => { const c = C(); return c.effets && c.effets.ouvrirFenetre ? c.effets.ouvrirFenetre(quoi, id) : { ok: false, motif: 'indisponible' }; },
    // fetch de la page : une adresse du site par son serveur ; une adresse EXTERNE, par la page elle-même
    fetch: async (url, init) => {
      const u = String(url);
      if (/^https?:\/\//i.test(u)) {
        const c = C(); const r = (c.effets && c.effets.fetchExterne) ? await c.effets.fetchExterne(u, init) : { ok: false, status: 0, texte: '' };
        if (!r || !r.status) throw new Error('réseau');
        return { ok: r.ok, status: r.status, text: async () => r.texte, json: async () => JSON.parse(r.texte) };
      }
      const r = await C().brut(u, Object.assign({}, init || {}));
      return { ok: r.ok, status: r.status, text: async () => r.texte, json: async () => JSON.parse(r.texte) };
    },
  };
});
const porte = (nom) => async (ctx, ...a) => {
  if (!(await ctx.session())) return non('session');
  return (await E.preparer(ctx, inst(ctx))).Pont[nom](...a);
};

/* (2026-12-31, sa demande : « un système de vérification de doublons dans la lecture du fichier ; si la fiche existe déjà, tu mets la ligne à ignorée »)
   Une ligne existe déjà si SA RÉFÉRENCE est celle d'un article (refFournisseur, privé) ou d'une fiche d'import en attente, chez le MÊME fournisseur.
   L'adresse ne sert que lorsque la fenêtre la dit sûre : chez Alibaba, douze bagues partagent la même. Un article supprimé ne compte plus. */
const cleRef = (r) => { const c = String(r == null ? '' : r).toLowerCase().replace(/[^a-z0-9]/g, ''); return c.length >= 3 ? c : ''; };
const cleUrl = (u) => { const m = /^https?:\/\/([^\s"'<>?#]+)/i.exec(String(u || '')); return m ? m[1].toLowerCase().replace(/^www\./, '').replace(/\/+$/, '') : ''; };
async function doublons(ctx, o) {
  const d = o || {}, fid = String(d.fournisseurId || ''), att = await porte('importFiches')(ctx, '');
  if (!att || !att.ok) return att || non('indisponible');
  const refs = new Map(), urls = new Map();
  const noter = (f, ref, url, x) => { if (fid && f && String(f) !== fid) return; const r = cleRef(ref), u = cleUrl(url); if (r && !refs.has(r)) refs.set(r, x); if (u && !urls.has(u)) urls.set(u, x); };
  require('../donnees').produits(ctx.magasin).forEach((p) => { if (p) noter(p.supplierId, p.refFournisseur, p.sourceFournisseur, { type: 'produit', id: String(p.id), nom: String(p.name || ''), sku: String(p.sku || '') }); });
  (att.fiches || []).forEach((e) => { if (e && e.statut !== 'creee' && e.fiche) noter(e.fournisseurId, e.fiche.ref, e.fiche.url, { type: 'attente', id: String(e.id), nom: String(e.fiche.nom || ''), sku: '' }); });
  return { ok: true, incomplet: !!(ctx.etat && ctx.etat.__prodPrives === false),
    lignes: (Array.isArray(d.lignes) ? d.lignes : []).slice(0, 3000).map((l) => (l && (refs.get(cleRef(l.ref)) || urls.get(cleUrl(l.url)))) || null) };
}

/* (2027-01-01, sa demande : « que mes recherches soient enregistrées aussi, pour ne pas avoir à les relancer à chaque fois »)
   La recherche d'un fichier vit au SERVEUR (turso-proxy.php, import_recherche), versionnée ; ses photos au stockage (import-attente),
   marquées « @@adresse » dans les données. Rien n'est gardé au poste. */
const MARQUE = /@@(https:\/\/[^"\\]+)/g;
const auServeur = async (ctx, p) => {
  if (!(await ctx.session())) return non('session');
  try { const r = await ctx.turso('import_recherche', p); return r && r.ok ? r : non('serveur_injoignable'); }
  catch (e) { return non(/droit_insuffisant|lecture_seule/.test(String((e && e.message) || e)) ? 'droit' : 'serveur_injoignable'); }
};
const recherches = {
  'import:recherches': (ctx) => auServeur(ctx, { geste: 'liste' }),
  'import:rechercheLire': (ctx, id) => auServeur(ctx, { geste: 'lire', id: String(id || '') }),
  'import:rechercheGarder': (ctx, o) => { const d = o || {}; return auServeur(ctx, { geste: 'ecrire', id: String(d.id || ''), version: Number(d.version) || 0, resume: String(d.resume || ''), donnees: String(d.donnees || '') }); },
  'import:rechercheRetirer': async (ctx, id) => {
    const l = await auServeur(ctx, { geste: 'lire', id: String(id || '') });
    const r = await auServeur(ctx, { geste: 'retirer', id: String(id || '') });
    // ses photos en attente partent à la corbeille du stockage (30 jours), sans faire attendre
    if (r.ok && l.ok) (async () => { for (const u of new Set([...String(l.donnees || '').matchAll(MARQUE)].map((m) => m[1]))) { if (/\/import-attente\//.test(u)) await require('../produits-ecriture').effacerObjet(ctx, u); } })().catch(() => {});
    return r;
  },
  // deux sens, par petits lots : des photos (data:) → leurs adresses ; des adresses → les photos. '' = celle-là n'a pas passé.
  'import:recherchePhotos': async (ctx, l) => {
    if (!(await ctx.session())) return non('session');
    const un = async (v) => {
      const s = String(v || '');
      if (/^data:image\//.test(s)) return require('../produits-ecriture').deposer(ctx, s, 'import-attente');
      if (!/^https:\/\/[^/]+\/(?:.*\/)?import-attente\//.test(s)) return '';
      const j = (await ctx.post('r2-upload.php', { session: (await ctx.jeton()) || null, action: 'fetch', url: s })).json;
      return (j && j.ok && j.dataUrl) || '';
    };
    const L = (Array.isArray(l) ? l : []).slice(0, 6), r = await Promise.all(L.map((v) => un(v).catch(() => '')));
    return L.length && !r.some(Boolean) ? non('serveur_injoignable') : { ok: true, photos: r };
  },
};

/* ══ LA PHOTO DE NOTRE PIÈCE, ET ELLE SEULE (2027-01-02) ══ Sa demande : « il ne faut récupérer que la photo de notre produit parmi les
   autres ; si ce n'est pas possible, tu reprends la photo de notre fichier et tu retires les numéros pour isoler le bijou ».
   trierPhotos : la photo de la ligne (référence) contre celles du fournisseur, regardées par l'IA de vision, trois à la fois (le relais en
   prend quatre). Un lot qui échoue = tout échoue : jamais « aucune ne convient » (donc une dépense) parce que l'IA n'a pas répondu. */
const REDUIRE = async (src) => { const i = new Image(); await new Promise((ok, non) => { i.onload = ok; i.onerror = () => non(new Error('image illisible')); i.src = src; });
  const k = Math.min(1, 720 / Math.max(i.naturalWidth, i.naturalHeight)), t = document.createElement('canvas'); t.width = Math.max(1, Math.round(i.naturalWidth * k)); t.height = Math.max(1, Math.round(i.naturalHeight * k));
  const g = t.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, t.width, t.height); g.drawImage(i, 0, 0, t.width, t.height); return { image: t.toDataURL('image/jpeg', 0.88) }; };
const consigneTri = (n, nom) => `Image 1 : la photo de RÉFÉRENCE d'un produit${nom ? ' (« ' + nom + ' »)' : ''}, tirée du fichier d'un fournisseur. `
  + (n ? `Images 2 à ${n + 1} : des photos de la page du fournisseur, qui regroupe souvent PLUSIEURS modèles différents. Pour chacune, dis si elle montre le produit de l'image 1. ` : '')
  + `Réponds en JSON : {"reference": {"propre": true seulement si le fond est blanc ou uni ET qu'aucun numéro, texte, logo ni support (présentoir, tissu, main) n'est visible, "bijou": true si c'est un bijou, "collier": true si c'est un collier, un pendentif sur sa chaîne, ou une parure qui en contient un, "bracelet": true si c'est un bracelet, un jonc ou une chaîne de cheville, "or": true si une partie du métal est dorée (jaune ou rosée), même si le reste est argenté, "vue": "une phrase en français qui décrit SEULEMENT ce qui se voit : type de pièce, forme, motif, pierres, couleurs ; ni matière du métal, ni marque, ni numéro, ni fond"}`
  + (n ? `, "photos": [{"n": numéro de l'image, "piece": "seule" | "avec_autres" | "autre", "confiance": 0 à 100, "texte": true si un numéro, un texte ou un logo est ajouté sur la photo}]}. `
    + `"seule" = EXACTEMENT le même modèle (même forme, même nombre de brins, mêmes pierres, mêmes couleurs de métal) et AUCUN autre modèle visible ; portée par une personne ou vue d'un autre angle, elle reste "seule". `
    + `"avec_autres" = le modèle est là, mais d'autres modèles aussi. "autre" = un modèle différent, même ressemblant, ou si tu hésites. Une entrée par image.` : '}.');
const ecrit = async (ctx) => { if (!(await ctx.session())) return non('session'); return (await ctx.droit('products:add')) || (await ctx.droit('inventory:add')) ? null : non('droit'); };
const DONNEE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
async function trierPhotos(ctx, o) {
  const g = await ecrit(ctx); if (g) return g;
  const d = o || {}, P = (Array.isArray(d.photos) ? d.photos : []).slice(0, 12).map(String), nom = String(d.nom || '').replace(/\s+/g, ' ').slice(0, 120);
  if (!DONNEE.test(String(d.reference || ''))) return non('photo_invalide');
  const petit = async (s) => { try { const r = await ctx.images.executer(REDUIRE.toString(), s); return (r && r.image) || ''; } catch (e) { return ''; } };
  const ref = await petit(String(d.reference)); if (!ref) return non('photo_invalide');
  const vus = []; for (let i = 0; i < P.length; i++) { const s = DONNEE.test(P[i]) ? await petit(P[i]) : ''; if (s) vus.push({ i, s }); }
  if (P.length && !vus.length) return non('photo_invalide');
  const demander = require('./import-photos').interne.demander, garde = []; let propre = false, cout = 0, vu = {};
  for (let k = 0; k === 0 || k < vus.length; k += 3) {
    const lot = vus.slice(k, k + 3);
    const r = await demander(ctx, { consigne: consigneTri(lot.length, nom), images: [ref].concat(lot.map((x) => x.s)), plafondJetons: 700, geste: 'import:tri-photos' });
    if (!r.ok) return r;
    cout += r.cout || 0;
    if (!k) { vu = (r.s.reference && typeof r.s.reference === 'object') ? r.s.reference : {}; propre = vu.propre === true; }
    const L = Array.isArray(r.s.photos) ? r.s.photos : [];
    if (lot.length && !L.length) return non('ia');
    lot.forEach((x, j) => { const a = L.find((y) => y && Number(y.n) === j + 2); if (a && a.piece === 'seule' && Number(a.confiance) >= 75) garde.push({ i: x.i, texte: a.texte === true }); });
  }
  // une photo avec un numéro ou un texte ajouté ne se garde pas
  return { ok: true, collier: vu.collier === true, bracelet: vu.bracelet === true && vu.collier !== true, gardees: garde.filter((x) => !x.texte).map((x) => x.i), propre, cout,
    // (sa règle) de l'or se voit : « plaqué or » ; sinon acier inoxydable ; rien pour ce qui n'est pas un bijou
    metal: vu.bijou === true && typeof vu.or === 'boolean' ? (vu.or ? 'or' : 'acier') : '',
    metalLigne: vu.bijou === true && typeof vu.or === 'boolean' ? 'Métal : Acier inoxydable' + (vu.or ? ' plaqué or' : '') : '', vue: typeof vu.vue === 'string' ? vu.vue.replace(/\s+/g, ' ').trim().slice(0, 300) : '' };
}
/* photoFichier : la photo du fichier devient LA photo de la fiche. Propre : telle quelle. Sinon « Bijou HD » (payant, prix annoncé avant) la
   refait sans le numéro ni le support. Refus, plafond, autre chose qu'un bijou : la photo brute est posée, et on le DIT. */
const TISSU = /foulard|echarpe|scarf|chale|ceinture|belt|chapeau|tuque|beanie|\bhat\b|gant|glove|\bbas\b|chaussette/;
const FB = require('../fonds-bijoux');
async function photoFichier(ctx, id, o) {
  const g = await ecrit(ctx); if (g) return g;
  const d = o || {}, l = await porte('importFiches')(ctx, ''), x = ((l && l.fiches) || []).find((y) => y && y.id === String(id || ''));
  if (!x || !x.fiche) return non('introuvable');
  let image = String(d.image || ''), refaite = false, motif = '', fond = '';
  if (!DONNEE.test(image)) return non('photo_invalide');
  const nom = String(x.fiche.nom || ''), plat = nom.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (d.propre !== true || d.isoler === true) {
    if (d.isoler !== true || !(Number(d.prixAnnonce) > 0)) motif = 'non_demande';
    else if (x.categorie !== 'accessoires' || TISSU.test(plat)) motif = 'pas_un_bijou';
    else {
      const r = await require('./studio')['studio:traiter'](ctx, { geste: 'bijou', fond: FB.valide(d.fond), collier: d.collier === true, bracelet: d.bracelet === true, image, produitNom: nom, photoNom: nom, prixAnnonce: Number(d.prixAnnonce) });
      if (r && r.ok && r.image) { image = r.image; refaite = true; fond = r.fond || ''; if (r.sansDecor) motif = 'fond_non_pose'; } else motif = (r && r.motif) || 'fal';
    }
  }
  const PE = require('../produits-ecriture'); let url = '';
  // l'image payée rendue par adresse : relue, pour être rangée chez nous comme les autres
  if (/^https:/.test(image)) { try { image = String((await PE.relireObjet(ctx, image)) || image); } catch (e) {} }
  for (let k = 0; k < 3 && !url; k++) { try { url = String((await PE.deposer(ctx, image, 'products')) || ''); } catch (e) { url = ''; } }
  if (!/^https:/.test(url)) return non('photo_envoi');
  const r = await porte('importModifier')(ctx, x.id, { photoFichier: url, photosSeules: true, fondBijou: fond });
  return r && r.ok ? { ok: true, fiche: r.fiche, refaite, propre: d.propre === true, iso: motif } : r;
}

module.exports = {
  ...recherches,
  'import:trierPhotos': trierPhotos,
  'import:photoFichier': photoFichier,
  'import:doublons': doublons,
  'import:contexte': porte('importContexte'),
  'import:fiches': porte('importFiches'),
  'import:preparer': porte('importPreparer'),
  'import:modifier': porte('importModifier'),
  'import:retirer': porte('importRetirer'),
  'import:prefill': porte('importPrefill'),
  'import:ouvrir': porte('importOuvrir'),
  'import:ouvrirFournisseur': porte('importOuvrirFournisseur'),
  'import:estimer': porte('importEstimer'),
  'import:traduire': porte('importTraduire'),
  // (2026-12-03) les promotions du fournisseur, relues par l'IA du site — oubliées au moteur : « n'ont pas pu être lues » en natif
  'import:promos': porte('importPromos'),
  // (2026-12-13) la recherche par photo : la photo décrite par l'IA de vision du site (groq-proxy.php)
  'import:decrirePhoto': porte('importDecrirePhoto'),
  // (2026-12-13) une ligne d'un fichier, introuvable en ligne : fiche faite avec le fichier seul (photo déposée dans R2)
  'import:depuisFichier': porte('importDepuisFichier'),
};
