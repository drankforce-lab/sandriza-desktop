'use strict';
/* ══ LE DOMAINE INFOLETTRE (étape 5) — d'après pont.js abonnes* / campagnes* / chaines* / segments* / nl:* ══
   ⚠ CE SONT DE VRAIS COURRIELS, VERS DE VRAIES PERSONNES, et ils ne se rattrapent pas. RIEN N'EST RÉÉCRIT :
   newsletter-coeur.js est GÉNÉRÉ (tools/newsletter-generer.js) — abonnés (une personne retirée d'elle-même ne se
   réabonne pas par nous), segments, campagnes (rédaction, envoi au verdict RÉEL — partis / échoués —, relance des
   échecs, statistiques), chaînes, modèles et blocs (la mise en page reste UNE : _b2hOne), rédaction par l'IA (la clé
   ne sort jamais du serveur : ia-texte-proxy.php), épingles, publication. L'envoi passe par resend-proxy.php : la
   clé Resend reste au serveur (décision A).
   ⚠ Faits par la PAGE : la relecture d'une liste (relireListe), l'envoi des images intégrées au stockage
   (compression sur canevas), le rendu d'une épingle (canevas).
   ⚠ UNE instance par application. */
const { non } = require('../outils');
const ECR = require('../ecritures');
const D = require('../donnees');
const PE = require('../produits-ecriture');
const creerNewsletter = require('../newsletter-coeur');

const DROITS = ['newsletter', 'newsletter:edit', 'newsletter:add', 'promotions:edit'];

/* Le texte d'un fragment HTML, comme `template.content.textContent` (newsletter.js _envApercu : la ligne d'aperçu d'un
   courriel) : les balises retirées, les commentaires aussi, les entités décodées. ⚠ Le banc le compare au navigateur. */
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â',
  ccedil: 'ç', ocirc: 'ô', icirc: 'î', ucirc: 'û', ugrave: 'ù', euml: 'ë', iuml: 'ï', Eacute: 'É', Egrave: 'È', Agrave: 'À', Ccedil: 'Ç',
  laquo: '«', raquo: '»', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…', ndash: '–', mdash: '—', middot: '·', copy: '©', reg: '®', euro: '€' };
const texteDeHtml = (h) => String(h == null ? '' : h)
  .replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]*>/g, '')
  .replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') { const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return isFinite(n) ? String.fromCodePoint(n) : m; }
    return Object.prototype.hasOwnProperty.call(ENT, e) ? ENT[e] : m;
  });
const document = {
  createElement: (t) => {
    if (t !== 'template') throw new Error('document.createElement(' + t + ') : pas de page dans le moteur');
    const o = { content: { textContent: '' } };
    Object.defineProperty(o, 'innerHTML', { set: (v) => { o.content.textContent = texteDeHtml(v); }, get: () => '' });
    return o;
  },
};

