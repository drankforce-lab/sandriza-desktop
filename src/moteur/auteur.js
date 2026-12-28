'use strict';
/* L'AUTEUR D'UN CONFLIT (2026-12-28) : quand le serveur refuse parce qu'une autre personne a modifié ou tient la fiche, il joint son nom
   affiché, « Julie.T » (`auteur`, lib-suivi.php). Les phrases disent « un autre utilisateur » ; le nom les remplace quand il est connu. */
const { AsyncLocalStorage } = require('async_hooks');
const fil = new AsyncLocalStorage();
const PHRASE = /un autre utilisateur|another user/g;
const MOTIFS = new Set(['conversation_fermee', 'conflit', 'modifie_ailleurs', 'ligne_changee', 'perime', 'modifiee_ailleurs', 'lot_modifie',
  'commande_modifiee', 'introuvable', 'en_envoi', 'en_cours', 'deja_en_cours', 'non_enregistre', 'verrou']);
const propre = (n) => String(n || '').replace(/[<>&"'`]/g, '').trim().slice(0, 80);

/** LE NOM MONTRÉ DANS UN MESSAGE (2026-12-28, sa demande, par sécurité) : prénom.initiale du nom (« Julie.T »). Jamais le nom
    d'utilisateur ni le courriel : ils servent à se connecter. `repli` : « Prénom Nom ». */
const nomAffiche = (s, repli) => {
  let p = String((s && s.firstName) || '').trim(), n = String((s && s.lastName) || '').trim();
  if (!p && !n) { const m = String(repli || '').trim(); if (/@/.test(m) || !/\s/.test(m)) return 'un autre utilisateur'; p = m.split(/\s+/)[0]; n = m.split(/\s+/).pop(); }
  if (!p) return 'un autre utilisateur';
  return propre(p + (n ? '.' + Array.from(n)[0].toUpperCase() : ''));
};
const suivre = (f) => fil.run({ nom: '' }, f);
const noter = (d) => { const c = fil.getStore(); if (c && d && typeof d === 'object' && d.auteur) c.nom = propre(d.auteur); };
const nom = () => (fil.getStore() || {}).nom || '';
const nommer = (texte, n) => (n && typeof texte === 'string' ? texte.replace(PHRASE, () => n) : texte);

/** Un refus : le nom joint par le serveur, sinon demandé pour les fiches nommées par l'opération (`demander(ids)`). */
async function completer(r, args, demander) {
  if (!r || typeof r !== 'object' || r.ok !== false) return r;
  let n = propre(r.parQui) || (r.motif === 'deja_en_cours' ? propre(r.par) : '') || nom();
  if (!n && demander && MOTIFS.has(r.motif)) {
    const ids = (Array.isArray(args) ? args : []).map((a) => (a && typeof a === 'object' ? a.id : a)).filter((x) => typeof x === 'string' && /^[\w-]{4,80}$/.test(x)).slice(0, 5);
    if (ids.length) try { n = propre(((await demander(ids)) || {}).auteur); } catch (e) {}
  }
  return n ? Object.assign({}, r, { parQui: n }, r.detail ? { detail: nommer(r.detail, n) } : {}) : r;
}
module.exports = { nomAffiche, suivre, noter, nom, nommer, completer };
