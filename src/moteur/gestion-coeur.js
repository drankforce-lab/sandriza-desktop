'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/gestion.js) depuis expenses.js, vehicules.js, rappels.js, pont.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Staff, Toast, window, fetch, navigator, Date, Math, Intl, console } = env;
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
const vehiculeCloture = (vehiculeId, annee, valeur) => call('vehicule_cloture', { vehiculeId, annee, valeur });
return Object.assign({}, env.turso, { setLocalOnly, setConfig, configListUpsert, configListRemove, lastListError, marketing, vehiculeCloture });
})();
const DB = env.db;
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const Expenses = (() => {
const LS = 'elg_expenses';
const NOW = () => new Date().toISOString();
const CY  = () => new Date().getFullYear();
const TPS_RATE = 0.05, TVQ_RATE = 0.09975;
const _MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
let _recuEnAttente = undefined;
let _dernierTexteFacture = '';
let _importedFx = null;
let _ouverte = null;
const _fxValide = () => (_importedFx && (Date.now() - (_importedFx.at || 0)) < 30 * 60 * 1000) ? _importedFx : null;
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
const PAY_METHODS = [
    { key:'card',     label:'Carte de crédit / débit' },
    { key:'cash',     label:'Comptant' },
    { key:'transfer', label:'Virement / prélèvement' },
    { key:'cheque',   label:'Chèque' },
    { key:'other',    label:'Autre' },
  ];
const PAY_MAP = Object.fromEntries(PAY_METHODS.map(p => [p.key, p]));
const _get = () => { try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch { return []; } };
const _uid = () => 'exp_' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
const getExpenses       = () => _get();
const getExpensesByYear = (y) => _get().filter(e => String(e.date || '').slice(0, 4) === String(y));
const _partSaisie = (e) => {
    const v = parseFloat(e && e.partAffaires);
    return (isFinite(v) && v >= 0 && v < 100) ? v / 100 : 1;
  };
const partDeductible = (e) => {
    if (!e) return 1;
    if (e.category !== 'vehicule') return _partCategorie(e) * _partSaisie(e);
    return _partCategorie(e);
  };
const _partCategorie = (e) => {
    const c = CAT_MAP[e.category];
    if (c && typeof c.part === 'number') return c.part;
    if (e.category === 'vehicule' && typeof Vehicules !== 'undefined' && Vehicules.partDepense) {
      try { return Vehicules.partDepense(e).facteur; } catch (x) { return 1; }
    }
    return 1;
  };
const montantDeductible = (e) => (parseFloat(e && e.amount) || 0) * partDeductible(e);
const taxesRecuperables = (e) => !(e && CAT_MAP[e.category] && CAT_MAP[e.category].taxes === false);
const tpsAdmissible = (e) => taxesRecuperables(e) ? (parseFloat(e && e.tps) || 0) * partDeductible(e) : 0;
const tvqAdmissible = (e) => taxesRecuperables(e) ? (parseFloat(e && e.tvq) || 0) * partDeductible(e) : 0;
const total    = (y) => getExpensesByYear(y).reduce((s, e) => s + montantDeductible(e), 0);
const totalTps = (y) => getExpensesByYear(y).reduce((s, e) => s + tpsAdmissible(e), 0);
const totalTvq = (y) => getExpensesByYear(y).reduce((s, e) => s + tvqAdmissible(e), 0);
const _fmt = n => (parseFloat(n) || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ').replace('.', ',') + ' $';
const _esc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const _fmtD = s => s ? new Date(s + 'T00:00:00').toLocaleDateString('fr-CA') : '—';
const _years = () => {
    const set = new Set(_get().map(e => String(e.date || '').slice(0, 4)).filter(Boolean));
    set.add(String(CY()));
    return [...set].filter(y => /^\d{4}$/.test(y)).sort((a, b) => b - a);
  };
const _compressImage = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = ev => {
      // Les PDF ne passent pas par le canvas : stockés tels quels (générlement petits).
      if (file.type === 'application/pdf') { resolve(ev.target.result); return; }
      const img = new Image();
      img.onload = () => {
        let w = img.width, h = img.height;
        const MAX = 1000;
        if (w > MAX || h > MAX) { const r = Math.min(MAX / w, MAX / h); w = Math.round(w * r); h = Math.round(h * r); }
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/webp', 0.72));
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
const _setLocal = (arr) => {
    try {
      if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) TursoDB.setLocalOnly(LS, arr);
      else localStorage.setItem(LS, JSON.stringify(arr));
    } catch { localStorage.setItem(LS, JSON.stringify(arr)); }
  };
const _saveEntree = async (data, id) => {
    const arr = _get();
    let entry;
    let attendu = null;
    if (id && id !== '__new__') {
      const i = arr.findIndex(e => e.id === id);
      if (i < 0) return false;
      // (lot S2) la version OUVERTE par l'écran (sinon celle du miroir) : modifiée ailleurs, le serveur refuse.
      attendu = (_ouverte && _ouverte.id === id) ? _ouverte.updatedAt : (arr[i].updatedAt || '');
      entry = { ...arr[i], ...data, updatedAt: NOW() };
      arr[i] = entry;
    } else {
      entry = { id: _uid(), reconciled: false, createdAt: NOW(), updatedAt: NOW(), ...data };
      arr.push(entry);
    }
    _setLocal(arr);
    const envoi = attendu === null ? entry : Object.assign({}, entry, { _attendu: attendu || '' });
    return await TursoDB.configListUpsert('expenses', envoi);
  };
const _del = async (id) => {
    // ⚠ LE REÇU RESTE (2026-10-11) : une pièce justificative se conserve six ans, même si la dépense est
    // retirée — le serveur refuse d'ailleurs de l'effacer (r2-upload.php).
    _setLocal(_get().filter(x => x.id !== id));
    // Le retrait NU : le message appartient à l'appelant (écran ou fenêtre),
    // sinon un refus du nuage s'annonce deux fois.
    return await TursoDB.configListRemove('expenses', id);
  };
const _highResDataUrl = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        let w = img.width, h = img.height; const MAX = 1700;
        if (w > MAX || h > MAX) { const r = Math.min(MAX / w, MAX / h); w = Math.round(w * r); h = Math.round(h * r); }
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = reject; img.src = ev.target.result;
    };
    reader.onerror = reject; reader.readAsDataURL(file);
  });
const _fxValet = (j, dateMax) => {
    const obs = (j && Array.isArray(j.observations)) ? j.observations : [];
    let choisi = null;
    obs.forEach((o) => {
      if (!o || !o.d || o.d > dateMax) return;
      const v = parseFloat((o.FXUSDCAD || {}).v);
      if (!(v > 0)) return;
      if (!choisi || o.d > choisi.date) choisi = { rate: v, date: o.d };
    });
    return choisi;
  };
const _jourMoins = (dateStr, n) => {
    const t = Date.parse(dateStr + 'T12:00:00');
    if (isNaN(t)) return dateStr;
    return new Date(t - n * 86400000).toISOString().slice(0, 10);
  };
const _usdToCad = async (dateStr) => {
    const daté = !!(dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr));
    if (daté) {
      // ① Banque du Canada — la source qui fait autorité pour une déclaration.
      try {
        const u = 'https://www.bankofcanada.ca/valet/observations/FXUSDCAD/json?start_date='
          + _jourMoins(dateStr, 10) + '&end_date=' + dateStr;
        const j = await (await fetch(u)).json();
        const o = _fxValet(j, dateStr);
        if (o) return { rate: o.rate, approx: false, date: o.date, source: 'Banque du Canada' };
      } catch (e) {}
      // ② Banque centrale européenne (Frankfurter). Deux hôtes : le maintenu
      // d'abord — l'ancien a des interruptions, et c'est très probablement lui
      // qui a laissé passer le taux courant le 2026-08-09.
      for (const u of ['https://api.frankfurter.dev/v1/' + dateStr + '?base=USD&symbols=CAD',
                       'https://api.frankfurter.app/' + dateStr + '?from=USD&to=CAD']) {
        try {
          const j = await (await fetch(u)).json();
          const rate = j && j.rates && j.rates.CAD;
          if (rate && rate > 0) return { rate, approx: false, date: j.date || dateStr, source: 'BCE' };
        } catch (e) {}
      }
    }
    // ③ Dernier recours : le taux du jour. ⚠ Il est marqué APPROXIMATIF et sa
    // source est nommée — ce n'est pas le taux de la facture, et personne ne doit
    // pouvoir le croire.
    try {
      const j = await (await fetch('https://open.er-api.com/v6/latest/USD')).json();
      const rate = j && j.rates && j.rates.CAD;
      if (rate && rate > 0) return { rate, approx: true, date: null, source: 'taux du jour' };
    } catch (e) {}
    return { rate: 1.38, approx: true, date: null, source: 'valeur de secours' };
  };
let _pdfLibPromise = null;
const _ensurePdfJs = () => {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (_pdfLibPromise) return _pdfLibPromise;
    _pdfLibPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      s.onload = () => {
        if (window.pdfjsLib) {
          try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; } catch {}
          resolve(window.pdfjsLib);
        } else reject(new Error('pdf.js indisponible'));
      };
      s.onerror = () => reject(new Error('chargement pdf.js échoué'));
      document.head.appendChild(s);
    });
    return _pdfLibPromise;
  };
const _pdfToImages = async (file) => {
    const lib = await _ensurePdfJs();
    const buf = await file.arrayBuffer();
    const pdf = await lib.getDocument({ data: buf }).promise;
    const MAX_PAGES = 5, MAX_PX = 1600;
    const n = Math.min(pdf.numPages, MAX_PAGES);
    const images = [];
    for (let i = 1; i <= n; i++) {
      const page = await pdf.getPage(i);
      const base = page.getViewport({ scale: 1 });
      const longSide = Math.max(base.width, base.height) || 1;
      const scale = Math.min(3, Math.max(1, MAX_PX / longSide)); // long côté ≈ 1600px, borné [1,3]
      const vp = page.getViewport({ scale });
      const c = document.createElement('canvas'); c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
      const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      images.push(c.toDataURL('image/jpeg', 0.82));
    }
    return { images, total: pdf.numPages };
  };
const _pdfExtractText = async (file) => {
    const lib = await _ensurePdfJs();
    const buf = await file.arrayBuffer();
    const pdf = await lib.getDocument({ data: buf }).promise;
    let text = '';
    const n = Math.min(pdf.numPages, 12);
    for (let i = 1; i <= n; i++) {
      const page = await pdf.getPage(i);
      const tc = await page.getTextContent();
      text += tc.items.map(it => (it.str || '')).join(' ') + '\n';
    }
    return { text: text.trim(), total: pdf.numPages };
  };
const _num = (x) => { const n = parseFloat(x); return isNaN(n) ? null : n; };
const _parseInvoiceJson = (raw) => {
    if (!raw) return null;
    let s = String(raw).trim().replace(/^```(?:json)?/i, '').replace(/```\s*$/,'').trim();
    const tries = [s];
    const first = s.indexOf('{'), last = s.lastIndexOf('}');
    if (first >= 0 && last > first) tries.push(s.slice(first, last + 1));
    for (const t of tries) { try { const o = JSON.parse(t); if (o && typeof o === 'object') return o; } catch {} }
    return null;
  };
const _groqExtract = async (prompt, mode, payload) => {
    const key = localStorage.getItem('elg_gemini_key') || '';
    if (!key) throw new Error('NO_KEY');
    /* ⚠⚠ CHAÎNES REFAITES SUR MESURE, PAS DE MÉMOIRE (2026-09-01, revues le
       2026-09-18). Les deux premiers modèles de la chaîne VISION (llama-4 scout
       et maverick) avaient été retirés par Groq : la lecture d'une facture PHOTO
       partait avec deux requêtes perdues avant d'atteindre celui qui répond. Et
       le troisième de la chaîne TEXTE (llama-3.1-8b-instant) était mort aussi.
       ⚠ Le multimodal est MESURÉ, jamais deviné : `cron-groq-modeles.php?…&probe=1`
       envoie une vraie image à chaque modèle servi, et le refus de Groq EST la
       réponse. Deviner d'après le nom est l'erreur que ce mécanisme existe pour
       ne plus commettre.

       ⚠⚠ 2026-09-18 — `qwen/qwen3.6-27b` A DISPARU de la liste servie (13
       modèles). Il était le seul prouvé multimodal : la chaîne VISION partait
       donc sur un mort, puis retombait sur `qwen3.8-27b`, qui n'avait JAMAIS été
       prouvé. La lecture d'une facture photo tenait sur un repli aveugle.
       ➡ CE QUE LA SONDE A DIT, ET QUI RENVERSE LE DIAGNOSTIC. Les douze autres
       modèles servis répondent « messages[0].content must be a string » : ils
       sont aveugles, c'est un fait sur eux. `qwen/qwen3.8-27b`, lui, répond
       « Image must have at least 32 pixels in each dimension ». Ce n'est PAS un
       refus de lire une image, c'est un refus de lire une image TROP PETITE : le
       modèle a décodé notre épreuve de 8×8 et l'a trouvée minuscule. Un modèle
       aveugle n'arrive jamais jusque-là. L'épreuve de la sonde est passée à
       64×64 le même jour, pour que la mesure redevienne concluante.
       ⚠ IL EST DONC SEUL EN CHAÎNE VISION, et sans second : il n'existe aucun
       autre candidat servi. Écrire un gpt-oss en repli serait pire que rien —
       une requête perdue, puis le même échec, avec l'air d'avoir un filet.
       ⚠ NE PAS remplacer un nom mort par un nom plausible sans repasser la
       sonde. C'est exactement ce qui a fait déclarer aveugles, en septembre, les
       deux seuls modèles qui voyaient. */
    const models = mode === 'text'
      ? ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b']
      : ['qwen/qwen3.8-27b'];
    const content = mode === 'text'
      ? (prompt + '\n\nTEXTE EXTRAIT DE LA FACTURE :\n"""\n' + (payload.text || '') + '\n"""')
      : [...(payload.images || []).map(u => ({ type: 'image_url', image_url: { url: u } })), { type: 'text', text: prompt }];
    let raw = '', usedModel = '', lastErr = null;
    for (const model of models) {
      try {
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'authorization': `Bearer ${key}` },
          body: JSON.stringify({ model, messages: [{ role: 'user', content }], max_tokens: 700, temperature: 0 })
        });
        if (!res.ok) { const er = await res.json().catch(() => ({})); lastErr = new Error(er.error?.message || `Erreur ${res.status}`); continue; }
        const j = await res.json();
        const c = j.choices?.[0]?.message?.content;
        raw = (typeof c === 'string' ? c : Array.isArray(c) ? c.map(x => x?.text || '').join(' ') : '').trim();
        if (raw) { usedModel = model; break; }
      } catch (err) { lastErr = err; }
    }
    if (!raw) throw lastErr || new Error('aucun modèle disponible');
    return { raw, usedModel };
  };
const _promptFacture = () => {
    const cats = CATS.map(c => `${c.key} = ${c.label}`).join(' ; ');
    return `Tu es un expert-comptable québécois. À partir du document fourni (texte OU images des pages d'UNE SEULE facture/reçu — analyse TOUT ensemble, les montants/total/taxes pouvant se trouver sur une page ultérieure), déduis les informations et réponds STRICTEMENT avec UN SEUL objet JSON valide (aucun texte ni balise autour), avec exactement ces clés :
{"date":"AAAA-MM-JJ","supplier":"nom exact du commerce/fournisseur, tel qu'écrit dans le document","description":"<nom du fournisseur> — <nature de l'achat>","total":nombre,"subtotal":nombre,"tps":nombre,"tvq":nombre,"currency":"USD ou CAD","usCompany":true si le commerce est une entreprise américaine sinon false,"category":"la clé la plus appropriée selon le commerce et la nature de l'achat parmi: ${cats}","preuve":"la ligne du document qui porte le total, RECOPIÉE MOT POUR MOT"}
Règles :
- INTERDICTION ABSOLUE D'INVENTER. Chaque valeur doit provenir du document fourni. Si tu ne parviens pas à lire le document, ou s'il ne contient pas de facture, réponds avec TOUTES les valeurs à null — c'est une réponse correcte et attendue.
- Les formulations entre chevrons ci-dessus sont des GABARITS à remplir, jamais des réponses. N'emploie aucun nom d'entreprise qui ne figure pas dans le document.
- "preuve" doit être un extrait EXACT du document (les mêmes caractères), pas une reformulation. Elle sert à vérifier que tu l'as vraiment lu.
- Montants : nombres décimaux avec point, sans symbole ni séparateur de milliers, dans la devise d'ORIGINE de la facture.
- Devise : détecte USD vs CAD d'après le document lui-même (symbole, mention « USD », adresse ou pays de l'émetteur). Un fournisseur de services en ligne établi aux États-Unis facture le plus souvent en USD.
- Taxes : si aucune TPS/TVQ n'apparaît (fréquent pour un fournisseur étranger), mets 0 (pas null).
- category : d'après la nature de l'achat lue dans le document (hébergement, nom de domaine, logiciel → site web/logiciels ; publicité en ligne → publicité).`;
  };
