'use strict';
/* Les témoins des réglages (téléphonie, lancement) : chaque faute DOIT faire rougir le banc reglages. Le cœur est GÉNÉRÉ
   (reglages-coeur.js) ; l'environnement (l'origine de la page, le relais du serveur) est dans le domaine. */
const K = 'src/moteur/reglages-coeur.js', D = 'src/moteur/domaines/reglages.js';
module.exports = [
  { ops: 'config:telephonie:ecrire', nom: 'écriture permise en lecture seule', fichier: K,
    de: "const _telephonieEcrireCoeur = async (saisie) => {\n    if (!_hp('config-comms:edit')) return { ok: false, motif: 'lecture_seule' };",
    a: "const _telephonieEcrireCoeur = async (saisie) => {\n    if (false) return { ok: false, motif: 'lecture_seule' };" },
  { ops: 'config:lancement:basculer', nom: 'bascule permise en lecture seule', fichier: K,
    de: "const _lancementBasculerCoeur = async (action) => {\n    if (!_hp('config-system:edit')) return { ok: false, motif: 'lecture_seule' };",
    a: "const _lancementBasculerCoeur = async (action) => {\n    if (false) return { ok: false, motif: 'lecture_seule' };" },
  { ops: 'config:telephonie:donnees', nom: 'origine de la page oubliée (webhooks faux)', fichier: D,
    de: "location: { get origin() { return String((env.C().etat.__lieuPage || {}).origin || ''); },",
    a: "location: { get origin() { return ''; }," },
  { ops: 'config:lancement:donnees', nom: 'relais du serveur oublié', fichier: D,
    de: "const r = await env.C().brut(String(url), Object.assign({}, init || {}));",
    a: "const r = { ok: false, status: 0, texte: '' };" },
  { ops: 'config:automations:email', nom: 'courriel écrit en lecture seule', fichier: K,
    de: "const _automationEmailEcrire = async (saisie) => {\n    if (!_hp('config-comms:edit')) return { ok: false, motif: 'lecture_seule' };",
    a: "const _automationEmailEcrire = async (saisie) => {\n    if (false) return { ok: false, motif: 'lecture_seule' };" },
  { ops: 'config:automations:stats', nom: 'métriques écrites en lecture seule', fichier: K,
    de: "const _automationStatsEcrire = async (actifs) => {\n    if (!_hp('config-comms:edit')) return { ok: false, motif: 'lecture_seule' };",
    a: "const _automationStatsEcrire = async (actifs) => {\n    if (false) return { ok: false, motif: 'lecture_seule' };" },
  { ops: 'config:automations:donnees', nom: 'courriel de repli oublié', fichier: K,
    de: "(localStorage.getItem(j.emailKey) || j.fallbackKeys.map((k) => localStorage.getItem(k)).find(Boolean) || '')",
    a: "(localStorage.getItem(j.emailKey) || '')" },
];
