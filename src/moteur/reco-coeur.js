'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/reco.js) depuis recommendations.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, Staff, Date, Math, console } = env;
const _lsSetOrig = env.turso._lsSetOrig;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const _currentSessionToken = () => (env.turso.sessionToken && env.turso.sessionToken()) || null;
const isLockedError = (e) => String((e && e.message) || e).indexOf('record_locked') >= 0;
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
const configMapUpsert = async (key, entry, value) => {
    try { await _reliableCall('config_map_upsert', { key, entry, value: value === undefined ? null : value }, 'dictionnaire : ' + key); return true; }
    catch { return false; }
  };
const configSetAdd = async (key, value, remove) => {
    try { await _reliableCall('config_set_add', { key, value, remove: !!remove }, 'ensemble : ' + key); return true; }
    catch { return false; }
  };
const _notifyLocked = (table, e) => {
    let who = '';
    try { who = (JSON.parse(String(e.detail || '{}')).staffName) || ''; } catch {}
    const quoi = { orders: 'Cette commande', refunds: 'Ce remboursement', users: 'Cette fiche client',
                   products: 'Ce produit', invoices: 'Cette facture', store_credits: 'Ce crédit' }[table] || 'Cet enregistrement';
    try {
      Toast.show('🔒 ' + quoi + ' est pris par un collègue — votre modification n\'a PAS été appliquée. '
        + 'Réessayez dans un moment.', 'warning', 11000);
    } catch {}
  };
const remove = (table, id) =>
    _reliableCall('remove', { table, id }, 'table ' + table)
      .catch(e => { if (isLockedError(e)) _notifyLocked(table, e); throw e; });
