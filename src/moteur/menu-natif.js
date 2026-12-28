'use strict';
/* ══ LE MENU DU HAUT EN MODE NATIF (étape 8.3) ══
   Sans page, personne n'envoie le modèle de la barre (appbar.js → menu:modele). La coquille le construit ICI, avec les
   pièces d'appbar.js copiées telles quelles (menu-coeur.js : entrées filtrées par les DROITS, bloc du compte, réglages,
   rôle, session) et l'identité native (staff.js copié). Puis elle le peint par son gestionnaire habituel.

   Les entrées que le site confiait à SA page (run, section) sont TRADUITES en actions de la coquille :
     · « Déconnexion » → natif-deconnexion (la confirmation native, puis session:fermer) ;
     · le thème sombre → natif-sombre (Mode › Jour / Nuit → natif-sombre:jour|nuit) ; position, taille, teinte, densité → natif-regler:clé:valeur (menu:set) ;
     · les sections hôtes (conciliation bancaire, liens d'installation) → leur action native (bankrec, liens).
   ⚠ SÉCURITÉ : le FILTRE PAR LES DROITS est celui du site (modeleFiltre), inchangé — rien n'est ajouté au modèle.
   ⚠ ÉPURÉ (sa règle du 2026-12-01) : une entrée sans équivalent natif est RETIRÉE, jamais laissée muette. */

const { estRetiree } = require('../reglages-groupes');
const REGLABLES = new Set(['mode', 'taille', 'teinte', 'densite']);

/** Traduit une liste d'entrées ; null = retirée. `sous` : le sous-menu qui la porte. */
function traduire(items, sous) {
  return (items || []).map((it) => {
    if (!it || it.sep) return it;
    if (estRetiree(it, sous || '')) return null;   // (2026-12-27) sans objet en natif, ou seconde porte — reglages-groupes.js
    if (it.sub) { const sub = traduire(it.sub, String(it.label || '')); return sub.some((x) => x && !x.sep) ? Object.assign({}, it, { sub }) : null; }
    // une entrée NATIVE : son repli vers la page (run / tab, pour les coquilles anciennes) n'a pas d'objet sans page — retiré
    if (it.app) { const c = Object.assign({}, it); delete c.run; delete c.tab; delete c.section; return c; }
    const base = Object.assign({}, it); delete base.run; delete base.section; delete base.tab;
    if (it.section === 'bankrec' || it.section === 'liens') return Object.assign(base, { app: it.section });
    const r = String(it.run || '');
    if (r === 'Admin._confirmLogout()') return Object.assign(base, { app: 'natif-deconnexion' });
    if (r === 'Admin._toggleUiTheme()') return Object.assign(base, { app: 'natif-sombre' });
    // (2026-12-07) Affichage › Mode : Jour / Nuit — un choix explicite, pas une bascule
    const jn = r.match(/^AppBar\.modeJourNuit\('(jour|nuit)'\)$/);
    if (jn) return Object.assign(base, { app: 'natif-sombre:' + jn[1] });
    const m = r.match(/^AppBar\.regler\('([a-z]+)',\s*'?([\w.]+)'?\)$/);
    if (m && REGLABLES.has(m[1])) return Object.assign(base, { app: 'natif-regler:' + m[1] + ':' + m[2] });
    return null;   // sans équivalent natif : retirée
  }).filter((x) => x !== null)
    // pas de séparateur en tête, en fin, ni doublé (une entrée retirée en laisse parfois)
    .filter((x, i, l) => !(x && x.sep && (i === 0 || i === l.length - 1 || (l[i - 1] && l[i - 1].sep))));
}

/** Le modèle complet, prêt pour menu:modele. `env` : ce que menu-coeur.js attend (Staff = l'identité native…). */
function construire(env, reglages) {
  const M = require('./menu-coeur')(env);
  M.__poserR({ mode: reglages.menuMode || 'haut', taille: Number(reglages.menuTaille) || 1.15, sombre: !!reglages.sombre,
    teinte: reglages.teinte, densite: reglages.densite, themeCouleur: reglages.themeCouleur || 'defaut' });
  const menus = M.modeleFiltre().map((m) => Object.assign({}, m, { items: traduire(m.items) })).filter((m) => m.items.some((x) => x && !x.sep));
  const cpt = M._compteDonnees();
  if (cpt) menus.push({ label: '__compte', entete: cpt, items: traduire(M._compteItems()) });
  menus.push({ label: '__reg', items: traduire(M._reglagesItems()) });
  return { menus, taille: Number(reglages.menuTaille) || 1.15, mode: reglages.menuMode || 'haut', sombre: !!reglages.sombre,
    connecte: !!M.connecte(), role: M._roleCourant() || '' };
}

module.exports = { traduire, construire };
