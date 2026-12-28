'use strict';
/* ══ LES AIDES DE DONNÉES DU MOTEUR — RÉÉCRITES (2026-11-30, sa décision : plus de code du site rejoué) ══
   D'après data.js (SKU de variante, seuils de réachat), pont.js (pagination, code scanné), paliers.js (accès anticipé),
   admin.js (registres et rapports imprimables de l'Inventaire). Le banc de parité prouve chacune contre le site. */
const D = require('./donnees');
const C = require('./couleurs');
const CB = require('./codebarre');

const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : null; };

/** Les aides liées au magasin d'une opération (même interface qu'avant la réécriture). */
function aides(mg) {
  const seuilGeneral = () => { const n = num(D.invMeta(mg).lowStockDefault); return (n !== null && n >= 0) ? n : 10; };
  // Le SKU d'une variante : SKU de base + taille + code couleur (ex. ROB-0001-XL-RO) ; null sans SKU de base.
  const variantSku = (p, taille, couleur) => {
    const base = p && p.sku ? String(p.sku).trim() : '';
    if (!base) return null;
    const sz = String(taille || '').toUpperCase().replace(/\s+/g, '');
    return [base, sz, C.code(mg, couleur)].filter(Boolean).join('-');
  };
  // Le seuil d'une variante : celui de la variante, sinon du produit, sinon le général (0 = ne jamais alerter).
  const seuil = (p0, cle) => {
    const p = p0 || {};
    const v = (p.lowStockVar && typeof p.lowStockVar === 'object') ? num(p.lowStockVar[cle]) : null;
    if (v !== null && v >= 0) return v;
    const pp = num(p.lowStock);
    if (pp !== null && pp >= 0) return pp;
    return seuilGeneral();
  };
  // Les clés de stock encore valides (taille × couleur existantes) ; un ancien produit sans variantes : toutes.
  const clesValides = (p0) => {
    const p = p0 || {}, stock = p.stock || {}, l = [];
    (p.sizes || []).forEach((s) => (p.colors || []).forEach((c) => l.push(`${s}-${c}`)));
    if (!l.length) return Object.keys(stock);
    return l.filter((k) => Object.prototype.hasOwnProperty.call(stock, k));
  };
  // Les variantes à réapprovisionner : STRICTEMENT sous leur seuil.
  const sousSeuil = (p0) => {
    const p = p0 || {}, stock = p.stock || {};
    return clesValides(p).map((k) => {
      const qty = Number(stock[k]) || 0, s = seuil(p, k), i = String(k).indexOf('-');
      return { key: k, size: i > 0 ? k.slice(0, i) : k, color: i > 0 ? k.slice(i + 1) : '', qty, seuil: s, rupture: qty === 0 };
    }).filter((v) => v.qty < v.seuil);
  };
  // La clé de comparaison d'un code scanné (celle des codes-barres).
  const skuCle = (s) => CB.cle(s);
  // La variante d'un code scanné : les lignes de stock d'abord, puis les variantes déclarées sans ligne.
  // (2026-12-28) puis les ANCIENS numéros (catégorie changée) : une étiquette déjà imprimée mène toujours à son article.
  const varianteDuCode = (code, prods) => {
    const c = skuCle(code); if (!c) return null;
    const direct = varianteDe(c, prods, (p) => [p.sku]);
    return direct || varianteDe(c, prods, D.skuAnciens);
  };
  const varianteDe = (c, prods, numeros) => {
    for (const p0 of prods) for (const no of (p0 ? numeros(p0) : [])) {
      if (!no) continue;
      const p = no === p0.sku ? p0 : Object.assign({}, p0, { sku: no });
      for (const cle of Object.keys(p.stock || {})) {
        const parts = String(cle).split('-'), sz = parts[0], col = parts.slice(1).join('-');
        try { if (skuCle(variantSku(p, sz, col)) === c) return { p: p0, cle, taille: sz, couleur: col }; } catch (e) {}
      }
      for (const sz of (p.sizes || [])) for (const col of (p.colors || [])) {
        try { if (skuCle(variantSku(p, sz, col)) === c) return { p: p0, cle: sz + '-' + col, taille: sz, couleur: col }; } catch (e) {}
      }
    }
    return null;
  };
  return { colorCode: (n) => C.code(mg, n), variantSku, lowStockDefault: seuilGeneral, lowStockThreshold: seuil,
    validStockKeys: clesValides, lowStockVariants: sousSeuil, skuCle, varianteDuCode };
}

