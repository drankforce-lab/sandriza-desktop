'use strict';
/* ══ GRANDLIVRE.JS — GÉNÉRÉ depuis assets/js/grandlivre.js par tools/moteur-porter.js : NE PAS MODIFIER ICI ══
   Le corps est celui du site, mot pour mot ; ses dépendances (Compta, Expenses, DB, Payments, TursoDB, localStorage, Date, Math) viennent du moteur. */
module.exports = function creer(env) {
  const { Compta, Expenses, DB, Payments, TursoDB, localStorage, Date, Math } = env;
  /* ⚠ TAXE NON RÉCUPÉRABLE (révision des catégories, 2026-10-02) : sur une
     catégorie SANS TPS/TVQ récupérable (assurance — au Québec la taxe de 9 % sur
     les primes —, intérêts, salaires, créances), la taxe saisie fait partie du
     COÛT : elle va à la charge, jamais en créance (1300). La liste est LUE dans
     expenses.js (`taxes: false`), jamais recopiée. */
  const _taxeNonRecup = (e) => {
    try { const c = (typeof Expenses !== 'undefined' && Expenses.CAT_MAP) ? Expenses.CAT_MAP[e.category] : null; return !!(c && c.taxes === false); }
    catch (x) { return false; }
  };
  'use strict';

  const LS_ECRITURES = 'elg_ecritures';

  // ── Petits utilitaires (mêmes que compta.js, et volontairement) ───────────
  /* ⚠ RECOPIÉS PLUTÔT QU'IMPORTÉS, ET C'EST LE SEUL ENDROIT OÙ ON S'AUTORISE
     UNE REDITE. Ce sont quatre lignes d'arithmétique sans règle de gestion :
     `_r2` arrondit au cent, `_n` refuse un NaN. Les faire voyager par `Compta`
     rendrait ce module inutilisable dès que `compta.js` manque — or il doit
     pouvoir rendre AU MOINS les écritures manuelles dans ce cas. La règle
     « une seule définition » vise les RÈGLES (le rabais, la vente nette), pas
     l'arrondi. */
  const _n   = (v) => { const x = parseFloat(v); return isFinite(x) ? x : 0; };
  const _r2  = (v) => Math.round((_n(v) + Number.EPSILON) * 100) / 100;
  const _an  = (iso) => String(iso || '').slice(0, 4);
  const _jour = (iso) => String(iso || '').slice(0, 10);

  /* ══ LE PLAN COMPTABLE ═══════════════════════════════════════════════════
     ⚠⚠ LES COMPTES DE CHARGE NE SONT PAS ÉCRITS ICI — ILS SONT DÉDUITS DES
     CATÉGORIES DE DÉPENSES (`Expenses.CATS`). C'est le même choix que
     `Compta.postesDisponibles()`, et pour la même raison, écrite noir sur blanc
     là-bas : deux listes de catégories dans le dépôt divergeraient au premier
     poste ajouté, et c'est la moins lue qui deviendrait fausse. Ici ce serait
     pire qu'un budget faux — ce serait un livre de comptes faux.

     ⚠ LE CODE D'UN COMPTE DE CHARGE EST SA CLÉ DE CATÉGORIE, PAS SON NUMÉRO DE
     LIGNE FISCALE. Deux catégories partagent la ligne 9270 (« Site web,
     logiciels » et « Autres dépenses ») : les numéroter par la ligne les aurait
     FUSIONNÉES, et il aurait perdu dans son livre une distinction qu'il fait
     déjà dans ses dépenses et dans son budget. Le numéro fiscal voyage à côté
     (`ligne`), ce qui est la forme normale d'un plan comptable — plusieurs
     comptes peuvent se reporter à une même ligne de déclaration.

     ⚠ `stock` N'EST PAS UNE CHARGE, ET CE N'EST PAS UN OUBLI. La catégorie
     « Achats de marchandise » entre au BILAN (compte 1200 Stock), pas au
     résultat : la marchandise devient une charge quand elle est VENDUE, par le
     coût des marchandises vendues. C'est exactement ce que fait déjà
     `Compta.resultatCoeur` en l'écartant des charges — additionner les deux
     facturerait la même robe à l'achat et à la vente. */
  const COMPTES_FIXES = [
    // ── ACTIF ──────────────────────────────────────────────────────────────
    { code: '1000', nom: 'Encaisse',                          type: 'actif',   sens: 'debit' },
    { code: '1200', nom: 'Stock de marchandises',             type: 'actif',   sens: 'debit' },
    { code: '1300', nom: 'TPS et TVQ à recevoir (CTI/RTI)',   type: 'actif',   sens: 'debit' },
    // ── PASSIF ─────────────────────────────────────────────────────────────
    { code: '2300', nom: 'TPS à remettre',                    type: 'passif',  sens: 'credit' },
    { code: '2310', nom: 'TVQ à remettre',                    type: 'passif',  sens: 'credit' },
    // ── CAPITAUX PROPRES ───────────────────────────────────────────────────
    /* ⚠ APPORTS ET RETRAITS SONT DEUX COMPTES, PAS UN SEUL SOLDE. Une
       entreprise individuelle n'a pas de salaire : le propriétaire RETIRE. Les
       confondre en un « capital » net empêche de répondre à la seule question
       qu'on pose à ce compte — « combien ai-je sorti de la boutique cette
       année ? » — qui est aussi celle du comptable. */
    { code: '3000', nom: 'Capital du propriétaire',           type: 'capitaux', sens: 'credit' },
    { code: '3100', nom: 'Apports du propriétaire',           type: 'capitaux', sens: 'credit' },
    { code: '3200', nom: 'Retraits du propriétaire',          type: 'capitaux', sens: 'debit'  },
    // ── PRODUITS ───────────────────────────────────────────────────────────
    { code: '4000', nom: 'Ventes de marchandises',            type: 'produit', sens: 'credit' },
    /* ⚠ RABAIS ET RETOURS SONT DES CONTRE-PRODUITS, PAS DES CHARGES. Ils
       DIMINUENT le chiffre d'affaires ; les poser en charges gonflerait à la
       fois le revenu et les dépenses du même montant. Le résultat serait juste,
       et les deux chiffres qu'il regarde tous les jours seraient faux. */
    { code: '4010', nom: 'Rabais accordés',                   type: 'produit', sens: 'debit'  },
    { code: '4020', nom: 'Retours et remboursements',         type: 'produit', sens: 'debit'  },
    { code: '4100', nom: 'Revenus de livraison',              type: 'produit', sens: 'credit' },
    // ── CHARGES qui ne viennent pas des dépenses saisies ───────────────────
    { code: '5000', nom: 'Coût des marchandises vendues',     type: 'charge',  sens: 'debit'  },
    { code: '5900', nom: 'Frais d’encaissement',              type: 'charge',  sens: 'debit'  },
  ];

  /** Le plan complet : les comptes fixes + un compte de charge par catégorie. */
  const plan = () => {
    const out = COMPTES_FIXES.map(c => ({ ...c }));
    const cats = (typeof Expenses !== 'undefined' && Expenses.CATS) ? Expenses.CATS : [];
    cats.forEach(c => {
      if (c.key === 'stock') return;         // voir la note du plan : il va au 1200
      out.push({ code: 'CH-' + c.key, nom: c.label, type: 'charge', sens: 'debit', ligne: c.line });
    });
    return out;
  };

  const _index = (p) => Object.fromEntries((p || plan()).map(c => [c.code, c]));

  /** Le compte de charge d'une catégorie de dépense. */
  const compteDeCategorie = (cat) => (cat === 'stock') ? '1200' : ('CH-' + (cat || 'autre'));

  /* ══ UNE ÉCRITURE, ET LA SEULE RÈGLE QU'ELLE DOIT RESPECTER ══════════════
     Débits = crédits, au cent. C'est toute la partie double.

     ⚠⚠ ON NE REND JAMAIS UNE ÉCRITURE DÉSÉQUILIBRÉE « EN LA SIGNALANT ». Une
     balance qui ne balance pas n'est pas un livre avec un avertissement : c'est
     un livre faux, et tout ce qu'on en tire l'est aussi. La fabrique REFUSE, et
     l'appelant compte les refus — c'est un chiffre qui doit rester à zéro et
     qui se voit tout de suite s'il monte.
     ⚠ On enlève les lignes à zéro AVANT de juger : une commande sans livraison
     n'a pas à porter une ligne « Revenus de livraison 0,00 $ » dans le journal
     de quelqu'un qui le lit. */
  const ecriture = (date, libelle, lignes, source, ref) => {
    const L = (lignes || [])
      .map(l => ({ compte: l.compte, debit: _r2(l.debit), credit: _r2(l.credit),
                   note: l.note || '' }))
      .filter(l => l.compte && (l.debit !== 0 || l.credit !== 0));
    const totalD = _r2(L.reduce((s, l) => s + l.debit, 0));
    const totalC = _r2(L.reduce((s, l) => s + l.credit, 0));
    if (!L.length) return null;
    if (totalD !== totalC) return { desequilibree: true, date, libelle, lignes: L, totalD, totalC, source, ref };
    return { date, libelle, lignes: L, total: totalD, source, ref };
  };

  /* ══ LES ÉCRITURES DÉRIVÉES — LE CŒUR PUR ════════════════════════════════
     Il reçoit la MÊME assiette que `Compta.resultatCoeur`, et rien d'autre. Un
     banc peut donc lui servir les mêmes commandes fabriquées et vérifier que
     les deux moteurs tombent sur le même résultat — ce qui est précisément le
     contrôle qu'on veut.

     `donnees` = { annee, commandes, remboursements, depenses, coutParProduit,
                   fraisPaiement, fraisConnus } */
  const ecrituresDeriveesCoeur = (donnees) => {
    const d = donnees || {};
    const couts = d.coutParProduit || {};
    const ecritures = [];
    const refus = [];
    let unitesSansCout = 0;
    const sansCoutNoms = new Set();
    const ecartsTotal = [];

    /* ⚠ LE FILTRE DES VENTES EST CELUI DE `Compta`, DEMANDÉ À `Compta`. Une
       commande annulée n'est pas une vente — et si un jour cette règle change,
       elle doit changer à UN endroit. Sans `Compta`, on se rabat sur la même
       condition écrite ici, et on le dit dans les avertissements : mieux vaut
       un livre qui prévient qu'un livre qui se tait. */
    const _estVente = (typeof Compta !== 'undefined' && Compta.estVente)
      ? Compta.estVente : (o => !!o && o.status !== 'cancelled');
    const _rabaisDe = (typeof Compta !== 'undefined' && Compta.rabaisDe)
      ? Compta.rabaisDe : (o => _n(o && o.discount));

    const commandes = (d.commandes || []).filter(Boolean).filter(_estVente);
    const rembours  = (d.remboursements || []).filter(Boolean);
    const depenses  = (d.depenses || []).filter(Boolean);

    const _pousser = (e) => {
      if (!e) return;
      if (e.desequilibree) { refus.push(e); return; }
      ecritures.push(e);
    };

    /* ── 1. LES VENTES ────────────────────────────────────────────────────
       ⚠⚠ L'ENCAISSE EST CALCULÉE, PAS LUE — ET C'EST VOLONTAIRE.
       On aurait pu débiter l'encaisse de `o.total`, le montant réellement
       facturé. Mais `total` est arrondi séparément par la caisse : sur
       certaines commandes il diffère d'un ou deux cents de la somme de ses
       propres composantes, et une écriture bâtie dessus serait déséquilibrée.
       Un livre qui refuse une commande sur un cent d'arrondi est inutilisable ;
       un livre qui accepte un déséquilibre est faux.
       ➡ On équilibre PAR CONSTRUCTION, et on relève l'écart avec le total
         enregistré dans `ecartsTotal` — l'écran peut le montrer, mais aucune
         balance n'en dépend. */
    commandes.forEach(o => {
      const marchandise = _n(o.subtotal);
      const rabais      = _rabaisDe(o);
      const livraison   = _n(o.shippingCost);
      const tps         = _n(o.tps);
      const tvq         = _n(o.tvq);
      const encaisse    = _r2(marchandise - rabais + livraison + tps + tvq);
      const numero      = o.orderNumber || o.id || '?';

      _pousser(ecriture(_jour(o.createdAt), 'Vente ' + numero, [
        { compte: '1000', debit: encaisse,    credit: 0 },
        { compte: '4000', debit: 0,           credit: marchandise },
        { compte: '4010', debit: rabais,      credit: 0 },
        { compte: '4100', debit: 0,           credit: livraison },
        { compte: '2300', debit: 0,           credit: tps },
        { compte: '2310', debit: 0,           credit: tvq },
      ], 'vente', o.id));

      const tEnr = _n(o.total);
      if (tEnr !== 0 && _r2(tEnr) !== encaisse) {
        ecartsTotal.push({ type: 'commande', ref: numero,
          enregistre: _r2(tEnr), recompose: encaisse, ecart: _r2(tEnr - encaisse) });
      }

      /* ── LE COÛT DE CE QUI VIENT DE SORTIR DE LA TABLETTE ───────────────
         ⚠ SEULEMENT LES UNITÉS DONT LE COÛT EST CONNU. Un produit sans
         `acquisitionCost` n'a pas un coût de zéro : il a un coût INCONNU. Le
         traiter comme zéro sortirait de la marchandise du stock pour rien et
         gonflerait la marge en silence — c'est la même règle que la phase 1, et
         c'est elle qui fait dire au livre « incomplet » plutôt qu'un beau
         chiffre faux. */
      let cout = 0;
      (o.items || []).forEach(it => {
        const q = _n(it.quantity) || 0;
        const c = couts[it.productId];
        if (c === undefined || c === null || !isFinite(parseFloat(c))) {
          unitesSansCout += q; sansCoutNoms.add(String(it.name || it.productId || '?')); return;
        }
        cout += q * _n(c);
      });
      if (_r2(cout) !== 0) {
        _pousser(ecriture(_jour(o.createdAt), 'Coût des marchandises — ' + numero, [
          { compte: '5000', debit: _r2(cout), credit: 0 },
          { compte: '1200', debit: 0,         credit: _r2(cout) },
        ], 'cmv', o.id));
      }
    });

    /* ── 2. LES REMBOURSEMENTS ────────────────────────────────────────────
       L'inverse exact d'une vente, et il faut le voir comme ça : la marchandise
       revient au stock, la taxe retourne au fisc, l'encaisse sort.
       ⚠ LE RETOUR N'EST PAS UN RABAIS. Deux comptes distincts (4020 et 4010) :
       un rabais est une décision commerciale au moment de la vente, un retour
       est une vente qui n'a pas tenu. Les mêler empêcherait de répondre à « est-
       ce que je remise trop, ou est-ce que mes articles reviennent ? » */
    rembours.forEach(r => {
      const marchandise = _n(r.subtotal);
      const livraison   = _n(r.shippingRefund);
      const tps         = _n(r.tps);
      const tvq         = _n(r.tvq);
      const sortie      = _r2(marchandise + livraison + tps + tvq);
      const numero      = r.orderNumber || r.id || '?';

      _pousser(ecriture(_jour(r.createdAt), 'Remboursement ' + numero, [
        { compte: '4020', debit: marchandise, credit: 0 },
        { compte: '4100', debit: livraison,   credit: 0 },
        { compte: '2300', debit: tps,         credit: 0 },
        { compte: '2310', debit: tvq,         credit: 0 },
        { compte: '1000', debit: 0,           credit: sortie },
      ], 'remboursement', r.id));

      let cout = 0;
      (r.items || []).forEach(it => {
        const q = _n(it.quantity) || 0;
        const c = couts[it.productId];
        if (c === undefined || c === null || !isFinite(parseFloat(c))) return;
        cout += q * _n(c);
      });
      if (_r2(cout) !== 0) {
        _pousser(ecriture(_jour(r.createdAt), 'Retour au stock — ' + numero, [
          { compte: '1200', debit: _r2(cout), credit: 0 },
          { compte: '5000', debit: 0,         credit: _r2(cout) },
        ], 'cmv-retour', r.id));
      }
    });

    /* ── 3. LES DÉPENSES ──────────────────────────────────────────────────
       ⚠ LA TAXE PAYÉE N'EST PAS UNE CHARGE : c'est une créance sur le fisc
       (CTI/RTI), donc un ACTIF. La passer en charge gonflerait les dépenses de
       près de 15 % et ferait payer deux fois une taxe qu'on récupère. */
    /* ⚠⚠ 1300 = CE QUI SERA RÉCLAMÉ, PAS CE QUI A ÉTÉ PAYÉ (2026-10-11, phase C). Le livre posait en créance
       TOUTE la TPS/TVQ d'une dépense ; les remises trimestrielles (lignes 106/206) n'en réclament que la part
       ADMISSIBLE (repas 50 %, part d'affaires du véhicule, usage mixte — Expenses.tpsAdmissible). L'écart
       restait au bilan comme une créance que personne ne toucherait jamais. La part non admissible fait
       désormais partie du COÛT de la dépense ; 1300 retombe au cent sur les CTI/RTI déclarés. */
    const _admis = (e, tps, tvq) => {
      try {
        if (typeof Expenses !== 'undefined' && Expenses.tpsAdmissible && Expenses.tvqAdmissible) return _r2(Expenses.tpsAdmissible(e) + Expenses.tvqAdmissible(e));
      } catch (x) {}
      return _taxeNonRecup(e) ? 0 : _r2(tps + tvq);
    };
    depenses.forEach(e => {
      const tps = _n(e.tps), tvq = _n(e.tvq);
      const recup = Math.min(_admis(e, tps, tvq), _r2(tps + tvq));
      const montant = _r2(_n(e.amount) + _r2(tps + tvq) - recup);
      const sortie = _r2(_n(e.amount) + tps + tvq);
      const compte = compteDeCategorie(e.category);
      const quoi = (e.category === 'stock') ? 'Achat de marchandise' : 'Dépense';
      _pousser(ecriture(_jour(e.date), quoi + ' — ' + (e.supplier || e.description || e.category || '?'), [
        { compte,  debit: montant,        credit: 0 },
        { compte: '1300', debit: recup, credit: 0 },
        { compte: '1000', debit: 0,       credit: sortie },
      ], 'depense', e.id));
    });

    /* ── 4. LES FRAIS D'ENCAISSEMENT ──────────────────────────────────────
       ⚠⚠ UNE SEULE ÉCRITURE, AU 31 DÉCEMBRE, ET IL FAUT LE DIRE À L'ÉCRAN.
       Le résumé de l'encaisseur est ANNUEL (`Payments.getSquareSummary`) : on
       n'a pas la date de chaque frais. Les étaler sur douze mois serait
       inventer une répartition ; les dater du 31 décembre est faux d'une date
       et vrai d'un montant, ce qui est le moindre mal — à condition de ne pas
       le cacher. `avertissements` le porte.
       ⚠ ET SI L'ANNÉE N'A RIEN RAPATRIÉ (`fraisConnus` faux), ON N'ÉCRIT RIEN :
       zéro frais et « on ne sait pas » ne sont pas la même chose, et poser zéro
       rendrait le résultat meilleur qu'il n'est. */
    const frais = _n(d.fraisPaiement);
    if (d.fraisConnus && _r2(frais) !== 0) {
      _pousser(ecriture(String(d.annee || '') + '-12-31', 'Frais d’encaissement de l’exercice', [
        { compte: '5900', debit: _r2(frais), credit: 0 },
        { compte: '1000', debit: 0,          credit: _r2(frais) },
      ], 'frais', 'frais-' + (d.annee || '')));
    }

    return {
      ecritures, refus,
      unitesSansCout,
      produitsSansCout: [...sansCoutNoms].sort(),
      ecartsTotal,
      fraisConnus: !!d.fraisConnus,
    };
  };

  /* ══ LES ÉCRITURES MANUELLES ═════════════════════════════════════════════
     Les seules qui se stockent, parce qu'elles sont les seules que le site ne
     peut pas reconstruire. Clé de configuration unique, poussée vers Turso par
     la surcharge de `localStorage.setItem` (voir data.js) — exactement comme
     `elg_budgets` et `elg_expenses`.

     Forme : { id, date: 'AAAA-MM-JJ', libelle, lignes: [{compte, debit, credit}],
               note, par, cree }

     ⚠ ON VALIDE À L'ÉCRITURE, PAS SEULEMENT À LA LECTURE. Une écriture
     déséquilibrée enregistrée est une bombe à retardement : elle passe
     inaperçue jusqu'au jour où la balance ne balance plus, et il faut alors
     retrouver laquelle parmi des centaines. Le refus au moment de la saisie
     coûte une seconde à celui qui la tape. */
  const _toutesManuelles = () => {
    try { const a = JSON.parse(localStorage.getItem(LS_ECRITURES) || '[]'); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  };
  /* ⚠ LE MIROIR LOCAL SEULEMENT (2026-10-11, phase C) : la source de vérité est le SERVEUR (liste
     `ecritures`, écrite une entrée à la fois et validée là-bas). Avant, ces écritures ne quittaient jamais
     ce navigateur : perdues au vidage du cache, invisibles depuis l'autre poste. */
  const _ecrireManuelles = (arr) => {
    try { if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) return TursoDB.setLocalOnly(LS_ECRITURES, arr || []); } catch (e) {}
    localStorage.setItem(LS_ECRITURES, JSON.stringify(arr || []));
  };
  const _serveur = () => typeof TursoDB !== 'undefined' && !!TursoDB.configListUpsert;

  /** Vérifie une écriture manuelle AVANT de l'accepter. Rend { ok, motif }. */
  const validerManuelle = (e, comptesConnus) => {
    if (!e || typeof e !== 'object') return { ok: false, motif: 'Écriture vide.' };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(e.date || ''))) return { ok: false, motif: 'Date manquante ou mal formée (AAAA-MM-JJ).' };
    if (!String(e.libelle || '').trim()) return { ok: false, motif: 'Un libellé est obligatoire : une écriture sans intitulé est illisible six mois plus tard.' };
    const L = Array.isArray(e.lignes) ? e.lignes.filter(l => l && l.compte) : [];
    if (L.length < 2) return { ok: false, motif: 'Une écriture en partie double a au moins deux lignes.' };
    const idx = comptesConnus || _index();
    const inconnu = L.find(l => !idx[l.compte]);
    if (inconnu) return { ok: false, motif: 'Compte inconnu : ' + inconnu.compte };
    const d = _r2(L.reduce((s, l) => s + _n(l.debit), 0));
    const c = _r2(L.reduce((s, l) => s + _n(l.credit), 0));
    if (d === 0 && c === 0) return { ok: false, motif: 'Écriture à zéro : rien à enregistrer.' };
    if (d !== c) return { ok: false, motif: 'Débits (' + d.toFixed(2) + ') et crédits (' + c.toFixed(2) + ') ne s’équilibrent pas.' };
    /* ⚠ UNE LIGNE NE PORTE PAS LES DEUX. Un débit ET un crédit sur la même
       ligne s'annulent au total : l'écriture « balance » tout en ne voulant
       rien dire, et c'est la faute de saisie la plus difficile à retrouver. */
    const deuxSens = L.find(l => _n(l.debit) !== 0 && _n(l.credit) !== 0);
    if (deuxSens) return { ok: false, motif: 'Une même ligne porte un débit ET un crédit (compte ' + deuxSens.compte + ').' };
    return { ok: true };
  };

  const manuellesDeLAnnee = (annee) => _toutesManuelles()
    .filter(e => e && _an(e.date) === String(annee))
    .map(e => ecriture(_jour(e.date), e.libelle, e.lignes, 'manuelle', e.id))
    .filter(Boolean);

  /** Ajoute une écriture manuelle — AU SERVEUR d'abord (il la valide et la trace), au miroir local ensuite.
      Rend (une promesse de) { ok, id } ou { ok:false, motif }. */
  const manuelleAjouter = async (e) => {
    const v = validerManuelle(e);
    if (!v.ok) return { ok: false, motif: v.motif };
    const id = 'ec_' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
    const item = {
      id, date: _jour(e.date), libelle: String(e.libelle).trim(),
      lignes: e.lignes.filter(l => l && l.compte)
        .map(l => ({ compte: l.compte, debit: _r2(l.debit), credit: _r2(l.credit) })),
      note: String(e.note || ''), par: String(e.par || ''), cree: new Date().toISOString(),
    };
    if (_serveur()) {
      const ok = await TursoDB.configListUpsert('ecritures', item);
      if (!ok) return { ok: false, motif: 'Le serveur a refusé l’écriture : ' + (TursoDB.lastListError ? TursoDB.lastListError() : 'inconnu') + '. Rien n’a été enregistré.' };
    }
    _ecrireManuelles(_toutesManuelles().concat([item]));
    return { ok: true, id };
  };

  /* ⚠⚠ ON SUPPRIME, ON NE MODIFIE PAS — ET C'EST UNE DÉCISION COMPTABLE.
     Un livre dont on peut réécrire une écriture passée n'est pas un livre : on
     ne peut plus dire ce qui a été déclaré l'an dernier. La correction d'une
     écriture fautive se fait par une CONTRE-PASSATION (une écriture inverse),
     qui laisse les deux visibles — c'est ce que ferait un comptable, et c'est
     ce que `manuelleContrepasser` propose.
     ⚠ La suppression reste offerte pour la faute de frappe du jour même ; elle
     est comptée et visible. */
  const manuelleSupprimer = async (id) => {
    const arr = _toutesManuelles();
    const reste = arr.filter(e => e && e.id !== id);
    if (reste.length === arr.length) return { ok: false, motif: 'Écriture introuvable.' };
    /* Le serveur ne laisse supprimer qu'une écriture saisie depuis moins de 24 h ; après, on la contre-passe. */
    if (_serveur() && TursoDB.configListRemove && !(await TursoDB.configListRemove('ecritures', id))) {
      return { ok: false, motif: 'Refusée par le serveur : une écriture saisie depuis plus de 24 heures ne se supprime pas — contre-passez-la.' };
    }
    _ecrireManuelles(reste);
    return { ok: true };
  };

  /** Bâtit l'écriture INVERSE d'une écriture manuelle (sans l'enregistrer). */
  const manuelleContrepasser = (id) => {
    const src = _toutesManuelles().find(e => e && e.id === id);
    if (!src) return { ok: false, motif: 'Écriture introuvable.' };
    return { ok: true, ecriture: {
      date: _jour(new Date().toISOString()),
      libelle: 'Contre-passation — ' + src.libelle,
      lignes: (src.lignes || []).map(l => ({ compte: l.compte, debit: _r2(l.credit), credit: _r2(l.debit) })),
      note: 'Annule l’écriture du ' + src.date,
    } };
  };

  /* ══ LE GRAND LIVRE, LA BALANCE, LE BILAN ════════════════════════════════
     Trois lectures du MÊME jeu d'écritures. Aucune ne recalcule quoi que ce
     soit à partir des commandes : elles n'ont jamais vu une commande. */

  /** Le grand livre : un compte, ses mouvements, son solde. */
  const grandLivreCoeur = (ecritures, comptes) => {
    const p = comptes || plan();
    const idx = _index(p);
    const par = {};
    p.forEach(c => { par[c.code] = { compte: c, mouvements: [], debit: 0, credit: 0 }; });
    (ecritures || []).forEach(e => {
      (e.lignes || []).forEach(l => {
        const b = par[l.compte];
        /* ⚠⚠ UNE LIGNE SUR UN COMPTE ABSENT DU PLAN NE SE JETTE PAS EN SILENCE.
           Elle le faisait — « compte inconnu : ignoré » — et le banc l'a
           attrapé en provoquant une panne : en détournant les achats de
           marchandise vers un compte de charge qui n'existe pas, la ligne
           disparaissait, les charges ne montaient pas, et le rapprochement
           restait VERT sur un livre amputé. Une écriture partiellement avalée
           est pire qu'une écriture refusée : elle déséquilibre le livre sans
           que rien ne le dise.
           ➡ On les compte (voir `lignesHorsPlan`), et `livreCoeur` le signale. */
        if (!b) return;
        b.mouvements.push({ date: e.date, libelle: e.libelle, debit: l.debit, credit: l.credit, source: e.source });
        b.debit  += l.debit;
        b.credit += l.credit;
      });
    });
    /* ⚠⚠ LE SOLDE SE LIT DANS LE SENS DE LA CATÉGORIE, PAS DANS CELUI DU COMPTE
       — ET C'EST LE BANC QUI M'A REPRIS.
       Premier jet : `solde = (sens === 'credit') ? crédit − débit : débit − crédit`,
       c'est-à-dire « le sens naturel de CE compte ». Ça se lit bien pour un
       compte ordinaire, et c'est FAUX pour un contre-compte. « Rabais
       accordés » est un compte de PRODUIT dont le sens naturel est le DÉBIT :
       il rendait +20 là où il doit rendre −20, et le revenu du livre montait à
       485 $ au lieu de 245 $. Le résultat NET, lui, restait juste — le rabais
       se compensant ailleurs — donc rien n'aurait crié.
       ➡ Le même piège pour « Retraits du propriétaire » : un compte de capitaux
         au sens débit, qui aurait AUGMENTÉ les capitaux propres à chaque retrait.
       ⚠ On somme donc par CATÉGORIE : actif et charge se lisent au débit, tout
       le reste au crédit. `sens` reste dans le plan comme le sens ATTENDU d'un
       compte — une aide à la saisie, plus jamais une règle de calcul.
       ⚠ Et c'est exactement pourquoi l'acte ④ du banc compare les PRODUITS et
       pas seulement le résultat net : une faute qui se compense ne se voit que
       si on regarde les deux chiffres qu'on lit tous les jours. */
    const signe = (type) => (type === 'actif' || type === 'charge') ? 1 : -1;
    return Object.values(par).map(b => ({
      code: b.compte.code, nom: b.compte.nom, type: b.compte.type,
      ligne: b.compte.ligne || null,
      sensAttendu: b.compte.sens,
      debit: _r2(b.debit), credit: _r2(b.credit),
      solde: _r2(signe(b.compte.type) * (b.debit - b.credit)),
      mouvements: b.mouvements.sort((x, y) => String(x.date).localeCompare(String(y.date))),
    }));
  };

  /* ⚠⚠ LES LIGNES QUE LE GRAND LIVRE N'A PAS PU RANGER — ET POURQUOI CE RELEVÉ
     EXISTE. `grandLivreCoeur` ne peut pas poser une ligne sur un compte absent
     du plan : il la laisse. Tant qu'on ne les compte pas, une écriture peut
     être à moitié avalée sans que le livre bronche — les débits partent d'un
     côté, les crédits nulle part, et la balance ment. Le banc l'a prouvé en
     détournant les achats de marchandise vers un compte inexistant : tout
     restait vert.
     ➡ Ce chiffre doit rester à ZÉRO. S'il monte, ce n'est pas un détail de
       présentation : c'est un livre amputé. */
  const lignesHorsPlan = (ecritures, comptes) => {
    const idx = _index(comptes || plan());
    const out = [];
    (ecritures || []).forEach(e => {
      (e.lignes || []).forEach(l => {
        if (!idx[l.compte]) out.push({ date: e.date, libelle: e.libelle, compte: l.compte,
                                       debit: l.debit, credit: l.credit, source: e.source });
      });
    });
    return out;
  };

  /** La balance de vérification. `equilibree` est le seul verdict qui compte. */
  const balanceCoeur = (livre) => {
    const lignes = (livre || []).filter(c => c.debit !== 0 || c.credit !== 0)
      .map(c => ({ code: c.code, nom: c.nom, type: c.type, debit: c.debit, credit: c.credit, solde: c.solde }));
    const totalDebit  = _r2(lignes.reduce((s, c) => s + c.debit, 0));
    const totalCredit = _r2(lignes.reduce((s, c) => s + c.credit, 0));
    return { lignes, totalDebit, totalCredit, ecart: _r2(totalDebit - totalCredit),
             equilibree: totalDebit === totalCredit };
  };

  /* ══ LE RÉSULTAT PAR LE LIVRE ════════════════════════════════════════════
     Produits − charges, lus dans les comptes. C'est l'autre chemin vers le même
     chiffre que `Compta.resultatCoeur().resultatNet`. */
  const resultatDuLivre = (livre) => {
    const somme = (t) => _r2((livre || []).filter(c => c.type === t)
      .reduce((s, c) => s + c.solde, 0));
    const produits = somme('produit');
    const charges  = somme('charge');
    return { produits, charges, resultatNet: _r2(produits - charges) };
  };

  /* ══ LE BILAN ════════════════════════════════════════════════════════════
     Ce que la phase 1 n'avait pas du tout : un état de la SITUATION, pas de
     l'activité. Actif = Passif + Capitaux propres, le résultat de l'exercice
     inclus dans les capitaux.

     ⚠⚠ IL BALANCE TOUJOURS, ET CE N'EST PAS UNE QUALITÉ — C'EST UNE
     TAUTOLOGIE, ÉCRITE ICI POUR QU'ON NE LA PRENNE PAS POUR UNE PREUVE.
     J'avais d'abord écrit l'inverse (« il ne balancera pas tant qu'il n'y a pas
     de soldes d'ouverture »), et c'était faux : si chaque écriture s'équilibre,
     alors Σdébits = Σcrédits, donc (actif + charges) = (passif + capitaux +
     produits), donc actif = passif + capitaux + résultat. Toujours. Un bilan
     qui balance ne dit donc RIEN sur la justesse des chiffres — il dit
     seulement que le journal est sain. `ecart` est gardé comme INVARIANT : le
     jour où il n'est pas nul, ce n'est pas le bilan qu'il faut regarder, c'est
     une écriture bancale qui a franchi la fabrique.

     ⚠⚠ CE QUI MANQUE VRAIMENT, ET QU'IL FAUT DIRE À L'ÉCRAN : LES SOLDES
     D'OUVERTURE. Le site n'a jamais enregistré ni l'encaisse de départ, ni le
     stock de départ, ni le capital du propriétaire. Le livre part donc de zéro :
     l'encaisse plonge dans le négatif dès la première dépense, et le stock ne
     vaut que ce qui a été acheté DEPUIS. Ces chiffres-là sont faux, et ils sont
     faux sans que rien ne cloche nulle part — c'est exactement la catégorie de
     défaut la plus dangereuse. `sansOuverture` et `encaisseNegative` le disent.
     ➡ Une seule écriture manuelle d'ouverture, une fois, et tout le reste
       devient juste. C'est le premier geste à lui faire faire. */
  const bilanCoeur = (livre) => {
    const par = (t) => (livre || []).filter(c => c.type === t && c.solde !== 0)
      .map(c => ({ code: c.code, nom: c.nom, solde: c.solde }));
    const somme = (a) => _r2(a.reduce((s, c) => s + c.solde, 0));
    const actif    = par('actif');
    const passif   = par('passif');
    const capitaux = par('capitaux');
    const r = resultatDuLivre(livre);
    const totalActif    = somme(actif);
    const totalPassif   = somme(passif);
    const totalCapitaux = _r2(somme(capitaux) + r.resultatNet);
    const ecart = _r2(totalActif - (totalPassif + totalCapitaux));
    /* ⚠ LES DEUX SIGNES QUE LES SOLDES D'OUVERTURE MANQUENT — mesurés, pas
       supposés. Une encaisse négative n'existe pas dans une boutique qui paie
       ses fournisseurs : elle dit qu'on a compté les sorties sans jamais compter
       ce qu'il y avait au départ. Et aucun mouvement au capital dit que
       l'écriture d'ouverture n'a jamais été passée. */
    const encaisse = (livre || []).find(c => c.code === '1000');
    const capital  = (livre || []).find(c => c.code === '3000');
    return {
      actif, passif, capitaux,
      resultatExercice: r.resultatNet,
      totalActif, totalPassif, totalCapitaux,
      ecart, equilibre: ecart === 0,
      sansOuverture: !capital || (capital.debit === 0 && capital.credit === 0),
      encaisseNegative: !!encaisse && encaisse.solde < 0,
      encaisse: encaisse ? encaisse.solde : 0,
    };
  };

  /* ══ LE RAPPROCHEMENT — LE CONTRÔLE QUI JUSTIFIE TOUT LE RESTE ═══════════
     Le résultat obtenu PAR LE LIVRE doit égaler celui de `Compta`, au cent, une
     fois retirées les écritures manuelles (que `Compta` ne connaît pas).

     ⚠⚠ C'EST LE SEUL CONTRÔLE QUI ATTRAPE UNE FAUTE QUE LES DEUX AUTEURS N'ONT
     PAS VUE. Deux chemins entièrement différents — l'un additionne des colonnes
     de commandes, l'autre des comptes — doivent tomber sur le même chiffre.
     Quand ils divergent, l'un des deux est faux, et on ne sait pas lequel :
     c'est exactement l'information utile. Une somme qui se vérifie elle-même ne
     prouve rien.
     ⚠ On NE tolère AUCUN écart, pas même un cent : les deux chemins arrondissent
     au même endroit, au cent, par les mêmes montants. Un cent d'écart est une
     faute de règle, pas de virgule. */
  const rapprochement = (livre, resultatCompta, ecrituresManuelles) => {
    const duLivre = resultatDuLivre(livre);
    /* L'effet des écritures manuelles sur le RÉSULTAT (pas sur le bilan) : un
       amortissement ou une paie changent le résultat du livre sans que `Compta`
       en sache rien. On l'isole pour comparer ce qui est comparable. */
    const idx = _index();
    let effetManuel = 0;
    (ecrituresManuelles || []).forEach(e => {
      (e.lignes || []).forEach(l => {
        const c = idx[l.compte]; if (!c) return;
        if (c.type === 'produit') effetManuel += _r2(l.credit - l.debit);
        if (c.type === 'charge')  effetManuel -= _r2(l.debit - l.credit);
      });
    });
    effetManuel = _r2(effetManuel);
    const attendu = resultatCompta === null || resultatCompta === undefined
      ? null : _r2(_n(resultatCompta) + effetManuel);
    const ecart = attendu === null ? null : _r2(duLivre.resultatNet - attendu);
    return {
      resultatDuLivre: duLivre.resultatNet,
      resultatDeCompta: resultatCompta === null || resultatCompta === undefined ? null : _r2(resultatCompta),
      effetManuel, attendu, ecart,
      concorde: ecart === 0,
    };
  };

  /* ══ L'IGRF — INDEX GÉNÉRAL DES RENSEIGNEMENTS FINANCIERS (2026-10-03) ═══
     Sa demande : « nous permettre au niveau comptable de faire une exportation
     IGRF ». Le comptable importe ces codes dans son logiciel (Taxprep, ProFile,
     CCH…) au lieu de recopier le bilan et l'état des résultats à la main.

     ⚠⚠ L'IGRF NE CALCULE RIEN DE NEUF : il REGROUPE les soldes du grand livre
     sous des codes de l'ARC (guide RC4088). Chaque compte du plan a UN code, et
     `9999` doit retomber au cent sur `resultatDuLivre().resultatNet`, et `2599`
     sur `3585` — deux invariants vérifiés ici et rendus (`controles`).

     ⚠ LE CODE IGRF N'EST PAS LA LIGNE T2125. Les deux se ressemblent (8521,
     8690, 9281…) parce que la T2125 a repris l'IGRF, mais 9945 (bureau à
     domicile) et 9936 (DPA) sont des lignes FISCALES sans code IGRF : un état
     financier ne connaît ni l'une ni l'autre. La table est donc ÉCRITE ici, par
     clé de catégorie — et une catégorie absente de la table tombe en 9270
     (Autres charges) en étant NOMMÉE dans `aReclasser`, jamais en silence.

     ⚠ LES MONTANTS SONT COMPTABLES, PAS FISCAUX. Les repas restent à 100 %, le
     véhicule à son montant payé : la limite de 50 % et la part d'affaires se
     font dans la conciliation fiscale (TP-80 / T2125), pas dans l'état
     financier. Le dire évite qu'un comptable les retranche une deuxième fois.

     ⚠ LES CAPITAUX D'UNE ENTREPRISE INDIVIDUELLE. L'IGRF n'a de codes de
     capital que pour les sociétés (3500…3849) et les sociétés de personnes
     (3551…3585). Les logiciels prennent la série « associé commandité » pour un
     propriétaire unique : début 3551, bénéfice 3552, retraits 3553 (NÉGATIFS —
     ils diminuent le capital, et la somme 3551+3552+3553+3554 doit faire 3560),
     apports 3554. C'est un choix de présentation à confirmer avec lui. */
  const IGRF_NOMS = {
    '1001': ['Encaisse', 'Cash'],
    '1066': ['Taxes à recevoir (CTI/RTI)', 'Taxes receivable'],
    '1121': ['Stock de marchandises destinées à la revente', 'Inventory of goods for sale'],
    '2599': ['Total de l’actif', 'Total assets'],
    '2680': ['Taxes à payer (TPS/TVQ)', 'Taxes payable'],
    '3499': ['Total du passif', 'Total liabilities'],
    '3551': ['Capital du propriétaire — début', 'General partners\' capital beginning balance'],
    '3552': ['Bénéfice net (perte) du propriétaire', 'General partners\' net income (loss)'],
    '3553': ['Retraits du propriétaire', 'General partners\' drawings'],
    '3554': ['Apports du propriétaire', 'General partners\' contributions during the fiscal period'],
    '3560': ['Capital du propriétaire — fin', 'General partners\' capital ending balance'],
    '3575': ['Total du capital', 'Total partners\' capital'],
    '3585': ['Total du passif et du capital', 'Total liabilities and partners\' capital'],
    '8000': ['Ventes nettes de biens et de services', 'Trade sales of goods and services'],
    '8089': ['Total des ventes de biens et de services', 'Total sales of goods and services'],
    '8299': ['Total des revenus', 'Total revenue'],
    '8518': ['Coût des ventes', 'Cost of sales'],
    '8519': ['Bénéfice brut (perte brute)', 'Gross profit/loss'],
    '8521': ['Publicité', 'Advertising'],
    '8523': ['Repas et frais de représentation', 'Meals and entertainment'],
    '8590': ['Créances irrécouvrables', 'Bad debt expense'],
    '8690': ['Assurances', 'Insurance'],
    '8710': ['Intérêts et frais bancaires', 'Interest and bank charges'],
    '8715': ['Frais bancaires (frais d’encaissement)', 'Bank charges'],
    '8760': ['Taxes d’affaires, permis et cotisations', 'Business taxes, licences and memberships'],
    '8810': ['Frais de bureau', 'Office expenses'],
    '8811': ['Papeterie et fournitures', 'Office stationery and supplies'],
    '8860': ['Honoraires professionnels', 'Professional fees'],
    '8871': ['Frais de gestion et d’administration', 'Management and administration fees'],
    '8910': ['Loyer', 'Rental'],
    '8960': ['Réparations et entretien', 'Repairs and maintenance'],
    '9060': ['Salaires et traitements', 'Salaries and wages'],
    '9200': ['Frais de déplacement', 'Travel expenses'],
    '9220': ['Services publics', 'Utilities'],
    '9270': ['Autres charges', 'Other expenses'],
    '9275': ['Livraison, transport et messagerie', 'Delivery, shipping and postage'],
    '9281': ['Frais de véhicule', 'Vehicle expenses'],
    '9367': ['Total des charges d’exploitation', 'Total operating expenses'],
    '9368': ['Total des dépenses', 'Total expenses'],
    '9999': ['Bénéfice net (perte nette) après impôts', 'Net income/loss after taxes and extraordinary items'],
  };
  /* Le code de chaque compte FIXE du plan. Les produits vont TOUS en 8000 : les
     rabais et les retours sont des contre-produits (soldes négatifs), la
     livraison facturée est une vente de service — 8000 est donc la vente NETTE,
     et le détail des comptes voyage avec la ligne (`comptes`). */
  const IGRF_FIXES = {
    '1000': '1001', '1200': '1121', '1300': '1066',
    '2300': '2680', '2310': '2680',
    '3000': '3551', '3100': '3554', '3200': '3553',
    '4000': '8000', '4010': '8000', '4020': '8000', '4100': '8000',
    '5000': '8518', '5900': '8715',
  };
  /* Les charges, par CLÉ de catégorie de dépense (voir la note : pas par ligne). */
  const IGRF_CATEGORIES = {
    pub: '8521', repas: '8523', creances: '8590', assurance: '8690', interets: '8710',
    permis: '8760', bureau: '8810', emballage: '8811', honoraires: '8860', gestion: '8871',
    loyer: '8910', entretien: '8960', salaires: '9060', deplacement: '9200', telecom: '9220',
    livraison: '9275', vehicule: '9281', web: '9270', autre: '9270',
  };
  /* ⚠ Le bureau à domicile n'a PAS de code IGRF : c'est une déduction fiscale
     (9945) calculée APRÈS le bénéfice. Il va en 9270, signalé. */
  const IGRF_A_RECLASSER = { domicile: 'Bureau à domicile : ligne fiscale 9945 (T2125/TP-80), sans code IGRF — rangé en 9270, à reclasser par le comptable.' };

  const codeIgrf = (compte) => {
    if (!compte) return null;
    if (IGRF_FIXES[compte.code]) return IGRF_FIXES[compte.code];
    if (compte.type === 'charge' && String(compte.code).indexOf('CH-') === 0) {
      return IGRF_CATEGORIES[compte.code.slice(3)] || '9270';
    }
    return null;
  };

  const igrfCoeur = (livre) => {
    const par = {};          // code -> { montant, comptes: [] }
    const aReclasser = [];
    const nonClasses = [];
    (livre || []).forEach(c => {
      if (c.debit === 0 && c.credit === 0) return;
      const code = codeIgrf(c);
      if (!code) { nonClasses.push({ code: c.code, nom: c.nom, solde: c.solde }); return; }
      if (c.type === 'charge' && String(c.code).indexOf('CH-') === 0) {
        const cle = c.code.slice(3);
        if (IGRF_A_RECLASSER[cle]) aReclasser.push({ compte: c.code, nom: c.nom, igrf: code, montant: c.solde, motif: IGRF_A_RECLASSER[cle] });
        else if (!IGRF_CATEGORIES[cle]) aReclasser.push({ compte: c.code, nom: c.nom, igrf: code, montant: c.solde,
          motif: 'Catégorie sans code IGRF connu — rangée en 9270, à confirmer.' });
      }
      const b = par[code] || (par[code] = { montant: 0, comptes: [] });
      /* Le solde du livre est DÉJÀ dans le sens de sa catégorie (actif et charge
         au débit, le reste au crédit) : un retrait sort négatif, un rabais aussi.
         On additionne donc tel quel. */
      b.montant = _r2(b.montant + c.solde);
      b.comptes.push(c.code + ' ' + c.nom);
    });
    const m = (code) => par[code] ? par[code].montant : 0;

    const res = resultatDuLivre(livre);
    const v8000 = m('8000');
    const v8518 = m('8518');
    const chargesExpl = Object.keys(par).filter(k => +k >= 8520 && +k <= 9366).sort();
    const v9367 = _r2(chargesExpl.reduce((s, k) => s + m(k), 0));
    const v9368 = _r2(v8518 + v9367);
    const v9999 = _r2(v8000 - v9368);

    const v2599 = _r2(m('1001') + m('1066') + m('1121'));
    const v3499 = _r2(m('2680'));
    const v3560 = _r2(m('3551') + v9999 + m('3553') + m('3554'));

    const L = (code, montant, total) => ({ code, nom: IGRF_NOMS[code][0], nomEn: IGRF_NOMS[code][1],
      montant: _r2(montant), total: !!total, comptes: par[code] ? par[code].comptes : [] });
    const garder = (code) => par[code] && par[code].montant !== 0;
    const bilan = []
      .concat(['1001', '1066', '1121'].filter(garder).map(k => L(k, m(k))))
      .concat([L('2599', v2599, true)])
      .concat(garder('2680') ? [L('2680', m('2680'))] : [])
      .concat([L('3499', v3499, true)])
      .concat(['3551'].filter(garder).map(k => L(k, m(k))))
      .concat([L('3552', v9999)])
      .concat(['3553', '3554'].filter(garder).map(k => L(k, m(k))))
      .concat([L('3560', v3560, true), L('3575', v3560, true), L('3585', _r2(v3499 + v3560), true)]);
    const resultats = []
      .concat([L('8000', v8000), L('8089', v8000, true), L('8299', v8000, true)])
      .concat([L('8518', v8518), L('8519', _r2(v8000 - v8518), true)])
      .concat(chargesExpl.filter(garder).map(k => L(k, m(k))))
      .concat([L('9367', v9367, true), L('9368', v9368, true), L('9999', v9999, true)]);

    /* ⚠ LES DEUX INVARIANTS. Le premier relie l'IGRF au livre (même résultat
       par deux additions différentes) ; le second est l'équation du bilan sous
       ses codes. Un compte oublié par la table ferait mentir l'un des deux. */
    const controles = {
      resultat: { igrf: v9999, livre: res.resultatNet, concorde: v9999 === res.resultatNet },
      bilan: { actif: v2599, passifEtCapital: _r2(v3499 + v3560), concorde: v2599 === _r2(v3499 + v3560) },
    };
    return { bilan, resultats, controles, aReclasser, nonClasses,
             ok: controles.resultat.concorde && controles.bilan.concorde && !nonClasses.length };
  };

  /* Les deux fichiers. ⚠ Montants au POINT décimal, sans séparateur de milliers :
     c'est ce que lisent les logiciels d'impôt. Le premier se lit (Excel, avec
     les comptes d'origine) ; le second s'importe tel quel — « code,montant »,
     une ligne par code, sans en-tête. */
  const _q = (v) => '"' + String(v == null ? '' : v).split('"').join('""') + '"';
  const igrfCsv = (igrf, annee) => {
    const t = [['Section', 'Code IGRF / GIFI code', 'Libellé', 'Description', 'Montant / Amount', 'Comptes du livre / Ledger accounts']];
    (igrf.bilan || []).forEach(l => t.push(['Bilan / Balance sheet', l.code, l.nom, l.nomEn, l.montant.toFixed(2), l.comptes.join(' | ')]));
    (igrf.resultats || []).forEach(l => t.push(['Résultats / Income statement', l.code, l.nom, l.nomEn, l.montant.toFixed(2), l.comptes.join(' | ')]));
    return '﻿' + t.map(r => r.map(_q).join(',')).join('\r\n') + '\r\n';
  };
  const igrfImport = (igrf) => (igrf.bilan || []).concat(igrf.resultats || [])
    .map(l => l.code + ',' + l.montant.toFixed(2)).join('\r\n') + '\r\n';

  /* ══ LA COLLECTE — SÉPARÉE DU CALCUL, POUR LA MÊME RAISON QU'EN PHASE 1 ══
     Tout ce qui précède s'éprouve sans navigateur, sans base et sans dépendre de
     ce qui traîne dans le magasin local. Cette partie-ci, non — et c'est
     justement pour ça qu'elle tient en dix lignes.
     ⚠ ON DEMANDE L'ASSIETTE À `Compta`, ON NE LA REFAIT PAS. Deux assiettes
     pour la même année donneraient deux livres, et c'est le genre d'écart qui
     fait perdre confiance dans TOUS les chiffres, y compris les bons. */
  const _assiette = (annee) => {
    const an = String(annee);
    const commandes = (typeof DB !== 'undefined' && DB.getOrders)
      ? DB.getOrders().filter(o => _an(o.createdAt) === an) : [];
    const remboursements = (typeof DB !== 'undefined' && DB.getRefunds)
      ? DB.getRefunds().filter(r => _an(r.createdAt) === an) : [];
    const depenses = (typeof Expenses !== 'undefined' && Expenses.getExpensesByYear)
      ? Expenses.getExpensesByYear(an) : [];
    const coutParProduit = {};
    if (typeof DB !== 'undefined' && DB.getProducts) {
      DB.getProducts().forEach(p => {
        const c = parseFloat(p.acquisitionCost);
        if (isFinite(c) && c > 0) coutParProduit[p.id] = c;
      });
    }
    const sq = (typeof Payments !== 'undefined' && Payments.getSquareSummary)
      ? Payments.getSquareSummary(+annee) : null;
    return { annee: +annee, commandes, remboursements, depenses, coutParProduit,
             fraisPaiement: sq ? sq.fees : 0, fraisConnus: !!sq };
  };

  /* ══ LA PORTE UNIQUE DE LA FENÊTRE ═══════════════════════════════════════
     On donne une année, on reçoit tout : le journal, le grand livre, la
     balance, le bilan, et le rapprochement. La fenêtre n'a ni addition ni règle
     de gestion à connaître — c'est le même contrat que `Compta.rapportCoeur`.

     ⚠ ELLE REND AUSSI CE QU'ELLE NE SAIT PAS (`avertissements`). Un livre muet
     sur ses trous se lit comme un livre complet, et celui-là finit chez un
     comptable. */
  const livreCoeur = (demande) => {
    const q = demande || {};
    const annee = (() => {
      const a = parseInt(q.annee, 10);
      return (a >= 2000 && a <= 2100) ? a : new Date().getFullYear();
    })();

    const assiette = _assiette(annee);
    const derive   = ecrituresDeriveesCoeur(assiette);
    const manuelles = manuellesDeLAnnee(annee);
    const ecritures = derive.ecritures.concat(manuelles)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));

    const comptes = plan();
    const livre   = grandLivreCoeur(ecritures, comptes);
    const horsPlan = lignesHorsPlan(ecritures, comptes);
    const balance = balanceCoeur(livre);
    const bilan   = bilanCoeur(livre);

    /* ⚠ LE RÉSULTAT DE `Compta` EST DEMANDÉ À `Compta`, PAS REFAIT. S'il manque,
       on rend le livre quand même et on dit que le rapprochement n'a pas pu se
       faire — un livre sans son contrôle vaut mieux qu'un écran vide, à
       condition de ne pas faire passer l'un pour l'autre. */
    const resCompta = (typeof Compta !== 'undefined' && Compta.resultatCoeur)
      ? Compta.resultatCoeur(assiette).resultatNet : null;
    const rappro = rapprochement(livre, resCompta, manuelles);

    const avertissements = [];
    if (!balance.equilibree) avertissements.push({ code: 'balance-desequilibree', ecart: balance.ecart });
    if (horsPlan.length) avertissements.push({ code: 'lignes-hors-plan', nombre: horsPlan.length, exemples: horsPlan.slice(0, 5) });
    if (derive.refus.length)  avertissements.push({ code: 'ecritures-refusees', nombre: derive.refus.length });
    if (derive.unitesSansCout > 0) avertissements.push({ code: 'cout-inconnu',
      nombre: derive.unitesSansCout, produits: derive.produitsSansCout.slice(0, 8) });
    if (!derive.fraisConnus) avertissements.push({ code: 'frais-inconnus', annee });
    else if (derive.ecritures.some(e => e.source === 'frais')) avertissements.push({ code: 'frais-au-31-decembre', annee });
    if (derive.ecartsTotal.length) avertissements.push({ code: 'ecarts-de-total', nombre: derive.ecartsTotal.length,
      exemples: derive.ecartsTotal.slice(0, 5) });
    /* ⚠ L'ÉCART DU BILAN EST UN INVARIANT, PAS UNE NOUVELLE. S'il n'est pas nul,
       une écriture bancale a franchi la fabrique : c'est grave, et ça se dit
       autrement qu'un manque de soldes d'ouverture. */
    if (!bilan.equilibre) avertissements.push({ code: 'bilan-desequilibre', ecart: bilan.ecart });
    if (bilan.sansOuverture) avertissements.push({ code: 'sans-solde-ouverture',
      encaisse: bilan.encaisse, encaisseNegative: bilan.encaisseNegative });
    if (resCompta === null) avertissements.push({ code: 'rapprochement-impossible' });
    else if (!rappro.concorde) avertissements.push({ code: 'rapprochement-diverge', ecart: rappro.ecart });

    return {
      ok: true,
      annee,
      comptes,
      journal: ecritures,
      nbDerivees: derive.ecritures.length,
      nbManuelles: manuelles.length,
      livre, balance, bilan, horsPlan,
      resultat: resultatDuLivre(livre),
      rapprochement: rappro,
      ecartsTotal: derive.ecartsTotal,
      refus: derive.refus,
      avertissements,
      /* L'IGRF voyage avec le livre : la fenêtre n'a qu'à l'afficher et à
         écrire les deux fichiers que le site a déjà composés. */
      igrf: (() => { const g = igrfCoeur(livre);
        return Object.assign(g, { csv: igrfCsv(g, annee), importTxt: igrfImport(g),
          nomCsv: 'igrf-' + annee + '.csv', nomImport: 'igrf-' + annee + '-import.txt' }); })(),
      /* ⚠ LA BASE DE RECONNAISSANCE VOYAGE AVEC LES CHIFFRES, elle n'est pas
         écrite en dur dans la fenêtre : ainsi elle ne peut pas être oubliée à
         l'écran, et le jour où elle change, l'écran change avec elle. */
      base: 'exercice-date-de-commande-et-de-depense',
    };
  };

  /** Les années pour lesquelles il existe quelque chose à écrire. */
  const anneesDisponibles = () => {
    const ys = new Set();
    if (typeof Compta !== 'undefined' && Compta.anneesDisponibles) {
      Compta.anneesDisponibles().forEach(a => ys.add(String(a)));
    }
    _toutesManuelles().forEach(e => { const a = _an(e && e.date); if (/^\d{4}$/.test(a)) ys.add(a); });
    ys.add(String(new Date().getFullYear()));
    return [...ys].map(Number).sort((a, b) => b - a);
  };

  return {
    // le plan comptable
    plan, compteDeCategorie, COMPTES_FIXES,
    // les cœurs purs — éprouvables sans navigateur
    ecriture, ecrituresDeriveesCoeur, grandLivreCoeur, lignesHorsPlan, balanceCoeur,
    bilanCoeur, resultatDuLivre, rapprochement,
    // l'IGRF (index général des renseignements financiers)
    igrfCoeur, igrfCsv, igrfImport, codeIgrf, IGRF_NOMS,
    // les écritures manuelles
    validerManuelle, manuelleAjouter, manuelleSupprimer, manuelleContrepasser,
    manuellesDeLAnnee,
    // la porte unique de la fenêtre
    livreCoeur, anneesDisponibles,
  };
};
