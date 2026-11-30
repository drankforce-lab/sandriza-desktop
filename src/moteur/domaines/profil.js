'use strict';
/* ══ LE DOMAINE MON PROFIL (étape 6) — d'après pont.js profil* ══
   RIEN N'EST RÉÉCRIT : profil-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/profil.js) depuis staff.js.
   Toujours SA fiche : staff.js relit la personne connectée (sa session du personnel), jamais un identifiant reçu ; le
   serveur revérifie par la session (mot de passe actuel : staffPwCheck ; clés : staff_mfa).
   ⚠ AJOUTER une clé passe par le navigateur (WebAuthn) : la page s'en charge (appelPage). Ce que la page sait d'elle-
   même — peut-elle porter une clé, quel est le nom du poste, son navigateur — vient de pageLieu. */
const E = require('../site-env');
const { non } = require('../outils');

const inst = (ctx) => E.instance(ctx, 'profil', [], (env) => require('../profil-coeur')(env), (env) => {
  const C = env.C;
  const lieu = () => C().etat.__lieuPage || {};
  return {
    window: { get PublicKeyCredential() { return lieu().cle ? function PublicKeyCredential() {} : undefined; },
      get sandrizaDesktop() { return lieu().poste ? { poste: lieu().poste } : null; } },
    navigator: { get userAgent() { return String(lieu().ua || ''); },
      get credentials() { return lieu().cle ? { create: () => Promise.reject(new Error('page')) } : undefined; } },
    // staff.js _fetchIP : l'adresse IP du poste, demandée par la page (journal d'audit)
    _fetchIP: async () => { const c = C(); let r = null; try { r = c.effets && c.effets.ipPoste ? await c.effets.ipPoste() : null; } catch (e) { r = null; } return r || { ip: '—', country: '—', cc: '', city: '—' }; },
  };
});
// pont.js _profCoeur : une session, puis le cœur ; rien → { ok: true } ; une exception → son détail
const prof = (nom) => async (ctx, ...a) => {
  if (!(await ctx.session())) return non('session');
  try { ctx.etat.__lieuPage = (ctx.effets && ctx.effets.pageLieu ? await ctx.effets.pageLieu() : null) || {}; } catch (e) { ctx.etat.__lieuPage = {}; }
  const S = (await E.preparer(ctx, inst(ctx))).Staff;
  try { return (await S[nom](...a)) || { ok: true }; }
  catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
};

module.exports = {
  'profil:donnees': prof('_profilDonnees'),
  'profil:motdepasse': prof('_profilMotDePasseCoeur'),
  'profil:questions': prof('_profilQuestionsCoeur'),
  'profil:nom': prof('_profilNomCoeur'),
  // WebAuthn : seul le navigateur crée une clé — la page fait tout le geste (le serveur vérifie par la session).
  'profil:cleAjouter': async (ctx, nom) => {
    if (!(await ctx.session())) return non('session');
    if (!ctx.effets || !ctx.effets.appelPage) return non('indisponible');
    try { return (await ctx.effets.appelPage('Staff', '_profilCleAjouterCoeur', [nom])) || { ok: true }; }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  'profil:cleRetirer': prof('_profilCleRetirerCoeur'),
  'profil:cleRenommer': prof('_profilCleRenommerCoeur'),
};
