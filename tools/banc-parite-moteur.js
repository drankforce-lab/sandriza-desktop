#!/usr/bin/env node
'use strict';
/* ══ LE BANC DE PARITÉ DU MOTEUR NATIF (chantier « application autonome », 2026-11-29) ══════════════════════════════
   Sa demande : « vérification granulaire de chaque action et fonctionnalité ». Pour CHAQUE opération migrée
   (src/moteur/), et pour chacun de ses scénarios (tools/parite/<domaine>.js) :
     · l'ANCIEN moteur : le vrai code du site (dépôt ../Sandriza, index.html complet) dans UN Chrome sans tête, son
       `fetch` remplacé par le FAUX SERVEUR du scénario ; on appelle SzPont.executer(op, ...args) ;
     · le NOUVEAU moteur : src/moteur dans Node, devant le MÊME faux serveur ;
     · VERT seulement si les deux rendent le MÊME résultat ET envoient au serveur les MÊMES requêtes (fichier + corps).
   Une opération du moteur SANS scénario fait échouer le banc : aucune opération n'entre sans sa preuve.

   Un scénario : { nom, op, args, session (objet de session ou null), staff (la personne), droits (true | [perms]),
                   serveur: [ { fichier, op?, action?, status?, json } ] } — la première règle qui correspond répond ;
   une requête sans règle répond 500 { error: 'sans_regle' } (et se voit dans les journaux comparés).
   Usage : node tools/banc-parite-moteur.js [domaine…]
   Règle du poste : UN seul Chrome, fermé par son profil. */
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const { spawn, execFileSync } = require('child_process');
const MOTEUR = require('../src/moteur');
const { Magasin } = require('../src/moteur/magasin');
const IP = require('../src/moteur/images-page');
const IC = require('../src/moteur/images-couleur');
const IS = require('../src/moteur/images-studio');
const ICB = require('../src/moteur/images-cabine');
let ORIGINE = '';   // l'origine de la page du site (location.origin), posée une fois le serveur local ouvert
const { COMPRESSER, VERS_JPEG } = IP;
// Octets « au hasard » tirés du générateur figé, dans le même ordre que crypto.getRandomValues de la page.
const remplirAlea = (alea, t) => { const max = Math.pow(2, 8 * t.BYTES_PER_ELEMENT); for (let i = 0; i < t.length; i++) t[i] = Math.floor(alea() * max); return t; };
let evalPage = null;   // posé une fois la page ouverte : le travail d'image du moteur s'y exécute (comme dans sa page locale)
const serveur = require('../src/moteur/serveur');

const SITE = path.resolve(__dirname, '..', '..', 'Sandriza');
const DOS = path.join(__dirname, 'parite');
const CHROMES = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'];
const att = (ms) => new Promise((r) => setTimeout(r, ms));
// HASARD ET HEURE FIGÉS (un scénario peut porter `horloge` et `graine`) : la création d'un produit tire une référence
// au hasard et date la fiche — sans les figer DES DEUX CÔTÉS, deux moteurs justes rendraient deux fiches différentes.
const MULBERRY = 'function(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}';
const mulberry = new Function('return ' + MULBERRY)();

// ── les scénarios ──
const choisis = process.argv.slice(2);
const SCEN = [];
for (const f of fs.readdirSync(DOS).filter((x) => x.endsWith('.js')).sort()) {
  if (choisis.length && !choisis.includes(f.replace(/\.js$/, ''))) continue;
  // PARITE_OPS=photos:supprimer,photos:vider : seulement ces opérations (les témoins n'éprouvent que celle qu'ils faussent).
  const seules = String(process.env.PARITE_OPS || '').split(',').map((x) => x.trim()).filter(Boolean);
  for (const s of require(path.join(DOS, f))) if (!seules.length || seules.includes(s.op)) SCEN.push(Object.assign({ domaine: f.replace(/\.js$/, '') }, s));
}
const couvertes = new Set(SCEN.map((s) => s.op));
/* (2026-12-02, sa capture : « 53 min, ça n'a pas d'allure ») PARITE_PART=i/N — le banc DÉCOUPÉ en N morceaux, lancés EN
   PARALLÈLE sur GitHub (travail « parite », matrice). Les domaines sont répartis par nombre de scénarios (le plus gros
   d'abord, au morceau le moins chargé) ; la couverture (dette, opérations sans scénario) et les tables du magasin ne se
   vérifient qu'au morceau 1 — une fois, sur la liste complète. Sans PARITE_PART : tout, comme avant. */
const PART = /^(\d+)\/(\d+)$/.exec(String(process.env.PARITE_PART || ''));
const PART_I = PART ? Number(PART[1]) : 1, PART_N = PART ? Number(PART[2]) : 1;
if (PART && (PART_I < 1 || PART_I > PART_N)) { console.error('✗ PARITE_PART invalide : ' + process.env.PARITE_PART); process.exit(1); }
if (PART_N > 1) {
  const parDom = {}; SCEN.forEach((s) => { parDom[s.domaine] = (parDom[s.domaine] || 0) + 1; });
  const charge = new Array(PART_N).fill(0), place = {};
  Object.keys(parDom).sort((a, b) => parDom[b] - parDom[a] || (a < b ? -1 : 1)).forEach((d) => {
    let k = 0; for (let j = 1; j < PART_N; j++) if (charge[j] < charge[k]) k = j;
    place[d] = k; charge[k] += parDom[d];
  });
  const garder = SCEN.filter((s) => place[s.domaine] === PART_I - 1);
  SCEN.splice(0, SCEN.length, ...garder);
  console.error('  · morceau ' + PART_I + '/' + PART_N + ' : ' + SCEN.length + ' scénario(s) — ' + [...new Set(SCEN.map((s) => s.domaine))].join(', '));
}
// Les clés du magasin observées après une opération : celles de la base du scénario, plus celles qu'il désigne.
const observes = (s) => [...new Set(Object.keys(s.base || {}).concat(s.observer || []))].sort();
// Ce que la page écrit pour SA synchronisation (pas des données) : le magasin du moteur n'en a pas besoin.
const IGNORE_MIROIR = ['elg_users_seen', 'elg_orders_seen', 'elg_sync_log', 'elg_last_sync', 'elg_bg_sync'];
const sansPreuveTout = (choisis.length || PART_I !== 1) ? [] : MOTEUR.liste().filter((op) => !couvertes.has(op));
/* (2026-12-02, sa décision « B ») LA DETTE FIGÉE (tools/parite-sans-scenario.js) : une opération déjà inscrite n'est
   qu'un AVERTISSEMENT ; une NOUVELLE sans scénario reste une faute ; une inscrite qui a gagné son scénario, ou qui n'existe
   plus au moteur, est une faute tant qu'on ne la retire pas de la liste (le cliquet). */
const DETTE = (choisis.length || PART_I !== 1) ? [] : require('./parite-sans-scenario');
const sansPreuve = sansPreuveTout.filter((op) => !DETTE.includes(op));
const detteTenue = sansPreuveTout.filter((op) => DETTE.includes(op));
const detteARetirer = DETTE.filter((op) => !sansPreuveTout.includes(op));

