'use strict';
/* ══ CONFORMITE.JS — GÉNÉRÉ depuis assets/js/conformite.js par tools/moteur-porter.js : NE PAS MODIFIER ICI ══
   Le corps est celui du site, mot pour mot ; ses dépendances (DB, TursoDB, localStorage) viennent du moteur. */
module.exports = function creer(env) {
  const { DB, TursoDB, localStorage } = env;

  /* ── LES FLUX DE RESPONSABILITÉ ÉLARGIE DU PRODUCTEUR ────────────────────
     Un « flux » est une famille de déchets pour laquelle celui qui met le
     produit sur le marché paie la fin de vie. Pour de la mode expédiée du
     Canada, deux comptent vraiment : l'EMBALLAGE (il part avec chaque colis,
     donc toujours) et le TEXTILE (le produit lui-même). Les deux autres ne
     concernent que des articles particuliers — et on ne les exige donc pas à
     l'aveugle : les exiger partout ferait crier le registre sur du commerce
     parfaitement régulier, et un contrôle qui crie finit désactivé. */
  const FLUX = {
    emballages: { fr: 'Emballages', en: 'Packaging' },
    textiles:   { fr: 'Textiles, linge et chaussures', en: 'Textiles, linen and footwear' },
    deee:       { fr: 'Équipements électriques (DEEE)', en: 'Electrical equipment (WEEE)' },
    piles:      { fr: 'Piles et accumulateurs', en: 'Batteries' },
  };

  /* Les 27 États membres. ⚠ Le Royaume-Uni n'y est PAS (il a ses propres
     règles depuis 2021), et la Norvège, l'Islande et le Liechtenstein non plus
     — l'EEE suit une partie du droit de l'Union, pas celui-ci. */
  const PAYS_UE = {
    AT: 'Autriche', BE: 'Belgique', BG: 'Bulgarie', CY: 'Chypre', CZ: 'Tchéquie',
    DE: 'Allemagne', DK: 'Danemark', EE: 'Estonie', ES: 'Espagne', FI: 'Finlande',
    FR: 'France', GR: 'Grèce', HR: 'Croatie', HU: 'Hongrie', IE: 'Irlande',
    IT: 'Italie', LT: 'Lituanie', LU: 'Luxembourg', LV: 'Lettonie', MT: 'Malte',
    NL: 'Pays-Bas', PL: 'Pologne', PT: 'Portugal', RO: 'Roumanie', SE: 'Suède',
    SI: 'Slovénie', SK: 'Slovaquie',
  };
  const estUE = (cc) => Object.prototype.hasOwnProperty.call(PAYS_UE, _cc(cc));

  const _cc = (c) => (c || '').toString().trim().toUpperCase();
  const _txt = (v) => (v === null || v === undefined) ? '' : String(v).trim();

  /* ══ LES EXIGENCES COMMUNES À TOUTE L'UNION ═══════════════════════════════
     Elles ne dépendent pas du pays : elles tiennent au fait de vendre à un
     consommateur de l'Union depuis un pays tiers.

     ⚠ `gravite` a deux valeurs, et l'écart entre elles est tout le sujet :
       • 'bloquant'  — sans cette pièce, l'offre elle-même est irrégulière. On
                       n'expédie pas. Ce n'est pas une prudence excessive :
                       c'est l'état du droit, et la sanction porte sur la mise
                       sur le marché, pas sur le colis.
       • 'avertir'   — la vente reste régulière, mais quelque chose doit être
                       DIT à la cliente avant qu'elle paie, ou confirmé par un
                       conseiller. On laisse passer et on le montre. */
  const EXIGENCES_UE = [
    {
      cle: 'gpsr',
      gravite: 'bloquant',
      fr: 'Personne responsable établie dans l\'Union',
      en: 'Responsible person established in the Union',
      base: 'Règlement (UE) 2023/988 sur la sécurité générale des produits, art. 16 — applicable depuis le 13 décembre 2024',
      pourquoi_fr: 'Aucun produit ne peut être offert à un consommateur de l\'Union si aucun opérateur économique établi dans l\'Union n\'en répond. Son nom et son adresse doivent accompagner l\'offre.',
      pourquoi_en: 'No product may be offered to a consumer in the Union unless an economic operator established in the Union is answerable for it. Its name and address must accompany the offer.',
      detenu: (reg) => !!(reg && reg.responsableUE && _txt(reg.responsableUE.nom) && _txt(reg.responsableUE.adresse)),
    },
    {
      cle: 'tva',
      gravite: 'avertir',
      fr: 'TVA à l\'importation : guichet IOSS, ou droits payables à la livraison',
      en: 'Import VAT: IOSS one-stop shop, or duties payable on delivery',
      base: 'Directive 2006/112/CE, art. 369l à 369x (régime d\'importation) — seuil de 150 € de valeur intrinsèque',
      pourquoi_fr: 'Sous 150 €, le guichet IOSS permet de percevoir la TVA à la caisse ; un vendeur établi hors de l\'Union doit alors passer par un intermédiaire établi dans l\'Union. Sans IOSS, la vente reste régulière mais la TVA et les frais de dédouanement sont réclamés au client À LA LIVRAISON — et cela doit lui être dit AVANT qu\'il paie.',
      pourquoi_en: 'Below EUR 150, the IOSS scheme allows VAT to be collected at checkout; a seller established outside the Union must then act through an intermediary established in the Union. Without IOSS the sale remains lawful, but VAT and clearance fees are charged to the customer ON DELIVERY — and they must be told BEFORE they pay.',
      detenu: (reg) => !!(reg && reg.ioss && _txt(reg.ioss.numero) && _txt(reg.ioss.intermediaire)),
    },
  ];

  /* ══ LES EXIGENCES PAR PAYS ═══════════════════════════════════════════════
     ⚠⚠ ON N'ENCODE QUE CE QU'ON PEUT NOMMER. Deux pays portent ici une
     exigence BLOQUANTE parce que leur texte l'écrit noir sur blanc et que la
     sanction est une interdiction de mise sur le marché, pas une amende
     rattrapable. Les vingt-cinq autres reçoivent un AVERTISSEMENT générique :
     ils ont presque tous une filière emballages, mais je ne sais pas la nommer
     pour chacun, et un faux numéro d'organisme est plus dangereux qu'une case
     vide — il donne l'impression qu'on a vérifié. */
  const EXIGENCES_PAYS = {
    DE: [
      {
        cle: 'de-verpackg',
        gravite: 'bloquant',
        flux: 'emballages',
        fr: 'Immatriculation LUCID (registre des emballages) et contrat avec un système dual',
        en: 'LUCID packaging register number and dual-system contract',
        base: 'Verpackungsgesetz (VerpackG), §9 (immatriculation) et §7 (participation à un système dual)',
        pourquoi_fr: 'Quiconque met pour la première fois des marchandises emballées sur le marché allemand doit être inscrit au registre LUCID AVANT la première expédition, et avoir confié ses emballages de vente à un système dual. Tant que ce n\'est pas fait, la distribution est interdite — ce n\'est pas une amende, c\'est une interdiction de vendre.',
        pourquoi_en: 'Anyone first placing packaged goods on the German market must be listed in the LUCID register BEFORE the first shipment and must have licensed its sales packaging with a dual system. Until then, distribution is prohibited — not a fine, a ban on selling.',
        champ: 'lucid',
      },
    ],
    FR: [
      {
        cle: 'fr-uin-emballages',
        gravite: 'bloquant',
        flux: 'emballages',
        fr: 'Identifiant unique (IDU) — filière emballages ménagers',
        en: 'Unique identifier (UIN) — household packaging stream',
        base: 'Code de l\'environnement, art. L541-10-13 — identifiant unique délivré par l\'ADEME, à communiquer au consommateur',
        pourquoi_fr: 'Un vendeur non établi en France doit désigner un mandataire, adhérer à un éco-organisme de la filière et publier l\'identifiant unique reçu. L\'identifiant doit être communiqué au client — il ne suffit pas de le détenir.',
        pourquoi_en: 'A seller not established in France must appoint an authorised representative, join an approved scheme for the stream, and publish the unique identifier it receives. The identifier must be communicated to the customer — holding it is not enough.',
        champ: 'idu',
      },
      {
        cle: 'fr-uin-textiles',
        gravite: 'bloquant',
        flux: 'textiles',
        fr: 'Identifiant unique (IDU) — filière textiles, linge et chaussures',
        en: 'Unique identifier (UIN) — textiles, household linen and footwear stream',
        base: 'Code de l\'environnement, art. L541-10-13 — filière TLC, identifiant distinct de celui des emballages',
        pourquoi_fr: 'La filière du textile est SÉPARÉE de celle de l\'emballage et donne un identifiant distinct. Vendre des vêtements en n\'ayant que l\'identifiant « emballages » laisse la moitié de l\'obligation à découvert — et c\'est la moitié qui porte sur la marchandise elle-même.',
        pourquoi_en: 'The textile stream is SEPARATE from packaging and yields its own identifier. Selling clothing while holding only the packaging identifier leaves half of the obligation uncovered — the half that bears on the goods themselves.',
        champ: 'idu',
      },
    ],
  };

  /* L'exigence générique des vingt-cinq autres. ⚠ ELLE N'EST PAS BLOQUANTE, et
     c'est un choix assumé : je ne sais pas nommer l'organisme de chacun, donc
     je ne peux pas dire à quelqu'un qu'il est en faute. Je peux dire que la
     question se pose. La différence entre les deux est exactement la
     différence entre un registre et une devinette. */
  const EXIGENCE_UE_GENERIQUE = {
    cle: 'ue-emballages-generique',
    gravite: 'avertir',
    flux: 'emballages',
    fr: 'Filière emballages du pays — à confirmer',
    en: 'National packaging scheme — to be confirmed',
    base: 'Directive 94/62/CE, art. 7 — chaque État membre organise sa propre filière ; les modalités et l\'organisme diffèrent',
    pourquoi_fr: 'Presque tous les États membres imposent une adhésion à une filière emballages, avec un organisme et un numéro propres. Le registre ne sait pas les nommer pour ce pays : la question doit être posée à un conseiller avant la première expédition régulière.',
    pourquoi_en: 'Almost every member state requires membership of a packaging scheme, with its own body and number. This register cannot name them for this country: ask an adviser before shipping there regularly.',
    champ: 'idu',
  };

  /* ══ LE REGISTRE ══════════════════════════════════════════════════════════
     Forme enregistrée (clé de configuration `conformite_intl`) :
     {
       responsableUE: { nom, adresse, courriel, telephone },
       ioss:          { numero, intermediaire },
       pays: {
         DE: { mandataire, notes, verifieLe,
               mandats: [ { flux, organisme, numero, valideJusqu } ],
               derogation: { active, motif, parQui, le } },
         …
       }
     }
     ⚠ `numero` porte l'identifiant QUEL QU'IL SOIT (LUCID, IDU, numéro
     d'éco-organisme). Un champ par pays aurait figé la forme du monde dans la
     nôtre — et il aurait fallu livrer une version pour chaque pays ajouté. */
  const REGISTRE_VIDE = () => ({
    responsableUE: { nom: '', adresse: '', courriel: '', telephone: '' },
    ioss: { numero: '', intermediaire: '', actif: false, tauxEUR: 0.66 },
    pays: {},
  });

  const normaliser = (reg) => {
    const r = REGISTRE_VIDE();
    if (!reg || typeof reg !== 'object') return r;
    const rue = reg.responsableUE || {};
    r.responsableUE = { nom: _txt(rue.nom), adresse: _txt(rue.adresse),
                        courriel: _txt(rue.courriel), telephone: _txt(rue.telephone) };
    const io = reg.ioss || {};
    // `actif` + `tauxEUR` (2026-10-07) : la perception de la TVA à la caisse, préparée ÉTEINTE.
    const tx = parseFloat(String(io.tauxEUR == null ? '' : io.tauxEUR).replace(',', '.'));
    r.ioss = { numero: _txt(io.numero), intermediaire: _txt(io.intermediaire),
               actif: !!io.actif, tauxEUR: (tx > 0 && tx < 5) ? tx : 0.66 };
    const src = (reg.pays && typeof reg.pays === 'object') ? reg.pays : {};
    Object.keys(src).forEach((k) => {
      const cc = _cc(k); if (!cc) return;
      const p = src[k] || {};
      const der = p.derogation || {};
      r.pays[cc] = {
        mandataire: _txt(p.mandataire),
        notes: _txt(p.notes),
        verifieLe: _txt(p.verifieLe),
        mandats: (Array.isArray(p.mandats) ? p.mandats : []).map((m) => ({
          flux: _txt(m && m.flux), organisme: _txt(m && m.organisme),
          numero: _txt(m && m.numero), valideJusqu: _txt(m && m.valideJusqu),
        })).filter((m) => m.flux || m.numero),
        derogation: {
          active: !!der.active, motif: _txt(der.motif),
          parQui: _txt(der.parQui), le: _txt(der.le),
        },
      };
    });
    return r;
  };

  /* Un mandat vaut-il pour ce flux ? ⚠ IL FAUT UN NUMÉRO, pas seulement une
     ligne. Une ligne créée puis laissée vide est la façon la plus naturelle de
     rendre un registre vert sans rien avoir fait — et c'est le seul genre de
     faute qu'un registre ne peut pas se permettre. */
  const _mandatPour = (p, flux) => (p && p.mandats || []).find(
    (m) => m.flux === flux && _txt(m.numero));

  /* Une date d'échéance dépassée ne vaut pas mieux qu'une case vide : une
     adhésion expirée est une adhésion absente. ⚠ On compare des chaînes
     AAAA-MM-JJ, jamais des objets Date construits à partir d'un texte libre —
     `new Date('2026-13-45')` ne lève rien et rend « Invalid Date », qui répond
     `false` à toutes les comparaisons, donc « pas expiré ». */
  const _AUJOURDHUI = () => {
    const d = new Date();
    const p = (n) => (n < 10 ? '0' : '') + n;
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  };
  const _expire = (iso, aujourdhui) => {
    const s = _txt(iso);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;   // pas de date lisible ⇒ pas d'expiration prouvée
    return s < (aujourdhui || _AUJOURDHUI());
  };

  /* ══ CE QUI MANQUE POUR UN PAYS ═══════════════════════════════════════════
     Rend la liste des obligations non satisfaites, chacune avec sa gravité et
     sa base légale. Une liste vide veut dire « rien ne s'oppose à l'expédition
     d'après ce que le registre détient » — et jamais « c'est conforme » : le
     registre ne sait que ce qu'on y a écrit. */
  const manquantsPour = (pays, registre, aujourdhui) => {
    const cc = _cc(pays);
    const reg = normaliser(registre);
    const jour = aujourdhui || _AUJOURDHUI();
    if (!cc || !estUE(cc)) return [];        // hors Union : ce registre ne dit rien
    const p = reg.pays[cc] || { mandats: [], derogation: {} };
    const out = [];

    EXIGENCES_UE.forEach((e) => {
      if (e.detenu(reg)) return;
      out.push({ cle: e.cle, gravite: e.gravite, flux: '', fr: e.fr, en: e.en,
                 base: e.base, pourquoi_fr: e.pourquoi_fr, pourquoi_en: e.pourquoi_en,
                 motif: 'absent' });
    });

    const propres = EXIGENCES_PAYS[cc] || [EXIGENCE_UE_GENERIQUE];
    propres.forEach((e) => {
      const m = _mandatPour(p, e.flux);
      if (!m) {
        out.push({ cle: e.cle, gravite: e.gravite, flux: e.flux, fr: e.fr, en: e.en,
                   base: e.base, pourquoi_fr: e.pourquoi_fr, pourquoi_en: e.pourquoi_en,
                   motif: 'absent' });
        return;
      }
      if (_expire(m.valideJusqu, jour)) {
        out.push({ cle: e.cle, gravite: e.gravite, flux: e.flux, fr: e.fr, en: e.en,
                   base: e.base, pourquoi_fr: e.pourquoi_fr, pourquoi_en: e.pourquoi_en,
                   motif: 'expire', valideJusqu: m.valideJusqu });
      }
    });

    return out;
  };

  /* ══ A-T-ON LE DROIT D'EXPÉDIER LÀ ? ══════════════════════════════════════
     LA question. ⚠ LA DÉROGATION EST UN GESTE ÉCRIT, PAS UN INTERRUPTEUR
     DISCRET : elle exige un motif et le nom de qui l'a posée, et elle reste
     visible partout où l'état du pays s'affiche. Un contournement anonyme
     serait l'exact contraire de ce registre — on ne saurait plus si une case
     verte vient d'une adhésion ou d'un haussement d'épaules. */
  const peutExpedier = (pays, registre, aujourdhui) => {
    const cc = _cc(pays);
    if (!cc || !estUE(cc)) return { ok: true, bloquants: [], derogation: false };
    const reg = normaliser(registre);
    const p = reg.pays[cc];
    const manque = manquantsPour(cc, reg, aujourdhui);
    const bloquants = manque.filter((m) => m.gravite === 'bloquant');
    const der = !!(p && p.derogation && p.derogation.active && _txt(p.derogation.motif));
    return {
      ok: bloquants.length === 0 || der,
      bloquants,
      avertissements: manque.filter((m) => m.gravite === 'avertir'),
      derogation: der,
      derogationMotif: der ? p.derogation.motif : '',
    };
  };

  /* Les pays de l'Union qu'il faut RETIRER de la caisse. ⚠ Retirer le pays du
     choix vaut mieux qu'un refus au moment de payer : on ne fait pas remplir
     une adresse pour la refuser ensuite. Le refus au total reste quand même,
     pour une adresse arrivant par un autre chemin. */
  const paysBloques = (registre, aujourdhui) =>
    Object.keys(PAYS_UE).filter((cc) => !peutExpedier(cc, registre, aujourdhui).ok);

  /* ══ LA PROJECTION PUBLIQUE — ET POURQUOI ELLE EXISTE ═════════════════════
     🔴🔴 UNE FUITE RÉELLE, TROUVÉE LE 2026-09-18, DANS CE MODULE, LE JOUR DE SA
     NAISSANCE. J'avais ajouté `conformite_intl` à `_CFG_MAP` (data.js) sans la
     masquer du `fetch_all` PUBLIC ni la protéger en écriture. Or `_CFG_MAP` est
     précisément ce qui fait redescendre une clé de configuration dans le
     `localStorage` de CHAQUE VISITEUR ANONYME. Seraient partis en clair :

       · le **numéro IOSS** — et c'est le pire. Un identifiant IOSS volé sert à
         importer des marchandises en franchise de TVA au nom de son détenteur,
         qui reçoit ensuite l'avis de taxe. Il ne doit JAMAIS paraître ailleurs
         que dans la déclaration électronique remise au transporteur ;
       · le nom, l'adresse, le courriel et le téléphone de la personne
         responsable et du mandataire — des données personnelles ;
       · les **notes internes** et les **motifs de dérogation**, c'est-à-dire
         l'état de nos dossiers en cours.

     ⚠ La détection par la FORME (`turso-proxy.php`, `public_config_is_hidden`)
     ne pouvait pas l'attraper : « conformite_intl » ne ressemble pas à un
     secret, et « IM4420000000 » ne ressemble à aucun préfixe connu. **Le filet
     qui ne demande à personne de se souvenir ne couvre que ce qui a la forme
     d'un secret — un registre d'affaires n'en a pas la forme, et fuit pareil.**

     ➡ LA RÉPARATION N'EST PAS DE TOUT MASQUER : la boutique a BESOIN de savoir
     quels pays sont fermés, et la loi EXIGE que certains identifiants soient
     communiqués au client. On sépare donc :

       `conformite_intl`     — le registre entier. PRIVÉ : masqué du fetch_all,
                               rechargé pour le personnel, écriture réservée.
       `conformite_publique` — CETTE projection. Le verdict ouvert/fermé par
                               pays, et STRICTEMENT ce que la loi oblige à
                               montrer. Lisible de tous, écriture réservée.

     ⚠⚠ RIEN N'EST COPIÉ ICI PAR DÉFAUT : la projection énumère ce qu'elle
     expose, champ par champ. Une liste de ce qu'on RETIRE laisserait passer
     tout champ ajouté demain — c'est la faute de la liste de noms, refaite à
     l'envers. Si un champ nouveau doit devenir public, il faut l'écrire ici. */
  const CLE_PUBLIQUE = 'elg_conformite_publique';

  /* ══ JUSQU'À QUAND LE « OUVERT » TIENT ════════════════════════════════════
     🔴 LE TROU DE LA PREMIÈRE VERSION, TROUVÉ EN LA MESURANT. La projection fige
     le verdict AU JOUR DE L'ENREGISTREMENT. Or le moteur, lui, dépend de la
     date : une adhésion REP valable jusqu'au 2027-12-31 REBLOQUE le pays le
     1ᵉʳ janvier. Sans cette horloge, la boutique aurait continué d'expédier vers
     un pays dont l'immatriculation a expiré — **exactement la panne muette que
     ce registre existe pour empêcher**, et elle serait arrivée le jour où
     personne ne regarde, parce que rien n'aurait changé à l'écran.

     ⚠⚠ ON NE RECOPIE AUCUNE RÈGLE : on REJOUE le moteur au lendemain de chaque
     échéance et on garde la première date où il bascule. Un registre dont la
     dérogation est active ne bascule jamais — il n'a donc pas d'horizon, et
     c'est juste. Une échéance qui ne commande RIEN (un mandat surnuméraire, un
     flux non exigé ici) ne ferme rien non plus : c'est le moteur qui tranche,
     pas la présence d'une date.

     ⚠ CE QUE ÇA EXPOSE, ET POURQUOI C'EST ACCEPTÉ : la date de fin d'une
     immatriculation que nous DÉTENONS — celle-là même qui figure au registre
     public de l'organisme (LUCID, l'UIN français) et que la loi nous oblige
     déjà à communiquer. Ce n'est pas l'état de nos dossiers en cours : un pays
     FERMÉ n'a pas d'horizon ici, donc rien ne dit quand nous serons en défaut. */
  const _lendemain = (aaaammjj) => {
    const d = new Date(aaaammjj + 'T00:00:00Z');
    if (isNaN(d.getTime())) return '';
    d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
  };
  const _ouvertJusqu = (cc, reg, jour) => {
    const p = reg.pays[_cc(cc)];
    const dates = [];
    ((p && p.mandats) || []).forEach((m) => {
      const s = _txt(m.valideJusqu);
      if (/^\d{4}-\d{2}-\d{2}$/.test(s) && s >= jour && dates.indexOf(s) === -1) dates.push(s);
    });
    dates.sort();
    for (let i = 0; i < dates.length; i++) {
      const dem = _lendemain(dates[i]);
      if (dem && !peutExpedier(cc, reg, dem).ok) return dates[i];
    }
    return '';
  };

  const publique = (registre, aujourdhui) => {
    const reg = normaliser(registre);
    const jour = aujourdhui || _AUJOURDHUI();
    const out = { maj: jour, paysOuverts: [], jusqu: {}, affichage: {} };
    /* L'IOSS (2026-10-07) : SEULEMENT l'état et le taux de change — JAMAIS le numéro, qui reste dans
       le registre privé. Allumé seulement s'il y a un numéro ET que la case est cochée. */
    if (reg.ioss.actif && _txt(reg.ioss.numero)) out.ioss = { actif: true, tauxEUR: reg.ioss.tauxEUR, seuilEUR: 150 };
    /* La personne responsable DOIT accompagner l'offre (règlement (UE)
       2023/988, art. 16) : son nom et ses coordonnées sont publics par
       obligation. Le téléphone n'y est PAS : le règlement demande un moyen de
       contact, le courriel en est un, et un numéro de plus est une donnée
       personnelle de plus exposée sans nécessité. */
    if (_txt(reg.responsableUE.nom)) {
      out.responsableUE = { nom: reg.responsableUE.nom,
                            adresse: reg.responsableUE.adresse,
                            courriel: reg.responsableUE.courriel };
    }
    Object.keys(PAYS_UE).forEach((cc) => {
      if (peutExpedier(cc, reg, jour).ok) {
        out.paysOuverts.push(cc);
        const j = _ouvertJusqu(cc, reg, jour);
        if (j) out.jusqu[cc] = j;
      }
      const p = reg.pays[cc];
      if (!p) return;
      /* L'identifiant unique doit être COMMUNIQUÉ au client (art. L541-10-13) :
         le numéro et son organisme sortent. ⚠ NI le mandataire, NI les notes, NI
         la dérogation — rien de tout cela n'a à être public. L'échéance d'un
         mandat ne sort pas non plus ICI : le seul repère de temps qui parte est
         `jusqu`, et seulement pour un pays DÉJÀ ouvert (voir `_ouvertJusqu`). */
      const ids = (p.mandats || [])
        .filter((m) => _txt(m.numero))
        .map((m) => ({ flux: m.flux, organisme: m.organisme, numero: m.numero }));
      if (ids.length) out.affichage[cc] = ids;
    });
    return out;
  };
  /* Le verdict, LU PAR LA BOUTIQUE. ⚠ Elle ne voit que la projection : elle n'a
     jamais le registre, donc jamais le numéro IOSS. Et si la projection manque
     (cache vide, première visite), on REFUSE — un pays de l'Union ne s'ouvre pas
     sur une absence d'information.
     ⚠⚠ ET LA DATE SE RELIT ICI, À CHAQUE VISITE. C'est ce qui rattrape la
     projection périmée : personne n'a besoin de rouvrir l'écran de conformité le
     matin où une adhésion tombe. */
  const paysOuvertPublic = (pays, proj, aujourdhui) => {
    const cc = _cc(pays);
    if (!cc || !estUE(cc)) return true;          // hors Union : ce registre ne dit rien
    const p = proj || getPublique();
    if (!(p && Array.isArray(p.paysOuverts) && p.paysOuverts.indexOf(cc) !== -1)) return false;
    const j = p.jusqu && p.jusqu[cc];
    if (j && _expire(j, aujourdhui || _AUJOURDHUI())) return false;
    return true;
  };
  /* ══ L'IOSS : LA TVA DE L'UNION PERÇUE À LA CAISSE (préparé le 2026-10-07, ÉTEINT) ══════════
     Sa règle : inscrit à l'IOSS, on perçoit la TVA du pays de destination sur une commande dont la
     valeur des ARTICLES ne dépasse pas 150 € ; au-delà, l'IOSS ne s'applique pas — la commande part
     en DAP par Postes Canada et la cliente paie TVA et droits à l'arrivée.
     · La base de la TVA = articles (après rabais) + livraison : la TVA à l'importation porte sur le
       prix payé, transport compris ; le seuil, lui, se juge sur les articles seuls.
     · Taux NORMAUX par pays (vêtements), relevés en 2026 — ⚠ À CONFIRMER avec le conseiller avant
       d'allumer ; quelques pays appliquent un taux réduit aux vêtements d'enfants (non géré).
     · Rien ne s'applique sans `ioss.actif` dans la projection publique (numéro + case cochée). */
  const TVA_UE = { AT: 20, BE: 21, BG: 20, CY: 19, CZ: 21, DE: 19, DK: 25, EE: 24, ES: 21, FI: 25.5,
    FR: 20, GR: 24, HR: 25, HU: 27, IE: 23, IT: 22, LT: 21, LU: 17, LV: 21, MT: 18, NL: 21, PL: 23,
    PT: 23, RO: 21, SE: 25, SI: 22, SK: 23 };
  const lignesIOSS = (pays, articlesCAD, livraisonCAD) => {
    const cc = _cc(pays);
    if (!cc || !estUE(cc)) return [];
    const pub = getPublique(), io = pub && pub.ioss;
    if (!io || !io.actif || (pub.paysOuverts || []).indexOf(cc) < 0) return [];
    const taux = TVA_UE[cc];
    if (!(taux > 0)) return [];
    const art = Math.max(0, +articlesCAD || 0);
    if (art * (+io.tauxEUR || 0.66) > (+io.seuilEUR || 150)) return [];
    const base = art + Math.max(0, +livraisonCAD || 0);
    return [{ code: 'EU_VAT', name: 'TVA ' + cc, rate: taux / 100, remitTo: 'IOSS', pays: cc,
      amount: Math.round(base * taux) / 100 }];
  };

  const getPublique = () => {
    try {
      const r = localStorage.getItem(CLE_PUBLIQUE);
      return r ? JSON.parse(r) : null;
    } catch (e) { return null; }
  };

  /* ══ CE QUI DOIT ÊTRE MONTRÉ À LA CLIENTE ═════════════════════════════════
     L'identifiant français doit être COMMUNIQUÉ, pas seulement détenu ; la
     personne responsable dans l'Union doit accompagner l'offre. Détenir sans
     afficher, c'est ne pas satisfaire l'obligation — et c'est la faute la plus
     facile à commettre, parce que le registre paraît complet. */
  const aAfficher = (pays, registre) => {
    const cc = _cc(pays);
    const reg = normaliser(registre);
    const out = { responsableUE: null, identifiants: [] };
    if (!estUE(cc)) return out;
    if (_txt(reg.responsableUE.nom)) out.responsableUE = reg.responsableUE;
    const p = reg.pays[cc];
    (p && p.mandats || []).forEach((m) => {
      if (!_txt(m.numero)) return;
      out.identifiants.push({ flux: m.flux, organisme: m.organisme, numero: m.numero });
    });
    return out;
  };

  /* ══ LE TABLEAU DE L'ÉCRAN ════════════════════════════════════════════════ */
  const resume = (registre, aujourdhui) => {
    const reg = normaliser(registre);
    const jour = aujourdhui || _AUJOURDHUI();
    return Object.keys(PAYS_UE).sort().map((cc) => {
      const v = peutExpedier(cc, reg, jour);
      const p = reg.pays[cc];
      const aDesMandats = !!(p && p.mandats && p.mandats.length);
      return {
        cc, nom: PAYS_UE[cc],
        etat: v.bloquants.length === 0 ? (v.avertissements.length ? 'avertir' : 'pret')
              : (v.derogation ? 'derogation' : 'bloque'),
        bloquants: v.bloquants.length,
        avertissements: v.avertissements.length,
        derogation: v.derogation,
        derogationMotif: v.derogationMotif,
        mandats: aDesMandats ? p.mandats.length : 0,
        verifieLe: (p && p.verifieLe) || '',
      };
    });
  };

  /* Les adhésions qui arrivent à échéance. ⚠ Une adhésion expire en silence :
     personne ne reçoit d'avis le jour où elle tombe, et le premier signe est un
     courrier de l'organisme. C'est exactement la panne muette que ce dépôt paie
     le plus cher, d'où ce relevé — et le rappel qui le lira. */
  const echeances = (registre, dansNJours, aujourdhui) => {
    const reg = normaliser(registre);
    const jour = aujourdhui || _AUJOURDHUI();
    const n = Math.max(0, parseInt(dansNJours, 10) || 0);
    const d = new Date(jour + 'T00:00:00Z');
    if (isNaN(d.getTime())) return [];
    d.setUTCDate(d.getUTCDate() + n);
    const limite = d.toISOString().slice(0, 10);
    const out = [];
    Object.keys(reg.pays).forEach((cc) => {
      (reg.pays[cc].mandats || []).forEach((m) => {
        const s = _txt(m.valideJusqu);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return;
        if (s <= limite) out.push({ cc, nom: PAYS_UE[cc] || cc, flux: m.flux,
                                    organisme: m.organisme, numero: m.numero,
                                    valideJusqu: s, expire: s < jour });
      });
    });
    return out.sort((a, b) => a.valideJusqu < b.valideJusqu ? -1 : a.valideJusqu > b.valideJusqu ? 1 : 0);
  };

  /* ══ LA CONFIGURATION ═════════════════════════════════════════════════════
     ⚠ MÊME CHEMIN QUE `tax.js`, ET PAS UN AUTRE : miroir dans `localStorage`,
     écriture par `TursoDB.configCas` (comparaison-et-échange), miroir mis à
     jour SEULEMENT si le nuage a accepté. J'avais d'abord écrit ceci avec un
     `DB.getConfig` / `DB.saveConfig` — qui n'existent pas. Personne ne l'aurait
     vu : le registre serait resté vide en permanence, donc tous les pays
     bloqués, ce qui ressemble exactement à un registre qu'on n'a pas rempli. */
  const CLE_LOCALE = 'elg_conformite_intl';
  const getRegistre = () => {
    try {
      const r = localStorage.getItem(CLE_LOCALE);
      return normaliser(r ? JSON.parse(r) : null);
    } catch (e) { return REGISTRE_VIDE(); }
  };
  const saveRegistre = async (reg) => {
    const propre = normaliser(reg);
    let prev = null;
    try { prev = JSON.parse(localStorage.getItem(CLE_LOCALE)); } catch (e) {}
    const T = (typeof TursoDB !== 'undefined') ? TursoDB : null;
    if (!T || !T.configCas) {
      try { localStorage.setItem(CLE_LOCALE, JSON.stringify(propre)); } catch (e) {}
      return { ok: false, error: 'nuage indisponible' };
    }
    const r = await T.configCas('conformite_intl', prev, propre);
    /* ⚠⚠ LA PROJECTION PUBLIQUE SUIT LE REGISTRE, ET SEULEMENT S'IL A ÉTÉ
       ACCEPTÉ. Écrite avant, elle ouvrirait un pays que le nuage vient de
       refuser d'ouvrir ; écrite jamais, la boutique garderait indéfiniment
       l'ancien verdict et laisserait passer un pays qu'on vient de fermer.
       ⚠ Son échec n'annule pas l'enregistrement : le registre fait foi, la
       projection se refait au prochain enregistrement. Mais on le DIT. */
    if (r && r.ok) {
      try {
        const pub = publique(propre);
        const av = JSON.parse(localStorage.getItem(CLE_PUBLIQUE) || 'null');
        const rp = await T.configCas('conformite_publique', av, pub);
        if (rp && rp.ok) T.setLocalOnly(CLE_PUBLIQUE, pub);
        else r.projection = 'non_ecrite';
      } catch (e) { r.projection = 'non_ecrite'; }
    }
    /* ⚠ Le miroir ne bouge QUE sur un accord du nuage. Sinon ce poste
       refuserait — ou laisserait passer — des pays selon un registre que
       personne d'autre ne voit. */
    if (r.ok) T.setLocalOnly(CLE_LOCALE, propre);
    else if (r.stale && r.current) T.setLocalOnly(CLE_LOCALE, r.current);
    return r;
  };

  /* ══ REMETTRE LA PROJECTION EN PHASE ══════════════════════════════════════
     ⚠ LE CAS QUE `saveRegistre` NE COUVRE PAS : un registre enregistré AVANT que
     la projection existe (#140 est arrivé le jour même de #117, mais rien ne
     garantit l'ordre sur un poste), une écriture de projection qui a échoué, ou
     une ligne de configuration retouchée à la main. Dans tous ces cas le
     registre dit « l'Allemagne est ouverte » et la boutique ne le sait pas :
     elle refuse la vente, en silence, sans que rien ne paraisse à l'écran.

     ⚠⚠ APPELÉE DEPUIS LE CHEMIN DU PERSONNEL UNIQUEMENT (`_conformiteDonnees`,
     droit `config-payments`). Elle n'écrit QUE si la projection diffère de ce
     que le registre implique, et elle ne rend rien : ce n'est pas un geste, c'est
     une remise en phase d'une donnée DÉRIVÉE. Le registre fait foi. */
  const reconcilierProjection = () => {
    try {
      const T = (typeof TursoDB !== 'undefined') ? TursoDB : null;
      if (!T || !T.configCas) return false;
      const attendu = publique(getRegistre());
      const av = getPublique();
      /* ⚠ ON COMPARE LE FOND, PAS `maj`. Cette date change tous les jours : la
         prendre dans la comparaison ferait réécrire la configuration du nuage à
         chaque ouverture de l'écran, avec son auteur et son horodatage — du
         bruit dans l'histoire des modifications, pour rien. */
      const fond = (p) => p ? JSON.stringify([p.paysOuverts, p.jusqu, p.affichage, p.responsableUE]) : '';
      if (av && fond(av) === fond(attendu)) return false;
      T.configCas('conformite_publique', av, attendu).then((r) => {
        if (r && r.ok) T.setLocalOnly(CLE_PUBLIQUE, attendu);
      }).catch(() => {});
      return true;
    } catch (e) { return false; }
  };

  return {
    FLUX, PAYS_UE, estUE, EXIGENCES_UE, EXIGENCES_PAYS, EXIGENCE_UE_GENERIQUE,
    REGISTRE_VIDE, normaliser, manquantsPour, peutExpedier, paysBloques,
    aAfficher, resume, echeances, getRegistre, saveRegistre,
    publique, paysOuvertPublic, getPublique, reconcilierProjection, CLE_PUBLIQUE, TVA_UE, lignesIOSS,
    _expire, _AUJOURDHUI, _ouvertJusqu,
  };
};
