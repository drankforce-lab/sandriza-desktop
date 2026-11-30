'use strict';
/* GÉNÉRÉ par tools/bankrec-generer.js depuis bankrec.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, TursoDB, Toast, Staff, Date, Math, _exportZipYear, _exportCSV, _openPdfWin } = env;
const Expenses = (() => {
const LS = 'elg_expenses';
const CATS = [
    { key:'pub',        label:'Publicité',                         line:'8521', labelEn:'Advertising' },
    { key:'repas',      label:'Repas et représentation (50 %)',    line:'8523', labelEn:'Meals and entertainment (50%)', part: 0.5 },
    { key:'creances',   label:'Créances irrécouvrables',           line:'8590', labelEn:'Bad debts', taxes: false },
    { key:'assurance',  label:'Assurances',                        line:'8690', labelEn:'Insurance', taxes: false },
    { key:'interets',   label:'Intérêts et frais bancaires',       line:'8710', labelEn:'Interest and bank charges', taxes: false },
    { key:'permis',     label:'Taxes d\'affaires, permis et cotisations', line:'8760', labelEn:'Business taxes, licences and memberships' },
    { key:'bureau',     label:'Frais de bureau (petits articles)', line:'8810', labelEn:'Office expenses' },
    { key:'honoraires', label:'Honoraires professionnels',         line:'8860', labelEn:'Professional fees' },
    { key:'gestion',    label:'Frais de gestion et administration',line:'8871', labelEn:'Management and administration fees' },
    { key:'loyer',      label:'Loyer',                             line:'8910', labelEn:'Rent' },
    { key:'entretien',  label:'Entretien et réparations',          line:'8960', labelEn:'Maintenance and repairs' },
    { key:'salaires',   label:'Salaires et avantages',             line:'9060', labelEn:'Salaries and benefits', taxes: false },
    { key:'deplacement',label:'Frais de déplacement (hébergement, transport)', line:'9200', labelEn:'Travel expenses (lodging, transport)' },
    { key:'telecom',    label:'Télécom, électricité (services)',   line:'9220', labelEn:'Telephone and utilities' },
    { key:'livraison',  label:'Livraison, transport, messagerie',  line:'9275', labelEn:'Delivery, freight and courier' },
    { key:'vehicule',   label:'Frais de véhicule à moteur',        line:'9281', labelEn:'Motor vehicle expenses' },
    { key:'emballage',  label:'Emballage et fournitures d\'expédition', line:'8811', labelEn:'Packaging and shipping supplies' },
    { key:'web',        label:'Site web, logiciels (SaaS)',        line:'9270', labelEn:'Website and software (SaaS)' },
    { key:'stock',      label:'Achats de marchandise (stock)',     line:'8320', labelEn:'Merchandise purchases (inventory)' },
    { key:'domicile',   label:'Bureau à domicile (part d\'affaires)', line:'9945', labelEn:'Business-use-of-home (business share)' },
    { key:'autre',      label:'Autres dépenses',                   line:'9270', labelEn:'Other expenses' },
  ];
const CAT_MAP = Object.fromEntries(CATS.map(c => [c.key, c]));
const _get = () => { try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch { return []; } };
const getExpensesByYear = (y) => _get().filter(e => String(e.date || '').slice(0, 4) === String(y));
return { getExpensesByYear, CAT_MAP };
})();
const RETAIN = 6;
const LS  = y => 'elg_bankrec_' + y;
const TK  = y => 'bank_rec_'    + y;
const NOW = () => new Date().toISOString();
const CY  = () => new Date().getFullYear();
const _getYear = y => {
    try { return JSON.parse(localStorage.getItem(LS(y)) || '[]'); }
    catch { return []; }
  };
const _conf = {}, _file = {}, _lot = { actif: false, annees: new Set() };
const _envoyerAnnee = (y, avant) => {
    if (_conf[y] === undefined) _conf[y] = avant;
    _file[y] = (_file[y] || Promise.resolve()).then(async () => {
      const courant = localStorage.getItem(LS(y)) || '[]';
      if (courant === _conf[y]) return;
      if (typeof TursoDB === 'undefined' || !TursoDB.setConfigAttendu) return { ok: true };
      try {
        await TursoDB.setConfigAttendu(TK(y), courant, _conf[y]);
        _conf[y] = courant;
        return { ok: true };
      } catch (e) {
        const m = String((e && e.message) || e);
        const cur = e && e.data && e.data.current;
        if (/config_stale/.test(m) || cur) {
          const actuel = JSON.stringify(Array.isArray(cur) ? cur : JSON.parse(_conf[y] || '[]'));
          try { TursoDB.setLocalOnly ? TursoDB.setLocalOnly(LS(y), actuel) : localStorage.setItem(LS(y), actuel); } catch (e2) {}
          _conf[y] = undefined;
          if (typeof Toast !== 'undefined') Toast.show('⚠ Conciliation ' + y + ' modifiée sur un autre poste : votre dernier changement n’a PAS été enregistré. La version courante est rechargée.', 'error', 9000);
          return { ok: false, motif: 'perime', detail: 'La conciliation ' + y + ' a été modifiée sur un autre poste : votre changement n’a pas été enregistré.' };
        }
        /* (2026-10-25, audit) UN REFUS DU SERVEUR N'EST PLUS AVALÉ. Le 423 (conciliation verrouillée, ou « vider
           l'année » refusé) ne faisait qu'un console.warn : la fenêtre affichait « ok », la conciliation revenait au
           rechargement, et la copie locale divergente faisait perdre les changements suivants de l'année. On
           revient à la dernière version que le serveur a prise, et on le DIT. */
        try { TursoDB.setLocalOnly ? TursoDB.setLocalOnly(LS(y), _conf[y] || '[]') : localStorage.setItem(LS(y), _conf[y] || '[]'); } catch (e2) {}
        const st = (e && e.status) || 0, code = String((e && e.data && e.data.error) || m);
        const detail = st === 423 || /verrou|lock|vidage/.test(code)
          ? 'Le serveur a refusé : cette conciliation est verrouillée (ou la dernière de l’année). Rien n’a été changé.'
          : 'Le serveur n’a pas pris le changement (' + code + ') : rien n’a été enregistré.';
        if (typeof Toast !== 'undefined') Toast.show('⚠ ' + detail, 'error', 9000);
        return { ok: false, motif: st === 423 ? 'verrouillee' : 'nuage', detail };
      }
    });
    _dernier = _file[y];
    return _file[y];
  };
