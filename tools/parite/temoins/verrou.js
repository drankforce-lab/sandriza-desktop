'use strict';
/* Les témoins des verrous des fenêtres : chaque faute DOIT faire rougir le banc verrou. Le cœur est GÉNÉRÉ
   (verrou-coeur.js) ; la prise et la libération sont celles du moteur (domaines/verrou.js → ctx.verrous). */
const K = 'src/moteur/verrou-coeur.js', D = 'src/moteur/domaines/verrou.js';
module.exports = [
  { ops: 'verrou:prendre', nom: 'portée hors liste acceptée', fichier: K,
    de: "if (PORTEES_VERROU.indexOf(p) < 0) return _non('portee_inconnue');", a: "if (false) return _non('portee_inconnue');" },
  { ops: 'verrou:prendre', nom: 'droit d’écrire non exigé', fichier: K,
    de: "if (!(_VERROU_DROITS[p] || []).some((d) => _droit(d))) return _non('droit');", a: "if (false) return _non('droit');" },
  { ops: 'verrou:prendre', nom: 'verrou « obtenu » sans le demander au serveur', fichier: D,
    de: "verrouPrendre: async (portee, id) => C().verrous.prendre(C(), String(portee || ''), String(id || '')),",
    a: "verrouPrendre: async () => ({ ok: true, obtenu: true, horsLigne: false, parQui: '', par: 'vous' })," },
];
