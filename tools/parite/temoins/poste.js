'use strict';
/* Les témoins du poste : chaque faute DOIT faire rougir le banc poste. Le cœur est GÉNÉRÉ (poste-coeur.js). */
const K = 'src/moteur/poste-coeur.js';
module.exports = [
  { ops: 'repertoire:ajouter', nom: 'doublon de fournisseur accepté', fichier: K, de: "if (deja) return { ok: false, motif: 'deja_present', nom: s.name };", a: '' },
  { ops: 'repertoire:donnees', nom: 'filtre de catégorie ignoré', fichier: K, de: '&& (!c || s.cat === c) && (!p || s.country === p)', a: '&& (!p || s.country === p)' },
  { ops: 'presence:message', nom: 'message trop long accepté', fichier: K, de: "if (t.length > 500) return { ok: false, motif: 'trop_long' };", a: '' },
  { ops: 'presence:liste', nom: 'code du rôle au lieu de son nom', fichier: K, de: "roleLabel: (_R[x.role] && _R[x.role].label) || x.role || ''", a: "roleLabel: x.role || ''" },
  { ops: 'maintenance:ecrire', nom: 'mode inconnu envoyé au serveur', fichier: K, de: "if (m !== 'poser' && m !== 'lever' && m !== 'prolonger') return { ok: false, motif: 'parametre' };", a: '' },
  { ops: 'tableau:attention', nom: 'paiement en attente jamais signalé', fichier: K, de: "const att = cmds.filter((o) => o.status === 'pending' && age(o) > J);", a: 'const att = [];' },
];
