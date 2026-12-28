'use strict';
/* ══ LE DOMAINE FACTURATION (étape 4) — d'après pont.js factures* / facture* ══
   ⚠ LES RÈGLES NE SONT PAS RÉÉCRITES : facturation-coeur.js est GÉNÉRÉ (tools/facturation-generer.js) — les tuiles
   et l'âge des comptes à recevoir, encaisser (« payée » seulement quand le serveur l'a prise), supprimer (les points
   gagnés retirés ; la commande perd seulement son lien). Ce fichier n'en est que l'environnement, et les portes.
   ⚠ PATRON « FENÊTRE PILOTE » : la facture AFFICHÉE (gabarit, taxes, marque, feuilles de style), son impression
   (l'imprimante « Factures ») et l'état de compte sont composés par la PAGE — les écrire deux fois, ce serait deux
   factures qui finissent par différer. */
const { non } = require('../outils');
const ECR = require('../ecritures');
const PE = require('../produits-ecriture');
const F = require('../fiches');
const D = require('../donnees');
const creerFacturation = require('../facturation-coeur');

const DROITS = ['billing:edit', 'billing:delete'];
const cmdDroit = async (ctx) => (await ctx.droit('orders')) || (await ctx.droit('orders:edit')) || (await ctx.droit('shipping'));
const lecture = async (ctx) => (!(await ctx.session()) ? non('session') : (!((await cmdDroit(ctx)) || (await ctx.droit('billing'))) ? non('droit') : null));

function instance(ctx) {
  const st = ctx.etat.facturation || (ctx.etat.facturation = { ctx, droits: {} });
  if (st.api) return st;
  const C = () => st.ctx;
  const localStorage = {
    getItem: (k) => { const v = C().magasin.get(k); return v === undefined ? null : v; },
    setItem: (k, v) => ECR.ecrireCle(C(), k, v),
    removeItem: (k) => C().magasin.del(k),
  };
  // data.js remove / upsertPatch : l'écriture fiable ; une fiche prise par un collègue se DIT (_notifyLocked)
  const turso = { call: (op, p) => C().turso(op, p), base: {
    remove: (table, id) => ECR.fiable(C(), 'remove', { table, id }, 'table ' + table).catch((e) => { if (ECR.estVerrou(e)) ECR.avisVerrou(C(), table, e); throw e; }),
    upsertPatch: (table, id, champs, attendu) => PE.upsertPatch(C(), table, id, champs, attendu),
  } };
  // data.js updateInvoice / verdictEcriture (les champs touchés ; le refus défait la copie)
  const db = { updateInvoice: (id, data) => F.factureMaj(C(), id, data), verdictEcriture: (table, id) => F.verdict(C(), table, id) };
  const Staff = { can: (p) => !!st.droits[p] };
  const DateVraie = global.Date;
  function DateMoteur(...a) {
    if (!(this instanceof DateMoteur)) return new DateVraie(C().maintenant()).toString();
    return a.length ? new DateVraie(...a) : new DateVraie(C().maintenant());
  }
  DateMoteur.prototype = DateVraie.prototype;
  DateMoteur.now = () => C().maintenant(); DateMoteur.UTC = DateVraie.UTC; DateMoteur.parse = DateVraie.parse;
  const Expenses = require('../depenses-coeur')({ localStorage, Vehicules: undefined });
  const muet = { warn: () => {}, error: () => {}, log: () => {} };
  st.api = creerFacturation({ localStorage, Staff, Expenses, Date: DateMoteur, Math, console: muet, turso, db });
  return st;
}
async function facturation(ctx) {
  const st = instance(ctx);
  st.ctx = ctx;
  for (const p of DROITS) st.droits[p] = !!(await ctx.droit(p));
  return st.api;
}
const LIB = { unpaid: 'Non payée', paid: 'Payée', overdue: 'En retard', cancelled: 'Annulée', demo: 'Payée' };
const factures = (mg) => D.liste(mg, 'elg_invoices');
async function ouvrir(ctx, quoi, id) {
  if (!ctx.effets || !ctx.effets.ouvrirFenetre) return non('indisponible');
  const r = await ctx.effets.ouvrirFenetre(quoi, String(id || ''));
  return (r && r.ok === false) ? non(r.motif || 'echec') : { ok: true };
}

