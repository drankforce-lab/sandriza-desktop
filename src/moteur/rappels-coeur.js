'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/rappels.js) depuis expenses.js, vehicules.js, rappels.js, pont.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, Staff, window, Date, Math, Intl, console } = env;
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
const vehiculeCloture = (vehiculeId, annee, valeur) => call('vehicule_cloture', { vehiculeId, annee, valeur });
return Object.assign({}, env.turso, { setLocalOnly, setConfig, configListUpsert, configListRemove, lastListError, vehiculeCloture });
})();
const DB = env.db;
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const Expenses = (() => {
const LS = 'elg_expenses';
const _get = () => { try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch { return []; } };
const getExpenses       = () => _get();
return { getExpenses };
})();
const Vehicules = (() => {
const LS_V = 'elg_vehicules';
const LS_D = 'elg_deplacements';
const LS_C = 'elg_veh_changements';
const CFG = { [LS_V]: 'vehicules', [LS_D]: 'deplacements', [LS_C]: 'veh_changements' };
const _lire = (k, defaut) => {
    try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? defaut : v; }
    catch (e) { return defaut; }
  };
const _km = (n) => { const v = parseFloat(n); return isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : null; };
const _an = (d) => String(d || '').slice(0, 4);
const _uid = (p) => p + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
const _liste = (k) => { const v = _lire(k, []); return Array.isArray(v) ? v : []; };
const getVehicules = () => _liste(LS_V);
const getDeplacements = () => _liste(LS_D);
const getVehicule = (id) => getVehicules().find((v) => v.id === id) || null;
const enService = (v, annee) => {
    const A = String(annee);
    if (v.acquisLe && _an(v.acquisLe) > A) return false;
    if (v.retireLe && _an(v.retireLe) < A) return false;
    return true;
  };
const dernierOdometreAu = (vehiculeId, dateLimite) => {
    const v = getVehicule(vehiculeId);
    if (!v) return null;
    const L = String(dateLimite);
    const anL = parseInt(L.slice(0, 4), 10);
    let m = (v.acquisLe && v.acquisLe <= L) ? _km(v.odometreAcquis) : null;
    const prendre = (x) => { const k = _km(x); if (k != null && (m == null || k > m)) m = k; };
    Object.keys(v.odometres || {}).forEach((y) => {
      const o = v.odometres[y] || {};
      if (+y <= anL) prendre(o.debut);          // le début d'une année est daté du 1er janvier
      if (+y < anL) prendre(o.fin);             // la fin, du 31 décembre de son année
    });
    getDeplacements().filter((d) => d.vehiculeId === vehiculeId && String(d.date || '') <= L).forEach((d) => prendre(d.odoFin));
    return m;
  };
const cloturesAFaire = (auj) => {
    // ⚠ Date LOCALE (2026-10-06) : en UTC, la clôture partait le 31 décembre à 19 h, heure de l'Est.
    const _l = new Date(), _jl = _l.getFullYear() + '-' + String(_l.getMonth() + 1).padStart(2, '0') + '-' + String(_l.getDate()).padStart(2, '0');
    const A = String(auj || '').slice(0, 10) || _jl;
    const anCourant = parseInt(A.slice(0, 4), 10);
    const out = [];
    getVehicules().forEach((v) => {
      const debut = parseInt(_an(v.acquisLe || v.miseEnService || ''), 10) || anCourant - 1;
      for (let y = Math.max(debut, anCourant - 3); y < anCourant; y++) {
        if (!enService(v, y)) continue;
        if (v.retireLe && _an(v.retireLe) === String(y)) continue;      // l'année du retrait se ferme au retrait
        const o = (v.odometres || {})[String(y)] || {};
        /* ⚠ UNE FIN AUTOMATIQUE SE RÉAJUSTE (2026-10-06). Posée à la clôture, elle restait figée : un
           trajet du 31 au soir, ou oublié et saisi en janvier, la dépassait sans que rien ne bouge (km de
           l'année sous-comptés, part d'affaires faussée). Une fin tapée à la main, elle, ne bouge jamais. */
        if (_km(o.fin) != null) {
          if (!o.finAuto) continue;
          const reel = dernierOdometreAu(v.id, y + '-12-31');
          if (reel != null && reel > _km(o.fin)) out.push({ vehiculeId: v.id, annee: y, valeur: reel, reajuste: true });
          continue;
        }
        /* ⚠ Il faut un relevé DANS l'année (l'arrivée d'un déplacement) : sans lui,
           la « fin » serait le début ou l'acquisition, donc 0 km roulé — un faux
           chiffre. Le bilan continue alors de demander l'odomètre de fin. */
        const releveDansAnnee = getDeplacements().some((d) => d.vehiculeId === v.id && _an(d.date) === String(y) && _km(d.odoFin) != null);
        if (!releveDansAnnee) continue;
        const val = dernierOdometreAu(v.id, y + '-12-31');
        if (val == null) continue;
        out.push({ vehiculeId: v.id, annee: y, valeur: val });
      }
    });
    return out;
  };
const cloturerAnneesCoeur = async (auj) => {
    if (!_droit('edit')) return { ok: true, faites: [], raison: 'droit' };
    const faites = [];
    for (const c of cloturesAFaire(auj)) {
      const v = getVehicule(c.vehiculeId);
      if (!v) continue;
      /* (2026-10-19, lot S2) PAR LE SERVEUR, DEUX SOUS-CHAMPS SEULEMENT : la fin de l'année (si vide ou automatique)
         et le début de la suivante (idem). La fiche entière réécrite depuis ce poste écrasait un relevé tapé à
         la main ailleurs. Le miroir local prend la fiche que rend le serveur. */
      if (typeof TursoDB === 'undefined' || !TursoDB.vehiculeCloture) {
        // Sans couche nuage (banc, poste hors ligne) : la même règle, sur la copie locale.
        const o = { ...(v.odometres || {}) };
        const cur = { ...(o[String(c.annee)] || {}) };
        if (_km(cur.fin) != null && !cur.finAuto) continue;   // jamais une fin tapée à la main
        o[String(c.annee)] = { ...cur, fin: c.valeur, finAuto: true };
        const suiv = { ...(o[String(c.annee + 1)] || {}) };
        if (_km(suiv.debut) == null || suiv.debutAuto) { suiv.debut = c.valeur; suiv.debutAuto = true; }
        o[String(c.annee + 1)] = suiv;
        const rl = await _upsert(LS_V, 'veh_', { odometres: o }, v.id);
        if (rl.ok) faites.push(c);
        continue;
      }
      let r = null;
      try { r = await TursoDB.vehiculeCloture(v.id, c.annee, c.valeur); } catch (e) { r = null; }
      if (!r || !r.ok) continue;
      if (r.vehicule) {
        const arr = _liste(LS_V); const i = arr.findIndex((x) => x.id === v.id);
        if (i >= 0) { arr[i] = r.vehicule; _ecrireListe(LS_V, arr); }
      }
      if (!r.rien) faites.push(c);
    }
    return { ok: true, faites };
  };
const NOW = () => new Date().toISOString();
const _droit = (geste) => (typeof Staff === 'undefined' || !Staff.can) ? true : !!Staff.can('expenses:' + geste);
const _ecrireListe = (k, arr) => {
    try {
      if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) TursoDB.setLocalOnly(k, arr);
      else localStorage.setItem(k, JSON.stringify(arr));
    } catch (e) { try { localStorage.setItem(k, JSON.stringify(arr)); } catch (e2) {} }
  };
