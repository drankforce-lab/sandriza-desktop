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
    get origin() { return String((env.C().etat.__lieuPage || {}).origin || ''); } },
    // config:bt:sync prévient la barre de la PAGE (« sz-publication » : le compteur du bouton Publier) — le menu natif n'a
    // pas ce compteur (l'entrée est retirée sans page) : rien à prévenir.
    dispatchEvent: () => true },
  // pont.js _session / _droit / _non : la session est vérifiée par le domaine AVANT la porte ; les droits, relus d'avance
  _session: () => true, _droit: (p) => env.Staff.can(p), _non: (motif) => ({ ok: false, motif }),
  // fetch de la page : une adresse du site, par son serveur (tarifs-livraison.php…)
  fetch: async (url, init) => {
    /* (2026-12-01) un FICHIER STATIQUE du site (le logo, admin.js _marqueFichier : fetch('/assets/…') puis FileReader) : lu
       tel quel par le moteur (ctx.fichierSite → data: URL) ; blob() le porte jusqu'au FileReader ci-dessous. */
    const u = String(url);
    // et l'image animée d'un en-tête de courriel (email-gif.php, fabriquée par le serveur) : la même lecture binaire
    if (/^\/assets\/[^?#]+\.[a-z0-9]+$/i.test(u) || /^email-gif\.php\?/.test(u)) {
      try { const d = await env.C().fichierSite(u.replace(/^\//, '')); return { ok: true, status: 200, blob: async () => ({ __dataUrl: String(d) }) }; }
      catch (e) { return { ok: false, status: 404, blob: async () => null }; }
    }
    const r = await env.C().brut(u, Object.assign({}, init || {}));
    return { ok: r.ok, status: r.status, text: async () => r.texte, json: async () => JSON.parse(r.texte) };
  },
  FileReader: function FileReader() { const o = this; o.result = null;
    o.readAsDataURL = (b) => { setTimeout(() => { if (b && b.__dataUrl) { o.result = b.__dataUrl; if (o.onload) o.onload(); } else if (o.onerror) { o.error = new Error('lecture'); o.onerror(); } }, 0); }; },
  // admin.js _applyThemes : poser les thèmes sur la PAGE — sans page, rien à peindre (les fenêtres natives ont les leurs)
  _applyThemes: () => {},
  /* (2026-12-01) LES ICÔNES : le canevas de imagetools.js (processIconData, pngToIco — copiés, images-page.js ICONE/PNG_ICO)
     et le détourage local (RETIRER_FOND) tournent dans la PAGE D'IMAGES du moteur ; une erreur y est rendue { err }. */
  ImageTools: (() => {
    const IP = require('../images-page');
    const ex = async (src, ...a) => { const r = await env.C().images.executer(src, ...a); if (r && typeof r === 'object' && r.err) throw new Error(String(r.err)); return r; };
    return { processIconData: (d) => ex(IP.ICONE, d), pngToIco: (d, t) => ex(IP.PNG_ICO, d, t || null),
      removeBg: async (d) => { const r = await ex(IP.RETIRER_FOND, d); return (r && typeof r === 'object' && r.image) ? r.image : r; } };   // RETIRER_FOND rend { image }
  })(),
  /* _icoTelecharger : le lien de téléchargement de la PAGE (a.click()). Sans page (mode natif, la coquille répond), le .ico
     part au dossier des exports ; avec une page, rien à cliquer ici. */
  /* (2026-12-01) la base de données : _migrerR2Coeur montre son avancement sur un bouton de la PAGE (getElementById → null :
     le site prévoit ce cas) ; _bdRestaurerCoeur recharge la page après avoir tout relu — sans page, fetchAll a déjà relu la mémoire. */
  // (le seul rechargement de ce domaine suit TursoDB.fetchAll, qui vient de RÉÉCRIRE la mémoire : rien de plus à relire)
  location: { reload: () => {} },
  document: { getElementById: () => null, createElement: (t) => {
    if (t !== 'a') throw new Error('document.createElement(' + t + ') : pas de page dans le moteur');
    const a = { href: '', download: '', click: () => { const f = env.C().effets || {}; if (f.appelCoquille && f.enregistrerExport) f.enregistrerExport(a.download, a.href); } };
    return a; } },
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
  // (2026-12-01) l'apparence (thèmes : la valeur au serveur ; la page les peignait) et un fichier de la marque (lu tel quel)
  'config:apparence:ecrire': porte('configApparenceEcrire'),
  'config:marque:fichier': porte('configMarqueFichier'),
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
  // l'aperçu de l'en-tête animé (email-gif.php, lu en binaire comme un fichier du site)
  'config:gabarits:gifApercu': porte('configGabaritsGifApercu'),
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
  // la publication de la boutique de test vers la production, étape par étape (le serveur fait le travail)
  'config:bt:sync': porte('configBtSync'),
  // les icônes : ajouter (réduite, détourée au besoin, déposée), et le .ico multi-résolution (aux exports sans page)
  'config:icones:ajouter': porte('configIconeAjouter'),
  'config:icones:ico': porte('configIconeIco'),
  'config:icones:convertir': porte('configIcoConvertir'),
  // la base de données : tester, pousser la mémoire, la relire du serveur, migrer les images au stockage, le stockage
  'config:bd:tester': porte('configBdTester'),
  'config:bd:pousser': porte('configBdPousser'),
  'config:bd:restaurer': porte('configBdRestaurer'),
  'config:bd:migrer': porte('configBdMigrer'),
  'config:bd:stockage': porte('configBdStockage'),
  'config:saisons:deposer': porte('configSaisonsDeposer'),
  'config:vip:donnees': porte('configVipDonnees'),
  'config:vip:ecrire': porte('configVipEcrire'),
  'config:vip:envoyer': porte('configVipEnvoyer'),
};
