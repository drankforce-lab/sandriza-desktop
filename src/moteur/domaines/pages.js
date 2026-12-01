'use strict';
/* ══ LE DOMAINE PAGES, LIENS D'ACCÈS ET TABLEAU DE BORD (étape 7) — d'après pont.js pages:*, liens:*, tableau:* ══
   RIEN N'EST RÉÉCRIT : pages-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/pages.js) depuis pont.js (les
   portes), admin.js et ce que le tableau de bord lit (compta.js, backup.js, currency.js, livechat.js, expenses.js,
   payments.js, vehicules.js). La mécanique « temps réel » de la page (recharger sa mémoire, annoncer les messages)
   reste la sienne. Les systèmes de tailles du guide (window.SZG_SYSTEMES de shop.js) sont copiés tels quels.
   RESTE À LA PAGE : la boîte de réception (elle resynchronise la liste de la
   page). Les points d'attention sont dans le domaine poste. */
const D = require('../porte-pont').domaine('pages', (env) => require('../pages-coeur')(env), {
  'pages:donnees': 'pagesDonnees',
  'pages:sizes:ecrire': 'pagesSizesEcrire',
  'pages:politique:apercu': 'pagesPolitiqueApercu',
  'pages:faq:ecrire': 'pagesFaqEcrire',
  'pages:contact:ecrire': 'pagesContactEcrire',
  'pages:vedette:ajouter': 'pagesVedetteAjouter',
  'pages:vedette:retirer': 'pagesVedetteRetirer',
  'pages:footer': 'pagesFooter',
  'pages:custom:footer': 'pagesCustomFooter',
  'pages:custom:supprimer': 'pagesCustomSupprimer',
  'pages:inbox:supprimer': 'pagesInboxSupprimer',
  'pages:inbox:vider': 'pagesInboxVider',
  'pages:politique:ecrire': 'pagesPolitiqueEcrire',
  'pages:custom:donnees': 'pagesCustomDonnees',
  'pages:custom:ecrire': 'pagesCustomEcrire',
  'liens:paquets': 'liensPaquets',
  'liens:liste': 'liensListe',
  'liens:creer': 'liensCreer',
  'liens:revoquer': 'liensRevoquer',
  'liens:supprimer': 'liensSupprimer',
  'liens:motdepasse': 'liensMotDePasse',
  'liens:journal': 'liensJournal',
  'liens:comptes': 'liensComptes',
  'liens:courriel': 'liensCourriel',
  'tableau:lire': 'tableauLire',
  'tableau:etiquettesVu': 'tableauEtiquettesVu',
  'tableau:soldes': 'tableauSoldes',
  'tableau:verrous': 'tableauVerrous',
  'tableau:tuiles': 'tableauTuiles',
  'tableau:sauvegarde': 'tableauSauvegarde',
}, (env) => ({
  /* admin.js renderSection, pour l'ouverture d'une tuile (tableau:ouvrir) : la section a une VUE NATIVE (_DOCKABLES) et la
     version la porte (_dockPossible) → dockOuvrir, ancrée ou détachée selon l'état retenu (_dockEtat), comme le site.
     Sans vue native : en mode natif (la coquille répond), le geste est marqué « pas encore natif » — jamais muet ; avec
     une page, la page dessinait la section web : rien à faire ici. */
  renderSection: (section) => {
    const c = env.C(), f = c.effets || {};
    const st = c.etat.__coeur_pages, A = st && st.api && st.api.Admin;
    const cle = A && A._DOCKABLES ? A._DOCKABLES[section] : null;
    if (cle && A._dockPossible(section) && f.dockOuvrir) { f.dockOuvrir(cle, A._dockEtat(cle)); return; }
    if (f.appelCoquille) c.etat.__tableauSansNatif = String(section || '');
  },
}), { bureau: true });

D['tableau:ouvrir'] = async (ctx, cible) => {
  if (!(await ctx.session())) return { ok: false, motif: 'session' };
  ctx.etat.__tableauSansNatif = '';
  const r = await (await D.__api(ctx)).Pont.tableauOuvrir(cible);
  const sans = ctx.etat.__tableauSansNatif; ctx.etat.__tableauSansNatif = '';
  return (r && r.ok && sans) ? { ok: false, motif: 'pas_encore_natif', detail: sans } : r;
};
module.exports = D;