const _RX_DIACRITIQUES = new RegExp('[\\u0300-\\u036f]', 'g');
const _norm = (t) => String(t == null ? '' : t).toLowerCase()
    .normalize('NFD').replace(_RX_DIACRITIQUES, '').replace(/[^a-z0-9]/g, '');
const _MOIS_TXT = {
    january: 1, jan: 1, janvier: 1, february: 2, feb: 2, fevrier: 2, mars: 3, march: 3, mar: 3,
    april: 4, apr: 4, avril: 4, may: 5, mai: 5, june: 6, jun: 6, juin: 6, july: 7, jul: 7, juillet: 7,
    august: 8, aug: 8, aout: 8, september: 9, sep: 9, sept: 9, septembre: 9, october: 10, oct: 10,
    octobre: 10, november: 11, nov: 11, novembre: 11, december: 12, dec: 12, decembre: 12,
  };
const _iso = (a, m, j) => (a > 1990 && a < 2200 && m >= 1 && m <= 12 && j >= 1 && j <= 31)
    ? (a + '-' + String(m).padStart(2, '0') + '-' + String(j).padStart(2, '0')) : null;
const _dateDans = (s) => {
    if (!s) return null;
    let m = s.match(/\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/);
    if (m) return _iso(+m[1], +m[2], +m[3]);
    const sansAcc = s.normalize('NFD').replace(_RX_DIACRITIQUES, '');
    m = sansAcc.match(/\b([A-Za-z]{3,10})\.?\s+(\d{1,2})(?:er)?\s*,?\s+(20\d{2})\b/);
    if (m && _MOIS_TXT[m[1].toLowerCase()]) return _iso(+m[3], _MOIS_TXT[m[1].toLowerCase()], +m[2]);
    m = sansAcc.match(/\b(\d{1,2})(?:er)?\s+([A-Za-z]{3,10})\.?\s+(20\d{2})\b/);
    if (m && _MOIS_TXT[m[2].toLowerCase()]) return _iso(+m[3], _MOIS_TXT[m[2].toLowerCase()], +m[1]);
    return null;
  };
const _RX_SOMME = /(\d{1,3}(?:[  ,.]\d{3})*[.,]\d{2})(?!\d)/;
const _sommeDe = (s) => {
    if (!s) return null;
    const m = s.match(_RX_SOMME);
    if (!m) return null;
    let v = m[1];
    // Le dernier séparateur est le décimal ; tous les autres sont des milliers.
    const iv = Math.max(v.lastIndexOf(','), v.lastIndexOf('.'));
    const ent = v.slice(0, iv).replace(/[^0-9]/g, '');
    const dec = v.slice(iv + 1).replace(/[^0-9]/g, '');
    const n = parseFloat(ent + '.' + dec);
    return isFinite(n) ? n : null;
  };
const _RX_TAUX = /\d{1,2}(?:[.,]\d{1,3})?\s*%/;
const _sommeTaxe = (frag) => {
    const m = frag.match(_RX_TAUX);
    if (m) {
      const v = _sommeDe(frag.slice(m.index + m[0].length));
      if (v != null) return v;
    }
    return _sommeDe(frag);
  };
const _apresEtiquette = (texte, motifs, fenetre, choisir) => {
    const prendre = choisir || _sommeDe;
    for (const rx of motifs) {
      let m, dernier = -1;
      const g = new RegExp(rx.source, rx.flags.indexOf('g') >= 0 ? rx.flags : rx.flags + 'g');
      while ((m = g.exec(texte)) !== null) { dernier = m.index + m[0].length; if (g.lastIndex === m.index) g.lastIndex++; }
      if (dernier >= 0) {
        const v = prendre(texte.slice(dernier, dernier + (fenetre || 40)));
        if (v != null) return v;
      }
    }
    return null;
  };
const _texteApres = (texte, motifs, fenetre) => {
    for (const rx of motifs) {
      const m = texte.match(rx);
      if (m) return texte.slice(m.index + m[0].length, m.index + m[0].length + (fenetre || 40));
    }
    return '';
  };
const _WEBMAIL = ['gmail', 'hotmail', 'outlook', 'yahoo', 'icloud', 'live', 'msn', 'aol', 'proton', 'protonmail', 'gmx'];
const _FAI = ['videotron', 'sympatico', 'bell', 'telus', 'cogeco', 'oricom', 'globetrotter'];
const _GRATUITES = _WEBMAIL.concat(_FAI);
const _fournisseurDans = (texte) => {
    const vus = [];
    const rxMail = /[\w.+-]+@([\w-]{2,})\.[\w.]{2,}/g;
    let m;
    while ((m = rxMail.exec(texte)) !== null) vus.push(m[1].toLowerCase());
    const rxUrl = /https?:\/\/(?:www\.)?(?:[\w-]+\.)*?([\w-]{2,})\.(?:com|ca|net|org|io|dev|co|app|fr)\b/g;
    while ((m = rxUrl.exec(texte)) !== null) vus.push(m[1].toLowerCase());
    const bon = vus.find((d) => _GRATUITES.indexOf(d) < 0 && d.length >= 3);
    if (!bon) return '';
    return bon.charAt(0).toUpperCase() + bon.slice(1);
  };
const ANN_FLOU = 1;
const ANNUAIRE = {
    // ── Hébergement, infonuagique, logiciels et services en ligne (L.9270) ──
    render: ['web'], vercel: ['web'], netlify: ['web'], heroku: ['web'],
    digitalocean: ['web'], linode: ['web'], vultr: ['web'], hetzner: ['web'],
    cloudflare: ['web'], fastly: ['web'], akamai: ['web'],
    amazonaws: ['web'], awsstatic: ['web'], azure: ['web'], googlecloud: ['web'],
    ovh: ['web'], ovhcloud: ['web'], hostinger: ['web'], bluehost: ['web'],
    siteground: ['web'], dreamhost: ['web'], hostpapa: ['web'], hostgator: ['web'],
    namecheap: ['web'], godaddy: ['web'], gandi: ['web'], porkbun: ['web'],
    hover: ['web'], dynadot: ['web'], namesilo: ['web'],
    shopify: ['web'], squarespace: ['web'], wix: ['web'], webflow: ['web'],
    bigcommerce: ['web'], woocommerce: ['web'], automattic: ['web'], wordpress: ['web'],
    github: ['web'], gitlab: ['web'], bitbucket: ['web'], atlassian: ['web'],
    jetbrains: ['web'], sentry: ['web'], datadog: ['web'], newrelic: ['web'],
    notion: ['web'], slack: ['web'], zoom: ['web'], dropbox: ['web'], box: ['web'],
    asana: ['web'], trello: ['web'], monday: ['web'], airtable: ['web'],
    adobe: ['web'], canva: ['web'], figma: ['web'], sketch: ['web'],
    autodesk: ['web'], corel: ['web'], affinity: ['web'], serif: ['web'],
    microsoft: ['web'], office: ['web'], apple: ['web', ANN_FLOU],
    google: ['web', ANN_FLOU], workspace: ['web'],
    mailchimp: ['web'], sendgrid: ['web'], resend: ['web'], postmark: ['web'],
    brevo: ['web'], sendinblue: ['web'], klaviyo: ['web'], activecampaign: ['web'],
    twilio: ['web'], vonage: ['web'], plivo: ['web'],
    openai: ['web'], anthropic: ['web'], groq: ['web'], mistral: ['web'],
    huggingface: ['web'], replicate: ['web'], fal: ['web'], midjourney: ['web'],
    elevenlabs: ['web'], perplexity: ['web'],
    turso: ['web'], supabase: ['web'], firebase: ['web'], mongodb: ['web'],
    planetscale: ['web'], neon: ['web'], upstash: ['web'], redis: ['web'],
    zapier: ['web'], make: ['web'], ifttt: ['web'], calendly: ['web'],
    lastpass: ['web'], bitwarden: ['web'], '1password': ['web'], nordvpn: ['web'],
    grammarly: ['web'], deepl: ['web'], loom: ['web'], vimeo: ['web'],
    hootsuite: ['web'], buffer: ['web'], later: ['web'], sproutsocial: ['web'],
    semrush: ['web'], ahrefs: ['web'], moz: ['web'], hotjar: ['web'],
    intercom: ['web'], zendesk: ['web'], freshdesk: ['web'], crisp: ['web'],
    typeform: ['web'], surveymonkey: ['web'], docusign: ['web'], hellosign: ['web'],

    // ── Publicité et acquisition (L.8521) ──────────────────────────────────
    meta: ['pub'], facebook: ['pub'], instagram: ['pub'], whatsapp: ['pub'],
    googleads: ['pub'], adwords: ['pub'], doubleclick: ['pub'],
    tiktok: ['pub'], bytedance: ['pub'], pinterest: ['pub'], snapchat: ['pub'],
    linkedin: ['pub'], twitter: ['pub'], x: ['pub'], reddit: ['pub'],
    criteo: ['pub'], taboola: ['pub'], outbrain: ['pub'], bing: ['pub'],
    yelp: ['pub'], kijiji: ['pub'], influenceur: ['pub'],

    // ── Livraison, transport, messagerie (L.9275) ──────────────────────────
    canadapost: ['livraison'], postescanada: ['livraison'], purolator: ['livraison'],
    fedex: ['livraison'], ups: ['livraison'], dhl: ['livraison'], usps: ['livraison'],
    intelcom: ['livraison'], nationex: ['livraison'], dicom: ['livraison'],
    gls: ['livraison'], sameday: ['livraison'], loomis: ['livraison'],
    shipstation: ['livraison'], shippo: ['livraison'], easypost: ['livraison'],
    sendle: ['livraison'], stallionexpress: ['livraison'], netparcel: ['livraison'],
    chitchats: ['livraison'], eshipper: ['livraison'], flashbox: ['livraison'],

    // ── Emballage et fournitures d'expédition (L.8810) ─────────────────────
    uline: ['emballage'], packlane: ['emballage'], noissue: ['emballage'],
    packhelp: ['emballage'], sticker: ['emballage'], cascades: ['emballage'],
    emballages: ['emballage'], papierbrun: ['emballage'], vitrerie: ['emballage'],

    // ── Fournitures et frais de bureau (L.8811) ────────────────────────────
    staples: ['bureau'], bureauengros: ['bureau'], grandtoy: ['bureau'],
    hamster: ['bureau'], lyreco: ['bureau'], novexco: ['bureau'],
    brother: ['bureau'], dymo: ['bureau'], zebra: ['bureau'], phomemo: ['bureau'],
    epson: ['bureau'], canon: ['bureau'], xerox: ['bureau'],
    bestbuy: ['bureau', ANN_FLOU], newegg: ['bureau', ANN_FLOU],
    amazon: ['bureau', ANN_FLOU], walmart: ['bureau', ANN_FLOU],
    costco: ['bureau', ANN_FLOU], dollarama: ['bureau', ANN_FLOU],
    canadiantire: ['bureau', ANN_FLOU], rona: ['bureau', ANN_FLOU],
    homedepot: ['bureau', ANN_FLOU], ikea: ['bureau', ANN_FLOU],

    // ── Télécom, électricité, services (L.9220) ────────────────────────────
    bell: ['telecom'], videotron: ['telecom'], telus: ['telecom'], rogers: ['telecom'],
    fizz: ['telecom'], koodo: ['telecom'], fido: ['telecom'], virginplus: ['telecom'],
    ebox: ['telecom'], oricom: ['telecom'], teksavvy: ['telecom'], cogeco: ['telecom'],
    hydroquebec: ['telecom'], energir: ['telecom'], gazmetro: ['telecom'],

    // ── Frais bancaires, traitement de paiement, intérêts (L.8710) ─────────
    stripe: ['interets'], square: ['interets'], paypal: ['interets'],
    moneris: ['interets'], clover: ['interets'], sumup: ['interets'],
    wise: ['interets'], payoneer: ['interets'], nuvei: ['interets'],
    desjardins: ['interets', ANN_FLOU], banquenationale: ['interets'], bnc: ['interets'],
    rbc: ['interets'], bmo: ['interets'], scotiabank: ['interets'], td: ['interets'],
    cibc: ['interets'], tangerine: ['interets'], eqbank: ['interets'],

    // ── Assurances (L.8690) ────────────────────────────────────────────────
    intact: ['assurance'], belairdirect: ['assurance'], promutuel: ['assurance'],
    lacapitale: ['assurance'], beneva: ['assurance'], aviva: ['assurance'],
    cooperators: ['assurance'], wawanesa: ['assurance'], sonnet: ['assurance'],
    lemonade: ['assurance'], nextinsurance: ['assurance'],
    registrairedesentreprises: ['permis'], req: ['permis', ANN_FLOU],

    // ── Honoraires professionnels (L.8860) ─────────────────────────────────
    cpa: ['honoraires'], notaire: ['honoraires'], avocat: ['honoraires'],
    barreau: ['honoraires'], fiscaliste: ['honoraires'],

    // ── Frais de gestion et administration (L.8871) ────────────────────────
    quickbooks: ['gestion'], intuit: ['gestion'], xero: ['gestion'],
    waveapps: ['gestion'], sage: ['gestion'], freshbooks: ['gestion'],
    acomba: ['gestion'], nethris: ['gestion'], payworks: ['gestion'],
    wagepoint: ['gestion'], adp: ['gestion'], ceridian: ['gestion'],
    registraire: ['gestion'], quebec: ['gestion', ANN_FLOU],

    // ── Déplacements (L.9200) ──────────────────────────────────────────────
    aircanada: ['deplacement'], westjet: ['deplacement'], porterairlines: ['deplacement'],
    viarail: ['deplacement'], orleansexpress: ['deplacement'], flixbus: ['deplacement'],
    uber: ['deplacement', ANN_FLOU], lyft: ['deplacement'], taxi: ['deplacement'],
    expedia: ['deplacement'], booking: ['deplacement'], airbnb: ['deplacement'],
    marriott: ['deplacement'], hilton: ['deplacement'], hotels: ['deplacement'],
    stm: ['deplacement'], rtc: ['deplacement'], exo: ['deplacement'],

    // ── Véhicule à moteur (L.9281) ─────────────────────────────────────────
    petrocanada: ['vehicule'], esso: ['vehicule'], shell: ['vehicule'],
    ultramar: ['vehicule'], irving: ['vehicule'], sonic: ['vehicule'],
    couchetard: ['vehicule', ANN_FLOU], saaq: ['vehicule'], caa: ['vehicule'],
    napa: ['vehicule'], pneus: ['vehicule'], midas: ['vehicule'],

    // ── Repas et représentation (L.8523, 50 %) ─────────────────────────────
    starbucks: ['repas'], timhortons: ['repas'], mcdonalds: ['repas'],
    subway: ['repas'], ubereats: ['repas'], doordash: ['repas'],
    skipthedishes: ['repas'], restaurant: ['repas'], cafe: ['repas'],
    secondcup: ['repas'], vanhoutte: ['repas'], traiteur: ['repas'],

    // ── Achats de marchandise (L.8320) ─────────────────────────────────────
    alibaba: ['stock'], aliexpress: ['stock'], faire: ['stock'],
    fashiongo: ['stock'], tundra: ['stock'], handshake: ['stock'],
    printful: ['stock'], printify: ['stock'], gooten: ['stock'],
    fabriczone: ['stock'], textile: ['stock'], mercerie: ['stock'],

    // ── Entretien et réparations (L.8960) ──────────────────────────────────
    plomberie: ['entretien'], electricien: ['entretien'], serrurier: ['entretien'],
    conciergerie: ['entretien'], menage: ['entretien'],
  };
