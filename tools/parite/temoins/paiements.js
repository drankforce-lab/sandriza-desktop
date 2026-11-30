'use strict';
/* Les témoins des paiements : chaque faute DOIT faire rougir le banc paiements. */
const D = 'src/moteur/domaines/paiements.js';
module.exports = [
  { ops: 'paiements:lire', nom: 'cache périmé servi', fichier: D, de: '    if (ctx.maintenant() - lu.ts > 3600000) return null;\n', a: '' },
  { ops: 'paiements:lire', nom: 'masqués montrés', fichier: D, de: '    return h.size ? lu.data.filter((x) => !h.has(x.id)) : lu.data;', a: '    return lu.data;' },
  { ops: 'paiements:lire', nom: 'Apple Pay de la commande ignoré', fichier: D, de: "    if (mp === 'googlepay' || mp === 'applepay' || mp === 'afterpay') return mp;\n", a: '' },
  { ops: 'paiements:lire', nom: 'débit pris pour du crédit', fichier: D, de: "if (String(carte.card_type || '').toUpperCase() === 'DEBIT' || /INTERAC/i.test(String(carte.card_brand || ''))) return 'debit';", a: '' },
  { ops: 'paiements:lire', nom: 'frais récupérés non déduits', fichier: D, de: 'const fraisNets = Math.max(0, totFrais - retenus);', a: 'const fraisNets = totFrais;' },
  { ops: 'paiements:lire', nom: 'conciliation : annulées comptées', fichier: D, de: "new Date(o.createdAt).getFullYear() === an && o.status !== 'cancelled');", a: 'new Date(o.createdAt).getFullYear() === an);' },
  { ops: 'paiements:lire', nom: 'conciliation : remboursement brut au lieu du net', fichier: D, de: "s + (r.type === 'original' ? (r.netTotal || r.total || 0) : (r.total || 0)), 0).toFixed(2));\n  const ret", a: "s + (r.total || 0), 0).toFixed(2));\n  const ret" },
  { ops: 'paiements:lire', nom: 'équilibré à 5 $', fichier: D, de: 'equilibre: Math.abs(ecart) < 1 };', a: 'equilibre: Math.abs(ecart) < 5 };' },
  { ops: 'paiements:lire', nom: 'clé non nettoyée', fichier: D, de: "const token = cleNette(lire(mg, 'elg_sq_token'));", a: "const token = lire(mg, 'elg_sq_token');" },
  { ops: 'paiements:compte', nom: 'versements négatifs comptés', fichier: D, de: '        if (m <= 0) return;\n', a: '' },
  { ops: 'paiements:compte', nom: 'versement importé deux fois', fichier: D, de: '        if (vus.has(cle)) return; vus.add(cle);\n', a: '' },
  { ops: 'paiements:compte', nom: 'frais estimés à 2,5 %', fichier: D, de: 'frais: Math.round((brut * 0.029 + 0.30) * 100) / 100', a: 'frais: Math.round((brut * 0.025 + 0.30) * 100) / 100' },
  { ops: 'paiements:compte', nom: 'estimé non dit', fichier: D, de: '        estime = paiements.length > 0;\n', a: '' },
  { ops: 'paiements:charger', nom: 'la trace de la clé refusée (le défaut corrigé)', fichier: D, de: "const jeton = String(c.token || '').indexOf('●●●●') === 0 ? '' : c.token;", a: 'const jeton = c.token;' },
  { ops: 'paiements:reafficher', nom: 'réafficher sur le poste seulement (le défaut corrigé)', fichier: D, de: "ECR.ecrireCle(ctx, 'elg_sq_hidden_pmts', '[]'); ECR.ecrireCle(ctx, 'elg_sq_hidden_rfnds', '[]');", a: "mg.del('elg_sq_hidden_pmts'); mg.del('elg_sq_hidden_rfnds');" },
  { ops: 'paiements:charger', nom: 'une seule page lue', fichier: D, de: '  } while (curseur);', a: '  } while (false);' },
  { ops: 'paiements:charger', nom: 'paiements échoués gardés', fichier: D, de: "(p) => p.status === 'COMPLETED'),", a: '(p) => true),' },
  { ops: 'paiements:charger', nom: 'un mois efface les autres', fichier: D, de: '          toutP = brutCache(ctx, CLE_P(an)).filter(hors).concat(toutP);\n', a: '' },
  { ops: 'paiements:charger', nom: 'motif de Square perdu', fichier: D, de: "    throw new Error(er.detail || er.code || ('Erreur HTTP ' + r.status));", a: "    throw new Error('Erreur HTTP ' + r.status);" },
  { ops: 'paiements:masquer', nom: 'masquer en production', fichier: D, de: "    if (!bacASable(mg)) return { ok: false, motif: 'production' };\n    if (!(await ctx.droit('payments:edit'))) return { ok: false, motif: 'droit' };\n    const rawP", a: "    if (!(await ctx.droit('payments:edit'))) return { ok: false, motif: 'droit' };\n    const rawP" },
  { ops: 'paiements:masquer', nom: 'masqués non synchronisés', fichier: D, de: "P.forEach((p) => h.add(p.id)); ECR.ecrireCle(ctx, 'elg_sq_hidden_pmts', JSON.stringify([...h]));", a: "P.forEach((p) => h.add(p.id)); mg.set('elg_sq_hidden_pmts', JSON.stringify([...h]));" },
  { ops: 'paiements:reafficher', nom: 'réafficher en production', fichier: D, de: "    if (!bacASable(mg)) return { ok: false, motif: 'production' };\n    if (!(await ctx.droit('payments:edit'))) return { ok: false, motif: 'droit' };\n    const total", a: "    if (!(await ctx.droit('payments:edit'))) return { ok: false, motif: 'droit' };\n    const total" },
];
