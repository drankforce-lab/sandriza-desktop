'use strict';
/* ══ COMPTA.JS — GÉNÉRÉ depuis assets/js/compta.js par tools/moteur-porter.js : NE PAS MODIFIER ICI ══
   Le corps est celui du site, mot pour mot ; ses dépendances (Expenses, DB, Payments, TursoDB, localStorage, Date, Math) viennent du moteur. */
module.exports = function creer(env) {
  const { Expenses, DB, Payments, TursoDB, localStorage, Date, Math } = env;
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

  const LS_BUDGET = 'elg_budgets';

  /* ══ LE RABAIS D'UNE COMMANDE — ET LE DÉFAUT QU'IL CORRIGE ═══════════════
     ⚠⚠ CETTE FONCTION EXISTE PARCE QUE NEUF ENDROITS COMPTAIENT LE COUPON DEUX
     FOIS, dont le T2125 et le TP-80 — c'est-à-dire sur une déclaration de
     revenus. Le calcul fautif était partout le même :

         (o.discount || 0) + (o.couponDiscount || 0)

     Or `calcTotals` (cart.js) pose, à la caisse :

         discount = min(couponDiscount + autoDiscount, subtotal)

     Le champ `discount` CONTIENT DÉJÀ le coupon. L'additionner une seconde fois
     gonfle les « rabais accordés » du montant du coupon et creuse d'autant le
     revenu déclaré. Sur une commande de 100 $ avec un coupon de 20 $, le
     document annonçait 40 $ de rabais et 60 $ de vente nette au lieu de 20 $ et
     80 $.

     ⚠ POURQUOI PERSONNE NE L'AVAIT VU : les deux champs portent des noms qui se
     lisent comme deux choses distinctes, et le rapport a l'air juste tant qu'on
     ne refait pas l'addition à la main sur une commande précise. C'est le
     travers classique d'une règle recopiée à neuf endroits au lieu d'être
     appelée — la même leçon que les montants du #102.

     ➡ LE RABAIS SE DEMANDE ICI, ET NULLE PART AILLEURS. Les neuf endroits ont
     été repris pour appeler cette fonction. `banc-compta.js` refuse le retour
     du calcul fautif. */
  const rabaisDe = (o) => {
    if (!o) return 0;
    const d = parseFloat(o.discount);
    if (isFinite(d) && d !== 0) return d;
    /* ⚠ LE REPLI SERT AUX VIEILLES COMMANDES, PAS AUX NEUVES. Une commande
       d'avant le champ `discount` peut ne porter que le détail. On ne
       l'additionne QUE dans ce cas — jamais en même temps que `discount`, ce
       qui reproduirait exactement le défaut qu'on vient de corriger. */
    return (parseFloat(o.couponDiscount) || 0) + (parseFloat(o.autoDiscount) || 0);
  };

  /** La vente nette d'une commande : marchandise vendue, rabais déduits, hors
   *  taxes et hors livraison. La livraison est un revenu À PART (voir plus
   *  bas) : la mêler à la marchandise rend la marge brute illisible. */
  const venteNetteDe = (o) => (parseFloat(o && o.subtotal) || 0) - rabaisDe(o);

  // ── Petits utilitaires ────────────────────────────────────────────────────
  const _n    = (v) => { const x = parseFloat(v); return isFinite(x) ? x : 0; };
  const _r2   = (v) => Math.round((_n(v) + Number.EPSILON) * 100) / 100;
  const _an   = (iso) => String(iso || '').slice(0, 4);
  const _mois = (iso) => { const m = parseInt(String(iso || '').slice(5, 7), 10); return (m >= 1 && m <= 12) ? m : 0; };
  const _z12  = () => [0,0,0,0,0,0,0,0,0,0,0,0];

  /* ⚠ UNE COMMANDE ANNULÉE N'EST PAS UNE VENTE. C'est le seul filtre appliqué,
     et il est le même que celui de l'écran Impôt (`_impotOrders`) : deux
     assiettes différentes pour la même année donneraient deux revenus
     différents sur deux écrans, et c'est ce genre d'écart qui fait perdre
     confiance dans TOUS les chiffres, y compris les bons. */
  const estVente = (o) => !!o && o.status !== 'cancelled';

  /* ══ LE CŒUR DU RÉSULTAT — PUR, SANS DOM, SANS BASE ══════════════════════
     Il reçoit TOUT ce dont il a besoin ; il ne va rien chercher. C'est ce qui
     permet au banc de lui servir six commandes fabriquées et de vérifier les
     totaux au cent près.

     `donnees` = {
       annee            : 2026,
       commandes        : [...]  // déjà filtrées sur l'année
       remboursements   : [...]  // déjà filtrés sur l'année
       depenses         : [...]  // { category, amount, date, tps, tvq }
       coutParProduit   : { <productId>: coutAcquisition }
       fraisPaiement    : 0      // frais réels retenus par l'encaisseur
     }

     ⚠ LES DÉPENSES SONT PASSÉES BRUTES, PAS DÉJÀ TOTALISÉES. Le moteur doit
     pouvoir les répartir par MOIS ; une somme annuelle ne se redécoupe pas. */
  const resultatCoeur = (donnees) => {
    const d = donnees || {};
    /* ⚠ ON JETTE LES ENTRÉES VIDES AVANT DE COMPTER, et ce n'est pas de la
       prudence décorative : le banc a fait tomber tout le rapport avec UN seul
       `null` dans la liste des remboursements. Une exception ici ne vide pas la
       ligne fautive — elle vide l'écran entier, et l'utilisateur voit « Erreur
       inattendue » là où il attendait ses chiffres de l'année. Une donnée sale
       doit coûter sa propre ligne, jamais le rapport. */
    const commandes = (d.commandes || []).filter(estVente);
    const rembours  = (d.remboursements || []).filter(Boolean);
    const depenses  = (d.depenses || []).filter(Boolean);
    const couts     = d.coutParProduit || {};

    // ── 1. REVENUS ─────────────────────────────────────────────────────────
    let ventesBrutes = 0, rabais = 0, livraison = 0;
    commandes.forEach(o => {
      ventesBrutes += _n(o.subtotal);
      rabais       += rabaisDe(o);
      livraison    += _n(o.shippingCost);
    });

    /* ⚠⚠ LES RETOURS SE DÉDUISENT DU REVENU, ET C'EST NEUF. Le T2125 et le
       TP-80 actuels ne les soustraient NULLE PART : ils lisent les commandes et
       ignorent la table des remboursements. Une année avec beaucoup de retours
       y apparaît donc plus rentable qu'elle ne l'a été — et c'est le genre
       d'erreur qui se paie à la vérification, pas à la lecture.
       ⚠ On prend `subtotal` (marchandise, hors taxes) et `shippingRefund`
       séparément : les taxes remboursées ne sont pas une charge, elles
       retournent au fisc et se règlent dans la remise TPS/TVQ. */
    let retoursMarchandise = 0, retoursLivraison = 0;
    rembours.forEach(r => {
      retoursMarchandise += _n(r.subtotal);
      retoursLivraison   += _n(r.shippingRefund);
    });

    const ventesNettes = ventesBrutes - rabais - retoursMarchandise;
    const revenuTotal  = ventesNettes + livraison - retoursLivraison;

    // ── 2. COÛT DES MARCHANDISES VENDUES ───────────────────────────────────
    /* ⚠⚠ CALCULÉ SUR LES UNITÉS RÉELLEMENT VENDUES, PAS PAR L'INVENTAIRE. La
       méthode fiscale (stock d'ouverture + achats − stock de clôture) suppose
       un inventaire compté à deux dates ; le T2125 actuel laisse d'ailleurs la
       ligne 8519 en blanc, « À calculer ». Ici on multiplie chaque article
       vendu par son coût d'acquisition : c'est la seule méthode qui donne une
       MARGE PAR MOIS, et la marge par mois est ce qu'il a demandé.

       ⚠ ET ON COMPTE CE QU'ON NE SAIT PAS. Un produit sans `acquisitionCost`
       n'a pas un coût de zéro : il a un coût INCONNU, et le traiter comme zéro
       gonfle la marge en silence. On recense donc les unités sans coût pour que
       l'écran puisse dire « marge incomplète : 14 unités sans coût connu »
       plutôt que d'afficher un beau chiffre faux. */
    let coutMarchandises = 0, unitesVendues = 0, unitesSansCout = 0;
    const sansCoutNoms = new Set();
    const _passerItems = (items, signe) => {
      (items || []).forEach(it => {
        const q = _n(it.quantity) || 0;
        const c = couts[it.productId];
        unitesVendues += signe * q;
        if (c === undefined || c === null || !isFinite(parseFloat(c))) {
          if (signe > 0) { unitesSansCout += q; sansCoutNoms.add(String(it.name || it.productId || '?')); }
          return;
        }
        coutMarchandises += signe * q * _n(c);
      });
    };
    commandes.forEach(o => _passerItems(o.items, +1));
    /* ⚠ LA MARCHANDISE RENDUE RETIRE SON COÛT. Sans ça, une commande retournée
       laisserait son coût dans les charges alors que l'article est revenu sur
       la tablette : la marge de l'année baisserait pour une vente qui n'a pas
       eu lieu. */
    rembours.forEach(r => _passerItems(r.items, -1));

    // ── 3. CHARGES ─────────────────────────────────────────────────────────
    /* ⚠⚠ « ACHATS DE MARCHANDISE » EST ÉCARTÉ DES CHARGES, ET C'EST VOULU.
       La catégorie `stock` des Dépenses sert à remplir la ligne 8320 du T2125,
       qui fait partie du COÛT DES MARCHANDISES, pas des dépenses d'exploitation.
       Comme le coût des marchandises est déjà calculé ci-dessus par les unités
       vendues, additionner les deux compterait la même marchandise deux fois —
       une fois à l'achat, une fois à la vente. Elle est donc sortie des charges
       et rendue À PART (`achatsMarchandise`), pour que l'écran puisse la
       montrer sans la faire entrer dans le résultat. */
    const CAT_STOCK = 'stock';
    const parCategorie = {};
    const depensesMois = _z12();
    let depensesExploitation = 0, achatsMarchandise = 0, tpsPayee = 0, tvqPayee = 0;
    /* ⚠ MÊME RÈGLE QUE LE GRAND LIVRE (2026-10-11, phase C) : seule la part ADMISSIBLE de la taxe se récupère
       (Expenses.tpsAdmissible / tvqAdmissible : repas 50 %, part d'affaires, usage mixte, catégorie sans taxe
       récupérable) ; le reste fait partie du coût. Sans cela, le résultat et le grand livre divergeraient. */
    const _adm = (e) => {
      try {
        if (typeof Expenses !== 'undefined' && Expenses.tpsAdmissible && Expenses.tvqAdmissible) {
          return [Math.min(_n(e.tps), _n(Expenses.tpsAdmissible(e))), Math.min(_n(e.tvq), _n(Expenses.tvqAdmissible(e)))];
        }
      } catch (x) {}
      return _taxeNonRecup(e) ? [0, 0] : [_n(e.tps), _n(e.tvq)];
    };
    depenses.forEach(e => {
      const m = _mois(e.date);
      const [aTps, aTvq] = _adm(e);
      const montant = _n(e.amount) + (_n(e.tps) - aTps) + (_n(e.tvq) - aTvq);
      tpsPayee += aTps; tvqPayee += aTvq;
      if (e.category === CAT_STOCK) { achatsMarchandise += montant; return; }
      depensesExploitation += montant;
      parCategorie[e.category || 'autre'] = (parCategorie[e.category || 'autre'] || 0) + montant;
      if (m) depensesMois[m - 1] += montant;
    });

    const fraisPaiement = _n(d.fraisPaiement);
    const chargesTotal  = depensesExploitation + fraisPaiement;

    // ── 4. RÉSULTAT ────────────────────────────────────────────────────────
    const margeBrute  = revenuTotal - coutMarchandises;
    const resultatNet = margeBrute - chargesTotal;

    // ── 5. LA RÉPARTITION PAR MOIS ─────────────────────────────────────────
    /* Douze cases, toujours douze, même sur une année vide : un tableau qui
       change de longueur selon les données oblige chaque lecteur à se défendre,
       et un seul oubli dessine un graphique décalé d'un mois. */
    const revenuMois = _z12(), coutMois = _z12(), venteMois = _z12();
    const nbMois = _z12();
    commandes.forEach(o => {
      const m = _mois(o.createdAt); if (!m) return;
      venteMois[m - 1]  += venteNetteDe(o);
      revenuMois[m - 1] += venteNetteDe(o) + _n(o.shippingCost);
      nbMois[m - 1]     += 1;
      (o.items || []).forEach(it => {
        const c = couts[it.productId];
        if (c === undefined || c === null || !isFinite(parseFloat(c))) return;
        coutMois[m - 1] += (_n(it.quantity) || 0) * _n(c);
      });
    });
    rembours.forEach(r => {
      const m = _mois(r.createdAt); if (!m) return;
      venteMois[m - 1]  -= _n(r.subtotal);
      revenuMois[m - 1] -= _n(r.subtotal) + _n(r.shippingRefund);
      (r.items || []).forEach(it => {
        const c = couts[it.productId];
        if (c === undefined || c === null || !isFinite(parseFloat(c))) return;
        coutMois[m - 1] -= (_n(it.quantity) || 0) * _n(c);
      });
    });

    const mois = [];
    for (let i = 0; i < 12; i++) {
      mois.push({
        mois: i + 1,
        commandes: nbMois[i],
        ventesNettes: _r2(venteMois[i]),
        revenu: _r2(revenuMois[i]),
        coutMarchandises: _r2(coutMois[i]),
        margeBrute: _r2(revenuMois[i] - coutMois[i]),
        depenses: _r2(depensesMois[i]),
        resultat: _r2(revenuMois[i] - coutMois[i] - depensesMois[i]),
      });
    }

    return {
      annee: d.annee || null,
      nbCommandes: commandes.length,
      nbRemboursements: rembours.length,
      // Revenus
      ventesBrutes: _r2(ventesBrutes),
      rabais: _r2(rabais),
      retoursMarchandise: _r2(retoursMarchandise),
      ventesNettes: _r2(ventesNettes),
      livraison: _r2(livraison),
      retoursLivraison: _r2(retoursLivraison),
      revenuTotal: _r2(revenuTotal),
      // Coût des marchandises
      coutMarchandises: _r2(coutMarchandises),
      unitesVendues,
      unitesSansCout,
      produitsSansCout: [...sansCoutNoms].sort(),
      coutComplet: unitesSansCout === 0,
      margeBrute: _r2(margeBrute),
      margePct: revenuTotal > 0 ? _r2((margeBrute / revenuTotal) * 100) : null,
      // Charges
      depensesParCategorie: parCategorie,
      depensesExploitation: _r2(depensesExploitation),
      achatsMarchandise: _r2(achatsMarchandise),
      fraisPaiement: _r2(fraisPaiement),
      chargesTotal: _r2(chargesTotal),
      // Résultat
      resultatNet: _r2(resultatNet),
      // Taxes payées sur les achats (crédits) — pour la remise, pas pour le résultat
      tpsPayee: _r2(tpsPayee),
      tvqPayee: _r2(tvqPayee),
      mois,
    };
  };

  /* ══ LE BUDGET ════════════════════════════════════════════════════════════
     Forme retenue : par année, par POSTE, DOUZE montants mensuels.

     ⚠ POURQUOI DOUZE ET PAS UN. Un budget annuel unique ne répond pas à la
     seule question qu'on se pose vraiment en cours d'année : « est-ce que je
     suis en avance ou en retard, MAINTENANT ? » Avec un montant annuel on ne
     peut que comparer à un douzième théorique, ce qui est faux dès qu'un poste
     est saisonnier — et dans le vêtement, tout est saisonnier. Les douze cases
     permettent aussi la saisie facile : l'écran offre « répartir également »,
     qui remplit les douze d'un geste. L'inverse n'est pas vrai.

     Les postes sont les mêmes clés que les catégories de dépenses, plus deux
     postes de revenu — sinon on budgète les charges sans budgéter ce qui les
     paie, et le budget ne dit plus rien du résultat. */
  const POSTES_REVENU = [
    { cle: '_revenu',  label: 'Revenu (ventes nettes + livraison)', labelEn: 'Revenue (net sales + shipping)', sens: 'revenu' },
    { cle: '_cmv',     label: 'Coût des marchandises vendues',      labelEn: 'Cost of goods sold', sens: 'charge' },
  ];

  /* ══ LA LISTE DES POSTES, COMPOSÉE ICI ET ENVOYÉE À LA FENÊTRE ═══════════
     ⚠⚠ LES LIBELLÉS NE SONT PAS RECOPIÉS DANS LA FENÊTRE, et c'est le même
     choix que pour l'écran des Dépenses (qui reçoit déjà ses `categories` du
     site). Recopier les dix-huit catégories fiscales dans le fichier de la
     fenêtre créerait DEUX listes : le jour où une catégorie change de nom ou de
     ligne fiscale, le budget continuerait d'afficher l'ancienne, et l'écart
     serait calculé sur une clé qui ne correspond plus à rien qu'on voit.
     ⚠ SI `Expenses` MANQUE, ON REND QUAND MÊME LES POSTES DE REVENU : un budget
     amputé vaut mieux qu'un écran vide, et la fenêtre n'a pas à connaître le
     cas. */
  const postesDisponibles = () => {
    // `libelleEn` : pour l'affichage en anglais seulement — voir Expenses.CATS.
    const out = POSTES_REVENU.map(p => ({ cle: p.cle, libelle: p.label, libelleEn: p.labelEn || '', sens: p.sens }));
    const cats = (typeof Expenses !== 'undefined' && Expenses.CATS) ? Expenses.CATS : [];
    cats.forEach(c => {
      /* ⚠ « Achats de marchandise » NE SE BUDGÈTE PAS COMME UNE CHARGE : il est
         écarté des dépenses d'exploitation (voir resultatCoeur) et entre dans le
         coût des marchandises, qui a déjà son poste `_cmv`. L'offrir ici ferait
         budgéter la même marchandise deux fois. */
      if (c.key === 'stock') return;
      out.push({ cle: c.key, libelle: c.label, libelleEn: c.labelEn || '', sens: 'charge', ligne: c.line });
    });
    return out;
  };

  const _budgetTout = () => { try { return JSON.parse(localStorage.getItem(LS_BUDGET) || '{}') || {}; } catch (e) { return {}; } };

  /** Les douze montants d'un poste pour une année — toujours douze nombres. */
  const _douze = (v) => {
    const out = _z12();
    if (Array.isArray(v)) for (let i = 0; i < 12; i++) out[i] = _n(v[i]);
    else if (v != null) { const par = _n(v) / 12; for (let i = 0; i < 12; i++) out[i] = _r2(par); }
    return out;
  };

  const budgetLire = (annee) => {
    const tout = _budgetTout();
    const brut = tout[String(annee)] || {};
    const postes = {};
    Object.keys(brut).forEach(k => { postes[k] = _douze(brut[k]); });
    return { annee: +annee, postes };
  };

  /* ⚠ L'ÉCRITURE REMPLACE L'ANNÉE ENTIÈRE, et c'est plus sûr qu'une fusion :
     une fusion laisse vivre un poste qu'on croyait avoir effacé, et un budget
     qui garde une ligne fantôme fausse tous les écarts sans rien afficher
     d'anormal. Un poste absent de la saisie est un poste supprimé. */
  /* (2026-10-19, lot S2) PAR LE SERVEUR, UNE ANNÉE, SUR CE QUI A ÉTÉ AFFICHÉ : `avant` = les postes que
     l'écran a montrés (par défaut, ceux du miroir local). Le serveur refuse (budget_modifie) si l'année a
     changé ailleurs, et l'écriture d'une année ne touche plus aux autres. Le miroir local n'est mis à jour
     qu'APRÈS le oui du serveur. Rend { ok, budget } ou { ok:false, motif, courant? }. */
  const budgetEcrire = async (annee, postes, avant) => {
    const propre = {};
    Object.keys(postes || {}).forEach(k => {
      const douze = _douze(postes[k]);
      if (douze.some(v => v !== 0)) propre[k] = douze;
    });
    if (typeof TursoDB === 'undefined' || !TursoDB.budgetEcrire) {
      // Sans couche nuage (banc, poste hors ligne) : la copie locale, comme avant.
      const tout = _budgetTout();
      if (Object.keys(propre).length) tout[String(annee)] = propre; else delete tout[String(annee)];
      localStorage.setItem(LS_BUDGET, JSON.stringify(tout));
      return { ok: true, budget: budgetLire(annee), local: true };
    }
    const av = (avant && typeof avant === 'object') ? avant : budgetLire(annee).postes;
    let r;
    try { r = await TursoDB.budgetEcrire(+annee, propre, av); }
    catch (e) {
      const m = String((e && e.message) || e);
      return { ok: false, motif: /budget_modifie/.test(m) ? 'concurrence' : 'nuage', detail: m };
    }
    if (!r || !r.ok) return { ok: false, motif: (r && r.error === 'budget_modifie') ? 'concurrence' : 'nuage', courant: r && r.courant };
    try { TursoDB.setLocalOnly(LS_BUDGET, r.budgets || {}); } catch (e) {}
    return { ok: true, budget: budgetLire(annee) };
  };

  const budgetAnnees = () => Object.keys(_budgetTout()).filter(a => /^\d{4}$/.test(a)).sort((a, b) => b - a);

  /* ══ PRÉVU CONTRE RÉEL ════════════════════════════════════════════════════
     ⚠⚠ LE SIGNE DE L'ÉCART DÉPEND DU POSTE, ET C'EST TOUT L'INTÉRÊT. Dépenser
     500 $ de moins que prévu en publicité est une BONNE nouvelle ; encaisser
     500 $ de moins que prévu en ventes est une MAUVAISE. Un tableau qui peint
     les deux de la même couleur parce que « l'écart est négatif » ne sert à
     rien — il faut relire chaque ligne pour savoir si elle est bonne. D'où
     `favorable`, calculé ici une fois, plutôt que dans chaque écran.

     `jusquAuMois` limite la comparaison aux mois écoulés : comparer douze mois
     de budget à quatre mois de réel annonce une catastrophe tous les printemps. */
  const budgetEcart = (resultat, budget, jusquAuMois) => {
    const b = (budget && budget.postes) || {};
    const jusqu = Math.max(1, Math.min(12, parseInt(jusquAuMois, 10) || 12));
    const _somme = (arr) => arr.slice(0, jusqu).reduce((s, v) => s + _n(v), 0);

    const reelPoste = {};
    // Revenu et CMV, mois par mois, pour pouvoir couper au même endroit.
    reelPoste._revenu = (resultat.mois || []).map(m => m.revenu);
    reelPoste._cmv    = (resultat.mois || []).map(m => m.coutMarchandises);

    const lignes = [];
    const _pousser = (cle, label, sens, reelDouze, reelAnnuel) => {
      const prevu = _somme(_douze(b[cle]));
      const reel  = reelDouze ? _somme(reelDouze) : _n(reelAnnuel);
      const ecart = reel - prevu;
      lignes.push({
        cle, label, sens,
        prevu: _r2(prevu), reel: _r2(reel), ecart: _r2(ecart),
        ecartPct: prevu !== 0 ? _r2((ecart / Math.abs(prevu)) * 100) : null,
        /* Un poste sans budget n'est ni favorable ni défavorable : il n'est pas
           budgété. Le dire (`null`) évite de peindre en rouge une ligne que
           personne n'a jamais prévue. */
        favorable: prevu === 0 ? null : (sens === 'revenu' ? ecart >= 0 : ecart <= 0),
        budgete: prevu !== 0,
      });
    };

    POSTES_REVENU.forEach(p => _pousser(p.cle, p.label, p.sens, reelPoste[p.cle], 0));

    /* Les postes de dépense : on prend l'union du budget et du réel, sinon un
       poste dépensé mais non budgété (le cas qui mérite le plus d'être vu)
       n'apparaîtrait nulle part. */
    const cats = new Set([
      ...Object.keys(b).filter(k => k.charAt(0) !== '_'),
      ...Object.keys(resultat.depensesParCategorie || {}),
    ]);
    /* Le libellé lisible du poste, quand on le connaît : une ligne de budget
       qui dit « pub » au lieu de « Publicité » oblige à traduire de tête. */
    const libelles = {};
    postesDisponibles().forEach(p => { libelles[p.cle] = p.libelle; });
    [...cats].sort().forEach(cle => {
      /* ⚠ LE RÉEL D'UNE CATÉGORIE EST ANNUEL ICI, faute de détail mensuel par
         catégorie dans le résultat. Quand `jusquAuMois` coupe l'année, le prévu
         est coupé et le réel ne l'est pas : la comparaison serait boiteuse. On
         le déclare donc `partiel` pour que l'écran le dise au lieu de laisser
         croire à un dépassement. */
      const reel = _n((resultat.depensesParCategorie || {})[cle]);
      _pousser(cle, libelles[cle] || cle, 'charge', null, reel);
      lignes[lignes.length - 1].partiel = jusqu < 12;
    });

    const totPrevu = lignes.filter(l => l.sens === 'charge').reduce((s, l) => s + l.prevu, 0);
    const totReel  = lignes.filter(l => l.sens === 'charge').reduce((s, l) => s + l.reel, 0);
    return {
      jusquAuMois: jusqu,
      lignes,
      chargesPrevu: _r2(totPrevu),
      chargesReel: _r2(totReel),
      chargesEcart: _r2(totReel - totPrevu),
      aucunBudget: !lignes.some(l => l.budgete),
    };
  };

  /* ══ LA COMPARAISON PLURIANNUELLE ════════════════════════════════════════
     Sa demande porte deux mots qui se ressemblent et ne sont pas la même chose :
     « des résultats pour les années demandées » (plusieurs années côte à côte)
     et « consulter les données des années précédentes » (une année passée,
     seule). Le moteur rend les deux d'un coup : une liste de résultats, plus
     les variations d'une année à la suivante.

     ⚠ LA VARIATION SE CALCULE SUR LES ANNÉES TRIÉES, pas sur l'ordre où on les
     a demandées. Sinon demander « 2026, 2024 » annoncerait une chute de 2026 à
     2024, ce qui ne veut rien dire. */
  const comparer = (resultats) => {
    const tri = [...(resultats || [])].filter(Boolean).sort((a, b) => (a.annee || 0) - (b.annee || 0));
    const CHAMPS = ['revenuTotal', 'ventesNettes', 'coutMarchandises', 'margeBrute',
                    'depensesExploitation', 'chargesTotal', 'resultatNet', 'nbCommandes'];
    const variations = [];
    for (let i = 1; i < tri.length; i++) {
      const av = tri[i - 1], ap = tri[i], v = { de: av.annee, a: ap.annee, champs: {} };
      CHAMPS.forEach(c => {
        const d = _n(ap[c]) - _n(av[c]);
        v.champs[c] = { avant: _n(av[c]), apres: _n(ap[c]), ecart: _r2(d),
                        pct: _n(av[c]) !== 0 ? _r2((d / Math.abs(_n(av[c]))) * 100) : null };
      });
      variations.push(v);
    }
    const cumul = {};
    CHAMPS.forEach(c => { cumul[c] = _r2(tri.reduce((s, r) => s + _n(r[c]), 0)); });
    return { annees: tri.map(r => r.annee), resultats: tri, variations, cumul, champs: CHAMPS };
  };

  /* ══ LA COLLECTE — LE SEUL ENDROIT QUI TOUCHE À LA BASE ══════════════════
     ⚠ ELLE NE CALCULE RIEN. Tout ce qui ressemble à une addition est au-dessus,
     dans le cœur pur. Si un jour un chiffre est faux, il n'y a qu'un fichier à
     relire — et il s'éprouve sans navigateur. */
  const _coutParProduit = () => {
    const out = {};
    if (typeof DB === 'undefined' || !DB.getProducts) return out;
    DB.getProducts().forEach(p => {
      const c = parseFloat(p.acquisitionCost);
      if (isFinite(c) && c > 0) out[p.id] = c;
    });
    return out;
  };

  const _assiette = (annee) => {
    const an = String(annee);
    const commandes = (typeof DB !== 'undefined' && DB.getOrders)
      ? DB.getOrders().filter(o => _an(o.createdAt) === an) : [];
    const remboursements = (typeof DB !== 'undefined' && DB.getRefunds)
      ? DB.getRefunds().filter(r => _an(r.createdAt) === an) : [];
    const depenses = (typeof Expenses !== 'undefined' && Expenses.getExpensesByYear)
      ? Expenses.getExpensesByYear(an) : [];
    /* ⚠ LES FRAIS D'ENCAISSEMENT VIENNENT D'UN CACHE, ET PEUVENT MANQUER.
       `getSquareSummary` rend `null` quand rien n'a été rapatrié pour l'année :
       ce n'est PAS zéro frais, c'est « on ne sait pas ». On le dit au lieu de
       poser 0, sinon le résultat net paraît meilleur qu'il n'est. */
    const sq = (typeof Payments !== 'undefined' && Payments.getSquareSummary)
      ? Payments.getSquareSummary(+annee) : null;
    return {
      annee: +annee, commandes, remboursements, depenses,
      coutParProduit: _coutParProduit(),
      fraisPaiement: sq ? sq.fees : 0,
      fraisConnus: !!sq,
    };
  };

  /** Le résultat d'UNE année, données comprises. */
  const resultat = (annee) => {
    const a = _assiette(annee);
    const r = resultatCoeur(a);
    r.fraisConnus = a.fraisConnus;
    return r;
  };

  /** Les années pour lesquelles il existe quelque chose à montrer. */
  const anneesDisponibles = () => {
    const ys = new Set();
    if (typeof DB !== 'undefined' && DB.getOrders)  DB.getOrders().forEach(o => { const a = _an(o.createdAt); if (/^\d{4}$/.test(a)) ys.add(a); });
    if (typeof DB !== 'undefined' && DB.getRefunds) DB.getRefunds().forEach(r => { const a = _an(r.createdAt); if (/^\d{4}$/.test(a)) ys.add(a); });
    if (typeof Expenses !== 'undefined' && Expenses.getExpenses) Expenses.getExpenses().forEach(e => { const a = _an(e.date); if (/^\d{4}$/.test(a)) ys.add(a); });
    budgetAnnees().forEach(a => ys.add(a));
    ys.add(String(new Date().getFullYear()));
    return [...ys].map(Number).sort((a, b) => b - a);
  };

  /* ══ LE CŒUR DU RAPPORT — CE QUE LA FENÊTRE DEMANDE ══════════════════════
     Une seule porte : on donne des années, on reçoit tout. La fenêtre n'a ni
     addition ni règle de gestion à connaître.

     ⚠ ELLE REND AUSSI CE QU'ELLE NE SAIT PAS (`avertissements`) : unités sans
     coût d'acquisition, frais d'encaissement non rapatriés, absence de budget.
     Un rapport muet sur ses trous se lit comme un rapport complet. */
  const rapportCoeur = (demande) => {
    const q = demande || {};
    let annees = Array.isArray(q.annees) ? q.annees.map(Number).filter(a => a >= 2000 && a <= 2100) : [];
    if (!annees.length) annees = [new Date().getFullYear()];
    annees = [...new Set(annees)].sort((a, b) => a - b);
    /* ⚠ UN PLAFOND, PARCE QU'UNE DEMANDE PEUT VENIR D'UN CHAMP DE SAISIE. Dix
       exercices, c'est déjà plus que ce qu'un commerce de détail possède. */
    if (annees.length > 10) annees = annees.slice(-10);

    const resultats = annees.map(a => resultat(a));
    const comp = comparer(resultats);

    const moisCourant = (() => {
      const maint = new Date();
      const derniere = annees[annees.length - 1];
      return derniere === maint.getFullYear() ? (maint.getMonth() + 1) : 12;
    })();
    const budget = budgetLire(annees[annees.length - 1]);
    const ecart  = budgetEcart(resultats[resultats.length - 1], budget, moisCourant);

    const avertissements = [];
    resultats.forEach(r => {
      if (r.unitesSansCout > 0) avertissements.push({
        code: 'cout-inconnu', annee: r.annee, nombre: r.unitesSansCout,
        produits: r.produitsSansCout.slice(0, 8) });
      if (!r.fraisConnus) avertissements.push({ code: 'frais-inconnus', annee: r.annee });
    });
    if (ecart.aucunBudget) avertissements.push({ code: 'aucun-budget', annee: annees[annees.length - 1] });

    return {
      ok: true,
      annees, resultats,
      comparaison: comp,
      budget, ecart, moisCourant,
      postes: postesDisponibles(),
      avertissements,
      /* ⚠ LA LIMITE DE LA PHASE 1, RENDUE AVEC LES CHIFFRES ET NON ÉCRITE EN
         DUR DANS LA FENÊTRE : ainsi elle ne peut pas être oubliée à l'écran. */
      limite: 'apports-prets-amortissement-paie-absents',
    };
  };

  return {
    // la pièce commune du rabais — appelée par l'Impôt, le grand livre, l'état de compte
    rabaisDe, venteNetteDe, estVente,
    // le calcul
    resultatCoeur, resultat, comparer, anneesDisponibles,
    // le budget
    POSTES_REVENU, postesDisponibles, budgetLire, budgetEcrire, budgetEcart, budgetAnnees,
    // la porte unique de la fenêtre
    rapportCoeur,
  };
};
