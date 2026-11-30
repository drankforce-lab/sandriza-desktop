'use strict';
/* Les témoins de la vente au comptoir : chaque faute DOIT faire rougir le banc vente. Le cœur est GÉNÉRÉ
   (vente-coeur.js, d'admin.js et data.js) : le fausser prouve que le banc voit une règle de caisse qui dériverait ;
   fausser l'environnement (domaines/vente.js, ecritures.js) prouve qu'il voit un nom du site mal branché. */
const K = 'src/moteur/vente-coeur.js', D = 'src/moteur/domaines/vente.js', E = 'src/moteur/ecritures.js';
module.exports = [
  // l'environnement
  { ops: 'caisse:vendre', nom: 'vendre avec la lecture seule', fichier: D, de: "(!(await ctx.droit('orders:edit')) ? non('droit') : null)", a: "(!(await ctx.droit('orders')) ? non('droit') : null)" },
  { ops: 'caisse:vendre', nom: 'confirmation sans la session', fichier: D, de: '_currentSessionToken: () => st.jeton,', a: '_currentSessionToken: () => null,' },
  { ops: 'caisse:vendre', nom: 'journal du personnel muet', fichier: D, de: 'if (c.effets && c.effets.journalPersonnel) c.effets.journalPersonnel(type, action, extra);', a: '' },
  { ops: 'caisse:vendre', nom: 'profil du client non mis à jour', fichier: D, de: 'updateUser: (id, data) => F.clientMaj(C(), id, data),', a: 'updateUser: () => null,' },
  { ops: 'caisse:fileEnvoyer', nom: 'avis de coupure non tu', fichier: E, de: "  if ((e.__szCaisseHorsLigne || 0) > t && /order|invoice|commande|facture|seq/i.test(String(libelle || ''))) return;\n", a: '' },
  { ops: 'caisse:tapDemarrer', nom: 'adresse Tap to Pay sans la page', fichier: D, de: "get origin() { return st.lieu.origin || ''; }", a: "get origin() { return ''; }" },
  { ops: 'caisse:vendre', nom: 'impression laissée à personne', fichier: D, de: 'printInvoice: (id) => { const c = C(); if (c.effets && c.effets.factureImprimer) c.effets.factureImprimer(id); },', a: 'printInvoice: () => {},' },
  // le cœur
  { ops: 'caisse:vendre', nom: 'vente anonyme permise', fichier: K, de: "if (!nom) return { ok: false, motif: 'client_requis', avis };", a: '' },
  { ops: 'caisse:vendre', nom: 'lien de paiement « livré »', fichier: K, de: "status: (moyen === 'lien') ? 'pending' : 'delivered',", a: "status: 'delivered'," },
  { ops: 'caisse:vendre', nom: 'stock décompté avant le paiement', fichier: K, de: "if (moyen !== 'lien' && !_hl) {", a: 'if (!_hl) {' },
  { ops: 'caisse:vendre', nom: 'client existant non relié', fichier: K, de: 'const dejaLa = _posClients().find(u => _posNorm(u.email) === _posNorm(courriel));', a: 'const dejaLa = null;' },
  { ops: 'caisse:vendre', nom: 'consentement marketing présumé', fichier: K, de: 'emailConsent: false, smsConsent: false,', a: 'emailConsent: true, smsConsent: false,' },
  { ops: 'caisse:vendre', nom: 'numérotation devinable', fichier: K, de: 'const pas = _NO_PAS_MIN + Math.floor(Math.random() * (_NO_PAS_MAX - _NO_PAS_MIN + 1));', a: 'const pas = 1;' },
  { ops: 'caisse:vendre', nom: 'l’année en clair', fichier: K, de: 'const _NO_SERIE_BASE = 2024;', a: 'const _NO_SERIE_BASE = 0;' },
  { ops: 'caisse:vendre', nom: 'numéro pris : échec au lieu de renuméroter', fichier: K, de: "if (essai < 3 && (code === 'numero_pris'", a: "if (essai < 3 && (code === 'jamais'" },
  { ops: 'caisse:vendre', nom: 'rabais de vente sans NIP accepté', fichier: K, de: "if (!_chef && tt.rab > 0 && !_rabNip) return { ok: false, motif: 'rabais_nip_requis', avis };", a: '' },
  { ops: 'caisse:vendre', nom: 'NIP non vérifiable accepté hors ligne', fichier: K, de: "if (_aVerifier.length && _hl) return { ok: false, motif: 'nip_hors_ligne', avis };", a: '' },
  { ops: 'caisse:vendre', nom: 'points attribués à une vente en file', fichier: K, de: 'if (cliId && moyen !== \'lien\' && nuageOk && !_enFile', a: 'if (cliId && moyen !== \'lien\' && !_enFile' },
  { ops: 'caisse:vendre', nom: 'file : les points d’un client oubliés', fichier: K, de: 'fait: { stock: stockOk, points: !cliId } });', a: 'fait: { stock: stockOk, points: true } });' },
  { ops: 'caisse:tapDemarrer', nom: 'Tap to Pay sous 1 $', fichier: K, de: "if (!(cents >= 100)) return { ok: false, motif: 'tap_minimum' };", a: '' },
  { ops: 'caisse:fileEnvoyer', nom: 'file : le stock jamais décompté', fichier: K, de: 'if (!v.fait.stock) {', a: 'if (false) {' },
  { ops: 'caisse:fileEnvoyer', nom: 'file : numéro pris non renuméroté', fichier: K, de: "if (essai < 3 && String((e && e.message) || '') === 'numero_pris') {", a: 'if (false) {' },
  { ops: 'caisse:fileEnvoyer', nom: 'file : envoyée sans personne en session', fichier: K, de: 'if (!_perso) { const a0', a: 'if (false) { const a0' },
  { ops: 'caisse:fileRelancer', nom: 'relance sans lever le refus', fichier: K, de: 'a.forEach((v) => { delete v.refus; });', a: '' },
  { ops: 'caisse:verifierPaiement', nom: 'stock décompté sans « paid »', fichier: K, de: "if (etat === 'paid') {", a: "if (etat === 'paid' || etat === 'underpaid') {" },
];
