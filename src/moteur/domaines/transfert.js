'use strict';
/* ══ LES TRANSFERTS DE STOCK ENTRE EMPLACEMENTS (étape 2) — RÉÉCRITS d'après assets/js/transferts.js et pont.js ══
   Un transfert part (le stock quitte l'emplacement d'origine), puis il est REÇU (ce qui est arrivé entre à destination ;
   un ÉCART se nomme, jamais absorbé en silence) ou ANNULÉ (le stock revient). Chaque geste est UNE opération serveur
   tout-ou-rien (transfert_appliquer) ; sa réponse remet le miroir d'aplomb. Le journal du personnel et les avis de retour
   en stock appartiennent à d'autres domaines, encore dans la page (ctx.effets). */
const { non } = require('../outils');
const D = require('../donnees');
const ECR = require('../ecritures');
const PE = require('../produits-ecriture');
const SD = require('../site-data');

const CLE = 'elg_stock_transferts';
// Les motifs d'écart : une liste FERMÉE (on compte les pertes par cause).
const MOTIFS_ECART = {
  perte: 'Perte (jamais arrivé)',
  casse: 'Casse / abîmé au transport',
  comptage: 'Erreur de comptage au départ',
  vol: 'Vol présumé',
  autre: 'Autre (préciser dans la note)',
};

const invLire = async (ctx) => (await ctx.droit('inventory')) || (await ctx.droit('inventory:edit')) || (await ctx.droit('products'));
const lire = (mg) => { try { return JSON.parse(mg.get(CLE)) || []; } catch (e) { return []; } };
const ecrireLocal = (ctx, l) => { ctx.magasin.set(CLE, JSON.stringify(l)); };
const liste = (mg, k) => { try { return JSON.parse(mg.get(k)) || []; } catch (e) { return []; } };
const entrepot = (mg, id) => D.entrepots(mg).find((w) => w.id === id);
const nomEntrepot = (mg, id) => { const w = entrepot(mg, id); return w ? (w.code || w.name || id) : (id || '—'); };
const journal = (ctx, txt) => { try { ctx.effets.journalPersonnel('action', txt); } catch (e) {} };

// Le SKU d'une variante : la clé « Taille-Couleur » se coupe au PREMIER tiret (une couleur peut en contenir).
function skuDe(mg, p, cle) {
  const i = String(cle).indexOf('-');
  if (i < 0) return p.sku || '';
  try { return SD.aides(mg).variantSku(p, String(cle).slice(0, i), String(cle).slice(i + 1)) || p.sku || ''; } catch (e) { return p.sku || ''; }
}
async function qui(ctx) {
  const s = await ctx.session();
  return { id: s && s.id, nom: [s && s.firstName, s && s.lastName].filter(Boolean).join(' ') || (s && s.email) || '' };
}

/* L'appel commun des trois gestes : la réponse du serveur remet le miroir (le transfert, le stock et l'emplacement). */
async function appliquer(ctx, params) {
  let r;
  try { r = await ECR.fiable(ctx, 'transfert_appliquer', Object.assign({ actor: (await qui(ctx)).nom }, params), 'transfert de stock'); }
  catch (e) { const d = (e && e.data) || {}; r = { ok: false, motif: d.error || (e && e.message) || 'echec', detail: ECR.refusLisible(e) || '' }; }
  if (!r || !r.ok) return { ok: false, motif: (r && r.motif) || 'echec', detail: (r && r.detail) || '' };
  const t = r.transfert;
  const l = lire(ctx.magasin); const i = l.findIndex((x) => x && x.id === t.id);
  if (i >= 0) l[i] = t; else l.unshift(t);
  ecrireLocal(ctx, l);
  try {
    const champs = {};
    if (r.stock && typeof r.stock === 'object') champs.stock = r.stock;
    if (r.emplacement) {
      const p = D.produit(ctx.magasin, t.productId);
      champs.warehouseLocations = Object.assign({}, (p && p.warehouseLocations) || {}, { [t.cle]: r.emplacement });
    }
    if (Object.keys(champs).length) PE.produitLocal(ctx, t.productId, champs);
  } catch (e) {}
  return { ok: true, transfert: t, ecart: r.ecart, avis: Array.isArray(r.avis) ? r.avis : [] };
}

