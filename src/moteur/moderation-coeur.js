'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/moderation.js) depuis auth.js, questions.js, admin.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Staff, Date, Math, console } = env;
const _lsSetOrig = env.turso._lsSetOrig;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const _currentSessionToken = () => (env.turso.sessionToken && env.turso.sessionToken()) || null;
const configListRemove = async (key, id, extra) => {
    try { await _reliableCall('config_list_remove', Object.assign({ key, id }, extra || {}), 'liste : ' + key); _lastListError = ''; _lastListErrorData = null; return true; }
    catch (e) { _lastListError = String((e && e.message) || e || 'inconnu').slice(0, 200); _lastListErrorData = (e && e.data) || null; return false; }
  };
let _lastListError = '', _lastListErrorData = null;
const lastListError = () => _lastListError;
const configEntree = async (key, id, valeur, sous) => {
    try { await _reliableCall('config_entree', Object.assign({ key, id: String(id), valeur: valeur === undefined ? null : valeur }, sous ? { sous } : {}), 'liste : ' + key); _lastListError = ''; return true; }
    catch (e) { _lastListError = (refusLisible(e) || String((e && e.message) || e || 'inconnu')).slice(0, 300); return false; }
  };
const configListUpsert = async (key, item, position) => {
    try { await _reliableCall('config_list_upsert', { key, item, position: position || 'append' }, 'liste : ' + key); _lastListError = ''; return true; }
    catch (e) { _lastListError = (refusLisible(e) || String((e && e.message) || e || 'inconnu')).slice(0, 300); return false; }
  };
const marketing = async (action, params) => {
    try { const j = await call('mk', Object.assign({ action }, params || {})); return Object.assign({ ok: true }, j || {}); }
    catch (e) { return Object.assign({}, (e && e.data) || {}, { ok: false, status: (e && e.status) || 0, error: ((e && e.data && e.data.error) || (e && e.message) || 'echec') }); }
  };
return Object.assign({}, env.turso, { setLocalOnly, marketing, configEntree, configListUpsert, configListRemove, lastListError });
})();
const DB = (() => {
const keys = { users:'elg_users', products:'elg_products', orders:'elg_orders', invoices:'elg_invoices', seq:'elg_seq', refunds:'elg_refunds', storeCredits:'elg_store_credits',
    // Corbeille des commandes supprimées (#113) — voir `deleteOrder`.
    ordersCorbeille:'elg_orders_corbeille' };
const get    = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const getUsers    = () => get(keys.users);
const getUserById = (id)    => getUsers().find(u => u.id === id);
const getBlacklist = () => { try { return JSON.parse(localStorage.getItem('elg_blacklist')) || { entries: [] }; } catch { return { entries: [] }; } };
const blacklistEntree = (id, entree) => {
    const data = getBlacklist(); data.entries = (data.entries || []).filter((e) => e.id !== id);
    if (entree) data.entries.push(entree);
    TursoDB.setLocalOnly('elg_blacklist', data);
    return TursoDB.configEntree('blacklist', id, entree || null);
  };
return Object.assign({}, env.db, { getBlacklist, blacklistEntree, getUserById });
})();
const Auth = (() => {
const SESSION_KEY = 'elg_session';
const getSession     = () => { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY)); } catch { return null; } };
const getCurrentUser = () => {
    const sess = getSession();
    if (!sess) return null;
    const user = DB.getUserById(sess.id);
    return (user && user.active) ? user : null;
  };
