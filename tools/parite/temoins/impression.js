'use strict';
/* Les témoins des imprimantes et étiquettes : chaque faute DOIT faire rougir le banc impression. Les portes sont COPIÉES
   (impression-ops.js) ; les droits sont jugés par le domaine (domaines/impression.js). */
const K = 'src/moteur/impression-ops.js', D = 'src/moteur/domaines/impression.js';
module.exports = [
  { ops: 'imprimantes:definir', nom: 'genre d’imprimante inconnu accepté', fichier: K, de: "if (!PrintAgent.KINDS || !PrintAgent.KINDS[g]) return _non('introuvable');", a: '' },
  { ops: 'etiquettes:lisibilite', nom: 'aucune étiquette acceptée', fichier: K, de: "if (!lignes.length) return _non('aucune_etiquette');", a: '' },
  { ops: 'imprimantes:etat', nom: 'droits du moteur ignorés', fichier: D, de: "var _droit=function(p){return !!_d[p]};", a: 'var _droit=function(p){return true};' },
  { ops: 'imprimantes:tester', nom: 'test d’imprimante sans le droit d’écriture', fichier: D, de: "if (!(await ctx.droit('config-shipping:edit'))) return non('droit');", a: '' },
  { ops: 'imprimantes:tester', nom: 'avis du test perdu', fichier: D, de: 'for (const a of r.__avis || []) {', a: 'for (const a of [] || []) {' },
];