const _pousser = async (k, entree) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.configListUpsert) return true;
    try { return !!(await TursoDB.configListUpsert(CFG[k], entree)); } catch (e) { return false; }
  };
const _upsert = async (k, prefixe, data, id) => {
    const arr = _liste(k);
    let e;
    if (id) {
      const i = arr.findIndex((x) => x.id === id);
      if (i < 0) return { ok: false, motif: 'introuvable' };
      e = { ...arr[i], ...data, updatedAt: NOW() };
      arr[i] = e;
    } else {
      e = { id: _uid(prefixe), createdAt: NOW(), updatedAt: NOW(), ...data };
      arr.push(e);
    }
    _ecrireListe(k, arr);
    const ok = await _pousser(k, e);
    return ok ? { ok: true, entree: e } : { ok: false, motif: 'nuage', entree: e };
  };
return { getDeplacements, cloturerAnneesCoeur };
})();
const Rappels = (() => {
const LS = 'elg_rappels';
const CFG = 'rappels';
const FREQUENCES = [
    { cle: 'unique',       nom: 'Une seule fois' },
    { cle: 'quotidien',    nom: 'Chaque jour' },
    { cle: 'hebdomadaire', nom: 'Chaque semaine' },
    { cle: 'mensuel',      nom: 'Chaque mois' },
    { cle: 'trimestriel',  nom: 'Chaque trimestre' },
    { cle: 'annuel',       nom: 'Chaque année' },
  ];
const MODULES = [
    { cle: '',          nom: '— aucun —' },
    { cle: 'depenses',  nom: 'Dépenses' },
    { cle: 'vehicules', nom: 'Véhicules et déplacements' },
    { cle: 'impot',     nom: 'Fiscalité et impôt' },
    { cle: 'bankrec',   nom: 'Conciliation bancaire' },
    { cle: 'livre',     nom: 'Livre de comptes' },
    { cle: 'compta',    nom: 'Rapports et budget' },
    { cle: 'factures',  nom: 'Factures' },
    { cle: 'inventaire',nom: 'Inventaire' },
    { cle: 'commandes', nom: 'Commandes' },
  ];
const _lire = () => { try { const v = JSON.parse(localStorage.getItem(LS) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const _txt = (t, n) => String(t == null ? '' : t).trim().slice(0, n || 120);
const _date = (d) => { const x = String(d || '').slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(x) && !isNaN(new Date(x + 'T12:00:00')) ? x : ''; };
const _auj = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const NOW = () => new Date().toISOString();
const _uid = () => 'rap_' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
const _droit = (geste) => (typeof Staff === 'undefined' || !Staff.can) ? true : !!Staff.can('rappels:' + geste) || !!Staff.can('expenses:' + geste);
const _fin = (a, m) => new Date(Date.UTC(a, m + 1, 0)).getUTCDate();
const _fmt = (a, m, j) => a + '-' + String(m + 1).padStart(2, '0') + '-' + String(j).padStart(2, '0');
const _ajouterMois = (iso, n, jour) => {
    const [a, m] = iso.split('-').map(Number);
    let mm = (m - 1) + n, aa = a + Math.floor(mm / 12);
    mm = ((mm % 12) + 12) % 12;
    return _fmt(aa, mm, Math.min(jour || +iso.slice(8, 10), _fin(aa, mm)));
  };
const _ajouterJours = (iso, n) => {
    const d = new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10) + n));
    return _fmt(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  };
const suivante = (iso, frequence, jour) => {
    switch (frequence) {
      case 'quotidien':    return _ajouterJours(iso, 1);
      case 'hebdomadaire': return _ajouterJours(iso, 7);
      case 'mensuel':      return _ajouterMois(iso, 1, jour);
      case 'trimestriel':  return _ajouterMois(iso, 3, jour);
      case 'annuel':       return _ajouterMois(iso, 12, jour);
      default:             return '';
    }
  };
const getRappels = () => _lire();
const etat = (r, auj) => {
    const A = auj || _auj();
    if (!r.actif) return 'termine';
    if (!r.prochaine) return 'termine';
    if (r.prochaine < A) return 'retard';
    if (r.prochaine === A) return 'aujourdhui';
    if (r.prochaine <= _ajouterJours(A, 7)) return 'bientot';
    return 'avenir';
  };
const dus = (auj) => getRappels().filter((r) => { const e = etat(r, auj); return e === 'retard' || e === 'aujourdhui'; })
    .sort((a, b) => (a.prochaine || '').localeCompare(b.prochaine || ''));
const _prochaineAnnuelle = (mois, jour, auj) => {
    const A = auj || _auj(); const a = +A.slice(0, 4);
    const d = _fmt(a, mois - 1, Math.min(jour, _fin(a, mois - 1)));
    return d >= A ? d : _fmt(a + 1, mois - 1, Math.min(jour, _fin(a + 1, mois - 1)));
  };
const _prochaineParmi = (liste, auj) => liste.map(([m, j]) => _prochaineAnnuelle(m, j, auj)).sort()[0];
const _prochainJourSemaine = (jourSem, auj) => {   // 0 = dimanche … 5 = vendredi
    const A = auj || _auj();
    const d = new Date(Date.UTC(+A.slice(0, 4), +A.slice(5, 7) - 1, +A.slice(8, 10)));
    const n = (jourSem - d.getUTCDay() + 7) % 7;
    return _ajouterJours(A, n);
  };
const _prochainJourMois = (jour, auj) => {
    const A = auj || _auj(); const a = +A.slice(0, 4), m = +A.slice(5, 7) - 1;
    const d = _fmt(a, m, Math.min(jour, _fin(a, m)));
    return d >= A ? d : _ajouterMois(d, 1, jour);
  };
const MODELES = [
    { cle: 'depenses-semaine', titre: 'Saisir les dépenses de la semaine', module: 'depenses', frequence: 'hebdomadaire',
      note: 'Factures, reçus, relevés : une dépense saisie tout de suite garde sa pièce et ses taxes.',
      prochaine: (a) => _prochainJourSemaine(5, a) },
    { cle: 'deplacements-semaine', titre: 'Inscrire les déplacements de la semaine', module: 'vehicules', frequence: 'hebdomadaire',
      note: 'Le registre fait la part d’affaires du véhicule : un déplacement oublié est une déduction perdue.',
      prochaine: (a) => _prochainJourSemaine(5, a) },
    { cle: 'conciliation-mois', titre: 'Conciliation bancaire du mois', module: 'bankrec', frequence: 'mensuel', jour: 5,
      note: 'Rapprocher le relevé du mois précédent.', prochaine: (a) => _prochainJourMois(5, a) },
    { cle: 'tps-tvq-trimestre', titre: 'Remise TPS/TVQ du trimestre', module: 'impot', frequence: 'trimestriel', jour: 31,
      note: 'Déclaration et paiement un mois après la fin du trimestre (30 avril, 31 juillet, 31 octobre, 31 janvier). Lignes 106 et 206 : les CTI/RTI des dépenses.',
      prochaine: (a) => _prochaineParmi([[1, 31], [4, 30], [7, 31], [10, 31]], a) },
    { cle: 'acomptes', titre: 'Acompte provisionnel (impôt fédéral et du Québec)', module: 'impot', frequence: 'trimestriel', jour: 15,
      note: '15 mars, 15 juin, 15 septembre, 15 décembre.', prochaine: (a) => _prochaineParmi([[3, 15], [6, 15], [9, 15], [12, 15]], a) },
    { cle: 'odometre', titre: 'Relever l’odomètre de chaque véhicule', module: 'vehicules', frequence: 'annuel', jour: 31,
      note: 'Le compteur au 31 décembre ferme l’année et ouvre la suivante : sans lui, la part d’affaires n’est pas établie.',
      prochaine: (a) => _prochaineAnnuelle(12, 31, a) },
    { cle: 'impot-paiement', titre: 'Payer le solde d’impôt de l’année', module: 'impot', frequence: 'annuel', jour: 30,
      note: 'Le solde est dû le 30 avril, même si la déclaration d’un travailleur autonome peut attendre au 15 juin.',
      prochaine: (a) => _prochaineAnnuelle(4, 30, a) },
    { cle: 'impot-declaration', titre: 'Déposer la déclaration de revenus (T1 et TP-1)', module: 'impot', frequence: 'annuel', jour: 15,
      note: 'Travailleur autonome : au plus tard le 15 juin. Imprimez la T2125 et le TP-80 depuis Fiscalité et impôt.',
      prochaine: (a) => _prochaineAnnuelle(6, 15, a) },
  ];
const _ecrireLocal = (arr) => {
    try { if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) TursoDB.setLocalOnly(LS, arr); else localStorage.setItem(LS, JSON.stringify(arr)); }
    catch (e) { try { localStorage.setItem(LS, JSON.stringify(arr)); } catch (e2) {} }
  };
const _pousser = async (e) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.configListUpsert) return true;
    try { return !!(await TursoDB.configListUpsert(CFG, e)); } catch (x) { return false; }
  };
