'use strict';
/* GÉNÉRÉ par tools/promoprint-generer.js depuis promoprint.js et data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, Staff, Toast, Lang, window, document, setTimeout, Date, Math, console } = env;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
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
return Object.assign({}, env.turso, { setLocalOnly, syncPrivateList, configListUpsert, configListRemove, lastListError });
})();
const PromoPrint = (() => {
const K_D = 'elg_promo_designs',   T_D = 'promo_designs';
const K_F = 'elg_promo_formats',   T_F = 'promo_formats';
const _read = (k) => { try { const a = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
const _write = (lsKey, tKey, arr) => {
    const a = Array.isArray(arr) ? arr : [];
    if (typeof TursoDB !== 'undefined' && TursoDB.syncPrivateList) {
      try { TursoDB.syncPrivateList(lsKey, tKey, a); return; } catch (e) {}
    }
    try { localStorage.setItem(lsKey, JSON.stringify(a)); } catch (e) { _toast('Espace de stockage plein.', 'error'); }
  };
const _designs    = () => _read(K_D);
const _saveAll    = (a) => _write(K_D, T_D, a);
const _custFmts   = () => _read(K_F);
const _saveFmts   = (a) => _write(K_F, T_F, a);
const _log = () => {
    try {
      if (typeof PrintAgent === 'undefined' || !PrintAgent.getPrintLog) return [];
      return PrintAgent.getPrintLog().filter(e => e && e.kind === 'promo');
    } catch (e) { return []; }
  };
const _e = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const _uid = () => 'pp' + Date.now().toString(36) + Math.floor(Math.random() * 1e5).toString(36);
const _toast = (m, k, ms) => { try { if (typeof Toast !== 'undefined') Toast.show(m, k, ms); else alert(m); } catch (e) { alert(m); } };
const _clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const _num = (v, d) => { const n = parseFloat(v); return isFinite(n) ? n : d; };
const _in = (v) => (Math.round(v * 1000) / 1000).toString().replace('.', ',');
const _r3 = (v) => Math.round(v * 1000) / 1000;
const _dim = (d) => d.shape === 'circle' ? ('Ø ' + _in(d.w) + ' po') : (_in(d.w) + ' × ' + _in(d.h) + ' po');
const _date = (ts) => { if (!ts) return '—'; try { return new Date(ts).toLocaleString('fr-CA', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return '—'; } };
const STD = [
    { key: 'card35x2',  type: 'card',  name: "Carte d'affaires",      w: 3.5,   h: 2,   shape: 'rect',   corner: 0.06 },
    { key: 'lbl2625x1', type: 'label', name: 'Étiquette',              w: 2.625, h: 1,   shape: 'rect',   corner: 0.05 },
    { key: 'lbl3x2',    type: 'label', name: 'Étiquette',              w: 3,     h: 2,   shape: 'rect',   corner: 0.05 },
    { key: 'lbl4x2',    type: 'label', name: 'Étiquette',              w: 4,     h: 2,   shape: 'rect',   corner: 0.05 },
    { key: 'lbl2x1',    type: 'label', name: 'Étiquette prix',         w: 2,     h: 1,   shape: 'rect',   corner: 0.05 },
    { key: 'sq2',       type: 'stick', name: 'Autocollant carré',      w: 2,     h: 2,   shape: 'rect',   corner: 0.12 },
    { key: 'sq15',      type: 'stick', name: 'Autocollant carré',      w: 1.5,   h: 1.5, shape: 'rect',   corner: 0.1 },
    { key: 'rd2',       type: 'stick', name: 'Autocollant rond',       w: 2,     h: 2,   shape: 'circle', corner: 0 },
    { key: 'rd15',      type: 'stick', name: 'Autocollant rond',       w: 1.5,   h: 1.5, shape: 'circle', corner: 0 },
    { key: 'rd1',       type: 'stick', name: 'Autocollant rond',       w: 1,     h: 1,   shape: 'circle', corner: 0 },
  ];
const TYPE_LBL = { card: "Carte d'affaires", label: 'Étiquette', stick: 'Autocollant' };
const _allFormats = () => STD.concat(_custFmts().map(f => Object.assign({}, f, { custom: true })));
const AVERY = [
    { id: 'av8371',  name: "Avery 8371/5371 — Cartes d'affaires (10/feuille)", w: 3.5,   h: 2,   shape: 'rect',   cols: 2, rows: 5,  gx: 0,     gy: 0 },
    { id: 'av5160',  name: 'Avery 5160 — 2,625 × 1 po (30/feuille)',           w: 2.625, h: 1,   shape: 'rect',   cols: 3, rows: 10, gx: 0.125, gy: 0 },
    { id: 'av5163',  name: 'Avery 5163 — 4 × 2 po (10/feuille)',               w: 4,     h: 2,   shape: 'rect',   cols: 2, rows: 5,  gx: 0.19,  gy: 0 },
    { id: 'av22806', name: 'Avery 22806 — Carré 2 × 2 po (12/feuille)',        w: 2,     h: 2,   shape: 'rect',   cols: 3, rows: 4,  gx: 0.2,   gy: 0.2 },
    { id: 'av22807', name: 'Avery 22807 — Rond 2 po (12/feuille)',             w: 2,     h: 2,   shape: 'circle', cols: 3, rows: 4,  gx: 0.2,   gy: 0.2 },
    { id: 'av22804', name: 'Avery 22804 — Rond 1,5 po (24/feuille)',           w: 1.5,   h: 1.5, shape: 'circle', cols: 4, rows: 6,  gx: 0.15,  gy: 0.15 },
  ];
const _averyFor = (d) => AVERY.filter(t => t.shape === d.shape && Math.abs(t.w - d.w) < 0.06 && Math.abs(t.h - d.h) < 0.06);
const _ic = (d, sz) => '<svg viewBox="0 0 24 24" width="' + (sz || 14) + '" height="' + (sz || 14) + '" fill="none" stroke="currentColor"'
    + ' stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;flex:0 0 auto">' + d + '</svg>';
const I = {
    text:    _ic('<path d="M4 6V4h16v2"/><path d="M12 4v16"/><path d="M8 20h8"/>'),
    image:   _ic('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>'),
    shape:   _ic('<rect x="3" y="3" width="18" height="18" rx="3"/>'),
    line:    _ic('<path d="M4 12h16"/>'),
    barcode: _ic('<path d="M4 5v14"/><path d="M8 5v14"/><path d="M11 5v14"/><path d="M15 5v14"/><path d="M19 5v14"/>'),
    qr:      _ic('<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3z"/><path d="M20 14v7h-3"/>'),
    print:   _ic('<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 17h10v4H7z"/>'),
    copy:    _ic('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/>'),
    trash:   _ic('<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>'),
    undo:    _ic('<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-4"/>'),
    redo:    _ic('<path d="m15 14 5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h4"/>'),
    eye:     _ic('<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z"/><circle cx="12" cy="12" r="3"/>', 13),
    eyeOff:  _ic('<path d="M9.9 9.9a3 3 0 1 0 4.2 4.2"/><path d="M10.7 5.1A11 11 0 0 1 12 5c7 0 11 7 11 7a13 13 0 0 1-1.7 2.7M6.6 6.6A13.5 13.5 0 0 0 1 12s4 7 11 7a11 11 0 0 0 5.4-1.6"/><path d="M1 1l22 22"/>', 13),
    lock:    _ic('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', 13),
    unlock:  _ic('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7-2.6"/>', 13),
    refresh: _ic('<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>'),
    save:    _ic('<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8"/><path d="M7 3v5h8"/>'),
    tag:     _ic('<path d="M20.6 13.4 12 22l-9-9 8.6-8.6A2 2 0 0 1 13 4h6a2 2 0 0 1 2 2v6a2 2 0 0 1-.4 1.4Z"/><circle cx="16.5" cy="7.5" r="1.2"/>', 30),
    x:       _ic('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', 13),
    plus:    _ic('<path d="M12 5v14"/><path d="M5 12h14"/>'),
    up:      _ic('<path d="m6 14 6-6 6 6"/>', 12),
    down:    _ic('<path d="m6 10 6 6 6-6"/>', 12),
  };
const FONTS = ['Inter', 'Playfair Display', 'Georgia', 'Times New Roman', 'Arial', 'Helvetica', 'Verdana', 'Trebuchet MS', 'Courier New', 'Impact'];
const SWATCHES = ['#111827', '#ffffff', '#C49A6C', '#8a6a44', '#1e1b4b', '#7c3aed', '#dc2626', '#16a34a', '#0ea5e9', '#f59e0b', '#6b7280', '#000000'];
let _view = 'list';
let _tab  = 'models';
let _cur  = null;
let _sel  = null;
let _q = '';
let _sort = 'updated';
let _checked = [];
let _zoom = 1;
let _showGrid = false, _showSafe = true, _snap = true;
let _undo = [], _redo = [], _clip = null;
let _saveTimer = null, _dirty = false;
let _printId = '', _printQty = 100;
const _newDesign = (f) => ({
    id: _uid(),
    name: (f.name || 'Modèle') + ' ' + _dim(f),
    type: f.type || 'label',
    w: +f.w, h: +f.h, shape: f.shape || 'rect', corner: +(f.corner || 0),
    bg: { type: 'solid', color: '#ffffff', from: '#ffffff', to: '#efe6d8', angle: 135, src: '', fit: 'cover' },
    border: { w: 0, color: '#C49A6C', inset: 0.04 },
    safe: 0.06,
    elements: [],
    createdAt: Date.now(), updatedAt: Date.now(),
  });
const _defEl = (kind) => {
    const base = { id: _uid(), kind, xPct: 12, yPct: 34, wPct: 76, hPct: 26, rot: 0, opacity: 100, locked: false, hidden: false };
    if (kind === 'text') return Object.assign(base, {
      name: 'Texte', text: 'Votre texte', font: 'Playfair Display', fontPct: 20, weight: 700,
      italic: false, underline: false, color: '#111827', align: 'center', valign: 'middle',
      ls: 0, lh: 1.15, caps: 'none', curve: 0,
      strokeW: 0, strokeColor: '#ffffff', shadow: 0, shadowColor: 'rgba(0,0,0,0.35)',
    });
    if (kind === 'image') return Object.assign(base, {
      name: 'Image', src: '', fit: 'contain', zoom: 1, ox: 0, oy: 0, mask: 'none', corner: 0,
      flipH: false, flipV: false, bright: 100, contrast: 100, sat: 100, gray: 0, blur: 0,
      xPct: 28, yPct: 12, wPct: 44, hPct: 44,
    });
    if (kind === 'shape') return Object.assign(base, {
      name: 'Forme', shape: 'rect', fill: '#C49A6C', corner: 0, strokeW: 0, strokeColor: '#111827',
      xPct: 30, yPct: 30, wPct: 40, hPct: 40,
    });
    if (kind === 'line') return Object.assign(base, { name: 'Ligne', shape: 'line', fill: '#C49A6C', thick: 6, xPct: 18, yPct: 50, wPct: 64, hPct: 6 });
    if (kind === 'barcode') return Object.assign(base, { name: 'Code-barres', text: 'SANDRIZA', showText: true, color: '#000000', xPct: 12, yPct: 55, wPct: 76, hPct: 32 });
    // Code QR (2026-10-28) : un carré, toujours — la boîte peut être plus large, le code se centre dedans.
    if (kind === 'qr') return Object.assign(base, { name: 'Code QR', text: 'https://www.sandriza.com/', color: '#111111', fond: '#ffffff', fondOn: true, xPct: 35, yPct: 15, wPct: 30, hPct: 70 });
    return base;
  };
const QR_CARTE = 'https://www.sandriza.com/?utm_source=carte#contact?formulaire';
const _coordonnees = () => {
    let f = {};
    try { f = JSON.parse(localStorage.getItem('elg_footer_cfg') || '{}') || {}; } catch (e) { f = {}; }
    const adr = String(f.address || '1020, rue Bouvier, bureau 400, Québec (Québec) G2K 0K9');
    // « 1020, rue Bouvier, bureau 400, Québec (Québec) G2K 0K9 » → rue + bureau / ville + code postal
    const m = adr.match(/^(.*?bureau\s+\S+|.*?suite\s+\S+),\s*(.+)$/i);
    return {
      rue: m ? m[1] : adr, ville: m ? m[2].replace(/\s+(\S{3}\s?\S{3})$/, '  $1') : '',
      tel: String(f.phone || '1 844 795-3749'), courriel: String(f.email || 'contact@sandriza.com'),
      devise: String(f.tagline || 'ÉLÉGANCE · RAFFINEMENT · STYLE'),
    };
  };
const _texte = (o) => Object.assign(_defEl('text'), { font: 'Inter', weight: 400, color: '#2b2622', align: 'left', valign: 'top', lh: 1.4 }, o);
const _carteSandriza = () => {
    const c = _coordonnees();
    const fmt = STD.find(x => x.key === 'card35x2');
    const or = '#B08455';                       // l'or de la marque, un ton plus profond : il tient à l'impression
    const fond = { type: 'solid', color: '#FBF8F3', from: '#FBF8F3', to: '#FBF8F3', angle: 135, src: '', fit: 'cover' };
    const recto = Object.assign(_newDesign(fmt), { name: 'Carte d\'affaires Sandriza — recto', bg: Object.assign({}, fond), safe: 0.125 });
    recto.elements = [
      Object.assign(_defEl('image'), { name: 'Logo Sandriza', src: 'assets/marque/nouveau/logo-carte-fr.png', fit: 'contain',
        xPct: 12, yPct: 9, wPct: 76, hPct: 50 }),
      Object.assign(_defEl('shape'), { name: 'Filet or', fill: or, xPct: 8, yPct: 66, wPct: 84, hPct: 0.6 }),
      // Deux lignes de chaque côté : l'équilibre de la carte. Le site est au verso, sous le code.
      _texte({ name: 'Adresse', text: c.rue + '\n' + c.ville, fontPct: 5.2, xPct: 8, yPct: 72, wPct: 50, hPct: 18 }),
      _texte({ name: 'Joindre', text: c.tel + '\n' + c.courriel, fontPct: 5.2, align: 'right',
        xPct: 52, yPct: 72, wPct: 40, hPct: 18 }),
    ];
    const verso = Object.assign(_newDesign(fmt), { name: 'Carte d\'affaires Sandriza — verso', bg: Object.assign({}, fond), safe: 0.125 });
    verso.elements = [
      // BILINGUE (sa demande, 2026-10-28) : chaque phrase en français, puis son anglais dessous, plus petit et
      // plus pâle — une seule hiérarchie, deux langues. Le recto, lui, n'a rien à traduire (logo, coordonnées).
      Object.assign(_defEl('image'), { name: 'Monogramme', src: 'assets/marque/nouveau/monogramme-sz.png', fit: 'contain',
        xPct: 8, yPct: 8, wPct: 11, hPct: 20 }),
      _texte({ name: 'Titre', text: 'Écrivez-nous', font: 'Playfair Display', weight: 600, italic: true, fontPct: 11,
        color: '#1a1714', xPct: 8, yPct: 31, wPct: 52, hPct: 13 }),
      _texte({ name: 'Titre (anglais)', text: 'Write to us', font: 'Playfair Display', weight: 400, italic: true, fontPct: 6.4,
        color: '#6b625a', xPct: 8, yPct: 44, wPct: 52, hPct: 8 }),
      Object.assign(_defEl('shape'), { name: 'Filet or', fill: or, xPct: 8.4, yPct: 55, wPct: 9, hPct: 0.6 }),
      _texte({ name: 'Invitation', text: 'Balayez le code pour nous écrire.', fontPct: 5.2, color: '#4a433d',
        xPct: 8, yPct: 59, wPct: 54, hPct: 7 }),
      _texte({ name: 'Invitation (anglais)', text: 'Scan the code to send us a message.', fontPct: 4.8, italic: true, color: '#6b625a',
        xPct: 8, yPct: 66.5, wPct: 54, hPct: 7 }),
      _texte({ name: 'Devise', text: c.devise, fontPct: 3.9, weight: 500, ls: 0.18, color: '#94693D', xPct: 8, yPct: 83, wPct: 56, hPct: 8 }),
      Object.assign(_defEl('qr'), { name: 'Code QR — formulaire de contact', text: QR_CARTE, color: '#1a1714', fond: '#FBF8F3', fondOn: false,
        xPct: 63.5, yPct: 16, wPct: 30.3, hPct: 53 }),
      _texte({ name: 'Sous le code', text: 'sandriza.com', fontPct: 4.4, weight: 500, ls: 0.08, align: 'center', color: '#4a433d',
        xPct: 63.5, yPct: 71, wPct: 30.3, hPct: 8 }),
    ];
    return [recto, verso];
  };
const PRETS = [{ cle: 'pret:carte-sandriza', nom: 'Carte d\'affaires Sandriza (recto et verso)', dim: '3,5 × 2 po', fabrique: _carteSandriza }];
const _imgCache = new Map();
const _tryImg = (u, cross) => new Promise((res) => {
    const im = new Image();
    if (cross) im.crossOrigin = 'anonymous';
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = u;
  });
const _loadImage = async (src) => {
    if (!src) return null;
    if (_imgCache.has(src)) return _imgCache.get(src);
    let im = null;
    if (String(src).startsWith('data:')) im = await _tryImg(src, false);
    else {
      im = await _tryImg(src, true);
      if (!im && typeof TursoDB !== 'undefined' && TursoDB.fetchObjectDataUrl) {
        try { im = await _tryImg(await TursoDB.fetchObjectDataUrl(src), false); } catch (e) {}
      }
      if (!im) im = await _tryImg(src, false);
    }
    if (im) _imgCache.set(src, im);
    return im;
  };
const _roundRect = (ctx, x, y, w, h, r) => {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
const _designPath = (ctx, d, W, H) => {
    if (d.shape === 'circle') { ctx.beginPath(); ctx.ellipse(W / 2, H / 2, W / 2, H / 2, 0, 0, Math.PI * 2); ctx.closePath(); }
    else _roundRect(ctx, 0, 0, W, H, (d.corner || 0) / Math.max(0.01, d.w) * W);
  };
const _txt = (el) => {
    let t = String(el.text == null ? '' : el.text);
    if (el.caps === 'upper') t = t.toUpperCase();
    else if (el.caps === 'lower') t = t.toLowerCase();
    else if (el.caps === 'title') t = t.replace(/\S+/g, w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
    return t;
  };
const _wrap = (ctx, text, maxW) => {
    const out = [];
    String(text == null ? '' : text).split('\n').forEach(para => {
      let line = '';
      para.split(/\s+/).forEach(w0 => {
        let word = w0;
        while (ctx.measureText(word).width > maxW && word.length > 1) {
          let i = 1;
          while (i < word.length && ctx.measureText(word.slice(0, i + 1)).width <= maxW) i++;
          if (line) { out.push(line); line = ''; }
          out.push(word.slice(0, i)); word = word.slice(i);
        }
        const trial = line ? line + ' ' + word : word;
        if (ctx.measureText(trial).width > maxW && line) { out.push(line); line = word; } else line = trial;
      });
      out.push(line);
    });
    return out;
  };
const _paintArc = (ctx, text, w, h, curve, valign, fontPx) => {
    const chars = Array.from(text);
    const total = ctx.measureText(text).width;
    if (!total) return;
    const sign = curve > 0 ? 1 : -1;
    const arc = _clamp(Math.abs(curve), 1, 350) * Math.PI / 180;
    const R = Math.max(fontPx * 0.6, (w / 2) / Math.sin(Math.min(arc, Math.PI * 0.98) / 2));
    const sag = R * (1 - Math.cos(arc / 2));          // flèche de l'arc
    const pad = fontPx * 0.55;
    let apexY;
    if (sign > 0) apexY = (valign === 'top') ? pad : (valign === 'bottom' ? h - sag - pad : h / 2 - sag / 2);
    else          apexY = (valign === 'bottom') ? h - pad : (valign === 'top' ? sag + pad : h / 2 + sag / 2);
    const cx = w / 2, cy = apexY + sign * R;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let a = -Math.min(total / R, Math.PI * 1.9) / 2;
    chars.forEach(ch => {
      const cw = ctx.measureText(ch).width;
      const da = cw / R;
      const ang = a + da / 2;
      ctx.save();
      ctx.translate(cx + R * Math.sin(ang), cy - sign * R * Math.cos(ang));
      ctx.rotate(sign * ang);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
      a += da;
    });
  };
const _paintText = (ctx, el, w, h, H) => {
    const fontPx = Math.max(1, (el.fontPct || 18) / 100 * H);
    const pad = w * 0.02;
    ctx.font = (el.italic ? 'italic ' : '') + (el.weight || 600) + ' ' + fontPx + 'px "' + (el.font || 'Inter') + '", sans-serif';
    try { ctx.letterSpacing = ((el.ls || 0) * fontPx) + 'px'; } catch (e) {}
    ctx.fillStyle = el.color || '#111827';
    if (el.shadow) {
      ctx.shadowColor = el.shadowColor || 'rgba(0,0,0,0.35)';
      ctx.shadowBlur = el.shadow / 100 * fontPx;
      ctx.shadowOffsetY = el.shadow / 200 * fontPx;
    }
    const text = _txt(el);
    if (el.curve) {
      _paintArc(ctx, text, w, h, el.curve, el.valign || 'middle', fontPx);
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      try { ctx.letterSpacing = '0px'; } catch (e) {}
      return;
    }

    const lines = _wrap(ctx, text, w - 2 * pad);
    const lh = fontPx * (el.lh || 1.15);
    const totalH = lines.length * lh;
    const align = el.align || 'left';
    ctx.textAlign = align === 'center' ? 'center' : align === 'right' ? 'right' : 'left';
    ctx.textBaseline = 'middle';
    const tx = align === 'center' ? w / 2 : align === 'right' ? w - pad : pad;
    let ty = (el.valign === 'top') ? lh / 2 : (el.valign === 'bottom') ? h - totalH + lh / 2 : h / 2 - totalH / 2 + lh / 2;
    lines.forEach(ln => {
      if (el.strokeW > 0) {
        ctx.save();
        ctx.lineWidth = el.strokeW / 100 * fontPx * 2;
        ctx.strokeStyle = el.strokeColor || '#ffffff';
        ctx.lineJoin = 'round';
        ctx.strokeText(ln, tx, ty);
        ctx.restore();
      }
      ctx.fillText(ln, tx, ty);
      if (el.underline) {
        const wl = ctx.measureText(ln).width;
        const ux = align === 'center' ? tx - wl / 2 : align === 'right' ? tx - wl : tx;
        ctx.fillRect(ux, ty + fontPx * 0.42, wl, Math.max(1, fontPx * 0.06));
      }
      ty += lh;
    });
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    try { ctx.letterSpacing = '0px'; } catch (e) {}
  };
const _filterCss = (el) => {
    const f = [];
    if ((el.bright || 100) !== 100)   f.push('brightness(' + (el.bright / 100) + ')');
    if ((el.contrast || 100) !== 100) f.push('contrast(' + (el.contrast / 100) + ')');
    if ((el.sat || 100) !== 100)      f.push('saturate(' + (el.sat / 100) + ')');
    if (el.gray)                      f.push('grayscale(' + (el.gray / 100) + ')');
    if (el.blur)                      f.push('blur(' + (el.blur / 10) + 'px)');
    return f.length ? f.join(' ') : 'none';
  };
const _paintImage = async (ctx, el, w, h) => {
    const im = await _loadImage(el.src);
    if (!im || !im.width) {
      ctx.fillStyle = 'rgba(148,163,184,0.22)';
      ctx.fillRect(0, 0, w, h);
      return;
    }
    ctx.save();
    if (el.mask === 'circle') { ctx.beginPath(); ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); }
    else _roundRect(ctx, 0, 0, w, h, (el.corner || 0) / 100 * Math.min(w, h));
    ctx.clip();
    const base = (el.fit === 'cover') ? Math.max(w / im.width, h / im.height) : Math.min(w / im.width, h / im.height);
    const s = base * (el.zoom || 1);
    const dw = im.width * s, dh = im.height * s;
    const dx = (w - dw) / 2 + (el.ox || 0) * Math.max(0, dw - w) / 2;
    const dy = (h - dh) / 2 + (el.oy || 0) * Math.max(0, dh - h) / 2;
    if (el.flipH || el.flipV) {
      ctx.translate(el.flipH ? w : 0, el.flipV ? h : 0);
      ctx.scale(el.flipH ? -1 : 1, el.flipV ? -1 : 1);
    }
    ctx.filter = _filterCss(el);
    ctx.drawImage(im, dx, dy, dw, dh);
    ctx.filter = 'none';
    ctx.restore();
  };
const _paintShape = (ctx, el, w, h) => {
    ctx.fillStyle = el.fill || '#C49A6C';
    const sw = (el.strokeW || 0) / 100 * Math.min(w, h);
    if (el.shape === 'ellipse') { ctx.beginPath(); ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); ctx.closePath(); }
    else if (el.shape === 'triangle') { ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); }
    else if (el.shape === 'star') {
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2, r = R * 0.42;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = (i % 2 === 0) ? R : r;
        const a = -Math.PI / 2 + i * Math.PI / 5;
        const px = cx + rad * Math.cos(a), py = cy + rad * Math.sin(a);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (el.shape === 'line') {
      const t = Math.max(1, (el.thick || 6) / 100 * h * 2);
      _roundRect(ctx, 0, h / 2 - t / 2, w, t, t / 2);
    } else {
      _roundRect(ctx, 0, 0, w, h, (el.corner || 0) / 100 * Math.min(w, h));
    }
    ctx.fill();
    if (sw > 0) { ctx.lineWidth = sw; ctx.strokeStyle = el.strokeColor || '#111827'; ctx.stroke(); }
  };
const _paintBarcode = (ctx, el, w, h) => {
    const B = (typeof Barcode !== 'undefined') ? Barcode : (window.Barcode || null);
    const raw = String(el.text || '').trim();
    if (!B || !B.code128Modules || !raw) { ctx.fillStyle = 'rgba(148,163,184,0.22)'; ctx.fillRect(0, 0, w, h); return; }
    const mod = B.code128Modules(B.payload ? B.payload(raw) : raw);
    if (!mod) { ctx.fillStyle = 'rgba(220,38,38,0.18)'; ctx.fillRect(0, 0, w, h); return; }
    const textH = el.showText ? h * 0.26 : 0;
    const barsH = h - textH;
    const u = w / mod.totalModules;                    // largeur d'un module
    ctx.fillStyle = el.color || '#000000';
    mod.bars.forEach(b => { ctx.fillRect(b.x * u, 0, Math.max(u, b.w * u), barsH); });
    if (el.showText) {
      const fs = Math.max(6, textH * 0.78);
      ctx.font = '600 ' + fs + 'px "Courier New", monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(raw.toUpperCase(), w / 2, barsH + textH / 2);
    }
  };
const _qrLisible = (t) => { try { return typeof QR !== 'undefined' && QR.qrMatrice ? !!QR.qrMatrice(String(t || '')) : true; } catch (e) { return false; } };
const _paintQr = (ctx, el, w, h) => {
    const s = Math.min(w, h), x0 = (w - s) / 2, y0 = (h - s) / 2;
    let m = null;
    try { m = (typeof QR !== 'undefined' && QR.qrMatrice) ? QR.qrMatrice(String(el.text || '')) : null; } catch (e) { m = null; }
    if (!m) {                                   // trop long, ou qr.js absent : un cadre barré, jamais un faux code
      ctx.strokeStyle = '#dc2626'; ctx.lineWidth = Math.max(1, s * 0.02);
      ctx.strokeRect(x0, y0, s, s);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + s, y0 + s); ctx.moveTo(x0 + s, y0); ctx.lineTo(x0, y0 + s); ctx.stroke();
      return;
    }
    const n = m.length, marge = 2, u = s / (n + marge * 2);
    if (el.fondOn) { ctx.fillStyle = el.fond || '#ffffff'; ctx.fillRect(x0, y0, s, s); }
    ctx.fillStyle = el.color || '#000000';
    const bord = (k) => Math.round((k + marge) * u);
    for (let i = 0; i < n; i++) {
      let j = 0;
      while (j < n) {
        if (!m[i][j]) { j++; continue; }
        let l = 1;
        while (j + l < n && m[i][j + l]) l++;
        const xa = x0 + bord(j), ya = y0 + bord(i);
        ctx.fillRect(xa, ya, x0 + bord(j + l) - xa, y0 + bord(i + 1) - ya);
        j += l;
      }
    }
  };
const _paintEl = async (ctx, el, W, H) => {
    if (el.hidden) return;
    const x = el.xPct / 100 * W, y = el.yPct / 100 * H;
    const w = Math.max(1, el.wPct / 100 * W), h = Math.max(1, el.hPct / 100 * H);
    ctx.save();
    ctx.globalAlpha = _clamp((el.opacity == null ? 100 : el.opacity) / 100, 0, 1);
    ctx.translate(x + w / 2, y + h / 2);
    if (el.rot) ctx.rotate(el.rot * Math.PI / 180);
    ctx.translate(-w / 2, -h / 2);
    try {
      if (el.kind === 'text') _paintText(ctx, el, w, h, H);
      else if (el.kind === 'image') await _paintImage(ctx, el, w, h);
      else if (el.kind === 'barcode') _paintBarcode(ctx, el, w, h);
      else if (el.kind === 'qr') _paintQr(ctx, el, w, h);
      else _paintShape(ctx, el, w, h);
    } catch (e) {}
    ctx.restore();
  };
const _paintBg = async (ctx, d, W, H) => {
    const bg = d.bg || {};
    if (bg.type === 'gradient') {
      const a = (bg.angle || 135) * Math.PI / 180;
      const g = ctx.createLinearGradient(W / 2 - Math.cos(a) * W / 2, H / 2 - Math.sin(a) * H / 2, W / 2 + Math.cos(a) * W / 2, H / 2 + Math.sin(a) * H / 2);
      g.addColorStop(0, bg.from || '#ffffff');
      g.addColorStop(1, bg.to || '#efe6d8');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = bg.color || '#ffffff';
      ctx.fillRect(0, 0, W, H);
    }
    if (bg.type === 'image' && bg.src) {
      const im = await _loadImage(bg.src);
      if (im && im.width) {
        const s = (bg.fit === 'contain') ? Math.min(W / im.width, H / im.height) : Math.max(W / im.width, H / im.height);
        const dw = im.width * s, dh = im.height * s;
        ctx.drawImage(im, (W - dw) / 2, (H - dh) / 2, dw, dh);
      }
    }
  };
const _paint = async (ctx, d, W, H, opts) => {
    opts = opts || {};
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) {}
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    _designPath(ctx, d, W, H);
    ctx.clip();
    await _paintBg(ctx, d, W, H);
    const els = (d.elements || []);
    for (let i = 0; i < els.length; i++) await _paintEl(ctx, els[i], W, H);
    ctx.restore();
    // Liseré (contour imprimé) — utile pour les autocollants ronds.
    const b = d.border || {};
    if (b.w > 0) {
      const inset = (b.inset || 0) / Math.max(0.01, d.w) * W;
      const lw = b.w / Math.max(0.01, d.w) * W;
      ctx.save();
      ctx.strokeStyle = b.color || '#C49A6C';
      ctx.lineWidth = lw;
      if (d.shape === 'circle') { ctx.beginPath(); ctx.ellipse(W / 2, H / 2, W / 2 - inset - lw / 2, H / 2 - inset - lw / 2, 0, 0, Math.PI * 2); }
      else _roundRect(ctx, inset + lw / 2, inset + lw / 2, W - 2 * inset - lw, H - 2 * inset - lw, Math.max(0, (d.corner || 0) / Math.max(0.01, d.w) * W - inset));
      ctx.stroke();
      ctx.restore();
    }
    /* ⚠ LES REPÈRES SE PILOTENT DE DEHORS DEPUIS LE PORTAGE (5.34.0). Ils
       lisaient `_showGrid` / `_showSafe`, qui sont l'état de l'ÉCRAN WEB — une
       fenêtre native n'a aucun moyen de les toucher, et ses cases à cocher
       n'auraient rien fait. On accepte donc une consigne explicite, et on
       RETOMBE sur l'état du web quand elle est absente : l'écran web ne change
       pas d'un pouce. */
    if (opts.guides) {
      const grille = ('grille' in opts) ? !!opts.grille : _showGrid;
      const zoneSure = ('zoneSure' in opts) ? !!opts.zoneSure : _showSafe;
      ctx.save();
      if (grille) {
        ctx.strokeStyle = 'rgba(99,102,241,0.22)'; ctx.lineWidth = 1;
        const step = W / 8;
        for (let i = 1; i < 8; i++) { ctx.beginPath(); ctx.moveTo(i * step, 0); ctx.lineTo(i * step, H); ctx.stroke(); }
        const stepY = H / 8;
        for (let i = 1; i < 8; i++) { ctx.beginPath(); ctx.moveTo(0, i * stepY); ctx.lineTo(W, i * stepY); ctx.stroke(); }
      }
      if (zoneSure && d.safe > 0) {
        const s = d.safe / Math.max(0.01, d.w) * W;
        ctx.strokeStyle = 'rgba(220,38,38,0.5)';
        ctx.setLineDash([5, 4]); ctx.lineWidth = 1;
        if (d.shape === 'circle') { ctx.beginPath(); ctx.ellipse(W / 2, H / 2, W / 2 - s, H / 2 - s, 0, 0, Math.PI * 2); ctx.stroke(); }
        else { ctx.strokeRect(s, s, W - 2 * s, H - 2 * s); }
        ctx.setLineDash([]);
      }
      // Contour du support (visible quand le fond est blanc sur fond blanc)
      ctx.strokeStyle = 'rgba(100,116,139,0.55)'; ctx.lineWidth = 1;
      _designPath(ctx, d, W, H); ctx.stroke();
      ctx.restore();
    }
  };
