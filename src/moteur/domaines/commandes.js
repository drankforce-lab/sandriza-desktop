'use strict';
/* ══ LE DOMAINE COMMANDES (étape 4) — RÉÉCRIT d'après pont.js commandes* / commande* et admin.js ══
   Lot 1 : les listes (Commandes / Expéditions : tri, filtres, tuiles, page), le détail (articles moins les
   remboursements, taxes AUX TAUX FIGÉS de la commande, frais retenus, chronologie, droits), la préparation (articles à
   scanner, avancement gardé, commande suivante), le scan, le risque, et l'ouverture des fenêtres.
   ⚠ LES CADENAS (« En traitement par… ») viennent du sondage temps réel de la PAGE (TursoDB.lockList : il applique
   aussi les changements des autres postes et remet les messages) : on le lui demande (effet), on ne le double pas. */
const { non } = require('../outils');
const D = require('../donnees');
const SD = require('../site-data');
const A = require('../argent');
const F = require('../fiches');
const PE = require('../produits-ecriture');
const ECR = require('../ecritures');
const RB = require('../remboursement');

const liste = (mg, k) => { try { const v = JSON.parse(mg.get(k)); return Array.isArray(v) ? v : (v || []); } catch (e) { return []; } };
const commandes = (mg) => liste(mg, 'elg_orders');
const commande = (mg, id) => commandes(mg).find((o) => o.id === id);
const factures = (mg) => liste(mg, 'elg_invoices');
const remboursementsDe = (mg, id) => liste(mg, 'elg_refunds').filter((r) => r.orderId === id);
const client = (mg, id) => A.clients(mg).find((u) => u.id === id);
const cmdDroit = async (ctx) => (await ctx.droit('orders')) || (await ctx.droit('orders:edit')) || (await ctx.droit('shipping'));
// admin.js ORDER_STATUS / ORDER_STATUS_PONT : les sept statuts, et les années d'expédition (ou de livraison).
const ORDER_STATUS = { pending: 'En attente', confirmed: 'Confirmée', preparing: 'En préparation', verification: 'Vérification', shipped: 'En livraison', delivered: 'Livrée', cancelled: 'Annulée' };
const anDe = (o) => {
  const d = (o.status === 'delivered' ? (o.deliveredAt || o.shippedAt) : o.shippedAt) || o.createdAt;
  if (!d) return null;
  const dt = new Date(String(d).length === 10 ? d + 'T12:00:00' : d);
  return isNaN(dt) ? null : dt.getFullYear();
};
function statutsPont(ctx) {
  let orders = [];
  try { orders = commandes(ctx.magasin).filter((o) => o && !o.archived); } catch (e) { orders = []; }
  const annees = [...new Set(orders.filter((o) => o.status === 'shipped' || o.status === 'delivered').map(anDe).filter(Boolean))].sort((a, b) => b - a);
  return { statuts: Object.entries(ORDER_STATUS).map(([cle, libelle]) => ({ cle, libelle })), annees };
}
// pont.js _verrouNom : prénom.initiale (staff_users), sinon le repli.
function verrouNom(ctx, staffId, repli) {
  try {
    const l = JSON.parse(ctx.magasin.get('elg_staff_users') || '[]');
    const s = (Array.isArray(l) ? l : []).find((x) => x && x.id === staffId);
    if (s) return require('../auteur').nomAffiche(s, repli);
  } catch (e) {}
  return require('../auteur').nomAffiche(null, repli);
}
// Les cadenas de la page (lock_list, sondage temps réel). Une panne ne prive personne de sa liste.
const verrousPage = async (ctx, scopes) => {
  if (!ctx.effets || !ctx.effets.lockList) return [];
  const l = await ctx.effets.lockList(scopes);
  if (l && l.erreur) throw new Error(l.erreur);
  return Array.isArray(l) ? l : [];
};
async function ouvrir(ctx, quoi, id) {
  if (!ctx.effets || !ctx.effets.ouvrirFenetre) return non('indisponible');
  const r = await ctx.effets.ouvrirFenetre(quoi, String(id || ''));
  return (r && r.ok === false) ? non(r.motif || 'echec') : { ok: true };
}
// La file de préparation : prioritaires d'abord, puis la plus ancienne ; jamais celle qu'on finit, ni une tenue ailleurs.
const FILE_PREP_STATUTS = ['pending', 'confirmed', 'preparing', 'verification'];
async function filePreparation(ctx, apres, frais) {
  let tenues = {};
  try {
    const s = await ctx.session();
    const l = frais ? await verrousPage(ctx, ['orders']) : null;
    (Array.isArray(l) ? l : []).forEach((v) => { if (v && v.id != null && !(s && String(v.staffId) === String(s.id))) tenues[String(v.id)] = 1; });
  } catch (e) { tenues = {}; }
  const ts = (o) => { const t = new Date(o && o.createdAt).getTime(); return isNaN(t) ? 0 : t; };
  const file = commandes(ctx.magasin).filter((x) => x && !x.archived && x.id !== apres && FILE_PREP_STATUTS.includes(x.status) && !tenues[String(x.id)])
    .sort((a, b) => ((b.priorityShipping ? 1 : 0) - (a.priorityShipping ? 1 : 0)) || (ts(a) - ts(b)));
  return { file, premiere: file[0] || null };
}
// Les quantités remboursées par article (hors remboursements de frais).
const rembourses = (ctx, id) => {
  const r = {};
  try {
    remboursementsDe(ctx.magasin, String(id || '')).filter((x) => x.type !== 'fees_refund').forEach((x) => (x.items || []).forEach((ri) => {
      const k = ri.productId + '-' + ri.size + '-' + ri.color; r[k] = (r[k] || 0) + (parseInt(ri.qty, 10) || 0); }));
  } catch (e) {}
  return r;
};
// Le risque : réservé à « orders:edit » ; une vente au comptoir n'a pas de note.
async function rqGarde(ctx, id) {
  if (!(await ctx.session())) return [non('session')];
  if (!(await ctx.droit('orders:edit'))) return [non('droit')];
  let o = null;
  try { o = commande(ctx.magasin, String(id || '')) || null; } catch (e) { o = null; }
  if (!o) return [non('introuvable')];
  return [null, o];
}
const appelRisque = async (ctx, op, p) => {
  try { return await ctx.turso(op, p); }
  catch (e) { return { ok: false, motif: (e && (e.status === 401 || e.status === 403)) ? 'droit' : 'reseau' }; }
};

// ── Lot 2 : les aides des écritures ──
const STATUS_ORDER = ['pending', 'confirmed', 'preparing', 'verification', 'shipped', 'delivered'];
const journal = (ctx, texte, extra) => { try { if (ctx.effets && ctx.effets.journalPersonnel) ctx.effets.journalPersonnel('action', texte, extra || {}); } catch (e) {} };
// admin.js _deleteOrderLabel : l'étiquette conservée retirée du stockage, puis oubliée par la commande.
function effacerEtiquette(ctx, id) {
  const o = commande(ctx.magasin, id);
  if (!o) return;
  if (o.labelR2Url) PE.effacerObjet(ctx, o.labelR2Url).catch(() => {});
  if (o.labelR2Url || o.cpLabelPdf) F.commandeMaj(ctx, id, { labelR2Url: null, cpLabelPdf: null });
}
// admin.js _sendDeliveryEmail : une seule fois, si la catégorie « livraison » n'est pas coupée ; rédigé par le serveur.
async function courrielLivraison(ctx, id) {
  const o = commande(ctx.magasin, id);
  if (!o || o.deliveryEmailSent) return;
  if (!(o.shipping && o.shipping.email)) return;
  let ctl = {}; try { ctl = JSON.parse(ctx.magasin.get('elg_email_controls') || '{}') || {}; } catch (e) { ctl = {}; }
  if (ctl.delivery === false) return;
  try {
    const r = await ctx.post('courriel-boutique.php', { session: Promise.resolve(ctx.jeton()).then((j) => j || null), type: 'livraison', orderId: id });
    const d = r.json || {};
    if (!r.httpOk || d.ok === false) return;
    if (d.skipped) return false;
    F.commandeMaj(ctx, id, { deliveryEmailSent: true });
    return true;
  } catch (e) {}
}
// pont.js commandeVerifEcrire / _verifQui
async function verifEcrire(ctx, id, comptes) {
  if (!(await ctx.session())) return non('session');
  if (!(await ctx.droit('orders:edit'))) return non('droit');
  const o = commande(ctx.magasin, String(id || '')) || null;
  if (!o) return non('introuvable');
  if (['shipped', 'delivered', 'cancelled'].includes(o.status)) return non('deja_expediee');
  const propre = {};
  Object.keys((comptes && typeof comptes === 'object') ? comptes : {}).slice(0, 200).forEach((k) => {
    const n = Math.max(0, Math.min(999, parseInt(comptes[k], 10) || 0));
    if (n > 0) propre[String(k).slice(0, 300)] = n;
  });
  let qui = '';
  try { const s = ctx.staff && ctx.staff(); qui = s ? String(s.username || s.name || s.email || '') : ''; } catch (e) { qui = ''; }
  const verifScan = Object.keys(propre).length ? { comptes: propre, par: qui, au: new Date(ctx.maintenant()).toISOString() } : null;
  try { F.commandeMaj(ctx, o.id, { verifScan }); } catch (e) { return non('echec'); }
  return { ok: true, au: verifScan ? verifScan.au : '' };
}

