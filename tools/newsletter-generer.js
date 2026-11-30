'use strict';
/* ══ L'INFOLETTRE, TIRÉE DE newsletter.js (générateur) ══
   Les cœurs sans DOM de newsletter.js — abonnés, segments, campagnes (rédaction, envoi, statistiques, relance des
   échecs), chaînes (étapes, traitement), modèles et blocs, rédaction par l'IA, épingles, publication — avec TOUTES
   leurs dépendances (fermeture) ; ce qu'ils empruntent ailleurs, copié de même : Promo (coupons d'une campagne),
   Social (_meilleursMoments), les libellés de catégories d'admin.js, productRef et les appels de data.js.
   ⚠ Exclus, faits par la page : la relecture d'une liste (syncAndReconcileList) et l'envoi des images intégrées au
   stockage (uploadInlineImages / deleteInlineImages : compression sur canevas) ; le rendu d'une épingle (canevas).
   Relancer quand l'un de ces fichiers change :
     node tools/newsletter-generer.js [chemin du site]
   Sortie : src/moteur/newsletter-coeur.js — « function creer(env) » (voir domaines/newsletter.js). */
const fs = require('fs');
const path = require('path');
const { fermeture, corpsModule } = require('./fermeture-defs');
const X = require('./extraire-def');
const SITE = process.argv[2] || path.join(__dirname, '..', '..', 'Sandriza');
const lire = (f) => fs.readFileSync(path.join(SITE, 'assets', 'js', f), 'utf8').replace(/\r\n/g, '\n');

const COEURS = ['_abonnesDonnees', '_abonneAjouterCoeur', '_abonneBasculerCoeur', '_abonneSupprimerCoeur', '_abonnesImporterCoeur', '_campsRelire',
  '_campagnesDonnees', '_campagneEnvoyerCoeur', 'renvoyerEchecs', '_campagneSupprimerCoeur', '_campagneDupliquerCoeur', '_campagneStatsCoeur',
  '_campagneFormCoeur', '_campagneEcrireCoeur', '_chaineFormCoeur', '_chaineEcrireCoeur', '_modeleCoeur', '_apercuCourrielCoeur', '_blocsCatalogueCoeur',
  '_blocsHtmlCoeur', '_iaRedigerCoeur', '_iaEtatCoeur', '_epingleDonneesCoeur', '_iaEpingleCoeur', '_epingleNoterCoeur', '_publicationCourrielCoeur',
  '_segmentsDonneesCoeur', '_segmentApercuCoeur', '_segmentEcrireCoeur', '_segmentSupprimerCoeur', '_chainesDonnees', '_chaineBasculerCoeur',
  '_chaineSupprimerCoeur', '_chainesTraiterCoeur',
  // réglages, contrôles, offre, tableau de bord (newsletter:*)
  '_nlDashCoeur', '_nlCfgDonneesCoeur', '_nlCfgEcrireCoeur', '_nlControlsEcrireCoeur', '_nlTestConnCoeur', '_nlOfferDonneesCoeur', '_nlOfferEcrireCoeur',
  '_nlOfferImageCoeur', '_nlOfferResetCoeur', '_nlProcessChainsCoeur',
  // ce que Relance (relance.js) emprunte à l'infolettre
  'getSubs', 'siteUrl', 'getCfg', '_wrap', 'canSend', 'apiSend',
  // ce que l'annonce d'une grande occasion (pont.js grandesOccasionsAnnoncer) emprunte à l'infolettre
  'bilingualHtml',
  // le journal d'envoi (pont.js journal:liste, journal:vider)
  '_journalDonnees', '_journalViderCoeur'];
// relance.js : les relances des clients (candidats, bilan, aperçu, envoi aux abonnés actifs, réglages)
const RELANCE = ['_auj', 'candidats', 'bilan', 'getReglages', 'envoiPossible', '_droit', 'apercuCoeur', 'envoyerCoeur', 'reglagesCoeur'];
const TURSO = ['marketing', 'cfgVersion', 'nlTrigger', 'reliableConfigSave', 'setConfig', 'configListRemove', 'configListUpsert', 'lastListError'];
const ENV = ['localStorage', 'Staff', 'Lang', 'fetch', 'location', 'setTimeout', 'document', 'Date', 'Math', 'console'];
const DATA = lire('data.js');