let _dernier = null;
const _oublierEnvoi = () => { _dernier = null; };
const _verdictEnvoi = async () => { const p = _dernier; _dernier = null; if (!p) return { ok: true }; try { return (await p) || { ok: true }; } catch (e) { return { ok: false, motif: 'nuage' }; } };
const _setYear = (y, recs) => {
    const avant = localStorage.getItem(LS(y)) || '[]';
    const s = JSON.stringify(recs);
    try { (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) ? TursoDB.setLocalOnly(LS(y), s) : localStorage.setItem(LS(y), s); } catch (e) { localStorage.setItem(LS(y), s); }
    if (_lot.actif) { if (_conf[y] === undefined) _conf[y] = avant; _lot.annees.add(y); return; }
    _envoyerAnnee(y, avant);
  };
const _autoPurge = () => {
    const threshold = CY() - RETAIN;
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith('elg_bankrec_')) continue;
      const y = parseInt(k.replace('elg_bankrec_', ''));
      if (!isNaN(y) && y <= threshold) {
        localStorage.removeItem(k);
        if (typeof TursoDB !== 'undefined')
          TursoDB.setConfig(TK(y), '[]').catch(() => {});
      }
    }
  };
const _years = () => {
    const cy = CY(), out = [];
    for (let y = cy; y >= cy - RETAIN + 1; y--) out.push(y);
    return out;
  };
const _uid = p => {
    const a = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let r = '';
    for (let i = 0; i < 9; i++) r += a[Math.floor(Math.random() * a.length)];
    return (p || 'x') + '_' + r;
  };