const _toCanvas = async (d, wPx, hPx, opts) => {
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(wPx));
    cv.height = Math.max(1, Math.round(hPx));
    await _paint(cv.getContext('2d'), d, cv.width, cv.height, opts || {});
    return cv;
  };
const _toDataUrl = async (d, wPx, hPx, opts) => (await _toCanvas(d, wPx, hPx, opts)).toDataURL('image/png');
const _paintNode = async (node, d, opts) => {
    if (!node || !d) return;
    const cssW = node.clientWidth || parseFloat(node.style.width) || 100;
    const cssH = node.clientHeight || parseFloat(node.style.height) || 100;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    node.width = Math.round(cssW * dpr);
    node.height = Math.round(cssH * dpr);
    await _paint(node.getContext('2d'), d, node.width, node.height, opts || {});
  };
const _afterPaint = () => {
    document.querySelectorAll('canvas[data-pp-thumb]').forEach(cv => {
      const d = _designs().find(x => x.id === cv.getAttribute('data-pp-thumb'));
      if (d) _paintNode(cv, d, {});
    });
    if (_view === 'editor' && _cur) _paintStage();
  };
const _kpi = () => {
    const l = _designs();
    const jobs = _log();
    // Seules les impressions RÉUSSIES sont comptées : afficher les échecs dans un
    // total gonflerait le chiffre et fausserait le suivi de consommation de ruban.
    const printed = jobs.reduce((s, j) => s + (j.ok ? (parseInt(j.qty, 10) || 0) : 0), 0);
    const chip = (lbl, val) => '<div class="pp-kpi"><span class="pp-kpi-v">' + val + '</span><span class="pp-kpi-l">' + lbl + '</span></div>';
    return '<div class="pp-kpis">'
      + chip('modèles', l.length)
      + chip('formats', _allFormats().length)
      + chip('étiquettes imprimées', printed)
      + chip('logos disponibles', (typeof LogoLibrary !== 'undefined' ? LogoLibrary.getAll().length : 0))
      + '</div>';
  };
