'use strict';
/* Les témoins des achats : chaque faute DOIT faire rougir le banc achats. Le cœur est GÉNÉRÉ (achats-coeur.js). */
const K = 'src/moteur/achats-coeur.js', D = 'src/moteur/domaines/achats.js';
module.exports = [
  { ops: 'bc:ecrire', nom: 'bon sans fournisseur', fichier: K, de: "if (!nom) return { ok: false, motif: 'fournisseur_requis' };", a: '' },
  { ops: 'bc:ecrire', nom: 'bon vide accepté', fichier: K, de: "if (!lignes.length) return { ok: false, motif: 'bon_vide' };", a: '' },
  { ops: 'bc:clore', nom: 'clos sans motif', fichier: K, de: "if (!String(motif || '').trim()) return { ok: false, motif: 'motif_requis' };", a: '' },
  { ops: 'bc:recevoir', nom: 'quantité nulle reçue', fichier: K, de: '&& Number.isFinite(x.qte) && x.qte > 0 && (b0.lignes || [])[x.n])', a: '&& Number.isFinite(x.qte) && (b0.lignes || [])[x.n])' },
  { ops: 'fournisseur:enregistrer', nom: 'fournisseur sans nom', fichier: K, de: "if (!nom) return _non('nom_requis');", a: '' },
  { ops: 'fournisseur:enregistrer', nom: 'fiche modifiée sans la tenir', fichier: D, de: 'verrouPrendre: async (portee, id) => C().verrous.prendre(C(), String(portee || \'\'), String(id || \'\')),', a: 'verrouPrendre: async () => ({ ok: true, obtenu: true }),' },
];
