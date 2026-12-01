'use strict';
/* ══ PETITS GESTES ENCORE LIÉS À LA PAGE (étape 8.3, mode natif) — d'après pont.js pagesInbox, notesLire,
   previsionReappro, etatImprimer ══
   RIEN N'EST RÉÉCRIT : petits-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/petits.js). Ce que la page leur
   donnait, fourni ici par les effets de la coquille :
   · window.sandrizaDesktop.version (les notes de version) : effet versionApp ;
   · window.sandrizaDesktop.dockOuvrir (les volets : réassort, assistante, modules de configuration) : effet dockOuvrir ;
   · window.sandrizaDesktop.ouvrirMaintenance (la fenêtre de maintenance) : effet ouvrirMaintenance ;
   · Billing.printStatement (imprimer un état de compte) : effet etatCompteImprimer — la page d'impression native ;
   · la boîte de réception relue par TursoDB.syncAndReconcileList (site-env → effet relireListe). */
const E = require('../site-env');
const { non } = require('../outils');

const inst = (ctx) => E.instance(ctx, 'petits', [], (env) => require('../petits-coeur')(env), (env) => {
  const fx = () => { const c = env.C(); return c.effets || {}; };
  return {
    _session: () => true, _droit: (p) => env.Staff.can(p), _non: (motif) => ({ ok: false, motif }),
    window: { get sandrizaDesktop() {
      const f = fx();
      if (!f.versionApp && !f.dockOuvrir && !f.ouvrirMaintenance) return undefined;
      return {
        get version() { try { return f.versionApp ? String(f.versionApp() || '') : ''; } catch (e) { return ''; } },
        dockOuvrir: f.dockOuvrir ? async (vue, mode) => { const r = await f.dockOuvrir(vue, mode); return !(r === 'echec' || r === 'absent' || r === false); } : undefined,
        // preload ouvrirMaintenance → fenetre:maintenance (la fenêtre de maintenance de la coquille)
        ouvrirMaintenance: f.ouvrirMaintenance ? async () => { const r = await f.ouvrirMaintenance(); if (r === false) throw new Error('echec'); return r; } : undefined,
      };
    } },
    Billing: { printStatement: async (uid) => {
      const f = fx();
      if (!f.etatCompteImprimer) throw new Error('indisponible');
      const r = await f.etatCompteImprimer(String(uid || ''));
      if (!r || r.ok === false) throw new Error((r && (r.detail || r.motif)) || 'impression');
    } },
    _ouvrirFenetre: async (quoi, id) => (fx().ouvrirFenetre ? fx().ouvrirFenetre(quoi, id) : { ok: false, motif: 'indisponible' }),
  };
});
const porte = (nom) => async (ctx, ...a) => {
  if (!(await ctx.session())) return non('session');
  return (await E.preparer(ctx, inst(ctx))).Pont[nom](...a);
};

module.exports = {
  'pages:inbox': porte('pagesInbox'),
  'notes:lire': porte('notesLire'),
  'prevision:reappro': porte('previsionReappro'),
  'etat:imprimer': porte('etatImprimer'),
  'maintenance:ouvrir': porte('maintenanceOuvrirOp'),
  'assistante:ouvrir': porte('assistanteOuvrir'),
  'config:ouvrir': porte('configOuvrir'),
};