module.exports = {
  /* La liste ALLÉGÉE (archivées exclues ; « en retard » calculé ici). Sans argument : tout, avec les clients ;
     avec { page, parPage, q, statut } : la page seule, les comptes et les prochaines échéances sur TOUTES. */
  'factures:liste': async (ctx, f) => {
    const g = await lecture(ctx); if (g) return g;
    const pagine = !!(f && typeof f === 'object' && f.parPage);
    const maint = ctx.maintenant();
    const lignes = factures(ctx.magasin).filter((i) => !i.archived)
      .sort((a, b) => new Date(b.issuedAt) - new Date(a.issuedAt))
      .map((i) => {
        const st = (i.status === 'unpaid' && new Date(i.dueDate) < new Date(maint)) ? 'overdue' : (i.status || '');
        return { id: i.id, numero: i.invoiceNumber || '', commande: i.orderNumber || '', commandeId: i.orderId || '',
          client: i.customerName || '', courriel: i.customerEmail || '', date: i.issuedAt || '', echeance: i.dueDate || '',
          total: Number(i.total) || 0, statut: st, statutLibelle: LIB[st] || st };
      });
    let fac = null;
    try { fac = (await facturation(ctx))._facturationDonnees(); } catch (e) { fac = null; }
    if (pagine) {
      const comptes = { '': lignes.length, paid: 0, unpaid: 0, overdue: 0, cancelled: 0 };
      const aRec = [];
      lignes.forEach((r) => { if (comptes[r.statut] != null) comptes[r.statut]++; if (r.statut === 'unpaid' || r.statut === 'overdue') aRec.push(r); });
      aRec.sort((a, b) => String(a.echeance || '').localeCompare(String(b.echeance || '')));
      const q = String(f.q || '').trim().toLowerCase();
      const st = String(f.statut || '');
      const vue = lignes.filter((r) => (!st || r.statut === st) && (!q || (String(r.numero) + ' ' + String(r.commande) + ' '
        + String(r.client) + ' ' + String(r.courriel || '')).toLowerCase().indexOf(q) !== -1));
      const parPage = Math.max(10, Math.min(200, parseInt(f.parPage, 10) || 50));
      const pages = Math.max(1, Math.ceil(vue.length / parPage));
      const page = Math.max(0, Math.min(pages - 1, parseInt(f.page, 10) || 0));
      const base = { ok: true, pagine: true, lignes: vue.slice(page * parPage, page * parPage + parPage),
        total: vue.length, page, pages, parPage, comptes, prochaines: aRec.slice(0, 4), nbARecevoir: aRec.length };
      if (!fac) return base;
      return Object.assign(base, { tuiles: fac.tuiles, peutEncaisser: fac.peutEncaisser, peutSupprimer: fac.peutSupprimer, aClients: (fac.clients || []).length > 0 });
    }
    if (!fac) return { ok: true, lignes };
    return { ok: true, lignes, tuiles: fac.tuiles, peutEncaisser: fac.peutEncaisser, peutSupprimer: fac.peutSupprimer, clients: fac.clients };
  },
  // L'état de compte : le client se CHERCHE (20 au plus, par nom ou courriel ; vide → rien).
  'factures:clients': async (ctx, q) => {
    const g = await lecture(ctx); if (g) return g;
    const qq = String(q || '').trim().toLowerCase();
    if (!qq) return { ok: true, clients: [], total: 0 };
    let tous = [];
    try { tous = ((await facturation(ctx))._facturationDonnees() || {}).clients || []; } catch (e) { tous = []; }
    const l = tous.filter((c) => (String(c.nom) + ' ' + String(c.courriel)).toLowerCase().indexOf(qq) !== -1);
    return { ok: true, clients: l.slice(0, 20), total: l.length };
  },
  // Encaisser / annuler le paiement, supprimer : LES règles du site (le droit est dans le cœur).
  'factures:payer': async (ctx, invId, payee) => {
    if (!(await ctx.session())) return non('session');
    let r = null;
    try { r = await (await facturation(ctx))._facturePayerCoeur(String(invId || ''), !!payee); } catch (e) { r = null; }
    return r || non('echec');
  },
  'factures:supprimer': async (ctx, invId) => {
    if (!(await ctx.session())) return non('session');
    // (2026-12-22) ouverte par un collègue : refusé AVANT de retirer les points de la cliente (le serveur ne refusait que la suppression)
    const avait = ctx.verrous.tenus().includes('invoices|' + String(invId || ''));
    const v = await ctx.verrous.prendre(ctx, 'invoices', String(invId || ''));
    if (v && v.ok && !v.obtenu) return { ok: false, motif: 'verrou', parQui: v.parQui || '', detail: 'Facture ouverte par ' + (v.parQui || 'un autre utilisateur') + '.' };
    let r = null;
    try { r = (await facturation(ctx))._factureSupprimerCoeur(String(invId || '')); } catch (e) { r = null; }
    finally { if (!avait) ctx.verrous.rendre(ctx, 'invoices', String(invId || '')); }
    return r || non('echec');
  },
  // L'état de compte : sa fenêtre le MONTRE (impression et envoi y sont) ; sans elle, la page l'imprime.
  'factures:etat': async (ctx, userId) => {
    const g = await lecture(ctx); if (g) return g;
    const f = await ouvrir(ctx, 'etatcompte', String(userId || ''));
    if (f.ok) return { ok: true, fenetre: true };
    if (!ctx.effets || !ctx.effets.etatCompteImprimer) return { ok: false, motif: 'impression', detail: 'indisponible' };
    return ctx.effets.etatCompteImprimer(String(userId || ''));
  },
  // Un clic de ligne : la facture dans SA fenêtre native ; l'écran web de la facture est le repli.
  'factures:ouvrir': async (ctx, invId) => {
    const g = await lecture(ctx); if (g) return g;
    const inv = factures(ctx.magasin).find((i) => i.id === String(invId || '')) || null;
    if (!inv) return non('introuvable');
    const r = await ouvrir(ctx, 'facture', inv.id);
    if (r.ok) return r;
    if (!ctx.effets || !ctx.effets.factureVoir) return non('echec');
    return (await ctx.effets.factureVoir(inv.id)) ? { ok: true, web: true } : non('echec');
  },
  // La facture telle que la page la compose (gabarit, taxes, marque) et ses règles de style, palette papier fixe.
  'facture:lire': async (ctx, invId) => {
    const g = await lecture(ctx); if (g) return g;
    const inv = factures(ctx.magasin).find((i) => i.id === String(invId || '')) || null;
    if (!inv) return non('introuvable');
    if (!ctx.effets || !ctx.effets.factureHtml) return non('indisponible');
    const r = await ctx.effets.factureHtml(inv.id);
    if (!r || !r.html) return non('indisponible');
    return { ok: true, numero: inv.invoiceNumber || '', html: r.html, css: r.css || '' };
  },
  // L'impression passe par LE chemin du site (imprimante « Factures », verdict réel) — jamais un second circuit.
  'facture:imprimer': async (ctx, invId) => {
    const g = await lecture(ctx); if (g) return g;
    if (!ctx.effets || !ctx.effets.factureImprimerAttendre) return non('indisponible');
    return ctx.effets.factureImprimerAttendre(String(invId || ''));
  },
};