const _getRec = (y, id) => _getYear(y).find(r => r.id === id) || null;
const _saveRec = rec => {
    rec.updatedAt = NOW();
    rec.summary   = _computeSummary(rec);
    const recs = _getYear(rec.year);
    const i    = recs.findIndex(r => r.id === rec.id);
    if (i >= 0) recs[i] = rec; else recs.push(rec);
    _setYear(rec.year, recs);
  };
const _newRec = (y, label) => {
    const rec = {
      id: _uid('rec'), year: y,
      label: label || ('Conciliation ' + new Date().toLocaleDateString('fr-CA')),
      status: 'open',
      createdAt: NOW(), updatedAt: NOW(), lockedAt: null,
      bankEntries: [], squarePayouts: [], adjustments: [], notes: '',
      summary: { bankTotal:0, squareTotal:0, adjTotal:0, difference:0, isBalanced:false,
                 matchedBank:0, unmatchedBank:0, unmatchedSquare:0 }
    };
    _saveRec(rec);
    return rec;
  };
const _delRec = (y, id) => {
    _setYear(y, _getYear(y).filter(r => r.id !== id));
  };
const _addBankEntry = (y, recId, entry) => {
    const rec = _getRec(y, recId); if (!rec) return;
    rec.bankEntries.push({ id: _uid('be'), status: 'unmatched', matchedPayoutId: null, ...entry });
    _saveRec(rec);
  };
const _updBankEntry = (y, recId, entryId, patch) => {
    const rec = _getRec(y, recId); if (!rec) return;
    const i = rec.bankEntries.findIndex(e => e.id === entryId); if (i < 0) return;
    Object.assign(rec.bankEntries[i], patch);
    _saveRec(rec);
  };
const _delBankEntry = (y, recId, entryId) => {
    const rec = _getRec(y, recId); if (!rec) return;
    // dé-apparier si lié
    const e = rec.bankEntries.find(x => x.id === entryId);
    if (e && e.matchedPayoutId) {
      const p = rec.squarePayouts.find(x => x.id === e.matchedPayoutId);
      if (p) { p.status = 'unmatched'; p.matchedEntryId = null; }
    }
    rec.bankEntries = rec.bankEntries.filter(x => x.id !== entryId);
    _saveRec(rec);
  };
const _addPayout = (y, recId, payout) => {
    const rec = _getRec(y, recId); if (!rec) return;
    rec.squarePayouts.push({ id: _uid('sp'), status: 'unmatched', matchedEntryId: null, txIds: [], ...payout });
    _saveRec(rec);
  };
const _updPayout = (y, recId, pid, patch) => {
    const rec = _getRec(y, recId); if (!rec) return;
    const i = rec.squarePayouts.findIndex(p => p.id === pid); if (i < 0) return;
    Object.assign(rec.squarePayouts[i], patch);
    _saveRec(rec);
  };
const _delPayout = (y, recId, pid) => {
    const rec = _getRec(y, recId); if (!rec) return;
    const p = rec.squarePayouts.find(x => x.id === pid);
    if (p && p.matchedEntryId) {
      const e = rec.bankEntries.find(x => x.id === p.matchedEntryId);
      if (e) { e.status = 'unmatched'; e.matchedPayoutId = null; }
    }
    rec.squarePayouts = rec.squarePayouts.filter(x => x.id !== pid);
    _saveRec(rec);
  };
const _match = (y, recId, entryId, payoutId) => {
    const rec = _getRec(y, recId); if (!rec) return;
    const e = rec.bankEntries.find(x => x.id === entryId);
    const p = rec.squarePayouts.find(x => x.id === payoutId);
    if (!e || !p) return;
    // dé-apparier anciens liens
    if (e.matchedPayoutId) {
      const op = rec.squarePayouts.find(x => x.id === e.matchedPayoutId);
      if (op) { op.status = 'unmatched'; op.matchedEntryId = null; }
    }
    if (p.matchedEntryId) {
      const oe = rec.bankEntries.find(x => x.id === p.matchedEntryId);
      if (oe) { oe.status = 'unmatched'; oe.matchedPayoutId = null; }
    }
    e.status = 'matched'; e.matchedPayoutId = payoutId;
    p.status = 'matched'; p.matchedEntryId = entryId;
    _saveRec(rec);
  };
