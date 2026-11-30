'use strict';
/* ══ LE DOMAINE CLIENTS (étape 5) — d'après pont.js clients* / client* ══
   ⚠ LES RÈGLES NE SONT PAS RÉÉCRITES : clients-coeur.js est GÉNÉRÉ (tools/clients-generer.js) — la liste et son
   segment, la fiche, son écriture (courriel unique comptes supprimés compris, téléphone validé, mot de passe par le
   canal séparé, avis attendu) ; clientele.js (la vue 360) est repris mot pour mot (tools/moteur-porter.js).
   Le courriel « mot de passe modifié » est composé par la PAGE (admin-routines AVIS_MDP_CLIENT : gabarit, Resend).
   ⚠ UNE instance par application. */
const { non } = require('../outils');
const ECR = require('../ecritures');
const PE = require('../produits-ecriture');
const F = require('../fiches');
const D = require('../donnees');
const creerClients = require('../clients-coeur');
const creerClientele = require('../clientele');

const DROITS = ['customers', 'customers:edit', 'customers:delete'];

function instance(ctx) {
  const st = ctx.etat.clients || (ctx.etat.clients = { ctx, droits: {} });
  if (st.api) return st;
  const C = () => st.ctx;
  const localStorage = {
    getItem: (k) => { const v = C().magasin.get(k); return v === undefined ? null : v; },
    setItem: (k, v) => ECR.ecrireCle(C(), k, String(v)),
    removeItem: (k) => C().magasin.del(k),
  };
  // data.js upsert / remove : l'écriture fiable ; une fiche prise par un collègue se DIT (_notifyLocked)
  const verrouDit = (table) => (e) => { if (ECR.estVerrou(e)) ECR.avisVerrou(C(), table, e); throw e; };
  const turso = {
    upsert: (table, id, obj, billet, extra) => PE.upsert(C(), table, id, obj, billet, extra).catch(verrouDit(table)),
    remove: (table, id) => ECR.fiable(C(), 'remove', { table, id }, 'table ' + table).catch(verrouDit(table)),
  };
  // data.js updateUser / verdictEcriture (les champs touchés ; le refus défait la copie) ; getProducts
  const db = { updateUser: (id, data) => F.clientMaj(C(), id, data), verdictEcriture: (table, id) => F.verdict(C(), table, id),
    getProducts: () => D.produits(C().magasin) };
  // staff.js : can / hasPermission sur les droits lus d'avance ; getCurrentStaff (la personne de l'opération)
  const Staff = { can: (p) => !!st.droits[p], hasPermission: (s, p) => !!st.droits[p],
    getCurrentStaff: () => { const c = C(); return c.staff ? c.staff() : null; } };
  const DateVraie = global.Date;
  function DateMoteur(...a) {
    if (!(this instanceof DateMoteur)) return new DateVraie(C().maintenant()).toString();
    return a.length ? new DateVraie(...a) : new DateVraie(C().maintenant());
  }
  DateMoteur.prototype = DateVraie.prototype;
  DateMoteur.now = () => C().maintenant(); DateMoteur.UTC = DateVraie.UTC; DateMoteur.parse = DateVraie.parse;
  const avisMdp = async (u) => { const c = C(); if (!c.effets || !c.effets.avisMdpClient) throw new Error('indisponible'); return c.effets.avisMdpClient(u); };
  const api = creerClients({ localStorage, Staff, Date: DateMoteur, Math, _sendCustPwChangedNotice: avisMdp, turso, db });
  api.Clientele = creerClientele({ DB: api.DB, Staff, localStorage, Date: DateMoteur });
  st.api = api;
  return st;
}
async function clients(ctx) {
  const st = instance(ctx);
  st.ctx = ctx;
  for (const p of DROITS) st.droits[p] = !!(await ctx.droit(p));
  return st.api;
}
const cliDroit = async (ctx) => (await ctx.droit('customers')) || (await ctx.droit('customers:edit'));
// pont.js _cliVerdict : le VERDICT du serveur avant de répondre « fait »
const verdictCli = async (ctx, uid) => ((await F.verdict(ctx, 'users', uid)) ? null : { ok: false, motif: 'echec', detail: 'le serveur n’a pas pris la modification' });
const utilisateur = (ctx, id) => D.liste(ctx.magasin, 'elg_users').find((u) => u.id === id) || null;
async function tenir(ctx, id) {
  const v = await ctx.verrous.prendre(ctx, 'users', String(id || ''));
  if (!v.ok) return v;
  if (!v.obtenu) return { ok: false, motif: 'verrou', parQui: v.parQui || '' };
  return null;
}