const _renderList = () => {
    const tab = (k, label) => '<button class="admin-tab' + (_tab === k ? ' active' : '') + '" onclick="PromoPrint.tab(\'' + k + '\')">' + label + '</button>';
    let body = '';
    if (_tab === 'formats') body = _tabFormats();
    else if (_tab === 'print') body = _tabPrint();
    else if (_tab === 'logos') body = _tabLogos();
    else body = _tabModels();
    return ''
      // En-tête sans texte explicatif (demande de l'utilisateur, 2026-07-28).
      + '<div class="admin-page-header" style="margin-bottom:1.1rem">'
      +   '<div class="admin-page-title">Centre d’impression</div>'
      + '</div>'
      + _kpi()
      + '<div class="tabbed-panel">'
      +   '<div class="admin-tabs">'
      +     tab('models', 'Modèles')
      +     tab('formats', 'Formats')
      +     tab('print', 'Impression par lot')
      +     tab('logos', 'Logothèque')
      +   '</div>'
      +   '<div class="tabbed-body" style="padding:0">' + body + '</div>'
      + '</div>';
  };
const _sorted = () => {
    let l = _designs().slice();
    const q = _q.trim().toLowerCase();
    if (q.length >= 3) l = l.filter(d => (d.name || '').toLowerCase().indexOf(q) >= 0 || _dim(d).toLowerCase().indexOf(q) >= 0);
    if (_sort === 'name') l.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'fr-CA'));
    else if (_sort === 'size') l.sort((a, b) => (b.w * b.h) - (a.w * a.h));
    else l.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    return l;
  };
const _tabModels = () => {
    const list = _sorted();
    const nSel = _checked.length;
    const rows = list.map(d => {
      const on = _checked.indexOf(d.id) >= 0;
      const tw = 108, th = Math.max(34, Math.round(tw * (d.h / d.w)));
      return ''
        + '<tr>'
        + '<td style="width:34px"><input type="checkbox" ' + (on ? 'checked' : '') + ' onchange="PromoPrint.check(\'' + d.id + '\',this.checked)" aria-label="Sélectionner"></td>'
        + '<td style="width:126px"><div class="pp-thumb"><canvas data-pp-thumb="' + d.id + '" style="width:' + tw + 'px;height:' + th + 'px"></canvas></div></td>'
        + '<td><button class="pp-link" onclick="PromoPrint.open(\'' + d.id + '\')">' + _e(d.name || 'Sans titre') + '</button>'
        +   '<div style="font-size:.72rem;color:var(--c-text-muted);margin-top:.15rem">' + _e(TYPE_LBL[d.type] || 'Étiquette') + (d.shape === 'circle' ? ' · rond' : '') + '</div></td>'
        + '<td><span class="pp-chip">' + _dim(d) + '</span></td>'
        + '<td style="text-align:center;color:var(--c-text)">' + ((d.elements || []).length) + '</td>'
        + '<td style="white-space:nowrap;font-size:.78rem;color:var(--c-text-muted)">' + _date(d.updatedAt) + '</td>'
        // ⚠ Conteneur FLEX et non des boutons en ligne : un bouton qui contient une
        // icône SVG n'a pas la même ligne de base qu'un bouton texte seul, donc
        // « Éditer » se retrouvait décalé verticalement par rapport à « Imprimer ».
        + '<td>'
        +   '<div class="pp-rowacts">'
        +     '<button class="inv-act-btn" onclick="PromoPrint.open(\'' + d.id + '\')">Éditer</button>'
        +     '<button class="inv-act-btn is-success" onclick="PromoPrint.goPrint(\'' + d.id + '\')">' + I.print + ' Imprimer</button>'
        +     '<button class="inv-act-btn icon-only" title="Dupliquer" onclick="PromoPrint.duplicate(\'' + d.id + '\')">' + I.copy + '</button>'
        +     '<button class="inv-act-btn icon-only is-danger" title="Supprimer" onclick="PromoPrint.remove(\'' + d.id + '\')">' + I.trash + '</button>'
        +   '</div>'
        + '</td>'
        + '</tr>';
    }).join('');

    // ⚠ ON N'INVITE PAS À CRÉER UN MODÈLE AVANT D'AVOIR RELU LA LISTE (2026-07-30).
    // Tant que la resynchronisation n'a pas répondu, « Aucun modèle pour le moment »
    // + un bouton « Nouveau modèle » laissent croire que les modèles existants ont
    // disparu — et poussent à en recréer un par-dessus.
    const _ppLoading = (typeof BgSync !== 'undefined') && (BgSync.busy('promoprint') || BgSync.failed('promoprint'));
    const empty = _ppLoading
      ? '<tr><td colspan="7"><div class="pp-empty">'
        + '<div class="pp-empty-ic">' + I.tag + '</div>'
        + '<div style="font-weight:700">' + BgSync.msg('promoprint', '') + '</div>'
        + '</div></td></tr>'
      : ''
      + '<tr><td colspan="7">'
      + '<div class="pp-empty">'
      +   '<div class="pp-empty-ic">' + I.tag + '</div>'
      +   '<div style="font-weight:700;margin-bottom:.3rem">' + (_q.trim().length >= 3 ? 'Aucun modèle ne correspond à cette recherche.' : 'Aucun modèle pour le moment.') + '</div>'
      +   '<div style="font-size:.83rem;color:var(--c-text-muted);margin-bottom:1rem">Créez un modèle à partir d\'un format standard ou d\'un format personnalisé.</div>'
      +   '<button class="btn btn-primary" onclick="PromoPrint.newModal()">Nouveau modèle</button>'
      + '</div></td></tr>';

    return ''
      + '<div class="data-panel">'
      + '<div class="data-panel-toolbar">'
      +   '<button class="btn btn-primary btn-sm" onclick="PromoPrint.newModal()">＋ Nouveau modèle</button>'
      +   '<input class="form-control" id="pp-q" value="' + _e(_q) + '" oninput="PromoPrint.search(this.value)" placeholder="Rechercher (3 car. min.)" title="Rechercher un modèle — 3 caractères minimum" style="max-width:230px;padding:.4rem .7rem">'
      +   '<select class="form-control" style="max-width:215px;padding:.4rem .7rem" onchange="PromoPrint.sort(this.value)">'
      +     '<option value="updated"' + (_sort === 'updated' ? ' selected' : '') + '>Trier : modifié récemment</option>'
      +     '<option value="name"' + (_sort === 'name' ? ' selected' : '') + '>Trier : nom</option>'
      +     '<option value="size"' + (_sort === 'size' ? ' selected' : '') + '>Trier : format</option>'
      +   '</select>'
      +   '<span style="flex:1"></span>'
      +   (nSel
              ? '<span style="font-size:.8rem;color:var(--c-text-muted)">' + nSel + ' sélectionné' + (nSel > 1 ? 's' : '') + '</span>'
                + ' <button class="inv-act-btn" onclick="PromoPrint.bulkDuplicate()">⧉ Dupliquer</button>'
                + ' <button class="inv-act-btn is-danger" onclick="PromoPrint.bulkRemove()">✕ Supprimer</button>'
                + ' <button class="inv-act-btn" onclick="PromoPrint.checkNone()">Annuler</button>'
              : '<span style="font-size:.78rem;color:var(--c-text-muted)">' + list.length + ' modèle' + (list.length !== 1 ? 's' : '') + '</span>')
      + '</div>'
      + '<div class="table-wrap">'
      +   '<table class="admin-table">'
      +     '<thead><tr>'
      +       '<th><input type="checkbox" onchange="PromoPrint.checkAll(this.checked)" aria-label="Tout sélectionner"></th>'
      +       '<th>Aperçu</th><th>Nom</th><th>Format</th><th style="text-align:center">Éléments</th><th>Modifié</th><th style="text-align:right">Actions</th>'
      +     '</tr></thead>'
      +     '<tbody>' + (rows || empty) + '</tbody>'
      +   '</table>'
      + '</div>'
      + '</div>';
  };
const _tabFormats = () => {
    const rows = _allFormats().map(f => {
      const avery = _averyFor(f).length;
      return ''
        + '<tr>'
        + '<td><div class="pp-fmt-ic">' + (f.shape === 'circle' ? '●' : (Math.abs(f.w - f.h) < 0.01 ? '■' : '▬')) + '</div></td>'
        + '<td><strong>' + _e(f.name) + '</strong>'
        +   '<div style="font-size:.72rem;color:var(--c-text-muted)">' + _e(TYPE_LBL[f.type] || 'Étiquette') + (f.custom ? ' · personnalisé' : ' · standard') + '</div></td>'
        + '<td><span class="pp-chip">' + _dim(f) + '</span></td>'
        + '<td>' + (f.shape === 'circle' ? 'Rond' : (Math.abs(f.w - f.h) < 0.01 ? 'Carré' : 'Rectangle')) + '</td>'
        + '<td style="font-size:.78rem;color:var(--c-text-muted)">' + (avery ? avery + ' gabarit' + (avery > 1 ? 's' : '') + ' Avery' : 'Impression directe') + '</td>'
        + '<td>'
        +   '<div class="pp-rowacts">'
        +     '<button class="inv-act-btn is-success" onclick="PromoPrint.newFrom(\'' + (f.custom ? 'c:' + f.id : f.key) + '\')">Créer un modèle</button>'
        +     (f.custom ? '<button class="inv-act-btn icon-only is-danger" title="Retirer ce format" onclick="PromoPrint.delFormat(\'' + f.id + '\')">' + I.trash + '</button>' : '')
        +   '</div>'
        + '</td>'
        + '</tr>';
    }).join('');
    return ''
      + '<div style="padding:1.4rem 1.4rem 0"><p style="margin:0 0 1.1rem;font-size:.85rem;color:var(--c-text-muted);line-height:1.6;max-width:760px">'
      + 'Le format détermine la taille physique du modèle — et donc la <strong>calibration automatique</strong> de l\'imprimante à étiquettes '
      + 'au moment d\'imprimer (ex. rond 2 × 2 po). Ajoutez vos propres formats : ils sont enregistrés dans Turso et réutilisables.'
      + '</p></div>'
      + '<div class="data-panel" style="margin:0 1.4rem 1.4rem">'
      // Ajout par BOUTON + fenêtre, comme les autres tableaux de l'admin : le
      // formulaire en ligne dans le bandeau était encombré et sortait du gabarit.
      + '<div class="data-panel-toolbar">'
      +   '<button class="btn btn-primary btn-sm" onclick="PromoPrint.formatModal()">＋ Ajouter un format</button>'
      +   '<span style="flex:1"></span>'
      +   '<span style="font-size:.78rem;color:var(--c-text-muted)">' + _allFormats().length + ' format' + (_allFormats().length !== 1 ? 's' : '') + ' · ' + _custFmts().length + ' personnalisé' + (_custFmts().length !== 1 ? 's' : '') + '</span>'
      + '</div>'
      + '<div class="table-wrap"><table class="admin-table">'
      +   '<thead><tr><th style="width:44px"></th><th>Nom</th><th>Dimensions</th><th>Forme</th><th>Planche</th><th style="text-align:right">Actions</th></tr></thead>'
      +   '<tbody>' + rows + '</tbody>'
      + '</table></div>'
      + '</div>';
  };
const _tabLogos = () => ''
    + '<div style="padding:1.4rem">'
    + ((typeof LogoLibrary !== 'undefined' && LogoLibrary.renderConfig) ? LogoLibrary.renderConfig() : '<div class="pp-empty">Module logothèque non chargé.</div>')
    + '</div>';
const _calKey = (printer, d) => (printer || '?') + '|' + d.w + 'x' + d.h + (d.shape === 'circle' ? 'r' : '');
const _cal = (printer, d) => {
    let all = {};
    try { if (typeof Staff !== 'undefined' && Staff.getPref) all = Staff.getPref('promoCal', {}) || {}; } catch (e) {}
    return Object.assign({ scale: 100, offX: 0, offY: 0 }, all[_calKey(printer, d)] || {});
  };
const _setCal = (printer, d, patch) => {
    let all = {};
    try { if (typeof Staff !== 'undefined' && Staff.getPref) all = Staff.getPref('promoCal', {}) || {}; } catch (e) {}
    all[_calKey(printer, d)] = Object.assign(_cal(printer, d), patch);
    try { if (typeof Staff !== 'undefined' && Staff.setPref) Staff.setPref('promoCal', all); } catch (e) {}
  };
let _paInfo = null;
const _lateNotice = (id, html, delay) => setTimeout(() => {
    try {
      const el = document.getElementById(id);
      if (el && !el.innerHTML.trim()) el.innerHTML = html;
    } catch (e) {}
  }, delay || 400);
