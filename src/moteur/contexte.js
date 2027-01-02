'use strict';
/* ══ LE CONTEXTE DU MOTEUR DANS L'APPLICATION ══
   Ce que reçoit chaque opération native (`ctx`) — le même contrat qu'au banc de parité (tools/banc-parite-moteur.js).

   PENDANT LA MIGRATION (jusqu'à l'étape 8), d'autres domaines vivent encore dans la page du site. Pour qu'il n'y ait
   qu'UNE vérité, on s'appuie sur elle, en le disant :
     · la SESSION et les DROITS de la personne y sont LUS (sa connexion sera migrée à l'étape 6) ;
     · le MAGASIN de l'opération est une COPIE du stockage local de la page, prise à l'ouverture ; chaque clé écrite
       par le moteur y est REPOSÉE aussitôt, SANS repasser par la synchronisation de la page (TursoDB.setLocalOnly) —
       le moteur a déjà écrit au serveur ;
     · les EFFETS qui appartiennent à des domaines pas encore portés (traduction, photothèque, import) y sont confiés ;
     · les AVIS s'affichent par la bulle de la page.
   ⚠ Les appels au SERVEUR, eux, ne passent PAS par la page : ils partent d'ici (serveur.js), avec la session réseau de
   la page (ses témoins), vers le même serveur (production ou boutique de test, selon appUrl()).
   ⚠ Le travail d'IMAGE (canevas) se fait dans une page LOCALE cachée (jamais une adresse web) : images-page.js. */
const crypto = require('crypto');
const serveur = require('./serveur');
const { Magasin } = require('./magasin');
const IP = require('./images-page');
const IC = require('./images-couleur');
const IS = require('./images-studio');
const ICT = require('./images-controle');
const ICB = require('./images-cabine');
const IBJ = require('./images-bijou');

// Le magasin d'une opération : la copie de la page, et chaque écriture reposée dans la page (sans sa synchro).
class MagasinPage extends Magasin {
  constructor(lirePage) { super(); this.lirePage = lirePage; this.sales = new Map(); this.minuterie = null; this.enCours = Promise.resolve(); }
  set(k, v) { super.set(k, v); this.sales.set(k, String(v)); this.planifier(); }
  del(k) { super.del(k); this.sales.set(k, null); this.planifier(); }
  planifier() { if (!this.minuterie) this.minuterie = setImmediate(() => { this.minuterie = null; this.vider(); }); }
  vider() {
    if (!this.sales.size) return this.enCours;
    const lot = Object.fromEntries(this.sales); this.sales.clear();
    this.enCours = this.enCours.then(() => this.lirePage('(function(l){try{for(var k in l){if(l[k]===null)Storage.prototype.removeItem.call(localStorage,k);'
      + 'else if(typeof TursoDB!=="undefined"&&TursoDB.setLocalOnly)TursoDB.setLocalOnly(k,l[k]);else Storage.prototype.setItem.call(localStorage,k,l[k]);}'
      + 'if(typeof DB!=="undefined"&&DB.resetHotCache)DB.resetHotCache();return true}catch(e){return false}})(' + JSON.stringify(lot) + ')')).catch(() => {});
    return this.enCours;
  }
}

/* LE MODE NATIF (étape 8.3 — sa décision du 2026-11-30 : tout en natif) : `natif` = { memoire, transport, effets }.
   Plus de page du tout : le magasin EST la mémoire de l'application (memoire.js, chiffrée sur le disque) ; qui est
   connecté et ce qu'il peut faire sont jugés comme staff.js les juge (identite-coeur.js, copié tel quel) ; le réseau
   passe par la session de l'application (transport) ; les effets qui tenaient à la page sont fournis par la coquille
   (natif.effets) ou, absents, rendent « indisponible » comme une page qui n'a pas le module. */