// La pagination des listes (pont.js) : une page demandée, la page bornée, la recherche insensible à la casse.
const pageDemandee = (f) => !!(f && typeof f === 'object' && parseInt(f.parPage, 10) > 0);
function couper(liste, f, def) {
  const parPage = Math.max(5, Math.min(200, parseInt(f && f.parPage, 10) || def || 50));
  const total = liste.length, pages = Math.max(1, Math.ceil(total / parPage));
  const page = Math.max(0, Math.min(pages - 1, parseInt(f && f.page, 10) || 0));
  return { pagine: true, lignes: liste.slice(page * parPage, page * parPage + parPage), total, page, pages, parPage };
}
const qTient = (q, ...champs) => {
  const s = String(q || '').trim().toLowerCase();
  if (!s) return true;
  return champs.map((c) => String(c == null ? '' : c)).join(' ').toLowerCase().indexOf(s) !== -1;
};
// La renumérotation 4 → 6 chiffres d'un SKU (« ROB-0004 » → « ROB-000004 ») ; null si déjà conforme.
const skuPad6 = (sku) => {
  const m = String(sku || '').trim().toUpperCase().match(/^([A-Z0-9]+)-(\d{1,5})$/);
  return m ? `${m[1]}-${m[2].padStart(6, '0')}` : null;
};

/* L'ACCÈS ANTICIPÉ (paliers.js) : les réglages bornés, l'instant d'ouverture à tous, à l'HEURE DU MOTEUR. */
const PALIERS_DEFAUT = [
  { nom: 'Initiée', nomEN: 'Insider', seuil: 0, avantages: { livraisonGratuite: false, accesAnticipe: false, bonusPointsPct: 0 } },
  { nom: 'Privilège', nomEN: 'Privilege', seuil: 500, avantages: { livraisonGratuite: true, accesAnticipe: true, bonusPointsPct: 10 } },
];
function paliers(mg, maintenant) {
  const borner = (c) => {
    const src = (c && Array.isArray(c.paliers) && c.paliers.length) ? c.paliers : PALIERS_DEFAUT;
    const l = [];
    src.forEach((p) => {
      if (!p || typeof p !== 'object' || l.length >= 6) return;
      const nom = typeof p.nom === 'string' ? p.nom.trim().slice(0, 40) : '';
      if (!nom) return;
      const a = (p.avantages && typeof p.avantages === 'object') ? p.avantages : {};
      const s = parseFloat(p.seuil), b = parseFloat(a.bonusPointsPct);
      l.push({ nom, nomEN: typeof p.nomEN === 'string' ? p.nomEN.trim().slice(0, 40) : '',
        seuil: isFinite(s) ? Math.min(100000, Math.max(0, Math.round(s * 100) / 100)) : 0,
        avantages: { livraisonGratuite: !!a.livraisonGratuite, accesAnticipe: !!a.accesAnticipe, bonusPointsPct: isFinite(b) ? Math.min(100, Math.max(0, Math.round(b * 10) / 10)) : 0 } });
    });
    l.sort((x, y) => x.seuil - y.seuil);
    const hr = parseInt(c && c.anticipeHeures, 10);
    return { actif: !!(c && c.actif === true), paliers: l, anticipeAuto: !(c && c.anticipeAuto === false), anticipeHeures: (hr >= 1 && hr <= 720) ? hr : 48 };
  };
  const reglages = () => { let c = {}; try { c = JSON.parse(mg.get('elg_paliers_cfg') || '{}') || {}; } catch (e) { c = {}; } return borner(c && typeof c === 'object' ? c : {}); };
  // L'instant d'ouverture : minuit local de la date choisie, ou mise en vente + N heures (accès anticipé automatique).
  const finAnticipeMs = (p) => {
    if (!p) return 0;
    if (p.accesAnticipe && /^\d{4}-\d{2}-\d{2}$/.test(String(p.publieLe || ''))) {
      const [y, m, d] = String(p.publieLe).split('-').map(Number); return new Date(y, m - 1, d).getTime();
    }
    const c = reglages();
    if (!c.anticipeAuto || p.anticipeExclu) return 0;
    const dep = Date.parse(p.misEnVenteLe || p.createdAt || '');
    return isFinite(dep) ? dep + c.anticipeHeures * 3600000 : 0;
  };
  const enAccesAnticipe = (p) => { const f = finAnticipeMs(p); return !!f && maintenant() < f; };
  const jourLocal = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const datePublique = (p) => { const f = finAnticipeMs(p); return f ? jourLocal(new Date(f)) : ''; };
  return { reglages, finAnticipeMs, enAccesAnticipe, datePublique };
}