const _upsert = async (data, id) => {
    const arr = _lire();
    let e;
    if (id) {
      const i = arr.findIndex((x) => x.id === id);
      if (i < 0) return { ok: false, motif: 'introuvable' };
      e = { ...arr[i], ...data, updatedAt: NOW() };
      arr[i] = e;
    } else {
      e = { id: _uid(), createdAt: NOW(), updatedAt: NOW(), historique: [], ...data };
      arr.push(e);
    }
    _ecrireLocal(arr);
    return (await _pousser(e)) ? { ok: true, entree: e } : { ok: false, motif: 'nuage', entree: e };
  };
const _qui = () => { try { const s = (typeof Staff !== 'undefined' && Staff.getCurrentStaff) ? Staff.getCurrentStaff() : null; return s ? ((s.firstName || '') + ' ' + (s.lastName || '')).trim() : ''; } catch (e) { return ''; } };
const ecrireCoeur = async (saisie) => {
    const s = saisie || {};
    const id = String(s.id || '');
    if (!_droit(id ? 'edit' : 'add')) return { ok: false, motif: 'droit' };
    const titre = _txt(s.titre, 100);
    if (!titre) return { ok: false, motif: 'titre' };
    const frequence = FREQUENCES.some((f) => f.cle === s.frequence) ? s.frequence : 'unique';
    const prochaine = _date(s.prochaine);
    if (!prochaine) return { ok: false, motif: 'date' };
    const module = MODULES.some((m) => m.cle === s.module) ? s.module : '';
    const jour = parseInt(s.jour, 10);
    return _upsert({ titre, note: _txt(s.note, 400), frequence, prochaine, module,
      jour: (jour >= 1 && jour <= 31) ? jour : +prochaine.slice(8, 10),
      courriel: !!s.courriel, actif: s.actif !== false, modele: _txt(s.modele, 40) }, id);
  };
