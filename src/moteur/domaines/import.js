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

module.exports = {
  ...recherches,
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