const LS_ANN = 'elg_expense_vendors';
const _annApprises = () => {
    try { const a = JSON.parse(localStorage.getItem(LS_ANN) || '[]'); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  };
const _annCle = (v) => _norm(v).slice(0, 40);
const _annIdentifiants = (texte, fournisseur) => {
    const ids = [];
    const t = String(texte || '');
    const rxMail = /[\w.+-]+@([\w-]{2,})\.[\w.]{2,}/g;
    let m;
    while ((m = rxMail.exec(t)) !== null) ids.push(m[1].toLowerCase());
    const rxUrl = /https?:\/\/(?:www\.)?(?:[\w-]+\.)*?([\w-]{2,})\.(?:com|ca|net|org|io|dev|co|app|fr|cloud|ai)\b/g;
    while ((m = rxUrl.exec(t)) !== null) ids.push(m[1].toLowerCase());
    // ⚠ ORDRE : d'abord les domaines qui ne peuvent être QUE le fournisseur,
    // puis le nom, et les fournisseurs d'accès en tout dernier — un client
    // abonné chez Vidéotron ne doit pas faire classer toutes ses factures en
    // « télécom ».
    const sûrs = ids.filter((d) => _GRATUITES.indexOf(d) < 0 && d.length >= 2);
    const fai = ids.filter((d) => _FAI.indexOf(d) >= 0);
    const propres = sûrs.slice();
    if (fournisseur) propres.push(_annCle(fournisseur));
    fai.forEach((d) => propres.push(d));
    return propres;
  };
const _annuaireCategorie = (texte, fournisseur) => {
    const ids = _annIdentifiants(texte, fournisseur);
    if (!ids.length) return null;
    const apprises = _annApprises();
    for (const id of ids) {
      const cle = _annCle(id);
      const a = apprises.find((x) => x && x.id === cle);
      if (a && CAT_MAP[a.cat]) return { cat: a.cat, flou: false, source: 'appris', id: cle };
    }
    for (const id of ids) {
      const cle = _annCle(id);
      const e = ANNUAIRE[cle];
      if (e && CAT_MAP[e[0]]) return { cat: e[0], flou: e[1] === ANN_FLOU, source: 'annuaire', id: cle };
    }
    return null;
  };
const _annuaireApprendre = async (texte, fournisseur, categorie) => {
    if (!CAT_MAP[categorie]) return;
    const ids = _annIdentifiants(texte, fournisseur);
    if (!ids.length) return;
    const cle = _annCle(ids[0]);
    if (!cle || cle.length < 2) return;
    const deja = _annuaireCategorie(texte, fournisseur);
    if (deja && deja.source === 'appris' && deja.cat === categorie) return;
    if (deja && deja.source === 'annuaire' && deja.cat === categorie && !deja.flou) return;
    const entree = { id: cle, cat: categorie, nom: String(fournisseur || '').slice(0, 60), ts: Date.now() };
    const arr = _annApprises().filter((x) => x && x.id !== cle);
    arr.push(entree);
    try {
      if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) TursoDB.setLocalOnly(LS_ANN, arr);
      else localStorage.setItem(LS_ANN, JSON.stringify(arr));
    } catch (e) {}
    try {
      if (typeof TursoDB !== 'undefined' && TursoDB.configListUpsert) {
        await TursoDB.configListUpsert('expense_vendors', entree);
      }
    } catch (e) {}
  };
const _annuaireDonnees = (saisie) => {
    const s = saisie || {};
    const q = String(s.q || '').trim().toLowerCase();
    const apprises = _annApprises();
    const parId = {};
    Object.keys(ANNUAIRE).forEach((id) => {
      parId[id] = { id, nom: '', cat: ANNUAIRE[id][0], flou: ANNUAIRE[id][1] === ANN_FLOU,
        origine: 'integre' };
    });
    apprises.forEach((a) => {
      if (!a || !a.id) return;
      const base = parId[a.id];
      parId[a.id] = { id: a.id, nom: a.nom || '', cat: a.cat, flou: false,
        origine: base ? 'corrige' : 'appris', catBase: base ? base.cat : '' };
    });
    let liste = Object.keys(parId).map((id) => {
      const e = parId[id];
      const c = _catOf(e.cat);
      return { id: e.id, nom: e.nom || '', categorie: e.cat, categorieLbl: c.label,
        ligne: c.line || '', flou: !!e.flou, origine: e.origine,
        categorieBaseLbl: e.catBase ? _catOf(e.catBase).label : '' };
    });
    if (q) liste = liste.filter((e) => (e.id + ' ' + e.nom + ' ' + e.categorieLbl).toLowerCase().indexOf(q) >= 0);
    liste.sort((a, b) => a.id.localeCompare(b.id, 'fr-CA'));
    const taille = Math.max(10, Math.min(200, parseInt(s.taille, 10) || 30));
    const pages = Math.max(1, Math.ceil(liste.length / taille));
    const page = Math.max(0, Math.min(pages - 1, parseInt(s.page, 10) || 0));
    return {
      ok: true,
      total: Object.keys(parId).length,
      integres: Object.keys(ANNUAIRE).length,
      appris: apprises.length,
      trouves: liste.length, page, pages, taille,
      lignes: liste.slice(page * taille, page * taille + taille),
      categories: CATS.map((c) => ({ cle: c.key, libelle: c.label, libelleEn: c.labelEn || '', ligne: c.line })),
      peutModifier: (typeof Staff === 'undefined' || !Staff.can) ? true : !!Staff.can('expenses:edit'),
    };
  };
const _annuaireEcrireCoeur = async (saisie) => {
    if (typeof Staff !== 'undefined' && Staff.can && !Staff.can('expenses:edit')) return { ok: false, motif: 'droit' };
    const s = saisie || {};
    const brut = String(s.id || '').trim();
    if (!brut) return { ok: false, motif: 'id_requis' };
    // Un domaine complet est accepté et réduit à son étiquette : « render.com »
    // et « support@render.com » désignent le même fournisseur.
    let id = brut.replace(/^https?:\/\//i, '').replace(/^www\./i, '');
    const arob = id.indexOf('@');
    if (arob >= 0) id = id.slice(arob + 1);
    id = _annCle(id.split('/')[0].split('.')[0]);
    if (id.length < 2) return { ok: false, motif: 'id_requis' };
    const cat = String(s.categorie || '');
    if (!CAT_MAP[cat]) return { ok: false, motif: 'categorie' };
    const entree = { id, cat, nom: String(s.nom || '').trim().slice(0, 60), ts: Date.now() };
    const arr = _annApprises().filter((x) => x && x.id !== id);
    arr.push(entree);
    try {
      if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) TursoDB.setLocalOnly(LS_ANN, arr);
      else localStorage.setItem(LS_ANN, JSON.stringify(arr));
    } catch (e) {}
    let ok = true;
    if (typeof TursoDB !== 'undefined' && TursoDB.configListUpsert) {
      ok = await TursoDB.configListUpsert('expense_vendors', entree);
    }
    // ⚠ UN ÉCHEC D'ÉCRITURE SE DIT : la correction ne suivrait pas sur l'autre
    // poste, et l'on continuerait de classer de travers sans comprendre.
    if (!ok) return { ok: false, motif: 'nuage', id, categorie: _catOf(cat).label };
    return { ok: true, id, categorie: _catOf(cat).label };
  };
const _annuaireRetirerCoeur = async (id) => {
    if (typeof Staff !== 'undefined' && Staff.can && !Staff.can('expenses:edit')) return { ok: false, motif: 'droit' };
    const cle = _annCle(String(id || ''));
    if (!cle) return { ok: false, motif: 'id_requis' };
    const arr = _annApprises().filter((x) => x && x.id !== cle);
    try {
      if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) TursoDB.setLocalOnly(LS_ANN, arr);
      else localStorage.setItem(LS_ANN, JSON.stringify(arr));
    } catch (e) {}
    let ok = true;
    if (typeof TursoDB !== 'undefined' && TursoDB.configListRemove) {
      ok = await TursoDB.configListRemove('expense_vendors', cle);
    }
    if (!ok) return { ok: false, motif: 'nuage' };
    const base = ANNUAIRE[cle];
    return { ok: true, id: cle, integre: !!base,
      categorie: base ? _catOf(base[0]).label : '' };
  };