const _tabPrint = () => {
    const list = _designs().slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    if (!_printId && list.length) _printId = list[0].id;
    const d = list.find(x => x.id === _printId) || list[0] || null;
    const opts = list.map(x => '<option value="' + x.id + '"' + (d && x.id === d.id ? ' selected' : '') + '>' + _e(x.name || 'Sans titre') + ' — ' + _dim(x) + '</option>').join('');
    const quick = [10, 25, 50, 100, 250, 500, 1000];
    const dpi = (_paInfo && _paInfo.dpi) || 203;
    const cal = d ? _cal(_paInfo && _paInfo.printer, d) : { scale: 100, offX: 0, offY: 0 };
    const px = d ? (Math.round(d.w * dpi * cal.scale / 100) + ' × ' + Math.round(d.h * dpi * cal.scale / 100) + ' px') : '—';
    const avery = d ? _averyFor(d) : [];

    if (!list.length) {
      return '<div class="pp-empty" style="margin:2rem"><div class="pp-empty-ic">' + _ic('<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 17h10v4H7z"/>', 30) + '</div>'
        + '<div style="font-weight:700;margin-bottom:.3rem">Aucun modèle à imprimer.</div>'
        + '<div style="font-size:.83rem;color:var(--c-text-muted);margin-bottom:1rem">Créez d\'abord un modèle dans l\'onglet « Modèles ».</div>'
        + '<button class="btn btn-primary" onclick="PromoPrint.newModal()">Nouveau modèle</button></div>';
    }

    return ''
      + '<div style="padding:1.4rem">'
      + '<div class="pp-print-grid">'

      //  ── Colonne 1 : le travail d'impression ──
      + '<div class="pp-card">'
      +   '<div class="pp-card-h">Impression directe — imprimante d\'étiquettes</div>'
      +   '<div class="pp-card-b">'
      +     '<div class="pp-fld"><label>Modèle</label><select class="form-control" onchange="PromoPrint.pickPrint(this.value)">' + opts + '</select></div>'
      +     '<div class="pp-fld"><label>Quantité</label>'
      +       '<input class="form-control" id="pp-qty" type="number" min="1" max="5000" value="' + _printQty + '" oninput="PromoPrint.setQtyVal(this.value)">'
      +       '<div class="pp-quick">' + quick.map(n => '<button class="inv-act-btn" onclick="PromoPrint.setQty(' + n + ')">' + n + '</button>').join('') + '</div>'
      +     '</div>'
      +     '<div class="pp-calib">'
      +       '<div class="pp-calib-h">Calibration automatique</div>'
      +       '<div class="pp-calib-row"><span>Format du modèle</span><strong>' + (d ? _dim(d) : '—') + (d && d.shape === 'circle' ? ' (rond)' : '') + '</strong></div>'
      // ⚠ TANT QUE L'AGENT N'A PAS RÉPONDU, ON N'AFFIRME RIEN (2026-07-30).
      // On écrivait « non détectée », « 203 dpi » (le repli) et un « Rendu envoyé »
      // calculé dessus — trois affirmations fausses remplacées 100 ms plus tard.
      // Un tiret ne clignote pas et ne ment pas.
      +       '<div class="pp-calib-row"><span>Imprimante</span><strong>' + (_paInfo ? _e(_paInfo.printer || 'non détectée') : '—') + '</strong></div>'
      +       '<div class="pp-calib-row"><span>Résolution détectée</span><strong>' + (_paInfo ? dpi + ' dpi' : '—') + '</strong></div>'
      +       '<div class="pp-calib-row"><span>Rendu envoyé</span><strong>' + (_paInfo ? px : '—') + '</strong></div>'
      +       '<details style="margin-top:.6rem">'
      +         '<summary style="cursor:pointer;font-size:.78rem;color:var(--c-accent-text)">Ajustement fin (si l\'étiquette sort décalée)</summary>'
      +         '<div class="pp-cal3">'
      +           '<div class="pp-fld"><label>Échelle (%)</label><input class="form-control" type="number" step="0.5" min="80" max="120" value="' + cal.scale + '" onchange="PromoPrint.setCal(\'scale\',this.value)"></div>'
      +           '<div class="pp-fld"><label>Décalage X (mm)</label><input class="form-control" type="number" step="0.5" min="-10" max="10" value="' + cal.offX + '" onchange="PromoPrint.setCal(\'offX\',this.value)"></div>'
      +           '<div class="pp-fld"><label>Décalage Y (mm)</label><input class="form-control" type="number" step="0.5" min="-10" max="10" value="' + cal.offY + '" onchange="PromoPrint.setCal(\'offY\',this.value)"></div>'
      +         '</div>'
      +         '<div style="font-size:.74rem;color:var(--c-text-muted);line-height:1.5">Réglage mémorisé <strong>par imprimante et par format</strong>, dans votre profil (Turso).</div>'
      +       '</details>'
      +     '</div>'
      +     '<div class="pp-actions">'
      +       '<button class="btn btn-primary" onclick="PromoPrint.runPrint()">' + I.print + ' Lancer l\'impression</button>'
      +       '<button class="inv-act-btn" onclick="PromoPrint.testPrint()">Imprimer 1 test</button>'
      +       '<button class="inv-act-btn" onclick="PromoPrint.refreshAgent()">' + I.refresh + ' Relire l\'imprimante</button>'
      +     '</div>'
      +     '<div id="pp-agent-msg" class="pp-note" style="min-height:1.1rem">' + _agentMsgHtml() + '</div>'
      +   '</div>'
      + '</div>'

      //  ── Colonne 2 : aperçu + planche ──
      + '<div class="pp-card">'
      +   '<div class="pp-card-h">Aperçu — ce qui sera imprimé</div>'
      +   '<div class="pp-card-b" style="align-items:center">'
      +     (d ? '<div class="pp-thumb pp-thumb-lg"><canvas data-pp-thumb="' + d.id + '" style="width:' + Math.round(Math.min(260, 130 * d.w)) + 'px;height:' + Math.round(Math.min(260, 130 * d.w) * (d.h / d.w)) + 'px"></canvas></div>' : '')
      +     '<div style="font-size:.78rem;color:var(--c-text-muted);text-align:center;margin-top:.6rem">Rendu identique à l\'impression (même moteur).</div>'
      +     '<div style="border-top:1px solid var(--c-border);margin:1.1rem 0 .9rem;width:100%"></div>'
      +     '<div style="width:100%">'
      +       '<div style="font-weight:600;font-size:.85rem;margin-bottom:.45rem">Planche sur feuille Lettre (imprimante ordinaire)</div>'
      +       (avery.length
                  ? '<select class="form-control" id="pp-avery" style="margin-bottom:.6rem">' + avery.map(t => '<option value="' + t.id + '">' + _e(t.name) + '</option>').join('') + '</select>'
                    + '<button class="inv-act-btn" onclick="PromoPrint.sheet()">Générer la planche</button>'
                  : '<div class="pp-note">Aucun gabarit Avery ne correspond exactement à ' + (d ? _dim(d) : '') + '. L\'impression directe sur l\'imprimante d\'étiquettes reste la voie recommandée pour ce format.</div>')
      +     '</div>'
      +   '</div>'
      + '</div>'
      + '</div>'
      // Le journal des impressions n'est plus ici : il est central et vit dans
      // Sécurité → Journaux → Impressions (toutes les impressions du site y sont
      // recensées, pas seulement les objets promotionnels).
      + '<p style="margin:1.1rem 0 0;font-size:.8rem;color:var(--c-text-muted)">'
      +   'Chaque impression est journalisée dans <strong>Sécurité → Journaux → Impressions</strong> (rétention 30 jours).</p>'
      + '</div>';
  };
const _dot = (c) => '<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:' + c + ';margin-right:.45rem;vertical-align:1px"></span>';
const _agentMsgText = () => {
    if (!_paInfo) return 'Lecture de l\'imprimante du poste…';
    if (_paInfo.ok) return 'Prêt — impression sans fenêtre sur « ' + (_paInfo.printer || '') + ' ».';
    if (_paInfo.reason === 'no_printer') return 'Aucune imprimante d\'étiquettes choisie sur ce poste. Configuration → Imprimantes.';
    if (_paInfo.reason === 'printer_gone') return 'L\'imprimante « ' + (_paInfo.printer || '') + ' » n\'est plus présente. Configuration → Imprimantes.';
    return 'Le programme d\'impression SANDRIZA n\'est pas installé (ou ne répond pas) sur cet ordinateur. Configuration → Imprimantes.';
  };
const _agentMsgHtml = () => {
    // Rien tant que l'agent n'a pas répondu : la pastille grise « Lecture… » était
    // remplacée par la verte en une fraction de seconde. Le message d'attente est
    // posé par _lateNotice, donc seulement si l'attente devient perceptible.
    if (!_paInfo) { _lateNotice('pp-agent-msg', _dot('#94a3b8') + 'Lecture de l\'imprimante du poste…'); return ''; }
    if (_paInfo.ok) return _dot('#16a34a') + 'Prêt — impression sans fenêtre sur « <strong>' + _e(_paInfo.printer) + '</strong> ».';
    return _dot('#d97706') + _e(_agentMsgText());
  };
const refreshAgent = async () => {
    try {
      if (typeof PrintAgent === 'undefined' || !PrintAgent.preflight) { _paInfo = { ok: false, reason: 'no_agent', printer: '' }; }
      else {
        const pf = await PrintAgent.preflight('barcode');
        let dpi = 203;
        if (pf.ok) {
          try {
            const l = await PrintAgent.listPrinters();
            const p = (l || []).find(x => x && x.name === pf.printer);
            if (p && p.dpi > 0) dpi = p.dpi;
          } catch (e) {}
        }
        _paInfo = { ok: !!pf.ok, reason: pf.reason || '', printer: pf.printer || '', dpi };
      }
    } catch (e) { _paInfo = { ok: false, reason: 'no_agent', printer: '' }; }
    if (_view === 'list' && _tab === 'print') _rerender();
  };
const _selEl = () => _cur ? (_cur.elements || []).find(x => x.id === _sel) : null;
const _stageSize = () => {
    const d = _cur;
    const maxW = 560, maxH = 420;
    const fit = Math.min(maxW / d.w, maxH / d.h);
    const s = fit * _zoom;
    return { w: Math.round(d.w * s), h: Math.round(d.h * s) };
  };
const _paintStage = () => {
    const cv = document.getElementById('pp-cv');
    if (cv && _cur) _paintNode(cv, _cur, { guides: true });
  };
const _overlayHtml = () => {
    const els = (_cur.elements || []);
    return els.map((el, i) => {
      if (el.hidden) return '';
      const on = el.id === _sel;
      const h = (pos, cur) => '<div class="pp-h pp-h-' + pos + '" style="cursor:' + cur + '" onpointerdown="PromoPrint.resizeDown(event,\'' + el.id + '\',\'' + pos + '\')"></div>';
      return '<div class="pp-elbox' + (on ? ' on' : '') + (el.locked ? ' lock' : '') + '" data-id="' + el.id + '"'
        + ' style="left:' + el.xPct + '%;top:' + el.yPct + '%;width:' + el.wPct + '%;height:' + el.hPct + '%;transform:rotate(' + (el.rot || 0) + 'deg);z-index:' + (i + 1) + '"'
        + ' onpointerdown="PromoPrint.elDown(event,\'' + el.id + '\')">'
        + (on && !el.locked ? h('nw', 'nwse-resize') + h('ne', 'nesw-resize') + h('sw', 'nesw-resize') + h('se', 'nwse-resize')
            + '<div class="pp-h pp-h-rot" title="Pivoter" onpointerdown="PromoPrint.rotDown(event,\'' + el.id + '\')"></div>' : '')
        + '</div>';
    }).join('');
  };
const _layersHtml = () => {
    const els = (_cur.elements || []).slice().reverse();   // haut de la pile en premier
    if (!els.length) return '<div style="font-size:.78rem;color:var(--c-text-muted);padding:.5rem 0">Aucun élément. Ajoutez du texte, une image ou une forme.</div>';
    const ic = { text: I.text, image: I.image, shape: I.shape, line: I.line, barcode: I.barcode, qr: I.qr };
    const kl = { text: 'Texte', image: 'Image', shape: 'Forme', line: 'Ligne', barcode: 'Code-barres', qr: 'Code QR' };
    return els.map(el => ''
      + '<div class="pp-layer' + (el.id === _sel ? ' on' : '') + '" onclick="PromoPrint.select(\'' + el.id + '\')">'
      +   '<span class="pp-layer-ic">' + (ic[el.kind] || I.shape) + '</span>'
      +   '<span class="pp-layer-n">' + _e(el.kind === 'text' ? (_txt(el).slice(0, 22) || 'Texte')
            : el.kind === 'barcode' ? (el.text || 'Code-barres')
            : (el.name || kl[el.kind] || 'Élément')) + '</span>'
      +   '<button class="pp-layer-b" title="Monter" onclick="event.stopPropagation();PromoPrint.zmove(\'' + el.id + '\',1)">' + I.up + '</button>'
      +   '<button class="pp-layer-b" title="Descendre" onclick="event.stopPropagation();PromoPrint.zmove(\'' + el.id + '\',-1)">' + I.down + '</button>'
      +   '<button class="pp-layer-b" title="' + (el.hidden ? 'Afficher' : 'Masquer') + '" onclick="event.stopPropagation();PromoPrint.toggleEl(\'' + el.id + '\',\'hidden\')">' + (el.hidden ? I.eyeOff : I.eye) + '</button>'
      +   '<button class="pp-layer-b" title="' + (el.locked ? 'Déverrouiller' : 'Verrouiller') + '" onclick="event.stopPropagation();PromoPrint.toggleEl(\'' + el.id + '\',\'locked\')">' + (el.locked ? I.lock : I.unlock) + '</button>'
      +   '<button class="pp-layer-b" title="Supprimer" onclick="event.stopPropagation();PromoPrint.delEl(\'' + el.id + '\')">' + I.x + '</button>'
      + '</div>').join('');
  };
const _fld = (lbl, ctrl, hint) => '<div class="pp-fld"><label>' + lbl + '</label>' + ctrl
    + (hint ? '<div style="font-size:.72rem;color:var(--c-text-muted);margin-top:.2rem">' + hint + '</div>' : '') + '</div>';
const _colorRow = (val, fn) => '<div class="pp-colorrow"><input type="color" value="' + (val || '#000000') + '" oninput="' + fn + '(this.value)">'
    + SWATCHES.map(c => '<button class="pp-sw" style="background:' + c + '" onclick="' + fn + '(\'' + c + '\')" title="' + c + '"></button>').join('') + '</div>';
const _seg = (opts, cur, fn) => '<div class="pp-seg">' + opts.map(o => '<button class="' + (cur === o[0] ? 'on' : '') + '" onclick="' + fn + '(\'' + o[0] + '\')">' + o[1] + '</button>').join('') + '</div>';
const _rng = (min, max, step, val, fn) => '<input type="range" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"'
    + ' oninput="' + fn + '(+this.value)" onchange="PromoPrint.refreshInsp()" style="width:100%">';
const _numf = (val, step, fn, min, max) => '<input class="form-control pp-num" type="number" step="' + step + '" value="' + val + '"'
    + (min != null ? ' min="' + min + '"' : '') + (max != null ? ' max="' + max + '"' : '') + ' onchange="' + fn + '(this.value)">';
const _inspDesign = () => {
    const d = _cur, bg = d.bg || {}, b = d.border || {};
    return ''
      + '<div class="pp-insp-h">Support</div>'
      + _fld('Format', '<div class="pp-chip">' + _dim(d) + ' · ' + (d.shape === 'circle' ? 'rond' : 'rectangle') + '</div>'
          + '<button class="inv-act-btn" style="margin-top:.45rem" onclick="PromoPrint.resizeModal()">Changer les dimensions…</button>')
      + _fld('Fond', _seg([['solid', 'Couleur'], ['gradient', 'Dégradé'], ['image', 'Image']], bg.type || 'solid', 'PromoPrint.bgType'))
      + (bg.type === 'gradient'
          ? _fld('Départ', _colorRow(bg.from, 'PromoPrint.bg(\'from\')')) + _fld('Arrivée', _colorRow(bg.to, 'PromoPrint.bg(\'to\')'))
            + _fld('Angle (' + (bg.angle || 135) + '°)', _rng(0, 360, 5, bg.angle || 135, 'PromoPrint.bgNum(\'angle\')'))
          : bg.type === 'image'
            ? _fld('Image de fond', '<button class="inv-act-btn" onclick="PromoPrint.bgPickLogo()">Choisir dans la logothèque</button>'
                + '<label class="inv-act-btn" style="margin-left:.3rem;cursor:pointer">Téléverser<input type="file" accept="image/*" style="display:none" onchange="PromoPrint.bgUpload(this)"></label>'
                + (bg.src ? '<button class="inv-act-btn is-danger" style="margin-left:.3rem" onclick="PromoPrint.bg(\'src\')(\'\')">Retirer</button>' : ''))
              + _fld('Ajustement', _seg([['cover', 'Remplir'], ['contain', 'Contenir']], bg.fit || 'cover', 'PromoPrint.bgFit'))
            : _fld('Couleur du fond', _colorRow(bg.color, 'PromoPrint.bg(\'color\')')))
      + (d.shape !== 'circle' ? _fld('Coins arrondis (' + _in(d.corner || 0) + ' po)', _rng(0, 0.3, 0.01, d.corner || 0, 'PromoPrint.dNum(\'corner\')')) : '')
      + '<div class="pp-insp-h">Liseré imprimé</div>'
      + _fld('Épaisseur (' + _in(b.w || 0) + ' po)', _rng(0, 0.06, 0.002, b.w || 0, 'PromoPrint.borderNum(\'w\')'))
      + (b.w > 0 ? _fld('Couleur', _colorRow(b.color, 'PromoPrint.border(\'color\')'))
          + _fld('Retrait (' + _in(b.inset || 0) + ' po)', _rng(0, 0.2, 0.005, b.inset || 0, 'PromoPrint.borderNum(\'inset\')')) : '')
      + '<div class="pp-insp-h">Repères (aperçu seulement)</div>'
      + _fld('Marge de sécurité (' + _in(d.safe || 0) + ' po)', _rng(0, 0.25, 0.01, d.safe || 0, 'PromoPrint.dNum(\'safe\')'),
          'Zone rouge : gardez le texte à l\'intérieur, les découpes ne sont jamais parfaitement centrées.')
      + '<div class="pp-note" style="margin-top:.8rem">Cliquez un élément du plan de travail pour le modifier, ou ajoutez-en un depuis la colonne de gauche.</div>';
  };
