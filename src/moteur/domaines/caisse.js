'use strict';
/* ══ LE DOMAINE CAISSE (étape 4) — RÉÉCRIT d'après pont.js caisse* et admin.js _pos* ══
   ⚠ LE PRIX ET LES TAXES NE SE CALCULENT QU'ICI, avec le moteur de la boutique (argent.js : calcTotals, tax.js) : la
   fenêtre ne fait que saisir. Un pourcentage converti à l'écran donnerait un autre cent que la facture.
   ⚠ LE NIP NE TRAVERSE QUE DANS UN SENS : la saisie part au serveur, il ne revient qu'un JETON à usage unique (ce
   produit, ce prix, cette personne) que le serveur RÉCLAME à l'écriture de la commande. Une panne ne dit jamais « oui ». */
const { non } = require('../outils');
const D = require('../donnees');
const SD = require('../site-data');
const A = require('../argent');

const msg = (e) => String((e && e.message) || e);
const caisseDroit = async (ctx) => (await ctx.droit('orders')) || (await ctx.droit('orders:edit'));
const garde = async (ctx) => (!(await ctx.session()) ? non('session') : (!(await caisseDroit(ctx)) ? non('droit') : null));
const superadmin = (ctx) => { try { const c = ctx.staff ? ctx.staff() : null; return !!(c && String(c.role || '').toLowerCase() === 'superadmin'); } catch (e) { return false; } };

// ── admin.js : la règle de calcul de la caisse (_posMontant, _posPct, _posLignesNettes, _posTotauxDe) ──
// La VIRGULE est le séparateur décimal ; les espaces (milliers) et le $ partent.
const posMontant = (v) => { const n = parseFloat(String(v == null ? '' : v).replace(/[\s  $]/g, '').replace(',', '.')); return Math.max(0, isFinite(n) ? n : 0); };
const posPct = (v) => { const n = parseFloat(String(v == null ? '' : v).replace(/[\s  %]/g, '').replace(',', '.')); return isFinite(n) ? Math.min(100, Math.max(0, n)) : 0; };
const posArr = (n) => Math.round((+n || 0) * 100) / 100;
const jetonPrix = (j) => /^[a-f0-9]{48}$/.test(String(j || ''));
// Une autorisation recevable : un jeton de NIP de la bonne forme, ou la dispense de l’administrateur général (le serveur relit le rôle).
const autorise = (ctx, a) => !!(a && (jetonPrix(a.jeton) || (a.superadmin === true && superadmin(ctx))));
const lignesNettes = (ctx, lignes) => (lignes || []).map((l) => {
  const brut = posArr(l.prixOriginal != null ? l.prixOriginal : l.price);
  const pf = l && l.prixForce;
  const prixF = autorise(ctx, pf) ? posArr(posMontant(pf.prix)) : 0;
  if (prixF > 0) {
    return Object.assign({}, l, { prixOriginal: brut, rabaisPct: 0, price: prixF,
      prixForce: jetonPrix(pf.jeton) ? { jeton: String(pf.jeton), prix: prixF, par: String(pf.par || '').trim().slice(0, 120) } : { superadmin: true, prix: prixF },
      rabaisNote: String(l.rabaisNote || '').trim().slice(0, 200) });
  }
  const pct = posPct(l.rabaisPct);
  const net = pct > 0 ? Math.round(brut * (100 - pct)) / 100 : brut;
  const o = Object.assign({}, l, { prixOriginal: brut, rabaisPct: pct, price: net, rabaisNote: pct > 0 ? String(l.rabaisNote || '').trim().slice(0, 200) : '' });
  delete o.prixForce;
  return o;
});
function totauxDe(ctx, lignes, prov, liv, rab, rabType) {
  const _liv = posMontant(liv);
  const _prov = String(prov || 'QC');
  const nettes = lignesNettes(ctx, lignes);
  const items = nettes.map((l) => ({ price: l.price, quantity: l.quantity }));
  const sousNet = posArr(nettes.reduce((s, l) => s + l.price * (l.quantity || 0), 0));
  const rabaisLignes = posArr(nettes.reduce((s, l) => s + (l.prixOriginal - l.price) * (l.quantity || 0), 0));
  const type = rabType === 'pct' ? 'pct' : 'montant';
  const valeur = type === 'pct' ? posPct(rab) : posMontant(rab);
  const _rab = Math.min(sousNet, type === 'pct' ? posArr(sousNet * valeur / 100) : valeur);
  const t = A.calcTotals(ctx, items, 0, _rab, _liv, { province: _prov, country: 'CA' });
  return { t, liv: _liv, rab: _rab, prov: _prov, nettes, rabaisLignes, rabType: type, rabValeur: valeur };
}
// admin.js _posNomDe : prénom et nom, sinon le nom.
const nomDe = (u) => [u.firstName, u.lastName].filter(Boolean).join(' ').trim() || (u.name || '');
// pont.js _caisseNipMotif : 401 → session ; 403 → rôle périmé, droit, ou administrateur général requis ; sinon réseau.
const nipMotif = (e) => {
  const st = e && e.status, m = String((e && e.message) || '');
  if (st === 401) return 'session';
  if (st === 403) return m === 'role_perime' ? 'role_perime' : (m === 'droit_insuffisant' ? 'droit' : 'superadmin_requis');
  return 'reseau';
};
const nipEtat = (r) => (r && r.ok === true)
  ? { ok: true, defini: !!r.defini, nip: r.nip == null ? null : String(r.nip), pose: String(r.pose || ''), par: String(r.par || ''),
    bloqueMinutes: +r.bloqueMinutes || 0, min: +r.min || 4, max: +r.max || 8 }
  : { ok: false, motif: (r && r.motif) || 'echec', min: r && r.min, max: r && r.max };

