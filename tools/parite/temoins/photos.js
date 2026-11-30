'use strict';
/* Les témoins du domaine Photos : chaque faute DOIT faire rougir `node tools/banc-parite-moteur.js photos`. */
const D = 'src/moteur/domaines/photos.js', P = 'src/moteur/photos-donnees.js';
module.exports = [
  // photos:donnees
  { ops: 'photos:donnees', nom: 'filtre « attachées » inversé', fichier: D, de: "if (s.attache === 'attachees') arr = arr.filter((x) => PH.fichesDe(x, ix).length > 0);", a: "if (s.attache === 'attachees') arr = arr.filter((x) => !PH.fichesDe(x, ix).length);" },
  { ops: 'photos:donnees', nom: 'taille de page plafonnée à 100', fichier: D, de: 'Math.min(500, parseInt(s.taille, 10) || 24)', a: 'Math.min(100, parseInt(s.taille, 10) || 24)' },
  { ops: 'photos:donnees', nom: 'page hors bornes non ramenée', fichier: D, de: 'Math.max(0, Math.min(pages - 1, parseInt(s.page, 10) || 0))', a: 'Math.max(0, parseInt(s.page, 10) || 0)' },
  { ops: 'photos:donnees', nom: 'peutModifier lu sur « photos »', fichier: D, de: "peutModifier: !!(await ctx.droit('photos:edit')),", a: "peutModifier: !!(await ctx.droit('photos'))," },
  { ops: 'photos:donnees', nom: 'isolées comptées sur result', fichier: D, de: 'isolees: items.filter((x) => x.transparent).length,', a: 'isolees: items.filter((x) => x.result).length,' },
  { ops: 'photos:donnees', nom: 'tri par code inversé', fichier: P, de: "if (ss === 'code') arr.sort((a, b) => a.code.localeCompare(b.code));", a: "if (ss === 'code') arr.sort((a, b) => b.code.localeCompare(a.code));" },
  { ops: 'photos:donnees', nom: 'récent = ordre de la liste', fichier: P, de: '  else arr.reverse();\n', a: '\n' },
  { ops: 'photos:donnees', nom: 'recherche sans le SKU lié', fichier: P, de: "(it.linkedName || '') + ' ' + (it.linkedSku || '')", a: "(it.linkedName || '')" },
  { ops: 'photos:donnees', nom: 'fiche citée par la galerie ignorée', fichier: P, de: 'Object.values(p.additionalImages || {}).forEach(cite);', a: '' },
  { ops: 'photos:donnees', nom: 'aperçu : détourée avant le résultat', fichier: P, de: "const img = x.humain || x.fantome || x.result || x.transparent || x.src || '';", a: "const img = x.humain || x.fantome || x.transparent || x.result || x.src || '';" },
  { ops: 'photos:donnees', nom: 'produit en retard faux', fichier: P, de: "produitEnRetard: !!(x.linkedId && (x.rev || 0) !== (x.produitRev || 0)),", a: 'produitEnRetard: false,' },
  // photos:produits
  { ops: 'photos:produits', nom: 'recherche produits sans le SKU', fichier: D, de: "|| (p.sku || '').toLowerCase().indexOf(qq) >= 0) : tous;", a: ') : tous;' },
  { ops: 'photos:produits', nom: 'image en donnée servie', fichier: D, de: "image: /^https?:\\/\\//i.test(String(p.image || '')) ? p.image : '', enVente", a: "image: p.image || '', enVente" },
  { ops: 'photos:produits', nom: 'champs privés jamais demandés', fichier: D, de: 'if (ctx.effets && ctx.effets.produitsComplets) { try { await ctx.effets.produitsComplets(); } catch (e) {} }', a: '' },
  // photos:renommer
  { ops: 'photos:renommer', nom: 'nom non coupé à 120', fichier: D, de: "const n = String(nom || '').trim().slice(0, 120);", a: "const n = String(nom || '').trim();" },
  { ops: 'photos:renommer', nom: 'renommer sans photos:edit', fichier: D, de: "if (!(await ctx.droit('photos:edit'))) return { ok: false, motif: 'droit' };\n    const it = PH.lire(ctx.magasin).items.find((x) => x.id === String(id || ''));\n    if (!it) return { ok: false, motif: 'introuvable' };\n    const n = String", a: "const it = PH.lire(ctx.magasin).items.find((x) => x.id === String(id || ''));\n    if (!it) return { ok: false, motif: 'introuvable' };\n    const n = String" },
  { ops: 'photos:renommer', nom: 'code rendu par le serveur ignoré', fichier: P, de: 'if (rep && rep.code && rep.code !== it.code) { it.code = rep.code; ecrire(); }', a: '' },
  { ops: 'photos:renommer', nom: 'échec d’écriture tu', fichier: P, de: "if (!rep && ctx.avis) ctx.avis('⚠ ' + (it.code || 'Photo') + ' : enregistrement dans le nuage échoué.', 'error', 7000);", a: '' },
  // photos:fraisEtat
  { ops: 'photos:fraisEtat', nom: 'détourage compté payant', fichier: D, de: "if (!chaine.some((e) => e === 'fantome' || e === 'humain')) return { ok: true, dejaTraitees: [] };", a: '' },
  { ops: 'photos:fraisEtat', nom: 'empreinte ignorée (id seul)', fichier: D, de: "const emp = (it.empreinte || it.id) || '';", a: "const emp = it.id || '';" },
  { ops: 'photos:fraisEtat', nom: 'déjà traitée sans le nombre', fichier: D, de: "nb: e.nb || 0, dernier: e.dernier || ''", a: "nb: 0, dernier: e.dernier || ''" },
  // photos:supprimer
  { ops: 'photos:supprimer', nom: 'génération ignorée à la suppression', fichier: D, de: "if (en.length) return { ok: false, motif: 'generation_en_cours', produits: en.map((f) => f.nom), code: it.code };", a: '' },
  { ops: 'photos:supprimer', nom: 'attachée supprimée sans confirmation', fichier: D, de: "if (fiches.length && !confirme) return { ok: false, motif: 'photo_attachee', produits: fiches.map((f) => f.nom), code: it.code };", a: '' },
  { ops: 'photos:supprimer', nom: 'lien déduit jamais écrit avant', fichier: D, de: "if (fiches.length && !(it.fiches || []).length) { fiches.forEach((f) => PH.lier(ctx, it, D.produit(ctx.magasin, f.id))); await PH.persister(ctx, it); }\n    const code = it.code, lie", a: 'const code = it.code, lie' },
  { ops: 'photos:supprimer', nom: 'NIP non transmis', fichier: P, de: 'if (extra && extra.photosNip) x.photosNip = String(extra.photosNip);', a: '' },
  { ops: 'photos:supprimer', nom: 'motif du NIP perdu', fichier: D, de: "if (d.error && /^photos_nip_/.test(d.error)) return { ok: false, motif: d.error, restant: d.restant, minutes: d.minutes, code, produits: fiches.map((f) => f.nom) };", a: '' },
  { ops: 'photos:supprimer', nom: 'fichiers jamais effacés', fichier: P, de: 'PEx.effacerObjet(ctx, v, id).catch(() => {});', a: '0;' },
  { ops: 'photos:supprimer', nom: 'photo gardée au magasin après retrait', fichier: P, de: "  effacerObjets(ctx, it, id);\n  oter(ctx, id);", a: '  effacerObjets(ctx, it, id);' },
  // photos:supprimerLot
  { ops: 'photos:supprimerLot', nom: 'lot : plafond de 200 relevé', fichier: D, de: 'ids.length > 200) return non', a: 'ids.length > 999) return non' },
  { ops: 'photos:supprimerLot', nom: 'lot : doublons envoyés', fichier: D, de: "const liste = Array.from(new Set(ids.map((x) => String(x || '')).filter(Boolean)));", a: "const liste = ids.map((x) => String(x || '')).filter(Boolean);" },
  { ops: 'photos:supprimerLot', nom: 'lot : photo prévue ignorée', fichier: D, de: "if (it.produitPrevu) toutes.add(String(it.produitPrevu));", a: '' },
  { ops: 'photos:supprimerLot', nom: 'lot : absentes non retirées du magasin', fichier: D, de: "(r.retirees || []).concat(r.absentes || []).forEach((id) => {", a: "(r.retirees || []).forEach((id) => {" },
  { ops: 'photos:supprimerLot', nom: 'lot : refus d’ensemble sans motif', fichier: D, de: "tranche.forEach((id) => { refusees[id] = { motif: r.error || 'nuage', code: codes[id] }; });", a: "tranche.forEach((id) => { refusees[id] = { motif: 'nuage', code: codes[id] }; });" },
  { ops: 'photos:supprimerLot', nom: 'lot : refus du serveur sans les fiches', fichier: D, de: "produits: d.produits || (fichesDe[id] || []).map((f) => f.nom) });", a: "produits: d.produits || [] });" },
  // photos:vider
  { ops: 'photos:vider', nom: 'vider : attachées retirées aussi', fichier: D, de: "const ids = items.filter((x) => !PH.fichesDe(x, ix).length).map((x) => x.id);", a: 'const ids = items.map((x) => x.id);' },
  { ops: 'photos:vider', nom: 'vider : échecs non comptés', fichier: D, de: 'if (r.ok) retirees++; else echecs++;', a: 'if (r.ok) retirees++;' },
  // photos:attacher
  { ops: 'photos:attacher', nom: 'attacher sans droit produit', fichier: D, de: "if (!(await ctx.droit('products:edit')) && !(await ctx.droit('inventory:edit'))) return non('droit_produit');", a: '' },
  { ops: 'photos:attacher', nom: 'image non normalisée', fichier: D, de: '      try { data = await ctx.images.normaliser(data); } catch (e) { /* telle quelle */ }', a: '' },
  { ops: 'photos:attacher', nom: 'déposée dans la photothèque', fichier: D, de: "const url = await PE.deposerSiDonnee(ctx, data, 'products');", a: "const url = await PE.deposerSiDonnee(ctx, data, 'phototheque');" },
  { ops: 'photos:attacher', nom: 'toujours en image principale', fichier: D, de: "(v) => ((!v.image) ? { image: url } : { additionalImages: [].concat(v.additionalImages || [], [url]) })", a: '(v) => ({ image: url })' },
  { ops: 'photos:attacher', nom: 'conflit : pas de nouvel essai', fichier: P, de: 'for (let essai = 0; essai < 3; essai++) {', a: 'for (let essai = 0; essai < 1; essai++) {' },
  { ops: 'photos:attacher', nom: 'conflit : valeur du serveur ignorée', fichier: P, de: 'vue = Object.assign({}, vue, actuel);', a: '' },
  { ops: 'photos:attacher', nom: 'fiche absente : jamais recréée', fichier: P, de: 'if (r && r.absent) { PEx.produitMaj(ctx, p0.id, patch); return { ok: true, patch }; }', a: 'if (r && r.absent) { PEx.produitLocal(ctx, p0.id, patch); return { ok: true, patch }; }' },
  { ops: 'photos:attacher', nom: 'adresse posée non retenue', fichier: D, de: 'it.produitUrl = url; it.produitRev', a: 'it.produitRev' },
  { ops: 'photos:attacher', nom: 'poids non mesuré', fichier: D, de: 'it.sizeBytes = PH.octets(data) || it.sizeBytes;', a: '' },
  // photos:fond
  { ops: 'photos:fond', nom: 'fond sur une photo non détourée', fichier: D, de: "if (!it.transparent) return { ok: false, motif: 'non_isolee' };", a: '' },
  { ops: 'photos:fond', nom: 'image donnée non vérifiée', fichier: D, de: "if (fond.indexOf('data:image/') !== 0) return { ok: false, motif: 'image_absente' };", a: '' },
  { ops: 'photos:fond', nom: 'repli du fond donné', fichier: D, de: "{ url: fond, fallback: '#EEE' }", a: "{ url: fond, fallback: '#000' }" },
  { ops: 'photos:fond', nom: 'scène inconnue : fond quand même', fichier: D, de: "if (k !== '__transp' && CLES.BG_SCENES[k]) it.result", a: "if (k !== '__transp') it.result" },
  { ops: 'photos:fond', nom: 'résultat jamais déposé', fichier: D, de: "await PH.monter(ctx, it, 'result');\n    await PH.persister(ctx, it);\n    return { ok: true, photo:", a: "await PH.persister(ctx, it);\n    return { ok: true, photo:" },
  { ops: 'photos:fond', nom: 'dépôt raté tu', fichier: P, de: "if (ctx.avis) ctx.avis('Dépôt de ' + it.code + ' impossible : ' + ((e && e.message) || e), 'error', 7000);", a: '' },
  { ops: 'photos:fond', nom: 'filiation de la cabine oubliée', fichier: P, de: "if (apres && avantImg && avantImg !== apres) {", a: 'if (false) {' },
  // photos:enregistrer
  { ops: 'photos:enregistrer', nom: 'export sous le nom de la photo', fichier: D, de: "ctx.effets.enregistrerExport(it.code + '.png', data)", a: "ctx.effets.enregistrerExport((it.name || it.code) + '.png', data)" },
  { ops: 'photos:enregistrer', nom: 'refus du code d’export ignoré', fichier: D, de: "if (!r || !r.ok) return { ok: false, motif: 'export', detail: (r && r.error) || '' };", a: '' },
  // photos:toutes
  { ops: 'photos:toutes', nom: 'toutes : « en cours » mal lu', fichier: D, de: "enCours: /…$/.test(String(x.status || '')),", a: 'enCours: false,' },
  { ops: 'photos:toutes', nom: 'toutes : attachée = liée seulement', fichier: D, de: 'attachee: PH.fichesDe(x, ix).length > 0,', a: 'attachee: !!x.linkedId,' },
  { ops: 'photos:toutes', nom: 'toutes : traitée sans les étapes', fichier: D, de: 'traite: !!((x.faits || []).length || x.transparent', a: 'traite: !!(x.transparent' },
  // photos:espace
  { ops: 'photos:espace', nom: 'espace : droit photos:view ignoré', fichier: D, de: "if (!(await ctx.droit('photos:view'))) return { ok: false, motif: 'droit' };", a: '' },
  { ops: 'photos:espace', nom: 'espace : refus sans motif', fichier: D, de: "if (!j.ok) return { ok: false, motif: 'stockage', detail: String(j.error || '') };", a: "if (!j.ok) return { ok: false, motif: 'stockage', detail: '' };" },
  // photos:pivoter
  { ops: 'photos:pivoter', nom: 'pivot : variantes gardées', fichier: D, de: 'perdus.forEach((c) => { it[c] = null; });', a: '' },
  { ops: 'photos:pivoter', nom: 'pivot : toujours un quart de tour', fichier: D, de: 'it.src = await ctx.images.pivoter(source, parseInt(degres, 10) || 90);', a: 'it.src = await ctx.images.pivoter(source, 90);' },
  { ops: 'photos:ranger', nom: 'ménage malgré une image en mémoire', fichier: P, de: "if (['transparent', 'result'].some((c) => String(it[c] || '').indexOf('data:') === 0)) return 0;", a: '' },
  { ops: 'photos:annuler', nom: 'le précédent effacé au ménage', fichier: P, de: '.filter(estAdresse).concat(precedentAdresses(it));', a: '.filter(estAdresse);' },
  { ops: 'photos:pivoter', nom: 'pivot : rien d’effacé', fichier: D, de: '    PH.menage(ctx, it, avantPivot);\n', a: '' },
  // photos:ranger
  { ops: 'photos:ranger', nom: 'ranger : la portée cède au sans mannequin', fichier: P, de: "if (it.humain) { it.result = it.humain;", a: "if (it.humain && !it.fantome) { it.result = it.humain;" },
  { ops: 'photos:ranger', nom: 'ranger : la détourée gardée', fichier: P, de: "{ it.result = it.fantome; it.transparent = null; it.bgKey = ''; }", a: "{ it.result = it.fantome; it.bgKey = ''; }" },
  { ops: 'photos:ranger', nom: 'ranger : jamais rangée', fichier: D, de: 'if (PH.replier(ctx, it)) { repliees++; await PH.persister(ctx, it); }', a: 'if (PH.replier(ctx, it)) { repliees++; }' },
  // photos:annuler / annulerLot
  { ops: 'photos:annuler', nom: 'annuler : précédent en mémoire accepté', fichier: D, de: "if (!p || !p.etat || !PH.etatRangeable(p.etat)) return { ok: false, motif: 'aucun_precedent' };", a: "if (!p || !p.etat) return { ok: false, motif: 'aucun_precedent' };" },
  { ops: 'photos:annuler', nom: 'annuler : « Rétablir » promis sur une donnée', fichier: D, de: 'it.precedent = PH.etatRangeable(courant) ? {', a: 'it.precedent = true ? {' },
  { ops: 'photos:annuler', nom: 'annuler : détourée effacée en « » au lieu de null', fichier: D, de: "it[c] = p.etat[c] || (c === 'transparent' ? null : '');", a: "it[c] = p.etat[c] || '';" },
  { ops: 'photos:annuler', nom: 'annuler : révision non montée', fichier: D, de: 'it.rev = (it.rev || 0) + 1;', a: '' },
  { ops: 'photos:annuler', nom: 'annuler : poids du précédent ignoré', fichier: D, de: 'if (p.etat.sizeBytes) it.sizeBytes = p.etat.sizeBytes;', a: '' },
  { ops: 'photos:annulerLot', nom: 'annulerLot : sans précédent compté en échec', fichier: D, de: "if (r.motif === 'aucun_precedent') { sansPrecedent++; continue; }", a: '' },
  // photos:appliquer / appliquerLot
  { ops: 'photos:appliquer', nom: 'appliquer : devine parmi plusieurs images', fichier: D, de: "else return { ok: false, motif: 'lien_incertain', images: citees.length };\n  }", a: "else ancienne = p.image;\n  }" },
  { ops: 'photos:appliquer', nom: 'appliquer : galerie en objet ignorée', fichier: P, de: 'const copie = Array.isArray(ai) ? ai.slice() : Object.assign({}, ai);', a: 'const copie = Array.isArray(ai) ? ai.slice() : {};' },
  { ops: 'photos:appliquer', nom: 'appliquer : couleurs ignorées', fichier: P, de: '    if (touche) patch.colorVariants = copie;\n', a: '' },
  { ops: 'photos:appliquer', nom: 'appliquer : image non normalisée', fichier: D, de: '\n    try { data = await ctx.images.normaliser(data); } catch (e) { /* telle quelle */ }', a: '' },
  { ops: 'photos:appliquer', nom: 'appliquer : ancienne copie gardée', fichier: D, de: 'if (ancienne && ancienne !== neuve) PE.effacerObjet(ctx, ancienne).catch(() => {});', a: '' },
  { ops: 'photos:appliquer', nom: 'appliquer : adresse retirée à la main crue', fichier: D, de: "if (ancienne && citees.indexOf(ancienne) < 0) ancienne = '';", a: '' },
  { ops: 'photos:appliquer', nom: 'appliquer : sans le droit vitrine', fichier: D, de: "if (!(await ctx.droit('photos')) || !(await vitrine(ctx))) return non('droit');\n    return appliquerUn", a: "return appliquerUn" },
  { ops: 'photos:appliquerLot', nom: 'appliquerLot : incertaines comptées en échec', fichier: D, de: "if (r.motif === 'lien_incertain') { incertaines++; continue; }", a: '' },
  // photos:apercu
  { ops: 'photos:apercu', nom: 'aperçu : facturé comme un traitement', fichier: D, de: "await PH.photoroom(ctx, g, source, Object.assign({ apercu: true }, extra), null);", a: 'await PH.photoroom(ctx, g, source, extra, null);' },
  { ops: 'photos:apercu', nom: 'aperçu : sans la photo d’intérieur', fichier: D, de: "Object.assign({ interieur: it.interieur ? await PH.donneeLocale(ctx, it.interieur) : '' }, meta)", a: 'Object.assign({}, meta)' },
  { ops: 'photos:apercu', nom: 'aperçu : options perdues', fichier: D, de: 'Object.assign({ options: options || {} }, meta);', a: 'Object.assign({}, meta);' },
  { ops: 'photos:apercu', nom: 'aperçu : The New Black jamais suivi', fichier: P, de: '  j = await suivreTnb(ctx, j, prog);\n', a: '' },
  { ops: 'photos:apercu', nom: 'aperçu : échec TNB pris pour une réussite', fichier: P, de: "if (e.etat === 'failed' || (e.ok === false && e.motif)) return", a: 'if (false) return' },
  { ops: 'photos:apercu', nom: 'aperçu : non configuré dit comme une erreur', fichier: P, de: "    if (j.motif === 'non_configure') return null;\n", a: '' },
  { ops: 'photos:apercu', nom: 'aperçu : empreinte non transmise', fichier: P, de: "photo: (it && (it.empreinte || it.id)) || ''", a: "photo: (it && it.id) || ''" },
];
