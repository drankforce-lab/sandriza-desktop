'use strict';
/* GÉNÉRÉ par tools/vente-generer.js depuis admin.js et data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, Staff, Toast, Cart, Billing, QR, location, navigator, window, fetch, setTimeout, setInterval, clearInterval, AbortController, Date, Math, crypto } = env;
// ── data.js : TursoDB (ce que la vente appelle au serveur) ──
const TursoDB = (() => {
const { call, _reliableCall, _currentSessionToken } = env.turso;
const passwordResetRequest = (email, motif) => call('password_reset_request', motif ? { email, motif } : { email });
const caissePrixJetonsEtat = (jetons) => call('caisse_prix_jetons_etat', { jetons: Array.isArray(jetons) ? jetons : [] });
const pointsAttribuer = (orderId) => call('points_attribuer', { orderId });
const courrielBoutique = async (params) => {
    const r = await fetch('/courriel-boutique.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ session: _currentSessionToken() }, params || {})) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || d.ok === false) { const er = new Error(d.error || ('HTTP ' + r.status)); er.status = r.status; throw er; }   // (2026-11-22) le statut voyage
    return d;
  };
const _tapMotif = (e) => (e && (e.status === 401 || e.status === 403)) ? 'droit' : (e && e.status === 400 && String(e.message || '') === 'montant') ? 'montant' : 'reseau';
const tap = async (geste, donnees) => {
    const op = { creer: 'tap_creer', etat: 'tap_etat', annuler: 'tap_annuler', consommer: 'tap_consommer' }[geste];
    if (!op) return { ok: false, motif: 'geste' };
    try { return await call(op, donnees || {}); } catch (e) { return { ok: false, motif: _tapMotif(e) }; }
  };
const stockCommit = async (orderId) => {
    try {
      const r = await call('stock_commit', { orderId });
      /* (2026-10-19, audit — lot S1) LES MANQUES SONT DITS À LA CAISSE : variante ou fiche disparue, stock qui
         ne couvrait pas la quantité (le serveur plafonnait à 0 sans rien dire). Au personnel seulement — la
         cliente n'a rien à faire d'un écart d'inventaire. */
      if (r && r.ok && Array.isArray(r.manquants) && r.manquants.length) {
        let staffIci = false;
        try { staffIci = !!(typeof Staff !== 'undefined' && Staff.getCurrentStaff && Staff.getCurrentStaff()); } catch (x) {}
        const txt = r.manquants.slice(0, 6).map((m) => (m.nom || m.productId) + ' ' + m.cle + ' : '
          + (m.motif === 'stock_insuffisant' ? 'demandé ' + m.quantite + ', il n’en restait que ' + m.disponible
            : m.motif === 'variante_introuvable' ? 'variante introuvable (rien décompté)' : 'fiche introuvable (rien décompté)')).join(' · ');
        if (staffIci && typeof Toast !== 'undefined') Toast.show('⚠ Stock décompté avec des écarts — ' + txt + '. Vérifiez l’inventaire.', 'warning', 15000);
      }
      return r && r.ok ? r : { ok: false };
    } catch (e) {
      console.error('[échec] stock_commit ' + orderId + ' : ' + ((e && e.message) || e));
      // (2026-11-22, relecture) le statut HTTP voyage avec l'échec : la file de la caisse distingue un refus d'une coupure.
      return { ok: false, erreur: (e && e.message) || String(e), status: (e && e.status) || 0 };
    }
  };