return { getCurrentUser };
})();
const QuestionsProduits = (() => {
const CLE = 'elg_product_questions';
const _tout = () => {
    try { const l = JSON.parse(localStorage.getItem(CLE) || '[]'); return Array.isArray(l) ? l.filter((q) => q && q.id) : []; }
    catch (e) { return []; }
  };
const _local = (l) => { try { TursoDB.setLocalOnly(CLE, JSON.stringify(l)); } catch (e) {} };
const _peut = (d) => (typeof Staff !== 'undefined' && Staff.can) ? !!Staff.can(d) : false;
const _qui = () => { try { // (2026-12-01) la personne du PERSONNEL qui répond — Auth est la session d'une cliente, vide au poste
      const s = (typeof Staff !== 'undefined' && Staff.getCurrentStaff) ? Staff.getCurrentStaff() : null;
      const u = s || ((typeof Auth !== 'undefined' && Auth.getCurrentUser) ? Auth.getCurrentUser() : null);
      return u ? ((u.firstName || '') + ' ' + (u.lastName || '')).trim() || u.email || '' : ''; } catch (e) { return ''; } };
const donnees = (filtre) => {
    const f = ['attente', 'publiee', 'masquee', 'toutes'].indexOf(String(filtre)) >= 0 ? String(filtre) : 'attente';
    const l = _tout();
    const comptes = { attente: 0, publiee: 0, masquee: 0, toutes: l.length };
    l.forEach((q) => { if (comptes[q.statut] != null) comptes[q.statut]++; });
    const choisies = l.filter((q) => f === 'toutes' || q.statut === f)
      .sort((a, b) => (f === 'attente' ? 1 : -1) * (String(a.creeLe || '').localeCompare(String(b.creeLe || ''))));
    let prods = {};
    try { (DB.getProducts() || []).forEach((p) => { prods[p.id] = p; }); } catch (e) { prods = {}; }
    return {
      ok: true, filtre: f, comptes,
      peutEcrire: _peut('reviews:edit'), peutSupprimer: _peut('reviews:delete'),
      questions: choisies.map((q) => ({
        id: q.id, statut: q.statut || 'attente', question: q.question || '', nom: q.nom || '',
        produit: (prods[q.productId] && prods[q.productId].name) || q.nomProduit || '',
        sku: (prods[q.productId] && prods[q.productId].sku) || '',
        image: (prods[q.productId] && /^https:\/\//.test(prods[q.productId].image || '')) ? prods[q.productId].image : '',
        creeLe: q.creeLe || '', reponse: q.reponse || '', reponduLe: q.reponduLe || '', reponduPar: q.reponduPar || '',
        // (8.30.0) L'avis par courriel : possible (compte ou courriel laissé), et déjà parti.
        avisPossible: !!(q.userId || q.email), avise: q.avise || '',
      })),
    };
  };
const _ecrire = async (id, patch) => {
    if (!_peut('reviews:edit')) return { ok: false, motif: 'droit' };
    const l = _tout();
    const i = l.findIndex((q) => q.id === String(id || ''));
    if (i < 0) return { ok: false, motif: 'introuvable' };
    const avant = l[i];
    l[i] = Object.assign({}, l[i], patch);
    _local(l);
    if (!(await TursoDB.configListUpsert('product_questions', l[i]))) {
      _local(_tout().map((q) => (q.id === avant.id ? avant : q)));
      const err = (TursoDB.lastListError && TursoDB.lastListError()) || '';
      return { ok: false, motif: /reponse_requise/.test(err) ? 'reponse_requise' : 'nuage', detail: err };
    }
    return { ok: true, question: l[i] };
  };
const repondre = async (id, reponse, publier) => {
    const r = String(reponse || '').trim().slice(0, 1500);
    if (publier && !r) return { ok: false, motif: 'reponse_requise' };
    const patch = { reponse: r, reponduLe: r ? new Date().toISOString() : null, reponduPar: r ? _qui() : '' };
    if (publier) patch.statut = 'publiee';
    return _ecrire(id, patch);
  };
const statut = async (id, st) => {
    if (['publiee', 'masquee', 'attente'].indexOf(String(st)) < 0) return { ok: false, motif: 'bad_params' };
    const q = _tout().find((x) => x.id === String(id || ''));
    if (q && st === 'publiee' && !String(q.reponse || '').trim()) return { ok: false, motif: 'reponse_requise' };
    return _ecrire(id, { statut: String(st) });
  };
const supprimer = async (id) => {
    if (!_peut('reviews:delete')) return { ok: false, motif: 'droit' };
    if (!(await TursoDB.configListRemove('product_questions', String(id || '')))) {
      return { ok: false, motif: 'nuage', detail: (TursoDB.lastListError && TursoDB.lastListError()) || '' };
    }
    _local(_tout().filter((q) => q.id !== String(id || '')));
    return { ok: true };
  };
return { donnees, repondre, statut, supprimer };
})();
const Admin = (() => {
const _hp = (perm) => {
    if (typeof Staff === 'undefined') return true;
    const s = Staff.getCurrentStaff();
    return !s || Staff.hasPermission(s, perm);
  };
const _smAll = () => {
    try { const l = JSON.parse(localStorage.getItem('elg_search_misses') || '[]'); return Array.isArray(l) ? l : []; }
    catch { return []; }
  };
const _smStats = () => {
    try { const o = JSON.parse(localStorage.getItem('elg_search_misses_stats') || '{}'); return (o && typeof o === 'object') ? o : {}; }
    catch { return {}; }
  };
const _recherchesDonnees = () => {
    const _can = (p) => (typeof Staff === 'undefined') || Staff.can(p);
    const all = _smAll().filter((x) => x && x.q);
    const tri = [...all].sort((a, b) => (b.count || 0) - (a.count || 0)
      || String(b.lastAt || '').localeCompare(String(a.lastAt || '')));
    const st = _smStats();
    const mois = Object.keys(st).sort();
    const cumul = {};
    mois.forEach((m) => Object.entries(st[m] || {}).forEach(([q, n]) => {
      cumul[q] = (cumul[q] || 0) + (Number(n) || 0);
    }));
    return {
      peutModifier: _can('marketing') || _can('promotions'),
      total: tri.reduce((s, x) => s + (Number(x.count) || 0), 0),
      /* (2026-11-22, sa demande : « plus de détails, les dates et heures visibles et les récurrences ») La première et la
         dernière fois (date ET heure), et la RÉCURRENCE : en combien de mois archivés la même requête est déjà revenue. */
      recentes: tri.map((x) => {
        const qn = String(x.q || '').toLowerCase();
        const moisVus = mois.filter((m) => Object.keys(st[m] || {}).some((k) => String(k).toLowerCase() === qn)).length;
        return { q: x.q, fois: Number(x.count) || 0,
          derniere: String(x.lastAt || '').slice(0, 10), derniereLe: String(x.lastAt || ''), premiereLe: String(x.firstAt || ''),
          moisVus, archiveFois: cumul[x.q] || 0 };
      }),
      etendue: mois.length ? (mois[0] + ' → ' + mois[mois.length - 1]) : '',
      archive: Object.keys(cumul).sort((a, b) => cumul[b] - cumul[a]).slice(0, 30)
        .map((q) => ({ q, fois: cumul[q] })),
    };
  };
const _rechercheRetirerCoeur = async (q) => {
    const r = await TursoDB.marketing('search_miss_remove', { termes: [String(q || '')] });
    if (!r.ok) return { ok: false, motif: 'nuage' };
    // (2026-10-25, audit F1) MIROIR seulement : `setItem` repoussait la clé EN BLOC depuis cette copie, et
    // effaçait les recherches notées par la boutique depuis la lecture. Le serveur a déjà retiré le terme.
    try { TursoDB.setLocalOnly('elg_search_misses', JSON.stringify(_smAll().filter((x) => (x.q || '').toLowerCase() !== String(q || '').toLowerCase()))); } catch {}
    return { ok: true, q: String(q || ''), retiree: (r.retires || 0) > 0 };
  };
const _rechercheViderCoeur = async () => {
    // Seuls les termes AFFICHÉS partent : une recherche arrivée pendant la lecture reste.
    const termes = _smAll().map((x) => x.q || '').filter(Boolean);
    if (!termes.length) return { ok: true, efface: 0 };
    const r = await TursoDB.marketing('search_miss_remove', { termes });
    if (!r.ok) return { ok: false, motif: 'nuage' };
    // (2026-10-25, audit F1) Ne garder au miroir que ce qui n'a PAS été retiré (une recherche arrivée pendant
    // la lecture reste au serveur) — et sans repoussée en bloc.
    try { const _ret = new Set(termes.map((t) => String(t).toLowerCase())); TursoDB.setLocalOnly('elg_search_misses', JSON.stringify(_smAll().filter((x) => !_ret.has(String(x.q || '').toLowerCase())))); } catch {}
    return { ok: true, efface: r.retires || 0 };
  };
const _MAIL_ADMIN_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const _blTypeLabel = (t) => (t === 'postal' ? 'Code postal' : t === 'address' ? 'Adresse' : 'Courriel');
const _blAdminNorm = (type, v) => type === 'email' ? v.trim().toLowerCase()
    : type === 'postal' ? v.replace(/\s+/g,'').toUpperCase()
    : v.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^\w\s]/g,' ').replace(/\s+/g,' ').trim();
const _listeNoireDonnees = () => {
    const e = (DB.getBlacklist().entries || []).slice()
      .sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt));
    return {
      ok: true,
      peutAjouter: _hp('blacklist:add'),
      peutRetirer: _hp('blacklist:delete'),
      entrees: e.map((x) => ({
        id: x.id, type: x.type || 'email', typeLabel: _blTypeLabel(x.type),
        valeur: x.value || '', note: x.note || '',
        quand: (() => { try { return new Date(x.addedAt).toLocaleDateString('fr-CA'); } catch (er) { return ''; } })(),
      })),
    };
  };