const ajouterModeleCoeur = async (cle, auj) => {
    if (!_droit('add')) return { ok: false, motif: 'droit' };
    const m = MODELES.find((x) => x.cle === cle);
    if (!m) return { ok: false, motif: 'introuvable' };
    if (getRappels().some((r) => r.modele === cle && r.actif)) return { ok: false, motif: 'deja' };
    return ecrireCoeur({ titre: m.titre, note: m.note, frequence: m.frequence, module: m.module,
      prochaine: m.prochaine(auj), jour: m.jour, modele: m.cle, courriel: false });
  };
const faitCoeur = async (id, auj, geste) => {
    if (!_droit('edit')) return { ok: false, motif: 'droit' };
    const r = getRappels().find((x) => x.id === String(id || ''));
    if (!r) return { ok: false, motif: 'introuvable' };
    const A = auj || _auj();
    const hist = (r.historique || []).concat([{ le: NOW(), geste: geste === 'auto' ? 'auto' : 'fait', echeance: r.prochaine, par: _qui() }]).slice(-20);
    if (r.frequence === 'unique') return _upsert({ actif: false, dernierFait: A, historique: hist }, r.id);
    let p = r.prochaine || A;
    for (let i = 0; i < 400 && p <= A; i++) p = suivante(p, r.frequence, r.jour);
    return _upsert({ prochaine: p, dernierFait: A, historique: hist }, r.id);
  };
