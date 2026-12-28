'use strict';
/* ══ LE DOMAINE BANQUE — LA CONCILIATION BANCAIRE (étape 4) — d'après pont.js banque* / _banqueCoeur ══
   ⚠ LES RÈGLES NE SONT PAS RÉÉCRITES : bankrec-coeur.js est GÉNÉRÉ depuis bankrec.js (tools/bankrec-generer.js), les
   cœurs BankRec._banque* copiés tels quels — le verrou d'une pièce comptable, le droit administrateur général, « complétée »
   seulement à écart nul, les anti-doublons des imports, l'envoi de l'année À LA VERSION ATTENDUE (409 → la version
   courante, et on le dit ; 423 → la dernière version prise par le serveur). Ce fichier n'en est que l'environnement :
   les noms du site (localStorage, TursoDB, Toast, Staff…) branchés sur le moteur.
   ⚠ COMME LE PONT : la réponse attend le VERDICT du serveur sur l'année envoyée (_verdictEnvoi) — jamais « ok » avant.
   ⚠ UNE instance par application (le site n'en a qu'une : les versions confirmées par année y durent). */
const { non } = require('../outils');
const ECR = require('../ecritures');
const creerCoeur = require('../bankrec-coeur');

function instance(ctx) {
  const st = ctx.etat.bankrec || (ctx.etat.bankrec = { ctx });
  st.ctx = ctx;
  if (st.api) return st.api;
  const C = () => st.ctx;
  const localStorage = {
    getItem: (k) => { const v = C().magasin.get(k); return v === undefined ? null : v; },
    setItem: (k, v) => ECR.ecrireCle(C(), k, v),
    removeItem: (k) => C().magasin.del(k),
    key: (i) => { const l = C().magasin.cles(); return i >= 0 && i < l.length ? l[i] : null; },
    get length() { return C().magasin.cles().length; },
  };
  const TursoDB = {
    // data.js setConfigAttendu : l'appel brut (pas de reprise) — le refus remonte avec son corps (current) et son statut
    setConfigAttendu: (key, value, attendu) => C().turso('set_config', { key, value, attendu }),
    setLocalOnly: (k, v) => { C().magasin.set(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; },
    setConfig: (key, value) => ECR.fiable(C(), 'set_config', { key, value }, 'configuration : ' + key),
  };
  const Toast = { show: (m, genre, duree) => { const c = C(); if (c.avis) c.avis(m, genre, duree); } };
  // staff.js isSuper : sans personne connue, vrai (le pont a déjà exigé la session et le droit « bankrec »)
  const Staff = { isSuper: () => { const s = C().staff ? C().staff() : null; return !s || s.role === 'superadmin'; } };
  // L'heure et le hasard du MOTEUR (figés au banc des deux côtés) sous les noms du site.
  const DateVraie = global.Date;
  function DateMoteur(...a) {
    if (!(this instanceof DateMoteur)) return new DateVraie(C().maintenant()).toString();
    return a.length ? new DateVraie(...a) : new DateVraie(C().maintenant());
  }
  DateMoteur.prototype = DateVraie.prototype;
  DateMoteur.now = () => C().maintenant(); DateMoteur.UTC = DateVraie.UTC; DateMoteur.parse = DateVraie.parse;
  const MathMoteur = Object.create(global.Math); MathMoteur.random = () => C().aleatoire();
  // PATRON « FENÊTRE PILOTE » : le rapport (PDF), le CSV téléchargé et l'archive de l'année sont composés par la PAGE.
  // L'année que le moteur tient lui est d'abord remise (la page imprime ce que le moteur sait, pas une copie en retard).
  const page = (quoi, annee, id) => {
    const c = C();
    if (!c.effets || !c.effets.banqueDocument) return;
    try { Promise.resolve(c.effets.banqueDocument(quoi, annee, id || null, c.magasin.get('elg_bankrec_' + annee))).catch(() => {}); } catch (e) {}
  };
  /* LE MODE NATIF (ctx.natif, étape 8.3) : pas de page pour télécharger. Le CSV est le MÊME texte que la fenêtre native
     obtient déjà (_banqueCSVTexte), écrit dans le dossier des exports ; le rapport et l'archive de l'année, plus bas. */
  const natifCsv = (y, recId) => {
    const c = C();
    try {
      const d = st.api._banqueCSVTexte(y, recId);
      if (d && c.effets && c.effets.enregistrerExport) Promise.resolve(c.effets.enregistrerExport(d.nom, d.csv)).catch(() => {});
    } catch (e) {}
  };
  const avis = (m, g) => { const c = C(); try { if (c.avis) c.avis(m, g, 8000); } catch (e) {} };
  /* L'ARCHIVE DE L'ANNÉE (natif) : _exportZipYear du site copié TEL QUEL (_exportZipYearSite : les rapports HTML, le README, le
     ZIP) ; son téléchargement (_dlBlob) écrit le ZIP dans le dossier des exports. */
  const dlBlob = (contenu, nom) => {
    const c = C();
    if (!(c.effets && c.effets.enregistrerExport)) return;
    const b = Buffer.from(typeof contenu === 'string' ? Buffer.from(contenu, 'utf8') : contenu);
    Promise.resolve(c.effets.enregistrerExport(nom, 'data:application/octet-stream;base64,' + b.toString('base64'))).catch(() => {});
  };
  /* LE RAPPORT (natif) : le site l'ouvrait dans une fenêtre pour « Imprimer → Enregistrer en PDF ». Ici le même HTML
     (_genPdfHtml, sans le script d'impression) devient un VRAI PDF dans le dossier des exports. */
  const natifPdf = (rec) => {
    const c = C();
    if (!(c.effets && c.effets.pdfExport)) { avis('Le rapport PDF n’a pas pu être produit.', 'error'); return; }
    let h = ''; try { h = st.api._genPdfHtml(rec, true); } catch (e) { h = ''; }
    if (!h) { avis('Le rapport PDF n’a pas pu être produit.', 'error'); return; }
    const nom = 'conciliation-' + rec.year + '-' + String(rec.label || rec.id).replace(/[^a-z0-9A-ZÀ-ÿ\s_-]/g, '').trim().replace(/\s+/g, '-') + '.pdf';
    Promise.resolve(c.effets.pdfExport(nom, h)).then((r) => { if (!(r && r.ok) && !(r && r.annule)) avis('Le rapport PDF n’a pas pu être enregistré.', 'error'); })
      .catch(() => avis('Le rapport PDF n’a pas pu être enregistré.', 'error'));
  };
  st.api = creerCoeur({ localStorage, TursoDB, Toast, Staff, Date: DateMoteur, Math: MathMoteur, _dlBlob: dlBlob,
    _exportZipYear: (y) => (C().natif ? st.api._exportZipYearSite(y) : page('annee', y)),
    _exportCSV: (y, recId) => (C().natif ? natifCsv(y, recId) : page('csv', y, recId)),
    _openPdfWin: (rec) => (C().natif ? natifPdf(rec) : page('pdf', rec.year, rec.id)) });
  return st.api;
}

// pont.js _banqueCoeur : session, droit, puis le cœur — et le verdict du serveur sur l'envoi, attendu.
async function coeur(ctx, nom, args) {
  if (!(await ctx.session())) return non('session');
  if (!(await ctx.droit('bankrec'))) return non('droit');
  const B = instance(ctx);
  try {
    B._oublierEnvoi();
    const r = await B[nom].apply(null, args || []) || { ok: true };
    if (r.ok !== false) { const v = await B._verdictEnvoi(); if (v && v.ok === false) return v; }
    return r;
  } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
}

module.exports = {
  'banque:donnees': (ctx, saisie) => coeur(ctx, '_banqueDonnees', [saisie || {}]),
  'banque:creer': (ctx, annee, label) => coeur(ctx, '_banqueCreer', [annee, label]),
  'banque:supprimer': (ctx, annee, id) => coeur(ctx, '_banqueSupprimer', [annee, id]),
  'banque:entree': (ctx, annee, recId, entryId, saisie) => coeur(ctx, '_banqueEntreeEcrire', [annee, recId, entryId, saisie || {}]),
  'banque:entree-jeter': (ctx, annee, recId, entryId) => coeur(ctx, '_banqueEntreeSupprimer', [annee, recId, entryId]),
  'banque:versement': (ctx, annee, recId, pid, saisie) => coeur(ctx, '_banqueVersementEcrire', [annee, recId, pid, saisie || {}]),
  'banque:versement-jeter': (ctx, annee, recId, pid) => coeur(ctx, '_banqueVersementSupprimer', [annee, recId, pid]),
  'banque:apparier': (ctx, annee, recId, entryId, payoutId) => coeur(ctx, '_banqueApparier', [annee, recId, entryId, payoutId]),
  'banque:desapparier': (ctx, annee, recId, entryId) => coeur(ctx, '_banqueDesapparier', [annee, recId, entryId]),
  'banque:notes': (ctx, annee, recId, texte) => coeur(ctx, '_banqueNotes', [annee, recId, texte]),
  'banque:completer': (ctx, annee, recId) => coeur(ctx, '_banqueCompleter', [annee, recId]),
  'banque:verrouiller': (ctx, annee, recId) => coeur(ctx, '_banqueVerrouiller', [annee, recId]),
  'banque:importer': (ctx, annee, recId, quoi) => coeur(ctx, String(quoi) === 'depenses' ? '_banqueImporterDepenses' : '_banqueImporterSquare', [annee, recId]),
  'banque:document': (ctx, annee, recId, quoi) => coeur(ctx, '_banqueDocumentCoeur', [annee, recId, quoi]),
};
