'use strict';
/* Les témoins des réseaux sociaux : chaque faute DOIT faire rougir le banc sociaux. Le cœur est GÉNÉRÉ (sociaux-coeur.js). */
const K = 'src/moteur/sociaux-coeur.js', D = 'src/moteur/domaines/sociaux.js';
module.exports = [
  { ops: 'sociaux:planifier', nom: 'réseau inconnu accepté', fichier: K, de: ".filter((n) => ['facebook', 'instagram', 'pinterest', 'tiktok'].indexOf(n) >= 0);", a: ';' },
  { ops: 'sociaux:planifier', nom: 'publication sans texte', fichier: K, de: "if (!String(p.contenu || '').trim()) return { ok: false, motif: 'sans_texte' };", a: '' },
  { ops: 'sociaux:planifier', nom: 'date non vérifiée', fichier: K, de: ".test(quand)) return { ok: false, motif: 'date' };", a: '.test(quand)) {}' },
  { ops: 'sociaux:config:ecrire', nom: 'réseau inconnu configuré', fichier: K, de: "if (!_SOC_CLES[net]) return { ok: false, motif: 'invalide' };", a: '' },
  { ops: 'patrons:ecrire', nom: 'patron sans gabarit', fichier: K, de: "if (!gabarit) return { ok: false, motif: 'gabarit' };", a: '' },
  { ops: 'patrons:ecrire', nom: 'mots-clés gardés avec le #', fichier: K, de: ".split(',').map((h) => h.trim().replace(/^#/, '')).filter(Boolean),", a: ".split(',').map((h) => h.trim()).filter(Boolean)," },
  { ops: 'sociaux:miseEnScene', nom: 'photo non sûre acceptée', fichier: D, de: "return non('photo_absente');", a: ';' },
  { ops: 'sociaux:miseEnScene', nom: 'prix changé non dit', fichier: D, de: "if (j && j.motif === 'prix_change') return { ok: false, motif: 'prix_change', prixReel: j.prixReel, prixAnnonce: j.prixAnnonce };", a: '' },
  { ops: 'sociaux:planifier', nom: 'identifiants au hasard du système', fichier: 'src/moteur/site-env.js', de: 'MathMoteur.random = () => C().aleatoire();', a: '' },
];
