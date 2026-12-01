'use strict';
/* Les témoins de la configuration : chaque faute DOIT faire rougir le banc configuration. Le cœur est GÉNÉRÉ
   (configuration-coeur.js). */
const K = 'src/moteur/configuration-coeur.js', D = 'src/moteur/domaines/configuration.js';
module.exports = [
  { ops: 'config:heures:ecrire', nom: 'heure mal formée gardée', fichier: K, de: "const _hhmm = (v) => (/^\\d{2}:\\d{2}$/.test(String(v || '')) ? String(v) : '');", a: "const _hhmm = (v) => String(v || '');" },
  { ops: 'config:footer:ecrire', nom: 'slogan non nettoyé', fichier: K, de: "tagline:   String(s.tagline || '').trim().slice(0, 120),", a: "tagline:   String(s.tagline || ''),"  },
  { ops: 'config:livraison:ecrire', nom: 'frais mal formés acceptés', fichier: K, de: 'const num = (v, d) => { const f = parseFloat(v); return (isFinite(f) && f >= 0) ? f : d; };', a: 'const num = (v, d) => parseFloat(v);' },
  { ops: 'config:nav:ecrire', nom: 'libellé non borné', fichier: K, de: "label: String(c.label == null ? '' : c.label).trim().slice(0, 30),", a: "label: String(c.label == null ? '' : c.label).trim()," },
  { ops: 'config:vip:ecrire', nom: 'rabais VIP non borné', fichier: K, de: 'rabaisPct: ent(s.rabaisPct, 1, 90, cur.rabaisPct),', a: 'rabaisPct: parseInt(s.rabaisPct, 10),' },
  { ops: 'config:cles:ecrire', nom: 'clé vide écrasant l’existante', fichier: K, de: 'if (!v) return; // vide : on conserve la clé déjà enregistrée', a: 'if (false) return;' },
  { ops: 'config:transporteurs:donnees', nom: 'relais du serveur oublié', fichier: D, de: 'const r = await env.C().brut(u, Object.assign({}, init || {}));', a: "const r = { ok: false, status: 0, texte: '' };" },
  { ops: 'config:apparence:ecrire', nom: 'thème écrit en lecture seule', fichier: K,
    de: "const _apparenceEcrire = (saisie) => {\n    if (!_hp('config-appearance:edit')) return Promise.resolve({ ok: false, motif: 'lecture_seule' });",
    a: "const _apparenceEcrire = (saisie) => {\n    if (false) return Promise.resolve({ ok: false, motif: 'lecture_seule' });" },
  { ops: 'config:marque:fichier', nom: 'fichier lu hors de la liste de la marque', fichier: K,
    de: "if (!trouve) return { ok: false, motif: 'fichier_inconnu', detail: c };",
    a: "if (!trouve) trouve = { chemin: c };" },
  { ops: 'config:gabarits:gifApercu', nom: 'image animée lue comme du texte', fichier: D,
    de: " || /^email-gif\\.php\\?/.test(u)) {",
    a: ") {" },
  { ops: 'config:bt:sync', nom: 'nom de lot non borné', fichier: K,
    de: "lot: String(p.lot || '').slice(0, 40)",
    a: "lot: String(p.lot || '')" },
  { ops: 'config:icones:ajouter', nom: 'icône déposée sans être réduite', fichier: D,
    de: "return { processIconData: (d) => ex(IP.ICONE, d),",
    a: "return { processIconData: async (d) => d," },
  { ops: 'config:icones:ajouter', nom: 'icône ajoutée en lecture seule', fichier: K,
    de: "const _iconeAjouterCoeur = async (saisie) => {\n    if (!_hp('config-appearance:edit')) return { ok: false, motif: 'lecture_seule' };",
    a: "const _iconeAjouterCoeur = async (saisie) => {\n    if (false) return { ok: false, motif: 'lecture_seule' };" },
];