const syncSeq = (seq) => _reliableCall('sync_seq', { seq }, 'séquences');
return Object.assign({}, env.turso.base, { tap, stockCommit, courrielBoutique, syncSeq, caissePrixJetonsEtat, passwordResetRequest, pointsAttribuer });
})();
// ── data.js : DB (stockage, numérotation, créations) ──
const DB = (() => {
const _sourceSociale = () => {
  try {
    const x = JSON.parse(localStorage.getItem('elg_szs') || 'null');
    if (x && x.code && (Date.now() - Number(x.at || 0)) < 30 * 864e5) return String(x.code);
  } catch (e) {}
  return '';
};
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const keys = { users:'elg_users', products:'elg_products', orders:'elg_orders', invoices:'elg_invoices', seq:'elg_seq', refunds:'elg_refunds', storeCredits:'elg_store_credits',
    // Corbeille des commandes supprimées (#113) — voir `deleteOrder`.
    ordersCorbeille:'elg_orders_corbeille' };
const get    = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const set    = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const getSeq = () => { try { return JSON.parse(localStorage.getItem(keys.seq)) || {}; } catch { return {}; } };
const _alea = () => {
    try { const b = new Uint8Array(4); crypto.getRandomValues(b); return Array.from(b, (x) => x.toString(36).padStart(2, '0')).join('').slice(0, 6); }
    catch (e) { return Math.random().toString(36).slice(2, 8); }
  };
const nextId = (prefix, existingIds) => {
    const s = getSeq(); let n = (s[prefix] || 0) + 1;
    if (existingIds) { while (existingIds.has(`${prefix}_${String(n).padStart(4,'0')}`)) n++; }
    s[prefix] = n; localStorage.setItem(keys.seq, JSON.stringify(s));
    TursoDB.syncSeq(s).catch(_logEchec('syncSeq'));
    // ⚠ SAUF LES PRODUITS : prod-refs.php reconnaît `\bprod_\d+\b` pour traduire l'identifiant interne en
    // référence publique — avec un suffixe, l'id d'un produit neuf sortirait tel quel en boutique.
    if (prefix === 'prod') return `${prefix}_${String(n).padStart(4,'0')}`;
    return `${prefix}_${String(n).padStart(4,'0')}_${_alea()}`;
  };
const getUsers    = () => get(keys.users);
const saveUsers   = u  => set(keys.users, u);
const createUser = (data) => {
    const users = getUsers();
    const user  = { id: nextId('usr', new Set(users.map(u => u.id))), createdAt: new Date().toISOString(), active: true, role: 'customer', orders: 0, totalSpent: 0, ...data };
    users.push(user); saveUsers(users);
    TursoDB.upsert('users', user.id, user).catch(_logEchec('upsert users'));
    return user;
  };
const _creerEnBase = async (table, id, lire, renumeroter) => {
    let cur = id;
    for (let essai = 0; ; essai++) {
      const rec = lire(cur);
      if (!rec) throw new Error('fiche_locale_absente');
      try { return await TursoDB.upsert(table, cur, rec, null, table === 'products' ? { creer: true } : null); }
      catch (e) {
        const code = String((e && e.message) || '');
        if (essai < 3 && (code === 'numero_pris' || code === 'id_existe' || code === 'sku_pris')) { cur = renumeroter(cur, e) || cur; continue; }
        try { const t = TursoDB.refusLisible && TursoDB.refusLisible(e); if (t && typeof Toast !== 'undefined') Toast.show('⛔ ' + t, 'error', 12000); } catch (x) {}
        throw e;
      }
    }
  };
const getOrders      = () => get(keys.orders);
const saveOrders     = o  => set(keys.orders, o);
const getOrderById   = (id)  => getOrders().find(o => o.id === id);
const _NO_PLANCHER = { ord: 22000, inv: 47000 };
const _NO_PAS_MIN = 7, _NO_PAS_MAX = 43;
const _NO_SERIE_BASE = 2024;
const _noSerie = (year) => String(Math.max(1, year - _NO_SERIE_BASE)).padStart(4, '0');
const _nextPublicNo = (prefixe, year) => {
    const seq = getSeq();
    // Le compteur reste indexé par ANNÉE RÉELLE : chaque exercice repart de son
    // plancher, et la série ci-dessus suffit à les distinguer.
    const cle = `${prefixe}_${year}`;
    const plancher = _NO_PLANCHER[prefixe] || 1000;
    const courant = Math.max(seq[cle] || 0, plancher);
    const pas = _NO_PAS_MIN + Math.floor(Math.random() * (_NO_PAS_MAX - _NO_PAS_MIN + 1));
    const n = courant + pas;
    seq[cle] = n;
    localStorage.setItem(keys.seq, JSON.stringify(seq));
    // ⚠ (2026-10-15) `elg_seq` n'est PAS dans _CFG_MAP : le commentaire « patché → part aussi vers Turso »
    // était faux, ce compteur restait sur le poste. On le pousse (le serveur garde le MAXIMUM) ; et le
    // serveur refuse une commande ou une facture dont le numéro est déjà pris (upsert, « numero_pris »).
    try { TursoDB.syncSeq({ [cle]: n }).catch(_logEchec('syncSeq')); } catch (e) {}
    return { n, texte: String(n).padStart(5, '0') };
  };
const _noComplet = (prefixe, tag, year) => `${tag}-${_noSerie(year)}-${_nextPublicNo(prefixe, year).texte}`;
const reserveOrderNumber = () => {
    const year = new Date().getFullYear();
    return _noComplet('ord', 'C', year);
  };
const reserveInvoiceNumber = () => _noComplet('inv', 'F', new Date().getFullYear());
const createOrder = (data, _out) => {
    const orders = getOrders();
    // Numéro DÉJÀ réservé (paiement hébergé) : on le reprend tel quel. Sans ce test,
    // la séquence avancerait une deuxième fois et la commande porterait un autre
    // numéro que celui affiché à la cliente sur la page de paiement.
    let numero = (data && data.orderNumber) || '';
    if (!numero) {
      const year = new Date().getFullYear();
      numero = _noComplet('ord', 'C', year);
    }
    const order = { id: nextId('ord', new Set(orders.map(o => o.id))), orderNumber: numero, status: 'pending', createdAt: new Date().toISOString(), ...data };
    // (2026-11-22, lot 2) La publication sociale d'où vient la commande — jamais pour une vente au comptoir.
    if (!order.sourceSociale && !order.posSale) { const _ss = _sourceSociale(); if (_ss) order.sourceSociale = _ss; }
    orders.push(order); saveOrders(orders);
    // `_out` (facultatif) reçoit la PROMESSE d'écriture infonuagique. Sans lui,
    // c'était un pur tire-et-oublie : une commande payée dont l'écriture échouait
    // n'existait plus que dans le navigateur de la cliente, et l'écran de
    // confirmation s'affichait quand même. La caisse s'en sert pour VÉRIFIER que
    // la commande a atteint la base avant de dire que tout est en ordre
    // (anti-patron « tire-et-oublie » — voir la caisse, placeOrder).
    /* LA CAISSE HORS LIGNE (2026-11-22) : `_out.localSeul` — la commande s'écrit sur CE poste seulement ; sa file
       d'envoi (Admin._posFileEnvoyer) la poussera au retour du réseau. Tenter ici une écriture vouée à l'échec ne
       ferait qu'afficher « sauvegarde échouée » pour une vente qui, elle, est en sûreté. */
    if (_out && _out.localSeul) return order;
    /* (2026-10-19, audit — lot S1) Numéro déjà porté par une autre commande (deux caisses, même seconde) :
       le serveur refuse (409 numero_pris) — on tire un NOUVEAU numéro et on réessaie, au lieu d'échouer. */
    const _p = _creerEnBase('orders', order.id, (id) => getOrders().find((o) => o.id === id), (id) => {
      const toutes = getOrders(); const i = toutes.findIndex((o) => o.id === id);
      if (i >= 0) {
        const nouveau = _noComplet('ord', 'C', new Date().getFullYear());
        toutes[i] = { ...toutes[i], orderNumber: nouveau }; saveOrders(toutes);
        order.orderNumber = nouveau;
      }
      return id;
    });
    if (_out) _out.cloud = _p; else _p.catch(_logEchec('upsert orders'));
    return order;
  };
const getInvoices      = () => get(keys.invoices);
const saveInvoices     = i  => set(keys.invoices, i);
const getInvoiceById   = (id)  => getInvoices().find(i => i.id === id);
const createInvoice = (data, _out) => {
    const invs = getInvoices();
    const year = new Date().getFullYear();
    const due = new Date(); due.setDate(due.getDate() + 30);
    const inv = { id: nextId('inv', new Set(invs.map(i => i.id))), invoiceNumber: _noComplet('inv', 'F', year), status: 'unpaid', issuedAt: new Date().toISOString(), dueDate: due.toISOString(), paidAt: null, ...data };
    invs.push(inv); saveInvoices(invs);
    // Même raison que createOrder : `_out.cloud` permet à la caisse de VÉRIFIER.
    if (_out && _out.localSeul) return inv;   // la caisse hors ligne (2026-11-22) : voir createOrder
    // (2026-10-19, lot S1) numéro de facture déjà pris : renuméroté et réessayé (voir createOrder).
    const _pi = _creerEnBase('invoices', inv.id, (id) => getInvoices().find((v) => v.id === id), (id) => {
      const toutes = getInvoices(); const i = toutes.findIndex((v) => v.id === id);
      if (i >= 0) {
        const nouveau = _noComplet('inv', 'F', new Date().getFullYear());
        toutes[i] = { ...toutes[i], invoiceNumber: nouveau }; saveInvoices(toutes);
        inv.invoiceNumber = nouveau;
      }
      return id;
    });
    if (_out) _out.cloud = _pi; else _pi.catch(_logEchec('upsert invoices'));
    return inv;
  };
return Object.assign({}, env.db, { getUsers, getOrders, saveOrders, getOrderById, getInvoices, saveInvoices, getInvoiceById, createUser, createOrder, createInvoice, reserveOrderNumber, reserveInvoiceNumber });
})();
// ── admin.js : la caisse ──
const fmt = n => `${parseFloat(n||0).toFixed(2)} $`;
const _hp = (perm) => {
    if (typeof Staff === 'undefined') return true;
    const s = Staff.getCurrentStaff();
    return !s || Staff.hasPermission(s, perm);
  };
const _posMontant = (v) => {
    const n = parseFloat(String(v == null ? "" : v).replace(/[\s\u00a0\u202f$]/g, "").replace(",", "."));
    return Math.max(0, isFinite(n) ? n : 0);
  };
const _posPct = (v) => {
    const n = parseFloat(String(v == null ? '' : v).replace(/[\s\u00a0\u202f%]/g, '').replace(',', '.'));
    return isFinite(n) ? Math.min(100, Math.max(0, n)) : 0;
  };
const _posArr = (n) => Math.round((+n || 0) * 100) / 100;
const _posJetonPrix = (j) => /^[a-f0-9]{48}$/.test(String(j || ''));
const _posSuperadmin = () => {
    try { const c = typeof Staff !== 'undefined' && Staff.getCurrentStaff && Staff.getCurrentStaff(); return !!(c && String(c.role || '').toLowerCase() === 'superadmin'); }
    catch (e) { return false; }
  };
const _posAutorise = (a) => !!(a && (_posJetonPrix(a.jeton) || (a.superadmin === true && _posSuperadmin())));
const _posLignesNettes = (lignes) => (lignes || []).map((l) => {
    const brut = _posArr(l.prixOriginal != null ? l.prixOriginal : l.price);
    const pf = l && l.prixForce;
    const prixF = _posAutorise(pf) ? _posArr(_posMontant(pf.prix)) : 0;
    if (prixF > 0) {
      return Object.assign({}, l, { prixOriginal: brut, rabaisPct: 0, price: prixF,
        prixForce: _posJetonPrix(pf.jeton)
          ? { jeton: String(pf.jeton), prix: prixF, par: String(pf.par || '').trim().slice(0, 120) }
          : { superadmin: true, prix: prixF },
        rabaisNote: String(l.rabaisNote || '').trim().slice(0, 200) });
    }
    const pct = _posPct(l.rabaisPct);
    const net = pct > 0 ? Math.round(brut * (100 - pct)) / 100 : brut;
    const o = Object.assign({}, l, { prixOriginal: brut, rabaisPct: pct, price: net,
      rabaisNote: pct > 0 ? String(l.rabaisNote || '').trim().slice(0, 200) : '' });
    delete o.prixForce;
    return o;
  });