module.exports = {
  'clients:liste': async (ctx, f) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('customers'))) return non('droit');
    const A = await clients(ctx);
    let d = null;
    try { d = A._clientsDonnees(f || {}); } catch (e) { return non('echec'); }
    if (!d) return non('echec');
    const cmds = A.DB.getOrders();
    return { ok: true, lignes: d.pageItems.map((u) => A._clientLigne(u, cmds)), total: d.totalItems, pages: d.totalPages, page: d.safePage,
      onglet: d.onglet, comptes: d.counts, peutEcrire: !!(await ctx.droit('customers:edit')), peutSupprimer: !!(await ctx.droit('customers:delete')) };
  },
  // « id@modifier|supprimer|purger » : la fiche s'ouvre et lance ELLE-MÊME ce geste ; l'existence se vérifie sur l'id seul.
  'clients:ouvrir': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('customers'))) return non('droit');
    const brut = String(id || '');
    const m = /^(.*)@(modifier|supprimer|purger)$/.exec(brut);
    if (!utilisateur(ctx, m ? m[1] : brut)) return non('introuvable');
    if (!ctx.effets || !ctx.effets.ouvrirFenetre) return non('indisponible');
    const r = await ctx.effets.ouvrirFenetre('client', brut);
    return (r && r.ok === false) ? non(r.motif || 'echec') : { ok: true };
  },
  /* La fiche, ENRICHIE de ce que ses commandes disent (tailles, catégories, articles qui reviennent, panier moyen),
     la dernière visite, les points, la note interne. ⚠ Ses MESURES n'y paraissent pas (promis par la politique). */
  'client:lire': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await cliDroit(ctx))) return non('droit');
    const A = await clients(ctx);
    const r = A._clientApercu(String(id || ''));
    if (!r || !r.ok) return r || non('echec');
    let profil = null;
    try {
      const u = A.DB.getUserById(String(id || '')) || {};
      const cmds = (A.DB.getOrders() || []).filter((o) => o && o.status !== 'cancelled'
        && (o.userId === u.id || (o.shipping && u.email && o.shipping.email === u.email)));
      const prods = {}; (D.produits(ctx.magasin) || []).forEach((p2) => { prods[p2.id] = p2; });
      const compte = (m, k, n) => { if (k) m[k] = (m[k] || 0) + (n || 1); };
      const tailles = {}, cats = {}, arts = {};
      cmds.forEach((o) => (o.items || []).forEach((it) => {
        const q = parseInt(it.quantity, 10) || 1;
        compte(tailles, it.size && it.size !== 'U' ? String(it.size) : '', q);
        compte(cats, (prods[it.productId] || {}).category || '', q);
        compte(arts, it.name || '', q);
      }));
      const tete = (m, n) => Object.keys(m).sort((a, b) => m[b] - m[a]).slice(0, n).map((k) => ({ nom: k, n: m[k] }));
      const total = cmds.reduce((t, o) => t + (+o.total || 0), 0);
      const derniere = cmds.map((o) => o.createdAt).filter(Boolean).sort().pop() || '';
      profil = {
        panierMoyen: cmds.length ? Math.round(total / cmds.length * 100) / 100 : 0,
        derniereCommande: derniere, derniereVisite: u.lastLogin || '',
        points: (u.points != null && isFinite(+u.points)) ? +u.points : null,
        tailles: tete(tailles, 3),
        categories: tete(cats, 3).map((c) => ({ nom: (A.CAT_LABELS && A.CAT_LABELS[c.nom]) || c.nom, n: c.n })),
        articles: tete(arts, 3).filter((a) => a.n > 1),
        note: String(u.noteInterne || ''),
      };
    } catch (e) { profil = null; }
    return Object.assign({}, r, { profil, peutEcrire: !!(await ctx.droit('customers:edit')), peutSupprimer: !!(await ctx.droit('customers:delete')) });
  },
  // CLIENTÈLE 360 : tout ce que la boutique sait d'un client (clientele.js, mot pour mot). Lecture seule.
  'client:vue360': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await cliDroit(ctx))) return non('droit');
    try { return (await clients(ctx)).Clientele.vue360(String(id || '')); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  // La NOTE INTERNE : vue du personnel seulement, 500 caractères au plus.
  'client:note': async (ctx, id, texte) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('customers:edit'))) return non('droit');
    const u = utilisateur(ctx, String(id || ''));
    if (!u) return non('introuvable');
    const note = String(texte == null ? '' : texte).replace(/\s+$/, '').slice(0, 500);
    F.clientMaj(ctx, u.id, { noteInterne: note });
    return (await verdictCli(ctx, u.id)) || { ok: true, note };
  },
  'client:ecrire': async (ctx, id, saisie) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('customers:edit'))) return non('droit');
    const g = await tenir(ctx, id); if (g) return g;   // le MÊME verrou que l'écran du site
    try { return await (await clients(ctx))._clientEcrire(String(id || ''), saisie || {}) || non('echec'); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  'client:etat': async (ctx, id, actif) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('customers:edit'))) return non('droit');
    const u = utilisateur(ctx, String(id || ''));
    if (!u) return non('introuvable');
    F.clientMaj(ctx, u.id, { active: !!actif });
    return (await verdictCli(ctx, u.id)) || { ok: true, actif: !!actif };
  },
  // La corbeille conserve tout (restaurable).
  'client:corbeille': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('customers:delete'))) return non('droit');
    const u = utilisateur(ctx, String(id || ''));
    if (!u) return non('introuvable');
    (await clients(ctx)).DB.softDeleteUser(u.id);
    return (await verdictCli(ctx, u.id)) || { ok: true };
  },
  'client:restaurer': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('customers:edit'))) return non('droit');
    const u = utilisateur(ctx, String(id || ''));
    if (!u) return non('introuvable');
    (await clients(ctx)).DB.restoreUser(u.id);
    return (await verdictCli(ctx, u.id)) || { ok: true };
  },
  // La purge exige corbeille + ZÉRO commande (6 ans d'obligation fiscale), et passe par le NUAGE D'ABORD.
  'client:purger': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('customers:delete'))) return non('droit');
    const A = await clients(ctx);
    const u = utilisateur(ctx, String(id || ''));
    if (!u) return non('introuvable');
    if (!u.deleted) return non('pas_en_corbeille');
    const nc = (x) => String(x || '').trim().toLowerCase();
    const ce = nc(u.email);
    const nb = A.DB.getOrders().filter((o) => o.userId === u.id || (ce && o.shipping && nc(o.shipping.email) === ce)).length;
    if (nb > 0) return { ok: false, motif: 'commandes_presentes', nb };
    try {
      await ECR.fiable(ctx, 'remove', { table: 'users', id: u.id }, 'table users').catch((e) => { if (ECR.estVerrou(e)) ECR.avisVerrou(ctx, 'users', e); throw e; });
      A.DB.saveUsers(A.DB.getUsers().filter((x) => x.id !== u.id));
      return { ok: true };
    } catch (e) { return { ok: false, motif: 'refus_serveur', detail: String((e && e.message) || e) }; }
  },
  // L'état de compte : sa fenêtre le MONTRE ; sans elle, la page l'imprime.
  'client:etatCompte': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await cliDroit(ctx))) return non('droit');
    if (ctx.effets && ctx.effets.ouvrirFenetre) {
      const f = await ctx.effets.ouvrirFenetre('etatcompte', String(id || ''));
      if (!f || f.ok !== false) return { ok: true, fenetre: true };
    }
    if (!ctx.effets || !ctx.effets.etatCompteImprimer) return non('indisponible');
    return ctx.effets.etatCompteImprimer(String(id || ''));
  },
};