function instance(ctx) {
  const st = ctx.etat.newsletter || (ctx.etat.newsletter = { ctx, droits: {}, lieu: {}, jeton: null });
  if (st.api) return st;
  const C = () => st.ctx;
  const localStorage = {
    getItem: (k) => { const v = C().magasin.get(k); return v === undefined ? null : v; },
    setItem: (k, v) => ECR.ecrireCle(C(), k, v),
    removeItem: (k) => C().magasin.del(k),
  };
  const turso = {
    call: (op, p) => C().turso(op, p),
    _reliableCall: (op, p, libelle) => ECR.fiable(C(), op, p, libelle),
    setLocalOnly: (k, v) => { try { C().magasin.set(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; } catch (e) { return false; } },
    refusLisible: (e) => ECR.refusLisible(e),
    // data.js _lsSetOrig : écrire au poste SANS renvoi, après le verdict du serveur (la configuration acceptée par cfg_cas)
    _lsSetOrig: (k, v) => { if (C().magasin.get(k) !== String(v)) C().magasin.set(k, String(v)); },
    sessionToken: () => st.jeton || '',
    // data.js syncAndReconcileList : la page relit la liste et la réconcilie ; le moteur prend la copie fraîche
    syncAndReconcileList: async (lsKey, cle) => {
      const c = C();
      try { if (c.effets && c.effets.relireListe) { const frais = await c.effets.relireListe(cle); if (typeof frais === 'string') c.magasin.set(lsKey, frais); } } catch (e) {}
    },
    // data.js uploadInlineImages / deleteInlineImages : la page compresse (canevas) et dépose au stockage
    uploadInlineImages: async (html) => { const c = C(); if (!/data:image\//i.test(String(html || ''))) return html; const r = c.effets && c.effets.appelPage ? await c.effets.appelPage('TursoDB', 'uploadInlineImages', [html]) : null; return (typeof r === 'string') ? r : html; },
    // data.js uploadObjectIfDataUrl / deleteObject : l'image de l'offre déposée au stockage, l'ancienne retirée
    uploadObjectIfDataUrl: (v, dossier) => PE.deposerSiDonnee(C(), v, dossier),
    deleteObject: (u, g) => PE.effacerObjet(C(), u, g),
    deleteInlineImages: async (html) => { const c = C(); if (c.effets && c.effets.appelPage) { try { await c.effets.appelPage('TursoDB', 'deleteInlineImages', [html]); } catch (e) {} } },
  };
  const db = {
    getOrders: () => D.liste(C().magasin, 'elg_orders'),
    getUsers: () => D.liste(C().magasin, 'elg_users'),
    getProducts: () => D.produits(C().magasin),
    getProductById: (pid) => D.produit(C().magasin, pid),
  };
  const Staff = { can: (p) => !!st.droits[p], getCurrentStaff: () => { const c = C(); return c.staff ? c.staff() : null; } };
  // fetch du site (resend-proxy.php, nl-stats.php, ia-texte-proxy.php, twilio-api.php) : par le serveur du moteur
  const fetch = (url, init) => C().brut(String(url), Object.assign({}, init || {})).then((r) => ({ ok: r.ok, status: r.status, text: async () => r.texte, json: async () => JSON.parse(r.texte) }));
  const setTimeout = (fn, ms) => { const t = global.setTimeout(fn, ms); if (t && t.unref) t.unref(); return t; };
  const DateVraie = global.Date;
  function DateMoteur(...a) {
    if (!(this instanceof DateMoteur)) return new DateVraie(C().maintenant()).toString();
    return a.length ? new DateVraie(...a) : new DateVraie(C().maintenant());
  }
  DateMoteur.prototype = DateVraie.prototype;
  DateMoteur.now = () => C().maintenant(); DateMoteur.UTC = DateVraie.UTC; DateMoteur.parse = DateVraie.parse;
  const MathMoteur = Object.create(global.Math); MathMoteur.random = () => C().aleatoire();
  const muet = { warn: () => {}, error: () => {}, log: () => {} };
  const initBar = () => { const c = C(); try { if (c.effets && c.effets.bandeauRafraichir) c.effets.bandeauRafraichir(); } catch (e) {} };
  // newsletter.js initOfferWidget : la fenêtre d'offre de la boutique se redessine DANS LA PAGE
  const initOfferWidget = () => { const c = C(); try { if (c.effets && c.effets.offreRafraichir) c.effets.offreRafraichir(); } catch (e) {} };
  st.api = creerNewsletter({ localStorage, Staff, Lang: undefined, fetch, setTimeout, document, Date: DateMoteur, Math: MathMoteur, console: muet, initBar, initOfferWidget, turso, db,
    location: { get hostname() { return st.lieu.hostname || ''; }, get origin() { return st.lieu.origin || ''; }, get protocol() { return st.lieu.protocol || 'https:'; } } });
  return st;
}
async function nl(ctx) {
  const st = instance(ctx);
  st.ctx = ctx;
  for (const p of DROITS) st.droits[p] = !!(await ctx.droit(p));
  st.jeton = ctx.jeton ? ((await ctx.jeton()) || null) : null;
  try { st.lieu = (ctx.effets && ctx.effets.pageLieu ? await ctx.effets.pageLieu() : null) || {}; } catch (e) { st.lieu = {}; }
  return st.api.Newsletter;
}
const garde = async (ctx) => (!(await ctx.session()) ? non('session') : (!(await ctx.droit('newsletter')) ? non('droit') : null));
const err = (e) => ({ ok: false, motif: 'echec', detail: String((e && e.message) || e) });
// Les quatre formes de porte du pont : `nul` (r || échec, exceptions avalées), `brut` (le cœur tel quel), `detail` (échec + détail)
const nul = (nom, prep) => async (ctx, ...a) => { const g = await garde(ctx); if (g) return g; let r = null; try { r = await (await nl(ctx))[nom](...(prep ? prep(...a) : a)); } catch (e) { r = null; } return r || non('echec'); };
const brut = (nom, prep) => async (ctx, ...a) => { const g = await garde(ctx); if (g) return g; return (await nl(ctx))[nom](...(prep ? prep(...a) : a)); };
const detail = (nom, prep) => async (ctx, ...a) => { const g = await garde(ctx); if (g) return g; try { return (await (await nl(ctx))[nom](...(prep ? prep(...a) : a))) || non('echec'); } catch (e) { return err(e); } };
const donnees = (nom) => async (ctx) => { const g = await garde(ctx); if (g) return g; let d = null; try { d = (await nl(ctx))[nom](); } catch (e) { d = null; } return d ? Object.assign({ ok: true }, d) : non('echec'); };
const id = (x) => (x ? String(x) : '');
// pont.js _nlOp : rien → échec ; ok:false tel quel ; sinon { ok: true, … }
const nlOp = (nom, prep) => async (ctx, ...a) => {
  const g = await garde(ctx); if (g) return g;
  try {
    const x = await (await nl(ctx))[nom](...(prep ? prep(...a) : a));
    if (!x) return non('echec');
    return x.ok === false ? x : Object.assign({ ok: true }, x);
  } catch (e) { return err(e); }
};

module.exports = {
  // ── le journal d'envoi (pont.js journalListe, journalVider) : « je n'ai jamais reçu votre courriel »
  'journal:liste': donnees('_journalDonnees'),
  'journal:vider': nul('_journalViderCoeur', () => []),
  // ── abonnés : la liste attend la relecture (une liste d'envoi périmée, c'est quelqu'un qui reçoit malgré son refus)
  'abonnes:liste': async (ctx) => {
    const g = await garde(ctx); if (g) return g;
    try { if (ctx.effets && ctx.effets.relireListe) { const frais = await ctx.effets.relireListe('nl_subs'); if (typeof frais === 'string') ctx.magasin.set('elg_nl_subs', frais); } } catch (e) {}
    let d = null; try { d = (await nl(ctx))._abonnesDonnees(); } catch (e) { d = null; }
    return d ? Object.assign({ ok: true }, d) : non('echec');
  },
  'abonnes:ajouter': nul('_abonneAjouterCoeur'),
  'abonnes:basculer': nul('_abonneBasculerCoeur', (i, actif) => [i, !!actif]),
  'abonnes:supprimer': nul('_abonneSupprimerCoeur'),
  'abonnes:importer': nul('_abonnesImporterCoeur'),
  // ── campagnes : relues au serveur à chaque liste (l'état change là-bas, pas dans ce poste)
  'campagnes:liste': async (ctx) => {
    const g = await garde(ctx); if (g) return g;
    const N = await nl(ctx);
    try { await N._campsRelire(); } catch (e) {}
    let d = null; try { d = N._campagnesDonnees(); } catch (e) { d = null; }
    return d ? Object.assign({ ok: true }, d) : non('echec');
  },
  'campagnes:renvoyer-echecs': nul('renvoyerEchecs', (i) => [String(i || ''), null, 150000]),
  'campagnes:envoyer': nul('_campagneEnvoyerCoeur'),
  'campagnes:stats': nul('_campagneStatsCoeur'),
  'campagnes:dupliquer': nul('_campagneDupliquerCoeur'),
  'campagnes:supprimer': nul('_campagneSupprimerCoeur'),
  'campagnes:form': detail('_campagneFormCoeur', (i) => [id(i)]),
  'campagnes:ecrire': detail('_campagneEcrireCoeur', (i, data) => [id(i), data]),
  // ── segments
  'segments:donnees': detail('_segmentsDonneesCoeur', () => []),
  'segments:apercu': detail('_segmentApercuCoeur'),
  'segments:ecrire': detail('_segmentEcrireCoeur', (i, data) => [id(i), data]),
  'segments:supprimer': detail('_segmentSupprimerCoeur', (i) => [String(i || '')]),
  // ── chaînes
  'chaines:liste': donnees('_chainesDonnees'),
  'chaines:basculer': nul('_chaineBasculerCoeur', (i, active) => [i, !!active]),
  'chaines:supprimer': nul('_chaineSupprimerCoeur'),
  'chaines:form': detail('_chaineFormCoeur', (i) => [id(i)]),
  'chaines:ecrire': detail('_chaineEcrireCoeur', (i, data) => [id(i), data]),
  'chaines:traiter': nul('_chainesTraiterCoeur', () => []),
  // ── modèles, blocs, IA, épingles, publication
  'nl:modele': brut('_modeleCoeur', (cle) => [String(cle || '')]),
  'nl:apercu': brut('_apercuCourrielCoeur', (html) => [String(html || '')]),
  'nl:blocsCatalogue': brut('_blocsCatalogueCoeur', () => []),
  'nl:blocsHtml': brut('_blocsHtmlCoeur', (b) => [b || []]),
  'nl:iaRediger': brut('_iaRedigerCoeur', (d) => [d || {}]),
  'nl:iaEtat': brut('_iaEtatCoeur', () => []),
  'nl:epingleDonnees': brut('_epingleDonneesCoeur', () => []),
  'nl:iaEpingle': brut('_iaEpingleCoeur', (d) => [d || {}]),
  'nl:epingleNoter': brut('_epingleNoterCoeur', (p) => [p || {}]),
  // le rendu d'une épingle est une IMAGE (canevas) : la page la peint
  'nl:epingleRendu': async (ctx, modele) => {
    const g = await garde(ctx); if (g) return g;
    if (!ctx.effets || !ctx.effets.appelPage) return non('indisponible');
    return ctx.effets.appelPage('Newsletter', '_epingleRenduCoeur', [modele || {}]);
  },
  'nl:publicationCourriel': brut('_publicationCourrielCoeur', (e) => [e || {}]),
  // ── réglages, contrôles, offre, tableau de bord (pont.js _nlOp : lecture `newsletter`, écriture revérifiée au cœur)
  'newsletter:dash': nlOp('_nlDashCoeur', () => []),
  'newsletter:cfgDonnees': nlOp('_nlCfgDonneesCoeur', () => []),
  'newsletter:cfgEcrire': nlOp('_nlCfgEcrireCoeur', (d) => [d || {}]),
  'newsletter:controls': nlOp('_nlControlsEcrireCoeur', (d) => [(d && d.controls) || {}]),
  'newsletter:testConn': nlOp('_nlTestConnCoeur', () => []),
  'newsletter:offerDonnees': nlOp('_nlOfferDonneesCoeur', () => []),
  'newsletter:offerEcrire': nlOp('_nlOfferEcrireCoeur', (d) => [d || {}]),
  'newsletter:offerImage': nlOp('_nlOfferImageCoeur', (d) => [String((d && d.dataUrl) || '')]),
  'newsletter:offerReset': nlOp('_nlOfferResetCoeur', () => []),
  'newsletter:processChains': nlOp('_nlProcessChainsCoeur', () => []),
  // ── les relances (relance.js) : la garde du pont n'exige que la session ; le cœur revérifie newsletter:add|edit.
  // ⚠ L'envoi ne part qu'aux abonnés ACTIFS de l'infolettre (consentement), un courriel à la fois.
  'relance:donnees': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    await nl(ctx); const R = instance(ctx).api.Relance;
    const auj = R._auj();
    return { ok: true, aujourdhui: auj, candidats: R.candidats(auj), bilan: R.bilan(auj), reglages: R.getReglages(), envoiPossible: R.envoiPossible(), peutEnvoyer: R._droit() };
  },
  'relance:apercu': async (ctx, rid) => {
    if (!(await ctx.session())) return non('session');
    await nl(ctx); return instance(ctx).api.Relance.apercuCoeur(String(rid || ''));
  },
  'relance:envoyer': async (ctx, ids) => {
    if (!(await ctx.session())) return non('session');
    await nl(ctx);
    try { const r = await instance(ctx).api.Relance.envoyerCoeur(ids); return (r && r.ok) ? r : non((r && r.motif) || 'echec'); }
    catch (e) { return err(e); }
  },
  'relance:reglages': async (ctx, s) => {
    if (!(await ctx.session())) return non('session');
    await nl(ctx);
    try { const r = await instance(ctx).api.Relance.reglagesCoeur(s || {}); return (r && r.ok) ? { ok: true } : non((r && r.motif) || 'echec'); }
    catch (e) { return err(e); }
  },
};
// L'infolettre du moteur, pour les autres domaines (l'annonce d'une grande occasion) — non énumérable : pas une opération.
Object.defineProperty(module.exports, 'nl', { value: nl, enumerable: false });