const _INDICES_CAT = [
    ['web',        /server|serveur|hosting|h[ée]bergement|domain|domaine|\bssl\b|cloud|instance|\bsaas\b|licen[cs]e|abonnement|subscription|bandwidth|stockage|storage|compute|site\s?web|logiciel|software/gi],
    ['pub',        /publicit|advertis|\bads?\b|campagne|campaign|sponsor|impression[s]?\s+publicitaires/gi],
    ['telecom',    /t[ée]l[ée]phon|internet|mobile|cellulaire|forfait|[ée]lectricit|hydro/gi],
    ['livraison',  /shipping|livraison|transport|messagerie|colis|affranchiss|postage/gi],
    ['repas',      /restaurant|repas|traiteur|d[ée]jeuner|d[îi]ner|souper|catering/gi],
    ['bureau',     /papeterie|fourniture|office\s+suppl|imprimante|cartouche/gi],
    ['assurance',  /assurance|insurance|police\s+d[' ]assurance/gi],
    ['interets',   /frais\s+bancaire|int[ée]r[êe]ts?|bank\s+fee|service\s+charge|frais\s+de\s+service/gi],
    ['loyer',      /\bloyer\b|\brent\b|\bbail\b|lease/gi],
    ['emballage',  /emballage|packaging|bo[îi]te[s]?\s+d[' ]exp[ée]dition|ruban\s+adh/gi],
    ['honoraires', /honoraires|comptable|avocat|notaire|consultant|legal\s+fee/gi],
    ['entretien',  /entretien|r[ée]paration|maintenance|plomberie|[ée]lectricien/gi],
    // Révision des catégories (2026-10-02) : permis, cotisations, droits d'immatriculation de l'entreprise.
    ['permis',     /permis|licence|cotisation|registraire\s+des\s+entreprises|droits\s+annuels|membership\s+fee/gi],
  ];
const _categorieDepuisTexte = (texte) => {
    const t = String(texte || '');
    if (t.length < 40) return '';
    let meilleur = '', score = 0;
    _INDICES_CAT.forEach((paire) => {
      const m = t.match(paire[1]);
      const n = m ? m.length : 0;
      if (n > score) { score = n; meilleur = paire[0]; }
    });
    return score > 0 ? meilleur : '';
  };
const _factureDepuisTexte = (texte) => {
    const t = String(texte || '');
    if (t.replace(/\s/g, '').length < 40) return null;
    const trouve = [];
    /* ⚠ LES ÉTIQUETTES LES PLUS PRÉCISES D'ABORD. « Invoice Amount » et
       « Pre-tax Subtotal » doivent passer avant le mot « total » tout court : sur
       la facture Twilio, le dernier « Total » est un EN-TÊTE DE COLONNE, et le
       lire donnait le montant de la première ligne du tableau. */
    const total = _apresEtiquette(t, [
      /amount\s+due/i, /balance\s+due/i, /invoice\s+amount/i, /montant\s+de\s+la\s+facture/i,
      /montant\s+(?:d[uû]|total|à payer)/i,
      /total\s+(?:[àa]\s+payer|g[ée]n[ée]ral|ttc)/i, /(?:^|[^a-z])grand\s+total/i,
      /(?:^|[^a-z])total\s+amount/i, /(?:^|[^a-z])total(?!\s*(?:hors|ht|avant))/i,
    ]);
    const sousTotal = _apresEtiquette(t, [
      /pre-?tax\s+sub-?total/i, /sub-?total/i, /sous-?total/i,
      /total\s+(?:hors\s+taxes?|ht|avant\s+taxes?)/i,
    ]);
    /* ⚠ FENÊTRE PLUS LARGE (70) ET LECTURE APRÈS LE TAUX : une ligne de tableau
       porte l'étiquette, le montant taxable, le taux, PUIS la taxe. */
    const tps = _apresEtiquette(t, [
      /\bGST\s*\/\s*TPS\b/i, /\bTPS\s*\/\s*GST\b/i, /\bTPS\b/i, /\bGST\b/i,
      /\bHST\s*\/\s*TVH\b/i, /\bHST\b/i, /\bTVH\b/i,
    ], 70, _sommeTaxe);
    /* ⚠⚠ « PST » A ÉTÉ RETIRÉ, ET C'EST UN VRAI DÉFAUT MESURÉ (2026-08-09). Sur
       la facture Twilio, « PST » n'était pas une taxe : c'est le FUSEAU HORAIRE
       (Pacific Standard Time) inscrit sur le document. L'étiquette a mordu là,
       et le premier montant venu — le TOTAL de la facture, 9,23 $ — s'est
       retrouvé en TVQ. Une taxe de vente provinciale n'est de toute façon PAS la
       TVQ : elle se déclare ailleurs, et la confondre fausse le crédit d'intrant.
       Une PST se saisit à la main. */
    const tvq = _apresEtiquette(t, [
      /\bQST\s*\/\s*TVQ\b/i, /\bTVQ\s*\/\s*QST\b/i, /\bTVQ\b/i, /\bQST\b/i,
    ], 70, _sommeTaxe);
    /* ⚠⚠ UNE TAXE NE PEUT PAS ÊTRE PLUS GROSSE QUE LA FACTURE. C'est le garde-fou
       qui aurait attrapé les DEUX défauts de la journée : la taxe lue à 8,79 $
       (le montant taxable) et la TVQ lue à 9,23 $ (le total). Aucun repère de
       texte n'est infaillible ; cette borne-là, elle, tient toujours — une taxe
       est une fraction de la base, jamais la base ni le total.
       On REFUSE la valeur au lieu de la corriger : deviner un montant de taxe
       serait exactement ce qu'on reproche au modèle. */
    const plafond = (total != null) ? total : sousTotal;
    const taxeSaine = (v) => (v == null) ? null
      : ((plafond != null && v >= plafond - 0.005) ? null : v);
    const tpsOk = taxeSaine(tps);
    const tvqOk = taxeSaine(tvq);
    if (total != null) trouve.push('total');
    if (sousTotal != null) trouve.push('sous-total');
    if (tpsOk != null || tvqOk != null) trouve.push('taxes');

    let date = _dateDans(_texteApres(t, [
      /date\s+of\s+issue/i, /date\s+d[' ]?[ée]mission/i, /invoice\s+date/i,
      /date\s+de\s+(?:la\s+)?facture/i, /date\s+due/i, /issued?\s+on/i, /\bdate\b/i,
    ], 44));
    if (!date) date = _dateDans(t.slice(0, 400));
    if (date) trouve.push('date');

    const usd = /\bUSD\b|US\s?\$|\$\s?US\b/i.test(t);
    const cad = /\bCAD\b|\bCAN\s?\$|\$\s?CA\b/i.test(t);
    const auxEU = /United\s+States|USA\b|U\.S\.A\b/i.test(t);
    const devise = (usd && !cad) ? 'USD' : (cad ? 'CAD' : (auxEU ? 'USD' : ''));
    if (devise) trouve.push('devise');

    const fournisseur = _fournisseurDans(t);
    if (fournisseur) trouve.push('fournisseur');
    /* ⚠ L'ORDRE EST DÉLIBÉRÉ : ce que le personnel a corrigé passe avant
       l'annuaire intégré, qui passe avant la nature de l'achat. Le plus précis
       d'abord, le plus général en dernier. */
    const ann = _annuaireCategorie(t, fournisseur);
    const categorie = (ann && ann.cat) || _categorieDepuisTexte(t);
    if (categorie) trouve.push('categorie');

    return { date, total, sousTotal, tps: tpsOk, tvq: tvqOk, devise, fournisseur, categorie,
      catSource: ann ? ann.source : (categorie ? 'nature' : ''),
      catFlou: !!(ann && ann.flou), trouve };
  };
const _dansTexte = (t, v) => !!v && t.indexOf(_norm(v)) >= 0;
const _factureRecouper = (d, texte) => {
    const t = _norm(texte || '');
    // Sans texte (photo, PDF numérisé), il n'y a rien à recouper : on le DIT au
    // lieu de faire semblant d'avoir vérifié.
    if (t.length < 40) return { verifie: false, ecarts: [] };
    const ecarts = [];
    if (d.supplier) {
      const mots = String(d.supplier).split(/[^A-Za-zÀ-ÿ0-9]+/).filter((w) => w.length >= 4);
      const vu = _dansTexte(t, d.supplier) || mots.some((m) => _dansTexte(t, m));
      if (!vu) ecarts.push('le fournisseur « ' + d.supplier + ' » ne figure pas dans le document');
    }
    const montants = [d.total, d.subtotal].map(_num).filter((v) => v != null && v > 0);
    if (montants.length) {
      const vu = montants.some((v) => _dansTexte(t, v.toFixed(2)) || _dansTexte(t, String(v)));
      if (!vu) ecarts.push('le montant annoncé ne figure pas dans le document');
    }
    if (d.preuve && _norm(d.preuve).length >= 6 && !_dansTexte(t, d.preuve)) {
      ecarts.push('la citation donnée ne se trouve pas dans le document');
    }
    return { verifie: true, ecarts };
  };
const _viewReceipt = (id) => {
    const e = _get().find(x => x.id === id);
    if (!e || !e.receipt) return;
    const isPdf = /\.pdf($|\?)/i.test(e.receipt) || e.receipt.startsWith('data:application/pdf');
    const inner = isPdf
      ? `<iframe id="exp-rcpt-view" src="${String(e.receipt || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))}" style="width:100%;height:100%;border:none;display:block;background:#fff"></iframe>`
      : `<img id="exp-rcpt-view" src="${String(e.receipt || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))}" style="width:100%;height:100%;object-fit:contain;display:block;background:#fff">`;
    const cur = e.currency === 'USD' ? ` · <span style="color:#1d4ed8;font-weight:700">USD</span> <span style="font-weight:400;font-size:0.8rem;color:var(--c-text-muted)">(taux ${e.fxRate}${e.fxDate ? ' au ' + e.fxDate : ''}${e.fxApprox ? ' approx.' : ''})</span>` : '';
    if (typeof openModal === 'function') {
      openModal(`<div class="modal-header" style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem">
          <h3 style="margin:0;font-size:1rem">Reçu — ${_esc((CAT_MAP[e.category]||{}).label||'')} · ${_fmt(e.amount)}${cur}</h3>
          <div style="display:flex;gap:0.4rem;align-items:center">
            <button class="btn btn-ghost btn-sm" onclick="Expenses._receiptFullscreen()" title="Afficher en plein écran">⛶ Plein écran</button>
            <a class="btn btn-ghost btn-sm" href="${e.receipt}" target="_blank" rel="noopener" title="Ouvrir dans un nouvel onglet">↗</a>
            <button class="modal-close" onclick="closeModal()">✕</button>
          </div>
        </div>
        <div id="exp-rcpt-wrap" class="modal-body" style="padding:0;height:80vh;overflow:hidden;background:#fff">${inner}</div>`, 'xl');
    }
  };
const _payLbl = (k) => (PAY_MAP[k] || {}).label || '—';
const _catOf = (k) => CAT_MAP[k] || { key: k || 'autre', label: k || '—', line: '' };
const _depenseLigne = (e) => {
    const c = _catOf(e.category);
    return {
      id: e.id,
      date: e.date || '', dateFr: _fmtD(e.date),
      categorie: c.key, categorieLbl: c.label, ligne: c.line || '',
      description: e.description || '',
      fournisseur: e.supplier || '',
      paiement: _payLbl(e.payMethod),
      montant: _fmt(e.amount), montantN: parseFloat(e.amount) || 0,
      tps: _fmt(e.tps), tvq: _fmt(e.tvq),
      aTaxes: !!((parseFloat(e.tps) || 0) || (parseFloat(e.tvq) || 0)),
      recu: !!e.receipt,
      usd: e.currency === 'USD',
    };
  };
const _depensesDonnees = (saisie) => {
    const s = saisie || {};
    const an = parseInt(s.annee, 10) || CY();
    const mois = Math.max(0, Math.min(12, parseInt(s.mois, 10) || 0));
    const cat = String(s.categorie || '');
    const mm = String(mois).padStart(2, '0');
    /* (2026-11-19, sa demande : « il me manque un outil de recherche dans mes dépenses ») `q` : chaque mot doit se trouver dans
       la description, le fournisseur, la catégorie, les notes, le montant ou la date — sans tenir compte des accents ni de la
       casse. Il s'ajoute aux filtres d'année, de mois et de catégorie. */
    const plat = (t) => String(t || '').normalize('NFD').replace(_RX_DIACRITIQUES, '').toLowerCase();
    const mots = plat(s.q).trim().split(/\s+/).filter(Boolean);
    const trouve = (e) => {
      if (!mots.length) return true;
      const c = _catOf(e.category);
      const t = plat([e.description, e.supplier, c.label, c.labelEn, c.line, e.notes, e.amount, _fmt(e.amount), e.date, _fmtD(e.date)].join(' '));
      return mots.every((m) => t.indexOf(m) >= 0);
    };
    const dans = (e) => String(e.date || '').slice(0, 4) === String(an)
      && (!mois || String(e.date || '').slice(5, 7) === mm)
      && (!cat || e.category === cat) && trouve(e);
    const portee = _get().filter(dans).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const taille = Math.max(10, Math.min(200, parseInt(s.taille, 10) || 25));
    const pages = Math.max(1, Math.ceil(portee.length / taille));
    const page = Math.max(0, Math.min(pages - 1, parseInt(s.page, 10) || 0));
    const somme = (f) => portee.reduce((n, e) => n + (parseFloat(e[f]) || 0), 0);
    return {
      ok: true,
      annee: an, mois, categorie: cat, q: String(s.q || ''),
      periode: mois ? (_MONTHS[mois - 1] + ' ' + an) : String(an),
      annees: _years(),
      moisNoms: _MONTHS,
      categories: CATS.map((c) => ({ cle: c.key, libelle: c.label, libelleEn: c.labelEn || '', ligne: c.line })),
      paiements: PAY_METHODS.map((p) => ({ cle: p.key, libelle: p.label })),
      /* Le registre des déplacements (2026-10-02) : une dépense « véhicule » se
         rattache à un véhicule et à un type — c'est ce qui lui donne sa part
         d'affaires sur les formulaires fiscaux. */
      vehicules: (typeof Vehicules !== 'undefined') ? Vehicules.getVehicules().map((v) => ({ id: v.id, nom: v.nom || '', retire: !!v.retireLe })) : [],
      typesVehicule: (typeof Vehicules !== 'undefined') ? Vehicules.TYPES.map((t) => ({ cle: t.cle, nom: t.nom })) : [],
      peutAjouter: (typeof Staff === 'undefined' || !Staff.can) ? true : !!Staff.can('expenses:add'),
      peutModifier: (typeof Staff === 'undefined' || !Staff.can) ? true : !!Staff.can('expenses:edit'),
      peutSupprimer: (typeof Staff === 'undefined' || !Staff.can) ? true : !!Staff.can('expenses:delete'),
      // La lecture automatique d'une facture exige une clé : le dire d'avance
      // évite de faire glisser un document pour rien.
      lectureAuto: !!(function () { try { return localStorage.getItem('elg_gemini_key'); } catch (e) { return ''; } })(),
      total: _fmt(somme('amount')), totalTps: _fmt(somme('tps')), totalTvq: _fmt(somme('tvq')),
      nombre: portee.length,
      page, pages, taille,
      lignes: portee.slice(page * taille, page * taille + taille).map(_depenseLigne),
    };
  };
const _depenseLire = (id) => {
    const e = _get().find((x) => x.id === id);
    if (!e) return { ok: false, motif: 'introuvable' };
    _ouverte = { id: e.id, updatedAt: e.updatedAt || '' };
    _importedFx = null;   // (lot S2) un import d'une AUTRE saisie ne suit pas la dépense qu'on ouvre
    const c = _catOf(e.category);
    const ttc = (parseFloat(e.amount) || 0) + (parseFloat(e.tps) || 0) + (parseFloat(e.tvq) || 0);
    const recu = e.receipt || '';
    return {
      ok: true,
      id: e.id, date: e.date || '', dateFr: _fmtD(e.date),
      categorie: c.key, categorieLbl: c.label, ligne: c.line || '',
      paiement: e.payMethod || 'card', paiementLbl: _payLbl(e.payMethod),
      description: e.description || '', fournisseur: e.supplier || '',
      vehiculeId: e.vehiculeId || '', typeVehicule: e.typeVehicule || '', partAffaires: e.partAffaires == null ? '' : e.partAffaires,
      // La part déductible et ce qu'elle rend (repas 50 %, véhicule : registre).
      part: partDeductible(e), deductible: _fmt(montantDeductible(e)),
      montantN: parseFloat(e.amount) || 0, tpsN: parseFloat(e.tps) || 0, tvqN: parseFloat(e.tvq) || 0,
      montant: _fmt(e.amount), tps: _fmt(e.tps), tvq: _fmt(e.tvq), totalTTC: _fmt(ttc),
      aTaxes: !!((parseFloat(e.tps) || 0) || (parseFloat(e.tvq) || 0)),
      // ⚠ L'IMAGE NE VOYAGE QUE SI C'EST UNE ADRESSE, et le PDF ne voyage jamais :
      // il s'ouvre depuis la fenêtre principale. Un iframe vers un PDF distant
      // dans un document local est une promesse qu'on ne peut pas tenir.
      recu: /^https?:\/\//i.test(recu) ? recu : '',
      recuPdf: /\.pdf($|\?)/i.test(recu) || String(recu).indexOf('data:application/pdf') === 0,
      aRecu: !!recu,
      usd: e.currency === 'USD',
      fxTaux: e.fxRate || null, fxDate: e.fxDate || '', fxApprox: !!e.fxApprox,
      fxSource: e.fxSource || '',
      origine: (e.origAmount != null) ? _fmt(e.origAmount) + ' USD' : '',
    };
  };
const _depenseTaxesCoeur = (totalTTC) => {
    const t = parseFloat(totalTTC);
    if (!(t > 0)) return { ok: false, motif: 'total_absent' };
    const base = t / (1 + TPS_RATE + TVQ_RATE);
    return { ok: true, montant: +base.toFixed(2),
      tps: +(base * TPS_RATE).toFixed(2), tvq: +(base * TVQ_RATE).toFixed(2) };
  };
const _depenseRecuCoeur = async (nom, dataUrl) => {
    const d = String(dataUrl || '');
    if (!d) { _recuEnAttente = null; return { ok: true, retire: true }; }
    const pdf = d.indexOf('data:application/pdf') === 0;
    if (!pdf && d.indexOf('data:image/') !== 0) return { ok: false, motif: 'format' };
    if (pdf) { _recuEnAttente = d; return { ok: true, joint: true, pdf: true }; }
    try {
      const blob = await (await fetch(d)).blob();
      _recuEnAttente = await _compressImage(new File([blob], nom || 'recu', { type: blob.type }));
      return { ok: true, joint: true, pdf: false };
    } catch (e) { _recuEnAttente = d; return { ok: true, joint: true, pdf: false, brut: true }; }
  };
const _depenseEcrireCoeur = async (saisie) => {
    const s = saisie || {};
    const id = String(s.id || '') || '__new__';
    const neuf = (id === '__new__');
    if (typeof Staff !== 'undefined' && Staff.can) {
      if (neuf && !Staff.can('expenses:add')) return { ok: false, motif: 'droit' };
      if (!neuf && !Staff.can('expenses:edit')) return { ok: false, motif: 'droit' };
    }
    const montant = parseFloat(s.montant) || 0;
    if (!(montant > 0)) return { ok: false, motif: 'montant' };
    const data = {
      date: String(s.date || '').slice(0, 10) || new Date().toISOString().slice(0, 10),
      category: CAT_MAP[String(s.categorie || '')] ? String(s.categorie) : 'autre',
      payMethod: PAY_MAP[String(s.paiement || '')] ? String(s.paiement) : 'card',
      description: String(s.description || '').trim(),
      supplier: String(s.fournisseur || '').trim(),
      amount: +montant.toFixed(2),
      tps: +((parseFloat(s.tps) || 0).toFixed(2)),
      tvq: +((parseFloat(s.tvq) || 0).toFixed(2)),
      /* Le VÉHICULE et le TYPE d'une dépense de véhicule (2026-10-02) : c'est ce
         qui lui donne sa part d'affaires (vehicules.js). Hors catégorie
         « vehicule », vides — une dépense qui change de catégorie perd son lien. */
      vehiculeId: (String(s.categorie || '') === 'vehicule') ? String(s.vehiculeId || '') : '',
      // Part d'affaires d'une dépense à usage mixte, en % (vide = 100 %). Sans objet pour un véhicule (registre).
      partAffaires: (String(s.categorie || '') !== 'vehicule' && s.partAffaires !== '' && s.partAffaires != null
        && isFinite(parseFloat(s.partAffaires)) && parseFloat(s.partAffaires) >= 0 && parseFloat(s.partAffaires) < 100)
        ? Math.round(parseFloat(s.partAffaires) * 10) / 10 : null,
      typeVehicule: (String(s.categorie || '') === 'vehicule' && typeof Vehicules !== 'undefined'
        && Vehicules.TYPE_MAP[String(s.typeVehicule || '')]) ? String(s.typeVehicule) : '',
      ...(_fxValide() ? { currency: _importedFx.currency, fxRate: _importedFx.fxRate, fxDate: _importedFx.fxDate,
        fxApprox: _importedFx.fxApprox, fxSource: _importedFx.fxSource,
        origAmount: _importedFx.origAmount, origTotal: _importedFx.origTotal } : {}),
    };
    const ancien = neuf ? null : ((_get().find((x) => x.id === id) || {}).receipt || null);
    if (_recuEnAttente !== undefined) {
      if (typeof _recuEnAttente === 'string' && _recuEnAttente.indexOf('data:') === 0) {
        try { data.receipt = await TursoDB.uploadObject(_recuEnAttente, 'receipts'); }
        catch (e) {
          // ⚠ ON N'ENREGISTRE PAS SI LE REÇU N'A PAS PU ÊTRE RANGÉ : une dépense
          // sans sa pièce justificative n'est pas une dépense défendable.
          return { ok: false, motif: 'recu', detail: String((e && e.message) || e) };
        }
      } else {
        data.receipt = _recuEnAttente;
      }
      // L'ancien reçu remplacé RESTE dans le stockage : une pièce se conserve six ans (r2-upload.php refuse).
    }
    const ok = await _saveEntree(data, id);
    _recuEnAttente = undefined;
    _importedFx = null; _ouverte = null;
    if (!ok) return { ok: false, motif: 'nuage' };
    // ⚠ LE BROUILLON MEURT AVEC L'ENREGISTREMENT RÉUSSI, jamais avant : le garder
    // ferait reproposer de reprendre une dépense déjà saisie, donc de la saisir
    // deux fois.
    _depenseBrouillonJeter();
    /* ⚠ ET C'EST ICI QUE L'ANNUAIRE APPREND : le geste d'enregistrer vaut
       décision. Un brouillon ne décide de rien, et apprendre d'une saisie
       abandonnée classerait les factures suivantes d'après un choix que
       personne n'a validé. Sans réseau bloquant : si l'écriture échoue, la
       dépense est enregistrée quand même. */
    try {
      _annuaireApprendre(_dernierTexteFacture, data.supplier, data.category);
    } catch (e) {}
    return { ok: true, neuf, montant: _fmt(data.amount), categorie: _catOf(data.category).label };
  };
const CLE_BR_DEP = 'elg_exp_brouillon';
const BR_DEP_TTL = 12 * 60 * 60 * 1000;
const _brDepProfil = () => {
    try {
      const s = (typeof Staff !== 'undefined' && Staff.getSession) ? Staff.getSession() : null;
      return 'u:' + ((s && s.id) || 'default');
    } catch (e) { return 'u:default'; }
  };
const _brDepTout = () => {
    try { return JSON.parse(localStorage.getItem(CLE_BR_DEP) || '{}') || {}; } catch (e) { return {}; }
  };
const _brDepPoser = (tout) => {
    try { localStorage.setItem(CLE_BR_DEP, JSON.stringify(tout)); return true; } catch (e) { return false; }
  };
const _depenseBrouillonLire = () => {
    const tout = _brDepTout();
    const cle = _brDepProfil();
    const d = tout[cle] || null;
    if (!d) return { ok: true, brouillon: null };
    const age = Date.now() - (d.ts || 0);
    if (age > BR_DEP_TTL) { delete tout[cle]; _brDepPoser(tout); return { ok: true, brouillon: null }; }
    // Le reçu retrouve sa case : sans cela, reprendre un brouillon enregistrerait
    // une dépense SANS sa pièce justificative, ce que le cœur refuse ensuite.
    if (d.recu) _recuEnAttente = d.recu;
    return { ok: true, brouillon: d.champs || null, recu: !!d.recu,
      ilYaMin: Math.max(1, Math.round(age / 60000)) };
  };
const _depenseBrouillonEcrire = (champs) => {
    if (!champs || typeof champs !== 'object') return { ok: false, motif: 'echec' };
    const tout = _brDepTout();
    const avecRecu = (typeof _recuEnAttente === 'string' && _recuEnAttente.indexOf('data:') === 0);
    tout[_brDepProfil()] = { champs, ts: Date.now(), recu: avecRecu ? _recuEnAttente : null };
    if (_brDepPoser(tout)) return { ok: true, recu: avecRecu };
    // Plafond atteint : on retente SANS le reçu plutôt que de tout perdre — les
    // champs saisis valent mieux que rien, et l'on DIT que le reçu n'est pas gardé.
    tout[_brDepProfil()] = { champs, ts: Date.now(), recu: null };
    if (_brDepPoser(tout)) return { ok: true, recu: false, sansRecu: true };
    return { ok: false, motif: 'quota' };
  };
const _depenseBrouillonJeter = () => {
    const tout = _brDepTout();
    delete tout[_brDepProfil()];
    _brDepPoser(tout);
    _recuEnAttente = undefined;
    _importedFx = null; _ouverte = null;   // (lot S2)
    return { ok: true };
  };
const _depenseConvertirCoeur = async (saisie) => {
    const s = saisie || {};
    const m = _num(s.montant), t = _num(s.tps), v = _num(s.tvq);
    if (m == null && t == null && v == null) return { ok: false, motif: 'rien_a_convertir' };
    const fx = await _usdToCad(String(s.date || '').slice(0, 10));
    const c = (x) => (x == null ? null : +(x * fx.rate).toFixed(2));
    return { ok: true, taux: +fx.rate.toFixed(4), date: fx.date || '',
      approx: !!fx.approx, source: fx.source || '',
      montant: c(m), tps: c(t), tvq: c(v),
      origine: { montant: m, tps: t, tvq: v } };
  };
const _depenseSupprimerCoeur = async (id) => {
    if (typeof Staff !== 'undefined' && Staff.can && !Staff.can('expenses:delete')) return { ok: false, motif: 'droit' };
    const e = _get().find((x) => x.id === id);
    if (!e) return { ok: false, motif: 'introuvable' };
    const ok = await _del(id);
    if (!ok) return { ok: false, motif: 'nuage' };
    return { ok: true, montant: _fmt(e.amount), categorie: _catOf(e.category).label };
  };
const _depenseRecuOuvrir = (id) => {
    const e = _get().find((x) => x.id === id);
    if (!e || !e.receipt) return { ok: false, motif: 'aucun_recu' };
    try { _viewReceipt(id); return { ok: true }; }
    catch (er) { return { ok: false, motif: 'echec' }; }
  };
const _depenseFactureCoeur = async (nom, dataUrl) => {
    const d = String(dataUrl || '');
    if (!d) return { ok: false, motif: 'fichier_absent' };
    let file;
    try {
      const blob = await (await fetch(d)).blob();
      file = new File([blob], nom || 'facture', { type: blob.type });
    } catch (e) { return { ok: false, motif: 'fichier_illisible' }; }
    if (file.size > 8 * 1024 * 1024) return { ok: false, motif: 'trop_lourd' };
    const isPdf = /pdf/i.test(file.type) || /\.pdf$/i.test(file.name);

    // 1) Le fichier devient le reçu — même si la lecture échoue ensuite.
    if (isPdf) { _recuEnAttente = d; }
    else {
      try { _recuEnAttente = await _compressImage(file); }
      catch (e) { return { ok: false, motif: 'image_illisible' }; }
    }

    let cle = '';
    try { cle = localStorage.getItem('elg_gemini_key') || ''; } catch (e) { cle = ''; }
    if (!cle) return { ok: true, recu: true, lu: false, motifLecture: 'cle_absente' };

    let mode = 'vision', payload = {}, note = '', texteSource = '';
    if (isPdf) {
      let txt = '';
      try { const r = await _pdfExtractText(file); txt = r.text || ''; } catch (e) {}
      if (txt.replace(/\s/g, '').length >= 40) { mode = 'text'; payload = { text: txt }; texteSource = txt; note = 'texte du PDF'; }
      else {
        try { const r = await _pdfToImages(file); payload = { images: r.images };
          note = (r.total > r.images.length) ? (r.images.length + ' / ' + r.total + ' pages') : 'PDF numérisé'; }
        catch (e) { return { ok: true, recu: true, lu: false, motifLecture: 'pdf', detail: String((e && e.message) || e) }; }
      }
    } else {
      note = 'image';
      try { payload = { images: [await _highResDataUrl(file)] }; }
      catch (e) { payload = { images: [_recuEnAttente] }; }
    }

    // ⚠⚠ ON LIT LE DOCUMENT AVANT D'INTERROGER QUI QUE CE SOIT. Quand le PDF est
    // numérique, son texte EST la facture : les montants, la date, la devise et
    // le domaine du fournisseur s'y lisent sans intermédiaire, donc sans risque
    // de se tromper. Le modèle ne sert plus qu'à ce qu'un texte ne dit pas.
    const doc = _factureDepuisTexte(texteSource);
    _dernierTexteFacture = texteSource || '';

    let x = null, modele = '', panne = '';
    try {
      const r = await _groqExtract(_promptFacture(), mode, payload);
      modele = r.usedModel;
      x = _parseInvoiceJson(r.raw);
      if (!x) panne = 'illisible';
    } catch (e) { panne = 'service'; }

    // Ce que le modèle affirme doit se retrouver dans le document ; et un nom de
    // remplissage (« Example Inc. ») n'est pas un fournisseur.
    const ctrl = _factureRecouper(x || {}, texteSource);
    const bidon = /exemp|example|acme|\babc\b|\bxyz\b|votre |your |^n\/?a$|<.*>|nom du (?:commerce|fournisseur)/i;
    const modeleFiable = !!x && !panne
      && !(ctrl.verifie && ctrl.ecarts.length)
      && !(x.supplier && bidon.test(String(x.supplier)));

    // ⚠ SI LE DOCUMENT N'A RIEN DONNÉ ET LE MODÈLE NON PLUS, on refuse — mais on
    // ne refuse plus quand le DOCUMENT, lui, a parlé : ses chiffres ne viennent
    // d'aucune supposition.
    if (!doc && !modeleFiable) {
      const ecarts = (ctrl.verifie && ctrl.ecarts.length) ? ctrl.ecarts
        : (x && x.supplier && bidon.test(String(x.supplier))
            ? ['la réponse ne contenait qu’un nom de remplissage'] : []);
      return { ok: true, recu: true, lu: false, modele,
        motifLecture: ecarts.length ? 'non_fiable' : (panne || 'illisible'), ecarts };
    }

    // ── LA FUSION : le document gagne sur le modèle, champ par champ ────────
    const m = modeleFiable ? x : {};
    const fusion = {
      date: (doc && doc.date) || m.date || null,
      supplier: (modeleFiable && m.supplier) ? m.supplier : ((doc && doc.fournisseur) || ''),
      description: m.description || '',
      // La categorie lue dans le document gagne, comme les montants.
      category: (doc && doc.categorie) || m.category || '',
      subtotal: (doc && doc.sousTotal != null) ? doc.sousTotal : _num(m.subtotal),
      total: (doc && doc.total != null) ? doc.total : _num(m.total),
      // ⚠ AUCUNE LIGNE DE TAXE DANS LE DOCUMENT = AUCUNE TAXE PAYÉE, donc zéro —
      // pas « inconnu ». C'est le cas de toute facture étrangère, et laisser le
      // champ vide inviterait à y mettre un crédit de taxe qui n'existe pas.
      tps: (doc && doc.tps != null) ? doc.tps : (doc ? 0 : _num(m.tps)),
      tvq: (doc && doc.tvq != null) ? doc.tvq : (doc ? 0 : _num(m.tvq)),
      currency: (doc && doc.devise) || m.currency || '',
      usCompany: m.usCompany === true,
      preuve: m.preuve || '',
    };
    if (fusion.total == null && fusion.subtotal == null) {
      return { ok: true, recu: true, lu: false, modele, motifLecture: panne || 'illisible', ecarts: [] };
    }
    // Une description lisible reste utile même sans le modèle : le nom du
    // fournisseur vaut mieux qu'un champ vide qu'on oubliera de remplir.
    if (!fusion.description && fusion.supplier) fusion.description = fusion.supplier + ' — facture';

    const champs = await _facturePreparer(fusion);
    return { ok: true, recu: true, lu: true, champs, modele, source: note,
      // « recoupé » veut dire : les chiffres viennent du document lui-même.
      verifie: !!doc,
      depuisDocument: doc ? doc.trouve : [],
      catSource: doc ? doc.catSource : '',
      catFlou: !!(doc && doc.catFlou),
      modeleEcarte: !modeleFiable,
      preuve: String(fusion.preuve || '').slice(0, 180),
      devise: _importedFx ? _importedFx.currency : '', fxTaux: _importedFx ? _importedFx.fxRate : null,
      fxDate: _importedFx ? _importedFx.fxDate : '', fxApprox: _importedFx ? !!_importedFx.fxApprox : false,
      fxSource: _importedFx ? _importedFx.fxSource : '' };
  };
const _facturePreparer = async (d) => {
    _importedFx = null;
    let origines = null;
    const cur = String(d.currency || '').toUpperCase().replace(/[^A-Z]/g, '');
    if (cur === 'USD' || cur === 'US' || d.usCompany === true) {
      const fx = await _usdToCad(d.date);
      const origSub = _num(d.subtotal), origTot = _num(d.total);
      origines = { sousTotal: origSub, total: origTot, tps: _num(d.tps), tvq: _num(d.tvq) };
      ['subtotal', 'tps', 'tvq', 'total'].forEach((k) => { const v = _num(d[k]); if (v != null) d[k] = +(v * fx.rate).toFixed(2); });
      _importedFx = { currency: 'USD', fxRate: +fx.rate.toFixed(4),
        fxDate: fx.date || null, fxApprox: !!fx.approx, fxSource: fx.source || '',
        origAmount: origSub != null ? origSub : origTot, origTotal: origTot, at: Date.now() };
    }
    let montant = _num(d.subtotal), tps = _num(d.tps), tvq = _num(d.tvq);
    const total = _num(d.total);
    if (montant == null && total != null) {
      if (tps != null && tvq != null) montant = total - tps - tvq;
      else {
        montant = total / (1 + TPS_RATE + TVQ_RATE);
        if (tps == null) tps = montant * TPS_RATE;
        if (tvq == null) tvq = montant * TVQ_RATE;
      }
    }
    return {
      date: (d.date && /^\d{4}-\d{2}-\d{2}$/.test(d.date)) ? d.date : '',
      fournisseur: d.supplier || '',
      description: d.description || '',
      categorie: (d.category && CATS.some((c) => c.key === d.category)) ? d.category : '',
      montant: montant != null ? +montant.toFixed(2) : null,
      tps: tps != null ? +tps.toFixed(2) : null,
      tvq: tvq != null ? +tvq.toFixed(2) : null,
      /* ⚠ LES MONTANTS D'ORIGINE VOYAGENT AVEC (demande du 2026-08-09 : « je dois
         aussi pouvoir voir le montant original en US au moment d'entrer ma
         dépense »). Sans eux, on ne peut PAS vérifier la conversion : on voit
         « 12,35 $ » sans savoir si la facture disait 8,79 ou 8,97. */
      origine: origines ? {
        devise: 'USD', montant: origines.sousTotal, tps: origines.tps,
        tvq: origines.tvq, total: origines.total,
      } : null,
    };
  };
return { _annuaireDonnees, _annuaireEcrireCoeur, _annuaireRetirerCoeur, _depenseBrouillonEcrire, _depenseBrouillonJeter, _depenseBrouillonLire, _depenseConvertirCoeur, _depenseEcrireCoeur, _depenseFactureCoeur, _depenseLire, _depenseRecuCoeur, _depenseRecuOuvrir, _depenseSupprimerCoeur, _depenseTaxesCoeur, _depensesDonnees, getExpenses };
})();
const Vehicules = (() => {
const LS_V = 'elg_vehicules';
const LS_D = 'elg_deplacements';
const LS_C = 'elg_veh_changements';
const CFG = { [LS_V]: 'vehicules', [LS_D]: 'deplacements', [LS_C]: 'veh_changements' };
const TYPES = [
    { cle: 'essence',        nom: 'Essence / recharge',              en: 'Fuel / charging' },
    { cle: 'entretien',      nom: 'Entretien (huile, pneus, lavage)', en: 'Maintenance (oil, tires, washing)' },
    { cle: 'reparations',    nom: 'Réparations',                     en: 'Repairs' },
    { cle: 'assurance',      nom: 'Assurance',                       en: 'Insurance' },
    { cle: 'immatriculation',nom: 'Immatriculation et permis',       en: 'Registration and licence' },
    { cle: 'interets',       nom: 'Intérêts sur le prêt auto',       en: 'Car loan interest' },
    { cle: 'location',       nom: 'Location (crédit-bail)',          en: 'Leasing' },
    { cle: 'stationnement',  nom: 'Stationnement (affaires)',        en: 'Parking (business)', entiere: true },
    { cle: 'peage',          nom: 'Péages (affaires)',               en: 'Tolls (business)', entiere: true },
    { cle: 'autre',          nom: 'Autre frais de véhicule',         en: 'Other vehicle expense' },
  ];
const TYPE_MAP = Object.fromEntries(TYPES.map((t) => [t.cle, t]));
const RAISONS = [
    { cle: 'fournisseur', nom: 'Visite fournisseur',          en: 'Supplier visit' },
    { cle: 'livraison',   nom: 'Livraison à un client',       en: 'Customer delivery' },
    { cle: 'poste',       nom: 'Bureau de poste / transporteur', en: 'Post office / carrier' },
    { cle: 'achats',      nom: 'Achats pour l’entreprise',    en: 'Business purchases' },
    { cle: 'banque',      nom: 'Banque',                      en: 'Bank' },
    { cle: 'evenement',   nom: 'Salon, marché, événement',    en: 'Fair, market, event' },
    { cle: 'photos',      nom: 'Séance photo',                en: 'Photo shoot' },
    { cle: 'client',      nom: 'Rencontre client',            en: 'Client meeting' },
    { cle: 'autre',       nom: 'Autre raison d’affaires',     en: 'Other business purpose' },
  ];
const _lire = (k, defaut) => {
    try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? defaut : v; }
    catch (e) { return defaut; }
  };
const _r2 = (n) => Math.round((parseFloat(n) || 0) * 100) / 100;
const _km = (n) => { const v = parseFloat(n); return isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : null; };
const _an = (d) => String(d || '').slice(0, 4);
const _uid = (p) => p + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
const _liste = (k) => { const v = _lire(k, []); return Array.isArray(v) ? v : []; };
const getVehicules = () => _liste(LS_V);
const getChangements = () => _liste(LS_C);
const getDeplacements = () => _liste(LS_D);
const getVehicule = (id) => getVehicules().find((v) => v.id === id) || null;
const odometreAnnee = (v, annee) => {
    const A = String(annee);
    const o = (v && v.odometres) || {};
    const lu = (y, champ) => { const x = o[String(y)]; return x ? _km(x[champ]) : null; };
    let debut = lu(A, 'debut'), sd = debut != null ? 'saisi' : '';
    if (debut == null) { const f = lu(+A - 1, 'fin'); if (f != null) { debut = f; sd = 'fin ' + (+A - 1); } }
    if (debut == null && v && _an(v.acquisLe) === A && _km(v.odometreAcquis) != null) { debut = _km(v.odometreAcquis); sd = 'acquisition'; }
    let fin = lu(A, 'fin'), sf = fin != null ? 'saisi' : '';
    if (fin == null) { const d2 = lu(+A + 1, 'debut'); if (d2 != null) { fin = d2; sf = 'début ' + (+A + 1); } }
    if (fin == null && v && _an(v.retireLe) === A && _km(v.odometreRetrait) != null) { fin = _km(v.odometreRetrait); sf = 'retrait'; }
    const manque = [];
    if (debut == null) manque.push('debut');
    if (fin == null) manque.push('fin');
    let km = (debut != null && fin != null) ? Math.round((fin - debut) * 10) / 10 : null;
    if (km != null && km < 0) { manque.push('incoherent'); km = null; }
    const auto = { debut: !!(o[A] && o[A].debutAuto && sd === 'saisi'), fin: !!(o[A] && o[A].finAuto && sf === 'saisi') };
    return { debut, fin, km, source: { debut: auto.debut ? 'auto' : sd, fin: auto.fin ? 'auto' : sf }, auto, manque };
  };
const enService = (v, annee) => {
    const A = String(annee);
    if (v.acquisLe && _an(v.acquisLe) > A) return false;
    if (v.retireLe && _an(v.retireLe) < A) return false;
    return true;
  };
const kmAffaires = (vehiculeId, annee) => getDeplacements()
    .filter((d) => d.vehiculeId === vehiculeId && _an(d.date) === String(annee))
    .reduce((s, d) => s + (_km(d.km) || 0), 0);
const partAffaires = (vehiculeId, annee) => {
    const v = getVehicule(vehiculeId);
    if (!v) return null;
    const o = odometreAnnee(v, annee);
    if (o.km == null || o.km <= 0) return null;
    return Math.min(1, kmAffaires(vehiculeId, annee) / o.km);
  };
const partGlobale = (annee) => {
    let tot = 0, aff = 0;
    getVehicules().filter((v) => enService(v, annee)).forEach((v) => {
      const o = odometreAnnee(v, annee);
      if (o.km != null && o.km > 0) { tot += o.km; aff += kmAffaires(v.id, annee); }
    });
    return tot > 0 ? Math.min(1, aff / tot) : null;
  };
const partDepense = (e) => {
    if (!e || e.category !== 'vehicule') return { facteur: 1, etablie: true, raison: 'hors-vehicule' };
    const t = TYPE_MAP[e.typeVehicule] || null;
    if (t && t.entiere) return { facteur: 1, etablie: true, raison: 'entiere' };
    const annee = _an(e.date);
    if (e.vehiculeId) {
      const p = partAffaires(e.vehiculeId, annee);
      // Tableaux B (intérêts) et C (location) : le plafond d'une voiture de tourisme.
      let plafond = 1;
      const v = getVehicule(e.vehiculeId);
      if (v && (e.typeVehicule === 'interets' || e.typeVehicule === 'location')) {
        const t = tableauxBC(v, annee);
        const x = e.typeVehicule === 'interets' ? t.b : t.c;
        if (x) plafond = x.rapport;
      }
      return p == null ? { facteur: plafond, etablie: false, raison: 'odometre', plafond }
                       : { facteur: p * plafond, etablie: true, raison: 'vehicule', plafond };
    }
    const g = partGlobale(annee);
    return g == null ? { facteur: 1, etablie: false, raison: getVehicules().length ? 'non-rattachee' : 'aucun-registre' }
                     : { facteur: g, etablie: true, raison: 'globale' };
  };
const _jours = (v, an) => {
    const A = String(an);
    const d0 = (v.acquisLe && _an(v.acquisLe) === A) ? v.acquisLe : A + '-01-01';
    const d1 = (v.retireLe && _an(v.retireLe) === A) ? v.retireLe : A + '-12-31';
    if (v.acquisLe && _an(v.acquisLe) > A) return 0;
    if (v.retireLe && _an(v.retireLe) < A) return 0;
    return Math.max(0, Math.round((new Date(d1 + 'T12:00:00') - new Date(d0 + 'T12:00:00')) / 86400000) + 1);
  };
const _toutesDepenses = () => ((typeof Expenses !== 'undefined' && Expenses.getExpenses) ? Expenses.getExpenses() : _lire('elg_expenses', []));
const _depensesDe = (vehiculeId, annee, depenses) => (depenses || _toutesDepenses())
    .filter((e) => e && e.category === 'vehicule' && e.vehiculeId === vehiculeId && _an(e.date) === String(annee));
const tableauxBC = (v, annee, depenses) => {
    const A = parseInt(annee, 10);
    const mes = _depensesDe(v.id, A, depenses);
    const som = (type) => mes.filter((e) => e.typeVehicule === type).reduce((s2, e) => s2 + (parseFloat(e.amount) || 0), 0);
    const tourisme = v.tourisme !== false;
    const jours = _jours(v, A);
    const anRef = parseInt(_an(v.acquisLe || v.miseEnService || ''), 10) || A;
    const out = { tourisme, jours, b: null, c: null };
    const interets = som('interets');
    if (tourisme && interets > 0) {
      const p = plafondMensuel(T_INTERETS, anRef);
      const plafond = Math.round(p.montant * jours / 30 * 100) / 100;
      out.b = { paye: _r2(interets), plafondMensuel: p.montant, aConfirmer: p.aConfirmer, plafond, admis: _r2(Math.min(interets, plafond)) };
      out.b.rapport = interets > 0 ? out.b.admis / interets : 1;
    }
    const loyers = som('location');
    if (tourisme && loyers > 0) {
      const p = plafondMensuel(T_LOCATION, anRef);
      const B = Math.round(p.montant * jours / 30 * 100) / 100;
      const plaf101 = _table(T_101, Math.min(anRef, DERNIERE_ANNEE_SURE));
      const pds = _num(v.prixDetailSuggere);
      const C = pds ? Math.round(loyers * plaf101 / (0.85 * Math.max(pds, plaf101 / 0.85)) * 100) / 100 : null;
      const admis = Math.min(loyers, B, C == null ? Infinity : C);
      out.c = { paye: _r2(loyers), plafondMensuel: p.montant, aConfirmer: p.aConfirmer, plafondB: B, plafondC: C,
        prixDetailSuggere: pds, admis: _r2(admis) };
      out.c.rapport = loyers > 0 ? out.c.admis / loyers : 1;
    }
    return out;
  };
const dernierOdometre = (vehiculeId) => {
    const v = getVehicule(vehiculeId);
    if (!v) return null;
    let m = _km(v.odometreAcquis);
    const prendre = (x) => { const k = _km(x); if (k != null && (m == null || k > m)) m = k; };
    Object.values(v.odometres || {}).forEach((o) => { prendre(o && o.debut); prendre(o && o.fin); });
    getDeplacements().filter((d) => d.vehiculeId === vehiculeId).forEach((d) => prendre(d.odoFin));
    return m;
  };
const relevesOdometre = (vehiculeId) => {
    const v = getVehicule(vehiculeId);
    if (!v) return [];
    const out = [];
    const mettre = (d, x) => { const k = _km(x); if (k != null && d) out.push([String(d).slice(0, 10), k]); };
    mettre(v.acquisLe, v.odometreAcquis);
    Object.keys(v.odometres || {}).forEach((y) => { const o = v.odometres[y] || {}; mettre(y + '-01-01', o.debut); mettre(y + '-12-31', o.fin); });
    getDeplacements().filter((d) => d.vehiculeId === vehiculeId).forEach((d) => mettre(d.date, d.odoFin));
    return out.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]));
  };
const _table = (t, an) => { const ks = Object.keys(t).map(Number).sort((a, b) => a - b); let v = null; ks.forEach((k) => { if (an >= k) v = t[k]; }); return v; };
const T_101 = { 2001: 30000, 2022: 34000, 2023: 36000, 2024: 37000, 2025: 38000, 2026: 39000 };
const T_54  = { 2019: 55000, 2022: 59000, 2023: 61000 };
const T_INTERETS = { 2001: 300, 2024: 350 };
const T_LOCATION = { 2001: 800, 2022: 900, 2023: 950, 2024: 1050, 2025: 1100 };
const DERNIERE_ANNEE_SURE = 2026;
const PLAFOND_101 = (an) => (an <= DERNIERE_ANNEE_SURE ? _table(T_101, an) : null);
const PLAFOND_54  = (an) => (an < 2019 ? null : an <= DERNIERE_ANNEE_SURE ? _table(T_54, an) : null);
const DERNIER_101 = 39000, DERNIER_54 = 61000;
const plafondMensuel = (table, an) => ({ montant: _table(table, Math.min(an, DERNIERE_ANNEE_SURE)), aConfirmer: an > DERNIERE_ANNEE_SURE });
const TAUX = 0.30;
const _num = (n) => { const v = parseFloat(n); return isFinite(v) && v >= 0 ? Math.round(v * 100) / 100 : null; };
const _miseEnService = (v) => _date(v.miseEnService) || _date(v.acquisLe) || '';
const plafondDpa = (v, classe) => {
    const an = parseInt(_an(_miseEnService(v)), 10);
    const saisi = _num(v.plafondDpa);
    if (saisi != null && saisi > 0) return { montant: saisi, source: 'saisi', aConfirmer: false };
    if (!an) return { montant: null, source: '', aConfirmer: true };
    const t = classe === '54' ? PLAFOND_54(an) : PLAFOND_101(an);
    if (t != null) return { montant: t, source: 'table', aConfirmer: false };
    return { montant: classe === '54' ? DERNIER_54 : DERNIER_101, source: 'dernier-connu', aConfirmer: true };
  };
const classeDpa = (v) => {
    if (['10', '10.1', '54'].indexOf(String(v.classeDpa || '')) >= 0) return String(v.classeDpa);
    if (v.zeroEmission) return '54';
    if (v.tourisme !== false) {
      const p = plafondDpa(v, '10.1');
      const prix = _num(v.prixAvantTaxes);
      if (p.montant != null && prix != null && prix > p.montant) return '10.1';
    }
    return '10';
  };
const _facteurPremiereAnnee = (classe, miseEnService) => {
    const an = parseInt(_an(miseEnService), 10);
    if (classe === '54') {
      if (an >= 2019 && an <= 2023) return { taux: 1, regle: 'IIA 100 %' };
      if (an >= 2024 && an <= 2025) return { taux: 0.75, regle: 'IIA 75 %' };
      if (an >= 2026 && an <= 2027) return { taux: 0.55, regle: 'IIA 55 %' };
      return { taux: TAUX * 0.5, regle: 'demi-année' };
    }
    if (miseEnService < '2018-11-21') return { taux: TAUX * 0.5, regle: 'demi-année' };
    if (an <= 2023) return { taux: TAUX * 1.5, regle: 'IIA × 1,5' };
    if (an <= 2027) return { taux: TAUX, regle: 'sans demi-année' };
    return { taux: TAUX * 0.5, regle: 'demi-année' };
  };
const dpaCoeur = (v, jusqua) => {
    if (!v) return { applicable: false, raison: 'introuvable', lignes: [] };
    if (v.modeAcquisition === 'location') return { applicable: false, raison: 'location', lignes: [] };
    const mes = _miseEnService(v);
    const prix = _num(v.prixAvantTaxes);
    if (!mes || prix == null || prix <= 0) return { applicable: false, raison: 'cout-manquant', lignes: [] };
    const classe = classeDpa(v);
    const taxes = _num(v.taxesNonRecuperees) || 0;
    let cout = prix + taxes, plafond = null;
    if (classe === '10.1' || classe === '54') {
      plafond = plafondDpa(v, classe);
      if (plafond.montant != null && prix > plafond.montant) {
        cout = plafond.montant + taxes * (plafond.montant / prix);   // taxes ramenées en proportion
      }
    }
    cout = Math.round(cout * 100) / 100;
    const an0 = parseInt(_an(mes), 10);
    const anFin = Math.min(parseInt(jusqua, 10) || an0, v.retireLe ? parseInt(_an(v.retireLe), 10) : 9999);
    const pv = _num(v.prixDisposition);
    const premiere = _facteurPremiereAnnee(classe, mes);
    const lignes = [];
    let fnacc = 0;
    for (let an = an0; an <= anFin; an++) {
      const debut = fnacc;
      const ajout = an === an0 ? cout : 0;
      const vendu = !!(v.retireLe && parseInt(_an(v.retireLe), 10) === an);
      let dpaMax, regle, recuperation = 0, perteFinale = 0;
      if (vendu && classe !== '10.1') {
        // Catégories 10 / 54 (une par véhicule ici) : pas de DPA l'année de la vente.
        const reste = debut + ajout - Math.min(pv != null ? pv : 0, cout);
        dpaMax = 0; regle = 'vente';
        if (reste < 0) recuperation = Math.round(-reste * 100) / 100;
        else perteFinale = Math.round(reste * 100) / 100;
      } else if (vendu) {
        // 10.1 : la moitié de la DPA normale, s'il était là à la fin de l'année d'avant.
        dpaMax = an === an0 ? 0 : TAUX * debut * 0.5; regle = 'vente 10.1 (½)';
      } else if (an === an0) {
        dpaMax = premiere.taux * ajout; regle = premiere.regle;
      } else {
        dpaMax = TAUX * debut; regle = '30 %';
      }
      dpaMax = Math.round(dpaMax * 100) / 100;
      const voulu = v.dpaDemandee && v.dpaDemandee[String(an)] != null ? _num(v.dpaDemandee[String(an)]) : null;
      const dpa = voulu != null ? Math.min(voulu, dpaMax) : dpaMax;
      const part = partAffaires(v.id, an);
      const facteur = part == null ? 1 : part;
      const fin = vendu ? 0 : Math.round((debut + ajout - dpa) * 100) / 100;
      lignes.push({ annee: an, fnaccDebut: Math.round(debut * 100) / 100, ajout, dpaMax, dpaDemandee: dpa,
        reduite: voulu != null && voulu < dpaMax, regle, part, partEtablie: part != null,
        deductible: Math.round(dpa * facteur * 100) / 100,
        recuperation: Math.round(recuperation * facteur * 100) / 100,
        perteFinale: Math.round(perteFinale * facteur * 100) / 100, fnaccFin: fin, vendu });
      fnacc = fin;
    }
    return { applicable: true, classe, plafond, cout, miseEnService: mes, lignes };
  };
const dpaAnnee = (v, annee) => {
    const d = dpaCoeur(v, annee);
    const l = (d.lignes || []).find((x) => x.annee === parseInt(annee, 10)) || null;
    return { applicable: d.applicable, raison: d.raison || '', classe: d.classe || '', plafond: d.plafond || null,
      cout: d.cout || 0, miseEnService: d.miseEnService || '', ligne: l };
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
const dpaDemandeeEcrireCoeur = async (vehiculeId, annee, montant) => {
    if (!_droit('edit')) return { ok: false, motif: 'droit' };
    const v = getVehicule(String(vehiculeId || ''));
    if (!v) return { ok: false, motif: 'introuvable' };
    const A = String(annee || '');
    if (!/^\d{4}$/.test(A)) return { ok: false, motif: 'annee' };
    const m = { ...(v.dpaDemandee || {}) };
    if (montant === null || montant === '') delete m[A];
    else {
      const x = _num(montant);
      if (x == null) return { ok: false, motif: 'montant' };
      const l = dpaAnnee(v, A).ligne;
      if (l && x > l.dpaMax) return { ok: false, motif: 'dpa-depasse', max: l.dpaMax };
      m[A] = x;
    }
    return _upsert(LS_V, 'veh_', { dpaDemandee: m }, v.id);
  };
const bilanCoeur = (annee, depenses) => {
    const A = String(annee);
    const dep = (depenses || []).filter((e) => e && e.category === 'vehicule' && _an(e.date) === A);
    const vs = getVehicules().filter((v) => enService(v, A));
    const ligne = (v) => {
      const o = v ? odometreAnnee(v, A) : { km: null, manque: [] };
      const aff = v ? kmAffaires(v.id, A) : 0;
      const mes = dep.filter((e) => (v ? e.vehiculeId === v.id : !e.vehiculeId));
      const parType = {};
      let total = 0, deductible = 0, tps = 0, tvq = 0, tpsAdm = 0, tvqAdm = 0;
      mes.forEach((e) => {
        const p = partDepense(e);
        const m = parseFloat(e.amount) || 0;
        const ty = TYPE_MAP[e.typeVehicule] ? e.typeVehicule : 'autre';
        parType[ty] = _r2((parType[ty] || 0) + m);
        total += m; deductible += m * p.facteur;
        tps += parseFloat(e.tps) || 0; tvq += parseFloat(e.tvq) || 0;
        tpsAdm += (parseFloat(e.tps) || 0) * p.facteur; tvqAdm += (parseFloat(e.tvq) || 0) * p.facteur;
      });
      const part = v ? partAffaires(v.id, A) : partGlobale(A);
      const manque = [];
      if (v) {
        o.manque.forEach((m) => manque.push(m === 'incoherent' ? 'odometre-incoherent' : 'odometre-' + m));
        if (o.km != null && aff > o.km) manque.push('km-affaires-depassent');
        if (!aff && mes.length) manque.push('aucun-deplacement');
      } else if (mes.length) manque.push('depenses-non-rattachees');
      const dpa = v ? dpaAnnee(v, A) : null;
      const tbc = v ? tableauxBC(v, A, depenses) : null;
      if (tbc && tbc.c && tbc.c.prixDetailSuggere == null) manque.push('location-pds');
      if (v && dpa && !dpa.applicable && dpa.raison === 'cout-manquant' && v.modeAcquisition !== 'location') manque.push('dpa-cout');
      if (dpa && dpa.plafond && dpa.plafond.aConfirmer) manque.push('dpa-plafond');
      return {
        tableaux: tbc,
        dpa: dpa ? { applicable: dpa.applicable, raison: dpa.raison, classe: dpa.classe, cout: dpa.cout,
          plafond: dpa.plafond, miseEnService: dpa.miseEnService,
          ligne: dpa.ligne } : null,
        id: v ? v.id : '', nom: v ? (v.nom || '') : '', kmTotal: o.km, kmAffaires: Math.round(aff * 10) / 10,
        kmPersonnels: o.km != null ? Math.max(0, Math.round((o.km - aff) * 10) / 10) : null,
        part, odometre: v ? { debut: o.debut, fin: o.fin, source: o.source } : null,
        depenses: { n: mes.length, total: _r2(total), parType },
        deductible: _r2(deductible), tps: _r2(tps), tvq: _r2(tvq), tpsAdmissible: _r2(tpsAdm), tvqAdmissible: _r2(tvqAdm),
        manque,
      };
    };
    const lignes = vs.map(ligne);
    if (dep.some((e) => !e.vehiculeId || !getVehicule(e.vehiculeId))) lignes.push(ligne(null));
    const som = (k) => _r2(lignes.reduce((s, l) => s + (l[k] || 0), 0));
    const somD = (k) => _r2(lignes.reduce((s, l) => s + (l.depenses[k] || 0), 0));
    const kmTot = lignes.reduce((s, l) => s + (l.kmTotal || 0), 0);
    const kmAff = lignes.reduce((s, l) => s + (l.kmAffaires || 0), 0);
    return {
      ok: true, annee: +A, vehicules: lignes,
      total: { kmTotal: Math.round(kmTot * 10) / 10, kmAffaires: Math.round(kmAff * 10) / 10,
        part: partGlobale(A), depenses: somD('total'), deductible: som('deductible'),
        tpsAdmissible: som('tpsAdmissible'), tvqAdmissible: som('tvqAdmissible'),
        nDeplacements: getDeplacements().filter((d) => _an(d.date) === A).length,
        // DPA (T2125 ligne 9936), récupération (un revenu) et perte finale (une déduction).
        dpaDeductible: _r2(lignes.reduce((s, l) => s + ((l.dpa && l.dpa.ligne) ? l.dpa.ligne.deductible : 0), 0)),
        recuperation: _r2(lignes.reduce((s, l) => s + ((l.dpa && l.dpa.ligne) ? l.dpa.ligne.recuperation : 0), 0)),
        perteFinale: _r2(lignes.reduce((s, l) => s + ((l.dpa && l.dpa.ligne) ? l.dpa.ligne.perteFinale : 0), 0)) },
      complet: lignes.every((l) => !l.manque.length),
    };
  };
const CATALOGUE_BASE = {
    'Acura': ['ILX', 'Integra', 'MDX', 'RDX', 'TLX', 'ZDX'],
    'Audi': ['A3', 'A4', 'A5', 'A6', 'Q3', 'Q4 e-tron', 'Q5', 'Q7', 'Q8', 'e-tron GT'],
    'BMW': ['2 Series', '3 Series', '4 Series', '5 Series', 'i4', 'iX', 'X1', 'X3', 'X5', 'X7'],
    'Buick': ['Enclave', 'Encore GX', 'Envision', 'Envista'],
    'Cadillac': ['CT4', 'CT5', 'Escalade', 'Lyriq', 'XT4', 'XT5', 'XT6'],
    'Chevrolet': ['Blazer', 'Bolt EUV', 'Colorado', 'Equinox', 'Malibu', 'Silverado 1500', 'Silverado 2500HD', 'Suburban', 'Tahoe', 'Trailblazer', 'Traverse', 'Trax'],
    'Chrysler': ['300', 'Grand Caravan', 'Pacifica'],
    'Dodge': ['Charger', 'Durango', 'Hornet'],
    'Ford': ['Bronco', 'Bronco Sport', 'Edge', 'Escape', 'Expedition', 'Explorer', 'F-150', 'F-150 Lightning', 'Maverick', 'Mustang', 'Mustang Mach-E', 'Ranger', 'Transit', 'Transit Connect'],
    'Genesis': ['G70', 'G80', 'GV60', 'GV70', 'GV80'],
    'GMC': ['Acadia', 'Canyon', 'Hummer EV', 'Savana', 'Sierra 1500', 'Terrain', 'Yukon'],
    'Honda': ['Accord', 'Civic', 'CR-V', 'HR-V', 'Odyssey', 'Passport', 'Pilot', 'Prologue', 'Ridgeline'],
    'Hyundai': ['Elantra', 'Ioniq 5', 'Ioniq 6', 'Kona', 'Palisade', 'Santa Cruz', 'Santa Fe', 'Sonata', 'Tucson', 'Venue'],
    'Infiniti': ['Q50', 'QX50', 'QX55', 'QX60', 'QX80'],
    'Jeep': ['Cherokee', 'Compass', 'Gladiator', 'Grand Cherokee', 'Wagoneer', 'Wrangler'],
    'Kia': ['Carnival', 'EV6', 'EV9', 'Forte', 'K5', 'Niro', 'Seltos', 'Sorento', 'Soul', 'Sportage', 'Telluride'],
    'Land Rover': ['Defender', 'Discovery', 'Discovery Sport', 'Range Rover', 'Range Rover Evoque', 'Range Rover Sport', 'Range Rover Velar'],
    'Lexus': ['ES', 'IS', 'NX', 'RX', 'RZ', 'TX', 'UX'],
    'Lincoln': ['Aviator', 'Corsair', 'Nautilus', 'Navigator'],
    'Mazda': ['CX-30', 'CX-5', 'CX-50', 'CX-70', 'CX-90', 'Mazda3', 'MX-5 Miata'],
    'Mercedes-Benz': ['A-Class', 'C-Class', 'E-Class', 'EQB', 'EQE', 'EQS', 'GLA', 'GLB', 'GLC', 'GLE', 'GLS', 'Sprinter'],
    'MINI': ['Cooper', 'Countryman'],
    'Mitsubishi': ['Eclipse Cross', 'Mirage', 'Outlander', 'Outlander PHEV', 'RVR'],
    'Nissan': ['Altima', 'Ariya', 'Frontier', 'Kicks', 'Leaf', 'Murano', 'Pathfinder', 'Qashqai', 'Rogue', 'Sentra', 'Versa'],
    'Polestar': ['Polestar 2', 'Polestar 3'],
    'Porsche': ['911', 'Cayenne', 'Macan', 'Panamera', 'Taycan'],
    'Ram': ['1500', '2500', 'ProMaster', 'ProMaster City'],
    'Subaru': ['Ascent', 'BRZ', 'Crosstrek', 'Forester', 'Impreza', 'Outback', 'Solterra', 'WRX'],
    'Tesla': ['Cybertruck', 'Model 3', 'Model S', 'Model X', 'Model Y'],
    'Toyota': ['4Runner', 'bZ4X', 'Camry', 'Corolla', 'Corolla Cross', 'Grand Highlander', 'Highlander', 'Prius', 'RAV4', 'RAV4 Prime', 'Sequoia', 'Sienna', 'Tacoma', 'Tundra', 'Venza'],
    'Volkswagen': ['Atlas', 'Atlas Cross Sport', 'Golf GTI', 'ID.4', 'Jetta', 'Taos', 'Tiguan'],
    'Volvo': ['EX30', 'EX90', 'S60', 'V60', 'XC40', 'XC60', 'XC90'],
  };
const LS_CAT = 'elg_veh_catalogue';
const getCatalogue = () => { const c = _lire(LS_CAT, null); return (c && c.annees) ? c : { annees: {}, maj: '' }; };
const catalogueMajCoeur = async (anneeModele) => {
    if (!_droit('edit') && !_droit('add')) return { ok: false, motif: 'droit' };
    const an = parseInt(anneeModele, 10) || new Date().getFullYear();
    let j = null;
    try {
      const r = await fetch('vpic-proxy.php', { method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ annee: an }) });
      j = await r.json();
    } catch (e) { return { ok: false, motif: 'reseau' }; }
    if (!j || !j.ok) return { ok: false, motif: (j && j.motif) || 'indisponible' };
    const c = getCatalogue();
    c.annees = { ...(c.annees || {}), [String(an)]: j.marques || {} };
    c.maj = NOW();
    // ⚠ Au plus six années gardées : le catalogue voyage avec chaque chargement du personnel.
    // ⚠ L'année qu'on vient de chercher est TOUJOURS gardée (2026-10-06) : une année ancienne était
    // annoncée « à jour » puis jetée, faute d'être parmi les six plus récentes.
    const garder = [String(an)].concat(Object.keys(c.annees).filter((y) => y !== String(an)).sort().reverse().slice(0, 5));
    c.annees = Object.fromEntries(garder.map((y) => [y, c.annees[y]]));
    const txt = JSON.stringify(c);
    // Miroir local SANS déclencher la poussée automatique : la poussée, c'est la ligne suivante.
    try { if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) TursoDB.setLocalOnly(LS_CAT, c); else localStorage.setItem(LS_CAT, txt); }
    catch (e) { try { localStorage.setItem(LS_CAT, txt); } catch (e2) {} }
    if (typeof TursoDB !== 'undefined' && TursoDB.setConfig) {
      try { await TursoDB.setConfig('veh_catalogue', txt); } catch (e) { return { ok: false, motif: 'nuage' }; }
    }
    const n = Object.keys(j.marques || {}).reduce((s, m) => s + (j.marques[m] || []).length, 0);
    return { ok: true, annee: an, marques: Object.keys(j.marques || {}).length, modeles: n, echecs: j.echecs || [] };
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
const _oter = async (k, id) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.configListRemove) return true;
    try { return !!(await TursoDB.configListRemove(CFG[k], id)); } catch (e) { return false; }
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
const _date = (d) => { const x = String(d || '').slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(x) && !isNaN(new Date(x + 'T12:00:00')) ? x : ''; };
const _txt = (t, n) => String(t == null ? '' : t).trim().slice(0, n || 120);
const vehiculeEcrireCoeur = async (saisie) => {
    const s = saisie || {};
    const id = String(s.id || '');
    if (!_droit(id ? 'edit' : 'add')) return { ok: false, motif: 'droit' };
    const nom = _txt(s.nom, 60);
    if (!nom) return { ok: false, motif: 'nom' };
    const acquisLe = _date(s.acquisLe), retireLe = _date(s.retireLe);
    if (acquisLe && retireLe && retireLe < acquisLe) return { ok: false, motif: 'dates' };
    const oa = _km(s.odometreAcquis), or = _km(s.odometreRetrait);
    if (oa != null && or != null && or < oa) return { ok: false, motif: 'odometre' };
    const data = { nom, marque: _txt(s.marque, 40), modele: _txt(s.modele, 40),
      annee: (/^\d{4}$/.test(String(s.annee || '')) ? String(s.annee) : ''), plaque: _txt(s.plaque, 12).toUpperCase(),
      acquisLe, odometreAcquis: oa, retireLe, odometreRetrait: or, notes: _txt(s.notes, 400),
      // La DPA (2026-10-02) : achat ou location, coût, catégorie, mise en service, vente.
      modeAcquisition: s.modeAcquisition === 'location' ? 'location' : 'achat',
      prixAvantTaxes: _num(s.prixAvantTaxes), taxesNonRecuperees: _num(s.taxesNonRecuperees),
      classeDpa: ['10', '10.1', '54'].indexOf(String(s.classeDpa || '')) >= 0 ? String(s.classeDpa) : '',
      tourisme: s.tourisme !== false, zeroEmission: !!s.zeroEmission,
      miseEnService: _date(s.miseEnService), prixDisposition: _num(s.prixDisposition),
      plafondDpa: _num(s.plafondDpa),
      // Tableau C : le prix de détail suggéré du fabricant (voiture louée).
      prixDetailSuggere: _num(s.prixDetailSuggere) };
    if (!id) data.odometres = {};
    return _upsert(LS_V, 'veh_', data, id);
  };
