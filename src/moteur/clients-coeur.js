'use strict';
/* GÉNÉRÉ par tools/clients-generer.js depuis admin.js, data.js, analytics.js et phone.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, Staff, Date, Math, _sendCustPwChangedNotice } = env;
const TursoDB = env.turso;
const Analytics = (() => {
const SEG_META = {
    prospect: { label:'Prospect',  color:'var(--c-text-muted)',   bg:'var(--c-bg-alt)',         desc:'Inscrits sans achat'     },
    nouveau:  { label:'Nouveau',   color:'#2563eb',               bg:'#eff6ff',                  desc:'1 commande'              },
    regulier: { label:'Régulier',  color:'#16a34a',               bg:'#f0fdf4',                  desc:'2 à 4 commandes'         },
    vip:      { label:'VIP',       color:'var(--c-accent-dark)',  bg:'var(--c-accent-light)',     desc:'5+ cmd ou 500 $+'        },
    inactif:  { label:'Inactif',   color:'#9ca3af',               bg:'#f9fafb',                  desc:'Aucun achat depuis 90j'  },
  };
const _segmentCoeur = ({ orderCount, totalSpent, daysSince }) =>
    !orderCount                                  ? 'prospect'
      : (daysSince != null && daysSince > 90)    ? 'inactif'
      : (totalSpent >= 500 || orderCount >= 5)   ? 'vip'
      : orderCount >= 2                          ? 'regulier'
      : 'nouveau';
const _segmentLibelle = (k) => (SEG_META[k] || {}).label || k || '';
return { _segmentCoeur, _segmentLibelle };
})();
const Phone = (() => {
const isValid = (value) => {
    const digits = (value || '').replace(/\D/g, '');
    return digits.length >= 7 && digits.length <= 15;
  };
return { isValid };
})();
const RateLimit = (() => {
const _key   = ns => `elg_rl_${ns}`;
const _read  = ns => { try { return JSON.parse(localStorage.getItem(_key(ns))) || {}; } catch { return {}; } };
const _write = (ns, data) => { try { localStorage.setItem(_key(ns), JSON.stringify(data)); } catch {} };
const clearFailures = (ns, id) => {
    const data = _read(ns);
    if (data[id]) { delete data[id]; _write(ns, data); }
  };
return { clearFailures };
})();
const DB = (() => {
const updateUser = env.db.updateUser;
const keys = { users:'elg_users', products:'elg_products', orders:'elg_orders', invoices:'elg_invoices', seq:'elg_seq', refunds:'elg_refunds', storeCredits:'elg_store_credits',
    // Corbeille des commandes supprimées (#113) — voir `deleteOrder`.
    ordersCorbeille:'elg_orders_corbeille' };
const get    = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const set    = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const getUsers    = () => get(keys.users);
const saveUsers   = u  => set(keys.users, u);
const getUserById = (id)    => getUsers().find(u => u.id === id);
const softDeleteUser = (id) => updateUser(id, { deleted: true,  deletedAt: new Date().toISOString() });
const restoreUser    = (id) => updateUser(id, { deleted: false, deletedAt: null });
const changeUserPassword = (id, newPw) => {
    const users = getUsers(); const i = users.findIndex(u => u.id === id);
    if (i < 0) return Promise.reject(new Error('Compte introuvable.'));
    // Purge l'éventuel mot de passe EN CLAIR laissé par une connexion antérieure
    // à la migration : le cache ne doit plus jamais en contenir.
    delete users[i].password;
    users[i].resetToken = null; users[i].resetTokenExpiresAt = null;
    saveUsers(users);
    return TursoDB.upsert('users', id, { ...users[i], passwordNew: newPw });
  };
const getOrders      = () => get(keys.orders);
const getRefunds        = () => { try { return JSON.parse(localStorage.getItem(keys.refunds)) || []; } catch { return []; } };
const getRefundsByUser  = uid   => getRefunds().filter(r => r.customerId === uid);
const getStoreCredits       = () => { try { return JSON.parse(localStorage.getItem(keys.storeCredits)) || []; } catch { return []; } };
const getStoreCreditsByUser  = uid  => getStoreCredits().filter(c => c.customerId === uid);
return Object.assign({}, env.db, { getUsers, saveUsers, getUserById, softDeleteUser, restoreUser, changeUserPassword, getOrders, getRefunds, getRefundsByUser, getStoreCredits, getStoreCreditsByUser });
})();
const CAT_LABELS = { robes:'Robes', hauts:'Hauts & Blouses', pantalons:'Pantalons & Jeans', jupes:'Jupes', manteaux:'Manteaux & Vestes', chaussures:'Chaussures', accessoires:'Accessoires' };
const _hp = (perm) => {
    if (typeof Staff === 'undefined') return true;
    const s = Staff.getCurrentStaff();
    return !s || Staff.hasPermission(s, perm);
  };
const _clientsDonnees = (f) => {
    f = f || {};
    const all = DB.getUsers().filter(u => u.role === 'customer').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const active = all.filter(u => !u.deleted && u.active);
    const inactive = all.filter(u => !u.deleted && !u.active);
    const deleted = all.filter(u => u.deleted);
    const onglet = f.onglet === 'deleted' ? 'deleted' : f.onglet === 'inactive' ? 'inactive' : 'active';
    const pool = onglet === 'deleted' ? deleted : onglet === 'inactive' ? inactive : active;
    const q = (f.q || '').toLowerCase();
    const shown = q ? pool.filter(u => (u.firstName + ' ' + u.lastName + ' ' + u.email).toLowerCase().includes(q)) : pool;
    const totalItems = shown.length;
    const pageSize = Math.max(1, parseInt(f.taille, 10) || 20);
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const safePage = Math.min(Math.max(0, parseInt(f.page, 10) || 0), totalPages - 1);
    return {
      counts: { actifs: active.length, inactifs: inactive.length, supprimes: deleted.length },
      onglet, shown, totalItems, totalPages, safePage, pageSize,
      pageItems: shown.slice(safePage * pageSize, safePage * pageSize + pageSize),
    };
  };
const _clientLigne = (u, allOrders) => {
    const cmds = (allOrders || []).filter(o => o.userId === u.id || (o.shipping && o.shipping.email === u.email));
    const achats = parseFloat(cmds.reduce((s, o) => s + (o.total || 0), 0).toFixed(2));
    /* ══ LE SEGMENT (#150, 2026-09-24) ════════════════════════════════════════
       ⚠⚠ LA RÈGLE N'EST PAS ÉCRITE ICI, ET C'EST TOUT L'INTÉRÊT. Elle vit dans
       `Analytics._segmentCoeur`, la MÊME qui classe l'écran web depuis toujours.
       La recopier aurait tenu jusqu'au premier seuil changé d'un seul côté —
       et un client « VIP » sur un écran, « Régulier » sur l'autre, c'est le
       genre d'écart qu'on découvre en le montrant à quelqu'un.
       ⚠ ON LUI PASSE NOS PROPRES NOMBRES. Cette fonction-ci compte aussi les
       commandes rattachées par le COURRIEL D'EXPÉDITION, pas seulement par
       `userId` : le segment doit s'accorder avec le compte affiché dans la même
       ligne. « 3 commandes · Prospect » se lirait comme un défaut.
       ⚠ REPLI SI ANALYTICS MANQUE : cette fonction sert le pont, donc une
       fenêtre native. Mieux vaut une colonne vide qu'un écran qui meurt. */
    let segment = '', segLabel = '';
    try {
      if (typeof Analytics !== 'undefined' && Analytics._segmentCoeur) {
        const derniere = cmds.reduce((m, o) => {
          const t = new Date(o.createdAt).getTime();
          return (isNaN(t) || t < m) ? m : t;
        }, 0);
        segment = Analytics._segmentCoeur({
          orderCount: cmds.length, totalSpent: achats,
          daysSince: derniere ? Math.floor((Date.now() - derniere) / 86400000) : null,
        });
        segLabel = Analytics._segmentLibelle(segment);
      }
    } catch (e) { segment = ''; segLabel = ''; }
    return {
      id: u.id, nom: ((u.firstName || '') + ' ' + (u.lastName || '')).trim(),
      courriel: u.email || '', commandes: cmds.length,
      achats,
      segment, segLabel,
      actif: !!u.active, supprime: !!u.deleted, cree: u.createdAt || '',
    };
  };
