'use strict';
/* ══ LE DOMAINE JOURNAUX DU PERSONNEL (étape 6) — d'après pont.js journaux*, journal*, jsErreurs* ══
   RIEN N'EST RÉÉCRIT : journal-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/journal.js) depuis pont.js (les
   portes) et staff.js (le cœur). Lecture : le droit du personnel ; purges et exports : le cœur revérifie ; les verrous
   et leur déverrouillage forcé : l’administrateur général (le serveur revérifie, lock_admin).
   ⚠ staff.js juge LUI-MÊME la personne (can, getCurrentStaff, getPref) d'après la session du personnel du magasin
   (elg_staff_session) — en production, toute la mémoire de la page ; les portes, d'après les droits du moteur.
   Les SMS et les appels sont lus au serveur (twilio-api.php) : les identifiants Twilio n'en sortent jamais. */
const E = require('../site-env');
const { non } = require('../outils');

const DROITS = ['staff', 'staff:view', 'staff:edit'];
const inst = (ctx) => E.instance(ctx, 'journal', DROITS, (env) => require('../journal-coeur')(env), (env) => {
  const C = env.C;
  return {
    // pont.js _session / _droit / _non : la session est vérifiée par le domaine AVANT la porte ; les droits, relus d'avance
    _session: () => true, _droit: (p) => env.Staff.can(p), _non: (motif) => ({ ok: false, motif }),
    // fetch de la page : une adresse du site, par son serveur (twilio-api.php)
    fetch: async (url, init) => {
      const r = await C().brut(String(url), Object.assign({}, init || {}));
      return { ok: r.ok, status: r.status, text: async () => r.texte, json: async () => JSON.parse(r.texte) };
    },
  };
});
const porte = (nom) => async (ctx, ...a) => {
  if (!(await ctx.session())) return non('session');
  return (await E.preparer(ctx, inst(ctx))).Pont[nom](...a);
};

// Les exports CSV se téléchargent DEPUIS LA PAGE (document, Blob) : la porte passe par elle, droits vérifiés ici.
const exporter = (nom) => async (ctx) => {
  if (!(await ctx.session())) return non('session');
  if (!(await ctx.droit('staff')) && !(await ctx.droit('staff:view'))) return non('droit');
  if (!ctx.effets || !ctx.effets.appelPage) return non('indisponible');
  let r; try { r = await ctx.effets.appelPage('Staff', nom, []); } catch (e) { return non('echec'); }
  return (r && r.ok) ? r : non((r && r.motif) || 'echec');
};

module.exports = {
  'journal:donnees': porte('journauxDonnees'),
  'journal:verrous': porte('journauxVerrous'),
  'journal:jsErreursVues': porte('jsErreursVues'),
  'journal:jsErreursPurger': porte('jsErreursPurger'),
  'journal:purger:acces': porte('journalPurgerAcces'),
  'journal:purger:prints': porte('journalPurgerPrints'),
  'journal:purger:auto': porte('journalPurgerAuto'),
  'journal:stats': porte('journalStatsToggle'),
  'journal:deverrouiller': porte('journalDeverrouiller'),
  'journal:deverrouiller:tout': porte('journalDeverrouillerTout'),
  'journal:export:acces': exporter('journalExportAccesCoeur'),
  'journal:export:prints': exporter('journalExportPrintsCoeur'),
  'journal:export:auto': exporter('journalExportAutoCoeur'),
  'journal:recherche': porte('journalRecherche'),
  'journal:sms': porte('journalSms'),
  'journal:appels': porte('journalAppels'),
  // Le suivi des actions du personnel (lib-suivi.php) : le SERVEUR juge le rôle, relu dans staff_users.
  'journal:actions': async (ctx, filtres) => {
    if (!(await ctx.session())) return non('session');
    const f = {}; for (const k of ['staff', 'genre', 'objet', 'jours', 'q', 'avant']) if (filtres && filtres[k]) f[k] = String(filtres[k]).slice(0, 120);
    try { const r = await ctx.turso('suivi_actions', { filtres: f }); return r && r.ok ? r : non('echec'); }
    catch (e) { return non(/superadmin_required|role_perime|403/.test(String((e && e.message) || e)) ? 'droit' : 'echec'); }
  },
};
