'use strict';
/* Les témoins des occasions : chaque faute DOIT faire rougir le banc occasions. Le cœur est GÉNÉRÉ (occasions-coeur.js) ;
   le calcul des dates est le fichier du site TEL QUEL (occasions-scripts.js). */
const K = 'src/moteur/occasions-coeur.js', D = 'src/moteur/domaines/occasions.js';
module.exports = [
  { ops: 'occasions:ecrire', nom: 'coupure en double gardée', fichier: K, de: 'OCC_IDS.indexOf(id) >= 0 && t.indexOf(id) === i);', a: 'OCC_IDS.indexOf(id) >= 0);' },
  { ops: 'occasions:ecrire', nom: 'mois impossible accepté', fichier: K, de: 'if (m < 1 || m > 12 || j < 1 ||', a: 'if (j < 1 ||' },
  { ops: 'grandesoccasions:ecrire', nom: 'code d’un autre coupon remplacé', fichier: K, de: 'v.coupons = v.coupons.filter((c) => conflits.indexOf(c.code) < 0);', a: '' },
  { ops: 'grandesoccasions:ecrire', nom: 'refus du serveur annoncé réussi', fichier: K, de: "if (refus) { r.ok = false; r.motif = 'nuage';", a: "if (false) { r.ok = false; r.motif = 'nuage';" },
  { ops: 'grandesoccasions:ecrire', nom: 'occasion inconnue acceptée', fichier: K, de: "    if (G.IDS.indexOf(id) < 0) return _non('parametre');\n    const cfg = G.nettoyer(_goCfgLu());\n    try {", a: "    const cfg = G.nettoyer(_goCfgLu());\n    try {" },
  { ops: 'grandesoccasions:rapport', nom: 'aucune occurrence : bilan inventé', fichier: K, de: 'if (!pl) return { ok: true, id, vide: true };', a: "if (!pl) return { ok: true, id, vide: false };" },
  { ops: 'grandesoccasions:chercher', nom: 'pièces inactives proposées', fichier: K, de: "const l = DB.getProducts().filter((p) => p && p.active !== false && (!c || p.category === c)", a: "const l = DB.getProducts().filter((p) => p && (!c || p.category === c)" },
  { ops: 'grandesoccasions:donnees', nom: 'horloge du système au lieu du moteur', fichier: D, de: 'const bac = { Date: env.Date,', a: 'const bac = { Date,' },
  { ops: 'grandesoccasions:ecrire', nom: 'bandeau de la page non redessiné', fichier: D, de: 'if (c.effets && c.effets.bandeauRafraichir) c.effets.bandeauRafraichir();', a: '' },
];