const _inspEl = (el) => {
    const d = _cur;
    const geo = ''
      + '<div class="pp-insp-h">Position et taille</div>'
      + '<div class="pp-grid2">'
      +   _fld('X (po)', _numf(_r3(el.xPct / 100 * d.w), 0.01, 'PromoPrint.geo(\'x\')'))
      +   _fld('Y (po)', _numf(_r3(el.yPct / 100 * d.h), 0.01, 'PromoPrint.geo(\'y\')'))
      +   _fld('Largeur (po)', _numf(_r3(el.wPct / 100 * d.w), 0.01, 'PromoPrint.geo(\'w\')'))
      +   _fld('Hauteur (po)', _numf(_r3(el.hPct / 100 * d.h), 0.01, 'PromoPrint.geo(\'h\')'))
      + '</div>'
      + _fld('Rotation (' + Math.round(el.rot || 0) + '°)', _rng(-180, 180, 1, el.rot || 0, 'PromoPrint.prop(\'rot\')'))
      + _fld('Opacité (' + (el.opacity == null ? 100 : el.opacity) + ' %)', _rng(5, 100, 1, el.opacity == null ? 100 : el.opacity, 'PromoPrint.prop(\'opacity\')'))
      + '<div class="pp-insp-h">Aligner sur le support</div>'
      + '<div class="pp-alignrow">'
      +   '<button class="inv-act-btn" title="Gauche" onclick="PromoPrint.align(\'l\')">⇤</button>'
      +   '<button class="inv-act-btn" title="Centrer horizontalement" onclick="PromoPrint.align(\'cx\')">↔</button>'
      +   '<button class="inv-act-btn" title="Droite" onclick="PromoPrint.align(\'r\')">⇥</button>'
      +   '<button class="inv-act-btn" title="Haut" onclick="PromoPrint.align(\'t\')">⇧</button>'
      +   '<button class="inv-act-btn" title="Centrer verticalement" onclick="PromoPrint.align(\'cy\')">↕</button>'
      +   '<button class="inv-act-btn" title="Bas" onclick="PromoPrint.align(\'b\')">⇩</button>'
      + '</div>';

    let body = '';
    if (el.kind === 'text') {
      body = ''
        + _fld('Texte', '<textarea class="form-control" rows="2" oninput="PromoPrint.prop(\'text\')(this.value)">' + _e(el.text || '') + '</textarea>')
        + _fld('Police', '<select class="form-control" onchange="PromoPrint.prop(\'font\')(this.value)">' + FONTS.map(f => '<option' + (el.font === f ? ' selected' : '') + '>' + f + '</option>').join('') + '</select>')
        + _fld('Taille (' + (el.fontPct || 18) + ' % de la hauteur)', _rng(3, 70, 0.5, el.fontPct || 18, 'PromoPrint.prop(\'fontPct\')'))
        + '<div class="pp-btnrow">'
        +   '<button class="pp-tg' + ((el.weight || 600) >= 700 ? ' on' : '') + '" onclick="PromoPrint.propUI(\'weight\')(' + ((el.weight || 600) >= 700 ? 400 : 700) + ')"><b>G</b></button>'
        +   '<button class="pp-tg' + (el.italic ? ' on' : '') + '" onclick="PromoPrint.propUI(\'italic\')(' + (el.italic ? 'false' : 'true') + ')"><i>I</i></button>'
        +   '<button class="pp-tg' + (el.underline ? ' on' : '') + '" onclick="PromoPrint.propUI(\'underline\')(' + (el.underline ? 'false' : 'true') + ')"><u>S</u></button>'
        + '</div>'
        + _fld('Couleur', _colorRow(el.color, 'PromoPrint.prop(\'color\')'))
        + _fld('Alignement', _seg([['left', '⯇'], ['center', '≡'], ['right', '⯈']], el.align || 'left', 'PromoPrint.propUI(\'align\')'))
        + _fld('Vertical', _seg([['top', 'Haut'], ['middle', 'Milieu'], ['bottom', 'Bas']], el.valign || 'middle', 'PromoPrint.propUI(\'valign\')'))
        + _fld('Casse', _seg([['none', 'Aa'], ['upper', 'AA'], ['lower', 'aa'], ['title', 'Aa Aa']], el.caps || 'none', 'PromoPrint.propUI(\'caps\')'))
        + '<div class="pp-grid2">'
        +   _fld('Interlettre', _numf(el.ls || 0, 0.01, 'PromoPrint.propNum(\'ls\')', -0.1, 1))
        +   _fld('Interligne', _numf(el.lh || 1.15, 0.05, 'PromoPrint.propNum(\'lh\')', 0.7, 3))
        + '</div>'
        + _fld('Courbure (' + Math.round(el.curve || 0) + '°)', _rng(-180, 180, 5, el.curve || 0, 'PromoPrint.prop(\'curve\')'),
            'Indispensable pour un autocollant rond : le texte suit un arc. 0 = droit.')
        + _fld('Contour (' + (el.strokeW || 0) + ')', _rng(0, 12, 0.5, el.strokeW || 0, 'PromoPrint.prop(\'strokeW\')'))
        + (el.strokeW > 0 ? _fld('Couleur du contour', _colorRow(el.strokeColor, 'PromoPrint.prop(\'strokeColor\')')) : '')
        + _fld('Ombre (' + (el.shadow || 0) + ')', _rng(0, 40, 1, el.shadow || 0, 'PromoPrint.prop(\'shadow\')'));
    } else if (el.kind === 'image') {
      body = ''
        + _fld('Source', '<button class="inv-act-btn" onclick="PromoPrint.pickLogo()">Logothèque</button>'
            + '<label class="inv-act-btn" style="margin-left:.3rem;cursor:pointer">Téléverser<input type="file" accept="image/*" style="display:none" onchange="PromoPrint.upload(this)"></label>',
            'Le fichier part dans Cloudflare R2 ; le modèle ne garde que l\'URL.')
        + (el.src ? '<div class="pp-imgprev"><img src="' + _e(el.src) + '" alt=""></div>' : '<div class="pp-note">Aucune image choisie.</div>')
        + _fld('Ajustement', _seg([['contain', 'Contenir'], ['cover', 'Remplir']], el.fit || 'contain', 'PromoPrint.propUI(\'fit\')'))
        + _fld('Recadrage — zoom (' + (Math.round((el.zoom || 1) * 100)) + ' %)', _rng(1, 4, 0.05, el.zoom || 1, 'PromoPrint.prop(\'zoom\')'))
        + '<div class="pp-grid2">'
        +   _fld('Décalage X', _rng(-1, 1, 0.05, el.ox || 0, 'PromoPrint.prop(\'ox\')'))
        +   _fld('Décalage Y', _rng(-1, 1, 0.05, el.oy || 0, 'PromoPrint.prop(\'oy\')'))
        + '</div>'
        + '<div class="pp-btnrow">'
        +   '<button class="pp-tg' + (el.flipH ? ' on' : '') + '" onclick="PromoPrint.propUI(\'flipH\')(' + (el.flipH ? 'false' : 'true') + ')">⇄ Miroir</button>'
        +   '<button class="pp-tg' + (el.flipV ? ' on' : '') + '" onclick="PromoPrint.propUI(\'flipV\')(' + (el.flipV ? 'false' : 'true') + ')">⇅ Retourner</button>'
        +   '<button class="pp-tg" onclick="PromoPrint.rot90()">↻ 90°</button>'
        + '</div>'
        + _fld('Masque', _seg([['none', 'Aucun'], ['circle', 'Cercle']], el.mask || 'none', 'PromoPrint.propUI(\'mask\')'))
        + (el.mask !== 'circle' ? _fld('Coins arrondis (' + (el.corner || 0) + ' %)', _rng(0, 50, 1, el.corner || 0, 'PromoPrint.prop(\'corner\')')) : '')
        + '<div class="pp-insp-h">Retouche</div>'
        + _fld('Luminosité (' + (el.bright || 100) + ' %)', _rng(40, 180, 1, el.bright || 100, 'PromoPrint.prop(\'bright\')'))
        + _fld('Contraste (' + (el.contrast || 100) + ' %)', _rng(40, 200, 1, el.contrast || 100, 'PromoPrint.prop(\'contrast\')'))
        + _fld('Saturation (' + (el.sat || 100) + ' %)', _rng(0, 200, 1, el.sat || 100, 'PromoPrint.prop(\'sat\')'))
        + _fld('Noir et blanc (' + (el.gray || 0) + ' %)', _rng(0, 100, 1, el.gray || 0, 'PromoPrint.prop(\'gray\')'))
        + _fld('Flou (' + (el.blur || 0) + ')', _rng(0, 30, 1, el.blur || 0, 'PromoPrint.prop(\'blur\')'))
        + '<div class="pp-btnrow"><button class="inv-act-btn" onclick="PromoPrint.resetImg()">Réinitialiser la retouche</button></div>';
    } else if (el.kind === 'barcode') {
      const okEnc = (typeof Barcode !== 'undefined' && Barcode.isEncodable) ? Barcode.isEncodable(el.text || '') : true;
      body = ''
        + _fld('Contenu', '<input class="form-control" value="' + _e(el.text || '') + '" oninput="PromoPrint.prop(\'text\')(this.value)">',
            okEnc ? 'Code 128 — lettres, chiffres et ponctuation ASCII.' : '<span style="color:var(--c-error-text)">Caractère non encodable en Code 128.</span>')
        + _fld('Couleur', _colorRow(el.color, 'PromoPrint.prop(\'color\')'))
        + '<div class="pp-btnrow"><button class="pp-tg' + (el.showText ? ' on' : '') + '" onclick="PromoPrint.propUI(\'showText\')(' + (el.showText ? 'false' : 'true') + ')">Afficher le texte sous le code</button></div>'
        + '<div class="pp-note">Plus le code est large, plus il est lisible au lecteur. Prévoyez au moins 1,5 po de largeur.</div>';
    } else if (el.kind === 'qr') {
      const okQr = _qrLisible(el.text);
      body = ''
        + _fld('Adresse ou texte', '<input class="form-control" value="' + _e(el.text || '') + '" oninput="PromoPrint.prop(\'text\')(this.value)">',
            okQr ? 'Le téléphone ouvre cette adresse en visant le code.' : '<span style="color:var(--c-error-text)">Trop long pour un code QR (271 caractères au plus).</span>')
        + _fld('Couleur du code', _colorRow(el.color, 'PromoPrint.prop(\'color\')'))
        + '<div class="pp-btnrow"><button class="pp-tg' + (el.fondOn ? ' on' : '') + '" onclick="PromoPrint.propUI(\'fondOn\')(' + (el.fondOn ? 'false' : 'true') + ')">Fond derrière le code</button></div>'
        + (el.fondOn ? _fld('Couleur du fond', _colorRow(el.fond || '#ffffff', 'PromoPrint.prop(\'fond\')')) : '')
        + '<div class="pp-note">Code foncé sur fond pâle, au moins 0,8 po de côté : c\'est ce qui se lit du premier coup.</div>';
    } else {
      body = ''
        + (el.kind === 'line'
            ? _fld('Épaisseur (' + (el.thick || 6) + ')', _rng(1, 40, 1, el.thick || 6, 'PromoPrint.prop(\'thick\')'))
            : _fld('Forme', _seg([['rect', '▭'], ['ellipse', '●'], ['triangle', '▲'], ['star', '★']], el.shape || 'rect', 'PromoPrint.propUI(\'shape\')')))
        + _fld('Remplissage', _colorRow(el.fill, 'PromoPrint.prop(\'fill\')'))
        + (el.kind !== 'line' && (el.shape || 'rect') === 'rect' ? _fld('Coins arrondis (' + (el.corner || 0) + ' %)', _rng(0, 50, 1, el.corner || 0, 'PromoPrint.prop(\'corner\')')) : '')
        + (el.kind !== 'line' ? _fld('Contour (' + (el.strokeW || 0) + ')', _rng(0, 12, 0.5, el.strokeW || 0, 'PromoPrint.prop(\'strokeW\')'))
            + (el.strokeW > 0 ? _fld('Couleur du contour', _colorRow(el.strokeColor, 'PromoPrint.prop(\'strokeColor\')')) : '') : '');
    }

    const kindLbl = { text: 'Texte', image: 'Image', shape: 'Forme', line: 'Ligne', barcode: 'Code-barres' }[el.kind] || 'Élément';
    return ''
      + '<div class="pp-insp-top">'
      +   '<div class="pp-insp-title">' + kindLbl + '</div>'
      +   '<div>'
      +     '<button class="inv-act-btn icon-only" title="Dupliquer" onclick="PromoPrint.dupEl()">' + I.copy + '</button> '
      +     '<button class="inv-act-btn icon-only is-danger" title="Supprimer" onclick="PromoPrint.delEl()">' + I.trash + '</button>'
      +   '</div>'
      + '</div>'
      + body + geo;
  };
const _inspHtml = () => {
    const el = _selEl();
    return el ? _inspEl(el) : _inspDesign();
  };
const _renderEditor = () => {
    const s = _stageSize();
    const t = (label, fn, title) => '<button class="pp-tool" onclick="' + fn + '" title="' + title + '">' + label + '</button>';
    return ''
      + '<div class="pp-ed">'
      //  ── Barre supérieure ──
      + '<div class="pp-ed-bar">'
      +   '<button class="inv-act-btn" onclick="PromoPrint.back()">← Modèles</button>'
      +   '<input class="form-control pp-name" value="' + _e(_cur.name || '') + '" oninput="PromoPrint.setName(this.value)" placeholder="Nom du modèle">'
      +   '<span class="pp-chip">' + _dim(_cur) + ' · ' + (_cur.shape === 'circle' ? 'rond' : 'rectangle') + '</span>'
      +   '<button class="inv-act-btn" title="Enregistrer maintenant (Ctrl+S)" onclick="PromoPrint.saveNow()">' + I.save + ' Enregistrer</button>'
      +   '<span id="pp-save" class="pp-save">' + (_dirty ? 'Enregistrement…' : 'Enregistré') + '</span>'
      +   '<span style="flex:1"></span>'
      +   '<button class="inv-act-btn icon-only" title="Annuler (Ctrl+Z)" onclick="PromoPrint.undo()"' + (_undo.length ? '' : ' disabled') + '>' + I.undo + '</button>'
      +   '<button class="inv-act-btn icon-only" title="Rétablir (Ctrl+Y)" onclick="PromoPrint.redo()"' + (_redo.length ? '' : ' disabled') + '>' + I.redo + '</button>'
      +   '<div class="pp-zoom">'
      +     '<button class="inv-act-btn" onclick="PromoPrint.zoom(-1)">−</button>'
      +     '<span>' + Math.round(_zoom * 100) + ' %</span>'
      +     '<button class="inv-act-btn" onclick="PromoPrint.zoom(1)">＋</button>'
      +   '</div>'
      +   '<button class="btn btn-primary btn-sm" onclick="PromoPrint.goPrint(\'' + _cur.id + '\')">' + I.print + ' Imprimer</button>'
      + '</div>'

      + '<div class="pp-ed-body">'
      //  ── Rail gauche : insertion + calques ──
      +   '<div class="pp-ed-rail">'
      +     '<div class="pp-rail-h">Ajouter</div>'
      +     '<div class="pp-toolgrid">'
      +       t(I.text + '<span>Texte</span>', 'PromoPrint.add(\'text\')', 'Ajouter un texte')
      +       t(I.image + '<span>Image</span>', 'PromoPrint.addImage()', 'Ajouter une image (logothèque ou téléversement)')
      +       t(I.shape + '<span>Forme</span>', 'PromoPrint.add(\'shape\')', 'Ajouter une forme')
      +       t(I.line + '<span>Ligne</span>', 'PromoPrint.add(\'line\')', 'Ajouter une ligne')
      +       t(I.barcode + '<span>Code</span>', 'PromoPrint.add(\'barcode\')', 'Ajouter un code-barres Code 128')
      +       t(I.qr + '<span>QR</span>', 'PromoPrint.add(\'qr\')', 'Ajouter un code QR (une adresse du site, par exemple)')
      +     '</div>'
      +     '<div class="pp-rail-h">Mise en page</div>'
      +     '<div class="pp-railchk">'
      +       '<label><input type="checkbox"' + (_showSafe ? ' checked' : '') + ' onchange="PromoPrint.toggleView(\'safe\')"> Marge de sécurité</label>'
      +       '<label><input type="checkbox"' + (_showGrid ? ' checked' : '') + ' onchange="PromoPrint.toggleView(\'grid\')"> Grille</label>'
      +       '<label><input type="checkbox"' + (_snap ? ' checked' : '') + ' onchange="PromoPrint.toggleView(\'snap\')"> Aimantation</label>'
      +     '</div>'
      +     '<div class="pp-rail-h">Calques</div>'
      +     '<div id="pp-layers" class="pp-layers">' + _layersHtml() + '</div>'
      +   '</div>'

      //  ── Plan de travail ──
      +   '<div class="pp-ed-stage">'
      +     '<div class="pp-stage-inner">'
      +       '<div id="pp-stagebox" class="pp-stagebox" style="width:' + s.w + 'px;height:' + s.h + 'px" onpointerdown="PromoPrint.bgDown(event)">'
      +         '<canvas id="pp-cv" style="width:' + s.w + 'px;height:' + s.h + 'px"></canvas>'
      +         '<div id="pp-ov" class="pp-ov">' + _overlayHtml() + '</div>'
      +       '</div>'
      +     '</div>'
      +     '<div class="pp-stage-foot">Aperçu à l\'échelle réelle du support · ' + _dim(_cur)
      +       ' · glissez pour déplacer, poignées pour redimensionner, ⟳ pour pivoter</div>'
      +   '</div>'

      //  ── Inspecteur ──
      +   '<div class="pp-ed-insp" id="pp-insp">' + _inspHtml() + '</div>'
      + '</div>'
      + '</div>';
  };
const _html = () => ((typeof Staff !== 'undefined' && Staff.roBanner) ? Staff.roBanner('promotions:edit', 'Le studio d\'objets promo est en consultation seulement.') : '')
    + ((_view === 'editor' && _cur) ? _renderEditor() : _renderList());
const _rerender = () => {
    const root = document.getElementById('pp-root');
    if (root) { root.innerHTML = _html(); setTimeout(_afterPaint, 20); }
  };
const _syncStage = () => {
    _paintStage();
    const ov = document.getElementById('pp-ov');
    if (ov) ov.innerHTML = _overlayHtml();
    const ly = document.getElementById('pp-layers');
    if (ly) ly.innerHTML = _layersHtml();
  };