const turso = fermeture(corpsModule(DATA, 'const TursoDB = (() => {'), TURSO, { fichier: 'data.js',
  exclure: ['call', '_reliableCall', 'setLocalOnly', 'refusLisible', '_currentSessionToken', 'syncAndReconcileList', 'uploadInlineImages', 'deleteInlineImages'] });
const promo = fermeture(corpsModule(lire('promo.js'), 'const Promo = (() => {'), ['getCoupons', '_couponEcrire', 'getPromos', 'isActive'], { fichier: 'promo.js', exclure: ['initBar'] });
const social = fermeture(corpsModule(lire('social.js'), 'const Social = (() => {'), ['_meilleursMoments'], { fichier: 'social.js' });
// ⚠ initOfferWidget redessine la fenêtre d'offre DANS LA PAGE (boutique) : exclue, le moteur la demande à la page.
const nl = fermeture(corpsModule(lire('newsletter.js'), 'const Newsletter = (() => {'), COEURS, { fichier: 'newsletter.js', exclure: ['initOfferWidget'] });
const relance = fermeture(corpsModule(lire('relance.js'), 'window.Relance = (() => {'), RELANCE, { fichier: 'relance.js' });
const catLabels = X(lire('admin.js'), 'CAT_LABELS', 'admin.js', '  ');
const productRef = X(corpsModule(DATA, 'const DB = (() => {'), 'productRef', 'data.js', '  ');

const src = "'use strict';\n/* GÉNÉRÉ par tools/newsletter-generer.js depuis newsletter.js, promo.js, social.js, admin.js et data.js — NE PAS MODIFIER À LA MAIN. */\n"
  + 'module.exports = function creer(env) {\n'
  + 'const { ' + ENV.join(', ') + ' } = env;\n'
  // data.js _lsSetOrig : global du site — visible de tous les modules générés
  + 'const _lsSetOrig = env.turso._lsSetOrig;\n'
  + 'const TursoDB = (() => {\nconst { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;\n' + turso.texte
  + '\nreturn Object.assign({}, env.turso, { setLocalOnly, ' + TURSO.join(', ') + ' });\n})();\n'
  // _logEchec : global de data.js (hors de ses modules), employé par les campagnes et les abonnements sur un refus
  + X(DATA, '_logEchec', 'data.js', '') + '\n'
  + 'const DB = (() => {\n' + productRef + '\nreturn Object.assign({}, env.db, { productRef });\n})();\n'
  + 'const Admin = (() => {\n' + catLabels + '\nreturn { CAT_LABELS_PONT: () => CAT_LABELS };\n})();\n'
  + 'const Social = (() => {\n' + social.texte + '\nreturn { _meilleursMoments };\n})();\n'
  + 'const Promo = (() => {\nconst initBar = env.initBar;\n' + promo.texte + '\nreturn { getCoupons, _couponEcrire, getPromos, isActive };\n})();\n'
  + 'const Newsletter = (() => {\nconst initOfferWidget = env.initOfferWidget;\n' + nl.texte + '\nreturn { ' + COEURS.join(', ') + ' };\n})();\n'
  + 'const Relance = (() => {\n' + relance.texte + '\nreturn { ' + RELANCE.join(', ') + ' };\n})();\n'
  + 'return { Newsletter, Relance, TursoDB };\n};\n';
try { new Function('module', src.replace("'use strict';", '')); } catch (e) { throw new Error('newsletter-coeur ne se compile pas : ' + e.message); }
fs.writeFileSync(path.join(__dirname, '..', 'src', 'moteur', 'newsletter-coeur.js'), src);
console.log('✓ newsletter-coeur.js : ' + (turso.noms.length + promo.noms.length + social.noms.length + nl.noms.length + 2) + ' définitions');
