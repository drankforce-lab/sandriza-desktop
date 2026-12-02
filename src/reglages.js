'use strict';

/*
 * RÉGLAGES PERSISTANTS DE LA COQUILLE
 * =============================================================================
 * Petit registre local à l'application : position du menu, taille, dimensions
 * de la fenêtre détachée. Un fichier JSON dans le dossier de données du poste
 * (`%APPDATA%\SANDRIZA Admin\reglages.json` sous Windows).
 *
 * ⚠ POURQUOI PAS `localStorage` COMME LE RESTE.
 * Le reste des préférences d'administration vit en Turso, par profil — c'est ce
 * qu'on veut pour tout ce qui suit la PERSONNE. Mais la place du menu suit le
 * POSTE : l'écran de gauche du comptoir n'est pas celui du bureau, et une
 * préférence synchronisée déplacerait le menu d'un poste quand on le bouge sur
 * l'autre. En plus, ces réglages doivent être lus AVANT que la page ne charge —
 * `localStorage` appartient au document, il n'existe pas encore à cet instant.
 *
 * ⚠ JAMAIS DE SECRET ICI : ce fichier est en clair et lisible par l'usager.
 */

const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const DEFAUTS = {
  // 'haut' | 'gauche' | 'droite' | 'fenetre'
  menuMode: 'haut',
  // Facteur d'échelle du menu (1 = taille de base). Borné à la lecture.
  menuTaille: 1.15,
  // (2026-11-18, relooking) Densité d'affichage de TOUTES les fenêtres : 'confortable' | 'compacte'.
  densite: 'confortable',
  teinte: 'epure',   // (2026-11-18) le THÈME du look Épuré (src/teintes.js)
  // Fenêtre détachée : position et dimensions retenues d'une fois à l'autre,
  // y compris sur un second écran (Electron replace la fenêtre sur l'écran
  // correspondant, et la ramène sur l'écran principal si celui-ci a disparu).
  menuFenetre: { width: 260, height: 620, x: null, y: null },
  menuToujoursDevant: true,
  // Position et taille des FENÊTRES DE TRAVAIL (éditeur de produit, de
  // collection, de fournisseur), retenues par TYPE. Elles reprennent ainsi leur
  // place d'une fois à l'autre, y compris sur un second écran.
  fenetres: {},
  /* ⚠⚠ LA PLANIFICATION DE MISE À JOUR VIT ICI, ET C'EST OBLIGATOIRE.
     Sa demande du 2026-09-09 : reporter l'installation de 2, 4 ou 8 heures.
     Une minuterie en mémoire ne survit pas à un redémarrage de l'application —
     or huit heures en couvrent forcément un. Le report serait alors
     silencieusement oublié, et la personne travaillerait sur une version
     périmée en croyant l'avoir seulement reportée.
     `{ quand: <ISO>, version: '5.5.0' }`, ou `null`. */
  majPlanifiee: null,
  // Écrans ancrables : état retenu par écran, 'ancre' (défaut) ou 'detache' —
  // « Tout voir » et la barre latérale rouvrent l'écran comme on l'a laissé.
  ancrage: {},
  // Dossier où l'application écrit les exports. `null` = le dossier standard
  // (Documents › SANDRIZA › Exports), calculé au moment de s'en servir.
  // ⚠ IL A SA PLACE ICI ET NON EN TURSO, pour la même raison que le menu : un
  // chemin suit le POSTE. « D:\Comptabilite » n'existe pas sur l'autre
  // ordinateur, et un réglage synchronisé y ferait échouer chaque export.
  // ⚠ ON GARDE `null` PLUTÔT QUE LE CHEMIN CALCULÉ : écrire le dossier standard
  // en dur le figerait, et un compte Windows renommé (ou un dossier Documents
  // redirigé vers OneDrive, ce qui arrive tout seul) le laisserait pointer dans
  // le vide. `null` veut dire « demande-le au système », pas « je ne sais pas ».
  dossierExports: null,
  /* Le veilleur de commandes doit-il partir en même temps que l'application ?
     ⚠ SA DEMANDE DU 2026-09-06 : « à chaque fois que je pars l'application il ne
     se lance pas automatiquement et je dois avoir une option pour cela ».
     ⚠ ET C'EST BIEN UN RÉGLAGE DE POSTE, comme la place du menu : le veilleur
     s'installe et se règle PAR ORDINATEUR. Le mettre en Turso le ferait démarrer
     sur le portable de quelqu'un d'autre.
     ⚠ VRAI PAR DÉFAUT : il a installé le veilleur pour qu'il veille. Un réglage
     dont la valeur par défaut oblige à un geste de plus pour obtenir le
     comportement évident est un réglage mal posé. */
  veilleurAvecApp: true,
  /* Les BANDEAUX DE TUILES CHIFFRÉES qu'on a choisi de masquer, par fenêtre :
     `{ remboursements: true, factures: true }`. Absent = visible.
     ⚠ SA DEMANDE DU 2026-09-14 : « partout où tu as ces tuiles, je dois pouvoir
     les retirer au besoin en les masquant ». Elles occupent le haut de l'écran
     en permanence alors qu'on ne les lit qu'une fois de temps en temps ; sur un
     petit écran, elles poussent la table hors de vue.
     ⚠ ET C'EST BIEN UN RÉGLAGE DE POSTE, comme la place du menu : c'est la
     HAUTEUR DE L'ÉCRAN qui décide. L'écran du comptoir n'est pas celui du
     bureau, et une préférence synchronisée replierait les totaux du bureau
     parce qu'on les a repliés au comptoir.
     ⚠ ON NE GARDE QUE LES « MASQUÉS » : une fenêtre absente de la table est
     visible. Écrire `false` partout ferait grossir le fichier d'une ligne par
     fenêtre pour dire « rien de spécial ». */
  tuilesMasquees: {},
  /* Les notifications de bureau des RAPPELS (2026-10-02) : un interrupteur, et
     le releve de ceux deja annonces AUJOURD HUI — relancer l application le
     meme jour ne les re-annonce pas. Voir src/rappels-notif.js. */
  notifRappels: true,
  rappelsNotifies: { jour: '', ids: [] },
};