const odometreEcrireCoeur = async (vehiculeId, annee, saisie) => {
    if (!_droit('edit')) return { ok: false, motif: 'droit' };
    const v = getVehicule(String(vehiculeId || ''));
    if (!v) return { ok: false, motif: 'introuvable' };
    const A = String(annee || '');
    if (!/^\d{4}$/.test(A)) return { ok: false, motif: 'annee' };
    const o = { ...(v.odometres || {}) };
    const cur = { ...(o[A] || {}) };
    const s = saisie || {};
    ['debut', 'fin'].forEach((c) => {
      if (!(c in s)) return;
      delete cur[c + 'Auto'];                 // saisi à la main : plus « automatique »
      if (s[c] === null || s[c] === '') { delete cur[c]; return; }
      const k = _km(s[c]);
      if (k != null) cur[c] = k;
    });
    if (cur.debut != null && cur.fin != null && cur.fin < cur.debut) return { ok: false, motif: 'odometre' };
    o[A] = cur;
    return _upsert(LS_V, 'veh_', { odometres: o }, v.id);
  };
const vehiculeSupprimerCoeur = async (id, depenses) => {
    if (!_droit('delete')) return { ok: false, motif: 'droit' };
    const v = getVehicule(String(id || ''));
    if (!v) return { ok: false, motif: 'introuvable' };
    const nD = getDeplacements().filter((d) => d.vehiculeId === v.id).length;
    const nE = (depenses || []).filter((e) => e && e.vehiculeId === v.id).length;
    if (nD || nE) return { ok: false, motif: 'utilise', deplacements: nD, depenses: nE };
    _ecrireListe(LS_V, getVehicules().filter((x) => x.id !== v.id));
    return (await _oter(LS_V, v.id)) ? { ok: true } : { ok: false, motif: 'nuage' };
  };