const _posTotauxDe = (lignes, prov, liv, rab, rabType) => {
    const _liv = _posMontant(liv);
    const _prov = String(prov || 'QC');
    const nettes = _posLignesNettes(lignes);
    const items = nettes.map(l => ({ price: l.price, quantity: l.quantity }));
    const sousNet = _posArr(nettes.reduce((s, l) => s + l.price * (l.quantity || 0), 0));
    const rabaisLignes = _posArr(nettes.reduce((s, l) => s + (l.prixOriginal - l.price) * (l.quantity || 0), 0));
    const type = rabType === 'pct' ? 'pct' : 'montant';
    const valeur = type === 'pct' ? _posPct(rab) : _posMontant(rab);
    const _rab = Math.min(sousNet, type === 'pct' ? _posArr(sousNet * valeur / 100) : valeur);
    // ⚠ Moteur de la boutique, jamais un calcul local (règle 1).
    const t = (typeof Cart !== 'undefined' && Cart.calcTotals)
      ? Cart.calcTotals(items, 0, _rab, _liv, { province: _prov, country: 'CA' })
      : null;
    return { t, liv: _liv, rab: _rab, prov: _prov, nettes, rabaisLignes, rabType: type, rabValeur: valeur };
  };
const _posClients = () => {
    try {
      return (DB.getUsers() || []).filter(u => u && !u.deleted && (u.role || 'customer') === 'customer');
    } catch (e) { return []; }
  };
const _posNorm = (s) => String(s == null ? '' : s).trim().toLowerCase();
const _posVerifierPaiementCoeur = async (hcId, orderId) => {
    /* (2026-10-25, audit) `_can` n'existe QUE dans `_recherchesDonnees` : ici il levait un
       ReferenceError, et la vérification répondait toujours « échec ». `_hp` est la garde du module. */
    if (!_hp('orders:edit')) return { ok: false, motif: 'droit' };
    if (!hcId) return { ok: false, motif: 'lien_absent' };
    let etat = null, numero = '';
    try {
      const r = await fetch('/square-hosted.php', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify', hcId: String(hcId) }),
      });
      const j = await r.json().catch(() => null);
      etat = (j && j.ok) ? j.status : null;
      numero = (j && j.orderNum) || '';
    } catch (e) { etat = null; }
    /* ⚠ LE STOCK NE SE DECOMPTE QUE SUR UN << paid >> CONFIRME PAR SQUARE, et
       jamais sur notre propre etat : c est la seule autorite sur ce qui a ete
       encaisse. */
    if (etat === 'paid') {
      let stockOk = false;
      try { const r2 = await TursoDB.stockCommit(String(orderId || '')); stockOk = !!(r2 && r2.ok); }
      catch (e) { stockOk = false; }
      try { if (typeof TursoDB !== 'undefined' && TursoDB.fetchAll) await TursoDB.fetchAll(); } catch (e) {}
      return { ok: true, etat: 'paye', numero, stockOk };
    }
    if (etat === 'canceled')  return { ok: true, etat: 'annule' };
    if (etat === 'underpaid') return { ok: true, etat: 'insuffisant' };
    return { ok: true, etat: 'attente' };
  };
const _POS_FILE = 'elg_caisse_file';
const _posFileLire = () => { try { const a = JSON.parse(localStorage.getItem(_POS_FILE) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
const _posFileEcrire = (a) => { try { localStorage.setItem(_POS_FILE, JSON.stringify(a)); } catch (e) {} };
const _posTaire = (ms) => { try { window.__szCaisseHorsLigne = Date.now() + (ms || 20000); } catch (e) {} };
const _posSonde = async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
    const ac = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    const minut = setTimeout(() => { try { if (ac) ac.abort(); } catch (e) {} }, 4000);
    try {
      const r = await fetch('/turso-proxy.php', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'session_validate', session: '' }), cache: 'no-store', signal: ac ? ac.signal : undefined });
      return r.status < 500;
    } catch (e) { return false; }
    finally { clearTimeout(minut); }
  };
const _posErrReseau = (e) => { const s = e && e.status; return !s || s >= 500 || s === 408 || s === 429; };
const _posFileAjouter = (v) => { const a = _posFileLire().filter((x) => x.commandeId !== v.commandeId); a.push(v); _posFileEcrire(a); _posFileArmer(); };
const _posPousser = async (v, table) => {
    const estCmd = table === 'orders', id = estCmd ? v.commandeId : v.factureId;
    for (let essai = 0; ; essai++) {
      let loc = estCmd ? DB.getOrderById(id) : DB.getInvoiceById(id);
      if (!loc) {
        loc = estCmd ? v.commande : v.facture;
        try {
          if (estCmd) DB.saveOrders(DB.getOrders().filter((o) => o.id !== id).concat([loc]));
          else DB.saveInvoices(DB.getInvoices().filter((x) => x.id !== id).concat([loc]));
        } catch (e) {}
      }
      try {
        await TursoDB.upsert(table, id, loc);
        if (estCmd) v.commande = loc; else v.facture = loc;
        return;
      } catch (e) {
        if (essai < 3 && String((e && e.message) || '') === 'numero_pris') {
          const champ = estCmd ? 'orderNumber' : 'invoiceNumber';
          const avant = loc[champ], neuf = estCmd ? DB.reserveOrderNumber() : DB.reserveInvoiceNumber();
          const maj = Object.assign({}, loc, { [champ]: neuf });
          if (estCmd) {
            DB.saveOrders(DB.getOrders().map((o) => o.id === id ? maj : o)); v.commande = maj; v.numero = neuf;
            // La facture porte le numéro de SA commande : elle suit.
            if (DB.getInvoiceById(v.factureId)) DB.saveInvoices(DB.getInvoices().map((x) => x.id === v.factureId ? Object.assign({}, x, { orderNumber: neuf }) : x));
            if (v.facture) v.facture = Object.assign({}, v.facture, { orderNumber: neuf });
          } else { DB.saveInvoices(DB.getInvoices().map((x) => x.id === id ? maj : x)); v.facture = maj; }
          (v.renum = v.renum || []).push({ de: avant, a: neuf });
          try { Staff.addLog('action', 'Vente hors ligne : le numéro ' + avant + ' avait été pris pendant la coupure — devient ' + neuf + '.', { section: 'orders' }); } catch (x) {}
          continue;
        }
        throw e;
      }
    }
  };