// Les avis « de retour en stock » : envoyés si l'infolettre est configurée, sinon comptés (à prévenir à la main).
async function envoyerAvis(ctx, avis, productId) {
  if (!avis || !avis.length) return { envoyes: 0, aPrevenir: 0 };
  let cfg = {};
  try { cfg = JSON.parse(ctx.magasin.get('elg_nl_cfg')) || { apiKey: '', fromEmail: '' }; } catch (e) { cfg = {}; }
  if (!(cfg.apiKey && cfg.fromEmail)) return { envoyes: 0, aPrevenir: avis.length };
  try { const e = await ctx.effets.courrielsRetourStock(avis, productId); return { envoyes: (e && e.sent) || 0, aPrevenir: (e && e.failed) || 0 }; }
  catch (e) { return { envoyes: 0, aPrevenir: avis.length }; }
}

async function garde(ctx) {
  if (!(await ctx.session())) return non('session');
  if (!(await invLire(ctx))) return non('droit');
  return null;
}

module.exports = {
  // La liste des transferts, les motifs, les emplacements et les lieux (pour les filtres).
  'transfert:donnees': async (ctx) => {
    const g = await garde(ctx); if (g) return g;
    const mg = ctx.magasin;
    return {
      ok: true,
      peutEcrire: await ctx.droit('inventory:edit'),
      motifs: Object.keys(MOTIFS_ECART).map((v) => ({ v, l: MOTIFS_ECART[v] })),
      entrepots: D.entrepots(mg).map((w) => ({ id: w.id, code: w.code || '', nom: w.name || '' })),
      lieux: liste(mg, 'elg_lieux').map((l) => ({ id: l.id, nom: l.nom || '', adresse: l.adresse || '' })),
      transferts: lire(mg).map((t) => Object.assign({}, t, {
        deNom: nomEntrepot(mg, t.de), versNom: nomEntrepot(mg, t.vers),
        motifLbl: t.motifEcart ? (MOTIFS_ECART[t.motifEcart] || t.motifEcart) : '',
      })),
    };
  },
  /* Ce qu'on peut envoyer : une variante avec du stock ET un emplacement connu (sinon on ne sait pas d'où ça part).
     Filtres { q, lieuId ('_sans' = sans lieu), section } ; une chaîne seule = la recherche (coquille ancienne). */
  'transfert:candidats': async (ctx, filtres) => {
    const g = await garde(ctx); if (g) return g;
    const mg = ctx.magasin;
    const f = (typeof filtres === 'string') ? { q: filtres } : (filtres || {});
    const q = String(f.q || '').trim().toLowerCase();
    const fLieu = String(f.lieuId || '');
    const fSection = String(f.section || '').trim().toLowerCase();
    const out = [];
    D.produits(mg).forEach((p) => {
      const stock = p.stock || {}, locs = p.warehouseLocations || {};
      Object.keys(stock).forEach((k) => {
        const qte = parseInt(stock[k], 10) || 0;
        const de = locs[k] || '';
        if (qte <= 0 || !de) return;
        const w = entrepot(mg, de) || {};
        const lieu = w.lieuId ? (liste(mg, 'elg_lieux').find((l) => l.id === w.lieuId) || {}) : {};
        if (fLieu === '_sans') { if (w.lieuId) return; }
        else if (fLieu && w.lieuId !== fLieu) return;
        if (fSection && String(w.section || '').toLowerCase().indexOf(fSection) < 0) return;
        const sku = skuDe(mg, p, k);
        const nom = p.name || '';
        if (q && (nom + ' ' + k + ' ' + sku).toLowerCase().indexOf(q) < 0) return;
        out.push({ productId: p.id, cle: k, nom, sku, qte, de, deNom: nomEntrepot(mg, de),
          lieuId: w.lieuId || '', lieuNom: lieu.nom || '', casier: w.casier || '', section: w.section || '' });
      });
    });
    out.sort((a, b) => a.nom.localeCompare(b.nom, 'fr') || a.cle.localeCompare(b.cle));
    return { ok: true, lignes: out };
  },
  // Le DÉPART : tout le stock de la variante quitte son emplacement ; un seul transfert en cours par variante.
  'transfert:partir': async (ctx, d) => {
    const g = await garde(ctx); if (g) return g;
    if (!(await ctx.droit('inventory:edit'))) return { ok: false, motif: 'droit' };
    const mg = ctx.magasin;
    const o = (d && typeof d === 'object') ? d : {};
    const p = D.produit(mg, String(o.productId || ''));
    if (!p) return { ok: false, motif: 'introuvable' };
    const cle = String(o.cle || '');
    const qte = parseInt((p.stock || {})[cle], 10) || 0;
    const de = (p.warehouseLocations || {})[cle] || '';
    const vers = String(o.vers || '');
    if (qte <= 0) return { ok: false, motif: 'sans_stock' };
    if (!de) return { ok: false, motif: 'sans_origine' };
    if (!vers || !entrepot(mg, vers)) return { ok: false, motif: 'destination_inconnue' };
    if (vers === de) return { ok: false, motif: 'meme_entrepot' };
    if (lire(mg).some((t) => t && t.etat === 'transit' && t.productId === p.id && t.cle === cle)) return { ok: false, motif: 'deja_en_transit' };
    const r = await appliquer(ctx, { action: 'partir', productId: p.id, cle, vers, sku: skuDe(mg, p, cle), note: String(o.note || '').slice(0, 500) });
    if (!r.ok) return r;
    const t = r.transfert;
    journal(ctx, 'Transfert ' + t.sku + ' — ' + t.quantite + ' unité(s) parties de ' + nomEntrepot(mg, t.de) + ' vers ' + nomEntrepot(mg, vers) + '.');
    return { ok: true, id: t.id };
  },
  // La RÉCEPTION : jamais plus que parti ; un écart SANS motif est refusé.
  'transfert:recevoir': async (ctx, d) => {
    const g = await garde(ctx); if (g) return g;
    if (!(await ctx.droit('inventory:edit'))) return { ok: false, motif: 'droit' };
    const mg = ctx.magasin;
    const o = (d && typeof d === 'object') ? d : {};
    const t = lire(mg).find((x) => x && x.id === String(o.id || ''));
    if (!t) return { ok: false, motif: 'introuvable' };
    if (t.etat !== 'transit') return { ok: false, motif: 'deja_clos' };
    const recue = parseInt(o.quantiteRecue, 10);
    if (!Number.isFinite(recue) || recue < 0) return { ok: false, motif: 'quantite_invalide' };
    if (recue > t.quantite) return { ok: false, motif: 'plus_que_parti', parti: t.quantite };
    const ecart = t.quantite - recue;
    const motif = String(o.motifEcart || '');
    if (ecart > 0 && !MOTIFS_ECART[motif]) return { ok: false, motif: 'ecart_sans_motif', ecart };
    const p = D.produit(mg, t.productId);
    if (!p) return { ok: false, motif: 'produit_disparu' };
    const r = await appliquer(ctx, { action: 'recevoir', id: t.id, quantiteRecue: recue, motifEcart: ecart > 0 ? motif : '', noteEcart: String(o.noteEcart || '').slice(0, 500) });
    if (!r.ok) return r;
    journal(ctx, 'Transfert ' + t.sku + ' — ' + recue + '/' + t.quantite + ' reçu(s) à ' + nomEntrepot(mg, t.vers)
      + (ecart > 0 ? ' — ÉCART de ' + ecart + ' : ' + (MOTIFS_ECART[motif] || motif) : '') + '.');
    const av = await envoyerAvis(ctx, r.avis, p.id);
    return { ok: true, ecart, courriels: av.envoyes, aPrevenir: av.aPrevenir };
  },
  // L'ANNULATION : le stock revient à l'origine, tel quel.
  'transfert:annuler': async (ctx, d) => {
    const g = await garde(ctx); if (g) return g;
    if (!(await ctx.droit('inventory:edit'))) return { ok: false, motif: 'droit' };
    const mg = ctx.magasin;
    const o = (d && typeof d === 'object') ? d : {};
    const t = lire(mg).find((x) => x && x.id === String(o.id || ''));
    if (!t) return { ok: false, motif: 'introuvable' };
    if (t.etat !== 'transit') return { ok: false, motif: 'deja_clos' };
    const p = D.produit(mg, t.productId);
    if (!p) return { ok: false, motif: 'produit_disparu' };
    const r = await appliquer(ctx, { action: 'annuler', id: t.id, note: String(o.note || '').slice(0, 500) });
    if (!r.ok) return r;
    journal(ctx, 'Transfert ' + t.sku + ' ANNULÉ — ' + t.quantite + ' unité(s) rendues à ' + nomEntrepot(mg, t.de) + '.');
    const av = await envoyerAvis(ctx, r.avis, p.id);
    return { ok: true, courriels: av.envoyes, aPrevenir: av.aPrevenir };
  },
};
