'use strict';
/* ══ LE DOMAINE ACHATS (étape 6) — d'après pont.js bc*, fournisseurs*, fournisseur* ══
   RIEN N'EST RÉÉCRIT : achats-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/achats.js) depuis pont.js (les
   portes), bons-commande.js et admin.js. Le cycle du bon et le stock vivent au serveur (bon_commande) : RECEVOIR fait
   monter le stock réel ; inventory:edit pour toute écriture.
   À la PAGE : les courriels « de retour en stock » (composés par l'infolettre de la page), l'écran du site qui se
   redessine, le verrou que la fenêtre tient, l'ouverture d'une fenêtre, le vœu d'onglet, l'impression du bon. */
const E = require('../site-env');
const { non } = require('../outils');

const DROITS = ['inventory', 'inventory:view', 'inventory:edit', 'products', 'suppliers', 'suppliers:add', 'suppliers:edit', 'suppliers:delete'];
const inst = (ctx) => E.instance(ctx, 'achats', DROITS, (env) => require('../achats-coeur')(env), (env) => {
  const C = env.C;
  const fx = () => { const c = C(); return c.effets || {}; };
  return {
    // pont.js _session / _droit / _non : la session est vérifiée par le domaine AVANT la porte ; les droits, relus d'avance
    _session: () => true, _droit: (p) => env.Staff.can(p), _non: (motif) => ({ ok: false, motif }),
    // pont.js verrouPrendre : la fiche tenue par le moteur (verrou au serveur), même verdict { ok, obtenu, parQui }
    verrouPrendre: async (portee, id) => C().verrous.prendre(C(), String(portee || ''), String(id || '')),
    _ouvrirFenetre: async (quoi, id) => (fx().ouvrirFenetre ? fx().ouvrirFenetre(quoi, id) : { ok: false, motif: 'indisponible' }),
    _sendBackInStockEmails: async (notifs, id) => (fx().courrielsRetourStock ? fx().courrielsRetourStock(notifs, id) : { sent: 0, failed: 0 }),
    _rafraichirSiSection: (l) => { if (fx().rafraichirSections) fx().rafraichirSections(l); },
    _lockRenewStop: (...a) => { if (fx().appelPage) fx().appelPage('Admin', '_lockRenewStop', a).catch(() => {}); },
  };
});
const porte = (nom) => async (ctx, ...a) => {
  if (!(await ctx.session())) return non('session');
  return (await E.preparer(ctx, inst(ctx))).Pont[nom](...a);
};

module.exports = {
  'fournisseurs:liste': porte('fournisseursListe'),
  'fournisseurs:ouvrir': porte('fournisseursOuvrir'),
  'fournisseurs:nouveau': porte('fournisseursNouveau'),
  'fournisseurs:supprimer': porte('fournisseursSupprimer'),
  'fournisseur:contexte': porte('fournisseurContexte'),
  'fournisseur:lire': porte('fournisseurLire'),
  'fournisseur:enregistrer': porte('fournisseurEnregistrer'),
  'bc:donnees': porte('bcDonnees'),
  'bc:propositions': porte('bcPropositions'),
  'bc:chercher': porte('bcChercher'),
  'bc:ecrire': porte('bcEcrire'),
  'bc:creerGroupes': porte('bcCreerGroupes'),
  'bc:envoyer': porte('bcEnvoyer'),
  'bc:annuler': porte('bcAnnuler'),
  'bc:clore': porte('bcClore'),
  'bc:recevoir': porte('bcRecevoir'),
  // Le bon se compose au moteur (à partir des DONNÉES) ; l'impression est celle de la page (Admin._printOrderDoc).
  'bc:imprimer': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    // pont.js _invLire : l'inventaire, sa modification ou les produits
    if (!(await ctx.droit('inventory')) && !(await ctx.droit('inventory:edit')) && !(await ctx.droit('products'))) return non('droit');
    const B = (await E.preparer(ctx, inst(ctx))).BonsCommande;
    let d; try { d = await B._bcDocument(id); } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
    if (!d || !d.ok) return d || non('echec');
    if (!ctx.effets || !ctx.effets.appelPage) return non('indisponible');
    try { await ctx.effets.appelPage('Admin', '_printOrderDoc', [d.html, { jobName: 'Bon de commande fournisseur ' + d.numero }]); return { ok: true, numero: d.numero }; }
    catch (e) { return { ok: false, motif: 'impression', detail: String((e && e.message) || e) }; }
  },
  // Le vœu d'onglet (« Commander » depuis l'Inventaire) vit dans la page : partagé entre les fenêtres.
  'bc:voeu': async (ctx, v) => {
    if (!(await ctx.session())) return non('session');
    if (!ctx.effets || !ctx.effets.bcVoeu) return non('indisponible');
    return (await ctx.effets.bcVoeu(v)) || non('echec');
  },
};
