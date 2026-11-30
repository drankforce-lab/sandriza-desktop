'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/avis.js) depuis admin.js, data.js — NE PAS MODIFIER À LA MAIN. */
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
const pointsAvis      = (reviewId) => call('points_avis', { reviewId });
return Object.assign({}, env.turso, { setLocalOnly, pointsAvis, configListUpsert, configListRemove, lastListError });
})();
const DB = env.db;
const Admin = (() => {
const _revAll = () => {
    try { const l = JSON.parse(localStorage.getItem('elg_product_reviews') || '[]'); return Array.isArray(l) ? l : []; }
    catch { return []; }
  };
const _revSaveLocal = (list) => { try { TursoDB.setLocalOnly('elg_product_reviews', JSON.stringify(list)); } catch {} };
const _revNomProd = (pid) => (DB.getProducts().find(p => p.id === pid)?.name) || pid;
const _avisDonnees = (f) => {
    f = f || {};
    const onglet = f.onglet === 'done' ? 'done' : 'pending';
    const all = _revAll();
    const tri = all.slice().sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    const q = String(f.q || '').trim().toLowerCase();
    const jours = { '7': 7, '30': 30, '90': 90, '365': 365 }[String(f.per || '')] || 0;
    const depuis = jours ? Date.now() - jours * 86400000 : 0;
    const shown = tri.filter(r => {
      // L'onglet décide de la pile ; le filtre d'état ne sert que dans
      // « Traités », pour séparer approuvés et refusés.
      if (onglet === 'pending') { if (r.status !== 'pending') return false; }
      else { if (r.status === 'pending') return false;
             if (f.etat && r.status !== f.etat) return false; }
      // Un seul champ pour le NOM et le NUMÉRO DE COMMANDE : on cherche « la
      // personne » sans avoir à choisir d'abord par quel bout on la connaît.
      // ⚠ `orderId` n'est servi qu'au personnel (retiré du fetch_all public) :
      // sur un poste sans session valide, la recherche par commande ne trouve
      // rien — ce n'est pas une panne, c'est le cloisonnement.
      if (q && String(r.author || '').toLowerCase().indexOf(q) < 0
            && String(r.orderId || '').toLowerCase().indexOf(q) < 0) return false;
      if (f.note && String(r.rating || '') !== String(f.note)) return false;
      if (depuis) { const t = Date.parse(r.createdAt || ''); if (!t || t < depuis) return false; }
      return true;
    });
    const publies = all.filter(r => r.status === 'published');
    const totalItems = shown.length;
    const pageSize = Math.max(1, parseInt(f.taille, 10) || 20);
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const safePage = Math.min(Math.max(0, parseInt(f.page, 10) || 0), totalPages - 1);
    return {
      onglet, shown, totalItems, totalPages, safePage,
      pageItems: shown.slice(safePage * pageSize, safePage * pageSize + pageSize),
      comptes: {
        attente: all.filter(r => r.status === 'pending').length,
        traites: all.length - all.filter(r => r.status === 'pending').length,
        masques: all.filter(r => r.status === 'hidden').length,
        publies: publies.length,
        moyenne: publies.length
          ? parseFloat((publies.reduce((s, r) => s + (Number(r.rating) || 0), 0) / publies.length).toFixed(2))
          : null,
      },
    };
  };
const _avisLigne = (r) => ({
    id: r.id, statut: r.status || '', note: Number(r.rating) || 0,
    produit: _revNomProd(r.productId), client: r.author || '',
    verifie: !!r.verified, date: String(r.createdAt || '').slice(0, 10),
  });
const _avisEcrire = async (id, patch) => {
    const list = _revAll();
    const i = list.findIndex(r => r.id === id);
    if (i < 0) return { ok: false, detail: 'Cet avis n’existe plus.' };
    const avant = list[i];
    list[i] = { ...list[i], ...patch };
    _revSaveLocal(list);
    /* (2026-10-25, audit F1) configListUpsert ne LÈVE jamais : il rend false. Le `catch` d'avant ne voyait
       donc aucun refus — « fait » s'affichait, et la copie locale gardait un état que le serveur n'a pas. */
    if (!(await TursoDB.configListUpsert('product_reviews', list[i]))) {
      _revSaveLocal(_revAll().map(r => r.id === id ? avant : r));
      return { ok: false, motif: 'nuage', detail: 'Enregistrement refusé : ' + (TursoDB.lastListError() || 'le serveur n’a pas répondu') + '.' };
    }
    return { ok: true, statut: list[i].status };
  };
const _avisPoints = async (res, id) => {
    if (!res || !res.ok || res.statut !== 'published' || !TursoDB.pointsAvis) return res;
    try {
      const p = await TursoDB.pointsAvis(id);
      if (p && p.verses > 0) {
        _revSaveLocal(_revAll().map(r => r.id === id ? { ...r, pointsVerses: p.verses, pointsVersesAt: new Date().toISOString() } : r));
        return { ...res, points: p.verses };
      }
    } catch (e) {}
    return res;
  };
const _avisApprouverCoeur = async (id) =>
    _avisPoints(await _avisEcrire(id, { status: 'published', approvedAt: new Date().toISOString() }), id);
const _avisMasquerCoeur = async (id) => {
    const r = _revAll().find(x => x.id === id);
    if (!r) return { ok: false, detail: 'Cet avis n’existe plus.' };
    return _avisPoints(await _avisEcrire(id, { status: r.status === 'hidden' ? 'published' : 'hidden' }), id);
  };
const _avisRepondreCoeur = (id, txt) =>
    _avisEcrire(id, { reply: String(txt || '').trim(), replyAt: new Date().toISOString() });
const _avisSupprimerCoeur = async (id) => {
    // Les photos partent AVEC l'avis : laissées dans R2, elles resteraient
    // publiques sans plus rien pour les citer.
    /* (2026-10-25, audit F1) LE DROIT DE SUPPRIMER : l'écran web exigeait `reviews:delete`, ce cœur rien —
       un rôle « Avis : modifier » supprimait définitivement depuis la fenêtre native. */
    if (typeof Staff !== 'undefined' && !Staff.can('reviews:delete')) return { ok: false, motif: 'droit', detail: 'Vous n’avez pas le droit de supprimer un avis.' };
    const avant = _revAll();
    const photos = (avant.find(r => r.id === id)?.photos) || [];
    // Le serveur D'ABORD (configListRemove rend false, il ne lève pas) : sur un refus, l'avis reste, et ses
    // photos aussi — les détruire laisserait en base un avis qui cite des images disparues.
    if (!(await TursoDB.configListRemove('product_reviews', id))) {
      return { ok: false, motif: 'nuage', detail: 'Suppression refusée : ' + (TursoDB.lastListError() || 'le serveur n’a pas répondu') + '.' };
    }
    _revSaveLocal(_revAll().filter(r => r.id !== id));
    for (const u of photos) { try { await TursoDB.deleteObject(u); } catch (e) {} }
    return { ok: true };
  };
const _avisPhotoRetirerCoeur = async (id, idx) => {
    if (typeof Staff !== 'undefined' && !Staff.can('reviews:edit')) return { ok: false, motif: 'droit' };
    const cle = String(id || '');
    const i = Number(idx);
    const list = _revAll();
    const j = list.findIndex((r) => r.id === cle);
    if (j < 0) return { ok: false, motif: 'introuvable' };
    const photos = Array.isArray(list[j].photos) ? list[j].photos : [];
    if (!Number.isInteger(i) || i < 0 || i >= photos.length) return { ok: false, motif: 'introuvable' };
    const url = photos[i];
    const maj = { ...list[j], photos: photos.filter((u, k) => k !== i) };
    // (2026-10-25, audit F1) Le verdict d'abord (false, jamais d'exception) : sur un refus, ni la copie locale
    // ni l'objet R2 ne bougent — l'avis, en base, cite encore la photo.
    if (!(await TursoDB.configListUpsert('product_reviews', maj))) {
      return { ok: false, motif: 'nuage', detail: 'Enregistrement refusé : ' + (TursoDB.lastListError() || 'le serveur n’a pas répondu') + '.' };
    }
    list[j] = maj;
    _revSaveLocal(list);
    try { await TursoDB.deleteObject(url); } catch (e) {}
    return { ok: true, restantes: maj.photos.length };
  };
return { _avisDonnees, _avisLigne, _avisApprouverCoeur, _avisMasquerCoeur, _avisRepondreCoeur, _avisSupprimerCoeur, _avisPhotoRetirerCoeur };
})();
return { Admin, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["reviews:delete","reviews:edit"] };
};