const _clientApercu = (id) => {
    const u = DB.getUserById(id);
    if (!u) return { ok: false, motif: 'introuvable' };
    const orders = DB.getOrders().filter(o => o.userId === u.id || (o.shipping && o.shipping.email === u.email))
      .sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
    const returns = _getReturnRequests().filter(r => r.customerId === u.id || r.customerEmail === u.email);
    const addr = u.address || {};
    return {
      ok: true,
      client: {
        id: u.id, prenom: u.firstName || '', nom: u.lastName || '', courriel: u.email || '',
        tel: u.phone || '', langue: u.preferredLang || 'fr',
        actif: !!u.active, supprime: !!u.deleted,
        inscritLe: u.createdAt || '', supprimeLe: u.deletedAt || '',
        adresse: { rue: addr.street || '', ville: addr.city || '', province: addr.province || 'QC',
          codePostal: addr.postalCode || '', pays: addr.country || 'Canada' },
      },
      stats: { commandes: orders.length, retours: returns.length,
        totalDepense: parseFloat(orders.reduce((s,o) => s + (o.total||0), 0).toFixed(2)) },
      dernieres: orders.slice(0, 6).map(o => ({ id: o.id, numero: o.orderNumber || o.id,
        date: o.createdAt || '', total: o.total || 0, statut: o.status || '' })),
      provinces: ['QC','ON','BC','AB','MB','SK','NS','NB','NL','PE','NT','NU','YT'],
      // La purge est refusée dès qu'il existe UNE commande : 6 ans d'obligation
      // fiscale. On le dit AVANT le clic, pas après.
      purgeable: !!u.deleted && orders.length === 0,
    };
  };
