'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/messagerie.js) depuis admin.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, Staff, Date, Math, console } = env;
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
const configListUpsert = async (key, item, position) => {
    try { await _reliableCall('config_list_upsert', { key, item, position: position || 'append' }, 'liste : ' + key); _lastListError = ''; return true; }
    catch (e) { _lastListError = (refusLisible(e) || String((e && e.message) || e || 'inconnu')).slice(0, 300); return false; }
  };
const marketing = async (action, params) => {
    try { const j = await call('mk', Object.assign({ action }, params || {})); return Object.assign({ ok: true }, j || {}); }
    catch (e) { return Object.assign({}, (e && e.data) || {}, { ok: false, status: (e && e.status) || 0, error: ((e && e.data && e.data.error) || (e && e.message) || 'echec') }); }
  };
const syncPrivateList = (lsKey, tursoKey, list, position) => {
    const arr = Array.isArray(list) ? list : [];
    let prev = [];
    try { prev = JSON.parse(localStorage.getItem(lsKey) || '[]') || []; } catch {}
    const prevMap = {};
    (Array.isArray(prev) ? prev : []).forEach(x => { if (x && x.id) prevMap[x.id] = JSON.stringify(x); });
    setLocalOnly(lsKey, arr);
    const ecritures = [];
    const gardes = new Set();
    arr.forEach(x => {
      if (!x || !x.id) return;
      gardes.add(x.id);
      const before = prevMap[x.id];
      if (before === undefined || before !== JSON.stringify(x)) ecritures.push(configListUpsert(tursoKey, x, position));
    });
    Object.keys(prevMap).forEach(id => { if (!gardes.has(id)) ecritures.push(configListRemove(tursoKey, id)); });
    return Promise.all(ecritures).then(rs => rs.every(r => r !== false)).catch(() => false);
  };