const _avant = (iso, frequence) => {
    switch (frequence) {
      case 'quotidien':    return _ajouterJours(iso, -1);
      case 'hebdomadaire': return _ajouterJours(iso, -7);
      case 'mensuel':      return _ajouterMois(iso, -1);
      case 'trimestriel':  return _ajouterMois(iso, -3);
      case 'annuel':       return _ajouterMois(iso, -12);
      default:             return '';
    }
  };
const _entreesDuModule = (r) => {
    try {
      if (r.module === 'depenses' && typeof Expenses !== 'undefined' && Expenses.getExpenses) return Expenses.getExpenses() || [];
      if (r.modele === 'deplacements-semaine' && typeof Vehicules !== 'undefined' && Vehicules.getDeplacements) return Vehicules.getDeplacements() || [];
    } catch (e) {}
    return null;
  };
const _locale = (isoInstant) => {   // l'instant d'une création, en date du poste (comme _auj)
    const d = new Date(isoInstant); if (isNaN(d)) return '';
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
const autoFaitCoeur = async (auj) => {
    const A = auj || _auj();
    const fermes = [];
    for (const r of dus(A)) {
      const entrees = _entreesDuModule(r);
      if (!entrees || !entrees.length) continue;
      const debut = _avant(r.prochaine || A, r.frequence) || _locale(r.createdAt) || '';
      const dernier = (r.historique || []).filter((h) => h && (h.geste === 'fait' || h.geste === 'auto')).map((h) => String(h.le || '')).sort().pop() || '';
      const saisie = entrees.some((e) => {
        if (!e || e.deleted || !e.createdAt) return false;
        const c = String(e.createdAt);
        return _locale(c) >= debut && (!dernier || c > dernier);
      });
      if (!saisie) continue;
      try { const x = await faitCoeur(r.id, A, 'auto'); if (x && x.ok) fermes.push(r.id); } catch (e) {}
    }
    return fermes;
  };
const reporterCoeur = async (id, jours, date, auj) => {
    if (!_droit('edit')) return { ok: false, motif: 'droit' };
    const r = getRappels().find((x) => x.id === String(id || ''));
    if (!r) return { ok: false, motif: 'introuvable' };
    const A = auj || _auj();
    const d = _date(date) || _ajouterJours(A, Math.max(1, Math.min(90, parseInt(jours, 10) || 1)));
    if (d <= A) return { ok: false, motif: 'date' };
    const hist = (r.historique || []).concat([{ le: NOW(), geste: 'reporte', echeance: r.prochaine, vers: d, par: _qui() }]).slice(-20);
    return _upsert({ prochaine: d, historique: hist }, r.id);
  };
const supprimerCoeur = async (id) => {
    if (!_droit('delete')) return { ok: false, motif: 'droit' };
    const r = getRappels().find((x) => x.id === String(id || ''));
    if (!r) return { ok: false, motif: 'introuvable' };
    _ecrireLocal(getRappels().filter((x) => x.id !== r.id));
    if (typeof TursoDB === 'undefined' || !TursoDB.configListRemove) return { ok: true };
    try { return (await TursoDB.configListRemove(CFG, r.id)) ? { ok: true } : { ok: false, motif: 'nuage' }; }
    catch (e) { return { ok: false, motif: 'nuage' }; }
  };
return { LS, CFG, FREQUENCES, MODULES, MODELES, getRappels, etat, dus, suivante, ecrireCoeur, ajouterModeleCoeur, faitCoeur, autoFaitCoeur, reporterCoeur, supprimerCoeur, _auj };
})();
const Pont = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const _rapGarde = () => {
    if (!_session()) return _non('session');
    if (typeof Rappels === 'undefined') return _non('indisponible');
    return null;
  };
