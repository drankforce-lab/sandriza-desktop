'use strict';
/* Les témoins de la modération : chaque faute DOIT faire rougir le banc moderation. Le cœur est GÉNÉRÉ (moderation-coeur.js). */
const K = 'src/moteur/moderation-coeur.js', D = 'src/moteur/domaines/moderation.js';
module.exports = [
  { ops: 'questions:repondre', nom: 'publiée sans réponse', fichier: K, de: "if (publier && !r) return { ok: false, motif: 'reponse_requise' };", a: '' },
  { ops: 'questions:repondre', nom: 'refus du serveur gardé en local', fichier: K, de: '_local(_tout().map((q) => (q.id === avant.id ? avant : q)));', a: '' },
  { ops: 'questions:donnees', nom: 'attente dans le mauvais ordre', fichier: K, de: "(f === 'attente' ? 1 : -1) *", a: '-1 *' },
  { ops: 'questions:statut', nom: 'republiée sans réponse', fichier: K, de: "if (q && st === 'publiee' && !String(q.reponse || '').trim()) return { ok: false, motif: 'reponse_requise' };", a: '' },
  { ops: 'questions:supprimer', nom: 'supprimée sans attendre le serveur', fichier: K, de: "if (!(await TursoDB.configListRemove('product_questions', String(id || '')))) {", a: "if (!(await TursoDB.configListRemove('product_questions', String(id || ''))) && false) {" },
  { ops: 'listenoire:ajouter', nom: 'doublon non normalisé', fichier: K, de: '_blAdminNorm(t, en.value) === norm', a: 'en.value === brut' },
  { ops: 'listenoire:ajouter', nom: 'adresse sans ville acceptée', fichier: K, de: 'if (!brut || !v) return', a: 'if (!brut) return' },
  { ops: 'listenoire:ajouter', nom: 'refus du serveur ignoré', fichier: K, de: "if (!(await DB.blacklistEntree(_blE.id, _blE))) return { ok: false, motif: 'serveur', detail: TursoDB.lastListError() };", a: 'await DB.blacklistEntree(_blE.id, _blE);' },
  { ops: 'listenoire:retirer', nom: 'retrait d’une entrée absente', fichier: K, de: "if (data.entries.length === avant) return { ok: false, motif: 'introuvable' };", a: '' },
  { ops: 'recherches:liste', nom: 'récurrence sensible à la casse', fichier: K, de: 'some((k) => String(k).toLowerCase() === qn)', a: 'some((k) => String(k) === x.q)' },
  { ops: 'recherches:retirer', nom: 'refus du serveur annoncé réussi', fichier: K, de: "const r = await TursoDB.marketing('search_miss_remove', { termes: [String(q || '')] });\n    if (!r.ok) return { ok: false, motif: 'nuage' };", a: "const r = await TursoDB.marketing('search_miss_remove', { termes: [String(q || '')] });" },
  { ops: 'recherches:liste', nom: 'droit des produits oublié', fichier: D, de: "!(await peut(ctx, 'promotions')) && !(await peut(ctx, 'products'))", a: "!(await peut(ctx, 'promotions'))" },
];
