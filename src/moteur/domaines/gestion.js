'use strict';
/* ══ LE DOMAINE DÉPENSES ET VÉHICULES (étape 6) — d'après pont.js depenses*, vehicules* ══
   RIEN N'EST RÉÉCRIT : gestion-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/gestion.js) depuis pont.js (les
   portes), expenses.js et vehicules.js. Même droit pour tout : les dépenses.
   ⚠ CE QUI TRAITE UNE IMAGE reste à la PAGE : le reçu (compressé au canevas), sa réouverture, et la lecture d'une
   facture (PDF rendu par pdf.js, lu par l'IA du site — un appel payant que seule la personne déclenche). */
const E = require('../site-env');
const { non } = require('../outils');

const inst = (ctx) => E.instance(ctx, 'gestion', ['expenses', 'expenses:view', 'expenses:add', 'expenses:edit', 'expenses:delete'], (env) => require('../gestion-coeur')(env), (env) => ({
  // pont.js _session / _droit / _non : la session est vérifiée par le domaine AVANT la porte ; les droits, relus d'avance
  _session: () => true, _droit: (p) => env.Staff.can(p), _non: (motif) => ({ ok: false, motif }),
  // pont.js _depensesPret : la page récupérait expenses.js du portail ; au moteur, le module est là
  _depensesPret: async () => true,
  // fetch de la page : une adresse du site, par son serveur (vpic-proxy.php : le catalogue des véhicules)
  fetch: async (url, init) => {
    const r = await env.C().brut(String(url), Object.assign({}, init || {}));
    return { ok: r.ok, status: r.status, text: async () => r.texte, json: async () => JSON.parse(r.texte) };
  },
}));
const porte = (nom) => async (ctx, ...a) => {
  if (!(await ctx.session())) return non('session');
  return (await E.preparer(ctx, inst(ctx))).Pont[nom](...a);
};
// La page fait le geste (canevas, pdf.js, IA du site) ; la porte du pont est gardée ici de la même façon.
const enPage = (nom) => async (ctx, ...a) => {
  if (!(await ctx.session())) return non('session');
  if (!(await ctx.droit('expenses'))) return non('droit');
  if (!ctx.effets || !ctx.effets.appelPage) return non('module_depenses');
  try { return await ctx.effets.appelPage('Expenses', nom, a.map((x) => String(x || '')), 'expenses.js'); }
  catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
};

module.exports = {
  'depenses:donnees': porte('depensesDonnees'),
  'depenses:ouvrir': porte('depensesOuvrir'),
  'depenses:aOuvrir': porte('depensesAOuvrir'),
  'vehicules:donnees': porte('vehiculesDonnees'),
  'vehicules:ecrire': porte('vehiculesEcrire'),
  'vehicules:odometre': porte('vehiculesOdometre'),
  'vehicules:supprimer': porte('vehiculesSupprimer'),
  'vehicules:deplacement': porte('vehiculesDeplacement'),
  'vehicules:deplacementOter': porte('vehiculesDeplacementOter'),
  'vehicules:changement': porte('vehiculesChangement'),
  'vehicules:dpa': porte('vehiculesDpa'),
  'vehicules:catalogue': porte('vehiculesCatalogue'),
  'depenses:lire': porte('depensesLire'),
  'depenses:taxes': porte('depensesTaxes'),
  'depenses:enregistrer': porte('depensesEnregistrer'),
  'depenses:supprimer': porte('depensesSupprimer'),
  'depenses:recu': enPage('_depenseRecuCoeur'),
  'depenses:recuOuvrir': enPage('_depenseRecuOuvrir'),
  'depenses:facture': enPage('_depenseFactureCoeur'),
  'depenses:brouillonLire': porte('depensesBrouillonLire'),
  'depenses:brouillonEcrire': porte('depensesBrouillonEcrire'),
  'depenses:brouillonJeter': porte('depensesBrouillonJeter'),
  'depenses:convertir': porte('depensesConvertir'),
  'depenses:annuaire': porte('depensesAnnuaire'),
  'depenses:annuaireEcrire': porte('depensesAnnuaireEcrire'),
  'depenses:annuaireRetirer': porte('depensesAnnuaireRetirer'),
};