const _rapLigne = (r, auj) => ({ id: r.id, titre: r.titre || '', note: r.note || '', frequence: r.frequence || 'unique',
    prochaine: r.prochaine || '', jour: r.jour || null, module: r.module || '', courriel: !!r.courriel, actif: r.actif !== false,
    modele: r.modele || '', dernierFait: r.dernierFait || '', etat: Rappels.etat(r, auj),
    historique: (r.historique || []).slice(-5).reverse() });
const rappelsDonnees = () => {
    const g = _rapGarde(); if (g) return g;
    const auj = Rappels._auj();
    const liste = Rappels.getRappels().slice().sort((a, b) => {
      const ea = a.actif === false ? 1 : 0, eb = b.actif === false ? 1 : 0;
      return ea - eb || (a.prochaine || '').localeCompare(b.prochaine || '');
    });
    const peut = (geste) => (typeof Staff === 'undefined' || !Staff.can) ? true
      : (!!Staff.can('rappels:' + geste) || !!Staff.can('expenses:' + geste));
    const pris = new Set(liste.filter((r) => r.actif !== false && r.modele).map((r) => r.modele));
    return { ok: true, aujourdhui: auj,
      rappels: liste.map((r) => _rapLigne(r, auj)),
      nbDus: Rappels.dus(auj).length,
      modeles: Rappels.MODELES.map((m) => ({ cle: m.cle, titre: m.titre, note: m.note, module: m.module, frequence: m.frequence,
        prochaine: m.prochaine(auj), deja: pris.has(m.cle) })),
      frequences: Rappels.FREQUENCES, modules: Rappels.MODULES,
      peutAjouter: peut('add'), peutModifier: peut('edit'), peutSupprimer: peut('delete') };
  };
