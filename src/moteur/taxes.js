'use strict';
/* ══ TAX.JS — GÉNÉRÉ depuis assets/js/tax.js par tools/moteur-porter.js : NE PAS MODIFIER ICI ══
   Le corps est celui du site, mot pour mot ; ses dépendances (DB, localStorage) viennent du moteur. */
module.exports = function creer(env) {
  const { DB, localStorage } = env;
  // remitTo : organisme de remise — 'CRA' (fédéral : TPS/TVH), 'RQ' (Revenu
  // Québec : TVQ), ou le code de province pour une taxe de vente provinciale
  // (PST/RST) remise séparément à cette province.
  const DEFAULT_RULES = {
    canada: {
      QC: [{ code: 'GST', name: 'TPS', rate: 0.05,    remitTo: 'CRA' }, { code: 'QST', name: 'TVQ', rate: 0.09975, remitTo: 'RQ' }],
      ON: [{ code: 'HST', name: 'TVH', rate: 0.13,    remitTo: 'CRA' }],
      BC: [{ code: 'GST', name: 'TPS', rate: 0.05,    remitTo: 'CRA' }, { code: 'PST', name: 'PST', rate: 0.07,    remitTo: 'BC' }],
      AB: [{ code: 'GST', name: 'TPS', rate: 0.05,    remitTo: 'CRA' }],
      MB: [{ code: 'GST', name: 'TPS', rate: 0.05,    remitTo: 'CRA' }, { code: 'PST', name: 'RST', rate: 0.07,    remitTo: 'MB' }],
      SK: [{ code: 'GST', name: 'TPS', rate: 0.05,    remitTo: 'CRA' }, { code: 'PST', name: 'PST', rate: 0.06,    remitTo: 'SK' }],
      NS: [{ code: 'HST', name: 'TVH', rate: 0.14,    remitTo: 'CRA' }],
      NB: [{ code: 'HST', name: 'TVH', rate: 0.15,    remitTo: 'CRA' }],
      NL: [{ code: 'HST', name: 'TVH', rate: 0.15,    remitTo: 'CRA' }],
      PE: [{ code: 'HST', name: 'TVH', rate: 0.15,    remitTo: 'CRA' }],
      NT: [{ code: 'GST', name: 'TPS', rate: 0.05,    remitTo: 'CRA' }],
      NU: [{ code: 'GST', name: 'TPS', rate: 0.05,    remitTo: 'CRA' }],
      YT: [{ code: 'GST', name: 'TPS', rate: 0.05,    remitTo: 'CRA' }],
    },
    lastReviewed: '2026-07-14',
    updatedBy: '',
  };

  const PROV_ORDER = ['QC', 'ON', 'BC', 'AB', 'MB', 'SK', 'NS', 'NB', 'NL', 'PE', 'NT', 'NU', 'YT'];
  const PROV_NAMES = {
    QC: 'Québec', ON: 'Ontario', BC: 'Colombie-Britannique', AB: 'Alberta', MB: 'Manitoba',
    SK: 'Saskatchewan', NS: 'Nouvelle-Écosse', NB: 'Nouveau-Brunswick', NL: 'Terre-Neuve-et-Labrador',
    PE: 'Île-du-Prince-Édouard', NT: 'Territoires du Nord-Ouest', NU: 'Nunavut', YT: 'Yukon',
  };

  const _clone = (o) => JSON.parse(JSON.stringify(o));
  const _round = (n) => parseFloat((Math.round(((parseFloat(n) || 0) + Number.EPSILON) * 100) / 100).toFixed(2));
  const _normProv = (p) => (p || '').toString().trim().toUpperCase();
  const _isCanada = (country) => { const c = (country || '').toString().trim().toLowerCase(); return !c || c === 'canada' || c === 'ca' || c === 'can'; };

  // Lecture des règles (config Turso `tax_rules`, cache localStorage). Repli sur
  // les valeurs par défaut si absent/corrompu, et complète les provinces
  // manquantes avec les défauts (robustesse si une config partielle est écrite).
  const getRules = () => {
    let cfg = null;
    try { const r = localStorage.getItem('elg_tax_rules'); if (r) cfg = JSON.parse(r); } catch {}
    if (!cfg || typeof cfg !== 'object' || !cfg.canada) return _clone(DEFAULT_RULES);
    const merged = _clone(DEFAULT_RULES);
    merged.canada = { ...merged.canada, ...(cfg.canada || {}) };
    // ⚠ Une ancienne table « international » (taux étrangers saisis à la main)
    // n'est plus reprise : on ne perçoit rien hors du Canada (2026-10-02).
    if (cfg.lastReviewed) merged.lastReviewed = cfg.lastReviewed;
    if (cfg.updatedBy != null) merged.updatedBy = cfg.updatedBy;
    return merged;
  };

  // Persiste les règles en COMPARE-ET-ÉCRIS (migré le 2026-07-29).
  //
  // POURQUOI PAS UNE FUSION, comme pour les autres clés écrites en bloc : le
  // formulaire des taxes porte les TREIZE provinces à la fois. Fusionner deux
  // enregistrements concurrents champ par champ produirait une grille de taxes que
  // PERSONNE n'a approuvée — inacceptable pour une donnée qu'on remet à l'ARC et à
  // Revenu Québec. La règle est donc celle du reste de la plateforme : la PREMIÈRE
  // écriture gagne, la seconde est REFUSÉE avec un avis.
  //
  // `prev` est la version STOCKÉE sur laquelle ce poste a travaillé (le miroir
  // local, alimenté par le fetch_all). Si la base a changé entre-temps, le serveur
  // refuse et renvoie la version courante.
  //
  // Renvoie une promesse : { ok:true } | { stale:true, current, by, at } |
  // { ok:false, error }. L'appelant DOIT la traiter — annoncer « enregistré »
  // sans regarder le verdict était exactement le défaut à corriger.
  /* (2026-10-19, lot S2) L'EMPREINTE DE LA GRILLE AFFICHÉE. Le compare-et-écris comparait la base au MIROIR
     local — or le miroir se rafraîchit en arrière-plan (fetch_all) pendant que l'écran reste ouvert : la
     grille changée par un autre poste devenait le « prev », et l'écran l'écrasait avec des taux qu'il
     n'avait jamais montrés. L'écran garde l'empreinte de ce qu'il a AFFICHÉ et la rend à l'écriture ; si le
     miroir ne porte plus cette grille, refus (stale) sans rien envoyer. Clés triées : l'ordre n'est pas un
     changement. FNV-1a 32 bits, en hexadécimal. */
  const _canon = (v) => Array.isArray(v) ? '[' + v.map(_canon).join(',') + ']'
    : (v && typeof v === 'object') ? '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + _canon(v[k])).join(',') + '}'
    : JSON.stringify(v === undefined ? null : v);
  const empreinte = (rules) => {
    const t = _canon(rules || null);
    let h = 0x811c9dc5;
    for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return ('0000000' + h.toString(16)).slice(-8);
  };
  const saveRules = async (cfg, empreinteAttendue) => {
    let prev = null;
    try { prev = JSON.parse(localStorage.getItem('elg_tax_rules')); } catch {}
    if (empreinteAttendue && empreinte(prev) !== String(empreinteAttendue)) {
      return { ok: false, stale: true, current: prev, by: (prev && prev.updatedBy) || '', at: (prev && prev.lastReviewed) || '' };
    }
    const T = (typeof TursoDB !== 'undefined') ? TursoDB : null;
    if (!T || !T.configCas) {
      // Repli (aucune couche nuage) : au moins ne pas perdre la saisie locale.
      try { localStorage.setItem('elg_tax_rules', JSON.stringify(cfg)); } catch {}
      return { ok: false, error: 'nuage indisponible' };
    }
    const r = await T.configCas('tax_rules', prev, cfg);
    // On ne met le miroir local à jour QUE si le nuage a accepté : sinon ce poste
    // afficherait des taux qui ne sont pas ceux qui font foi, et calculerait des
    // paniers avec eux.
    if (r.ok) T.setLocalOnly('elg_tax_rules', cfg);
    else if (r.stale && r.current) T.setLocalOnly('elg_tax_rules', r.current);
    return r;
  };

  // Composants de taxe applicables à une destination (sans montant) — utile pour
  // afficher les taux à la caisse avant de connaître le montant.
  const componentsFor = (dest) => {
    const rules = getRules();
    if (_isCanada(dest && dest.country)) {
      const prov = _normProv(dest && dest.province);
      return rules.canada[prov] || rules.canada.QC; // repli QC (entreprise québécoise) si province inconnue
    }
    /* ⚠ HORS DU CANADA : AUCUNE TAXE (2026-10-02, sa décision). Une vente livrée
       à l'étranger est détaxée ; les droits et taxes du pays d'arrivée sont payés
       par la cliente à la livraison. */
    return [];
  };

  // Lignes de taxe calculées : dest = { province, country }, base = montant HT
  // taxable (articles après remises + livraison taxable). Retourne
  // [{code,name,rate,remitTo,amount}].
  const linesFor = (dest, taxableAmount) => {
    const base = Math.max(0, parseFloat(taxableAmount) || 0);
    if (base <= 0) return [];
    return componentsFor(dest).map((c) => ({
      code: c.code, name: c.name, rate: c.rate, remitTo: c.remitTo || '',
      amount: _round(base * (c.rate || 0)),
    }));
  };

  /* ══ HORS DU CANADA : AUCUNE TAXE (2026-10-02) ════════════════════════════
     Sa décision : une vente livrée hors du Canada ne porte aucune taxe ; les
     droits et taxes du pays d'arrivée sont payés à la livraison, et la caisse le
     dit. On ne garde que la gestion des taxes canadiennes. `intlActif` dit
     seulement si la livraison internationale est allumée. */
  const intlActif = () => {
    try { return !!(typeof DB !== 'undefined' && DB.getShippingConfig().international); }
    catch { return false; }
  };

  // Shim de compatibilité pour l'ancien modèle « TPS + TVQ ».
  const summarize = (lines) => {
    const L = Array.isArray(lines) ? lines : [];
    const tps = _round(L.filter((l) => l.code === 'GST').reduce((s, l) => s + (l.amount || 0), 0));
    const tvq = _round(L.filter((l) => l.code === 'QST').reduce((s, l) => s + (l.amount || 0), 0));
    const totalTax = _round(L.reduce((s, l) => s + (l.amount || 0), 0));
    return { tps, tvq, totalTax };
  };

  // Rétrocompatibilité : une commande d'avant ce système n'a que tps/tvq (taux
  // QC). On synthétise ses lignes pour que factures/impôt/remboursements
  // fonctionnent sur l'historique.
  const linesForOrder = (order) => {
    if (order && Array.isArray(order.taxLines) && order.taxLines.length) return order.taxLines;
    const lines = [];
    if (order && (order.tps || 0) > 0) lines.push({ code: 'GST', name: 'TPS', rate: 0.05, remitTo: 'CRA', amount: _round(order.tps) });
    if (order && (order.tvq || 0) > 0) lines.push({ code: 'QST', name: 'TVQ', rate: 0.09975, remitTo: 'RQ', amount: _round(order.tvq) });
    return lines;
  };

  // ── Agrégation par organisme de remise (rapports d'impôt / comptabilité) ──
  // Un remboursement (r.taxLines) est aussi accepté par linesForOrder.
  const _bucket = (oOrR, codes) => _round(linesForOrder(oOrR).filter(l => codes.indexOf(l.code) !== -1).reduce((s, l) => s + (l.amount || 0), 0));
  const gstHst = (o) => _bucket(o, ['GST', 'HST']);  // fédéral → ARC (déclaré sur GST34 ; la TVH y est incluse)
  const qst    = (o) => _bucket(o, ['QST']);          // Québec → Revenu Québec (FPZ-500-V)
  const pst    = (o) => _bucket(o, ['PST']);          // provincial (BC/SK/MB) → chaque province
  const totalTaxOf = (o) => _round(linesForOrder(o).reduce((s, l) => s + (l.amount || 0), 0));
  const provinceOf = (o) => (((o && o.taxDestination && o.taxDestination.province) || '') + '').trim().toUpperCase();

  // PST perçue par province sur une liste de commandes (nette d'une liste de
  // remboursements optionnelle) → { BC: montant, SK: montant, ... }.
  const pstByProvince = (orders, refunds) => {
    const out = {};
    (orders || []).forEach(o => { const p = provinceOf(o) || '?'; const v = pst(o); if (v) out[p] = _round((out[p] || 0) + v); });
    (refunds || []).forEach(r => { const p = provinceOf(r) || '?'; const v = pst(r); if (v) out[p] = _round((out[p] || 0) - v); });
    return out;
  };

  return { DEFAULT_RULES, PROV_ORDER, PROV_NAMES, getRules, saveRules, empreinte, componentsFor, linesFor, summarize, linesForOrder,
           gstHst, qst, pst, totalTaxOf, provinceOf, pstByProvince, _round,
           intlActif };
};
