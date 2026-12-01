'use strict';
/* ══ LE DOMAINE GESTION FINANCIÈRE (étape 7) — d'après pont.js tresorerie, prevision, demarque, fiabilite, impot,
   comptable, etat, marges, analyse, liquidation, encan, fermeture, objectifs, calendrier ══
   RIEN N'EST RÉÉCRIT : finances-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/finances.js) depuis pont.js (les
   portes) et les modules de chaque section (tresorerie.js, prevision.js, demarque.js, fermeture.js, objectifs.js,
   encanrapports.js, analyseproduits.js, compta.js, expenses.js, tax.js, billing.js, promo.js…).
   RESTENT À LA PAGE : la prévision du réassort (vœu d'ouverture partagé), le document fiscal, les impressions
   (fermeture de caisse, état de compte) — l'envoi d'un état de compte passe maintenant au moteur (2026-12-01). Le bandeau de
   la boutique, après une offre de liquidation, se redessine par la page. */
const D = require('../porte-pont').domaine('finances', (env) => require('../finances-coeur')(env), {
  'calendrier:mois': 'calendrierMois',
  'objectifs:donnees': 'objectifsDonnees',
  'objectifs:etat': 'objectifsEtat',
  'objectifs:ecrire': 'objectifsEcrire',
  'objectifs:supprimer': 'objectifsSupprimer',
  'fermeture:donnees': 'fermetureDonnees',
  'fermeture:fermer': 'fermetureFermer',
  'tresorerie:donnees': 'tresorerieDonnees',
  'prevision:donnees': 'previsionDonnees',
  'demarque:donnees': 'demarqueDonnees',
  'demarque:appliquer': 'demarqueAppliquer',
  'fiabilite:rapport': 'fiabiliteRapport',
  'fiabilite:lancer': 'fiabiliteLancer',
  'tresorerie:reglages': 'tresorerieReglages',
  'encan:vendre': 'encanVendre',
  'encan:gagne': 'encanGagne',
  'encan:annuler': 'encanAnnuler',
  'encan:etat': 'encanEtat',
  'encan:seance': 'encanSeance',
  'encanrapports:donnees': 'encanRapportsDonnees',
  'liquidation:donnees': 'liquidationDonnees',
  'liquidation:choix': 'liquidationChoix',
  'liquidation:cats': 'liquidationCats',
  'liquidation:retirer': 'liquidationRetirer',
  'liquidation:lot': 'liquidationLot',
  'liquidation:parCategorie': 'liquidationParCat',
  'etat:lire': 'etatLire',
  // l'état de compte par courriel : le PDF joint est rendu par l'application (effet docPdf), l'envoi par le serveur (apiSend)
  'etat:courriel': 'etatCourriel',
  'impot:donnees': 'impotDonnees',
  'impot:profil': 'impotProfil',
  'impot:profil:ecrire': 'impotProfilEcrire',
  'impot:memo': 'impotMemo',
  'comptable:donnees': 'comptableDonnees',
  'comptable:creer': 'comptableCreer',
  'comptable:revoquer': 'comptableRevoquer',
  'comptable:contact': 'comptableContact',
  'comptable:contact-retirer': 'comptableRetirer',
  'analyse:reappro': 'analyseReappro',
  'analyse:rentabilite': 'analyseRentabilite',
  'marges:analyser': 'margesAnalyser',
  'marges:appliquer': 'margesAppliquer',
}, (env) => ({
  // promo.js initBar : le bandeau de la PAGE se redessine (effet)
  initBar: () => { const c = env.C(); if (c.effets && c.effets.bandeauRafraichir) c.effets.bandeauRafraichir(); },
  // newsletter.js _envApercu (l'aperçu du courriel de l'état de compte) : le texte d'un HTML, sans page
  document: require('../document-gabarit').document,
}), { bureau: true, capture: true });   // window.sandrizaDesktop.docPdf : l'état de compte joint en PDF (etat:courriel)

/* fermeture:imprimer (pont.js fermetureImprimer → fermeture.js imprimerCoeur) : le site ouvre le rapport dans une fenêtre
   et lance l'impression. Le moteur capte ce HTML (option capture) ; SANS page (mode natif, la coquille répond), il l'imprime
   par la page d'impression native (effet imprimer) — comme le site, une vraie impression. Avec une page, le verdict du site. */
D['fermeture:imprimer'] = async (ctx, id) => {
  if (!(await ctx.session())) return { ok: false, motif: 'session' };
  ctx.etat.__docCapture = '';
  const r = await (await D.__api(ctx)).Pont.fermetureImprimer(id);
  const html = ctx.etat.__docCapture; ctx.etat.__docCapture = '';
  if (!(r && r.ok && html && ctx.effets && ctx.effets.appelCoquille && ctx.effets.imprimer)) return r;
  try { await ctx.effets.imprimer(html, {}); } catch (e) { return { ok: false, motif: 'impression', detail: String((e && e.message) || e) }; }
  return r;
};
module.exports = D;