const _unmatch = (y, recId, entryId) => {
    const rec = _getRec(y, recId); if (!rec) return;
    const e = rec.bankEntries.find(x => x.id === entryId);
    if (!e || !e.matchedPayoutId) return;
    const p = rec.squarePayouts.find(x => x.id === e.matchedPayoutId);
    if (p) { p.status = 'unmatched'; p.matchedEntryId = null; }
    e.status = 'unmatched'; e.matchedPayoutId = null;
    _saveRec(rec);
  };
const _computeSummary = rec => {
    const bt  = rec.bankEntries.reduce((s,e) => s + (parseFloat(e.amount)||0), 0);
    const st  = rec.squarePayouts.reduce((s,p) => s + (parseFloat(p.amount)||0), 0);
    const at  = (rec.adjustments||[]).reduce((s,a) => s + (parseFloat(a.amount)||0), 0);
    const diff = bt - st - at;
    return {
      bankTotal:       parseFloat(bt.toFixed(2)),
      squareTotal:     parseFloat(st.toFixed(2)),
      adjTotal:        parseFloat(at.toFixed(2)),
      difference:      parseFloat(diff.toFixed(2)),
      isBalanced:      Math.abs(diff) < 0.01,
      matchedBank:     rec.bankEntries.filter(e=>e.status==='matched').length,
      unmatchedBank:   rec.bankEntries.filter(e=>e.status==='unmatched').length,
      unmatchedSquare: rec.squarePayouts.filter(p=>p.status==='unmatched').length,
    };
  };
const _fmt = n => {
    const v = parseFloat(n) || 0;
    const abs = Math.abs(v).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
    return (v < 0 ? '- ' : '') + abs + ' $';
  };
const _esc  = s => String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const _unwrapCache = raw => {
    try {
      const v = JSON.parse(raw || '[]');
      if (Array.isArray(v)) return v;
      if (v && Array.isArray(v.data)) return v.data;
      return [];
    } catch { return []; }
  };
const _getSquareTxCache    = y => _unwrapCache(localStorage.getItem('elg_sq_pmts_' + y));
const _banqueCSVTexte = (y, recId) => {
    const rec = _getRec(y, recId); if (!rec) return null;
    let csv = '﻿Type,Date,Description,Montant ($),Statut,Réf. Square/Banque,Notes\n';
    rec.bankEntries.forEach(e =>
      csv += `"Relevé bancaire","${e.date||''}","${(e.description||'').replace(/"/g,'""')}","${e.amount||0}","${e.status}","${e.matchedPayoutId||''}","${(e.notes||'').replace(/"/g,'""')}"\n`
    );
    rec.squarePayouts.forEach(p =>
      csv += `"Dépôt Square","${p.arrivalDate||''}","${(p.description||'').replace(/"/g,'""')}","${p.amount||0}","${p.status}","${p.id}","${(p.notes||'').replace(/"/g,'""')}"\n`
    );
    return { nom: `conciliation-${y}-${_esc(rec.label).replace(/[^a-z0-9]/gi,'-')}.csv`, csv };
  };
const _estSuper = () => {
    try { return (typeof Staff === 'undefined') || Staff.isSuper(); }
    catch (e) { return false; }
  };
const _refus = (motif) => ({ ok: false, motif });
const _ecritureOk = (annee, recId) => {
    if (!_estSuper()) return _refus('droit');
    const rec = _getRec(annee, recId);
    if (!rec) return _refus('introuvable');
    if (rec.status === 'locked') return _refus('verrouille');
    return { ok: true, rec };
  };
