'use strict';
/* ══ LE DOMAINE DÉPENSES ET VÉHICULES (étape 6) — d'après pont.js depenses*, vehicules* ══
   RIEN N'EST RÉÉCRIT : gestion-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/gestion.js) depuis pont.js (les
   portes), expenses.js et vehicules.js. Même droit pour tout : les dépenses.
   ⚠ CE QUI TRAITE UNE IMAGE reste à la PAGE : le reçu (compressé au canevas), sa réouverture, et la lecture d'une
   facture (PDF rendu par pdf.js, lu par l'IA du site — un appel payant que seule la personne déclenche). */
const E = require('../site-env');
// expenses.js _compressImage, partie image : réduite à 1 000 px, WebP 0,72 (copie fidèle ; gardée par tools/banc-natif.js)
const COMPRESSER_RECU = `(d) => new Promise((resolve, reject) => { const img = new Image(); img.onload = () => { let w = img.width, h = img.height; const MAX = 1000; if (w > MAX || h > MAX) { const r = Math.min(MAX / w, MAX / h); w = Math.round(w * r); h = Math.round(h * r); } const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); resolve(c.toDataURL('image/webp', 0.72)); }; img.onerror = reject; img.src = d; })`;
const { non } = require('../outils');

const inst = (ctx) => E.instance(ctx, 'gestion', ['expenses', 'expenses:view', 'expenses:add', 'expenses:edit', 'expenses:delete'], (env) => require('../gestion-coeur')(env), (env) => ({
  // pont.js _session / _droit / _non : la session est vérifiée par le domaine AVANT la porte ; les droits, relus d'avance
  _session: () => true, _droit: (p) => env.Staff.can(p), _non: (motif) => ({ ok: false, motif }),
  /* expenses.js _compressImage — la partie DESSIN, à l'identique (1 000 px au plus, WebP 0,72 ; un PDF passe tel quel),
     exécutée dans la page d'images du moteur. ⚠ tools/banc-natif.js vérifie que le site garde ces deux valeurs. */
  _compressImage: async (file) => {
    const d = 'data:' + (file.type || 'application/octet-stream') + ';base64,' + Buffer.from(await file.arrayBuffer()).toString('base64');
    if (file.type === 'application/pdf') return d;
    return env.C().images.executer(COMPRESSER_RECU, d);
  },
  // pont.js _depensesPret : la page récupérait expenses.js du portail ; au moteur, le module est là
  _depensesPret: async () => true,
  // fetch de la page : une adresse du site, par son serveur (vpic-proxy.php : le catalogue des véhicules)
  fetch: async (url, init) => {
    /* une donnée « data: » (le reçu relu en octets) : le fetch standard, qui ne sort pas du poste. ⚠ PAS les adresses https :
       elles gardent leur chemin d'avant (le serveur du moteur) — au banc, elles ne doivent jamais partir sur le réseau. */
    if (/^data:/i.test(String(url))) return global.fetch(String(url), init);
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
  /* en MODE NATIF, le reçu se pose dans CE cœur — celui que depenses:enregistrer lit (_recuEnAttente) ; sinon, la page */
  'depenses:recu': async (ctx, ...a) => {
    if (!ctx.natif) return enPage('_depenseRecuCoeur')(ctx, ...a);
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('expenses'))) return non('droit');
    try { return await (await E.preparer(ctx, inst(ctx))).Expenses._depenseRecuCoeur(String(a[0] || ''), String(a[1] || '')); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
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
