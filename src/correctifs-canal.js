'use strict';
/* ══ LE CANAL DES CORRECTIFS (2026-12-02) — chercher, vérifier, installer, proposer le redémarrage ══
   https://www.sandriza.com/correctifs/<canal>/<version>/dernier.json → { numero } ; paquet-<n>.json et paquet-<n>.sig à côté.
   Le canal : « essai » pour l'application d'essai du mode natif (src/essai.js), « production » sinon. Un correctif n'est
   jamais appliqué sans être VÉRIFIÉ (src/correctifs.js : signature ed25519, version, canal, empreintes, chemins) ; il
   s'applique au REDÉMARRAGE (l'amorce) et revient en arrière seul s'il empêche de démarrer.
   Ce module SE CORRIGE par correctif (l'amorce et correctifs.js, non). */
const ORIGINE = 'https://www.sandriza.com';
const CONFIRMER_APRES = 60 * 1000;          // un démarrage tenu une minute est « réussi » (le correctif en essai est gardé)
/* (2026-12-02, sa question : « pourquoi tu ne pousses pas les mises à jour dans l'application ? ») toutes les 6 h, un correctif
   publié pendant qu'elle tourne n'arrivait qu'au redémarrage suivant. Essai : toutes les 5 min ; production : toutes les heures. */
const CHERCHER_APRES = 30 * 1000, TOUTES_LES_ESSAI = 5 * 60 * 1000, TOUTES_LES_PROD = 3600 * 1000;

module.exports = function lancer({ app, dialog, fenetre, journal, relancer }) {
  const C = require('./correctifs');
  /* la clé DU CANAL ; absente → aucun correctif. ⚠ Les premières versions d'essai (4933f145) portent l'ANCIEN format — une seule
     clé, une chaîne : celle de l'essai. Ce fichier se corrige par correctif, pas correctifs-cle.js : il doit lire les deux. */
  const _K = require('./correctifs-cle');
  // ⚠ info AVANT la clé : la clé dépend du canal (2026-12-02 : l'ordre inverse plantait le canal au démarrage, en silence)
  const info = global.__szCorrectif || {};
  const cle = (typeof _K === 'string' ? (info.canal === 'essai' ? _K : null) : ((_K || {})[info.canal] || null));
  const dire = (m) => { try { (journal || console.log)('[correctifs] ' + m); } catch (e) {} };
  if (info.erreur) dire('amorce : ' + info.erreur);
  if (!info.base) return;
  if (!cle) { dire('canal « ' + info.canal + ' » : aucune clé publique — aucun correctif accepté'); return; }
  const userData = app.getPath('userData');
  if (info.numero) {
    dire('correctif ' + info.numero + ' appliqué (' + (info.fichiers || []).length + ' fichier(s))');
    const t = setTimeout(() => { try { if (C.confirmer(userData, info.base)) dire('correctif ' + info.numero + ' confirmé'); } catch (e) {} }, CONFIRMER_APRES);
    if (t.unref) t.unref();
  }
  let enCours = false;
  const chercher = async () => {
    if (enCours) return; enCours = true;
    try {
      const url = ORIGINE + '/correctifs/' + encodeURIComponent(info.canal) + '/' + encodeURIComponent(info.base) + '/';
      const r = await fetch(url + 'dernier.json', { cache: 'no-store' });
      if (!r.ok) return;
      const n = Number((await r.json()).numero) || 0;
      const e = C.lireEtat(userData, info.base);
      if (!n || (e.actif && n <= e.actif) || (e.enAttente && n <= e.enAttente) || (e.refuses || []).includes(n)) return;
      const lire = async (f) => { const x = await fetch(url + f, { cache: 'no-store' }); return x.ok ? x.text() : ''; };
      const [texte, sig] = [await lire('paquet-' + n + '.json'), await lire('paquet-' + n + '.sig')];
      const v = C.verifier(texte, sig, { base: info.base, canal: info.canal }, cle);
      if (!v.ok || v.paquet.numero !== n) { dire('correctif ' + n + ' REFUSÉ : ' + (v.motif || 'numéro') + (v.detail ? ' (' + v.detail + ')' : '')); return; }
      const i = C.installer(userData, v.paquet);
      if (!i.ok) { dire('correctif ' + n + ' non installé : ' + i.motif); return; }
      dire('correctif ' + n + ' vérifié et installé — au prochain redémarrage');
      const w = fenetre ? fenetre() : null;
      // (2026-12-02, sa remarque : « il vient d'arriver » — longtemps après l'installation) la boîte DEVANT, pas derrière la fenêtre
      try { if (w && !w.isDestroyed()) { if (w.isMinimized && w.isMinimized()) w.restore(); w.show(); w.focus(); } } catch (e) {}
      const res = await dialog.showMessageBox(w && !w.isDestroyed() ? w : undefined, { type: 'info', title: 'Correctif',
        message: 'Un correctif est prêt (n° ' + n + ')',
        detail: (v.paquet.note ? v.paquet.note + '\n\n' : '') + 'Il s’appliquera au prochain redémarrage de l’application.',
        buttons: ['Redémarrer maintenant', 'Plus tard'], defaultId: 0, cancelId: 1, noLink: true });
      /* ⚠ (2026-12-02, il a dû forcer l'arrêt) app.quit() seul ne quitte PAS : le X de l'application CACHE (icône de veille),
         et la relance ne partait jamais. main.js passe `relancer` — la vraie sortie (quitterVraiment), comme la bascule de boutique. */
      if (res && res.response === 0) { if (typeof relancer === 'function') relancer(); else { app.relaunch(); app.quit(); } }
    } catch (e) { dire('recherche : ' + ((e && e.message) || e)); }
    finally { enCours = false; }
  };
  const t1 = setTimeout(chercher, CHERCHER_APRES); if (t1.unref) t1.unref();
  const t2 = setInterval(chercher, info.canal === 'essai' ? TOUTES_LES_ESSAI : TOUTES_LES_PROD); if (t2.unref) t2.unref();
  return { chercher };
};
