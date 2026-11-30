'use strict';
/* Les témoins de la messagerie : chaque faute DOIT faire rougir le banc messagerie. Le cœur est GÉNÉRÉ (messagerie-coeur.js). */
const K = 'src/moteur/messagerie-coeur.js', D = 'src/moteur/domaines/messagerie.js';
module.exports = [
  { ops: 'messagerie:liste', nom: 'billets répondus jamais purgés', fichier: K, de: "const keep = all.filter(t => t.status !== 'answered' ||", a: "const keep = all.filter(t => true ||" },
  { ops: 'messagerie:liste', nom: 'les plus anciens d’abord', fichier: K, de: '.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));', a: '.slice().sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));' },
  { ops: 'messagerie:repondre', nom: 'réponse vide acceptée', fichier: K, de: "if (!reply) return { ok: false, detail: 'La réponse est vide.' };", a: '' },
  { ops: 'messagerie:repondre', nom: 'réponse d’ailleurs non reportée', fichier: K, de: 'if (v.status === 409 && v.actuel) { Object.assign(tk, v.actuel);', a: 'if (v.status === 409 && v.actuel) {' },
  { ops: 'messagerie:repondre', nom: 'réponse locale au lieu du billet du serveur', fichier: K, de: "Object.assign(tk, v.billet || { adminReply: reply, status: 'answered', repliedAt: new Date().toISOString() });", a: "Object.assign(tk, { adminReply: reply, status: 'answered', repliedAt: new Date().toISOString() });" },
  { ops: 'messagerie:supprimer', nom: 'refus du serveur annoncé supprimé', fichier: K, de: "if (!(await _saveSupportTickets(all.filter(x => x.id !== id)))) {", a: "if (!(await _saveSupportTickets(all.filter(x => x.id !== id))) && false) {" },
  { ops: 'messagerie:retention', nom: 'durée hors bornes acceptée', fichier: K, de: 'if (!isFinite(n) || n < 1 || n > 120)', a: 'if (!isFinite(n))' },
  { ops: 'messagerie:retention', nom: 'verdict du serveur non attendu', fichier: 'src/moteur/ecritures.js', de: "const verdictConfig = (ctx, cle) => ((ctx.etat && ctx.etat.__verdictsCfg) || {})[cle] || Promise.resolve(true);", a: 'const verdictConfig = () => Promise.resolve(true);' },
  { ops: 'messagerie:retention', nom: 'refus du serveur gardé en local', fichier: K, de: 'if (!ok) { try { if (avant === null) localStorage.removeItem(lsKey); else TursoDB.setLocalOnly(lsKey, avant); } catch (e) {} }', a: '' },
  { ops: 'messagerie:repondre', nom: 'droit de répondre non vérifié', fichier: D, de: "const g = await garde(ctx, 'support-mgmt:edit'); if (g) return g;", a: "const g = await garde(ctx, 'support-mgmt'); if (g) return g;" },
];
