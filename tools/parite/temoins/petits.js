'use strict';
/* Les témoins des petits gestes : chaque faute DOIT faire rougir le banc petits. Le cœur est GÉNÉRÉ (petits-coeur.js) ;
   les effets de la coquille (volet, impression) sont dans le domaine. */
const K = 'src/moteur/petits-coeur.js', D = 'src/moteur/domaines/petits.js';
module.exports = [
  { ops: 'pages:inbox', nom: 'tous les messages marqués « lus », pas seulement les non lus', fichier: K,
    de: "const nonLus = subs.filter(s=>s.status!=='read').map(s=>s.id);", a: 'const nonLus = subs.map(s=>s.id);' },
  { ops: 'etat:imprimer', nom: 'droit de l’état de compte non exigé', fichier: K,
    de: "    if (!_etatDroit()) return _non('droit');\n    try { await Billing.printStatement", a: "    if (false) return _non('droit');\n    try { await Billing.printStatement" },
  { ops: 'prevision:reappro', nom: 'refus du volet ignoré', fichier: D,
    de: "return !(r === 'echec' || r === 'absent' || r === false);", a: 'return true;' },
];