const _listeNoireAjouterCoeur = async (type, valeur, ville, note) => {
    if (!_hp('blacklist:add')) return { ok: false, motif: 'droit' };
    const t = (type === 'postal' || type === 'address') ? type : 'email';
    let brut = String(valeur == null ? '' : valeur).trim();
    if (t === 'address') {
      const v = String(ville == null ? '' : ville).trim();
      if (!brut || !v) return { ok: false, motif: 'invalide', detail: 'La rue et la ville sont toutes deux nécessaires.' };
      brut = brut + ', ' + v;
    }
    if (!brut) return { ok: false, motif: 'invalide', detail: 'Aucune valeur saisie.' };
    if (t === 'email' && !_MAIL_ADMIN_RE.test(brut)) {
      return { ok: false, motif: 'invalide', detail: 'Adresse courriel invalide.' };
    }
    const data = DB.getBlacklist();
    if (!data.entries) data.entries = [];
    const norm = _blAdminNorm(t, brut);
    if (data.entries.some((en) => en.type === t && _blAdminNorm(t, en.value) === norm)) {
      return { ok: false, motif: 'doublon', detail: 'Cette valeur est déjà dans la liste noire.' };
    }
    const _blE = { id: 'bl_' + Date.now(), type: t, value: brut,
      note: String(note == null ? '' : note).trim(), addedAt: new Date().toISOString() };
    // (2026-10-19, lot S1, point 7) UNE entrée part (config_entree), et on attend le verdict du serveur.
    if (!(await DB.blacklistEntree(_blE.id, _blE))) return { ok: false, motif: 'serveur', detail: TursoDB.lastListError() };
    return Object.assign({ ok: true }, _listeNoireDonnees());
  };
const _listeNoireRetirerCoeur = async (id) => {
    if (!_hp('blacklist:delete')) return { ok: false, motif: 'droit' };
    const data = DB.getBlacklist();
    const avant = (data.entries || []).length;
    data.entries = (data.entries || []).filter((en) => en.id !== id);
    if (data.entries.length === avant) return { ok: false, motif: 'introuvable' };
    if (!(await DB.blacklistEntree(id, null))) return { ok: false, motif: 'serveur', detail: TursoDB.lastListError() };
    return Object.assign({ ok: true }, _listeNoireDonnees());
  };
return { _listeNoireDonnees, _listeNoireAjouterCoeur, _listeNoireRetirerCoeur, _recherchesDonnees, _rechercheRetirerCoeur, _rechercheViderCoeur };
})();
return { Auth, QuestionsProduits, Admin, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["blacklist","blacklist:add","blacklist:delete","marketing","promotions","reviews:delete","reviews:edit"] };
};
