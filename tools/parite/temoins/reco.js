'use strict';
/* Les témoins des recommandations : chaque faute DOIT faire rougir le banc reco. Le cœur est GÉNÉRÉ (reco-coeur.js). */
const K = 'src/moteur/reco-coeur.js', D = 'src/moteur/domaines/reco.js';
module.exports = [
  { ops: 'reco:basculer', nom: 'droit d’écrire jamais lu', fichier: D, de: "['recommendations', 'recommendations:edit']", a: "['recommendations']" },
  { ops: 'reco:creer', nom: 'règle sans titre', fichier: K, de: "if (!title) return { ok: false, motif: 'titre' };", a: '' },
  { ops: 'reco:creer', nom: 'maximum non borné', fichier: K, de: 'if (!(max >= 1 && max <= 16)) max = 4;', a: '' },
  { ops: 'reco:deplacer', nom: 'ordre écrit en bloc, priorités non repoussées', fichier: K, de: 'rules.forEach((r) => { try { updateRule(r.id, { priority: r.priority }); } catch (e) {} });', a: '' },
  { ops: 'reco:supprimer', nom: 'règle par défaut détruite', fichier: K, de: "      if (d.indexOf(String(id || '')) < 0) d.push(String(id || ''));", a: '' },
  { ops: 'reco:liaisons', nom: 'produit lié à lui-même', fichier: K, de: ".map(String).filter((x) => x && x !== pid);", a: '.map(String).filter((x) => x);' },
  { ops: 'reco:agencement:publier', nom: 'look d’une seule pièce', fichier: K, de: "if (outfit.length < 2) return { ok: false, motif: 'deux_articles' };", a: '' },
  { ops: 'reco:agencement:publier', nom: 'article inconnu accepté', fichier: K, de: "if (outfit.some((id) => !connus.has(id))) return { ok: false, motif: 'introuvable' };", a: '' },
];
