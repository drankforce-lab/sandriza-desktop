'use strict';
/* ══ VEHICULES.JS — GÉNÉRÉ depuis assets/js/vehicules.js par tools/moteur-porter.js : NE PAS MODIFIER ICI ══
   Le corps est celui du site, mot pour mot ; ses dépendances (Expenses, Staff, TursoDB, localStorage, Date, Math) viennent du moteur. */
module.exports = function creer(env) {
  const { Expenses, Staff, TursoDB, localStorage, Date, Math } = env;
  const LS_V = 'elg_vehicules';
  const LS_D = 'elg_deplacements';
  const LS_C = 'elg_veh_changements';
  const CFG = { [LS_V]: 'vehicules', [LS_D]: 'deplacements', [LS_C]: 'veh_changements' };

  /* Les types de dépense d'un véhicule. `entiere` : déductible à 100 % (pas de
     répartition) — stationnement et péages d'un déplacement d'affaires. */
  const TYPES = [
    { cle: 'essence',        nom: 'Essence / recharge',              en: 'Fuel / charging' },
    { cle: 'entretien',      nom: 'Entretien (huile, pneus, lavage)', en: 'Maintenance (oil, tires, washing)' },
    { cle: 'reparations',    nom: 'Réparations',                     en: 'Repairs' },
    { cle: 'assurance',      nom: 'Assurance',                       en: 'Insurance' },
    { cle: 'immatriculation',nom: 'Immatriculation et permis',       en: 'Registration and licence' },
    { cle: 'interets',       nom: 'Intérêts sur le prêt auto',       en: 'Car loan interest' },
    { cle: 'location',       nom: 'Location (crédit-bail)',          en: 'Leasing' },
    { cle: 'stationnement',  nom: 'Stationnement (affaires)',        en: 'Parking (business)', entiere: true },
    { cle: 'peage',          nom: 'Péages (affaires)',               en: 'Tolls (business)', entiere: true },
    { cle: 'autre',          nom: 'Autre frais de véhicule',         en: 'Other vehicle expense' },
  ];
  const TYPE_MAP = Object.fromEntries(TYPES.map((t) => [t.cle, t]));

  const RAISONS = [
    { cle: 'fournisseur', nom: 'Visite fournisseur',          en: 'Supplier visit' },
    { cle: 'livraison',   nom: 'Livraison à un client',       en: 'Customer delivery' },
    { cle: 'poste',       nom: 'Bureau de poste / transporteur', en: 'Post office / carrier' },
    { cle: 'achats',      nom: 'Achats pour l’entreprise',    en: 'Business purchases' },
    { cle: 'banque',      nom: 'Banque',                      en: 'Bank' },
    { cle: 'evenement',   nom: 'Salon, marché, événement',    en: 'Fair, market, event' },
    { cle: 'photos',      nom: 'Séance photo',                en: 'Photo shoot' },
    { cle: 'client',      nom: 'Rencontre client',            en: 'Client meeting' },
    { cle: 'autre',       nom: 'Autre raison d’affaires',     en: 'Other business purpose' },
  ];

  const _lire = (k, defaut) => {
    try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? defaut : v; }
    catch (e) { return defaut; }
  };
  const _r2 = (n) => Math.round((parseFloat(n) || 0) * 100) / 100;
  const _km = (n) => { const v = parseFloat(n); return isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : null; };
  const _an = (d) => String(d || '').slice(0, 4);
  const _uid = (p) => p + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);

  const _liste = (k) => { const v = _lire(k, []); return Array.isArray(v) ? v : []; };
  const getVehicules = () => _liste(LS_V);
  const getChangements = () => _liste(LS_C);
  const getDeplacements = () => _liste(LS_D);
  const getVehicule = (id) => getVehicules().find((v) => v.id === id) || null;

  /* ── L'ODOMÈTRE D'UNE ANNÉE ──────────────────────────────────────────────
     `odometres[AAAA] = { debut, fin }`. Le DÉBUT d'une année se met à jour tout
     seul : s'il n'est pas saisi, c'est la FIN de l'année précédente (ou le
     début d'année suivant le retrait). La FIN se lit, dans l'ordre : la fin
     saisie ; le début saisi de l'année suivante (le même relevé) ; l'odomètre
     au retrait du véhicule s'il a été retiré cette année-là.
     Rend { debut, fin, km, source:{debut,fin}, manque:[…] }. */
  const odometreAnnee = (v, annee) => {
    const A = String(annee);
    const o = (v && v.odometres) || {};
    const lu = (y, champ) => { const x = o[String(y)]; return x ? _km(x[champ]) : null; };
    let debut = lu(A, 'debut'), sd = debut != null ? 'saisi' : '';
    if (debut == null) { const f = lu(+A - 1, 'fin'); if (f != null) { debut = f; sd = 'fin ' + (+A - 1); } }
    if (debut == null && v && _an(v.acquisLe) === A && _km(v.odometreAcquis) != null) { debut = _km(v.odometreAcquis); sd = 'acquisition'; }
    let fin = lu(A, 'fin'), sf = fin != null ? 'saisi' : '';
    if (fin == null) { const d2 = lu(+A + 1, 'debut'); if (d2 != null) { fin = d2; sf = 'début ' + (+A + 1); } }
    if (fin == null && v && _an(v.retireLe) === A && _km(v.odometreRetrait) != null) { fin = _km(v.odometreRetrait); sf = 'retrait'; }
    const manque = [];
    if (debut == null) manque.push('debut');
    if (fin == null) manque.push('fin');
    let km = (debut != null && fin != null) ? Math.round((fin - debut) * 10) / 10 : null;
    if (km != null && km < 0) { manque.push('incoherent'); km = null; }
    const auto = { debut: !!(o[A] && o[A].debutAuto && sd === 'saisi'), fin: !!(o[A] && o[A].finAuto && sf === 'saisi') };
    return { debut, fin, km, source: { debut: auto.debut ? 'auto' : sd, fin: auto.fin ? 'auto' : sf }, auto, manque };
  };

  /* Le véhicule était-il en service cette année-là ? */
  const enService = (v, annee) => {
    const A = String(annee);
    if (v.acquisLe && _an(v.acquisLe) > A) return false;
    if (v.retireLe && _an(v.retireLe) < A) return false;
    return true;
  };

  const kmAffaires = (vehiculeId, annee) => getDeplacements()
    .filter((d) => d.vehiculeId === vehiculeId && _an(d.date) === String(annee))
    .reduce((s, d) => s + (_km(d.km) || 0), 0);

  /* ── LA PART D'AFFAIRES D'UN VÉHICULE POUR UNE ANNÉE ─────────────────────
     `null` quand elle n'est pas établie (pas d'odomètre complet, ou km totaux
     nuls). Plafonnée à 1 : des km d'affaires au-delà des km totaux sont une
     saisie à corriger, et le bilan le signale. */
  const partAffaires = (vehiculeId, annee) => {
    const v = getVehicule(vehiculeId);
    if (!v) return null;
    const o = odometreAnnee(v, annee);
    if (o.km == null || o.km <= 0) return null;
    return Math.min(1, kmAffaires(vehiculeId, annee) / o.km);
  };

  /* ── LA PART D'UNE DÉPENSE (lue par expenses.js pour les formulaires) ──────
     Rend { facteur, etablie, raison }. Une dépense qui n'est pas « vehicule »
     vaut 1. Stationnement et péage : 1. Sinon la part du véhicule rattaché ; à
     défaut de rattachement, la part GLOBALE de l'année (tous véhicules) — et si
     rien n'est établi, 1 avec `etablie:false` (voir l'en-tête). */
  const partGlobale = (annee) => {
    let tot = 0, aff = 0;
    getVehicules().filter((v) => enService(v, annee)).forEach((v) => {
      const o = odometreAnnee(v, annee);
      if (o.km != null && o.km > 0) { tot += o.km; aff += kmAffaires(v.id, annee); }
    });
    return tot > 0 ? Math.min(1, aff / tot) : null;
  };
  const partDepense = (e) => {
    if (!e || e.category !== 'vehicule') return { facteur: 1, etablie: true, raison: 'hors-vehicule' };
    const t = TYPE_MAP[e.typeVehicule] || null;
    if (t && t.entiere) return { facteur: 1, etablie: true, raison: 'entiere' };
    const annee = _an(e.date);
    if (e.vehiculeId) {
      const p = partAffaires(e.vehiculeId, annee);
      // Tableaux B (intérêts) et C (location) : le plafond d'une voiture de tourisme.
      let plafond = 1;
      const v = getVehicule(e.vehiculeId);
      if (v && (e.typeVehicule === 'interets' || e.typeVehicule === 'location')) {
        const t = tableauxBC(v, annee);
        const x = e.typeVehicule === 'interets' ? t.b : t.c;
        if (x) plafond = x.rapport;
      }
      return p == null ? { facteur: plafond, etablie: false, raison: 'odometre', plafond }
                       : { facteur: p * plafond, etablie: true, raison: 'vehicule', plafond };
    }
    const g = partGlobale(annee);
    return g == null ? { facteur: 1, etablie: false, raison: getVehicules().length ? 'non-rattachee' : 'aucun-registre' }
                     : { facteur: g, etablie: true, raison: 'globale' };
  };



  /* ══ TABLEAUX B ET C DE LA T2125 / DU TP-80 (2026-10-02) ═════════════════
     Sa demande : « vérifie les catégories A et B des dépenses de véhicule au
     niveau du Québec ». Le TABLEAU A (frais du véhicule × part d'affaires) est
     le registre lui-même. Pour une VOITURE DE TOURISME, deux plafonds s'ajoutent :
       • TABLEAU B — intérêts admissibles : le moindre des intérêts payés et de
         (plafond mensuel × jours de l'année où le prêt courait ÷ 30) ; le plafond
         est celui de l'année du prêt (ici : la date d'acquisition).
       • TABLEAU C — location admissible : le moindre de
           A. les loyers payés dans l'année,
           B. plafond mensuel × jours de bail dans l'année ÷ 30 (année du bail),
           C. loyers × plafond 10.1 ÷ (85 % × le plus élevé du prix de détail
              suggéré et du plafond ÷ 85 %).
         ⚠ Simplifications dites : montants AVANT taxes (le guide les compte
         taxes comprises des deux côtés, le rapport est le même) ; les intérêts
         réputés sur un dépôt remboursable de plus de 1 000 $ ne sont pas déduits.
     Le plafond se traduit en un RAPPORT (admis ÷ payé) appliqué à chaque dépense
     d'intérêts ou de location du véhicule — la ligne 9281, les CTI/RTI et le
     bilan lisent donc le même chiffre. Un camion, une camionnette (pas une voiture
     de tourisme) n'a pas ces plafonds. */
  const _jours = (v, an) => {
    const A = String(an);
    const d0 = (v.acquisLe && _an(v.acquisLe) === A) ? v.acquisLe : A + '-01-01';
    const d1 = (v.retireLe && _an(v.retireLe) === A) ? v.retireLe : A + '-12-31';
    if (v.acquisLe && _an(v.acquisLe) > A) return 0;
    if (v.retireLe && _an(v.retireLe) < A) return 0;
    return Math.max(0, Math.round((new Date(d1 + 'T12:00:00') - new Date(d0 + 'T12:00:00')) / 86400000) + 1);
  };
  // Les dépenses : celles passées, sinon le module Dépenses, sinon la liste locale (même clé).
  const _toutesDepenses = () => ((typeof Expenses !== 'undefined' && Expenses.getExpenses) ? Expenses.getExpenses() : _lire('elg_expenses', []));
  const _depensesDe = (vehiculeId, annee, depenses) => (depenses || _toutesDepenses())
    .filter((e) => e && e.category === 'vehicule' && e.vehiculeId === vehiculeId && _an(e.date) === String(annee));
  const tableauxBC = (v, annee, depenses) => {
    const A = parseInt(annee, 10);
    const mes = _depensesDe(v.id, A, depenses);
    const som = (type) => mes.filter((e) => e.typeVehicule === type).reduce((s2, e) => s2 + (parseFloat(e.amount) || 0), 0);
    const tourisme = v.tourisme !== false;
    const jours = _jours(v, A);
    const anRef = parseInt(_an(v.acquisLe || v.miseEnService || ''), 10) || A;
    const out = { tourisme, jours, b: null, c: null };
    const interets = som('interets');
    if (tourisme && interets > 0) {
      const p = plafondMensuel(T_INTERETS, anRef);
      const plafond = Math.round(p.montant * jours / 30 * 100) / 100;
      out.b = { paye: _r2(interets), plafondMensuel: p.montant, aConfirmer: p.aConfirmer, plafond, admis: _r2(Math.min(interets, plafond)) };
      out.b.rapport = interets > 0 ? out.b.admis / interets : 1;
    }
    const loyers = som('location');
    if (tourisme && loyers > 0) {
      const p = plafondMensuel(T_LOCATION, anRef);
      const B = Math.round(p.montant * jours / 30 * 100) / 100;
      const plaf101 = _table(T_101, Math.min(anRef, DERNIERE_ANNEE_SURE));
      const pds = _num(v.prixDetailSuggere);
      const C = pds ? Math.round(loyers * plaf101 / (0.85 * Math.max(pds, plaf101 / 0.85)) * 100) / 100 : null;
      const admis = Math.min(loyers, B, C == null ? Infinity : C);
      out.c = { paye: _r2(loyers), plafondMensuel: p.montant, aConfirmer: p.aConfirmer, plafondB: B, plafondC: C,
        prixDetailSuggere: pds, admis: _r2(admis) };
      out.c.rapport = loyers > 0 ? out.c.admis / loyers : 1;
    }
    return out;
  };
  /* Le dernier odomètre connu d'un véhicule : sert à préremplir le départ du
     prochain déplacement (sa demande du 2026-10-02 : « si tu as déjà la valeur de
     départ, déduis-la simplement »). Le plus grand relevé : arrivée d'un
     déplacement, odomètre d'une année, acquisition. */
  const dernierOdometre = (vehiculeId) => {
    const v = getVehicule(vehiculeId);
    if (!v) return null;
    let m = _km(v.odometreAcquis);
    const prendre = (x) => { const k = _km(x); if (k != null && (m == null || k > m)) m = k; };
    Object.values(v.odometres || {}).forEach((o) => { prendre(o && o.debut); prendre(o && o.fin); });
    getDeplacements().filter((d) => d.vehiculeId === vehiculeId).forEach((d) => prendre(d.odoFin));
    return m;
  };
  /* Les relevés DATÉS d'un véhicule (2026-10-06) : la fenêtre en tire le départ d'un trajet À SA
     DATE — un trajet antidaté prenait le plus grand relevé, venu de l'avenir, et gonflait l'odomètre. */
  const relevesOdometre = (vehiculeId) => {
    const v = getVehicule(vehiculeId);
    if (!v) return [];
    const out = [];
    const mettre = (d, x) => { const k = _km(x); if (k != null && d) out.push([String(d).slice(0, 10), k]); };
    mettre(v.acquisLe, v.odometreAcquis);
    Object.keys(v.odometres || {}).forEach((y) => { const o = v.odometres[y] || {}; mettre(y + '-01-01', o.debut); mettre(y + '-12-31', o.fin); });
    getDeplacements().filter((d) => d.vehiculeId === vehiculeId).forEach((d) => mettre(d.date, d.odoFin));
    return out.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]));
  };
  /* ══ LA DPA DU VÉHICULE (déduction pour amortissement) — 2026-10-02 ══════════
     Sa demande : « oui, ajoute la DPA du véhicule ». Règles de l'ARC (guide
     T4002, chapitre 4 ; catégories 10, 10.1 et 54) et de Revenu Québec (TP-80) :

     • COÛT EN CAPITAL = prix avant taxes + taxes NON récupérées (la part de TPS/TVQ
       qui n'a pas été demandée en CTI/RTI).
     • CATÉGORIE 10.1 — voiture de tourisme dont le prix avant taxes dépasse le
       PLAFOND de l'année d'acquisition : le coût est ramené au plafond (et les
       taxes en proportion). Une catégorie PAR véhicule, sans récupération ni perte
       finale ; l'année de la vente, la moitié de la DPA normale.
     • CATÉGORIE 54 — véhicule zéro émission (choix du contribuable) : plafond
       propre, première année bonifiée.
     • CATÉGORIE 10 — sinon (voiture sous le plafond, camionnette, véhicule qui
       n'est pas une voiture de tourisme).
     • TAUX : 30 % dégressif sur la FNACC.
     • PREMIÈRE ANNÉE, selon l'année de MISE EN SERVICE (incitatif à
       l'investissement accéléré, puis son retrait progressif) :
         10 / 10.1 : avant le 21 nov. 2018 → ½ (demi-année) ; 2019–2023 → × 1,5 ;
                     2024–2027 → × 1 (sans demi-année) ; 2028 et après → ½.
         54        : 2019–2023 → 100 % du coût ; 2024–2025 → 75 % ;
                     2026–2027 → 55 % ; 2028 et après → 30 % × ½.
     • LA FNACC BAISSE DE LA DPA ENTIÈRE ; on ne DÉDUIT que la part d'affaires de
       l'année (registre des déplacements). Une part non établie vaut 1 et se
       signale, comme pour les dépenses.
     • VENTE (date de retrait + prix de vente) — catégories 10 et 54, ici une
       catégorie par véhicule : FNACC − min(prix, coût) ; négatif = RÉCUPÉRATION
       (un revenu), positif = PERTE FINALE (une déduction).
     • LOCATION : pas de DPA (les loyers sont des frais de véhicule).
     ⚠ LES PLAFONDS CHANGENT CHAQUE ANNÉE. Ceux d'ici sont ceux que je connais avec
       certitude ; au-delà, l'année est marquée « à confirmer » et le plafond se
       saisit sur la fiche du véhicule (`plafondDpa`), qui fait foi. */
  /* Les plafonds des voitures de tourisme, par année d'ACQUISITION (DPA), de
     PRÊT (intérêts, tableau B) ou de BAIL (location, tableau C). 2025 et 2026 :
     communiqué officiel des Finances Canada (janvier 2026 : 10.1 passe de
     38 000 $ à 39 000 $ ; 54 reste à 61 000 $ ; location 1 100 $/mois ; intérêts
     350 $/mois). Revenu Québec applique les mêmes plafonds au TP-80.
     ⚠ Au-delà de 2026 : le dernier connu, marqué « à confirmer ». */
  const _table = (t, an) => { const ks = Object.keys(t).map(Number).sort((a, b) => a - b); let v = null; ks.forEach((k) => { if (an >= k) v = t[k]; }); return v; };
  const T_101 = { 2001: 30000, 2022: 34000, 2023: 36000, 2024: 37000, 2025: 38000, 2026: 39000 };
  const T_54  = { 2019: 55000, 2022: 59000, 2023: 61000 };
  const T_INTERETS = { 2001: 300, 2024: 350 };                  // $ par mois (tableau B)
  const T_LOCATION = { 2001: 800, 2022: 900, 2023: 950, 2024: 1050, 2025: 1100 };   // $ par mois (tableau C)
  const DERNIERE_ANNEE_SURE = 2026;
  const PLAFOND_101 = (an) => (an <= DERNIERE_ANNEE_SURE ? _table(T_101, an) : null);
  const PLAFOND_54  = (an) => (an < 2019 ? null : an <= DERNIERE_ANNEE_SURE ? _table(T_54, an) : null);
  const DERNIER_101 = 39000, DERNIER_54 = 61000;   // repli « à confirmer » au-delà de 2026
  const plafondMensuel = (table, an) => ({ montant: _table(table, Math.min(an, DERNIERE_ANNEE_SURE)), aConfirmer: an > DERNIERE_ANNEE_SURE });
  const TAUX = 0.30;

  const _num = (n) => { const v = parseFloat(n); return isFinite(v) && v >= 0 ? Math.round(v * 100) / 100 : null; };
  const _miseEnService = (v) => _date(v.miseEnService) || _date(v.acquisLe) || '';

  /* Le plafond qui s'applique au véhicule, et s'il est sûr. */
  const plafondDpa = (v, classe) => {
    const an = parseInt(_an(_miseEnService(v)), 10);
    const saisi = _num(v.plafondDpa);
    if (saisi != null && saisi > 0) return { montant: saisi, source: 'saisi', aConfirmer: false };
    if (!an) return { montant: null, source: '', aConfirmer: true };
    const t = classe === '54' ? PLAFOND_54(an) : PLAFOND_101(an);
    if (t != null) return { montant: t, source: 'table', aConfirmer: false };
    return { montant: classe === '54' ? DERNIER_54 : DERNIER_101, source: 'dernier-connu', aConfirmer: true };
  };

  /* La catégorie : celle choisie, sinon déduite (zéro émission → 54 ; voiture de
     tourisme au-dessus du plafond → 10.1 ; sinon 10). */
  const classeDpa = (v) => {
    if (['10', '10.1', '54'].indexOf(String(v.classeDpa || '')) >= 0) return String(v.classeDpa);
    if (v.zeroEmission) return '54';
    if (v.tourisme !== false) {
      const p = plafondDpa(v, '10.1');
      const prix = _num(v.prixAvantTaxes);
      if (p.montant != null && prix != null && prix > p.montant) return '10.1';
    }
    return '10';
  };

  const _facteurPremiereAnnee = (classe, miseEnService) => {
    const an = parseInt(_an(miseEnService), 10);
    if (classe === '54') {
      if (an >= 2019 && an <= 2023) return { taux: 1, regle: 'IIA 100 %' };
      if (an >= 2024 && an <= 2025) return { taux: 0.75, regle: 'IIA 75 %' };
      if (an >= 2026 && an <= 2027) return { taux: 0.55, regle: 'IIA 55 %' };
      return { taux: TAUX * 0.5, regle: 'demi-année' };
    }
    if (miseEnService < '2018-11-21') return { taux: TAUX * 0.5, regle: 'demi-année' };
    if (an <= 2023) return { taux: TAUX * 1.5, regle: 'IIA × 1,5' };
    if (an <= 2027) return { taux: TAUX, regle: 'sans demi-année' };
    return { taux: TAUX * 0.5, regle: 'demi-année' };
  };

  /* ── LA DPA D'UN VÉHICULE, ANNÉE PAR ANNÉE ───────────────────────────────
     De l'année de mise en service jusqu'à `jusqua` (ou l'année de la vente).
     Rend { applicable, raison, classe, plafond, cout, lignes:[…] }. */
  const dpaCoeur = (v, jusqua) => {
    if (!v) return { applicable: false, raison: 'introuvable', lignes: [] };
    if (v.modeAcquisition === 'location') return { applicable: false, raison: 'location', lignes: [] };
    const mes = _miseEnService(v);
    const prix = _num(v.prixAvantTaxes);
    if (!mes || prix == null || prix <= 0) return { applicable: false, raison: 'cout-manquant', lignes: [] };
    const classe = classeDpa(v);
    const taxes = _num(v.taxesNonRecuperees) || 0;
    let cout = prix + taxes, plafond = null;
    if (classe === '10.1' || classe === '54') {
      plafond = plafondDpa(v, classe);
      if (plafond.montant != null && prix > plafond.montant) {
        cout = plafond.montant + taxes * (plafond.montant / prix);   // taxes ramenées en proportion
      }
    }
    cout = Math.round(cout * 100) / 100;
    const an0 = parseInt(_an(mes), 10);
    const anFin = Math.min(parseInt(jusqua, 10) || an0, v.retireLe ? parseInt(_an(v.retireLe), 10) : 9999);
    const pv = _num(v.prixDisposition);
    const premiere = _facteurPremiereAnnee(classe, mes);
    const lignes = [];
    let fnacc = 0;
    for (let an = an0; an <= anFin; an++) {
      const debut = fnacc;
      const ajout = an === an0 ? cout : 0;
      const vendu = !!(v.retireLe && parseInt(_an(v.retireLe), 10) === an);
      let dpaMax, regle, recuperation = 0, perteFinale = 0;
      if (vendu && classe !== '10.1') {
        // Catégories 10 / 54 (une par véhicule ici) : pas de DPA l'année de la vente.
        const reste = debut + ajout - Math.min(pv != null ? pv : 0, cout);
        dpaMax = 0; regle = 'vente';
        if (reste < 0) recuperation = Math.round(-reste * 100) / 100;
        else perteFinale = Math.round(reste * 100) / 100;
      } else if (vendu) {
        // 10.1 : la moitié de la DPA normale, s'il était là à la fin de l'année d'avant.
        dpaMax = an === an0 ? 0 : TAUX * debut * 0.5; regle = 'vente 10.1 (½)';
      } else if (an === an0) {
        dpaMax = premiere.taux * ajout; regle = premiere.regle;
      } else {
        dpaMax = TAUX * debut; regle = '30 %';
      }
      dpaMax = Math.round(dpaMax * 100) / 100;
      const voulu = v.dpaDemandee && v.dpaDemandee[String(an)] != null ? _num(v.dpaDemandee[String(an)]) : null;
      const dpa = voulu != null ? Math.min(voulu, dpaMax) : dpaMax;
      const part = partAffaires(v.id, an);
      const facteur = part == null ? 1 : part;
      const fin = vendu ? 0 : Math.round((debut + ajout - dpa) * 100) / 100;
      lignes.push({ annee: an, fnaccDebut: Math.round(debut * 100) / 100, ajout, dpaMax, dpaDemandee: dpa,
        reduite: voulu != null && voulu < dpaMax, regle, part, partEtablie: part != null,
        deductible: Math.round(dpa * facteur * 100) / 100,
        recuperation: Math.round(recuperation * facteur * 100) / 100,
        perteFinale: Math.round(perteFinale * facteur * 100) / 100, fnaccFin: fin, vendu });
      fnacc = fin;
    }
    return { applicable: true, classe, plafond, cout, miseEnService: mes, lignes };
  };
  const dpaAnnee = (v, annee) => {
    const d = dpaCoeur(v, annee);
    const l = (d.lignes || []).find((x) => x.annee === parseInt(annee, 10)) || null;
    return { applicable: d.applicable, raison: d.raison || '', classe: d.classe || '', plafond: d.plafond || null,
      cout: d.cout || 0, miseEnService: d.miseEnService || '', ligne: l };
  };


  /* ══ LA CLÔTURE DES ODOMÈTRES AU 31 DÉCEMBRE, 23 H 59 (2026-10-02) ═══════════
     Sa demande : « au 31 décembre à 23 h 59, tu mets la valeur de l'odomètre de
     chaque véhicule comme sortie, et tu places la nouvelle valeur comme entrée
     pour l'année suivante, de manière automatique ».
     ⚠ L'application peut être fermée à 23 h 59 : la clôture est donc RATTRAPABLE
     et IDEMPOTENTE. Dès qu'une année est terminée (à la vérification des rappels,
     toutes les 15 minutes, ou à l'ouverture de la fenêtre), chaque véhicule en
     service cette année-là dont la FIN n'est pas saisie reçoit le dernier relevé
     DATÉ AU PLUS TARD LE 31 DÉCEMBRE (arrivée d'un déplacement, début d'année,
     acquisition) — exactement la valeur qu'on aurait lue à 23 h 59, puisque les
     relevés de janvier ne comptent pas. Le début de l'année suivante reçoit la
     même valeur. Les deux portent `finAuto` / `debutAuto` : l'écran le dit, et
     une saisie à la main efface la marque.
     ⚠ Un véhicule sans aucun relevé n'est pas clôturé : on n'invente pas un
     compteur — le bilan dit « odomètre de fin manquant ». */
  const dernierOdometreAu = (vehiculeId, dateLimite) => {
    const v = getVehicule(vehiculeId);
    if (!v) return null;
    const L = String(dateLimite);
    const anL = parseInt(L.slice(0, 4), 10);
    let m = (v.acquisLe && v.acquisLe <= L) ? _km(v.odometreAcquis) : null;
    const prendre = (x) => { const k = _km(x); if (k != null && (m == null || k > m)) m = k; };
    Object.keys(v.odometres || {}).forEach((y) => {
      const o = v.odometres[y] || {};
      if (+y <= anL) prendre(o.debut);          // le début d'une année est daté du 1er janvier
      if (+y < anL) prendre(o.fin);             // la fin, du 31 décembre de son année
    });
    getDeplacements().filter((d) => d.vehiculeId === vehiculeId && String(d.date || '') <= L).forEach((d) => prendre(d.odoFin));
    return m;
  };
  const cloturesAFaire = (auj) => {
    // ⚠ Date LOCALE (2026-10-06) : en UTC, la clôture partait le 31 décembre à 19 h, heure de l'Est.
    const _l = new Date(), _jl = _l.getFullYear() + '-' + String(_l.getMonth() + 1).padStart(2, '0') + '-' + String(_l.getDate()).padStart(2, '0');
    const A = String(auj || '').slice(0, 10) || _jl;
    const anCourant = parseInt(A.slice(0, 4), 10);
    const out = [];
    getVehicules().forEach((v) => {
      const debut = parseInt(_an(v.acquisLe || v.miseEnService || ''), 10) || anCourant - 1;
      for (let y = Math.max(debut, anCourant - 3); y < anCourant; y++) {
        if (!enService(v, y)) continue;
        if (v.retireLe && _an(v.retireLe) === String(y)) continue;      // l'année du retrait se ferme au retrait
        const o = (v.odometres || {})[String(y)] || {};
        /* ⚠ UNE FIN AUTOMATIQUE SE RÉAJUSTE (2026-10-06). Posée à la clôture, elle restait figée : un
           trajet du 31 au soir, ou oublié et saisi en janvier, la dépassait sans que rien ne bouge (km de
           l'année sous-comptés, part d'affaires faussée). Une fin tapée à la main, elle, ne bouge jamais. */
        if (_km(o.fin) != null) {
          if (!o.finAuto) continue;
          const reel = dernierOdometreAu(v.id, y + '-12-31');
          if (reel != null && reel > _km(o.fin)) out.push({ vehiculeId: v.id, annee: y, valeur: reel, reajuste: true });
          continue;
        }
        /* ⚠ Il faut un relevé DANS l'année (l'arrivée d'un déplacement) : sans lui,
           la « fin » serait le début ou l'acquisition, donc 0 km roulé — un faux
           chiffre. Le bilan continue alors de demander l'odomètre de fin. */
        const releveDansAnnee = getDeplacements().some((d) => d.vehiculeId === v.id && _an(d.date) === String(y) && _km(d.odoFin) != null);
        if (!releveDansAnnee) continue;
        const val = dernierOdometreAu(v.id, y + '-12-31');
        if (val == null) continue;
        out.push({ vehiculeId: v.id, annee: y, valeur: val });
      }
    });
    return out;
  };
  /* Applique les clôtures dues. Rend { ok, faites:[{vehiculeId, annee, valeur}] }.
     Sans droit d'écriture, ne fait rien (la prochaine session autorisée le fera). */
  const cloturerAnneesCoeur = async (auj) => {
    if (!_droit('edit')) return { ok: true, faites: [], raison: 'droit' };
    const faites = [];
    for (const c of cloturesAFaire(auj)) {
      const v = getVehicule(c.vehiculeId);
      if (!v) continue;
      /* (2026-10-19, lot S2) PAR LE SERVEUR, DEUX SOUS-CHAMPS SEULEMENT : la fin de l'année (si vide ou automatique)
         et le début de la suivante (idem). La fiche entière réécrite depuis ce poste écrasait un relevé tapé à
         la main ailleurs. Le miroir local prend la fiche que rend le serveur. */
      if (typeof TursoDB === 'undefined' || !TursoDB.vehiculeCloture) {
        // Sans couche nuage (banc, poste hors ligne) : la même règle, sur la copie locale.
        const o = { ...(v.odometres || {}) };
        const cur = { ...(o[String(c.annee)] || {}) };
        if (_km(cur.fin) != null && !cur.finAuto) continue;   // jamais une fin tapée à la main
        o[String(c.annee)] = { ...cur, fin: c.valeur, finAuto: true };
        const suiv = { ...(o[String(c.annee + 1)] || {}) };
        if (_km(suiv.debut) == null || suiv.debutAuto) { suiv.debut = c.valeur; suiv.debutAuto = true; }
        o[String(c.annee + 1)] = suiv;
        const rl = await _upsert(LS_V, 'veh_', { odometres: o }, v.id);
        if (rl.ok) faites.push(c);
        continue;
      }
      let r = null;
      try { r = await TursoDB.vehiculeCloture(v.id, c.annee, c.valeur); } catch (e) { r = null; }
      if (!r || !r.ok) continue;
      if (r.vehicule) {
        const arr = _liste(LS_V); const i = arr.findIndex((x) => x.id === v.id);
        if (i >= 0) { arr[i] = r.vehicule; _ecrireListe(LS_V, arr); }
      }
      if (!r.rien) faites.push(c);
    }
    return { ok: true, faites };
  };

  /* La DPA demandée pour une année : un montant MOINDRE que le maximum (on peut
     garder de la FNACC pour plus tard), ou `null` pour revenir au maximum. */
  const dpaDemandeeEcrireCoeur = async (vehiculeId, annee, montant) => {
    if (!_droit('edit')) return { ok: false, motif: 'droit' };
    const v = getVehicule(String(vehiculeId || ''));
    if (!v) return { ok: false, motif: 'introuvable' };
    const A = String(annee || '');
    if (!/^\d{4}$/.test(A)) return { ok: false, motif: 'annee' };
    const m = { ...(v.dpaDemandee || {}) };
    if (montant === null || montant === '') delete m[A];
    else {
      const x = _num(montant);
      if (x == null) return { ok: false, motif: 'montant' };
      const l = dpaAnnee(v, A).ligne;
      if (l && x > l.dpaMax) return { ok: false, motif: 'dpa-depasse', max: l.dpaMax };
      m[A] = x;
    }
    return _upsert(LS_V, 'veh_', { dpaDemandee: m }, v.id);
  };

  /* ── LE BILAN FISCAL D'UNE ANNÉE ─────────────────────────────────────────
     `depenses` : la liste des dépenses (Expenses.getExpenses()). Rend, par
     véhicule et au total : km, part, dépenses par type, déductible, CTI/RTI
     admissibles, et ce qui manque pour que le chiffre soit défendable. */
  const bilanCoeur = (annee, depenses) => {
    const A = String(annee);
    const dep = (depenses || []).filter((e) => e && e.category === 'vehicule' && _an(e.date) === A);
    const vs = getVehicules().filter((v) => enService(v, A));
    const ligne = (v) => {
      const o = v ? odometreAnnee(v, A) : { km: null, manque: [] };
      const aff = v ? kmAffaires(v.id, A) : 0;
      const mes = dep.filter((e) => (v ? e.vehiculeId === v.id : !e.vehiculeId));
      const parType = {};
      let total = 0, deductible = 0, tps = 0, tvq = 0, tpsAdm = 0, tvqAdm = 0;
      mes.forEach((e) => {
        const p = partDepense(e);
        const m = parseFloat(e.amount) || 0;
        const ty = TYPE_MAP[e.typeVehicule] ? e.typeVehicule : 'autre';
        parType[ty] = _r2((parType[ty] || 0) + m);
        total += m; deductible += m * p.facteur;
        tps += parseFloat(e.tps) || 0; tvq += parseFloat(e.tvq) || 0;
        tpsAdm += (parseFloat(e.tps) || 0) * p.facteur; tvqAdm += (parseFloat(e.tvq) || 0) * p.facteur;
      });
      const part = v ? partAffaires(v.id, A) : partGlobale(A);
      const manque = [];
      if (v) {
        o.manque.forEach((m) => manque.push(m === 'incoherent' ? 'odometre-incoherent' : 'odometre-' + m));
        if (o.km != null && aff > o.km) manque.push('km-affaires-depassent');
        if (!aff && mes.length) manque.push('aucun-deplacement');
      } else if (mes.length) manque.push('depenses-non-rattachees');
      const dpa = v ? dpaAnnee(v, A) : null;
      const tbc = v ? tableauxBC(v, A, depenses) : null;
      if (tbc && tbc.c && tbc.c.prixDetailSuggere == null) manque.push('location-pds');
      if (v && dpa && !dpa.applicable && dpa.raison === 'cout-manquant' && v.modeAcquisition !== 'location') manque.push('dpa-cout');
      if (dpa && dpa.plafond && dpa.plafond.aConfirmer) manque.push('dpa-plafond');
      return {
        tableaux: tbc,
        dpa: dpa ? { applicable: dpa.applicable, raison: dpa.raison, classe: dpa.classe, cout: dpa.cout,
          plafond: dpa.plafond, miseEnService: dpa.miseEnService,
          ligne: dpa.ligne } : null,
        id: v ? v.id : '', nom: v ? (v.nom || '') : '', kmTotal: o.km, kmAffaires: Math.round(aff * 10) / 10,
        kmPersonnels: o.km != null ? Math.max(0, Math.round((o.km - aff) * 10) / 10) : null,
        part, odometre: v ? { debut: o.debut, fin: o.fin, source: o.source } : null,
        depenses: { n: mes.length, total: _r2(total), parType },
        deductible: _r2(deductible), tps: _r2(tps), tvq: _r2(tvq), tpsAdmissible: _r2(tpsAdm), tvqAdmissible: _r2(tvqAdm),
        manque,
      };
    };
    const lignes = vs.map(ligne);
    if (dep.some((e) => !e.vehiculeId || !getVehicule(e.vehiculeId))) lignes.push(ligne(null));
    const som = (k) => _r2(lignes.reduce((s, l) => s + (l[k] || 0), 0));
    const somD = (k) => _r2(lignes.reduce((s, l) => s + (l.depenses[k] || 0), 0));
    const kmTot = lignes.reduce((s, l) => s + (l.kmTotal || 0), 0);
    const kmAff = lignes.reduce((s, l) => s + (l.kmAffaires || 0), 0);
    return {
      ok: true, annee: +A, vehicules: lignes,
      total: { kmTotal: Math.round(kmTot * 10) / 10, kmAffaires: Math.round(kmAff * 10) / 10,
        part: partGlobale(A), depenses: somD('total'), deductible: som('deductible'),
        tpsAdmissible: som('tpsAdmissible'), tvqAdmissible: som('tvqAdmissible'),
        nDeplacements: getDeplacements().filter((d) => _an(d.date) === A).length,
        // DPA (T2125 ligne 9936), récupération (un revenu) et perte finale (une déduction).
        dpaDeductible: _r2(lignes.reduce((s, l) => s + ((l.dpa && l.dpa.ligne) ? l.dpa.ligne.deductible : 0), 0)),
        recuperation: _r2(lignes.reduce((s, l) => s + ((l.dpa && l.dpa.ligne) ? l.dpa.ligne.recuperation : 0), 0)),
        perteFinale: _r2(lignes.reduce((s, l) => s + ((l.dpa && l.dpa.ligne) ? l.dpa.ligne.perteFinale : 0), 0)) },
      complet: lignes.every((l) => !l.manque.length),
    };
  };


  /* ══ LE CATALOGUE DES MARQUES ET MODÈLES (2026-10-02) ═══════════════════════
     Sa demande : « des modèles dans une liste déroulante, avec les marques
     associées, et un bouton pour mettre à jour la liste au besoin, pour que les
     nouveaux modèles de chaque année soient listés ».
     • Une LISTE DE BASE intégrée (marques courantes au Canada et leurs modèles
       usuels) : les menus servent dès le premier jour, même sans réseau.
     • Le bouton « Mettre à jour » interroge la NHTSA (vPIC, gratuit) pour une
       année de modèle, par vpic-proxy.php, et range le résultat dans la
       configuration `veh_catalogue` — partagée par tous les postes.
     • Le menu des modèles prend l'année du modèle saisie ; une année jamais mise
       à jour retombe sur la plus proche connue, puis sur la liste de base.
     ⚠ La liste ne ferme rien : « Autre… » laisse saisir une marque ou un modèle
       absent. */
  const CATALOGUE_BASE = {
    'Acura': ['ILX', 'Integra', 'MDX', 'RDX', 'TLX', 'ZDX'],
    'Audi': ['A3', 'A4', 'A5', 'A6', 'Q3', 'Q4 e-tron', 'Q5', 'Q7', 'Q8', 'e-tron GT'],
    'BMW': ['2 Series', '3 Series', '4 Series', '5 Series', 'i4', 'iX', 'X1', 'X3', 'X5', 'X7'],
    'Buick': ['Enclave', 'Encore GX', 'Envision', 'Envista'],
    'Cadillac': ['CT4', 'CT5', 'Escalade', 'Lyriq', 'XT4', 'XT5', 'XT6'],
    'Chevrolet': ['Blazer', 'Bolt EUV', 'Colorado', 'Equinox', 'Malibu', 'Silverado 1500', 'Silverado 2500HD', 'Suburban', 'Tahoe', 'Trailblazer', 'Traverse', 'Trax'],
    'Chrysler': ['300', 'Grand Caravan', 'Pacifica'],
    'Dodge': ['Charger', 'Durango', 'Hornet'],
    'Ford': ['Bronco', 'Bronco Sport', 'Edge', 'Escape', 'Expedition', 'Explorer', 'F-150', 'F-150 Lightning', 'Maverick', 'Mustang', 'Mustang Mach-E', 'Ranger', 'Transit', 'Transit Connect'],
    'Genesis': ['G70', 'G80', 'GV60', 'GV70', 'GV80'],
    'GMC': ['Acadia', 'Canyon', 'Hummer EV', 'Savana', 'Sierra 1500', 'Terrain', 'Yukon'],
    'Honda': ['Accord', 'Civic', 'CR-V', 'HR-V', 'Odyssey', 'Passport', 'Pilot', 'Prologue', 'Ridgeline'],
    'Hyundai': ['Elantra', 'Ioniq 5', 'Ioniq 6', 'Kona', 'Palisade', 'Santa Cruz', 'Santa Fe', 'Sonata', 'Tucson', 'Venue'],
    'Infiniti': ['Q50', 'QX50', 'QX55', 'QX60', 'QX80'],
    'Jeep': ['Cherokee', 'Compass', 'Gladiator', 'Grand Cherokee', 'Wagoneer', 'Wrangler'],
    'Kia': ['Carnival', 'EV6', 'EV9', 'Forte', 'K5', 'Niro', 'Seltos', 'Sorento', 'Soul', 'Sportage', 'Telluride'],
    'Land Rover': ['Defender', 'Discovery', 'Discovery Sport', 'Range Rover', 'Range Rover Evoque', 'Range Rover Sport', 'Range Rover Velar'],
    'Lexus': ['ES', 'IS', 'NX', 'RX', 'RZ', 'TX', 'UX'],
    'Lincoln': ['Aviator', 'Corsair', 'Nautilus', 'Navigator'],
    'Mazda': ['CX-30', 'CX-5', 'CX-50', 'CX-70', 'CX-90', 'Mazda3', 'MX-5 Miata'],
    'Mercedes-Benz': ['A-Class', 'C-Class', 'E-Class', 'EQB', 'EQE', 'EQS', 'GLA', 'GLB', 'GLC', 'GLE', 'GLS', 'Sprinter'],
    'MINI': ['Cooper', 'Countryman'],
    'Mitsubishi': ['Eclipse Cross', 'Mirage', 'Outlander', 'Outlander PHEV', 'RVR'],
    'Nissan': ['Altima', 'Ariya', 'Frontier', 'Kicks', 'Leaf', 'Murano', 'Pathfinder', 'Qashqai', 'Rogue', 'Sentra', 'Versa'],
    'Polestar': ['Polestar 2', 'Polestar 3'],
    'Porsche': ['911', 'Cayenne', 'Macan', 'Panamera', 'Taycan'],
    'Ram': ['1500', '2500', 'ProMaster', 'ProMaster City'],
    'Subaru': ['Ascent', 'BRZ', 'Crosstrek', 'Forester', 'Impreza', 'Outback', 'Solterra', 'WRX'],
    'Tesla': ['Cybertruck', 'Model 3', 'Model S', 'Model X', 'Model Y'],
    'Toyota': ['4Runner', 'bZ4X', 'Camry', 'Corolla', 'Corolla Cross', 'Grand Highlander', 'Highlander', 'Prius', 'RAV4', 'RAV4 Prime', 'Sequoia', 'Sienna', 'Tacoma', 'Tundra', 'Venza'],
    'Volkswagen': ['Atlas', 'Atlas Cross Sport', 'Golf GTI', 'ID.4', 'Jetta', 'Taos', 'Tiguan'],
    'Volvo': ['EX30', 'EX90', 'S60', 'V60', 'XC40', 'XC60', 'XC90'],
  };
  const LS_CAT = 'elg_veh_catalogue';
  const getCatalogue = () => { const c = _lire(LS_CAT, null); return (c && c.annees) ? c : { annees: {}, maj: '' }; };
  /* Les marques et modèles pour une année de modèle : l'année mise à jour, sinon
     la plus proche, sinon la liste de base. Rend { annee, source, marques:{…} }. */
  const catalogueAnnee = (anneeModele) => {
    const c = getCatalogue();
    const ans = Object.keys(c.annees || {}).filter((y) => /^\d{4}$/.test(y));
    const voulu = parseInt(anneeModele, 10);
    let an = '';
    if (voulu && c.annees[String(voulu)]) an = String(voulu);
    else if (ans.length) an = ans.sort((a, b) => Math.abs(a - (voulu || 9999)) - Math.abs(b - (voulu || 9999)))[0];
    const base = CATALOGUE_BASE;
    if (!an) return { annee: '', source: 'base', marques: base };
    // Les marques de la base restent présentes (une marque sans réponse ce jour-là ne disparaît pas).
    const fusion = { ...base };
    Object.keys(c.annees[an] || {}).forEach((m) => { fusion[m] = c.annees[an][m]; });
    return { annee: an, source: an === String(voulu) ? 'nhtsa' : 'nhtsa-proche', marques: fusion, maj: c.maj || '' };
  };
  /* Le bouton « Mettre à jour la liste » : une année de modèle à la fois, rangée
     dans `veh_catalogue` (configuration partagée). */
  const catalogueMajCoeur = async (anneeModele) => {
    if (!_droit('edit') && !_droit('add')) return { ok: false, motif: 'droit' };
    const an = parseInt(anneeModele, 10) || new Date().getFullYear();
    let j = null;
    try {
      const r = await fetch('vpic-proxy.php', { method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ annee: an }) });
      j = await r.json();
    } catch (e) { return { ok: false, motif: 'reseau' }; }
    if (!j || !j.ok) return { ok: false, motif: (j && j.motif) || 'indisponible' };
    const c = getCatalogue();
    c.annees = { ...(c.annees || {}), [String(an)]: j.marques || {} };
    c.maj = NOW();
    // ⚠ Au plus six années gardées : le catalogue voyage avec chaque chargement du personnel.
    // ⚠ L'année qu'on vient de chercher est TOUJOURS gardée (2026-10-06) : une année ancienne était
    // annoncée « à jour » puis jetée, faute d'être parmi les six plus récentes.
    const garder = [String(an)].concat(Object.keys(c.annees).filter((y) => y !== String(an)).sort().reverse().slice(0, 5));
    c.annees = Object.fromEntries(garder.map((y) => [y, c.annees[y]]));
    const txt = JSON.stringify(c);
    // Miroir local SANS déclencher la poussée automatique : la poussée, c'est la ligne suivante.
    try { if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) TursoDB.setLocalOnly(LS_CAT, c); else localStorage.setItem(LS_CAT, txt); }
    catch (e) { try { localStorage.setItem(LS_CAT, txt); } catch (e2) {} }
    if (typeof TursoDB !== 'undefined' && TursoDB.setConfig) {
      try { await TursoDB.setConfig('veh_catalogue', txt); } catch (e) { return { ok: false, motif: 'nuage' }; }
    }
    const n = Object.keys(j.marques || {}).reduce((s, m) => s + (j.marques[m] || []).length, 0);
    return { ok: true, annee: an, marques: Object.keys(j.marques || {}).length, modeles: n, echecs: j.echecs || [] };
  };

  /* ══ LES ÉCRITURES (cœurs sans DOM, appelés par la fenêtre via le pont) ═══
     ⚠ ENTRÉE PAR ENTRÉE, comme les dépenses : le miroir local d'abord (l'écran
     réagit tout de suite), puis l'entrée seule au serveur — et le verdict du
     serveur fait foi. Un refus du nuage se DIT : une saisie gardée « ici
     seulement » est une saisie perdue au prochain poste. */
  const NOW = () => new Date().toISOString();
  const _droit = (geste) => (typeof Staff === 'undefined' || !Staff.can) ? true : !!Staff.can('expenses:' + geste);
  const _ecrireListe = (k, arr) => {
    try {
      if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) TursoDB.setLocalOnly(k, arr);
      else localStorage.setItem(k, JSON.stringify(arr));
    } catch (e) { try { localStorage.setItem(k, JSON.stringify(arr)); } catch (e2) {} }
  };
  const _pousser = async (k, entree) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.configListUpsert) return true;
    try { return !!(await TursoDB.configListUpsert(CFG[k], entree)); } catch (e) { return false; }
  };
  const _oter = async (k, id) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.configListRemove) return true;
    try { return !!(await TursoDB.configListRemove(CFG[k], id)); } catch (e) { return false; }
  };
  const _upsert = async (k, prefixe, data, id) => {
    const arr = _liste(k);
    let e;
    if (id) {
      const i = arr.findIndex((x) => x.id === id);
      if (i < 0) return { ok: false, motif: 'introuvable' };
      e = { ...arr[i], ...data, updatedAt: NOW() };
      arr[i] = e;
    } else {
      e = { id: _uid(prefixe), createdAt: NOW(), updatedAt: NOW(), ...data };
      arr.push(e);
    }
    _ecrireListe(k, arr);
    const ok = await _pousser(k, e);
    return ok ? { ok: true, entree: e } : { ok: false, motif: 'nuage', entree: e };
  };
  const _date = (d) => { const x = String(d || '').slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(x) && !isNaN(new Date(x + 'T12:00:00')) ? x : ''; };
  const _txt = (t, n) => String(t == null ? '' : t).trim().slice(0, n || 120);

  /* Un véhicule. `odometreAcquis` : le compteur le jour où il entre au registre
     (sert de début d'année l'année de l'acquisition). */
  const vehiculeEcrireCoeur = async (saisie) => {
    const s = saisie || {};
    const id = String(s.id || '');
    if (!_droit(id ? 'edit' : 'add')) return { ok: false, motif: 'droit' };
    const nom = _txt(s.nom, 60);
    if (!nom) return { ok: false, motif: 'nom' };
    const acquisLe = _date(s.acquisLe), retireLe = _date(s.retireLe);
    if (acquisLe && retireLe && retireLe < acquisLe) return { ok: false, motif: 'dates' };
    const oa = _km(s.odometreAcquis), or = _km(s.odometreRetrait);
    if (oa != null && or != null && or < oa) return { ok: false, motif: 'odometre' };
    const data = { nom, marque: _txt(s.marque, 40), modele: _txt(s.modele, 40),
      annee: (/^\d{4}$/.test(String(s.annee || '')) ? String(s.annee) : ''), plaque: _txt(s.plaque, 12).toUpperCase(),
      acquisLe, odometreAcquis: oa, retireLe, odometreRetrait: or, notes: _txt(s.notes, 400),
      // La DPA (2026-10-02) : achat ou location, coût, catégorie, mise en service, vente.
      modeAcquisition: s.modeAcquisition === 'location' ? 'location' : 'achat',
      prixAvantTaxes: _num(s.prixAvantTaxes), taxesNonRecuperees: _num(s.taxesNonRecuperees),
      classeDpa: ['10', '10.1', '54'].indexOf(String(s.classeDpa || '')) >= 0 ? String(s.classeDpa) : '',
      tourisme: s.tourisme !== false, zeroEmission: !!s.zeroEmission,
      miseEnService: _date(s.miseEnService), prixDisposition: _num(s.prixDisposition),
      plafondDpa: _num(s.plafondDpa),
      // Tableau C : le prix de détail suggéré du fabricant (voiture louée).
      prixDetailSuggere: _num(s.prixDetailSuggere) };
    if (!id) data.odometres = {};
    return _upsert(LS_V, 'veh_', data, id);
  };

  /* L'odomètre d'une année : début et/ou fin. Un champ vide n'efface rien —
     `null` explicite efface. ⚠ Fin < début est REFUSÉ : un compteur ne recule pas. */
  const odometreEcrireCoeur = async (vehiculeId, annee, saisie) => {
    if (!_droit('edit')) return { ok: false, motif: 'droit' };
    const v = getVehicule(String(vehiculeId || ''));
    if (!v) return { ok: false, motif: 'introuvable' };
    const A = String(annee || '');
    if (!/^\d{4}$/.test(A)) return { ok: false, motif: 'annee' };
    const o = { ...(v.odometres || {}) };
    const cur = { ...(o[A] || {}) };
    const s = saisie || {};
    ['debut', 'fin'].forEach((c) => {
      if (!(c in s)) return;
      delete cur[c + 'Auto'];                 // saisi à la main : plus « automatique »
      if (s[c] === null || s[c] === '') { delete cur[c]; return; }
      const k = _km(s[c]);
      if (k != null) cur[c] = k;
    });
    if (cur.debut != null && cur.fin != null && cur.fin < cur.debut) return { ok: false, motif: 'odometre' };
    o[A] = cur;
    return _upsert(LS_V, 'veh_', { odometres: o }, v.id);
  };

  /* Retirer un véhicule du registre : seulement s'il n'a AUCUN déplacement et
     AUCUNE dépense — sinon on le met hors service (date de retrait), on ne
     l'efface pas : ses km et ses dépenses justifient des déductions passées. */
  const vehiculeSupprimerCoeur = async (id, depenses) => {
    if (!_droit('delete')) return { ok: false, motif: 'droit' };
    const v = getVehicule(String(id || ''));
    if (!v) return { ok: false, motif: 'introuvable' };
    const nD = getDeplacements().filter((d) => d.vehiculeId === v.id).length;
    const nE = (depenses || []).filter((e) => e && e.vehiculeId === v.id).length;
    if (nD || nE) return { ok: false, motif: 'utilise', deplacements: nD, depenses: nE };
    _ecrireListe(LS_V, getVehicules().filter((x) => x.id !== v.id));
    return (await _oter(LS_V, v.id)) ? { ok: true } : { ok: false, motif: 'nuage' };
  };

  /* Un déplacement. Les km se donnent soit directement (× 2 si aller-retour),
     soit par l'odomètre (fin − début), qui fait alors foi. */
  const deplacementEcrireCoeur = async (saisie) => {
    const s = saisie || {};
    const id = String(s.id || '');
    if (!_droit(id ? 'edit' : 'add')) return { ok: false, motif: 'droit' };
    const date = _date(s.date);
    if (!date) return { ok: false, motif: 'date' };
    const v = getVehicule(String(s.vehiculeId || ''));
    if (!v) return { ok: false, motif: 'vehicule' };
    if ((v.acquisLe && date < v.acquisLe) || (v.retireLe && date > v.retireLe)) return { ok: false, motif: 'hors-service' };
    const destination = _txt(s.destination, 120);
    if (!destination) return { ok: false, motif: 'destination' };
    const raison = RAISONS.some((r) => r.cle === s.raison) ? s.raison : '';
    const detail = _txt(s.detail, 200);
    if (!raison) return { ok: false, motif: 'raison' };
    if (raison === 'autre' && !detail) return { ok: false, motif: 'detail' };
    const od = _km(s.odoDebut), of = _km(s.odoFin);
    let km, allerRetour = !!s.allerRetour;
    if (od != null && of != null) {
      if (of <= od) return { ok: false, motif: 'odometre' };
      // L'odomètre fait foi pour les km ; « aller-retour » reste une information du registre.
      km = Math.round((of - od) * 10) / 10;
    } else {
      const k = _km(s.km);
      if (!(k > 0)) return { ok: false, motif: 'km' };
      km = Math.round(k * (allerRetour ? 2 : 1) * 10) / 10;
    }
    // ⚠ Plus de 2 000 km en un déplacement est une faute de frappe dans
    // l'immense majorité des cas (un zéro de trop) : on refuse, on ne devine pas.
    if (km > 2000) return { ok: false, motif: 'km-excessif' };
    const data = { date, vehiculeId: v.id, depart: _txt(s.depart, 120), destination, raison, detail,
      km, allerRetour, kmSaisis: (od != null && of != null) ? null : _km(s.km),
      odoDebut: od, odoFin: of, commande: _txt(s.commande, 40) };
    return _upsert(LS_D, 'dep_', data, id);
  };
  const deplacementSupprimerCoeur = async (id) => {
    if (!_droit('delete')) return { ok: false, motif: 'droit' };
    const d = getDeplacements().find((x) => x.id === String(id || ''));
    if (!d) return { ok: false, motif: 'introuvable' };
    _ecrireListe(LS_D, getDeplacements().filter((x) => x.id !== d.id));
    return (await _oter(LS_D, d.id)) ? { ok: true } : { ok: false, motif: 'nuage' };
  };

  /* ── UN CHANGEMENT DE VÉHICULE ───────────────────────────────────────────
     L'ancien sort du service ce jour-là (avec son odomètre), le nouveau y entre
     (avec le sien) : c'est ce qui borne les km de chacun pour l'année du
     changement. Le registre garde la trace du geste lui-même. */
  const changementEcrireCoeur = async (saisie) => {
    const s = saisie || {};
    if (!_droit('add')) return { ok: false, motif: 'droit' };
    const date = _date(s.date);
    if (!date) return { ok: false, motif: 'date' };
    const ancien = s.ancienId ? getVehicule(String(s.ancienId)) : null;
    const nouveau = s.nouveauId ? getVehicule(String(s.nouveauId)) : null;
    if (!ancien && !nouveau) return { ok: false, motif: 'vehicule' };
    if (ancien && nouveau && ancien.id === nouveau.id) return { ok: false, motif: 'meme' };
    const oa = _km(s.odoAncien), on = _km(s.odoNouveau);
    if (ancien && oa == null) return { ok: false, motif: 'odo-ancien' };
    if (nouveau && on == null) return { ok: false, motif: 'odo-nouveau' };
    if (ancien) {
      const r = await _upsert(LS_V, 'veh_', { retireLe: date, odometreRetrait: oa }, ancien.id);
      if (!r.ok) return r;
    }
    if (nouveau) {
      const r = await _upsert(LS_V, 'veh_', { acquisLe: date, odometreAcquis: on }, nouveau.id);
      if (!r.ok) return r;
    }
    return _upsert(LS_C, 'chg_', { date, ancienId: ancien ? ancien.id : '', odoAncien: oa,
      nouveauId: nouveau ? nouveau.id : '', odoNouveau: on, motif: _txt(s.motif, 200) }, '');
  };

  return { LS_V, LS_D, LS_C, CFG, TYPES, TYPE_MAP, RAISONS, getVehicules, getVehicule, getChangements, getDeplacements,
    odometreAnnee, enService, kmAffaires, partAffaires, partGlobale, partDepense, bilanCoeur,
    vehiculeEcrireCoeur, odometreEcrireCoeur, vehiculeSupprimerCoeur, deplacementEcrireCoeur, deplacementSupprimerCoeur,
    changementEcrireCoeur, dpaCoeur, dpaAnnee, classeDpa, plafondDpa, dpaDemandeeEcrireCoeur, tableauxBC, dernierOdometre, dernierOdometreAu, relevesOdometre, cloturesAFaire, cloturerAnneesCoeur, CATALOGUE_BASE, getCatalogue, catalogueAnnee, catalogueMajCoeur, _uid, _km, _r2 };
};
