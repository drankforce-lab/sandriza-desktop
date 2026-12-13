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

module.exports = {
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