const deplacementEcrireCoeur = async (saisie) => {
    const s = saisie || {};
    const id = String(s.id || '');
    if (!_droit(id ? 'edit' : 'add')) return { ok: false, motif: 'droit' };
    const date = _date(s.date);
    if (!date) return { ok: false, motif: 'date' };
    const v = getVehicule(String(s.vehiculeId || ''));
    if (!v) return { ok: false, motif: 'vehicule' };
    if ((v.acquisLe && date < v.acquisLe) || (v.retireLe && date > v.retireLe)) return { ok: false, motif: 'hors-service' };
    const destination = _txt(s.destination, 120);
    if (!destination) return { ok: false, motif: 'destination' };
    const raison = RAISONS.some((r) => r.cle === s.raison) ? s.raison : '';
    const detail = _txt(s.detail, 200);
    if (!raison) return { ok: false, motif: 'raison' };
    if (raison === 'autre' && !detail) return { ok: false, motif: 'detail' };
    const od = _km(s.odoDebut), of = _km(s.odoFin);
    let km, allerRetour = !!s.allerRetour;
    if (od != null && of != null) {
      if (of <= od) return { ok: false, motif: 'odometre' };
      // L'odomètre fait foi pour les km ; « aller-retour » reste une information du registre.
      km = Math.round((of - od) * 10) / 10;
    } else {
      const k = _km(s.km);
      if (!(k > 0)) return { ok: false, motif: 'km' };
      km = Math.round(k * (allerRetour ? 2 : 1) * 10) / 10;
    }
    // ⚠ Plus de 2 000 km en un déplacement est une faute de frappe dans
    // l'immense majorité des cas (un zéro de trop) : on refuse, on ne devine pas.
    if (km > 2000) return { ok: false, motif: 'km-excessif' };
    const data = { date, vehiculeId: v.id, depart: _txt(s.depart, 120), destination, raison, detail,
      km, allerRetour, kmSaisis: (od != null && of != null) ? null : _km(s.km),
      odoDebut: od, odoFin: of, commande: _txt(s.commande, 40) };
    return _upsert(LS_D, 'dep_', data, id);
  };