// ── le faux serveur (une règle : fichier, et op / action du corps) ──
// Les en-têtes X-… d'une requête (les GARDES d'une étiquette : commande, prix affiché, cotation, remplacement) — comparés aussi.
const gardes = (h) => { const o = {}; Object.keys(h || {}).sort().forEach((k) => { if (/^x-/i.test(k)) o[k] = String(h[k]); }); return Object.keys(o).length ? o : null; };
// L'adresse appelée → { fichier, action } (l'action peut venir de l'adresse : fal-proxy.php?action=couts).
const lireAdresse = (u) => { const m = String(u).match(/([a-z0-9_-]+\.php)(\?[^#]*)?/i) || []; let qa = null; try { qa = new URLSearchParams(m[2] || '').get('action'); } catch (e) {} return { fichier: m[1] || '', action: qa || undefined }; };
function repondre(regles, fichier, corps, qa) {
  const act = corps.action != null ? corps.action : qa;
  // `brut` : un corps qui n'est pas du JSON (page d'erreur) ; `si` : des champs du corps exigés (ex. fal-proxy { file: 'etat' }) ; `max` : une règle qui ne répond qu'un nombre de fois (ex. « numéro pris » une fois, puis accepté)
  const r = (regles || []).find((x) => x.fichier === fichier && (x.op == null || x.op === corps.op) && (x.action == null || x.action === act) && (x.si == null || Object.keys(x.si).every((k) => corps[k] === x.si[k])) && (x.max == null || (x.__u || 0) < x.max));
  if (r) r.__u = (r.__u || 0) + 1;
  return r ? { status: r.status || 200, json: r.json, brut: r.brut } : { status: 500, json: { error: 'sans_regle' } };
}

/* L'ÉTAT DU MOTEUR vit aussi longtemps que la PAGE du site : un fichier de scénarios (une page neuve par domaine). Dans
   l'application, il est partagé d'une opération à l'autre — comme les variables de la page (anti-répétition des avis…). */
let _etatDomaine = { d: null, e: {} };
const etatDuDomaine = (s) => { if (_etatDomaine.d !== s.domaine) _etatDomaine = { d: s.domaine, e: {} }; return _etatDomaine.e; };

// ── le NOUVEAU moteur ──
async function cotéNatif(s) {
  const journal = []; let pannes = 0; const effets = [];
  // comme la page du banc entre deux scénarios (sessionStorage.removeItem('elg_staff_pending_token')) : la « session d'onglet »
  // de la connexion native (domaines/connexion.js) perd son jeton en attente, et garde le reste.
  { const o = etatDuDomaine(s).__connexionOnglet; if (o) o.delete('elg_staff_pending_token'); }
  const regles = JSON.parse(JSON.stringify(s.serveur || []));
  const transport = async (url, init) => {
    const ad = lireAdresse(url); let corps = {}; try { corps = JSON.parse(init.body || '{}'); } catch (e) { corps = { brut: String(init.body).length }; }
    const g = gardes(init.headers);
    journal.push(Object.assign({ fichier: ad.fichier, action: ad.action, corps }, g ? { entetes: g } : {}));
    const rep = repondre(regles, ad.fichier, corps, ad.action);
    if (rep.status >= 500) pannes++;
    const texte = rep.brut != null ? rep.brut : JSON.stringify(rep.json);
    return { ok: rep.status >= 200 && rep.status < 300, status: rep.status, json: async () => JSON.parse(texte), text: async () => texte };
  };
  const srv = serveur.creer({ base: 'https://banc/', transport,
    jeton: async () => (s.session && s.session.token) || null,
    acteur: async () => { const p = s.staff; if (!p) return ''; return (((p.firstName || '') + ' ' + (p.lastName || '')).trim()) || p.email || ''; } });
  const ctx = {
    session: async () => s.session || null,
    droit: async (perm) => s.droits === undefined || s.droits === true || (Array.isArray(s.droits) && s.droits.includes(perm)),
    turso: srv.turso, post: srv.post, get: srv.get, brut: srv.brut, siteRafraichir: async () => {},
    origine: () => ORIGINE,
    // les fichiers du site que le scénario fournit (s.fichiers : chemin → donnée) ; les autres sont absents (le banc les bloque)
    fichierSite: async (c) => { const f = (s.fichiers || {})[c]; if (f == null) throw new Error('absent'); return f; },
    magasin: new Magasin(), etat: etatDuDomaine(s),
    maintenant: () => (s.horloge != null ? s.horloge : Date.now()),
    aleatoire: s.graine != null ? mulberry(s.graine) : Math.random,
    jeton: async () => (s.session && s.session.token) || null,
    personnel: () => !!s.staff,
    staff: () => s.staff || null,
    acteurNom: () => { const p = s.staff; return p ? ((((p.firstName || '') + ' ' + (p.lastName || '')).trim()) || p.email || '') : ''; },
    images: { compresser: async (d) => evalPage('(' + COMPRESSER + ')(' + JSON.stringify(d) + ')'), versJpeg: async (d) => evalPage('(' + VERS_JPEG + ')(' + JSON.stringify(d) + ')'),
      retirerFond: async (d) => evalPage('(' + IP.RETIRER_FOND + ')(' + JSON.stringify(d) + ')'),
      partTransparente: async (d) => evalPage('(' + IP.PART_TRANSPARENTE + ')(' + JSON.stringify(d) + ')'),
      zoneTissu: async (d) => evalPage('(' + IP.ZONE_TISSU + ')(' + JSON.stringify(d) + ')'),
      gpRecadrer: async (d, z, j, pro) => evalPage('(' + IP.GP_RECADRER + ')(' + [d, z, j, !!pro].map((v) => JSON.stringify(v === undefined ? null : v)).join(',') + ')'),
      gpFinir: async (j, im, pro) => evalPage('(' + IP.GP_FINIR + ')(' + [j, im || null, !!pro].map((v) => JSON.stringify(v)).join(',') + ')'),
      teinter: async (d, hex) => evalPage('(' + IP.TEINTER + ')(' + JSON.stringify(d) + ',' + JSON.stringify(hex) + ')'),
      normaliser: async (d) => evalPage('(' + IP.NORMALISER + ')(' + JSON.stringify(d) + ')'),
      vignette: async (d, c) => evalPage('(' + IP.VIGNETTE + ')(' + JSON.stringify(d) + ',' + JSON.stringify(c) + ')'),
      pivoter: async (d, g) => evalPage('(' + IP.PIVOTER + ')(' + JSON.stringify(d) + ',' + JSON.stringify(g === undefined ? null : g) + ')'),
      assortirCouleur: async (a, b) => evalPage('(' + IC.ASSORTIR_COULEUR + ')(' + JSON.stringify(a) + ',' + JSON.stringify(b) + ')'),
      filigraner: async (d, l, o) => evalPage('(' + IC.FILIGRANER + ')(' + JSON.stringify(d) + ',' + JSON.stringify(l) + ',' + JSON.stringify(o || {}) + ')'),
      dejaTransparence: async (d) => evalPage('(' + IC.DEJA_TRANSPARENCE + ')(' + JSON.stringify(d) + ')'),
      vignettePng: async (d, c) => evalPage('(' + IC.VIGNETTE_PNG + ')(' + JSON.stringify(d) + ',' + JSON.stringify(c) + ')'),
      empreinteVisuelle: async (d) => evalPage('(' + IC.EMPREINTE_VISUELLE + ')(' + JSON.stringify(d) + ')'),
      coulMesure: async (d, g) => evalPage('(' + IS.COUL_MESURE + ')(' + JSON.stringify(d) + ',' + JSON.stringify(g === undefined ? null : g) + ')'),
      harmoniser: async (d, r) => evalPage('(' + IS.HARMONISER + ')(' + JSON.stringify(d) + ',' + JSON.stringify(r) + ')'),
      couleurFidele: async (a, b) => evalPage('(' + IS.COULEUR_FIDELE + ')(' + JSON.stringify(a) + ',' + JSON.stringify(b) + ')'),
      cadrer: async (d) => evalPage('(' + IS.CADRER + ')(' + JSON.stringify(d) + ')'),
      colWebp: async (d) => evalPage('(' + IS.COL_WEBP + ')(' + JSON.stringify(d) + ')'),
      tnbPreparer: async (d, c) => evalPage('(' + IS.TNB_PREPARER + ')(' + JSON.stringify(d) + ',' + JSON.stringify(c) + ')'),
      photoPoste: async (d) => evalPage('(' + IS.PHOTO_POSTE + ')(' + JSON.stringify(d) + ')'),
      finirFantome: async (d, f, dj, re) => evalPage('(' + IS.FINIR_FANTOME + ')(' + JSON.stringify(d) + ',' + JSON.stringify(f) + ',' + !!dj + ',' + JSON.stringify(re || '') + ')'),
      vignetteFile: async (d) => evalPage('(' + IS.VIGNETTE_FILE + ')(' + JSON.stringify(d) + ')'),
      vignetteAtelier: async (d) => evalPage('(' + IS.VIGNETTE_ATL + ')(' + JSON.stringify(d) + ')'),
      executer: async (src, ...args) => evalPage('(' + src + ')(' + args.map((v) => JSON.stringify(v === undefined ? null : v)).join(',') + ')'),
      colDerive: async (d, m) => evalPage('(' + IS.COL_DERIVE + ')(' + JSON.stringify(d) + ',' + JSON.stringify(!!m) + ')'),
      cabApercu: async (b, e) => evalPage('(' + ICB.CAB_APERCU + ')(' + JSON.stringify(b) + ',' + JSON.stringify(e) + ')'),
      cabCalque: async (k, e, r, si) => evalPage('(' + ICB.CAB_CALQUE + ')(' + [k, e, r, si].map((v) => JSON.stringify(v === undefined ? null : v)).join(',') + ')'),
      cabCalibrer: async (k, ph) => evalPage('(' + ICB.CAB_CALIBRER + ')(' + JSON.stringify(k) + ',' + JSON.stringify(ph) + ')'),
      cabOublier: async (l) => evalPage('(' + ICB.CAB_OUBLIER + ')(' + JSON.stringify(l) + ')'),
      poserFond: async (d, bg) => evalPage('(' + IP.POSER_FOND + ')(' + JSON.stringify(d) + ',' + JSON.stringify(bg) + ')') },
    avis: (message, genre, duree) => { effets.push(['avis', message, genre, duree]); },
    effets: {
      social: (type, c) => { effets.push(['social', type, c.product && c.product.id, c.imageUrl]); },
      traduire: (id, nom, desc) => { effets.push(['traduire', nom]); if (desc) effets.push(['traduire', desc]); },
      // Lang.autoTranslate de la page, simulé à l'identique au banc (window.__effets ['traduire', t], rend le texte)
      traduireTexte: async (t) => { effets.push(['traduire', t]); return t; },
      attacherOrigines: (id, liste) => { effets.push(['origines', id, liste]); },
      // data.js productsEnsureFull : une fois par vie de la page (ici : par fichier de scénarios, comme etat).
      enregistrerExport: async (nom, d) => { effets.push(['export', nom, String(d).slice(0, 60)]); return s.exportRefus ? { ok: false, error: 'code_requis' } : { ok: true, path: 'C:/Exports/' + nom }; },
      // les lecteurs USB du scénario (s.usb : { lecteurs, fichiers: { chemin: donnée }, vignettes: { chemin: … } })
      usbLecteurs: async () => { const U = s.usb || {}; if (U.panne) throw new Error('usb'); return U.lecteurs || []; },
      usbVignette: async (c) => ((s.usb || {}).vignettes || {})[c] || null,
      usbLire: async (c) => ((s.usb || {}).fichiers || {})[c] || '',
      produitsComplets: async () => { if (ctx.etat.__produitsTentes) return; ctx.etat.__produitsTentes = true;
        try { ctx.magasin.appliquerProduitsComplets(await srv.turso('products_fetch_full', {})); } catch (e) {} },
      photosLiees: (p) => (p && p.id === 'z1') ? [{ id: 'ph1', empreinte: 'e1' }, { id: 'ph2', empreinte: 'e2' }] : [],
      retirerPhotoApresProduit: async (id) => { effets.push(['photoRetiree', id]); return id === 'ph1'; },
      importFinaliser: async () => ({ ok: false, motif: 'banc' }),
      imprimer: async (html, o) => { effets.push(['imprimer', html, o]); },
      prefEcrire: (key, val) => { effets.push(['pref', key, val]); },
      // les portes d'impression copiées (domaines/impression.js) : exécutées dans la page du banc, où vit PrintAgent
      impressionCorps: async (corps) => evalPage('(async function(){' + corps + '})()'),
      agentPrevol: async (k) => { const A = s.agent || {}; if (A.absent) return { absent: true }; effets.push(['prevol', k]); return A.pf || { ok: true, printer: 'Zebra' }; },
      agentImprimer: async (L, o) => { const A = s.agent || {}; effets.push(['etiquettes', L, o.printer]); if (A.erreur) return { erreur: A.erreur };
        return { n: A.n, avertissements: A.avertir ? [A.avertir] : [] }; },
      journalPersonnel: (type, action) => { effets.push(['journal', type, action]); },
      voeuInventaire: async () => String(s.voeu || ''),
      voeuFal: async () => String(s.voeuFal || ''),
      posDiffuser: async (etat) => { effets.push(['pos', etat]); },
      posOuvrir: async () => { effets.push(['posOuvrir']); return 'ok'; },
      evenementCommande: () => {},
      courrielExpedition: () => {},
      rafraichirSections: () => {},
      planificationWeb: () => {},
      courrielCredit: () => {},
      courrielRetour: async (id, statut, note, credit) => { effets.push(['courrielRetour', id, statut, note || '', credit ? credit.creditNumber : null]); return { envoye: true }; },
      relireListe: async () => null,
      // le courriel « expiré » du balayage : côté site, une fonction INTERNE que le banc ne double pas — neutre des deux côtés
      courrielRetourExpire: () => {},
      // les documents de la banque (PDF, CSV téléchargé, archive) : côté site, des fonctions INTERNES de bankrec.js — neutre des deux côtés
      banqueDocument: () => {},
      // l'imprimé du livre : la MÊME routine de la page que le site (Admin._livreDocumentCoeur)
      pageLieu: async () => evalPage('({origin:location.origin,hostname:location.hostname,href:location.href,ua:navigator.userAgent,cle:!!(window.PublicKeyCredential&&navigator.credentials&&navigator.credentials.create),poste:String((window.sandrizaDesktop&&window.sandrizaDesktop.poste)||""),enLigne:navigator.onLine!==false})'),
      fileArmer: () => {},
      factureCourriel: async (id) => { effets.push(['factureCourriel', id]); return true; },
      factureImprimer: (id) => { effets.push(['factureImprimer', id]); },
      factureHtml: async (id) => evalPage('(' + require('../src/moteur/routines-page').FACTURE_HTML + ')(' + JSON.stringify(String(id || '')) + ')'),
      factureImprimerAttendre: async (id) => { effets.push(['factureImprimer', id]); return { ok: true }; },
      factureVoir: async () => false,
      etatCompteImprimer: async () => ({ ok: true }),
      // l'avis « mot de passe modifié » : la MÊME routine (copiée d'admin.js), dans la même page que le site
      bcVoeu: async (v) => evalPage('(' + require('../src/moteur/admin-routines').BC_VOEU + ')(' + JSON.stringify(v === undefined ? null : v) + ')'),
      fetchExterne: async (url, init) => evalPage('(async function(){try{var r=await fetch(' + JSON.stringify(String(url || '')) + ',' + JSON.stringify(init && typeof init === 'object' ? { method: init.method, headers: init.headers, body: typeof init.body === 'string' ? init.body : undefined } : {}) + ');return {ok:r.ok,status:r.status,texte:await r.text()}}catch(e){return {ok:false,status:0,texte:""}}})()'),
      ipPoste: async () => evalPage('(async function(){if(window.__szIpPoste)return window.__szIpPoste;var r=await (' + require('../src/moteur/admin-routines').IP_POSTE + ')();if(r&&r.ip&&r.ip!=="—")window.__szIpPoste=r;return r})()'),
      courrielBillet: async (tk) => !!(await evalPage('(' + require('../src/moteur/admin-routines').COURRIEL_BILLET + ')(' + JSON.stringify(tk === undefined ? null : tk) + ')')),
      avisMdpClient: async (u) => evalPage('(' + require('../src/moteur/admin-routines').AVIS_MDP_CLIENT + ')(' + JSON.stringify(u === undefined ? null : u) + ')'),
      // le bandeau d'annonces se dessine dans la page : neutre des deux côtés
      bandeauRafraichir: () => {},
      offreRafraichir: () => {},
      // la MÊME routine que l'application : le cœur du module, dans la même page que le site
      appelPage: async (objet, nom, args, module) => evalPage('(async function(){' + 'var M=window[' + JSON.stringify(objet) + ']||(typeof ' + objet + '!=="undefined"?' + objet + ':null);if((!M||!M[' + JSON.stringify(nom) + '])&&' + JSON.stringify(module || '') + '&&typeof Admin!=="undefined"&&Admin._modRecuperer){try{await Admin._modRecuperer(' + JSON.stringify(module || '') + ')}catch(e){}M=window[' + JSON.stringify(objet) + ']||(typeof ' + objet + '!=="undefined"?' + objet + ':null)}if(!M||!M[' + JSON.stringify(nom) + '])return {ok:false,motif:"indisponible"};return await M[' + JSON.stringify(nom) + '].apply(M,' + JSON.stringify(args || []) + ')' + '})()'),
      tauxChange: async () => evalPage('(function(){try{return (typeof Currency!=="undefined"&&Currency.getRate)?Currency.getRate():null}catch(e){return null}})()'),
      livreDocument: async (type, annee) => evalPage('(function(){if(typeof Admin==="undefined"||!Admin._livreDocumentCoeur)return null;return Admin._livreDocumentCoeur(' + JSON.stringify(String(type || '')) + ',' + JSON.stringify(annee === undefined ? null : annee) + ')})()'),
      // l'étiquette de retour « maison » : la MÊME routine (copiée d'admin.js), dans la même page que le site
      etiquetteRetourPdf: async (r, o, t, langue) => evalPage('(' + require('../src/moteur/admin-routines').RETOUR_PDF + ')(' + [r, o, t, langue].map((v) => JSON.stringify(v === undefined ? null : v)).join(',') + ')'),
      // l'impression d'expédition : les MÊMES effets et verdicts que les doublures de la page (ci-dessous)
      pdfEnImages: async (b64, ppp) => { effets.push(['pdfImages', String(b64).length, ppp]); const P = s.pages || [{ widthIn: 4, heightIn: 6 }]; return P.map((p) => ({ b64: 'QQ==', widthIn: p.widthIn, heightIn: p.heightIn, est4x6: p.widthIn === 4 && p.heightIn === 6 })); },
      imprimerEtiquette: async (id, b64) => { effets.push(['impEtiquette', id, !!b64]); return s.impression || { ok: true, etat: 'ok', imprimante: 'Zebra' }; },
      imprimerDoc: async (genre, id) => { effets.push(['doc', genre, id]); return s.docRefus ? { ok: false, motif: s.docRefus } : { ok: true }; },
      etiquetteMaison: async (id, t) => { effets.push(['etqMaison', id, t]); },
      // les cadenas : le même faux serveur que la page (lock_list)
      lockList: async (sc) => { const r = await srv.turso('lock_list', { scopes: sc, rev: -1 }); return (r && r.locks) || []; },
      ouvrirExplorateur: async () => { effets.push(['explorateur']); return s.dockRefus ? 'echec' : 'ok'; },
      agentEtiquettes: async (L) => { const A = s.agent || {}; if (A.absent) return { absent: true }; effets.push(['prevol', 'barcode']);
        const pf = A.pf || { ok: true, printer: 'Zebra' }; if (!pf.ok) return { pf };
        effets.push(['etiquettes', L, pf.printer]); if (A.erreur) return { pf, erreur: A.erreur };
        return { pf, n: A.n, avertissements: A.avertir ? [A.avertir] : [] }; },
      ouvrirFenetre: async (quoi, id) => { effets.push(['fenetre', quoi, String(id || '')]); return { ok: true }; },
      // la coquille 3D du scénario (s.modele3d : étape → réponse) ; absente sans s.modele3d
      modele3dPresent: async () => !!s.modele3d,
      modele3d: async (et, jeton, a, b) => { effets.push(['3d', et]); return (s.modele3d || {})[et] || null; },
      dockOuvrir: async (vue, mode) => { effets.push(['dock', vue, mode === undefined ? null : mode]); return s.dockRefus ? 'echec' : 'ok'; },
      // (2026-12-01) s.version : la version de l'application (preload version) — absente, comme avant
      versionApp: s.version ? () => s.version : undefined,
      courrielsRetourStock: async (n, id) => { effets.push(['retourStock', id, n]); return { sent: n.length, failed: 0 }; },
      grosPlanRanger: async (d) => { effets.push(['grosPlanRanger', d.produit, d.produitNom, d.image]); return { ok: true, url: 'https://photos.sandriza.com/phototheque/2026/gros-plan.jpg', code: 'PH-000777' }; },
    },
    verrous: require('../src/moteur/verrous').creer(),
  };
  ctx.aleaOctets = (t) => (s.graine != null ? remplirAlea(ctx.aleatoire, t) : require('crypto').webcrypto.getRandomValues(t));
  let capture = null;
  if (s.capture) ctx.sauvegarderFiche = async (id, fiche, opts) => { capture = JSON.parse(JSON.stringify({ id, fiche, opts })); throw new Error('capture'); };
  Object.entries(s.base || {}).forEach(([k, v]) => ctx.magasin.set(k, typeof v === 'string' ? v : JSON.stringify(v)));
  // La session du personnel : en production le magasin est TOUTE la mémoire de la page, elle comprise (staff.js la lit
  // lui-même : can, getCurrentStaff, getPref). Non observée (pas dans la base) : elle ne change rien aux autres domaines.
  if (s.session && !(s.base && 'elg_staff_session' in s.base)) ctx.magasin.set('elg_staff_session', JSON.stringify(s.session));
  ctx.magasin.configPriveeChargee = s.configPrivee === true;
  if (s.charge) {
    const mg = new Magasin(); let erreur = null;
    try { await mg.charger(ctx); } catch (e) { erreur = String(e && e.message || e); }
    const contenu = {}; mg.cles().forEach((k) => { contenu[k] = mg.get(k); });
    return { resultat: erreur ? { erreur } : contenu, journal };
  }
  const resultat = await MOTEUR.executer(s.op, s.args || [], ctx);
  // Une panne rendue déclenche un NOUVEL ESSAI 0,9 s plus tard (data.js _reliableCall0) : on l'attend, des deux côtés.
  if (pannes) await att(1300);
  if (s.effets) await att(150);   // les écritures « sans attendre » (historique, réserve) partent avant de clore
  if (s.attente) await att(s.attente);   // un scénario dont l'opération écrit en arrière-plan (et réessaie) après avoir rendu
  const apres = {}; observes(s).forEach((k) => { apres[k] = ctx.magasin.get(k); });
  return s.capture ? { resultat, journal, apres, capture } : (s.effets ? { resultat, journal, apres, effets } : { resultat, journal, apres });
}

// ── l'ANCIEN moteur : un Chrome, le site servi en local, fetch remplacé ──
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' };
function serveurSite() {
  return http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    const f = path.join(SITE, u === '/' ? 'index.html' : u);
    if (!f.startsWith(SITE)) { r.writeHead(403); return r.end(); }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
  });
}
// Le faux fetch de la page : les règles du scénario courant (window.__PARITE), et le journal des requêtes.
const STUB = `(function(){
  const DateVraie = Date, aleaVrai = Math.random;
  window.__HORLOGE = null; window.__ALEA = null;
  const FausseDate = function (...a) { if (!(this instanceof FausseDate)) return new DateVraie(window.__HORLOGE != null ? window.__HORLOGE : DateVraie.now()).toString(); return a.length ? new DateVraie(...a) : new DateVraie(window.__HORLOGE != null ? window.__HORLOGE : DateVraie.now()); };
  FausseDate.prototype = DateVraie.prototype; FausseDate.now = () => (window.__HORLOGE != null ? window.__HORLOGE : DateVraie.now()); FausseDate.UTC = DateVraie.UTC; FausseDate.parse = DateVraie.parse;
  window.Date = FausseDate;
  Math.random = function () { return window.__ALEA ? window.__ALEA() : aleaVrai(); };
  const grvVrai = crypto.getRandomValues.bind(crypto);
  crypto.getRandomValues = function (t) { if (!window.__ALEA) return grvVrai(t); const max = Math.pow(2, 8 * t.BYTES_PER_ELEMENT); for (let i = 0; i < t.length; i++) t[i] = Math.floor(window.__ALEA() * max); return t; };
  window.__MULBERRY = (${MULBERRY});
  const vrai = window.fetch.bind(window);
  window.fetch = async function (u, o) {
    const s = String((u && u.url) || u);
    const PF = window.__PARITE;
    if (PF && PF.fichiers && PF.fichiers[s] != null) { const d = String(PF.fichiers[s]), mm = d.match(/^data:([^;]+);base64,(.*)$/); const bin = atob(mm[2]), oct = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) oct[i] = bin.charCodeAt(i); return new Response(oct, { status: 200, headers: { 'Content-Type': mm[1] } }); }
    // L'adresse IP du poste (staff.js, journal d'audit) : un service EXTERNE, à débit limité — au banc, une adresse
    // de documentation fixe (203.0.113.7), des deux côtés, sans aucun appel réseau réel.
    if (/ipapi\\.co|ipify\\.org/i.test(s)) return new Response(JSON.stringify({ ip: '203.0.113.7', country_name: 'Canada', country_code: 'CA', city: 'Montréal' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    // Le taux de change de la Banque du Canada (Valet) : un taux FIXE au banc (1,3950 $ CA), aucun appel réseau réel.
    if (/bankofcanada\\.ca/i.test(s)) { const dv = (s.match(/FX([A-Z]{3})CAD/) || [])[1] || 'USD'; return new Response(JSON.stringify({ observations: [{ d: '2026-11-19', ['FX' + dv + 'CAD']: { v: '1.3950' } }] }), { status: 200, headers: { 'Content-Type': 'application/json' } }); }
    // TOUTE AUTRE adresse externe (les soldes des fournisseurs d'IA, un réseau social…) : refusée au banc, des deux côtés —
    // aucun appel réel ne quitte jamais le poste pendant un banc.
    if (/^https?:\\/\\//i.test(s) && !s.startsWith(location.origin)) return new Response(JSON.stringify({ error: 'externe_bloque_banc' }), { status: 503, headers: { 'Content-Type': 'application/json' } });
    const m = s.match(/([a-z0-9_-]+\\.php)(\\?[^#]*)?/i);
    if (!m) return vrai(u, o);
    const P = window.__PARITE;
    if (!P) return new Response('{}', { status: 503 });
    let corps = {}; try { corps = JSON.parse((o && o.body) || '{}'); } catch (e) { corps = { brut: String(o.body).length }; }
    let qa = null; try { qa = new URLSearchParams(m[2] || '').get('action'); } catch (e) {}
    const _g = {}; Object.keys((o && o.headers) || {}).sort().forEach((k) => { if (/^x-/i.test(k)) _g[k] = String(o.headers[k]); });
    P.journal.push(Object.assign({ fichier: m[1], action: qa || undefined, corps }, Object.keys(_g).length ? { entetes: _g } : {}));
    const act = corps.action != null ? corps.action : qa;
    const r = (P.serveur || []).find((x) => x.fichier === m[1] && (x.op == null || x.op === corps.op) && (x.action == null || x.action === act) && (x.si == null || Object.keys(x.si).every((k) => corps[k] === x.si[k])) && (x.max == null || (x.__u || 0) < x.max));
    if (r) r.__u = (r.__u || 0) + 1;
    const rep = r ? { status: r.status || 200, json: r.json, brut: r.brut } : { status: 500, json: { error: 'sans_regle' } };
    if (rep.status >= 500) P.pannes = (P.pannes || 0) + 1;
    return new Response(rep.brut != null ? rep.brut : JSON.stringify(rep.json), { status: rep.status, headers: { 'Content-Type': 'application/json' } });
  };
})();`;

async function main() {
  if (sansPreuve.length) { console.error('✗ opération(s) du moteur SANS scénario de parité (NOUVELLES — hors de la dette figée) : ' + sansPreuve.join(', ')); }
  if (detteARetirer.length) { console.error('✗ à RETIRER de tools/parite-sans-scenario.js (scénario écrit, ou opération disparue) : ' + detteARetirer.join(', ')); }
  if (detteTenue.length) { console.error('⚠ dette de parité : ' + detteTenue.length + ' opération(s) encore sans scénario (tools/parite-sans-scenario.js)'); }
  if (!SCEN.length) { console.error('✗ aucun scénario'); process.exit(1); }
  /* (2026-11-30) CHAQUE ROUTINE D'IMAGE DOIT SE COMPILER : une chaîne abîmée (un « \/ » devenu « / » dans un gabarit) ne
     lève rien côté moteur — la page rend undefined et le repli « image telle quelle » passe inaperçu. */
  for (const [nomMod, mod] of [['images-page', IP], ['images-couleur', IC], ['images-studio', IS], ['images-cabine', ICB], ['images-expedition', require('../src/moteur/images-expedition')], ['atelier-moteur', require('../src/moteur/atelier-moteur').ROUTINES]]) {
    for (const [k, src] of Object.entries(mod)) {
      if (typeof src !== 'string') continue;
      try { new Function('return (' + src + ')'); } catch (e) { console.error('✗ routine ' + nomMod + '.' + k + ' ne se compile pas : ' + e.message); process.exit(1); }
    }
  }
  const chrome = CHROMES.find((c) => fs.existsSync(c));
  if (!chrome) { console.error('✗ Chrome introuvable'); process.exit(1); }
  const srv = serveurSite(); await new Promise((r) => srv.listen(0, r));
  ORIGINE = 'http://127.0.0.1:' + srv.address().port;
  /* ⚠⚠ JAMAIS UN CHROME ORPHELIN (2026-11-30, sa demande — la 7ᵉ fois qu'il trouvait des Chrome de banc restés ouverts).
     Le banc fermait son Chrome en FINISSANT ; tué (tâche arrêtée, coupure faute de mémoire, Ctrl+C) — ou son PARENT tué
     (la file des témoins) —, il ne nettoyait rien, et le banc lui-même survivait en orphelin avec son Chrome.
       1. au démarrage : les Chrome « sz-parite » dont le banc n'existe plus sont fermés ;
       2. un CHIEN DE GARDE détaché surveille ce banc ET son parent : dès que l'un des deux disparaît, il ferme le Chrome
          de ce profil et le banc lui-même. Il ne dépend d'aucun gestionnaire de sortie (un processus tué n'en exécute pas). */
  if (process.platform === 'win32') {
    try {
      execFileSync('powershell', ['-NoProfile', '-Command',
        "$vivants = @(Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | ? { $_.CommandLine -match 'banc-parite-moteur' } | % { $_.ProcessId }); "
        + "Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" | ? { $_.CommandLine -match 'sz-parite-' -and $_.CommandLine -match '--headless' } | % { "
        + "$p = Get-CimInstance Win32_Process -Filter (\"ProcessId=\" + $_.ParentProcessId); if (-not $p -or ($vivants -notcontains $_.ParentProcessId)) { & taskkill /PID $_.ProcessId /T /F | Out-Null } }"],
        { stdio: 'ignore', timeout: 20000 });
    } catch (e) {}
  }
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'sz-parite-')), port = 9300 + Math.floor(Math.random() * 400);
  // Le chien de garde (tools/garde-chrome.js) : il relève la chaîne des ancêtres du banc et ferme Chrome si l'un d'eux tombe.
  try { spawn(process.execPath, [path.join(__dirname, 'garde-chrome.js'), path.basename(profil), String(process.pid)], { detached: true, stdio: 'ignore', windowsHide: true }).unref(); } catch (e) {}
  // (2026-11-30) SANS RALENTISSEMENT DES MINUTERIES : un onglet en arrière-plan voit ses setTimeout regroupés (jusqu'à un par
  // minute après quelques minutes) — les attentes de 9 s des scénarios vidéo s'étiraient au-delà de 2 minutes.
  spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--lang=fr-CA', '--accept-lang=fr-CA,fr', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows', '--disable-features=IntensiveWakeUpThrottling', '--remote-debugging-port=' + port, '--user-data-dir=' + profil, 'about:blank'], { stdio: 'ignore' });
  const fermer = () => { try { if (process.platform === 'win32') execFileSync('powershell', ['-NoProfile', '-Command', "Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" | ? { $_.CommandLine -like '*" + path.basename(profil) + "*' } | % { Stop-Process -Id $_.ProcessId -Force -EA SilentlyContinue }"], { stdio: 'ignore' }); } catch (e) {} };
  let fautes = sansPreuve.length + detteARetirer.length, justes = 0;
  // Les tables de correspondance du magasin doivent rester celles du site (data.js peut changer sans nous).
  if (PART_I === 1) try { require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'moteur-cles.js'), '--verifier'], { stdio: 'inherit' }); }
  catch (e) { fautes++; }
  try {
    let c; for (let i = 0; i < 60; i++) { try { c = await (await fetch('http://127.0.0.1:' + port + '/json')).json(); break; } catch (e) { await att(200); } }
    if (!c) throw new Error('Chrome ne répond pas sur le port ' + port + ' (12 s)');
    const pg = c.find((x) => x.type === 'page'); if (!pg) throw new Error('Chrome sans page (port ' + port + ')');
    const ws = new WebSocket(pg.webSocketDebuggerUrl);
    // (2026-11-30) un délai ici aussi : la connexion qui ne s'ouvre pas faisait geler le banc sans un mot
    await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('connexion à Chrome non ouverte (20 s, port ' + port + ')')), 20000);
      ws.addEventListener('open', () => { clearTimeout(t); ok(); }); ws.addEventListener('error', () => { clearTimeout(t); ko(new Error('connexion à Chrome refusée (port ' + port + ')')); }); });
    console.error('  · Chrome prêt (port ' + port + ')');
    let n = 0; const A = {};
    ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && A[d.id]) { A[d.id](d); delete A[d.id]; } });
    /* (2026-11-30) UN DÉLAI À CHAQUE APPEL : un appel sans réponse de Chrome attendait INDÉFINIMENT — trois bancs complets
       ont gelé sans un mot. Au-delà de 120 s, l'appel rend une erreur nommée et le scénario échoue (« délai »). */
    const cdp = (method, params = {}) => new Promise((r) => { const i = ++n;
      const t = setTimeout(() => { if (A[i]) { delete A[i]; console.error('  ⚠ délai dépassé (120 s) : ' + method); r({ error: { message: 'délai dépassé (120 s) : ' + method } }); } }, 120000);
      A[i] = (d) => { clearTimeout(t); r(d); }; ws.send(JSON.stringify({ id: i, method, params })); });
    /* (2026-12-02, le banc sur GitHub) LA PAGE EN FRANÇAIS CANADIEN, quel que soit le poste : le Chrome de GitHub est en
       anglais — la page traduisait (« Add a photo », « $25.00 ») et 13 scénarios tombaient pour une langue, pas un défaut. */
    await cdp('Emulation.setLocaleOverride', { locale: 'fr-CA' });
    await cdp('Network.setExtraHTTPHeaders', { headers: { 'Accept-Language': 'fr-CA,fr;q=0.9' } }).catch(() => {});
    await cdp('Page.enable');
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "try{Object.defineProperty(navigator,'language',{get:function(){return 'fr-CA';}});Object.defineProperty(navigator,'languages',{get:function(){return ['fr-CA','fr'];}});}catch(e){}" });
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: STUB });
    // Le banc n'a besoin que des SCRIPTS : images, vidéos, polices et feuilles externes bloquées (chaque page neuve en est allégée).
    await cdp('Network.enable');
    const BLOQUES = ['*.webp', '*.jpg', '*.jpeg', '*.png', '*.gif', '*.svg', '*.mp4', '*.webm', '*.woff', '*.woff2', '*.ttf', '*fonts.googleapis.com*', '*fonts.gstatic.com*', '*.ico', '*images.unsplash.com*'];
    await cdp('Network.setBlockedURLs', { urls: BLOQUES });
    let _bloquesLeves = false;
    const ouvrir = async () => {
      await cdp('Page.navigate', { url: 'http://127.0.0.1:' + srv.address().port + '/index.html' });
      for (let i = 0; i < 300; i++) { await att(60); const r = await cdp('Runtime.evaluate', { expression: '!!(window.SzPont&&window.Staff&&window.TursoDB&&window.DB)', returnByValue: true }); if (r.result && r.result.result && r.result.result.value) break; }
      /* LE REPOS après l'ouverture : la page lance ses tâches de démarrage. L'une est une MIGRATION UNIQUE (pont.js, fin :
         numéro CA par défaut, dates de mise en vente) qui attend une session ET des produits — elle tombait sur le premier
         scénario qui les avait. On la déclenche ici, avec une session et un produit fictifs, puis tout est effacé. */
      /* (2026-12-01) L'ÉCHAUFFEMENT À UNE HEURE FIGÉE TRÈS ANCIENNE. Sa migration tente une écriture que le faux serveur refuse :
         la page note alors son avis « Sauvegarde dans le nuage échouée » (anti-répétition de 15 s, variable privée de data.js).
         Noté à l'heure RÉELLE, il tombait APRÈS les heures figées des scénarios (HE, HX… du 2026-11-30) : l'écart négatif
         restait « < 15 s » pour toujours, la page se taisait et le moteur (neuf à chaque scénario) parlait — trois faux écarts
         apparus le jour où la date réelle a dépassé celles du banc. À l'heure 0, l'avis noté ne fait taire aucun scénario. */
      await cdp('Runtime.evaluate', { expression: 'window.__HORLOGE = 0;' });
      await cdp('Runtime.evaluate', { expression: "try{localStorage.setItem('elg_staff_session',JSON.stringify({token:'echauffement',expiresAt:9999999999999}));localStorage.setItem('elg_products',JSON.stringify([{id:'prod_echauffement'}]));if(window.DB&&DB.resetHotCache)DB.resetHotCache();}catch(e){}" });
      await att(3000);
      await cdp('Runtime.evaluate', { expression: 'try{Storage.prototype.clear.call(localStorage);if(window.DB&&DB.resetHotCache)DB.resetHotCache();}catch(e){} window.__HORLOGE = null;' });
    };
    await ouvrir();
    console.error('  · page du site ouverte');
    evalPage = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result && r.result.result ? r.result.result.value : undefined; };
    let domainePrecedent = null;
    for (const s of SCEN) {
      // Un chargement part d'une page NEUVE : le site ne charge ses données privées qu'une fois par séance.
      /* Un CHARGEMENT part d'une page neuve (le site ne charge ses données privées qu'une fois par séance). Les autres
         scénarios partent d'un stockage VIDÉ EN ENTIER (Storage.clear) puis semé : mesuré le 2026-11-29, l'effacement clé
         par clé laissait elg_model_photos d'un scénario au suivant — un banc qui se laisse contaminer ne prouve rien.
         Recharger la page à chaque scénario isolait aussi, mais à 20 s la page (7 min 30 pour 52 scénarios). */
      // …et une page NEUVE au début de chaque domaine : les tâches de fond et les caches d'un domaine (validation de
      // session, cache des métadonnées d'inventaire…) ne doivent pas déborder sur le suivant (mesuré le 2026-11-29).
      if (s.charge || s.domaine !== domainePrecedent) { await ouvrir(); domainePrecedent = s.domaine; }
      /* (2026-12-01) un scénario qui FOURNIT ses fichiers (un logo de la marque…) : la page doit pouvoir les lire — le blocage
         des images (qui allège chaque page) est levé le temps de ce scénario, puis remis. */
      { const veut = !!(s.fichiers && Object.keys(s.fichiers).length); if (veut !== _bloquesLeves) { await cdp('Network.setBlockedURLs', { urls: veut ? [] : BLOQUES }); _bloquesLeves = veut; } }
      const expr = `(async () => {
        const S = ${JSON.stringify({ session: s.session || null, staff: s.staff || null, droits: s.droits === undefined ? true : s.droits, serveur: s.serveur || [], op: s.op, args: s.args || [], charge: !!s.charge, base: s.base || {}, observes: observes(s), capture: !!s.capture, configPrivee: s.configPrivee === true })};
        window.__capture = null;
        window._invVoeu = ${JSON.stringify(String(s.voeu || ''))};
        window._falVoeu = ${JSON.stringify(String(s.voeuFal || ''))};
        window.__effets = [];
        if (${!!s.effets}) {
          window.__vrais = window.__vrais || { toast: Toast.show, trad: Lang.autoTranslate, soc: (typeof Social !== 'undefined' && Social.triggerPattern), orig: (typeof Photos !== 'undefined' && Photos._attacherOriginesCoeur), liees: (typeof Photos !== 'undefined' && Photos.lieesAuProduit), rap: (typeof Photos !== 'undefined' && Photos._retirerApresProduitCoeur), gp: (typeof Photos !== 'undefined' && Photos._photoGrosPlanRangerCoeur), rs: (typeof Admin !== 'undefined' && Admin._sendBackInStockEmails), imp: (typeof Admin !== 'undefined' && Admin._printOrderDoc) };
          Toast.show = (m, g, d) => { window.__effets.push(['avis', m, g, d]); };
          // l'impression d'expédition : doublée (aucune imprimante au banc), et ses verdicts fixés par le scénario
          window.__vraisImp = window.__vraisImp || { ol: Admin._openLabelPrint, ps: Admin.printPackingSlip, pk: Admin.printPickingSlip, pl: Admin.printLabel, de: Admin._dernierEchecImpression,
            pi: (typeof PrintAgent !== 'undefined') && PrintAgent.pdfEnImages, e4: (typeof PrintAgent !== 'undefined') && PrintAgent.est4x6 };
          { const IMP = ${JSON.stringify({ pages: s.pages || null, impression: s.impression || null, docRefus: s.docRefus || '' })};
            Admin._openLabelPrint = async (id, b64) => { window.__effets.push(['impEtiquette', id, !!b64]); return IMP.impression || { ok: true, etat: 'ok', imprimante: 'Zebra' }; };
            Admin.printPackingSlip = async (id) => { window.__effets.push(['doc', 'colisage', id]); return IMP.docRefus ? false : true; };
            Admin.printPickingSlip = async (id) => { window.__effets.push(['doc', 'prelevement', id]); return IMP.docRefus ? false : true; };
            Admin._dernierEchecImpression = () => IMP.docRefus;
            Admin.printLabel = async (id, t) => { window.__effets.push(['etqMaison', id, t]); };
            window.__vraisImp.rc = window.__vraisImp.rc || Admin._retourCourriel; window.__vraisImp.bn = window.__vraisImp.bn || BgSync.need;
            Admin._retourCourriel = async (id, statut, note, credit) => { window.__effets.push(['courrielRetour', id, statut, note || '', credit ? credit.creditNumber : null]); return { envoye: true }; };
            BgSync.need = () => false;
            if (typeof PrintAgent !== 'undefined') { PrintAgent.pdfEnImages = async (b64, ppp) => { window.__effets.push(['pdfImages', String(b64).length, ppp]); return (IMP.pages || [{ widthIn: 4, heightIn: 6 }]).map((p) => ({ b64: 'QQ==', widthIn: p.widthIn, heightIn: p.heightIn })); };
              PrintAgent.est4x6 = (p) => p.widthIn === 4 && p.heightIn === 6; } }
          window.sandrizaDesktop = { isDesktop: true };
          // toutes les fenêtres natives de pont.js _ouvrirFenetre (même table que contexte.js ouvrirFenetre)
          Object.entries({ commande: 'ouvrirCommande', expedition: 'ouvrirExpedition', produit: 'ouvrirProduitFiche', 'produit-import': 'ouvrirProduitImport',
            remboursement: 'ouvrirRemboursement', 'commande-detail': 'ouvrirCommandeDetail', facture: 'ouvrirFacture', factures: 'ouvrirFactures',
            client: 'ouvrirClient', retour: 'ouvrirRetour', collection: 'ouvrirCollection', fournisseur: 'ouvrirFournisseur', etatcompte: 'ouvrirEtatCompte' })
            .forEach(([q, f]) => { window.sandrizaDesktop[f] = (id) => { window.__effets.push(['fenetre', q, String(id || '')]); }; });
          if (typeof PrintAgent !== 'undefined') { window.__vraiAgent = window.__vraiAgent || { pf: PrintAgent.preflight, pl: PrintAgent.printLabels };
            const A = ${JSON.stringify(s.agent || {})};
            PrintAgent.preflight = async (k) => { window.__effets.push(['prevol', k]); return A.pf || { ok: true, printer: 'Zebra' }; };
            PrintAgent.printLabels = async (L, o) => { window.__effets.push(['etiquettes', L, o.printer]); if (A.erreur) throw new Error(A.erreur); if (A.avertir) o.avertir(A.avertir); return A.n; }; }
          window.__vraiAddLog = window.__vraiAddLog || Staff.addLog; Staff.addLog = async (type, action) => { window.__effets.push(['journal', type, action]); };
          window.__vraiSetPref = window.__vraiSetPref || Staff.setPref; Staff.setPref = (key, val) => { window.__effets.push(['pref', key, val]); return true; };
          if (typeof Admin !== 'undefined') Admin._printOrderDoc = async (html, o) => { window.__effets.push(['imprimer', html, o]); };
          if (typeof Admin !== 'undefined') Admin._sendBackInStockEmails = async (n, id) => { window.__effets.push(['retourStock', id, n]); return { sent: n.length, failed: 0 }; };
          Lang.autoTranslate = async (t) => { window.__effets.push(['traduire', t]); return t; };
          if (typeof Billing !== 'undefined') { window.__vraiBilling = window.__vraiBilling || { e: Billing.emailInvoice, p: Billing.printInvoice };
            Billing.emailInvoice = async (id) => { window.__effets.push(['factureCourriel', id]); return true; }; Billing.printInvoice = (id) => { window.__effets.push(['factureImprimer', id]); }; }
          if (typeof PosClient !== 'undefined') { window.__vraiPos = window.__vraiPos || PosClient.diffuser; PosClient.diffuser = (etat) => { window.__effets.push(['pos', etat]); }; }
          if (typeof Social !== 'undefined') Social.triggerPattern = (type, c) => { window.__effets.push(['social', type, c.product && c.product.id, c.imageUrl]); };
          if (typeof Photos !== 'undefined') { Photos._attacherOriginesCoeur = async (id, l) => { window.__effets.push(['origines', id, l]); }; Photos.lieesAuProduit = (p) => (p && p.id === 'z1') ? [{ id: 'ph1', empreinte: 'e1' }, { id: 'ph2', empreinte: 'e2' }] : []; Photos._retirerApresProduitCoeur = async (id) => { window.__effets.push(['photoRetiree', id]); return id === 'ph1'; }; Photos._photoGrosPlanRangerCoeur = async (d) => { window.__effets.push(['grosPlanRanger', d.produit, d.produitNom, d.image]); return { ok: true, url: 'https://photos.sandriza.com/phototheque/2026/gros-plan.jpg', code: 'PH-000777' }; }; }
        } else if (window.__vrais) { try { delete window.sandrizaDesktop; } catch (e) {} if (window.__vraiSetPref) Staff.setPref = window.__vraiSetPref; if (window.__vraiAddLog) Staff.addLog = window.__vraiAddLog; if (window.__vraiBilling && typeof Billing !== 'undefined') { Billing.emailInvoice = window.__vraiBilling.e; Billing.printInvoice = window.__vraiBilling.p; } if (window.__vraiAgent && typeof PrintAgent !== 'undefined') { PrintAgent.preflight = window.__vraiAgent.pf; PrintAgent.printLabels = window.__vraiAgent.pl; } Toast.show = window.__vrais.toast; Lang.autoTranslate = window.__vrais.trad; if (window.__vraiPos && typeof PosClient !== 'undefined') PosClient.diffuser = window.__vraiPos; if (typeof Social !== 'undefined') Social.triggerPattern = window.__vrais.soc; if (typeof Photos !== 'undefined') { Photos._attacherOriginesCoeur = window.__vrais.orig; Photos.lieesAuProduit = window.__vrais.liees; Photos._retirerApresProduitCoeur = window.__vrais.rap; Photos._photoGrosPlanRangerCoeur = window.__vrais.gp; } if (typeof Admin !== 'undefined' && window.__vrais.rs) Admin._sendBackInStockEmails = window.__vrais.rs; if (typeof Admin !== 'undefined' && window.__vrais.imp) Admin._printOrderDoc = window.__vrais.imp; if (window.__vraisImp) { const V = window.__vraisImp; Admin._openLabelPrint = V.ol; Admin.printPackingSlip = V.ps; Admin.printPickingSlip = V.pk; Admin.printLabel = V.pl; Admin._dernierEchecImpression = V.de; if (V.rc) Admin._retourCourriel = V.rc; if (V.bn) BgSync.need = V.bn; if (typeof PrintAgent !== 'undefined') { PrintAgent.pdfEnImages = V.pi; PrintAgent.est4x6 = V.e4; } } }
        // l'application de bureau (isDesktop, saveExport) — APRÈS le bloc des effets, qui redéfinit ou retire l'objet
        window.sandrizaDesktop = Object.assign(window.sandrizaDesktop || {}, { isDesktop: true, saveExport: async (nom, d) => { window.__effets.push(['export', nom, String(d).slice(0, 60)]); return ${!!s.exportRefus} ? { ok: false, error: 'code_requis' } : { ok: true, path: 'C:/Exports/' + nom }; },
          scanUsb: async () => { const U = ${JSON.stringify(s.usb || {})}; if (U.panne) throw new Error('usb'); return U.lecteurs || []; },
          vignetteUsb: async (c) => (${JSON.stringify((s.usb || {}).vignettes || {})})[c] || null,
          readImage: async (c) => (${JSON.stringify((s.usb || {}).fichiers || {})})[c] || '',
          posOuvrir: () => { window.__effets.push(['posOuvrir']); },
          ouvrirExplorateur: async () => { window.__effets.push(['explorateur']); return ${!!s.dockRefus} ? false : true; },
          dockOuvrir: async (v, m) => { window.__effets.push(['dock', v, m === undefined ? null : m]); return ${!!s.dockRefus} ? false : true; },
          version: ${JSON.stringify(s.version || undefined) || 'undefined'},
          modele3dTnb: ${s.modele3d ? 'async (et, j, a, b) => { window.__effets.push([\'3d\', et]); return (' + JSON.stringify(s.modele3d) + ')[et] || null; }' : 'undefined'} });
        /* (2026-12-01) s.fenetre : la page peut ouvrir une fenêtre (window.open), comme dans l'application — le Chrome sans
           tête du banc la bloque (null). Une fenêtre factice qui accepte le document ; sinon, le window.open d'origine. */
        window.__openVrai = window.__openVrai || window.open;
        window.open = ${s.fenetre ? 'function(){return {document:{write:function(){},close:function(){}},focus:function(){},print:function(){},close:function(){}};}' : 'window.__openVrai'};
        window.__HORLOGE = ${s.horloge != null ? s.horloge : 'null'}; window.__ALEA = ${s.graine != null ? 'window.__MULBERRY(' + s.graine + ')' : 'null'};
        if (S.capture) { window.__pfDoSaveVrai = window.__pfDoSaveVrai || Admin._pfDoSave; Admin._pfDoSave = async (id, fiche, opts) => { window.__capture = JSON.parse(JSON.stringify({ id, fiche, opts })); throw new Error('capture'); }; }
        else if (window.__pfDoSaveVrai) Admin._pfDoSave = window.__pfDoSaveVrai;
        if (!S.charge) {
          /* ⚠ PAR LA VOIE BRUTE (Storage.prototype) : le site INTERCEPTE localStorage.setItem/removeItem pour pousser au
             serveur les clés synchronisées (elg_model_photos…). Semer par là déclenchait une synchronisation différée
             qui reposait la clé dans le scénario SUIVANT. */
          const brut = { set: Storage.prototype.setItem, del: Storage.prototype.removeItem };
          const sess = localStorage.getItem('elg_staff_session');
          Storage.prototype.clear.call(localStorage);
          if (sess != null) brut.set.call(localStorage, 'elg_staff_session', sess);
          Object.entries(S.base).forEach(([k, v]) => brut.set.call(localStorage, k, typeof v === 'string' ? v : JSON.stringify(v)));
          try { if (DB.resetHotCache) DB.resetHotCache(); } catch (e) {}
          try { if (DB.produitsPrivesPoser) DB.produitsPrivesPoser([]); } catch (e) {}
        }
        // Les verrous tenus par la page d'un scénario à l'autre sont rendus AVANT (le faux serveur est muet à cet instant).
        window.__PARITE = null; try { if (typeof Admin !== 'undefined' && Admin._lockDrop) Admin._lockDrop(undefined, undefined, { tout: true }); } catch (e) {}
        window.__PARITE = { serveur: S.serveur, journal: [], fichiers: ${JSON.stringify(s.fichiers || {})} };
        try { if (S.session) localStorage.setItem('elg_staff_session', JSON.stringify(S.session)); else localStorage.removeItem('elg_staff_session'); } catch (e) {}
        try { sessionStorage.removeItem('elg_staff_pending_token'); localStorage.removeItem('elg_session'); } catch (e) {}
        Staff.getSession = () => S.session; Staff.getCurrentStaff = () => S.staff;
        Staff.can = (p) => S.droits === true || (Array.isArray(S.droits) && S.droits.includes(p));
        // la configuration privée (corbeille…) : la page du banc ne l'a jamais chargée ; un scénario « configPrivee: true » la dit
        // chargée, le temps de son opération seulement (des tâches de fond du site attendent ce feu vert).
        if (window.__vraiPriv) TursoDB.privateConfigLoaded = window.__vraiPriv;
        if (S.configPrivee) { window.__vraiPriv = window.__vraiPriv || TursoDB.privateConfigLoaded; TursoDB.privateConfigLoaded = () => true; }
        Staff.hasPermission = (s, p) => Staff.can(p);   // admin.js _hp (le même droit, par la personne)
        /* (2026-11-30) UN GESTE PRÉALABLE côté site (s.avant) : un module qui garde sa liste EN MÉMOIRE (Photos) la relit à
           chaque visite de son écran ; au banc, la base est posée après le chargement — on la lui fait relire. */
        try { ${s.avant ? s.avant : ''} } catch (e) {}
        let resultat;
        if (S.charge) {
          const IGNORE = ${JSON.stringify(IGNORE_MIROIR)};
          const garde = new Set(['elg_staff_session']);
          for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k && k.indexOf('elg_') === 0 && !garde.has(k)) localStorage.removeItem(k); }
          const avant = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); avant[k] = localStorage.getItem(k); }
          let erreur = null;
          try { await TursoDB.fetchAll(); await TursoDB.productsEnsureFull(); await TursoDB.privateConfigEnsure(); } catch (e) { erreur = String(e && e.message || e); }
          const contenu = {};
          Object.keys(localStorage).sort().forEach((k) => { if (k.indexOf('elg_') === 0 && !IGNORE.includes(k) && avant[k] !== localStorage.getItem(k)) contenu[k] = localStorage.getItem(k); });
          resultat = erreur ? { erreur } : contenu;
        } else {
          // « pageCode » (étape 8) : un geste de la page qui n'a pas de porte au pont (ex. le chargement complet,
          // TursoDB.fetchAll), comparé à l'opération du moteur qui le réécrit.
          try { resultat = ${s.pageCode ? '(await (async () => { ' + s.pageCode + ' })())' : 'await SzPont.executer(S.op, ...S.args)'}; } catch (e) { resultat = { exception: String(e && e.message || e) }; }
        }
        if (window.__PARITE.pannes) await new Promise((ok) => setTimeout(ok, 1300));
        if (${!!s.effets}) await new Promise((ok) => setTimeout(ok, 150));
        if (${+s.attente || 0}) await new Promise((ok) => setTimeout(ok, ${+s.attente || 0}));
        window.__HORLOGE = null; window.__ALEA = null;
        const apres = {}; if (!S.charge) S.observes.forEach((k) => { apres[k] = localStorage.getItem(k); });
        return JSON.stringify(S.charge ? { resultat, journal: window.__PARITE.journal } : (S.capture ? { resultat, journal: window.__PARITE.journal, apres, capture: window.__capture } : (${!!s.effets} ? { resultat, journal: window.__PARITE.journal, apres, effets: window.__effets } : { resultat, journal: window.__PARITE.journal, apres })));
      })()`;
      const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, timeout: 60000 });
      const ancien = JSON.parse((r.result && r.result.result && r.result.result.value) || '{"resultat":{"exception":"page"},"journal":[]}');
      const nouveau = await cotéNatif(s);
      /* Un CHARGEMENT ne compare que ses trois appels : après lui, la page lance des tâches de fond qui n'en font pas
         partie (cron_jetons : les automatisations ; prod_id_reserver : la réserve de numéros des créations de produits)
         — elles sont portées avec leurs domaines. */
      if (s.charge) { const CH = ['fetch_all', 'products_fetch_full', 'admin_private_config']; ancien.journal = ancien.journal.filter((j) => CH.includes(j.corps.op)); }
      /* Les MINUTERIES de la page (app.js, auth.js : la session revalidée toutes les quelques minutes) tombent au hasard
         dans un scénario : elles ne viennent pas de l'opération, et le moteur n'en a pas (l'application garde la session). */
      /* ⚠ SEULEMENT celles qui portent la session : la SONDE de la caisse hors ligne (admin.js _posSonde) demande aussi
         session_validate, mais SANS session (« le serveur répond-il ? ») — elle vient de l'opération, et se compare. */
      ancien.journal = (ancien.journal || []).filter((j) => !(j.corps && j.corps.op === 'session_validate' && j.corps.session));
      /* (2026-12-02, le banc sur GitHub) LE RAPPORT D'UNE RESSOURCE QUI NE SE CHARGE PAS (js-error.php, genre « ressource » :
         une vidéo de la bannière que le Chrome sans tête de GitHub ne lit pas) vient de la PAGE, au hasard du moment — pas de
         l'opération, et le moteur n'a pas de page. Les vraies erreurs de script (autre genre) restent comparées. */
      ancien.journal = ancien.journal.filter((j) => !(j.fichier === 'js-error.php' && j.corps && j.corps.genre === 'ressource'));
      /* Les requêtes de FOND (lancées sans être attendues : la réserve de numéros) partent dans un ordre qui dépend du
         réseau, pas du code : elles sont comparées à part, en ensemble, et non à leur place dans le journal. */
      const FOND = ['prod_id_reserver'];
      [ancien, nouveau].forEach((x) => { if (!Array.isArray(x.journal)) return; x.fond = x.journal.filter((j) => FOND.includes(j.corps && j.corps.op)).map((j) => JSON.stringify(j)).sort(); x.journal = x.journal.filter((j) => !FOND.includes(j.corps && j.corps.op)); if (!x.fond.length) delete x.fond; });
      const a = JSON.stringify(ancien), b = JSON.stringify(nouveau);
      if (a !== b && process.env.JOURNAL) Object.keys(Object.assign({}, ancien, nouveau)).forEach((k) => { if (JSON.stringify(ancien[k]) !== JSON.stringify(nouveau[k]) && Array.isArray(ancien[k]) && Array.isArray(nouveau[k])) { const n = Math.max(ancien[k].length, nouveau[k].length); for (let q = 0; q < n; q++) if (JSON.stringify(ancien[k][q]) !== JSON.stringify(nouveau[k][q])) { console.log('      diffère : ' + k + '[' + q + '] (' + ancien[k].length + ' / ' + nouveau[k].length + ') | site   ' + String(JSON.stringify(ancien[k][q])).slice(0, 500) + ' | moteur ' + String(JSON.stringify(nouveau[k][q])).slice(0, 500)); break; } } else if (JSON.stringify(ancien[k]) !== JSON.stringify(nouveau[k])) { const sa = String(JSON.stringify(ancien[k])), sb = String(JSON.stringify(nouveau[k])); let i = 0; while (i < sa.length && i < sb.length && sa[i] === sb[i]) i++; const d0 = Math.max(0, i - 200); console.log('      diffère : ' + k + ' (au caractère ' + i + ') | site   …' + sa.slice(d0, i + 400) + ' | moteur …' + sb.slice(d0, i + 400)); } });
      if (a === b) { justes++; console.log('  ✓ ' + (s.op || 'chargement') + ' — ' + s.nom); }
      else {
        fautes++;
        console.log('  ✗ ' + (s.op || 'chargement') + ' — ' + s.nom);
        if (s.charge) { const ka = Object.keys(ancien.resultat || {}), kb = Object.keys(nouveau.resultat || {});
          ka.concat(kb).filter((k, i, t) => t.indexOf(k) === i).forEach((k) => { if ((ancien.resultat || {})[k] !== (nouveau.resultat || {})[k]) console.log('      clé ' + k + ' : site=' + String((ancien.resultat || {})[k]).slice(0, 120) + ' | moteur=' + String((nouveau.resultat || {})[k]).slice(0, 120)); }); }
        // (2026-11-30) L'ENDROIT de la première différence, pas le début : 600 caractères coupaient souvent avant elle.
        let k = 0; while (k < a.length && k < b.length && a[k] === b[k]) k++;
        // PARITE_VIDAGE=<dossier> : les deux résultats ENTIERS, un fichier par côté (pour lire ce que la ligne coupe).
        if (process.env.PARITE_VIDAGE) { try { const n = (s.op + '-' + s.nom).replace(/[^\w-]+/g, '_').slice(0, 80);
          fs.writeFileSync(path.join(process.env.PARITE_VIDAGE, n + '.site.json'), JSON.stringify(ancien, null, 1));
          fs.writeFileSync(path.join(process.env.PARITE_VIDAGE, n + '.moteur.json'), JSON.stringify(nouveau, null, 1)); } catch (e) {} }
        const de = Math.max(0, k - 200), dit = (x) => (de ? '…' : '') + x.slice(de, k + 400);
        console.log('      ancien  : ' + dit(a)); if (process.env.JOURNAL) { console.log('      journal site   : ' + JSON.stringify(ancien.journal.map((j) => j.fichier + ':' + (j.corps.op || j.action)))); console.log('      journal moteur : ' + JSON.stringify(nouveau.journal.map((j) => j.fichier + ':' + (j.corps.op || j.action)))); }
        console.log('      nouveau : ' + dit(b));
      }
    }
  } finally { fermer(); await att(400); fermer(); try { fs.rmSync(profil, { recursive: true, force: true }); } catch (e) {} srv.close(); }
  console.log('');
  console.log(fautes ? '✗ PARITÉ : ' + fautes + ' faute(s), ' + justes + ' juste(s)' : '✓ PARITÉ : ' + justes + ' scénario(s) identiques, ' + MOTEUR.liste().length + ' opération(s) du moteur couvertes');
  process.exit(fautes ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
