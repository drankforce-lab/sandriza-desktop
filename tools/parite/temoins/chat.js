'use strict';
/* Les témoins du chat : chaque faute DOIT faire rougir le banc chat. Le cœur est GÉNÉRÉ (chat-coeur.js). */
const K = 'src/moteur/chat-coeur.js', D = 'src/moteur/domaines/chat.js';
module.exports = [
  { ops: 'chat:repondre', nom: 'réponse vide envoyée', fichier: K, de: "if (!txt) return { ok: false, motif: 'vide' };", a: '' },
  { ops: 'chat:repondre', nom: 'fermée ailleurs puis rouverte', fichier: K, de: "if (s.status === 'closed' && vu !== 'closed') return", a: 'if (false) return' },
  { ops: 'chat:repondre', nom: 'reprise d’une conversation déjà prise', fichier: K, de: "if (!s.assignedTo) TursoDB.marketing('chat_prendre'", a: "TursoDB.marketing('chat_prendre'" },
  { ops: 'chat:repondre', nom: 'refus du serveur annoncé envoyé', fichier: K, de: "if (_v === false) return { ok: false, motif: 'nuage'", a: "if (false) return { ok: false, motif: 'nuage'" },
  { ops: 'chat:statut', nom: 'fermée ailleurs non reportée', fichier: K, de: "if (v.error === 'conversation_fermee') { s.status = 'closed';", a: "if (v.error === 'conversation_fermee') {" },
  { ops: 'chat:statut', nom: 'état inconnu accepté', fichier: K, de: "const ok = ['pending', 'open', 'closed'].indexOf(statut) >= 0;", a: 'const ok = true;' },
  { ops: 'chat:liste', nom: 'conversations périmées gardées', fichier: K, de: 'const convs = (r.conversations || []).filter(_encoreConservable);', a: 'const convs = (r.conversations || []);' },
  { ops: 'chat:liste', nom: 'pas de repli sur la copie locale', fichier: D, de: 'return d ? Object.assign({ ok: true }, d) : non(\'echec\');\n  },\n  \'chat:lire\'', a: 'return non(\'echec\');\n  },\n  \'chat:lire\'' },
  { ops: 'chat:cfg:ecrire', nom: 'courriel d’avis mal écrit accepté', fichier: K, de: "if (m && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(m)) return { ok: false, motif: 'courriel' };", a: '' },
  { ops: 'chat:cfg:ecrire', nom: 'conflit de version ignoré', fichier: K, de: "return v && v.stale ? { ok: false, motif: 'perime'", a: "return v && v.stale ? null : 0 ? { ok: false, motif: 'perime'" },
  { ops: 'chat:cfg:photo', nom: 'photo trop lourde acceptée', fichier: K, de: "if (s.length > 1200000)        return { ok: false, motif: 'trop_gros' };", a: '' },
  { ops: 'chat:cfg:ecrire', nom: 'copie locale non suivie après le serveur', fichier: 'src/moteur/site-env.js', de: '_lsSetOrig: (k, v) => { if (C().magasin.get(k) !== String(v)) C().magasin.set(k, String(v)); },', a: '_lsSetOrig: () => {},' },
];
