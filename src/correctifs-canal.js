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
const CHERCHER_APRES = 30 * 1000, TOUTES_LES_ESSAI = 5 * 60 * 1000, TOUTES_LES_PROD = 5 * 60 * 1000;   // (9.3.0, natif en production : « on corrige directement sur la production ») comme l’essai

/* (2026-12-02, sa demande : « change de version sur le même pattern qu'avant ») LA VERSION AFFICHÉE d'une installation
   corrigée : le correctif n° N de la base 9.3.0 se lit « 9.3.N » (le dernier chiffre avance de N). ⚠ Affichage seulement :
   les comparaisons de mises à jour complètes gardent la vraie version — la PROCHAINE version complète doit donc dépasser
   la dernière version affichée (ex. affichée 9.4.2 → livrer 9.4.3 ou plus). */
const versionDe = (base, numero) => {
  const m = /^(\d+)\.(\d+)\.(\d+)(.*)$/.exec(String(base || ''));
  let n = Number(numero) || 0;
  if (!m || n <= 0) return String(base || '');
  /* ⚠ LE DERNIER CHIFFRE NE DÉPASSE PAS 75 (2026-12-27, son barème : « si on est en 9.3.75 et que l'on change, on passe en
     9.4.0 »). Les correctifs 76 à 141 de la 9.3.0 ont été affichés 9.3.76 à 9.3.141 avant ce rappel : ils gardent leur
     numéro, et le n° 142 est la 9.4.0 ; puis 9.4.75 → 9.5.0. */
  if (m[1] + '.' + m[2] + '.' + m[3] === '9.3.0') { if (n <= 141) return '9.3.' + n + m[4]; n -= 66; }
  const total = Number(m[3]) + n;
  return m[1] + '.' + (Number(m[2]) + Math.floor(total / 76)) + '.' + (total % 76) + m[4];
};
const versionAffichee = (vraie) => {
  const c = global.__szCorrectif || {};
  return (c.base && c.numero && String(c.base) === String(vraie)) ? versionDe(c.base, c.numero) : String(vraie || '');
};