const _clientEcrire = async (id, saisie) => {
    if (!_hp('customers:edit')) return { ok: false, motif: 'droit' };
    const d = (saisie && typeof saisie === 'object') ? saisie : {};
    const u = DB.getUserById(id);
    if (!u) return { ok: false, motif: 'introuvable' };
    const first = String(d.prenom || '').trim();
    const last = String(d.nom || '').trim();
    const email = String(d.courriel || '').trim().toLowerCase();
    const phone = String(d.tel || '').trim();
    const newPw = String(d.nouveauMdp || '');
    if (!first || !last) return { ok: false, motif: 'nom_requis' };
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, motif: 'courriel_invalide' };
    if (phone && typeof Phone !== 'undefined' && !Phone.isValid(phone)) return { ok: false, motif: 'tel_invalide' };
    if (newPw && newPw.length < 8) return { ok: false, motif: 'mdp_court' };   // 8, comme partout (2026-10-03)
    // ⚠ L'UNICITÉ DU COURRIEL compte les comptes SUPPRIMÉS aussi (voir la leçon
    // du strip→re-seed) : `getUsers` les porte, on ne filtre pas.
    const dup = DB.getUsers().find(x => x.email.toLowerCase() === email && x.id !== id);
    if (dup) return { ok: false, motif: 'courriel_pris' };
    const a = (d.adresse && typeof d.adresse === 'object') ? d.adresse : {};
    DB.updateUser(id, {
      firstName: first, lastName: last, email, phone,
      preferredLang: (d.langue === 'en') ? 'en' : 'fr',
      address: { street: String(a.rue || '').trim(), city: String(a.ville || '').trim(),
        province: a.province || 'QC', postalCode: String(a.codePostal || '').trim(),
        country: String(a.pays || '').trim() || 'Canada' },
    });
    // (2026-10-15, audit des entrées) Le serveur d'abord : refusée, la fiche n'est pas « enregistrée ».
    if (DB.verdictEcriture && !(await DB.verdictEcriture('users', id))) return { ok: false, motif: 'echec', detail: 'le serveur n’a pas pris la fiche' };
    let mdpChange = false, avisEnvoye = false;
    if (newPw) {
      try { await DB.changeUserPassword(id, newPw); mdpChange = true; }
      catch (e) { return { ok: false, motif: 'mdp_echec' }; }
      if (typeof RateLimit !== 'undefined') RateLimit.clearFailures('customer_login', email);
      if (d.aviserMdp) {
        try { await _sendCustPwChangedNotice({ ...u, email, preferredLang: (d.langue === 'en') ? 'en' : 'fr' }); avisEnvoye = true; }
        catch (e) { avisEnvoye = false; }
      }
    }
    return { ok: true, mdpChange, avisEnvoye };
  };
const _getReturnRequests = () => { try { return JSON.parse(localStorage.getItem('elg_return_requests')||'[]'); } catch { return []; } };
return { CAT_LABELS, _getReturnRequests, _clientsDonnees, _clientLigne, _clientApercu, _clientEcrire, DB };
};
