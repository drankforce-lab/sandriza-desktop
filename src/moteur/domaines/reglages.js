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
  // la balise « robots » de la PAGE (_majMetaRobots) : sans page, rien à poser — l'état réel est au serveur (launch_toggle)
  document: { getElementById: () => null, createElement: () => ({}), head: { appendChild: () => {} } },
  // fetch de la page : une adresse du site, par son serveur (launch_toggle.php…)
  fetch: async (url, init) => {
    const r = await env.C().brut(String(url), Object.assign({}, init || {}));
    return { ok: r.ok, status: r.status, text: async () => r.texte, json: async () => JSON.parse(r.texte) };
  },
  _ouvrirFenetre: async (quoi, id) => { const c = env.C(); return c.effets && c.effets.ouvrirFenetre ? c.effets.ouvrirFenetre(quoi, id) : { ok: false, motif: 'indisponible' }; },
}));
const porte = (nom) => async (ctx, ...a) => {
  if (!(await ctx.session())) return non('session');
  try { ctx.etat.__lieuPage = (ctx.effets && ctx.effets.pageLieu ? await ctx.effets.pageLieu() : null) || {}; } catch (e) { ctx.etat.__lieuPage = {}; }
  return (await E.preparer(ctx, inst(ctx))).Pont[nom](...a);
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
};