return Object.assign({}, env.turso, { setLocalOnly, configSetAdd, setConfig, configListUpsert, configListRemove, configMapUpsert, lastListError });
})();
const DB = env.db;
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const Recommendations = (() => {
const RULES_KEY   = 'elg_rec_rules';
const MANUAL_KEY  = 'elg_rec_manual';
const DELETED_KEY = 'elg_rec_deleted';
const _catLabels = () => {
    const labels = {};
    DB.getInvCats().forEach(c => { labels[c.catKey] = c.name || c.catKey; });
    return labels;
  };
const STYLES = {
    casual: {
      name: 'Casual', icon: '👟', color: '#5a7a52', bg: '#f0f5ee',
      desc: 'Décontracté et confortable pour le quotidien',
      recipe: 'Haut + Pantalon + Chaussures',
      cats: ['hauts','pantalons','jupes','chaussures','accessoires'],
      catWeights: { hauts:3, pantalons:3, jupes:2, chaussures:2, accessoires:2, manteaux:1, robes:1 },
    },
    elegant: {
      name: 'Élégant', icon: '✨', color: '#9b7e5b', bg: '#faf5ee',
      desc: 'Raffiné et sophistiqué pour toutes occasions spéciales',
      recipe: 'Robe + Accessoires + Chaussures',
      cats: ['robes','accessoires','chaussures','manteaux','jupes'],
      catWeights: { robes:4, accessoires:3, chaussures:3, manteaux:2, jupes:2, hauts:1, pantalons:1 },
    },
    business: {
      name: 'Business', icon: '💼', color: '#4a5568', bg: '#f0f2f5',
      desc: 'Professionnel et confiant au bureau',
      recipe: 'Pantalon + Haut + Manteau + Chaussures',
      cats: ['pantalons','hauts','manteaux','chaussures','accessoires','jupes'],
      catWeights: { pantalons:3, hauts:3, manteaux:3, chaussures:2, accessoires:2, jupes:2, robes:1 },
    },
    soiree: {
      name: 'Soirée', icon: '🥂', color: '#9b6914', bg: '#fdf8ec',
      desc: 'Glamour et lumineux pour les grandes occasions',
      recipe: 'Robe + Chaussures + Accessoires',
      cats: ['robes','chaussures','accessoires','jupes'],
      catWeights: { robes:4, chaussures:3, accessoires:3, jupes:3, hauts:1, manteaux:1, pantalons:0 },
    },
    boheme: {
      name: 'Bohème', icon: '🌸', color: '#9c6b4e', bg: '#fdf5ef',
      desc: 'Libre, naturel et artistique avec fluidité',
      recipe: 'Robe ou Jupe + Haut + Accessoires',
      cats: ['robes','jupes','hauts','accessoires','chaussures'],
      catWeights: { robes:3, jupes:3, hauts:2, accessoires:3, chaussures:2, manteaux:1, pantalons:1 },
    },
    sport: {
      name: 'Sport & Active', icon: '🏃‍♀️', color: '#2c7a4e', bg: '#ecf8f2',
      desc: 'Dynamique et fonctionnel pour rester active',
      recipe: 'Haut + Pantalon + Chaussures',
      cats: ['hauts','pantalons','chaussures','accessoires'],
      catWeights: { hauts:3, pantalons:3, chaussures:3, accessoires:2, jupes:1, manteaux:1, robes:0 },
    },
  };
const DEFAULT_RULES = [
    {
      id: 'bought_together', type: 'bought_together',
      name: 'Achetés ensemble',
      title: 'Souvent commandés ensemble',
      subtitle: "D'autres clients ont acheté ces articles en même temps",
      enabled: true, maxItems: 4, priority: 0, displayOn: ['product','cart'],
    },
    {
      id: 'complementary', type: 'complementary',
      name: 'Complétez le look',
      title: 'Complétez votre look',
      subtitle: 'Ces articles se marient parfaitement avec votre sélection',
      enabled: true, maxItems: 4, priority: 1, displayOn: ['product'],
      config: { pairs: {
        robes:       ['accessoires','chaussures','manteaux'],
        hauts:       ['pantalons','jupes','accessoires'],
        pantalons:   ['hauts','chaussures','accessoires'],
        jupes:       ['hauts','chaussures','accessoires'],
        manteaux:    ['hauts','pantalons','accessoires'],
        chaussures:  ['robes','pantalons','jupes'],
        accessoires: ['robes','hauts','manteaux'],
      }},
    },
    {
      id: 'same_category', type: 'same_category',
      name: 'Produits similaires',
      title: 'Vous aimerez aussi',
      subtitle: 'Des articles similaires sélectionnés pour vous',
      enabled: true, maxItems: 4, priority: 2, displayOn: ['product'],
    },
    {
      id: 'popular', type: 'popular',
      name: 'Tendances',
      title: 'Tendances du moment',
      subtitle: 'Les articles les plus populaires de notre boutique',
      enabled: true, maxItems: 4, priority: 3, displayOn: ['cart','home'],
    },
  ];
const _T = () => (typeof TursoDB !== 'undefined' ? TursoDB : null);
const _local = (k, v) => { const T = _T(); if (T && T.setLocalOnly) T.setLocalOnly(k, v); else { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const _getDeleted = () => { try { return JSON.parse(localStorage.getItem(DELETED_KEY)) || []; } catch { return []; } };
const _setDeleted = (d, id, remove) => {
    _local(DELETED_KEY, d);
    const T = _T();
    if (T && T.configSetAdd && id) { T.configSetAdd('rec_deleted', id, !!remove); return; }
    console.warn('[rec_deleted] écriture en BLOC (identifiant non précisé)');
    if (T && T.setConfig) T.setConfig('rec_deleted', JSON.stringify(d)).catch(_logEchec('setConfig rec_deleted'));
  };
const getRules = () => {
    try {
      const stored  = JSON.parse(localStorage.getItem(RULES_KEY)) || [];
      const deleted = _getDeleted();
      const merged  = DEFAULT_RULES
        .filter(d => !deleted.includes(d.id))
        .map(def => {
          const found = stored.find(r => r.id === def.id);
          return found ? { ...def, ...found, config: found.config ?? def.config } : { ...def };
        });
      stored.filter(r => !DEFAULT_RULES.find(d => d.id === r.id) && !deleted.includes(r.id))
            .forEach(r => merged.push(r));
      return merged.sort((a,b) => (a.priority??99) - (b.priority??99));
    } catch { return DEFAULT_RULES.map(r => ({...r})); }
  };
const saveRules = (rules, changed) => {
    _local(RULES_KEY, rules);
    const T = _T();
    const list = Array.isArray(changed) ? changed : (changed ? [changed] : []);
    if (T && T.configListUpsert && list.length) { list.forEach(r => { if (r && r.id) T.configListUpsert('rec_rules', r); }); return; }
    console.warn('[rec_rules] écriture en BLOC (règle touchée non précisée)');
    if (T && T.setConfig) T.setConfig('rec_rules', JSON.stringify(rules)).catch(_logEchec('setConfig rec_rules'));
  };
const _removeRule = (rules, id) => {
    _local(RULES_KEY, rules);
    const T = _T();
    if (T && T.configListRemove) return T.configListRemove('rec_rules', id);
    if (T && T.setConfig) T.setConfig('rec_rules', JSON.stringify(rules)).catch(_logEchec('setConfig rec_rules'));
  };
const updateRule = (id, data) => {
    const rules = getRules();
    const i = rules.findIndex(r => r.id === id);
    if (i >= 0) { rules[i] = { ...rules[i], ...data }; saveRules(rules, rules[i]); }
  };
const getManual  = () => { try { return JSON.parse(localStorage.getItem(MANUAL_KEY)) || {}; } catch { return {}; } };
const saveManual = (m, entries) => {
    _local(MANUAL_KEY, m);
    const T = _T();
    const ids = Array.isArray(entries) ? entries : (entries ? [entries] : []);
    if (T && T.configMapUpsert && ids.length) {
      ids.forEach(pid => T.configMapUpsert('rec_manual', pid, Object.prototype.hasOwnProperty.call(m, pid) ? m[pid] : null));
      return;
    }
    console.warn('[rec_manual] écriture en BLOC (produit touché non précisé)');
    if (T && T.setConfig) T.setConfig('rec_manual', JSON.stringify(m)).catch(_logEchec('setConfig rec_manual'));
  };
const _popularityScore = () => {
    const score = {};
    DB.getOrders().forEach(o => (o.items||[]).forEach(i => {
      score[i.productId] = (score[i.productId]||0) + (i.quantity||1);
    }));
    return score;
  };
const _agencementDonnees = (style) => {
    const _can = (p) => (typeof Staff === 'undefined') || Staff.can(p);
    const cle = STYLES[style] ? style : null;
    const S = cle ? STYLES[cle] : null;
    const labels = _catLabels();
    const actifs = DB.getProducts().filter((p) => p.active);
    return {
      peutEcrire: _can('recommendations:edit'),
      style: cle,
      styles: Object.keys(STYLES).map((k) => ({
        v: k, nom: STYLES[k].name, icone: STYLES[k].icon, quoi: STYLES[k].desc,
        recette: STYLES[k].recipe,
        categories: (STYLES[k].cats || []).map((c) => labels[c] || c),
      })),
      // Le style FILTRE le catalogue : composer un look élégant en parcourant
      // les espadrilles fait perdre le fil.
      categories: (S ? S.cats : Object.keys(labels)).map((c) => ({ v: c, l: labels[c] || c })),
      nbActifs: actifs.length,
      produits: actifs
        .filter((p) => !S || (S.cats || []).indexOf(p.category) >= 0)
        .map((p) => ({
          id: p.id, nom: p.name || '', categorie: p.category || '',
          categorieLibelle: labels[p.category] || p.category || '',
          prix: Number(p.salePrice || p.price || 0),
          image: p.image || '',
        })),
    };
  };
const _agencementPublierCoeur = (patch) => {
    if (typeof Staff !== 'undefined' && !Staff.can('recommendations:edit')) return { ok: false, motif: 'droit' };
    const d = (patch && typeof patch === 'object') ? patch : {};
    const outfit = Array.isArray(d.articles) ? d.articles.map(String).filter(Boolean) : [];
    // ⚠ DEUX ARTICLES MINIMUM : une « suggestion » d'une seule pièce ne suggère
    // rien — elle renverrait le client vers le produit qu'il regarde déjà.
    if (outfit.length < 2) return { ok: false, motif: 'deux_articles' };
    const connus = new Set(DB.getProducts().map((p) => p.id));
    if (outfit.some((id) => !connus.has(id))) return { ok: false, motif: 'introuvable' };
    /* ⚠ BORNES (2026-10-16) : mêmes chiffres que les maxlength de la fenêtre — à changer DES DEUX CÔTÉS. */
    const nom = String(d.nom || '').trim().slice(0, 60) || 'Look';
    const style = STYLES[d.style] ? d.style : null;
    let ou = Array.isArray(d.afficher) ? d.afficher.filter((x) => x === 'product' || x === 'cart') : [];
    if (!ou.length) ou = ['product'];

    // Liaisons croisées : chaque pièce du look pointe vers toutes les autres.
    const m = getManual();
    outfit.forEach((pid) => {
      const autres = outfit.filter((id) => id !== pid);
      m[pid] = [...new Set([...(m[pid] || []), ...autres])];
    });
    saveManual(m, outfit);

    const rules = getRules();
    rules.push({
      id: 'outfit-' + Date.now().toString(36),
      type: 'manual', name: nom, title: nom,
      subtitle: style ? ('Style ' + STYLES[style].name + ' · ' + outfit.length + ' pièces')
                      : (outfit.length + ' pièces'),
      enabled: true,
      maxItems: Math.min(outfit.length - 1, 6),
      priority: rules.length,
      displayOn: ou,
      config: { outfitIds: outfit },
    });
    saveRules(rules, rules[rules.length - 1]);

    return { ok: true, nom, pieces: outfit.length,
             ou: (ou.indexOf('product') >= 0 && ou.indexOf('cart') >= 0) ? 'les fiches produit et le panier'
                 : (ou.indexOf('product') >= 0 ? 'les fiches produit' : 'le panier') };
  };
const _recRuleCreerCoeur = (data) => {
    if (typeof Staff !== 'undefined' && !Staff.can('recommendations:edit')) return { ok: false, motif: 'droit' };
    const d = (data && typeof data === 'object') ? data : {};
    const name  = String(d.name || '').trim();
    const title = String(d.title || '').trim();
    if (!name)  return { ok: false, motif: 'nom' };
    if (!title) return { ok: false, motif: 'titre' };
    const TYPES = ['bought_together', 'complementary', 'same_category', 'popular', 'manual'];
    const type = TYPES.indexOf(d.type) >= 0 ? d.type : 'same_category';
    let on = Array.isArray(d.on) ? d.on.filter((x) => x === 'product' || x === 'cart' || x === 'home') : [];
    if (!on.length) on = ['product'];
    let max = parseInt(d.max, 10); if (!(max >= 1 && max <= 16)) max = 4;
    const rules = getRules();
    rules.push({
      id: 'custom-' + Date.now().toString(36),
      type, name, title,
      subtitle: String(d.subtitle || '').trim(),
      enabled: true, maxItems: max, priority: rules.length,
      displayOn: on, config: {},
    });
    saveRules(rules, rules[rules.length - 1]);
    return { ok: true, nom: name };
  };
const _recRuleEditerCoeur = (id, data) => {
    if (typeof Staff !== 'undefined' && !Staff.can('recommendations:edit')) return { ok: false, motif: 'droit' };
    const rules = getRules();
    const r = rules.find((x) => x.id === id);
    if (!r) return { ok: false, motif: 'introuvable' };
    const d = (data && typeof data === 'object') ? data : {};
    const patch = {};
    if (d.name != null)  { const v = String(d.name).trim();  if (v) patch.name = v; }
    if (d.title != null) { const v = String(d.title).trim(); if (v) patch.title = v; }
    if (d.subtitle != null) patch.subtitle = String(d.subtitle).trim();
    if (d.max != null) { const m = parseInt(d.max, 10); if (m >= 1 && m <= 16) patch.maxItems = m; }
    if (Array.isArray(d.on)) { const on = d.on.filter((x) => x === 'product' || x === 'cart' || x === 'home'); patch.displayOn = on.length ? on : ['product']; }
    updateRule(id, patch);
    return { ok: true };
  };
const _recoDonnees = () => {
    const _can = (p) => (typeof Staff === 'undefined') || Staff.can(p);
    const rules = getRules();
    const supprimees = _getDeleted();
    const manual = getManual();
    const produits = DB.getProducts().filter((p) => p.active);
    const TYPES = {
      bought_together: 'Achetés ensemble', popular: 'Les plus populaires',
      complementary: 'Complémentaires', same_category: 'Même catégorie',
      manual: 'Liaisons manuelles',
    };
    const OU = { product: 'Fiche produit', cart: 'Panier', checkout: 'Caisse', home: 'Accueil' };
    return {
      peutModifier: _can('recommendations:edit'),
      // Types offerts à la fenêtre native pour le formulaire « Nouvelle règle ».
      types: Object.keys(TYPES).map((v) => ({ v, l: TYPES[v] })),
      regles: rules.map((r, i) => ({
        id: r.id, nom: r.name || '', type: r.type || '',
        typeLibelle: TYPES[r.type] || r.type || '',
        // ⚠ Le champ écrit par la création/édition est `displayOn` ; on le lit
        // en premier (placements/showOn = anciens noms des règles par défaut).
        ou: (r.displayOn || r.placements || r.showOn || []).map((x) => OU[x] || x),
        // Valeurs BRUTES (product/cart/home) pour pré-cocher le formulaire natif.
        surBrut: (r.displayOn || r.placements || r.showOn || []).slice(),
        titre: r.title || '', soustitre: r.subtitle || '',
        max: r.maxItems || 0,
        active: r.enabled !== false,
        pardefaut: !!r.isDefault,
        premiere: i === 0, derniere: i === rules.length - 1,
      })),
      // Les règles par défaut retirées : elles se restaurent, et il faut donc
      // pouvoir les voir pour savoir qu'elles existent.
      supprimees: DEFAULT_RULES.filter((d) => supprimees.includes(d.id))
        .map((d) => ({ id: d.id, nom: d.name || '', typeLibelle: TYPES[d.type] || d.type || '' })),
      liaisons: produits
        .filter((p) => (manual[p.id] || []).length > 0)
        .map((p) => ({
          id: p.id, nom: p.name || '',
          lies: (manual[p.id] || []).map((x) => {
            const q = DB.getProductById(x);
            return { id: x, nom: (q && q.name) || x };
          }),
        })),
      catalogue: produits.map((p) => ({ id: p.id, nom: p.name || '', sku: p.sku || '' })),
    };
  };
const _recoStats = () => {
    const rules = getRules();
    const orders = DB.getOrders();
    const produits = DB.getProducts().filter((p) => p.active);
    const pop = _popularityScore();
    const manual = getManual();
    const couverture = (r) => {
      if (r.type === 'bought_together') {
        const score = {};
        orders.forEach((o) => (o.items || []).forEach((i) => { score[i.productId] = (score[i.productId] || 0) + 1; }));
        return Object.values(score).filter((v) => v >= 2).length;
      }
      if (r.type === 'popular') return Object.keys(pop).length;
      if (r.type === 'complementary' || r.type === 'same_category') return produits.length;
      if (r.type === 'manual') return Object.values(manual).filter((v) => v.length > 0).length;
      return 0;
    };
    return {
      regles: rules.map((r) => ({ nom: r.name || '', active: r.enabled !== false, couverture: couverture(r) })),
      populaires: Object.keys(pop)
        .sort((a, b) => pop[b] - pop[a]).slice(0, 10)
        .map((id) => {
          const p = DB.getProductById(id);
          return { nom: (p && p.name) || id, score: pop[id] };
        }),
    };
  };
const _recoBasculerCoeur = (id, active) => {
    if (typeof Staff !== 'undefined' && !Staff.can('recommendations:edit')) return { ok: false, motif: 'droit' };
    const r = getRules().find((x) => x.id === String(id || ''));
    if (!r) return { ok: false, motif: 'introuvable' };
    updateRule(r.id, { enabled: !!active });
    return { ok: true, nom: r.name || '', active: !!active };
  };
const _recoDeplacerCoeur = (id, sens) => {
    if (typeof Staff !== 'undefined' && !Staff.can('recommendations:edit')) return { ok: false, motif: 'droit' };
    const rules = getRules();
    const i = rules.findIndex((r) => r.id === String(id || ''));
    if (i < 0) return { ok: false, motif: 'introuvable' };
    const j = i + (sens < 0 ? -1 : 1);
    if (j < 0 || j >= rules.length) return { ok: false, motif: 'bord' };
    const tmp = rules[i]; rules[i] = rules[j]; rules[j] = tmp;
    rules.forEach((r, idx) => { r.priority = idx; });
    /* ⚠ TOUTES les règles sont repoussées, une par une : c'est plus d'appels,
       mais aucune règle créée ailleurs ne peut plus être effacée au passage. */
    rules.forEach((r) => { try { updateRule(r.id, { priority: r.priority }); } catch (e) {} });
    return { ok: true, nom: rules[j].name || '' };
  };
const _recoSupprimerCoeur = (id, pardefaut) => {
    if (typeof Staff !== 'undefined' && !Staff.can('recommendations:edit')) return { ok: false, motif: 'droit' };
    const r = getRules().find((x) => x.id === String(id || ''));
    const nom = (r && r.name) || '';
    if (pardefaut) {
      // Une règle par défaut n'est pas détruite : elle est mise de côté, et se
      // restaure — c'est ce que dit la fenêtre.
      const d = _getDeleted();
      if (d.indexOf(String(id || '')) < 0) d.push(String(id || ''));
      _setDeleted(d, String(id || ''));
      return { ok: true, nom, restaurable: true };
    }
    if (!r) return { ok: false, motif: 'introuvable' };
    _removeRule(getRules().filter((x) => x.id !== r.id), r.id);
    return { ok: true, nom, restaurable: false };
  };
const _recoRestaurerCoeur = (id) => {
    if (typeof Staff !== 'undefined' && !Staff.can('recommendations:edit')) return { ok: false, motif: 'droit' };
    const d = DEFAULT_RULES.find((x) => x.id === String(id || ''));
    _setDeleted(_getDeleted().filter((x) => x !== String(id || '')), String(id || ''), true);
    return { ok: true, nom: (d && d.name) || '' };
  };
const _recoLiaisonsCoeur = (produitId, lies) => {
    if (typeof Staff !== 'undefined' && !Staff.can('recommendations:edit')) return { ok: false, motif: 'droit' };
    const pid = String(produitId || '');
    const p = DB.getProductById(pid);
    if (!p) return { ok: false, motif: 'introuvable' };
    const m = { ...getManual() };
    const liste = (lies || []).map(String).filter((x) => x && x !== pid);
    if (liste.length) m[pid] = liste; else delete m[pid];
    saveManual(m, pid);
    return { ok: true, nom: p.name || '', nb: liste.length };
  };
const _recoViderLiaisonsCoeur = () => {
    if (typeof Staff !== 'undefined' && !Staff.can('recommendations:edit')) return { ok: false, motif: 'droit' };
    const m = getManual();
    const n = Object.keys(m).filter((k) => (m[k] || []).length > 0).length;
    /* ⚠ ÉCRITURE EN BLOC ASSUMÉE, comme l'écran : l'action DEMANDÉE est « tout
       effacer ». Passer par `saveManual` avertirait à tort d'un risque
       d'écrasement — on écrit donc directement, sciemment. */
    _local(MANUAL_KEY, {});
    const T = _T();
    if (T && T.setConfig) T.setConfig('rec_manual', '{}').catch(_logEchec('setConfig rec_manual'));
    return { ok: true, efface: n };
  };
return { _agencementDonnees, _agencementPublierCoeur, _recRuleCreerCoeur, _recRuleEditerCoeur, _recoDonnees, _recoStats, _recoBasculerCoeur, _recoDeplacerCoeur, _recoSupprimerCoeur, _recoRestaurerCoeur, _recoLiaisonsCoeur, _recoViderLiaisonsCoeur };
})();
return { Recommendations, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["recommendations:edit"] };
};