let _posFileEnCours = null, _posFileMinut = null;
const _posFileMaj = (cid, fn) => { const a = _posFileLire(); const v = a.find((x) => x.commandeId === cid); if (!v) return null; fn(v); _posFileEcrire(a); return v; };
const _posFileRetirer = (cid) => { _posFileEcrire(_posFileLire().filter((x) => x.commandeId !== cid)); };
const _posBorne = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('délai'), { status: 0 })), ms || 25000))]);
const _posFileEnvoyer = () => {
    if (_posFileEnCours) return _posFileEnCours;
    _posFileEnCours = (async () => {
      const ids = _posFileLire().filter((v) => !v.refus && !v.envoyeeLe).map((v) => v.commandeId);
      if (!ids.length) { const a0 = _posFileLire(); return { ok: true, envoyees: 0, reste: a0.length, refusees: a0.filter((v) => v.refus).length }; }
      // Sans session du personnel (déconnecté, session échue), rien ne part : la file attend la reconnexion.
      let _perso = false;
      try { _perso = !!(typeof Staff !== 'undefined' && Staff.getCurrentStaff && Staff.getCurrentStaff()); } catch (e) {}
      if (!_perso) { const a0 = _posFileLire(); return { ok: false, motif: 'session', envoyees: 0, reste: a0.length, refusees: a0.filter((v) => v.refus).length }; }
      if (!(await _posSonde())) { _posTaire(40000); const a0 = _posFileLire(); return { ok: false, motif: 'hors_ligne', envoyees: 0, reste: a0.length, refusees: a0.filter((v) => v.refus).length }; }
      let envoyees = 0, coupe = false;
      for (const cid of ids) {
        if (coupe) break;
        const v = _posFileLire().find((x) => x.commandeId === cid);
        if (!v || v.refus || v.envoyeeLe) continue;
        v.fait = v.fait || {};
        const noter = () => _posFileMaj(cid, (x) => { x.fait = v.fait; x.commande = v.commande; x.facture = v.facture; x.numero = v.numero; if (v.renum) x.renum = v.renum; if (v.avisCourriel) x.avisCourriel = v.avisCourriel; });
        try {
          if (!v.fait.commande) { await _posBorne(_posPousser(v, 'orders')); v.fait.commande = true; noter(); }
          if (!v.fait.facture) { await _posBorne(_posPousser(v, 'invoices')); v.fait.facture = true; noter(); }
          if (!v.fait.stock) {
            const r = await _posBorne(TursoDB.stockCommit(v.commandeId));
            if (!(r && r.ok)) throw Object.assign(new Error((r && r.erreur) || 'stock non décompté'), { status: (r && r.status) || 0 });
            v.fait.stock = true; noter();
          }
          if (!v.fait.points) {
            if (v.cliId && TursoDB.pointsAttribuer) {
              try { await _posBorne(TursoDB.pointsAttribuer(v.commandeId)); }
              catch (e) { if (_posErrReseau(e) || (e && e.status === 401)) throw e; }   // un vrai refus (programme éteint…) : on passe
            }
            v.fait.points = true; noter();
          }
          if (v.courriel && !v.fait.courriel) {
            // Un courriel REFUSÉ n'arrête pas la file : il se renvoie depuis Facturation, et le journal le dit.
            try { await _posBorne(TursoDB.courrielBoutique({ type: 'commande', orderId: v.commandeId })); }
            catch (e) { if (_posErrReseau(e) || (e && e.status === 401)) throw e; v.avisCourriel = String((e && e.message) || e); }
            v.fait.courriel = true; noter();
          }
          _posFileRetirer(cid); envoyees++;
          try {
            Staff.addLog('action', 'Vente hors ligne ' + (v.numero || v.commandeId) + ' (' + fmt(v.total) + ', ' + (v.moyen || '') + ') envoyée au nuage'
              + ' — saisie le ' + String(v.creeLe || '').slice(0, 16).replace('T', ' ') + (v.par ? ' par ' + v.par : '')
              + (v.avisCourriel ? ' ; facture NON envoyée par courriel (' + v.avisCourriel + ')' : '') + '.', { section: 'orders' });
          } catch (x) {}
        } catch (e) {
          const err = String((e && e.message) || e).slice(0, 200), net = _posErrReseau(e);
          let refus = '';
          if (net) { coupe = true; _posTaire(40000); }
          // Session échue (401) : pas un refus de la VENTE — la file s'arrête et reprendra à la reconnexion.
          else if (e && e.status === 401) { coupe = true; }
          else {
            // ⚠ UN REFUS N'EST PAS RÉESSAYÉ EN BOUCLE : la vente reste dans la file, marquée, pour qu'une personne
            // tranche (« Réessayer les refusées » dans la caisse la relance).
            refus = (TursoDB.refusLisible && TursoDB.refusLisible(e)) || err;
            try { Staff.addLog('action', 'Vente hors ligne ' + (v.numero || v.commandeId) + ' REFUSÉE par le serveur : ' + refus, { section: 'orders' }); } catch (x) {}
          }
          _posFileMaj(cid, (x) => { x.fait = v.fait; x.commande = v.commande; x.facture = v.facture; x.numero = v.numero; x.essais = (x.essais || 0) + 1; x.erreur = err; x.essaiLe = new Date().toISOString(); if (refus) x.refus = refus; });
        }
      }
      if (envoyees) { try { if (TursoDB.fetchAll) await TursoDB.fetchAll(); } catch (e) {} }
      const reste = _posFileLire();
      if (!reste.some((v) => !v.refus)) _posFileDesarmer();
      return { ok: !coupe, envoyees, reste: reste.length, refusees: reste.filter((v) => v.refus).length };
    })().finally(() => { _posFileEnCours = null; });
    return _posFileEnCours;
  };
function _posFileArmer() {
    if (_posFileMinut) return;
    _posFileMinut = setInterval(() => { _posFileEnvoyer().catch(() => {}); }, 30000);
  }
function _posFileDesarmer() { if (_posFileMinut) { clearInterval(_posFileMinut); _posFileMinut = null; } }
const _posFileEtat = async (sonder) => {
    const a = _posFileLire();
    const enLigne = sonder ? await _posSonde() : !(typeof navigator !== 'undefined' && navigator.onLine === false);
    return { ok: true, enLigne, attente: a.filter((v) => !v.refus).length, refusees: a.filter((v) => v.refus).length,
      ventes: a.slice(0, 50).map((v) => ({ numero: v.numero || '', total: +v.total || 0, creeLe: v.creeLe || '', client: v.client || '',
        refus: v.refus || '', erreur: v.erreur || '', essais: v.essais || 0, renum: v.renum || [] })) };
  };
const _posFileRelancer = () => { const a = _posFileLire(); a.forEach((v) => { delete v.refus; }); _posFileEcrire(a); _posFileArmer(); return _posFileEnvoyer(); };
const _posTapAdresse = (jeton) => {
    let h = 'https://www.sandriza.com';
    try {
      const n = String(location.hostname || '');
      if (/sandriza\.ca$/i.test(n)) h = 'https://www.sandriza.ca';
      else if (n === 'localhost' || n === '127.0.0.1') h = location.origin;
    } catch (e) {}
    return h + '/tap.php?j=' + encodeURIComponent(jeton);
  };
const _posTapDemarrer = async (d) => {
    d = d || {};
    const lignes = Array.isArray(d.lignes) ? d.lignes : [];
    if (!lignes.length) return { ok: false, motif: 'aucun_article' };
    const tt = _posTotauxDe(lignes, d.prov, d.liv, d.rab, d.rabType);
    const cents = Math.round(((tt.t && tt.t.total) || 0) * 100);
    if (!(cents >= 100)) return { ok: false, motif: 'tap_minimum' };
    if (!(await _posSonde())) return { ok: false, motif: 'tap_hors_ligne' };
    if (typeof TursoDB === 'undefined' || !TursoDB.tap) return { ok: false, motif: 'indisponible' };
    const r = await TursoDB.tap('creer', { cents, ref: 'caisse' });
    if (!r || r.ok !== true || !r.jeton) return { ok: false, motif: (r && r.motif) === 'droit' ? 'droit' : (r && r.motif) === 'montant' ? 'tap_montant' : 'reseau' };
    const url = _posTapAdresse(r.jeton);
    let qr = '';
    try { qr = (typeof QR !== 'undefined' && QR.qrSvg) ? QR.qrSvg(url) : ''; } catch (e) { qr = ''; }
    return { ok: true, jeton: String(r.jeton), cents, total: cents / 100, expire: +r.expire || 0, url, qr };
  };
