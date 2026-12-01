'use strict';
/* Les témoins du domaine divers : chaque faute DOIT faire rougir le banc divers. Le cœur est GÉNÉRÉ (divers-coeur.js). */
const K = 'src/moteur/divers-coeur.js';
module.exports = [
  { ops: 'assistante:demander', nom: 'question vide acceptée', fichier: K, de: "if (!q) return { ok: false, motif: 'vide' };", a: '' },
  { ops: 'stats:telephonie', nom: 'téléphonie désactivée ignorée', fichier: K, de: "if (!c.enabled) return { ok: false, motif: 'tel_desactive' };", a: '' },
  { ops: 'recherche:partout', nom: 'recherche d’une lettre acceptée', fichier: K, de: "if (!mots.length || mots.join('').length < 2) return { ok: true, resultats: [] };", a: "if (!mots.length) return { ok: true, resultats: [] };" },
  { ops: 'verrous:liste', nom: 'portée inconnue acceptée', fichier: K, de: "if (!demandees.length) return _non('portee_inconnue');", a: '' },
  { ops: 'ui:repli', nom: 'nom de panneau non vérifié', fichier: K, de: "if (!/^[a-z0-9_]{1,40}$/.test(nom)) return { ok: false, motif: 'introuvable', detail: 'nom de panneau invalide' };", a: '' },
  { ops: 'produits:lot', nom: 'lot vide accepté', fichier: K, de: "if (!liste.length) return _non('aucun_produit');", a: '' },
  { ops: 'nip:etat', nom: 'NIP ouvert à l’administrateur', fichier: K, de: "String(c.role || '').toLowerCase() === 'superadmin'", a: "String(c.role || '').toLowerCase() !== ''" },
  { ops: 'collection:enregistrer', nom: 'collection modifiée sans prendre le verrou', fichier: 'src/moteur/domaines/divers.js',
    de: "    verrouPrendre: async (portee, id) => env.C().verrous.prendre(env.C(), String(portee || ''), String(id || '')),",
    a: "    verrouPrendre: async () => ({ ok: true, obtenu: true })," },
  { ops: 'collection:enregistrer', nom: 'publication « nouvelle collection » oubliée', fichier: 'src/moteur/domaines/divers.js',
    de: "    Social: { triggerPattern: (type, c) => { if (fx().social) fx().social(type, c); } },",
    a: "    Social: { triggerPattern: () => {} }," },
  { ops: 'collection:enregistrer', nom: 'traduction de la collection oubliée', fichier: 'src/moteur/domaines/divers.js',
    de: "    Lang: { autoTranslate: (t) => (fx().traduireTexte ? fx().traduireTexte(t) : Promise.resolve('')) },",
    a: "    Lang: undefined," },
];
