'use strict';
/* Les témoins du domaine Photos : chaque faute DOIT faire rougir `node tools/banc-parite-moteur.js photos`. */
const D = 'src/moteur/domaines/photos.js', P = 'src/moteur/photos-donnees.js';
module.exports = [
  // photos:donnees
  { nom: 'filtre « attachées » inversé', fichier: D, de: "if (s.attache === 'attachees') arr = arr.filter((x) => PH.fichesDe(x, ix).length > 0);", a: "if (s.attache === 'attachees') arr = arr.filter((x) => !PH.fichesDe(x, ix).length);" },
  { nom: 'taille de page plafonnée à 100', fichier: D, de: 'Math.min(500, parseInt(s.taille, 10) || 24)', a: 'Math.min(100, parseInt(s.taille, 10) || 24)' },
  { nom: 'page hors bornes non ramenée', fichier: D, de: 'Math.max(0, Math.min(pages - 1, parseInt(s.page, 10) || 0))', a: 'Math.max(0, parseInt(s.page, 10) || 0)' },
  { nom: 'peutModifier lu sur « photos »', fichier: D, de: "peutModifier: !!(await ctx.droit('photos:edit')),", a: "peutModifier: !!(await ctx.droit('photos'))," },
  { nom: 'isolées comptées sur result', fichier: D, de: 'isolees: items.filter((x) => x.transparent).length,', a: 'isolees: items.filter((x) => x.result).length,' },
  { nom: 'tri par code inversé', fichier: P, de: "if (ss === 'code') arr.sort((a, b) => a.code.localeCompare(b.code));", a: "if (ss === 'code') arr.sort((a, b) => b.code.localeCompare(a.code));" },
  { nom: 'récent = ordre de la liste', fichier: P, de: '  else arr.reverse();\n', a: '\n' },
  { nom: 'recherche sans le SKU lié', fichier: P, de: "(it.linkedName || '') + ' ' + (it.linkedSku || '')", a: "(it.linkedName || '')" },
  { nom: 'fiche citée par la galerie ignorée', fichier: P, de: 'Object.values(p.additionalImages || {}).forEach(cite);', a: '' },
  { nom: 'aperçu : détourée avant le résultat', fichier: P, de: "const img = x.humain || x.fantome || x.result || x.transparent || x.src || '';", a: "const img = x.humain || x.fantome || x.transparent || x.result || x.src || '';" },
  { nom: 'produit en retard faux', fichier: P, de: "produitEnRetard: !!(x.linkedId && (x.rev || 0) !== (x.produitRev || 0)),", a: 'produitEnRetard: false,' },
  // photos:produits
  { nom: 'recherche produits sans le SKU', fichier: D, de: "|| (p.sku || '').toLowerCase().indexOf(qq) >= 0) : tous;", a: ') : tous;' },
  { nom: 'image en donnée servie', fichier: D, de: "image: /^https?:\\/\\//i.test(String(p.image || '')) ? p.image : '', enVente", a: "image: p.image || '', enVente" },
  { nom: 'champs privés jamais demandés', fichier: D, de: 'if (ctx.effets && ctx.effets.produitsComplets) { try { await ctx.effets.produitsComplets(); } catch (e) {} }', a: '' },
  // photos:renommer
  { nom: 'nom non coupé à 120', fichier: D, de: "const n = String(nom || '').trim().slice(0, 120);", a: "const n = String(nom || '').trim();" },
  { nom: 'renommer sans photos:edit', fichier: D, de: "if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };\n    const it = PH.lire(ctx.magasin).items.find((x) => x.id === String(id || ''));\n    if (!it) return { ok: false, motif: 'introuvable' };\n    const n = String", a: "const it = PH.lire(ctx.magasin).items.find((x) => x.id === String(id || ''));\n    if (!it) return { ok: false, motif: 'introuvable' };\n    const n = String" },
  { nom: 'code rendu par le serveur ignoré', fichier: P, de: 'if (rep && rep.code && rep.code !== it.code) { it.code = rep.code; ecrire(); }', a: '' },
  { nom: 'échec d’écriture tu', fichier: P, de: "if (!rep && ctx.avis) ctx.avis('⚠ ' + (it.code || 'Photo') + ' : enregistrement dans le nuage échoué.', 'error', 7000);", a: '' },
  // photos:fraisEtat
  { nom: 'détourage compté payant', fichier: D, de: "if (!chaine.some((e) => e === 'fantome' || e === 'humain')) return { ok: true, dejaTraitees: [] };", a: '' },
  { nom: 'empreinte ignorée (id seul)', fichier: D, de: "const emp = (it.empreinte || it.id) || '';", a: "const emp = it.id || '';" },
  { nom: 'déjà traitée sans le nombre', fichier: D, de: "nb: e.nb || 0, dernier: e.dernier || ''", a: "nb: 0, dernier: e.dernier || ''" },
  // photos:supprimer
  { nom: 'génération ignorée à la suppression', fichier: D, de: "if (en.length) return { ok: false, motif: 'generation_en_cours', produits: en.map((f) => f.nom), code: it.code };", a: '' },
  { nom: 'attachée supprimée sans confirmation', fichier: D, de: "if (fiches.length && !confirme) return { ok: false, motif: 'photo_attachee', produits: fiches.map((f) => f.nom), code: it.code };", a: '' },
  { nom: 'lien déduit jamais écrit avant', fichier: D, de: "if (fiches.length && !(it.fiches || []).length) { fiches.forEach((f) => PH.lier(ctx, it, D.produit(ctx.magasin, f.id))); await PH.persister(ctx, it); }\n    const code = it.code, lie", a: 'const code = it.code, lie' },
  { nom: 'NIP non transmis', fichier: P, de: 'if (extra && extra.photosNip) x.photosNip = String(extra.photosNip);', a: '' },
  { nom: 'motif du NIP perdu', fichier: D, de: "if (d.error && /^photos_nip_/.test(d.error)) return { ok: false, motif: d.error, restant: d.restant, minutes: d.minutes, code, produits: fiches.map((f) => f.nom) };", a: '' },
  { nom: 'fichiers jamais effacés', fichier: P, de: 'PEx.effacerObjet(ctx, v, id).catch(() => {});', a: '0;' },
  { nom: 'photo gardée au magasin après retrait', fichier: P, de: "  effacerObjets(ctx, it, id);\n  oter(ctx, id);", a: '  effacerObjets(ctx, it, id);' },
  // photos:supprimerLot
  { nom: 'lot : plafond de 200 relevé', fichier: D, de: 'ids.length > 200) return non', a: 'ids.length > 999) return non' },
  { nom: 'lot : doublons envoyés', fichier: D, de: "const liste = Array.from(new Set(ids.map((x) => String(x || '')).filter(Boolean)));", a: "const liste = ids.map((x) => String(x || '')).filter(Boolean);" },
  { nom: 'lot : photo prévue ignorée', fichier: D, de: "if (it.produitPrevu) toutes.add(String(it.produitPrevu));", a: '' },
  { nom: 'lot : absentes non retirées du magasin', fichier: D, de: "(r.retirees || []).concat(r.absentes || []).forEach((id) => {", a: "(r.retirees || []).forEach((id) => {" },
  { nom: 'lot : refus d’ensemble sans motif', fichier: D, de: "tranche.forEach((id) => { refusees[id] = { motif: r.error || 'nuage', code: codes[id] }; });", a: "tranche.forEach((id) => { refusees[id] = { motif: 'nuage', code: codes[id] }; });" },
  { nom: 'lot : refus du serveur sans les fiches', fichier: D, de: "produits: d.produits || (fichesDe[id] || []).map((f) => f.nom) });", a: "produits: d.produits || [] });" },
  // photos:vider
  { nom: 'vider : attachées retirées aussi', fichier: D, de: "const ids = items.filter((x) => !PH.fichesDe(x, ix).length).map((x) => x.id);", a: 'const ids = items.map((x) => x.id);' },
  { nom: 'vider : échecs non comptés', fichier: D, de: 'if (r.ok) retirees++; else echecs++;', a: 'if (r.ok) retirees++;' },
];
