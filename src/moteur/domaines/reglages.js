'use strict';
/* ══ LES RÉGLAGES ENCORE LIÉS À LA PAGE (étape 8.3, mode natif) — d'après pont.js config:telephonie:* et config:lancement:* ══
   RIEN N'EST RÉÉCRIT : reglages-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/reglages.js) depuis pont.js (les
   portes) et admin.js (les cœurs). Ce qui les retenait à la page, fourni ici :
   · la téléphonie lit l'ORIGINE de la page (les adresses des webhooks Twilio) : celle que pageLieu donne — en mode
     natif, l'adresse de la boutique de l'application. ⚠ Les secrets (Account SID, Auth Token) ne traversent jamais :
     le cœur ne rend qu'un booléen « configuré » ;
   · le mode lancement lit et bascule l'état RÉEL du serveur (launch_toggle.php, FormData) — par le serveur de
     l'application, avec le témoin de session du personnel (elg_adm, posé par la connexion native). */
const E = require('../site-env');
const { non } = require('../outils');

const inst = (ctx) => E.instance(ctx, 'reglages', [], (env) => require('../reglages-coeur')(env), (env) => ({
  location: { get origin() { return String((env.C().etat.__lieuPage || {}).origin || ''); },
    get hostname() { return String((env.C().etat.__lieuPage || {}).hostname || ''); } },
  _session: () => true, _droit: (p) => env.Staff.can(p), _non: (motif) => ({ ok: false, motif }),
  FormData: global.FormData,
  // Lang.autoTranslate de la page (la traduction des textes de l'accueil) : l'effet du moteur — par la page, ou SANS page
  // par le cœur langue (contexte.js traduireTexte)
  Lang: { autoTranslate: (t) => { const c = env.C(); return (c.effets && c.effets.traduireTexte) ? c.effets.traduireTexte(t) : Promise.resolve(''); } },
  // les bannières des saisons : les valeurs de DÉPART d'index.html (window.__szSaisons, window.__szPlans), lues par saisonsSite
  window: { get __szSaisons() { return (env.C().etat.__saisonsSite || {}).saisons || {}; },
    get __szPlans() { return (env.C().etat.__saisonsSite || {}).plans || undefined; } },
  // la balise « robots » de la PAGE (_majMetaRobots) : sans page, rien à poser — l'état réel est au serveur (launch_toggle)
  document: { getElementById: () => null, createElement: () => ({}), head: { appendChild: () => {} } },
  // fetch de la page : une adresse du site, par son serveur (launch_toggle.php…)
  fetch: async (url, init) => {
    const r = await env.C().brut(String(url), Object.assign({}, init || {}));
    return { ok: r.ok, status: r.status, text: async () => r.texte, json: async () => JSON.parse(r.texte) };
  },
  _ouvrirFenetre: async (quoi, id) => { const c = env.C(); return c.effets && c.effets.ouvrirFenetre ? c.effets.ouvrirFenetre(quoi, id) : { ok: false, motif: 'indisponible' }; },
}));
/* index.html définit les saisons de DÉPART dans un script en ligne (window.__szSaisons, window.__szPlans) : la page les a au
   chargement ; le moteur lit le fichier du site UNE fois, en extrait ces deux définitions et les évalue à part (vm, sans
   rien d'autre que window, 500 ms au plus). Introuvable : aucune saison de départ — jamais une erreur. */
async function saisonsSite(ctx) {
  if (ctx.etat.__saisonsSite) return ctx.etat.__saisonsSite;
  let html = '';
  try { const d = await ctx.fichierSite('index.html'); html = Buffer.from(String(d).split(',')[1] || '', 'base64').toString('utf8'); } catch (e) { html = ''; }
  const i = html.indexOf('window.__szSaisons = {'), j = html.indexOf('window.__szPlans = function', i);
  const fin = j > i ? html.indexOf('};', html.indexOf('return r;', j)) : -1;
  if (i < 0 || j <= i || fin <= j) return { saisons: {}, plans: null };
  const w = {};
  try { require('vm').runInNewContext(html.slice(i, fin + 2), { window: w }, { timeout: 500 }); } catch (e) { return { saisons: {}, plans: null }; }
  return (ctx.etat.__saisonsSite = { saisons: w.__szSaisons || {}, plans: typeof w.__szPlans === 'function' ? w.__szPlans : null });
}
const porte = (nom) => async (ctx, ...a) => {
  if (!(await ctx.session())) return non('session');
  try { ctx.etat.__lieuPage = (ctx.effets && ctx.effets.pageLieu ? await ctx.effets.pageLieu() : null) || {}; } catch (e) { ctx.etat.__lieuPage = {}; }
  return (await E.preparer(ctx, inst(ctx))).Pont[nom](...a);
};

const porteSaisons = (nom) => async (ctx, ...a) => {
  if (!(await ctx.session())) return non('session');
  await saisonsSite(ctx);
  return porte(nom)(ctx, ...a);
};

module.exports = {
  'config:telephonie:donnees': porte('configTelephonieDonnees'),
  'config:telephonie:ecrire': porte('configTelephonieEcrire'),
  'config:telephonie:bloquer': porte('configTelephonieBloquer'),
  'config:telephonie:debloquer': porte('configTelephonieDebloquer'),
  'config:lancement:donnees': porte('configLancementDonnees'),
  'config:lancement:basculer': porte('configLancementBasculer'),
  // les automatisations : leurs adresses portent le jeton de la tâche planifiée — window._elgCronJetons, relié à l'état du
  // moteur (site-env), rempli au démarrage du mode natif (main.js moteurDemarrageNatif, comme data.js privateConfigEnsure)
  'config:automations:donnees': porte('configAutomationsDonnees'),
  'config:automations:email': porte('configAutomationsEmail'),
  'config:automations:stats': porte('configAutomationsStats'),
  // l'accueil (blocs, bannières des saisons) : les saisons de départ d'index.html d'abord
  'config:accueil:donnees': async (ctx, ...a) => {   // (2026-12-28) + les catégories ajoutées par la boutique, pour les liens
    const r = await porteSaisons('configAccueilDonnees')(ctx, ...a);
    return r && r.ok ? Object.assign({}, r, { categoriesPlus: require('../donnees').avecCategories([]).filter((c) => !/^(robes|hauts|pantalons|jupes|manteaux|chaussures|accessoires)$/.test(c.cle)) }) : r;
  },
  'config:accueil:ecrire': porteSaisons('configAccueilEcrire'),
  'config:accueil:reinit': porteSaisons('configAccueilReinit'),
};
