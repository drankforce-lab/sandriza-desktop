'use strict';
/* ══ IMAGES.JS — GÉNÉRÉ depuis assets/js/images.js par tools/moteur-porter.js : NE PAS MODIFIER ICI ══
   Le corps est celui du site, mot pour mot ; ses dépendances (DB, Staff, TursoDB) viennent du moteur. */
module.exports = function creer(env) {
  const { DB, Staff, TursoDB } = env;
  'use strict';

  const _peut = (p) => (typeof Staff === 'undefined') || !Staff.can || Staff.can(p);

  /* ⚠ `Staff.addLog`, PAS une fonction d'Admin. L'étape 0c du vérificateur a
     rattrapé un `Admin._journalAjouter` qui n'existe pas : l'appel n'aurait
     rien levé (il est gardé par un `typeof`) et la migration se serait
     déroulée SANS LAISSER DE TRACE au journal du personnel. */
  const _journal = (txt) => {
    try { if (typeof Staff !== 'undefined' && Staff.addLog) Staff.addLog('action', txt); } catch (e) {}
  };

  /* ── Est-ce une image collée en base64 ? ────────────────────────────────────
     Volontairement STRICT sur `data:image/` : `data:text/...` dans un champ
     image serait une anomalie, et la migrer la rendrait invisible. */
  const estBase64 = (v) => typeof v === 'string' && v.slice(0, 11) === 'data:image/';

  /* Poids réel d'un data URL. Le base64 pèse 4 caractères pour 3 octets ; on
     retranche l'en-tête et le remplissage final pour ne pas surestimer. */
  const octetsDe = (v) => {
    if (typeof v !== 'string') return 0;
    const i = v.indexOf(',');
    if (i < 0) return 0;
    const corps = v.length - i - 1;
    let bourre = 0;
    if (v.charAt(v.length - 1) === '=') bourre++;
    if (v.charAt(v.length - 2) === '=') bourre++;
    return Math.max(0, Math.floor(corps * 3 / 4) - bourre);
  };

  /* ── Les champs image d'un produit ─────────────────────────────────────────
     ⚠ CETTE LISTE DOIT SUIVRE CELLE D'admin.js (l'enregistrement du produit).
     Un champ oublié ici ne provoque AUCUNE erreur : il reste simplement en
     base64 pour toujours, et la fenêtre affichera « rien à migrer » en mentant.
     Le chemin est un tableau de clés, pour réécrire exactement au même endroit
     sans avoir à deviner la forme. */
  const champsDe = (p) => {
    const out = [];
    if (!p || typeof p !== 'object') return out;
    if (p.image) out.push({ chemin: ['image'], valeur: p.image });
    const ai = p.additionalImages;
    if (ai && typeof ai === 'object') Object.keys(ai).forEach((k) => { if (ai[k]) out.push({ chemin: ['additionalImages', k], valeur: ai[k] }); });
    const cv = p.colorVariants;
    if (cv && typeof cv === 'object') Object.keys(cv).forEach((c) => {
      const s = cv[c];
      if (s && typeof s === 'object') Object.keys(s).forEach((k) => { if (s[k]) out.push({ chemin: ['colorVariants', c, k], valeur: s[k] }); });
    });
    return out;
  };

  /* Écrit une valeur au bout d'un chemin, dans une COPIE de la fiche : le
     produit d'origine n'est jamais modifié en place, pour qu'un échec
     d'enregistrement laisse la mémoire dans l'état d'avant. */
  const _poser = (patch, chemin, valeur) => {
    let n = patch;
    for (let i = 0; i < chemin.length - 1; i++) {
      const k = chemin[i];
      n[k] = (n[k] && typeof n[k] === 'object') ? (Array.isArray(n[k]) ? n[k].slice() : Object.assign({}, n[k])) : {};
      n = n[k];
    }
    n[chemin[chemin.length - 1]] = valeur;
    return patch;
  };

  /* Un champ à migrer produit un patch minimal : seulement la branche touchée,
     jamais la fiche entière (deux personnes qui migrent en même temps ne
     s'écrasent alors pas mutuellement leurs autres champs). */
  const _patchDe = (p, changements) => {
    const patch = {};
    changements.forEach((c) => {
      const racine = c.chemin[0];
      if (!(racine in patch) && c.chemin.length > 1) {
        const src = p[racine];
        patch[racine] = (src && typeof src === 'object') ? JSON.parse(JSON.stringify(src)) : {};
      }
      _poser(patch, c.chemin, c.url);
    });
    return patch;
  };

  const _url = (v) => typeof v === 'string' && /^https?:\/\//i.test(v);

  // ── L'ÉTAT : combien reste-t-il, et où ? ───────────────────────────────────
  const _imagesEtatCoeur = (deps) => {
    if (!_peut('products:edit')) return { ok: false, motif: 'droit' };
    const d = deps || {};
    const produits = (d.produits || (() => DB.getProducts() || []))();
    let champs = 0, base64 = 0, octets = 0;
    const fiches = [];
    produits.forEach((p) => {
      const cs = champsDe(p);
      champs += cs.length;
      const b = cs.filter((c) => estBase64(c.valeur));
      if (!b.length) return;
      const o = b.reduce((a, c) => a + octetsDe(c.valeur), 0);
      base64 += b.length; octets += o;
      fiches.push({ id: p.id, nom: String(p.name || p.id || ''), sku: String(p.sku || ''), champs: b.length, octets: o });
    });
    fiches.sort((a, b) => b.octets - a.octets);
    return { ok: true, produits: produits.length, champs, base64, octets, fiches };
  };

  /* ── LA MIGRATION ──────────────────────────────────────────────────────────
     Les dépendances sont injectables pour que le banc éprouve LA VRAIE RÈGLE
     plutôt qu'une copie : c'est ce même montage qui a permis de prouver que le
     base64 survit à un téléversement muet.
     `opts.lot`   — nombre de PRODUITS traités au plus (défaut 5).
     `opts.relire`— relire l'objet avant d'effacer l'original (défaut OUI ; ne
                    le mettre à `false` que si la relecture est indisponible,
                    et en le sachant). */
  const _imagesMigrerCoeur = async (opts, deps) => {
    if (!_peut('products:edit')) return { ok: false, motif: 'droit' };
    const o = (opts && typeof opts === 'object') ? opts : {};
    const d = deps || {};
    const lot = Math.max(1, Math.min(50, parseInt(o.lot, 10) || 5));
    const relire = o.relire !== false;

    const lireProduits = d.produits || (() => DB.getProducts() || []);
    const televerser = d.televerser || ((v) => TursoDB.uploadObjectIfDataUrl(v, 'products'));
    const verifier = d.verifier || ((u) => TursoDB.fetchObjectDataUrl(u));
    const sauver = d.sauver || ((id, patch) => DB.updateProduct(id, patch));
    const noter = d.journal || _journal;

    const produits = lireProduits();
    const aFaireTous = produits.filter((p) => champsDe(p).some((c) => estBase64(c.valeur)));
    /* `opts.sauter` (2026-10-25, audit) — les fiches DÉJÀ en échec dans cette passe. Sans lui, le lot
       reprenait toujours les mêmes premières fiches : trois fiches qui échouent toujours bloquaient la
       migration de TOUTES les suivantes (et, motif « illisible », re-déposaient l'image à chaque tour).
       `restants` compte toujours TOUTES les fiches à faire, sautées comprises : on ne cache rien. */
    const sauter = new Set((Array.isArray(o.sauter) ? o.sauter : []).slice(0, 5000).map(String));
    const aFaire = sauter.size ? aFaireTous.filter((p) => !sauter.has(String(p.id))) : aFaireTous;
    const paquet = aFaire.slice(0, lot);

    let migres = 0;
    const echecs = [];
    const faites = [];

    for (const p of paquet) {
      const changements = [];
      for (const c of champsDe(p).filter((x) => estBase64(x.valeur))) {
        let url = null;
        try { url = await televerser(c.valeur); } catch (e) { url = null; }
        // ⚠ Le téléversement doit avoir rendu une AUTRE valeur, et une URL.
        // Rendre l'entrée telle quelle (ce que fait `uploadObjectIfDataUrl`
        // quand il ne reconnaît pas un data URL) n'est PAS une réussite.
        if (!_url(url) || url === c.valeur) { echecs.push({ id: p.id, nom: String(p.name || ''), chemin: c.chemin.join('.'), motif: 'televersement' }); continue; }
        if (relire) {
          let relu = null;
          try { relu = await verifier(url); } catch (e) { relu = null; }
          if (!relu) { echecs.push({ id: p.id, nom: String(p.name || ''), chemin: c.chemin.join('.'), motif: 'illisible' }); continue; }
        }
        changements.push({ chemin: c.chemin, url });
      }
      if (!changements.length) continue;
      let sauve = null;
      try { sauve = await sauver(p.id, _patchDe(p, changements)); } catch (e) { sauve = null; }
      if (!sauve) { echecs.push({ id: p.id, nom: String(p.name || ''), chemin: '(fiche)', motif: 'enregistrement' }); continue; }
      migres += changements.length;
      faites.push({ id: p.id, nom: String(p.name || ''), champs: changements.length });
    }

    if (migres) noter(migres + ' image(s) de produit déplacée(s) du base64 vers R2 (' + faites.length + ' fiche(s)).');
    /* ⚠ `restants` NE SE DÉDUIT PAS DE `faites` : une fiche dont UNE image sur
       trois a échoué figure dans `faites` (quelque chose a bougé) et reste
       pourtant à faire. On ne décompte donc que les fiches SANS AUCUN échec —
       sans quoi le compteur tomberait à zéro en laissant du base64 derrière
       lui, et la fenêtre annoncerait une migration terminée qui ne l'est pas. */
    const complets = paquet.filter((p) => !echecs.some((e) => e.id === p.id)).length;
    return { ok: true, examines: paquet.length, migres, fiches: faites, echecs, restants: Math.max(0, aFaireTous.length - complets) };
  };

  return {
    estBase64, octetsDe, champsDe,
    _imagesEtatCoeur, _imagesMigrerCoeur,
  };
};