const deplacementSupprimerCoeur = async (id) => {
    if (!_droit('delete')) return { ok: false, motif: 'droit' };
    const d = getDeplacements().find((x) => x.id === String(id || ''));
    if (!d) return { ok: false, motif: 'introuvable' };
    _ecrireListe(LS_D, getDeplacements().filter((x) => x.id !== d.id));
    return (await _oter(LS_D, d.id)) ? { ok: true } : { ok: false, motif: 'nuage' };
  };
const changementEcrireCoeur = async (saisie) => {
    const s = saisie || {};
    if (!_droit('add')) return { ok: false, motif: 'droit' };
    const date = _date(s.date);
    if (!date) return { ok: false, motif: 'date' };
    const ancien = s.ancienId ? getVehicule(String(s.ancienId)) : null;
    const nouveau = s.nouveauId ? getVehicule(String(s.nouveauId)) : null;
    if (!ancien && !nouveau) return { ok: false, motif: 'vehicule' };
    if (ancien && nouveau && ancien.id === nouveau.id) return { ok: false, motif: 'meme' };
    const oa = _km(s.odoAncien), on = _km(s.odoNouveau);
    if (ancien && oa == null) return { ok: false, motif: 'odo-ancien' };
    if (nouveau && on == null) return { ok: false, motif: 'odo-nouveau' };
    if (ancien) {
      const r = await _upsert(LS_V, 'veh_', { retireLe: date, odometreRetrait: oa }, ancien.id);
      if (!r.ok) return r;
    }
    if (nouveau) {
      const r = await _upsert(LS_V, 'veh_', { acquisLe: date, odometreAcquis: on }, nouveau.id);
      if (!r.ok) return r;
    }
    return _upsert(LS_C, 'chg_', { date, ancienId: ancien ? ancien.id : '', odoAncien: oa,
      nouveauId: nouveau ? nouveau.id : '', odoNouveau: on, motif: _txt(s.motif, 200) }, '');
  };
