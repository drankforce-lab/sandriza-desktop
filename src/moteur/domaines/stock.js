'use strict';
/* ══ LE DOMAINE STOCK (étape 2) — porté de pont.js (stockContexte, stockReappro, …) ══
   Les aides de données du site (codes couleur, SKU de variante, seuils) sont recopiées à l'octet près : site-data.js. */
const { non } = require('../outils');
const D = require('../donnees');
const SD = require('../site-data');
const CLES = require('../cles.json');
const PE = require('../produits-ecriture');

// pont.js _invLire : lire l'inventaire.
const invLire = async (ctx) => (await ctx.droit('inventory')) || (await ctx.droit('inventory:edit')) || (await ctx.droit('products'));

/* (2026-12-28) Le total ne compte que les variantes qui existent encore — comme les rapports du site (_validStockValues). */
const clesComptees = (p) => {
  const cles = Object.keys((p && p.stock) || {}), v = new Set();
  ((p && p.sizes) || []).forEach((t) => ((p && p.colors) || []).forEach((c) => v.add(t + '-' + c)));
  return v.size ? cles.filter((k) => v.has(k)) : cles;
};

/* pont.js _rondProduit : le « rond » d'un produit dans les listes (photo https, couleur et nom de sa catégorie). */
function rondProduit(mg) {
  let cats = [], prods = {};
  try { cats = D.categoriesInventaire(mg) || []; } catch (e) { cats = []; }
  const labels = CLES.CAT_LABELS || {};
  try { (D.produits(mg) || []).forEach((p) => { prods[p.id] = p; }); } catch (e) { prods = {}; }
  return (pid) => {
    const p = prods[String(pid || '')];
    if (!p) return { image: '', couleurCat: '', categorieNom: '' };
    const c = cats.find((x) => x.catKey === p.category) || {};
    return {
      image: (/^https:\/\//i.test(String(p.image || '')) && String(p.image).length < 2048) ? String(p.image) : '',
      couleurCat: c.color || '', categorieNom: c.name || labels[p.category] || p.category || '',
    };
  };
}

/* admin.js _stockEcrire : la grille COMPLÈTE (sinon refus, en nommant les variantes absentes), seuils et emplacements
   contrôlés, puis une écriture PARTIELLE des seules variantes touchées avec détection de conflit (`expect` = le stock
   de l'ouverture) ; un faux conflit (variantes touchées ailleurs, ou serveur déjà à ma valeur) se rejoue une fois. */
async function stockEcrire(ctx, id, saisie) {
  if (!(await ctx.droit('inventory:edit'))) return { ok: false, motif: 'droit' };
  const mg = ctx.magasin, A = SD.aides(mg);
  const p = D.produit(mg, id);
  if (!p) return { ok: false, motif: 'introuvable' };
  const d = (saisie && typeof saisie === 'object') ? saisie : {};
  const entrees = Array.isArray(d.variantes) ? d.variantes : [];
  const attendues = [];
  (p.sizes || []).forEach(s => (p.colors || []).forEach(c => attendues.push(`${s}-${c}`)));
  const recues = new Set(entrees.map(v => String((v && v.cle) || '')));
  const absentes = attendues.filter(k => !recues.has(k));
  if (absentes.length > 0) return { ok: false, motif: 'grille_incomplete', absentes };
  const valides = new Set(attendues);
  const stock = {};
  const warehouseLocations = {};
  const lowStockVar = {};
  const hasWarehouses = D.entrepots(mg).length > 0;
  const manquants = [], seuilsInvalides = [];
  entrees.forEach(v => {
    const key = String((v && v.cle) || '');
    if (!valides.has(key)) return;
    const qty = Math.max(0, parseInt(v.qte, 10) || 0);
    stock[key] = qty;
    const sRaw = (v.seuil === null || v.seuil === undefined) ? '' : String(v.seuil).trim();
    if (sRaw !== '') {
      const n = Math.floor(Number(sRaw));
      if (!Number.isFinite(n) || n < 0) seuilsInvalides.push(key);
      else lowStockVar[key] = n;
    }
    const wh = String((v && v.entrepot) || '');
    if (wh) warehouseLocations[key] = wh;
    else if (qty > 0 && hasWarehouses) manquants.push(key);
  });
  if (seuilsInvalides.length > 0) return { ok: false, motif: 'seuil_invalide', seuilsInvalides, manquants: [] };
  if (manquants.length > 0) return { ok: false, motif: 'emplacement_requis', manquants, seuilsInvalides: [] };
  const etiquettes = [];
  if (p.sku) attendues.forEach(key => {
    const q = stock[key] || 0;
    if (q <= 0) return;
    const e = entrees.find(v => String((v && v.cle) || '') === key) || {};
    const s = (e.taille != null) ? String(e.taille) : String(key).split('-')[0];
    const c = (e.couleur != null) ? String(e.couleur) : String(key).split('-').slice(1).join('-');
    etiquettes.push({ pid: id, sku: A.variantSku(p, s, c), name: p.name, size: s, color: c, qty: q });
  });
  const _b = (d.base && typeof d.base === 'object') ? d.base : null;
  const _base = _b ? { stock: _b.stock || {}, locs: _b.locs || {} }
                   : { stock: p.stock || {}, locs: p.warehouseLocations || {} };
  const _miennes = Object.keys(stock).filter(k => (stock[k] || 0) !== (_base.stock[k] || 0));
  let _envoye = null;
  const _ecrire = async (base) => {
    const fusionStock = Object.assign({}, base.stock);
    _miennes.forEach(k => { fusionStock[k] = stock[k]; });
    // (2026-12-28) le stock d'une variante retirée ne survit pas à l'enregistrement (même règle que la fiche)
    Object.keys(PE.stockRetire(fusionStock, p.sizes, p.colors)).forEach(k => { fusionStock[k] = 0; });
    const fusionLocs = Object.assign({}, base.locs, warehouseLocations);
    _envoye = { stock: fusionStock, warehouseLocations: fusionLocs, lowStockVar };
    return PE.upsertPatch(ctx, 'products', id, _envoye, { stock: base.stock });
  };
  let _r = await _ecrire(_base);
  if (_r && _r.conflit) {
    const _serveur = _r.actuel.stock || {};
    const _memes = _miennes.filter(k => (_serveur[k] || 0) !== (_base.stock[k] || 0));
    const _vraisConflits = _memes.filter(k => (_serveur[k] || 0) !== (stock[k] || 0));
    if (_vraisConflits.length === 0) {
      _r = await _ecrire({ stock: _serveur, locs: _base.locs });
      if (_r && _r.conflit) {
        const _serveur2 = (_r.actuel && _r.actuel.stock) || {};
        PE.produitLocal(ctx, id, { stock: _serveur2 });
        return { ok: false, motif: 'conflit', serveur: _serveur2,
          conflits: _miennes.filter(k => (_serveur2[k] || 0) !== (stock[k] || 0)).map(k => ({ cle: k, actuel: _serveur2[k] || 0 })) };
      }
    } else {
      PE.produitLocal(ctx, id, { stock: _serveur });
      return { ok: false, motif: 'conflit', serveur: _serveur,
        conflits: _vraisConflits.map(k => ({ cle: k, actuel: _serveur[k] || 0 })) };
    }
  }
  if (_r && _r.absent) {
    PE.produitMaj(ctx, id, { stock, warehouseLocations, lowStockVar });
  } else if (!_r || (!_r.ok && !_r.conflit)) {
    const _err = String((_r && _r.erreur) || '');
    const _expiree = _err.indexOf('unauthorized') >= 0 || _err.indexOf('401') >= 0;
    return { ok: false, motif: _expiree ? 'session_expiree' : 'reseau', erreur: _err };
  } else {
    PE.produitLocal(ctx, id, _envoye || { stock, warehouseLocations, lowStockVar });
  }
  let avisRetour = [];
  try { avisRetour = JSON.parse(mg.get('elg_stock_notifs')) || []; } catch (e) { avisRetour = []; }
  const notifs = (Array.isArray(avisRetour) ? avisRetour : [])
    .filter(n => !n.notified && n.productId === id && (stock[`${n.size}-${n.color}`] || 0) > 0);
  return { ok: true, nom: p.name || '', etiquettes, notifs, avis: [] };
}

/* data.js skuGenerateur : le plus petit numéro libre de la catégorie, le catalogue lu UNE fois, les numéros réservés
   au fil des attributions. */
function skuGenerateur(mg) {
  const cats = D.categoriesInventaire(mg);
  const prods = D.produits(mg);
  const pris = {};
  const prisDe = (prefix) => {
    if (pris[prefix]) return pris[prefix];
    const s = new Set();
    D.skusDe(prods).forEach((k) => { if (k.startsWith(prefix)) { const n = parseInt(k.slice(prefix.length), 10); if (!isNaN(n)) s.add(n); } });
    return (pris[prefix] = { s, bas: 1 });
  };
  return (catKey) => {
    const cat = cats.find((c) => c.catKey === catKey);
    if (!cat) return null;
    const prefix = cat.code + '-';
    const u = prisDe(prefix);
    let n = u.bas;
    while (u.s.has(n)) n++;
    u.s.add(n); u.bas = n + 1;
    return `${cat.code}-${String(n).padStart(6, '0')}`;
  };
}
// pont.js _lotVerdict / _lot : le compte rendu d'un lot, celui du SERVEUR.
async function lot(ctx, changes) {
  const r = await PE.produitsLot(ctx, changes);
  if (!r) return non('echec');
  const v = { ok: r.confirmes > 0 || r.demandes === 0, n: r.confirmes, demandes: r.demandes, nonConfirmes: (r.echecs || []).length };
  if (!r.local) { v.quota = true; v.motifLocal = 'quota'; }
  if (!v.ok) { v.motif = 'serveur'; v.detail = v.nonConfirmes + ' modification(s) refusée(s) ou injoignable(s) — rien n’a été confirmé par le serveur.'; }
  return v;
}
// pont.js _idsConnus : les produits des identifiants reçus (sans doublon, inconnus écartés).
function idsConnus(mg, ids) {
  const liste = Array.isArray(ids) ? [...new Set(ids.filter(Boolean).map(String))] : [];
  const parId = {}; (D.produits(mg) || []).forEach((p2) => { parId[p2.id] = p2; });
  return liste.map((id) => parId[id]).filter(Boolean);
}

/* ══ LIEUX ET EMPLACEMENTS (data.js getLieux…deleteWarehouse, warehouseLabel, migrerLieux) ══
   Écriture ENTRÉE PAR ENTRÉE (config_list_upsert / config_list_remove) : la copie locale est posée SANS sa synchro, le
   serveur reçoit seulement l'entrée touchée (deux postes ne s'écrasent pas). */
const ECR = require('../ecritures');
const lireListe = (mg, k) => { try { return JSON.parse(mg.get(k)) || []; } catch (e) { return []; } };
const listeUpsert = (ctx, cle, item) => ECR.fiable(ctx, 'config_list_upsert', { key: cle, item, position: 'append' }, 'liste : ' + cle).then(() => true, () => false);
const listeRetirer = (ctx, cle, id) => ECR.fiable(ctx, 'config_list_remove', { key: cle, id }, 'liste : ' + cle).then(() => true, () => false);
const LE = {
  lieux: (mg) => lireListe(mg, 'elg_lieux'),
  entrepots: (mg) => lireListe(mg, 'elg_warehouses'),
  lieu: (mg, id) => LE.lieux(mg).find(l => l.id === id),
  entrepot: (mg, id) => LE.entrepots(mg).find(w => w.id === id),
  poserLieux: (ctx, l, change) => { ctx.magasin.set('elg_lieux', JSON.stringify(l)); if (change && change.id) listeUpsert(ctx, 'lieux', change); },
  poserEntrepots: (ctx, w, change) => { ctx.magasin.set('elg_warehouses', JSON.stringify(w)); if (change && change.id) listeUpsert(ctx, 'warehouses', change); },
  creerLieu: (ctx, data) => {
    const ls = LE.lieux(ctx.magasin);
    const l = Object.assign({ id: PE.prochainId(ctx, 'lieu', new Set(ls.map(x => x.id))), createdAt: new Date(ctx.maintenant()).toISOString() }, data);
    ls.push(l); LE.poserLieux(ctx, ls, l);
    return l;
  },
  majLieu: (ctx, id, data) => {
    const ls = LE.lieux(ctx.magasin); const i = ls.findIndex(l => l.id === id);
    if (i < 0) return null;
    ls[i] = Object.assign({}, ls[i], data); LE.poserLieux(ctx, ls, ls[i]);
    return ls[i];
  },
  retirerLieu: (ctx, id) => { ctx.magasin.set('elg_lieux', JSON.stringify(LE.lieux(ctx.magasin).filter(l => l.id !== id))); return listeRetirer(ctx, 'lieux', id); },
  creerEntrepot: (ctx, data) => {
    const ws = LE.entrepots(ctx.magasin);
    const w = Object.assign({ id: PE.prochainId(ctx, 'wh', new Set(ws.map(x => x.id))), createdAt: new Date(ctx.maintenant()).toISOString() }, data);
    ws.push(w); LE.poserEntrepots(ctx, ws, w);
    return w;
  },
  majEntrepot: (ctx, id, data) => {
    const ws = LE.entrepots(ctx.magasin); const i = ws.findIndex(w => w.id === id);
    if (i < 0) return null;
    ws[i] = Object.assign({}, ws[i], data); LE.poserEntrepots(ctx, ws, ws[i]);
    return ws[i];
  },
  retirerEntrepot: (ctx, id) => { ctx.magasin.set('elg_warehouses', JSON.stringify(LE.entrepots(ctx.magasin).filter(w => w.id !== id))); return listeRetirer(ctx, 'warehouses', id); },
  libelle: (mg, w, lieuNom) => {
    const nom = (lieuNom !== undefined) ? lieuNom
      : (w && w.lieuId ? ((LE.lieu(mg, w.lieuId) || {}).nom || '') : '');
    const parts = [nom, (w && w.casier) || '', (w && w.section) || ''].map(s => String(s || '').trim());
    const compose = parts.filter(Boolean).join(' - ');
    return compose || String((w && w.code) || '').trim();
  },
  migrer: (ctx) => {
    const ws = LE.entrepots(ctx.magasin);
    const aFaire = ws.filter(w => w && !w.lieuId);
    if (!aFaire.length) return { crees: [], repartis: 0 };
    const parNom = {};
    LE.lieux(ctx.magasin).forEach(l => { parNom[String(l.nom || '').toLowerCase()] = l; });
    const crees = [];
    let repartis = 0;
    aFaire.forEach((w) => {
      const parts = String(w.code || '').split(' - ').map(s => s.trim()).filter(Boolean);
      if (parts.length !== 3) {
        LE.majEntrepot(ctx, w.id, { casier: String(w.code || '').trim(), section: '', lieuId: '' });
        return;
      }
      const [nom, casier, section] = parts;
      let lieu = parNom[nom.toLowerCase()];
      if (!lieu) { lieu = LE.creerLieu(ctx, { nom, adresse: '' }); parNom[nom.toLowerCase()] = lieu; crees.push(nom); }
      LE.majEntrepot(ctx, w.id, { lieuId: lieu.id, casier, section, code: LE.libelle(ctx.magasin, { casier, section }, nom) });
      repartis++;
    });
    return { crees, repartis };
  },
  // admin.js _warehouseUsageCount : combien de variantes rangées à cet emplacement.
  usage: (mg, id) => { let n = 0; D.produits(mg).forEach(p => { Object.values(p.warehouseLocations || {}).forEach(whId => { if (whId === id) n++; }); }); return n; },
};

module.exports = {
  // pont.js stockEntrepots : les lieux et les emplacements (migration des anciens libellés comprise).
  'stock:entrepots': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await invLire(ctx))) return non('droit');
    /* (2026-12-02, sa capture : « Variantes assignées » à 0 partout) LE COMPTE LIT warehouseLocations, UN CHAMP PRIVÉ des
       produits : la liste de fetch_all ne le porte pas. La page l'avait déjà chargé (productsEnsureFull, une fois par vie) ;
       en mode natif personne ne le faisait avant cet écran. On le charge ici, comme Photos. */
    if (ctx.effets && ctx.effets.produitsComplets) { try { await ctx.effets.produitsComplets(); } catch (e) {} }
    let migre = { crees: [], repartis: 0 };
    try { migre = LE.migrer(ctx) || migre; } catch (e) {}
    const lieux = LE.lieux(ctx.magasin).map(l => ({ id: l.id, nom: l.nom || '', adresse: l.adresse || '' }));
    const parId = {};
    lieux.forEach(l => { parId[l.id] = l; });
    return { ok: true,
      peutAjouter: await ctx.droit('inventory:add'), peutEcrire: await ctx.droit('inventory:edit'),
      peutSupprimer: await ctx.droit('inventory:delete'),
      migre,
      lieux,
      lignes: LE.entrepots(ctx.magasin).map(w => ({ id: w.id, code: w.code || '',
        reference: w.reference || '',
        lieuId: w.lieuId || '', casier: w.casier || '', section: w.section || '',
        lieuNom: (parId[w.lieuId] || {}).nom || '', adresse: (parId[w.lieuId] || {}).adresse || '',
        usage: LE.usage(ctx.magasin, w.id) })),
    };
  },
  // pont.js stockLieuEcrire : créer ou renommer un lieu (nom unique) ; ses emplacements recomposent leur libellé.
  'stock:lieuEcrire': async (ctx, id, nom, adresse) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit(id ? 'inventory:edit' : 'inventory:add'))) return non('droit');
    const n = String(nom || '').trim();
    if (!n) return non('nom_requis');
    const a = String(adresse || '').trim();
    const double = LE.lieux(ctx.magasin).find(l => l.id !== String(id || '')
      && String(l.nom || '').trim().toLowerCase() === n.toLowerCase());
    if (double) return { ok: false, motif: 'nom_double', nom: n };
    let lieu;
    if (id) {
      if (!LE.lieu(ctx.magasin, String(id))) return non('introuvable');
      lieu = LE.majLieu(ctx, String(id), { nom: n, adresse: a });
    } else {
      lieu = LE.creerLieu(ctx, { nom: n, adresse: a });
    }
    LE.entrepots(ctx.magasin).forEach((w) => {
      if (w.lieuId !== lieu.id) return;
      const code = LE.libelle(ctx.magasin, w, lieu.nom);
      if (code !== w.code) LE.majEntrepot(ctx, w.id, { code });
    });
    return { ok: true, id: lieu.id };
  },
  // pont.js stockLieuSupprimer : refusé tant qu'un emplacement y est rattaché.
  'stock:lieuSupprimer': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('inventory:delete'))) return non('droit');
    const l = LE.lieu(ctx.magasin, String(id || ''));
    if (!l) return non('introuvable');
    const n = LE.entrepots(ctx.magasin).filter(w => w.lieuId === l.id).length;
    if (n > 0) return { ok: false, motif: 'lieu_utilise', n, nom: l.nom || '' };
    LE.retirerLieu(ctx, l.id);
    return { ok: true, nom: l.nom || '' };
  },
  // pont.js stockEntrepotEcrire : créer ou modifier un emplacement (lieu + casier + section ; ancienne forme : un texte).
  'stock:entrepotEcrire': async (ctx, id, champs, referenceHeritee) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit(id ? 'inventory:edit' : 'inventory:add'))) return non('droit');
    const ancienneForme = (typeof champs === 'string');
    const d = ancienneForme
      ? { casier: String(champs || '').trim(), section: '', lieuId: '', reference: String(referenceHeritee || '').trim() }
      : (champs && typeof champs === 'object' ? champs : {});
    const lieuId = String(d.lieuId || '').trim();
    const casier = String(d.casier || '').trim();
    const section = String(d.section || '').trim();
    const reference = String(d.reference || '').trim();
    if (!lieuId && !casier && !section) return non('code_requis');
    if (lieuId && !LE.lieu(ctx.magasin, lieuId)) return non('lieu_introuvable');
    const nom = lieuId ? ((LE.lieu(ctx.magasin, lieuId) || {}).nom || '') : '';
    const code = LE.libelle(ctx.magasin, { casier, section }, nom);
    if (!code) return non('code_requis');
    if (id) {
      if (!LE.entrepot(ctx.magasin, String(id))) return non('introuvable');
      LE.majEntrepot(ctx, String(id), { code, reference, lieuId, casier, section });
      return { ok: true, id: String(id) };
    }
    const w = LE.creerEntrepot(ctx, { code, reference, lieuId, casier, section });
    return { ok: true, id: w.id };
  },
  // pont.js stockEntrepotSupprimer : refusé tant que des variantes y sont rangées.
  'stock:entrepotSupprimer': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('inventory:delete'))) return non('droit');
    const w = LE.entrepot(ctx.magasin, String(id || ''));
    if (!w) return non('introuvable');
    const usage = LE.usage(ctx.magasin, w.id);
    if (usage > 0) return { ok: false, motif: 'emplacement_utilise', n: usage, code: w.code || '' };
    LE.retirerEntrepot(ctx, w.id);
    return { ok: true, code: w.code || '' };
  },
  // pont.js stockSkuUn : le SKU d'un produit (le premier libre de sa catégorie).
  'stock:skuUn': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('inventory:edit'))) return non('droit');
    const p2 = D.produit(ctx.magasin, String(id || ''));
    if (!p2) return non('introuvable');
    if (p2.sku) return { ok: true, sku: p2.sku, deja: true };
    const sku = D.prochainSku(ctx.magasin, p2.category);
    if (!sku) return non('categorie_sans_code');
    // (2026-12-22) la réponse du serveur est attendue : ce SKU a pu être pris par un collègue au même moment
    const v = await lot(ctx, [{ id: p2.id, data: { sku } }]);
    if (!v.ok) return v;
    return { ok: true, sku };
  },
  // pont.js stockSkuTous : un SKU pour chaque produit qui n'en a pas.
  'stock:skuTous': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('inventory:edit'))) return non('droit');
    const gen = skuGenerateur(ctx.magasin);
    const changes = [];
    (D.produits(ctx.magasin) || []).filter(p2 => !p2.sku).forEach(p2 => {
      const sku = gen(p2.category);
      if (sku) changes.push({ id: p2.id, data: { sku } });
    });
    return lot(ctx, changes);
  },
  // pont.js stockSkuLot : les SKU des produits COCHÉS.
  'stock:skuLot': async (ctx, ids) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('inventory:edit'))) return non('droit');
    const gen = skuGenerateur(ctx.magasin);
    const changes = []; let sansCode = 0;
    idsConnus(ctx.magasin, ids).filter((p2) => !p2.sku).forEach((p2) => {
      const sku = gen(p2.category);
      if (sku) changes.push({ id: p2.id, data: { sku } }); else sansCode++;
    });
    if (!changes.length) return Object.assign(non(sansCode ? 'categorie_sans_code' : 'aucun_produit'), { sansCode });
    return Object.assign(await lot(ctx, changes), { sansCode });
  },
  // pont.js stockVendreLot : mettre en vente les produits cochés ; ceux qui entrent en accès anticipé sont comptés.
  'stock:vendreLot': async (ctx, ids) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('inventory:edit'))) return non('droit');
    const prods = idsConnus(ctx.magasin, ids).filter((p2) => !p2.active);
    if (!prods.length) return non('aucun_produit');
    const r = await lot(ctx, prods.map((p2) => ({ id: p2.id, data: { active: true } })));
    let anticipes = 0;
    try { const PAL = SD.paliers(ctx.magasin, ctx.maintenant); prods.forEach((p2) => { const p3 = D.produit(ctx.magasin, p2.id); if (p3 && PAL.enAccesAnticipe(p3)) anticipes++; }); } catch (e) {}
    return Object.assign(r, { anticipes });
  },
  // pont.js stockVenteFinale : la vente finale, cochée ou décochée, sur des identifiants.
  'stock:venteFinale': async (ctx, ids, activer) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('inventory:edit'))) return non('droit');
    const liste = Array.isArray(ids) ? ids.filter(Boolean).map(String) : [];
    if (!liste.length) return non('aucun_produit');
    const connus = new Set((D.produits(ctx.magasin) || []).map((p2) => p2.id));
    const changes = [...new Set(liste)].filter((id) => connus.has(id)).map((id) => ({ id, data: { finalSale: !!activer } }));
    const r = await lot(ctx, changes);
    return Object.assign(r, { activer: !!activer });
  },
  /* pont.js stockEnregistrer : le verrou de la fiche, l'écriture, puis les avis « de retour en stock » — envoyés si
     l'infolettre est configurée (domaine Clients et marketing : ctx.effets.courrielsRetourStock), sinon la liste des
     adresses à prévenir à la main, rendue à la fenêtre. */
  'stock:enregistrer': async (ctx, id, saisie) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('inventory:edit'))) return non('droit');
    const v = await ctx.verrous.prendre(ctx, 'products', String(id || ''));
    if (!v.ok) return v;
    if (!v.obtenu) return { ok: false, motif: 'verrou', parQui: v.parQui || '' };
    let r;
    try { r = await stockEcrire(ctx, String(id || ''), saisie); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
    if (!r || !r.ok) return r || non('echec');
    let courriels = null;
    if (r.notifs && r.notifs.length) {
      let cfg = {};
      try { cfg = JSON.parse(ctx.magasin.get('elg_nl_cfg')) || { apiKey: '', fromEmail: '' }; } catch (e) { cfg = {}; }
      if (cfg.apiKey && cfg.fromEmail) {
        try {
          const e = await ctx.effets.courrielsRetourStock(r.notifs, String(id || ''));
          courriels = { envoyes: (e && e.sent) || 0, echecs: (e && e.failed) || 0, manuel: false, adresses: [] };
        } catch (e) {
          courriels = { envoyes: 0, echecs: r.notifs.length, manuel: false, adresses: [] };
        }
      } else {
        const vues = {};
        r.notifs.forEach((n) => { if (n && n.email) vues[n.email] = 1; });
        courriels = { envoyes: 0, echecs: 0, manuel: true, adresses: Object.keys(vues) };
      }
    }
    return { ok: true, nom: r.nom, etiquettes: r.etiquettes || [], courriels };
  },
  // pont.js stockContexte : ce que la fenêtre de stock sait avant tout (droit d'écrire, entrepôts, seuil, signataire).
  'stock:contexte': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await invLire(ctx))) return non('droit');
    const s = await ctx.session();
    let entrepots = [];
    try { entrepots = (D.entrepots(ctx.magasin) || []).map((w) => ({ id: w.id, code: w.code || '', nom: w.name || '' })); }
    catch (e) { entrepots = []; }
    return {
      ok: true,
      peutEcrire: await ctx.droit('inventory:edit'),
      entrepots,
      seuilGeneral: (() => { try { return SD.aides(ctx.magasin).lowStockDefault(); } catch (e) { return null; } })(),
      par: [s && s.firstName, s && s.lastName].filter(Boolean).join(' '),
    };
  },

  /* pont.js stockReappro : une ligne par VARIANTE sous son seuil ; rupture d'abord, puis la plus proche de la rupture en
     proportion de son seuil. { page, parPage, q } : la page seule (et son « rond »), avec le vrai total. */
  'stock:reappro': async (ctx, f) => {
    if (!(await ctx.session())) return non('session');
    if (!(await invLire(ctx))) return non('droit');
    const mg = ctx.magasin, A = SD.aides(mg);
    let prods = [];
    try { prods = D.produits(mg) || []; } catch (e) { prods = []; }
    const lignes = [];
    const pagine = SD.pageDemandee(f);
    const rondTout = rondProduit(mg);
    const rond = pagine ? () => ({}) : rondTout;
    prods.forEach((p) => {
      let vs = [];
      try { vs = A.lowStockVariants(p) || []; } catch (e) { vs = []; }
      vs.forEach((v) => {
        let sku = '';
        try { sku = p.sku ? (A.variantSku(p, v.size, v.color) || '') : ''; } catch (e) { sku = ''; }
        lignes.push(Object.assign({ produitId: p.id, nom: p.name || '', cle: v.key, taille: v.size,
          couleur: v.color, couleurLibelle: v.color,
          qte: v.qty, seuil: v.seuil, rupture: !!v.rupture, sku }, rond(p.id)));
      });
    });
    lignes.sort((a, b) => (a.qte === 0 ? -1 : 0) - (b.qte === 0 ? -1 : 0)
      || (a.qte / Math.max(a.seuil, 1)) - (b.qte / Math.max(b.seuil, 1))
      || String(a.nom || '').localeCompare(String(b.nom || ''), 'fr'));
    if (pagine) {
      const vue = f.q ? lignes.filter((r) => SD.qTient(f.q, r.nom, r.sku, r.taille, r.couleur)) : lignes;
      const pg = SD.couper(vue, f, 50);
      pg.lignes = pg.lignes.map((r) => Object.assign(r, rondTout(r.produitId)));
      return Object.assign({ ok: true }, pg, { nbAlertes: lignes.length });
    }
    return { ok: true, lignes };
  },

  /* pont.js stockChercher : un SKU de variante exact (le lecteur de codes-barres) gagne toujours ; sinon trois caractères
     au moins, et douze articles au plus (nom ou SKU). */
  'stock:chercher': async (ctx, texte) => {
    if (!(await ctx.session())) return non('session');
    if (!(await invLire(ctx))) return non('droit');
    const q = String(texte || '').trim();
    if (!q) return { ok: true, sku: null, articles: [] };
    const A = SD.aides(ctx.magasin);
    let prods = [];
    try { prods = D.produits(ctx.magasin) || []; } catch (e) { prods = []; }
    const vs = A.varianteDuCode(q, prods);
    if (vs) return { ok: true, sku: { produitId: vs.p.id, cle: vs.cle }, articles: [] };
    if (q.length < 3) return { ok: true, sku: null, articles: [], court: true };
    const bas = q.toLowerCase();
    const articles = prods.filter((p) =>
      String(p.name || '').toLowerCase().indexOf(bas) >= 0
      || String(p.sku || '').toLowerCase().indexOf(bas) >= 0
    ).slice(0, 12).map((p) => {
      let alertes = 0;
      try { alertes = (A.lowStockVariants(p) || []).length; } catch (e) { alertes = 0; }
      const unites = clesComptees(p).reduce((n, k) => n + (Number((p.stock || {})[k]) || 0), 0);
      return { id: p.id, nom: p.name || '', code: p.sku || '', unites, alertes,
        variantes: ((p.sizes || []).length * (p.colors || []).length) };
    });
    return { ok: true, sku: null, articles };
  },

  /* pont.js stockLire : la grille d'un produit, et l'INSTANTANÉ pris à l'ouverture (référence de la détection de
     conflit à l'enregistrement). */
  'stock:lire': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await invLire(ctx))) return non('droit');
    const mg = ctx.magasin, A = SD.aides(mg);
    let p = null;
    try { p = D.produit(mg, String(id || '')) || null; } catch (e) { p = null; }
    if (!p) return non('introuvable');
    const stock = p.stock || {};
    const locs = p.warehouseLocations || {};
    const seuils = p.lowStockVar || {};
    let seuilHerite = null;
    try {
      seuilHerite = (p.lowStock != null && p.lowStock !== '' && Number(p.lowStock) >= 0)
        ? Number(p.lowStock) : A.lowStockDefault();
    } catch (e) { seuilHerite = null; }
    const variantes = [];
    (p.sizes || []).forEach((s) => (p.colors || []).forEach((c) => {
      const cle = `${s}-${c}`;
      let sku = '';
      try { sku = p.sku ? (A.variantSku(p, s, c) || '') : ''; } catch (e) { sku = ''; }
      let teinte = '#ccc';
      try { teinte = D.couleurHex(mg, c) || '#ccc'; } catch (e) { teinte = '#ccc'; }
      variantes.push({
        cle, taille: String(s), couleur: String(c), couleurLibelle: String(c), sku, teinte,
        qte: Number(stock[cle]) || 0,
        seuil: (seuils[cle] != null && seuils[cle] !== '') ? String(Number(seuils[cle])) : '',
        entrepot: locs[cle] || '',
      });
    }));
    let entrepots = [];
    try { entrepots = (D.entrepots(mg) || []).map((w) => ({ id: w.id, code: w.code || '', nom: w.name || '' })); }
    catch (e) { entrepots = []; }
    return {
      ok: true,
      produit: { id: p.id, nom: p.name || '', sku: p.sku || '', seuilHerite },
      variantes, entrepots,
      base: { stock: JSON.parse(JSON.stringify(stock)), locs: JSON.parse(JSON.stringify(locs)) },
    };
  },

  /* pont.js stockProduits : l'onglet Produits de l'Inventaire — les tuiles (total, ruptures, à commander, unités), les
     filtres (texte, état, catégories, lieu et section), le tri par SKU, la page, et la renumérotation 4→6 proposée. */
  'stock:produits': async (ctx, filtre) => {
    if (!(await ctx.session())) return non('session');
    if (!(await invLire(ctx))) return non('droit');
    const mg = ctx.magasin, A = SD.aides(mg), PAL = SD.paliers(mg, ctx.maintenant);
    const f = (filtre && typeof filtre === 'object') ? filtre : {};
    let prods = [];
    try { prods = D.produits(mg) || []; } catch (e) { prods = []; }
    const stats = {
      total: prods.length,
      inventories: prods.filter(p2 => p2.sku).length,
      sansSku: prods.filter(p2 => !p2.sku).length,
      rupture: 0, aCommander: 0, unites: 0,
    };
    const infos = prods.map(p2 => {
      const unites = clesComptees(p2).reduce((s2, k) => s2 + (Number((p2.stock || {})[k]) || 0), 0);
      let basses = 0;
      try { basses = (A.lowStockVariants(p2) || []).length; } catch (e) { basses = 0; }
      let variantes = 0;
      try { variantes = (A.validStockKeys(p2) || []).length; } catch (e) { variantes = 0; }
      if (unites === 0) stats.rupture++;
      stats.aCommander += basses;
      stats.unites += unites;
      return { p: p2, unites, basses, variantes };
    });
    let vue = infos;
    const q = String(f.q || '').trim().toLowerCase();
    if (q) vue = vue.filter(x => String(x.p.name || '').toLowerCase().indexOf(q) >= 0
      || String(x.p.sku || '').toLowerCase().indexOf(q) >= 0);
    if (f.etat === 'low') vue = vue.filter(x => x.basses > 0);
    else if (f.etat === 'ok') vue = vue.filter(x => x.basses === 0);
    else if (f.etat === 'rupture') vue = vue.filter(x => x.unites === 0);
    const cats = Array.isArray(f.cats) ? f.cats.filter(Boolean) : [];
    if (cats.length) vue = vue.filter(x => cats.indexOf(x.p.category) >= 0);
    const fLieu = String(f.lieuId || '');
    const fSection = String(f.section || '').trim().toLowerCase();
    if (fLieu || fSection) {
      const ents = D.entrepots(mg);
      vue = vue.filter((x) => Object.keys(x.p.warehouseLocations || {}).some((k) => {
        if (!(Number((x.p.stock || {})[k]) > 0)) return false;
        const w = ents.find((e) => e.id === (x.p.warehouseLocations || {})[k]) || {};
        if (fLieu === '_sans') { if (w.lieuId) return false; }
        else if (fLieu && w.lieuId !== fLieu) return false;
        if (fSection && String(w.section || '').toLowerCase().indexOf(fSection) < 0) return false;
        return true;
      }));
    }
    // (2026-12-27) avec ou sans cabine : la fenêtre envoie les fiches (cabine:articles, 'photos')
    // (2026-12-28) avec ou sans fibre agrandie
    if (f.fibre === 'oui' || f.fibre === 'non') vue = vue.filter(x => !!x.p.photoFibre === (f.fibre === 'oui'));
    // (2026-12-28) avec ou sans photo de vêtement plié
    const PHD = require('../photos-donnees'), plies = PHD.pliees(mg);
    if (f.plie === 'oui' || f.plie === 'non') vue = vue.filter(x => !!PHD.plieeDe(plies, x.p) === (f.plie === 'oui'));
    if (f.cabine === 'oui' || f.cabine === 'non') { const cab = new Set((Array.isArray(f.cabIds) ? f.cabIds : []).map(String)); vue = vue.filter(x => cab.has(String(x.p.id))); }
    vue = vue.slice().sort((x, y) => String(x.p.sku || 'zzz').localeCompare(String(y.p.sku || 'zzz')));
    const parPage = Math.max(5, Math.min(200, parseInt(f.parPage, 10) || 25));
    const pages = Math.max(1, Math.ceil(vue.length / parPage));
    let page = parseInt(f.page, 10) || 0;
    if (page > pages - 1) page = pages - 1;
    if (page < 0) page = 0;
    let invCats = [];
    try { invCats = (D.categoriesInventaire(mg) || []).map(c => ({ cle: c.catKey, nom: c.name || c.catKey, couleur: c.color || '#888' })); }
    catch (e) { invCats = []; }
    const labels = CLES.CAT_LABELS || {};
    let pad6 = { n: 0 };
    try {
      const l = (D.produits(mg) || []).map(p => ({ p, neuf: SD.skuPad6(p.sku) })).filter(x => x.neuf && x.neuf !== x.p.sku);
      if (l.length) pad6 = { n: l.length, avant: l[0].p.sku, apres: l[0].neuf };
    } catch (e) {}
    let lieux = [];
    try { lieux = JSON.parse(mg.get('elg_lieux')) || []; } catch (e) { lieux = []; }
    return {
      ok: true, stats, pad6, cats: invCats,
      lieux: (lieux || []).map(l => ({ id: l.id, nom: l.nom || '' })),
      peutEcrire: await ctx.droit('inventory:edit'), peutAjouter: await ctx.droit('inventory:add'),
      peutSupprimer: await ctx.droit('inventory:delete'),
      peutAjouterProduit: await ctx.droit('products:add'),
      total: vue.length, page, pages, parPage,
      lignes: vue.slice(page * parPage, page * parPage + parPage).map(x => ({
        id: x.p.id, sku: x.p.sku || '', nom: x.p.name || '',
        categorie: x.p.category || '',
        categorieNom: (invCats.find(c => c.cle === x.p.category) || {}).nom || labels[x.p.category] || x.p.category || '',
        couleurCat: (invCats.find(c => c.cle === x.p.category) || {}).couleur || '',
        image: (/^https:\/\//i.test(String(x.p.image || '')) && String(x.p.image).length < 2048) ? String(x.p.image) : '',
        tailles: (x.p.sizes || []).length, couleurs: (x.p.colors || []).length,
        unites: x.unites, basses: x.basses, variantes: x.variantes,
        enVente: x.p.active !== false, venteFinale: !!x.p.finalSale,
        fibre: !!x.p.photoFibre, plie: !!PHD.plieeDe(plies, x.p),
        ouvertLe: (() => { try { return (x.p.active !== false && PAL.enAccesAnticipe(x.p)) ? (PAL.finAnticipeMs(x.p) || 0) : 0; } catch (e) { return 0; } })(),
      })),
    };
  },

  // pont.js stockRabaisComptoir : le registre des ventes à rabais du comptoir, par année et par texte.
  'stock:rabaisComptoir': async (ctx, annee, texte) => {
    if (!(await ctx.session())) return non('session');
    if (!(await invLire(ctx))) return non('droit');
    const tous = SD.registres(ctx.magasin)._posRegistreRabais();
    const annees = [...new Set(tous.map(r => new Date(r.date).getFullYear()))].filter(isFinite).sort((a, b) => b - a);
    const an = String(annee || 'all');
    const q = String(texte || '').trim().toLowerCase();
    const vue = tous.filter(r => (an === 'all' || String(new Date(r.date).getFullYear()) === an)
      && (!q || [r.nom, r.sku, r.facture, r.commande, r.client, r.remarque, r.par]
        .some(v => String(v || '').toLowerCase().indexOf(q) >= 0)));
    return {
      ok: true, annees,
      totalRabais: parseFloat(vue.reduce((s2, r) => s2 + (r.rabais || 0), 0).toFixed(2)),
      nbArticles: vue.filter(r => r.type === 'article').reduce((s2, r) => s2 + (r.qte || 0), 0),
      nbVentes: new Set(vue.map(r => r.commandeId)).size,
      lignes: (() => { const rond = rondProduit(ctx.magasin); return vue.map(r => r.produitId ? Object.assign({}, r, rond(r.produitId)) : r); })(),
    };
  },
  // pont.js stockEndommages : la marchandise endommagée (notes d'inventaire des retours), par année.
  'stock:endommages': async (ctx, annee) => {
    if (!(await ctx.session())) return non('session');
    if (!(await invLire(ctx))) return non('droit');
    const tous = SD.registres(ctx.magasin)._getDamagedInventoryRows();
    const annees = [...new Set(tous.map(r => new Date(r.date).getFullYear()))].sort((a, b) => b - a);
    const an = String(annee || 'all');
    const vue = an === 'all' ? tous : tous.filter(r => String(new Date(r.date).getFullYear()) === an);
    return {
      ok: true, annees,
      totalQte: vue.reduce((s2, r) => s2 + (r.qty || 0), 0),
      totalValeur: parseFloat(vue.reduce((s2, r) => s2 + (r.qty || 0) * (r.price || 0), 0).toFixed(2)),
      lignes: (() => { const rond = rondProduit(ctx.magasin); return vue.map(r => Object.assign({ date: r.date, commande: r.orderNum, nom: r.name,
        qte: r.qty || 0, prix: r.price || 0, raison: r.reason || '' }, rond(r.productId))); })(),
    };
  },

  // pont.js stockRabaisComptoirRapport / stockEndommagesRapport : le registre imprimable, imprimé par l'application.
  'stock:rabaisComptoirRapport': async (ctx, annee, texte) => {
    if (!(await ctx.session())) return non('session');
    if (!(await invLire(ctx))) return non('droit');
    const r = await module.exports['stock:rabaisComptoir'](ctx, annee, texte);
    return SD.rapport('rabais', r, (html, o) => ctx.effets.imprimer(html, o), ctx.maintenant)(annee, texte);
  },
  'stock:endommagesRapport': async (ctx, annee) => {
    if (!(await ctx.session())) return non('session');
    if (!(await invLire(ctx))) return non('droit');
    const r = await module.exports['stock:endommages'](ctx, annee);
    return SD.rapport('endommages', r, (html, o) => ctx.effets.imprimer(html, o), ctx.maintenant)(annee);
  },

  /* pont.js stockSkuPad6 (admin.js _skuPad6Ecrire) : les SKU à 4 chiffres passent à 6 ; une collision refuse le LOT
     entier (un doublon rendrait le scan ambigu), et seul ce que le serveur a confirmé est compté. */
  'stock:skuPad6': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('inventory:edit'))) return non('droit');
    const prods = D.produits(ctx.magasin);
    const cibles = prods.map(p => ({ p, neuf: SD.skuPad6(p.sku) })).filter(x => x.neuf && x.neuf !== x.p.sku);
    if (!cibles.length) return { ok: true, n: 0 };
    const pris = new Set(prods.map(p => String(p.sku || '').toUpperCase()).filter(Boolean));
    const collisions = cibles.filter(x => pris.has(x.neuf.toUpperCase()));
    if (collisions.length) {
      return { ok: false, motif: 'collision', avant: collisions[0].p.sku, apres: collisions[0].neuf };
    }
    const r = await PE.produitsLot(ctx, cibles.map(({ p, neuf }) => ({ id: p.id, data: { sku: neuf } })));
    const echecs = (r && r.echecs) || [];
    if (echecs.length) {
      return { ok: false, motif: 'nuage', n: (r && r.confirmes) || 0, echecs,
        detail: echecs.length + ' SKU non confirmé(s) par le serveur — réessayez (ceux-là gardent leur ancien code au nuage).' };
    }
    return { ok: true, n: (r && r.confirmes) || 0 };
  },
  /* pont.js stockVendre : mettre UN produit en vente ; s'il entre en accès anticipé, le jour où il s'ouvre à tous. */
  'stock:vendre': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('inventory:edit'))) return non('droit');
    const p2 = D.produit(ctx.magasin, String(id || ''));
    if (!p2) return non('introuvable');
    const p3 = PE.produitMaj(ctx, p2.id, { active: true }) || p2;
    let ouvertLe = '';
    try { const PAL = SD.paliers(ctx.magasin, ctx.maintenant); if (PAL.enAccesAnticipe(p3)) ouvertLe = PAL.datePublique(p3) || ''; } catch (e) {}
    return { ok: true, nom: p2.name || '', ouvertLe };
  },
  // pont.js stockModifier : ouvrir l'assistant Produit natif sur la fiche (la fenêtre d'inventaire ne modifie rien).
  'stock:modifier': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('inventory:edit'))) return non('droit');
    if (!D.produit(ctx.magasin, String(id || ''))) return non('introuvable');
    return ctx.effets.ouvrirFenetre('produit', id);
  },

  // pont.js stockSupprimerApercu : avant la question, le nom et les photos de la photothèque employées par la fiche.
  'stock:supprimerApercu': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('inventory:delete'))) return non('droit');
    const p = D.produit(ctx.magasin, String(id || ''));
    if (!p) return non('introuvable');
    let phototheque = [];
    try { phototheque = (await ctx.effets.photosLiees(p)) || []; } catch (e) { phototheque = []; }
    return { ok: true, nom: p.name || '', phototheque };
  },
  /* pont.js stockSupprimer (admin.js _produitSupprimerEcrire) : le serveur retire la fiche D'ABORD ; puis ses photos dans
     R2 SAUF la photothèque, le miroir local, l'historique purgé ; et, si demandé, les photos de la photothèque employées. */
  'stock:supprimer': async (ctx, id, avecPhototheque) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('inventory:delete'))) return non('droit');
    let liees = [];
    if (avecPhototheque) { try { liees = (await ctx.effets.photosLiees(D.produit(ctx.magasin, String(id || '')))) || []; } catch (e) { liees = []; } }
    const r = await (async () => {
      const pid = String(id || '');
      if (!(await ctx.droit('inventory:delete'))) return { ok: false, motif: 'droit' };
      const p = D.produit(ctx.magasin, pid);
      if (!p) return { ok: false, motif: 'introuvable' };
      try { await ECR.fiable(ctx, 'remove', { table: 'products', id: pid }, 'table products'); }
      catch (e) {
        if (ECR.estVerrou(e)) ECR.avisVerrou(ctx, 'products', e);
        return { ok: false, motif: 'serveur', detail: String((e && e.message) || e) };
      }
      const urls = [];
      if (p.image) urls.push(p.image);
      Object.values(p.additionalImages || {}).forEach(v => { if (v) urls.push(v); });
      Object.values(p.colorVariants || {}).forEach(sl => { if (sl && typeof sl === 'object') Object.values(sl).forEach(v => { if (v) urls.push(v); }); });
      urls.forEach(u => { if (typeof u === 'string' && u.indexOf('/phototheque/') < 0) PE.effacerObjet(ctx, u).catch(() => {}); });
      ECR.ecrireCle(ctx, 'elg_products', JSON.stringify(D.produits(ctx.magasin).filter(x => x.id !== pid)));
      ECR.fiable(ctx, 'product_history', { mode: 'purge', pid }, 'purge de l\'historique du produit').catch(() => {});
      return { ok: true, nom: p.name || '' };
    })();
    if (!r || !r.ok) return r;
    let retirees = 0;
    for (const ph of liees) {
      try { if (await ctx.effets.retirerPhotoApresProduit(ph.id)) retirees++; } catch (e) {}
    }
    return { ok: true, nom: r.nom || '', photosRetirees: retirees };
  },

  /* pont.js stockEtiquettes : les étiquettes de code-barres après un réassort — prévol de l'imprimante, puis envoi, et
     le verdict (avertissements de lisibilité compris) rendu à la fenêtre. L'agent d'impression vit encore dans la page
     (domaine Impression) : ctx.effets.agentEtiquettes(lignes) y fait les deux gestes. */
  'stock:etiquettes': async (ctx, items) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('inventory:edit'))) return non('droit');
    const lignes = Array.isArray(items) ? items.filter((it) => it && it.sku && (parseInt(it.qty, 10) || 0) > 0) : [];
    if (!lignes.length) return non('aucune_etiquette');
    const total = lignes.reduce((n, it) => n + (parseInt(it.qty, 10) || 0), 0);
    const a = await ctx.effets.agentEtiquettes(lignes);
    if (!a || a.absent) return non('agent_absent');
    const pf = a.pf;
    if (!pf || !pf.ok) return { ok: false, motif: 'imprimante', detail: String((pf && pf.reason) || '') };
    if (a.erreur != null) return { ok: false, motif: 'impression', imprimante: pf.printer, detail: String(a.erreur) };
    return { ok: true, envoyees: (a.n || total), imprimante: pf.printer, avertissements: a.avertissements || [] };
  },

  /* pont.js stockVoeu : le vœu d'ouverture de l'Inventaire, posé par le tableau de bord (domaine encore dans la page :
     window._invVoeu) — rendu UNE fois, puis oublié. */
  'stock:voeu': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    const v = String((await ctx.effets.voeuInventaire()) || '');
    return { ok: true, voeu: v };
  },

};