const _banqueDonnees = (saisie) => {
    const d = saisie || {};
    _autoPurge();
    const annee = parseInt(d.annee, 10) || CY();
    const annees = _years();
    if (annees.indexOf(annee) < 0) annees.unshift(annee);
    annees.sort((a, b) => b - a);

    const liste = _getYear(annee).map((r) => ({
      id: r.id, label: r.label, status: r.status,
      createdAt: r.createdAt, updatedAt: r.updatedAt, lockedAt: r.lockedAt,
      nbBanque: (r.bankEntries || []).length,
      nbVersements: (r.squarePayouts || []).length,
      resume: _computeSummary(r),
    }));

    const base = { ok: true, annee, annees, liste, peutEcrire: _estSuper() };
    if (!d.id) return base;

    const rec = _getRec(annee, d.id);
    if (!rec) return Object.assign(base, { motif: 'introuvable' });

    // Le cache Square de l'année : la fenêtre montre ce qu'un import
    // rapporterait AVANT de le faire, plutôt qu'après.
    const sqTx = _getSquareTxCache(annee);
    const brut = sqTx.reduce((a, t) => a + ((t.total_money && t.total_money.amount) || 0) / 100, 0);
    const frais = sqTx.reduce((a, t) => a + (t.processing_fee || [])
      .reduce((f, x) => f + ((x.amount_money && x.amount_money.amount) || 0), 0) / 100, 0);

    return Object.assign(base, {
      rec: {
        id: rec.id, label: rec.label, status: rec.status, notes: rec.notes || '',
        createdAt: rec.createdAt, updatedAt: rec.updatedAt, lockedAt: rec.lockedAt,
        bankEntries: rec.bankEntries || [], squarePayouts: rec.squarePayouts || [],
        adjustments: rec.adjustments || [],
      },
      resume: _computeSummary(rec),
      verrouille: rec.status === 'locked',
      square: { nbTx: sqTx.length, brut: parseFloat(brut.toFixed(2)),
                frais: parseFloat(frais.toFixed(2)),
                net: parseFloat((brut - frais).toFixed(2)) },
    });
  };
const _banqueCreer = (annee, label) => {
    if (!_estSuper()) return _refus('droit');
    const y = parseInt(annee, 10) || CY();
    const rec = _newRec(y, String(label || '').trim() || undefined);
    return { ok: true, id: rec.id, annee: y };
  };
const _banqueSupprimer = (annee, id) => {
    if (!_estSuper()) return _refus('droit');
    const y = parseInt(annee, 10) || CY();
    const rec = _getRec(y, id);
    if (!rec) return _refus('introuvable');
    // ⚠ ON PEUT SUPPRIMER UNE CONCILIATION VERROUILLÉE, et c'est voulu : le
    // verrou empêche de la MODIFIER en douce, pas de retirer un document créé
    // par erreur. La suppression, elle, se voit.
    _delRec(y, id);
    return { ok: true };
  };
const _banqueEntreeEcrire = (annee, recId, entryId, saisie) => {
    const g = _ecritureOk(annee, recId);
    if (!g.ok) return g;
    const d = saisie || {};
    const e = {
      date: String(d.date || ''), description: String(d.description || ''),
      amount: parseFloat(d.amount) || 0, type: String(d.type || ''),
      notes: String(d.notes || ''),
    };
    if (entryId) _updBankEntry(annee, recId, entryId, e);
    else _addBankEntry(annee, recId, e);
    return { ok: true };
  };
const _banqueEntreeSupprimer = (annee, recId, entryId) => {
    const g = _ecritureOk(annee, recId);
    if (!g.ok) return g;
    _delBankEntry(annee, recId, entryId);
    return { ok: true };
  };
const _banqueVersementEcrire = (annee, recId, pid, saisie) => {
    const g = _ecritureOk(annee, recId);
    if (!g.ok) return g;
    const d = saisie || {};
    const p = {
      arrivalDate: String(d.arrivalDate || ''), periodFrom: String(d.periodFrom || ''),
      periodTo: String(d.periodTo || ''), amount: parseFloat(d.amount) || 0,
      description: String(d.description || ''), notes: String(d.notes || ''),
    };
    if (pid) _updPayout(annee, recId, pid, p);
    else _addPayout(annee, recId, p);
    return { ok: true };
  };
const _banqueVersementSupprimer = (annee, recId, pid) => {
    const g = _ecritureOk(annee, recId);
    if (!g.ok) return g;
    _delPayout(annee, recId, pid);
    return { ok: true };
  };
