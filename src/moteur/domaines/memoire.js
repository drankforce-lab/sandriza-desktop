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

/* (2026-12-27, ses captures : « mes coûts d'achat ne se sont pas ajoutés… l'entrepôt non plus n'a pas suivi ») LES CHAMPS PRIVÉS DES
   PRODUITS (coût, emplacements, fournisseur) : fetch_all les retire pour tout le monde, personnel compris, et le démarrage natif ne
   les relisait jamais — vides dans la fiche après chaque connexion, alors que le serveur les a. Un échec se retente au suivi. */
async function produitsPrives(ctx, enVol) {
  if (!ctx.magasin || !ctx.magasin.appliquerProduitsComplets) return;
  ctx.etat.__prodPrives = false;
  try { const j = await (enVol || ctx.turso('products_fetch_full', {})); if (j && Array.isArray(j.products)) { ctx.magasin.appliquerProduitsComplets(j); ctx.etat.__prodPrives = true; } } catch (e) {}
}

module.exports = {
  'memoire:charger': async (ctx, opts) => {
    if (!(await ctx.session())) return non('session');
    const A = await E.preparer(ctx, inst(ctx));
    // (2026-12-22) le repère du suivi se prend AVANT de lire : rien de ce qui change pendant le chargement n'est manqué
    if (opts && opts.prive) try { const s = await ctx.turso('lock_list', { scopes: ['suivi'], rev: -1, suivi: true }); if (s && s.rev >= 0) ctx.etat.__suiviRev = s.rev; } catch (e0) {}
    /* (2026-12-27, « je le trouve long à charger… à tous les redémarrages ») LES TROIS LECTURES PARTENT ENSEMBLE — elles
       s'attendaient l'une l'autre (10 s sur son poste). Elles s'APPLIQUENT toujours dans le même ordre : le catalogue, puis les
       champs privés des produits, puis la configuration privée. Les temps de chacune vont au journal (connexion.log). */
    const t0 = Date.now(), temps = ctx.etat.__charge = {};
    const partir = (op) => { const q = ctx.turso(op, {}); q.then(() => { temps[op] = Date.now() - t0; }, () => { temps[op] = -1; }); return q; };
    const full = opts && opts.prive && ctx.magasin && ctx.magasin.appliquerProduitsComplets ? partir('products_fetch_full') : null;
    const conf = opts && opts.prive && ctx.magasin && ctx.magasin.appliquerConfigPrivee ? partir('admin_private_config') : null;
    try {
      const r = await A.TursoDB.fetchAll();
      temps.fetch_all = Date.now() - t0;
      if (opts && opts.prive) await produitsPrives(ctx, full);
      /* (2026-12-02, sa capture : Photos bloquée sur « Lecture de la photothèque… ») LA PARTIE PRIVÉE : photothèque,
         cartes-cadeaux, ramassages, dépenses… ne viennent PAS par fetch_all (retirées du public) mais par
         admin_private_config — ce que la page fait après la connexion (data.js privateConfigEnsure) et que le chargement
         natif ne faisait jamais. Même application que Magasin.charger. Un échec ne casse pas le chargement public. */
      /* ⚠ SEULEMENT AU DÉMARRAGE NATIF ({ prive: true }, main.js) : la page fait cette lecture ailleurs (privateConfigEnsure) ;
         ici, sans l'option, memoire:charger reste celui de la page (banc de parité). */
      if (conf) try { ctx.magasin.appliquerConfigPrivee(await conf); } catch (e2) {}
      return r === undefined ? { ok: true } : r;
    }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },

  /* ══ LE SUIVI EN DIRECT (2026-12-22, audit multi-poste) ══ L'application ne relisait rien après la connexion : la commande, le
     prix ou le stock changés par un collègue restaient invisibles jusqu'au lendemain. Ici, quelques fois par minute : ce qui a
     changé depuis le dernier passage (lock_list, `rev`), appliqué à la mémoire — fiche par fiche, clé par clé. Rend `touche` :
     les tables et clés dont le CONTENU a vraiment changé (l'écho de nos propres écritures ne redessine rien). */
  'memoire:suivre': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    const ombre = ctx.ombre || require('../serveur').ombre, CLES = require('../cles.json'), M = ctx.magasin, etat = ctx.etat;
    let r;
    try { r = await ctx.turso('lock_list', { scopes: ['suivi'], rev: etat.__suiviRev >= 0 ? etat.__suiviRev : -1, suivi: true, cfgk: true }); }
    catch (e) { return { ok: false, motif: 'reseau' }; }
    if (!r || r.revError || !(r.rev >= 0)) return { ok: false, motif: 'reseau' };
    if (r.reload || etat.__suiviRev === undefined || r.rev < etat.__suiviRev) {   // trop de retard (portable resté fermé) : tout relire
      const c = await module.exports['memoire:charger'](ctx, { prive: true });
      return c && c.ok === false ? c : { ok: true, touche: ['*'] };
    }
    const repris = etat.__prodPrives === false && (await produitsPrives(ctx), etat.__prodPrives);
    const touche = new Set(repris ? ['products'] : []), lire = (k) => { try { return JSON.parse(M.get(k)); } catch (e) { return null; } };
    const lots = new Map(), cles = new Set();
    for (const e of r.changes || []) {
      if (e.kind === 'cfgk') { cles.add(e.name); continue; }
      const k = e.kind === 'tbl' ? 'elg_' + e.name : (CLES.CFG_MAP[e.name] || 'elg_' + e.name);
      if (ombre.files.has(e.kind === 'tbl' ? 't|' + e.name + '|' + e.id : 'e|' + e.name + '||' + e.id)) continue;   // nous l'écrivons en ce moment
      let v = null; if (e.op !== 'remove') { v = e.kind === 'tbl' ? null : e.item; if (e.kind === 'tbl') try { v = JSON.parse(e.itemRaw); } catch (x) { continue; } if (!v) continue; }
      if (!lots.has(k)) lots.set(k, { nom: e.name, m: new Map() });
      lots.get(k).m.set(String(e.id), v);
    }
    for (const [k, { nom, m }] of lots) {
      const l = lire(k); if (!Array.isArray(l)) continue;   // jamais lue par ce rôle : on n'en fabrique pas une liste partielle
      let change = false; const vus = new Set();
      const n = [];
      for (const x of l) {
        const id = x && String(x.id); if (!m.has(id)) { n.push(x); continue; }
        vus.add(id); const v = m.get(id);
        if (v === null) { change = true; continue; }
        if (JSON.stringify(v) !== JSON.stringify(x)) change = true;
        n.push(v);
      }
      for (const [id, v] of m) if (v && !vus.has(id)) { n.push(v); change = true; }
      if (change) { M.set(k, JSON.stringify(n)); touche.add(nom); }
    }
    const aLire = [...cles].filter((k) => !ombre.files.has('c|' + k) && ![...ombre.files.keys()].some((f) => f.startsWith('e|' + k + '|')));
    if (aLire.length) {
      let j; try { j = await ctx.turso('config_relire', { cles: aLire.slice(0, 60) }); } catch (e) { return { ok: false, motif: 'reseau', touche: [...touche] }; }   // le repère n'avance pas : on y revient
      const cfg = (j && j.config) || {};
      Object.keys(cfg).forEach((c) => { const k = CLES.CFG_MAP[c] || (c.indexOf('bank_rec_') === 0 ? 'elg_bankrec_' + c.slice(9) : 'elg_' + c); if (M.get(k) !== String(cfg[c])) { M.set(k, cfg[c]); touche.add(c); } });
    }
    if (cles.size !== aLire.length) return { ok: true, touche: [...touche] };   // une clé en cours d'écriture : relue au prochain passage
    etat.__suiviRev = r.rev;
    return { ok: true, touche: [...touche] };
  },
};
