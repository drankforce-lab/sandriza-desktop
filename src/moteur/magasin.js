'use strict';
/* ══ LE MAGASIN DE DONNÉES DU MOTEUR NATIF ══════════════════════════════════════════════════════════════════════════
   L'équivalent du miroir local du site (localStorage, rempli par TursoDB.fetchAll / productsEnsureFull /
   privateConfigEnsure dans assets/js/data.js), SOUS LES MÊMES CLÉS (elg_products, elg_seq, elg_<config>…) : c'est ce qui
   rend la parité vérifiable — au banc, les deux côtés partent de la même base et doivent finir dans le même état.
   L'application est TOUJOURS en session du personnel : le serveur fait foi (portée « staff »). Les fusions propres à une
   cliente (adresse gardée localement, commandes en grâce) et la file hors ligne de la caisse ne la concernent pas ici.
   Valeurs gardées en CHAÎNES, comme localStorage. */
const CLES = require('./cles.json');
// = turso-proxy.php PRODUCT_PRIVATE_FIELDS, en entier (2026-12-27 : la référence et l'adresse du fournisseur manquaient ici)
const PRIV_PRODUITS = ['acquisitionCost', 'belowCostReason', 'warehouseLocations', 'skuAnciens', 'refFournisseur', 'sourceFournisseur'];
const lireLigne = (row) => { try { return JSON.parse((row[0] && row[0].value !== undefined) ? row[0].value : row[0]); } catch (e) { return null; } };
const val = (c) => (c && c.value !== undefined) ? c.value : c;

class Magasin {
  constructor() { this.m = new Map(); this.produitsComplets = false; this.transporteursComplets = false; }
  get(k) { return this.m.has(k) ? this.m.get(k) : null; }
  set(k, v) { this.m.set(k, String(v)); }
  del(k) { this.m.delete(k); }
  json(k, defaut) { try { const v = JSON.parse(this.get(k)); return v == null ? defaut : v; } catch (e) { return defaut; } }
  cles() { return [...this.m.keys()].sort(); }

  /** data.js fetchAll, portée « staff ». */
  appliquerFetchAll(json) {
    if (!json || !Array.isArray(json.results)) throw new Error('fetch_all illisible');
    const OFF = 7, tables = ['users', 'products', 'orders', 'invoices'];
    const lk = { users: 'elg_users', products: 'elg_products', orders: 'elg_orders', invoices: 'elg_invoices' };
    tables.forEach((t, i) => {
      const r = json.results[OFF + i] && json.results[OFF + i].response && json.results[OFF + i].response.result;
      if (!r) return;
      const lignes = r.rows.map(lireLigne).filter(Boolean);
      if (t === 'products' && this.produitsComplets) {
        const loc = {}; this.json('elg_products', []).forEach((p) => { if (p && p.id) loc[p.id] = p; });
        lignes.forEach((p) => { const l = loc[p.id]; if (l) PRIV_PRODUITS.forEach((k) => { if (!(k in p) && (k in l)) p[k] = l[k]; }); });
      }
      this.set(lk[t], JSON.stringify(lignes));
    });
    const seq = json.results[OFF + 4] && json.results[OFF + 4].response && json.results[OFF + 4].response.result;
    if (seq) { const o = {}; seq.rows.forEach((row) => { const p = val(row[0]), v = parseInt(val(row[1])) || 0; if (p) o[p] = v; }); this.set('elg_seq', JSON.stringify(o)); }
    const cfg = json.results[OFF + 5] && json.results[OFF + 5].response && json.results[OFF + 5].response.result;
    if (cfg) cfg.rows.forEach((row) => {
      const k = val(row[0]), v = val(row[1]), lsk = CLES.CFG_MAP[k];
      if (!lsk || !v) return;
      if (k === 'carriers_cfg' && this.transporteursComplets) return;
      this.set(lsk, (CLES.LOGO_RENOMMES[k] && CLES.LOGO_RENOMMES[k][v]) || v);
    });
    [[15, 'elg_refunds'], [16, 'elg_store_credits']].forEach(([i, k]) => {
      const r = json.results[i] && json.results[i].response && json.results[i].response.result;
      if (r) this.set(k, JSON.stringify(r.rows.map(lireLigne).filter(Boolean)));
    });
  }

  /** data.js productsEnsureFull : les champs privés des produits (coût d'achat…). */
  appliquerProduitsComplets(json) {
    const liste = Array.isArray(json && json.products) ? json.products : null;
    if (!liste) return;
    this.produitsComplets = true;
    const parId = {}; liste.forEach((p) => { if (p && p.id) parId[p.id] = p; });
    const loc = this.json('elg_products', []);
    if (Array.isArray(loc) && loc.length) {
      loc.forEach((p) => { const f = parId[p && p.id]; if (f) PRIV_PRODUITS.forEach((k) => { if (k in f) p[k] = f[k]; }); });
      this.set('elg_products', JSON.stringify(loc));
    } else this.set('elg_products', JSON.stringify(liste));
  }

  /** data.js privateConfigEnsure : la configuration privée (ce que le rôle permet de voir). */
  appliquerConfigPrivee(json) {
    this.configPriveeChargee = true;   // data.js _privLoaded : la corbeille et les listes privées sont sûres à écrire
    const cfg = (json && json.config && typeof json.config === 'object') ? json.config : {};
    const cleDe = (k) => CLES.CFG_MAP[k] || (k.indexOf('bank_rec_') === 0 ? ('elg_bankrec_' + k.slice(9)) : ('elg_' + k));
    (Array.isArray(json && json.retenues) ? json.retenues : []).forEach((k) => this.del(cleDe(k)));
    Object.keys(cfg).forEach((k) => this.set(cleDe(k), cfg[k]));
  }

  /** Tout charger, comme la page à l'ouverture de l'administration. */
  async charger(ctx) {
    this.appliquerFetchAll(await ctx.turso('fetch_all', {}));
    try { this.appliquerProduitsComplets(await ctx.turso('products_fetch_full', {})); } catch (e) { /* comme le site : on garde le public */ }
    this.configPriveeChargee = false;
    try { this.appliquerConfigPrivee(await ctx.turso('admin_private_config', {})); } catch (e) {}
    this.chargeLe = Date.now();
  }
}

module.exports = { Magasin, PRIV_PRODUITS };