const rappelsEtat = async () => {
    const g = _rapGarde(); if (g) return g;
    /* L'application interroge cette porte toutes les 15 minutes : c'est elle qui
       ferme les odomètres au 31 décembre dès minuit passé (vehicules.js). */
    try { if (typeof Vehicules !== 'undefined' && Vehicules.cloturerAnneesCoeur) await Vehicules.cloturerAnneesCoeur(); } catch (e) {}
    const auj = Rappels._auj();
    /* ⚠ LES RAPPELS NE VONT QU'À QUI PEUT LES OUVRIR (2026-10-06). L'entrée de menu demande le droit
       des Dépenses : un employé sans ce droit recevait quand même les notifications (taxes, dépenses…).
       La clôture des odomètres, juste au-dessus, tourne pour tout le monde. */
    if (!_droit('expenses:view')) return { ok: true, aujourdhui: auj, dus: [] };
    /* Un rappel dont le travail a été saisi (dépenses, déplacements) se ferme AVANT d'être annoncé. */
    try { if (Rappels.autoFaitCoeur) await Rappels.autoFaitCoeur(auj); } catch (e) {}
    return { ok: true, aujourdhui: auj, dus: Rappels.dus(auj).map((r) => _rapLigne(r, auj)) };
  };
const _rapAppel = async (fn) => {
    const g = _rapGarde(); if (g) return g;
    let r;
    try { r = await fn(); } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
    if (r && r.ok) return { ok: true, id: r.entree ? r.entree.id : '' };
    return _non((r && r.motif) || 'echec');
  };
const rappelsEcrire = (saisie) => _rapAppel(() => Rappels.ecrireCoeur(saisie || {}));
const rappelsModele = (cle) => _rapAppel(() => Rappels.ajouterModeleCoeur(String(cle || '')));
const rappelsFait = (id) => _rapAppel(() => Rappels.faitCoeur(String(id || '')));
const rappelsReporter = (id, jours, date) => _rapAppel(() => Rappels.reporterCoeur(String(id || ''), jours, date));
const rappelsSupprimer = (id) => _rapAppel(() => Rappels.supprimerCoeur(String(id || '')));
return { rappelsDonnees, rappelsEtat, rappelsEcrire, rappelsModele, rappelsFait, rappelsReporter, rappelsSupprimer };
})();
return { Expenses, Vehicules, Rappels, Pont, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["add","bankrec","compta","delete","edit","expenses:view","impot"] };
};