function lancer({ app, dialog, fenetre, journal, relancer, demander, annoncer }) {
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
  /* (2026-12-07, sa capture : « Vérifier les mises à jour » répondait « à jour, 9.3.0 » avec 72 correctifs posés) chercher
     RÉPOND maintenant, pour que la vérification manuelle cherche AUSSI les correctifs : { nouveau: n } | { aJour, attente } |
     { erreur } | { occupe }. */
  const chercher = async () => {
    if (enCours) return { occupe: true }; enCours = true;
    try {
      const url = ORIGINE + '/correctifs/' + encodeURIComponent(info.canal) + '/' + encodeURIComponent(info.base) + '/';
      const r = await fetch(url + 'dernier.json', { cache: 'no-store' });
      if (!r.ok) return { erreur: 'http ' + r.status };
      const n = Number((await r.json()).numero) || 0;
      const e = C.lireEtat(userData, info.base);
      const attente = (e.enAttente && (!e.actif || e.enAttente > e.actif)) ? e.enAttente : 0;
      if (!n || (e.actif && n <= e.actif) || (e.enAttente && n <= e.enAttente) || (e.refuses || []).includes(n)) return { aJour: true, attente };
      const lire = async (f) => { const x = await fetch(url + f, { cache: 'no-store' }); return x.ok ? x.text() : ''; };
      const [texte, sig] = [await lire('paquet-' + n + '.json'), await lire('paquet-' + n + '.sig')];
      const v = C.verifier(texte, sig, { base: info.base, canal: info.canal }, cle);
      if (!v.ok || v.paquet.numero !== n) { dire('correctif ' + n + ' REFUSÉ : ' + (v.motif || 'numéro') + (v.detail ? ' (' + v.detail + ')' : '')); return { erreur: 'refusé' }; }
      const i = C.installer(userData, v.paquet);
      if (!i.ok) { dire('correctif ' + n + ' non installé : ' + i.motif); return { erreur: 'non installé' }; }
      dire('correctif ' + n + ' vérifié et mis de côté — appliqué au prochain démarrage (rien ne change pendant que l’application tourne)');
      /* (2026-12-02, sa demande : « affiché dans l'espace à gauche de broubob dans la barre comme les mises à jour, une
         notification, et si on clique on peut l'installer ») plus de boîte qui s'impose : main.js l'annonce dans la barre
         d'état et par une notification ; le clic propose le redémarrage. */
      if (typeof annoncer === 'function') { annoncer({ numero: n, version: versionDe(info.base, n), note: String(v.paquet.note || '') }); return { nouveau: n }; }
      const w = fenetre ? fenetre() : null;
      // (2026-12-02, sa remarque : « il vient d'arriver » — longtemps après l'installation) la boîte DEVANT, pas derrière la fenêtre
      try { if (w && !w.isDestroyed()) { if (w.isMinimized && w.isMinimized()) w.restore(); w.show(); w.focus(); } } catch (e) {}
      /* (2026-12-02, sa demande : « que les corrections soient PROPOSÉES et non installées si l'application roule, surtout en
         production — qu'elles s'installent au redémarrage seulement ») C'était déjà le cas — le correctif est MIS DE CÔTÉ et
         l'amorce l'applique au démarrage suivant — mais la boîte le disait mal. Elle le dit, et le choix par défaut est d'ATTENDRE. */
      /* (2026-12-02, sa capture : « rendre cela plus professionnel et visuellement plus épuré ») un titre court, la note, une ligne. */
      const TITRE = 'Mise à jour prête';
      const RIEN = 'Elle s’installera au prochain démarrage.';
      let maintenant = false;
      if (typeof demander === 'function') {
        /* (2026-12-02, sa capture : « c'est pas beau ça » — la boîte grise de Windows) LA BOÎTE DE L'APPLICATION, au thème
           (main.js dialogueApp, fenetres/dialogue.js). Fermée (croix, Échap) : « au prochain démarrage ». */
        const r = await demander({ genre: 'choix', titre: TITRE, texte: String(v.paquet.note || 'Une correction de l’application.'), note: RIEN,
          boutons: [{ id: 'plus-tard', lib: 'Plus tard', prim: true }, { id: 'maintenant', lib: 'Redémarrer' }] });
        maintenant = r === 'maintenant';
      } else {
        const res = await dialog.showMessageBox(w && !w.isDestroyed() ? w : undefined, { type: 'info', title: 'Correctif', message: TITRE,
          detail: (v.paquet.note ? v.paquet.note + '\n\n' : '') + RIEN,
          buttons: ['Plus tard', 'Redémarrer'], defaultId: 0, cancelId: 0, noLink: true });
        maintenant = !!(res && res.response === 1);
      }
      /* ⚠ (2026-12-02, il a dû forcer l'arrêt) app.quit() seul ne quitte PAS : le X de l'application CACHE (icône de veille),
         et la relance ne partait jamais. main.js passe `relancer` — la vraie sortie (quitterVraiment), comme la bascule de boutique. */
      if (maintenant) { if (typeof relancer === 'function') relancer(); else { app.relaunch(); app.quit(); } }
      return { nouveau: n };
    } catch (e) { dire('recherche : ' + ((e && e.message) || e)); return { erreur: String((e && e.message) || e) }; }
    finally { enCours = false; }
  };
  // un correctif déjà mis de côté (« Plus tard », ou arrivé juste avant de fermer) : annoncé de nouveau à ce démarrage
  try { const e0 = C.lireEtat(userData, info.base); if (e0.enAttente && (!e0.actif || e0.enAttente > e0.actif) && typeof annoncer === 'function') annoncer({ numero: e0.enAttente, version: versionDe(info.base, e0.enAttente), note: '' }); } catch (e) {}
  const t1 = setTimeout(chercher, CHERCHER_APRES); if (t1.unref) t1.unref();
  const t2 = setInterval(chercher, info.canal === 'essai' ? TOUTES_LES_ESSAI : TOUTES_LES_PROD); if (t2.unref) t2.unref();
  return { chercher };
}
lancer.versionDe = versionDe;
lancer.versionAffichee = versionAffichee;
module.exports = lancer;