// ── Lot 3 : la suppression, la corbeille (data.js deleteOrder, corbeille*, syncPrivateList ; admin.js _commandeSupprimer*) ──
const CORB = 'elg_orders_corbeille';
const fmt = (n) => parseFloat(n || 0).toFixed(2) + ' $';
const lireCle = (ctx, k) => { try { const v = JSON.parse(ctx.magasin.get(k) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const corbeille = (ctx) => lireCle(ctx, CORB);
const corbeillePoser = (ctx, l) => ctx.magasin.set(CORB, JSON.stringify(l));
const credits = (ctx) => lireCle(ctx, 'elg_store_credits');
let derniereListe = '';
const refusTexte = (e) => (ECR.refusLisible(e) || String((e && e.message) || e || 'inconnu')).slice(0, 300);
async function configEntree(ctx, cle, id, valeur) {                  // TursoDB.configEntree
  try { await ECR.fiable(ctx, 'config_entree', { key: cle, id: String(id), valeur: valeur === undefined ? null : valeur }, 'liste : ' + cle); derniereListe = ''; return true; }
  catch (e) { derniereListe = refusTexte(e); return false; }
}
async function listeEcrire(ctx, op, params, cle) {                    // configListUpsert / configListRemove
  try { await ECR.fiable(ctx, op, params, 'liste : ' + cle); derniereListe = ''; return true; }
  catch (e) { derniereListe = refusTexte(e); return false; }
}
// TursoDB.syncPrivateList : la liste locale posée sans synchro, puis chaque entrée changée ou retirée part seule.
function listePrivee(ctx, cleLocale, cleServeur, liste) {
  const arr = Array.isArray(liste) ? liste : [];
  const avant = {};
  lireCle(ctx, cleLocale).forEach((x) => { if (x && x.id) avant[x.id] = JSON.stringify(x); });
  ctx.magasin.set(cleLocale, JSON.stringify(arr));
  const ecr = [], gardes = new Set();
  arr.forEach((x) => {
    if (!x || !x.id) return;
    gardes.add(x.id);
    if (avant[x.id] === undefined || avant[x.id] !== JSON.stringify(x)) ecr.push(listeEcrire(ctx, 'config_list_upsert', { key: cleServeur, item: x, position: 'append' }, cleServeur));
  });
  Object.keys(avant).forEach((id) => { if (!gardes.has(id)) ecr.push(listeEcrire(ctx, 'config_list_remove', { key: cleServeur, id }, cleServeur)); });
  return Promise.all(ecr).then((rs) => rs.every((r) => r !== false)).catch(() => false);
}
// TursoDB.remove : un verrou d'un collègue est DIT
const retirer = (ctx, table, id) => ECR.fiable(ctx, 'remove', { table, id }, 'table ' + table).catch((e) => { if (ECR.estVerrou(e)) ECR.avisVerrou(ctx, table, e); throw e; });
const PAS_PRETE = 'corbeille pas encore chargée sur ce poste — réessayez dans un instant';
// data.js corbeillePrete / corbeilleAssurer : la corbeille n'est pas publique ; tant que la configuration privée n'est pas
// chargée, écrire c'est écraser celle du nuage — on recharge une fois, sinon on refuse.
async function corbeilleAssurer(ctx) {
  if (ctx.magasin.configPriveeChargee !== false) return true;
  try { ctx.magasin.appliquerConfigPrivee(await ctx.turso('admin_private_config', {})); } catch (e) {}
  return ctx.magasin.configPriveeChargee !== false;
}
const nomComplet = (s) => {
  if (!s) return '';
  const propre = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  let p = propre(s.firstName), n = propre(s.lastName);
  if (!p && !n) { const aff = propre(s.name || s.nom || ''); if (aff) { const i = aff.indexOf(' '); p = i < 0 ? aff : aff.slice(0, i); n = i < 0 ? '' : aff.slice(i + 1); } }
  return (p + ' ' + n).trim() || String(s.email || '');
};
function rembourseAvant(ctx, id) {
  const r = remboursementsDe(ctx.magasin, id);
  const articles = r.filter((x) => x.type !== 'fees_refund').reduce((s, x) => s + (x.total || 0), 0);
  return { r, articles };
}
// data.js deleteOrder : le DOSSIER d'abord (au serveur, on attend son oui), la cascade ensuite, puis les pièces.
async function supprimerCommande(ctx, id, contexte) {
  if (!(await corbeilleAssurer(ctx))) return { ok: false, error: 'corbeille', detail: PAS_PRETE };
  const order = commande(ctx.magasin, id);
  if (!order) return { ok: false, error: 'not_found' };
  const cx = contexte || {};
  const lieeA = (i) => (order.invoiceId && i.id === order.invoiceId) || (i.orderId && i.orderId === id) || (order.orderNumber && i.orderNumber && i.orderNumber === order.orderNumber);
  const _factures = factures(ctx.magasin).filter(lieeA);
  const _remb = remboursementsDe(ctx.magasin, id);
  const rIds = new Set(_remb.map((r) => r.id));
  const _rembAvant = new Set(rIds);
  const tousCredits = credits(ctx);
  const _creditsNes = tousCredits.filter((c) => rIds.has(c.refundId));
  const _creditsUtil = tousCredits.filter((c) => !rIds.has(c.refundId) && (c.usages || []).some((u) => u.orderId === id));
  const _billets = lireCle(ctx, 'elg_support_tickets').filter((t) => t.orderId === id);
  const _retActifs = lireCle(ctx, 'elg_return_requests').filter((r) => r.orderId === id);
  const _retArch = lireCle(ctx, 'elg_return_requests_archive').filter((r) => r.orderId === id);
  const _clientAvant = order.userId ? (() => { const u = client(ctx.magasin, order.userId); return u ? { id: u.id, orders: u.orders, totalSpent: u.totalSpent } : null; })() : null;
  const dossier = {
    id: 'corb_' + ctx.maintenant().toString(36) + '_' + ctx.aleatoire().toString(36).slice(2, 8),
    orderId: id, orderNumber: order.orderNumber || '', supprimeeLe: new Date(ctx.maintenant()).toISOString(),
    parId: cx.parId || '', parNom: cx.parNom || '', parCourriel: cx.parCourriel || '', motif: cx.motif || '',
    commande: order, factures: _factures, remboursements: _remb, creditsNes: _creditsNes, creditsUtilises: _creditsUtil,
    billets: _billets, retoursActifs: _retActifs, retoursArchives: _retArch, client: _clientAvant,
    stock: Array.isArray(cx.stock) ? cx.stock : [], square: cx.square || null,
  };
  try {
    if (!(await configEntree(ctx, 'orders_corbeille', dossier.id, dossier))) return { ok: false, error: 'corbeille', detail: derniereListe || 'le serveur n’a pas reçu le dossier' };
    corbeillePoser(ctx, corbeille(ctx).concat([dossier]));
  } catch (e) { return { ok: false, error: 'corbeille', detail: String((e && e.message) || e) }; }
  /* (2026-12-02, sa demande) LE OUI DU SERVEUR AVANT TOUT GESTE : session, droit, verrou, gardien. Sans lui, rien
     n'est défait (points, stock, Square, facture, crédits) — avant, un refus n'arrivait qu'à la toute fin. */
  try { await ctx.turso('commande_suppression_reserver', { orderId: id }); }
  catch (e) {
    try { await configEntree(ctx, 'orders_corbeille', dossier.id, null); } catch (e2) {}
    corbeillePoser(ctx, corbeille(ctx).filter((x) => x.id !== dossier.id));
    const m = String((e && e.message) || e);
    const detail = /suppression_en_cours/.test(m) ? 'Suppression en cours par un autre utilisateur.'
      : /commande_introuvable/.test(m) ? 'Commande déjà supprimée par un autre utilisateur.'
      : /gardien|423|verrou/i.test(m)
      ? 'le gardien de sécurité a verrouillé le compte (trop de suppressions en peu de temps) — rien n’a été supprimé'
      : /unauthorized|401/i.test(m) ? 'votre session a été fermée par le serveur — reconnectez-vous ; rien n’a été supprimé'
      : 'le serveur a refusé la suppression (' + m + ') — rien n’a été supprimé';
    return { ok: false, error: 'cascade', detail };
  }
  let incomplet = '';
  if (typeof cx.cascade === 'function') {
    let ext = null;
    try { ext = await cx.cascade(); } catch (e) { ext = { abandon: true, motif: 'cascade', detail: String((e && e.message) || e) }; }
    if (ext && ext.abandon) {
      try { await configEntree(ctx, 'orders_corbeille', dossier.id, null); } catch (e) {}
      corbeillePoser(ctx, corbeille(ctx).filter((x) => x.id !== dossier.id));
      return { ok: false, error: ext.motif || 'cascade', detail: ext.detail || '' };
    }
    if (ext && Array.isArray(ext.stock)) dossier.stock = ext.stock;
    if (ext && ext.square) dossier.square = ext.square;
    _remb.splice(0, _remb.length, ...remboursementsDe(ctx.magasin, id));
    const r2 = new Set(_remb.map((r) => r.id));
    _creditsNes.splice(0, _creditsNes.length, ...credits(ctx).filter((c) => r2.has(c.refundId)));
    try { if (!(await configEntree(ctx, 'orders_corbeille', dossier.id, dossier))) incomplet = derniereListe || 'le serveur n’a pas pris le complément'; }
    catch (e) { incomplet = String((e && e.message) || e); }
    corbeillePoser(ctx, corbeille(ctx).map((x) => x.id === dossier.id ? dossier : x));
  }
  // 1. les factures liées (par lien direct ET par référence)
  {
    const invs = factures(ctx.magasin);
    const del = new Set(invs.filter(lieeA).map((i) => i.id));
    if (del.size) { ctx.magasin.set('elg_invoices', JSON.stringify(invs.filter((i) => !del.has(i.id)))); del.forEach((iid) => { retirer(ctx, 'invoices', iid).catch(() => {}); }); }
  }
  // 2. les crédits : nés ici → retirés ; dépensés ici → leur solde rendu
  // (2026-12-01, constat) LA FICHE DU REMBOURSEMENT SQUARE NÉE DE CETTE SUPPRESSION RESTE : le serveur l'écrit
  // « pour que l'argent rendu reste visible en comptabilité » — l'étape 3 l'effaçait aussitôt avec les autres. On garde
  // celles apparues pendant la cascade quand Square a bien été lancé (le dossier les porte aussi : la restauration la réécrit).
  const garderRemb = (r) => !_rembAvant.has(r.id) && !!(dossier.square && dossier.square.etat === 'initie');
  const rembs = remboursementsDe(ctx.magasin, id).filter((r) => !garderRemb(r));
  const rembIds = new Set(rembs.map((r) => r.id));
  const creditsRendus = [], creditsRates = [];
  const majCredits = credits(ctx).map((c) => {
    if (rembIds.has(c.refundId)) { retirer(ctx, 'store_credits', c.id).catch(() => {}); return null; }
    const ici = (c.usages || []).filter((u) => u.orderId === id);
    if (!ici.length) return c;
    const rendu = ici.reduce((s, u) => s + (u.amount || 0), 0);
    const maj = Object.assign({}, c, { remaining: parseFloat((c.remaining + rendu).toFixed(2)), usages: c.usages.filter((u) => u.orderId !== id) });
    // (2026-12-22, audit multi-poste) rendu PAR LE SERVEUR, sur le solde du moment : la fiche entière envoyée d'ici remettait ce que la cliente avait dépensé entre-temps
    creditsRendus.push(ECR.fiable(ctx, 'credit_rendre', { id: c.id, orderId: id }, 'crédit boutique ' + (c.creditNumber || c.id)).then((r) => (r && r.credit) || null, () => { creditsRates.push(c.creditNumber || c.id); return null; }));
    return maj;
  }).filter(Boolean);
  ECR.ecrireCle(ctx, 'elg_store_credits', JSON.stringify(majCredits));
  if (creditsRendus.length) {
    const vrais = new Map((await Promise.all(creditsRendus)).filter(Boolean).map((c) => [c.id, c]));
    if (vrais.size) ECR.ecrireCle(ctx, 'elg_store_credits', JSON.stringify(credits(ctx).map((c) => vrais.get(c.id) || c)));
    if (creditsRates.length) { try { ctx.avis('Le crédit ' + creditsRates.join(', ') + ' n’a pas été rendu au client : refus du serveur. Corrigez-le dans sa fiche.', 'error', 12000); } catch (e) {} }
  }
  // 3. les remboursements
  rembs.forEach((r) => { retirer(ctx, 'refunds', r.id).catch(() => {}); });
  ECR.ecrireCle(ctx, 'elg_refunds', JSON.stringify(lireCle(ctx, 'elg_refunds').filter((r) => r.orderId !== id || garderRemb(r))));
  // 4. les billets, puis les demandes de retour (actives et archivées) — leurs photos attendent la purge
  try { const t = lireCle(ctx, 'elg_support_tickets'); const k = t.filter((x) => x.orderId !== id); if (k.length !== t.length) listePrivee(ctx, 'elg_support_tickets', 'support_tickets', k); } catch (e) {}
  [['elg_return_requests', 'return_reqs'], ['elg_return_requests_archive', 'return_reqs_archive']].forEach(([lk, tk]) => {
    try { const a = lireCle(ctx, lk); if (!a.some((r) => r.orderId === id)) return; listePrivee(ctx, lk, tk, a.filter((r) => r.orderId !== id)); } catch (e) {}
  });
  // 5. la commande elle-même — on ATTEND le serveur
  ctx.magasin.set('elg_orders', JSON.stringify(commandes(ctx.magasin).filter((o) => o.id !== id)));
  try { await retirer(ctx, 'orders', id); }
  catch (e) { return { ok: false, error: e.message, corbeilleId: dossier.id }; }
  // 6. les compteurs de la cliente
  let clientApres = null;
  if (order.userId) {
    const reste = commandes(ctx.magasin).filter((o) => o.userId === order.userId);
    const tot = parseFloat(reste.reduce((s, o) => s + (o.total || 0), 0).toFixed(2));
    F.clientMaj(ctx, order.userId, { orders: reste.length, totalSpent: tot });
    clientApres = { orders: reste.length, totalSpent: tot };
  }
  const rapport = {
    corbeilleId: dossier.id, orderNumber: order.orderNumber || '', total: order.total || 0,
    retire: { commande: 1, factures: _factures.length, remboursements: _remb.length, creditsSupprimes: _creditsNes.length, billets: _billets.length,
      retoursActifs: _retActifs.length, retoursArchives: _retArch.length },
    rendu: {
      stock: (dossier.stock || []).reduce((s, m) => s + (m.quantite || 0), 0), lignesStock: (dossier.stock || []).length,
      creditsRecredites: _creditsUtil.length,
      montantRecredite: parseFloat(_creditsUtil.reduce((s, c) => s + (c.usages || []).filter((u) => u.orderId === id).reduce((t, u) => t + (u.amount || 0), 0), 0).toFixed(2)),
    },
    client: (_clientAvant && clientApres) ? { id: _clientAvant.id, avant: _clientAvant, apres: clientApres } : null,
    irreversible: (() => {
      const l = [], sq = dossier.square;
      if (sq && sq.etat === 'initie') l.push({ quoi: 'square', montant: sq.montant });
      if (sq && sq.etat === 'echec') l.push({ quoi: 'square_echec', detail: sq.detail });
      if (sq && sq.etat === 'reseau') l.push({ quoi: 'square_reseau', detail: sq.detail });
      if (incomplet) l.push({ quoi: 'dossier_incomplet', detail: incomplet });
      return l;
    })(),
  };
  return { ok: true, corbeilleId: dossier.id, rapport };
}
// data.js restaurerCommandeCorbeille : le serveur remet tout (corbeille_restaurer, tout-ou-rien) ; le miroir suit.
async function corbeilleServeur(ctx, cid) {                           // TursoDB.corbeilleRestaurer (un réessai sur panne réseau)
  for (let essai = 0; ; essai++) {
    try { return await ctx.turso('corbeille_restaurer', { id: String(cid || '') }); }
    catch (e) {
      const d = (e && e.data) || {};
      if ((!e || !e.status) && essai === 0) { await new Promise((r) => setTimeout(r, 900)); continue; }
      return { ok: false, motif: d.error || (e && e.message) || 'echec', statut: (e && e.status) || 0 };
    }
  }
}
async function restaurer(ctx, cid) {
  if (!(await corbeilleAssurer(ctx))) return { ok: false, error: 'corbeille', detail: PAS_PRETE };
  const d = corbeille(ctx).find((x) => x.id === cid);
  if (!d) return { ok: false, error: 'not_found' };
  if (commande(ctx.magasin, d.orderId)) return { ok: false, error: 'deja_presente' };
  const srv = await corbeilleServeur(ctx, cid);
  if (!srv || !srv.ok) {
    const m = (srv && srv.motif) || 'echec';
    if (m === 'introuvable') {
      corbeillePoser(ctx, corbeille(ctx).filter((x) => x.id !== cid));
      return { ok: false, error: 'introuvable', detail: 'Dossier déjà traité par un autre utilisateur. Liste actualisée.' };
    }
    if (m === 'deja_presente') return { ok: false, error: 'deja_presente' };
    return { ok: false, error: m, detail: m };
  }
  const rapport = { orderNumber: d.orderNumber, remis: {}, manque: [] };
  const sr = srv.rapport || null;
  ctx.magasin.set('elg_orders', JSON.stringify(commandes(ctx.magasin).filter((o) => o.id !== d.orderId).concat([srv.commande || d.commande])));
  rapport.remis.commande = 1;
  if ((d.factures || []).length) {
    const inv = factures(ctx.magasin), connus = new Set(inv.map((i) => i.id));
    const aj = d.factures.filter((f) => !connus.has(f.id));
    ctx.magasin.set('elg_invoices', JSON.stringify(inv.concat(aj)));
    rapport.remis.factures = aj.length;
  }
  if ((d.remboursements || []).length) {
    const r = lireCle(ctx, 'elg_refunds'), connus = new Set(r.map((x) => x.id));
    const aj = d.remboursements.filter((x) => !connus.has(x.id));
    ECR.ecrireCle(ctx, 'elg_refunds', JSON.stringify(r.concat(aj)));
    rapport.remis.remboursements = aj.length;
  }
  {
    const parId = new Map(credits(ctx).map((c) => [c.id, c]));
    let nes = 0, repris = 0;
    (d.creditsNes || []).forEach((c) => { if (!parId.has(c.id)) { parId.set(c.id, c); nes++; } });
    (d.creditsUtilises || []).forEach((c) => {
      const cur = parId.get(c.id); if (!cur) return;
      const ici = (c.usages || []).filter((u) => u.orderId === d.orderId);
      if (!ici.length || (cur.usages || []).some((u) => u.orderId === d.orderId)) return;
      const montant = ici.reduce((s, u) => s + (u.amount || 0), 0);
      parId.set(c.id, Object.assign({}, cur, { remaining: parseFloat(((cur.remaining || 0) - montant).toFixed(2)), usages: (cur.usages || []).concat(ici) }));
      repris++;
    });
    ECR.ecrireCle(ctx, 'elg_store_credits', JSON.stringify(Array.from(parId.values())));
    rapport.remis.creditsRecrees = nes; rapport.remis.creditsRepris = repris;
  }
  if (sr && sr.remis) Object.assign(rapport.remis, sr.remis);
  const remettre = (lk, liste) => {
    if (!liste || !liste.length) return 0;
    try {
      const arr = lireCle(ctx, lk), connus = new Set(arr.map((x) => x.id));
      const aj = liste.filter((x) => !connus.has(x.id));
      const tk = { elg_support_tickets: 'support_tickets', elg_return_requests: 'return_reqs', elg_return_requests_archive: 'return_reqs_archive' }[lk];
      if (aj.length) listePrivee(ctx, lk, tk, arr.concat(aj));
      return aj.length;
    } catch (e) { return 0; }
  };
  rapport.remis.billets = remettre('elg_support_tickets', d.billets);
  rapport.remis.retoursActifs = remettre('elg_return_requests', d.retoursActifs);
  rapport.remis.retoursArchives = remettre('elg_return_requests_archive', d.retoursArchives);
  let reprisStock = 0, lignes = 0, manquants = 0;
  const stSrv = (srv && srv.stock) || {};
  for (const m of (d.stock || [])) {
    const p = D.produit(ctx.magasin, m.productId);
    if (!p) { manquants++; continue; }
    if (stSrv[m.productId] && typeof stSrv[m.productId] === 'object') PE.produitLocal(ctx, m.productId, { stock: stSrv[m.productId] });
    else {
      const st = JSON.parse(JSON.stringify(p.stock || {})); const v = st[m.cle];
      const n = Math.max(0, ((v && typeof v === 'object') ? (parseInt(v.qty, 10) || 0) : (parseInt(v, 10) || 0)) - (m.quantite || 0));
      st[m.cle] = (v && typeof v === 'object') ? Object.assign({}, v, { qty: n }) : n;
      PE.produitLocal(ctx, m.productId, { stock: st });
    }
    reprisStock += (m.quantite || 0); lignes++;
  }
  rapport.remis.stock = sr && sr.remis ? (sr.remis.stock || 0) : reprisStock;
  rapport.remis.lignesStock = sr && sr.remis ? (sr.remis.lignesStock || 0) : lignes;
  if (manquants) rapport.manque.push({ quoi: 'produit_absent', nombre: manquants });
  if (sr && Array.isArray(sr.manque)) sr.manque.filter((x) => x && x.quoi !== 'produit_absent').forEach((x) => rapport.manque.push(x));
  if (d.commande && d.commande.userId) {
    const uid = d.commande.userId;
    const siennes = commandes(ctx.magasin).filter((o) => o.userId === uid);
    const tot = parseFloat(siennes.reduce((s, o) => s + (o.total || 0), 0).toFixed(2));
    F.clientMaj(ctx, uid, { orders: siennes.length, totalSpent: tot });
    rapport.remis.client = { id: uid, orders: siennes.length, totalSpent: tot };
  }
  const sq = d.square;
  if (sq && sq.etat === 'initie') rapport.manque.push({ quoi: 'square', montant: sq.montant });
  corbeillePoser(ctx, corbeille(ctx).filter((x) => x.id !== cid));
  return { ok: true, rapport };
}

/* (2026-12-08) LES PIÈCES D'UN ENSEMBLE : celles FIGÉES sur la ligne à l'achat (items[].ensemble) ; à défaut (commande
   passée avant le 2026-12-08), celles de la fiche. Rien sous deux pièces. */
function piecesEnsemble(ligne, p) {
  const l = Array.isArray(ligne && ligne.ensemble) ? ligne.ensemble : ((p && p.ensemble && Array.isArray(p.ensemble.pieces)) ? p.ensemble.pieces : []);
  const n = l.filter((x) => x && x.nom).map((x) => String(x.nom).slice(0, 60)).slice(0, 3);
  return n.length >= 2 ? n : [];
}
module.exports = {
  'commandes:contexte': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await cmdDroit(ctx))) return non('droit');
    return Object.assign({ ok: true, peutEditer: !!(await ctx.droit('orders:edit')), peutExpedier: !!(await ctx.droit('shipping:edit')),
      peutSupprimer: !!(await ctx.droit('orders:delete')) }, statutsPont(ctx));
  },
  /* Une seule opération pour les deux listes : « Commandes » (en cours, annulées comprises) et « Expéditions » (parti ou
     arrivé). Tuiles comptées AVANT recherche et filtres ; prioritaires non traitées sur la liste entière ; ventes
     manuelles prises partout ; la page seule voyage. */
  'commandes:liste': async (ctx, mode, filtre) => {
    if (!(await ctx.session())) return non('session');
    if (!(await cmdDroit(ctx))) return non('droit');
    const st = ctx.etat.cmdListe || (ctx.etat.cmdListe = { v: {}, t: 0 });
    let verrous = {}, duCache = false;
    try {
      if (st.t && ctx.maintenant() - st.t < 2000) { verrous = st.v || {}; duCache = true; }
      const l = duCache ? null : await verrousPage(ctx, ['orders']);
      (l || []).forEach((v) => { if (!v || !v.id) return; verrous[String(v.id)] = verrouNom(ctx, v.staffId, v.staffName || ''); });
      if (!duCache) { st.v = verrous; st.t = ctx.maintenant(); }
    } catch (e) { if (!duCache) verrous = {}; }
    const f = (filtre && typeof filtre === 'object') ? filtre : {};
    let tous = [];
    try { tous = commandes(ctx.magasin).filter((o) => o && !o.archived); } catch (e) { tous = []; }
    tous.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const expedition = String(mode || '') === 'expeditions';
    let vue = expedition ? tous.filter((o) => o.status === 'shipped' || o.status === 'delivered') : tous.filter((o) => o.status !== 'shipped' && o.status !== 'delivered');
    const compteStatuts = {};
    let etiquettesPretes = 0, valeurTotale = 0;
    vue.forEach((o) => {
      const s = o.status || '';
      compteStatuts[s] = (compteStatuts[s] || 0) + 1;
      valeurTotale += Number(o.total) || 0;
      if ((o.labelR2Url || o.cpLabelPdf) && s !== 'shipped' && s !== 'delivered') etiquettesPretes++;
    });
    const tuiles = { compteStatuts, etiquettesPretes, valeurTotale: Math.round(valeurTotale * 100) / 100, nombre: vue.length };
    const prioritairesNonTraitees = tous.filter((o) => o.priorityShipping && ['pending', 'confirmed', 'preparing', 'verification'].indexOf(o.status) >= 0).length;
    if (f.prioritaires) vue = vue.filter((o) => !!o.priorityShipping);
    if (f.manuelles) vue = tous.filter((o) => !!o.posSale && (!f.prioritaires || o.priorityShipping));
    const statuts = Array.isArray(f.statuts) ? f.statuts.filter(Boolean) : [];
    if (statuts.length) vue = vue.filter((o) => statuts.indexOf(o.status) >= 0);
    const annee = String(f.annee || '');
    if (annee && annee !== 'all') vue = vue.filter((o) => { const a = anDe(o); return a != null && String(a) === annee; });
    const q = String(f.q || '').trim().toLowerCase();
    if (q.length >= 3) {
      vue = vue.filter((o) => {
        const nom = [o.shipping && o.shipping.firstName, o.shipping && o.shipping.lastName].filter(Boolean).join(' ');
        return String(o.orderNumber || '').toLowerCase().indexOf(q) >= 0 || String(nom).toLowerCase().indexOf(q) >= 0
          || String(o.email || '').toLowerCase().indexOf(q) >= 0 || String(o.trackingNumber || '').toLowerCase().indexOf(q) >= 0;
      });
    }
    const parPage = Math.max(5, Math.min(200, parseInt(f.parPage, 10) || 20));
    const total = vue.length;
    const pages = Math.max(1, Math.ceil(total / parPage));
    let page = parseInt(f.page, 10) || 0;
    if (page > pages - 1) page = pages - 1;
    if (page < 0) page = 0;
    const facParCmd = {};
    try { factures(ctx.magasin).forEach((v) => { if (!v || v.archived) return;
      if (v.orderId && !facParCmd['i:' + v.orderId]) facParCmd['i:' + v.orderId] = v;
      if (v.orderNumber && !facParCmd['n:' + v.orderNumber]) facParCmd['n:' + v.orderNumber] = v; }); } catch (e) {}
    const verifiee = (o) => {
      try {
        const vs = o.verifScan;
        if (!vs || typeof vs !== 'object' || !vs.comptes) return false;
        const remb = rembourses(ctx, o.id);
        const dus = (o.items || []).map((x) => ({ cle: [x.productId || '', x.size || '', x.color || ''].join('|'),
          q: Math.max(0, (parseInt(x.quantity, 10) || 1) - (remb[x.productId + '-' + x.size + '-' + x.color] || 0)) })).filter((x) => x.q > 0);
        return dus.length > 0 && dus.every((x) => (parseInt(vs.comptes[x.cle], 10) || 0) >= x.q);
      } catch (e) { return false; }
    };
    const facDe = (o) => {
      if (o.invoiceId) { const v = factures(ctx.magasin).find((i) => i.id === o.invoiceId); if (v) return v; }
      return facParCmd['i:' + o.id] || (o.orderNumber ? facParCmd['n:' + o.orderNumber] : null) || null;
    };
    const lignes = vue.slice(page * parPage, page * parPage + parPage).map((o) => ({
      id: o.id, numero: o.orderNumber || '', prioritaire: !!o.priorityShipping, manuelle: !!o.posSale, tiktok: o.canal === 'tiktok',
      date: o.createdAt || '',
      client: [o.shipping && o.shipping.firstName, o.shipping && o.shipping.lastName].filter(Boolean).join(' ') || o.email || '—',
      ville: (o.shipping && o.shipping.address && o.shipping.address.city) || '',
      total: Number(o.total) || 0, statut: o.status || '', transporteur: o.carrier || '', suivi: o.trackingNumber || '',
      articles: (o.items || []).length, aUneEtiquette: !!(o.labelR2Url || o.cpLabelPdf),
      factureId: (facDe(o) || {}).id || '', numeroFacture: (facDe(o) || {}).invoiceNumber || '',
      verifiee: !!(o.verifScan && verifiee(o)),
      enTraitement: verrous[String(o.id)] !== undefined, par: verrous[String(o.id)] || '',
    }));
    return { ok: true, mode: expedition ? 'expeditions' : 'commandes', prioritairesNonTraitees, total, page, pages, parPage, lignes, tuiles };
  },
  // Le statut de quelques commandes (500 au plus) — pour le balayage des vignettes temporaires.
  'commandes:statuts': async (ctx, ids) => {
    if (!(await ctx.session())) return non('session');
    if (!(await cmdDroit(ctx))) return non('droit');
    const statuts = {};
    (Array.isArray(ids) ? ids : []).slice(0, 500).forEach((i) => { const o = commande(ctx.magasin, String(i || '')); statuts[String(i)] = o ? String(o.status || '') : 'absente'; });
    return { ok: true, statuts };
  },
  /* Le détail : les montants sortent d'ici (taxes aux taux FIGÉS de la commande), la fenêtre n'en calcule aucun. */
  'commandes:detail': async (ctx, id) => {
    const prods = {}; try { D.produits(ctx.magasin).forEach((p) => { if (p && p.id != null) prods[p.id] = p; }); } catch (e) {}
    if (!(await ctx.session())) return non('session');
    if (!(await cmdDroit(ctx))) return non('droit');
    const o = commande(ctx.magasin, String(id || '')) || null;
    if (!o) return non('introuvable');
    let refunds = [];
    try { refunds = remboursementsDe(ctx.magasin, o.id) || []; } catch (e) { refunds = []; }
    const refundedQtys = {};
    refunds.forEach((r) => (r.items || []).forEach((ri) => { const k = ri.productId + '-' + ri.size + '-' + ri.color; refundedQtys[k] = (refundedQtys[k] || 0) + (ri.qty || 0); }));
    const refundTotal = refunds.reduce((s2, r) => s2 + (r.total || 0), 0);
    const articleRefundTotal = refunds.filter((r) => r.type !== 'fees_refund').reduce((s2, r) => s2 + (r.total || 0), 0);
    const notShipped = ['pending', 'confirmed', 'preparing', 'verification'].indexOf(o.status) >= 0;
    const maxRefundable = notShipped ? (o.total || 0) : Math.max(0, (o.total || 0) - (o.shippingCost || 0));
    const isFullyRefunded = refunds.length > 0 && Math.round(articleRefundTotal * 100) >= Math.round(maxRefundable * 100);
    const canRefund = !isFullyRefunded && ['confirmed', 'preparing', 'verification', 'shipped', 'delivered'].indexOf(o.status) >= 0;
    const totalRetenus = parseFloat(refunds.filter((r) => r.retainFees && r.sqFee > 0 && r.type !== 'fees_refund').reduce((s2, r) => s2 + r.sqFee, 0).toFixed(2));
    const fraisRembourses = parseFloat(refunds.filter((r) => r.type === 'fees_refund').reduce((s2, r) => s2 + (r.total || 0), 0).toFixed(2));
    const fraisRestants = parseFloat(Math.max(0, totalRetenus - fraisRembourses).toFixed(2));
    let taxes = [];
    try { taxes = (A.moteursTaxes(ctx).Tax.linesForOrder(o) || []).map((tl) => ({ nom: tl.name, taux: tl.rate || 0, montant: tl.amount || 0 })); } catch (e) { taxes = []; }
    let statuts = [];
    try { statuts = statutsPont(ctx).statuts || []; } catch (e) { statuts = []; }
    const sh = o.shipping || {}, ad = sh.address || {};
    const u = o.userId ? client(ctx.magasin, o.userId) : null;
    const droitEdit = !!(await ctx.droit('orders:edit')), droitRemb = !!(await ctx.droit('refunds:add'));
    return {
      ok: true,
      commande: {
        id: o.id, numero: o.orderNumber || o.id, statut: o.status, creeLe: o.createdAt || '', livreLe: o.deliveredAt || '',
        prioritaire: !!o.priorityShipping, notes: o.notes || '', manuelle: !!o.posSale,
        tiktok: o.canal === 'tiktok', venteFinale: !!o.venteFinale, encanPseudo: (o.encan && o.encan.pseudo) || '',
        paiementSquare: o.squarePaymentId || '', afterpay: o.paymentMethod === 'afterpay',
        paiementVerifie: (o.paiementVerifie && typeof o.paiementVerifie === 'object') ? o.paiementVerifie : null,
        attentePaiement: !!o.attentePaiement, remboursementAVerifier: o.remboursementAVerifier || null,
        annulationMotif: String(o.cancelReason || ''), membre: !!o.userId, aFacture: !!o.invoiceId,
        suivi: o.trackingNumber || '', suiviStatut: o.trackingStatus || '', suiviVerifieLe: o.trackingCheckedAt || '',
        chronologie: (() => {
          const L = [];
          const pose = (code, le, detail) => { if (le && !isNaN(new Date(le).getTime())) L.push({ code, le: String(le), detail: detail || '' }); };
          pose('passee', o.createdAt, o.posSale ? 'comptoir' : (o.canal === 'tiktok' ? 'tiktok' : ''));
          pose('etiquette', o.labelGeneratedAt, o.carrier || '');
          pose('ramassage', o.pickupRequestedAt);
          pose('expediee', o.shippedAt, o.trackingNumber || '');
          pose('livree', o.deliveredAt);
          pose('terminee', o.completedAt, o.completedBy || '');
          refunds.forEach((r) => pose('remboursement', r.createdAt, (r.refundNumber || '') + '|' + (r.total || 0)));
          pose('archivee', o.archivedAt);
          return L.sort((a, b) => new Date(a.le) - new Date(b.le));
        })(),
        client: { nom: ((sh.firstName || '') + ' ' + (sh.lastName || '')).trim(), entreprise: sh.company || '', courriel: sh.email || '', tel: sh.phone || '' },
        compte: u ? { id: u.id, nom: ((u.firstName || '') + ' ' + (u.lastName || '')).trim(), courriel: u.email || '' } : null,
        adresse: { rue: ad.street || '', ville: ad.city || '', province: ad.province || '', cp: ad.postalCode || '' },
      },
      articles: (o.items || []).map((i) => ({
        nom: i.name || '', taille: i.size || '', couleur: i.color || '',
        ensemble: piecesEnsemble(i, prods[i.productId]),
        image: String(i.image || ((prods[i.productId] || {}).image) || ''),
        qte: i.quantity || 1, montant: (i.subtotal != null ? i.subtotal : (i.price || 0) * (i.quantity || 1)),
        rembourseQte: refundedQtys[i.productId + '-' + i.size + '-' + i.color] || 0,
      })),
      totaux: {
        sousTotal: o.subtotal || 0, taxes,
        livraison: o.shippingCost > 0 ? parseFloat(((o.shippingCost || 0) - ((o.priorityShipping ? o.priorityCost : 0) || 0)).toFixed(2)) : 0,
        prioritaire: (o.priorityShipping && o.priorityCost > 0) ? o.priorityCost : 0,
        coupon: o.couponDiscount || 0, total: o.total || 0,
        rabaisAuto: o.posSale ? 0 : (+o.autoDiscount || 0),
        rabaisComptoir: o.posSale ? (+(o.posDiscount && o.posDiscount.montant) || Math.max(0, (+o.discount || 0) - (+o.couponDiscount || 0))) : 0,
        carteCadeau: +o.gcDeducted || 0, credit: +o.creditDeducted || 0, points: +(o.pointsDeduits || o.pointsValeurDemandee || 0),
      },
      remboursements: {
        lignes: refunds.map((r) => ({ numero: r.refundNumber || '', date: r.createdAt || '',
          type: r.type === 'fees_refund' ? 'Frais de service' : r.type === 'credit' ? 'Crédit boutique' : 'Moyen original',
          montant: r.total || 0, fraisRetenus: (r.retainFees && r.sqFee > 0 && r.type !== 'fees_refund') ? r.sqFee : 0 })),
        total: parseFloat(refundTotal.toFixed(2)), complet: isFullyRefunded, fraisRetenus: totalRetenus, fraisRembourses, fraisRestants,
      },
      statuts,
      droits: {
        statut: droitEdit, supprimer: !!(await ctx.droit('orders:delete')),
        rembourser: canRefund && droitRemb, frais: fraisRestants >= 0.01 && !!o.squarePaymentId && droitRemb,
        bon: o.status === 'preparing' && droitEdit, lier: droitEdit,
      },
    };
  },
  // ── les fenêtres ──
  'commandes:preparer': async (ctx, id) => { if (!(await ctx.session())) return non('session'); if (!(await ctx.droit('orders:edit'))) return non('droit'); return ouvrir(ctx, 'commande', id); },
  'commandes:expedier': async (ctx, id) => { if (!(await ctx.session())) return non('session'); if (!(await ctx.droit('shipping:edit'))) return non('droit'); return ouvrir(ctx, 'expedition', id); },
  'commandes:ouvrirDetail': async (ctx, id) => { if (!(await ctx.session())) return non('session'); if (!(await cmdDroit(ctx))) return non('droit'); return ouvrir(ctx, 'commande-detail', id); },
  'commandes:rembourser': async (ctx, id) => { if (!(await ctx.session())) return non('session'); if (!(await ctx.droit('refunds:add'))) return non('droit'); return ouvrir(ctx, 'remboursement', id); },
  'commandes:facture': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await cmdDroit(ctx))) return non('droit');
    const o = commande(ctx.magasin, String(id || '')) || null;
    if (!o) return non('introuvable');
    if (!o.invoiceId) return non('sans_facture');
    return ouvrir(ctx, 'facture', o.invoiceId);
  },
  // La commande SUIVANTE à préparer (les verrous relus au moment du geste), ouverte.
  'commandes:fileSuivante': async (ctx, apres) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders:edit'))) return non('droit');
    let r;
    try { r = await filePreparation(ctx, String(apres || ''), true); } catch (e) { return non('echec'); }
    if (!r.premiere) return { ok: true, vide: true, reste: 0 };
    const o = await ouvrir(ctx, 'commande', r.premiere.id);
    if (o && o.ok === false) return o;
    return { ok: true, id: r.premiere.id, numero: r.premiere.orderNumber || '', reste: r.file.length };
  },
  /* LA PRÉPARATION : ce qu'il faut pour préparer un colis, rien de plus (ni paiement, ni marge) ; les quantités
     remboursées déduites ; l'avancement du scan gardé sur la commande ; la commande suivante. */
  'commande:lire': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders'))) return non('droit');
    const o = commande(ctx.magasin, String(id || '')) || null;
    if (!o) return non('introuvable');
    const rembourse = rembourses(ctx, id);
    const httpsOk = (u) => (/^https:\/\//i.test(String(u || '')) && String(u).length < 2048) ? String(u) : '';
    const aides = SD.aides(ctx.magasin);
    const articles = (o.items || []).map((a, i) => {
      const p = D.produit(ctx.magasin, a.productId) || null;
      let sku = a.sku || '';
      try { if (!sku && p && p.sku) sku = aides.variantSku(p, a.size, a.color) || ''; } catch (e) {}
      return {
        rang: i, cle: [a.productId || '', a.size || '', a.color || ''].join('|'), nom: a.name || '', sku,
        taille: a.size || '', couleur: a.color || '', image: httpsOk(a.image) || httpsOk(p && p.image),
        ensemble: piecesEnsemble(a, p),
        quantite: Math.max(0, (parseInt(a.quantity, 10) || 1) - (rembourse[a.productId + '-' + a.size + '-' + a.color] || 0)),
        precommande: (Array.isArray(o.precommande) ? o.precommande : [])
          .filter((x) => x && String(x.productId) === String(a.productId) && String(x.cle) === (a.size || '') + '-' + (a.color || ''))
          .reduce((n, x) => n + (parseInt(x.quantite, 10) || 0), 0),
      };
    }).filter((a) => a.quantite > 0);
    const exp = o.shipping || {};
    let verif = null;
    try {
      const vs = o.verifScan;
      if (vs && typeof vs === 'object' && !['shipped', 'delivered', 'cancelled'].includes(o.status)) {
        const comptes = {};
        articles.forEach((a) => { const n = parseInt((vs.comptes || {})[a.cle], 10) || 0; if (n > 0) comptes[a.cle] = Math.min(n, a.quantite); });
        if (Object.keys(comptes).length) verif = { comptes, par: String(vs.par || ''), au: String(vs.au || '') };
      }
    } catch (e) { verif = null; }
    let suivante = null;
    try { const fp = await filePreparation(ctx, o.id, false); if (fp.premiere) suivante = { id: fp.premiere.id, numero: fp.premiere.orderNumber || '', reste: fp.file.length }; } catch (e) { suivante = null; }
    const adr = (exp.address && typeof exp.address === 'object') ? exp.address : exp;
    return {
      ok: true, numero: o.orderNumber || String(id), statut: o.status || '', dejaPret: !!o.readyToShip,
      precoDate: (Array.isArray(o.precommande) && o.precommande.length) ? o.precommande.map((x) => String((x && x.date) || '')).sort().pop() || '' : null,
      suivi: o.trackingNumber || '', transporteur: o.carrier || '', service: o.shipService || '',
      aUneEtiquette: !!(o.labelR2Url || o.cpLabelPdf || (Array.isArray(o.labelHistory) && o.labelHistory.some((h) => h && !h.annuleeLe))),
      etiquetteAnnulable: !!((o.trackingNumber || o.cpShipmentId) && ['postes-canada', 'fedex'].includes(o.carrier) && !['shipped', 'delivered'].includes(o.status)),
      etiquettePrix: (o.etiquettePrix != null) ? +o.etiquettePrix : null,
      etiquetteBloquee: o.etiquetteBloquee ? String(o.etiquetteBloquee) : '',
      notes: String(o.notes || ''),
      noteClient: (() => { try { const u = o.userId ? client(ctx.magasin, o.userId) : null; return u ? String(u.noteInterne || '') : ''; } catch (e) { return ''; } })(),
      prioritaire: !!o.priorityShipping,
      paiement: {
        confirme: !o.attentePaiement && !!((o.paiementVerifie && o.paiementVerifie.ok) || o.posSale || (o.squarePaymentId && !(o.paiementVerifie && o.paiementVerifie.ok === false))),
        attente: !!o.attentePaiement,
      },
      entreprise: String(exp.company || ''), courriel: String(exp.email || o.email || ''), telephone: String(exp.phone || ''),
      client: [exp.firstName, exp.lastName].filter(Boolean).join(' ') || (o.customerName || ''),
      adresse: (() => { const rue = (adr.street != null) ? adr.street : (typeof exp.address === 'string' ? exp.address : ''); return [rue, adr.city, adr.province, adr.postalCode].filter(Boolean).join(', '); })(),
      articles, nbColis: articles.reduce((n, a) => n + a.quantite, 0), verif, suivante,
      prepRemise: (o.prepRemise && typeof o.prepRemise === 'object') ? { par: String(o.prepRemise.par || ''), au: String(o.prepRemise.au || '') } : null,
      ville: String(adr.city || ''), codePostal: String(adr.postalCode || ''), province: String(adr.province || ''),
    };
  },
  // Le SCAN d'un article : celui de la commande, sinon un article du catalogue qui n'en est pas (dit par son nom).
  'commande:scan': async (ctx, id, code) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders:edit'))) return non('droit');
    const brut = String(code || '').trim();
    if (!brut) return non('code_vide');
    const o = commande(ctx.magasin, String(id || '')) || null;
    if (!o) return non('introuvable');
    const aides = SD.aides(ctx.magasin), norm = aides.skuCle, cible = norm(brut);
    let trouve = null;
    (o.items || []).forEach((it) => {
      if (trouve) return;
      let sku = '', lie = false;
      try {
        const p = D.produit(ctx.magasin, it.productId); sku = p && p.sku ? (aides.variantSku(p, it.size, it.color) || '') : '';
        lie = D.skuAnciens(p).some((s) => norm(aides.variantSku(Object.assign({}, p, { sku: s }), it.size, it.color)) === cible);   // l'étiquette d'avant un changement de catégorie
      } catch (e) { sku = ''; }
      if (sku && (norm(sku) === cible || lie)) trouve = { cle: [it.productId, it.size, it.color].join('|'), sku, nom: it.name || '', taille: it.size || '', couleur: it.color || '', quantite: it.quantity || 1 };
    });
    if (!trouve) {
      let ailleurs = null;
      try {
        D.produits(ctx.magasin).some((p) => {
          if (!p || !p.sku) return false;
          const tailles = (p.sizes && p.sizes.length) ? p.sizes : [''], couleurs = (p.colors && p.colors.length) ? p.colors : [''];
          return tailles.some((t) => couleurs.some((c) => {
            const cn = (c && typeof c === 'object') ? (c.name || '') : c;
            let v = ''; try { v = aides.variantSku(p, t, cn) || ''; } catch (e) { v = ''; }
            if (v && (norm(v) === cible || D.skuAnciens(p).some((s) => norm(aides.variantSku(Object.assign({}, p, { sku: s }), t, cn)) === cible))) { ailleurs = { sku: v, nom: p.name || '', taille: t || '', couleur: cn || '' }; return true; }
            return false;
          }));
        });
      } catch (e) { ailleurs = null; }
      if (ailleurs) return { ok: false, motif: 'pas_dans_commande', code: brut, sku: ailleurs.sku, nom: ailleurs.nom, taille: ailleurs.taille, couleur: ailleurs.couleur };
      return { ok: false, motif: 'code_inconnu', code: brut };
    }
    return Object.assign({ ok: true }, trouve);
  },
  'commande:risque': async (ctx, id) => {
    const [g, o] = await rqGarde(ctx, id); if (g) return g;
    if (o.posSale) return { ok: true, risque: null };
    const r = await appelRisque(ctx, 'risque_commandes', { ids: [o.id].slice(0, 60) });
    if (!r || !r.ok) return { ok: false, motif: (r && r.motif) || 'reseau' };
    return { ok: true, risque: (r.risques || {})[o.id] || null };
  },
  'commande:risqueVerifier': async (ctx, id, oui) => {
    const [g, o] = await rqGarde(ctx, id); if (g) return g;
    const r = await appelRisque(ctx, 'risque_verifier', { orderId: String(o.id || ''), oui: !!oui });
    return (r && r.ok) ? { ok: true } : { ok: false, motif: (r && r.motif) || 'reseau' };
  },
  /* ══ LOT 2 — LES ÉCRITURES (admin.js _statutApercu/_statutEcrire, _lierClient*Coeur, _fraisRetenusApercu ; pont.js
     commandeVerifEcrire, commandeStatut, commandePrete). Chaque écriture attend le VERDICT du serveur avant de dire « fait ». */
  'commandes:statutApercu': async (ctx, id, statut) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders:edit'))) return non('droit');
    const o = commande(ctx.magasin, String(id || ''));
    if (!o) return { ok: false, motif: 'introuvable' };
    const de = o.status, a = String(statut || '');
    if (!a || a === de) return { ok: false, motif: 'inchange' };
    const oi = STATUS_ORDER.indexOf(de), ni = STATUS_ORDER.indexOf(a);
    const recul = oi >= 0 && ni >= 0 && ni < oi;
    const implic = [];
    if (a === 'shipped' && de !== 'shipped' && de !== 'delivered')
      implic.push("🚚 Vous serez dirigé vers le flux d'expédition (transporteur + étiquette). Le courriel de suivi n'est envoyé qu'une seule fois.");
    else if (a === 'delivered' && de !== 'delivered')
      implic.push("✉️ Un courriel « livrée » est envoyé (une seule fois) et l'étiquette conservée est supprimée du stockage.");
    if (a === 'cancelled') implic.push('⛔ La commande sera marquée annulée.');
    if (recul) implic.push('↩️ Retour à une étape antérieure (réinitialisation).');
    return {
      ok: true, numero: o.orderNumber, de, a, deLibelle: ORDER_STATUS[de] || de, aLibelle: ORDER_STATUS[a] || a, implications: implic,
      peutReinitCourriels: recul && !!(o.shippingEmailSent || o.deliveryEmailSent),
      versExpedition: a === 'shipped' && de !== 'shipped' && de !== 'delivered',
    };
  },
  /* L'écriture du statut : refuse « shipped » (le flux d'expédition), refuse si le statut a bougé depuis l'aperçu, UNE
     écriture à la version lue — et seulement sur le oui du serveur : étiquette, sondages, points, courriel, journal. */
  'commandes:statutEcrire': async (ctx, id, ancien, nouveau, reinitCourriels) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders:edit'))) return non('droit');
    id = String(id || ''); let de = String(ancien || ''); const a = String(nouveau || ''); const reinit = !!reinitCourriels;
    const o0 = commande(ctx.magasin, id);
    if (!o0) return { ok: false, motif: 'introuvable' };
    if (de && o0.status !== de) return { ok: false, motif: 'conflit_statut', actuel: o0.status, actuelLibelle: ORDER_STATUS[o0.status] || o0.status };
    de = o0.status;
    if (!a || a === de) return { ok: true, inchange: true, statut: de };
    if (a === 'shipped' && de !== 'shipped' && de !== 'delivered') return { ok: false, motif: 'vers_expedition' };
    const patch = { status: a };
    if (reinit) Object.assign(patch, { shippingEmailSent: false, deliveryEmailSent: false });
    const reinitLivree = de === 'delivered' && ['pending', 'confirmed', 'preparing', 'verification'].includes(a);
    if (reinitLivree) Object.assign(patch, { labelHistory: [], labelGeneratedAt: null, trackingNumber: null, cpShipmentId: null });
    const devientLivree = a === 'delivered' && de !== 'delivered';
    if (devientLivree && !o0.deliveredAt) patch.deliveredAt = new Date(ctx.maintenant()).toISOString().slice(0, 10);
    F.commandeMaj(ctx, id, patch, { status: de });
    if (!(await F.verdict(ctx, 'orders', id))) {
      try { const cur = F.lire(ctx, 'orders'); const j = cur.findIndex((x) => x.id === id); if (j >= 0) { cur[j] = o0; F.poser(ctx, 'orders', cur); } } catch (e) {}
      return { ok: false, motif: 'nuage' };
    }
    if (reinitLivree) effacerEtiquette(ctx, id);
    try { if (ctx.effets && ctx.effets.evenementCommande) ctx.effets.evenementCommande(id, a); } catch (e) {}
    if (a === 'delivered') ctx.turso('points_attribuer', { orderId: id }).catch(() => {});
    if (a === 'cancelled' || a === 'refunded') ctx.turso('points_annuler', { orderId: id }).catch(() => {});
    if (devientLivree) { courrielLivraison(ctx, id); effacerEtiquette(ctx, id); }
    const o = commande(ctx.magasin, id);
    journal(ctx, 'Commande ' + ((o && o.orderNumber) || id) + ' : statut changé de "' + (ORDER_STATUS[de] || de) + '" à "' + (ORDER_STATUS[a] || a) + '"'
      + (reinit ? ' (courriels réautorisés — tests)' : ''), { section: 'orders' });
    return { ok: true, statut: a, statutLibelle: ORDER_STATUS[a] || a };
  },
  // ── LIER LA COMMANDE À UN CLIENT : la recherche est gardée par le même droit que l'écriture (des comptes clients) ──
  'commande:lierApercu': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders:edit'))) return non('droit');
    const o = commande(ctx.magasin, String(id || ''));
    if (!o) return { ok: false, motif: 'introuvable' };
    const u = o.userId ? client(ctx.magasin, o.userId) : null;
    return { ok: true, numero: o.orderNumber || o.id,
      actuel: u ? { id: u.id, nom: ((u.firstName || '') + ' ' + (u.lastName || '')).trim(), courriel: u.email || '' } : null };
  },
  'commande:lierChercher': async (ctx, q) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders:edit'))) return non('droit');
    const terme = String(q || '').trim().toLowerCase();
    if (terme.length < 3) return { ok: true, clients: [] };
    const clients = A.clients(ctx.magasin).filter((u) => !u.deleted && (String(u.email || '').toLowerCase().includes(terme)
      || ((u.firstName || '') + ' ' + (u.lastName || '')).toLowerCase().includes(terme))).slice(0, 8)
      .map((u) => ({ id: u.id, nom: ((u.firstName || '') + ' ' + (u.lastName || '')).trim(), courriel: u.email || '' }));
    return { ok: true, clients };
  },
  // `cible` vide = DÉTACHER (retour en invité). Les statistiques d'achat de l'ancien ET du nouveau titulaire sont recalculées.
  'commande:lierEcrire': async (ctx, id, clientId) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders:edit'))) return non('droit');
    try {
      const o = commande(ctx.magasin, String(id || ''));
      if (!o) return { ok: false, motif: 'introuvable' };
      const cible = clientId ? String(clientId) : null;
      const avant = o.userId || null;
      if (avant === cible) return { ok: false, motif: 'inchange' };
      const u = cible ? client(ctx.magasin, cible) : null;
      if (cible && !u) return { ok: false, motif: 'client_introuvable' };
      F.commandeMaj(ctx, o.id, { userId: cible });
      if (o.invoiceId) F.factureMaj(ctx, o.invoiceId, { userId: cible });
      [avant, cible].filter(Boolean).forEach((uid) => {
        const cmds = commandes(ctx.magasin).filter((x) => x.userId === uid);
        F.clientMaj(ctx, uid, { orders: cmds.length, totalSpent: parseFloat(cmds.reduce((s, x) => s + (x.total || 0), 0).toFixed(2)) });
      });
      return { ok: true, numero: o.orderNumber || o.id, invite: !u, nom: u ? ((u.firstName || '') + ' ' + (u.lastName || '')).trim() : '',
        prenom: u ? (u.firstName || '') : '', courriel: u ? (u.email || '') : '', aFacture: !!o.invoiceId };
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  // Les frais de service retenus : ce qui reste à rendre (l'écriture vit avec les remboursements).
  'commandes:fraisApercu': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('refunds:add'))) return non('droit');
    const o = commande(ctx.magasin, String(id || ''));
    if (!o) return { ok: false, motif: 'introuvable' };
    if (!o.squarePaymentId) return { ok: false, motif: 'sans_paiement' };
    const refunds = remboursementsDe(ctx.magasin, o.id);
    const retenu = parseFloat(refunds.filter((r) => r.retainFees && r.sqFee > 0 && r.type !== 'fees_refund').reduce((s, r) => s + r.sqFee, 0).toFixed(2));
    const deja = parseFloat(refunds.filter((r) => r.type === 'fees_refund').reduce((s, r) => s + r.total, 0).toFixed(2));
    const montant = parseFloat(Math.max(0, retenu - deja).toFixed(2));
    if (montant < 0.01) return { ok: false, motif: 'rien_a_rembourser' };
    return { ok: true, montant, dejaRembourse: deja, totalRetenu: retenu };
  },
  // L'AVANCEMENT DU SCAN : écrit sur la commande, avec qui et quand ; plus rien une fois partie ou annulée.
  'commande:verifEcrire': async (ctx, id, comptes) => verifEcrire(ctx, id, comptes),
  'commande:verifEffacer': async (ctx, id) => verifEcrire(ctx, id, {}),
  // La progression de l'assistant de préparation : liste fermée, et seulement vers l'avant.
  'commande:statut': async (ctx, id, statut) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders:edit'))) return non('droit');
    const s = String(statut || '');
    if (['preparing', 'verification'].indexOf(s) < 0) return non('statut_refuse');
    const o = commande(ctx.magasin, String(id || '')) || null;
    if (!o) return non('introuvable');
    const rang = { pending: 0, confirmed: 1, preparing: 2, verification: 3, shipped: 4, delivered: 5, cancelled: 9 };
    if ((rang[o.status] || 0) >= (rang[s] || 0)) return { ok: true, inchange: true, statut: o.status };
    try {
      F.commandeMaj(ctx, String(id || ''), { status: s }, { status: o.status });   // (2026-12-22) si le statut n'a pas bougé ailleurs
      if (!(await F.verdict(ctx, 'orders', String(id || '')))) return { ok: false, motif: 'echec', detail: 'le serveur n’a pas pris le statut' };
      journal(ctx, 'Commande ' + (o.orderNumber || id) + ' : passée à « ' + (s === 'verification' ? 'Vérification' : 'En préparation') + ' » (assistant de préparation)', { section: 'orders' });
    } catch (e) { return non('echec'); }
    return { ok: true, statut: s };
  },
  'commande:prete': async (ctx, id, valeur) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders:edit'))) return non('droit');
    try {
      F.commandeMaj(ctx, String(id), { readyToShip: !!valeur, readyToShipAt: valeur ? new Date(ctx.maintenant()).toISOString() : null });
      if (!(await F.verdict(ctx, 'orders', String(id)))) return { ok: false, motif: 'echec', detail: 'le serveur n’a pas pris la modification' };
    } catch (e) { return non('echec'); }
    return { ok: true };
  },
  /* ══ LOT 3 — LA SUPPRESSION ET LA CORBEILLE, LES FRAIS RENDUS (admin.js _commandeSupprimer*, _corbeille*Coeur,
     _fraisRetenusEcrire). De l'argent sort (Square) : l'aperçu énonce la cascade AVANT, l'écriture revalide. */
  'commandes:supprimerApercu': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders:delete'))) return non('droit');
    id = String(id || '');
    const o = commande(ctx.magasin, id);
    if (!o) return { ok: false, motif: 'introuvable' };
    const { r: refunds, articles } = rembourseAvant(ctx, id);
    const rIds = new Set(refunds.map((r) => r.id));
    const tous = credits(ctx);
    const nes = tous.filter((c) => rIds.has(c.refundId));
    const utilises = tous.filter((c) => (c.usages || []).some((u) => u.orderId === id) && !rIds.has(c.refundId));
    const nbArticles = (o.items || []).reduce((s, i) => s + (i.quantity || 1), 0);
    const sq = !!(ctx.magasin.get('elg_sq_token') && ctx.magasin.get('elg_sq_app_id'));
    const reste = parseFloat(Math.max(0, (o.total || 0) - articles).toFixed(2));
    const deja = refunds.length > 0 && reste <= 0;
    const elements = [
      '📦 Commande ' + o.orderNumber,
      o.invoiceId ? '📄 Facture liée' : null,
      nbArticles ? '📬 Inventaire rétabli pour ' + nbArticles + ' article' + (nbArticles > 1 ? 's' : '') : null,
      o.squarePaymentId && sq && !deja ? '💳 Remboursement Square de ' + fmt(reste) + ' initié' + (articles > 0 ? ' (' + fmt(articles) + ' déjà remboursés séparément)' : '') : null,
      o.squarePaymentId && deja ? '✅ Déjà entièrement remboursée — aucun remboursement Square supplémentaire' : null,
      refunds.length ? '↩ ' + refunds.length + ' remboursement' + (refunds.length > 1 ? 's' : '') : null,
      nes.length ? '🎁 ' + nes.length + ' crédit' + (nes.length > 1 ? 's' : '') + ' boutique supprimé' + (nes.length > 1 ? 's' : '') : null,
      utilises.length ? '🎁 ' + utilises.length + ' crédit' + (utilises.length > 1 ? 's' : '') + ' boutique restauré' + (utilises.length > 1 ? 's' : '') + ' (solde récupéré)' : null,
    ].filter(Boolean);
    return { ok: true, numero: o.orderNumber, client: ((((o.shipping || {}).firstName) || '') + ' ' + (((o.shipping || {}).lastName) || '')).trim(),
      date: o.createdAt, total: o.total || 0, statut: o.status, statutLibelle: ORDER_STATUS[o.status] || o.status, elements };
  },
  /* IRRÉVERSIBLE : le dossier de corbeille part d'abord ; PUIS les points (un refus arrête tout), le stock rendu par
     différence (seul ce que le serveur a pris entre au dossier), le solde remboursé par le serveur (rb_ecrire). */
  'commandes:supprimerEcrire': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders:delete'))) return non('droit');
    try {
      id = String(id || '');
      if (!(await corbeilleAssurer(ctx))) return { ok: false, motif: 'corbeille', detail: PAS_PRETE, square: null };
      let square = null;
      const o = commande(ctx.magasin, id);
      if (!o) return { ok: false, motif: 'introuvable' };
      const cascade = async () => {
        if (o.userId) {
          try { await ctx.turso('points_supprimer', { orderId: id, motif: 'supprimee' }); }
          catch (e) { return { abandon: true, motif: 'points', detail: 'les points du client n’ont pas pu être retirés au serveur (' + String((e && e.message) || e) + ') — rien n’a été supprimé, réessayez' }; }
        }
        const mouvements = [], deltas = {}, parProduit = {};
        (o.items || []).forEach((item) => {
          const p = D.produit(ctx.magasin, item.productId);
          if (!p) return;
          const cle = item.size + '-' + item.color, avant = (p.stock || {})[cle] || 0, q = (item.quantity || 1);
          (deltas[item.productId] = deltas[item.productId] || {})[cle] = ((deltas[item.productId] || {})[cle] || 0) + q;
          (parProduit[item.productId] = parProduit[item.productId] || []).push({ productId: item.productId, cle, avant, apres: avant + q, quantite: q });
        });
        for (const pid of Object.keys(deltas)) {
          if (await PE.ajusterStock(ctx, pid, deltas[pid], 'commande ' + (o.orderNumber || id) + ' supprimée', 'suppr:' + id + ':' + pid)) mouvements.push(...parProduit[pid]);
          else { try { ctx.avis('Le stock de « ' + ((D.produit(ctx.magasin, pid) || {}).name || pid) + ' » n’a pas été remis : refus du serveur. Corrigez-le dans Inventaire.', 'error', 12000); } catch (e) {} }
        }
        if (o.squarePaymentId) {
          const { r: ex, articles } = rembourseAvant(ctx, id);
          const reste = parseFloat(Math.max(0, (o.total || 0) - articles).toFixed(2));
          if (ex.length > 0 && reste <= 0) square = { etat: 'deja' };
          else {
            const rb = await RB.rbServeur(ctx, 'suppression', o, {
              customerId: o.userId, customerName: ((((o.shipping || {}).firstName) || '') + ' ' + (((o.shipping || {}).lastName) || '')).trim(),
              items: [], subtotal: reste, total: reste, netTotal: reste, type: 'original', reason: 'Annulation commande ' + o.orderNumber,
            }, 'Annulation commande ' + o.orderNumber);
            if (!rb.ok) square = { etat: 'reseau', detail: rb.motif };
            else if (rb.squareErreur) square = { etat: 'echec', detail: rb.squareErreur, refundNumber: rb.refund && rb.refund.refundNumber };
            else square = { etat: 'initie', montant: reste, refundNumber: rb.refund && rb.refund.refundNumber };
          }
        }
        return { stock: mouvements, square };
      };
      const moi = ctx.staff ? ctx.staff() : null;
      const res = await supprimerCommande(ctx, id, { cascade, parId: (moi && moi.id) || '', parNom: moi ? nomComplet(moi) : '', parCourriel: (moi && moi.email) || '' });
      if (!res || !res.ok) {
        if (res && res.error === 'corbeille') return { ok: false, motif: 'corbeille', detail: res.detail || '', square };
        if (res && (res.error === 'points' || res.error === 'cascade')) return { ok: false, motif: res.error, detail: res.detail || '', square: null };
        return { ok: false, motif: 'serveur', detail: (res && res.error) || 'erreur inconnue', square };
      }
      return { ok: true, square, rapport: res.rapport, corbeilleId: res.corbeilleId };
    } catch (e) { return non('echec'); }
  },
  // ── la corbeille : lire demande orders:view ; remettre ou purger demandent orders:delete ──
  'commandes:corbeille:liste': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders:view'))) return non('droit');
    try {
      const l = corbeille(ctx).slice().sort((a, b) => new Date(b.supprimeeLe || 0) - new Date(a.supprimeeLe || 0));
      const presentes = new Set(commandes(ctx.magasin).map((o) => String(o.id)));
      const peut = !!(await ctx.droit('orders:delete'));
      return { ok: true, peutRestaurer: peut, dossiers: l.map((d) => ({
        id: d.id, orderId: d.orderId, orderNumber: d.orderNumber, supprimeeLe: d.supprimeeLe, parNom: d.parNom || d.parCourriel || '', motif: d.motif || '',
        client: [(d.commande && d.commande.shipping && d.commande.shipping.firstName) || '', (d.commande && d.commande.shipping && d.commande.shipping.lastName) || ''].filter(Boolean).join(' '),
        total: (d.commande && d.commande.total) || 0, dejaPresente: presentes.has(String(d.orderId)),
        pieces: { factures: (d.factures || []).length, remboursements: (d.remboursements || []).length,
          credits: (d.creditsNes || []).length + (d.creditsUtilises || []).length, retours: (d.retoursActifs || []).length + (d.retoursArchives || []).length,
          billets: (d.billets || []).length, lignesStock: (d.stock || []).length },
        squareRembourse: !!(d.square && d.square.etat === 'initie'), squareMontant: (d.square && d.square.montant) || 0,
      })) };
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  'commandes:corbeille:fiche': async (ctx, cid) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders:view'))) return non('droit');
    const d = corbeille(ctx).find((x) => x.id === String(cid || ''));
    if (!d) return { ok: false, motif: 'introuvable' };
    return { ok: true, peutRestaurer: !!(await ctx.droit('orders:delete')), dossier: d, dejaPresente: !!commande(ctx.magasin, d.orderId) };
  },
  // Remettre : le SERVEUR repose tout, une seule fois (corbeille_restaurer) ; le miroir ne fait que suivre.
  'commandes:corbeille:restaurer': async (ctx, cid) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders:delete'))) return non('droit');
    cid = String(cid || '');
    const d = corbeille(ctx).find((x) => x.id === cid);
    if (!d) return { ok: false, motif: 'introuvable' };
    let r;
    try { r = await restaurer(ctx, cid); } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
    if (!r || !r.ok) {
      if (r && r.error === 'deja_presente') return { ok: false, motif: 'deja_presente' };
      if (r && r.error === 'introuvable') return { ok: false, motif: 'introuvable', detail: r.detail || '' };
      return { ok: false, motif: 'echec', detail: (r && (r.detail || r.error)) || '' };
    }
    journal(ctx, 'Restauration de la commande ' + (d.orderNumber || d.orderId), { section: 'orders' });
    return { ok: true, rapport: r.rapport };
  },
  // Purger : le dossier quitte la corbeille DU SERVEUR, seul ; les photos des retours ne partent qu'après ce oui.
  'commandes:corbeille:purger': async (ctx, cid) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders:delete'))) return non('droit');
    try {
      cid = String(cid || '');
      const d0 = corbeille(ctx).find((x) => x.id === cid);
      if (!d0) return { ok: false, motif: 'introuvable' };
      let r;
      if (!(await corbeilleAssurer(ctx))) r = { ok: false, error: 'corbeille', detail: PAS_PRETE };
      else {
        const d = corbeille(ctx).find((x) => x.id === cid);
        if (!d) r = { ok: false, error: 'not_found' };
        else if (!(await configEntree(ctx, 'orders_corbeille', cid, null))) r = { ok: false, error: 'echec', detail: derniereListe || '' };
        else {
          let photos = 0;
          (d.retoursActifs || []).concat(d.retoursArchives || []).forEach((x) => { if (x && x.photo) { photos++; PE.effacerObjet(ctx, x.photo).catch(() => {}); } });
          corbeillePoser(ctx, corbeille(ctx).filter((x) => x.id !== cid));
          r = { ok: true, photos };
        }
      }
      if (!r || !r.ok) return { ok: false, motif: 'echec', detail: (r && (r.detail || r.error)) || '' };
      journal(ctx, 'Purge du dossier de corbeille ' + (d0.orderNumber || d0.orderId), { section: 'orders' });
      return { ok: true, photos: r.photos || 0 };
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  // Les frais de service retenus, rendus : l'écriture revalide l'aperçu (un collègue a pu les rendre entre-temps).
  'commandes:fraisEcrire': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('refunds:add'))) return non('droit');
    try {
      const a = await module.exports['commandes:fraisApercu'](ctx, id);
      if (!a.ok) return a;
      const o = commande(ctx.magasin, String(id || ''));
      const rb = await RB.rbServeur(ctx, 'frais', o, {
        customerId: o.userId, customerName: ((((o.shipping || {}).firstName) || '') + ' ' + (((o.shipping || {}).lastName) || '')).trim(),
        items: [], subtotal: 0, tps: 0, tvq: 0, shippingRefund: 0, total: a.montant, type: 'fees_refund',
        reason: a.dejaRembourse > 0 ? 'Remboursement partiel des frais de service retenus (' + fmt(a.dejaRembourse) + ' déjà remb. sur ' + fmt(a.totalRetenu) + ')' : 'Remboursement des frais de service retenus',
        sqFee: 0, netTotal: a.montant, retainFees: false,
      }, 'Remboursement frais de service retenus');
      if (!rb.ok) return { ok: false, motif: rb.motif };
      return { ok: true, numero: rb.refund.refundNumber, montant: a.montant, square: rb.squareErreur ? { etat: 'echec', detail: rb.squareErreur } : { etat: 'initie' } };
    } catch (e) { return non('echec'); }
  },
};
Object.defineProperty(module.exports, 'interne', { value: { commandes, commande, factures, remboursementsDe, client, statutsPont, verrouNom, verrousPage, filePreparation, rembourses, ouvrir }, enumerable: false });
