'use strict';
/* ══ LE DOMAINE SÉCURITÉ DES ACCÈS ET GARDIEN (étape 6) — d'après pont.js securite*, gardien* ══
   RIEN N'EST RÉÉCRIT : securite-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/securite.js) depuis pont.js
   (les portes) et staff.js (le cœur). staff.js juge LUI-MÊME la personne d'après la session du personnel du magasin ;
   les portes, d'après les droits du moteur. Le serveur revérifie chaque geste (staff_users, staff_mfa, gardien).
   ⚠ Le journal d'audit est copié tel quel (l'adresse IP du poste demandée par la page ; le navigateur de la page). « Ma localisation » est demandée à la page. */
const E = require('../site-env');
const { non } = require('../outils');

const DROITS = ['staff', 'staff:view', 'staff:edit'];
const inst = (ctx) => E.instance(ctx, 'securite', DROITS, (env) => require('../securite-coeur')(env), (env) => {
  const C = env.C;
  return {
    // pont.js _session / _droit / _non : la session est vérifiée par le domaine AVANT la porte ; les droits, relus d'avance
    _session: () => true, _droit: (p) => env.Staff.can(p), _non: (motif) => ({ ok: false, motif }),
    // staff.js _fetchIP : l'adresse IP du poste, demandée par la page (le même service, le même poste)
    _fetchIP: async () => { const c = C(); let r = null; try { r = c.effets && c.effets.ipPoste ? await c.effets.ipPoste() : null; } catch (e) { r = null; } return r || { ip: '—', country: '—', cc: '', city: '—' }; },
    // admin.js (dans la page) : l'écran du site qui se redessine ; la vérification d'inactivité des CLIENTS (courriels)
    // qr.js (copié tel quel au moteur) : le code QR de l'enrôlement à la double authentification
    QR: require('../qr'),
    Admin: {
      renderSection: (sec) => { const c = C(); if (c.effets && c.effets.rafraichirSections) c.effets.rafraichirSections([sec]); },
      checkCustomerInactivity: async () => { const c = C(); if (!c.effets || !c.effets.appelPage) throw new Error('indisponible'); return c.effets.appelPage('Admin', 'checkCustomerInactivity', []); },
    },
    // le navigateur de la PAGE (le journal d'audit le nomme)
    navigator: { get userAgent() { return String(C().etat.__lieuPage && C().etat.__lieuPage.ua || ''); } },
    // fetch de la page : une adresse du site par son serveur (adm-invite.php) ; une adresse absolue telle quelle
    fetch: async (url, init) => {
      const u = String(url);
      if (/^https?:\/\//i.test(u)) { const r = await global.fetch(u, init); const t = await r.text(); return { ok: r.ok, status: r.status, text: async () => t, json: async () => JSON.parse(t) }; }
      const r = await C().brut(u, Object.assign({}, init || {}));
      return { ok: r.ok, status: r.status, text: async () => r.texte, json: async () => JSON.parse(r.texte) };
    },
  };
});
const porte = (nom) => async (ctx, ...a) => {
  if (!(await ctx.session())) return non('session');
  try { ctx.etat.__lieuPage = (ctx.effets && ctx.effets.pageLieu ? await ctx.effets.pageLieu() : null) || {}; } catch (e) { ctx.etat.__lieuPage = {}; }
  return (await E.preparer(ctx, inst(ctx))).Pont[nom](...a);
};

module.exports = {
  'securite:donnees': porte('securiteDonnees'),
  'securite:pwpolicy:ecrire': porte('securitePwPolicyEcrire'),
  'securite:inactivite:ecrire': porte('securiteInactiviteEcrire'),
  'securite:geo:ecrire': porte('securiteGeoEcrire'),
  // L'adresse IP du poste : la page la demande (service externe) ; droits vérifiés ici, comme au pont.
  'securite:geo:malocalisation': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('staff')) && !(await ctx.droit('staff:view'))) return non('droit');
    if (!ctx.effets || !ctx.effets.appelPage) return non('indisponible');
    let r; try { r = await ctx.effets.appelPage('Staff', 'secMaLocalisationCoeur', []); } catch (e) { return non('echec'); }
    if (r && r.ok) return r;
    const ko = non((r && r.motif) || 'echec'); if (r && r.detail) ko.detail = r.detail; return ko;
  },
  'securite:verif:staff': porte('securiteVerifStaff'),
  'securite:verif:client': porte('securiteVerifClient'),
  'securite:form': porte('securiteForm'),
  'securite:compte:ecrire': porte('securiteCompteEcrire'),
  'securite:compte:supprimer': porte('securiteCompteSupprimer'),
  'securite:compte:actif': porte('securiteCompteActif'),
  'securite:compte:invitation': porte('securiteCompteInvitation'),
  'securite:mfa:etat': porte('securiteMfaEtat'),
  'securite:mfa:init': porte('securiteMfaInit'),
  'securite:mfa:confirmer': porte('securiteMfaConfirmer'),
  'securite:mfa:exempter': porte('securiteMfaExempter'),
  'securite:mfa:desactiver': porte('securiteMfaDesactiver'),
  'securite:mfa:reinit': porte('securiteMfaReinit'),
  'securite:mfa:clesRetirer': porte('securiteMfaClesRetirer'),
  'securite:mfa:cleReproposer': porte('securiteMfaCleReproposer'),
  'securite:mfa:sessions': porte('securiteMfaSessions'),
  'gardien:etat': porte('gardienEtat'),
  'gardien:deverrouiller': porte('gardienDeverrouiller'),
  'gardien:regler': porte('gardienRegler'),
  'gardien:panique': porte('gardienPanique'),
  'gardien:restaurer': porte('gardienRestaurer'),
};
