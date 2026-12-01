'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/sauvegarde.js) depuis backup.js, pont.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Staff, Toast, window, fetch, navigator, crypto, Date, Math, Intl, console, setTimeout, document, URL, Blob, atob, location } = env;
const _lsSetOrig = env.turso._lsSetOrig;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const _currentSessionToken = () => (env.turso.sessionToken && env.turso.sessionToken()) || null;
const setConfig = (key, value) => _reliableCall('set_config', { key, value }, 'configuration : ' + key);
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
return Object.assign({}, env.turso, { setLocalOnly, setConfig, configListUpsert, configListRemove, lastListError, marketing });
})();
const DB = env.db;
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const Backups = (() => {
const _fmtBytes = (n) => {
    if (n == null || isNaN(n)) return '—';
    if (n < 1024) return n + ' o';
    const u = ['Ko', 'Mo', 'Go']; let i = -1; do { n /= 1024; i++; } while (n >= 1024 && i < u.length - 1);
    return n.toFixed(n < 10 ? 1 : 0) + ' ' + u[i];
  };
const _fmtDate = (iso) => { try { return new Date(iso).toLocaleString('fr-CA', { dateStyle: 'medium', timeStyle: 'short' }); } catch { return iso || '—'; } };
const _call = async (action, extra) => {
    const session = (typeof TursoDB !== 'undefined' && TursoDB.sessionToken) ? TursoDB.sessionToken() : null;
    if (!session) throw new Error('Session administrateur requise (reconnectez-vous).');
    const r = await fetch('backup.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ session, action }, extra || {})),
    });
    let j; try { j = await r.json(); } catch { throw new Error('Réponse serveur illisible.'); }
    if (!r.ok || !j.ok) throw new Error(j && j.error ? j.error : ('Erreur serveur (HTTP ' + r.status + ').'));
    return j;
  };
const _deposerDossier = (blobBase64, name) => {
    try {
      const D = window.sandrizaDesktop;
      if (!D || !D.isDesktop || !D.saveExport) return;
      D.saveExport(name, 'data:application/octet-stream;base64,' + blobBase64);
    } catch (e) {}
  };
const _cptSuper = () => {
    try { return (typeof Staff === 'undefined') || Staff.isSuper(); }
    catch (e) { return false; }
  };
const _cptNon = (motif, detail) => ({ ok: false, motif: motif, detail: detail || '' });
const _bkNon = _cptNon;
const _bkSuper = _cptSuper;
const _bkListe = async () => {
    const j = await _call('list');
    const list = (j.backups || []).map((b) => {
      const c = b.counts || {};
      return {
        id: b.id || '', encKey: b.encKey || '', createdAt: b.createdAt || '',
        commit: String(b.codeCommit || '').slice(0, 10),
        note: b.note || '', r2Objects: (b.r2Objects == null ? null : b.r2Objects),
        blobBytes: b.blobBytes == null ? null : b.blobBytes,
        /* ⚠⚠ LE POIDS RÉEL DE LA SAUVEGARDE — SON SIGNALEMENT DU 2026-09-09.
           `taille` disait `blobBytes`, c'est-à-dire le dump chiffré de la base
           SEUL : « 107 Ko » sur la même ligne que « 5 installateurs conservés ».
           Le chiffre n'était pas faux, il décrivait une PARTIE et se lisait comme
           le TOUT — et il rendait la purge indécidable, puisqu'on ne pouvait
           juger de ce qu'occupait une sauvegarde.
           ⚠ `taille` PORTE MAINTENANT LE TOTAL, et `tailleBase` / `tailleApp` la
           décomposition : la fenêtre montre les deux. Un total sans sa
           décomposition ferait chercher où sont passés les 430 Mo.
           ⚠⚠ LES ANCIENS MÉTAS N'ONT PAS CES CHAMPS, et on n'invente RIEN pour
           eux. `totalBytes` absent ⇒ on retombe sur le dump et `tailleIncomplete`
           dit que les installateurs ne sont pas comptés. Estimer aurait fabriqué
           un chiffre pour de vieilles sauvegardes dont on ne sait rien — et un
           chiffre inventé est plus nuisible qu'une case vide.
           ⚠ `appBytesPartiel` (une taille de fichier manquait au manifeste) fait
           dire « au moins » : une somme incomplète ne doit pas passer pour
           exacte. */
        appBytes: (b.appBytes == null ? null : b.appBytes),
        totalBytes: (b.totalBytes == null ? null : b.totalBytes),
        taille: _fmtBytes(b.totalBytes == null ? b.blobBytes : b.totalBytes),
        tailleBase: _fmtBytes(b.blobBytes),
        tailleApp: (b.appBytes ? _fmtBytes(b.appBytes) : ''),
        tailleIncomplete: (b.totalBytes == null),
        tailleAuMoins: !!b.appBytesPartiel,
        /* ⚠ LA VERSION DE L'APPLICATION VOYAGE AVEC LA SAUVEGARDE (2026-09-08),
           sur sa demande. Elle est lue du `.meta.json` EN CLAIR — la liste ne
           déchiffre rien, donc sans ces trois champs la fenêtre ne pourrait pas
           dire quelle application accompagne quelle sauvegarde, c'est-à-dire
           exactement ce qu'il a demandé de voir.
           `appErreur` compte autant que le reste : une sauvegarde dont
           l'épinglage a échoué doit le DIRE. Se croire complète sans l'être
           serait pire que ne rien épingler. */
        appVersion: b.appVersion || '',
        appFichiers: (b.appFichiers == null ? null : b.appFichiers),
        appErreur: b.appErreur || '',
        quand: _fmtDate(b.createdAt),
        total: Object.values(c).reduce((a, v) => a + (+v || 0), 0),
        produits: c.products || 0, commandes: c.orders || 0, factures: c.invoices || 0,
      };
    });
    return list;
  };
const _sauvegardeDonnees = async () => {
    try {
      const liste = await _bkListe();
      return {
        ok: true, estSuper: _bkSuper(), peutEcrire: _bkSuper(),
        retentionMois: 12, sauvegardes: liste,
      };
    } catch (e) { return _bkNon('echec', String((e && e.message) || e)); }
  };
const _sauvegardeProgresCoeur = async (jeton) => {
    const t = String(jeton || '').trim();
    if (!/^[a-f0-9]{8,64}$/.test(t)) return { ok: false, motif: 'parametre' };
    try {
      const j = await _call('progress', { jeton: t });
      return { ok: true, progres: j.progres || null, perime: !!j.perime };
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const _sauvegardeCreerCoeur = async (note, jeton) => {
    if (!_bkSuper()) return _bkNon('droit');
    try {
      /* ⚠ LE JETON EST FACULTATIF, ET IL DOIT LE RESTER : une coquille plus
         ancienne appelle ce cœur avec un seul argument. Une sauvegarde ne peut
         pas devenir impossible parce qu'un mécanisme d'AFFICHAGE manque. */
      const _jt = String(jeton || '').trim();
      const j = await _call('create', Object.assign(
        { note: String(note || '').slice(0, 200) },
        /^[a-f0-9]{8,64}$/.test(_jt) ? { jeton: _jt } : {}));
      const b = j.backup || {};
      /* ⚠ L'ÉCHEC D'ÉPINGLAGE REMONTE JUSQU'AU MESSAGE (2026-09-08). La
         sauvegarde a RÉUSSI — la base est sauvée, c'est l'essentiel et on ne
         va pas l'annoncer comme un échec. Mais si les installateurs n'ont pas
         pu être conservés, il faut le dire À CET INSTANT : c'est le seul moment
         où quelqu'un regarde. Le découvrir le jour d'une restauration serait le
         pire des deux. */
      /* ⚠ LE MESSAGE DE FIN ANNONCE LE TOTAL, comme la liste (2026-09-09). Il
         disait « Sauvegarde créée (107 Ko) » juste avant « 5 installateurs
         conservés » — la contradiction qu'il a relevée était donc écrite deux
         fois, ici et dans la liste. Une seule règle de taille, deux endroits qui
         la lisent. */
      return { ok: true, taille: _fmtBytes(b.totalBytes == null ? b.blobBytes : b.totalBytes),
        tailleBase: _fmtBytes(b.blobBytes),
        tailleApp: (b.appBytes ? _fmtBytes(b.appBytes) : ''),
        appVersion: b.appVersion || '', appFichiers: (b.appFichiers == null ? null : b.appFichiers),
        appErreur: b.appErreur || '',
        estSuper: true, peutEcrire: true, retentionMois: 12, sauvegardes: await _bkListe() };
    } catch (e) { return _bkNon('echec', String((e && e.message) || e)); }
  };
const _sauvegardeTelechargerCoeur = async (encKey, id) => {
    try {
      const j = await _call('download', { encKey });
      const bin = atob(j.blobBase64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const blob = new Blob([bytes], { type: 'application/octet-stream' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = (id || 'sauvegarde') + '.enc';
      document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      _deposerDossier(j.blobBase64, a.download);
      return { ok: true, nom: a.download };
    } catch (e) { return _bkNon('echec', String((e && e.message) || e)); }
  };
const _sauvegardeIntegriteCoeur = async (encKey) => {
    if (!_bkSuper()) return _bkNon('droit');
    try {
      const j = await _call('integrity', { encKey });
      return { ok: true, integrite: j.integrite || null };
    } catch (e) { return _bkNon('echec', String((e && e.message) || e)); }
  };
const _sauvegardeRestaurerCoeur = async (encKey, jeton) => {
    if (!_bkSuper()) return _bkNon('droit');
    try {
      /* ⚠ LE JETON RESTE FACULTATIF, pour la même raison qu'à la création :
         une coquille plus ancienne appelle ce cœur avec un seul argument, et
         une restauration ne peut pas devenir impossible parce qu'un mécanisme
         d'AFFICHAGE manque. Le filtre est le même — un jeton mal formé est
         simplement omis, jamais transmis tel quel. */
      const _jt = String(jeton || '').trim();
      const j = await _call('restore', Object.assign(
        { encKey, confirm: 'RESTAURER' },
        /^[a-f0-9]{8,64}$/.test(_jt) ? { jeton: _jt } : {}));
      const total = Object.values(j.restored || {}).reduce((a, v) => a + (+v || 0), 0);
      setTimeout(() => { try { location.reload(); } catch (e) {} }, 2000);
      /* ⚠ CE QUE LA RESTAURATION A FAIT REMONTE JUSQU'À L'ÉCRAN (2026-09-09).
         Trois choses que le serveur savait et que personne ne voyait :
         `app` — la version de l'application a-t-elle suivi la base, ou non
           (et pourquoi) ; une base d'hier sous un exécutable d'aujourd'hui est
           exactement ce que sa demande voulait éviter ;
         `sessionsFermees` — combien de collègues viennent d'être déconnectés,
           parce qu'il l'apprendra de toute façon, et mieux ici ;
         `filet` — la sauvegarde prise juste avant d'écraser. Sans son nom
           remonté ici, le retour en arrière existerait sans que personne ne
           puisse le trouver. */
      return { ok: true, total, rechargement: true,
        app: j.app || null,
        sessionsFermees: (+j.sessionsFermees || 0),
        filet: j.filet || null };
    } catch (e) { return _bkNon('echec', String((e && e.message) || e)); }
  };
const _sauvegardeSupprimerCoeur = async (encKey) => {
    if (!_bkSuper()) return _bkNon('droit');
    try {
      await _call('delete', { encKey, confirm: 'DETRUIRE' });
      return { ok: true, estSuper: true, peutEcrire: true, retentionMois: 12, sauvegardes: await _bkListe() };
    } catch (e) { return _bkNon('echec', String((e && e.message) || e)); }
  };
const _sauvegardePurgerCoeur = async () => {
    if (!_bkSuper()) return _bkNon('droit');
    try {
      const j = await _call('prune');
      return { ok: true, retirees: (+j.count || 0),
        estSuper: true, peutEcrire: true, retentionMois: 12, sauvegardes: await _bkListe() };
    } catch (e) { return _bkNon('echec', String((e && e.message) || e)); }
  };
const _photosAdresseCoeur = async (mode) => {
    if (!_bkSuper()) return _bkNon('droit');
    const appliquer = mode === 'appliquer';
    try {
      const j = await _call('photos_adresse', appliquer ? { mode: 'appliquer', confirm: 'DEMENAGER' } : { mode: 'compter' });
      return { ok: true, mode: j.mode, ancien: j.ancien, nouveau: j.nouveau, total: +j.total || 0,
        parTable: j.parTable || {}, ecrit: +j.ecrit || 0 };
    } catch (e) { return _bkNon('echec', String((e && e.message) || e)); }
  };
return { _sauvegardeRestaurerCoeur, _sauvegardeTelechargerCoeur, _deposerDossier, _sauvegardeDonnees, _sauvegardeCreerCoeur, _sauvegardeProgresCoeur, _sauvegardeIntegriteCoeur, _sauvegardeSupprimerCoeur, _sauvegardePurgerCoeur, _photosAdresseCoeur };
})();
const Pont = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const _ouvrirFenetre = env._ouvrirFenetre;
const _bkCoeur = async (nom, args) => {
    if (!_session()) return _non('session');
    if (!_droit('backups')) return _non('droit');
    if (typeof Backups === 'undefined' || !Backups[nom]) return _non('indisponible');
    try { return (await Backups[nom].apply(null, args || [])) || { ok: true }; }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const sauvegardeDonnees     = () => _bkCoeur('_sauvegardeDonnees', []);
const sauvegardeCreer       = (note, jeton) => _bkCoeur('_sauvegardeCreerCoeur', [note, jeton]);
const sauvegardeProgres     = (jeton) => _bkCoeur('_sauvegardeProgresCoeur', [jeton]);
const sauvegardeTelecharger = (encKey, id) => _bkCoeur('_sauvegardeTelechargerCoeur', [encKey, id]);
const sauvegardeIntegrite   = (encKey) => _bkCoeur('_sauvegardeIntegriteCoeur', [encKey]);
const sauvegardeRestaurer   = (encKey, jeton) => _bkCoeur('_sauvegardeRestaurerCoeur', [encKey, jeton]);
const sauvegardeSupprimer   = (encKey) => _bkCoeur('_sauvegardeSupprimerCoeur', [encKey]);
const sauvegardePurger      = () => _bkCoeur('_sauvegardePurgerCoeur', []);
const sauvegardePhotosAdresse = (mode) => _bkCoeur('_photosAdresseCoeur', [mode === 'appliquer' ? 'appliquer' : 'compter']);
return { sauvegardeRestaurer, sauvegardeTelecharger, sauvegardeDonnees, sauvegardeCreer, sauvegardeProgres, sauvegardeIntegrite, sauvegardeSupprimer, sauvegardePurger, sauvegardePhotosAdresse };
})();
return { Backups, Pont, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["backups"] };
};