const _banqueApparier = (annee, recId, entryId, payoutId) => {
    const g = _ecritureOk(annee, recId);
    if (!g.ok) return g;
    _match(annee, recId, entryId, payoutId);
    return { ok: true };
  };
const _banqueDesapparier = (annee, recId, entryId) => {
    const g = _ecritureOk(annee, recId);
    if (!g.ok) return g;
    _unmatch(annee, recId, entryId);
    return { ok: true };
  };
const _banqueNotes = (annee, recId, texte) => {
    const g = _ecritureOk(annee, recId);
    if (!g.ok) return g;
    g.rec.notes = String(texte || '');
    _saveRec(g.rec);
    return { ok: true };
  };
const _banqueCompleter = (annee, recId) => {
    const g = _ecritureOk(annee, recId);
    if (!g.ok) return g;
    const s = _computeSummary(g.rec);
    g.rec.status = s.isBalanced ? 'completed' : 'in_progress';
    _saveRec(g.rec);
    return { ok: true, statut: g.rec.status, equilibre: s.isBalanced };
  };
const _banqueVerrouiller = (annee, recId) => {
    const g = _ecritureOk(annee, recId);
    if (!g.ok) return g;
    g.rec.status = 'locked';
    g.rec.lockedAt = NOW();
    _saveRec(g.rec);
    return { ok: true };
  };
const _banqueImporterSquare = (annee, recId) => {
    const g = _ecritureOk(annee, recId);
    if (!g.ok) return g;
    const sqTx = _getSquareTxCache(annee);
    if (!sqTx.length) return _refus('cache_vide');
    const parMois = {};
    sqTx.forEach((t) => {
      const m = (t.created_at || '').slice(0, 7);
      if (!m) return;
      (parMois[m] = parMois[m] || []).push(t);
    });
    let n = 0, deja = 0;
    /* (2026-10-25, audit) Importer DEUX fois doublait tous les dépôts mensuels : un mois déjà importé dans cette
       conciliation (même source, même période) est sauté. */
    const dejaMois = new Set((g.rec.squarePayouts || []).filter((p) => p.source === 'square_cache').map((p) => String(p.periodFrom || '').slice(0, 7)));
    Object.keys(parMois).sort().forEach((m) => {
      if (dejaMois.has(m)) { deja++; return; }
      const txs = parMois[m];
      const brut = txs.reduce((a, t) => a + ((t.total_money && t.total_money.amount) || 0) / 100, 0);
      const frais = txs.reduce((a, t) => a + (t.processing_fee || [])
        .reduce((f, x) => f + ((x.amount_money && x.amount_money.amount) || 0), 0) / 100, 0);
      const net = brut - frais;
      const [y2, mo] = m.split('-');
      const dernier = new Date(+y2, +mo, 0).getDate();
      _addPayout(annee, recId, {
        arrivalDate: m + '-' + String(dernier).padStart(2, '0'),
        periodFrom: m + '-01', periodTo: m + '-' + String(dernier).padStart(2, '0'),
        amount: parseFloat(net.toFixed(2)),
        description: 'Dépôt Square — ' + m + ' (' + txs.length + ' tx)',
        txIds: txs.map((t) => t.id),
        notes: 'Brut: ' + _fmt(brut) + ' | Frais: ' + _fmt(frais) + ' | Net: ' + _fmt(net),
        source: 'square_cache',
      });
      n++;
    });
    return { ok: true, ajoutes: n, dejaImportes: deja };
  };