/* LES REGISTRES DE L'INVENTAIRE (admin.js _posRegistreRabais, _getDamagedInventoryRows), sur le magasin. */
function registres(mg) {
  const liste = (k) => { try { return JSON.parse(mg.get(k)) || []; } catch (e) { return []; } };
  const arr = (n) => Math.round((+n || 0) * 100) / 100;
  // Les ventes à rabais du comptoir : chaque article rabaissé ou au prix forcé, et le rabais sur toute la vente.
  const _posRegistreRabais = () => {
    const out = [];
    const factures = liste('elg_invoices');
    liste('elg_orders').forEach((o) => {
      if (!o || !o.posSale || o.status === 'cancelled') return;
      const fac = o.invoiceId ? (factures.find((i) => i.id === o.invoiceId) || null) : null;
      const base = {
        date: o.createdAt, commande: o.orderNumber || '', commandeId: o.id,
        facture: (fac && fac.invoiceNumber) || '', factureId: (fac && fac.id) || o.invoiceId || '',
        client: [o.shipping && o.shipping.firstName, o.shipping && o.shipping.lastName].filter(Boolean).join(' ') || (fac && fac.customerName) || '',
        courriel: (o.shipping && o.shipping.email) || (fac && fac.customerEmail) || '',
        par: o.posBy || '', paiement: o.paymentMethod || '', statut: o.status || '',
      };
      (o.items || []).forEach((it) => {
        const pf = it.prixForce && typeof it.prixForce === 'object' ? it.prixForce : null;
        if (!(it.discountPct > 0) && !pf) return;
        const q = +it.quantity || 0, orig = +it.originalPrice || 0, net = +it.price || 0;
        out.push(Object.assign({}, base, {
          type: pf ? 'prix' : 'article', produitId: it.productId || '', nom: it.name || '', sku: it.sku || '',
          taille: it.size || '', couleur: it.color || '', qte: q,
          prixOriginal: orig, prixVendu: net, pct: pf ? 0 : (+it.discountPct || 0),
          rabais: arr((orig - net) * q), remarque: it.discountNote || (pf && pf.motif) || '',
          autorisePar: pf ? (pf.par || '') : ((it.rabaisNip && typeof it.rabaisNip === 'object' && it.rabaisNip.par) || ''),
        }));
      });
      const pd = o.posDiscount;
      if (pd && pd.montant > 0) {
        const nb = (o.items || []).reduce((s, i) => s + (+i.quantity || 0), 0);
        out.push(Object.assign({}, base, {
          type: 'vente', produitId: '', nom: '', sku: '', taille: '', couleur: '', qte: nb,
          prixOriginal: 0, prixVendu: 0, pct: pd.type === 'pct' ? (+pd.valeur || 0) : 0,
          rabais: arr(pd.montant), remarque: pd.note || '',
          autorisePar: (pd.autorisation && typeof pd.autorisation === 'object' && pd.autorisation.par) || '',
        }));
      }
    });
    out.sort((a, b) => new Date(b.date) - new Date(a.date));
    return out;
  };
  // La marchandise endommagée : les notes d'inventaire des retours (et de leur archive) qui ne retournent pas en stock.
  const _getDamagedInventoryRows = () => {
    const rows = [];
    liste('elg_return_requests').concat(liste('elg_return_requests_archive')).forEach((r) => {
      (r.inventoryNotes || []).filter((n) => !n.backToStock).forEach((n) => {
        rows.push({ date: r.processedAt || r.updatedAt || r.createdAt, orderNum: r.orderNum || r.orderId, customerName: r.customerName || '',
          productId: n.productId, name: n.name || n.productId, qty: n.qty || 1, price: n.price || 0, reason: n.reason || '' });
      });
    });
    return rows.sort((a, b) => new Date(b.date) - new Date(a.date));
  };
  return { _posRegistreRabais, _getDamagedInventoryRows };
}

