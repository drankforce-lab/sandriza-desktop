'use strict';
/* Les témoins de la boîte et du catalogue CSV : chaque faute DOIT faire rougir le banc catalogue. Le cœur est GÉNÉRÉ
   (catalogue-coeur.js). */
const K = 'src/moteur/catalogue-coeur.js', D = 'src/moteur/domaines/catalogue.js';
module.exports = [
  { ops: 'catalogio:appliquer', nom: 'appliquer sans fichier analysé', fichier: K, de: "const _appliquerCoeur = async (o) => {\n    if (!_imp) return { ok: false, motif: 'rien' };", a: "const _appliquerCoeur = async (o) => {\n    if (!_imp) return { ok: true, rapport: null };" },
  { ops: 'catalogio:exporter', nom: 'coût exporté sans droit de modifier', fichier: K, de: "const inclCout = !!o.inclCout && _hp('products:edit');\n    const jour", a: "const inclCout = !!o.inclCout;\n    const jour" },
  { ops: 'catalogio:analyser', nom: 'fichier vide accepté', fichier: K, de: "if (!_imp) return { ok: false, motif: 'refus', detail: _impErreur || 'Fichier refusé.' };", a: "if (!_imp) return { ok: true };" },
  { ops: 'catalogio:appliquer', nom: 'historique du produit non écrit', fichier: K, de: 'if (_adm() && Admin._prodHistRecord) await Admin._prodHistRecord(L.pid, avant, apres);', a: '' },
  { ops: 'boite:reglagesEcrire', nom: 'refus du serveur annoncé autrement', fichier: K, de: "return { ok: false, motif: /403|droit/.test(String((e && e.message) || e)) ? 'droit' : 'echec' };", a: "return { ok: false, motif: 'echec' };" },
  { ops: 'catalogio:appliquer', nom: 'barre de progression qui lève', fichier: D, de: '    _progres: () => {},', a: '' },
];