module.exports = {
  // L'état de l'afficheur client et la MARQUE (rien d'autre : cet écran est tourné vers le public).
  'caisse:etat': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders'))) return non('droit');
    let etat = null;
    try { const s = ctx.magasin.get('elg_pos_affichage'); etat = s ? JSON.parse(s) : null; } catch (e) { etat = null; }
    const lu = (k) => { const v = ctx.magasin.get(k); return v === undefined ? null : v; };
    return { ok: true, etat, marque: { logo: lu('elg_logo_login') || lu('elg_logo_transparent') || '', nom: lu('elg_brand_name') || 'SANDRIZA' } };
  },
  'caisse:contexte': async (ctx) => {
    const g = await garde(ctx); if (g) return g;
    const s = await ctx.session();
    return {
      ok: true,
      provinces: ['QC', 'ON', 'BC', 'AB', 'MB', 'SK', 'NS', 'NB', 'NL', 'PE', 'NT', 'NU', 'YT'],
      paiements: [
        { cle: 'terminal', libelle: 'Terminal Square (reçu)' },
        { cle: 'tap', libelle: 'Tap to Pay (téléphone)' },
        { cle: 'comptant', libelle: 'Comptant (reçu)' },
        { cle: 'interac', libelle: 'Interac (reçu)' },
        { cle: 'autre', libelle: 'Autre (reçu)' },
        { cle: 'lien', libelle: 'Lien de paiement (téléphone)' },
      ],
      remises: [
        { cle: 'courriel', libelle: '✉ Envoyer par courriel' },
        { cle: 'impression', libelle: '🖨 Imprimer seulement' },
        { cle: 'deux', libelle: '✉ + 🖨 Courriel et impression' },
        { cle: 'aucun', libelle: 'Ne rien faire' },
      ],
      peutVendre: !!(await ctx.droit('orders:edit')),
      par: [s && s.firstName, s && s.lastName].filter(Boolean).join(' '),
      superadmin: superadmin(ctx),
    };
  },
  /* Chercher : le code scanné (une variante) gagne ; sinon trois caractères, huit articles actifs, avec la quantité de
     chaque variante (la fenêtre grise une taille absente). */
  'caisse:chercher': async (ctx, texte) => {
    const g = await garde(ctx); if (g) return g;
    const q = String(texte || '').trim();
    if (!q) return { ok: true, sku: null, articles: [] };
    let prods = [];
    try { prods = (D.produits(ctx.magasin) || []).filter((p) => p && p.active !== false); } catch (e) { prods = []; }
    const vc = SD.aides(ctx.magasin).varianteDuCode(q, prods);
    if (vc) return { ok: true, sku: { produitId: vc.p.id, taille: vc.taille, couleur: vc.couleur }, articles: [] };
    if (q.length < 3) return { ok: true, sku: null, articles: [], court: true };
    const bas = q.toLowerCase();
    const articles = prods.filter((p) => String(p.name || '').toLowerCase().indexOf(bas) >= 0 || String(p.sku || '').toLowerCase().indexOf(bas) >= 0)
      .slice(0, 8).map((p) => ({
        id: p.id, nom: p.name || '', code: p.sku || '',
        image: (/^https:\/\//i.test(String(p.image || '')) && String(p.image).length < 2048) ? String(p.image) : '',
        variantes: Object.keys(p.stock || {}).map((k) => { const parts = String(k).split('-'); return { cle: k, taille: parts[0], couleur: parts.slice(1).join('-'), quantite: (p.stock || {})[k] || 0 }; }),
      }));
    return { ok: true, sku: null, articles };
  },
  // Le prix d'un article (remise en cours comprise — le moteur de la boutique) et son code de variante.
  'caisse:article': async (ctx, produitId, taille, couleur) => {
    const g = await garde(ctx); if (g) return g;
    let p = null;
    try { p = D.produit(ctx.magasin, String(produitId || '')); } catch (e) { p = null; }
    if (!p) return non('introuvable');
    let prix = p.salePrice || p.price;
    try { const dp = A.prixReduit(ctx, p); if (dp && dp.hasDiscount) prix = dp.price; } catch (e) {}
    let sku = '';
    try { sku = SD.aides(ctx.magasin).variantSku(p, String(taille || ''), String(couleur || '')) || ''; } catch (e) { sku = ''; }
    return { ok: true, ligne: { productId: p.id, name: p.name, sku, size: String(taille || ''), color: String(couleur || ''), price: parseFloat(prix) || 0, quantity: 1 },
      image: (/^https:\/\//i.test(String(p.image || '')) && String(p.image).length < 2048) ? String(p.image) : '' };
  },
  // Les totaux : sous-total au prix courant, rabais d'articles et de vente séparés, prix net de chaque ligne, taxes.
  'caisse:totaux': async (ctx, lignes, prov, liv, rab, rabType) => {
    const g = await garde(ctx); if (g) return g;
    try {
      const r = totauxDe(ctx, Array.isArray(lignes) ? lignes : [], prov, liv, rab, rabType);
      if (!r || !r.t) return non('taxes_indisponibles');
      const t = r.t;
      return { ok: true,
        sousTotalBrut: parseFloat(((t.subtotal || 0) + (r.rabaisLignes || 0)).toFixed(2)),
        rabaisArticles: r.rabaisLignes || 0,
        sousTotal: t.subtotal, rabais: t.discount || 0, rabaisType: r.rabType, rabaisValeur: r.rabValeur,
        lignes: (r.nettes || []).map((l) => ({ prixOriginal: l.prixOriginal, prix: l.price, pct: l.rabaisPct, force: !!l.prixForce })),
        livraison: r.liv,
        taxes: (t.taxLines || []).map((x) => ({ nom: x.name || x.code, taux: x.rate, montant: x.amount })),
        total: t.total };
    } catch (e) { return non('echec'); }
  },
  /* La cliente : une adresse EXACTE rend sa fiche ; sinon nom, courriel ou téléphone (trois chiffres), six au plus. */
  'caisse:client': async (ctx, texte) => {
    const g = await garde(ctx); if (g) return g;
    const q = String(texte || '').trim().toLowerCase();
    if (q.length < 3) return { ok: true, exact: null, trouves: [] };
    const fact = (u) => { const b = u.billingAddress; return (b && !b.identique && b.street) ? { street: b.street, city: b.city || '', province: b.province || '', postalCode: b.postalCode || '', country: b.country || 'Canada' } : null; };
    const fiche = (u) => ({ id: u.id, nom: nomDe(u), courriel: u.email || '', tel: u.phone || '',
      province: (u.address && u.address.province) || '', commandes: u.orders || 0, entreprise: u.company || '', facturation: fact(u) });
    let tous = [];
    try { tous = A.clients(ctx.magasin).filter((u) => u && !u.deleted && (u.role || 'customer') === 'customer'); } catch (e) { tous = []; }
    const exact = tous.find((u) => String(u.email || '').trim().toLowerCase() === q);
    if (exact) return { ok: true, exact: fiche(exact), trouves: [] };
    const chiffres = q.replace(/[^0-9]/g, '');
    const trouves = tous.filter((u) => String(nomDe(u) || '').toLowerCase().indexOf(q) >= 0 || String(u.email || '').toLowerCase().indexOf(q) >= 0
      || (chiffres.length >= 3 && String(u.phone || '').replace(/[^0-9]/g, '').indexOf(chiffres) >= 0)).slice(0, 6).map(fiche);
    return { ok: true, exact: null, trouves };
  },
  /* L'AFFICHEUR CLIENT : ce que la caisse a décidé de montrer (prix nets, rabais barrés, photo) — jamais la remarque
     interne. Envoyé par la fenêtre principale, seule autorisée ; une panne ne fait jamais tomber la caisse. */
  'caisse:diffuser': async (ctx, lignes, prov, liv0, rab0, rabType) => {
    const g = await garde(ctx); if (g) return g;
    try {
      const { t, liv, rab, nettes } = totauxDe(ctx, Array.isArray(lignes) ? lignes : [], prov, liv0, rab0, rabType);
      const etat = {
        lignes: (nettes || []).map((l) => ({
          name: l.name, size: l.size, color: l.color,
          image: (() => { try { const p = l.productId ? D.produit(ctx.magasin, l.productId) : null; return String((p && p.image) || l.image || ''); } catch (e) { return ''; } })(),
          price: l.price, quantity: l.quantity,
          prixOriginal: (l.rabaisPct > 0 || (l.prixForce && l.prixOriginal > l.price)) ? l.prixOriginal : null,
          rabaisPct: l.rabaisPct > 0 ? l.rabaisPct : 0,
          prixModifie: !!l.prixForce,
        })),
        totaux: t ? { sousTotal: t.subtotal, rabais: t.discount || rab || 0, livraison: liv,
          taxes: (t.taxLines || []).map((x) => ({ nom: x.name || x.code, montant: x.amount })), total: t.total } : null,
      };
      if (ctx.effets && ctx.effets.posDiffuser) await ctx.effets.posDiffuser(etat);
    } catch (e) { /* l'afficheur ne doit jamais faire tomber la caisse */ }
    return { ok: true };
  },
  // Ouvrir l'écran tourné vers la cliente (une fenêtre de la coquille).
  'caisse:affichage': async (ctx) => {
    const g = await garde(ctx); if (g) return g;
    if (!ctx.effets || !ctx.effets.posOuvrir) return non('indisponible');
    try { const r = await ctx.effets.posOuvrir(); return r === 'absent' ? non('indisponible') : (r === 'echec' ? non('echec') : { ok: true }); }
    catch (e) { return non('echec'); }
  },
  /* Le NIP d'un prix modifié ou d'un rabais : la saisie part au serveur, un JETON revient (pour CE geste). */
  'caisse:nipVerifier': async (ctx, nip, produitId, prix, geste) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders:edit'))) return non('droit');
    const g = (geste && typeof geste === 'object' && (geste.nature === 'rabais' || geste.nature === 'vente'))
      ? { nature: geste.nature, pct: geste.pct, type: geste.type === 'pct' ? 'pct' : 'montant', valeur: geste.valeur } : null;
    try {
      const r = await ctx.turso('caisse_nip_verifier', Object.assign({ nip: String(nip == null ? '' : nip), productId: String(produitId || ''), prix: String(prix == null ? '' : prix) },
        g ? { nature: String(g.nature || ''), pct: String(g.pct == null ? '' : g.pct), type: String(g.type || ''), valeur: String(g.valeur == null ? '' : g.valeur) } : {}));
      if (r && r.ok === true && r.jeton) return { ok: true, jeton: String(r.jeton), par: String(r.par || ''), prix: +r.prix || 0 };
      const o = { ok: false, motif: (r && r.motif) || 'nip_faux' };
      if (r && r.restant != null) o.restant = +r.restant || 0;
      if (r && r.minutes) o.minutes = +r.minutes || 1;
      return o;
    } catch (e) { return { ok: false, motif: nipMotif(e) }; }
  },
  'caisse:nipLire': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    try { return nipEtat(await ctx.turso('caisse_nip_lire', {})); } catch (e) { return { ok: false, motif: nipMotif(e) }; }
  },
  'caisse:nipEcrire': async (ctx, nip) => {
    if (!(await ctx.session())) return non('session');
    try { return nipEtat(await ctx.turso('caisse_nip_ecrire', { nip: String(nip == null ? '' : nip) })); } catch (e) { return { ok: false, motif: nipMotif(e) }; }
  },
  'caisse:nipRetirer': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    try { const r = await ctx.turso('caisse_nip_ecrire', { retirer: true }); return (r && r.ok === true) ? { ok: true, defini: false } : { ok: false, motif: 'echec' }; }
    catch (e) { return { ok: false, motif: nipMotif(e) }; }
  },
};
Object.defineProperty(module.exports, 'interne', { value: { totauxDe, lignesNettes, posMontant, posPct, nomDe }, enumerable: false });
