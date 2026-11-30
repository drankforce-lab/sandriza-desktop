'use strict';
/* ══ COMPTEPAIEMENT.JS — GÉNÉRÉ depuis assets/js/comptepaiement.js par tools/moteur-porter.js : NE PAS MODIFIER ICI ══
   Le corps est celui du site, mot pour mot ; ses dépendances () viennent du moteur. */
module.exports = function creer(env) {
  const {  } = env;

  const _r2 = (n) => Math.round(((parseFloat(n) || 0) + Number.EPSILON) * 100) / 100;
  const _txt = (v) => (v === null || v === undefined) ? '' : String(v).trim();

  /* La date d'un mouvement, ramenée à AAAA-MM-JJ. ⚠ ON NE CONSTRUIT PAS DE
     `Date` POUR TRIER : un horodatage illisible donne « Invalid Date », qui se
     compare `false` à tout et se range donc n'importe où — silencieusement. On
     garde la chaîne ISO, on la tronque, et ce qui n'est pas lisible part dans un
     seau nommé plutôt que de se glisser entre deux vraies lignes. */
  const _jour = (v) => {
    const s = _txt(v);
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? m[0] : '';
  };
  const _mois = (iso) => (_jour(iso) || '').slice(0, 7);

  /* Les natures de mouvement, et le SENS de chacune sur le solde du compte.
     ⚠ LE SIGNE EST UNE DONNÉE, PAS UNE INTUITION : « frais retenus » ENTRE
     (c'est une somme qu'on ne rend pas), un « dépôt » SORT (l'argent quitte le
     processeur pour la banque). Les deux se lisent naturellement à l'envers, et
     c'est exactement le genre d'erreur qu'un écran ne montre pas. */
  const NATURES = {
    vente:         { signe: +1, fr: 'Vente',                 en: 'Sale' },
    frais:         { signe: -1, fr: 'Frais de traitement',   en: 'Processing fee' },
    remboursement: { signe: -1, fr: 'Remboursement',         en: 'Refund' },
    frais_retenus: { signe: +1, fr: 'Frais retenus',         en: 'Fees retained' },
    depot:         { signe: -1, fr: 'Dépôt à la banque',     en: 'Deposit to bank' },
  };
  const signeDe = (nature) => (NATURES[nature] ? NATURES[nature].signe : 0);

  /* ══ LE FIL ═══════════════════════════════════════════════════════════════
     Entrée — les quatre sources, telles que les autres modules les servent :
       paiements      : [{ ref, date, moyen, brut, frais }]        (payments.js)
       remboursements : [{ ref, paiement, date, motif, montant }]  (payments.js)
       fraisRetenus   : [{ ref, date, montant }]                   (remboursements du site)
       depots         : [{ ref, date, montant, statut }]           (bankrec.js)
     Sortie — une file triée, chaque ligne portant son effet et le solde APRÈS.

     ⚠ UNE VENTE DONNE DEUX LIGNES, PAS UNE. Le brut entre et les frais sortent :
     les fondre en un « net » cacherait ce que le processeur prélève, et c'est
     précisément ce que cet écran existe pour montrer. */
  const fil = (src) => {
    const s = src || {};
    const out = [];
    const pousser = (nature, date, ref, libelle, montant, extra) => {
      const m = _r2(montant);
      if (!m) return;
      out.push(Object.assign({
        nature, date: _jour(date), dateBrute: _txt(date), ref: _txt(ref),
        libelle: _txt(libelle), montant: m, effet: _r2(signeDe(nature) * m),
      }, extra || {}));
    };

    /* ⚠ CHAQUE ENTREE EST GARDEE, ET CE N EST PAS DE LA PRUDENCE DECORATIVE :
       une seule ligne abimee dans le cache — un `null`, un objet tronque par un
       chargement interrompu — faisait tomber TOUT l ecran sur un
       << Cannot read properties of null >>. Le banc l a trouve ; la relecture,
       non. Un compte de paiement qui refuse de s afficher parce qu une ligne
       sur trois cents est vide est pire qu un compte a qui il manque une ligne. */
    const tab = (x) => Array.isArray(x) ? x : [];
    tab(s.paiements).forEach((p) => {
      if (!p || typeof p !== 'object') return;
      pousser('vente', p.date, p.ref, _txt(p.moyen), p.brut);
      pousser('frais', p.date, p.ref, _txt(p.moyen), p.frais);
    });
    tab(s.remboursements).forEach((r) => {
      if (!r || typeof r !== 'object') return;
      pousser('remboursement', r.date, r.ref, _txt(r.motif), r.montant,
        { paiement: _txt(r.paiement), enAttente: !!r.enAttente });
    });
    tab(s.fraisRetenus).forEach((f) => {
      if (!f || typeof f !== 'object') return;
      pousser('frais_retenus', f.date, f.ref, '', f.montant);
    });
    tab(s.depots).forEach((d) => {
      if (!d || typeof d !== 'object') return;
      pousser('depot', d.date, d.ref, _txt(d.statut), d.montant);
    });

    /* ⚠ LE TRI EST STABLE ET IL DOIT L'ÊTRE : à la même date, les frais doivent
       rester SOUS leur vente, sinon le solde courant montre un prélèvement avant
       l'encaissement qui le porte — et on croit à un découvert. `sort` de
       JavaScript est stable depuis longtemps ; l'ordre d'insertion ci-dessus
       fait donc foi à égalité de date. Les lignes sans date lisible passent EN
       DERNIER, jamais au milieu. */
    out.sort((a, b) => {
      if (!a.date && !b.date) return 0;
      if (!a.date) return 1;
      if (!b.date) return -1;
      return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
    });

    let solde = _r2(s.soldeOuverture);
    out.forEach((l) => { solde = _r2(solde + l.effet); l.solde = solde; });
    return out;
  };

  /* ══ LE RÉSUMÉ, ET SA RÉSERVE ═════════════════════════════════════════════ */
  const resume = (lignes, src) => {
    const l = lignes || [];
    const par = (n) => _r2(l.filter((x) => x.nature === n).reduce((t, x) => t + x.montant, 0));
    const ventes = par('vente');
    const frais = par('frais');
    const remboursements = par('remboursement');
    const fraisRetenus = par('frais_retenus');
    const depots = par('depot');
    const ouverture = _r2(src && src.soldeOuverture);
    const solde = l.length ? l[l.length - 1].solde : ouverture;
    /* ⚠⚠ LA RÉSERVE. Aucun dépôt enregistré alors que des ventes existent ne veut
       PAS dire « rien n'a été versé » : ça veut dire que personne ne l'a saisi.
       Le solde est alors un plafond, pas un montant. */
    const aucunDepot = depots === 0 && ventes > 0;
    return {
      ouverture, ventes, frais, remboursements, fraisRetenus, depots, solde,
      nbMouvements: l.length,
      /* Ce que le processeur a vraiment gardé sur la période — la mesure qui
         intéresse, et qui ne dépend d'aucun dépôt. */
      coutDuProcesseur: _r2(frais),
      soldeIncomplet: aucunDepot,
      reserve: aucunDepot ? 'aucun_depot_saisi' : '',
    };
  };

  /* Les relevés par mois — l'équivalent des états mensuels d'Etsy. */
  const parMois = (lignes) => {
    const m = {};
    (lignes || []).forEach((l) => {
      const k = _mois(l.date) || 'sans-date';
      if (!m[k]) m[k] = { mois: k, ventes: 0, frais: 0, remboursements: 0,
                          fraisRetenus: 0, depots: 0, net: 0, nb: 0 };
      const c = m[k];
      c.nb++;
      if (l.nature === 'vente') c.ventes = _r2(c.ventes + l.montant);
      else if (l.nature === 'frais') c.frais = _r2(c.frais + l.montant);
      else if (l.nature === 'remboursement') c.remboursements = _r2(c.remboursements + l.montant);
      else if (l.nature === 'frais_retenus') c.fraisRetenus = _r2(c.fraisRetenus + l.montant);
      else if (l.nature === 'depot') c.depots = _r2(c.depots + l.montant);
      c.net = _r2(c.net + l.effet);
    });
    return Object.keys(m).sort().map((k) => m[k]);
  };

  /* ══ LE CONTRÔLE QUI VAUT LE PLUS ══════════════════════════════════════════
     Le solde de la file doit tomber sur l'arithmétique des totaux. Ce sont DEUX
     chemins : l'un additionne ligne à ligne dans l'ordre du temps, l'autre
     additionne par nature. Quand ils divergent, un signe est faux ou un
     mouvement a été oublié — et aucune somme ne peut se donner cette
     information à elle-même (c'est la leçon du livre de comptes, #128). */
  const controle = (lignes, res) => {
    const r = res || resume(lignes);
    const attendu = _r2(r.ouverture + r.ventes - r.frais - r.remboursements
                        + r.fraisRetenus - r.depots);
    const ecart = _r2(r.solde - attendu);
    return { attendu, obtenu: r.solde, ecart, equilibre: Math.abs(ecart) < 0.005 };
  };

  return { NATURES, signeDe, fil, resume, parMois, controle, _jour, _mois, _r2 };
};