const _posTapEtat = async (jeton) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.tap) return { ok: false, motif: 'indisponible' };
    const r = await TursoDB.tap('etat', { jeton: String(jeton || '') });
    return (r && r.ok === true) ? { ok: true, statut: String(r.statut || ''), motif: String(r.motif || ''), expire: +r.expire || 0, consomme: !!r.consomme }
      : { ok: false, motif: (r && r.motif) || 'reseau' };
  };
const _posTapAnnuler = async (jeton) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.tap) return { ok: false, motif: 'indisponible' };
    const r = await TursoDB.tap('annuler', { jeton: String(jeton || '') });
    return { ok: !!(r && r.ok) };
  };
const _posVente = async (d) => {
    d = d || {};
    const avis = [];
    const lignes = Array.isArray(d.lignes) ? d.lignes : [];
    if (!lignes.length) return { ok: false, motif: 'aucun_article', avis };
    const tt = _posTotauxDe(lignes, d.prov, d.liv, d.rab, d.rabType);
    const t = tt.t, liv = tt.liv, prov = tt.prov;
    const rabNote = String(d.rabNote || '').trim().slice(0, 200);
    if (!t || !(t.total > 0)) return { ok: false, motif: 'total_invalide', avis };
    /* LA CAISSE HORS LIGNE (2026-11-22) : on SONDE avant d'écrire quoi que ce soit — voir _posSonde. */
    const _hl = !(await _posSonde());
    if (_hl) _posTaire(30000);
    if (_hl && String(d.moyen || '') === 'lien') return { ok: false, motif: 'lien_hors_ligne', avis };
    if (_hl && String(d.moyen || '') === 'tap') return { ok: false, motif: 'tap_hors_ligne', avis };
    if (String(d.moyen || '') === 'tap' && !/^[a-f0-9]{32}$/.test(String(d.tapJeton || ''))) return { ok: false, motif: 'tap_jeton', avis };
    /* ⚠ LES PRIX MODIFIÉS SE REVÉRIFIENT AU SERVEUR AVANT D'ÉCRIRE (2026-10-14). C'est l'écriture qui
       réclame les jetons — mais une autorisation échue découverte là laisserait une vente enregistrée sur
       ce poste et REFUSÉE par le nuage. On demande donc d'abord : au moindre doute, la vente n'a pas lieu,
       et l'écran dit de retaper le NIP. Une panne répond « non », jamais « oui ». */
    /* ➕ LES RABAIS AUSSI (2026-10-14, sa demande) : un rabais d'article et un rabais sur la vente exigent
       le même NIP, sauf pour l’administrateur général. Sans autorisation, la vente n'a pas lieu — le serveur
       la refuserait de toute façon (403 rabais_sans_nip), mais après l'avoir écrite sur ce poste. */
    const _chef = _posSuperadmin();
    const _rabNip = (d.rabNip && _posJetonPrix(d.rabNip.jeton)) ? { jeton: String(d.rabNip.jeton) } : null;
    if (!_chef && tt.nettes.some(l => l.rabaisPct > 0 && !_posAutorise(l.rabaisNip))) return { ok: false, motif: 'rabais_nip_requis', avis };
    if (!_chef && tt.rab > 0 && !_rabNip) return { ok: false, motif: 'rabais_nip_requis', avis };
    const _aVerifier = [];
    tt.nettes.forEach((l) => {
      if (l.prixForce && l.prixForce.jeton) _aVerifier.push({ jeton: l.prixForce.jeton, productId: l.productId, prix: l.price });
      if (!_chef && l.rabaisPct > 0) _aVerifier.push({ jeton: l.rabaisNip.jeton, productId: 'rabais:' + l.productId, prix: l.rabaisPct });
    });
    if (!_chef && tt.rab > 0) _aVerifier.push({ jeton: _rabNip.jeton, productId: 'vente:' + tt.rabType, prix: tt.rabValeur });
    // Hors ligne, un jeton de NIP ne peut pas être vérifié : la vente n'a pas lieu (l'accepter le contournerait).
    if (_aVerifier.length && _hl) return { ok: false, motif: 'nip_hors_ligne', avis };
    if (_aVerifier.length) {
      let jok = false;
      try {
        const rj = await TursoDB.caissePrixJetonsEtat(_aVerifier);
        jok = !!(rj && rj.ok === true);
      } catch (e) { jok = false; }
      if (!jok) return { ok: false, motif: 'prix_nip_echu', avis };
    }
    /* ⚠⚠ LE CLIENT EST OBLIGATOIRE (decision de l utilisateur, 2026-08-07).
       Il ne l etait pas : le nom retombait sur << Vente au comptoir >>, et l on
       accumulait des ventes anonymes impossibles a rattacher a qui que ce soit —
       ni historique, ni retour, ni recours si une piece est contestee.
       ⚠ LA REGLE VIT ICI, dans le coeur, et non dans un ecran : les DEUX caisses
       (la page et la fenetre native) doivent y etre soumises. Posee dans une seule
       interface, elle aurait ete contournable par l autre sans que rien ne le dise. */
    const nom = String(d.nom || '').trim();
    if (!nom) return { ok: false, motif: 'client_requis', avis };
    const courriel = String(d.courriel || '').trim();
    const tel = String(d.tel || '').trim();
    /* (2026-11-22, sa demande) L'ENTREPRISE ET L'ADRESSE DE FACTURATION saisies au comptoir : sur la commande et la
       facture, et dans le PROFIL du client au moment de la vente. ⚠ Les taxes n'en tiennent pas compte : au comptoir,
       c'est la province de la vente (lieu de fourniture), comme avant. */
    const entreprise = String(d.entreprise || '').trim().slice(0, 120);
    const _fs = (d.facturation && typeof d.facturation === 'object') ? d.facturation : null;
    const facturation = (_fs && String(_fs.street || '').trim()) ? {
      street: String(_fs.street).trim().slice(0, 160), city: String(_fs.city || '').trim().slice(0, 80),
      province: String(_fs.province || 'QC').trim().slice(0, 4), postalCode: String(_fs.postalCode || '').trim().toUpperCase().slice(0, 10),
      country: String(_fs.country || 'Canada').trim().slice(0, 40) } : null;
    const moyen = String(d.moyen || 'terminal');
    const note = String(d.note || '').trim();
    const _st = Staff.getCurrentStaff && Staff.getCurrentStaff();
    const _par = _st ? ((_st.firstName || '') + ' ' + (_st.lastName || '')).trim() : '';
    const _mots = nom.split(/\s+/);

    /* ── LE COMPTE DE LA CLIENTE, AVANT LA COMMANDE ──────────────────────────
       Il faut son identifiant pour lier la vente : le créer après reviendrait à
       écrire une commande orpheline, puis à la rattacher — deux écritures, et une
       fenêtre où l'historique est faux.
       ⚠ ON NE CRÉE JAMAIS DE DOUBLON. Si l'adresse existe déjà, on RELIE au compte
       existant au lieu d'en ouvrir un second : deux fiches pour la même personne,
       c'est un historique coupé en deux et deux droits de retour distincts. */
    let cliId = d.cliId || null;
    let compteNeuf = false;
    const veutCompte = !!d.veutCompte;
    const _mailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(courriel);
    if (!cliId && courriel && _mailOk) {
      const dejaLa = _posClients().find(u => _posNorm(u.email) === _posNorm(courriel));
      if (dejaLa) cliId = dejaLa.id;
    }
    if (!cliId && veutCompte && _hl) {
      // Hors ligne (2026-11-22) : le compte ne s'ouvre pas (son courriel de finalisation part du serveur). La vente, si.
      avis.push({ ton: 'warning', texte: 'Hors ligne : le compte client n’a pas été ouvert — la vente est enregistrée sans compte. Ouvrez-le au retour du réseau.' });
    } else if (!cliId && veutCompte) {
      // ⚠ ON REFUSE LA VENTE ENTIÈRE, comme avant : ouvrir un compte a été demandé
      // expressément, et l'ignorer en silence ferait repartir la cliente en croyant
      // qu'elle en a un.
      if (!_mailOk) return { ok: false, motif: 'courriel_invalide', avis };
      try {
        const _m = nom.split(/\s+/);
        const u = DB.createUser({
          firstName: _m[0] || '', lastName: _m.slice(1).join(' ') || '',
          email: courriel, phone: tel,
          // ⚠ LOI 25 : AUCUN CONSENTEMENT PRÉSUMÉ. Ces deux drapeaux restent faux
          // et ne sont pas négociables ici — la personne les posera elle-même
          // depuis son compte ou un formulaire d'inscription.
          emailConsent: false, smsConsent: false,
          // ⚠ LA PROVENANCE EST ÉCRITE. On doit pouvoir répondre « d'où vient ce
          // compte ? » des années plus tard, à la personne comme à un enquêteur.
          source: 'pos', createdBy: _par || 'personnel',
          address: { street: '', city: '', province: prov, postalCode: '', country: 'Canada' },
        });
        cliId = u && u.id ? u.id : null;
        compteNeuf = !!cliId;
        if (typeof Staff !== 'undefined' && Staff.addLog) {
          Staff.addLog('action', 'Compte client ouvert au comptoir pour ' + courriel + ' (sans consentement marketing).');
        }
      } catch (e) {
        // ⚠ ON N'ABANDONNE PAS LA VENTE POUR AUTANT. L'article part avec la
        // cliente : refuser d'encaisser parce qu'un compte n'a pas pu être créé
        // serait disproportionné. On le DIT, et la vente se fait sans compte.
        avis.push({ ton: 'error', texte: 'Compte non créé (' + (e.message || e) + ') — la vente est enregistrée sans compte.' });
      }
    }

    /* ⚠ LA LIGNE GARDE SON PRIX D'ORIGINE, SON POURCENTAGE ET SA REMARQUE : c'est
       ce que lisent la facture et le registre des rabais de l'Inventaire. Sans
       eux, un 25 % accordé pour un défaut serait indiscernable d'une erreur de
       prix. ⚠ La REMARQUE ne va qu'au registre et au journal : ni la facture, ni
       le courriel, ni l'afficheur ne la montrent (sa demande du 2026-10-05). */
    /* LE PRIX MODIFIÉ (2026-10-14) : prix d'origine, nouveau prix, jeton du NIP et motif. Le serveur
       RÉCLAME le jeton et réécrit `par`/`parId`/`quand` d'après lui — ce qu'on met ici n'est qu'une
       proposition. `discountNote` porte le motif comme pour un rabais : même remarque interne, mêmes
       lecteurs (registre, journal) ; ni le courriel ni l'afficheur ne la montrent. */
    const items = tt.nettes.map(l => Object.assign({ productId: l.productId, name: l.name, sku: l.sku || '',
      size: l.size, color: l.color,
      price: l.price, quantity: l.quantity, subtotal: parseFloat((l.price * l.quantity).toFixed(2)) },
      l.rabaisPct > 0 ? { originalPrice: l.prixOriginal, discountPct: l.rabaisPct, discountNote: l.rabaisNote,
        rabaisNip: _chef ? { superadmin: true } : { jeton: l.rabaisNip.jeton } } : {},
      l.prixForce ? { originalPrice: l.prixOriginal, discountNote: l.rabaisNote,
        prixForce: Object.assign(l.prixForce.jeton ? { jeton: l.prixForce.jeton } : { superadmin: true },
          { prix: l.price, prixOrigine: l.prixOriginal, par: l.prixForce.par || _par, motif: l.rabaisNote }) } : {}));
    // Le rabais sur la VENTE, tel qu'il a été saisi : type, valeur, montant, remarque — et son jeton de NIP,
    // que le serveur RÉCLAME puis remplace par `autorisation` (qui, quand).
    const posDiscount = tt.rab > 0
      ? Object.assign({ type: tt.rabType, valeur: tt.rabValeur, montant: tt.rab, note: rabNote }, (!_chef && _rabNip) ? { jeton: _rabNip.jeton } : {})
      : null;
    const dest = { province: prov, country: 'CA' };
    const expedition = { firstName: _mots[0] || 'Vente', lastName: _mots.slice(1).join(' ') || 'comptoir',
      email: courriel, phone: tel,
      address: { street: '', city: '', province: prov, postalCode: '', country: 'Canada' } };

    /* TAP TO PAY : le jeton se CONSOMME ici, juste avant d'écrire — après toutes les règles qui peuvent refuser la
       vente (client, NIP…), pour qu'un refus ne brûle pas un paiement. Le serveur exige « payé », pas encore consommé,
       et EXACTEMENT ce total. Le paiement Square rejoint la commande : remboursable au moyen d'origine. */
    let _tap = null;
    if (moyen === 'tap') {
      const rc = (typeof TursoDB !== 'undefined' && TursoDB.tap)
        ? await TursoDB.tap('consommer', { jeton: String(d.tapJeton), cents: Math.round(t.total * 100), ref: nom.slice(0, 60) })
        : { ok: false, motif: 'indisponible' };
      if (!rc || rc.ok !== true) return { ok: false, motif: 'tap_' + String((rc && rc.motif) || 'reseau'), avis };
      _tap = { p: String((rc.paiements || [])[0] || ''), o: String(rc.sq_commande || ''), tous: (rc.paiements || []).map(String) };
    }
    // ⚠ MÊME createOrder que la boutique : même numéroteur, même facture liée.
    const _sync = _hl ? { localSeul: true } : {}, _syncF = _hl ? { localSeul: true } : {};
    const _posMaintenant = new Date().toISOString();
    const cmd = DB.createOrder({
      // ⚠ `userId` — C'EST LUI QUI FAIT L'HISTORIQUE. Sans lui, la vente existait
      // dans les listes de l'administration mais nulle part dans le compte de la
      // cliente : ni dans « Mes commandes », ni pour une demande de retour, ni
      // pour le calcul de sa fidélité.
      userId: cliId,
      items, subtotal: t.subtotal, discount: t.discount, tps: t.tps, tvq: t.tvq,
      taxLines: t.taxLines, taxDestination: dest, shippingCost: liv, total: t.total,
      // Un lien de paiement laisse la commande EN ATTENTE : elle n'est pas payée.
      // La marquer « confirmée » ferait apparaître un revenu qui n'existe pas encore.
      // ⚠ PAYÉE, ELLE EST « LIVRÉE » D'OFFICE (sa demande du 2026-10-05 : « je n'ai
      // pas à faire de préparation ») : l'article part avec la cliente. Pas
      // « confirmed » (elle tomberait dans la Préparation), ni « shipped » (sans
      // numéro de suivi, rien ne la ferait jamais quitter « En livraison »).
      // Le lien Square fait de même au paiement (square-hosted.php).
      status: (moyen === 'lien') ? 'pending' : 'delivered',
      ...(moyen === 'lien' ? {} : { shippedAt: _posMaintenant, deliveredAt: _posMaintenant.slice(0, 10),
        completedAt: _posMaintenant, completedBy: _par }),
      shipping: Object.assign({}, expedition, entreprise ? { company: entreprise } : {}), billingAddress: facturation,
      notes: note, paymentMethod: moyen, posSale: true, posBy: _par, posDiscount,
      // (2026-11-22, module Employés) l'IDENTIFIANT du vendeur : ses commissions ne dépendent plus de son nom.
      ...(_st && _st.id ? { posById: _st.id } : {}),
      ...(_tap ? { squarePaymentId: _tap.p, squareOrderId: _tap.o, tapToPay: true } : {}),
      // La trace de la coupure (2026-11-22) : la pièce a été SAISIE hors ligne et envoyée plus tard.
      ...(_hl ? { posHorsLigne: true } : {}),
    }, _sync);
    const fac = DB.createInvoice({
      orderId: cmd.id, customerName: nom, customerEmail: courriel, customerCompany: entreprise || null,
      customerAddress: facturation || expedition.address, shippingAddress: expedition.address,
      items, subtotal: t.subtotal, discount: t.discount, tps: t.tps, tvq: t.tvq,
      taxLines: t.taxLines, taxDestination: dest, shippingCost: liv, total: t.total,
      status: (moyen === 'lien') ? 'unpaid' : 'paid', orderNumber: cmd.orderNumber,
      // ⚠ LE DRAPEAU MANQUAIT SUR LA FACTURE. La COMMANDE portait déjà `posSale` et
      // `posBy`, mais la facture non : rien ne distinguait une facture de comptoir
      // d'une vente en ligne, ni dans la liste, ni sur le document imprimé. En
      // comptabilité, savoir qu'une pièce a été SAISIE À LA MAIN change la façon de
      // la vérifier — c'est le premier endroit où l'on cherche une erreur de frappe.
      posSale: true, posBy: _par, posDiscount, ...(_hl ? { posHorsLigne: true } : {}),
    }, _syncF);
    // (2026-11-22) Le PROFIL suit ce qui a été saisi au comptoir : entreprise et adresse de facturation (seulement ce qui
    // a été rempli ; rien n'est effacé). Hors ligne, la fiche locale change et l'écriture part avec la prochaine synchro.
    if (cliId && (entreprise || facturation)) {
      try {
        const _patch = {};
        if (entreprise) _patch.company = entreprise;
        if (facturation) _patch.billingAddress = facturation;
        DB.updateUser(cliId, _patch);
      } catch (e) { avis.push({ ton: 'warning', texte: 'Le profil du client n’a pas pu être mis à jour (' + (e.message || e) + ').' }); }
    }
    if (_hl) {
      // Hors ligne : le lien commande → facture s'écrit sur CE poste ; la file pousse la commande entière.
      DB.saveOrders(DB.getOrders().map((o) => o.id === cmd.id ? Object.assign({}, o, { invoiceId: fac.id }) : o));
      cmd.invoiceId = fac.id;
    } else DB.updateOrder(cmd.id, { invoiceId: fac.id });

    /* ── LE STOCK N'EST DÉCOMPTÉ QUE SI L'ARGENT EST PRIS ────────────────────
       Vente au comptoir : l'article part avec la cliente, on décompte tout de suite.
       Vente au TÉLÉPHONE : elle n'a encore rien payé. Décompter maintenant
       immobiliserait du stock pour une vente qui peut ne jamais se conclure — et
       personne ne saurait pourquoi l'inventaire est faux. On décompte donc au
       moment où Square confirme (bouton « Vérifier le paiement », ou retour
       automatique de la cliente). `stock_commit` est idempotent : aucun risque de
       double décompte. */
    let stockOk = false;
    if (moyen !== 'lien' && !_hl) {
      try { const r = await TursoDB.stockCommit(cmd.id); stockOk = !!(r && r.ok); } catch (e) {}
    }

    // On VÉRIFIE que la vente a atteint la base : une vente au marché perdue parce
    // que le réseau a lâché serait exactement le trou qu'on vient de fermer ailleurs.
    let nuageOk = !_hl, _errNuage = null;
    if (!_hl) {
      try {
        await Promise.race([Promise.all([_sync.cloud, _syncF.cloud]),
          new Promise((_, rej) => setTimeout(() => rej(new Error('délai')), 12000))]);
      } catch (e) { nuageOk = false; _errNuage = e; }
    }
    /* ⚠ LE RÉSEAU QUI TOMBE PENDANT LA VENTE (2026-11-22) : la sonde a dit « en ligne », puis l'écriture n'a pas
       passé (pas de réponse, base injoignable, délai). Avant, la vente restait sur ce poste SANS RIEN pour la
       pousser plus tard. Elle entre maintenant dans la file, comme une vente faite hors ligne. Un REFUS du serveur
       (4xx) n'y entre pas : c'est une décision, pas une panne — l'écran le dit. */
    const _enFile = _hl || (!nuageOk && moyen !== 'lien' && _posErrReseau(_errNuage));
    if (_enFile) {
      const _rm = String(d.remise || 'courriel');
      const _mailVoulu = !!(courriel && _mailOk && (_rm === 'courriel' || _rm === 'deux'));
      _posFileAjouter({ commandeId: cmd.id, factureId: fac.id, numero: cmd.orderNumber, total: t.total, moyen, par: _par,
        client: nom, cliId: cliId || '', courriel: _mailVoulu, creeLe: _posMaintenant,
        commande: DB.getOrderById(cmd.id) || cmd, facture: DB.getInvoiceById(fac.id) || fac,
        fait: { stock: stockOk, points: !cliId } });
    }

    // Le libellé doit dire la vérité : « enregistrée » pour un paiement déjà reçu,
    // « EN ATTENTE DE PAIEMENT » pour un lien. Un journal qui confond les deux ferait
    // croire à un revenu encaissé.
    Staff.addLog('action', 'Vente au comptoir ' + cmd.orderNumber
      + (moyen === 'lien' ? ' créée EN ATTENTE DE PAIEMENT (' : (_enFile ? ' enregistrée HORS LIGNE sur ce poste, en attente d’envoi (' : ' enregistrée ('))
      + fmt(t.total) + ', ' + moyen + ')' + (_par ? ' par ' + _par : ''), { section: 'orders' });
    // ⚠ UN RABAIS ACCORDÉ À LA MAIN SE JOURNALISE, avec sa remarque : c'est de
    // l'argent laissé sur la table, et l'on doit pouvoir dire qui l'a décidé.
    const _rabArt = items.filter(i => i.discountPct > 0);
    const _prixMod = items.filter(i => i.prixForce);
    if (_prixMod.length) {
      Staff.addLog('action', 'Prix modifié au comptoir ' + cmd.orderNumber + ' (NIP vérifié par le serveur) : '
        + _prixMod.map(i => i.name + ' ' + fmt(i.originalPrice) + ' → ' + fmt(i.price) + (i.discountNote ? ' (' + i.discountNote + ')' : '')).join(', ')
        + (_par ? ' — par ' + _par : ''), { section: 'orders' });
    }
    if (_rabArt.length || posDiscount) {
      Staff.addLog('action', 'Rabais au comptoir ' + cmd.orderNumber + ' : '
        + _rabArt.map(i => i.name + ' −' + i.discountPct + ' %' + (i.discountNote ? ' (' + i.discountNote + ')' : '')).join(', ')
        + (posDiscount ? (_rabArt.length ? ' ; ' : '') + 'vente −' + (posDiscount.type === 'pct' ? posDiscount.valeur + ' %' : fmt(posDiscount.montant))
          + (posDiscount.note ? ' (' + posDiscount.note + ')' : '') : '')
        + (_par ? ' — par ' + _par : ''), { section: 'orders' });
    }

    /* ── LA FACTURE PART, ET LE COMPTE S'OUVRE ────────────────────────────────
       ⚠ APRÈS l'écriture en base, jamais avant. Envoyer une facture pour une
       vente qui n'a pas atteint la base, c'est promettre par écrit un document
       qui n'existe pas.
       ⚠ LA REMISE À ZÉRO DES LIGNES A ÉTÉ RETIRÉE D'ICI, et c'est important : ce
       cœur ne connaît pas l'écran qui l'appelle : vider le panier d'un écran
       depuis ici effacerait une saisie en cours sur l'autre. C'est à chaque
       appelant de vider le sien. */
    /* LES POINTS D'UNE VENTE AU COMPTOIR (2026-10-06) : payée, elle est « livrée » d'office — et rien
       ne lui attribuait ses points (ils ne partent qu'au passage à « Livrée » dans l'administration).
       Le serveur décide (programme actif, compte, une seule fois) ; AVANT le courriel, qui les annonce. */
    if (cliId && moyen !== 'lien' && nuageOk && !_enFile && typeof TursoDB !== 'undefined' && TursoDB.pointsAttribuer) {
      try { await TursoDB.pointsAttribuer(cmd.id); } catch (e) { /* le solde se rattrape à la main */ }
    }
    const remise = String(d.remise || 'courriel');
    let envoiOk = null;            // null = pas demandé
    // En file (2026-11-22) : la facture partira par courriel avec la vente, au retour du réseau (`envoiDiffere`).
    if (_enFile) { /* rien maintenant */ }
    else if (courriel && _mailOk && (remise === 'courriel' || remise === 'deux')) {
      try {
        // On réutilise l'envoi de facture du site : même gabarit, même expéditeur,
        // même trace. En écrire un second ferait deux factures différentes selon
        // l'écran d'où l'on part.
        // Un seul nom : `Billing.sendInvoiceEmail` n'a jamais existé, ce repli ne
        // pouvait donc que masquer la vraie panne derrière un nom rassurant.
        /* ⚠ VENTE PAYÉE : LA CONFIRMATION D'ACHAT, même gabarit que la commande en ligne (2026-10-06,
           sa demande : « un modèle similaire à la confirmation des commandes web ») — photos, totaux,
           réglé par, points. Elle porte le numéro de facture. Le LIEN de paiement garde la facture :
           rien n'est encore payé, c'est elle qui le dit. */
        if (moyen !== 'lien' && typeof TursoDB !== 'undefined' && TursoDB.courrielBoutique) {
          const r = await TursoDB.courrielBoutique({ type: 'commande', orderId: cmd.id });
          if (!r || r.ok === false) throw new Error((r && (r.error || r.detail)) || 'envoi refusé');
        } else if (typeof Billing !== 'undefined' && Billing.emailInvoice) await Billing.emailInvoice(fac.id);
        else throw new Error('module de facturation absent');
        envoiOk = true;
      } catch (e) {
        envoiOk = false;
        avis.push({ ton: 'error', texte: 'Facture NON envoyée (' + (e.message || e) + ') — à renvoyer depuis Facturation.' });
      }
    }
    // ⚠ `d.imprimeParAppelant` : la caisse NATIVE imprime elle-même, par
    // `facture:imprimer`, une fois sa vente revenue (2026-10-05). Lancée d'ici,
    // l'impression partait 400 ms plus tard dans la page CACHÉE derrière la
    // fenêtre native — sans geste, la fenêtre d'impression n'apparaissait pas
    // et rien ne le disait (« je n'ai pas eu l'invite pour lancer l'impression »).
    // Une coquille plus ancienne ne passe pas le drapeau : elle garde l'ancien chemin.
    if ((remise === 'impression' || remise === 'deux') && !d.imprimeParAppelant) {
      // L'impression part après la boîte de confirmation : lancer les deux en même
      // temps ferait apparaître la fenêtre d'impression par-dessus, et l'on
      // fermerait l'une en croyant fermer l'autre.
      setTimeout(() => { try { if (typeof Billing !== 'undefined' && Billing.printInvoice) Billing.printInvoice(fac.id); } catch (e) {} }, 400);
    }

    /* ⚠ LE COURRIEL DE FINALISATION EST TRANSACTIONNEL, et le jeton vient du
       SERVEUR. On réutilise exactement le mécanisme du mot de passe oublié : le
       navigateur ne fabrique aucun jeton, ne connaît aucun mot de passe, et la
       personne choisit le sien par le lien. Un mot de passe qu'un membre du
       personnel aurait posé ne serait pas un mot de passe. */
    if (compteNeuf && courriel && _mailOk) {
      try {
        // ⚠ Le SERVEUR rédige et envoie ce courriel (motif « finaliser ») : le jeton ne sort
        // jamais de lui. Avant (2026-10-06), on attendait ce jeton ici — il n'est plus rendu
        // depuis le 2026-08-22 —, on levait « jeton non émis », et le client recevait le
        // courriel générique de réinitialisation au lieu de celui-ci.
        const res = await TursoDB.passwordResetRequest(courriel, 'finaliser');
        if (!res || !res.ok || !res.found) throw new Error('compte introuvable');
        if (res.sent === false) throw new Error('envoi refusé par Resend');
        avis.push({ ton: 'success', texte: 'Compte ouvert · lien de finalisation envoyé à ' + courriel });
      } catch (e) {
        // Le compte EXISTE quand même : on ne le supprime pas parce qu'un courriel
        // n'est pas parti. La personne peut le finaliser par « mot de passe oublié ».
        avis.push({ ton: 'warning', texte: 'Compte ouvert, mais le courriel de finalisation n’est pas parti ('
          + (e.message || e) + '). Elle peut utiliser « mot de passe oublié ».' });
      }
    }

    // ── VENTE AU TÉLÉPHONE : on fabrique le lien et on le montre ──────────────
    if (moyen === 'lien') {
      let lien = null, motif = '';
      try {
        const r = await fetch('/square-hosted.php', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'link_for_order', orderId: cmd.id,
                                 returnUrl: location.origin + '/#checkout-return' }),
        });
        const j = await r.json().catch(() => null);
        if (j && j.ok && j.url) lien = { url: j.url, hcId: j.hcId };
        else motif = (j && (j.detail || j.error)) || ('HTTP ' + r.status);
      } catch (e) { motif = (e && e.message) || 'réseau'; }
      Staff.addLog('action', 'Vente au téléphone ' + cmd.orderNumber + ' — lien de paiement '
        + (lien ? 'créé' : 'ÉCHOUÉ (' + motif + ')') + ' (' + fmt(t.total) + ')', { section: 'orders' });
      // ⚠ ON REND LE LIEN, ON NE L'AFFICHE PAS. La boîte qui le montrait vivait ici 
      // une fenêtre native n'a pas cette boîte, et la vente au téléphone y serait
      // restée sans moyen de communiquer le lien à la cliente.
      return { ok: true, numero: cmd.orderNumber, commandeId: cmd.id, factureId: fac.id,
        total: t.total, stockOk: false, nuageOk, compteNeuf, envoiCourriel: envoiOk,
        enAttente: true, lien, lienMotif: motif, avis, rabaisTotal: _posArr((tt.rabaisLignes || 0) + (tt.rab || 0)) };
    }

    return { ok: true, numero: cmd.orderNumber, commandeId: cmd.id, factureId: fac.id,
      total: t.total, stockOk, nuageOk, compteNeuf, envoiCourriel: envoiOk,
      // La caisse hors ligne (2026-11-22) : `enFile` — gardée sur ce poste, partira au retour du réseau.
      enFile: _enFile, horsLigne: _hl, envoiDiffere: _enFile && !!(courriel && _mailOk && (remise === 'courriel' || remise === 'deux')),
      enAttente: false, lien: null, avis, rabaisTotal: _posArr((tt.rabaisLignes || 0) + (tt.rab || 0)) };
  };
return { _posVente, _posTapDemarrer, _posTapEtat, _posTapAnnuler, _posFileEtat, _posFileEnvoyer, _posFileRelancer, _posVerifierPaiementCoeur, _posFileLire, DB, TursoDB };
};