let _cache = null;

const chemin = () => path.join(app.getPath('userData'), 'reglages.json');

// ⚠ RENOMMER L'APPLICATION DÉPLACE SON DOSSIER DE DONNÉES.
// `userData` est dérivé de `productName` : passer de « SANDRIZA Admin » à
// « Administration Sandriza » (2026-08-06) fait pointer Electron vers un dossier
// VIDE. Sans ce rattrapage, l'ancrage du menu, sa taille et la position de la
// fenêtre détachée seraient silencieusement oubliés — et la personne
// conclurait, à raison, que la mise à jour a perdu ses réglages.
// Une seule reprise, au premier lancement : après quoi le fichier existe au
// nouvel endroit et cette branche ne sert plus.
const ANCIENS_NOMS = ['SANDRIZA Admin'];

function repriseAncien() {
  try {
    const parent = path.dirname(app.getPath('userData'));
    for (const nom of ANCIENS_NOMS) {
      const vieux = path.join(parent, nom, 'reglages.json');
      if (fs.existsSync(vieux)) return JSON.parse(fs.readFileSync(vieux, 'utf8')) || {};
    }
  } catch { /* rien à reprendre : on repart des défauts */ }
  return null;
}

function lire() {
  if (_cache) return _cache;
  let brut = {};
  try {
    const txt = fs.readFileSync(chemin(), 'utf8');
    brut = JSON.parse(txt) || {};
  } catch {
    brut = repriseAncien() || {};   // absent : on regarde l'ancien dossier
  }
  /* (2026-12-02, sa remarque : « j'ai pas mon fond nuit ») L'APPLICATION D'ESSAI a son propre dossier : elle démarrait sur les
     réglages par défaut (thème clair, menu…). UNE FOIS, elle reprend ceux du POSTE de l'application normale (« Administration
     Sandriza ») — sauf ses réglages imposés (src/essai.js : boutique de test, mode natif, cadre), qui restent les siens. */
  try {
    const E = require('./essai');
    if (E.actif && !brut.__repriseEssai) {
      const vrai = path.join(path.dirname(app.getPath('userData')), 'Administration Sandriza', 'reglages.json');
      let r = {}; try { r = JSON.parse(fs.readFileSync(vrai, 'utf8')) || {}; } catch (e) { r = {}; }
      Object.keys(E.reglages).forEach((k) => { delete r[k]; });
      brut = { ...brut, ...r, __repriseEssai: true };
      try { fs.mkdirSync(path.dirname(chemin()), { recursive: true }); fs.writeFileSync(chemin(), JSON.stringify(brut, null, 2), 'utf8'); } catch (e) {}
    }
  } catch (e) {}
  _cache = { ...DEFAUTS, ...brut, menuFenetre: { ...DEFAUTS.menuFenetre, ...(brut.menuFenetre || {}) } };
  // Bornes : un fichier édité à la main ne doit pas pouvoir produire un menu
  // invisible (échelle 0) ou plus large que l'écran.
  const t = parseFloat(_cache.menuTaille);
  _cache.menuTaille = Number.isFinite(t) ? Math.max(0.85, Math.min(1.8, t)) : DEFAUTS.menuTaille;
  if (!['haut', 'gauche', 'droite', 'fenetre'].includes(_cache.menuMode)) {
    _cache.menuMode = DEFAUTS.menuMode;
  }
  return _cache;
}

function ecrire(patch) {
  const suivant = { ...lire(), ...patch };
  _cache = suivant;
  try {
    fs.mkdirSync(path.dirname(chemin()), { recursive: true });
    fs.writeFileSync(chemin(), JSON.stringify(suivant, null, 2), 'utf8');
  } catch { /* disque plein ou dossier verrouillé : on garde au moins le cache */ }
  return suivant;
}

// L'application d'ESSAI du mode natif (src/essai.js) : ses réglages imposés passent avant ceux du fichier
const ESSAI = require('./essai');
const get = (cle) => (Object.prototype.hasOwnProperty.call(ESSAI.reglages, cle) ? ESSAI.reglages[cle] : lire()[cle]);
const set = (cle, valeur) => ecrire({ [cle]: valeur });

module.exports = { lire, ecrire, get, set, DEFAUTS };
