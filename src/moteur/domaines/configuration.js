'use strict';
/* ══ LE DOMAINE CONFIGURATION (étape 7) — d'après pont.js config:* (les sections PORTABLES) ══
   RIEN N'EST RÉÉCRIT : configuration-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/configuration.js) depuis
   pont.js (les portes) et admin.js (les cœurs). Les droits nommés par les portes sont relevés par le générateur.
   ⚠ LES SECTIONS LIÉES À LA PAGE NE SONT PAS ENREGISTRÉES ICI : la page continue de les exécuter (SzPont.executer) —
   thèmes appliqués, lecture d'un fichier, canevas (l'ajout d'une icône), jetons des tâches planifiées, accueil et saisons (index.html),
   téléphonie (l'origine de la page), lancement, et tout ce qui agit sur la mémoire entière de la page (base de données :
   tester, pousser, restaurer, migrer, stockage). */
const E = require('../site-env');
const { non } = require('../outils');

const inst = (ctx) => E.instance(ctx, 'configuration', [], (env) => require('../configuration-coeur')(env), (env) => ({
  // l'adresse de la PAGE (payments.js choisit le relais du serveur hors d'un fichier local)
  window: { location: { get protocol() { const o = String((env.C().etat.__lieuPage || {}).origin || 'https:'); return o.split(':')[0] + ':'; },
    get origin() { return String((env.C().etat.__lieuPage || {}).origin || ''); } } },
  // pont.js _session / _droit / _non : la session est vérifiée par le domaine AVANT la porte ; les droits, relus d'avance
  _session: () => true, _droit: (p) => env.Staff.can(p), _non: (motif) => ({ ok: false, motif }),
  // fetch de la page : une adresse du site, par son serveur (tarifs-livraison.php…)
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
  'config:heures:donnees': porte('configHeuresDonnees'),
  'config:heures:ecrire': porte('configHeuresEcrire'),
  'config:footer:donnees': porte('configFooterDonnees'),
  'config:footer:ecrire': porte('configFooterEcrire'),
  'config:apparence:donnees': porte('configApparenceDonnees'),
  'config:marque:donnees': porte('configMarqueDonnees'),
  'config:marque:ecrire': porte('configMarqueEcrire'),
  'config:marque:reinit': porte('configMarqueReinit'),
  'config:marque:jeu': porte('configMarqueJeu'),
  'config:icones:donnees': porte('configIconesDonnees'),
  'config:icones:supprimer': porte('configIconeSupprimer'),
  'config:conformite:donnees': porte('configConformiteDonnees'),
  'config:conformite:ecrire': porte('configConformiteEcrire'),
  'config:taxes:donnees': porte('configTaxesDonnees'),
  'config:taxes:ecrire': porte('configTaxesEcrire'),
  'config:taxes:reinit': porte('configTaxesReinit'),
  'config:taxes:reference': porte('configTaxesReference'),
  'config:taxes:revision': porte('configTaxesRevision'),
  'config:paiements:donnees': porte('configPaiementsDonnees'),
  'config:paiements:ecrire': porte('configPaiementsEcrire'),
  'config:paiements:options': porte('configPaiementsOptions'),
  'config:paiements:mode': porte('configPaiementsMode'),
  'config:paiements:tester': porte('configPaiementsTester'),
  'config:cles:donnees': porte('configClesDonnees'),
  'config:cles:ecrire': porte('configClesEcrire'),
  'config:cles:retirer': porte('configClesRetirer'),
  'config:livraison:donnees': porte('configLivraisonDonnees'),
  'config:livraison:ecrire': porte('configLivraisonEcrire'),
  'config:pays:donnees': porte('configPaysDonnees'),
  'config:pays:relire': porte('configPaysRelire'),
  'config:pays:exclure': porte('configPaysExclure'),
  'config:retours:donnees': porte('configRetoursDonnees'),
  'config:retours:ecrire': porte('configRetoursEcrire'),
  'config:nav:donnees': porte('configNavDonnees'),
  'config:nav:ecrire': porte('configNavEcrire'),
  'config:nav:reinit': porte('configNavReinit'),
  'config:transporteurs:donnees': porte('configTransporteursDonnees'),
  'config:transporteurs:ecrire': porte('configTransporteursEcrire'),
  'config:transporteurs:reessayer': porte('configTransporteursReessayer'),
  'config:transporteurs:tester': porte('configTransporteursTester'),
  'config:modeles:donnees': porte('configModelesDonnees'),
  'config:modeles:ecrire': porte('configModelesEcrire'),
  'config:modeles:retirer': porte('configModelesRetirer'),
  'config:mannequins:donnees': porte('configMannequinsDonnees'),
  'config:mannequins:ajouter': porte('configMannequinAjouter'),
  'config:mannequins:retirer': porte('configMannequinRetirer'),
  'config:gabarits:donnees': porte('configGabaritsDonnees'),
  'config:gabarits:ecrire': porte('configGabaritEcrire'),
  'config:gabarits:copier': porte('configGabaritCopier'),
  'config:gabarits:supprimer': porte('configGabaritSupprimer'),
  'config:gabarits:attributions': porte('configGabaritsAttributions'),
  'config:logotheque:donnees': porte('configLogothequeDonnees'),
  'config:logotheque:ajouter': porte('configLogothequeAjouter'),
  'config:logotheque:renommer': porte('configLogothequeRenommer'),
  'config:logotheque:retirer': porte('configLogothequeRetirer'),
  'config:analytics:donnees': porte('configAnalyticsDonnees'),
  'config:analytics:ecrire': porte('configAnalyticsEcrire'),
  'config:bd:donnees': porte('configBdDonnees'),
  'config:bt:acces': porte('configBtAcces'),
  'config:bt:accesEcrire': porte('configBtAccesEcrire'),
  'config:bt:copie': porte('configBtCopie'),
  'config:bt:journal': porte('configBtJournal'),
  'config:bt:verrou': porte('configBtVerrou'),
  'config:saisons:deposer': porte('configSaisonsDeposer'),
  'config:vip:donnees': porte('configVipDonnees'),
  'config:vip:ecrire': porte('configVipEcrire'),
  'config:vip:envoyer': porte('configVipEnvoyer'),
};