function creer({ siteWC, appUrl, BrowserWindow, natif }) {
  /* LE TÉLÉCHARGEMENT SANS PAGE : les exports du site fabriquent un Blob, puis cliquent un lien <a download>. Le Blob et
     URL.createObjectURL existent dans Node ; ce « document » ne fournit que le LIEN, dont le clic écrit le fichier dans le
     dossier des exports par la coquille (export:save — le code d'export y est demandé, comme pour tout export). */
  const documentNatif = {
    createElement: (t) => {
      if (String(t).toLowerCase() !== 'a') return { style: {}, setAttribute() {}, appendChild() {}, remove() {} };
      const a = { href: '', download: '', style: {}, setAttribute(k, v) { this[k] = v; }, remove() {},
        click() {
          let b = null; try { b = require('buffer').resolveObjectURL(String(this.href || '')); } catch (e) { b = null; }
          const f = natif && natif.effets && natif.effets.enregistrerExport;
          if (b && f) b.text().then((t) => f(String(this.download || 'export.csv'), t)).catch(() => {});
        } };
      return a;
    },
    body: { appendChild() {}, removeChild() {} },
    documentElement: { getAttribute: () => null, classList: { contains: () => false } },
  };
  // ── l'identité native : staff.js getSession / getCurrentStaff / can, sur la mémoire de l'application ──
  let identite = null;
  const id = () => {
    if (identite) return identite;
    const M = natif.memoire;
    identite = require('./identite-coeur')({
      localStorage: { getItem: (k) => M.get(k), setItem: (k, v) => M.set(k, v), removeItem: (k) => M.del(k) },
      sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
      /* addLog (le journal du personnel) note le NAVIGATEUR et l'adresse IP du poste (un service externe, comme la page) :
         natif.ua et natif.fetchExterne (le banc en donne de faux — aucun essai ne sort sur le réseau). */
      Staff: {}, Toast: { show: () => {} }, window: {}, document: documentNatif, crypto: global.crypto, Date, Math, Intl,
      fetch: (u, i) => (natif.fetchExterne || global.fetch)(u, i),
      navigator: { userAgent: String(natif.ua || 'Sandriza (application)') },
      console: { warn: () => {}, error: () => {}, log: () => {} }, setTimeout,
      // setPref / addLog écrivent au serveur : par le serveur du moteur (le jeton de la session de la mémoire)
      turso: { _lsSetOrig: (k, v) => { if (M.get(k) !== String(v)) M.set(k, String(v)); }, call: (op, p) => srv().turso(op, p), _reliableCall: (op, p) => srv().turso(op, p),
        setLocalOnly: (k, v) => { M.set(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; }, refusLisible: (e) => require('./ecritures').refusLisible(e),
        sessionToken: () => { try { const x = JSON.parse(M.get('elg_staff_session')); return (x && x.token) || ''; } catch (e) { return ''; } } }, db: {},
    }).Staff;
    return identite;
  };
  const resumeStaff = (s) => (s ? { id: s.id || '', firstName: s.firstName || '', lastName: s.lastName || '', email: s.email || '', name: s.name || '',
    username: s.username || '', role: s.role || '' } : null);
  const lirePage = async (code) => {
    const wc = siteWC(); if (!wc) return null;
    try { return await wc.executeJavaScript(code, true); } catch (e) { return null; }
  };

  // ── la page d'IMAGES : locale, cachée, créée au premier besoin ──
  let pageImages = null, pagePrete = null;
  const evalImages = async (code) => {
    if (!pageImages || pageImages.isDestroyed()) {
      pageImages = new BrowserWindow({ show: false, width: 64, height: 64, webPreferences: { offscreen: false, backgroundThrottling: false, sandbox: true, contextIsolation: true } });
      pagePrete = pageImages.loadURL('data:text/html;charset=utf-8,<!doctype html><meta charset=utf-8><title>images</title>');
    }
    await pagePrete;
    return pageImages.webContents.executeJavaScript(code, true);
  };
  const appel = (src, ...args) => evalImages('(' + src + ')(' + args.map((v) => JSON.stringify(v === undefined ? null : v)).join(',') + ')');
  // natif.images : une DOUBLURE de la page d'images (les bancs, sans Electron) ; en vrai, la page d'images locale
  const images = (natif && natif.images) || {
    compresser: (d) => appel(IP.COMPRESSER, d),
    versJpeg: (d) => appel(IP.VERS_JPEG, d),
    retirerFond: (d) => appel(IP.RETIRER_FOND, d),
    partTransparente: (d) => appel(IP.PART_TRANSPARENTE, d),
    poserFond: (d, bg) => appel(IP.POSER_FOND, d, bg),
    zoneTissu: (d) => appel(IP.ZONE_TISSU, d),
    gpRecadrer: (d, z, j, pro) => appel(IP.GP_RECADRER, d, z, j, !!pro),
    gpFinir: (j, im, pro) => appel(IP.GP_FINIR, j, im || null, !!pro),
    teinter: (d, hex) => appel(IP.TEINTER, d, hex),
    normaliser: (d, fidele) => appel(IP.NORMALISER, d, !!fidele),
    eclaircir: (d) => appel(IS.ECLAIRCIR, d),
    caler: (s, d) => appel(ICT.CALER, s, d),
    accorder: (d, o) => appel(ICT.ACCORDER, d, o || null),
    teindre: (d, piece) => appel(ICT.TEINDRE, d, piece),
    accorderVues: (d, face) => appel(ICT.ACCORDER_VUES, d, face),
    vignette: (d, cote) => appel(IP.VIGNETTE, d, cote),
    pivoter: (d, deg) => appel(IP.PIVOTER, d, deg),
    assortirCouleur: (src, rendu, o) => appel(IC.ASSORTIR_COULEUR, src, rendu, o || null),
    isolerMasque: (d, m, p) => appel(IC.ISOLER_MASQUE, d, m, p || ''),
    poserDessus: (a, b) => appel(IC.POSER_DESSUS, a, b),
    bijouPreparer: (d, detouree) => appel(IBJ.PREPARER, d, detouree || ''),
    bijouCadrer: (rendu, vide, scene) => appel(IBJ.CADRER, rendu, vide, scene),
    bijouPoser: (rendu, decoupe, decor) => appel(IBJ.POSER, rendu, decoupe, decor),
    bijouAccorder: (detouree, rendu, seuil) => appel(IBJ.ACCORDER, detouree || '', rendu, seuil || 0),
    couleursLues: (d) => appel(IC.COULEURS_LUES, d),
    filigraner: (d, logo, o) => appel(IC.FILIGRANER, d, logo, o || {}),
    dejaTransparence: (d) => appel(IC.DEJA_TRANSPARENCE, d),
    vignettePng: (d, cote) => appel(IC.VIGNETTE_PNG, d, cote),
    empreinteVisuelle: (d) => appel(IC.EMPREINTE_VISUELLE, d),
    coulMesure: (d, guide) => appel(IS.COUL_MESURE, d, guide),
    harmoniser: (d, ref) => appel(IS.HARMONISER, d, ref),
    couleurFidele: (a, b) => appel(IS.COULEUR_FIDELE, a, b),
    cadrer: (d) => appel(IS.CADRER, d),
    colWebp: (d) => appel(IS.COL_WEBP, d),
    tnbPreparer: (d, cote) => appel(IS.TNB_PREPARER, d, cote),
    photoPoste: (d) => appel(IS.PHOTO_POSTE, d),
    finirFantome: (d, fond, deja, rendu) => appel(IS.FINIR_FANTOME, d, fond, !!deja, rendu || ''),
    vignetteFile: (d) => appel(IS.VIGNETTE_FILE, d),
    vignetteAtelier: (d) => appel(IS.VIGNETTE_ATL, d),
    // une routine quelconque (l'Atelier y envoie ses passages au canevas, avec le code du site)
    executer: (src, ...args) => appel(src, ...args),
    colDerive: (d, miroir) => appel(IS.COL_DERIVE, d, !!miroir),
    cabApercu: (base, essai) => appel(ICB.CAB_APERCU, base, essai),
    cabPorte: (base, sil, calque, haut, net) => appel(ICB.CAB_PORTE, base, sil, calque, haut || 0, !!net),
    cabCalque: (cle, essai, ref, silh) => appel(ICB.CAB_CALQUE, cle, essai, ref, silh),
    cabCalibrer: (cle, photo) => appel(ICB.CAB_CALIBRER, cle, photo),
    cabOublier: (cles) => appel(ICB.CAB_OUBLIER, cles),
  };

  // ── ce qui DURE d'une opération à l'autre ──
  const etat = {};                                          // la fiche ouverte (bases, heure), le cache des objets R2…
  const verrous = require('./verrous').creer();
  let cache = { t: 0, s: null, perms: new Map() };
  const session = async () => {
    /* ⚠ SÉCURITÉ (revue du 2026-12-01) : staff.js can() rend VRAI sans personne connectée. Une session dont la FICHE n'existe
       pas (compte désactivé, personnel pas encore chargé) n'est donc PAS une session : sinon chaque droit passerait. */
    if (natif) { const s = id().getSession(); return (s && id().getCurrentStaff()) ? s : null; }
    if (Date.now() - cache.t < 5000) return cache.s;
    const s = await lirePage('(function(){try{return (typeof Staff!=="undefined"&&Staff.getSession)?Staff.getSession():null}catch(e){return null}})()');
    cache = { t: Date.now(), s: s || null, perms: new Map() };
    return cache.s;
  };
  const droit = async (perm) => {
    if (natif) return !!(id().getCurrentStaff() && id().can(String(perm)));   // aucune fiche active : aucun droit
    await session();
    if (cache.perms.has(perm)) return cache.perms.get(perm);
    const v = await lirePage('(function(){try{if(typeof Staff==="undefined"||!Staff.can)return true;return !!Staff.can(' + JSON.stringify(String(perm)) + ')}catch(e){return false}})()');
    cache.perms.set(perm, v === true);
    return v === true;
  };
  const jeton = async () => {
    const s = await session();
    if (s && s.token) return s.token;
    if (natif) {   // data.js _currentSessionToken : le jeton en attente (connexion en cours), sinon la session client
      const o = etat.__connexionOnglet; if (o && o.has('elg_staff_pending_token')) return o.get('elg_staff_pending_token');
      try { const c = JSON.parse(natif.memoire.get('elg_session')); return (c && c.token) || null; } catch (e) { return null; }
    }
    return await lirePage('(function(){try{var p=sessionStorage.getItem("elg_staff_pending_token");if(p)return p;var c=JSON.parse(localStorage.getItem("elg_session"));return c&&c.token||null}catch(e){return null}})()');
  };
  const acteur = async () => (await lirePage('(function(){try{var s=(typeof Staff!=="undefined"&&Staff.getCurrentStaff)?Staff.getCurrentStaff():null;if(!s)return "";var n=((s.firstName||"")+" "+(s.lastName||"")).trim();return n||s.email||""}catch(e){return ""}})()')) || '';
  const transport = (url, init) => { if (natif && natif.transport) return natif.transport(url, init); const wc = siteWC(); return (wc ? wc.session.fetch(url, init) : fetch(url, init)); };
  const base = () => { try { return new URL(appUrl()).origin + '/'; } catch (e) { return 'https://adm.sandriza.com/'; } };
  /* (2026-12-22, audit multi-poste) En mode natif, chaque écriture passe par L'OMBRE (serveur.js) : elle part avec la version
     que le serveur avait donnée, et ce qu'il a fusionné ou refusé revient dans la mémoire de l'application. */
  const suivi = natif && !natif.sansOmbre ? serveur.ombre : null;
  const srv = () => serveur.creer({ base: base(), transport, jeton, acteur, suivi });
  if (suivi) {
    const CLES = require('./cles.json');
    suivi.surFusion = (op, p, f) => {
      const M = natif.memoire, lire = (k) => { try { return JSON.parse(M.get(k)); } catch (e) { return null; } };
      if (op === 'upsert') {
        const k = 'elg_' + p.table, l = lire(k); if (!Array.isArray(l)) return;
        const i = l.findIndex((x) => x && String(x.id) === String(p.id)); if (i < 0) return;
        l[i] = Object.assign({}, l[i], f); M.set(k, JSON.stringify(l)); return;
      }
      const k = CLES.CFG_MAP[p.key] || ('elg_' + p.key);
      if (op === 'set_config') { M.set(k, typeof f === 'string' ? f : JSON.stringify(f)); return; }
      const tout = lire(k); if (!tout) return;
      const sous = p.sous || (p.key === 'blacklist' ? 'entries' : ''), id = String(op === 'config_entree' ? p.id : p.item.id);
      const l = sous ? tout[sous] : tout; if (!l || typeof l !== 'object') return;
      if (Array.isArray(l)) { const i = l.findIndex((x) => x && String(x.id) === id); if (i < 0) return; l[i] = f; } else l[id] = f;
      M.set(k, JSON.stringify(tout));
    };
    let dit = '', ditA = 0;   // le même refus, redemandé aussitôt par l'appelant, ne se dit qu'une fois
    suivi.surRefus = (op, p, d) => {
      const t = '⛔ ' + require('./ecritures').refusLisible({ data: d });
      if (t === dit && Date.now() - ditA < 5000) return; dit = t; ditA = Date.now();
      if (natif.effets && natif.effets.avis) natif.effets.avis(t, 'error', 13000);
    };
  }

  // Les effets d'autres domaines, confiés à la page (chacun rend ce que rendrait la fonction du site).
  const enPage = (corps) => lirePage('(async function(){try{' + corps + '}catch(e){return null}})()');
  /* L'IMPRESSION sans page (natif.impression : src/moteur/impression-page.js) : le code de l'effet, inchangé, tourne dans
     la page d'impression native ; ce qu'elle a mis en file (préférence, journal des impressions, avis) est appliqué ici. */
  const enImp = async (corps, autres) => {
    if (!(natif && natif.impression)) return enPage(corps);
    const moi = id().getCurrentStaff();
    const profil = { prefs: (moi && moi.adminPrefs) || {}, staff: resumeStaff(moi) };
    let res = null;
    try { res = await natif.impression.executer(corps, profil); } catch (e) { return null; }
    for (const f of (res && res.file) || []) {
      try {
        if (f[0] === 'pref') id().setPref(f[1], f[2]);
        else if (f[0] === 'liste') srv().turso('config_list_upsert', { key: f[1], item: f[2], position: f[3] || 'append' }).catch(() => {});
        else if (f[0] === 'avis' && natif.effets && natif.effets.avis) natif.effets.avis(f[1], f[2], f[3]);
        else if (autres) await autres(f);
      } catch (e) {}
    }
    return res ? res.r : null;
  };
  const effetsPage = {
    // les portes d'impression copiées (domaines/impression.js) : là où vit PrintAgent — la page d'impression native en mode natif
    impressionCorps: (corps) => enImp(corps),
    attacherOrigines: (id, liste) => enPage('if(typeof Photos!=="undefined"&&Photos._attacherOriginesCoeur)return await Photos._attacherOriginesCoeur(' + JSON.stringify(id) + ',' + JSON.stringify(liste) + ');return null'),
    // data.js productsEnsureFull : les champs privés des produits, UNE fois par vie de la page (elle s'en souvient).
    // preload saveExport → export:save (dossier des exports, code d'export) : la fenêtre du site en est le parent.
    enregistrerExport: async (nom, donnee) => (await enPage('if(window.sandrizaDesktop&&window.sandrizaDesktop.saveExport)return await window.sandrizaDesktop.saveExport('
      + JSON.stringify(nom) + ',' + JSON.stringify(donnee) + ');return {ok:false,error:"indisponible"}')) || { ok: false, error: 'echec' },
    // Les lecteurs USB (preload : usb:scan, usb:vignette, usb:read) — le processus principal les sert, la page les relaie.
    usbLecteurs: async () => (await enPage('if(window.sandrizaDesktop&&window.sandrizaDesktop.scanUsb)return await window.sandrizaDesktop.scanUsb();return null')),
    usbVignette: async (chemin, cote) => (await enPage('if(window.sandrizaDesktop&&window.sandrizaDesktop.vignetteUsb)return await window.sandrizaDesktop.vignetteUsb('
      + JSON.stringify(String(chemin || '')) + ',' + JSON.stringify(cote) + ');return null')),
    usbLire: async (chemin) => (await enPage('if(window.sandrizaDesktop&&window.sandrizaDesktop.readImage)return await window.sandrizaDesktop.readImage(' + JSON.stringify(String(chemin || '')) + ');return ""')) || '',
    produitsComplets: async () => { await enPage('if(typeof TursoDB!=="undefined"&&TursoDB.productsEnsureFull)await TursoDB.productsEnsureFull();return true'); },
    photosLiees: async (p) => (await enPage('if(typeof Photos!=="undefined"&&Photos.lieesAuProduit)return Photos.lieesAuProduit(' + JSON.stringify(p) + ');return []')) || [],
    importFinaliser: async (importId, prodId, avant, avantCouleurs) => (await enPage('if(typeof SzPont!=="undefined"&&SzPont.interne&&SzPont.interne.importFinaliser)return await SzPont.interne.importFinaliser('
      + [importId, prodId, avant, avantCouleurs].map((v) => JSON.stringify(v === undefined ? null : v)).join(',') + ');return {ok:false,motif:"indisponible"}')) || { ok: false, motif: 'echec' },
    // pont.js _ouvrirFenetre : la table des fenêtres natives, ouverte par le même pont que la page (sans attendre).
    ouvrirFenetre: async (quoi, id) => {
      const FN = { commande: 'ouvrirCommande', expedition: 'ouvrirExpedition', produit: 'ouvrirProduitFiche', 'produit-import': 'ouvrirProduitImport',
        remboursement: 'ouvrirRemboursement', 'commande-detail': 'ouvrirCommandeDetail', facture: 'ouvrirFacture', factures: 'ouvrirFactures',
        client: 'ouvrirClient', retour: 'ouvrirRetour', collection: 'ouvrirCollection', fournisseur: 'ouvrirFournisseur', etatcompte: 'ouvrirEtatCompte' }[quoi];
      if (!FN) return { ok: false, motif: 'operation_inconnue' };
      const r = await enPage('var d=window.sandrizaDesktop;if(!d)return "indisponible";try{d.' + FN + '(' + JSON.stringify(String(id || '')) + ');return "ok"}catch(e){return "echec"}');
      return r === 'ok' ? { ok: true } : { ok: false, motif: r || 'indisponible' };
    },
    retirerPhotoApresProduit: async (phId) => !!(await enPage('if(typeof Photos!=="undefined"&&Photos._retirerApresProduitCoeur)return await Photos._retirerApresProduitCoeur(' + JSON.stringify(phId) + ');return false')),
    // pont.js stockEtiquettes, la partie agent : prévol puis envoi, par l'agent d'impression de la page.
    agentEtiquettes: (lignes) => enImp('var L=' + JSON.stringify(lignes) + ';' + 'if(typeof PrintAgent==="undefined")return {absent:true};var pf=null;try{pf=await PrintAgent.preflight("barcode")}catch(e){pf=null}if(!pf||!pf.ok)return {pf:pf};var av=[];try{var n=await PrintAgent.printLabels(L,{printer:pf.printer,avertir:function(a){av.push(a)}});return {pf:pf,n:n,avertissements:av}}catch(e){return {pf:pf,erreur:String((e&&e.message)||e)}}'),
    // le vœu du tableau de bord pour le suivi des dépenses d'images (ouvrir sur un onglet), rendu une fois
    // posclient.js diffuser : l'afficheur client (la page le relaie à la fenêtre d'affichage et aux autres canaux)
    posDiffuser: (etat) => enPage('if(typeof PosClient!=="undefined"&&PosClient.diffuser)PosClient.diffuser(' + JSON.stringify(etat) + ');return true'),
    // preload posOuvrir : l'écran tourné vers la cliente
    posOuvrir: async () => (await enPage('var d=window.sandrizaDesktop;if(!d||!d.posOuvrir)return "absent";try{d.posOuvrir();return "ok"}catch(e){return "echec"}')) || 'echec',
    // data.js lockList : les cadenas, lus par le sondage temps réel de la PAGE (il applique aussi les changements des
    // autres postes et remet les messages) ; une panne revient en { erreur }.
    lockList: async (scopes) => (await enPage('if(typeof TursoDB==="undefined"||!TursoDB.lockList)return [];try{return await TursoDB.lockList(' + JSON.stringify(scopes) + ')}catch(e){return {erreur:String((e&&e.message)||e)}}')) || [],
    // loyalty.js onOrderEvent : les sondages déclenchés par un statut (étape 5 : clients et marketing) — par la page
    evenementCommande: (id, statut) => { enPage('if(typeof Loyalty!=="undefined"&&Loyalty.onOrderEvent)Loyalty.onOrderEvent(' + JSON.stringify(id) + ',' + JSON.stringify(statut) + ');return true'); },
    // admin.js _sendShippingEmail : le courriel « en route », composé par la page (étape 5 : infolettre) — une fois
    courrielExpedition: (id) => { enPage('if(typeof Admin!=="undefined"&&Admin._sendShippingEmail)Admin._sendShippingEmail(' + JSON.stringify(id) + ');return true'); },
    // admin.js _rafraichirSiSection : l'écran du site se redessine sur place s'il montre ces sections
    rafraichirSections: (l) => { enPage('if(typeof Admin!=="undefined"&&Admin._rafraichirSiSection)Admin._rafraichirSiSection(' + JSON.stringify(l) + ');return true'); },
    // admin.js schedulePickup('') : l'assistant de ramassage du site (coquilles sans saisie)
    planificationWeb: () => { enPage('if(typeof Admin!=="undefined"&&Admin.schedulePickup)Admin.schedulePickup("");return true'); },
    // L'IMPRESSION D'EXPÉDITION, par la page (agent d'impression, gabarits) : printagent.js pdfEnImages / est4x6,
    // admin.js _openLabelPrint, printPackingSlip, printPickingSlip (avec _dernierEchecImpression), printLabel.
    pdfEnImages: async (b64, ppp) => (await enImp('if(typeof PrintAgent==="undefined"||!PrintAgent.pdfEnImages)return {absent:true};var p=await PrintAgent.pdfEnImages(' + JSON.stringify(b64) + ',' + JSON.stringify(ppp) + ');return (p||[]).map(function(x){return {b64:x.b64,widthIn:x.widthIn,heightIn:x.heightIn,est4x6:PrintAgent.est4x6?!!PrintAgent.est4x6(x):true}})')),
    imprimerEtiquette: async (id, b64) => (await enPage('if(typeof Admin==="undefined"||!Admin._openLabelPrint)return {ok:false,detail:"indisponible"};return await Admin._openLabelPrint(' + JSON.stringify(id) + ',' + JSON.stringify(b64 || null) + ')')),
    imprimerDoc: async (genre, id) => (await enPage('if(typeof Admin==="undefined")return {ok:false};var m=function(){try{return (Admin._dernierEchecImpression&&Admin._dernierEchecImpression())||""}catch(e){return ""}};var ok=' + (genre === 'prelevement'
      ? 'await Admin.printPickingSlip(' + JSON.stringify(id) + ',true,true)' : 'await Admin.printPackingSlip(' + JSON.stringify(id) + ')') + ';return ok===false?{ok:false,motif:m()}:{ok:true}')),
    etiquetteMaison: async (id, t) => { await enPage('if(typeof Admin!=="undefined"&&Admin.printLabel)await Admin.printLabel(' + JSON.stringify(id) + ',' + JSON.stringify(t) + ');return true'); },
    // admin.js _sendStoreCreditEmail (non exporté) : copié tel quel par tools/admin-routines-generer.js, exécuté dans la page
    // admin.js _sendSupportReplyEmail (non exporté) : copié tel quel (admin-routines COURRIEL_BILLET), exécuté dans la page ; rend vrai s'il est parti
    // staff.js _fetchIP (non exporté) : l'adresse IP du poste, demandée PAR LA PAGE (admin-routines IP_POSTE)
    // …gardée en cache dans la page une fois obtenue, comme staff.js le fait (le service limite le débit)
    // pont.js bcVoeu (copié tel quel, admin-routines BC_VOEU) : le vœu d'onglet des bons de commande, dans la page
    bcVoeu: async (v) => enPage('return await (' + require('./admin-routines').BC_VOEU + ')(' + JSON.stringify(v === undefined ? null : v) + ')'),
    // Une adresse EXTERNE (ex. la Banque du Canada) : la page l'appelle, comme le site le fait — rend { ok, status, texte }
    fetchExterne: async (url, init) => enPage('try{var r=await fetch(' + JSON.stringify(String(url || '')) + ',' + JSON.stringify(init && typeof init === 'object' ? { method: init.method, headers: init.headers, body: typeof init.body === 'string' ? init.body : undefined } : {}) + ');return {ok:r.ok,status:r.status,texte:await r.text()}}catch(e){return {ok:false,status:0,texte:""}}'),
    ipPoste: async () => enPage('if(window.__szIpPoste)return window.__szIpPoste;var r=await (' + require('./admin-routines').IP_POSTE + ')();if(r&&r.ip&&r.ip!=="—")window.__szIpPoste=r;return r'),
    courrielBillet: async (tk) => !!(await enPage('return await (' + require('./admin-routines').COURRIEL_BILLET + ')(' + JSON.stringify(tk === undefined ? null : tk) + ')')),
    courrielCredit: (credit, to, nom, ref) => { enPage('return await (' + require('./admin-routines').COURRIEL_CREDIT + ')(' + [credit, to, nom, ref].map((v) => JSON.stringify(v === undefined ? null : v)).join(',') + ')'); },
    // admin.js _retourCourriel : le courriel d'un retour (approuvé, reçu, finalisé, expiré…) — composé par la page (étape 5)
    courrielRetour: async (id, statut, note, credit) => (await enPage('if(typeof Admin==="undefined"||!Admin._retourCourriel)return {envoye:false,erreur:"indisponible"};return await Admin._retourCourriel('
      + [id, statut, note, credit].map((v) => JSON.stringify(v === undefined ? null : v)).join(',') + ')')) || { envoye: false, erreur: 'indisponible' },
    // admin.js _buildReturnLabelPdf (non exporté) : copié tel quel par tools/admin-routines-generer.js, exécuté dans la page
    etiquetteRetourPdf: async (r, o, t, langue) => enPage('return await (' + require('./admin-routines').RETOUR_PDF + ')(' + [r, o, t, langue].map((v) => JSON.stringify(v === undefined ? null : v)).join(',') + ')'),
    // bankrec.js _openPdfWin / _exportCSV / _exportZipYear (PATRON « FENÊTRE PILOTE ») : la page compose et imprime ou
    // télécharge — après avoir reçu l'année que le moteur tient (setLocalOnly : sans renvoi au serveur).
    banqueDocument: (quoi, annee, id, json) => { enPage('if(typeof BankRec==="undefined"||!BankRec._banqueDocumentCoeur)return false;try{if(' + JSON.stringify(json != null) + '&&typeof TursoDB!=="undefined"&&TursoDB.setLocalOnly)TursoDB.setLocalOnly(' + JSON.stringify('elg_bankrec_' + annee) + ',' + JSON.stringify(json || '') + ')}catch(e){}return BankRec._banqueDocumentCoeur(' + [annee, id, quoi].map((v) => JSON.stringify(v === undefined ? null : v)).join(',') + ')'); },
    // admin.js _livreDocumentCoeur (PATRON « FENÊTRE PILOTE ») : le journal, le grand livre, la balance ou le bilan, composés
    // et ouverts par la page ; son verdict revient tel quel.
    // currency.js getRate : le taux du jour que la page tient en mémoire (rafraîchi par elle)
    // LA VENTE AU COMPTOIR : l'adresse de la page (le lien Tap to Pay, le retour d'un lien de paiement) et son réseau
    pageLieu: async () => (await enPage('return {origin:location.origin,hostname:location.hostname,href:location.href,ua:navigator.userAgent,cle:!!(window.PublicKeyCredential&&navigator.credentials&&navigator.credentials.create),poste:String((window.sandrizaDesktop&&window.sandrizaDesktop.poste)||""),enLigne:!(typeof navigator!=="undefined"&&navigator.onLine===false)}')) || {},
    // la minuterie d'envoi de la file hors ligne : celle de la PAGE (un seul envoyeur de fond), tant que la file n'est pas vide
    fileArmer: () => { enPage('if(window.__szFileMinut||typeof Admin==="undefined"||!Admin._posFileEnvoyer)return false;window.__szFileMinut=setInterval(function(){try{var a=JSON.parse(localStorage.getItem("elg_caisse_file")||"[]");if(!a.some(function(v){return !v.refus})){clearInterval(window.__szFileMinut);window.__szFileMinut=null;return}}catch(e){}Admin._posFileEnvoyer().catch(function(){})},30000);return true'); },
    // billing.js : la facture envoyée (lien de paiement) ou imprimée, composée par la page
    factureCourriel: async (id) => { const r = await enPage('if(typeof Billing==="undefined"||!Billing.emailInvoice)return {erreur:"module de facturation absent"};try{await Billing.emailInvoice(' + JSON.stringify(id) + ');return {ok:true}}catch(e){return {erreur:String((e&&e.message)||e)}}'); if (!r || r.erreur) throw new Error((r && r.erreur) || 'module de facturation absent'); return true; },
    factureImprimer: (id) => { enPage('if(typeof Billing!=="undefined"&&Billing.printInvoice)Billing.printInvoice(' + JSON.stringify(id) + ');return true'); },
    // LA FACTURATION (PATRON « FENÊTRE PILOTE ») : la facture composée par billing.js, son impression (l'imprimante
    // « Factures », verdict réel), son écran web (repli), l'état de compte imprimé (repli d'une coquille ancienne)
    factureHtml: (id) => enPage('return await (' + require('./routines-page').FACTURE_HTML + ')(' + JSON.stringify(String(id || '')) + ')'),
    factureImprimerAttendre: async (id) => (await enPage('if(typeof Billing==="undefined"||!Billing.printInvoice)return {ok:false,motif:"indisponible"};try{await Billing.printInvoice(' + JSON.stringify(id) + ');return {ok:true}}catch(e){return {ok:false,motif:"impression",detail:String((e&&e.message)||e)}}')) || { ok: false, motif: 'indisponible' },
    factureVoir: async (id) => !!(await enPage('if(typeof Billing==="undefined"||!Billing.viewInvoice)return false;try{Billing.viewInvoice(' + JSON.stringify(id) + ');return true}catch(e){return false}')),
    etatCompteImprimer: async (id) => (await enPage('try{await Billing.printStatement(' + JSON.stringify(id) + ');return {ok:true}}catch(e){return {ok:false,motif:"impression",detail:String((e&&e.message)||e)}}')) || { ok: false, motif: 'impression' },
    // admin.js _sendCustPwChangedNotice (non exporté) : copié tel quel par tools/admin-routines-generer.js, exécuté dans la page
    avisMdpClient: (u) => enPage('return await (' + require('./admin-routines').AVIS_MDP_CLIENT + ')(' + JSON.stringify(u === undefined ? null : u) + ')'),
    // promo.js initBar : le bandeau d'annonces se redessine dans la page après un geste sur les promotions
    // social.js triggerPattern : la publication automatique (« nouvelle promo »…) composée et mise en file par la page
    social: (type, c) => { enPage('if(typeof Social!=="undefined"&&Social.triggerPattern)Social.triggerPattern(' + JSON.stringify(type) + ',' + JSON.stringify(c === undefined ? null : c) + ');return true'); },
    // newsletter.js initOfferWidget : la fenêtre d'offre de la boutique se redessine dans la page après un réglage
    offreRafraichir: () => { enPage('if(typeof Newsletter!=="undefined"&&Newsletter.initOfferWidget)Newsletter.initOfferWidget();return true'); },
    bandeauRafraichir: () => { enPage('if(typeof Promo!=="undefined"&&Promo.initBar)Promo.initBar();return true'); },
    // PATRON « FENÊTRE PILOTE » générique : un cœur d'un module du site qui PEINT ou IMPRIME (canevas, agent
    // d'impression, éditeur web) appelé dans la page — `module` : le fichier à récupérer s'il n'est pas chargé.
    appelPage: async (objet, nom, args, module) => enPage('var M=window[' + JSON.stringify(objet) + ']||(typeof ' + objet + '!=="undefined"?' + objet + ':null);if((!M||!M[' + JSON.stringify(nom) + '])&&' + JSON.stringify(module || '') + '&&typeof Admin!=="undefined"&&Admin._modRecuperer){try{await Admin._modRecuperer(' + JSON.stringify(module || '') + ')}catch(e){}M=window[' + JSON.stringify(objet) + ']||(typeof ' + objet + '!=="undefined"?' + objet + ':null)}if(!M||!M[' + JSON.stringify(nom) + '])return {ok:false,motif:"indisponible"};return await M[' + JSON.stringify(nom) + '].apply(M,' + JSON.stringify(args || []) + ')'),
    tauxChange: async () => enPage('try{return (typeof Currency!=="undefined"&&Currency.getRate)?Currency.getRate():null}catch(e){return null}'),
    livreDocument: async (type, annee) => enPage('if(typeof Admin==="undefined"||!Admin._livreDocumentCoeur)return null;return Admin._livreDocumentCoeur(' + JSON.stringify(String(type || '')) + ',' + JSON.stringify(annee === undefined ? null : annee) + ')'),
    courrielRetourExpire: (id) => { enPage('if(typeof Admin!=="undefined"&&Admin._retourCourriel)Admin._retourCourriel(' + JSON.stringify(id) + ',"expired_rejected");return true'); },
    // data.js BgSync + syncAndReconcileList : la page relit SA liste privée (une fois par écran) et rend la copie fraîche
    relireListe: async (cle) => {
      const LS = { support_tickets: 'elg_support_tickets', return_reqs: 'elg_return_requests', giftcards: 'elg_giftcards', survey_responses: 'elg_survey_responses', nl_subs: 'elg_nl_subs', nl_enroll: 'elg_nl_enroll' }[cle]; if (!LS) return null;
      return enPage('try{if(typeof TursoDB!=="undefined"&&TursoDB.syncAndReconcileList&&BgSync.need(' + JSON.stringify(cle) + ')){await new Promise(function(f){BgSync.run(' + JSON.stringify(cle) + ',TursoDB.syncAndReconcileList(' + JSON.stringify(LS) + ',' + JSON.stringify(cle) + '),f)})}}catch(e){}return localStorage.getItem(' + JSON.stringify(LS) + ')');
    },
    voeuFal: async () => (await enPage('var v=String(window._falVoeu||"");window._falVoeu="";return v')) || '',
    // preload ouvrirExplorateur : l'explorateur dans sa propre fenêtre
    ouvrirExplorateur: async () => (await enPage('var d=window.sandrizaDesktop;if(!d||!d.ouvrirExplorateur)return "absent";try{var r=await d.ouvrirExplorateur();return r===false?"echec":"ok"}catch(e){return "echec"}')) || 'echec',
    voeuInventaire: async () => (await enPage('var v=String(window._invVoeu||"");window._invVoeu="";return v')) || '',
    prefEcrire: (key, val) => { enPage('if(typeof Staff!=="undefined"&&Staff.setPref)return Staff.setPref(' + JSON.stringify(key) + ',' + JSON.stringify(val === undefined ? null : val) + ');return false'); },
    journalPersonnel: (type, action, extra) => { enPage('if(typeof Staff!=="undefined"&&Staff.addLog)return Staff.addLog(' + [type, action, extra || {}].map((v) => JSON.stringify(v)).join(',') + ');return null'); },
    agentPrevol: (k) => enImp('var K=' + JSON.stringify(k) + ';' + 'if(typeof PrintAgent==="undefined"||!PrintAgent.printLabels)return {absent:true};try{return await PrintAgent.preflight(K)}catch(e){return null}'),
    agentImprimer: (L, o) => enImp('var L=' + JSON.stringify(L) + ';var O=' + JSON.stringify(o || {}) + ';' + 'if(typeof PrintAgent==="undefined")return {erreur:"agent absent"};var av=[];try{var n=await PrintAgent.printLabels(L,{printer:O.printer,avertir:function(a){av.push(a)}});return {n:n,avertissements:av}}catch(e){return {erreur:String((e&&e.message)||e)}}'),
    imprimer: async (html, o) => { const r = await enPage('if(typeof Admin!=="undefined"&&Admin._printOrderDoc){await Admin._printOrderDoc(' + JSON.stringify(html) + ',' + JSON.stringify(o || {}) + ');return true}return false'); if (r !== true) throw new Error('impression indisponible'); },
    courrielsRetourStock: (notifs, id) => enPage('if(typeof Admin!=="undefined"&&Admin._sendBackInStockEmails)return await Admin._sendBackInStockEmails(' + JSON.stringify(notifs) + ',' + JSON.stringify(id) + ',{stay:true});return {sent:0,failed:' + ((notifs && notifs.length) || 0) + '}'),
    // preload dockOuvrir : la coquille ancre (ou détache) une vue ; « absent » sans la coquille (version trop ancienne).
    dockOuvrir: async (vue, mode) => (await enPage('var d=window.sandrizaDesktop;if(!d||!d.dockOuvrir)return "absent";try{var r=await d.dockOuvrir(' + JSON.stringify(String(vue || ''))
      + (mode ? ',' + JSON.stringify(String(mode)) : '') + ');return r===false?"echec":"ok"}catch(e){return "echec"}')) || 'echec',
    // preload modele3dTnb : le travail 3D au poste, dans un fil de la coquille (télécharger, recaler, projeter… fermer).
    modele3dPresent: async () => !!(await enPage('return !!(window.sandrizaDesktop&&window.sandrizaDesktop.modele3dTnb)')),
    modele3d: (etape, jeton, a, b) => enPage('var d=window.sandrizaDesktop;if(!d||!d.modele3dTnb)return null;return await d.modele3dTnb('
      + [etape, jeton, a, b].map((v) => JSON.stringify(v === undefined ? null : v)).join(',') + ')'),
    grosPlanRanger: (d) => enPage('if(typeof Photos!=="undefined"&&Photos._photoGrosPlanRangerCoeur)return await Photos._photoGrosPlanRangerCoeur(' + JSON.stringify(d) + ');return null'),
  };
  const traduireTexte = (t) => enPage('if(typeof Lang!=="undefined"&&Lang.autoTranslate)return await Lang.autoTranslate(' + JSON.stringify(String(t || '')) + ');return ""');

  /** Le contexte d'UNE opération : la session et le stockage de la page lus d'un coup, puis le magasin. */
  async function ouvrir() {
    const lu = natif ? { staff: resumeStaff(id().getCurrentStaff()) } : await lirePage('(function(){try{var o={},n=localStorage.length;for(var i=0;i<n;i++){var k=localStorage.key(i);o[k]=Storage.prototype.getItem.call(localStorage,k)}'
      + 'var s=(typeof Staff!=="undefined"&&Staff.getCurrentStaff)?Staff.getCurrentStaff():null;return {ls:o,staff:s?{id:s.id||"",firstName:s.firstName||"",lastName:s.lastName||"",email:s.email||"",name:s.name||"",username:s.username||"",role:s.role||""}:null}}catch(e){return null}})()') || { ls: {}, staff: null };
    let magasin;
    if (natif) magasin = natif.memoire;   // la mémoire de l'application : rien à copier, rien à reposer
    else {
      magasin = new MagasinPage(lirePage);
      for (const k of Object.keys(lu.ls || {})) Magasin.prototype.set.call(magasin, k, lu.ls[k]);
    }
    const nomActeur = lu.staff ? ((((lu.staff.firstName || '') + ' ' + (lu.staff.lastName || '')).trim()) || lu.staff.email || '') : '';
    const ctx = {
      // vrai en MODE NATIF (aucune page) : un domaine qui confiait un geste à la page choisit alors son chemin natif
      natif: !!natif,
      session, droit, jeton, magasin, etat, verrous, images,
      // L'heure et le hasard passent TOUJOURS par ici (le banc de parité les fige des deux côtés).
      maintenant: () => Date.now(), aleatoire: Math.random, aleaOctets: (t) => crypto.webcrypto.getRandomValues(t),   // comme crypto.getRandomValues du site : REMPLIT le tableau reçu
      personnel: () => !!lu.staff, acteurNom: () => nomActeur,
      // la personne connectée (Staff.getCurrentStaff : identifiant, nom, courriel, rôle)
      staff: () => lu.staff,
      /* (2026-12-02, sa capture : « Suppression non confirmée par le serveur (unauthorized) » avec une session pourtant valide)
         chaque REFUS du serveur au journal (connexion.log) : l'opération, le code HTTP, le motif — jamais les paramètres. */
      turso: (op, params) => srv().turso(op, params).catch((e) => {
        try { if (natif && natif.journal) natif.journal('serveur : ' + String(op) + (params && params.table ? ' (' + String(params.table) + ')' : '') + ' REFUSÉ — HTTP ' + ((e && e.status) || '?') + ' ' + String((e && e.message) || e).slice(0, 160)); } catch (e2) {}
        throw e;
      }),
      post: (fichier, corps) => srv().post(fichier, corps),
      get: (fichier) => srv().get(fichier),
      brut: (chemin, init, delai) => srv().brut(chemin, init, delai),
      // L'origine du site (location.origin de la page) : les fonds LIVRÉS sont des chemins du site.
      origine: () => base().replace(/\/$/, ''),
      // Un FICHIER du site (cabine/<m>/base-<angle>.webp…), lu en donnée ; absent : une erreur.
      fichierSite: async (chemin) => {
        const r = await transport(base() + String(chemin || ''), { method: 'GET' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const type = (r.headers && r.headers.get && r.headers.get('content-type')) || 'application/octet-stream';
        return 'data:' + type.split(';')[0].trim() + ';base64,' + Buffer.from(await r.arrayBuffer()).toString('base64');
      },
      avis: (texte, genre, duree) => { const message = require('./auteur').nommer(texte, require('./auteur').nom()); if (natif) { if (natif.effets && natif.effets.avis) natif.effets.avis(message, genre, duree); return; } enPage('if(typeof Toast!=="undefined"&&Toast.show)Toast.show(' + [message, genre, duree].map((v) => JSON.stringify(v === undefined ? null : v)).join(',') + ');return null'); },
      // La file des générations 3D vit encore dans la page (étape 3) : son stockage fait foi (_genSauver écrit à chaque changement).
      generations: async () => { try { return JSON.parse(magasin.get('sz_generations') || '[]'); } catch (e) { return []; } },
      // Une tâche de fond (la sonde des vidéos) reprend un contexte FRAIS à chaque ronde.
      renouveler: ouvrir,
      // Tant que des opérations vivent dans la page, son miroir doit voir nos écritures au serveur.
      siteRafraichir: async () => { await lirePage('(function(){try{if(typeof TursoDB!=="undefined"&&TursoDB.fetchAll)TursoDB.fetchAll();}catch(e){}})()'); },
      fermer: () => magasin.vider(),
    };
    /* admin.js, après l'enregistrement : le nom et la description traduits par le service de traduction (domaine des
       langues, encore dans la page), puis une écriture PARTIELLE (nameEN / descriptionEN, sans `expect`). En arrière-plan. */
    /* LES FONCTIONS DU SITE que la page exécutait pour le moteur (effets-coeur.js, copiées par fermeture : photos liées,
       courriels, facture par courriel, file de la caisse, taux de change, fidélité, publication, document du livre) :
       sans page, exécutées ICI — même signature, même retour que la version page ci-dessus. */
    let effetsCoeurs = {};
    if (natif) {
      const E = require('./site-env');
      /* ce que ces fonctions demandaient à la PAGE : redessiner (sans objet), charger un module à la demande (tout est déjà là),
         normaliser une image au canevas (la page d'images locale du moteur — images-page.js NORMALISER, même routine) */
      const inst = () => E.instance(ctx, 'effets', [], (env) => require('./effets-coeur')(env), {
        renderSection: () => {}, _modRecuperer: async () => true, normalizeImage: (b64) => ctx.images.normaliser(b64), document: documentNatif,
        // data.js _compressForUpload (canevas) : la MÊME routine, dans la page d'images locale (images-page.js COMPRESSER)
        tursoNatif: { _compressForUpload: (d) => ctx.images.compresser(d) },
        /* ⚠ (2026-12-01) LE RÉSEAU DE CES FONCTIONS : une adresse du site (r2-upload.php…) par le serveur du moteur, une adresse
           externe par le réseau — sans lui, uploadObject et fetchObjectDataUrl levaient « fetch is not defined ». */
        fetch: async (url, init) => {
          const u = String(url);
          if (/^https?:\/\//i.test(u)) return global.fetch(u, init);
          const r = await ctx.brut(u, Object.assign({}, init || {}));
          return { ok: r.ok, status: r.status, text: async () => r.texte, json: async () => JSON.parse(r.texte) };
        } });
      const A = async () => E.preparer(ctx, inst());
      const tenter = async (f, defaut) => { try { return await f(await A()); } catch (e) { return defaut; } };
      const tache = (f) => { tenter(f, null); };   // les « lancer et oublier » de la page
      /* LES ROUTINES DU SITE (admin-routines.js : fonctions d'admin.js NON exportées, copiées telles quelles) : sans page,
         dans un bac à sable qui leur donne les MÊMES noms que la page — DB, Newsletter, TursoDB (du cœur des effets), Staff,
         Toast, localStorage (le magasin), window (un état propre à l'application), fetch (une adresse du site : son
         serveur ; une adresse externe : le réseau, comme la page). */
      const docCorps = (idCommande, appel, droits, plus) => {
        const D = require('./impression-ops').DOCS;
        const cmd = idCommande ? (natif.memoire.json('elg_orders', []).find((x) => x && x.id === String(idCommande)) || null) : null;
        const ids = new Set(((cmd && cmd.items) || []).map((it) => it && it.productId).filter(Boolean));
        const produits = {}; natif.memoire.json('elg_products', []).forEach((p) => { if (p && ids.has(p.id)) produits[p.id] = p; });
        return require('./impression-page').corpsDocument(D, cmd, produits, appel, Object.assign({ droits: droits || {}, entrepots: natif.memoire.json('elg_warehouses', []) }, plus || {}));
      };
      const factCorps = (appel) => { const IP = require('./impression-page'); const F = require('./impression-ops').FACTURES; return IP.corpsFacture(F, IP.instantane(natif.memoire, F.CLES), appel); };
      // les écritures qu'un document a mises en FILE, appliquées par le moteur (la vraie fonction de data.js)
      const appliquer = async (f) => {
        if (f[0] === 'majCommande') { const a = await A(); a.DB.updateOrder(f[1], f[2]); }
        else if (f[0] === 'journal') { try { id().addLog(f[1], f[2], f[3] || {}); } catch (e) {} }
      };
      const droitsDocs = async () => ({ 'orders:edit': await ctx.droit('orders:edit'), orders: await ctx.droit('orders'), 'shipping:edit': await ctx.droit('shipping:edit') });
      const routine = async (nom, args) => {
        const a = await A(); const st = inst(); const env = st.env;
        const fen = etat.__fenetreRoutines || (etat.__fenetreRoutines = {});
        const fetchR = async (url, init) => {
          const u = String(url);
          if (/^https?:\/\//i.test(u)) return global.fetch(u, init);
          const r = await ctx.brut(u, Object.assign({}, init || {}));
          return { ok: r.ok, status: r.status, text: async () => r.texte, json: async () => JSON.parse(r.texte) };
        };
        const bac = require('vm').createContext({ DB: a.DB, Newsletter: a.Newsletter, TursoDB: a.TursoDB, Staff: env.Staff, Toast: env.Toast,
          localStorage: env.localStorage, window: fen, fetch: fetchR, setTimeout, clearTimeout, AbortController, console: env.console,
          Date: env.Date, Math: env.Math, Intl, URL, URLSearchParams, encodeURIComponent, decodeURIComponent });
        const f = require('vm').runInContext('(' + require('./admin-routines')[nom] + ')', bac);
        return f(...args);
      };
      effetsCoeurs = {
        attacherOrigines: (id, liste) => require('./photos-donnees').attacherOrigines(ctx, id, liste),
        photosLiees: async (p) => require('./photos-donnees').liees(ctx, p),
        retirerPhotoApresProduit: async (phId) => { try { return await require('./photos-donnees').retirerApresProduit(ctx, phId); } catch (e) { return false; } },
        grosPlanRanger: (d) => require('./photos-donnees').grosPlanRanger(ctx, d),
        produitsComplets: async () => { await tenter((a) => a.TursoDB.productsEnsureFull(), null); },
        lockList: async (scopes) => { try { return (await (await A()).TursoDB.lockList(scopes)) || []; } catch (e) { return { erreur: String((e && e.message) || e) }; } },
        courrielExpedition: (id) => { tache((a) => a.Admin._sendShippingEmail(id)); },
        courrielRetour: async (id, statut, note, credit) => (await tenter((a) => a.Admin._retourCourriel(id, statut, note, credit), null)) || { envoye: false, erreur: 'indisponible' },
        courrielRetourExpire: (id) => { tache((a) => a.Admin._retourCourriel(id, 'expired_rejected')); },
        factureCourriel: async (id) => { const a = await A(); await a.Billing.emailInvoice(id); },
        tauxChange: () => tenter((a) => a.Currency.getRate(), null),
        evenementCommande: (id, statut) => { tache((a) => a.Loyalty.onOrderEvent(id, statut)); },
        social: (type, c) => { tache((a) => a.Social.triggerPattern(type, c === undefined ? null : c)); },
        livreDocument: (type, annee) => tenter((a) => a.Admin._livreDocumentCoeur(String(type || ''), annee === undefined ? null : annee), null),
        /* LES DOCUMENTS IMPRIMÉS (admin.js _printOrderDoc, printPackingSlip — copiés, impression-ops.js DOCS) : dans la page
           d'impression native, avec la commande et ses produits en INSTANTANÉ (DB.getOrderById / getProductById /
           variantSku) — rien d'autre de la mémoire ne lui est donné. Le bon de PRÉLÈVEMENT (verrou, statut) reste à part. */
        imprimer: async (html, o) => { const r = await enImp(docCorps(null, 'await _printOrderDoc(' + JSON.stringify(html) + ',' + JSON.stringify(o || {}) + ');return true')); if (r !== true) throw new Error('impression indisponible'); },
        imprimerDoc: async (genre, idCmd) => {
          if (genre === 'prelevement') {
            /* le bon de PRÉLÈVEMENT (admin.js printPickingSlip, natif = vrai : aucun écran) : imprimé d'abord ; s'il l'est,
               le document demande « en préparation » et une ligne au journal — mis en FILE, appliqués ICI avec la vraie
               fonction de data.js (DB.updateOrder : magasin + serveur). Pas d'impression : pas d'écriture. */
            const droits = await droitsDocs();
            return (await enImp(docCorps(idCmd, 'var ok=await printPickingSlip(' + JSON.stringify(String(idCmd || '')) + ',true,true);return ok===false?{ok:false,motif:_dernierEchecImpression()||""}:{ok:true}', droits), appliquer)) || { ok: false, motif: 'indisponible' };
          }
          return (await enImp(docCorps(idCmd, 'var ok=await printPackingSlip(' + JSON.stringify(String(idCmd || '')) + ');return ok===false?{ok:false,motif:_dernierEchecImpression()||""}:{ok:true}'))) || { ok: false, motif: 'indisponible' };
        },
        // LES FACTURES (billing.js copié) : dans la page d'impression, sur un instantané des clés du site SANS session ni jeton
        factureImprimer: (id) => { enImp(factCorps('await Billing.printInvoice(' + JSON.stringify(id) + ');return true')); },
        factureImprimerAttendre: async (id) => (await enImp(factCorps('try{await Billing.printInvoice(' + JSON.stringify(id) + ');return {ok:true}}catch(e){return {ok:false,motif:"impression",detail:String((e&&e.message)||e)}}'))) || { ok: false, motif: 'impression' },
        etatCompteImprimer: async (id) => (await enImp(factCorps('try{await Billing.printStatement(' + JSON.stringify(id) + ');return {ok:true}}catch(e){return {ok:false,motif:"impression",detail:String((e&&e.message)||e)}}'))) || { ok: false, motif: 'impression' },
        // le HTML d'une facture et sa vue lisent les feuilles de style de la PAGE du site : pas encore sans page
        /* LA FACTURE AFFICHÉE (facture:lire — la fenêtre native de facture) : Billing.renderInvoiceHTML, le gabarit du site, dans
           la page d'impression sur l'instantané (liste blanche) ; ses règles de style extraites de styles.css à la génération
           (impression-ops.js FACTURES.CSS), comme la routine du site les lisait dans la page. */
        factureHtml: async (idF) => {
          const corps = 'var inv=DB.getInvoiceById(' + JSON.stringify(String(idF || '')) + ');if(!inv)return null;var html="";'
            + 'try{html=Billing.renderInvoiceHTML(inv)||""}catch(e){html=""}if(!html)return null;'
            + 'var d=html.indexOf(' + JSON.stringify('<div class="modal-body') + ');if(d>=0)html=html.slice(d);return {html:html}';
          const r = await enImp(factCorps(corps));
          return (r && r.html) ? { html: r.html, css: require('./impression-ops').FACTURES.CSS } : null;
        },
        // la VUE web d'une facture : sans page, factures:ouvrir prend la fenêtre native (son premier choix)
        factureVoir: async () => false,
        /* L'ÉTIQUETTE D'EXPÉDITION (admin.js _openLabelPrint, puis son bordereau) : le PDF rangé au serveur est PRÉCHARGÉ
           ici ; la configuration des transporteurs est passée ; la page d'impression n'a pas de réseau. */
        imprimerEtiquette: async (idCmd, b64) => {
          const a = await A();
          const cmd = natif.memoire.json('elg_orders', []).find((x) => x && x.id === String(idCmd)) || null;
          let etiquette = null;
          if (!b64 && cmd && cmd.labelR2Url) { try { etiquette = { url: cmd.labelR2Url, dataUrl: await a.TursoDB.fetchObjectDataUrl(cmd.labelR2Url) }; } catch (e) { etiquette = null; } }
          // ⚠ SÉCURITÉ : la configuration des transporteurs SANS ses identifiants (apiPassword, clés…) — la page n'en a pas besoin
          let transporteurs = {}; try { transporteurs = require('./impression-page').assainirObjet(a.DB.getCarriersConfig() || {}); } catch (e) {}
          return enImp(docCorps(idCmd, 'return await _openLabelPrint(' + JSON.stringify(String(idCmd || '')) + ',' + JSON.stringify(b64 || null) + ')', await droitsDocs(), { transporteurs, etiquette }), appliquer);
        },
        /* L'ÉTIQUETTE DE RETOUR (admin.js _buildReturnLabelPdf, routine RETOUR_PDF) : dessinée par jsPDF dans la page
           d'impression (jsPDF 2.5.2 embarqué, à l'adresse que le site demande) ; la marque lue dans un instantané sans secret. */
        etiquetteRetourPdf: async (r, o, t, langue) => {
          const IP = require('./impression-page');
          const R = require('./admin-routines').RETOUR_PDF;
          const cles = [...new Set((String(R).match(/['"`](elg_[a-z0-9_]+)['"`]/g) || []).map((x) => x.slice(1, -1)))];
          return enImp(IP.corpsAvecStockage(IP.instantane(natif.memoire, cles), 'return await (' + R + ')('
            + [r, o, t, langue].map((v) => JSON.stringify(v === undefined ? null : v)).join(',') + ')'));
        },
        /* L'APPEL GÉNÉRIQUE d'un module de la page (appelPage) : sans page, ce qui a son équivalent natif y va ; le RESTE répond
           explicitement « pas_encore_natif » — jamais un échec muet (liste : la mémoire du projet, étape 8.3). */
        /* L'ATELIER PROMO QUI PEINT (impression-ops.js PROMO : promoprint.js copié) dans la page d'impression — un vrai canevas,
           Barcode et PrintAgent y vivent. UNE instance gardée dans la page (le site en a une : la rasterisation d'un lot, l'état de
           l'imprimante et le cache d'images durent d'un appel à l'autre) ; avant chaque appel, un INSTANTANÉ (liste blanche, champs
           secrets retirés) et les droits jugés ici. Les images du stockage sont PRÉCHARGÉES par le moteur (la page ne joint aucun
           réseau) ; ses écritures restent les siennes : la calibration passe par Staff.setPref, mise en file comme toute préférence. */
        promoPeindre: async (nom, a) => {
          const IO = require('./impression-ops'), IP = require('./impression-page');
          if (!IO.PROMO.COEURS.includes(nom)) return { ok: false, motif: 'pas_encore_natif', detail: 'PromoPrint.' + nom };
          const snap = IP.instantane(natif.memoire, IO.PROMO.CLES);
          const lis = (k) => { try { const v = JSON.parse(snap[k] || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
          const adresses = new Set();
          const deModele = (d) => { if (!d) return; if (d.bg && d.bg.src) adresses.add(d.bg.src); for (const el of d.elements || []) if (el && el.src) adresses.add(el.src); };
          if (nom === '_promoLogosCoeur') lis('elg_logo_library').slice(0, 120).forEach((l) => l && l.url && adresses.add(l.url));
          else if (nom === '_promoApercuModeleCoeur' && a[1]) deModele(a[1]);
          else if (nom === '_promoDonnees') lis('elg_promo_designs').forEach(deModele);
          else deModele(lis('elg_promo_designs').find((d) => d && d.id === String(a[0] || '')));
          const cache = etat.__promoImg || (etat.__promoImg = new Map());
          const img = {};
          const A2 = await A();
          for (const u of [...adresses].filter((x) => /^https:\/\//i.test(String(x))).slice(0, 150)) {
            if (!cache.has(u)) { try { const d = await A2.TursoDB.fetchObjectDataUrl(u); if (d) cache.set(u, d); } catch (e) {} if (cache.size > 300) cache.delete(cache.keys().next().value); }
            if (cache.has(u)) img[u] = cache.get(u);
          }
          const droits = { promotions: !!(await ctx.droit('promotions')), 'promotions:edit': !!(await ctx.droit('promotions:edit')) };
          const NL = String.fromCharCode(10);
          const corps = 'if(!window.__szPromo){window.__szPromoMem={};window.__szPromoImg={};window.__szPromoDroits={};window.__szPromo=(function(){'
            + 'var localStorage={getItem:function(k){var m=window.__szPromoMem;return Object.prototype.hasOwnProperty.call(m,k)?m[k]:null},'
            + 'setItem:function(k,v){window.__szPromoMem[k]=String(v)},removeItem:function(k){delete window.__szPromoMem[k]}};'
            + 'var TursoDB={fetchObjectDataUrl:function(u){var d=window.__szPromoImg[u];return d?Promise.resolve(d):Promise.reject(new Error("image non préchargée"))},'
            + 'syncPrivateList:function(lk,tk,arr){window.__szPromoMem[lk]=JSON.stringify(arr||[])}};'
            + 'var Staff=Object.assign({},window.Staff,{can:function(p){return !!window.__szPromoDroits[p]}});var open=function(){};' + NL
            + IO.PROMO.TEXTE + NL + 'return {' + IO.PROMO.COEURS.join(',') + '};})()}' + NL
            + 'window.__szPromoMem=' + JSON.stringify(snap) + ';window.__szPromoImg=' + JSON.stringify(img) + ';window.__szPromoDroits=' + JSON.stringify(droits) + ';' + NL
            + 'var _r=await window.__szPromo[' + JSON.stringify(nom) + '].apply(null,' + JSON.stringify(a) + ');'
            /* la planche : sa couche (#pp-sheet) est prise dans la page cachée, puis retirée */
            + (nom === '_promoPlancheCoeur' ? 'var _pg=document.querySelector("#pp-sheet .pp-sheetpage");var _h=_pg?_pg.outerHTML:"";var _l=document.getElementById("pp-sheet");if(_l)_l.remove();return {r:_r,page:_h}' : 'return _r');
          const r = await enImp(corps);
          if (nom !== '_promoPlancheCoeur') return r || { ok: false, motif: 'echec' };
          /* LA PLANCHE AVERY : le site l'ouvrait par-dessus la page pour « Imprimer / Enregistrer en PDF ». Ici la même page
             (8,5 × 11 po, les étiquettes à leur place) devient un VRAI PDF dans le dossier des exports. */
          if (!(r && r.r && r.r.ok && r.page)) return (r && r.r) || { ok: false, motif: 'echec' };
          if (!(natif.impression && natif.impression.pdf && natif.effets && natif.effets.enregistrerExport)) return { ok: false, motif: 'indisponible' };
          const htmlDoc = '<!doctype html><html><head><meta charset="utf-8"><style>@page{size:letter;margin:0}html,body{margin:0;padding:0;background:#fff}'
            + '.pp-sheetpage{width:8.5in;height:11in;position:relative;overflow:hidden;page-break-after:avoid}</style></head><body>' + r.page + '</body></html>';
          let b = null; try { b = await natif.impression.pdf(htmlDoc, { margins: { top: 0, bottom: 0, left: 0, right: 0 } }); } catch (e) { b = null; }
          if (!b || !b.length) return { ok: false, motif: 'planche', detail: 'Le PDF de la planche n’a pas pu être produit.' };
          const d = lis('elg_promo_designs').find((x) => x && x.id === String(a[0] || '')) || {};
          const nomF = 'planche-' + String(d.name || 'promo').normalize('NFD').replace(/[^a-zA-Z0-9 _-]/g, '').trim().replace(/ +/g, '-').slice(0, 60) + '.pdf';
          const e = await natif.effets.enregistrerExport(nomF, 'data:application/pdf;base64,' + Buffer.from(b).toString('base64'));
          if (!(e && e.ok)) return { ok: false, motif: e && e.annule ? 'annule' : 'planche', detail: 'La planche n’a pas été enregistrée.' };
          return Object.assign({}, r.r, { pdf: true, fichier: nomF });
        },
        appelPage: async (objet, nom, args) => {
          const a = Array.isArray(args) ? args : [];
          if (objet === 'PromoPrint' && require('./impression-ops').PROMO.COEURS.includes(String(nom))) return effetsCoeurs.promoPeindre(String(nom), a);
          /* L'IMAGE D'UNE ÉPINGLE (newsletter.js _epingleRenduCoeur, copié) : peinte dans la page d'impression ; la photo du
             stockage préchargée ici, le droit d'écrire l'infolettre jugé ici. */
          if (objet === 'Newsletter' && nom === '_epingleRenduCoeur') {
            const E = require('./impression-ops').EPINGLE;
            const m = (a[0] && typeof a[0] === 'object') ? a[0] : {};
            let photo = null;
            if (/^https:\/\//i.test(String(m.photo || ''))) { try { photo = { url: m.photo, dataUrl: await (await A()).TursoDB.fetchObjectDataUrl(m.photo) }; } catch (e) { photo = null; } }
            const ok = !!(await ctx.droit('newsletter:edit'));
            return (await enImp('var _ep=' + JSON.stringify({ ok, photo }) + ';var Staff={can:function(){return _ep.ok}};'
              + 'var TursoDB={fetchObjectDataUrl:function(u){return (_ep.photo&&_ep.photo.url===u)?Promise.resolve(_ep.photo.dataUrl):Promise.reject(new Error("photo non préchargée"))}};'
              + String.fromCharCode(10) + E.TEXTE + String.fromCharCode(10) + 'return await _epingleRenduCoeur(' + JSON.stringify(m) + ')')) || { ok: false, motif: 'echec' };
          }
          if (objet === 'Admin' && nom === '_printOrderDoc') { await effetsCoeurs.imprimer(a[0], a[1]); return true; }
          // les exports CSV (journaux, segment) — par le lien natif ; la localisation du poste ; l'inactivité des clients
          if (objet === 'Staff' && /^(journalExport(Acces|Prints|Auto)Coeur|secMaLocalisationCoeur)$/.test(String(nom))) return id()[nom](...a);
          if (objet === 'Analytics' && nom === '_analyticsSegExportCoeur') { const A2 = await A(); return A2.Analytics._analyticsSegExportCoeur(...a); }
          if (objet === 'Admin' && nom === 'checkCustomerInactivity') { const A2 = await A(); return A2.Admin.checkCustomerInactivity(...a); }
          // les images insérées d'un HTML (courriels, pages) : compressées par la page d'images, déposées au stockage
          if (objet === 'TursoDB' && (nom === 'uploadInlineImages' || nom === 'deleteInlineImages')) { const A2 = await A(); return A2.TursoDB[nom](...a); }
          if (objet === 'Admin' && nom === '_lockRenewStop') { try { ctx.verrous.arreterRenouvellement && ctx.verrous.arreterRenouvellement(a[0], a[1]); } catch (e) {} return true; }
          return { ok: false, motif: 'pas_encore_natif', detail: String(objet) + '.' + String(nom) };
        },
        /* RELIRE UNE LISTE PRIVÉE (data.js syncAndReconcileList, copié) : comme la page, une fois par écran — ici au plus une
           fois par 30 s et par liste ; rend la copie fraîche (la chaîne de la clé), comme la version page. */
        relireListe: async (cle) => {
          const LS = { support_tickets: 'elg_support_tickets', return_reqs: 'elg_return_requests', giftcards: 'elg_giftcards', survey_responses: 'elg_survey_responses', nl_subs: 'elg_nl_subs', nl_enroll: 'elg_nl_enroll' }[cle];
          if (!LS) return null;
          const t = (etat.__relu || (etat.__relu = {}));
          if (!(t[cle] && Date.now() - t[cle] < 30000)) {
            t[cle] = Date.now();
            try { await (await A()).TursoDB.syncAndReconcileList(LS, cle); } catch (e) {}
          }
          return natif.memoire.get(LS);
        },
        /* LA FILE DE LA CAISSE (ventes hors ligne) : renvoyée toutes les 30 s tant qu'il en reste une non refusée — comme la page */
        fileArmer: () => {
          if (etat.__fileMinut) return false;
          etat.__fileMinut = setInterval(async () => {
            let file = []; try { file = JSON.parse(natif.memoire.get('elg_caisse_file') || '[]'); } catch (e) { file = []; }
            if (!file.some((v) => v && !v.refus)) { clearInterval(etat.__fileMinut); etat.__fileMinut = null; return; }
            try { await (await A()).Admin._posFileEnvoyer(); } catch (e) {}
          }, 30000);
          if (etat.__fileMinut.unref) etat.__fileMinut.unref();
          return true;
        },
        /* OUVRIR UNE FENÊTRE NATIVE (pont.js _ouvrirFenetre) : le même gestionnaire de la coquille que le préchargement
           appelait (fenetre:commande, fenetre:produit…), demandé directement — de vraies fenêtres natives, jamais une page. */
        ouvrirFenetre: async (quoi, idF) => {
          const T = { commande: 'fenetre:commande', expedition: 'fenetre:expedition', produit: 'fenetre:produit', 'produit-import': 'fenetre:produitImport',
            remboursement: 'fenetre:remboursement', 'commande-detail': 'fenetre:commandeDetail', facture: 'fenetre:facture', factures: 'fenetre:factures',
            client: 'fenetre:client', retour: 'fenetre:retour', collection: 'fenetre:collection', fournisseur: 'fenetre:fournisseur', etatcompte: 'fenetre:etatcompte' };
          const canal = T[quoi]; if (!canal) return { ok: false, motif: 'operation_inconnue' };
          const f = natif.effets && natif.effets.appelCoquille; if (!f) return { ok: false, motif: 'indisponible' };
          try { f(canal, String(idF || '')); return { ok: true }; } catch (e) { return { ok: false, motif: 'echec' }; }
        },
        // LA FIN D'UN IMPORT (pont.js _importFinaliser, copié) : photos rattachées, fiche du fournisseur mise à jour
        importFinaliser: async (importId, prodId, avant, avantCouleurs) => (await tenter((a) => a.PontInterne._importFinaliser(importId, prodId, avant, avantCouleurs), null)) || { ok: false, motif: 'echec' },
        /* LES DEUX CHEMINS HÉRITÉS des coquilles anciennes, qu'aucune fenêtre native actuelle n'emprunte : l'étiquette « maison »
           par l'assistant du site (commande:etiquette — les fenêtres font l'étiquette par expedition:etiquette, natif) et la
           planification par l'écran web (ramassages:planifier sans saisie). Sans page : un AVIS qui dit où le faire. */
        etiquetteMaison: async () => { if (natif.effets && natif.effets.avis) natif.effets.avis('L’étiquette se crée dans la fenêtre « Expédier une commande ».', 'warning', 8000); throw new Error('pas_encore_natif'); },
        planificationWeb: () => { if (natif.effets && natif.effets.avis) natif.effets.avis('Le ramassage se planifie dans la fenêtre « Planifier un ramassage ».', 'warning', 8000); },
        // le document bancaire : en mode natif, le domaine banque prend son chemin natif (CSV) — cet effet de page n'est plus appelé
        banqueDocument: () => false,
        /* UN RAPPORT EN PDF dans le dossier des exports (le rapport de conciliation : le site l'ouvrait dans une fenêtre pour
           « Imprimer → PDF ») : le HTML du site, rendu en vrai PDF par la page d'impression (JavaScript coupé). */
        /* preload docPdf (le PDF d'un document, rendu par l'application) : la page d'impression native, JavaScript coupé ;
           rend { ok, base64 } comme doc:pdf — billing.js emailStatement en fait une pièce jointe. */
        // les VŒUX d'ouverture (pont.js tableauOuvrir) : sans page, dans l'état du moteur (site-env les y pose) — lus une fois
        voeuInventaire: async () => { const v = String(etat.__voeuInv || ''); etat.__voeuInv = ''; return v; },
        voeuFal: async () => { const v = String(etat.__voeuFal || ''); etat.__voeuFal = ''; return v; },
        docPdf: async (htmlDoc, opts) => {
          if (!(natif.impression && natif.impression.pdf)) return { ok: false, error: 'indisponible' };
          let b = null; try { b = await natif.impression.pdf(htmlDoc, (opts && opts.margins) ? { margins: opts.margins } : undefined); } catch (e) { b = null; }
          return (b && b.length) ? { ok: true, base64: Buffer.from(b).toString('base64') } : { ok: false, error: 'echec' };
        },
        pdfExport: async (nom, htmlDoc) => {
          if (!(natif.impression && natif.impression.pdf && natif.effets && natif.effets.enregistrerExport)) return { ok: false, error: 'indisponible' };
          let b = null; try { b = await natif.impression.pdf(htmlDoc); } catch (e) { b = null; }
          if (!b || !b.length) return { ok: false, error: 'echec' };
          return (await natif.effets.enregistrerExport(nom, 'data:application/pdf;base64,' + Buffer.from(b).toString('base64'))) || { ok: false, error: 'echec' };
        },
        bcVoeu: (v) => tenter(() => routine('BC_VOEU', [v === undefined ? null : v]), null),
        ipPoste: async () => { if (etat.__ipPoste) return etat.__ipPoste; const r = await tenter(() => routine('IP_POSTE', []), null); if (r && r.ip && r.ip !== '—') etat.__ipPoste = r; return r; },
        courrielBillet: async (tk) => !!(await tenter(() => routine('COURRIEL_BILLET', [tk === undefined ? null : tk]), false)),
        courrielCredit: (credit, to, nom, ref) => { tache(() => routine('COURRIEL_CREDIT', [credit, to, nom, ref].map((v) => (v === undefined ? null : v)))); },
        avisMdpClient: (u) => tenter(() => routine('AVIS_MDP_CLIENT', [u === undefined ? null : u]), null),
        courrielsRetourStock: async (notifs, id) => (await tenter((a) => a.Admin._sendBackInStockEmails(notifs, id, { stay: true }), null)) || { sent: 0, failed: (notifs && notifs.length) || 0 },
      };
    }
    // le profil et le journal du personnel (staff.js setPref / addLog) : sans page, par l'identité native
    const effetsIdentite = natif ? {
      prefEcrire: (key, val) => { try { return id().setPref(key, val); } catch (e) { return false; } },
      journalPersonnel: (type, action, extra) => { try { return id().addLog(type, action, extra || {}); } catch (e) { return null; } },
    } : {};
    /* (2026-12-01) TRADUIRE UN TEXTE : avec une page, son Lang.autoTranslate ; SANS page (mode natif), celui du cœur langue
       (i18n.js copié : dictionnaire, cache, puis le modèle par le serveur — groq_chat). Avant, sans page, rien n'était traduit. */
    const traduireT = async (t) => {
      if (!natif) return traduireTexte(t);
      try { const A = await require('./domaines/langue').__api(ctx); return (await A.Lang.autoTranslate(String(t || ''))) || ''; } catch (e) { return ''; }
    };
    ctx.effets = Object.assign({}, effetsPage, effetsIdentite, effetsCoeurs, (natif && natif.effets) || {}, {
      traduireTexte: (t) => traduireT(t),
      /* (2026-12-01) APRÈS UNE RESTAURATION (backup.js : location.reload, la page relit tout) : sans page, la mémoire de
         l'application est rechargée du serveur (memoire:charger). Avec une page, la page se recharge d'elle-même. */
      memoireRecharger: async () => { if (!natif) return; try { await require('./domaines/memoire')['memoire:charger'](ctx); } catch (e) {} },
      traduire: (id, nom, desc) => { (async () => {
        try {
          const PE = require('./produits-ecriture');
          const [nameEN, descEN] = await Promise.all([traduireT(nom), desc ? traduireT(desc) : Promise.resolve('')]);
          const tr = {};
          if (nameEN && nameEN !== nom) tr.nameEN = nameEN;
          if (descEN && descEN !== desc) tr.descriptionEN = descEN;
          if (Object.keys(tr).length) { PE.produitLocal(ctx, id, tr); await PE.upsertPatch(ctx, 'products', id, tr, null); }
        } catch (e) {}
      })(); },
    });
    return ctx;
  }

  // l'identité native (staff.js copié : session, droits, rôles) — le menu natif s'en sert pour filtrer ses entrées
  return { identite: () => (natif ? id() : null), ouvrir, session, droit, etat, fermerImages: () => { try { if (pageImages && !pageImages.isDestroyed()) pageImages.destroy(); } catch (e) {} } };
}

module.exports = { creer, MagasinPage };