const _banqueImporterDepenses = (annee, recId) => {
    const g = _ecritureOk(annee, recId);
    if (!g.ok) return g;
    if (typeof Expenses === 'undefined' || !Expenses.getExpensesByYear) return _refus('indisponible');
    const exps = Expenses.getExpensesByYear(annee) || [];
    if (!exps.length) return _refus('aucune_depense');
    const deja = new Set((g.rec.squarePayouts || []).filter((p) => p.expId).map((p) => p.expId));
    const cats = Expenses.CAT_MAP || {};
    let n = 0;
    // (lot S2) l'import part en UNE écriture : les ajouts s'accumulent en local, l'année part une fois à la fin.
    _lot.actif = true;
    try {
    exps.forEach((e) => {
      if (deja.has(e.id)) return;
      const sortie = (parseFloat(e.amount) || 0) + (parseFloat(e.tps) || 0) + (parseFloat(e.tvq) || 0);
      const lib = (cats[e.category] || {}).label || 'Dépense';
      _addPayout(annee, recId, {
        arrivalDate: e.date, periodFrom: e.date, periodTo: e.date,
        amount: parseFloat((-sortie).toFixed(2)),
        description: 'Dépense — ' + lib + (e.supplier ? ' · ' + e.supplier : ''),
        notes: e.description || '', source: 'expense', expId: e.id,
      });
      n++;
    });
    } finally {
      _lot.actif = false;
      _lot.annees.forEach((y) => _envoyerAnnee(y, _conf[y]));
      _lot.annees.clear();
    }
    return { ok: true, ajoutes: n, deja: deja.size };
  };
const _banqueDocumentCoeur = (annee, recId, quoi) => {
    if (!_estSuper()) return _refus('droit');
    const y = parseInt(annee, 10) || CY();
    if (quoi === 'annee') { _exportZipYear(y); return { ok: true, quoi: 'annee', annee: y }; }
    const rec = _getRec(y, recId);
    if (!rec) return _refus('introuvable');
    /* ⚠⚠ 'csvtexte' REND LE TEXTE AU LIEU DE LE TÉLÉCHARGER — c'est le chemin
       de la fenêtre native, qui l'écrit ensuite dans le dossier des exports.
       ⚠ IL S'AJOUTE, IL NE REMPLACE PAS : 'csv' doit continuer de télécharger,
       parce que le site sert AUSSI les coquilles déjà installées. Une valeur
       retirée ici ferait, chez elles, tomber le bouton dans le repli PDF —
       silencieusement, et on l'apprendrait par lui. */
    if (quoi === 'csvtexte') {
      const d = _banqueCSVTexte(y, recId);
      if (!d) return _refus('introuvable');
      return { ok: true, quoi: 'csvtexte', nom: d.nom, csv: d.csv };
    }
    if (quoi === 'csv') { _exportCSV(y, recId); return { ok: true, quoi: 'csv' }; }
    _openPdfWin(rec);
    return { ok: true, quoi: 'pdf' };
  };
const _versementsDeLAnnee = (annee) => {
    const y = parseInt(annee, 10) || CY();
    const out = [];
    /* (2026-10-25, audit) Le solde Square était GONFLÉ : les dépenses importées comme sorties (montants négatifs)
       comptaient comme des dépôts, et un même mois importé dans deux conciliations comptait deux fois. On ne garde
       que les VERSEMENTS (montant positif), une seule fois chacun (mois Square importé, sinon l'identifiant). */
    const vus = new Set();
    _getYear(y).forEach((rec) => {
      (rec.squarePayouts || []).forEach((p) => {
        const mt = parseFloat(p.amount || p.montant || 0) || 0;
        if (mt <= 0) return;
        const cle = p.source === 'square_cache' ? 'sq:' + String(p.periodFrom || '').slice(0, 7) : 'id:' + String(p.id || '');
        if (vus.has(cle)) return;
        vus.add(cle);
        out.push({ ref: String(p.id || '').slice(-8),
          date: p.arrivalDate || '', montant: parseFloat(p.amount || p.montant || 0) || 0,
          statut: p.status || '', conciliation: rec.label || rec.id || '' });
      });
    });
    return out;
  };
return { _banqueCSVTexte, _banqueDonnees, _banqueCreer, _banqueSupprimer, _banqueEntreeEcrire, _banqueEntreeSupprimer, _banqueVersementEcrire, _banqueVersementSupprimer, _banqueApparier, _banqueDesapparier, _banqueNotes, _banqueCompleter, _banqueVerrouiller, _banqueImporterSquare, _banqueImporterDepenses, _banqueDocumentCoeur, _oublierEnvoi, _verdictEnvoi, _versementsDeLAnnee };
};
