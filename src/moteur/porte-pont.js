'use strict';
/* ══ UN DOMAINE FAIT DES PORTES DU PONT (étape 7) ══
   Pour un cœur GÉNÉRÉ qui copie les portes de pont.js elles-mêmes (module « Pont ») : l'environnement commun des
   portes — _session (la session du personnel, vérifiée AVANT par le domaine), _droit (les droits relus d'avance),
   _non, _ouvrirFenetre (la fenêtre native, par la page), fetch (une adresse du site, par son serveur ; une adresse
   EXTERNE, par la page), window.location (le lieu de la page) — et une opération par porte.
     module.exports = require('../porte-pont').domaine('pages', (env) => require('../pages-coeur')(env), { 'pages:inbox': 'pagesInbox', … }); */
const E = require('./site-env');
const { non } = require('./outils');

// options.sansSession (étape 8.2) : la CONNEXION — aucune session n'existe encore, la porte n'en exige pas (pont.js connexion*).
function domaine(cle, fabrique, ops, plus, options) {
  const inst = (ctx) => E.instance(ctx, cle, [], fabrique, (env) => {
    const C = env.C;
    const lieu = () => C().etat.__lieuPage || {};
    const location = { get origin() { return String(lieu().origin || ''); }, get hostname() { return String(lieu().hostname || ''); },
      get href() { return String(lieu().href || ''); },
      // le chemin, la requête et l'ancre : tirés de l'adresse complète de la page (ex. _resolveVars : origin + pathname)
      get pathname() { try { return new URL(String(lieu().href || '')).pathname; } catch (e) { return ''; } },
      get search() { try { return new URL(String(lieu().href || '')).search; } catch (e) { return ''; } },
      get hash() { try { return new URL(String(lieu().href || '')).hash; } catch (e) { return ''; } },
      get protocol() { return String(lieu().origin || 'https:').split(':')[0] + ':'; } };
    const base = {
      _session: () => { try { return JSON.parse(C().magasin.get('elg_staff_session')) || true; } catch (e) { return true; } },
      _droit: (p) => env.Staff.can(p), _non: (motif) => ({ ok: false, motif }),
      _ouvrirFenetre: async (quoi, id) => { const c = C(); return c.effets && c.effets.ouvrirFenetre ? c.effets.ouvrirFenetre(quoi, id) : { ok: false, motif: 'indisponible' }; },
      fetch: async (url, init) => {
        const u = String(url); const c = C();
        if (/^https?:\/\//i.test(u)) {
          const r = (c.effets && c.effets.fetchExterne) ? await c.effets.fetchExterne(u, init) : { ok: false, status: 0, texte: '' };
          if (!r || !r.status) throw new Error('réseau');
          return { ok: r.ok, status: r.status, text: async () => r.texte, json: async () => JSON.parse(r.texte) };
        }
        const r = await c.brut(u, Object.assign({}, init || {}));
        return { ok: r.ok, status: r.status, text: async () => r.texte, json: async () => JSON.parse(r.texte) };
      },
      window: { location },
      location,   // (2026-12-01) le site le lit aussi tout court (newsletter.js : location.origin)
    };
    /* (2026-12-01) options.bureau : window.sandrizaDesktop.docPdf (un document HTML rendu en PDF par l'application — la
       page d'impression native, JavaScript coupé). Absent sans l'effet (au banc, avec une page) : le site retombe alors
       sur son repli, comme dans un navigateur. */
    /* options.capture : la fenêtre que le site ouvre pour IMPRIMER (window.open → document.write) — aucune fenêtre ne
       s'ouvre ; son HTML est gardé dans l'état (__docCapture) pour que le domaine l'imprime à sa façon. */
    if (options && options.capture) base.window.open = () => { const c = C(); c.etat.__docCapture = '';
      return { document: { write: (h) => { c.etat.__docCapture += String(h || ''); }, close: () => {} }, focus: () => {}, print: () => {} }; };
    if (options && options.bureau) Object.defineProperty(base.window, 'sandrizaDesktop', { enumerable: true, get: () => {
      const c = C(), f = c.effets || {};
      if (!f.docPdf && !f.enregistrerExport && !f.versionApp) return undefined;
      const d = {};
      // preload version : la version de l'application (pont.js _coquilleAuMoins, admin.js _dockPossible)
      if (f.versionApp) Object.defineProperty(d, 'version', { enumerable: true, get: () => { try { return String(f.versionApp() || ''); } catch (e) { return ''; } } });
      if (f.docPdf) d.docPdf = (h, o) => f.docPdf(h, o);
      // preload saveExport (dossier des exports) : l'effet enregistrerExport — ex. backup.js _deposerDossier
      if (f.enregistrerExport) { d.isDesktop = true; d.saveExport = (nom, donnee) => f.enregistrerExport(nom, donnee); }
      return d; } });
    return Object.assign(base, typeof plus === 'function' ? plus(env) : (plus || {}));
  });
  const porte = (nom) => async (ctx, ...a) => {
    if (!(options && options.sansSession) && !(await ctx.session())) return non('session');
    try { ctx.etat.__lieuPage = (ctx.effets && ctx.effets.pageLieu ? await ctx.effets.pageLieu() : null) || {}; } catch (e) { ctx.etat.__lieuPage = {}; }
    return (await E.preparer(ctx, inst(ctx))).Pont[nom](...a);
  };
  const r = {};
  Object.keys(ops).forEach((op) => { r[op] = porte(ops[op]); });
  // (2026-12-01) l'API du cœur, pour un effet du moteur qui en a besoin sans passer par une opération (ex. Lang.autoTranslate)
  Object.defineProperty(r, '__api', { enumerable: false, value: async (ctx) => E.preparer(ctx, inst(ctx)) });
  return r;
}

module.exports = { domaine };
