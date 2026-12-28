'use strict';
/*
 * LE REGROUPEMENT DE LA PAGE RÉGLAGES (2026-12-27, sa demande : « un gros travail de regroupement de menus … et une
 * détermination de la pertinence de certains menus, maintenant natifs »)
 * =============================================================================
 * Le menu Configuration garde ses sous-menus (droits, ordre, source : appbar.js) ; ICI on décide seulement où chaque
 * entrée paraît sur la page. Une entrée est reconnue par son ACTION (`app`), jamais par son libellé : renommer une
 * entrée ne la déplace pas.
 * ⚠ AUCUNE ENTRÉE PERDUE : une action inconnue d'ici (une nouveauté) tombe dans « Données et système ».
 * ⚠ AUCUN DROIT ICI : le modèle reçu est déjà filtré par les droits de la personne.
 */

/* RETIRÉES de l'application (barre, Ctrl K et page) — voir menu-natif.js.
   · config-models : plus aucune fenêtre ne génère de photo à partir de ces modèles (les photos restent en base) ;
   · devtools : ouvrait les outils de l'ancienne page web ; F12 reste dans les fenêtres ;
   · la seconde porte de config-cles (Sécurité) et d'objectifs (Modules) : la première suffit. */
const RETIREES = [
  { app: 'config-models' }, { app: 'devtools' },
  { app: 'config-cles', sous: 'Sécurité' }, { app: 'objectifs', sous: 'Modules' },
];
const estRetiree = (it, sous) => !!it && RETIREES.some((r) => r.app === it.app && (!r.sous || r.sous === sous));

/* ABSENTES DE LA PAGE seulement (Ctrl K les trouve toujours) : le poste vit dans Mon profil › Ce poste ; le compte,
   dans la carte du profil ; les rapports d'encan s'ouvrent depuis l'encan. */
const HORS_PAGE = new Set(['autolaunch-toggle', 'veille-toggle', 'exports', 'exports-choisir',
  'profil', 'natif-deconnexion', 'quit', 'encan-rapports']);

const GROUPES = [
  { cle: 'vitrine', fr: 'Boutique en ligne', en: 'Online store', apps: ['config-homepage', 'pages', 'config-navigation', 'config-footer', 'config-heures',
    'images-boutique', 'occasions', 'config-cabine', 'config-marque', 'config-logotheque', 'config-icones', 'config-apparence'] },
  { cle: 'finances', fr: 'Entreprise et finances', en: 'Business and finances', apps: ['entreprise', 'config-paiements', 'config-taxes', 'config-conformite', 'config-tresorerie'] },
  { cle: 'livraison', fr: 'Livraison', en: 'Shipping', apps: ['config-livraison', 'config-carriers', 'config-retours', 'imprimantes'] },
  { cle: 'articles', fr: 'Produits', en: 'Products', apps: ['attr-sizes', 'attr-colors', 'attr-categories', 'attr-genres', 'attr-ageGroups', 'attr-styles', 'attr-labels',
    'attr-reachat', 'config-secondevie', 'config-boite'] },
  { cle: 'marketing', fr: 'Marketing', en: 'Marketing', apps: ['config-infolettre', 'config-fidelite', 'config-relance', 'config-gabarits', 'sociaux-config', 'config-analytics'] },
  { cle: 'clientele', fr: 'Service client', en: 'Customer service', apps: ['chat-config', 'messagerie-config', 'config-telephonie'] },
  { cle: 'equipe', fr: 'Équipe et accès', en: 'Team and access', apps: ['securite', 'reglages-securite', 'nips', 'presence', 'verrous'] },
  { cle: 'surveillance', fr: 'Surveillance', en: 'Monitoring', apps: ['gardien', 'incidents', 'journaux', 'liens'] },
  { cle: 'systeme', fr: 'Données et système', en: 'Data and system', apps: ['sauvegarde', 'fiabilite', 'config-turso', 'config-cles', 'config-automations', 'config-launch',
    'update-check', 'notes', 'about'] },
];