const _syncInsp = () => { const n = document.getElementById('pp-insp'); if (n) n.innerHTML = _inspHtml(); };
const _syncAll = () => { _syncStage(); _syncInsp(); };
const tab = (k) => { _tab = k; _checked = []; _rerender(); if (k === 'print') refreshAgent(); };
const search = (v) => {
    _q = v || '';
    // Re-render du seul tableau : re-render complet = perte du focus de la saisie.
    const host = document.querySelector('#pp-root .tabbed-body');
    if (host && _tab === 'models') { host.innerHTML = _tabModels(); setTimeout(_afterPaint, 20); const i = document.getElementById('pp-q'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
  };
const sort = (v) => { _sort = v; _rerender(); };
const check = (id, on) => { _checked = on ? _checked.concat([id]) : _checked.filter(x => x !== id); _rerender(); };
const checkAll = (on) => { _checked = on ? _sorted().map(d => d.id) : []; _rerender(); };
const checkNone = () => { _checked = []; _rerender(); };
const _r2Guard = async (d) => {
    const jobs = [];
    if (d.bg && typeof d.bg.src === 'string' && d.bg.src.startsWith('data:')) jobs.push(['bg', d.bg]);
    (d.elements || []).forEach(el => { if (typeof el.src === 'string' && el.src.startsWith('data:')) jobs.push(['el', el]); });
    if (!jobs.length) return false;
    if (typeof TursoDB === 'undefined' || !TursoDB.uploadObject) return false;
    for (const [, holder] of jobs) {
      try { holder.src = await TursoDB.uploadObject(holder.src, 'logos'); } catch (e) {}
    }
    return true;
  };
const _persistNow = () => {
    if (!_cur) return;
    _cur.updatedAt = Date.now();
    const l = _designs();
    const i = l.findIndex(x => x.id === _cur.id);
    if (i >= 0) l[i] = JSON.parse(JSON.stringify(_cur)); else l.unshift(JSON.parse(JSON.stringify(_cur)));
    _saveAll(l);
    _dirty = false;
    const s = document.getElementById('pp-save');
    if (s) s.textContent = 'Enregistré';
    // Si une image base64 a été trouvée, elle part dans R2 puis on réenregistre.
    _r2Guard(_cur).then(moved => { if (moved) { _saveAll(_designs().map(x => x.id === _cur.id ? JSON.parse(JSON.stringify(_cur)) : x)); _syncStage(); } });
  };
const _persist = () => {
    if (!_cur) return;
    _dirty = true;
    const s = document.getElementById('pp-save');
    if (s) s.textContent = 'Enregistrement…';
    if (_saveTimer) clearTimeout(_saveTimer);
    _saveTimer = setTimeout(_persistNow, 500);
  };
const saveNow = () => {
    if (typeof Staff !== 'undefined' && !Staff.can('promotions:edit')) return Toast.show('Action non permise (lecture seule).', 'error');
    if (!_cur) return;
    if (_saveTimer) { clearTimeout(_saveTimer); _saveTimer = null; }
    _persistNow();
    _toast('Modèle « ' + (_cur.name || 'Sans titre') + ' » enregistré.', 'success', 3500);
  };
const _snapshot = () => { if (!_cur) return; _undo.push(JSON.stringify(_cur)); if (_undo.length > 40) _undo.shift(); _redo = []; _lastSnap = Date.now(); };
let _lastSnap = 0;
const _snapSoft = () => { if (Date.now() - _lastSnap > 900) _snapshot(); };
const newModal = () => {
    const rows = _allFormats().map(f => ''
      + '<button class="pp-fmtrow" onclick="PromoPrint.newFrom(\'' + (f.custom ? 'c:' + f.id : f.key) + '\')">'
      +   '<span class="pp-fmt-ic">' + (f.shape === 'circle' ? '●' : (Math.abs(f.w - f.h) < 0.01 ? '■' : '▬')) + '</span>'
      +   '<span class="pp-fmtrow-t"><strong>' + _e(f.name) + '</strong><span>' + _e(TYPE_LBL[f.type] || '') + (f.custom ? ' · personnalisé' : '') + '</span></span>'
      +   '<span class="pp-chip">' + _dim(f) + '</span>'
      + '</button>').join('');
    if (typeof openModal !== 'function') { _toast('Interface indisponible.', 'error'); return; }
    openModal(''
      + '<div class="modal-header"><h3 style="margin:0">Nouveau modèle</h3><button class="modal-close" onclick="closeModal()">✕</button></div>'
      + '<div class="modal-body" style="max-height:64vh;overflow:auto">'
      +   '<p style="margin:0 0 1rem;font-size:.85rem;color:var(--c-text-muted)">Choisissez le format : il fixe la taille physique et la calibration de l\'imprimante.</p>'
      +   '<div class="pp-fmtlist">' + rows + '</div>'
      +   '<div style="border-top:1px solid var(--c-border);margin:1.1rem 0 .9rem"></div>'
      +   '<div style="font-weight:600;font-size:.85rem;margin-bottom:.6rem">Format personnalisé</div>'
      +   '<div style="display:flex;gap:.6rem;flex-wrap:wrap;align-items:flex-end">'
      +     '<div class="pp-fld" style="margin:0"><label>Forme</label><select class="form-control" id="pn-shape" onchange="PromoPrint.customShape(this.value)"><option value="circle">Rond</option><option value="rect">Rectangle</option><option value="square">Carré</option></select></div>'
      +     '<span id="pn-dims" style="display:flex;gap:.6rem;align-items:flex-end"></span>'
      +     '<button class="btn btn-primary btn-sm" onclick="PromoPrint.createCustom()">Créer</button>'
      +   '</div>'
      + '</div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="closeModal()">Annuler</button></div>', 'lg');
    setTimeout(() => customShape('circle'), 20);
  };
const customShape = (shape) => {
    const host = document.getElementById('pn-dims');
    if (!host) return;
    const f = (id, lbl, v) => '<div class="pp-fld" style="margin:0"><label>' + lbl + '</label><input class="form-control pp-num" type="number" step="0.1" min="0.4" id="' + id + '" value="' + v + '"></div>';
    host.innerHTML = shape === 'circle' ? f('pn-diam', 'Diamètre (po)', '2')
      : shape === 'square' ? f('pn-w', 'Côté (po)', '2')
      : f('pn-w', 'Largeur (po)', '2') + f('pn-h', 'Hauteur (po)', '1');
  };
const createCustom = () => {
    if (typeof Staff !== 'undefined' && !Staff.can('promotions:edit')) return Toast.show('Action non permise (lecture seule).', 'error');
    const shape = (document.getElementById('pn-shape') || {}).value || 'circle';
    let w, h, sh;
    if (shape === 'circle') { w = h = _num((document.getElementById('pn-diam') || {}).value, 0); sh = 'circle'; }
    else { w = _num((document.getElementById('pn-w') || {}).value, 0); h = shape === 'square' ? w : _num((document.getElementById('pn-h') || {}).value, 0); sh = 'rect'; }
    if (!(w > 0.2) || !(h > 0.2)) { _toast('Dimensions invalides (en pouces).', 'warning'); return; }
    try { if (typeof closeModal === 'function') closeModal(); } catch (e) {}
    _openNew({ name: sh === 'circle' ? 'Autocollant rond' : 'Étiquette', type: sh === 'circle' ? 'stick' : 'label', w: Math.round(w * 1000) / 1000, h: Math.round(h * 1000) / 1000, shape: sh, corner: sh === 'circle' ? 0 : 0.05 });
  };
const _openNew = (f) => {
    _cur = _newDesign(f);
    _sel = null; _undo = []; _redo = []; _zoom = 1; _view = 'editor';
    _persistNow();
    _rerender();
    _bindKeys();
  };
const newFrom = (key) => {
    try { if (typeof closeModal === 'function') closeModal(); } catch (e) {}
    let f = null;
    if (String(key).indexOf('c:') === 0) f = _custFmts().find(x => x.id === key.slice(2));
    else f = STD.find(x => x.key === key);
    if (!f) { _toast('Format introuvable.', 'error'); return; }
    _openNew(f);
  };
const open = (id) => {
    const d = _designs().find(x => x.id === id);
    if (!d) return;
    _cur = JSON.parse(JSON.stringify(d));
    _sel = null; _undo = []; _redo = []; _zoom = 1; _view = 'editor';
    _rerender();
    _bindKeys();
  };
const back = () => { _persistNow(); _unbindKeys(); _cur = null; _sel = null; _view = 'list'; _tab = 'models'; _rerender(); };
const _ask = (o, run) => {
    if (typeof askConfirm === 'function') askConfirm(Object.assign({}, o, { onConfirm: run }));
    else run();
  };
const remove = (id) => {
    const d = _designs().find(x => x.id === id);
    if (!d) return;
    _ask({
      title: 'Supprimer ce modèle ?',
      html: '<p style="margin:0;line-height:1.65;font-size:.9rem">« <strong>' + _e(d.name || 'Sans titre') + '</strong> » (' + _dim(d) + ') sera définitivement retiré. Les impressions déjà faites ne sont pas touchées.</p>',
      confirmLabel: 'Supprimer', danger: true,
    }, () => {
      const r = _promoSupprimerCoeur(id);
      _rerender();
      _toast(r.ok ? 'Modèle supprimé.' : 'Suppression refusée.', r.ok ? 'success' : 'error', 4000);
    });
  };
const duplicate = (id) => {
    const r = _promoDupliquerCoeur(id);
    if (r.ok) _rerender();
  };
const bulkRemove = () => {
    if (typeof Staff !== 'undefined' && !Staff.can('promotions:edit')) return Toast.show('Action non permise (lecture seule).', 'error');
    if (!_checked.length) return;
    const n = _checked.length;
    _ask({
      title: 'Supprimer ' + n + ' modèle' + (n > 1 ? 's' : '') + ' ?',
      message: 'Cette suppression est définitive.',
      confirmLabel: 'Supprimer ' + n + ' modèle' + (n > 1 ? 's' : ''), danger: true,
    }, () => {
      _saveAll(_designs().filter(d => _checked.indexOf(d.id) < 0));
      _checked = []; _rerender();
      _toast(n + ' modèle' + (n > 1 ? 's supprimés' : ' supprimé') + '.', 'success', 4000);
    });
  };
const bulkDuplicate = () => {
    const l = _designs();
    _checked.forEach(id => {
      const d = l.find(x => x.id === id);
      if (!d) return;
      const c = JSON.parse(JSON.stringify(d));
      c.id = _uid(); c.name = (d.name || 'Modèle') + ' (copie)'; c.updatedAt = Date.now();
      l.unshift(c);
    });
    _saveAll(l); _checked = []; _rerender();
  };
const setName = (v) => { if (_cur) { _cur.name = v; _persist(); } };
const fmtShape = (shape) => {
    const host = document.getElementById('pf-dims');
    if (!host) return;
    const f = (id, lbl, v) => '<input class="form-control pp-num" type="number" step="0.1" min="0.4" id="' + id + '" value="' + v + '" placeholder="' + lbl + '" title="' + lbl + '">';
    host.innerHTML = shape === 'circle' ? f('pf-diam', 'Diamètre (po)', '2')
      : shape === 'square' ? f('pf-w', 'Côté (po)', '2')
      : f('pf-w', 'Largeur (po)', '2') + f('pf-h', 'Hauteur (po)', '1');
  };
const formatModal = () => {
    if (typeof openModal !== 'function') { _toast('Interface indisponible.', 'error'); return; }
    openModal(''
      + '<div class="modal-header"><h3 style="margin:0">Ajouter un format</h3>'
      +   '<button class="modal-close" onclick="closeModal()" aria-label="Fermer">&times;</button></div>'
      + '<div class="modal-body">'
      +   '<div class="form-group"><label class="form-label" for="pf-name">Nom</label>'
      +     '<input class="form-control" id="pf-name" placeholder="ex. Étiquette bijou"></div>'
      +   '<div style="display:flex;gap:.7rem;flex-wrap:wrap;align-items:flex-end">'
      +     '<div class="form-group" style="margin:0"><label class="form-label" for="pf-shape">Forme</label>'
      +       '<select class="form-control" id="pf-shape" onchange="PromoPrint.fmtShape(this.value)">'
      +         '<option value="rect">Rectangle</option><option value="square">Carré</option><option value="circle">Rond</option>'
      +       '</select></div>'
      +     '<span id="pf-dims" style="display:flex;gap:.6rem;align-items:flex-end"></span>'
      +     '<div class="form-group" style="margin:0"><label class="form-label" for="pf-type">Type</label>'
      +       '<select class="form-control" id="pf-type">'
      +         '<option value="label">Étiquette</option><option value="stick">Autocollant</option><option value="card">Carte d\'affaires</option>'
      +       '</select></div>'
      +   '</div>'
      +   '<p style="font-size:.76rem;color:var(--c-text-muted);line-height:1.55;margin:.9rem 0 0">'
      +     'Dimensions en pouces. C\'est ce format qui calibrera l\'imprimante d\'étiquettes au moment d\'imprimer.</p>'
      + '</div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="closeModal()">Annuler</button>'
      +   '<button class="btn btn-primary" onclick="PromoPrint.addFormat()">Enregistrer le format</button></div>', 'md');
    setTimeout(() => fmtShape('rect'), 30);
  };
const addFormat = () => {
    const shape = (document.getElementById('pf-shape') || {}).value || 'rect';
    const r = _promoFormatEcrire({
      nom: ((document.getElementById('pf-name') || {}).value || ''),
      type: (document.getElementById('pf-type') || {}).value || 'label',
      forme: shape,
      w: (shape === 'circle' ? (document.getElementById('pf-diam') || {}).value : (document.getElementById('pf-w') || {}).value),
      h: (shape === 'square' ? (document.getElementById('pf-w') || {}).value : (document.getElementById('pf-h') || {}).value),
    });
    if (!r.ok) {
      if (r.motif === 'droit') return Toast.show('Action non permise (lecture seule).', 'error');
      _toast(r.motif === 'nom_requis' ? 'Donnez un nom au format.' : 'Dimensions invalides (en pouces).', 'warning');
      return;
    }
    try { if (typeof closeModal === 'function') closeModal(); } catch (e) {}
    _rerender();
    _toast('Format « ' + r.nom + ' » enregistré (' + r.dim + ').', 'success', 5000);
  };
const delFormat = (id) => {
    if (typeof Staff !== 'undefined' && !Staff.can('promotions:edit')) return Toast.show('Action non permise (lecture seule).', 'error');
    const f = _custFmts().find(x => x.id === id);
    if (!f) return;
    _ask({
      title: 'Retirer ce format ?',
      html: '<p style="margin:0;line-height:1.65;font-size:.9rem">« <strong>' + _e(f.name) + '</strong> » (' + _dim(f) + ') ne sera plus proposé à la création. '
        + 'Les modèles déjà créés à ce format ne changent pas.</p>',
      confirmLabel: 'Retirer', danger: true,
    }, () => { _promoFormatSupprimerCoeur(id); _rerender(); });
  };
const resizeModal = () => {
    if (!_cur) return;
    const d = _cur;
    openModal(''
      + '<div class="modal-header"><h3 style="margin:0">Dimensions du modèle</h3><button class="modal-close" onclick="closeModal()">✕</button></div>'
      + '<div class="modal-body">'
      +   '<div class="pp-note" style="margin-bottom:1rem">Les éléments sont positionnés en pourcentage : ils suivent le nouveau format sans se déformer.</div>'
      +   '<div style="display:flex;gap:.7rem;flex-wrap:wrap">'
      +     (d.shape === 'circle'
                ? '<div class="pp-fld"><label>Diamètre (po)</label><input class="form-control pp-num" id="pr-diam" type="number" step="0.05" min="0.4" value="' + d.w + '"></div>'
                : '<div class="pp-fld"><label>Largeur (po)</label><input class="form-control pp-num" id="pr-w" type="number" step="0.05" min="0.4" value="' + d.w + '"></div>'
                  + '<div class="pp-fld"><label>Hauteur (po)</label><input class="form-control pp-num" id="pr-h" type="number" step="0.05" min="0.4" value="' + d.h + '"></div>')
      +   '</div>'
      + '</div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="closeModal()">Annuler</button>'
      + '<button class="btn btn-primary" onclick="PromoPrint.applyResize()">Appliquer</button></div>', 'md');
  };
const applyResize = () => {
    if (!_cur) return;
    let w, h;
    if (_cur.shape === 'circle') { w = h = _num((document.getElementById('pr-diam') || {}).value, 0); }
    else { w = _num((document.getElementById('pr-w') || {}).value, 0); h = _num((document.getElementById('pr-h') || {}).value, 0); }
    if (!(w > 0.2) || !(h > 0.2)) { _toast('Dimensions invalides.', 'warning'); return; }
    _snapshot();
    _cur.w = Math.round(w * 1000) / 1000; _cur.h = Math.round(h * 1000) / 1000;
    try { if (typeof closeModal === 'function') closeModal(); } catch (e) {}
    _persist(); _rerender();
  };
const add = (kind) => {
    if (!_cur) return;
    _snapshot();
    const el = _defEl(kind);
    _cur.elements = _cur.elements || [];
    _cur.elements.push(el);
    _sel = el.id;
    _persist(); _syncAll();
  };
const addImage = () => {
    add('image');
    pickLogo();
  };
const select = (id) => { _sel = id; _syncAll(); };
const delEl = (id) => {
    if (!_cur) return;
    const target = id || _sel;
    if (!target) return;
    _snapshot();
    _cur.elements = (_cur.elements || []).filter(x => x.id !== target);
    if (_sel === target) _sel = null;
    _persist(); _syncAll();
  };
const dupEl = () => {
    const el = _selEl();
    if (!el) return;
    _snapshot();
    const c = JSON.parse(JSON.stringify(el));
    c.id = _uid();
    c.xPct = _clamp(el.xPct + 4, 0, 100 - el.wPct);
    c.yPct = _clamp(el.yPct + 4, 0, 100 - el.hPct);
    _cur.elements.push(c);
    _sel = c.id;
    _persist(); _syncAll();
  };
const toggleEl = (id, key) => {
    const el = (_cur.elements || []).find(x => x.id === id);
    if (!el) return;
    _snapshot();
    el[key] = !el[key];
    _persist(); _syncAll();
  };
const zmove = (id, dir) => {
    const els = _cur.elements || [];
    const i = els.findIndex(x => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= els.length) return;
    _snapshot();
    const t = els[i]; els[i] = els[j]; els[j] = t;
    _persist(); _syncAll();
  };
const prop = (k) => (v) => {
    const el = _selEl();
    if (!el) return;
    _snapSoft();
    el[k] = v;
    _persist();
    _syncStage();
  };
const propUI = (k) => (v) => { prop(k)(v); _syncInsp(); };
const propNum = (k) => (v) => prop(k)(_num(v, 0));
const refreshInsp = () => _syncInsp();
const geo = (which) => (v) => {
    const el = _selEl(); if (!el) return;
    const n = _num(v, 0);
    _snapshot();
    if (which === 'x') el.xPct = _clamp(n / _cur.w * 100, -50, 150);
    else if (which === 'y') el.yPct = _clamp(n / _cur.h * 100, -50, 150);
    else if (which === 'w') el.wPct = _clamp(n / _cur.w * 100, 1, 200);
    else if (which === 'h') el.hPct = _clamp(n / _cur.h * 100, 1, 200);
    _persist(); _syncAll();
  };
const align = (a) => {
    const el = _selEl(); if (!el) return;
    _snapshot();
    if (a === 'l') el.xPct = 0;
    else if (a === 'r') el.xPct = 100 - el.wPct;
    else if (a === 'cx') el.xPct = (100 - el.wPct) / 2;
    else if (a === 't') el.yPct = 0;
    else if (a === 'b') el.yPct = 100 - el.hPct;
    else if (a === 'cy') el.yPct = (100 - el.hPct) / 2;
    _persist(); _syncAll();
  };
const rot90 = () => { const el = _selEl(); if (!el) return; _snapshot(); el.rot = ((el.rot || 0) + 90) % 360; _persist(); _syncAll(); };
const resetImg = () => {
    const el = _selEl(); if (!el) return;
    _snapshot();
    Object.assign(el, { bright: 100, contrast: 100, sat: 100, gray: 0, blur: 0, zoom: 1, ox: 0, oy: 0, flipH: false, flipV: false });
    _persist(); _syncAll();
  };
const toggleView = (k) => {
    if (k === 'safe') _showSafe = !_showSafe;
    else if (k === 'grid') _showGrid = !_showGrid;
    else _snap = !_snap;
    _syncStage();
  };
const zoom = (dir) => { _zoom = _clamp(Math.round((_zoom + dir * 0.25) * 100) / 100, 0.5, 3); _rerender(); };
const dNum = (k) => (v) => { if (!_cur) return; _snapSoft(); _cur[k] = _num(v, 0); _persist(); _syncStage(); };
const bg = (k) => (v) => { if (!_cur) return; _snapSoft(); _cur.bg = _cur.bg || {}; _cur.bg[k] = v; _persist(); _syncStage(); if (k === 'src') _syncInsp(); };
const bgNum = (k) => (v) => { if (!_cur) return; _snapSoft(); _cur.bg = _cur.bg || {}; _cur.bg[k] = _num(v, 0); _persist(); _syncStage(); };
const bgType = (t) => { if (!_cur) return; _snapshot(); _cur.bg = _cur.bg || {}; _cur.bg.type = t; _persist(); _syncStage(); _syncInsp(); };
const bgFit = (f) => { if (!_cur) return; _cur.bg = _cur.bg || {}; _cur.bg.fit = f; _persist(); _syncStage(); _syncInsp(); };
const border = (k) => (v) => { if (!_cur) return; _snapSoft(); _cur.border = _cur.border || {}; _cur.border[k] = v; _persist(); _syncStage(); };
const borderNum = (k) => (v) => { if (!_cur) return; _snapSoft(); _cur.border = _cur.border || {}; _cur.border[k] = _num(v, 0); _persist(); _syncStage(); };
const undo = () => {
    if (!_undo.length || !_cur) return;
    _redo.push(JSON.stringify(_cur));
    _cur = JSON.parse(_undo.pop());
    _sel = null;
    _persist(); _rerender();
  };
const redo = () => {
    if (!_redo.length || !_cur) return;
    _undo.push(JSON.stringify(_cur));
    _cur = JSON.parse(_redo.pop());
    _sel = null;
    _persist(); _rerender();
  };
const pickLogo = () => {
    const el = _selEl();
    if (!el || el.kind !== 'image') return;
    if (typeof LogoLibrary === 'undefined' || !LogoLibrary.pick) { _toast('Logothèque indisponible (Configuration → Logothèque).', 'error', 8000); return; }
    LogoLibrary.pick((url, logo) => {
      _snapshot();
      el.src = url;
      // Conserver le rapport d'origine de l'image : une déformation est le
      // défaut le plus visible sur une étiquette.
      if (logo && logo.w > 0 && logo.h > 0) {
        const ar = logo.h / logo.w;
        el.hPct = _clamp(el.wPct * ar * (_cur.w / _cur.h), 3, 100 - el.yPct);
      }
      _persist(); _syncAll();
    });
  };
const _uploadTo = (input, apply) => {
    if (typeof LogoLibrary === 'undefined' || !LogoLibrary.importFromInput) {
      _toast('Logothèque indisponible (Configuration → Logothèque).', 'error', 9000);
      return;
    }
    LogoLibrary.importFromInput(input, { after: (url, it) => apply(url, it) });
  };
const upload = (input) => _uploadTo(input, (url, it) => {
    const el = _selEl(); if (!el) return;
    _snapshot();
    el.src = url;
    // Respecter le rapport de l'image : une étiquette au logo déformé se voit.
    if (it && it.w > 0 && it.h > 0) el.hPct = _clamp(el.wPct * (it.h / it.w) * (_cur.w / _cur.h), 3, 100 - el.yPct);
    _persist(); _syncAll();
  });
const bgUpload = (input) => _uploadTo(input, (url) => { bg('src')(url); _syncInsp(); });
const bgPickLogo = () => {
    if (typeof LogoLibrary === 'undefined' || !LogoLibrary.pick) { _toast('Logothèque indisponible.', 'error', 8000); return; }
    LogoLibrary.pick((url) => { bg('src')(url); _syncInsp(); });
  };
const _stage = () => document.getElementById('pp-stagebox');
const _rect = () => { const s = _stage(); return s ? s.getBoundingClientRect() : null; };
const bgDown = (e) => {
    if (!e.target) return;
    if (e.target.id === 'pp-stagebox' || e.target.id === 'pp-cv' || e.target.id === 'pp-ov') { _sel = null; _syncAll(); }
  };
const elDown = (e, id) => {
    const el = (_cur.elements || []).find(x => x.id === id);
    if (!el) return;
    e.preventDefault(); e.stopPropagation();
    if (_sel !== id) { _sel = id; _syncAll(); }
    if (el.locked) return;
    const box = _rect(); if (!box) return;
    _snapshot();
    const sx = e.clientX, sy = e.clientY, ox = el.xPct, oy = el.yPct;
    const node = document.querySelector('#pp-ov .pp-elbox[data-id="' + id + '"]');
    const move = (ev) => {
      let nx = ox + (ev.clientX - sx) / box.width * 100;
      let ny = oy + (ev.clientY - sy) / box.height * 100;
      if (_snap) {
        const cx = (100 - el.wPct) / 2, cy = (100 - el.hPct) / 2;
        if (Math.abs(nx - cx) < 1.6) nx = cx;
        if (Math.abs(ny - cy) < 1.6) ny = cy;
        if (Math.abs(nx) < 1.2) nx = 0;
        if (Math.abs(ny) < 1.2) ny = 0;
        if (Math.abs(nx + el.wPct - 100) < 1.2) nx = 100 - el.wPct;
        if (Math.abs(ny + el.hPct - 100) < 1.2) ny = 100 - el.hPct;
      }
      el.xPct = _clamp(nx, -40, 140);
      el.yPct = _clamp(ny, -40, 140);
      if (node) { node.style.left = el.xPct + '%'; node.style.top = el.yPct + '%'; }
      _paintStage();
    };
    const up = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      _persist(); _syncInsp();
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  };
const resizeDown = (e, id, pos) => {
    const el = (_cur.elements || []).find(x => x.id === id);
    if (!el || el.locked) return;
    e.preventDefault(); e.stopPropagation();
    const box = _rect(); if (!box) return;
    _snapshot();
    const sx = e.clientX, sy = e.clientY;
    const o = { x: el.xPct, y: el.yPct, w: el.wPct, h: el.hPct };
    const node = document.querySelector('#pp-ov .pp-elbox[data-id="' + id + '"]');
    const move = (ev) => {
      const dx = (ev.clientX - sx) / box.width * 100;
      const dy = (ev.clientY - sy) / box.height * 100;
      if (pos === 'se') { el.wPct = Math.max(2, o.w + dx); el.hPct = Math.max(2, o.h + dy); }
      else if (pos === 'ne') { el.wPct = Math.max(2, o.w + dx); el.hPct = Math.max(2, o.h - dy); el.yPct = o.y + (o.h - el.hPct); }
      else if (pos === 'sw') { el.wPct = Math.max(2, o.w - dx); el.xPct = o.x + (o.w - el.wPct); el.hPct = Math.max(2, o.h + dy); }
      else { el.wPct = Math.max(2, o.w - dx); el.xPct = o.x + (o.w - el.wPct); el.hPct = Math.max(2, o.h - dy); el.yPct = o.y + (o.h - el.hPct); }
      if (node) { node.style.left = el.xPct + '%'; node.style.top = el.yPct + '%'; node.style.width = el.wPct + '%'; node.style.height = el.hPct + '%'; }
      _paintStage();
    };
    const up = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      _persist(); _syncInsp();
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  };
const rotDown = (e, id) => {
    const el = (_cur.elements || []).find(x => x.id === id);
    if (!el || el.locked) return;
    e.preventDefault(); e.stopPropagation();
    const box = _rect(); if (!box) return;
    _snapshot();
    const cx = box.left + (el.xPct + el.wPct / 2) / 100 * box.width;
    const cy = box.top + (el.yPct + el.hPct / 2) / 100 * box.height;
    const node = document.querySelector('#pp-ov .pp-elbox[data-id="' + id + '"]');
    const move = (ev) => {
      let a = Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180 / Math.PI + 90;
      if (_snap && Math.abs(a % 15) < 4) a = Math.round(a / 15) * 15;
      el.rot = Math.round(a);
      if (node) node.style.transform = 'rotate(' + el.rot + 'deg)';
      _paintStage();
    };
    const up = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      _persist(); _syncInsp();
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  };
const _onKey = (e) => {
    // L'usager peut quitter la section par la barre latérale sans repasser par
    // « ← Modèles » : l'écouteur survivrait et capterait Suppr/Ctrl+Z ailleurs
    // dans l'admin. Si le plan de travail n'est plus dans le DOM, on se retire.
    if (!document.getElementById('pp-cv')) { _unbindKeys(); return; }
    if (_view !== 'editor' || !_cur) return;
    const t = e.target;
    const tag = t && t.tagName ? t.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || (t && t.isContentEditable)) return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); saveNow(); return; }
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
    if (mod && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) { e.preventDefault(); redo(); return; }
    if (mod && e.key.toLowerCase() === 'd') { e.preventDefault(); dupEl(); return; }
    if (mod && e.key.toLowerCase() === 'c') { const el = _selEl(); if (el) _clip = JSON.stringify(el); return; }
    if (mod && e.key.toLowerCase() === 'v') {
      if (!_clip) return;
      e.preventDefault(); _snapshot();
      const c = JSON.parse(_clip); c.id = _uid(); c.xPct = _clamp(c.xPct + 4, 0, 96); c.yPct = _clamp(c.yPct + 4, 0, 96);
      _cur.elements.push(c); _sel = c.id; _persist(); _syncAll();
      return;
    }
    if (e.key === 'Escape') { _sel = null; _syncAll(); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { if (_sel) { e.preventDefault(); delEl(); } return; }
    const el = _selEl();
    if (!el || el.locked) return;
    const step = e.shiftKey ? 5 : 0.5;
    let done = false;
    if (e.key === 'ArrowLeft')  { el.xPct -= step; done = true; }
    if (e.key === 'ArrowRight') { el.xPct += step; done = true; }
    if (e.key === 'ArrowUp')    { el.yPct -= step; done = true; }
    if (e.key === 'ArrowDown')  { el.yPct += step; done = true; }
    if (done) { e.preventDefault(); _persist(); _syncStage(); }
  };