/* LES RAPPORTS IMPRIMABLES (pont.js stockRabaisComptoirRapport, stockEndommagesRapport) : le document HTML composé
   d'après le registre, puis imprimé par l'application (`imprimer`). Rend la fonction (annee, texte). */
function rapport(nom, r, imprimer, maintenant) {
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const genere = () => new Date(maintenant()).toLocaleDateString('fr-CA', { year: 'numeric', month: 'long', day: 'numeric' });
  const jour = (d) => new Date(d).toLocaleDateString('fr-CA');
  const imprimerDoc = async (html, titre) => {
    try { await imprimer(html, { jobName: titre }); return { ok: true }; }
    catch (e) { return { ok: false, motif: 'impression', detail: String((e && e.message) || e) }; }
  };
  if (nom === 'rabais') {
    return async (annee, texte) => {
      if (!r.ok) return r;
      const m = (n) => (+n || 0).toFixed(2).replace('.', ',') + ' $';
      const etiquette = (String(annee || 'all') === 'all' ? 'Toutes les années' : String(annee))
        + (String(texte || '').trim() ? ' — filtre « ' + esc(String(texte).trim()) + ' »' : '');
      const td = 'border:1px solid #ddd;padding:5px 7px;vertical-align:top';
      const html = '<div style="font-family:Arial,sans-serif;color:#111;padding:10px">'
        + '<h2 style="font-family:Georgia,serif;margin:0">Registre des ventes à rabais (comptoir)</h2>'
        + '<p style="color:#555;margin:2px 0 10px">' + etiquette + ' — généré le ' + genere()
        + ' · ' + r.nbVentes + ' vente(s), ' + r.nbArticles + ' article(s), ' + m(r.totalRabais) + ' accordés avant taxes</p>'
        + '<table style="width:100%;border-collapse:collapse;font-size:11.5px">'
        + '<thead><tr>' + ['Date', 'Facture', 'Commande', 'Article', 'Code', 'Qté', 'Prix courant', 'Rabais', 'Prix vendu', 'Remarque', 'Client', 'Par']
          .map((h) => '<th style="' + td + ';background:#f5f5f5;text-align:left">' + h + '</th>').join('') + '</tr></thead><tbody>'
        + r.lignes.map((l) => '<tr>'
          + '<td style="' + td + '">' + jour(l.date) + '</td>'
          + '<td style="' + td + ';font-family:monospace">' + esc(l.facture) + '</td>'
          + '<td style="' + td + ';font-family:monospace">' + esc(l.commande) + '</td>'
          + '<td style="' + td + '">' + (l.type === 'vente' ? '<i>Toute la vente</i>' : esc(l.nom) + (l.taille || l.couleur ? ' — ' + esc([l.taille, l.couleur].filter(Boolean).join(' / ')) : '')) + '</td>'
          + '<td style="' + td + ';font-family:monospace">' + esc(l.sku) + '</td>'
          + '<td style="' + td + ';text-align:center">' + l.qte + '</td>'
          + '<td style="' + td + ';text-align:right">' + (l.type === 'vente' ? '—' : m(l.prixOriginal)) + '</td>'
          + '<td style="' + td + ';text-align:right;font-weight:600">' + (l.pct > 0 ? '−' + l.pct + ' % · ' : '') + '−' + m(l.rabais) + '</td>'
          + '<td style="' + td + ';text-align:right">' + (l.type === 'vente' ? '—' : m(l.prixVendu)) + '</td>'
          + '<td style="' + td + '">' + esc(l.remarque) + '</td>'
          + '<td style="' + td + '">' + esc(l.client) + '</td>'
          + '<td style="' + td + '">' + esc(l.par) + '</td></tr>').join('')
        + '</tbody><tfoot><tr style="font-weight:700;background:#f5f5f5">'
        + '<td colspan="7" style="' + td + '">Total des rabais accordés</td>'
        + '<td style="' + td + ';text-align:right">−' + m(r.totalRabais) + '</td>'
        + '<td colspan="4" style="' + td + '"></td></tr></tfoot></table></div>';
      return imprimerDoc(html, 'Registre des ventes à rabais');
    };
  }
  return async (annee) => {
    if (!r.ok) return r;
    const etiquette = String(annee || 'all') === 'all' ? 'Toutes les années' : String(annee);
    const td = 'border:1px solid #ddd;padding:6px 8px';
    const html = '<div style="font-family:Arial,sans-serif;color:#111;padding:10px">'
      + '<h2 style="font-family:Georgia,serif;margin:0">🔧 Rapport des produits endommagés</h2>'
      + '<p style="color:#555;margin:2px 0 10px">' + esc(etiquette) + ' — généré le ' + genere() + '</p>'
      + '<table style="width:100%;border-collapse:collapse;font-size:13px">'
      + '<thead><tr>' + ['Date', 'Commande', 'Article', 'Qté', 'Prix', 'Valeur', 'Raison']
        .map((h) => '<th style="' + td + ';background:#f5f5f5;text-align:left">' + h + '</th>').join('') + '</tr></thead><tbody>'
      + r.lignes.map((l) => '<tr>'
        + '<td style="' + td + '">' + jour(l.date) + '</td>'
        + '<td style="' + td + ';font-family:monospace">' + esc(l.commande) + '</td>'
        + '<td style="' + td + '">' + esc(l.nom) + '</td>'
        + '<td style="' + td + ';text-align:center">' + l.qte + '</td>'
        + '<td style="' + td + ';text-align:right">' + l.prix.toFixed(2) + ' $</td>'
        + '<td style="' + td + ';text-align:right;font-weight:600">' + (l.qte * l.prix).toFixed(2) + ' $</td>'
        + '<td style="' + td + '">' + esc(l.raison) + '</td></tr>').join('')
      + '</tbody><tfoot><tr style="font-weight:700;background:#f5f5f5">'
      + '<td colspan="3" style="' + td + '">Total</td>'
      + '<td style="' + td + ';text-align:center">' + r.totalQte + '</td>'
      + '<td style="' + td + '"></td>'
      + '<td style="' + td + ';text-align:right">' + r.totalValeur.toFixed(2) + ' $</td>'
      + '<td style="' + td + '"></td></tr></tfoot></table></div>';
    return imprimerDoc(html, 'Rapport produits endommagés');
  };
}
module.exports = { aides, paliers, registres, rapport, skuPad6, pageDemandee, couper, qTient };
