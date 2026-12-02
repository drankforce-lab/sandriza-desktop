'use strict';
/* ══ LA MÉMOIRE NATIVE (étape 8, sa décision du 2026-11-30 : tout en natif) ══
   Le chargement complet des données — data.js TursoDB.fetchAll, GÉNÉRÉ par fermeture (tools/coeurs/memoire.js) — qui
   remplit le magasin du moteur comme il remplit le stockage de la page : même portée (personnel / client / anonyme),
   même fusion non destructive, même ordre des tables. Aujourd'hui le magasin est encore la copie de la page ; à la
   bascule (étape 8.3) il deviendra la mémoire de l'application, chargée par cette opération au démarrage.
   ⚠ Aucune écriture au serveur : les clés reçues sont posées au poste seulement (_lsSetOrig / clés non synchronisées). */
const E = require('../site-env');
const { non } = require('../outils');

const inst = (ctx) => E.instance(ctx, 'memoire', [], (env) => require('../memoire-coeur')(env));

module.exports = {
  'memoire:charger': async (ctx, opts) => {
    if (!(await ctx.session())) return non('session');
    const A = await E.preparer(ctx, inst(ctx));
    try {
      const r = await A.TursoDB.fetchAll();
      /* (2026-12-02, sa capture : Photos bloquée sur « Lecture de la photothèque… ») LA PARTIE PRIVÉE : photothèque,
         cartes-cadeaux, ramassages, dépenses… ne viennent PAS par fetch_all (retirées du public) mais par
         admin_private_config — ce que la page fait après la connexion (data.js privateConfigEnsure) et que le chargement
         natif ne faisait jamais. Même application que Magasin.charger. Un échec ne casse pas le chargement public. */
      /* ⚠ SEULEMENT AU DÉMARRAGE NATIF ({ prive: true }, main.js) : la page fait cette lecture ailleurs (privateConfigEnsure) ;
         ici, sans l'option, memoire:charger reste celui de la page (banc de parité). */
      if (opts && opts.prive) try { if (ctx.magasin && ctx.magasin.appliquerConfigPrivee) ctx.magasin.appliquerConfigPrivee(await ctx.turso('admin_private_config', {})); } catch (e2) {}
      return r === undefined ? { ok: true } : r;
    }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
};