let _keysOn = false;
const _bindKeys = () => { if (_keysOn) return; document.addEventListener('keydown', _onKey); _keysOn = true; };
const _unbindKeys = () => { if (!_keysOn) return; document.removeEventListener('keydown', _onKey); _keysOn = false; };
const goPrint = (id) => {
    if (_view === 'editor') { _persistNow(); _unbindKeys(); _cur = null; _sel = null; _view = 'list'; }
    _printId = id || _printId;
    _tab = 'print';
    _rerender();
    refreshAgent();
  };
const pickPrint = (id) => { _printId = id; _rerender(); };
const setQty = (n) => { _printQty = n; const i = document.getElementById('pp-qty'); if (i) i.value = n; };
const setQtyVal = (v) => { _printQty = _clamp(parseInt(v, 10) || 1, 1, 5000); };
const setCal = (k, v) => {
    const d = _designs().find(x => x.id === _printId);
    if (!d) return;
    _setCal(_paInfo && _paInfo.printer, d, { [k]: _num(v, k === 'scale' ? 100 : 0) });
    _rerender();
  };
let _cancel = false;
const cancelPrint = () => { _cancel = true; const t = document.getElementById('pp-prog-t'); if (t) t.textContent += ' — annulation…'; };
const _progress = (total) => {
    _closeProgress();
    const ov = document.createElement('div');
    ov.id = 'pp-prog';
    ov.style.cssText = 'position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center';
    ov.innerHTML = '<div style="background:var(--c-surface);border:1px solid var(--c-border);border-radius:14px;padding:1.5rem 1.75rem;width:min(430px,92vw);text-align:center;color:var(--c-text)">'
      + '<div style="font-weight:700;margin-bottom:.4rem">Impression en cours…</div>'
      + '<div id="pp-prog-t" style="font-size:.85rem;color:var(--c-text-muted);margin-bottom:.9rem">0 / ' + total + '</div>'
      + '<div style="height:10px;background:var(--c-bg);border:1px solid var(--c-border);border-radius:99px;overflow:hidden;margin-bottom:1.1rem"><div id="pp-prog-b" style="height:100%;width:0%;background:var(--c-accent);transition:width .2s"></div></div>'
      + '<button class="btn btn-outline" style="color:var(--c-error-text);border-color:var(--c-error)" onclick="PromoPrint.cancelPrint()">Annuler</button></div>';
    document.body.appendChild(ov);
  };
const _setProgress = (done, total) => {
    const t = document.getElementById('pp-prog-t'), b = document.getElementById('pp-prog-b');
    if (t) t.textContent = done + ' / ' + total;
    if (b) b.style.width = Math.round(done / total * 100) + '%';
  };
const _closeProgress = () => { const o = document.getElementById('pp-prog'); if (o) o.remove(); };
const _logJob = (d, qty, printer, dpi, ok, note, via) => {
    try {
      if (typeof PrintAgent !== 'undefined' && PrintAgent.logPrint) {
        PrintAgent.logPrint({ kind: 'promo', label: d.name || 'Objet promotionnel', qty, printer, dpi, size: _dim(d), ok, note, via: via || 'agent' });
      }
    } catch (e) {}
  };
const _printCanvas = async (d, dpi, cal) => {
    const W = Math.max(32, Math.round(d.w * dpi));
    const H = Math.max(32, Math.round(d.h * dpi));
    const inner = await _toCanvas(d, W * (cal.scale || 100) / 100, H * (cal.scale || 100) / 100);
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    const dx = (W - inner.width) / 2 + (cal.offX || 0) / 25.4 * dpi;
    const dy = (H - inner.height) / 2 + (cal.offY || 0) / 25.4 * dpi;
    ctx.drawImage(inner, Math.round(dx), Math.round(dy));
    return cv;
  };