return Object.assign({}, env.turso, { setLocalOnly, marketing, syncPrivateList, lastListError });
})();
const DB = (() => {
const getSupportRetentionMonths = () => {
    try { return parseInt(JSON.parse(localStorage.getItem('elg_support_cfg')||'{}').retentionMonths) || 12; }
    catch { return 12; }
  };
return Object.assign({}, env.db, { getSupportRetentionMonths });
})();
const Admin = (() => {
const _sendSupportReplyEmail = env._sendSupportReplyEmail;
const _hp = (perm) => {
    if (typeof Staff === 'undefined') return true;
    const s = Staff.getCurrentStaff();
    return !s || Staff.hasPermission(s, perm);
  };
const _cfgEcrireAttendu = async (lsKey, valeur) => {
    let avant = null; try { avant = localStorage.getItem(lsKey); } catch (e) {}
    localStorage.setItem(lsKey, valeur);   // auto-poussé vers Turso (data.js)
    const ok = await TursoDB.verdictConfig(lsKey);
    if (!ok) { try { if (avant === null) localStorage.removeItem(lsKey); else TursoDB.setLocalOnly(lsKey, avant); } catch (e) {} }
    return ok;
  };
const _getSupportTickets = () => {
    try {
      const all = JSON.parse(localStorage.getItem('elg_support_tickets')||'[]');
      const cut = Date.now() - DB.getSupportRetentionMonths() * 30 * 86400000;
      const keep = all.filter(t => t.status !== 'answered' || new Date(t.repliedAt||t.updatedAt||t.createdAt).getTime() > cut);
      if (keep.length !== all.length) _saveSupportTickets(keep);
      return keep;
    } catch { return []; }
  };
const _saveSupportTickets = arr => TursoDB.syncPrivateList('elg_support_tickets', 'support_tickets', arr);
const _messagerieDonnees = (f) => {
    f = f || {};
    const all = _getSupportTickets();
    const onglet = ['pending', 'answered', 'all'].includes(f.onglet) ? f.onglet : 'pending';
    const byTab = (onglet === 'all' ? all : all.filter(t => t.status === onglet))
      .slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return {
      onglet, shown: byTab,
      comptes: {
        attente: all.filter(t => t.status === 'pending').length,
        repondues: all.filter(t => t.status === 'answered').length,
        toutes: all.length,
      },
      // Réglage de conservation (ex-onglet Config « Messagerie clients », rapatrié
      // ici où il a un sens). Les demandes en attente ne sont jamais supprimées.
      retention: DB.getSupportRetentionMonths(),
      peutModifier: !!_hp('config-comms:edit'),
    };
  };
const _messagerieRetentionEcrire = async (months) => {
    if (!_hp('config-comms:edit')) return { ok: false, motif: 'lecture_seule' };
    const n = parseInt(months, 10);
    if (!isFinite(n) || n < 1 || n > 120) return { ok: false, motif: 'invalide' };
    if (!(await _cfgEcrireAttendu('elg_support_cfg', JSON.stringify({ retentionMonths: n })))) return { ok: false, motif: 'nuage' };
    return { ok: true, retention: DB.getSupportRetentionMonths() };
  };
const _messagerieLigne = (tk) => ({
    id: tk.id, commande: tk.orderNumber || '',
    client: tk.customerName || 'Client', courriel: tk.customerEmail || '',
    raison: tk.reason || '', statut: tk.status || '',
    date: String(tk.createdAt || '').slice(0, 10),
  });
const _messagerieTicket = (id) => {
    const tk = _getSupportTickets().find(x => x.id === id);
    if (!tk) return null;
    return {
      ..._messagerieLigne(tk),
      message: tk.message || '',
      reponse: tk.adminReply || '', reponduLe: String(tk.repliedAt || '').slice(0, 10),
    };
  };
const _messagerieRepondreCoeur = async (id, reply) => {
    reply = String(reply || '').trim();
    if (!reply) return { ok: false, detail: 'La réponse est vide.' };
    const all = _getSupportTickets();
    const tk = all.find(x => x.id === id);
    if (!tk) return { ok: false, detail: 'Cette demande n’existe plus.' };
    /* (2026-10-19, lot M) « En attente » → « répondu » PAR LE SERVEUR, conditionnellement : deux personnes qui
       répondent au même billet — la seconde est refusée (avec la réponse de la première) et AUCUN second
       courriel ne part. Le courriel au client n'est envoyé qu'APRÈS l'écriture confirmée. */
    const v = await TursoDB.marketing('billet_repondre', { id, reponse: reply });
    if (!v.ok) {
      if (v.status === 409 && v.actuel) { Object.assign(tk, v.actuel); TursoDB.setLocalOnly('elg_support_tickets', all); }
      return { ok: false, detail: v.error === 'deja_repondu'
        ? 'Ce billet a déjà reçu une réponse' + (v.actuel && v.actuel.repliedAt ? ' (' + String(v.actuel.repliedAt).slice(0, 16).replace('T', ' ') + ')' : '') + ' : aucun second courriel n’est parti.'
        : 'Le serveur n’a pas enregistré la réponse : aucun courriel n’est parti.' };
    }
    Object.assign(tk, v.billet || { adminReply: reply, status: 'answered', repliedAt: new Date().toISOString() });
    TursoDB.setLocalOnly('elg_support_tickets', all);
    const envoye = await _sendSupportReplyEmail(tk);
    return { ok: true, courriel: !!envoye };
  };
const _messagerieSupprimerCoeur = async (id) => {
    const all = _getSupportTickets();
    if (!all.find(x => x.id === id)) return { ok: false, detail: 'Cette demande n’existe plus.' };
    if (!(await _saveSupportTickets(all.filter(x => x.id !== id)))) {
      try { TursoDB.setLocalOnly('elg_support_tickets', JSON.stringify(all)); } catch (e) {}
      return { ok: false, detail: 'Le serveur n’a pas supprimé cette demande : ' + (TursoDB.lastListError() || 'pas de réponse') + '.' };
    }
    return { ok: true };
  };
return { _messagerieDonnees, _messagerieLigne, _messagerieTicket, _messagerieRepondreCoeur, _messagerieSupprimerCoeur, _messagerieRetentionEcrire };
})();
return { Admin, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["config-comms:edit"] };
};
