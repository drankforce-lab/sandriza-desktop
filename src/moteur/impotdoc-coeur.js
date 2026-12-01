'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/impotdoc.js) depuis tax.js, compta.js, expenses.js, vehicules.js, payments.js, grandlivre.js, admin.js, pont.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Staff, Toast, window, document, fetch, navigator, crypto, Date, Math, Intl, console, setTimeout } = env;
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
const DB = (() => {
const keys = { users:'elg_users', products:'elg_products', orders:'elg_orders', invoices:'elg_invoices', seq:'elg_seq', refunds:'elg_refunds', storeCredits:'elg_store_credits',
    // Corbeille des commandes supprimées (#113) — voir `deleteOrder`.
    ordersCorbeille:'elg_orders_corbeille' };
const get    = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const _sanitizeStockVal = v => typeof v === 'number' ? v
    : (v && typeof v === 'object') ? (Number(v.qty ?? v.quantity ?? v.value) || 0)
    : (parseInt(v, 10) || 0);
const _sanitizeStock = stock => {
    if (!stock || typeof stock !== 'object') return {};
    const clean = {};
    Object.keys(stock).forEach(k => { clean[k] = _sanitizeStockVal(stock[k]); });
    return clean;
  };
let _prives = [];
const getProducts    = () => {
    const base = get(keys.products);
    const tous = _prives.length ? base.concat(_prives.filter((x) => !base.some((p) => p.id === x.id))) : base;
    return tous.map(p => p.stock ? { ...p, stock: _sanitizeStock(p.stock) } : p);
  };
const getOrders      = () => get(keys.orders);
const getRefunds        = () => { try { return JSON.parse(localStorage.getItem(keys.refunds)) || []; } catch { return []; } };
return Object.assign({}, env.db, { getOrders, getProducts, getRefunds });
})();
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const Tax = (() => {
const _round = (n) => parseFloat((Math.round(((parseFloat(n) || 0) + Number.EPSILON) * 100) / 100).toFixed(2));
const linesForOrder = (order) => {
    if (order && Array.isArray(order.taxLines) && order.taxLines.length) return order.taxLines;
    const lines = [];
    if (order && (order.tps || 0) > 0) lines.push({ code: 'GST', name: 'TPS', rate: 0.05, remitTo: 'CRA', amount: _round(order.tps) });
    if (order && (order.tvq || 0) > 0) lines.push({ code: 'QST', name: 'TVQ', rate: 0.09975, remitTo: 'RQ', amount: _round(order.tvq) });
    return lines;
  };
const _bucket = (oOrR, codes) => _round(linesForOrder(oOrR).filter(l => codes.indexOf(l.code) !== -1).reduce((s, l) => s + (l.amount || 0), 0));
const gstHst = (o) => _bucket(o, ['GST', 'HST']);
const qst    = (o) => _bucket(o, ['QST']);
return { gstHst, qst };
})();
const Compta = (() => {
const _taxeNonRecup = (e) => {
    try { const c = (typeof Expenses !== 'undefined' && Expenses.CAT_MAP) ? Expenses.CAT_MAP[e.category] : null; return !!(c && c.taxes === false); }
    catch (x) { return false; }
  };
const rabaisDe = (o) => {
    if (!o) return 0;
    const d = parseFloat(o.discount);
    if (isFinite(d) && d !== 0) return d;
    /* ⚠ LE REPLI SERT AUX VIEILLES COMMANDES, PAS AUX NEUVES. Une commande
       d'avant le champ `discount` peut ne porter que le détail. On ne
       l'additionne QUE dans ce cas — jamais en même temps que `discount`, ce
       qui reproduirait exactement le défaut qu'on vient de corriger. */
    return (parseFloat(o.couponDiscount) || 0) + (parseFloat(o.autoDiscount) || 0);
  };
const venteNetteDe = (o) => (parseFloat(o && o.subtotal) || 0) - rabaisDe(o);
const _n    = (v) => { const x = parseFloat(v); return isFinite(x) ? x : 0; };
const _r2   = (v) => Math.round((_n(v) + Number.EPSILON) * 100) / 100;
const _an   = (iso) => String(iso || '').slice(0, 4);
const _mois = (iso) => { const m = parseInt(String(iso || '').slice(5, 7), 10); return (m >= 1 && m <= 12) ? m : 0; };
const _z12  = () => [0,0,0,0,0,0,0,0,0,0,0,0];
const estVente = (o) => !!o && o.status !== 'cancelled';
const resultatCoeur = (donnees) => {
    const d = donnees || {};
    /* ⚠ ON JETTE LES ENTRÉES VIDES AVANT DE COMPTER, et ce n'est pas de la
       prudence décorative : le banc a fait tomber tout le rapport avec UN seul
       `null` dans la liste des remboursements. Une exception ici ne vide pas la
       ligne fautive — elle vide l'écran entier, et l'utilisateur voit « Erreur
       inattendue » là où il attendait ses chiffres de l'année. Une donnée sale
       doit coûter sa propre ligne, jamais le rapport. */
    const commandes = (d.commandes || []).filter(estVente);
    const rembours  = (d.remboursements || []).filter(Boolean);
    const depenses  = (d.depenses || []).filter(Boolean);
    const couts     = d.coutParProduit || {};

    // ── 1. REVENUS ─────────────────────────────────────────────────────────
    let ventesBrutes = 0, rabais = 0, livraison = 0;
    commandes.forEach(o => {
      ventesBrutes += _n(o.subtotal);
      rabais       += rabaisDe(o);
      livraison    += _n(o.shippingCost);
    });

    /* ⚠⚠ LES RETOURS SE DÉDUISENT DU REVENU, ET C'EST NEUF. Le T2125 et le
       TP-80 actuels ne les soustraient NULLE PART : ils lisent les commandes et
       ignorent la table des remboursements. Une année avec beaucoup de retours
       y apparaît donc plus rentable qu'elle ne l'a été — et c'est le genre
       d'erreur qui se paie à la vérification, pas à la lecture.
       ⚠ On prend `subtotal` (marchandise, hors taxes) et `shippingRefund`
       séparément : les taxes remboursées ne sont pas une charge, elles
       retournent au fisc et se règlent dans la remise TPS/TVQ. */
    let retoursMarchandise = 0, retoursLivraison = 0;
    rembours.forEach(r => {
      retoursMarchandise += _n(r.subtotal);
      retoursLivraison   += _n(r.shippingRefund);
    });

    const ventesNettes = ventesBrutes - rabais - retoursMarchandise;
    const revenuTotal  = ventesNettes + livraison - retoursLivraison;

    // ── 2. COÛT DES MARCHANDISES VENDUES ───────────────────────────────────
    /* ⚠⚠ CALCULÉ SUR LES UNITÉS RÉELLEMENT VENDUES, PAS PAR L'INVENTAIRE. La
       méthode fiscale (stock d'ouverture + achats − stock de clôture) suppose
       un inventaire compté à deux dates ; le T2125 actuel laisse d'ailleurs la
       ligne 8519 en blanc, « À calculer ». Ici on multiplie chaque article
       vendu par son coût d'acquisition : c'est la seule méthode qui donne une
       MARGE PAR MOIS, et la marge par mois est ce qu'il a demandé.

       ⚠ ET ON COMPTE CE QU'ON NE SAIT PAS. Un produit sans `acquisitionCost`
       n'a pas un coût de zéro : il a un coût INCONNU, et le traiter comme zéro
       gonfle la marge en silence. On recense donc les unités sans coût pour que
       l'écran puisse dire « marge incomplète : 14 unités sans coût connu »
       plutôt que d'afficher un beau chiffre faux. */
    let coutMarchandises = 0, unitesVendues = 0, unitesSansCout = 0;
    const sansCoutNoms = new Set();
    const _passerItems = (items, signe) => {
      (items || []).forEach(it => {
        const q = _n(it.quantity) || 0;
        const c = couts[it.productId];
        unitesVendues += signe * q;
        if (c === undefined || c === null || !isFinite(parseFloat(c))) {
          if (signe > 0) { unitesSansCout += q; sansCoutNoms.add(String(it.name || it.productId || '?')); }
          return;
        }
        coutMarchandises += signe * q * _n(c);
      });
    };
    commandes.forEach(o => _passerItems(o.items, +1));
    /* ⚠ LA MARCHANDISE RENDUE RETIRE SON COÛT. Sans ça, une commande retournée
       laisserait son coût dans les charges alors que l'article est revenu sur
       la tablette : la marge de l'année baisserait pour une vente qui n'a pas
       eu lieu. */
    rembours.forEach(r => _passerItems(r.items, -1));

    // ── 3. CHARGES ─────────────────────────────────────────────────────────
    /* ⚠⚠ « ACHATS DE MARCHANDISE » EST ÉCARTÉ DES CHARGES, ET C'EST VOULU.
       La catégorie `stock` des Dépenses sert à remplir la ligne 8320 du T2125,
       qui fait partie du COÛT DES MARCHANDISES, pas des dépenses d'exploitation.
       Comme le coût des marchandises est déjà calculé ci-dessus par les unités
       vendues, additionner les deux compterait la même marchandise deux fois —
       une fois à l'achat, une fois à la vente. Elle est donc sortie des charges
       et rendue À PART (`achatsMarchandise`), pour que l'écran puisse la
       montrer sans la faire entrer dans le résultat. */
    const CAT_STOCK = 'stock';
    const parCategorie = {};
    const depensesMois = _z12();
    let depensesExploitation = 0, achatsMarchandise = 0, tpsPayee = 0, tvqPayee = 0;
    /* ⚠ MÊME RÈGLE QUE LE GRAND LIVRE (2026-10-11, phase C) : seule la part ADMISSIBLE de la taxe se récupère
       (Expenses.tpsAdmissible / tvqAdmissible : repas 50 %, part d'affaires, usage mixte, catégorie sans taxe
       récupérable) ; le reste fait partie du coût. Sans cela, le résultat et le grand livre divergeraient. */
    const _adm = (e) => {
      try {
        if (typeof Expenses !== 'undefined' && Expenses.tpsAdmissible && Expenses.tvqAdmissible) {
          return [Math.min(_n(e.tps), _n(Expenses.tpsAdmissible(e))), Math.min(_n(e.tvq), _n(Expenses.tvqAdmissible(e)))];
        }
      } catch (x) {}
      return _taxeNonRecup(e) ? [0, 0] : [_n(e.tps), _n(e.tvq)];
    };
    depenses.forEach(e => {
      const m = _mois(e.date);
      const [aTps, aTvq] = _adm(e);
      const montant = _n(e.amount) + (_n(e.tps) - aTps) + (_n(e.tvq) - aTvq);
      tpsPayee += aTps; tvqPayee += aTvq;
      if (e.category === CAT_STOCK) { achatsMarchandise += montant; return; }
      depensesExploitation += montant;
      parCategorie[e.category || 'autre'] = (parCategorie[e.category || 'autre'] || 0) + montant;
      if (m) depensesMois[m - 1] += montant;
    });

    const fraisPaiement = _n(d.fraisPaiement);
    const chargesTotal  = depensesExploitation + fraisPaiement;

    // ── 4. RÉSULTAT ────────────────────────────────────────────────────────
    const margeBrute  = revenuTotal - coutMarchandises;
    const resultatNet = margeBrute - chargesTotal;

    // ── 5. LA RÉPARTITION PAR MOIS ─────────────────────────────────────────
    /* Douze cases, toujours douze, même sur une année vide : un tableau qui
       change de longueur selon les données oblige chaque lecteur à se défendre,
       et un seul oubli dessine un graphique décalé d'un mois. */
    const revenuMois = _z12(), coutMois = _z12(), venteMois = _z12();
    const nbMois = _z12();
    commandes.forEach(o => {
      const m = _mois(o.createdAt); if (!m) return;
      venteMois[m - 1]  += venteNetteDe(o);
      revenuMois[m - 1] += venteNetteDe(o) + _n(o.shippingCost);
      nbMois[m - 1]     += 1;
      (o.items || []).forEach(it => {
        const c = couts[it.productId];
        if (c === undefined || c === null || !isFinite(parseFloat(c))) return;
        coutMois[m - 1] += (_n(it.quantity) || 0) * _n(c);
      });
    });
    rembours.forEach(r => {
      const m = _mois(r.createdAt); if (!m) return;
      venteMois[m - 1]  -= _n(r.subtotal);
      revenuMois[m - 1] -= _n(r.subtotal) + _n(r.shippingRefund);
      (r.items || []).forEach(it => {
        const c = couts[it.productId];
        if (c === undefined || c === null || !isFinite(parseFloat(c))) return;
        coutMois[m - 1] -= (_n(it.quantity) || 0) * _n(c);
      });
    });

    const mois = [];
    for (let i = 0; i < 12; i++) {
      mois.push({
        mois: i + 1,
        commandes: nbMois[i],
        ventesNettes: _r2(venteMois[i]),
        revenu: _r2(revenuMois[i]),
        coutMarchandises: _r2(coutMois[i]),
        margeBrute: _r2(revenuMois[i] - coutMois[i]),
        depenses: _r2(depensesMois[i]),
        resultat: _r2(revenuMois[i] - coutMois[i] - depensesMois[i]),
      });
    }

    return {
      annee: d.annee || null,
      nbCommandes: commandes.length,
      nbRemboursements: rembours.length,
      // Revenus
      ventesBrutes: _r2(ventesBrutes),
      rabais: _r2(rabais),
      retoursMarchandise: _r2(retoursMarchandise),
      ventesNettes: _r2(ventesNettes),
      livraison: _r2(livraison),
      retoursLivraison: _r2(retoursLivraison),
      revenuTotal: _r2(revenuTotal),
      // Coût des marchandises
      coutMarchandises: _r2(coutMarchandises),
      unitesVendues,
      unitesSansCout,
      produitsSansCout: [...sansCoutNoms].sort(),
      coutComplet: unitesSansCout === 0,
      margeBrute: _r2(margeBrute),
      margePct: revenuTotal > 0 ? _r2((margeBrute / revenuTotal) * 100) : null,
      // Charges
      depensesParCategorie: parCategorie,
      depensesExploitation: _r2(depensesExploitation),
      achatsMarchandise: _r2(achatsMarchandise),
      fraisPaiement: _r2(fraisPaiement),
      chargesTotal: _r2(chargesTotal),
      // Résultat
      resultatNet: _r2(resultatNet),
      // Taxes payées sur les achats (crédits) — pour la remise, pas pour le résultat
      tpsPayee: _r2(tpsPayee),
      tvqPayee: _r2(tvqPayee),
      mois,
    };
  };
const _coutParProduit = () => {
    const out = {};
    if (typeof DB === 'undefined' || !DB.getProducts) return out;
    DB.getProducts().forEach(p => {
      const c = parseFloat(p.acquisitionCost);
      if (isFinite(c) && c > 0) out[p.id] = c;
    });
    return out;
  };
const _assiette = (annee) => {
    const an = String(annee);
    const commandes = (typeof DB !== 'undefined' && DB.getOrders)
      ? DB.getOrders().filter(o => _an(o.createdAt) === an) : [];
    const remboursements = (typeof DB !== 'undefined' && DB.getRefunds)
      ? DB.getRefunds().filter(r => _an(r.createdAt) === an) : [];
    const depenses = (typeof Expenses !== 'undefined' && Expenses.getExpensesByYear)
      ? Expenses.getExpensesByYear(an) : [];
    /* ⚠ LES FRAIS D'ENCAISSEMENT VIENNENT D'UN CACHE, ET PEUVENT MANQUER.
       `getSquareSummary` rend `null` quand rien n'a été rapatrié pour l'année :
       ce n'est PAS zéro frais, c'est « on ne sait pas ». On le dit au lieu de
       poser 0, sinon le résultat net paraît meilleur qu'il n'est. */
    const sq = (typeof Payments !== 'undefined' && Payments.getSquareSummary)
      ? Payments.getSquareSummary(+annee) : null;
    return {
      annee: +annee, commandes, remboursements, depenses,
      coutParProduit: _coutParProduit(),
      fraisPaiement: sq ? sq.fees : 0,
      fraisConnus: !!sq,
    };
  };
const resultat = (annee) => {
    const a = _assiette(annee);
    const r = resultatCoeur(a);
    r.fraisConnus = a.fraisConnus;
    return r;
  };
return { rabaisDe, venteNetteDe, estVente, resultatCoeur };
})();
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
const totalTps = (y) => getExpensesByYear(y).reduce((s, e) => s + tpsAdmissible(e), 0);
const totalTvq = (y) => getExpensesByYear(y).reduce((s, e) => s + tvqAdmissible(e), 0);
const _duTrim = (y, q) => getExpensesByYear(y).filter((e) => {
    const m = parseInt(String(e.date || '').slice(5, 7), 10) - 1;
    return m >= q * 3 && m < q * 3 + 3;
  });