const _runJob = async (d, qty) => {
    _cancel = false;
    _progress(qty);
    const CHUNK = 25;
    let done = 0, dernier = null;
    while (done < qty && !_cancel) {
      const n = Math.min(CHUNK, qty - done);
      const r = await _promoImprimerLotCoeur(d.id, n);
      if (!r || !r.ok) {
        _closeProgress();
        dernier = r || {};
        if (dernier.motif === 'agent_absent') _toast('Le programme d\'impression n\'est pas disponible sur ce poste.', 'error', 10000);
        else if (dernier.motif === 'imprimante') { _rerender(); _toast(dernier.detail || _agentMsgText(), 'warning', 14000); }
        else if (dernier.motif === 'image_illisible') {
          _toast('Impossible de générer l\'étiquette : une image du modèle n\'est pas lisible par le navigateur ('
            + (dernier.detail || '') + '). Réenregistrez l\'image depuis la logothèque, puis réessayez.', 'error', 15000);
        } else if (dernier.motif === 'droit') _toast('Action non permise (lecture seule).', 'error');
        else _toast('Échec de l\'impression sur « ' + (dernier.imprimante || '') + ' » après ' + done
          + ' étiquette(s) : ' + (dernier.detail || ''), 'error', 15000);
        _rerender();
        return;
      }
      done += n;
      _setProgress(done, qty);
    }
    _closeProgress();
    if (_cancel) _toast('Impression annulée après ' + done + ' / ' + qty + ' étiquette(s).', 'warning', 9000);
    else _toast(done + ' étiquette' + (done > 1 ? 's' : '') + ' envoyée' + (done > 1 ? 's' : '')
      + ' à « ' + ((_paInfo && _paInfo.printer) || '') + ' ».', 'success', 8000);
    _rerender();
  };
const runPrint = () => {
    const d = _designs().find(x => x.id === _printId);
    if (!d) { _toast('Choisissez un modèle.', 'warning'); return; }
    const qty = _clamp(parseInt((document.getElementById('pp-qty') || {}).value, 10) || _printQty, 1, 5000);
    _printQty = qty;
    // Au-delà de 200 étiquettes, on fait confirmer : c'est du ruban et du temps
    // d'imprimante, et une faute de frappe sur la quantité coûte cher.
    if (qty > 200) {
      _ask({
        title: 'Lancer l\'impression de ' + qty + ' étiquettes ?',
        html: '<p style="margin:0 0 .7rem;line-height:1.65;font-size:.9rem">Modèle « <strong>' + _e(d.name || '') + '</strong> », format ' + _dim(d)
          + ', sur « <strong>' + _e((_paInfo && _paInfo.printer) || 'imprimante d\'étiquettes') + '</strong> ».</p>'
          + '<p style="margin:0;font-size:.82rem;color:var(--c-text-muted);line-height:1.6">L\'envoi se fait par lots de 25 : vous pourrez suivre la progression et arrêter en cours de route.</p>',
        confirmLabel: 'Imprimer ' + qty + ' étiquettes',
      }, () => _runJob(d, qty));
      return;
    }
    _runJob(d, qty);
  };
const testPrint = () => {
    const d = _designs().find(x => x.id === _printId);
    if (!d) { _toast('Choisissez un modèle.', 'warning'); return; }
    _runJob(d, 1);
  };
const sheet = async () => {
    const d = _designs().find(x => x.id === _printId);
    if (!d) return;
    const tplId = (document.getElementById('pp-avery') || {}).value;
    const tpl = AVERY.find(t => t.id === tplId) || _averyFor(d)[0];
    if (!tpl) { _toast('Aucun gabarit compatible.', 'warning'); return; }
    let img;
    try { img = await _toDataUrl(d, tpl.w * 300, tpl.h * 300); }
    catch (e) { _toast('Génération impossible : ' + (e.message || e), 'error', 12000); return; }
    const PW = 8.5, PH = 11;
    const totalW = tpl.cols * tpl.w + (tpl.cols - 1) * (tpl.gx || 0);
    const totalH = tpl.rows * tpl.h + (tpl.rows - 1) * (tpl.gy || 0);
    const mL = Math.max(0, (PW - totalW) / 2), mT = Math.max(0, (PH - totalH) / 2);
    let cells = '';
    for (let r = 0; r < tpl.rows; r++) {
      for (let c = 0; c < tpl.cols; c++) {
        const x = mL + c * (tpl.w + (tpl.gx || 0)), y = mT + r * (tpl.h + (tpl.gy || 0));
        cells += '<img src="' + img + '" style="position:absolute;left:' + x + 'in;top:' + y + 'in;width:' + tpl.w + 'in;height:' + tpl.h + 'in">';
      }
    }
    _logJob(d, tpl.cols * tpl.rows, 'Imprimante par défaut du système', 0, true, 'Planche ' + tpl.id, 'navigateur');
    const old = document.getElementById('pp-sheet'); if (old) old.remove();
    const layer = document.createElement('div');
    layer.id = 'pp-sheet';
    layer.innerHTML = '<style>'
      + '@media print { @page { size: letter; margin: 0 } body > *:not(#pp-sheet){display:none!important} #pp-sheet{position:static!important} #pp-sheet-bar{display:none!important} .pp-sheetpage{margin:0!important;box-shadow:none!important} }'
      + '#pp-sheet{position:fixed;inset:0;background:#4b5563;z-index:100000;overflow:auto}'
      + '#pp-sheet-bar{position:sticky;top:0;display:flex;gap:.6rem;justify-content:center;padding:.75rem;background:#111827}'
      + '#pp-sheet-bar button{padding:.55rem 1.1rem;border-radius:8px;border:none;font-weight:600;cursor:pointer;font-family:inherit}'
      + '.pp-sheetpage{width:8.5in;height:11in;background:#fff;margin:1rem auto;position:relative;box-shadow:0 4px 24px rgba(0,0,0,.45)}'
      + '</style>'
      + '<div id="pp-sheet-bar">'
      +   '<button style="background:#976C3D;color:#fff" onclick="window.print()">Imprimer / Enregistrer en PDF</button>'
      +   '<button style="background:#fff;color:#111827" onclick="PromoPrint._fermerPlanche()">Fermer</button>'
      + '</div>'
      + '<div class="pp-sheetpage">' + cells + '</div>';
    document.body.appendChild(layer);
    /* ⚠ LA PLANCHE EST UNE COUCHE DE LA PAGE, ET DANS L'APPLICATION LA PAGE EST SOUS LE CADRE (signalé le
       2026-10-28 : « elle est en background », derrière le tableau de bord). On VOILE la vue ancrée tant que la
       planche est ouverte — le même voile que les boîtes du site (_dockVoileBoite, app.js) — et on le lève à la
       fermeture. Une seule fois par planche : une planche refaite par-dessus l'ancienne ne compte pas double. */
    if (!_plancheVoile) { _plancheVoile = true; try { if (typeof _dockVoileBoite === 'function') _dockVoileBoite(true); } catch (e) {} }
  };
let _plancheVoile = false;
const _fermerPlanche = () => {
    const l = document.getElementById('pp-sheet'); if (l) l.remove();
    if (_plancheVoile) { _plancheVoile = false; try { if (typeof _dockVoileBoite === 'function') _dockVoileBoite(false); } catch (e) {} }
  };
const _promoFondreModele = (avant, m) => Object.assign({}, avant, {
    name: typeof m.name === 'string' && m.name.trim() ? m.name.trim().slice(0, 120) : avant.name,
    shape: m.shape === 'circle' ? 'circle' : (m.shape === 'rect' ? 'rect' : avant.shape),
    corner: Number.isFinite(+m.corner) ? +m.corner : avant.corner,
    bg: (m.bg && typeof m.bg === 'object') ? Object.assign({}, avant.bg, m.bg) : avant.bg,
    border: (m.border && typeof m.border === 'object') ? Object.assign({}, avant.border, m.border) : avant.border,
    safe: Number.isFinite(+m.safe) ? +m.safe : avant.safe,
    elements: m.elements,
  });
const _promoRefuser = (m) => {
    if (!m || typeof m !== 'object') return { ok: false, motif: 'parametre' };
    if (!Array.isArray(m.elements)) return { ok: false, motif: 'parametre' };
    const poids = JSON.stringify(m.elements).length;
    if (poids > 8 * 1024 * 1024) return { ok: false, motif: 'trop_long', detail: poids + ' octets' };
    return null;
  };
const _promoModeleEcrire = async (id, modele) => {
    const tous = _designs();
    const i = tous.findIndex(x => x.id === String(id || ''));
    if (i < 0) return { ok: false, motif: 'introuvable' };
    const refus = _promoRefuser(modele);
    if (refus) return refus;
    tous[i] = Object.assign(_promoFondreModele(tous[i], modele), { updatedAt: Date.now() });
    _saveAll(tous);
    return { ok: true, nom: tous[i].name, elements: tous[i].elements.length, modifie: tous[i].updatedAt };
  };
const _promoRedimensionnerCoeur = (id, largeur, hauteur) => {
    const tous = _designs();
    const i = tous.findIndex(x => x.id === String(id || ''));
    if (i < 0) return { ok: false, motif: 'introuvable' };
    const d = tous[i];
    const w = _num(largeur, 0);
    const h = d.shape === 'circle' ? w : _num(hauteur, 0);
    if (!(w > 0.2) || !(h > 0.2) || w > 40 || h > 40) return { ok: false, motif: 'dimensions' };
    tous[i] = Object.assign({}, d, { w: _r3(w), h: _r3(h), updatedAt: Date.now() });
    _saveAll(tous);
    return { ok: true, w: tous[i].w, h: tous[i].h, dim: _dim(tous[i]) };
  };
const _promoReglagesCoeur = () => ({ ok: true, polices: FONTS.slice(), teintes: SWATCHES.slice() });
const _promoElementModele = (genre) => {
    const g = String(genre || '');
    if (['text', 'image', 'shape', 'line', 'barcode', 'qr'].indexOf(g) < 0) return { ok: false, motif: 'genre_inconnu' };
    return { ok: true, element: _defEl(g) };
  };
let _lotCache = null;
const _promoImprimerLotCoeur = async (id, nombre) => {
    if (typeof Staff !== 'undefined' && Staff.can && !Staff.can('promotions:edit')) return { ok: false, motif: 'droit' };
    const d = _designs().find(x => x.id === id);
    if (!d) return { ok: false, motif: 'introuvable' };
    const n = Math.max(1, Math.min(25, parseInt(nombre, 10) || 1));
    if (typeof PrintAgent === 'undefined' || !PrintAgent.preflight) return { ok: false, motif: 'agent_absent' };
    const pf = await PrintAgent.preflight('barcode');
    if (!pf.ok) {
      _paInfo = { ok: false, reason: pf.reason || 'no_agent', printer: pf.printer || '', dpi: 203 };
      return { ok: false, motif: 'imprimante', detail: _agentMsgText() };
    }
    let dpi = 203;
    try {
      const l = await PrintAgent.listPrinters();
      const p = (l || []).find(x => x && x.name === pf.printer);
      if (p && p.dpi > 0) dpi = p.dpi;
    } catch (e) {}
    _paInfo = { ok: true, reason: '', printer: pf.printer, dpi };
    const cal = _cal(pf.printer, d);
    const cle = id + '|' + pf.printer + '|' + dpi + '|' + cal.scale + '|' + cal.offX + '|' + cal.offY;
    if (!_lotCache || _lotCache.cle !== cle) {
      try { _lotCache = { cle, dataUrl: (await _printCanvas(d, dpi, cal)).toDataURL('image/png') }; }
      catch (e) {
        _lotCache = null;
        _logJob(d, 0, pf.printer, dpi, false, 'Rasterisation refusée');
        // ⚠ LE MOTIF EST NOMMÉ, parce qu'il est réparable : une image du modèle
        // n'est pas relisible par le navigateur. Un « échec d'impression » sec
        // enverrait chercher du côté de l'imprimante, qui n'y est pour rien.
        return { ok: false, motif: 'image_illisible', detail: String((e && e.message) || e) };
      }
    }
    try {
      await PrintAgent.printPng(pf.printer, _lotCache.dataUrl, {
        widthIn: d.w, heightIn: d.h, copies: n, jobName: 'Promo — ' + (d.name || ''),
        log: { kind: 'promo', label: d.name || 'Objet promotionnel', qty: n, size: _dim(d), dpi },
      });
      return { ok: true, envoyees: n, imprimante: pf.printer, dpi };
    } catch (e) {
      // L'envoi raté est DÉJÀ journalisé par PrintAgent, avec son motif : on ne
      // double pas l'entrée.
      return { ok: false, motif: 'envoi', detail: String((e && e.message) || e), imprimante: pf.printer };
    }
  };
const _promoDupliquerCoeur = (id) => {
    if (typeof Staff !== 'undefined' && Staff.can && !Staff.can('promotions:edit')) return { ok: false, motif: 'droit' };
    const d = _designs().find(x => x.id === id);
    if (!d) return { ok: false, motif: 'introuvable' };
    const c = JSON.parse(JSON.stringify(d));
    c.id = _uid(); c.name = (d.name || 'Modèle') + ' (copie)'; c.createdAt = Date.now(); c.updatedAt = Date.now();
    const l = _designs(); l.unshift(c); _saveAll(l);
    return { ok: true, id: c.id, nom: c.name };
  };
const _promoSupprimerCoeur = (id) => {
    if (typeof Staff !== 'undefined' && Staff.can && !Staff.can('promotions:edit')) return { ok: false, motif: 'droit' };
    const d = _designs().find(x => x.id === id);
    if (!d) return { ok: false, motif: 'introuvable' };
    _saveAll(_designs().filter(x => x.id !== id));
    _checked = _checked.filter(x => x !== id);
    if (_lotCache && String(_lotCache.cle || '').indexOf(id + '|') === 0) _lotCache = null;
    return { ok: true, nom: d.name || 'Sans titre', dim: _dim(d) };
  };
const _promoFormatEcrire = (saisie) => {
    if (typeof Staff !== 'undefined' && Staff.can && !Staff.can('promotions:edit')) return { ok: false, motif: 'droit' };
    const s = saisie || {};
    const nom = String(s.nom || '').trim();
    if (!nom) return { ok: false, motif: 'nom_requis' };
    const forme = String(s.forme || 'rect');
    let w, h, sh;
    if (forme === 'circle') { w = h = _num(s.w, 0); sh = 'circle'; }
    else { w = _num(s.w, 0); h = (forme === 'square') ? w : _num(s.h, 0); sh = 'rect'; }
    if (!(w > 0.2) || !(h > 0.2)) return { ok: false, motif: 'dimensions' };
    const type = ['label', 'stick', 'card'].indexOf(String(s.type || '')) >= 0 ? String(s.type) : 'label';
    const arr = _custFmts();
    arr.unshift({ id: _uid(), name: nom, type, w: Math.round(w * 1000) / 1000, h: Math.round(h * 1000) / 1000,
      shape: sh, corner: sh === 'circle' ? 0 : 0.05, createdAt: Date.now() });
    _saveFmts(arr);
    return { ok: true, nom, dim: _dim({ shape: sh, w, h }) };
  };
const _promoFormatSupprimerCoeur = (id) => {
    if (typeof Staff !== 'undefined' && Staff.can && !Staff.can('promotions:edit')) return { ok: false, motif: 'droit' };
    const f = _custFmts().find(x => x.id === id);
    if (!f) return { ok: false, motif: 'introuvable' };
    _saveFmts(_custFmts().filter(x => x.id !== id));
    return { ok: true, nom: f.name, dim: _dim(f) };
  };
const _promoNouveauCoeur = (cle) => {
    if (typeof Staff !== 'undefined' && Staff.can && !Staff.can('promotions:edit')) return { ok: false, motif: 'droit' };
    const k = String(cle || '');
    const pret = PRETS.find(x => x.cle === k);
    if (pret) {                                 // un modèle prêt peut en faire plusieurs (recto ET verso)
      const faits = pret.fabrique();
      const l = _designs(); faits.slice().reverse().forEach(d => l.unshift(d)); _saveAll(l);
      return { ok: true, id: faits[0].id, ids: faits.map(d => d.id), nom: faits.map(d => d.name).join(' » et « '), dim: _dim(faits[0]) };
    }
    const f = (k.indexOf('c:') === 0) ? _custFmts().find(x => x.id === k.slice(2)) : STD.find(x => x.key === k);
    if (!f) return { ok: false, motif: 'format_introuvable' };
    const d = _newDesign(f);
    const l = _designs(); l.unshift(d); _saveAll(l);
    return { ok: true, id: d.id, nom: d.name, dim: _dim(d) };
  };
return { _promoModeleEcrire, _promoRedimensionnerCoeur, _promoReglagesCoeur, _promoElementModele, _promoDupliquerCoeur, _promoSupprimerCoeur, _promoFormatEcrire, _promoFormatSupprimerCoeur, _promoNouveauCoeur };
})();
return { PromoPrint, TursoDB };
};
