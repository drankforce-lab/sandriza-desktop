'use strict';
/* Les témoins de la comptabilité : chaque faute DOIT faire rougir le banc compta. Les modules sont REPRIS MOT POUR MOT
   (compta.js, grandlivre.js, depenses-coeur.js) : les fausser prouve que le banc voit une règle qui dériverait ; fausser
   l'environnement (domaines/compta.js) prouve qu'il voit un nom du site mal branché. */
const D = 'src/moteur/domaines/compta.js', K = 'src/moteur/compta.js', G = 'src/moteur/grandlivre.js', X = 'src/moteur/depenses-coeur.js';
module.exports = [
  // l'environnement
  { ops: 'compta:donnees', nom: 'commandes annulées... ou remboursements oubliés', fichier: D, de: "getRefunds: () => D.liste(C().magasin, 'elg_refunds'),", a: 'getRefunds: () => [],' },
  { ops: 'compta:donnees', nom: 'coût d’acquisition absent', fichier: D, de: 'getProducts: () => D.produits(C().magasin),', a: "getProducts: () => D.liste(C().magasin, 'elg_products').map((p) => ({ id: p.id }))," },
  { ops: 'compta:donnees', nom: 'frais Square signés', fichier: D, de: 's + Math.abs((f.amount_money && f.amount_money.amount) || 0)', a: 's + ((f.amount_money && f.amount_money.amount) || 0)' },
  { ops: 'compta:donnees', nom: 'paiements masqués comptés', fichier: D, de: 'const cached = P.paiementsEnCache(C(), yr);', a: "const cached = (() => { try { return JSON.parse(C().magasin.get('elg_sq_pmts_' + yr)).data; } catch (e) { return null; } })();" },
  { ops: 'compta:donnees', nom: 'peutEcrire avec la lecture', fichier: D, de: "      const r = A.Compta.rapportCoeur(demande || {});\n      r.anneesDisponibles = A.Compta.anneesDisponibles();\n      r.peutEcrire = !!(await ctx.droit('compta:edit'));", a: "      const r = A.Compta.rapportCoeur(demande || {});\n      r.anneesDisponibles = A.Compta.anneesDisponibles();\n      r.peutEcrire = !!(await ctx.droit('compta'));" },
  { ops: 'compta:donnees', nom: 'l’heure du système', fichier: D, de: 'return a.length ? new DateVraie(...a) : new DateVraie(C().maintenant());', a: 'return a.length ? new DateVraie(...a) : new DateVraie();' },
  { ops: 'compta:donnees', nom: 'part du véhicule ignorée', fichier: D, de: 'Vehicules: { partDepense: (e) => api.Vehicules.partDepense(e) }', a: 'Vehicules: undefined' },
  { ops: 'compta:budgetEcrire', nom: 'année non validée', fichier: D, de: "    if (!(an >= 2000 && an <= 2100)) return { ok: false, motif: 'annee' };\n    if (!postes", a: '    if (!postes' },
  { ops: 'compta:budgetEcrire', nom: 'budget écrit sans le serveur', fichier: D, de: "budgetEcrire: (annee, postes, avant) => C().turso('budget_ecrire', { annee, postes, avant }),", a: '' },
  { ops: 'compta:cloturer', nom: 'rôle périmé confondu', fichier: D, de: "  if (c === 'role_perime') return 'role_perime';\n", a: '' },
  { ops: 'compta:cloturer', nom: 'rouvrir exige une date', fichier: D, de: "if (!retirer && !/^\\d{4}-\\d{2}-\\d{2}$/.test(d))", a: "if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(d))" },
  { ops: 'compta:cloturesDonnees', nom: 'administrateur général supposé', fichier: D, de: 'superadmin: !!(r && r.superadmin)', a: 'superadmin: true' },
  { ops: 'compta:ecritureAjouter', nom: 'auteur non marqué', fichier: D, de: "{ par: (s && (s.email || s.id)) || '' }", a: "{ par: '' }" },
  { ops: 'compta:ecritureAjouter', nom: 'refus du serveur sans ses mots', fichier: D, de: 'catch (e) { derniere = (ECR.refusLisible(e) || String((e && e.message) || e || \'inconnu\')).slice(0, 300); return false; }', a: "catch (e) { derniere = 'inconnu'; return false; }" },
  { ops: 'compta:coutsIa', nom: 'taux du jour ignoré', fichier: D, de: 'let taux = 1.36; try { taux = instance(ctx).taux() || 1.36; } catch (e) {}', a: 'let taux = 1.4;' },
  // les modules repris mot pour mot
  { ops: 'compta:donnees', nom: 'commande annulée vendue', fichier: K, de: "const estVente = (o) => !!o && o.status !== 'cancelled';", a: 'const estVente = (o) => !!o;' },
  { ops: 'compta:donnees', nom: 'le coupon compté deux fois', fichier: K, de: '    if (isFinite(d) && d !== 0) return d;\n    /* ⚠ LE REPLI SERT AUX VIEILLES', a: '    if (isFinite(d) && d !== 0) return d + (parseFloat(o.couponDiscount) || 0);\n    /* ⚠ LE REPLI SERT AUX VIEILLES' },
  { ops: 'compta:donnees', nom: 'plus de dix exercices', fichier: K, de: 'if (annees.length > 10) annees = annees.slice(-10);', a: '' },
  { ops: 'compta:donnees', nom: 'frais Square inconnus pris pour zéro connu', fichier: K, de: '      fraisPaiement: sq ? sq.fees : 0,', a: '      fraisPaiement: 0,' },
  { ops: 'compta:budgetEcrire', nom: 'poste vidé gardé', fichier: K, de: 'if (douze.some(v => v !== 0)) propre[k] = douze;', a: 'propre[k] = douze;' },
  { ops: 'compta:donnees', nom: 'repas à 100 %', fichier: X, de: "if (c && typeof c.part === 'number') return c.part;", a: '' },
  { ops: 'compta:donnees', nom: 'usage mixte ignoré', fichier: X, de: 'return (isFinite(v) && v >= 0 && v < 100) ? v / 100 : 1;', a: 'return 1;' },
  { ops: 'compta:ecritureAjouter', nom: 'écriture déséquilibrée acceptée', fichier: G, de: 'if (d !== c) return { ok: false, motif:', a: 'if (false) return { ok: false, motif:' },
  { ops: 'compta:ecritureAjouter', nom: 'ligne à deux sens acceptée', fichier: G, de: 'const deuxSens = L.find', a: 'const deuxSens = null && L.find' },
  { ops: 'compta:ecritureSupprimer', nom: 'introuvable : envoyée quand même', fichier: G, de: 'if (reste.length === arr.length) return', a: 'if (false) return' },
  { ops: 'compta:livreDonnees', nom: 'frais du livre perdus', fichier: G, de: 'fraisPaiement: sq ? sq.fees : 0, fraisConnus: !!sq };', a: 'fraisPaiement: 0, fraisConnus: !!sq };' },
];