const totalTpsTrim = (y, q) => _duTrim(y, q).reduce((s, e) => s + tpsAdmissible(e), 0);
const totalTvqTrim = (y, q) => _duTrim(y, q).reduce((s, e) => s + tvqAdmissible(e), 0);
const sumByTaxLine = (y) => {
    const out = {};
    getExpensesByYear(y).forEach(e => {
      const line = (CAT_MAP[e.category] || {}).line || '9270';
      out[line] = (out[line] || 0) + montantDeductible(e);
    });
    return out;
  };
return { CATS, CAT_MAP, getExpenses, getExpensesByYear, sumByTaxLine, totalTps, totalTpsTrim, totalTvq, totalTvqTrim, tpsAdmissible, tvqAdmissible };
})();
const Vehicules = (() => {
const LS_V = 'elg_vehicules';
const LS_D = 'elg_deplacements';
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
const _lire = (k, defaut) => {
    try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? defaut : v; }
    catch (e) { return defaut; }
  };
const _r2 = (n) => Math.round((parseFloat(n) || 0) * 100) / 100;
const _km = (n) => { const v = parseFloat(n); return isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : null; };
const _an = (d) => String(d || '').slice(0, 4);
const _liste = (k) => { const v = _lire(k, []); return Array.isArray(v) ? v : []; };
const getVehicules = () => _liste(LS_V);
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
const _date = (d) => { const x = String(d || '').slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(x) && !isNaN(new Date(x + 'T12:00:00')) ? x : ''; };
return { bilanCoeur, dpaCoeur, partDepense };
})();
const Payments = (() => {
const _cacheKey        = yr => `elg_sq_pmts_${yr}`;
const _getHidden        = () => { try { return new Set(JSON.parse(localStorage.getItem('elg_sq_hidden_pmts')  || '[]')); } catch { return new Set(); } };
const _getCached = yr => {
    try {
      const raw = localStorage.getItem(_cacheKey(yr));
      const lu = raw ? JSON.parse(raw) : (_memCache[_cacheKey(yr)] || null);
      if (!lu) return null;
      const { data, ts } = lu;
      if (Date.now() - ts > 3_600_000) return null;
      const hidden = _getHidden();
      return hidden.size ? data.filter(p => !hidden.has(p.id)) : data;
    } catch { return null; }
  };
const _memCache = {};
const _fee = p =>
    (p.processing_fee || []).reduce((s, f) => s + Math.abs(f.amount_money?.amount || 0), 0);
const getSquareSummary = yr => {
    const cached = _getCached(yr);
    if (!cached?.length) return null;
    const gross = cached.reduce((s,p) => s + (p.total_money?.amount||0), 0) / 100;
    const fees  = cached.reduce((s,p) => s + _fee(p), 0) / 100;
    return { gross, fees, net: gross - fees, count: cached.length };
  };
return { getSquareSummary };
})();
const GrandLivre = (() => {
const _taxeNonRecup = (e) => {
    try { const c = (typeof Expenses !== 'undefined' && Expenses.CAT_MAP) ? Expenses.CAT_MAP[e.category] : null; return !!(c && c.taxes === false); }
    catch (x) { return false; }
  };
const LS_ECRITURES = 'elg_ecritures';
const _n   = (v) => { const x = parseFloat(v); return isFinite(x) ? x : 0; };
const _r2  = (v) => Math.round((_n(v) + Number.EPSILON) * 100) / 100;
const _an  = (iso) => String(iso || '').slice(0, 4);
const _jour = (iso) => String(iso || '').slice(0, 10);
const COMPTES_FIXES = [
    // ── ACTIF ──────────────────────────────────────────────────────────────
    { code: '1000', nom: 'Encaisse',                          type: 'actif',   sens: 'debit' },
    { code: '1200', nom: 'Stock de marchandises',             type: 'actif',   sens: 'debit' },
    { code: '1300', nom: 'TPS et TVQ à recevoir (CTI/RTI)',   type: 'actif',   sens: 'debit' },
    // ── PASSIF ─────────────────────────────────────────────────────────────
    { code: '2300', nom: 'TPS à remettre',                    type: 'passif',  sens: 'credit' },
    { code: '2310', nom: 'TVQ à remettre',                    type: 'passif',  sens: 'credit' },
    // ── CAPITAUX PROPRES ───────────────────────────────────────────────────
    /* ⚠ APPORTS ET RETRAITS SONT DEUX COMPTES, PAS UN SEUL SOLDE. Une
       entreprise individuelle n'a pas de salaire : le propriétaire RETIRE. Les
       confondre en un « capital » net empêche de répondre à la seule question
       qu'on pose à ce compte — « combien ai-je sorti de la boutique cette
       année ? » — qui est aussi celle du comptable. */
    { code: '3000', nom: 'Capital du propriétaire',           type: 'capitaux', sens: 'credit' },
    { code: '3100', nom: 'Apports du propriétaire',           type: 'capitaux', sens: 'credit' },
    { code: '3200', nom: 'Retraits du propriétaire',          type: 'capitaux', sens: 'debit'  },
    // ── PRODUITS ───────────────────────────────────────────────────────────
    { code: '4000', nom: 'Ventes de marchandises',            type: 'produit', sens: 'credit' },
    /* ⚠ RABAIS ET RETOURS SONT DES CONTRE-PRODUITS, PAS DES CHARGES. Ils
       DIMINUENT le chiffre d'affaires ; les poser en charges gonflerait à la
       fois le revenu et les dépenses du même montant. Le résultat serait juste,
       et les deux chiffres qu'il regarde tous les jours seraient faux. */
    { code: '4010', nom: 'Rabais accordés',                   type: 'produit', sens: 'debit'  },
    { code: '4020', nom: 'Retours et remboursements',         type: 'produit', sens: 'debit'  },
    { code: '4100', nom: 'Revenus de livraison',              type: 'produit', sens: 'credit' },
    // ── CHARGES qui ne viennent pas des dépenses saisies ───────────────────
    { code: '5000', nom: 'Coût des marchandises vendues',     type: 'charge',  sens: 'debit'  },
    { code: '5900', nom: 'Frais d’encaissement',              type: 'charge',  sens: 'debit'  },
  ];
const plan = () => {
    const out = COMPTES_FIXES.map(c => ({ ...c }));
    const cats = (typeof Expenses !== 'undefined' && Expenses.CATS) ? Expenses.CATS : [];
    cats.forEach(c => {
      if (c.key === 'stock') return;         // voir la note du plan : il va au 1200
      out.push({ code: 'CH-' + c.key, nom: c.label, type: 'charge', sens: 'debit', ligne: c.line });
    });
    return out;
  };
const _index = (p) => Object.fromEntries((p || plan()).map(c => [c.code, c]));
const compteDeCategorie = (cat) => (cat === 'stock') ? '1200' : ('CH-' + (cat || 'autre'));
const ecriture = (date, libelle, lignes, source, ref) => {
    const L = (lignes || [])
      .map(l => ({ compte: l.compte, debit: _r2(l.debit), credit: _r2(l.credit),
                   note: l.note || '' }))
      .filter(l => l.compte && (l.debit !== 0 || l.credit !== 0));
    const totalD = _r2(L.reduce((s, l) => s + l.debit, 0));
    const totalC = _r2(L.reduce((s, l) => s + l.credit, 0));
    if (!L.length) return null;
    if (totalD !== totalC) return { desequilibree: true, date, libelle, lignes: L, totalD, totalC, source, ref };
    return { date, libelle, lignes: L, total: totalD, source, ref };
  };
const ecrituresDeriveesCoeur = (donnees) => {
    const d = donnees || {};
    const couts = d.coutParProduit || {};
    const ecritures = [];
    const refus = [];
    let unitesSansCout = 0;
    const sansCoutNoms = new Set();
    const ecartsTotal = [];

    /* ⚠ LE FILTRE DES VENTES EST CELUI DE `Compta`, DEMANDÉ À `Compta`. Une
       commande annulée n'est pas une vente — et si un jour cette règle change,
       elle doit changer à UN endroit. Sans `Compta`, on se rabat sur la même
       condition écrite ici, et on le dit dans les avertissements : mieux vaut
       un livre qui prévient qu'un livre qui se tait. */
    const _estVente = (typeof Compta !== 'undefined' && Compta.estVente)
      ? Compta.estVente : (o => !!o && o.status !== 'cancelled');
    const _rabaisDe = (typeof Compta !== 'undefined' && Compta.rabaisDe)
      ? Compta.rabaisDe : (o => _n(o && o.discount));

    const commandes = (d.commandes || []).filter(Boolean).filter(_estVente);
    const rembours  = (d.remboursements || []).filter(Boolean);
    const depenses  = (d.depenses || []).filter(Boolean);

    const _pousser = (e) => {
      if (!e) return;
      if (e.desequilibree) { refus.push(e); return; }
      ecritures.push(e);
    };

    /* ── 1. LES VENTES ────────────────────────────────────────────────────
       ⚠⚠ L'ENCAISSE EST CALCULÉE, PAS LUE — ET C'EST VOLONTAIRE.
       On aurait pu débiter l'encaisse de `o.total`, le montant réellement
       facturé. Mais `total` est arrondi séparément par la caisse : sur
       certaines commandes il diffère d'un ou deux cents de la somme de ses
       propres composantes, et une écriture bâtie dessus serait déséquilibrée.
       Un livre qui refuse une commande sur un cent d'arrondi est inutilisable ;
       un livre qui accepte un déséquilibre est faux.
       ➡ On équilibre PAR CONSTRUCTION, et on relève l'écart avec le total
         enregistré dans `ecartsTotal` — l'écran peut le montrer, mais aucune
         balance n'en dépend. */
    commandes.forEach(o => {
      const marchandise = _n(o.subtotal);
      const rabais      = _rabaisDe(o);
      const livraison   = _n(o.shippingCost);
      const tps         = _n(o.tps);
      const tvq         = _n(o.tvq);
      const encaisse    = _r2(marchandise - rabais + livraison + tps + tvq);
      const numero      = o.orderNumber || o.id || '?';

      _pousser(ecriture(_jour(o.createdAt), 'Vente ' + numero, [
        { compte: '1000', debit: encaisse,    credit: 0 },
        { compte: '4000', debit: 0,           credit: marchandise },
        { compte: '4010', debit: rabais,      credit: 0 },
        { compte: '4100', debit: 0,           credit: livraison },
        { compte: '2300', debit: 0,           credit: tps },
        { compte: '2310', debit: 0,           credit: tvq },
      ], 'vente', o.id));

      const tEnr = _n(o.total);
      if (tEnr !== 0 && _r2(tEnr) !== encaisse) {
        ecartsTotal.push({ type: 'commande', ref: numero,
          enregistre: _r2(tEnr), recompose: encaisse, ecart: _r2(tEnr - encaisse) });
      }

      /* ── LE COÛT DE CE QUI VIENT DE SORTIR DE LA TABLETTE ───────────────
         ⚠ SEULEMENT LES UNITÉS DONT LE COÛT EST CONNU. Un produit sans
         `acquisitionCost` n'a pas un coût de zéro : il a un coût INCONNU. Le
         traiter comme zéro sortirait de la marchandise du stock pour rien et
         gonflerait la marge en silence — c'est la même règle que la phase 1, et
         c'est elle qui fait dire au livre « incomplet » plutôt qu'un beau
         chiffre faux. */
      let cout = 0;
      (o.items || []).forEach(it => {
        const q = _n(it.quantity) || 0;
        const c = couts[it.productId];
        if (c === undefined || c === null || !isFinite(parseFloat(c))) {
          unitesSansCout += q; sansCoutNoms.add(String(it.name || it.productId || '?')); return;
        }
        cout += q * _n(c);
      });
      if (_r2(cout) !== 0) {
        _pousser(ecriture(_jour(o.createdAt), 'Coût des marchandises — ' + numero, [
          { compte: '5000', debit: _r2(cout), credit: 0 },
          { compte: '1200', debit: 0,         credit: _r2(cout) },
        ], 'cmv', o.id));
      }
    });

    /* ── 2. LES REMBOURSEMENTS ────────────────────────────────────────────
       L'inverse exact d'une vente, et il faut le voir comme ça : la marchandise
       revient au stock, la taxe retourne au fisc, l'encaisse sort.
       ⚠ LE RETOUR N'EST PAS UN RABAIS. Deux comptes distincts (4020 et 4010) :
       un rabais est une décision commerciale au moment de la vente, un retour
       est une vente qui n'a pas tenu. Les mêler empêcherait de répondre à « est-
       ce que je remise trop, ou est-ce que mes articles reviennent ? » */
    rembours.forEach(r => {
      const marchandise = _n(r.subtotal);
      const livraison   = _n(r.shippingRefund);
      const tps         = _n(r.tps);
      const tvq         = _n(r.tvq);
      const sortie      = _r2(marchandise + livraison + tps + tvq);
      const numero      = r.orderNumber || r.id || '?';

      _pousser(ecriture(_jour(r.createdAt), 'Remboursement ' + numero, [
        { compte: '4020', debit: marchandise, credit: 0 },
        { compte: '4100', debit: livraison,   credit: 0 },
        { compte: '2300', debit: tps,         credit: 0 },
        { compte: '2310', debit: tvq,         credit: 0 },
        { compte: '1000', debit: 0,           credit: sortie },
      ], 'remboursement', r.id));

      let cout = 0;
      (r.items || []).forEach(it => {
        const q = _n(it.quantity) || 0;
        const c = couts[it.productId];
        if (c === undefined || c === null || !isFinite(parseFloat(c))) return;
        cout += q * _n(c);
      });
      if (_r2(cout) !== 0) {
        _pousser(ecriture(_jour(r.createdAt), 'Retour au stock — ' + numero, [
          { compte: '1200', debit: _r2(cout), credit: 0 },
          { compte: '5000', debit: 0,         credit: _r2(cout) },
        ], 'cmv-retour', r.id));
      }
    });

    /* ── 3. LES DÉPENSES ──────────────────────────────────────────────────
       ⚠ LA TAXE PAYÉE N'EST PAS UNE CHARGE : c'est une créance sur le fisc
       (CTI/RTI), donc un ACTIF. La passer en charge gonflerait les dépenses de
       près de 15 % et ferait payer deux fois une taxe qu'on récupère. */
    /* ⚠⚠ 1300 = CE QUI SERA RÉCLAMÉ, PAS CE QUI A ÉTÉ PAYÉ (2026-10-11, phase C). Le livre posait en créance
       TOUTE la TPS/TVQ d'une dépense ; les remises trimestrielles (lignes 106/206) n'en réclament que la part
       ADMISSIBLE (repas 50 %, part d'affaires du véhicule, usage mixte — Expenses.tpsAdmissible). L'écart
       restait au bilan comme une créance que personne ne toucherait jamais. La part non admissible fait
       désormais partie du COÛT de la dépense ; 1300 retombe au cent sur les CTI/RTI déclarés. */
    const _admis = (e, tps, tvq) => {
      try {
        if (typeof Expenses !== 'undefined' && Expenses.tpsAdmissible && Expenses.tvqAdmissible) return _r2(Expenses.tpsAdmissible(e) + Expenses.tvqAdmissible(e));
      } catch (x) {}
      return _taxeNonRecup(e) ? 0 : _r2(tps + tvq);
    };
    depenses.forEach(e => {
      const tps = _n(e.tps), tvq = _n(e.tvq);
      const recup = Math.min(_admis(e, tps, tvq), _r2(tps + tvq));
      const montant = _r2(_n(e.amount) + _r2(tps + tvq) - recup);
      const sortie = _r2(_n(e.amount) + tps + tvq);
      const compte = compteDeCategorie(e.category);
      const quoi = (e.category === 'stock') ? 'Achat de marchandise' : 'Dépense';
      _pousser(ecriture(_jour(e.date), quoi + ' — ' + (e.supplier || e.description || e.category || '?'), [
        { compte,  debit: montant,        credit: 0 },
        { compte: '1300', debit: recup, credit: 0 },
        { compte: '1000', debit: 0,       credit: sortie },
      ], 'depense', e.id));
    });

    /* ── 4. LES FRAIS D'ENCAISSEMENT ──────────────────────────────────────
       ⚠⚠ UNE SEULE ÉCRITURE, AU 31 DÉCEMBRE, ET IL FAUT LE DIRE À L'ÉCRAN.
       Le résumé de l'encaisseur est ANNUEL (`Payments.getSquareSummary`) : on
       n'a pas la date de chaque frais. Les étaler sur douze mois serait
       inventer une répartition ; les dater du 31 décembre est faux d'une date
       et vrai d'un montant, ce qui est le moindre mal — à condition de ne pas
       le cacher. `avertissements` le porte.
       ⚠ ET SI L'ANNÉE N'A RIEN RAPATRIÉ (`fraisConnus` faux), ON N'ÉCRIT RIEN :
       zéro frais et « on ne sait pas » ne sont pas la même chose, et poser zéro
       rendrait le résultat meilleur qu'il n'est. */
    const frais = _n(d.fraisPaiement);
    if (d.fraisConnus && _r2(frais) !== 0) {
      _pousser(ecriture(String(d.annee || '') + '-12-31', 'Frais d’encaissement de l’exercice', [
        { compte: '5900', debit: _r2(frais), credit: 0 },
        { compte: '1000', debit: 0,          credit: _r2(frais) },
      ], 'frais', 'frais-' + (d.annee || '')));
    }

    return {
      ecritures, refus,
      unitesSansCout,
      produitsSansCout: [...sansCoutNoms].sort(),
      ecartsTotal,
      fraisConnus: !!d.fraisConnus,
    };
  };
const _toutesManuelles = () => {
    try { const a = JSON.parse(localStorage.getItem(LS_ECRITURES) || '[]'); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  };
const manuellesDeLAnnee = (annee) => _toutesManuelles()
    .filter(e => e && _an(e.date) === String(annee))
    .map(e => ecriture(_jour(e.date), e.libelle, e.lignes, 'manuelle', e.id))
    .filter(Boolean);
const grandLivreCoeur = (ecritures, comptes) => {
    const p = comptes || plan();
    const idx = _index(p);
    const par = {};
    p.forEach(c => { par[c.code] = { compte: c, mouvements: [], debit: 0, credit: 0 }; });
    (ecritures || []).forEach(e => {
      (e.lignes || []).forEach(l => {
        const b = par[l.compte];
        /* ⚠⚠ UNE LIGNE SUR UN COMPTE ABSENT DU PLAN NE SE JETTE PAS EN SILENCE.
           Elle le faisait — « compte inconnu : ignoré » — et le banc l'a
           attrapé en provoquant une panne : en détournant les achats de
           marchandise vers un compte de charge qui n'existe pas, la ligne
           disparaissait, les charges ne montaient pas, et le rapprochement
           restait VERT sur un livre amputé. Une écriture partiellement avalée
           est pire qu'une écriture refusée : elle déséquilibre le livre sans
           que rien ne le dise.
           ➡ On les compte (voir `lignesHorsPlan`), et `livreCoeur` le signale. */
        if (!b) return;
        b.mouvements.push({ date: e.date, libelle: e.libelle, debit: l.debit, credit: l.credit, source: e.source });
        b.debit  += l.debit;
        b.credit += l.credit;
      });
    });
    /* ⚠⚠ LE SOLDE SE LIT DANS LE SENS DE LA CATÉGORIE, PAS DANS CELUI DU COMPTE
       — ET C'EST LE BANC QUI M'A REPRIS.
       Premier jet : `solde = (sens === 'credit') ? crédit − débit : débit − crédit`,
       c'est-à-dire « le sens naturel de CE compte ». Ça se lit bien pour un
       compte ordinaire, et c'est FAUX pour un contre-compte. « Rabais
       accordés » est un compte de PRODUIT dont le sens naturel est le DÉBIT :
       il rendait +20 là où il doit rendre −20, et le revenu du livre montait à
       485 $ au lieu de 245 $. Le résultat NET, lui, restait juste — le rabais
       se compensant ailleurs — donc rien n'aurait crié.
       ➡ Le même piège pour « Retraits du propriétaire » : un compte de capitaux
         au sens débit, qui aurait AUGMENTÉ les capitaux propres à chaque retrait.
       ⚠ On somme donc par CATÉGORIE : actif et charge se lisent au débit, tout
       le reste au crédit. `sens` reste dans le plan comme le sens ATTENDU d'un
       compte — une aide à la saisie, plus jamais une règle de calcul.
       ⚠ Et c'est exactement pourquoi l'acte ④ du banc compare les PRODUITS et
       pas seulement le résultat net : une faute qui se compense ne se voit que
       si on regarde les deux chiffres qu'on lit tous les jours. */
    const signe = (type) => (type === 'actif' || type === 'charge') ? 1 : -1;
    return Object.values(par).map(b => ({
      code: b.compte.code, nom: b.compte.nom, type: b.compte.type,
      ligne: b.compte.ligne || null,
      sensAttendu: b.compte.sens,
      debit: _r2(b.debit), credit: _r2(b.credit),
      solde: _r2(signe(b.compte.type) * (b.debit - b.credit)),
      mouvements: b.mouvements.sort((x, y) => String(x.date).localeCompare(String(y.date))),
    }));
  };
const lignesHorsPlan = (ecritures, comptes) => {
    const idx = _index(comptes || plan());
    const out = [];
    (ecritures || []).forEach(e => {
      (e.lignes || []).forEach(l => {
        if (!idx[l.compte]) out.push({ date: e.date, libelle: e.libelle, compte: l.compte,
                                       debit: l.debit, credit: l.credit, source: e.source });
      });
    });
    return out;
  };
const balanceCoeur = (livre) => {
    const lignes = (livre || []).filter(c => c.debit !== 0 || c.credit !== 0)
      .map(c => ({ code: c.code, nom: c.nom, type: c.type, debit: c.debit, credit: c.credit, solde: c.solde }));
    const totalDebit  = _r2(lignes.reduce((s, c) => s + c.debit, 0));
    const totalCredit = _r2(lignes.reduce((s, c) => s + c.credit, 0));
    return { lignes, totalDebit, totalCredit, ecart: _r2(totalDebit - totalCredit),
             equilibree: totalDebit === totalCredit };
  };
const resultatDuLivre = (livre) => {
    const somme = (t) => _r2((livre || []).filter(c => c.type === t)
      .reduce((s, c) => s + c.solde, 0));
    const produits = somme('produit');
    const charges  = somme('charge');
    return { produits, charges, resultatNet: _r2(produits - charges) };
  };
const bilanCoeur = (livre) => {
    const par = (t) => (livre || []).filter(c => c.type === t && c.solde !== 0)
      .map(c => ({ code: c.code, nom: c.nom, solde: c.solde }));
    const somme = (a) => _r2(a.reduce((s, c) => s + c.solde, 0));
    const actif    = par('actif');
    const passif   = par('passif');
    const capitaux = par('capitaux');
    const r = resultatDuLivre(livre);
    const totalActif    = somme(actif);
    const totalPassif   = somme(passif);
    const totalCapitaux = _r2(somme(capitaux) + r.resultatNet);
    const ecart = _r2(totalActif - (totalPassif + totalCapitaux));
    /* ⚠ LES DEUX SIGNES QUE LES SOLDES D'OUVERTURE MANQUENT — mesurés, pas
       supposés. Une encaisse négative n'existe pas dans une boutique qui paie
       ses fournisseurs : elle dit qu'on a compté les sorties sans jamais compter
       ce qu'il y avait au départ. Et aucun mouvement au capital dit que
       l'écriture d'ouverture n'a jamais été passée. */
    const encaisse = (livre || []).find(c => c.code === '1000');
    const capital  = (livre || []).find(c => c.code === '3000');
    return {
      actif, passif, capitaux,
      resultatExercice: r.resultatNet,
      totalActif, totalPassif, totalCapitaux,
      ecart, equilibre: ecart === 0,
      sansOuverture: !capital || (capital.debit === 0 && capital.credit === 0),
      encaisseNegative: !!encaisse && encaisse.solde < 0,
      encaisse: encaisse ? encaisse.solde : 0,
    };
  };
const rapprochement = (livre, resultatCompta, ecrituresManuelles) => {
    const duLivre = resultatDuLivre(livre);
    /* L'effet des écritures manuelles sur le RÉSULTAT (pas sur le bilan) : un
       amortissement ou une paie changent le résultat du livre sans que `Compta`
       en sache rien. On l'isole pour comparer ce qui est comparable. */
    const idx = _index();
    let effetManuel = 0;
    (ecrituresManuelles || []).forEach(e => {
      (e.lignes || []).forEach(l => {
        const c = idx[l.compte]; if (!c) return;
        if (c.type === 'produit') effetManuel += _r2(l.credit - l.debit);
        if (c.type === 'charge')  effetManuel -= _r2(l.debit - l.credit);
      });
    });
    effetManuel = _r2(effetManuel);
    const attendu = resultatCompta === null || resultatCompta === undefined
      ? null : _r2(_n(resultatCompta) + effetManuel);
    const ecart = attendu === null ? null : _r2(duLivre.resultatNet - attendu);
    return {
      resultatDuLivre: duLivre.resultatNet,
      resultatDeCompta: resultatCompta === null || resultatCompta === undefined ? null : _r2(resultatCompta),
      effetManuel, attendu, ecart,
      concorde: ecart === 0,
    };
  };
const IGRF_NOMS = {
    '1001': ['Encaisse', 'Cash'],
    '1066': ['Taxes à recevoir (CTI/RTI)', 'Taxes receivable'],
    '1121': ['Stock de marchandises destinées à la revente', 'Inventory of goods for sale'],
    '2599': ['Total de l’actif', 'Total assets'],
    '2680': ['Taxes à payer (TPS/TVQ)', 'Taxes payable'],
    '3499': ['Total du passif', 'Total liabilities'],
    '3551': ['Capital du propriétaire — début', 'General partners\' capital beginning balance'],
    '3552': ['Bénéfice net (perte) du propriétaire', 'General partners\' net income (loss)'],
    '3553': ['Retraits du propriétaire', 'General partners\' drawings'],
    '3554': ['Apports du propriétaire', 'General partners\' contributions during the fiscal period'],
    '3560': ['Capital du propriétaire — fin', 'General partners\' capital ending balance'],
    '3575': ['Total du capital', 'Total partners\' capital'],
    '3585': ['Total du passif et du capital', 'Total liabilities and partners\' capital'],
    '8000': ['Ventes nettes de biens et de services', 'Trade sales of goods and services'],
    '8089': ['Total des ventes de biens et de services', 'Total sales of goods and services'],
    '8299': ['Total des revenus', 'Total revenue'],
    '8518': ['Coût des ventes', 'Cost of sales'],
    '8519': ['Bénéfice brut (perte brute)', 'Gross profit/loss'],
    '8521': ['Publicité', 'Advertising'],
    '8523': ['Repas et frais de représentation', 'Meals and entertainment'],
    '8590': ['Créances irrécouvrables', 'Bad debt expense'],
    '8690': ['Assurances', 'Insurance'],
    '8710': ['Intérêts et frais bancaires', 'Interest and bank charges'],
    '8715': ['Frais bancaires (frais d’encaissement)', 'Bank charges'],
    '8760': ['Taxes d’affaires, permis et cotisations', 'Business taxes, licences and memberships'],
    '8810': ['Frais de bureau', 'Office expenses'],
    '8811': ['Papeterie et fournitures', 'Office stationery and supplies'],
    '8860': ['Honoraires professionnels', 'Professional fees'],
    '8871': ['Frais de gestion et d’administration', 'Management and administration fees'],
    '8910': ['Loyer', 'Rental'],
    '8960': ['Réparations et entretien', 'Repairs and maintenance'],
    '9060': ['Salaires et traitements', 'Salaries and wages'],
    '9200': ['Frais de déplacement', 'Travel expenses'],
    '9220': ['Services publics', 'Utilities'],
    '9270': ['Autres charges', 'Other expenses'],
    '9275': ['Livraison, transport et messagerie', 'Delivery, shipping and postage'],
    '9281': ['Frais de véhicule', 'Vehicle expenses'],
    '9367': ['Total des charges d’exploitation', 'Total operating expenses'],
    '9368': ['Total des dépenses', 'Total expenses'],
    '9999': ['Bénéfice net (perte nette) après impôts', 'Net income/loss after taxes and extraordinary items'],
  };
const IGRF_FIXES = {
    '1000': '1001', '1200': '1121', '1300': '1066',
    '2300': '2680', '2310': '2680',
    '3000': '3551', '3100': '3554', '3200': '3553',
    '4000': '8000', '4010': '8000', '4020': '8000', '4100': '8000',
    '5000': '8518', '5900': '8715',
  };
const IGRF_CATEGORIES = {
    pub: '8521', repas: '8523', creances: '8590', assurance: '8690', interets: '8710',
    permis: '8760', bureau: '8810', emballage: '8811', honoraires: '8860', gestion: '8871',
    loyer: '8910', entretien: '8960', salaires: '9060', deplacement: '9200', telecom: '9220',
    livraison: '9275', vehicule: '9281', web: '9270', autre: '9270',
  };
const IGRF_A_RECLASSER = { domicile: 'Bureau à domicile : ligne fiscale 9945 (T2125/TP-80), sans code IGRF — rangé en 9270, à reclasser par le comptable.' };
const codeIgrf = (compte) => {
    if (!compte) return null;
    if (IGRF_FIXES[compte.code]) return IGRF_FIXES[compte.code];
    if (compte.type === 'charge' && String(compte.code).indexOf('CH-') === 0) {
      return IGRF_CATEGORIES[compte.code.slice(3)] || '9270';
    }
    return null;
  };
const igrfCoeur = (livre) => {
    const par = {};          // code -> { montant, comptes: [] }
    const aReclasser = [];
    const nonClasses = [];
    (livre || []).forEach(c => {
      if (c.debit === 0 && c.credit === 0) return;
      const code = codeIgrf(c);
      if (!code) { nonClasses.push({ code: c.code, nom: c.nom, solde: c.solde }); return; }
      if (c.type === 'charge' && String(c.code).indexOf('CH-') === 0) {
        const cle = c.code.slice(3);
        if (IGRF_A_RECLASSER[cle]) aReclasser.push({ compte: c.code, nom: c.nom, igrf: code, montant: c.solde, motif: IGRF_A_RECLASSER[cle] });
        else if (!IGRF_CATEGORIES[cle]) aReclasser.push({ compte: c.code, nom: c.nom, igrf: code, montant: c.solde,
          motif: 'Catégorie sans code IGRF connu — rangée en 9270, à confirmer.' });
      }
      const b = par[code] || (par[code] = { montant: 0, comptes: [] });
      /* Le solde du livre est DÉJÀ dans le sens de sa catégorie (actif et charge
         au débit, le reste au crédit) : un retrait sort négatif, un rabais aussi.
         On additionne donc tel quel. */
      b.montant = _r2(b.montant + c.solde);
      b.comptes.push(c.code + ' ' + c.nom);
    });
    const m = (code) => par[code] ? par[code].montant : 0;

    const res = resultatDuLivre(livre);
    const v8000 = m('8000');
    const v8518 = m('8518');
    const chargesExpl = Object.keys(par).filter(k => +k >= 8520 && +k <= 9366).sort();
    const v9367 = _r2(chargesExpl.reduce((s, k) => s + m(k), 0));
    const v9368 = _r2(v8518 + v9367);
    const v9999 = _r2(v8000 - v9368);

    const v2599 = _r2(m('1001') + m('1066') + m('1121'));
    const v3499 = _r2(m('2680'));
    const v3560 = _r2(m('3551') + v9999 + m('3553') + m('3554'));

    const L = (code, montant, total) => ({ code, nom: IGRF_NOMS[code][0], nomEn: IGRF_NOMS[code][1],
      montant: _r2(montant), total: !!total, comptes: par[code] ? par[code].comptes : [] });
    const garder = (code) => par[code] && par[code].montant !== 0;
    const bilan = []
      .concat(['1001', '1066', '1121'].filter(garder).map(k => L(k, m(k))))
      .concat([L('2599', v2599, true)])
      .concat(garder('2680') ? [L('2680', m('2680'))] : [])
      .concat([L('3499', v3499, true)])
      .concat(['3551'].filter(garder).map(k => L(k, m(k))))
      .concat([L('3552', v9999)])
      .concat(['3553', '3554'].filter(garder).map(k => L(k, m(k))))
      .concat([L('3560', v3560, true), L('3575', v3560, true), L('3585', _r2(v3499 + v3560), true)]);
    const resultats = []
      .concat([L('8000', v8000), L('8089', v8000, true), L('8299', v8000, true)])
      .concat([L('8518', v8518), L('8519', _r2(v8000 - v8518), true)])
      .concat(chargesExpl.filter(garder).map(k => L(k, m(k))))
      .concat([L('9367', v9367, true), L('9368', v9368, true), L('9999', v9999, true)]);

    /* ⚠ LES DEUX INVARIANTS. Le premier relie l'IGRF au livre (même résultat
       par deux additions différentes) ; le second est l'équation du bilan sous
       ses codes. Un compte oublié par la table ferait mentir l'un des deux. */
    const controles = {
      resultat: { igrf: v9999, livre: res.resultatNet, concorde: v9999 === res.resultatNet },
      bilan: { actif: v2599, passifEtCapital: _r2(v3499 + v3560), concorde: v2599 === _r2(v3499 + v3560) },
    };
    return { bilan, resultats, controles, aReclasser, nonClasses,
             ok: controles.resultat.concorde && controles.bilan.concorde && !nonClasses.length };
  };
const _q = (v) => '"' + String(v == null ? '' : v).split('"').join('""') + '"';
const igrfCsv = (igrf, annee) => {
    const t = [['Section', 'Code IGRF / GIFI code', 'Libellé', 'Description', 'Montant / Amount', 'Comptes du livre / Ledger accounts']];
    (igrf.bilan || []).forEach(l => t.push(['Bilan / Balance sheet', l.code, l.nom, l.nomEn, l.montant.toFixed(2), l.comptes.join(' | ')]));
    (igrf.resultats || []).forEach(l => t.push(['Résultats / Income statement', l.code, l.nom, l.nomEn, l.montant.toFixed(2), l.comptes.join(' | ')]));
    return '﻿' + t.map(r => r.map(_q).join(',')).join('\r\n') + '\r\n';
  };
const igrfImport = (igrf) => (igrf.bilan || []).concat(igrf.resultats || [])
    .map(l => l.code + ',' + l.montant.toFixed(2)).join('\r\n') + '\r\n';
const _assiette = (annee) => {
    const an = String(annee);
    const commandes = (typeof DB !== 'undefined' && DB.getOrders)
      ? DB.getOrders().filter(o => _an(o.createdAt) === an) : [];
    const remboursements = (typeof DB !== 'undefined' && DB.getRefunds)
      ? DB.getRefunds().filter(r => _an(r.createdAt) === an) : [];
    const depenses = (typeof Expenses !== 'undefined' && Expenses.getExpensesByYear)
      ? Expenses.getExpensesByYear(an) : [];
    const coutParProduit = {};
    if (typeof DB !== 'undefined' && DB.getProducts) {
      DB.getProducts().forEach(p => {
        const c = parseFloat(p.acquisitionCost);
        if (isFinite(c) && c > 0) coutParProduit[p.id] = c;
      });
    }
    const sq = (typeof Payments !== 'undefined' && Payments.getSquareSummary)
      ? Payments.getSquareSummary(+annee) : null;
    return { annee: +annee, commandes, remboursements, depenses, coutParProduit,
             fraisPaiement: sq ? sq.fees : 0, fraisConnus: !!sq };
  };
const livreCoeur = (demande) => {
    const q = demande || {};
    const annee = (() => {
      const a = parseInt(q.annee, 10);
      return (a >= 2000 && a <= 2100) ? a : new Date().getFullYear();
    })();

    const assiette = _assiette(annee);
    const derive   = ecrituresDeriveesCoeur(assiette);
    const manuelles = manuellesDeLAnnee(annee);
    const ecritures = derive.ecritures.concat(manuelles)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));

    const comptes = plan();
    const livre   = grandLivreCoeur(ecritures, comptes);
    const horsPlan = lignesHorsPlan(ecritures, comptes);
    const balance = balanceCoeur(livre);
    const bilan   = bilanCoeur(livre);

    /* ⚠ LE RÉSULTAT DE `Compta` EST DEMANDÉ À `Compta`, PAS REFAIT. S'il manque,
       on rend le livre quand même et on dit que le rapprochement n'a pas pu se
       faire — un livre sans son contrôle vaut mieux qu'un écran vide, à
       condition de ne pas faire passer l'un pour l'autre. */
    const resCompta = (typeof Compta !== 'undefined' && Compta.resultatCoeur)
      ? Compta.resultatCoeur(assiette).resultatNet : null;
    const rappro = rapprochement(livre, resCompta, manuelles);

    const avertissements = [];
    if (!balance.equilibree) avertissements.push({ code: 'balance-desequilibree', ecart: balance.ecart });
    if (horsPlan.length) avertissements.push({ code: 'lignes-hors-plan', nombre: horsPlan.length, exemples: horsPlan.slice(0, 5) });
    if (derive.refus.length)  avertissements.push({ code: 'ecritures-refusees', nombre: derive.refus.length });
    if (derive.unitesSansCout > 0) avertissements.push({ code: 'cout-inconnu',
      nombre: derive.unitesSansCout, produits: derive.produitsSansCout.slice(0, 8) });
    if (!derive.fraisConnus) avertissements.push({ code: 'frais-inconnus', annee });
    else if (derive.ecritures.some(e => e.source === 'frais')) avertissements.push({ code: 'frais-au-31-decembre', annee });
    if (derive.ecartsTotal.length) avertissements.push({ code: 'ecarts-de-total', nombre: derive.ecartsTotal.length,
      exemples: derive.ecartsTotal.slice(0, 5) });
    /* ⚠ L'ÉCART DU BILAN EST UN INVARIANT, PAS UNE NOUVELLE. S'il n'est pas nul,
       une écriture bancale a franchi la fabrique : c'est grave, et ça se dit
       autrement qu'un manque de soldes d'ouverture. */
    if (!bilan.equilibre) avertissements.push({ code: 'bilan-desequilibre', ecart: bilan.ecart });
    if (bilan.sansOuverture) avertissements.push({ code: 'sans-solde-ouverture',
      encaisse: bilan.encaisse, encaisseNegative: bilan.encaisseNegative });
    if (resCompta === null) avertissements.push({ code: 'rapprochement-impossible' });
    else if (!rappro.concorde) avertissements.push({ code: 'rapprochement-diverge', ecart: rappro.ecart });

    return {
      ok: true,
      annee,
      comptes,
      journal: ecritures,
      nbDerivees: derive.ecritures.length,
      nbManuelles: manuelles.length,
      livre, balance, bilan, horsPlan,
      resultat: resultatDuLivre(livre),
      rapprochement: rappro,
      ecartsTotal: derive.ecartsTotal,
      refus: derive.refus,
      avertissements,
      /* L'IGRF voyage avec le livre : la fenêtre n'a qu'à l'afficher et à
         écrire les deux fichiers que le site a déjà composés. */
      igrf: (() => { const g = igrfCoeur(livre);
        return Object.assign(g, { csv: igrfCsv(g, annee), importTxt: igrfImport(g),
          nomCsv: 'igrf-' + annee + '.csv', nomImport: 'igrf-' + annee + '-import.txt' }); })(),
      /* ⚠ LA BASE DE RECONNAISSANCE VOYAGE AVEC LES CHIFFRES, elle n'est pas
         écrite en dur dans la fenêtre : ainsi elle ne peut pas être oubliée à
         l'écran, et le jour où elle change, l'écran change avec elle. */
      base: 'exercice-date-de-commande-et-de-depense',
    };
  };
return { livreCoeur };
})();
const Admin = (() => {
const CAT_LABELS = { robes:'Robes', hauts:'Hauts & Blouses', pantalons:'Pantalons & Jeans', jupes:'Jupes', manteaux:'Manteaux & Vestes', chaussures:'Chaussures', accessoires:'Accessoires' };
const _validStockValues = (p) => {
    const stock = p.stock || {};
    const valid = new Set();
    (p.sizes || []).forEach(s => (p.colors || []).forEach(c => valid.add(`${s}-${c}`)));
    if (!valid.size) return Object.values(stock); // ancien produit sans variantes → tel quel
    return Object.keys(stock).filter(k => valid.has(k)).map(k => stock[k]);
  };
const _stockTotal = (p) => _validStockValues(p).reduce((s, v) => s + (v || 0), 0);
const _logPrint = (o) => {
    try { if (typeof PrintAgent !== 'undefined' && PrintAgent.logPrint) PrintAgent.logPrint(o); } catch (e) {}
  };
let _impotYear = new Date().getFullYear();
const _impotOrders = () =>
    DB.getOrders().filter(o => new Date(o.createdAt).getFullYear() === _impotYear && o.status !== 'cancelled');
const _PRINT_CSS = `
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, Helvetica, sans-serif; font-size: 10.5pt; color: #111; background: #fff; line-height: 1.45; padding: 6mm 0; }
    @page { margin: 14mm 12mm; size: letter portrait; }
    .page { max-width: 185mm; margin: 0 auto; }
    .doc-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3pt solid #111; padding-bottom: 4.5mm; margin-bottom: 5mm; gap: 5mm; }
    .biz-name { font-size: 18pt; font-weight: 900; letter-spacing: -0.03em; line-height: 1; }
    .biz-meta { font-size: 8.5pt; color: #555; margin-top: 2mm; line-height: 1.65; }
    .doc-ids { text-align: right; font-size: 8.5pt; color: #555; line-height: 1.75; }
    .doc-ids strong { font-family: 'Courier New', monospace; color: #111; }
    .doc-title-block { text-align: center; margin-bottom: 5mm; }
    .doc-agency { font-size: 7.5pt; color: #888; text-transform: uppercase; letter-spacing: 0.08em; }
    .doc-title { font-size: 15pt; font-weight: 900; margin: 1mm 0; line-height: 1.2; }
    .doc-period { font-size: 9pt; color: #555; }
    .info-box { border: 1pt solid #bbb; background: #f7f7f7; padding: 2.5mm 3.5mm; margin-bottom: 4.5mm; display: grid; grid-template-columns: 1fr 1fr; gap: 1.5mm 8mm; }
    .info-row { display: flex; align-items: baseline; gap: 2mm; font-size: 8.5pt; }
    .info-lbl { color: #666; min-width: 36mm; flex-shrink: 0; }
    .info-val { font-weight: 700; font-family: 'Courier New', Courier, monospace; }
    .sh { background: #111; color: #fff; padding: 2mm 4mm; font-size: 9pt; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; margin-top: 5mm; }
    .sh-sub { font-size: 7.5pt; color: #777; padding: 1.5mm 4mm; background: #f0f0f0; border: 1pt solid #d0d0d0; border-top: none; }
    .dr { display: flex; align-items: baseline; padding: 1.4mm 4mm; border-bottom: 0.5pt solid #e5e5e5; font-size: 9.5pt; }
    .dr:last-child { border-bottom: none; }
    .dr.sub { background: #f4f4f4; font-weight: 700; border-top: 1pt solid #bbb; border-bottom: 1pt solid #bbb; }
    .dr.remit { background: #111; color: #fff; font-weight: 700; font-size: 11pt; padding: 2.5mm 4mm; margin-top: 2mm; }
    .dr.muted { color: #aaa; font-style: italic; }
    .dr.warn { background: #fff9e6; }
    .ln { font-family: 'Courier New', Courier, monospace; font-size: 8pt; color: #999; min-width: 14mm; flex-shrink: 0; font-weight: 700; }
    .dl { flex: 1; padding-right: 2mm; }
    .dn { font-size: 7.5pt; color: #888; display: block; margin-top: 0.3mm; }
    .da { font-family: 'Courier New', Courier, monospace; font-weight: 700; min-width: 28mm; text-align: right; font-size: 10pt; }
    .da.blank { color: #ccc; font-weight: 400; border-bottom: 1pt solid #ddd; display: inline-block; min-width: 28mm; text-align: right; }
    .cols2 { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; margin-top: 5mm; }
    .attest { border: 1.5pt solid #555; padding: 4mm; margin-top: 8mm; }
    .attest-title { font-weight: 700; font-size: 9.5pt; margin-bottom: 2mm; }
    .attest-text { font-size: 8.5pt; color: #444; margin-bottom: 5mm; line-height: 1.55; }
    .sig-grid { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 6mm; }
    .sig-lbl { font-size: 7.5pt; color: #777; }
    .sig-line { border-bottom: 1pt solid #333; height: 9mm; margin-top: 1mm; }
    .doc-footer { margin-top: 8mm; padding-top: 3mm; border-top: 1pt solid #ccc; font-size: 7.5pt; color: #999; line-height: 1.5; }
    .gen-tag { text-align: right; font-size: 6.5pt; color: #ccc; margin-top: 1.5mm; }
    .alert { background: #fff8e1; border: 1pt solid #f0ad00; padding: 2.5mm 4mm; margin: 3mm 0; font-size: 8.5pt; }
    .note { background: #e8f4fd; border: 1pt solid #90caf9; padding: 2.5mm 4mm; margin: 3mm 0; font-size: 8.5pt; color: #1565c0; }
    table.ledger { width: 100%; border-collapse: collapse; font-size: 8.5pt; }
    table.ledger thead tr { background: #111; color: #fff; }
    table.ledger th, table.ledger td { padding: 1.4mm 2.5mm; }
    table.ledger th { font-weight: 700; }
    table.ledger td.n { font-family: 'Courier New', monospace; text-align: right; }
    table.ledger tr.foot { background: #111; color: #fff; font-weight: 700; font-size: 9.5pt; }
    table.ledger tr.cat { background: #eee; font-weight: 700; font-size: 8pt; text-transform: uppercase; letter-spacing: 0.03em; }
    table.ledger tr.catfoot { background: #ddd; font-weight: 700; }
    @media print { body { print-color-adjust: exact; -webkit-print-color-adjust: exact; } .no-print { display: none !important; } }
  `;
const _getBizProfile = () => {
    const g = k => localStorage.getItem(`elg_biz_${k}`) || '';
    return { name: g('name'), neq: g('neq'), tpsNo: g('tps_no'), tvqNo: g('tvq_no'), caNo: g('ca_no'),
             address: g('address'), city: g('city'), postal: g('postal'),
             type: g('type') || 'autonome', sinBn: g('sin_bn'), phone: g('phone'), email: g('email') };
  };
const _printDoc = (type, quarterOrOpts) => {
    // Support both _printDoc('tps-trim', 2) and _printDoc('t2125', {preview:true})
    let quarter = 0, preview = false;
    if (typeof quarterOrOpts === 'number') { quarter = quarterOrOpts; }
    else if (quarterOrOpts && typeof quarterOrOpts === 'object') {
      quarter = quarterOrOpts.quarter ?? 0;
      preview = quarterOrOpts.preview === true;
    }

    const biz  = _getBizProfile();
    const orders = _impotOrders();
    const sq   = (typeof Payments !== 'undefined') ? Payments.getSquareSummary(_impotYear) : null;
    const fmtP = n => new Intl.NumberFormat('fr-CA',{minimumFractionDigits:2,maximumFractionDigits:2}).format(parseFloat(n)||0) + ' $';
    // Dépenses saisies (section Dépenses) regroupées par ligne fiscale, pour remplir T2125/TP-80.
    const expByLine = (typeof Expenses !== 'undefined') ? Expenses.sumByTaxLine(_impotYear) : {};
    const expLineLabel = {};
    if (typeof Expenses !== 'undefined') Expenses.CATS.forEach(c => { if (!expLineLabel[c.line]) expLineLabel[c.line] = c.label; });
    /* D'où vient le montant d'une ligne (2026-10-02) : la part d'affaires du
       registre des déplacements (9281) et les 50 % des repas (8523) se DISENT sur
       le formulaire — un montant réduit sans explication se lirait comme une erreur. */
    const _dnLigne = (l, base) => {
      if (l === '8523') return base + ' · comptés à 50 % (règle fiscale des repas et frais de représentation)';
      if (l === '9281' && typeof Vehicules !== 'undefined' && typeof Expenses !== 'undefined') {
        const b = Vehicules.bilanCoeur(_impotYear, Expenses.getExpenses());
        const pc = (x) => (Math.round(x * 1000) / 10).toLocaleString('fr-CA') + ' %';
        if (!b.vehicules.length) return base + ' · ⚠ aucun véhicule au registre : dépenses comptées en entier';
        return base + ' · part d’affaires du registre des déplacements, intérêts et location d’une voiture de tourisme plafonnés (tableaux B et C)'
          + (b.total.part != null ? ' : ' + pc(b.total.part) + ' (' + b.total.kmAffaires.toLocaleString('fr-CA') + ' km d’affaires sur ' + b.total.kmTotal.toLocaleString('fr-CA') + ' km)' : '')
          + (b.complet ? '' : ' · ⚠ registre incomplet — voir Véhicules et déplacements');
      }
      return base;
    };
    /* La DPA des véhicules (2026-10-02) : ligne 9936 (DPA), perte finale (une
       dépense, ligne 9270) et récupération (un revenu, ligne 8230). Calculée par
       le registre (Vehicules.dpaCoeur), part d'affaires appliquée. */
    const _vehFisc = (() => {
      try {
        if (typeof Vehicules === 'undefined' || typeof Expenses === 'undefined') return { dpa: 0, perte: 0, recup: 0, aConfirmer: false };
        const b = Vehicules.bilanCoeur(_impotYear, Expenses.getExpenses());
        return { dpa: b.total.dpaDeductible || 0, perte: b.total.perteFinale || 0, recup: b.total.recuperation || 0,
          aConfirmer: b.vehicules.some(l => l.manque.indexOf('dpa-plafond') >= 0 || l.manque.indexOf('dpa-cout') >= 0) };
      } catch (e) { return { dpa: 0, perte: 0, recup: 0, aConfirmer: false }; }
    })();
    const _vehDep = _vehFisc.dpa + _vehFisc.perte;
    const _vehLignes = (ref) => (_vehFisc.dpa ? `<div class="dr"><span class="ln">${ref ? 'réf. 9936' : '9936'}</span><div class="dl">Déduction pour amortissement (DPA) — véhicules<span class="dn">Registre des déplacements · catégories 10 / 10.1 / 54, part d’affaires appliquée${_vehFisc.aConfirmer ? ' · ⚠ coût ou plafond à confirmer (Véhicules et déplacements)' : ''}</span></div><span class="da">${fmtP(_vehFisc.dpa)}</span></div>` : '')
      + (_vehFisc.perte ? `<div class="dr"><span class="ln">${ref ? 'réf. 9270' : '9270'}</span><div class="dl">Perte finale — véhicule vendu<span class="dn">FNACC restante après la vente · à valider avec votre comptable</span></div><span class="da">${fmtP(_vehFisc.perte)}</span></div>` : '')
      + (_vehFisc.recup ? `<div class="dr warn"><span class="ln">${ref ? 'réf. 8230' : '8230'}</span><div class="dl">Récupération de DPA — véhicule vendu (un REVENU)<span class="dn">Prix de vente au-delà de la FNACC · ajoutée au revenu net ci-dessous</span></div><span class="da">${fmtP(_vehFisc.recup)}</span></div>` : '');
    const expPurchases = expByLine['8320'] || 0;                        // → Partie 3D (achats, ligne 8320)
    /* (2026-10-25, audit F1) LES REMBOURSEMENTS DE L'EXERCICE : le récapitulatif TPS/TVQ, le T2125 et le TP-80-V
       ne lisaient que les commandes — plus de taxes et de revenus que la fenêtre native (`_impotDonnees`) et que
       les remises trimestrielles. Même règle qu'elles : sous-total et taxes des remboursements déduits, au mois
       du remboursement. */
    const _rembAn = _impotRemb(_impotYear);
    const _rSub = _rembAn.reduce((n, r) => n + (r.subtotal || 0), 0);
    /* (2026-10-25, audit F1) L'INVENTAIRE EST CELUI DU JOUR. Le système ne garde pas d'instantané au 31 décembre :
       imprimé en octobre 2026 pour l'exercice 2025, le « bilan au 31 décembre 2025 » montrait le stock d'octobre
       2026 — et le T2125 de 2025 le reprenait. On titre donc à la date réelle et on le DIT, sauf le 31 décembre
       même de l'exercice. */
    const _auj = new Date();
    const _invAuFin = _auj.getFullYear() === _impotYear && _auj.getMonth() === 11 && _auj.getDate() === 31;
    const _invDateLib = _invAuFin ? `31 décembre ${_impotYear}` : _auj.toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' });
    const _invAvert = _invAuFin ? '' : `⚠ Stock du ${_invDateLib}, PAS un inventaire au 31 décembre ${_impotYear} : pour l’exercice ${_impotYear}, inscrivez la valeur de votre compte d’inventaire fait au 31 décembre.`;
    /* ⚠ 9945 (bureau à domicile) N'EST PAS une dépense de la partie 4 : elle se
       déduit APRÈS le revenu net et ne peut ni créer ni augmenter une perte
       (ARC T4002 ; même règle au TP-80). Révision des catégories, 2026-10-02. */
    const expP4Lines   = Object.keys(expByLine).filter(l => l !== '8320' && l !== '9945').sort();  // → Partie 4 (dépenses)
    const expDomicile  = expByLine['9945'] || 0;
    const expP4Sum     = expP4Lines.reduce((s, l) => s + expByLine[l], 0);
    const genDate = new Date().toLocaleDateString('fr-CA',{year:'numeric',month:'long',day:'numeric'});
    const qMonths  = [[0,1,2],[3,4,5],[6,7,8],[9,10,11]];
    const qShort   = ['Janvier–Mars','Avril–Juin','Juillet–Septembre','Octobre–Décembre'];
    const qPer     = [
      `1<sup>er</sup> janvier au 31 mars ${_impotYear}`,
      `1<sup>er</sup> avril au 30 juin ${_impotYear}`,
      `1<sup>er</sup> juillet au 30 septembre ${_impotYear}`,
      `1<sup>er</sup> octobre au 31 décembre ${_impotYear}`,
    ];
    const qDue = [`15 avril ${_impotYear}`,`15 juillet ${_impotYear}`,`15 octobre ${_impotYear}`,`15 janvier ${_impotYear+1}`];

    const header = `
      <div class="doc-header">
        <div>
          <div class="biz-name">${biz.name||'Mon Entreprise'}</div>
          ${(biz.address||biz.city) ? `<div class="biz-meta">${[biz.address,(biz.city?biz.city+' '+biz.postal:'').trim()].filter(Boolean).join('<br>')}${biz.phone?'<br>Tél. : '+biz.phone:''}${biz.email?'<br>'+biz.email:''}</div>` : ''}
        </div>
        <div class="doc-ids">
          ${biz.neq  ? `NEQ : <strong>${biz.neq}</strong><br>`:''}
          ${biz.sinBn? `NE (ARC) : <strong>${biz.sinBn}</strong><br>`:''}
          ${biz.tpsNo? `TPS# : <strong>${biz.tpsNo}</strong><br>`:''}
          ${biz.tvqNo? `TVQ# : <strong>${biz.tvqNo}</strong>`:''}
        </div>
      </div>`;

    const wrap = (title, body) => {
      const previewToolbar = preview ? `
<div class="preview-toolbar" style="position:fixed;top:0;left:0;right:0;z-index:9999;background:#1a1a2e;color:#fff;display:flex;align-items:center;gap:1rem;padding:0.75rem 1.5rem;box-shadow:0 2px 8px rgba(0,0,0,0.4);font-family:sans-serif;font-size:0.9rem">
  <span style="flex:1;font-weight:600">📄 Aperçu — ${title}</span>
  <button onclick="window.print()" style="background:#c9a96e;color:#1a1a2e;border:none;padding:0.5rem 1.2rem;border-radius:6px;cursor:pointer;font-weight:600;font-size:0.9rem">🖨 Imprimer</button>
  <button onclick="window.close()" style="background:rgba(255,255,255,0.15);color:#fff;border:none;padding:0.5rem 1rem;border-radius:6px;cursor:pointer;font-size:0.9rem">✕ Fermer</button>
</div>
<div style="height:56px"></div>` : '';
      const autoprint = preview ? '' : `<script>window.addEventListener('load',()=>setTimeout(()=>window.print(),700));<\/script>`;
      const printHideToolbar = preview ? `<style>@media print{.preview-toolbar,.preview-toolbar+div{display:none!important}}</style>` : '';
      return `<!DOCTYPE html>
<html lang="fr"><head><meta charset="UTF-8"><title>${title}</title>
<style>${_PRINT_CSS}</style>${printHideToolbar}</head>
<body>${previewToolbar}<div class="page">
${body}
<div class="doc-footer">
  <strong>AVERTISSEMENT :</strong> Document généré à partir des données de vente ${localStorage.getItem('elg_brand_name')||'SANDRIZA'} à titre informatif. Les montants présentés doivent être validés par un comptable agréé (CPA). Pour vos déclarations officielles, utilisez les formulaires de l'ARC (canada.ca) et de Revenu Québec (revenuquebec.ca). Les lignes en blanc doivent être complétées avec vos pièces justificatives originales.
  <div class="gen-tag">Généré le ${genDate} · Exercice fiscal ${_impotYear} · ${localStorage.getItem('elg_brand_name')||'SANDRIZA'} Administration</div>
</div>
</div>${autoprint}
</body></html>`;
    };

    const attest = `
      <div class="attest">
        <div class="attest-title">Attestation</div>
        <div class="attest-text">Je certifie que les renseignements fournis dans ce document sont exacts et complets, et reflètent fidèlement les données comptables de mon entreprise pour la période indiquée.</div>
        <div class="sig-grid">
          <div><div class="sig-lbl">Signature du déclarant</div><div class="sig-line"></div><div class="sig-lbl" style="margin-top:0.5mm">${biz.name||''}</div></div>
          <div><div class="sig-lbl">Titre / Qualité</div><div class="sig-line"></div></div>
          <div><div class="sig-lbl">Date de signature</div><div class="sig-line"></div></div>
        </div>
      </div>`;

    let html = '';

    if (type === 'tps-trim') {
      const qi = quarter || 0;
      const { qo, qr, net, tps, tvq, cti, rti, tpsNette, tvqNette, totalNet } = _remiseTrimCalcul(_impotYear, qi);
      html = wrap(`TPS/TVQ — T${qi+1} ${_impotYear} — ${biz.name||'Entreprise'}`, `
        ${header}
        <div class="doc-title-block">
          <div class="doc-agency">Agence du revenu du Canada · Revenu Québec</div>
          <div class="doc-title">Remise TPS/TVQ — T${qi+1} — ${qShort[qi]}</div>
          <div class="doc-period">Période : ${qPer[qi]} &nbsp;·&nbsp; Échéance : <strong>${qDue[qi]}</strong></div>
        </div>
        <div class="info-box">
          <div class="info-row"><span class="info-lbl">Formulaires :</span><span class="info-val">GST34 (ARC) · FPZ-500-V (Revenu Qc)</span></div>
          <div class="info-row"><span class="info-lbl">Fréquence de remise :</span><span class="info-val">Trimestrielle</span></div>
          <div class="info-row"><span class="info-lbl">Commandes traitées :</span><span class="info-val">${qo.length} commande(s)${qr.length ? ` · ${qr.length} remboursement(s) déduit(s)` : ''}</span></div>
          <div class="info-row"><span class="info-lbl">Exercice fiscal :</span><span class="info-val">1er janv. au 31 déc. ${_impotYear}</span></div>
        </div>
        <div class="sh">Section A — Taxe sur les produits et services (TPS) · GST34</div>
        <div class="sh-sub">Agence du revenu du Canada (ARC) · Taux TPS : 5 %</div>
        <div class="dr"><span class="ln">Lg 101</span><div class="dl">Total des ventes et autres revenus taxables (hors taxes)<span class="dn">Ventes nettes après remises, coupons et remboursements</span></div><span class="da">${fmtP(net)}</span></div>
        <div class="dr"><span class="ln">Lg 103</span><div class="dl">TPS / TVH perçue<span class="dn">5 % × ventes nettes taxables</span></div><span class="da">${fmtP(tps)}</span></div>
        <div class="dr"><span class="ln">Lg 106</span><div class="dl">Crédits de taxe sur les intrants (CTI)<span class="dn">TPS payée sur les dépenses du trimestre (section Dépenses)</span></div><span class="da">${fmtP(cti)}</span></div>
        <div class="dr sub"><span class="ln">Lg 109</span><div class="dl">TAXE NETTE (Lg 103 − Lg 106)</div><span class="da">${fmtP(tpsNette)}</span></div>
        <div class="sh" style="margin-top:5mm">Section B — Taxe de vente du Québec (TVQ) · FPZ-500-V</div>
        <div class="sh-sub">Revenu Québec · Taux TVQ : 9,975 %</div>
        <div class="dr"><span class="ln">Lg 201</span><div class="dl">Total des ventes et autres revenus taxables (hors taxes)<span class="dn">Même base que la ligne 101 TPS</span></div><span class="da">${fmtP(net)}</span></div>
        <div class="dr"><span class="ln">Lg 203</span><div class="dl">TVQ perçue<span class="dn">9,975 % × ventes nettes taxables</span></div><span class="da">${fmtP(tvq)}</span></div>
        <div class="dr"><span class="ln">Lg 206</span><div class="dl">Remboursements de la taxe sur les intrants (RTI)<span class="dn">TVQ payée sur les dépenses du trimestre (section Dépenses)</span></div><span class="da">${fmtP(rti)}</span></div>
        <div class="dr sub"><span class="ln">Lg 209</span><div class="dl">TAXE NETTE (Lg 203 − Lg 206)</div><span class="da">${fmtP(tvqNette)}</span></div>
        <div class="dr remit" style="margin-top:5mm"><span class="ln" style="color:#fff">TOTAL</span><div class="dl">${totalNet < 0 ? 'REMBOURSEMENT À RECEVOIR (TPS nette + TVQ nette)' : 'MONTANT TOTAL DU PAIEMENT (TPS nette + TVQ nette)'}</div><span class="da" style="font-size:12pt">${fmtP(totalNet)}</span></div>
        <div class="note" style="margin-top:3mm">📌 Les lignes 106 (CTI) et 206 (RTI) reprennent la TPS et la TVQ inscrites sur les dépenses du trimestre. Une dépense sans ses taxes saisies n'y figure pas : vérifiez la section Dépenses avant de soumettre le formulaire officiel.</div>
        ${attest}`);
    }

    else if (type === 'tps-annuel') {
      const MONTHS = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
      const mon = MONTHS.map((m,i) => {
        const mo = orders.filter(o=>new Date(o.createdAt).getMonth()===i);
        const mr = _rembAn.filter(r=>new Date(r.createdAt).getMonth()===i);
        return {m, n:mo.length, nr:mr.length,
          net:mo.reduce((s,o)=>s+Compta.venteNetteDe(o),0) - mr.reduce((s,r)=>s+(r.subtotal||0),0),
          tps:mo.reduce((s,o)=>s+Tax.gstHst(o),0) - mr.reduce((s,r)=>s+Tax.gstHst(r),0),
          tvq:mo.reduce((s,o)=>s+Tax.qst(o),0) - mr.reduce((s,r)=>s+Tax.qst(r),0)};
      });
      const qt = qMonths.map((months,qi)=>{
        const qm=mon.filter((_,i)=>months.includes(i));
        return {qi,n:qm.reduce((s,m)=>s+m.n,0),net:qm.reduce((s,m)=>s+m.net,0),tps:qm.reduce((s,m)=>s+m.tps,0),tvq:qm.reduce((s,m)=>s+m.tvq,0)};
      });
      const totNet=mon.reduce((s,m)=>s+m.net,0), totTps=mon.reduce((s,m)=>s+m.tps,0), totTvq=mon.reduce((s,m)=>s+m.tvq,0);
      const ths = (t) => `style="padding:2mm 2.5mm;text-align:${t||'left'};font-weight:700"`;
      const tds = (t,c) => `style="padding:1.4mm 2.5mm;text-align:${t||'left'}${c?';color:'+c:''};font-family:'Courier New'"`;
      html = wrap(`Récapitulatif TPS/TVQ — ${_impotYear} — ${biz.name||'Entreprise'}`, `
        ${header}
        <div class="doc-title-block">
          <div class="doc-agency">Agence du revenu du Canada · Revenu Québec</div>
          <div class="doc-title">Récapitulatif annuel TPS/TVQ — ${_impotYear}</div>
          <div class="doc-period">Exercice : 1<sup>er</sup> janvier au 31 décembre ${_impotYear} · ${orders.length} commande(s)${_rembAn.length ? ` · ${_rembAn.length} remboursement(s) déduit(s)` : ''}</div>
        </div>
        <div class="sh">Résumé trimestriel</div>
        <table class="ledger">
          <thead><tr><th>Trimestre</th><th>Période</th><th ${ths('right')}>Ventes nettes</th><th ${ths('right')}>TPS (5 %)</th><th ${ths('right')}>TVQ (9,975 %)</th><th ${ths('right')}>Total taxes</th></tr></thead>
          <tbody>
            ${qt.map(q=>`<tr><td style="padding:1.4mm 2.5mm;font-weight:700">T${q.qi+1}</td><td style="padding:1.4mm 2.5mm;font-size:8.5pt">${qShort[q.qi]}</td><td ${tds('right')}>${fmtP(q.net)}</td><td ${tds('right')}>${fmtP(q.tps)}</td><td ${tds('right')}>${fmtP(q.tvq)}</td><td ${tds('right')} style="font-weight:700;padding:1.4mm 2.5mm;font-family:'Courier New'">${fmtP(q.tps+q.tvq)}</td></tr>`).join('')}
            <tr class="foot"><td colspan="2" style="padding:2mm 2.5mm">Total ${_impotYear}</td><td class="n">${fmtP(totNet)}</td><td class="n">${fmtP(totTps)}</td><td class="n">${fmtP(totTvq)}</td><td class="n">${fmtP(totTps+totTvq)}</td></tr>
          </tbody>
        </table>
        <div class="sh" style="margin-top:5mm">Détail mensuel</div>
        <table class="ledger">
          <thead><tr><th>#</th><th>Mois</th><th ${ths('right')}>Ventes nettes</th><th ${ths('right')}>TPS</th><th ${ths('right')}>TVQ</th><th ${ths('right')}>Total taxes</th><th ${ths('center')}>Cmdtes</th></tr></thead>
          <tbody>
            ${mon.map((m,i)=>`<tr style="${i%2===0?'':'background:#f8f8f8'}${m.n===0?';color:#ccc':''}"><td style="padding:1.4mm 2.5mm;font-family:'Courier New';font-size:8pt">${('0'+(i+1)).slice(-2)}</td><td style="padding:1.4mm 2.5mm">${m.m}</td><td class="n">${(m.n||m.nr)?fmtP(m.net):'—'}</td><td class="n">${(m.n||m.nr)?fmtP(m.tps):'—'}</td><td class="n">${(m.n||m.nr)?fmtP(m.tvq):'—'}</td><td class="n" style="font-weight:${(m.n||m.nr)?700:400}">${(m.n||m.nr)?fmtP(m.tps+m.tvq):'—'}</td><td style="text-align:center;padding:1.4mm 2.5mm">${m.n||'—'}</td></tr>`).join('')}
            <tr class="foot"><td colspan="2" style="padding:2mm 2.5mm">Total ${orders.length} commandes</td><td class="n">${fmtP(totNet)}</td><td class="n">${fmtP(totTps)}</td><td class="n">${fmtP(totTvq)}</td><td class="n">${fmtP(totTps+totTvq)}</td><td></td></tr>
          </tbody>
        </table>
        ${attest}`);
    }

    else if (type === 't2125') {
      const gross = orders.reduce((s,o)=>s+(o.subtotal||0),0);
      const disc  = orders.reduce((s,o)=>s+Compta.rabaisDe(o),0);
      const ship  = orders.reduce((s,o)=>s+(o.shippingCost||0),0);
      const total = gross - disc - _rSub + ship;
      const sqF   = sq ? sq.fees : 0;
      const invV  = DB.getProducts().reduce((s,p)=>s+_stockTotal(p)*(p.price||0),0);
      html = wrap(`T2125 — ${_impotYear} — ${biz.name||'Entreprise'}`, `
        ${header}
        <div class="doc-title-block">
          <div class="doc-agency">Gouvernement du Canada · Agence du revenu du Canada (ARC)</div>
          <div class="doc-title">T2125 — État des résultats des activités d'une entreprise</div>
          <div class="doc-period">Exercice : 1<sup>er</sup> janvier au 31 décembre ${_impotYear}</div>
        </div>
        <div class="info-box">
          <div class="info-row"><span class="info-lbl">Nom de l'entreprise :</span><span class="info-val">${biz.name||'—'}</span></div>
          <div class="info-row"><span class="info-lbl">Numéro d'entreprise (NE) :</span><span class="info-val">${biz.sinBn||'Non inscrit'}</span></div>
          <div class="info-row"><span class="info-lbl">Code SCIAN principal :</span><span class="info-val">454110 — Commerce de détail en ligne</span></div>
          <div class="info-row"><span class="info-lbl">Province d'exploitation :</span><span class="info-val">Québec (QC)</span></div>
        </div>
        ${/* (2026-10-25, audit F1) NUMÉROS DU FORMULAIRE T2125 (version 2025, vérifiés sur t2125-25e.pdf) : 8290 est
             « provisions déduites l'an dernier », pas les rabais ni l'expédition ; 8450 « autres coûts », pas l'inventaire
             de clôture (8500) ; 8519 le bénéfice brut, pas le coût des marchandises vendues (8518). */ ''}
        <div class="sh">Partie 3C — Revenus d'entreprise (lignes 8000–8299)</div>
        <div class="dr"><span class="ln">—</span><div class="dl">Ventes brutes de marchandises<span class="dn">Total brut des commandes avant remises</span></div><span class="da">${fmtP(gross)}</span></div>
        <div class="dr muted"><span class="ln">—</span><div class="dl">Moins : rabais accordés<span class="dn">Coupons de réduction et remises appliquées</span></div><span class="da">(${fmtP(disc)})</span></div>
        <div class="dr muted"><span class="ln">—</span><div class="dl">Moins : retours et remboursements<span class="dn">${_rembAn.length} remboursement(s) de l’exercice · sous-total hors taxes</span></div><span class="da">(${fmtP(_rSub)})</span></div>
        <div class="dr"><span class="ln">—</span><div class="dl">Frais d'expédition facturés aux clients</div><span class="da">${fmtP(ship)}</span></div>
        <div class="dr"><span class="ln">8000</span><div class="dl">Ventes brutes rajustées<span class="dn">Ventes − rabais − retours + expédition facturée</span></div><span class="da">${fmtP(total)}</span></div>
        <div class="dr sub"><span class="ln">8299</span><div class="dl">REVENU BRUT D'ENTREPRISE${_vehFisc.recup ? ' (8000 + autres revenus 8230)' : ''}</div><span class="da">${fmtP(total + _vehFisc.recup)}</span></div>
        <div class="sh" style="margin-top:5mm">Partie 3D — Coût des marchandises vendues et bénéfice brut (lignes 8300–8519)</div>
        <div class="sh-sub">Nécessite votre comptabilité d'inventaire — à compléter avec vos factures fournisseurs</div>
        <div class="dr muted"><span class="ln">8300</span><div class="dl">Inventaire d'ouverture au 1<sup>er</sup> janvier ${_impotYear}<span class="dn">Valeur de l'inventaire au début de l'exercice</span></div><span class="da blank">____________</span></div>
        <div class="dr ${expPurchases>0?'':'muted'}"><span class="ln">8320</span><div class="dl">Achats de marchandises destinées à la revente<span class="dn">${expPurchases>0?'Depuis la section Dépenses (catégorie « Achats de marchandise »)':'Total de vos factures fournisseurs pour '+_impotYear}</span></div><span class="da ${expPurchases>0?'':'blank'}">${expPurchases>0?fmtP(expPurchases):'____________'}</span></div>
        <div class="dr warn"><span class="ln">8500</span><div class="dl">Moins : inventaire de clôture au 31 déc. ${_impotYear} (au coût)*<span class="dn">*Valeur en système au prix de vente, stock du ${_invDateLib} = ${fmtP(invV)} — convertir au coût d'achat${_invAvert ? ' · ' + _invAvert : ''}</span></div><span class="da">(${fmtP(invV)})*</span></div>
        <div class="dr sub"><span class="ln">8518</span><div class="dl">COÛT DES MARCHANDISES VENDUES (8300 + 8320 − 8500)</div><span class="da blank">À calculer</span></div>
        <div class="dr sub"><span class="ln">8519</span><div class="dl">BÉNÉFICE BRUT (8299 − 8518)</div><span class="da blank">À calculer</span></div>
        <div class="sh" style="margin-top:5mm">Partie 4 — Dépenses d'entreprise déductibles</div>
        <div class="sh-sub">Remplies automatiquement depuis la section Dépenses · conservez toutes vos pièces justificatives</div>
        <div class="dr"><span class="ln">8710</span><div class="dl">Frais de traitement de paiement — Square<span class="dn">Frais réels déduits par Square sur vos transactions ${_impotYear}</span></div><span class="da">${sqF>0?fmtP(sqF):'—'}</span></div>
        ${expP4Lines.length ? expP4Lines.map(l => `<div class="dr"><span class="ln">${l}</span><div class="dl">${expLineLabel[l]||'Dépense d\'entreprise'}<span class="dn">${_dnLigne(l, 'Total des dépenses saisies · ligne ' + l)}</span></div><span class="da">${fmtP(expByLine[l])}</span></div>`).join('')
          : `<div class="dr muted"><span class="ln">—</span><div class="dl">Aucune dépense saisie<span class="dn">Ajoutez vos dépenses dans la section Dépenses pour les voir ici</span></div><span class="da blank">____________</span></div>`}
        ${_vehLignes(false)}
        <div class="dr sub"><span class="ln">—</span><div class="dl">TOTAL DES DÉPENSES (Partie 4)</div><span class="da">${fmtP(sqF + expP4Sum + _vehDep)}</span></div>
        ${expDomicile ? `<div class="dr"><span class="ln">9945</span><div class="dl">Frais de bureau à domicile (part d’affaires)<span class="dn">Déduits après les autres dépenses · ne peuvent ni créer ni augmenter une perte — l’excédent se reporte à l’an prochain</span></div><span class="da">${fmtP(Math.min(expDomicile, Math.max(0, total + _vehFisc.recup - (sqF + expP4Sum + _vehDep))))}</span></div>` : ''}
        <div class="dr remit" style="margin-top:5mm"><span class="ln" style="color:#fff">9946</span><div class="dl">REVENU NET (avant coût des marchandises 8518)<span class="dn" style="color:#686868">8299 − Total dépenses${expDomicile ? ' − 9945' : ''} · soustrayez ensuite le coût des marchandises (8518) — À reporter sur T1 ligne 13500</span></div><span class="da" style="font-size:11pt">${fmtP((() => { const avant = total + _vehFisc.recup - (sqF + expP4Sum + _vehDep); return avant - Math.min(expDomicile, Math.max(0, avant)); })())}</span></div>
        <div class="note" style="margin-top:3mm">📌 Dépenses saisies : ${fmtP(expP4Sum)} + frais Square ${sqF>0?fmtP(sqF):'0,00 $'}. CTI admissibles (TPS) : ${fmtP(typeof Expenses!=='undefined'?Expenses.totalTps(_impotYear):0)} · RTI admissibles (TVQ) : ${fmtP(typeof Expenses!=='undefined'?Expenses.totalTvq(_impotYear):0)}. ⚠ Ne ressaisissez pas les frais Square comme dépense (déjà en 8710). Inventaire de clôture système : ${fmtP(invV)} (prix de détail, stock du ${_invDateLib} — ajustez au coût).</div>
        ${attest}`);
    }

    else if (type === 'tp80') {
      const gross = orders.reduce((s,o)=>s+(o.subtotal||0),0);
      const disc  = orders.reduce((s,o)=>s+Compta.rabaisDe(o),0);
      const ship  = orders.reduce((s,o)=>s+(o.shippingCost||0),0);
      const total = gross - disc - _rSub + ship;
      const sqF   = sq ? sq.fees : 0;
      const invV  = DB.getProducts().reduce((s,p)=>s+_stockTotal(p)*(p.price||0),0);
      html = wrap(`TP-80-V — ${_impotYear} — ${biz.name||'Entreprise'}`, `
        ${header}
        <div class="doc-title-block">
          <div class="doc-agency">Gouvernement du Québec · Revenu Québec</div>
          <div class="doc-title">TP-80-V — Revenus et dépenses d'une entreprise ou d'une profession</div>
          <div class="doc-period">Exercice : 1<sup>er</sup> janvier au 31 décembre ${_impotYear}</div>
        </div>
        <div class="info-box">
          <div class="info-row"><span class="info-lbl">Nom de l'entreprise :</span><span class="info-val">${biz.name||'—'}</span></div>
          <div class="info-row"><span class="info-lbl">NEQ :</span><span class="info-val">${biz.neq||'Non inscrit'}</span></div>
          <div class="info-row"><span class="info-lbl">Code d'activité :</span><span class="info-val">454110 — Boutique en ligne</span></div>
          <div class="info-row"><span class="info-lbl">Province :</span><span class="info-val">Québec</span></div>
        </div>
        <div class="sh">Section 1 — Revenus d'entreprise</div>
        <div class="dr"><span class="ln">L. 1a</span><div class="dl">Ventes brutes de marchandises<span class="dn">Avant remises et retours</span></div><span class="da">${fmtP(gross)}</span></div>
        <div class="dr muted"><span class="ln">L. 1b</span><div class="dl">Moins : remises, retours et rabais<span class="dn">Coupons et promotions (${fmtP(disc)}) · remboursements de l’exercice (${fmtP(_rSub)})</span></div><span class="da">(${fmtP(disc + _rSub)})</span></div>
        <div class="dr"><span class="ln">L. 1c</span><div class="dl">Revenus de livraison facturés aux clients</div><span class="da">${fmtP(ship)}</span></div>
        <div class="dr sub"><span class="ln">L. 2</span><div class="dl">TOTAL DES REVENUS BRUTS D'ENTREPRISE</div><span class="da">${fmtP(total)}</span></div>
        <div class="sh" style="margin-top:5mm">Section 2 — Coût des marchandises vendues</div>
        <div class="dr muted"><span class="ln">L. 8a</span><div class="dl">Inventaire au début de l'exercice (1<sup>er</sup> janv. ${_impotYear})</div><span class="da blank">____________</span></div>
        <div class="dr ${expPurchases>0?'':'muted'}"><span class="ln">L. 8b</span><div class="dl">Achats de marchandises destinées à la revente${expPurchases>0?'<span class="dn">Depuis la section Dépenses</span>':''}</div><span class="da ${expPurchases>0?'':'blank'}">${expPurchases>0?fmtP(expPurchases):'____________'}</span></div>
        <div class="dr warn"><span class="ln">L. 8c</span><div class="dl">Moins : inventaire à la fin de l'exercice (31 déc. ${_impotYear})*<span class="dn">*Valeur système au prix de vente, stock du ${_invDateLib} : ${fmtP(invV)} — à convertir au coût d'acquisition${_invAvert ? ' · ' + _invAvert : ''}</span></div><span class="da">(${fmtP(invV)})*</span></div>
        <div class="dr sub"><span class="ln">L. 8</span><div class="dl">COÛT DES MARCHANDISES VENDUES (8a + 8b − 8c)</div><span class="da blank">À calculer</span></div>
        <div class="sh" style="margin-top:5mm">Section 3 — Dépenses d'entreprise déductibles</div>
        <div class="sh-sub">Remplies automatiquement depuis la section Dépenses (référence de ligne fédérale T2125 indiquée)</div>
        <div class="dr"><span class="ln">8710</span><div class="dl">Frais de traitement de paiement — Square<span class="dn">Frais réels déduits par Square sur vos transactions ${_impotYear}</span></div><span class="da">${sqF>0?fmtP(sqF):'—'}</span></div>
        ${expP4Lines.length ? expP4Lines.map(l => `<div class="dr"><span class="ln">${l}</span><div class="dl">${expLineLabel[l]||'Dépense d\'entreprise'}<span class="dn">${_dnLigne(l, 'Total des dépenses saisies · réf. T2125 ligne ' + l)}</span></div><span class="da">${fmtP(expByLine[l])}</span></div>`).join('')
          : `<div class="dr muted"><span class="ln">—</span><div class="dl">Aucune dépense saisie<span class="dn">Ajoutez vos dépenses dans la section Dépenses</span></div><span class="da blank">____________</span></div>`}
        ${_vehLignes(true)}
        <div class="dr sub"><span class="ln">L. 99</span><div class="dl">TOTAL DES DÉPENSES D'ENTREPRISE</div><span class="da">${fmtP(sqF + expP4Sum + _vehDep)}</span></div>
        ${expDomicile ? `<div class="dr"><span class="ln">réf. 9945</span><div class="dl">Frais de bureau à domicile (part d’affaires)<span class="dn">Déduits après les autres dépenses · ne peuvent ni créer ni augmenter une perte</span></div><span class="da">${fmtP(Math.min(expDomicile, Math.max(0, total + _vehFisc.recup - (sqF + expP4Sum + _vehDep))))}</span></div>` : ''}
        <div class="dr remit" style="margin-top:5mm"><span class="ln" style="color:#fff">L. 100</span><div class="dl">REVENU NET (avant coût des marchandises L.8)<span class="dn" style="color:#686868">L.2${_vehFisc.recup ? ' + récupération de DPA' : ''} − Total dépenses${expDomicile ? ' − bureau à domicile' : ''} · soustrayez ensuite le coût des marchandises — À reporter sur TP-1 ligne 164</span></div><span class="da" style="font-size:11pt">${fmtP((() => { const avant = total + _vehFisc.recup - (sqF + expP4Sum + _vehDep); return avant - Math.min(expDomicile, Math.max(0, avant)); })())}</span></div>
        <div class="note" style="margin-top:3mm">📌 Dépenses saisies : ${fmtP(expP4Sum)} + frais Square ${sqF>0?fmtP(sqF):'0,00 $'}. CTI admissibles (TPS) : ${fmtP(typeof Expenses!=='undefined'?Expenses.totalTps(_impotYear):0)} · RTI admissibles (TVQ) : ${fmtP(typeof Expenses!=='undefined'?Expenses.totalTvq(_impotYear):0)}. Pour l'inventaire de clôture (L. 8c), utilisez le coût d'achat, non le prix de détail.</div>
        ${attest}`);
    }

    else if (type === 'grand-livre') {
      const MOIS = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];
      const sorted = [...orders].sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt));
      const tNet=sorted.reduce((s,o)=>s+Compta.venteNetteDe(o),0);
      const tTps=sorted.reduce((s,o)=>s+Tax.gstHst(o),0), tTvq=sorted.reduce((s,o)=>s+Tax.qst(o),0);
      const tBrut=sorted.reduce((s,o)=>s+(o.total||0),0), tRem=sorted.reduce((s,o)=>s+Compta.rabaisDe(o),0);
      const STATUS_FR={pending:'En attente',confirmed:'Confirmée',preparing:'En préparation',shipped:'En livraison',delivered:'Livrée',cancelled:'Annulée'};
      html = wrap(`Grand livre — ${_impotYear} — ${biz.name||'Entreprise'}`, `
        ${header}
        <div class="doc-title-block">
          <div class="doc-agency">Registre comptable · Usage interne et vérification ARC / Revenu Québec</div>
          <div class="doc-title">Grand Livre des Ventes — ${_impotYear}</div>
          <div class="doc-period">${sorted.length} transaction(s) · Exercice fiscal complet · 1<sup>er</sup> janv. au 31 déc. ${_impotYear}</div>
        </div>
        <div class="info-box">
          <div class="info-row"><span class="info-lbl">Numéro TPS :</span><span class="info-val">${biz.tpsNo||'—'}</span></div>
          <div class="info-row"><span class="info-lbl">Numéro TVQ :</span><span class="info-val">${biz.tvqNo||'—'}</span></div>
          <div class="info-row"><span class="info-lbl">NEQ :</span><span class="info-val">${biz.neq||'—'}</span></div>
          <div class="info-row"><span class="info-lbl">Nb de transactions :</span><span class="info-val">${sorted.length}</span></div>
        </div>
        <table class="ledger">
          <thead><tr><th>Date</th><th>Commande</th><th style="text-align:right">Sous-total</th><th style="text-align:right">Remise</th><th style="text-align:right">Net taxable</th><th style="text-align:right">TPS</th><th style="text-align:right">TVQ</th><th style="text-align:right">Total</th><th>Statut</th></tr></thead>
          <tbody>
            ${sorted.map((o,i)=>{
              const rem=Compta.rabaisDe(o), net=(o.subtotal||0)-rem;
              const d=new Date(o.createdAt);
              return `<tr style="background:${i%2===0?'#fff':'#f8f8f8'}">
                <td style="padding:1.2mm 2.5mm;white-space:nowrap;font-size:8.5pt">${('0'+d.getDate()).slice(-2)} ${MOIS[d.getMonth()]}</td>
                <td style="padding:1.2mm 2.5mm;font-family:'Courier New';font-size:7.5pt">${o.orderNumber||o.id?.slice(-8)||'—'}</td>
                <td class="n">${fmtP(o.subtotal)}</td>
                <td class="n" style="color:${rem>0?'#c00':'#ccc'}">${rem>0?'('+fmtP(rem)+')':'—'}</td>
                <td class="n">${fmtP(net)}</td>
                <td class="n">${fmtP(Tax.gstHst(o))}</td>
                <td class="n">${fmtP(Tax.qst(o))}</td>
                <td class="n" style="font-weight:700">${fmtP(o.total)}</td>
                <td style="padding:1.2mm 2.5mm;font-size:7pt;color:#666">${STATUS_FR[o.status]||o.status}</td>
              </tr>`;
            }).join('')}
            <tr class="foot">
              <td colspan="2" style="padding:2mm 2.5mm">TOTAL — ${sorted.length} commandes</td>
              <td class="n">${fmtP(orders.reduce((s,o)=>s+(o.subtotal||0),0))}</td>
              <td class="n">(${fmtP(tRem)})</td>
              <td class="n">${fmtP(tNet)}</td>
              <td class="n">${fmtP(tTps)}</td>
              <td class="n">${fmtP(tTvq)}</td>
              <td class="n">${fmtP(tBrut)}</td>
              <td></td>
            </tr>
          </tbody>
        </table>
        ${attest}`);
    }

    else if (type === 'inventaire') {
      const prods = DB.getProducts().sort((a,b)=>(a.sku||'').localeCompare(b.sku||''));
      const byCat = {};
      prods.forEach(p=>{ const c=p.category||'autre'; (byCat[c]=byCat[c]||[]).push(p); });
      let gTot=0, gUnits=0;
      const noACost = prods.filter(p=>!(p.acquisitionCost>0));
      const catRows = Object.entries(byCat).map(([cat,ps])=>{
        const cUnits=ps.reduce((s,p)=>s+_stockTotal(p),0);
        const cVal=ps.reduce((s,p)=>s+_stockTotal(p)*(p.acquisitionCost||0),0);
        gTot+=cVal; gUnits+=cUnits;
        const lbl=CAT_LABELS[cat]||cat;
        return `<tr class="cat"><td colspan="8" style="padding:1.5mm 2.5mm">${lbl} (${ps.length} produit(s))</td></tr>
          ${ps.map((p,i)=>{
            const units=_stockTotal(p);
            const cost=p.acquisitionCost||0;
            const price=p.price||0;
            const margin=(cost>0&&price>0)?Math.round((price-cost)/price*100):null;
            const noC=!(p.acquisitionCost>0);
            return `<tr style="background:${i%2===0?'#fff':'#f8f8f8'}">
              <td style="padding:1.2mm 2.5mm;font-family:'Courier New';font-size:7.5pt">${p.sku||'—'}</td>
              <td style="padding:1.2mm 2.5mm">${p.name}${noC?' <span style="color:#b45309;font-size:7pt">⚠</span>':''}</td>
              <td style="padding:1.2mm 2.5mm;font-size:7.5pt;color:#686868">${lbl}</td>
              <td class="n" style="font-weight:${units===0?400:700};color:${units===0?'#ccc':'inherit'}">${units}</td>
              <td class="n">${noC?'<span style="color:#b45309;font-size:7.5pt">N/D</span>':fmtP(cost)}</td>
              <td class="n" style="font-weight:700">${noC?'<span style="color:#b45309">—</span>':fmtP(units*cost)}</td>
              <td class="n" style="font-size:7.5pt;color:#555">${margin!==null?margin+'%':'—'}</td>
              <td style="padding:1.2mm 2.5mm;font-size:7pt;text-align:right;color:${p.active?'#166534':'#999'}">${p.active?'En vente':'Inactif'}</td>
            </tr>`;
          }).join('')}
          <tr class="catfoot"><td colspan="3" style="padding:1.5mm 2.5mm">Sous-total ${lbl}</td><td class="n">${cUnits}</td><td></td><td class="n">${fmtP(cVal)}</td><td></td><td></td></tr>`;
      }).join('');
      const warnBanner = noACost.length > 0 ? `<div class="alert" style="background:#fef9c3;border-color:#fde68a;color:#92400e;margin-top:3mm">⚠ <strong>${noACost.length} produit(s) sans prix d'acquisition :</strong> ${noACost.slice(0,5).map(p=>p.name||p.sku||'?').join(', ')}${noACost.length>5?' …':''}. Ces produits sont exclus du total coût. Ajoutez un prix coûtant dans leur fiche produit.</div>` : '';
      html = wrap(`Inventaire — ${_invDateLib} — ${biz.name||'Entreprise'}`, `
        ${header}
        <div class="doc-title-block">
          <div class="doc-agency">Registre comptable · Ligne 8500 T2125 (ARC) · Section 4 TP-80-V (Revenu Québec)</div>
          <div class="doc-title">Bilan d'inventaire au ${_invDateLib}</div>
          <div class="doc-period">${prods.length} produit(s) · ${gUnits} unité(s) en inventaire · Méthode CVNR</div>
        </div>
        ${_invAvert ? `<div class="alert" style="background:#fef9c3;border-color:#fde68a;color:#92400e;margin-top:3mm">${_invAvert}</div>` : ''}
        ${warnBanner}
        <table class="ledger" style="margin-top:4mm">
          <thead><tr><th>SKU</th><th>Produit</th><th>Catégorie</th><th style="text-align:right">Unités</th><th style="text-align:right">Coût / unité ★</th><th style="text-align:right">Valeur au coût ★</th><th style="text-align:right">Marge brute</th><th style="text-align:right">Statut</th></tr></thead>
          <tbody>${catRows}
            <tr class="foot"><td colspan="3" style="padding:2.5mm 2.5mm">TOTAL INVENTAIRE AU COÛT — Lg 8500 T2125 · Section 4 TP-80-V</td><td class="n">${gUnits}</td><td></td><td class="n">${fmtP(gTot)}</td><td></td><td></td></tr>
          </tbody>
        </table>
        <div class="note" style="margin-top:4mm">★ <strong>Valeur totale de l'inventaire au coût d'acquisition :</strong> <strong>${fmtP(gTot)}</strong> · Méthode CVNR (Coût ou Valeur Nette de Réalisation) selon les PCGR canadiens · Ligne 8500 T2125 (ARC) · Section 4 TP-80-V (Revenu Québec)</div>
        ${attest}`);
    }


    /* ══ LES QUATRE IMPRIMÉS DU LIVRE EN PARTIE DOUBLE (#128, phase 2) ══════
       ⚠⚠ ILS SONT ICI, DANS LA FABRIQUE EXISTANTE, ET PAS DANS UNE SECONDE.
       Le patron du dépôt est « fenêtre pilote » : le SITE compose l'imprimé, la
       fenêtre native commande. Écrire une seconde fabrique dans la fenêtre
       aurait donné deux en-têtes, deux attestations et deux mises en page — et
       le jour où l'une change, c'est l'autre qu'on remet au comptable.
       ⚠ Ils réutilisent `wrap`, `header`, `attest` et `fmtP` tels quels : c'est
       tout l'intérêt d'être ici.

       ⚠⚠ ATTENTION AU NOM. Le type `grand-livre` existe DÉJÀ plus haut, et ce
       n'est PAS la même chose : c'est le JOURNAL DES VENTES de l'écran Impôt,
       une ligne par commande. Celui-ci est le vrai grand livre — un solde par
       COMPTE. Deux choses sous un même mot, c'est exactement ce qui fait
       imprimer le mauvais document à quelqu'un qui demande « le grand livre ».
       D'où le préfixe `livre-` sur les quatre, sans toucher à l'ancien. */
    else if (type.indexOf('livre-') === 0) {
      if (typeof GrandLivre === 'undefined' || !GrandLivre.livreCoeur) {
        Toast.show('Le livre de comptes n\u2019est pas charg\u00e9.', 'error'); return 'livre_absent';
      }
      const L = GrandLivre.livreCoeur({ annee: _impotYear });
      const per = `1<sup>er</sup> janvier au 31 d\u00e9cembre ${_impotYear}`;
      /* ⚠ LE RAPPROCHEMENT VOYAGE SUR L'IMPRIMÉ, PAS SEULEMENT À L'ÉCRAN. Un
         document qu'on remet à un comptable doit porter son propre contrôle :
         sans lui, rien ne distingue une page juste d'une page fausse une fois
         qu'elle est sortie de l'application. */
      const rap = L.rapprochement || {};
      const controle = rap.resultatDeCompta === null || rap.resultatDeCompta === undefined
        ? `<div class="note" style="border-left:3px solid #b45309">\u26a0 Le r\u00e9sultat n\u2019a pu \u00eatre compar\u00e9 \u00e0 aucun autre calcul.</div>`
        : (rap.concorde
          ? `<div class="note">\u2713 <strong>Contr\u00f4le de coh\u00e9rence :</strong> le r\u00e9sultat obtenu par le livre (${fmtP(rap.resultatDuLivre)}) \u00e9gale celui calcul\u00e9 par un tout autre chemin (${fmtP(rap.resultatDeCompta)}${rap.effetManuel ? ' + ' + fmtP(rap.effetManuel) + ' d\u2019\u00e9critures manuelles' : ''}).</div>`
          : `<div class="note" style="border-left:3px solid #c00"><strong>\u26a0 LES DEUX CALCULS DIVERGENT de ${fmtP(rap.ecart)}.</strong> L\u2019un des deux est faux : ne pas remettre ce document tant que l\u2019\u00e9cart n\u2019est pas expliqu\u00e9.</div>`);
      const trous = (L.avertissements || []).length
        ? `<div class="note" style="border-left:3px solid #b45309;margin-top:2mm"><strong>Ce que ce document ne dit pas :</strong> ${(L.avertissements || []).map((a) => a.code).join(' \u00b7 ')}. Le d\u00e9tail est \u00e0 l\u2019\u00e9cran, onglet correspondant.</div>`
        : '';
      const ids = `
        <div class="info-box">
          <div class="info-row"><span class="info-lbl">NEQ :</span><span class="info-val">${biz.neq||'\u2014'}</span></div>
          <div class="info-row"><span class="info-lbl">Num\u00e9ro TPS :</span><span class="info-val">${biz.tpsNo||'\u2014'}</span></div>
          <div class="info-row"><span class="info-lbl">Num\u00e9ro TVQ :</span><span class="info-val">${biz.tvqNo||'\u2014'}</span></div>
          <div class="info-row"><span class="info-lbl">\u00c9critures :</span><span class="info-val">${L.nbDerivees} d\u00e9riv\u00e9e(s) \u00b7 ${L.nbManuelles} manuelle(s)</span></div>
        </div>`;
      const nomCompte = (code) => { const c = (L.comptes||[]).find((x) => x.code === code); return c ? c.nom : code; };

      if (type === 'livre-journal') {
        html = wrap(`Journal g\u00e9n\u00e9ral \u2014 ${_impotYear} \u2014 ${biz.name||'Entreprise'}`, `
          ${header}
          <div class="doc-title-block">
            <div class="doc-agency">Livre comptable en partie double \u00b7 Usage interne et v\u00e9rification</div>
            <div class="doc-title">Journal g\u00e9n\u00e9ral \u2014 ${_impotYear}</div>
            <div class="doc-period">${(L.journal||[]).length} \u00e9criture(s) \u00b7 ${per}</div>
          </div>
          ${ids}${controle}${trous}
          <table class="ledger" style="margin-top:4mm">
            <thead><tr><th>Date</th><th>Libell\u00e9 / compte</th><th style="text-align:right">D\u00e9bit</th><th style="text-align:right">Cr\u00e9dit</th></tr></thead>
            <tbody>${(L.journal||[]).map((e, i) => `
              <tr style="background:${i%2===0?'#fff':'#f8f8f8'}"><td style="padding:1.2mm 2.5mm;white-space:nowrap;font-size:8.5pt">${e.date}</td>
                <td style="padding:1.2mm 2.5mm;font-weight:700">${e.libelle}</td>
                <td class="n" style="font-weight:700">${fmtP(e.total)}</td><td class="n" style="font-weight:700">${fmtP(e.total)}</td></tr>
              ${(e.lignes||[]).map((l) => `<tr style="background:${i%2===0?'#fff':'#f8f8f8'}"><td></td>
                <td style="padding:0.8mm 2.5mm 0.8mm 8mm;color:#444;font-size:8pt">${l.compte} \u2014 ${nomCompte(l.compte)}</td>
                <td class="n" style="color:#444">${l.debit?fmtP(l.debit):''}</td><td class="n" style="color:#444">${l.credit?fmtP(l.credit):''}</td></tr>`).join('')}
            `).join('')}</tbody>
          </table>
          ${attest}`);
      }

      else if (type === 'livre-grand') {
        const TY = { actif:'ACTIF', passif:'PASSIF', capitaux:'CAPITAUX PROPRES', produit:'PRODUITS', charge:'CHARGES' };
        const mouv = (L.livre||[]).filter((c) => c.debit !== 0 || c.credit !== 0);
        html = wrap(`Grand livre g\u00e9n\u00e9ral \u2014 ${_impotYear} \u2014 ${biz.name||'Entreprise'}`, `
          ${header}
          <div class="doc-title-block">
            <div class="doc-agency">Livre comptable en partie double \u00b7 Usage interne et v\u00e9rification</div>
            <div class="doc-title">Grand livre g\u00e9n\u00e9ral \u2014 ${_impotYear}</div>
            <div class="doc-period">${mouv.length} compte(s) mouvement\u00e9(s) \u00b7 ${per}</div>
          </div>
          ${ids}${controle}${trous}
          <table class="ledger" style="margin-top:4mm">
            <thead><tr><th>Compte</th><th>Ligne fiscale</th><th style="text-align:right">D\u00e9bit</th><th style="text-align:right">Cr\u00e9dit</th><th style="text-align:right">Solde</th></tr></thead>
            <tbody>${['actif','passif','capitaux','produit','charge'].map((t) => {
              const g = mouv.filter((c) => c.type === t);
              if (!g.length) return '';
              return `<tr class="cat"><td colspan="5" style="padding:1.5mm 2.5mm">${TY[t]}</td></tr>`
                + g.map((c, i) => `<tr style="background:${i%2===0?'#fff':'#f8f8f8'}">
                    <td style="padding:1.2mm 2.5mm">${c.code} \u2014 ${c.nom}</td>
                    <td style="padding:1.2mm 2.5mm;font-size:7.5pt;color:#686868">${c.ligne||'\u2014'}</td>
                    <td class="n">${fmtP(c.debit)}</td><td class="n">${fmtP(c.credit)}</td>
                    <td class="n" style="font-weight:700">${fmtP(c.solde)}</td></tr>`).join('');
            }).join('')}</tbody>
          </table>
          ${attest}`);
      }

      else if (type === 'livre-balance') {
        const b = L.balance || {};
        html = wrap(`Balance de v\u00e9rification \u2014 ${_impotYear} \u2014 ${biz.name||'Entreprise'}`, `
          ${header}
          <div class="doc-title-block">
            <div class="doc-agency">Livre comptable en partie double \u00b7 Usage interne et v\u00e9rification</div>
            <div class="doc-title">Balance de v\u00e9rification \u2014 ${_impotYear}</div>
            <div class="doc-period">${per}</div>
          </div>
          ${ids}${controle}${trous}
          <table class="ledger" style="margin-top:4mm">
            <thead><tr><th>Compte</th><th style="text-align:right">D\u00e9bit</th><th style="text-align:right">Cr\u00e9dit</th></tr></thead>
            <tbody>${(b.lignes||[]).map((c, i) => `<tr style="background:${i%2===0?'#fff':'#f8f8f8'}">
                <td style="padding:1.2mm 2.5mm">${c.code} \u2014 ${c.nom}</td>
                <td class="n">${fmtP(c.debit)}</td><td class="n">${fmtP(c.credit)}</td></tr>`).join('')}
              <tr class="foot"><td style="padding:2.5mm">TOTAUX</td><td class="n">${fmtP(b.totalDebit)}</td><td class="n">${fmtP(b.totalCredit)}</td></tr>
            </tbody>
          </table>
          <div class="note" style="margin-top:3mm${b.equilibree?'':';border-left:3px solid #c00'}">${b.equilibree
            ? '\u2713 <strong>Balance \u00e9quilibr\u00e9e :</strong> les d\u00e9bits \u00e9galent les cr\u00e9dits au cent.'
            : '<strong>\u26a0 BALANCE D\u00c9S\u00c9QUILIBR\u00c9E</strong> \u2014 \u00e9cart de ' + fmtP(b.ecart) + '. Une \u00e9criture bancale a franchi le contr\u00f4le : ce document ne doit pas \u00eatre remis.'}</div>
          ${attest}`);
      }

      else if (type === 'livre-bilan') {
        const bi = L.bilan || {};
        const bloc = (titre, liste, total) => `
          <tr class="cat"><td colspan="2" style="padding:1.5mm 2.5mm">${titre}</td></tr>
          ${(liste||[]).map((c, i) => `<tr style="background:${i%2===0?'#fff':'#f8f8f8'}">
            <td style="padding:1.2mm 2.5mm">${c.code} \u2014 ${c.nom}</td><td class="n">${fmtP(c.solde)}</td></tr>`).join('')}
          <tr class="sub"><td style="padding:1.5mm 2.5mm">Total</td><td class="n">${fmtP(total)}</td></tr>`;
        html = wrap(`Bilan \u2014 ${_impotYear} \u2014 ${biz.name||'Entreprise'}`, `
          ${header}
          <div class="doc-title-block">
            <div class="doc-agency">Livre comptable en partie double \u00b7 Usage interne et v\u00e9rification</div>
            <div class="doc-title">Bilan au 31 d\u00e9cembre ${_impotYear}</div>
            <div class="doc-period">${per}</div>
          </div>
          ${ids}${controle}${trous}
          <table class="ledger" style="margin-top:4mm">
            <tbody>
              ${bloc('ACTIF', bi.actif, bi.totalActif)}
              ${bloc('PASSIF', bi.passif, bi.totalPassif)}
              <tr class="cat"><td colspan="2" style="padding:1.5mm 2.5mm">CAPITAUX PROPRES</td></tr>
              ${(bi.capitaux||[]).map((c, i) => `<tr style="background:${i%2===0?'#fff':'#f8f8f8'}"><td style="padding:1.2mm 2.5mm">${c.code} \u2014 ${c.nom}</td><td class="n">${fmtP(c.solde)}</td></tr>`).join('')}
              <tr><td style="padding:1.2mm 2.5mm">R\u00e9sultat de l\u2019exercice</td><td class="n">${fmtP(bi.resultatExercice)}</td></tr>
              <tr class="sub"><td style="padding:1.5mm 2.5mm">Total</td><td class="n">${fmtP(bi.totalCapitaux)}</td></tr>
            </tbody>
          </table>
          <div class="note" style="margin-top:3mm"><strong>\u00c9quation :</strong> actif ${fmtP(bi.totalActif)} = passif ${fmtP(bi.totalPassif)} + capitaux propres ${fmtP(bi.totalCapitaux)}. Elle est vraie d\u00e8s que chaque \u00e9criture s\u2019\u00e9quilibre : elle ne prouve donc pas que les chiffres sont justes, seulement que le journal est sain.</div>
          ${(bi.sansOuverture ? `<div class="note" style="border-left:3px solid #b45309;margin-top:2mm"><strong>\u26a0 Aucun solde d\u2019ouverture n\u2019a \u00e9t\u00e9 pos\u00e9.</strong> L\u2019encaisse et le stock partent de z\u00e9ro : l\u2019encaisse affiche ${fmtP(bi.encaisse)}. Une seule \u00e9criture manuelle d\u2019ouverture corrige tout le reste.</div>` : '')}
          ${attest}`);
      }
    }

    /* (2026-10-25, audit F1) `_printDoc` REND SON VERDICT : true, ou un motif (« livre_absent », « vide »,
       « fenetre_bloquee »). Les cœurs de la fenêtre native répondaient « ok » même quand rien ne s'ouvrait —
       le seul Toast s'affichait dans la fenêtre principale, invisible depuis la fenêtre native. */
    if (!html) return 'vide';
    const win = window.open('', '_blank', 'width=900,height=700,scrollbars=yes');
    if (!win) { Toast.show('Autorisez les pop-ups pour ce site pour ouvrir les documents.', 'error'); return 'fenetre_bloquee'; }
    win.document.write(html);
    win.document.close();
    win.focus();
    // Un aperçu n'imprime pas tout de suite (l'usager clique dans la fenêtre) 
    // sans « preview », l'impression se déclenche d'elle-même au chargement.
    if (!preview) {
      _logPrint({ kind: 'report', via: 'navigateur', label: 'Document fiscal — ' + type + ' · exercice ' + _impotYear,
        printer: 'Imprimante par défaut du système' });
    }
    return true;
  };
const _impotAnnee = (a) => {
    const n = parseInt(a, 10);
    return (n >= 2000 && n <= 2200) ? n : new Date().getFullYear();
  };
const _remiseTrimCalcul = (an, qi) => {
    const mois = [[0,1,2],[3,4,5],[6,7,8],[9,10,11]][qi] || [0,1,2];
    const dans = (iso) => { const d = new Date(iso); return d.getFullYear() === an && mois.includes(d.getMonth()); };
    const qo = DB.getOrders().filter(o => o.status !== 'cancelled' && dans(o.createdAt));
    const qr = DB.getRefunds().filter(r => dans(r.createdAt));
    const r2 = (n) => Math.round((n || 0) * 100) / 100;
    const net = r2(qo.reduce((s,o)=>s+Compta.venteNetteDe(o),0) - qr.reduce((s,r)=>s+(r.subtotal||0),0));
    const tps = r2(qo.reduce((s,o)=>s+Tax.gstHst(o),0) - qr.reduce((s,r)=>s+Tax.gstHst(r),0));
    const tvq = r2(qo.reduce((s,o)=>s+Tax.qst(o),0) - qr.reduce((s,r)=>s+Tax.qst(r),0));
    const cti = r2((typeof Expenses !== 'undefined' && Expenses.totalTpsTrim) ? Expenses.totalTpsTrim(an, qi) : 0);
    const rti = r2((typeof Expenses !== 'undefined' && Expenses.totalTvqTrim) ? Expenses.totalTvqTrim(an, qi) : 0);
    const tpsNette = r2(tps - cti), tvqNette = r2(tvq - rti);
    return { qo, qr, net, tps, tvq, cti, rti, tpsNette, tvqNette, totalNet: r2(tpsNette + tvqNette) };
  };
const _impotRemb = (an) => DB.getRefunds()
    .filter((r) => new Date(r.createdAt).getFullYear() === an);
const _impotDocumentCoeur = (type, annee, trimestre) => {
    const DOCS = ['tps-trim', 'tps-annuel', 't2125', 'tp80', 'grand-livre', 'inventaire'];
    if (DOCS.indexOf(String(type || '')) < 0) return { ok: false, motif: 'document_inconnu' };
    const an = _impotAnnee(annee);
    const avant = _impotYear;
    _impotYear = an;
    try {
      const q = Math.max(0, Math.min(3, parseInt(trimestre, 10) || 0));
      const v = _printDoc(String(type), { quarter: q, preview: true });
      if (v !== true) return { ok: false, motif: v || 'echec' };
      return { ok: true, annee: an, trimestre: q };
    } catch (e) {
      return { ok: false, motif: 'echec', detail: String((e && e.message) || e) };
    } finally { _impotYear = avant; }
  };
return { _impotDocumentCoeur };
})();
const Pont = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const _ouvrirFenetre = env._ouvrirFenetre;
const impotDocument = (type, annee, trimestre) => {
    if (!_session()) return _non('session');
    if (!_droit('impot')) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._impotDocumentCoeur) return _non('indisponible');
    return Admin._impotDocumentCoeur(String(type || ''), annee, trimestre);
  };
return { impotDocument };
})();
return { Tax, Compta, Expenses, Vehicules, Payments, GrandLivre, Admin, Pont, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["impot"] };
};
