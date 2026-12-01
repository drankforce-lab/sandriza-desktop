'use strict';
/* Scénarios de parité — le document fiscal (étape 8.3) : impot:document compose le document (_printDoc) et l'ouvre ;
   la page l'ouvrait dans une fenêtre, le moteur le capte. Chaque type, un trimestre borné, un type inconnu, sans droit.
   Les données de finances.js (commandes, produits, dépenses) ; horloge : le 20 novembre 2026. */
const F = require('./finances');
const base = F.find((s) => s.op === 'impot:donnees');
/* La page OUVRAIT une fenêtre (bloquée dans le Chrome du banc → « fenetre_bloquee ») : on lui donne la même fenêtre de
   remplacement que le moteur — le document est composé et « ouvert », des deux côtés. */
const FEN = 'window.open=function(){return {document:{write:function(){},close:function(){}},focus:function(){}}};return await SzPont.executer(S.op, ...S.args)';
const S = (nom, args, extra) => Object.assign({}, base, { nom, op: 'impot:document', args, pageCode: FEN }, extra || {});
module.exports = [
  S('remise TPS/TVQ du 4e trimestre', ['tps-trim', 2026, 3]),
  S('remise TPS/TVQ, trimestre hors bornes', ['tps-trim', 2026, 9]),
  S('TPS/TVQ annuelle', ['tps-annuel', 2026, 0]),
  S('T2125', ['t2125', 2026, 0]),
  S('TP-80', ['tp80', 2026, 0]),
  S('grand livre', ['grand-livre', 2026, 0]),
  S('inventaire', ['inventaire', 2026, 0]),
  S('un document inconnu', ['zz', 2026, 0]),
  S('sans droit', ['t2125', 2026, 0], { droits: ['orders'] }),
];
