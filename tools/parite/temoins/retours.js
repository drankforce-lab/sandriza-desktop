'use strict';
/* Les témoins des retours et remboursements : chaque faute DOIT faire rougir le banc retours. De l'argent sort : chaque
   règle a le sien. */
const D = 'src/moteur/domaines/retours.js', R = 'src/moteur/remboursement.js';
module.exports = [
  // l'aperçu
  { ops: 'remboursement:lire', nom: 'NIP : panne prise pour « aucun code »', fichier: R, de: '} catch (er) { nipExige = true; }', a: '} catch (er) { nipExige = false; }' },
  { ops: 'remboursement:lire', nom: 'livraison remboursable après expédition', fichier: R, de: 'const max = nonExp ? (o.total || 0) : Math.max(0, (o.total || 0) - (o.shippingCost || 0));', a: 'const max = o.total || 0;' },
  { ops: 'remboursement:lire', nom: 'frais réels de Square ignorés', fichier: R, de: 'const r = o.squarePaymentId ? fraisReels(ctx, o.squarePaymentId) : null;', a: 'const r = null;' },
  { ops: 'remboursement:lire', nom: 'cache Square périmé accepté', fichier: R, de: "if (!lu || ctx.maintenant() - lu.ts > 3600000) continue;", a: 'if (!lu) continue;' },
  { ops: 'remboursement:lire', nom: 'quantités remboursées non déduites', fichier: R, de: 'maxQty: Math.max(0, (i.quantity || 1) - (rq[k] || 0)) };', a: 'maxQty: i.quantity || 1 };' },
  { ops: 'remboursement:lire', nom: 'taxes non reconstituées (commande ancienne)', fichier: R, de: "nipConfigure: nipExige, taxes: (Tax.linesForOrder(o) || [])", a: "nipConfigure: nipExige, taxes: (o.taxLines || [])" },
  // les totaux
  { ops: 'remboursement:totaux', nom: 'rabais de la commande ignoré', fichier: R, de: '  const ratio = ratioRabais(o);\n  const rq', a: '  const ratio = 1;\n  const rq' },
  { ops: 'remboursement:totaux', nom: 'quantité non plafonnée', fichier: R, de: 'const qty = Math.min(Math.max(0, parseInt(a.qty, 10) || 0), maxQty);', a: 'const qty = Math.max(0, parseInt(a.qty, 10) || 0);' },
  { ops: 'remboursement:totaux', nom: 'variante non vérifiée', fichier: R, de: "&& String(i.size || '') === String(a.taille || '') && String(i.color || '') === String(a.couleur || ''));", a: ');' },
  { ops: 'remboursement:totaux', nom: 'livraison non taxée', fichier: R, de: 'const taxable = parseFloat((subtotal + shippingRefund).toFixed(2));', a: 'const taxable = subtotal;' },
  { ops: 'remboursement:totaux', nom: 'frais retenus sur un crédit', fichier: R, de: "const retain = d.methode === 'original' && !!d.retenirFrais;", a: 'const retain = !!d.retenirFrais;' },
  { ops: 'remboursement:totaux', nom: 'frais non proportionnels', fichier: R, de: '(taxable / baseHT) * fraisCommande(ctx, o)', a: 'fraisCommande(ctx, o)' },
  { ops: 'remboursement:totaux', nom: 'prime non bornée', fichier: D, de: 'pct = Math.max(0, Math.min(50, parseInt(r.bonusCreditPct, 10) || 0));', a: 'pct = parseInt(r.bonusCreditPct, 10) || 0;' },
  // le NIP, l'écriture
  { ops: 'remboursement:nip', nom: 'panne prise pour un oui', fichier: R, de: "  } catch (e) { return { ok: false, motif: 'nip' }; }\n}\nconst qtesRemboursees", a: "  } catch (e) { return { ok: true, valide: true }; }\n}\nconst qtesRemboursees" },
  { ops: 'remboursement:nip', nom: 'essais restants perdus', fichier: R, de: 'return { ok: true, valide: !!r.valide, libre: !r.exige, restant: r.restant };', a: 'return { ok: true, valide: !!r.valide, libre: !r.exige };' },
  { ops: 'remboursement:ecrire', nom: 'rembourser avec l’édition des commandes', fichier: D, de: "    if (!(await ctx.droit('refunds:add'))) return non('droit');\n    const v = await", a: "    if (!(await ctx.droit('orders:edit'))) return non('droit');\n    const v = await" },
  { ops: 'remboursement:ecrire', nom: 'verrou d’un collègue ignoré', fichier: D, de: "    if (!v.obtenu) return { ok: false, motif: 'verrou', parQui: v.parQui || '' };\n    try { return (await RB.ecrire", a: '    try { return (await RB.ecrire' },
  { ops: 'remboursement:ecrire', nom: 'motif vide accepté', fichier: R, de: "  if (!motifTexte) return { ok: false, motif: 'motif_requis' };\n", a: '' },
  { ops: 'remboursement:ecrire', nom: 'remboursée deux fois', fichier: R, de: "  if (ap.complet) return { ok: false, motif: 'deja_remboursee' };\n", a: '' },
  { ops: 'remboursement:ecrire', nom: 'frais rendus sans NIP', fichier: R, de: "  if (type === 'original' && d.retenirFrais === false) {\n    const v = await nipValide", a: "  if (false) {\n    const v = await nipValide" },
  { ops: 'remboursement:ecrire', nom: 'NIP bloqué non dit', fichier: R, de: "if (v && v.motif === 'bloque') return { ok: false, motif: 'nip_bloque', minutes: v.minutes }; return { ok: false, motif: 'nip_indisponible' }; }", a: "return { ok: false, motif: 'nip_indisponible' }; }" },
  { ops: 'remboursement:ecrire', nom: 'geste rejoué pris pour nouveau', fichier: R, de: "  if (rb.deja) return { ok: false, motif: 'deja_fait'", a: "  if (false) return { ok: false, motif: 'deja_fait'" },
  { ops: 'remboursement:ecrire', nom: 'échec Square tu', fichier: R, de: 'retain: t.retain, squareErreur: rb.squareErreur,', a: "retain: t.retain, squareErreur: ''," },
  { ops: 'remboursement:ecrire', nom: 'crédit non annoncé', fichier: R, de: 'credit: credit ? { numero: credit.creditNumber, montant: credit.amount } : null };', a: 'credit: null };' },
  { ops: 'remboursement:ecrire', nom: 'clé de demande sans les articles', fichier: R, de: "+ (emp ? '-' + emp : '')).replace(", a: ").replace(" },
  // la liste, le PDF
  { ops: 'remboursements:liste', nom: 'archivés montrés', fichier: D, de: "liste(ctx.magasin, 'elg_refunds').filter((r) => !r.archived).sort(parDate);", a: "liste(ctx.magasin, 'elg_refunds').sort(parDate);" },
  { ops: 'remboursements:liste', nom: 'crédit expiré compté au passif', fichier: D, de: 'const actif = (c) => (c.remaining || 0) > 0.005 && (!c.expiresAt || new Date(c.expiresAt) > maint);', a: 'const actif = (c) => (c.remaining || 0) > 0.005;' },
  { ops: 'remboursements:liste', nom: 'recherche sensible à la casse', fichier: D, de: "const q = String(s.q || '').trim().toLowerCase();", a: "const q = String(s.q || '').trim();" },
  { ops: 'remboursements:liste', nom: 'page au-delà non ramenée', fichier: D, de: 'const page = Math.max(0, Math.min(pages - 1, parseInt(s.page, 10) || 0));', a: 'const page = Math.max(0, parseInt(s.page, 10) || 0);' },
  { ops: 'retour:pdf', nom: 'étiquette générée ignorée', fichier: D, de: "if (i >= 0) return { ok: true, pdf: String(r.labelPdfDataUrl).slice(i + 7) }; }", a: '}' },
  { ops: 'retour:pdf', nom: 'écriture seule refusée', fichier: D, de: "    if (!((await ctx.droit('returns-mgmt')) || (await ctx.droit('returns-mgmt:edit')))) return non('droit');\n    const r = demandes", a: "    if (!(await ctx.droit('returns-mgmt'))) return non('droit');\n    const r = demandes" },
];