/* Les noms plus courts, une fois l'entrée rangée dans sa carte. L'ancien nom reste trouvé par la recherche. */
const NOMS = {
  'config-paiements': ['Paiements', 'Payments'],
  'config-taxes': ['Taxes', 'Taxes'],
  'config-cles': ['Clés API et dépenses IA', 'API keys and AI spending'],
  'config-infolettre': ['Infolettre', 'Newsletter'],
  'config-fidelite': ['Fidélité', 'Loyalty'],
  'config-analytics': ['Google Analytics', 'Google Analytics'],
  'config-apparence': ['Palette et couleurs', 'Palette and colours'],
};
/* Ce qu'on tape encore : l'ancienne porte, l'ancien groupe. */
const MOTS = {
  'config-cles': 'Clé et plafond de dépense IA AI key spending limit',
  'config-apparence': 'Thème et apparence',
};

/** `menus` : le modèle (sans pseudo-menus) ; `tr` : la traduction d'un libellé ; `langue` : 'fr' | 'en'. */
function grouper(menus, tr, langue) {
  const en = langue === 'en';
  const iC = (menus || []).findIndex((m) => String((m && m.label) || '') === 'Configuration');
  if (iC < 0) return { ok: false, motif: 'introuvable' };
  const action = (it) => !!(it && (it.app || it.section || it.tab || it.run));
  const cases = GROUPES.map((g) => ({ g, l: [] })), choix = [], vus = new Set();
  const poser = (it, chemin) => {
    const lab = String(it.label || ''), app = String(it.app || it.section || '');
    if (!lab || lab.startsWith('__') || !action(it) || HORS_PAGE.has(app)) return;
    if (app && vus.has(app)) return;   // deux portes vers la même fenêtre : une seule sur la page
    if (app) vus.add(app);
    let k = GROUPES.findIndex((g) => g.apps.indexOf(app) >= 0), rang = k < 0 ? 999 : GROUPES[k].apps.indexOf(app);
    if (k < 0) k = GROUPES.length - 1;
    const nom = NOMS[app] ? NOMS[app][en ? 1 : 0] : tr(lab);
    cases[k].l.push({ rang, e: { t: nom, c: chemin + '|' + lab, coche: it.coche === undefined ? null : !!it.coche,
      m: [lab, tr(lab), MOTS[app] || ''].join(' ').trim() } });
  };
  menus.forEach((m, iM) => {
    const lm = String((m && m.label) || '');
    if (iM !== iC && lm !== 'Aide' && lm !== '?') return;
    (m.items || []).forEach((it, i) => {
      if (!it || it.sep) return;
      const c = iM + '.' + i;
      if (!it.sub) { poser(it, c); return; }
      if (it.sub.some((x) => x && x.coche !== undefined)) {   // un petit CHOIX : une ligne et sa liste déroulante
        choix.push({ t: tr(String(it.label || '')), choix: it.sub.map((x, j) => ({ x, j })).filter((o) => o.x && !o.x.sep && !o.x.sub && action(o.x))
          .map((o) => ({ t: tr(o.x.label), c: c + '.' + o.j + '|' + o.x.label, on: !!o.x.coche })) });
        return;
      }
      it.sub.forEach((x, j) => { if (x && !x.sep && !x.sub) poser(x, c + '.' + j); });
    });
  });
  const groupes = cases.filter((x) => x.l.length).map((x) => ({ cle: x.g.cle, nom: en ? x.g.en : x.g.fr,
    entrees: x.l.sort((a, b) => a.rang - b.rang).map((o) => o.e) }));
  if (choix.length) groupes.push({ cle: 'preferences', nom: en ? 'Preferences' : 'Préférences', entrees: choix });
  return { ok: true, groupes };
}

module.exports = { grouper, estRetiree, GROUPES, HORS_PAGE, RETIREES };