return { CATALOGUE_BASE, RAISONS, TYPES, TYPE_MAP, bilanCoeur, catalogueMajCoeur, changementEcrireCoeur, classeDpa, cloturerAnneesCoeur, deplacementEcrireCoeur, deplacementSupprimerCoeur, dernierOdometre, dpaCoeur, dpaDemandeeEcrireCoeur, enService, getCatalogue, getChangements, getDeplacements, getVehicules, odometreAnnee, odometreEcrireCoeur, partDepense, relevesOdometre, tableauxBC, vehiculeEcrireCoeur, vehiculeSupprimerCoeur };
})();
const Rappels = (() => {
const LS = 'elg_rappels';
const CFG = 'rappels';
const _lire = () => { try { const v = JSON.parse(localStorage.getItem(LS) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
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
return { autoFaitCoeur };
})();
const Pont = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const _depensesPret = env._depensesPret;
let _depenseAOuvrir = '';
const depensesOuvrir = (id) => {
    if (!_session()) return _non('session');
    if (!_droit('expenses')) return _non('droit');
    _depenseAOuvrir = String(id || '');
    return { ok: true, module: 'depenses' };
  };
const depensesAOuvrir = () => {
    if (!_session()) return _non('session');
    const id = _depenseAOuvrir; _depenseAOuvrir = '';
    return { ok: true, id };
  };
const _depensesGarde = async () => {
    if (!_session()) return _non('session');
    if (!_droit('expenses')) return _non('droit');
    if (!(await _depensesPret())) return _non('module_depenses');
    return null;
  };
const depensesDonnees = async (saisie) => {
    const g = await _depensesGarde(); if (g) return g;
    try { return Expenses._depensesDonnees(saisie || {}); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const depensesLire = async (id) => {
    const g = await _depensesGarde(); if (g) return g;
    return Expenses._depenseLire(String(id || ''));
  };
const _vehDep = () => (typeof Expenses !== 'undefined' && Expenses.getExpenses) ? Expenses.getExpenses() : [];
const _vehNomType = (k) => { const t = (Vehicules.TYPE_MAP || {})[k]; return t ? t.nom : ''; };
const vehiculesDonnees = async (annee) => {
    const g = await _depensesGarde(); if (g) return g;
    if (typeof Vehicules === 'undefined') return _non('indisponible');
    const A = String(parseInt(annee, 10) || new Date().getFullYear());
    // La clôture des odomètres au 31 décembre, rattrapée si l'année est finie (idempotente).
    try { if (Vehicules.cloturerAnneesCoeur) await Vehicules.cloturerAnneesCoeur(); } catch (e) {}
    const dep = _vehDep();
    const vs = Vehicules.getVehicules();
    const annees = new Set([A, String(new Date().getFullYear())]);
    Vehicules.getDeplacements().forEach((d) => { const y = String(d.date || '').slice(0, 4); if (/^\d{4}$/.test(y)) annees.add(y); });
    dep.filter((e) => e.category === 'vehicule').forEach((e) => { const y = String(e.date || '').slice(0, 4); if (/^\d{4}$/.test(y)) annees.add(y); });
    const peut = (geste) => (typeof Staff === 'undefined' || !Staff.can) ? true : !!Staff.can('expenses:' + geste);
    return {
      ok: true, annee: +A,
      annees: Array.from(annees).sort().reverse(),
      vehicules: vs.map((v) => {
        const o = Vehicules.odometreAnnee(v, A);
        return { id: v.id, nom: v.nom || '', marque: v.marque || '', modele: v.modele || '', annee: v.annee || '',
          plaque: v.plaque || '', acquisLe: v.acquisLe || '', odometreAcquis: v.odometreAcquis, retireLe: v.retireLe || '',
          odometreRetrait: v.odometreRetrait, notes: v.notes || '', enService: Vehicules.enService(v, A),
          // La DPA (2026-10-02) : les champs de la fiche, puis le tableau jusqu'à l'année.
          modeAcquisition: v.modeAcquisition || 'achat', prixAvantTaxes: v.prixAvantTaxes, taxesNonRecuperees: v.taxesNonRecuperees,
          classeDpa: v.classeDpa || '', classeDeduite: Vehicules.classeDpa(v), tourisme: v.tourisme !== false,
          zeroEmission: !!v.zeroEmission, miseEnService: v.miseEnService || '', prixDisposition: v.prixDisposition,
          plafondDpa: v.plafondDpa, dpaDemandee: v.dpaDemandee || {},
          // Tableau C (location) et le dernier odomètre connu (préremplit le départ d'un déplacement).
          prixDetailSuggere: v.prixDetailSuggere, dernierOdometre: Vehicules.dernierOdometre(v.id),
          releves: Vehicules.relevesOdometre ? Vehicules.relevesOdometre(v.id) : [],
          tableaux: Vehicules.tableauxBC(v, A, dep),
          dpa: (() => { const d = Vehicules.dpaCoeur(v, A); return { applicable: d.applicable, raison: d.raison || '',
            classe: d.classe || '', cout: d.cout || 0, plafond: d.plafond || null, miseEnService: d.miseEnService || '',
            lignes: d.lignes || [] }; })(),
          odometre: { debut: o.debut, fin: o.fin, km: o.km, source: o.source, manque: o.manque,
            saisi: (v.odometres || {})[A] || {} } };
      }),
      deplacements: Vehicules.getDeplacements().filter((d) => String(d.date || '').slice(0, 4) === A)
        .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || '')),
      changements: Vehicules.getChangements().slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')),
      depenses: dep.filter((e) => e.category === 'vehicule' && String(e.date || '').slice(0, 4) === A)
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
        .map((e) => { const p = Vehicules.partDepense(e);
          return { id: e.id, date: e.date || '', fournisseur: e.supplier || '', description: e.description || '',
            montant: +e.amount || 0, tps: +e.tps || 0, tvq: +e.tvq || 0, vehiculeId: e.vehiculeId || '',
            type: e.typeVehicule || '', typeNom: _vehNomType(e.typeVehicule), part: p.facteur, partEtablie: p.etablie,
            deductible: Math.round((+e.amount || 0) * p.facteur * 100) / 100 }; }),
      bilan: Vehicules.bilanCoeur(A, dep),
      types: Vehicules.TYPES.map((t) => ({ cle: t.cle, nom: t.nom, entiere: !!t.entiere })),
      raisons: Vehicules.RAISONS.map((r) => ({ cle: r.cle, nom: r.nom })),
      /* Les marques et modèles (2026-10-02) : la liste de base, et les années
         mises à jour depuis la NHTSA. La fenêtre choisit selon l'année du modèle. */
      catalogue: (() => { const c = Vehicules.getCatalogue();
        return { base: Vehicules.CATALOGUE_BASE, annees: c.annees || {}, maj: c.maj || '' }; })(),
      peutAjouter: peut('add'), peutModifier: peut('edit'), peutSupprimer: peut('delete'),
    };
  };
const _vehAppel = async (fn) => {
    const g = await _depensesGarde(); if (g) return g;
    if (typeof Vehicules === 'undefined') return _non('indisponible');
    let r;
    try { r = await fn(); } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
    if (r && r.ok) return { ok: true, id: r.entree ? r.entree.id : '' };
    const ko = _non((r && r.motif) || 'echec');
    ['deplacements', 'depenses', 'max'].forEach((k) => { if (r && r[k] != null) ko[k] = r[k]; });
    return ko;
  };
const vehiculesEcrire = (saisie) => _vehAppel(() => Vehicules.vehiculeEcrireCoeur(saisie || {}));
const vehiculesOdometre = (id, annee, saisie) => _vehAppel(() => Vehicules.odometreEcrireCoeur(id, annee, saisie || {}));
const vehiculesSupprimer = (id) => _vehAppel(() => Vehicules.vehiculeSupprimerCoeur(id, _vehDep()));
const vehiculesDeplacement = (saisie) => _vehAppel(() => Vehicules.deplacementEcrireCoeur(saisie || {}));
const vehiculesDeplacementOter = (id) => _vehAppel(() => Vehicules.deplacementSupprimerCoeur(id));
const vehiculesChangement = (saisie) => _vehAppel(() => Vehicules.changementEcrireCoeur(saisie || {}));
const vehiculesDpa = (id, annee, montant) => _vehAppel(() => Vehicules.dpaDemandeeEcrireCoeur(id, annee, montant));
const vehiculesCatalogue = async (annee) => {
    const g = await _depensesGarde(); if (g) return g;
    if (typeof Vehicules === 'undefined') return _non('indisponible');
    let r;
    try { r = await Vehicules.catalogueMajCoeur(annee); } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
    if (r && r.ok) return r;
    return _non((r && r.motif) || 'echec');
  };
const depensesTaxes = async (total) => {
    const g = await _depensesGarde(); if (g) return g;
    return Expenses._depenseTaxesCoeur(total);
  };
const depensesEnregistrer = async (saisie) => {
    const g = await _depensesGarde(); if (g) return g;
    const r = await Expenses._depenseEcrireCoeur(saisie || {});
    // Une dépense saisie ferme tout de suite le rappel « Saisir les dépenses » qui l'attendait.
    try { if (r && r.ok && typeof Rappels !== 'undefined' && Rappels.autoFaitCoeur) Rappels.autoFaitCoeur().catch(() => {}); } catch (e) {}
    return r;
  };
const depensesSupprimer = async (id) => {
    const g = await _depensesGarde(); if (g) return g;
    return Expenses._depenseSupprimerCoeur(String(id || ''));
  };
const depensesRecu = async (nom, image) => {
    const g = await _depensesGarde(); if (g) return g;
    return Expenses._depenseRecuCoeur(String(nom || ''), String(image || ''));
  };
const depensesRecuOuvrir = async (id) => {
    const g = await _depensesGarde(); if (g) return g;
    return Expenses._depenseRecuOuvrir(String(id || ''));
  };
const depensesConvertir = async (saisie) => {
    const g = await _depensesGarde(); if (g) return g;
    return Expenses._depenseConvertirCoeur(saisie || {});
  };
const depensesBrouillonLire = async () => {
    const g = await _depensesGarde(); if (g) return g;
    return Expenses._depenseBrouillonLire();
  };
const depensesBrouillonEcrire = async (champs) => {
    const g = await _depensesGarde(); if (g) return g;
    return Expenses._depenseBrouillonEcrire(champs || {});
  };
const depensesBrouillonJeter = async () => {
    const g = await _depensesGarde(); if (g) return g;
    return Expenses._depenseBrouillonJeter();
  };
const depensesAnnuaire = async (saisie) => {
    const g = await _depensesGarde(); if (g) return g;
    try { return Expenses._annuaireDonnees(saisie || {}); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const depensesAnnuaireEcrire = async (saisie) => {
    const g = await _depensesGarde(); if (g) return g;
    if (!_droit('expenses:edit')) return _non('droit');
    return Expenses._annuaireEcrireCoeur(saisie || {});
  };
const depensesAnnuaireRetirer = async (id) => {
    const g = await _depensesGarde(); if (g) return g;
    if (!_droit('expenses:edit')) return _non('droit');
    return Expenses._annuaireRetirerCoeur(String(id || ''));
  };
const depensesFacture = async (nom, fichier) => {
    const g = await _depensesGarde(); if (g) return g;
    return Expenses._depenseFactureCoeur(String(nom || ''), String(fichier || ''));
  };
return { depensesDonnees, depensesOuvrir, depensesAOuvrir, vehiculesDonnees, vehiculesEcrire, vehiculesOdometre, vehiculesSupprimer, vehiculesDeplacement, vehiculesDeplacementOter, vehiculesChangement, vehiculesDpa, vehiculesCatalogue, depensesLire, depensesTaxes, depensesEnregistrer, depensesSupprimer, depensesRecu, depensesRecuOuvrir, depensesFacture, depensesBrouillonLire, depensesBrouillonEcrire, depensesBrouillonJeter, depensesConvertir, depensesAnnuaire, depensesAnnuaireEcrire, depensesAnnuaireRetirer };
})();
return { Expenses, Vehicules, Rappels, Pont, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["add","delete","edit","expenses","expenses:add","expenses:delete","expenses:edit","photos"] };
};
