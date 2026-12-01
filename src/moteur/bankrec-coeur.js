'use strict';
/* GÉNÉRÉ par tools/bankrec-generer.js depuis bankrec.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, TursoDB, Toast, Staff, Date, Math, _exportZipYear, _exportCSV, _openPdfWin, _dlBlob } = env;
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
const _getBiz = () => {
    const g = k => localStorage.getItem(`elg_biz_${k}`) || '';
    return { name:g('name'), neq:g('neq'), tpsNo:g('tps_no'), tvqNo:g('tvq_no'),
             sinBn:g('sin_bn'), address:g('address'), city:g('city'), postal:g('postal'),
             phone:g('phone'), email:g('email') };
  };
const _crc32 = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let j = 0; j < 8; j++) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[i] = c;
    }
    return data => {
      let crc = 0xffffffff;
      for (let i = 0; i < data.length; i++) crc = t[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
      return (crc ^ 0xffffffff) >>> 0;
    };
  })();
const _makeZip = files => {
    const enc = new TextEncoder();
    const parts = [], cd = [];
    let off = 0;
    for (const {name, data} of files) {
      const nb = enc.encode(name);
      const db = typeof data === 'string' ? enc.encode(data) : data;
      const crc = _crc32(db), sz = db.length;
      const lh = new Uint8Array(30 + nb.length);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0,0x04034b50,true); lv.setUint16(4,20,true);
      lv.setUint32(14,crc,true); lv.setUint32(18,sz,true); lv.setUint32(22,sz,true);
      lv.setUint16(26,nb.length,true); lh.set(nb,30);
      const cr = new Uint8Array(46 + nb.length);
      const cv = new DataView(cr.buffer);
      cv.setUint32(0,0x02014b50,true); cv.setUint16(4,20,true); cv.setUint16(6,20,true);
      cv.setUint32(16,crc,true); cv.setUint32(20,sz,true); cv.setUint32(24,sz,true);
      cv.setUint16(28,nb.length,true); cv.setUint32(42,off,true); cr.set(nb,46);
      parts.push(lh,db); cd.push(cr);
      off += 30 + nb.length + sz;
    }
    const cds = cd.reduce((s,c)=>s+c.length,0);
    const cdBuf = new Uint8Array(cds); let p=0; cd.forEach(c=>{cdBuf.set(c,p);p+=c.length;});
    const eocd = new Uint8Array(22); const ev = new DataView(eocd.buffer);
    ev.setUint32(0,0x06054b50,true); ev.setUint16(8,files.length,true);
    ev.setUint16(10,files.length,true); ev.setUint32(12,cds,true); ev.setUint32(16,off,true);
    const all=[...parts,cdBuf,eocd], tot=all.reduce((s,a)=>s+a.length,0);
    const out=new Uint8Array(tot); let o=0; all.forEach(a=>{out.set(a,o);o+=a.length;}); return out;
  };
const _BR_PDF_CSS = `
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:Arial,Helvetica,sans-serif;font-size:9pt;color:#1a1207;background:#fff}
    @page{size:letter;margin:2cm 1.8cm}
    .page{max-width:100%}
    .doc-header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:6mm;padding-bottom:4mm;border-bottom:2pt solid #1a1207}
    .biz-name{font-size:14pt;font-weight:700;font-family:'Times New Roman',serif}
    .biz-meta{font-size:7.5pt;color:#555;line-height:1.5;margin-top:2mm}
    .doc-ids{text-align:right;font-size:7.5pt;color:#555;line-height:1.6}
    .doc-title-block{text-align:center;margin:5mm 0 6mm}
    .doc-agency{font-size:7.5pt;color:#888;text-transform:uppercase;letter-spacing:.06em;margin-bottom:1mm}
    .doc-title{font-size:16pt;font-weight:700;font-family:'Times New Roman',serif;color:#1a1207}
    .doc-subtitle{font-size:9pt;color:#555;margin-top:1.5mm}
    .s-badge{display:inline-block;padding:1px 7px;border-radius:3px;font-size:7.5pt;font-weight:700}
    .s-open{background:#fff7ed;color:#92400e;border:1pt solid #fde68a}
    .s-done{background:#ecfdf5;color:#065f46;border:1pt solid #6ee7b7}
    .s-locked{background:#eff6ff;color:#1e40af;border:1pt solid #93c5fd}
    .sum-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm;margin:5mm 0}
    .sum-card{border:1pt solid #ddd;border-radius:4px;padding:3mm 4mm}
    .slbl{font-size:7pt;color:#888;text-transform:uppercase;letter-spacing:.05em;margin-bottom:1mm}
    .sval{font-size:12pt;font-weight:700}
    .s-ok .sval{color:#059669}.s-bad .sval{color:#dc2626}
    h3{font-size:10pt;font-weight:700;border-bottom:1pt solid #ccc;padding-bottom:1.5mm;margin:5mm 0 3mm;text-transform:uppercase;letter-spacing:.05em;color:#333}
    table{width:100%;border-collapse:collapse;font-size:8pt;margin-bottom:4mm}
    thead tr{background:#f4f2ef}
    th{padding:2mm 2.5mm;text-align:left;font-size:7pt;text-transform:uppercase;letter-spacing:.05em;color:#555;border-bottom:1pt solid #ccc}
    th.r,td.r{text-align:right}
    td{padding:1.8mm 2.5mm;border-bottom:.5pt solid #e8e8e8;vertical-align:top}
    tr:last-child td{border-bottom:none}
    .ok{color:#059669;font-weight:600}.pend{color:var(--c-warning-text,#915D06)}
    .tfoot td{background:#f4f2ef;font-weight:700;border-top:1pt solid #ccc}
    .diff-ok td{background:#ecfdf5;font-weight:700;color:#059669}
    .diff-bad td{background:#fef2f2;font-weight:700;color:#dc2626}
    .note{font-size:7.5pt;color:#555;background:#fafaf8;border:1pt solid #e0dbd4;border-radius:3px;padding:3mm 4mm;margin:4mm 0}
    .attest{border:1pt solid #bbb;border-radius:4px;padding:4mm 5mm;margin-top:6mm;page-break-inside:avoid}
    .attest-title{font-size:9pt;font-weight:700;text-transform:uppercase;letter-spacing:.05em;margin-bottom:2mm;color:#333}
    .attest-text{font-size:8pt;color:#555;margin-bottom:4mm}
    .sig-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:5mm}
    .sig-line{height:.5pt;background:#333;margin:5mm 0 1mm}
    .sig-lbl{font-size:7pt;color:#888}
    .doc-footer{margin-top:8mm;padding-top:3mm;border-top:.5pt solid #ccc;font-size:7pt;color:#888}
    @media print{body{print-color-adjust:exact;-webkit-print-color-adjust:exact}}
  `;
const _genPdfHtml = (rec, forZip) => {
    const biz   = _getBiz();
    const s     = rec.summary || _computeSummary(rec);
    const brand = localStorage.getItem('elg_brand_name') || 'SANDRIZA';
    const genDate = new Date().toLocaleDateString('fr-CA',{year:'numeric',month:'long',day:'numeric'});

    const sc = rec.status==='locked'?'locked':rec.status==='completed'?'done':'open';
    const sl = rec.status==='locked'?'Verrouillée':rec.status==='completed'?'Complétée':'En cours';

    const header = `<div class="doc-header">
      <div>
        <div class="biz-name">${_esc(biz.name||brand)}</div>
        ${(biz.address||biz.city)?`<div class="biz-meta">${[biz.address,(biz.city?biz.city+' '+biz.postal:'').trim()].filter(Boolean).join('<br>')}${biz.phone?'<br>Tél. : '+biz.phone:''}${biz.email?'<br>'+biz.email:''}</div>`:''}
      </div>
      <div class="doc-ids">
        ${biz.neq?`NEQ : <strong>${_esc(biz.neq)}</strong><br>`:''}
        ${biz.sinBn?`NE (ARC) : <strong>${_esc(biz.sinBn)}</strong><br>`:''}
        ${biz.tpsNo?`TPS# : <strong>${_esc(biz.tpsNo)}</strong><br>`:''}
        ${biz.tvqNo?`TVQ# : <strong>${_esc(biz.tvqNo)}</strong>`:''}
      </div></div>`;

    const titleBlock = `<div class="doc-title-block">
      <div class="doc-agency">Registre comptable · Conciliation bancaire</div>
      <div class="doc-title">${_esc(rec.label)}</div>
      <div class="doc-subtitle">Exercice ${rec.year} &nbsp;·&nbsp; <span class="s-badge s-${sc}">${sl}</span>${rec.lockedAt?' · Verrouillée le '+_fmtD(rec.lockedAt):''}</div>
    </div>`;

    const balanced = s.isBalanced;
    const sumGrid = `<div class="sum-grid">
      <div class="sum-card"><div class="slbl">Total bancaire</div><div class="sval">${_fmt(s.bankTotal)}</div></div>
      <div class="sum-card"><div class="slbl">Dépôts Square</div><div class="sval">${_fmt(s.squareTotal)}</div></div>
      <div class="sum-card"><div class="slbl">Ajustements</div><div class="sval">${_fmt(s.adjTotal)}</div></div>
      <div class="sum-card ${balanced?'s-ok':'s-bad'}"><div class="slbl">Écart</div><div class="sval">${_fmt(s.difference)}</div></div>
    </div>
    <div class="note" style="${balanced?'background:#ecfdf5;border-color:#6ee7b7;color:#065f46':'background:#fef2f2;border-color:#fca5a5;color:#991b1b'}">
      ${balanced?'✓ Conciliation équilibrée — écart inférieur à 0,01 $':'⚠ Conciliation non équilibrée — écart : '+_fmt(s.difference)}
    </div>`;

    // Tableau relevé bancaire
    const bt = rec.bankEntries.reduce((s,e)=>s+(parseFloat(e.amount)||0),0);
    const bankRows = rec.bankEntries.length
      ? rec.bankEntries.map((e,i)=>`<tr style="${i%2?'background:#fafafa':''}">
          <td>${_esc(e.date||'—')}</td><td>${_esc(e.description||'—')}</td><td>${_esc(e.type||'—')}</td>
          <td class="r" style="${parseFloat(e.amount)<0?'color:#dc2626':'color:#059669'}">${_fmt(e.amount)}</td>
          <td><span class="${e.status==='matched'?'ok':'pend'}">${e.status==='matched'?'✓ Apparié':'En attente'}</span></td>
          <td style="font-size:7pt;color:#686868">${_esc(e.notes||'')}</td></tr>`).join('')
      : '<tr><td colspan="6" style="text-align:center;color:#686868;padding:4mm">Aucune entrée</td></tr>';
    const bankSec = `<h3>Relevé bancaire (${rec.bankEntries.length} entrée${rec.bankEntries.length!==1?'s':''})</h3>
      <table><thead><tr><th>Date</th><th>Description</th><th>Type</th><th class="r">Montant</th><th>Statut</th><th>Notes</th></tr></thead>
      <tbody>${bankRows}</tbody>
      <tfoot><tr class="tfoot"><td colspan="3">Total relevé bancaire</td><td class="r">${_fmt(bt)}</td><td colspan="2"></td></tr></tfoot></table>`;

    // Tableau dépôts Square
    const st = rec.squarePayouts.reduce((s,p)=>s+(parseFloat(p.amount)||0),0);
    const sqRows = rec.squarePayouts.length
      ? rec.squarePayouts.map((p,i)=>`<tr style="${i%2?'background:#fafafa':''}">
          <td>${_esc(p.arrivalDate||'—')}</td><td>${_esc(p.description||'—')}</td>
          <td style="font-size:7pt">${p.periodFrom?p.periodFrom+' → '+p.periodTo:'—'}</td>
          <td class="r">${_fmt(p.amount)}</td>
          <td><span class="${p.status==='matched'?'ok':'pend'}">${p.status==='matched'?'✓ Apparié':'En attente'}</span></td>
          <td style="font-size:7pt;color:#686868">${_esc(p.notes||'')}</td></tr>`).join('')
      : '<tr><td colspan="6" style="text-align:center;color:#686868;padding:4mm">Aucun dépôt</td></tr>';
    const sqSec = `<h3>Dépôts Square (${rec.squarePayouts.length} dépôt${rec.squarePayouts.length!==1?'s':''})</h3>
      <table><thead><tr><th>Date arrivée</th><th>Description</th><th>Période</th><th class="r">Montant net</th><th>Statut</th><th>Notes</th></tr></thead>
      <tbody>${sqRows}</tbody>
      <tfoot><tr class="tfoot"><td colspan="3">Total dépôts Square</td><td class="r">${_fmt(st)}</td><td colspan="2"></td></tr></tfoot></table>`;

    // Rapprochements appariés
    const pairs = rec.bankEntries.filter(e=>e.status==='matched').map(e=>({e,p:rec.squarePayouts.find(x=>x.id===e.matchedPayoutId)}));
    const pairRows = pairs.length
      ? pairs.map((x,i)=>{
          const diff = x.p ? parseFloat(x.e.amount) - parseFloat(x.p.amount) : null;
          return `<tr style="${i%2?'background:#fafafa':''}">
            <td>${_esc(x.e.date||'—')}</td><td style="max-width:4cm">${_esc(x.e.description||'—')}</td><td class="r">${_fmt(x.e.amount)}</td>
            <td>${x.p?_esc(x.p.arrivalDate||'—'):'—'}</td><td style="max-width:4cm">${x.p?_esc(x.p.description||'—'):'—'}</td><td class="r">${x.p?_fmt(x.p.amount):'—'}</td>
            <td class="r" style="${diff!==null&&Math.abs(diff)>0.01?'color:#dc2626':'color:#059669'}">${diff!==null?_fmt(diff):'—'}</td></tr>`;
        }).join('')
      : '<tr><td colspan="7" style="text-align:center;color:#686868;padding:4mm">Aucun rapprochement</td></tr>';
    const matchSec = `<h3>Rapprochements (${pairs.length} paire${pairs.length!==1?'s':''})</h3>
      <table><thead><tr><th>Date banque</th><th>Desc. banque</th><th class="r">Mnt. banque</th><th>Date Square</th><th>Desc. Square</th><th class="r">Mnt. Square</th><th class="r">Écart</th></tr></thead>
      <tbody>${pairRows}</tbody></table>`;

    // Éléments non appariés
    const unBank = rec.bankEntries.filter(e=>e.status!=='matched');
    const unSq   = rec.squarePayouts.filter(p=>p.status!=='matched');
    const unSec  = (unBank.length||unSq.length) ? `<h3>Éléments non appariés</h3>
      ${unBank.length?`<p style="font-size:8pt;font-weight:700;margin-bottom:2mm;color:#92400e">Relevé bancaire (${unBank.length})</p>
        <table><thead><tr><th>Date</th><th>Description</th><th>Type</th><th class="r">Montant</th></tr></thead>
        <tbody>${unBank.map((e,i)=>`<tr style="${i%2?'background:#fafafa':''}"><td>${_esc(e.date||'—')}</td><td>${_esc(e.description||'—')}</td><td>${_esc(e.type||'—')}</td><td class="r">${_fmt(e.amount)}</td></tr>`).join('')}</tbody></table>`:''}
      ${unSq.length?`<p style="font-size:8pt;font-weight:700;margin:3mm 0 2mm;color:#92400e">Dépôts Square (${unSq.length})</p>
        <table><thead><tr><th>Date arrivée</th><th>Description</th><th>Période</th><th class="r">Montant</th></tr></thead>
        <tbody>${unSq.map((p,i)=>`<tr style="${i%2?'background:#fafafa':''}"><td>${_esc(p.arrivalDate||'—')}</td><td>${_esc(p.description||'—')}</td><td>${_esc(p.periodFrom||'—')}</td><td class="r">${_fmt(p.amount)}</td></tr>`).join('')}</tbody></table>`:''}`:'';

    // Ajustements
    const adjSec = (rec.adjustments||[]).length ? `<h3>Ajustements (${rec.adjustments.length})</h3>
      <table><thead><tr><th>Date</th><th>Description</th><th class="r">Montant</th><th>Notes</th></tr></thead>
      <tbody>${rec.adjustments.map((a,i)=>`<tr style="${i%2?'background:#fafafa':''}"><td>${_esc(a.date||'—')}</td><td>${_esc(a.description||'—')}</td><td class="r">${_fmt(a.amount)}</td><td style="font-size:7pt;color:#686868">${_esc(a.notes||'')}</td></tr>`).join('')}</tbody></table>`:'';

    const notesSec = rec.notes ? `<div class="note">📋 <strong>Notes :</strong> ${_esc(rec.notes)}</div>` : '';

    const attest = `<div class="attest">
      <div class="attest-title">Attestation</div>
      <div class="attest-text">Je certifie que les renseignements fournis dans ce document sont exacts et complets, et reflètent fidèlement les données de conciliation bancaire de mon entreprise pour la période indiquée.</div>
      <div class="sig-grid">
        <div><div class="sig-lbl">Signature du déclarant</div><div class="sig-line"></div><div class="sig-lbl">${_esc(biz.name||brand)}</div></div>
        <div><div class="sig-lbl">Titre / Qualité</div><div class="sig-line"></div></div>
        <div><div class="sig-lbl">Date de signature</div><div class="sig-line"></div></div>
      </div></div>`;

    const autoprint = forZip ? '' : `<script>window.addEventListener('load',()=>setTimeout(()=>window.print(),700));<\/script>`;
    const zipNote   = forZip ? `<div class="note" style="margin-bottom:4mm">📄 Pour obtenir un PDF : Fichier → Imprimer → Enregistrer en PDF (ou Ctrl+P).</div>` : '';

    return `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8">
<title>Conciliation — ${_esc(rec.label)} — ${rec.year}</title>
<style>${_BR_PDF_CSS}</style></head><body><div class="page">
${zipNote}${header}${titleBlock}${sumGrid}
${bankSec}${sqSec}${matchSec}${unSec}${adjSec}${notesSec}${attest}
<div class="doc-footer"><strong>AVERTISSEMENT :</strong> Document à titre de registre comptable. Conservez vos relevés originaux comme pièces justificatives.<br>Généré le ${genDate} · Exercice ${rec.year} · ${_esc(brand)}</div>
</div>${autoprint}</body></html>`;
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
const _exportZipYearSite = y => {
    const recs = _getYear(y);
    if (!recs.length) { if (typeof Toast!=='undefined') Toast.show('Aucune conciliation pour ' + y + '.', 'warning'); return; }
    const files = recs.map(r => ({
      name: 'conciliation-' + y + '-' + (r.label||r.id).replace(/[^a-z0-9A-ZÀ-ÿ\s_-]/g,'').trim().replace(/\s+/g,'-') + '.html',
      data: _genPdfHtml(r, true),
    }));
    const brand = localStorage.getItem('elg_brand_name') || 'SANDRIZA';
    files.push({
      name: 'README.txt',
      data: 'Conciliations bancaires ' + y + ' — ' + brand + '\r\n\r\n' +
            'Ce ZIP contient ' + recs.length + ' rapport(s) de conciliation.\r\n' +
            'Ouvrez chaque fichier HTML dans votre navigateur, puis\r\n' +
            'Fichier → Imprimer → Enregistrer en PDF pour obtenir le PDF.\r\n\r\n' +
            'Genere le ' + new Date().toLocaleDateString('fr-CA',{year:'numeric',month:'long',day:'numeric'}) + '\r\n',
    });
    _dlBlob(_makeZip(files), 'conciliations-bancaires-' + y + '.zip', 'application/zip');
  };
return { _banqueCSVTexte, _banqueDonnees, _banqueCreer, _banqueSupprimer, _banqueEntreeEcrire, _banqueEntreeSupprimer, _banqueVersementEcrire, _banqueVersementSupprimer, _banqueApparier, _banqueDesapparier, _banqueNotes, _banqueCompleter, _banqueVerrouiller, _banqueImporterSquare, _banqueImporterDepenses, _banqueDocumentCoeur, _oublierEnvoi, _verdictEnvoi, _versementsDeLAnnee, _genPdfHtml, _makeZip, _exportZipYearSite };
};
