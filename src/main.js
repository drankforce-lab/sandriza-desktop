'use strict';

/* ══ LES FICHIERS NOUVEAUX D'UN CORRECTIF (2026-12-07) ══════════════════════════════════════════════════════════════════
   La substitution des correctifs (src/correctifs.js appliquer) n'agit qu'à la COMPILATION : elle remplace le contenu d'un
   fichier de l'installation. Un fichier NOUVEAU (absent de l'app.asar installée) n'était donc JAMAIS TROUVÉ — la
   résolution de Node échouait avant (« Cannot find module ») : la fenêtre Importation de photos du correctif n° 60
   aurait empêché l'application de démarrer, et src/langue/panierrobot.js (n° 33) restait silencieusement absent.
   ➡ Ici, TOUT EN HAUT (avant le premier require d'un fichier nouveau) : quand la résolution échoue, un chemin relatif ou
   absolu qui désigne un fichier LIVRÉ PAR LE CORRECTIF ACTIF est rendu sous son NOM D'ORIGINE — la substitution le compile
   alors avec le contenu du correctif, et ses propres require relatifs se résolvent depuis son dossier d'origine.
   ⚠ L'amorce et correctifs.js ne se corrigent pas : c'est pourquoi ce crochet vit dans main.js, qui, lui, se corrige.
   ⚠ Sans correctif actif (développement, version complète) : rien n'est posé. */
(function correctifFichiersNouveaux() {
  try {
    const info = global.__szCorrectif || {};
    const liste = Array.isArray(info.fichiers) ? info.fichiers : [];
    if (!info.numero || !liste.length) return;
    const pathM = require('path'), Module = require('module');
    const racine = pathM.join(__dirname, '..');
    const livres = new Set(liste.map((x) => String(x).replace(/\\/g, '/')));
    const resoudre0 = Module._resolveFilename;
    Module._resolveFilename = function (requete, parent, ...reste) {
      try { return resoudre0.call(this, requete, parent, ...reste); }
      catch (e) {
        const r = String(requete || '');
        if (!e || e.code !== 'MODULE_NOT_FOUND' || !(r.startsWith('.') || pathM.isAbsolute(r))) throw e;
        const dep = pathM.isAbsolute(r) ? r : pathM.resolve(pathM.dirname((parent && parent.filename) || pathM.join(__dirname, 'x')), r);
        for (const c of [dep, dep + '.js', dep + '.json', pathM.join(dep, 'index.js')]) {
          const rel = pathM.relative(racine, c).replace(/\\/g, '/');
          if (!rel.startsWith('..') && livres.has(rel)) return c;
        }
        throw e;
      }
    };
  } catch (e) { /* jamais bloquant : sans crochet, l'application démarre comme avant */ }
})();

/*
 * Administration Sandriza — coquille de bureau
 * ================================================
 * Fenêtre mince qui ouvre le site d'administration EN LIGNE. Aucune copie du
 * site n'est embarquée : l'application est un miroir vivant de ce qui est
 * déployé sur Render. Toute personnalisation de l'admin apparaît donc au
 * prochain lancement, SANS rebâtir ni réinstaller l'application (canal A).
 * Seule la coquille elle-même (ce fichier) demande une reconstruction, et
 * seulement quand on change son comportement (canal B) — c'est rare.
 *
 * LE VRAI GAIN VISÉ (demande de l'utilisateur) :
 *   Faire DISPARAÎTRE l'agent d'impression PowerShell et tout son attirail
 *   (serveur 127.0.0.1, jeton d'appariement, sondage de verdicts, bouton
 *   « mettre à jour l'agent », mode kiosque). Dans l'application, l'impression
 *   est LIÉE DIRECTEMENT aux imprimantes DU POSTE via Electron :
 *     - découverte : webContents.getPrintersAsync()
 *     - impression silencieuse : webContents.print({ silent:true, deviceName })
 *   Bonus : le rappel de print() rend le VRAI verdict (succès / raison d'échec),
 *   ce qui règle aussi le problème « envoyé ≠ imprimé » de l'ancien agent.
 *
 * Le branchement au site est CENTRAL et INERTE hors application : printagent.js
 * détecte `window.sandrizaDesktop` (exposé par preload.js) et, seulement dans ce
 * cas, route l'impression vers les fonctions natives ci-dessous. Aucun navigateur
 * normal ne voit ce drapeau — la boutique et l'admin au navigateur sont intactes.
 */

const { app, BrowserWindow, BaseWindow, WebContentsView, ipcMain, shell, Menu, Notification, nativeImage, nativeTheme, powerSaveBlocker, session, dialog } = require('electron');
/* LES GESTIONNAIRES DE LA COQUILLE, RETENUS (étape 8.3) : en mode natif, ce que la page demandait par
   `window.sandrizaDesktop.x()` (un ipcRenderer.invoke) est demandé par le moteur DIRECTEMENT au même gestionnaire,
   au nom de la fenêtre principale — un seul chemin, pas une seconde copie de chaque geste (appelCoquille, plus bas). */
const _gestionnairesIpc = new Map();
{ const _poser = ipcMain.handle.bind(ipcMain); ipcMain.handle = (canal, f) => { _gestionnairesIpc.set(canal, f); return _poser(canal, f); }; }
/* ⚠ PAS DE DÉCOUVERTE SUR LE RÉSEAU LOCAL (2026-10-17, son signalement : au premier lancement sur un poste neuf,
   Windows demandait l accès au réseau et son message bloquait la vérification de mise à jour). Ce n est pas
   l application qui écoute — elle n ouvre aucun port — mais Chromium : la découverte d écrans Cast (Media Router)
   et le répondeur mDNS de WebRTC ouvrent des ports UDP, et c est ce que le pare-feu signale. L application ne
   diffuse vers aucun écran et ne fait pas d appel vidéo : on les coupe. (L installateur inscrit aussi l application
   au pare-feu : voir build/installer.nsh.) */
app.commandLine.appendSwitch('disable-features', 'MediaRouter,DialMediaRouteProvider,CastMediaRouteProvider,WebRtcHideLocalIpsWithMdns');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFile, spawn } = require('child_process');

/* ══ AIGUILLAGE DU VEILLEUR — DOIT RESTER LA PREMIÈRE CHOSE QUI S'EXÉCUTE ═════
   Le même binaire sert à deux processus : l'administration, et le veilleur de
   commandes et retours (`--veilleur`). C'est ce qui satisfait son point 5 —
   « il devrait s'installer en même temps que l'application » — sans second
   installateur ni seconde mise à jour à tenir.

   ⚠⚠ LA PLACE DE CE BLOC EST LA MOITIÉ DE SA CORRECTION. Tout ce qui suit dans
   ce fichier s'exécute au CHARGEMENT du module : des dizaines d'`ipcMain.handle`,
   la lecture des réglages, et surtout le `requestSingleInstanceLock()` de la fin,
   qui ferait `app.quit()` sur le processus veilleur puisque l'administration
   détient déjà le verrou. Placé plus bas, l'aiguillage n'empêcherait donc rien :
   le veilleur mourrait avant d'avoir posé son icône, EN SILENCE.
   `return` au premier niveau d'un module CommonJS est licite (Node enveloppe le
   fichier dans une fonction) : rien de ce qui suit n'est même lu. */
/* ⚠⚠ L'AIGUILLAGE `--veilleur` EST RETIRÉ (2026-09-08), sur sa demande : « si on
   ferme l'application elle devrait se réduire dans la zone de notification et se
   mettre en mode veille pour les commandes AU LIEU DU VEILLEUR ». Il n'y a plus
   de second processus : la veille est ATTACHÉE à celui-ci (voir `veilleur.attacher`
   plus bas), et le bouton X cache la fenêtre au lieu de quitter.
   ⚠ UN RACCOURCI DE DÉMARRAGE POSÉ PAR UNE VERSION ANTÉRIEURE PORTE ENCORE
   `--veilleur`, et il faut qu'il ouvre quelque chose d'utile plutôt que rien.
   Sans ce garde, Windows relancerait l'administration COMPLÈTE au démarrage
   pour tous ceux qui avaient activé le veilleur — c'est-à-dire une fenêtre qui
   s'ouvre sans qu'on l'ait demandée. On démarre donc CACHÉ : la veille tourne,
   l'icône est là, et rien ne surgit à l'écran.
   ⚠ Le drapeau n'est PAS retiré du registre ici : c'est le réglage
   « Démarrer avec Windows » de l'application qui en décide, et le retirer de
   force priverait quelqu'un d'un démarrage automatique qu'il avait voulu. */
const DEMARRER_CACHE = process.argv.includes('--veilleur');

// ⚠ EN HAUT, PAS AVEC LES AUTRES MODULES DE LA COQUILLE (qui sont chargés plus
// bas) : `_dossierUtilisable` prend sa référence au chargement du fichier, donc
// ce module doit exister AVANT la phase 4. Chargé tard, la constante vaudrait
// `undefined` et le premier export planterait.
const dossierExports = require('./dossier-exports');
// La DÉCISION du garde des saisies en cours, sortie d'ici pour être éprouvable
// (main.js exige Electron ; voir l'en-tête de ce module).
const garde = require('./brouillon-garde');

// ── CONFIG ───────────────────────────────────────────────────────────────────
// L'application est un OUTIL D'ADMINISTRATION : elle ouvre UNIQUEMENT le portail
// admin (adm.sandriza.com), jamais la boutique. Modifiable via la variable
// d'environnement ELG_ADMIN_URL, sans rebâtir.
const APP_URL = process.env.ELG_ADMIN_URL || 'https://adm.sandriza.com/';
/* (2026-11-24, lot 5) LA BOUTIQUE DE TEST. L'application ouvre la production, OU l'administration du test
   (admtest.sandriza.com : base de test, derrière sa porte IP) quand le réglage du POSTE « environnement » vaut
   « test ». La bascule passe par le menu (Aide › Boutique de test) et REDÉMARRE l'application : rien d'une base ne
   reste ouvert dans l'autre. Lu à chaque usage (et non une fois au chargement du module) : le dossier des réglages
   n'est sûr qu'une fois l'application nommée. */
const APP_URL_TEST = 'https://admtest.sandriza.com/';
const enTest = () => { try { return require('./reglages').get('environnement') === 'test'; } catch { return false; } };
/* (2026-11-30, sa décision « A ») LE SECOURS : si Render ne répond plus, l'application passe sur le MÊME serveur
   hébergé chez Google Cloud Run (src/secours.js ; Sandriza : docs/secours-cloudrun.md). Production seulement. */
const SECOURS = require('./secours');
let _modeServeur = 'principal';   // 'principal' | 'secours'
const secoursUrl = () => { if (enTest()) return ''; let r = ''; try { r = require('./reglages').get('secoursUrl'); } catch {} return SECOURS.configuree(process.env, r); };
const appUrl = () => (enTest() ? APP_URL_TEST : ((_modeServeur === 'secours' && secoursUrl()) ? secoursUrl() : APP_URL));

// Seul le portail admin reste DANS la fenêtre. Tout lien vers la boutique
// (www.sandriza.com/.ca) ou ailleurs s'ouvre dans le navigateur par défaut :
// l'application ne montre QUE l'administration.
const ALLOWED_HOSTS = [
  'adm.sandriza.com',
  'admtest.sandriza.com',   // (lot 5) l'administration de la boutique de test
];

// ── CLÉ D'APPLICATION (verrou navigateur) ────────────────────────────────────
// Le serveur refuse adm.sandriza.com à tout client qui ne présente pas cet
// en-tête (voir adm-gate.php). C'est ce qui rend le portail invisible depuis un
// navigateur ordinaire.
//
// ⚠ CE N'EST PAS UN SECRET FORT, ET IL NE FAUT PAS LE CROIRE TEL.
// L'app.asar d'une application Electron n'est pas chiffré : quiconque possède
// l'installateur peut en extraire cette valeur en une commande. Le verrou arrête
// les robots, les scanners et l'accès opportuniste — PAS quelqu'un de déterminé.
// Le vrai rempart reste la session personnel + MFA, qui n'a pas changé.
//
// Rotation sans rebâtir l'app : variable d'environnement ELG_APP_KEY (elle doit
// alors changer AUSSI côté serveur, sur Render).
// ⚠ LA CLÉ N'EST PAS DANS CE FICHIER — CE DÉPÔT EST PUBLIC.
// Elle est écrite dans `src/cle.js` AU MOMENT DE LA CONSTRUCTION, depuis le
// secret `ELG_APP_KEY` du dépôt. `cle.js` est ignoré par git : il n'existe que
// sur la machine de construction et dans le paquet produit.
//
// Ce que ça protège, et ce que ça ne protège pas : la clé reste extractible de
// n'importe quel installateur (l'`app.asar` d'Electron n'est pas chiffré). Ce
// qu'on évite ici, c'est qu'elle soit GREPPABLE sur le web par le premier
// scanner venu — ce qui est très différent d'avoir à obtenir un installateur
// distribué sous mot de passe temporaire.
// ⚠ LA LECTURE VIT DANS `cle-app.js` DEPUIS LE 2026-09-06 : le veilleur a besoin
// de la même clé, et il ne peut pas la prendre ici — `main.js` lui rend la main
// à sa première ligne sans jamais définir cette constante. Un module, une
// lecture ; le commentaire ci-dessus y a suivi.
const { APP_KEY } = require('./cle-app');

// Marque l'application auprès du serveur. Posé sur la session par défaut AVANT
// toute navigation : l'en-tête accompagne le document, les assets et les appels
// aux proxys PHP. Filtré sur les hôtes autorisés — la clé ne fuit jamais vers un
// domaine tiers (un lien externe part de toute façon au navigateur système).
const armAppHeader = () => {
  // L'hôte du SECOURS (borné à *.run.app ou à un sous-domaine de sandriza.com par src/secours.js) : la porte de
  // l'administration l'exige là-bas aussi. Lu ICI (au démarrage, réglages prêts), avant tout chargement.
  try { const sh = secoursUrl() ? new URL(secoursUrl()).hostname : ''; if (sh && !ALLOWED_HOSTS.includes(sh)) ALLOWED_HOSTS.push(sh); } catch {}
  const urls = ALLOWED_HOSTS.map((h) => 'https://' + h + '/*');
  session.defaultSession.webRequest.onBeforeSendHeaders({ urls }, (details, callback) => {
    callback({ requestHeaders: { ...details.requestHeaders, 'X-Sandriza-App': APP_KEY } });
  });
};

const IN = 25400; // 1 pouce = 25 400 microns (unité attendue par print({pageSize}))

let mainWindow = null;

/* ══ LA COUTURE DU CADRE — deux ROLES, une seule fenetre (pour l instant) ════
   ⚠⚠ POURQUOI CES DEUX FONCTIONS EXISTENT ALORS QU ELLES RENDENT LA MEME CHOSE.
   La fenetre principale joue AUJOURD HUI deux roles a la fois :
     · LE SITE — la page qui heberge le pont (les 429 coeurs), qu on interroge
       par executeJavaScript et a qui on envoie les messages des modules ;
     · LE CADRE — la page qui dessine la zone ou les ecrans natifs s ANCRENT,
       a qui on envoie dock:naviguer / dock:ancree / dock:detachee / dock:fermee,
       et de qui on accepte dock:zone.
   Tant que le site dessine le cadre, les deux rendent `mainWindow.webContents`
   et RIEN NE CHANGE. C est voulu : cette tranche ne deplace rien, elle NOMME.
   ⚠ La tranche suivante fait passer le site dans une vue CACHEE : `siteWC` la
   rendra, `cadreWC` continuera de rendre la fenetre principale. Trente-six
   renvois a `mainWindow.webContents` auraient alors du etre tries A CE
   MOMENT-LA, sous pression, dans un fichier de six mille lignes. Ils sont tries
   MAINTENANT, a froid, pendant que le comportement est identique et verifiable.
   ⚠⚠ ET CE N EST PAS DE LA PRUDENCE DE PRINCIPE : la difference entre les deux
   roles ne se voit PAS a la lecture d un appel. `send('dock:ancree')` et
   `send('usb:photos')` s ecrivent pareil et ne parlent pas a la meme page apres
   la bascule. Un tri fait apres coup se fait a l oeil, sur des lignes qui se
   ressemblent toutes.
   ⚠ Ce qui n est NI l un NI l autre reste sur `mainWindow.webContents` : le
   zoom, le theme, les gardes de navigation, les reglages du menu. Ce sont des
   affaires de FENETRE VISIBLE — et apres la bascule, la fenetre visible EST le
   cadre, donc ces appels seront deja justes. */
/* ⚠⚠ L INTERRUPTEUR DU CADRE NATIF — ETEINT PAR DEFAUT, ET IL LE RESTE.
   Allume, la fenetre principale porte DEUX vues : le SITE derriere (il garde le
   pont, il perd le cadre) et le CADRE devant. Eteint, `vueSite` et `vueCadre`
   valent null, les deux accesseurs rendent `mainWindow.webContents` et le
   comportement est celui d hier, a la ligne pres.
   ⚠ POURQUOI UN INTERRUPTEUR ET PAS UNE BASCULE FRANCHE : aucun controle de ce
   poste ne demarre l application. Les bancs executent des pages de fenetre dans
   un faux DOM, jamais le processus principal. Basculer sans pouvoir ouvrir
   l application une seule fois, ce serait risquer une fenetre blanche chez lui
   et l apprendre a l usage. L interrupteur rend l essai REVERSIBLE : il
   l allume, il regarde, il l eteint.
   ⚠ IL SE LIT AU DEMARRAGE, pas a chaud : les deux vues naissent avec la
   fenetre. Le changer demande donc un redemarrage, et l entree de menu le DIT. */
/* 🔴🔴 RETOUR A ETEINT PAR DEFAUT — 5.42.0, ET C EST UNE CORRECTION DE MA FAUTE.
   Je l avais allume par defaut en 5.40.0 sur ses mots « oui elle fonctionne ».
   ⚠⚠ MAIS CE QU IL AVAIT ESSAYE, C EST LA FENETRE CADRE OUVERTE DEPUIS LE MENU.
   Allume par defaut, ce n est plus une fenetre qu on ouvre : c est l ECRAN
   D ACCUEIL de l application. Et cet ecran est un APERCU — une carte qui dit
   « cette zone est la place d un ecran » et « la bascule n est pas faite ».
   Resultat chez lui : plus d administration du tout au lancement (capture du
   2026-09-12).
   ⚠ LA LECON, ET ELLE N EST PAS PETITE : un « ca fonctionne » porte sur CE QUI
   A ETE TRAVERSE, pas sur tout ce que le changement touche. Elargir un essai
   d une fenetre a un comportement par defaut, c est inventer un verdict qu il
   n a pas donne. La question aurait du etre posee : « je le mets par defaut ? »
   ⚠ Le cadre NE DOIT PAS redevenir le defaut tant qu il ne porte pas vraiment
   les ecrans ancres — c est-a-dire tant que `dock:zone` vient encore du site. */
/* ══ LE MODE NATIF EN PRODUCTION, POUR TOUT LE MONDE (9.3.0, 2026-12-02, sa décision : « bascule l'application native en
   production maintenant, on va corriger le reste des bugs directement sur la production » — « natif pour tout le monde ») ══
   Sur la boutique de TEST, rien ne change (réglages natif + cadreNatif, comme l'essai). En PRODUCTION, le natif est
   IMPOSÉ — sauf la SORTIE DE SECOURS (natifSecours, posée par « éteindre le cadre ») : un poste où le natif ne démarre
   pas doit pouvoir revenir au mode classique sans réinstaller. ⚠ Un réglage imposé ne s'éteint pas par cadreNatif=false :
   les deux chemins qui l'éteignaient (#142, cadre:eteindre) relanceraient l'application EN BOUCLE — ils posent natifSecours. */
const NATIF_PRODUCTION = true;
const natifImpose = () => { try { return NATIF_PRODUCTION && reglages.get('environnement') !== 'test' && reglages.get('natifSecours') !== true; } catch (e) { return false; } };
const cadreNatifAllume = () => natifImpose() || reglages.get('cadreNatif') === true;
let vueSite = null;    // le SITE, derriere — il garde le pont
let vueCadre = null;   // le CADRE, devant — la zone d ancrage

/* ⚠ CHAQUE ACCESSEUR RETOMBE SUR LA FENETRE PRINCIPALE. Une vue morte ou jamais
   nee ne doit pas rendre `null` a un appelant qui en attendait une : c est ce
   qui transforme une bascule ratee en fonctions muettes plutot qu en erreur. */
const _vivant = (v) => {
  try { return v && v.webContents && !v.webContents.isDestroyed() ? v.webContents : null; }
  catch (e) { return null; }
};
/* ⚠⚠ ALLUME, LA FENETRE PRINCIPALE A TROIS VISAGES : elle-meme, la vue du SITE
   et la vue du CADRE. Les gardes `e.sender !== mainWindow.webContents` en
   connaissaient UN SEUL — ils auraient donc rejete en silence les messages de
   nos propres pages des que l interrupteur s allume, et le defaut se serait lu
   comme << le cadre ne fait rien >>.
   ⚠ Ce garde ne s affaiblit pas pour autant : il existe pour refuser les AUTRES
   fenetres (une vue ancree, une fenetre detachee), pas pour departager trois
   faces d une meme fenetre. Eteint, deux des trois valent null et il se comporte
   exactement comme avant. */
const _deLaPrincipale = (e) => {
  try {
    if (!mainWindow || mainWindow.isDestroyed()) return false;
    if (e.sender === mainWindow.webContents) return true;
    if (_vivant(vueSite) && e.sender === vueSite.webContents) return true;
    if (_vivant(vueCadre) && e.sender === vueCadre.webContents) return true;
  } catch (er) {}
  return false;
};
const siteWC = () => _vivant(vueSite)
  || (mainWindow && !mainWindow.isDestroyed() ? mainWindow.webContents : null);
const cadreWC = () => _vivant(vueCadre)
  || (mainWindow && !mainWindow.isDestroyed() ? mainWindow.webContents : null);
/* ══ LA VEILLE EN ZONE DE NOTIFICATION (2026-09-08) ══════════════════════════
   `trayVeille` : l'icône, posée par `veilleur.attacher()` quand l'application
   est prête. ⚠ ELLE CONDITIONNE LE « X CACHE » : sans icône, cacher la fenêtre
   rendrait l'application INTROUVABLE — plus de fenêtre, plus d'icône, et un
   processus vivant que seul le gestionnaire des tâches peut arrêter. Si la pose
   de l'icône échoue (image absente, zone de notification refusée), le X
   retrouve donc son ancien comportement et quitte.
   `_szVraiQuit` : posé par les DEUX seules portes qui quittent pour de vrai —
   Fichier → Quitter, et l'entrée de l'icône. */
let trayVeille = null;
let _szVraiQuit = false;
/* ══ QUELQU'UN EST-IL CONNECTÉ ? (2026-09-09) ════════════════════════════════
   Sa demande : « si l'application n'est pas encore connectée que l'icône ne soit
   pas persistante en cas de fermeture … elle se ferme complètement si on appuie
   sur le x sans être connecté ».
   ⚠ CE PROCESSUS NE PEUT PAS RÉPONDRE TOUT SEUL. La session est un jeton dans le
   stockage local de la PAGE ; la coquille ne l'a jamais vue, et c'est très bien
   ainsi (« un secret ne traverse pas le pont »). On lit donc le drapeau que le
   site pose dans le modèle du menu — le canal qui existe déjà, et le seul qui
   soit repoussé à coup sûr aux deux instants qui comptent : à la connexion comme
   à la déconnexion, tout le menu change, donc la signature change, donc le
   modèle repart. Ajouter un canal dédié pour ça aurait été refaire la faute du
   jeton du veilleur : un mécanisme de plus pour ce que le poste possède déjà.
   ⚠ ET LA VALEUR PAR DÉFAUT EST « NON », VOLONTAIREMENT. Tant que le modèle
   n'est pas arrivé, on répond faux — donc le X quitte. C'est l'état vrai au
   démarrage, et c'est l'erreur qu'on préfère : quitter une application où
   personne ne travaille ne perd rien, tandis qu'une application vivante sans
   fenêtre ni recours est le pire état atteignable de tout ce mécanisme. */
function _sessionOuverte() {
  try { return !!(_modele && _modele.connecte); } catch { return false; }
}
/* ══ « CE LANCEMENT A-T-IL SERVI ? » — DEUX QUESTIONS, PAS UNE (2026-09-09) ═══
 * ⚠⚠ J'AVAIS ÉLARGI SA DEMANDE À TORT, ET SA FORMULATION D'ORIGINE LE DISAIT.
 * Le 2026-09-09 au matin : « si l'application n'est pas **encore** connectée que
 * l'icône ne soit pas persistante en cas de fermeture ». J'ai lu « pas
 * connectée » et fait quitter le X dans les DEUX cas — jamais connectée, et
 * déconnectée après usage.
 * Il l'a corrigé le même jour : « quand on est déconnecté l'application doit
 * quand même surveiller les nouvelles commandes et retours ». Et il a raison :
 * après une journée de travail, se déconnecter le soir ne doit pas éteindre la
 * veille — c'est justement la nuit qu'elle sert.
 *
 * ⚠ CE DRAPEAU NE REDEVIENT JAMAIS FAUX, et c'est tout son sens : il répond à
 * « ce lancement a-t-il servi ? », pas à « quelqu'un est-il connecté MAINTENANT ? ».
 * La seconde question est `_sessionOuverte()`, et elle décide de ce qu'on
 * MONTRE (le menu de l'icône, l'entrée de déconnexion). Celle-ci décide de ce
 * qu'on GARDE VIVANT. Les confondre était la faute.
 *
 * ⚠ ET LE CAS QUI L'A MOTIVÉ RESTE COUVERT : une application posée sur l'écran
 * de connexion, jamais utilisée — celle qu'on ne pouvait plus fermer — se ferme
 * vraiment au X. */
let _aServi = false;
function _lancementAServi() { return _aServi; }
/* ⚠ LE RÔLE VIENT DU MÊME CANAL QUE `connecte`, et pour la même raison : il vit
   dans la page, pas ici. Il ne sert QU'À AFFICHER — décider si le menu de
   l'icône porte « Personnel connecté… ». La garde qui protège est le refus du
   serveur (`case 'presence'` dans turso-proxy.php) ; masquer une entrée de menu
   n'a jamais arrêté personne, et sa consigne le disait autrement : « administrateur général
   AUX DEUX BOUTS ». Ceci est le bout qui se voit.
   ⚠ FAUX PAR DÉFAUT : modèle jamais reçu ⇒ pas d'entrée. Sur un pouvoir qui
   déconnecte des collègues, le doute ne s'arbitre pas en faveur du pouvoir. */
function _estSuperAdmin() {
  try { return !!(_modele && _modele.connecte && _modele.role === 'superadmin'); }
  catch { return false; }
}
/* Quitter POUR DE VRAI. ⚠ Passe par `app.quit()`, jamais `app.exit()` : `quit()`
   déclenche `before-quit` et les `close` des fenêtres, donc la question des
   brouillons et le refus pendant une mise à jour. `exit()` tuerait le processus
   avec les saisies en cours. */
const quitterVraiment = () => {
  if (fermetureBloquee()) { refuserFermeture(); return; }
  _szVraiQuit = true;
  app.quit();
};
/* Montrer l'administration depuis l'icône. ⚠ TROIS GESTES, PAS UN : `show()` ne
   suffit pas si la fenêtre a été RÉDUITE (elle reste dans la barre des tâches),
   et sans `focus()` elle revient derrière la fenêtre active — on croit alors que
   le clic n'a rien fait, ce qui est exactement le défaut qu'il a signalé. */
/* ⚠ DEUX GARDES, ET LE SECOND N EST PAS DE LA REDONDANCE. Celui de
   `ouvrirAdministration` (veilleur.js) protege la porte de l icone ; celui-ci
   protege TOUTES les autres — cette fonction est exportee vers le veilleur, et
   n importe quel appelant futur peut la brancher sur un evenement. C est ici
   que le texte du toast est fabrique : c est donc ici que la derniere chance de
   ne pas afficher << [object Object] >> se joue. */
const montrerAdministration = (raisonEntrante) => {
  const raison = (typeof raisonEntrante === 'string' && raisonEntrante) ? raisonEntrante : '';
  try {
    if (!mainWindow || mainWindow.isDestroyed()) { createWindow(); return; }
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
    /* ══ DIRE POURQUOI ON EST DEVANT UN MOT DE PASSE (2026-09-09, sa demande) ══
       Ses mots : « quand on clique pour y accéder directement par la
       notification cela devrait nous demander de nous connecter ou nous ramener
       à la fenêtre de connexion ».
       ⚠ IL Y ARRIVAIT DÉJÀ — la fenêtre montre l'écran de connexion — MAIS RIEN
       NE FAISAIT LE LIEN. On clique pour voir une commande, on se retrouve
       devant un mot de passe : les deux gestes n'ont aucun rapport visible, et
       c'est le genre d'écran où l'on se demande si le clic a marché.
       ⚠ ON NE LE DIT QUE HORS SESSION : connecté, il arrive sur son tableau de
       bord et n'a rien à lire.
       ⚠ MÊME CHEMIN QUE `runAdmin`, qui pose déjà un `Toast` de ce genre : le
       site sert `Toast` avant la connexion. S'il manquait, le `if` du script
       laisse la fenêtre s'ouvrir quand même — un message perdu ne doit pas
       empêcher d'arriver à l'écran de connexion. */
    if (raison && !_sessionOuverte()) {
      siteWC().executeJavaScript(
        "(function(){try{if(typeof Toast!=='undefined')Toast.show("
        + JSON.stringify(String(raison)) + ",'warning',9000);}catch(e){}})()", true).catch(() => {});
    }
  } catch {}
};
/* Poser la veille et son icône. ⚠ UNE SEULE DÉFINITION, appelée au démarrage ET
   quand on rallume la case : deux blocs qui attachent la même chose finiraient
   par diverger (l'un aurait la déconnexion, l'autre pas). */
const _veilleAttacher = () => {
  if (trayVeille) return trayVeille;
  try {
    trayVeille = require('./veilleur').attacher({
      /* ⚠ LE VERBE EST ÉTENDU, PAS DOUBLÉ (2026-09-09) : il accepte une raison,
         que la fenêtre affiche seulement si personne n'est connecté. Ajouter un
         second verbe « ouvrir en disant » aurait fait deux chemins vers la même
         fenêtre, et deux chemins finissent par diverger. */
      ouvrir: montrerAdministration,
      quitter: quitterVraiment,
      /* La déconnexion passe par la PAGE, jamais par la coquille : c'est
         `Admin._confirmLogout()` qui sait ce qu'une déconnexion emporte (les
         brouillons ouverts) et qui pose la question. On MONTRE la fenêtre
         d'abord — une question posée dans une fenêtre cachée est une
         application qui ne répond plus sans dire pourquoi. */
      deconnecter: () => {
        montrerAdministration();
        try {
          if (mainWindow && !mainWindow.isDestroyed()) {
            siteWC().executeJavaScript(
              'window.Admin && Admin._confirmLogout ? Admin._confirmLogout() : null', true).catch(() => {});
          }
        } catch {}
      },
      /* ══ « PERSONNEL CONNECTÉ » DEPUIS L'ICÔNE (2026-09-09) ════════════════
         La dernière partie de sa demande du 2026-09-08.
         ⚠⚠ ON MONTRE LA FENÊTRE PRINCIPALE D'ABORD, ET CE N'EST PAS DU CONFORT.
         Cette entrée est cliquée DEPUIS L'ICÔNE — donc typiquement pendant que
         l'application est réduite dans la zone de notification. La fenêtre
         native s'ouvrirait alors seule, sans parent visible ; la refermer
         déclencherait `window-all-closed` et l'application quitterait par la
         porte de derrière, au moment où l'on croit juste fermer un écran. C'est
         la garde nº 2 de 4.67.0, vue depuis la porte qu'on vient d'ouvrir.
         ⚠ ET LA FENÊTRE A BESOIN DE LA PAGE : ses trois opérations passent par
         le pont, qui les fait exécuter par la fenêtre principale. Sans elle,
         tout répondrait « la fenêtre principale ne répond pas ». */
      presence: () => {
        montrerAdministration();
        try { actionApp('presence'); } catch {}
      },
      estSuper: _estSuperAdmin,
      /* ⚠ « Quelqu'un est-il connecté ? » — pour que le menu de l'icône ne
         montre RIEN de l'entreprise hors session (sa demande du 2026-09-09).
         Même drapeau que celui qui décide si le X quitte : une seule source. */
      connecte: _sessionOuverte,
      /* Les annonces détaillées d'une commande neuve (2026-10-12) : le détail vient du site, par la
         même porte que les fenêtres ; un clic sur l'annonce montre l'administration et ouvre la
         commande. Hors session, le veilleur ne les appelle pas. */
      annonces: (n) => executerOpSite('veilleur:annonces', [n], null),
      ouvrirCommande: (oid) => {
        montrerAdministration();
        if (oid) executerOpSite('commandes:ouvrirDetail', [String(oid)], null).catch(() => {});
      },
    });
  } catch (e) { trayVeille = null; }
  return trayVeille;
};
/* ⚠⚠ DÉTACHER DOIT MONTRER LA FENÊTRE SI ELLE EST CACHÉE. Retirer l'icône
   pendant que la fenêtre est cachée laisserait une application sans fenêtre ET
   sans icône : vivante, invisible, et arrêtable seulement par le gestionnaire
   des tâches. C'est le pire état atteignable de tout ce mécanisme. */
const _veilleDetacher = () => {
  try { if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible()) montrerAdministration(); } catch {}
  try { if (trayVeille) trayVeille.destroy(); } catch {}
  trayVeille = null;
};

const isAllowed = (urlStr) => {
  try { return ALLOWED_HOSTS.includes(new URL(urlStr).hostname); }
  catch { return false; }
};

/* ⚠⚠ UNE PAGE VIERGE N'EST PAS UN LIEN EXTERNE (corrige le 2026-08-09).
   `window.open('', '_blank')` est LA maniere dont le site ouvre ses documents a
   imprimer — etat de compte, facture, bon de commande. L'URL vaut alors
   `about:blank`, que `isAllowed` refusait : le gestionnaire la passait donc a
   `shell.openExternal`, et Windows affichait << Obtenir une application pour
   ouvrir ce lien 'about' >>. Pire, `window.open` rendait `null` : la ligne
   suivante du site (`w.document.write`) levait << Cannot read properties of
   null >>, que la fenetre native affichait telle quelle.
   On laisse donc passer la page vierge — la fenetre d'impression s'ouvre — et
   on ne remet JAMAIS au systeme autre chose que du http(s) : lui tendre un
   `about:`, un `blob:` ou un `data:` ne peut produire qu'une bevue de ce genre. */
const estPageVierge = (urlStr) => {
  const u = String(urlStr || '').trim().toLowerCase();
  return u === '' || u === 'about:blank' || u === 'about:blank#blocked';
};
const versLExterieur = (urlStr) => {
  const u = String(urlStr || '').trim().toLowerCase();
  if (!/^https?:\/\//.test(u)) return;
  try { shell.openExternal(urlStr); } catch {}
};
/* (2026-10-25, audit F2) LE GARDE DE NAVIGATION DES FENÊTRES NATIVES. `_poserGardesDeSite` ne couvrait que
   la page du site : un lien `target="_blank"` d une fenêtre native (clés, impôt, téléphonie) s ouvrait dans
   une fenêtre Electron nue — sans barre d adresse ni menu, et avec le préchargement par défaut. Posé sur
   TOUT webContents à sa création, mais il ne tranche que pour un document `data:` (toutes les fenêtres
   natives se chargent ainsi) : la page du site (https) garde son propre garde, posé ensuite et qui
   remplace celui-ci pour l ouverture ; les autres documents gardent le comportement d Electron.
   http(s) → le navigateur ; tout le reste → refusé. Aucune fenêtre native n ouvre ni ne navigue
   d elle-même (vérifié : ni window.open ni location.href dans src/fenetres). */
const _estDocNatif = (wc) => { try { return /^data:/i.test(String(wc.getURL() || '')); } catch { return false; } };
app.on('web-contents-created', (_ev, wc) => {
  try {
    wc.setWindowOpenHandler(({ url }) => {
      if (!_estDocNatif(wc)) return { action: 'allow' };
      versLExterieur(url);
      return { action: 'deny' };
    });
    wc.on('will-navigate', (e, url) => {
      if (!_estDocNatif(wc)) return;
      e.preventDefault();
      versLExterieur(url);
    });
  } catch {}
});

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

/* ══ UN DOCUMENT HTML CHANGE EN PDF ═══════════════════════════════════════════
   Meme patron que l impression silencieuse : le document est charge dans une
   fenetre CACHEE, puis rendu en PDF. Sert a JOINDRE un document a un courriel
   plutot que de le recopier dans le corps du message — un etat de compte colle
   dans un courriel se deforme d une messagerie a l autre, ne s imprime pas
   proprement et ne se garde pas ; une piece jointe, si (demande du 2026-08-09).
   Retour : { ok, base64, error } — le base64 est ce que Resend attend. */
const documentEnPdf = async (html, opts = {}) => {
  if (html == null || html === '') return { ok: false, error: 'aucun contenu' };
  const win = new BrowserWindow({
    show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  try {
    await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
    // Les polices et les images (le logo) se posent APRES loadURL : sans ce
    // court repos, le PDF sort parfois sans son en-tete.
    await delay(350);
    /* `pageCss` (Atelier, 2026-10-17) : la page prend la taille que le document
       déclare (@page en mm), SANS marge ajoutée — un patron imprimé « ajusté »
       ou décalé d'un centimètre ne se coud plus. */
    const buf = await win.webContents.printToPDF(opts.pageCss ? {
      printBackground: true,
      preferCSSPageSize: true,
      margins: { marginType: 'none' },
    } : {
      printBackground: true,
      landscape: !!opts.paysage,
      margins: { marginType: 'custom', top: 0.4, bottom: 0.4, left: 0.4, right: 0.4 },
      pageSize: opts.format || 'Letter',
    });
    return { ok: true, base64: buf.toString('base64') };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  } finally {
    try { if (!win.isDestroyed()) win.destroy(); } catch {}
  }
};

// ══ IMPRESSION SILENCIEUSE D'UN DOCUMENT ARBITRAIRE ═══════════════════════════
// Le cœur du remplacement de l'agent. webContents.print() n'imprime que la page
// COURANTE ; pour imprimer un document quelconque (bon de commande HTML, étiquette
// PNG, étiquette d'expédition PDF), on le charge dans une fenêtre CACHÉE puis on
// l'imprime en silence. Le rappel donne le verdict réel.
//   payload : { html?, dataUrl?, mime?, deviceName?, widthIn?, heightIn?,
//               copies?, landscape?, jobName? }
//   retour  : { ok:boolean, error:string|null }
const printDocument = async (payload = {}) => {
  const {
    html, dataUrl, mime, deviceName, widthIn, heightIn,
    copies = 1, landscape = false,
  } = payload;

  let contentUrl;
  const isPdf = (mime && mime.indexOf('pdf') >= 0) || (dataUrl && dataUrl.indexOf('application/pdf') >= 0);

  if (html != null) {
    contentUrl = 'data:text/html;charset=utf-8,' + encodeURIComponent(html);
  } else if (dataUrl && mime && mime.indexOf('image/') === 0) {
    // Image (code-barres) : on l'encadre dans un HTML au format exact de l'étiquette.
    const w = widthIn || 2, h = heightIn || 1;
    const imgHtml =
      '<!doctype html><meta charset="utf-8">' +
      '<style>@page{size:' + w + 'in ' + h + 'in;margin:0}' +
      'html,body{margin:0;padding:0}' +
      'img{width:' + w + 'in;height:' + h + 'in;object-fit:contain;display:block}</style>' +
      '<img src="' + dataUrl + '">';
    contentUrl = 'data:text/html;charset=utf-8,' + encodeURIComponent(imgHtml);
  } else if (dataUrl) {
    contentUrl = dataUrl; // PDF ou autre : chargé tel quel (visionneuse intégrée)
  } else {
    return { ok: false, error: 'aucun contenu à imprimer' };
  }

  const win = new BrowserWindow({
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      plugins: true, // requis pour afficher (donc imprimer) un PDF chargé
    },
  });

  // Phase 2 — anti-veille : empêche l'écran/le système de s'endormir PENDANT
  // l'impression (une thermique Bluetooth peut prendre plusieurs dizaines de sec).
  let psb = null;
  try { psb = powerSaveBlocker.start('prevent-display-sleep'); } catch {}

  try {
    await win.loadURL(contentUrl);
    // La visionneuse PDF de Chromium se rend de façon asynchrone après loadURL :
    // on lui laisse un court instant avant d'imprimer, sinon la page est blanche.
    if (isPdf) await delay(700);

    const pageSize = (widthIn && heightIn)
      ? { width: Math.round(widthIn * IN), height: Math.round(heightIn * IN) }
      : undefined;

    const envoyer = (nom) => new Promise((resolve) => {
      win.webContents.print({
        silent: true,
        printBackground: true,
        deviceName: nom || '',                 // '' = imprimante par défaut du poste
        copies: Math.max(1, parseInt(copies, 10) || 1),
        landscape: !!landscape,
        margins: { marginType: 'none' },
        pageSize,
      }, (success, failureReason) => {
        resolve({ ok: !!success, error: success ? null : (failureReason || 'échec inconnu') });
      });
    });

    const r = await envoyer(deviceName);
    if (r.ok || !deviceName) return r;

    /* ⚠ REPLI SUR L'IMPRIMANTE PAR DÉFAUT, DEMANDÉ PAR L'UTILISATEUR (2026-08-07) :
       « si l'imprimante n'est pas disponible alors mettre une imprimante par défaut
       simplement ». Une imprimante éteinte, débranchée ou renommée ne doit pas
       arrêter une vente.
       ⚠ APRÈS L'ÉCHEC, JAMAIS AVANT. On aurait pu vérifier d'avance que
       l'imprimante existe — mais énumérer les imprimantes OUVRE LE PILOTE DE
       CHACUNE, ce qui bloque quand une thermique Bluetooth est en train de recevoir.
       Le contrôle préalable aurait donc causé la panne qu'il prétend éviter.
       ⚠ ET LE REPLI SE DIT. Le retour porte `repli: true` et le nom réel : une
       étiquette 4 × 6 sortie sur une imprimante à feuilles est acceptable dans
       l'urgence, mais il faut le SAVOIR — sinon on cherche longtemps pourquoi le
       rouleau n'a pas bougé. */
    const r2 = await envoyer('');
    return r2.ok
      ? { ok: true, error: null, repli: true, demandee: deviceName }
      : { ok: false, error: r.error + ' (repli sur l’imprimante par défaut : ' + r2.error + ')' };
  } catch (err) {
    return { ok: false, error: String((err && err.message) || err) };
  } finally {
    if (!win.isDestroyed()) win.destroy();
    try { if (psb !== null && powerSaveBlocker.isStarted(psb)) powerSaveBlocker.stop(psb); } catch {}
  }
};

// ── IPC exposé à la page (via preload.js) ─────────────────────────────────────
ipcMain.handle('printers:list', async (e) => {
  const wc = BrowserWindow.fromWebContents(e.sender)?.webContents;
  if (!wc) return [];
  try { return await wc.getPrintersAsync(); } catch { return []; }
});

ipcMain.handle('print:document', (e, payload) => printDocument(payload || {}));

// Impression de la PAGE COURANTE (sert au test menu ; peu utilisé par le site).
ipcMain.handle('print:current', async (e, opts = {}) => {
  const wc = BrowserWindow.fromWebContents(e.sender)?.webContents;
  if (!wc) return { ok: false, error: 'fenêtre introuvable' };
  return await new Promise((resolve) => {
    wc.print({ silent: true, printBackground: true, deviceName: opts.deviceName || '' },
      (ok, why) => resolve({ ok: !!ok, error: ok ? null : (why || 'échec') }));
  });
});

// (2026-12-02) _fenDeExpediteur : la barre du cadre natif est une VUE (WebContentsView) — fromWebContents ne la voit pas
ipcMain.on('win:minimize', (e) => { try { const w = _fenDeExpediteur(e.sender); if (w && !w.isDestroyed()) w.minimize(); } catch (er) {} });

// ── DÉPLACEMENT DE LA FENÊTRE PAR LE POINTEUR (repli fiable, sûr en DPI) ──────
// ⚠ POURQUOI ON DÉPLACE NOUS-MÊMES ET PAS PAR `-webkit-app-region:drag`.
// La fenêtre est sans cadre (titleBarStyle:'hidden' + titleBarOverlay) et la
// barre de menu native est masquée : il n'y a donc AUCUNE bande de titre native
// à saisir. On avait posé `-webkit-app-region:drag` sur #sz-menubar (appbar.js
// du site), mais Electron 31 ne l'honore PAS ici : la zone se calcule bien
// « drag » côté page (vérifié : elementFromPoint → #sz-menubar, region=drag) et
// pourtant la fenêtre ne bouge d'aucune zone, même flottante (constaté le
// 2026-09-03).
//
// ⚠⚠ ET SURTOUT : NE PAS FAIRE TRAVERSER DE COORDONNÉES DE LA PAGE. Un premier
// jet lisait `ev.screenX/Y` (pixels CSS du rendu) et appelait setPosition —
// or sur un écran à 125 % ces pixels ne s'alignent pas avec l'espace d'Electron.
// La fenêtre partait en oscillation, frôlait la frontière 125 %/100 %, et le
// contenu « re-zoomait » à chaque changement de densité (signalé le 2026-09-03 :
// « effet de zoom sur l'écran principal à 125 %, pas sur l'autre à 100 % »). La
// PARADE : le principal lit LUI-MÊME la position du curseur avec
// `screen.getCursorScreenPoint()` — même espace de coordonnées que setPosition,
// donc insensible au facteur d'échelle. La page ne fait que dire « je commence /
// je bouge / j'arrête » ; aucun nombre ne traverse le pont.
// `screen` se requiert au besoin (comme ailleurs) : indisponible avant app.ready.
// ⚠⚠ ON FIGE LA TAILLE PENDANT LE GLISSEMENT (4.22.3). Sur un écran à 125 % à
// côté d'un écran à 100 %, `setPosition` seul faisait GRANDIR la fenêtre : à
// certaines positions Electron l'associe transitoirement à l'écran 100 %,
// `devicePixelRatio` bascule 1.25→1.0 (diagnostic du 2026-09-03 : scale stable,
// dpr qui saute), et la fenêtre est réinterprétée à l'autre densité — donc plus
// grande. On repose donc à CHAQUE image la MÊME taille (celle du début), avec
// `setBounds`, ce qui neutralise tout redimensionnement dû au changement de DPI.
let _glisseFenetre = null;   // { dx, dy, width, height }
/* (2026-11-29) La fenêtre qui PORTE l'expéditeur. `fromWebContents` ne connaît que la page propre d'une fenêtre : la
   vue de CONNEXION (une WebContentsView posée sur la principale) rendait null, et rien ne bougeait — sa barre
   « Fichier Affichage Aide » ne déplaçait pas la fenêtre. On cherche donc aussi parmi les vues posées. */
const _fenDeExpediteur = (wc) => {
  try { const w = BrowserWindow.fromWebContents(wc); if (w) return w; } catch (e) {}
  try {
    for (const w of BrowserWindow.getAllWindows()) {
      if (w.isDestroyed()) continue;
      const kids = (w.contentView && w.contentView.children) || [];
      if (kids.some((v) => v && v.webContents === wc)) return w;
    }
  } catch (e) {}
  return null;
};
ipcMain.on('win:glisse:debut', (e) => {
  const w = _fenDeExpediteur(e.sender);
  if (!w || w.isDestroyed() || !w.isMovable()) return;
  if (w.isMaximized()) w.unmaximize();   // sinon le déplacement est ignoré
  const { screen } = require('electron');
  const c = screen.getCursorScreenPoint();
  const b = w.getBounds();
  /* En PLEINE ZONE (voir _pleineZoneArmer) : on ne touche à RIEN à l'appui.
     La barre envoie « début » dès le pointerdown, donc aussi pour un simple clic
     et pour chaque clic d'un double-clic : sortir ici rapetisserait la fenêtre
     avant que le double-clic ait pu dire ce qu'il voulait. La sortie attend le
     premier VRAI mouvement (plus de 4 px), dans « bouge ». */
  if (w._szPleineZone) {
    _glisseFenetre = { pleine: true, c0: c, b0: b };
    return;
  }
  _glisseFenetre = { dx: c.x - b.x, dy: c.y - b.y, width: b.width, height: b.height };
});
ipcMain.on('win:glisse:bouge', (e) => {
  const w = _fenDeExpediteur(e.sender);
  if (!w || w.isDestroyed() || !w.isMovable() || !_glisseFenetre) return;
  const { screen } = require('electron');
  const c = screen.getCursorScreenPoint();
  /* Sortie de pleine zone au premier vrai mouvement : la taille d'avant revient
     SOUS le curseur, à la même proportion en largeur — comme une fenêtre
     agrandie de Windows qu'on détache du haut de l'écran. */
  if (_glisseFenetre.pleine) {
    const { c0, b0 } = _glisseFenetre;
    if (Math.abs(c.x - c0.x) <= 4 && Math.abs(c.y - c0.y) <= 4) return;
    const av = w._szPleineZone ? w._szPleineZone.avant : null;
    w._szPleineZone = null;
    if (!av) { _glisseFenetre = null; return; }
    const fx = b0.width ? (c0.x - b0.x) / b0.width : 0.5;
    const dx = Math.round(fx * av.width), dy = Math.min(Math.max(c0.y - b0.y, 0), 20);
    _glisseFenetre = { dx, dy, width: av.width, height: av.height };
  }
  // Position qui suit le curseur, TAILLE figée à celle du départ.
  w._szPoseT = Date.now();   // geste de la personne : le garde anti-rapetissement le laisse passer
  w._szVoulu = null;
  w.setBounds({
    x: c.x - _glisseFenetre.dx,
    y: c.y - _glisseFenetre.dy,
    width: _glisseFenetre.width,
    height: _glisseFenetre.height,
  });
});
ipcMain.on('win:glisse:fin', () => { _glisseFenetre = null; });
// Double-clic sur la bande de titre : bascule agrandir/restaurer, comme une vraie
// barre de titre. `-webkit-app-region:drag` n'étant pas honoré ici (voir win:move),
// ce geste natif est perdu aussi — la barre du site le rejoue par ce canal.
ipcMain.on('win:togglemax', (e) => {
  const w = _fenDeExpediteur(e.sender);
  if (!w || w.isDestroyed() || !w.isMaximizable()) return;
  if (w._szPleineZone) { _pleineZoneQuitter(w); return; }
  if (w.isMaximized()) w.unmaximize(); else w.maximize();
});

/* ══ ⚠⚠⚠ LA FENÊTRE PRINCIPALE N'EST JAMAIS « AGRANDIE » AU SENS DE WINDOWS ═══
   Signalé le 2026-09-26, capture à l'appui : « agrandie, le bouton pour réduire
   ne marche pas » — c'était le bouton RESTAURER (le carré double).
   ⚠ CE N'EST PAS NOTRE CODE, ET C'EST PROUVÉ. Une fenêtre Electron NUE, avec
   seulement `titleBarStyle:'hidden'` + `titleBarOverlay`, agrandie : un clic sur
   restaurer ne fait RIEN — Electron 31.7.7, 32.3.3 ET 44.4.5 (la dernière),
   poste à 200 %, Windows 11. La même fenêtre AVEC le cadre de Windows se
   restaure. Réduire, lui, marche. `hookWindowMessage` le montre : sur réduire la
   fenêtre reçoit LBUTTONUP puis SC_MINIMIZE ; sur restaurer, AUCUN message —
   Windows l'avale (le menu d'accrochage s'ouvre au survol de ce bouton).
   ➡ Monter d'Electron ne le règle pas, et le clic ne peut pas être rattrapé.
   ➡ LA PARADE : l'état cassé est « agrandie ». On n'y reste jamais. Quand
   Windows agrandit (bouton, Win+↑, bord du haut, double-clic), on reprend la
   fenêtre et on lui donne TOUTE la zone de travail de son écran, sans l'état.
   Le bouton reste alors celui qui MARCHE (agrandir) : le recliquer — Windows
   agrandit de nouveau — nous ramène ici, et on repose la taille d'avant.
   ⚠ Le prix, dit franchement : le bouton garde le dessin « agrandir » (□) même
   quand la fenêtre remplit l'écran. Un bouton qui marche avec le mauvais dessin
   vaut mieux qu'un bouton qui a le bon dessin et ne fait rien.
   ⚠ `setBounds` DOIT attendre : posé dans la même tâche que `unmaximize`, ou
   même dans son événement, Windows le recouvre avec les bornes d'avant (mesuré :
   la fenêtre revenait à 1400 × 900). 60 ms après l'événement, il tient. */
const _pleineZoneSeuil = (a, b) => a && b && Math.abs(a.x - b.x) <= 2 && Math.abs(a.y - b.y) <= 2
  && Math.abs(a.width - b.width) <= 2 && Math.abs(a.height - b.height) <= 2;
const _poserApresRetour = (w, bornes) => {
  w._szPoseT = Date.now();   // un redimensionnement VOULU par la coquille : le garde anti-rapetissement le laisse passer
  w.once('unmaximize', () => setTimeout(() => {
    try { if (!w.isDestroyed()) { w._szPoseT = Date.now(); w.setBounds(bornes); w._szVoulu = { ...bornes }; } } catch (e) {}
  }, 60));
  w.unmaximize();
};
const _journalFenetre = (texte) => {
  try { require('fs').appendFileSync(path.join(app.getPath('userData'), 'fenetre.log'), new Date().toISOString() + ' ' + texte + '\n'); } catch (e) {}
};
/* ══ LE GARDE ANTI-RAPETISSEMENT DES FENÊTRES DE TRAVAIL (2026-11-22, 9.1.2) ══
   Son signalement, encore en 9.1.1 : « le détail de la commande s'ouvre et quelques secondes plus tard se réduit
   automatiquement ». Les parades des 8.55 / 8.60.2 visaient le faux « maximize » ; l'essai isolé (Electron 31.7.7,
   1440 × 912, fenêtre sans cadre, recolorations de la bande, va-et-vient du focus) ne rapetisse PAS — la cause exacte
   n'est donc pas prouvée. ➡ On protège le RÉSULTAT : pendant les 30 s qui suivent l'ouverture, une fenêtre qui devient
   plus petite SANS geste de la personne (Windows annonce chaque glisser de bord par « will-resize ») et SANS
   redimensionnement voulu par la coquille (_szPoseT) reprend sa taille. Chaque événement va dans fenetre.log, avec ce
   qui l'a précédé : au prochain signalement, le journal dira d'où il vient. */
let _dernierOuvert = null;
/* L'espion du premier plan (9.2.7) : toute remise au premier plan de la fenêtre PRINCIPALE dans les 15 s qui suivent
   l'ouverture d'une fenêtre de travail est journalisée avec la pile d'appel — c'est elle qui dira quel code la ramène. */
const _premierPlanEspion = (w) => {
  if (!w || w._szEspion) return; w._szEspion = true;
  ['focus', 'show', 'moveTop', 'restore'].forEach((m) => {
    const orig = w[m];
    if (typeof orig !== 'function') return;
    w[m] = function () {
      try {
        if (_dernierOuvert && Date.now() - _dernierOuvert.t < 15000) {
          const pile = String(new Error().stack || '').split('\n').slice(2, 6).map((s) => s.trim().replace(/^at /, '')).join(' < ');
          _journalFenetre('principale.' + m + '() +' + (Date.now() - _dernierOuvert.t) + 'ms apres ' + _dernierOuvert.cle + ' : ' + pile);
        }
      } catch (e) {}
      return orig.apply(this, arguments);
    };
  });
  w.on('focus', () => { try { if (_dernierOuvert && Date.now() - _dernierOuvert.t < 15000) _journalFenetre('principale focus +' + (Date.now() - _dernierOuvert.t) + 'ms apres ' + _dernierOuvert.cle); } catch (e) {} });
};
const _gardeRapetissement = (w, cle) => {
  const t0 = Date.now();
  let geste = 0;
  w.on('will-resize', () => { geste = Date.now(); w._szGesteT = geste; });
  w.on('will-move', () => { geste = Date.now(); w._szGesteT = geste; });
  const retenirVoulu = () => { try { if (!w.isDestroyed() && !w.isMinimized() && !w.isFullScreen()) w._szVoulu = w.getBounds(); } catch (e) {} };
  w.once('show', () => setTimeout(retenirVoulu, 50));
  w.on('resized', () => { if (Date.now() - geste < 1500) retenirVoulu(); });
  ['minimize', 'restore', 'maximize', 'unmaximize', 'enter-full-screen', 'leave-full-screen', 'hide'].forEach((ev) => {
    w.on(ev, () => { if (Date.now() - t0 < 60000) _journalFenetre(cle + ' ' + ev + ' +' + (Date.now() - t0) + 'ms bornes=' + JSON.stringify(w.getBounds())); });
  });
  /* ══ (2026-11-23, 9.2.7) « je clique une commande, le détail s'ouvre et 3 secondes plus tard se minimise » ══
     Sa capture : la liste Commandes ANCRÉE, un clic sur une ligne (pas « Préparer »). fenetre.log de ce poste (9.2.4) ne
     portait AUCUNE ligne pour cmd-detail-* : ni minimize, ni rapetissement → la fenêtre ne se réduit sans doute pas au sens
     de Windows : elle passe DERRIÈRE la principale. Rien dans le code lu ne la ramène devant de façon évidente, donc :
     1) le premier plan se journalise (focus / blur des fenêtres de travail, focus de la principale, avec ce qui l'a appelé :
        _premierPlanEspion) — au prochain signalement, le journal NOMME le coupable ;
     2) une RÉDUCTION sans le geste de la personne (le bouton _ passe par WM_SYSCOMMAND SC_MINIMIZE) dans les 15 s qui
        suivent l'ouverture est défaite : la fenêtre revient, devant. */
  ['focus', 'blur', 'show'].forEach((ev) => {
    w.on(ev, () => { if (Date.now() - t0 < 60000) _journalFenetre(cle + ' ' + ev + ' +' + (Date.now() - t0) + 'ms'); });
  });
  w._szOuvertT = t0;
  _dernierOuvert = { cle, t: t0 };
  if (process.platform === 'win32' && typeof w.hookWindowMessage === 'function') {
    try { w.hookWindowMessage(0x0112, (wp) => { try { if ((wp.readUInt32LE(0) & 0xFFF0) === 0xF020) w._szReduireT = Date.now(); } catch (e) {} }); w._szReduireSuivi = true; } catch (e) {}
  }
  w.on('minimize', () => {
    const dt = Date.now() - t0;
    if (dt > 15000 || !w._szReduireSuivi || Date.now() - (w._szReduireT || 0) < 2000) return;
    _journalFenetre(cle + ' REDUITE SANS GESTE +' + dt + 'ms -> remise devant');
    setTimeout(() => { try { if (!w.isDestroyed()) { w.restore(); w.show(); w.focus(); } } catch (e) {} }, 50);
  });
  w.on('resize', () => {
    try {
      if (w.isDestroyed() || w.isMinimized() || w.isFullScreen() || w.isMaximized()) return;
      const v = w._szVoulu, b = w.getBounds(), dt = Date.now() - t0;
      if (!v || (dt > 30000 && !_autourDuVerrou())) return;
      // Une taille posée par la coquille (hauteur ajustée, pleine zone…) devient la nouvelle taille voulue.
      if (Date.now() - (w._szPoseT || 0) < 1500) { clearTimeout(w._szVouluT); w._szVouluT = setTimeout(retenirVoulu, 120); return; }
      const plusPetite = (b.width < v.width - 40) || (b.height < v.height - 40);
      if (!plusPetite) return;
      const parGeste = Date.now() - geste < 1500, parCoquille = Date.now() - (w._szPoseT || 0) < 1500;
      _journalFenetre(cle + ' rapetisse +' + dt + 'ms ' + JSON.stringify(v) + ' -> ' + JSON.stringify(b)
        + ' geste=' + parGeste + ' coquille=' + parCoquille + ' depuisBande=' + (Date.now() - (w._szOvlT || 0)) + 'ms');
      if (parGeste || parCoquille) return;
      setTimeout(() => { try { if (!w.isDestroyed() && !w.isMinimized() && !w.isMaximized()) { w._szPoseT = Date.now(); w.setBounds(v); } } catch (e) {} }, 30);
    } catch (e) {}
  });
};
/* ══ LE VERROUILLAGE DE WINDOWS (2026-11-23, 9.2.5) ══
   Son signalement : « le rapetissement de la fenêtre des détails de commande est toujours présent : dès que l'écran se
   verrouille, la fenêtre se réduit ». Le garde ci-dessus ne veillait que 30 s après l'ouverture, et la coquille n'écoutait
   PAS le verrouillage : à l'écran verrouillé, Windows éteint ou retire l'écran, puis replace les fenêtres — une fenêtre
   aussi grande que la zone de travail en ressort réduite. fenetre.log du poste n'en portait rien (journal limité à 60 s).
   ➡ Au verrouillage (et à la mise en veille, au retrait d'un écran), on PHOTOGRAPHIE les bornes de chaque fenêtre de
   travail ; pendant le verrou et les 20 s qui suivent, le garde reprend du service ; au déverrouillage, trois relectures
   (0,4 s, 1,5 s, 4 s) remettent la photo à toute fenêtre plus petite — sauf si la personne l'a redimensionnée elle-même,
   ou si la photo tomberait hors de tout écran (écran vraiment débranché). Tout est journalisé. */
let _verrouDebut = 0, _verrouFin = 0;
const _autourDuVerrou = () => (_verrouDebut && !_verrouFin) || (Date.now() - _verrouFin < 20000);
const _verrouPhotographier = (motif) => {
  if (_verrouDebut && !_verrouFin) return;   // déjà photographiées : la photo d'AVANT le verrou fait foi
  _verrouDebut = Date.now(); _verrouFin = 0;
  _journalFenetre('VERROU ' + motif);
  try {
    for (const [cle, w] of fenetresNatives) {
      if (!w || w.isDestroyed() || w.isMinimized() || w.isFullScreen() || !w.isVisible()) continue;
      w._szAvantVerrou = w.getBounds();
      _journalFenetre(cle + ' photo ' + JSON.stringify(w._szAvantVerrou));
    }
  } catch (e) {}
};
const _verrouRendre = (motif) => {
  if (!_verrouDebut) return;
  _verrouFin = Date.now(); _verrouDebut = 0;
  _journalFenetre('DEVERROU ' + motif);
  const { screen } = require('electron');
  const visible = (r) => {
    try {
      const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
      return screen.getAllDisplays().some((d) => { const a = d.workArea; return cx >= a.x && cx < a.x + a.width && cy >= a.y && cy < a.y + a.height; });
    } catch (e) { return false; }
  };
  const debut = _verrouFin;
  [400, 1500, 4000].forEach((ms) => setTimeout(() => {
    try {
      for (const [cle, w] of fenetresNatives) {
        const p = w && !w.isDestroyed() && w._szAvantVerrou;
        if (!p || w.isMinimized() || w.isFullScreen() || w.isMaximized()) continue;
        if ((w._szGesteT || 0) > debut) { w._szAvantVerrou = null; continue; }   // la personne a pris la main
        const b = w.getBounds();
        if (b.width >= p.width - 40 && b.height >= p.height - 40) continue;
        if (!visible(p)) { _journalFenetre(cle + ' photo hors ecran, laissee ' + JSON.stringify(p)); continue; }
        _journalFenetre(cle + ' rapetissee au verrou ' + JSON.stringify(b) + ' -> remise ' + JSON.stringify(p) + ' +' + ms + 'ms');
        w._szPoseT = Date.now(); w.setBounds(p); w._szVoulu = { ...p };
      }
    } catch (e) {}
  }, ms));
};
let _verrouArme = false;
const _verrouArmer = () => {
  if (_verrouArme) return; _verrouArme = true;
  try {
    const { powerMonitor, screen } = require('electron');
    powerMonitor.on('lock-screen', () => _verrouPhotographier('lock-screen'));
    powerMonitor.on('suspend', () => _verrouPhotographier('suspend'));
    powerMonitor.on('unlock-screen', () => _verrouRendre('unlock-screen'));
    powerMonitor.on('resume', () => { if (!_verrouDebut) return; setTimeout(() => _verrouRendre('resume'), 1500); });
    screen.on('display-removed', () => _journalFenetre('ecran retire'));
    screen.on('display-added', () => _journalFenetre('ecran ajoute'));
    screen.on('display-metrics-changed', (e, d, ch) => _journalFenetre('ecran change ' + (ch || []).join(',')));
  } catch (e) { _journalFenetre('verrou: armement impossible ' + (e && e.message)); }
};
/* ⚠⚠ (2026-11-18, son signalement : « le bug de rapetissage est généralisé partout où une fenêtre popup s'ouvre ou qu'un
   verrou s'applique » — la FENÊTRE ELLE-MÊME rapetisse, plein écran ou pas). Une fenêtre sans cadre qui couvre toute la
   zone de travail (notre « pleine zone ») est lue par Electron comme AGRANDIE : chaque recoloration de la bande _ □ ✕
   (setTitleBarOverlay — elle suit chaque redessin de la barre : surcouche, verrou, thème) peut lui faire émettre un FAUX
   « maximize ». Le gestionnaire ci-dessous le prenait pour le clic « restaurer » : la fenêtre retombait à sa taille d'avant.
   ➡ Toute recoloration passe par _overlay : elle est DATÉE, et ne part pas si la couleur n'a pas changé ; un « maximize »
   qui la suit de près n'est plus un « restaurer » — la fenêtre garde sa pleine zone. */
const _overlay = (w, o) => {
  if (!w || w.isDestroyed() || typeof w.setTitleBarOverlay !== 'function') return;
  const k = JSON.stringify(o || {});
  if (w._szOvl === k) return;
  w._szOvl = k; w._szOvlT = Date.now();
  w.setTitleBarOverlay(o);
};
function _pleineZoneQuitter(w) {
  const avant = w._szPleineZone && w._szPleineZone.avant;
  w._szPleineZone = null;
  if (!avant) return;
  _journalFenetre((w._szCle || 'principale') + ' quitte la pleine zone (double-clic) -> ' + JSON.stringify(avant));
  if (w.isMaximized()) _poserApresRetour(w, avant);
  else { try { w._szPoseT = Date.now(); w.setBounds(avant); w._szVoulu = { ...avant }; } catch (e) {} }
}
const _pleineZoneArmer = (w) => {
  /* ══ (2026-11-23, 9.2.6) « dès que le verrou s'active pour la commande, la fenêtre se réduit » ══
     Le verrou pris, le site repeint la liste et la bande se redessine : un « maximize » arrive SANS QUE PERSONNE N'AIT
     CLIQUÉ, sur une fenêtre toujours à sa pleine zone — lu comme « restaurer », il la remettait à 880 × 700. Les parades
     par délai (900 ms, puis 3 s) ont toujours fini par être dépassées. ➡ Le critère n'est plus le temps mais le GESTE :
     un clic sur le bouton □ passe par Windows (WM_NCLBUTTONDOWN/UP sur HTMAXBUTTON) ou par la commande système
     (WM_SYSCOMMAND SC_MAXIMIZE / SC_RESTORE). Sans l'un d'eux dans les 2 s, une fenêtre en pleine zone y reste.
     (Le double-clic dans la tête quitte la pleine zone par le site — _pleineZoneQuitter — et ne passe pas par ici.) */
  if (process.platform === 'win32' && typeof w.hookWindowMessage === 'function') {
    // Un unmaximize de la coquille (_poserApresRetour) passe aussi par SC_RESTORE : ce n'est pas un geste.
    const marquer = () => { if (Date.now() - (w._szPoseT || 0) > 300) w._szGesteMaxT = Date.now(); };
    try {
      w.hookWindowMessage(0x0112, (wp) => { try { const c = wp.readUInt32LE(0) & 0xFFF0; if (c === 0xF030 || c === 0xF120) marquer(); } catch (e) {} });
      w.hookWindowMessage(0x00A1, (wp) => { try { if (wp.readUInt32LE(0) === 9) marquer(); } catch (e) {} });
      w.hookWindowMessage(0x00A2, (wp) => { try { if (wp.readUInt32LE(0) === 9) marquer(); } catch (e) {} });
      w._szGesteMaxSuivi = true;
    } catch (e) {}
  }
  w.on('maximize', () => {
    try {
      const { screen } = require('electron');
      const pz = w._szPleineZone;
      /* ⚠⚠ (2026-11-20, « ça le fait toujours : dès que le verrou s'applique, la fenêtre se réduit ») La parade des 900 ms
         ne couvrait qu'un faux « maximize » qui suit DE PRÈS une recoloration de la bande. Ceux qui arrivent plus tard (retour
         du focus, fenêtre parente réactivée par un verrou) passaient pour un clic « restaurer » et rapetissaient la fenêtre.
         ➡ Le critère sûr : un VRAI agrandissement de Windows met la fenêtre dans l'état agrandi (IsZoomed) — isMaximized()
         est vrai. Un faux n'y met rien : on l'ignore. Chaque événement est journalisé (fenetre.log) pour le prochain signalement. */
      let vrai = true; try { vrai = w.isMaximized(); } catch (e) {}
      try {
        require('fs').appendFileSync(path.join(app.getPath('userData'), 'fenetre.log'),
          new Date().toISOString() + ' ' + (w._szCle || 'principale') + ' maximize vrai=' + vrai + ' pz=' + !!pz + ' depuisBande=' + (Date.now() - (w._szOvlT || 0)) + 'ms bornes=' + JSON.stringify(w.getBounds()) + '\n');
      } catch (e) {}
      if (!vrai) return;
      /* Déjà en pleine zone ET toujours à sa place : c'est un « restaurer ».
         Si la personne a entre-temps redimensionné ou déplacé la fenêtre, la
         pleine zone n'est plus vraie — on traite comme un nouvel agrandissement. */
      /* Un « maximize » qui suit une recoloration de la bande : faux, émis par Electron — on garde la pleine zone.
         ⚠ (2026-11-22, 9.2.1) 900 ms ne suffisaient pas : le journal du 2026-11-21 13:12:37 montre un « maximize » sur une
         fenêtre en pleine zone 2009 ms après la recoloration (le verrou redessine la bande), pris pour « restaurer » — la
         fenêtre retombait à sa petite taille, et le garde anti-rapetissement le laissait passer (geste de la coquille).
         3 s : un vrai « restaurer » dans ce délai ne fait rien ; un second clic le fait. */
      if (pz && (Date.now() - (w._szOvlT || 0)) < 3000) { _journalFenetre((w._szCle || 'principale') + ' maximize ignore (bande)'); _poserApresRetour(w, pz.zone); return; }
      if (pz && w._szGesteMaxSuivi && (Date.now() - (w._szGesteMaxT || 0)) > 2000) {
        _journalFenetre((w._szCle || 'principale') + ' maximize ignore (aucun geste) depuisBande=' + (Date.now() - (w._szOvlT || 0)) + 'ms');
        // Toujours à sa pleine zone : elle y reste ; redimensionnée à la main entre-temps : elle garde cette taille.
        _poserApresRetour(w, _pleineZoneSeuil(pz.zone, w.getNormalBounds()) ? pz.zone : w.getNormalBounds()); return;
      }
      if (pz && _pleineZoneSeuil(pz.zone, w.getNormalBounds())) {
        w._szPleineZone = null;
        _journalFenetre((w._szCle || 'principale') + ' RESTAURE par la coquille -> ' + JSON.stringify(pz.avant) + ' depuisBande=' + (Date.now() - (w._szOvlT || 0)) + 'ms');
        _poserApresRetour(w, pz.avant);
        return;
      }
      const avant = pz ? pz.avant : w.getNormalBounds();
      // L'écran où Windows vient d'agrandir — pas forcément celui d'avant (bord du haut d'un autre écran).
      const zone = screen.getDisplayMatching(w.getBounds()).workArea;
      w._szPleineZone = { avant, zone: { ...zone } };
      _poserApresRetour(w, zone);
    } catch (e) {}
  });
};

// ⚠ LE DECOMPTE AVANT DECONNEXION DOIT ETRE VU, sinon il n avertit personne.
// Il s ouvre dans la fenetre principale, et le travail se fait maintenant dans des
// fenetres natives : la boite s ouvrait donc derriere elles. L usager etait
// deconnecte sans avoir rien vu (2026-08-07).
// ⚠ TROIS GESTES, PARCE QU AUCUN NE SUFFIT SEUL :
//   — `restore` : Windows refuse de mettre au premier plan une fenetre reduite ;
//   — `show`+`focus` : la remonter au-dessus des fenetres natives ;
//   — `flashFrame` : Windows peut REFUSER le premier plan a une application qui n a
//     pas le focus (regle du systeme, pas un defaut). Le clignotement dans la barre
//     des taches est alors le seul signal qui passe — et il reste visible si la
//     personne regarde ailleurs.
/* ═══════════════════════════════════════════════════════════════════════════
   LE DÉCOMPTE D'INACTIVITÉ, EN FENÊTRE À PART
   ---------------------------------------------------------------------------
   ⚠⚠ SIGNALÉ DEUX FOIS (2026-08-07, puis 2026-08-09 : « je ne vois plus encore
   le décompte, la session se ferme toute seule »). L'avertissement vivait dans
   la fenêtre PRINCIPALE — celle qu'on ne regarde justement pas, puisque le
   travail se fait dans les fenêtres natives. Deux rustines ont été essayées :
   ramener la principale devant, puis voiler la vue ancrée. Ni l'une ni l'autre
   ne couvre un second écran, une fenêtre détachée par-dessus, ou un système qui
   refuse le premier plan.
   Un avertissement dont la visibilité DÉPEND de l'endroit où se trouve une autre
   fenêtre n'est pas un avertissement. Celui-ci est TOUJOURS AU-DESSUS, petit,
   non redimensionnable, et il ne retient aucune position : il paraît au centre
   de l'écran de la fenêtre principale, là où l'œil est.
   ⚠ Il ne décide RIEN : le minuteur, le seuil et la déconnexion restent au site.
   ═══════════════════════════════════════════════════════════════════════════ */
let decompteWin = null;
/* ⚠⚠ LE FILET DE L'ÉCHÉANCE — ET IL NE DÉCIDE TOUJOURS RIEN.
   Signalé le 2026-09-19 : le décompte arrive à zéro et rien ne se passe. La
   cause première est l'étranglement de la page du site (voir
   `backgroundThrottling` sur la fenêtre principale), et elle est corrigée.
   Mais une échéance de SÉCURITÉ ne doit pas dépendre d'un seul minuteur vivant
   dans un rendu qu'on peut masquer : c'est ce qui vient d'arriver.
   ➡ Ce minuteur-ci ne ferme RIEN. Il RAPPELLE au site que son échéance est
   passée, en empruntant le chemin que le site expose déjà
   (`Staff.fermerMaintenant`, le même que le bouton « Se déconnecter »). Si le
   site a déjà fermé, l'appel ne trouve plus de session et ne fait rien.
   ⚠ C'est la différence entre DEUX HORLOGES QUI DÉCIDENT — ce que ce fichier
   refuse à juste titre — et une horloge qui en réveille une autre.
   ⚠ TROIS SECONDES DE GRÂCE : le site doit rester le premier à agir dans le cas
   normal, sans quoi on ne saurait jamais lequel des deux a fermé. */
let decompteEcheance = null;
const annulerEcheance = () => {
  if (decompteEcheance) { clearTimeout(decompteEcheance); decompteEcheance = null; }
};
const fermerDecompte = () => {
  annulerEcheance();
  if (decompteWin && !decompteWin.isDestroyed()) { try { decompteWin.destroy(); } catch {} }
  decompteWin = null;
};
const armerEcheance = (secondes) => {
  annulerEcheance();
  const s = Math.max(5, parseInt(secondes, 10) || 60);
  decompteEcheance = setTimeout(() => {
    decompteEcheance = null;
    /* Le site ferme lui-même ; nous ne faisons que le lui redemander.
       ⚠ `runAdmin` est déclaré BIEN PLUS BAS dans ce fichier, et ce n'est pas
       une erreur : il n'est APPELÉ qu'ici, dans une minuterie qui part au plus
       tôt cinq secondes après l'évaluation du module. La zone morte temporelle
       d'un `const` est refermée depuis longtemps. Écrit pour que la prochaine
       lecture ne le « corrige » pas en le déplaçant. */
    if (natifAllume()) { try { noterFinSession('inactivite'); fermerSessionNatif('fin du décompte'); } catch (e) {} }
    else { try { runAdmin("if(typeof Staff!=='undefined'&&Staff.fermerMaintenant)Staff.fermerMaintenant()"); } catch (e) {} }
    /* ⚠ ET ON REFERME LA FENÊTRE DANS TOUS LES CAS. C'est exactement le tableau
       qu'il a photographié : un décompte à zéro, au-dessus de tout, sans rien
       derrière. Même si le rappel échoue, laisser ce reste à l'écran est pire
       que de le retirer — il fait croire qu'une échéance court encore. */
    setTimeout(() => { try { fermerDecompte(); } catch (e) {} }, 1200);
  }, s * 1000 + 3000);
};
const ouvrirDecompte = (secondes) => {
  /* ⚠ L'ÉCHÉANCE S'ARME À CHAQUE APPEL, y compris quand la fenêtre existe déjà.
     Le site peut rouvrir le décompte après un report ; sans ce ré-armement,
     le filet garderait l'échéance du PREMIER appel. */
  armerEcheance(secondes);
  if (decompteWin && !decompteWin.isDestroyed()) { try { decompteWin.show(); } catch {} return; }
  let x, y;
  try {
    const b = (mainWindow && !mainWindow.isDestroyed()) ? mainWindow.getBounds() : null;
    if (b) { x = Math.round(b.x + (b.width - 460) / 2); y = Math.round(b.y + (b.height - 250) / 3); }
  } catch {}
  decompteWin = new BrowserWindow({
    width: 460, height: 250,
    ...(Number.isFinite(x) && Number.isFinite(y) ? { x, y } : {}),
    resizable: false, minimizable: false, maximizable: false, fullscreenable: false,
    alwaysOnTop: true, skipTaskbar: false, show: false,
    title: TF('Déconnexion imminente'), autoHideMenuBar: true, backgroundColor: _fondTheme(),
    webPreferences: {
      preload: path.join(__dirname, 'pont-preload.js'), minimumFontSize: 11,
      contextIsolation: true, nodeIntegration: false, sandbox: true,
    },
  });
  // « screen-saver » passe AU-DESSUS du plein écran d'une autre fenêtre : c'est
  // exactement le cas qu'on rate autrement, quelqu'un qui travaille en plein
  // écran dans une fenêtre native.
  try { decompteWin.setAlwaysOnTop(true, 'screen-saver'); } catch {}
  try { decompteWin.setVisibleOnAllWorkspaces(true); } catch {}
  decompteWin.on('page-title-updated', (ev) => { ev.preventDefault(); });
  decompteWin.setTitle(TF('Déconnexion imminente'));   // (2026-10-25, audit) traduit, comme le titre de la page
  /* ⚠ FERMER CETTE FENÊTRE NE PROLONGE RIEN ET NE DÉCONNECTE RIEN. Le site tient
     l'horloge ; si l'on pouvait s'en débarrasser d'un clic sur la croix, on aurait
     un décompte invisible qui court toujours — précisément le défaut qu'on corrige. */
  decompteWin.on('closed', () => { decompteWin = null; });
  decompteWin.once('ready-to-show', () => {
    try { decompteWin.show(); decompteWin.focus(); decompteWin.flashFrame(true); } catch {}
  });
  decompteWin.loadURL('data:text/html;charset=utf-8,'
    + encodeURIComponent(pageInactivite(secondes)));
};
/* ══════════════════════════════════════════════════════════════════════════
   LA CONFIRMATION DE DÉCONNEXION — #56, SA DEMANDE FAITE DEUX FOIS
   ═══════════════════════════════════════════════════════════════════════════
   ⚠⚠ IL A DÛ LA REDEMANDER PARCE QUE JE NE L'AVAIS PAS NOTÉE. C'est la seule
   raison pour laquelle elle arrive si tard, et ça vaut d'être écrit ici plutôt
   que dans un journal que personne ne relit.

   ⚠ CE N'EST PAS QU'UNE QUESTION D'APPARENCE. La boîte remplacée vivait dans la
   PAGE : posée pendant qu'un écran natif est ancré, elle s'ouvrait DESSOUS. On
   ne voyait rien, et rien ne se passait — un clic qui a l'air de n'avoir pas
   pris. Une fenêtre de l'application, elle, passe au-dessus de tout.

   ⚠ MODALE ET ENFANT : `modal: true` bloque la fenêtre principale le temps de
   la question. Sans ça, on peut cliquer « Déconnexion » trois fois et empiler
   trois boîtes — vécu ailleurs, et c'est le genre de défaut qu'on ne voit qu'en
   s'énervant sur un bouton lent.

   ⚠ LA FERMETURE VAUT NON, et la promesse est TOUJOURS tenue. Une question qui
   ne répond jamais laisse le site accroché à une promesse morte : le menu
   « Déconnexion » cesserait de répondre pour le reste de la session. */
let deconnexionWin = null;
let deconnexionRepondre = null;

const deconnexionFermer = (oui) => {
  const rep = deconnexionRepondre;
  deconnexionRepondre = null;
  const w = deconnexionWin;
  deconnexionWin = null;
  if (w && !w.isDestroyed()) { try { w.destroy(); } catch (e) {} }
  if (rep) rep(!!oui);
};

ipcMain.handle('deconnexion:demander', (_e, nom, role) => new Promise((resolve) => {
  /* Déjà ouverte : on la ramène devant et on rend NON tout de suite à ce
     second appel. Deux promesses en attente sur une seule boîte, c'est une
     promesse qui ne sera jamais tenue. */
  if (deconnexionWin && !deconnexionWin.isDestroyed()) {
    try { deconnexionWin.focus(); } catch (e) {}
    resolve(false);
    return;
  }
  if (!mainWindow || mainWindow.isDestroyed()) { resolve(false); return; }
  deconnexionRepondre = resolve;

  /* ⚠⚠ 440 x 268 ÉTAIT TROP JUSTE, ET LE DÉFILEMENT LE DISAIT. Sa capture du
     2026-09-12 : trois lignes de texte, et une BARRE DE DÉFILEMENT — le dernier
     paragraphe coupé en son milieu. Une question de confirmation qu'il faut
     faire défiler pour lire, c'est une question qu'on répond sans avoir lu.
     ⚠ LE CALCUL, plutôt qu'un chiffre au jugé. En-tête ~52 px + pied ~52 px +
     corps (padding 1,05 rem de chaque côté). À 440 de large il restait 406 px
     pour le texte : le nom de la personne passait à la ligne, la note prenait
     deux lignes, et le tout dépassait les 268 de hauteur.
     ⚠ ET LA FENÊTRE N'EST PAS REDIMENSIONNABLE — c'est une modale. Elle doit
     donc tenir dans TOUS les cas, pas dans le cas qu'on a sous les yeux : un nom
     long, un rôle long, et l'anglais, qui est plus bavard que le français ici
     (« Do you really want to sign out? »). D'où de la marge franche plutôt
     qu'un ajustement au pixel, qui se ferait reprendre à la première traduction. */
  const L = 560, H = 340;
  let x, y;
  try {
    const b = mainWindow.getBounds();
    x = Math.round(b.x + (b.width - L) / 2);
    y = Math.round(b.y + (b.height - H) / 3);
  } catch (e) {}

  deconnexionWin = new BrowserWindow({
    width: L, height: H,
    ...(Number.isFinite(x) && Number.isFinite(y) ? { x, y } : {}),
    parent: mainWindow, modal: true,
    resizable: false, minimizable: false, maximizable: false, fullscreenable: false,
    skipTaskbar: true, show: false, autoHideMenuBar: true,
    title: 'Déconnexion', backgroundColor: _fondTheme(),
    webPreferences: {
      preload: path.join(__dirname, 'pont-preload.js'), minimumFontSize: 11,
      contextIsolation: true, nodeIntegration: false, sandbox: true,
    },
  });
  deconnexionWin.on('page-title-updated', (ev) => { ev.preventDefault(); });
  /* ⚠ `closed` ET NON `close` : on veut le cas où la fenêtre part pour une
     raison qu'on n'a pas prévue (fermeture du parent, plantage du rendu). Dans
     tous ces cas-là, la réponse est NON — et elle part. */
  deconnexionWin.on('closed', () => {
    const rep = deconnexionRepondre;
    deconnexionRepondre = null;
    deconnexionWin = null;
    if (rep) rep(false);
  });
  deconnexionWin.once('ready-to-show', () => {
    try { deconnexionWin.show(); deconnexionWin.focus(); } catch (e) {}
  });
  try { appliquerTheme(deconnexionWin.webContents); } catch (e) {}
  deconnexionWin.loadURL('data:text/html;charset=utf-8,'
    + encodeURIComponent(pageDeconnexion(String(nom || '') + '|' + String(role || ''))));
}));

/* La fin de session, dite par la page (Staff.clearSession) — voir la fiche de
   `_fermerFenetresDeSession`. On n'accepte que de la fenêtre principale : une
   fenêtre native n'a pas à pouvoir fermer toutes les autres. */
/* ══ LES BULLES DU SITE, EN NATIF (2026-10-27) — voir src/bulle.js ══
   Synchrone : `Toast.show` (app.js) doit savoir s'il dessine lui-même. On ne prend que si le SITE
   est sous le cadre (alors invisible) ; sans cadre, le site reste son propre afficheur. */
const BULLE = require('./bulle');
// (2026-12-29) erreurs et mises en garde : dans la barre d'état, plus de bulle ni de notification Windows — voir src/avis-etat.js
const avisEtat = require('./avis-etat').creer({
  cadre: () => { const v = _vivant(vueCadre); return v || null; },
  connexion: () => !!(vueConnexion && vueConnexion.webContents && !vueConnexion.webContents.isDestroyed()),
  journal: BULLE.journal, nettoyer: BULLE.texte, fermer: () => require('./langue').tr('cadre')('Fermer'),
  attirer: () => { if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isFocused()) mainWindow.flashFrame(true); },
  dialogue: (t, genre) => require('electron').dialog.showMessageBox({ type: genre, title: 'Sandriza', message: t, buttons: ['OK'], noLink: true }),
});
ipcMain.on('bulle:native', (e, type, msg) => {
  let pris = false;
  try {
    const duSite = (_vivant(vueSite) && e.sender === vueSite.webContents)
      || (mainWindow && !mainWindow.isDestroyed() && e.sender === mainWindow.webContents);
    if (duSite && _vivant(vueCadre)) {
      const t = String(type || '');
      // Les confirmations n'ont jamais été vues sous le cadre : elles restent muettes (même rendu qu'avant).
      if (t === 'error' || t === 'warning') avisEtat(msg, t).catch(() => {});
      pris = true;
    }
  } catch (er) {}
  e.returnValue = pris;
});
/* ══ LA RECHERCHE PARTOUT (Ctrl+K, 2026-10-27, sa demande) — voir src/fenetres/recherche-partout.js ══
   Une petite fenêtre sans cadre, fille de la fenêtre ACTIVE (la principale ou une fenêtre native), posée en
   haut et au centre. Elle se ferme dès qu'elle perd le focus : c'est un geste, pas un écran qu'on garde.
   ⚠ LE RACCOURCI N'EST PAS GLOBAL AU SYSTÈME : il n'est enregistré que pendant qu'une fenêtre de l'application a
   le focus (browser-window-focus / blur), sinon Ctrl+K serait volé à tous les autres logiciels. */
const { globalShortcut } = require('electron');
let _palette = null;
/* (2026-11-18, sa capture : « la recherche se détache du champ, c'est pas beau ») La palette s'ouvre SUR le champ « Rechercher »
   de la colonne : on lit sa place dans la page principale (en px CSS, × le zoom de la page = px de la fenêtre) et la palette
   part de son coin. Sans champ (menu en haut, autre fenêtre), elle reste centrée comme avant. */
let _rechOuverture = false;
const ouvrirRecherchePartout = async () => {
  if (_rechOuverture) return;
  let ancre = null;
  try {
    if (mainWindow && !mainWindow.isDestroyed() && (!BrowserWindow.getFocusedWindow() || BrowserWindow.getFocusedWindow() === mainWindow)) {
      _rechOuverture = true;
      /* (2026-12-02, sa capture en natif : la palette tombait au centre) en natif le champ vit dans le CADRE (posé à 0,0 de
         la fenêtre), pas dans la page du site — on le cherche là d'abord. */
      const wcS = _vivant(vueCadre) || siteWC();
      const r = !wcS ? null : await Promise.race([
        wcS.executeJavaScript('(function(){var e=document.querySelector(".sz-ep-rech");if(!e||!e.offsetParent)return null;var r=e.getBoundingClientRect();return {x:r.left,y:r.top,l:r.width};})()', true),
        new Promise((res) => setTimeout(() => res(null), 250)),
      ]);
      if (r && Number.isFinite(r.x) && Number.isFinite(r.y)) ancre = { ...r, z: wcS.getZoomFactor() || 1 };
    }
  } catch (e) { ancre = null; } finally { _rechOuverture = false; }
  try {
    /* (2026-11-18, sa capture : « la recherche ne marche pas bien, c'est laid ») Le panneau d'une section
       restait ouvert PAR-DESSUS la recherche : il se ferme d'abord, et la recherche ne prend jamais le
       panneau pour parent (elle s'y posait de travers). */
    try { fermerPanneauMenu(); } catch (e) {}
    if (_palette && !_palette.isDestroyed()) { _palette.focus(); return; }
    let parent = BrowserWindow.getFocusedWindow();
    if (!parent || parent.isDestroyed() || (panneauWin && parent === panneauWin)) parent = (mainWindow && !mainWindow.isDestroyed() ? mainWindow : null);
    if (!parent || parent.isDestroyed()) return;
    const { pageRecherchePartout } = require('./fenetres/recherche-partout');
    const b = parent.getContentBounds();
    const L = Math.min(640, Math.max(420, b.width - 40)), H = Math.min(500, Math.max(300, b.height - 60));
    let px = Math.round(b.x + (b.width - L) / 2), py = Math.round(b.y + Math.min(90, b.height * 0.12));
    if (ancre && parent === mainWindow) {
      // Le coin du champ, à 6 px près (l'ombre de la palette) ; jamais hors de la fenêtre.
      px = Math.round(b.x + ancre.x * ancre.z) - 6; py = Math.round(b.y + ancre.y * ancre.z) - 6;
      px = Math.max(b.x, Math.min(px, b.x + b.width - L)); py = Math.max(b.y, Math.min(py, b.y + b.height - H));
    }
    const win = new BrowserWindow({
      parent, x: px, y: py, width: L, height: H,
      frame: false, transparent: true, resizable: false, movable: false, minimizable: false, maximizable: false,
      fullscreenable: false, skipTaskbar: true, show: false, hasShadow: true,
      webPreferences: { preload: path.join(__dirname, 'pont-preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
    });
    _palette = win;
    win.on('blur', () => { try { if (!win.isDestroyed()) win.close(); } catch {} });
    win.on('closed', () => { if (_palette === win) _palette = null; try { if (!parent.isDestroyed()) parent.focus(); } catch {} });
    win.webContents.on('will-navigate', (ev) => ev.preventDefault());
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('did-finish-load', () => appliquerTheme(win.webContents));
    win.once('ready-to-show', () => { try { win.show(); win.focus(); } catch {} });
    let _menu = []; try { _menu = menuAplati(); } catch (e) {}
    win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(pageRecherchePartout(_menu))).catch(() => {});
  } catch (er) { console.error('[recherche partout]', er && er.message); }
};
ipcMain.on('recherche:partout:ouvrir', () => ouvrirRecherchePartout());

/* ══ LES FONCTIONS DU MENU DANS Ctrl K (2026-11-18, relooking phase 1) ══
   La palette reçoit, à sa naissance, la liste APLATIE du modèle de menu que appbar.js envoie déjà à la
   coquille (titre dans la langue du poste, chemin « Section › Sous-menu », clés de recherche FR + EN).
   ⚠ Une entrée revient ici par son CHEMIN d'indices, jamais par du code : on la retrouve dans _modele et on
   la déclenche par versTemplateNatif — la MÊME règle que le menu natif et ses raccourcis, aucune seconde voie.
   ⚠ Le modèle a pu changer entre l'ouverture et le choix (rôle, langue) : le libellé d'origine voyage avec le
   chemin et doit concorder, sinon on refuse plutôt que de lancer une AUTRE entrée. */
const menuAplati = () => {
  const out = [];
  const tr = (x) => { try { return _trMenu(x); } catch (e) { return x; } };
  const marcher = (items, chemin, fil) => (items || []).forEach((it, i) => {
    if (!it || it.sep) return;
    const c = chemin.concat(i), lab = String(it.label || '');
    if (!lab || lab.startsWith('__')) return;
    if (it.sub) { marcher(it.sub, c, fil.concat(tr(lab))); return; }
    if (!it.app && !it.section && !it.tab && !it.run) return;
    out.push({ c: c.join('.'), o: lab, t: tr(lab), s: fil.join(' › '),
      k: (lab + ' ' + tr(lab) + ' ' + fil.join(' ')).toLowerCase() });
  });
  _sansPseudo(_modele.menus).forEach((m, i) => marcher(m.items, [i], [tr(String(m.label || ''))]));
  return out;
};
const menuEntreeParChemin = (brut) => {
  const s = String(brut || ''), p = s.indexOf('|');
  if (p < 0) return null;
  const idx = s.slice(0, p).split('.').map((n) => parseInt(n, 10)), origine = s.slice(p + 1);
  if (!idx.length || idx.some((n) => !(n >= 0))) return null;
  const m = _sansPseudo(_modele.menus)[idx[0]];
  let it = m ? { sub: m.items } : null;
  for (let k = 1; k < idx.length && it; k++) it = (it.sub || [])[idx[k]];
  if (!it || it.sub || it.sep || String(it.label || '') !== origine) return null;
  return it;
};
/* ══ LA PAGE RÉGLAGES (2026-11-18 ; regroupée le 2026-12-27) ══
   Lue du MÊME modèle que la barre (aucune entrée perdue, droits déjà filtrés) ; les cartes et leur contenu se décident
   dans reglages-groupes.js. Une entrée revient par son chemin, comme Ctrl K (recherche:menu:agir). */
const reglagesPage = () => require('./reglages-groupes').grouper(_sansPseudo(_modele.menus),
  (x) => { try { return _trMenu(x); } catch (e) { return x; } }, _langueCourante());
ipcMain.handle('reglages:page', () => { try { return reglagesPage(); } catch (e) { return { ok: false, motif: 'echec' }; } });
/* ══ « ← CONFIGURATION » (2026-11-18, sa demande : « tu dois permettre un retour aux configurations dans tous les modules
   de la configuration ») Un écran ouvert DEPUIS la page Configuration porte, en tête, un bouton qui y ramène. Ouvert
   d'ailleurs (menu, Ctrl K), il ne l'a pas. La coquille sait d'où vient le geste : c'est elle qui l'exécute. */
let _depuisReglages = 0;
const _retourCfgPoser = (wc, on) => {
  if (!wc || wc.isDestroyed()) return;
  /* (2026-11-28, sa capture : « refais le bouton de retour, je n'aime pas ») Un fil d'Ariane : chevron dessiné, libellé
     discret, filet avant le titre — plus de flèche en texte ni de pastille dorée. */
  let lib = 'Configuration';
  try { if (require('./langue').langueCourante() === 'en') lib = 'Settings'; } catch (e) {}
  const js = '(function(on,lib){try{var t=document.querySelector(".tete");if(!t)return;var b=document.getElementById("sz-retour-cfg");'
    + 'if(!on){if(b)b.remove();return;}if(!b){b=document.createElement("button");b.type="button";b.id="sz-retour-cfg";b.className="sz-retour-cfg";'
    + 'b.onclick=function(){try{window.szPont&&window.szPont.ouvrirModule&&window.szPont.ouvrirModule("reglages");}catch(e){}};t.insertBefore(b,t.firstChild);}'
    + 'b.setAttribute("aria-label",lib);b.title=lib;'
    + 'b.innerHTML=\'<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3.5 5.5 8l4.5 4.5"/></svg><span></span>\';'
    + 'b.querySelector("span").textContent=lib;}catch(e){}})(' + (on ? 'true' : 'false') + ',' + JSON.stringify(lib) + ');';
  try { wc.executeJavaScript(js, true).catch(() => {}); } catch (e) {}
};
ipcMain.handle('recherche:menu:agir', (e, brut) => {
  try {
    try { const r = ancrees.get('reglages'); if (r && r.view && !r.view.webContents.isDestroyed() && r.view.webContents === e.sender) _depuisReglages = Date.now(); } catch (er) {}
    const it = menuEntreeParChemin(brut);
    if (!it) return false;
    const t = versTemplateNatif([it])[0];
    if (!t || typeof t.click !== 'function') return false;
    setTimeout(() => { try { t.click(); } catch (er) { console.error('[menu Ctrl K]', er && er.message); } }, 0);
    return true;
  } catch (er) { return false; }
});
/* ══ Ctrl+K : BREF = LA RECHERCHE, MAINTENU = LE RAPPEL DES RACCOURCIS (2026-11-22, sa demande) ══
   « N'affiche pas les raccourcis à côté des menus ; si on fait Ctrl + K, ça affiche un écran temporaire pendant
   que l'on garde appuyé, où on voit les raccourcis en rappel. »
   ⚠ PLUS DE RACCOURCI GLOBAL (globalShortcut) : il ne dit jamais quand la touche est RELÂCHÉE. On écoute chaque
     page de l'application (before-input-event) : enfoncé → minuterie de 350 ms ; relâché avant → la recherche,
     comme avant ; la minuterie échue → le rappel s'affiche, et part au relâchement (de K ou de Ctrl). Toujours
     limité aux fenêtres de l'application qui ont le focus — Ctrl+K n'est volé à aucun autre logiciel.
   ⚠ Le rappel ne prend JAMAIS le focus (focusable: false, showInactive) : le relâchement doit arriver à la page
     qui a vu l'appui. */
let _ckMinut = null, _ckBas = false, _ckRappel = null;
/* ⚠ (2026-11-22, sa capture : « quand on relâche Ctrl+K, ça ne ferme pas ») LE RELÂCHEMENT NE NOUS PARVIENT PAS
   TOUJOURS (la page qui avait le focus ne reçoit pas le keyUp quand une fenêtre paraît par-dessus). Le vrai signal
   d une touche TENUE, c est la RÉPÉTITION AUTOMATIQUE du système (~30 fois par seconde, après 250 à 1000 ms) : on
   note chaque répétition, et une veille ferme le rappel dès qu elle s arrête (350 ms sans répétition, ou 1,2 s
   sans aucune après l appui). Le keyUp, quand il arrive, ferme tout de suite. */
let _ckT0 = 0, _ckDernier = 0, _ckVeille = null;
const _ckFinir = () => {
  _ckBas = false; clearTimeout(_ckMinut); _ckMinut = null;
  if (_ckVeille) { clearInterval(_ckVeille); _ckVeille = null; }
  cacherRappelRaccourcis();
};
const _ckListe = () => {
  const out = [];
  const tr = (x) => { try { return _trMenu(x); } catch (e) { return x; } };
  const enAnglais = (() => { try { return _langueCourante() === 'en'; } catch (e) { return false; } })();
  const marcher = (items, section) => (items || []).forEach((it) => {
    if (!it || it.sep) return;
    const lab = String(it.label || '');
    if (!lab || lab.startsWith('__')) return;
    if (it.sub) { marcher(it.sub, section); return; }
    if (it.accel) out.push({ s: section, t: tr(lab), k: enAnglais ? String(it.accel).replace(/\bMaj\b/g, 'Shift') : String(it.accel) });
  });
  try { _sansPseudo(_modele.menus).forEach((m) => marcher(m.items, tr(String(m.label || '')))); } catch (e) {}
  return out;
};
const montrerRappelRaccourcis = () => {
  try {
    if (_ckRappel && !_ckRappel.isDestroyed()) return;
    let parent = BrowserWindow.getFocusedWindow();
    if (!parent || parent.isDestroyed() || (panneauWin && parent === panneauWin)) parent = (mainWindow && !mainWindow.isDestroyed() ? mainWindow : null);
    if (!parent || parent.isDestroyed()) return;
    const { pageRaccourcis } = require('./fenetres/raccourcis');
    const b = parent.getContentBounds();
    const liste = _ckListe();
    // (2026-11-22, « trop petit ») Toute la fenêtre : le voile en fondu la couvre, la carte se centre dedans.
    const win = new BrowserWindow({
      parent, x: b.x, y: b.y, width: b.width, height: b.height,
      frame: false, transparent: true, backgroundColor: '#00000000', resizable: false, movable: false, minimizable: false, maximizable: false,
      fullscreenable: false, skipTaskbar: true, show: false, focusable: false, hasShadow: false,
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
    });
    _ckRappel = win;
    try { win.setIgnoreMouseEvents(true); } catch (e) {}   // un coup d'œil : la souris passe au travers
    win.on('closed', () => { if (_ckRappel === win) _ckRappel = null; });
    win.webContents.on('will-navigate', (ev) => ev.preventDefault());
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('did-finish-load', () => { try { appliquerTheme(win.webContents); } catch (e) {} });
    win.once('ready-to-show', () => { try { if (_ckRappel === win && _ckBas) win.showInactive(); else win.close(); } catch {} });
    win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(pageRaccourcis(liste))).catch(() => {});
  } catch (er) { console.error('[rappel des raccourcis]', er && er.message); }
};
const cacherRappelRaccourcis = () => { try { if (_ckRappel && !_ckRappel.isDestroyed()) _ckRappel.close(); } catch {} _ckRappel = null; };
app.on('web-contents-created', (_e, wc) => {
  wc.on('before-input-event', (ev, i) => {
    const k = String(i.key || '').toLowerCase();
    if (i.type === 'keyDown' && k === 'k' && (i.control || i.meta) && !i.shift && !i.alt) {
      ev.preventDefault();
      if (_ckBas) { if (i.isAutoRepeat) _ckDernier = Date.now(); return; }
      if (i.isAutoRepeat) return;
      _ckBas = true; _ckT0 = Date.now(); _ckDernier = 0;
      clearTimeout(_ckMinut);
      _ckMinut = setTimeout(() => {
        _ckMinut = null;
        if (!_ckBas) return;
        montrerRappelRaccourcis();
        if (!_ckVeille) _ckVeille = setInterval(() => {
          const n = Date.now();
          if (n > (_ckDernier ? _ckDernier + 350 : _ckT0 + 1200)) _ckFinir();
        }, 80);
      }, 350);
      return;
    }
    if (i.type === 'keyUp' && _ckBas && (k === 'k' || k === 'control' || k === 'meta')) {
      if (_ckMinut) { clearTimeout(_ckMinut); _ckMinut = null; _ckBas = false; ouvrirRecherchePartout(); }
      else _ckFinir();
    }
  });
});
// Le focus quitte l'application pendant l'appui : le relâchement ne nous parviendra pas — on range tout.
app.on('browser-window-blur', () => {
  setTimeout(() => { try { if (!BrowserWindow.getFocusedWindow()) _ckFinir(); } catch {} }, 120);
});

ipcMain.on('session:fermee', (e) => {
  if (!_deLaPrincipale(e)) return;
  try { _fermerFenetresDeSession(); } catch (er) {}
});
/* ══ LES BOÎTES DE DIALOGUE EN VRAIES FENÊTRES (2026-11-27) ═══════════════════════════════════
   Sa demande, capture à l'appui : « Supprimer la commande » était dessinée PAR-DESSUS la fiche — « la
   fenêtre de suppression n'est pas en natif et le devrait ». Toutes les questions du socle
   (szConfirmer, szDemanderNip, szBrouillonDemander) passent par ici : une fenêtre MODALE, fille de la
   fenêtre qui demande, au thème (fenetres/dialogue.js). Même famille que « Déconnexion ».
   ⚠ LA FERMETURE VAUT « NON », et la promesse est TOUJOURS tenue (voir deconnexionFermer).
   ⚠ La hauteur suit le contenu : la page la mesure (dialogue:taille) avant de se montrer. */
const { pageDialogue } = require('./fenetres/dialogue');
const _dialogues = new Map();
const _dialogueParent = (e) => {
  let parent = null;
  try { parent = BrowserWindow.fromWebContents(e.sender); } catch (er) { parent = null; }
  if (!parent || parent.isDestroyed()) { try { parent = BrowserWindow.getFocusedWindow(); } catch (er) { parent = null; } }
  if (!parent || parent.isDestroyed() || (panneauWin && parent === panneauWin)) parent = (mainWindow && !mainWindow.isDestroyed()) ? mainWindow : null;
  return parent;
};
ipcMain.handle('dialogue:demander', (e, o) => dialogueApp(_dialogueParent(e), o));
/* (2026-12-02, sa capture de la boîte grise de Windows pour un correctif : « c'est pas beau ça ») LA MÊME BOÎTE, APPELABLE
   D'ICI : le processus principal (le canal des correctifs) pose ses questions dans la boîte de l'application, au thème. */
const dialogueApp = (parent0, o) => new Promise((resolve) => {
  const parent = parent0 || ((mainWindow && !mainWindow.isDestroyed()) ? mainWindow : null);
  if (!parent) { resolve(undefined); return; }
  const opt = (o && typeof o === 'object') ? o : {};
  const L = (Array.isArray(opt.liste) && opt.liste.length) || (Array.isArray(opt.details) && opt.details.length > 3) ? 600 : 540;
  let H = 260, px, py, b = null;
  try { b = parent.getBounds(); px = Math.round(b.x + (b.width - L) / 2); py = Math.round(b.y + (b.height - H) / 3); } catch (er) {}
  let win;
  try {
    win = new BrowserWindow({
      width: L, height: H, ...(Number.isFinite(px) && Number.isFinite(py) ? { x: px, y: py } : {}),
      parent, modal: true, resizable: false, minimizable: false, maximizable: false, fullscreenable: false,
      skipTaskbar: true, show: false, autoHideMenuBar: true, useContentSize: true,
      title: String(opt.titre || 'Sandriza').slice(0, 120), backgroundColor: _fondTheme(),
      webPreferences: { preload: path.join(__dirname, 'pont-preload.js'), minimumFontSize: 11, contextIsolation: true, nodeIntegration: false, sandbox: true },
    });
  } catch (er) { resolve(undefined); return; }
  const id = win.webContents.id;
  const etat = { fini: false, montree: false, L };
  const finir = (r) => {
    if (etat.fini) return;
    etat.fini = true;
    _dialogues.delete(id);
    resolve(r);
    if (!win.isDestroyed()) { try { win.destroy(); } catch (er) {} }
    try { if (!parent.isDestroyed()) parent.focus(); } catch (er) {}
  };
  etat.finir = finir;
  etat.montrer = () => {
    if (etat.montree || win.isDestroyed()) return;
    etat.montree = true;
    try { win.show(); win.focus(); } catch (er) {}
  };
  etat.taille = (h) => {
    if (win.isDestroyed()) return;
    let max = 720;
    try { const { screen } = require('electron'); max = Math.round(screen.getDisplayMatching(win.getBounds()).workAreaSize.height * 0.85); } catch (er) {}
    const hh = Math.max(140, Math.min(max, h));
    try {
      win.setContentSize(L, hh);
      if (b) { const wb = win.getBounds(); win.setPosition(Math.round(b.x + (b.width - wb.width) / 2), Math.round(b.y + Math.max(40, (b.height - wb.height) / 3))); }
    } catch (er) {}
    etat.montrer();
  };
  _dialogues.set(id, etat);
  win.on('page-title-updated', (ev) => { ev.preventDefault(); });
  win.on('closed', () => finir(opt.genre === 'confirmer' || !opt.genre ? 'non' : null));
  win.once('ready-to-show', () => { setTimeout(etat.montrer, 400); });
  try { appliquerTheme(win.webContents); } catch (er) {}
  win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(pageDialogue(opt)));
});
ipcMain.on('dialogue:taille', (e, h) => { const d = _dialogues.get(e.sender.id); if (d) d.taille(parseInt(h, 10) || 0); });
ipcMain.on('dialogue:reponse', (e, r) => { const d = _dialogues.get(e.sender.id); if (d) d.finir(r == null ? null : r); });

/* ══ LES BOÎTES-FORMULAIRES EN VRAIES FENÊTRES (2026-11-27, phase 2) — voir src/boite-native.js ══
   La fenêtre (ou l'écran ancré) qui ouvrait une boîte dans sa page demande « boite:ouvrir » : on refabrique
   SA page (sa recette) en mode « boîte seule », dans une fenêtre MODALE FILLE. Réponse à la mère quand la
   boîte se ferme : { fini, message, type } — ou UNDEFINED si on ne peut pas (pas de recette) : la mère ouvre
   alors la boîte chez elle, comme avant. ⚠ La fermeture par la croix vaut « fini » : la mère recharge. */
const BOITE = require('./boite-native');
const _boites = new Map();
const _recettePour = (wc) => {
  try {
    for (const [, a] of ancrees) {
      if (a && a.view && a.view.webContents === wc && typeof a.refaire === 'function') {
        const f = (a.fenetre && !a.fenetre.isDestroyed()) ? a.fenetre : mainWindow;
        return { refaire: a.refaire, parent: f };
      }
    }
  } catch (er) {}
  try {
    for (const [, w] of fenetresNatives) {
      if (w && !w.isDestroyed() && w.webContents === wc && typeof w._szRefaire === 'function') return { refaire: w._szRefaire, parent: w };
    }
  } catch (er) {}
  return null;
};
ipcMain.handle('boite:ouvrir', (e, o) => new Promise((resolve) => {
  const r = _recettePour(e.sender);
  if (!r) { resolve(undefined); return; }
  const opt = (o && typeof o === 'object') ? o : {};
  const cfg = { nom: String(opt.nom || '').slice(0, 80), args: (opt.args === undefined ? null : opt.args) };
  let html;
  try { html = BOITE.pageEnBoite(r.refaire(), cfg); } catch (er) { resolve(undefined); return; }
  const parent = (r.parent && !r.parent.isDestroyed()) ? r.parent : mainWindow;
  if (!parent || parent.isDestroyed()) { resolve(undefined); return; }
  // ⚠ { l, h } et non { width, height } : le controle de mise en page lit ce motif comme une ouverture de fenetre.
  let wa = { l: 1400, h: 900 };
  try { const z = require('electron').screen.getDisplayMatching(parent.getBounds()).workAreaSize; wa = { l: z.width, h: z.height }; } catch (er) {}
  let win;
  try {
    win = new BrowserWindow({
      width: Math.min(980, wa.l - 60), height: Math.min(700, wa.h - 60), parent, modal: true, show: false,
      resizable: true, minimizable: false, maximizable: false, fullscreenable: false, skipTaskbar: true,
      autoHideMenuBar: true, useContentSize: true, minWidth: 360, minHeight: 200,
      title: String(opt.titre || 'Sandriza').slice(0, 120), backgroundColor: _fondTheme(),
      webPreferences: { preload: path.join(__dirname, 'pont-preload.js'), minimumFontSize: 11, contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: true },
    });
  } catch (er) { resolve(undefined); return; }
  const id = win.webContents.id;
  const etat = { fini: false, montree: false, l: 0, h: 0 };
  const centrer = () => {
    try {
      const b = parent.getBounds(), wb = win.getBounds();
      win.setPosition(Math.round(b.x + (b.width - wb.width) / 2), Math.round(b.y + Math.max(30, (b.height - wb.height) / 3)));
    } catch (er) {}
  };
  etat.finir = (res) => {
    if (etat.fini) return;
    etat.fini = true;
    _boites.delete(id);
    resolve(res);
    if (!win.isDestroyed()) { try { win.destroy(); } catch (er) {} }
    try { if (!parent.isDestroyed()) parent.focus(); } catch (er) {}
  };
  etat.montrer = () => {
    if (etat.montree || win.isDestroyed()) return;
    etat.montree = true;
    centrer();
    try { win.show(); win.focus(); } catch (er) {}
  };
  etat.taille = (l, h) => {
    if (win.isDestroyed()) return;
    const L = Math.max(380, Math.min(wa.l - 60, (l || 0) || 720));
    const H = Math.max(200, Math.min(Math.round(wa.h * 0.9), h || 0));
    // On ne rétrécit pas une fenêtre déjà montrée (un formulaire qui se replie ne doit pas sauter) : on grandit seulement.
    /* (2026-11-28, sa capture : « ta fenêtre n'est pas bien cadrée ») … SAUF quand le contenu a nettement raccourci
       (l'écran de fin d'une publication après la liste qui défilait) : au-delà de 60 px de vide, la fenêtre se resserre. */
    const resserrer = etat.montree && H < etat.h - 60;
    if (etat.montree && L <= etat.l && H <= etat.h && !resserrer) return;
    etat.l = Math.max(etat.l, L); etat.h = resserrer ? H : Math.max(etat.h, H);
    try { win.setContentSize(etat.montree ? etat.l : L, etat.montree ? etat.h : H); } catch (er) {}
    if (!etat.montree) { etat.l = L; etat.h = H; etat.montrer(); } else centrer();
  };
  etat.win = win;   // (2026-11-29) pour « fermer sans enregistrer » de la mise à jour
  _boites.set(id, etat);
  win.on('page-title-updated', (ev) => { ev.preventDefault(); });
  win.on('closed', () => etat.finir({ fini: true, ferme: true }));
  // Filet : une page qui ne dit jamais sa taille se montre quand même.
  win.once('ready-to-show', () => { setTimeout(() => { if (!etat.montree && !etat.fini) etat.montrer(); }, 6000); });
  try { appliquerTheme(win.webContents); } catch (er) {}
  win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html)).catch(() => {});
}));
ipcMain.on('boite:taille', (e, l, h) => { const d = _boites.get(e.sender.id); if (d) d.taille(parseInt(l, 10) || 0, parseInt(h, 10) || 0); });
ipcMain.on('boite:fin', (e, info) => {
  const d = _boites.get(e.sender.id);
  if (!d) return;
  const i = (info && typeof info === 'object') ? info : {};
  const res = { fini: true, introuvable: !!i.introuvable, message: String(i.message || '').slice(0, 400), type: String(i.type || '').slice(0, 20) };
  // La valeur rendue par la fille (szBoiteRendre) : du JSON simple, borné.
  if (i.valeur !== undefined) { try { const t = JSON.stringify(i.valeur); if (t && t.length <= 200000) res.valeur = JSON.parse(t); } catch (er) {} }
  d.finir(res);
});

ipcMain.on('deconnexion:reponse', (e, oui) => {
  if (!deconnexionWin || deconnexionWin.isDestroyed()) return;
  if (e.sender !== deconnexionWin.webContents) return;
  deconnexionFermer(!!oui);
});

/* ══ L'INACTIVITÉ EN MODE NATIF (2026-12-02, sa remarque : « ma session ne s'était pas déconnectée du tout depuis ma
   dernière connexion hier à 17 h ») ══
   La minuterie vit dans staff.js, DANS LA PAGE DU SITE — et en natif il n'y a plus de page : plus rien ne comptait.
   Ici, la coquille compte à sa place, avec LES MÊMES RÉGLAGES (inactivity_cfg : idleWarnMin, défaut 120 min ;
   idleLogoutSec, défaut 60 s) et LA MÊME FENÊTRE DE DÉCOMPTE ; son échéance ferme la session (armerEcheance → session:fermer).
   ⚠ L'activité mesurée est celle du POSTE (powerMonitor.getSystemIdleTime : souris et clavier, toutes applications) :
   c'est la seule qui couvre à la fois le cadre, les vues ancrées et les fenêtres natives. Bouger la souris pendant le
   décompte l'annule. */
/* ══ LA FERMETURE DE SESSION NATIVE, MENÉE JUSQU'AU BOUT (2026-12-04, en URGENCE — sa remarque : « même si le compteur
   arrive à 0 il n'y a jamais de révocation de la session ; elle reste toujours ouverte ») ══
   Son journal (connexion.log) : « inactivité : 399 min… décompte de 60 s », puis la même ligne toutes les 70 s pendant
   SEPT HEURES. L'échéance tombait bien et appelait session:fermer — qui ne fermait RIEN : le cœur (Staff.fermerMaintenant
   → logoutNow) lance logout() SANS l'attendre et rend { ok: true } aussitôt ; executerOpSite0 referme alors le contexte de
   l'opération, et la suite de logout (journal, clearSession, révocation au serveur) s'exécute sur un contexte FERMÉ et
   meurt en silence. Le menu « Déconnexion » passait par le même chemin.
   ➡ Ici, la coquille VÉRIFIE : après l'appel au cœur, si la session est encore au poste, elle la révoque elle-même au
   serveur (session_revoke, l'appel de TursoDB.sessionRevoke), retire le témoin elg_adm et rejoue sessionFermee (fenêtres
   détruites, mémoire oubliée, écran de connexion). ⚠ Idempotente : une session déjà fermée ne refait rien. */
let _fermetureNatifEnCours = false;
const _jetonPosteNatif = () => {
  try { const x = JSON.parse(memoireNative().get('elg_staff_session') || 'null'); return (x && x.token) || ''; } catch (e) { return ''; }
};
/* ⚠ (2026-12-29, sa capture à l'ouverture : « Sauvegarde dans le nuage échouée (liste : audit_logs) ») `morte` : le SERVEUR a déjà
   fermé cette session. La fermer passait par « Déconnexion », qui écrivait au journal d'audit avec le jeton mort — refusé (401),
   repris, refusé, puis l'alerte, alors que rien n'était perdu. Le drapeau est lu par moteur/ecritures.js. */
const fermerSessionNatif = async (raison, morte) => {
  if (_fermetureNatifEnCours) return { ok: true };
  _fermetureNatifEnCours = true;
  try { ctxMoteur().etat.__szFermeture = morte ? 'morte' : 'voulue'; } catch (e) {}
  try {
    const tok = _jetonPosteNatif();
    try { await Promise.race([executerOpSite0('session:fermer', [], null), new Promise((ok) => setTimeout(ok, 6000))]); } catch (e) {}
    await new Promise((ok) => setTimeout(ok, 1200));
    const reste = _jetonPosteNatif();
    if (!reste) { cnxDire('session : fermée (' + raison + ')'); }
    else cnxDire('session : le cœur n’a pas fermé (' + raison + ') — fermeture par la coquille');
    // ⚠ LA RÉVOCATION AU SERVEUR, toujours tentée avec le jeton lu AVANT : le cœur a pu vider le poste sans l'atteindre
    const jeton = reste || tok;
    if (jeton) {
      try {
        await session.defaultSession.fetch(new URL('turso-proxy.php', appUrl()).href, { method: 'POST', cache: 'no-store',
          headers: { 'Content-Type': 'application/json', 'X-Sandriza-App': APP_KEY }, body: JSON.stringify({ op: 'session_revoke', session: jeton }) });
      } catch (e) { cnxDire('session : révocation au serveur impossible (réseau) — elle expirera d’elle-même'); }
    }
    if (reste) {
      try { await temoinNatif('elg_adm=; Max-Age=0'); } catch (e) {}
      try { effetsNatifs().sessionFermee(); } catch (e) {}
    }
    try { fermerDecompte(); } catch (e) {}
    return { ok: true };
  } finally { _fermetureNatifEnCours = false; try { ctxMoteur().etat.__szFermeture = ''; } catch (e) {} }
};
/* ══ UNE GÉNÉRATION EN COURS, C'EST DE L'ACTIVITÉ (2026-12-22, sa demande : « pendant la génération l'application doit considérer
   l'activité et ne pas se déconnecter ») ══ Seuls la souris et le clavier comptaient : un lot du Studio qui tourne sans qu'on y
   touche finissait par fermer la session au milieu. Un traitement demandé par une FENÊTRE (PAYANTS, dépôt, publication), ou
   une génération de la file encore en cours, remet le compteur à zéro ; à sa fin, le délai normal repart en entier.
   ⚠ Rien ne tient la session pour toujours : un appel resté sans réponse cesse de compter après 30 min, une génération
   après 2 h. Les tâches de fond automatiques (sans fenêtre) ne comptent pas. */
const _travail = { ops: new Map(), n: 0, vu: 0 };
const TRAVAIL_AUSSI = /^importphotos:(deposer|publierUn|enLigne)$/;
const debuterTravail = (nom, emetteur) => {
  if (!emetteur || !(PAYANTS.has(nom) || TRAVAIL_AUSSI.test(nom))) return () => {};
  const k = ++_travail.n; _travail.ops.set(k, Date.now()); _travail.vu = Date.now();
  return () => { _travail.ops.delete(k); _travail.vu = Date.now(); };
};
const travailEnCours = () => {
  const m = Date.now();
  for (const [k, t] of _travail.ops) { if (m - t > 30 * 60000) _travail.ops.delete(k); }
  if (_travail.ops.size) return true;
  try { return (ctxMoteur().etat.gen.liste || []).some((g) => g && g.etat === 'cours' && m - (Number(g.debut) || 0) < 2 * 3600000); } catch (e) { return false; }
};
let _inactNatifT = null;
const _inactNatifCfg = () => {
  let c = {}; try { c = JSON.parse(memoireNative().get('elg_inactivity_cfg') || '{}') || {}; } catch (e) { c = {}; }
  const deux = c.idleDeuxHeures === true;
  const w = parseFloat(c.idleWarnMin), s = parseFloat(c.idleLogoutSec);
  return { warnMin: (deux && w > 0) ? w : 120, logoutSec: s > 0 ? s : 60 };
};
const inactiviteNatifSurveiller = () => {
  if (_inactNatifT) return;
  _inactNatifT = setInterval(() => {
    try {
      if (!natifAllume() || !_modele || !_modele.connecte) { if (decompteWin) fermerDecompte(); return; }
      const { powerMonitor } = require('electron');
      if (travailEnCours()) _travail.vu = Date.now();
      const inactif = Math.min(powerMonitor.getSystemIdleTime(), Math.floor((Date.now() - _travail.vu) / 1000));   // secondes
      const cfg = _inactNatifCfg();
      const ouvert = !!(decompteWin && !decompteWin.isDestroyed());
      /* ⚠ L'ÉCHÉANCE ABSOLUE (2026-12-04) : passé le délai ET le décompte, la session se ferme ICI, sans dépendre de la
         fenêtre du décompte (refermée d'un clic sur la croix, elle se rouvrait et réarmait son échéance à zéro). */
      if (inactif >= cfg.warnMin * 60 + cfg.logoutSec + 5) {
        cnxDire('inactivité : ' + Math.round(inactif / 60) + ' min — échéance dépassée, fermeture de la session');
        noterFinSession('inactivite');
        fermerSessionNatif('inactivité');
        return;
      }
      if (!ouvert && inactif >= cfg.warnMin * 60) {
        cnxDire('inactivité : ' + Math.round(inactif / 60) + ' min sans activité — décompte de ' + cfg.logoutSec + ' s');
        ouvrirDecompte(cfg.logoutSec);
      } else if (ouvert && inactif < 15) {
        cnxDire('inactivité : activité reprise — décompte annulé');
        fermerDecompte();
      }
    } catch (e) {}
  }, 10000);
};
/* ══ LA SESSION VÉRIFIÉE AUPRÈS DU SERVEUR, EN NATIF (2026-12-02) ══
   Son constat : « ma session ne s'était pas déconnectée depuis hier 17 h » — et au même moment les SOLDES refusés
   (« session requise », 4 essais sur 15 s). La session avait EXPIRÉ au serveur ; l'application native, elle, ne le
   demandait jamais : le site le fait (app.js _checkSessionAlive → session_validate) et renvoie à la connexion. Ici :
   le même appel, au démarrage puis toutes les 2 minutes. ⚠ Une erreur RÉSEAU ne déconnecte jamais (hors ligne) : seul
   un « valid: false » explicite du serveur ferme la session. */
/* (2026-12-28, en urgence : « Session requise » en plein travail, 12 h après la connexion, sans aucun avis) la session est maintenant
   PROLONGÉE, et sa disparition ramène à la connexion avec sa raison : voir session-native.js. */
let _sessionNatifT = null, _sessionNative = null;
const noterFinSession = (raison, le) => { try { memoireNative().set('elg_cnx_fermeture', JSON.stringify({ raison: String(raison), le: String(le || new Date().toISOString()) })); } catch (e) {} };
const sessionNative = () => (_sessionNative || (_sessionNative = require('./session-native').creer({
  allume: natifAllume, maintenant: () => Date.now(), dire: cnxDire,
  lire: () => { try { const x = JSON.parse(memoireNative().get('elg_staff_session') || 'null'); return (x && x.token && !(x.expiresAt && Date.now() > x.expiresAt)) ? x : null; } catch (e) { return null; } },
  ecrire: (x) => memoireNative().set('elg_staff_session', JSON.stringify(x)),
  appeler: async (op, tok) => {
    const rep = await session.defaultSession.fetch(new URL('turso-proxy.php', appUrl()).href, { method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(20000),
      headers: { 'Content-Type': 'application/json', 'X-Sandriza-App': APP_KEY }, body: JSON.stringify({ op, session: tok }) });
    return await rep.json();
  },
  /* le TÉMOIN elg_adm (posé à la connexion, 12 h au plus) est exigé par les relais fal / tnb / ia-texte : une session encore
     valide au serveur le retrouve, sinon ces relais répondent « session requise » à une personne connectée */
  temoin: (tok) => temoinNatif('elg_adm=' + tok + '; Max-Age=43200'),
  aviser: (min) => { try { effetsNatifs().avis(TF('Votre session se termine dans {n} min. Enregistrez votre travail, puis reconnectez-vous.').replace('{n}', min), 'warning'); } catch (e) {} },
  fermer: async (raison, f, jetonLa) => {
    noterFinSession(raison, f && f.le);
    if (jetonLa) { try { await fermerSessionNatif('refusée par le serveur', true); return; } catch (e) {} }
    try { await temoinNatif('elg_adm=; Max-Age=0'); } catch (e) {}
    try { fermerDecompte(); } catch (e) {}
    try { effetsNatifs().sessionFermee(); } catch (e) {}
  },
})));
const sessionNatifVerifier = (motif) => sessionNative().verifier(motif).catch(() => {});
app.whenReady().then(() => {
  setTimeout(() => sessionNatifVerifier(), 20000);
  if (!_sessionNatifT) _sessionNatifT = setInterval(() => sessionNatifVerifier(), 120000);
  // au réveil du poste, l'échéance a pu passer pendant la veille : on le sait tout de suite, pas au premier refus
  try { require('electron').powerMonitor.on('resume', () => setTimeout(() => sessionNatifVerifier(), 5000)); } catch (e) {}
}).catch(() => {});
app.whenReady().then(() => inactiviteNatifSurveiller()).catch(() => {});
ipcMain.on('session:decompte', (_e, secondes) => {
  const n = parseInt(secondes, 10);
  if (Number.isFinite(n) && n > 0) ouvrirDecompte(n); else fermerDecompte();
});

ipcMain.on('win:attention', () => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  try {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
    mainWindow.flashFrame(true);
    // On arrete le clignotement des que la fenetre est reellement regardee : le
    // laisser courir apres coup ferait clignoter une fenetre deja lue.
    mainWindow.once('focus', () => { try { mainWindow.flashFrame(false); } catch {} });
  } catch {}
});
// ⚠ CINQUIÈME CHEMIN, TROUVÉ EN CHERCHANT. Le bouton de fermeture dessiné dans la
// page passe par ici, pas par `menu:action` : garder les quatre autres et oublier
// celui-là aurait laissé le bouton le plus évidemment cliquable casser
// l'installation. Le garde de `close` en dessous rattraperait le coup, mais sans
// rien expliquer — on préfère le message.
ipcMain.on('win:close', (e) => {
  if (fermetureBloquee()) { refuserFermeture(); return; }
  BrowserWindow.fromWebContents(e.sender)?.close();
});

// ══ PHASE 3 — NOTIFICATIONS NATIVES + PASTILLE SUR L'ICÔNE ════════════════════
/* ⚠ MÊME DÉFAUT QUE L'ICÔNE DU VEILLEUR, TROUVÉ PAR LE MÊME BANC (2026-09-06) :
   `build` n'est pas empaqueté, donc ce chemin n'existe PAS dans l'application
   installée. Ici la conséquence était moins visible — `fs.existsSync` rendait
   faux, `icon` valait `undefined`, et Windows retombait sur l'icône de
   l'application — mais l'intention (une notification à notre image) était
   perdue en silence depuis toujours, et le code qui la porte était mort.
   Le second chemin sert au développement, où l'on lance depuis le dépôt. */
const ICON_PATH = [
  path.join(__dirname, 'icone-veilleur.png'),
  path.join(__dirname, '..', 'build', 'icon.png'),
].find((p) => { try { return fs.existsSync(p); } catch (e) { return false; } }) || '';
/**
 * UNE SEULE FABRIQUE DE NOTIFICATION.
 *
 * ⚠ LE TITRE EST LE SUJET, PAS LE NOM DE L'APPLICATION. Windows écrit déjà le
 * nom de l'application en en-tête ; le répéter en titre donnait trois lignes
 * dont deux disaient la même chose, et la seule qui portait l'information
 * arrivait en dernier. On lit une notification en diagonale : le premier mot
 * doit être ce qui vient d'arriver.
 *
 * ⚠ UN CLIC RAMÈNE LA FENÊTRE. Une notification qu'on ne peut pas suivre oblige
 * à retrouver l'application à la main, et l'on a déjà oublié pourquoi.
 */
/* ⚠ LES NOTIFICATIONS VIVANTES (2026-10-06). Un objet Notification que plus rien ne retient peut
   être ramassé par le nettoyage de mémoire, et Windows perd alors son clic (surtout depuis le Centre
   de notifications, plus tard). On les garde ici jusqu'au clic ou à la fermeture. */
const _notifsVivantes = new Set();
/* ⚠ LES BOUTONS D'UNE NOTIFICATION DE RAPPEL (2026-10-27, sa remarque : la notification « ne nous permet
   pas de confirmer que c'est complété »). Windows seulement : `toastXml` porte « Marquer fait » et
   « Demain », activés par le protocole `sandriza://rappel/…` — Windows le remet à la seconde instance,
   que `ouvrirLienSandriza` traite SANS montrer la fenêtre. Le clic sur le corps passe aussi par le
   protocole (`ouvrir`) : avec un `toastXml`, l'événement `click` n'est plus garanti. */
const _xmlEsc = (v) => String(v == null ? '' : v).replace(/[<>&"']/g,
  (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
const _toastRappel = (titre, corps, options) => {
  if (process.platform !== 'win32' || !options.rappelId || !/^[a-z0-9_-]{1,60}$/i.test(String(options.rappelId))) return undefined;
  const id = String(options.rappelId);
  const aller = /^[a-z0-9_-]{1,40}$/i.test(String(options.aller || '')) ? String(options.aller) : 'rappels';
  const TX = require('./rappels-notif').textes();
  const lien = (geste, val) => _xmlEsc('sandriza://rappel/' + geste + '/' + val);
  return '<toast activationType="protocol" launch="' + lien('ouvrir', aller) + '">'
    + '<visual><binding template="ToastGeneric">'
    + '<text>' + _xmlEsc(titre) + '</text><text>' + _xmlEsc(corps) + '</text>'
    + (fs.existsSync(ICON_PATH) ? '<image placement="appLogoOverride" src="' + _xmlEsc(ICON_PATH) + '"/>' : '')
    + '</binding></visual>'
    + '<actions>'
    + '<action content="' + _xmlEsc(TX.fait) + '" activationType="protocol" arguments="' + lien('fait', id) + '"/>'
    + '<action content="' + _xmlEsc(TX.demain) + '" activationType="protocol" arguments="' + lien('demain', id) + '"/>'
    + '</actions></toast>';
};
const notifier = (titre, corps, options = {}) => {
  try {
    const xml = _toastRappel(titre, corps, options);
    const n = new Notification({
      title: String(titre || 'Administration Sandriza'),
      body: String(corps || ''),
      icon: fs.existsSync(ICON_PATH) ? ICON_PATH : undefined,
      silent: !!options.silent,
      ...(xml ? { toastXml: xml } : {}),
    });
    n.on('click', () => {
      /* ⚠ « DEMAIN » OUVRAIT LES DÉPENSES (2026-11-22, sa remarque : « ça ne devrait rien ouvrir »).
         Avec un `toastXml`, Windows lève AUSSI `click` quand on presse un BOUTON (« Marquer fait »,
         « Demain ») : ce gestionnaire montrait la fenêtre et naviguait vers le module du rappel,
         par-dessus le lien du bouton qui, lui, ne montre rien. Une notification à boutons a SES
         liens pour tout (le corps : `launch` → `ouvrir`) : ici, plus rien. */
      if (xml) return;
      if (!mainWindow || mainWindow.isDestroyed()) return;
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
      if (options.aller) _naviguerModule(options.aller);
    });
    _notifsVivantes.add(n);
    const lacher = () => _notifsVivantes.delete(n);
    n.on('click', lacher); n.on('close', lacher); n.on('failed', lacher);
    n.show();
    return true;
  } catch { return false; }
};
ipcMain.handle('notify', (e, opts = {}) => notifier(opts.title, opts.body, { silent: opts.silent }));

// Pastille (overlay) sur l'icône de la barre des tâches. Windows n'a pas de
// compteur natif → on affiche une IMAGE dessinée par la page (canvas → dataURL),
// ou on efface si dataUrl vide. `desc` = texte lu par les lecteurs d'écran.
ipcMain.handle('badge:set', (e, dataUrl, desc, echelle) => {
  const w = BrowserWindow.fromWebContents(e.sender) || mainWindow;
  if (!w) return false;
  try {
    if (!dataUrl) { w.setOverlayIcon(null, ''); return true; }
    // l'image arrive dessinée à 16 px × l'échelle de l'écran (preload.js) : on la déclare à cette échelle,
    // sinon Windows la réduit une seconde fois
    const k = Math.max(1, Math.min(3, Number(echelle) || 1));
    const b64 = String(dataUrl).replace(/^data:image\/png;base64,/, '');
    const img = nativeImage.createFromBuffer(Buffer.from(b64, 'base64'), { scaleFactor: k });
    w.setOverlayIcon(img.isEmpty() ? nativeImage.createFromDataURL(dataUrl) : img, desc || 'notifications');
    return true;
  } catch { return false; }
});

// ══ PHASE 4 — DÉMARRAGE AUTOMATIQUE ═══════════════════════════════════════════
ipcMain.handle('doc:pdf', async (e, html, opts) => documentEnPdf(html, opts || {}));

/* ══ « DÉMARRER AVEC WINDOWS » : IL N'ÉCRIVAIT RIEN, ET NE LE DISAIT PAS ═══
   Signalé le 2026-08-20 : « a corriger, cela ne marche pas ». Vérifié dans le
   registre du poste : AUCUNE entrée Sandriza sous
   HKCU\...\CurrentVersion\Run, alors que d'autres applications y sont. La
   chaîne de clics était pourtant entière (menu → menu:action → actionApp) :
   c'est `app.setLoginItemSettings` qui ne posait rien.

   ⚠⚠ ET C'EST LE `catch {}` VIDE QUI A COÛTÉ LE PLUS CHER. La bascule était
   écrite `try { app.setLoginItemSettings(...) } catch {}` : qu'elle réussisse ou
   qu'elle échoue, elle rendait la main sans un mot, et le menu se contentait de
   relire un état qui n'avait pas bougé. Rien à chercher, rien à lire : une
   commande morte, silencieuse. C'est le même défaut que le `catch {}` de
   `session_activate`, qui avait fait accuser une « connexion ailleurs »
   inexistante.

   Ce qu'on fait maintenant, dans l'ordre : on demande à Electron, ON RELIT pour
   savoir si ça a pris, et si non on écrit l'entrée NOUS-MÊMES avec `reg.exe`,
   puis on relit encore. Et le résultat — succès OU échec — est dit à l'écran.
   ⚠ LA LECTURE CONSULTE LES DEUX SOURCES : si le repli a écrit l'entrée,
   `getLoginItemSettings` peut très bien continuer à répondre « non ». Ne lire
   qu'Electron ferait une coche qui se relève toute seule au redémarrage. */
/* ⚠ LA MÉCANIQUE CI-DESSUS VIT MAINTENANT DANS `demarrage-auto.js`, et le
   commentaire qui l'explique l'a suivie — c'est là qu'il faut la lire. Elle a
   déménagé le jour où le VEILLEUR a eu besoin de la même chose : recopier
   quinze lignes aurait fabriqué une TABLE JUMELLE de plus, et ce dépôt s'est
   déjà brûlé deux fois là-dessus (les plafonds du pont, le jeton Turso dans 27
   fichiers). Un module, deux appels, DEUX NOMS d'entrée — sans quoi cocher
   « démarrer le veilleur » décocherait l'administration.
   Les deux fonctions gardent leur nom : elles sont appelées ailleurs. */
const demarrageAuto = require('./demarrage-auto');
const autoLaunchEtat = () => demarrageAuto.etat(demarrageAuto.ADMIN.nom, demarrageAuto.ADMIN.args);
const autoLaunchPoser = (vouloir) =>
  demarrageAuto.poser(demarrageAuto.ADMIN.nom, demarrageAuto.ADMIN.args, vouloir);

ipcMain.handle('autolaunch:get', () => autoLaunchEtat());
/* ══ « CE POSTE » (2026-12-27, sa demande : démarrage avec Windows, veille des commandes et dossier des exports « directement
   dans la page du profil du compte, et non dans les réglages ») ══ L'état se relit APRÈS chaque geste : la page montre ce
   qui est, pas ce qu'on a demandé. */
const _veillePoser = (on) => {
  try { reglages.set('veilleurAvecApp', !!on); } catch {}
  if (on && !trayVeille) _veilleAttacher();
  if (!on && trayVeille) _veilleDetacher();
  return !!trayVeille;
};
const _posteEtat = () => ({ ok: true, demarrage: !!autoLaunchEtat(), veille: reglages.get('veilleurAvecApp') !== false,
  icone: !!trayVeille, dossier: String((EXPORT_INFO() || {}).dir || '') });
/* Par `pont:appeler` (coquille:poste, coquille:posteRegler) : un correctif ne remplace pas le préchargement. */
const _posteRegler = (quoi, on) => {
  try {
    let fait = false;
    if (quoi === 'demarrage') { const r = autoLaunchPoser(!!on); fait = !!(r && r.ok); }
    else if (quoi === 'veille') fait = _veillePoser(!!on) === !!on;
    return Object.assign(_posteEtat(), { fait });
  } catch (er) { return { ok: false, motif: 'echec' }; }
};
ipcMain.handle('autolaunch:set', (e, on) => {
  try { app.setLoginItemSettings({ openAtLogin: !!on }); return true; } catch { return false; }
});

/* ══ L'ANCIENNE ENTRÉE DE DÉMARRAGE DU VEILLEUR — LE SEUL RESTE (2026-09-09) ══
 * Ici vivaient les sept opérations de l'écran « Veilleur de commandes »
 * (`veilleur:etat`, `activer`, `avecApp`, `demarrageAuto`, `relancer`,
 * `arreter`) : son point 6 de 2026-08-07, « on pourrait le désactiver au besoin
 * et le réinstaller manuellement via l'application ».
 *
 * ⚠ ELLES SONT PARTIES AVEC L'ÉCRAN, sur sa demande : « considérant que l'icône
 * et l'application font maintenant office de veilleur tout en un tu peut retirer
 * les menu de configuration du veilleur dans les configuration aussi ». Elles
 * réglaient un SECOND PROCESSUS — le lancer, le tuer par son PID, savoir s'il
 * respirait. Ce processus n'existe plus depuis 4.67.0.
 *
 * ⚠⚠ CE QU'ELLES PORTAIENT ET QUI DEVAIT SURVIVRE, C'EST CECI, ET RIEN D'AUTRE.
 * Trois d'entre elles retiraient au passage l'entrée de registre `--veilleur`
 * posée par une version antérieure. Les supprimer sans reprendre ce ménage
 * aurait laissé, sur les postes qui l'ont, un raccourci qui ouvre chaque matin
 * une SECONDE instance de l'administration en caché — que le verrou d'instance
 * éteint en silence. Un défaut invisible, pour toujours, et plus aucun bouton
 * pour en sortir.
 * C'est précisément la faute que ce dépôt vient de payer deux fois : retirer un
 * conteneur sans répondre de ce qu'il portait (les 95 lignes de données mortes
 * du 2026-08-20, « Mon profil » perdue avec la zone du compte de 4.66.0).
 *
 * ⚠ ET LE MÉNAGE EST MEILLEUR ICI QUE DANS UN BOUTON : il tourne à chaque
 * démarrage, sans que personne ait à savoir qu'il existe. Un bouton de
 * réparation ne répare que les postes dont quelqu'un a cliqué le bouton.
 * ⚠ `dem.VEILLEUR` RESTE dans `demarrage-auto.js` pour cette seule raison :
 * c'est le nom de l'entrée à retirer. Le supprimer du code laisserait le
 * veilleur d'hier démarrer avec Windows pour toujours.
 * ⚠ SANS BRUIT ET SANS VERDICT : sur les postes qui n'ont jamais eu cette
 * entrée — la majorité — il n'y a rien à retirer, et `reg delete` répond en
 * erreur. Ce n'est pas un échec, c'est le cas normal. */
const _menageAncienneEntreeVeilleur = () => {
  /* ⚠⚠ WINDOWS SEULEMENT, ET CE GARDE EST OBLIGATOIRE — pas une précaution.
     `setLoginItemSettings({ name, … })` : le champ `name` n'existe QUE sur
     Windows. Sur macOS il est ignoré, et poser `openAtLogin: false` ne retire
     donc pas « l'entrée du veilleur » : ça retire l'élément d'ouverture de
     L'APPLICATION ELLE-MÊME. Appelé à chaque démarrage, ce ménage aurait
     silencieusement décoché « démarrer à l'ouverture de session » sur tous les
     Mac, tous les matins — un réglage qui se relève seul, exactement le défaut
     du 2026-08-20 dont `demarrage-auto.js` porte encore la cicatrice.
     ⚠ Et il n'y a rien à nettoyer là-bas de toute façon : l'entrée `--veilleur`
     était une clé du REGISTRE Windows, posée par des versions qui n'ont jamais
     eu de paquet macOS. */
  if (process.platform !== 'win32') return;
  try { demarrageAuto.poser(demarrageAuto.VEILLEUR.nom, demarrageAuto.VEILLEUR.args, false); } catch {}
};

// ══ PHASE 4 — FICHIERS D'EXPORT (ce que le navigateur ne peut pas) ═══════════
/* ⚠ LE DOSSIER EST MODIFIABLE DEPUIS LE 2026-08-21, et il ne l'était pas : tout
   partait dans Documents › SANDRIZA › Exports, sans recours. Sa demande — un
   comptable qui veut ses fichiers dans SON dossier, ou sur un lecteur réseau.

   ⚠⚠ ET LE REPLI EST LE CŒUR DE CE CODE, pas un détail — mais la règle n'est
   PLUS ÉCRITE ICI : elle est dans `src/dossier-exports.js`, parce que `main.js`
   exige le processus principal d'Electron et ne peut donc pas être chargé par un
   banc. Y laisser la décision revenait à la faire recopier par le banc, avec un
   accord entre les deux que personne ne vérifie (voir l'avis de `banc-maj.js`).
   Le pourquoi du repli est écrit là-bas, sur la règle elle-même. */
const EXPORT_DEFAUT = () => path.join(app.getPath('documents'), 'SANDRIZA', 'Exports');
const _dossierUtilisable = dossierExports.utilisable;
const EXPORT_INFO = () => {
  let choisi = '';
  try { choisi = String(reglages.get('dossierExports') || ''); } catch {}
  return dossierExports.info(EXPORT_DEFAUT(), choisi);
};
const EXPORT_DIR = () => EXPORT_INFO().dir;
const _safeName = (n) => String(n || 'export').replace(/[^A-Za-z0-9._-]+/g, '_').slice(0, 120) || 'export';

/* ══ LE CODE À 6 CHIFFRES AVANT D'EXPORTER UN FICHIER (2026-10-08, palier 2c, sa décision) ══════
   Les DEUX portes par lesquelles un fichier sort de l'application — `export:save` (toutes les
   fenêtres) et les téléchargements du moteur (`will-download`, les liens « télécharger » des
   pages) — demandent d'abord le code à 6 chiffres. Le SERVEUR le vérifie (op `export_autoriser`,
   appelée par la page du site, qui porte la session) ; l'autorisation vaut 5 minutes, ici, en
   mémoire. Un refus n'écrit rien.
   ⚠ UNE SEULE BOÎTE À LA FOIS : deux exportations lancées ensemble attendent la même réponse
   (une promesse partagée) au lieu d'empiler deux fenêtres. */
const CODE_EXPORT_MS = 5 * 60 * 1000;
let exportAutoriseJusqua = 0;
let codeExportWin = null;
let codeExportPromesse = null;
let codeExportResoudre = null;
let codeExportQuoi = '';
const { pageCodeExport } = require('./fenetres/code-export');
const codeExportFinir = (ok) => {
  const r = codeExportResoudre;
  codeExportResoudre = null; codeExportPromesse = null;
  const w = codeExportWin; codeExportWin = null;
  if (w && !w.isDestroyed()) { try { w.destroy(); } catch (e) {} }
  if (r) r(!!ok);
};
/* ⚠ UNE PHOTO NE DEMANDE PAS LE CODE (2026-10-09, sa demande : « quand on exporte une photo, pas
   besoin du MFA »). Le code protège les DONNÉES (clients, commandes, rapports, sauvegardes) ; une
   photo de produit est déjà publique sur la boutique. Reconnue à son extension ou à son type. */
// (2026-11-06) le SVG aussi : les logos vectoriels de « Logos et marque › Téléchargements » sont publics.
const _estPhoto = (nom, mime) => /\.(jpe?g|png|webp|gif|avif|heic|heif|bmp|tiff?|svg)$/i.test(String(nom || ''))
  || /^image\//i.test(String(mime || ''));
const exigerCodeExport = (quoi, parent) => {
  if (_estPhoto(quoi)) return Promise.resolve(true);
  if (Date.now() < exportAutoriseJusqua) return Promise.resolve(true);
  if (codeExportPromesse) { try { codeExportWin && codeExportWin.focus(); } catch (e) {} return codeExportPromesse; }
  const par = (parent && !parent.isDestroyed()) ? parent : mainWindow;
  if (!par || par.isDestroyed()) return Promise.resolve(false);
  codeExportQuoi = String(quoi || '');
  codeExportPromesse = new Promise((resolve) => {
    codeExportResoudre = resolve;
    const L = 520, H = 330;
    let x, y;
    try { const b = par.getBounds(); x = Math.round(b.x + (b.width - L) / 2); y = Math.round(b.y + (b.height - H) / 3); } catch (e) {}
    codeExportWin = new BrowserWindow({
      width: L, height: H, ...(Number.isFinite(x) && Number.isFinite(y) ? { x, y } : {}),
      parent: par, modal: true, resizable: false, minimizable: false, maximizable: false, fullscreenable: false,
      skipTaskbar: true, show: false, autoHideMenuBar: true, backgroundColor: _fondTheme(),
      webPreferences: { preload: path.join(__dirname, 'pont-preload.js'), minimumFontSize: 11, contextIsolation: true, nodeIntegration: false, sandbox: true },
    });
    // La fermeture (croix, parent fermé, plantage) vaut « non » : rien n'est écrit.
    codeExportWin.on('closed', () => { codeExportWin = null; codeExportFinir(false); });
    codeExportWin.once('ready-to-show', () => { try { codeExportWin.show(); codeExportWin.focus(); } catch (e) {} });
    try { appliquerTheme(codeExportWin.webContents); } catch (e) {}
    codeExportWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(pageCodeExport(codeExportQuoi)));
  });
  return codeExportPromesse;
};
ipcMain.on('codeexport:reponse', async (e, code) => {
  const w = codeExportWin;
  if (!w || w.isDestroyed() || e.sender !== w.webContents) return;
  if (code == null) { codeExportFinir(false); return; }
  const wc = siteWC();
  let r = { ok: false, motif: 'reseau' };
  try {
    const brut = wc ? await wc.executeJavaScript('(async function(){try{var r=await TursoDB.exportAutoriser('
      + JSON.stringify(String(code)) + ',' + JSON.stringify(codeExportQuoi) + ');return JSON.stringify(r||{});}'
      + 'catch(x){return JSON.stringify({ok:false,motif:(x&&x.status===401)?"session":"reseau"});}})()', true) : '';
    r = JSON.parse(String(brut || '{}'));
  } catch (er) {}
  if (!codeExportWin || codeExportWin.isDestroyed()) return;
  if (r && r.ok) {
    exportAutoriseJusqua = Date.now() + CODE_EXPORT_MS;
    try { await codeExportWin.webContents.executeJavaScript('window.szCodeAccepte && szCodeAccepte()', true); } catch (er) {}
    setTimeout(() => codeExportFinir(true), 900);
    return;
  }
  const motif = String((r && r.motif) || 'reseau');
  try { await codeExportWin.webContents.executeJavaScript('window.szCodeRefus && szCodeRefus(' + JSON.stringify(motif) + ',' + (parseInt(r && r.restant, 10) || 0) + ')', true); } catch (er) {}
  if (motif === 'essais') setTimeout(() => codeExportFinir(false), 2500);
});

/* Les téléchargements du moteur (un lien « télécharger » dans une page, un fichier CSV fabriqué
   dans le navigateur) : sans autorisation, on ANNULE, on demande le code, puis on relance le même
   téléchargement — qui passe, puisque l'autorisation court. Un lien de type blob: déjà libéré par
   la page ne se relance pas : la boîte le dit (« relancez l'exportation, vous avez 5 minutes »). */
const _gardeTelechargements = (ses) => {
  if (!ses || ses.__szCodeExport) return;
  ses.__szCodeExport = true;
  ses.on('will-download', (ev, item, wc) => {
    if (Date.now() < exportAutoriseJusqua) return;
    let url = '', nom = '', mime = '';
    try { url = item.getURL(); nom = item.getFilename(); mime = item.getMimeType(); } catch (e) {}
    if (_estPhoto(nom, mime)) return;   // une photo passe sans code
    ev.preventDefault();
    let parent = null;
    try { parent = BrowserWindow.fromWebContents(wc) || null; } catch (e) {}
    exigerCodeExport(nom, parent).then((ok) => {
      if (ok && url) { try { if (wc && !wc.isDestroyed()) wc.downloadURL(url); } catch (e) {} }
    });
  });
};
app.whenReady().then(() => { try { _gardeTelechargements(session.defaultSession); } catch (e) {} });
app.on('session-created', (ses) => { try { _gardeTelechargements(ses); } catch (e) {} });

ipcMain.handle('export:save', async (e, name, dataUrlOrText) => {
  let parent = null;
  try { parent = BrowserWindow.fromWebContents(e.sender) || null; } catch (er) {}
  if (!(await exigerCodeExport(_safeName(name), parent))) return { ok: false, annule: true, error: 'code_requis' };
  try {
    const p = path.join(EXPORT_DIR(), _safeName(name));
    const s = String(dataUrlOrText || '');
    const m = s.match(/^data:[^;]*;base64,(.*)$/);
    if (m) fs.writeFileSync(p, Buffer.from(m[1], 'base64'));
    else fs.writeFileSync(p, s, 'utf8');
    return { ok: true, path: p };
  } catch (err) { return { ok: false, error: String(err && err.message || err) }; }
});
ipcMain.handle('export:list', () => {
  try {
    return fs.readdirSync(EXPORT_DIR()).map((f) => {
      const st = fs.statSync(path.join(EXPORT_DIR(), f));
      return { name: f, size: st.size, at: st.mtimeMs };
    }).sort((a, b) => b.at - a.at);
  } catch { return []; }
});
ipcMain.handle('export:delete', (e, name) => {
  try { fs.unlinkSync(path.join(EXPORT_DIR(), _safeName(name))); return true; } catch { return false; }
});
ipcMain.handle('export:openFolder', () => { try { shell.openPath(EXPORT_DIR()); return true; } catch { return false; } });

/* ══ CHOISIR LE DOSSIER DES EXPORTS ═══════════════════════════════════════════
   Trois canaux, et un seul d'entre eux ouvre une boîte de dialogue. `dossier`
   se contente de DIRE où l'on en est : la fenêtre a besoin de l'afficher avant
   qu'on ait cliqué quoi que ce soit, et une lecture ne doit pas coûter un
   sélecteur de fichiers.

   ⚠⚠ ON ÉPROUVE L'ÉCRITURE AU MOMENT DU CHOIX, pas seulement à l'export. Un
   dossier réseau en lecture seule s'affiche et se sélectionne comme les autres :
   sans ce contrôle on l'enregistrerait, `EXPORT_INFO()` le refuserait
   silencieusement au premier export, et la fenêtre annoncerait un repli pour un
   dossier qu'elle venait d'accepter. Autant refuser TOUT DE SUITE, quand la
   personne a encore le sélecteur en tête et peut en désigner un autre.
   ⚠ `createDirectory` (macOS) et `dontAddToRecent` (Windows) : on peut fabriquer
   un dossier depuis le sélecteur, et un chemin comptable ne va pas s'inscrire
   dans les emplacements récents du poste. */
ipcMain.handle('export:dossier', () => EXPORT_INFO());
/* SORTI DU GESTIONNAIRE IPC LE 2026-09-04, et pour une raison de fond : le
   selecteur de dossier n etait atteignable QUE depuis la fenetre Import / Export
   du catalogue - un ecran ou l on ne pense pas a aller pour regler un chemin.
   Sa demande : << je dois etre en mesure de pouvoir changer le chemin pour mon
   dossier d export AUSSI dans les configurations >>. Le menu Configuration porte
   maintenant l entree, et elle appelle CETTE fonction - pas une copie. Une regle
   recopiee est une regle qui divergera (meme raison que dossier-exports.js). */
const choisirDossierExports = async (parent) => {
  const info = EXPORT_INFO();
  try {
    // `parent` vient de l appelant : la fenetre pour l IPC, la principale pour le
    // menu. Une boite de dialogue sans parent flotte hors de l application.
    const opts = {
      title: 'Dossier des exports',
      defaultPath: info.dir,
      buttonLabel: 'Utiliser ce dossier',
      properties: ['openDirectory', 'createDirectory', 'dontAddToRecent'],
    };
    const r = (parent && !parent.isDestroyed())
      ? await dialog.showOpenDialog(parent, opts)
      : await dialog.showOpenDialog(opts);
    if (r.canceled || !r.filePaths || !r.filePaths[0]) return { ok: false, motif: 'annule', info };
    const choisi = r.filePaths[0];
    // Refus AVANT d'enregistrer : voir le commentaire ci-dessus.
    if (!_dossierUtilisable(choisi)) return { ok: false, motif: 'lecture_seule', chemin: choisi, info };
    reglages.set('dossierExports', choisi);
    return { ok: true, info: EXPORT_INFO() };
  } catch (err) {
    return { ok: false, motif: 'echec', detail: String((err && err.message) || err), info };
  }
};
ipcMain.handle('export:dossierChoisir', (e) => choisirDossierExports(_fenetreDeLAppelant(e.sender)));
/* Revenir au dossier standard = OUBLIER le choix, donc `null` et non le chemin
   standard écrit en dur (même raison que dans `reglages.js` : un Documents
   redirigé vers OneDrive ferait pointer un chemin figé dans le vide). */
ipcMain.handle('export:dossierDefaut', () => {
  try { reglages.set('dossierExports', null); } catch { /* cache déjà à jour */ }
  return { ok: true, info: EXPORT_INFO() };
});

// ══ PHASE 5 (NATIF) — DÉTECTION DE CLÉ USB DE PHOTOS ══════════════════════════
const IMG_RE = /\.(jpe?g|png|webp|heic|heif|bmp|tiff?)$/i;
/* (2026-10-25, audit F2) LES SEULS FICHIERS QUE LA PAGE PEUT LIRE : ceux qu un balayage de clé a rendus
   (usb:scan, ou la surveillance). `usb:read` lisait n importe quel fichier du poste et le rendait en base64 :
   une faille de script dans l administration devenait une lecture du disque. */
const _cheminsUsb = new Set();
const _cleChemin = (c) => path.resolve(String(c || '')).toLowerCase();
const _cheminUsbPermis = (c) => { const t = String(c || ''); return t !== '' && IMG_RE.test(t) && _cheminsUsb.has(_cleChemin(t)); };
// Liste les lecteurs AMOVIBLES (DriveType=2) via CIM, en JSON.
const listRemovableDrives = () => new Promise((resolve) => {
  const ps = 'Get-CimInstance Win32_LogicalDisk -Filter "DriveType=2" | ' +
             'Select-Object -ExpandProperty DeviceID';
  execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps],
    { timeout: 8000, windowsHide: true }, (err, stdout) => {
      if (err || !stdout) return resolve([]);
      resolve(stdout.split(/\r?\n/).map(s => s.trim()).filter(s => /^[A-Za-z]:$/.test(s)));
    });
});
// Cherche des images à la racine, dans DCIM et un niveau en dessous (appareils
// photo / téléphones). Plafonné pour rester rapide.
const scanDrivePhotos = (drive) => {
  const out = [];
  const root = drive.endsWith('\\') ? drive : drive + '\\';
  const roots = [root, path.join(root, 'DCIM')];
  const pushImgs = (dir) => {
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const en of entries) {
      if (out.length >= 500) return;
      const full = path.join(dir, en.name);
      if (en.isFile() && IMG_RE.test(en.name)) {
        /* ⚠ LA DATE DE MODIFICATION EST RENDUE, et c est ce qui permet de trier
           une carte d appareil photo par prise recente. Sans elle, l ordre est
           celui du systeme de fichiers — c est-a-dire aucun ordre utile. */
        try {
          const st = fs.statSync(full);
          out.push({ path: full, name: en.name, size: st.size, mtime: st.mtimeMs });
          if (_cheminsUsb.size < 20000) _cheminsUsb.add(_cleChemin(full));
        } catch {}
      }
    }
  };
  for (const r of roots) {
    pushImgs(r);
    // un niveau en dessous de DCIM (ex. DCIM\100CANON)
    try {
      for (const en of fs.readdirSync(r, { withFileTypes: true })) {
        if (en.isDirectory()) pushImgs(path.join(r, en.name));
      }
    } catch {}
  }
  return out;
};
/* ⚠⚠ UNE VIGNETTE, PAS L IMAGE ENTIERE. Montrer 200 photos d une carte pour en
   choisir vingt, c est 200 fichiers de 5 Mo — un gigaoctet a faire passer par le
   pont pour un ecran de choix. On renvoie donc une image REDUITE, et l original
   n est lu qu au moment ou l on importe vraiment.
   ⚠ Le redimensionnement se fait ici avec `nativeImage`, sans canevas : le
   processus principal n a pas de DOM, et il n en a pas besoin pour cela. */
/**
 * L'orientation EXIF d'un JPEG, lue à même le fichier.
 *
 * ⚠⚠ `nativeImage` NE L'APPLIQUE PAS. C'est pourquoi la planche de choix montrait
 * les photos couchées alors que l'import, lui, les redressait : deux chemins,
 * deux comportements, et l'écran où l'on CHOISIT était le seul à mentir. On lit
 * donc l'étiquette ici aussi, et on la rend avec la vignette.
 * ⚠ On ne lit que le début du fichier : l'EXIF vit dans les premiers kilo-octets,
 * et ouvrir 5 Mo pour deux octets, deux cents fois, se sentirait.
 */
const exifOrientation = (chemin) => {
  try {
    const fd = fs.openSync(chemin, 'r');
    const buf = Buffer.alloc(131072);
    const lus = fs.readSync(fd, buf, 0, buf.length, 0);
    fs.closeSync(fd);
    if (lus < 4 || buf.readUInt16BE(0) !== 0xFFD8) return 1;
    let d = 2;
    while (d < lus - 4) {
      const marque = buf.readUInt16BE(d);
      const taille = buf.readUInt16BE(d + 2);
      if (marque === 0xFFE1) {
        if (buf.readUInt32BE(d + 4) !== 0x45786966) return 1;   // « Exif »
        const t = d + 10;
        const petitBout = buf.readUInt16BE(t) === 0x4949;
        const lireU16 = (o) => (petitBout ? buf.readUInt16LE(o) : buf.readUInt16BE(o));
        const lireU32 = (o) => (petitBout ? buf.readUInt32LE(o) : buf.readUInt32BE(o));
        const debut = t + lireU32(t + 4);
        const nb = lireU16(debut);
        for (let k = 0; k < nb; k++) {
          const en = debut + 2 + k * 12;
          if (lireU16(en) === 0x0112) {
            const o = lireU16(en + 8);
            return (o >= 1 && o <= 8) ? o : 1;
          }
        }
        return 1;
      }
      if ((marque & 0xFF00) !== 0xFF00) break;
      d += 2 + taille;
    }
    return 1;
  } catch { return 1; }
};

ipcMain.handle('usb:vignette', (e, filePath, cote) => {
  try {
    const c = Math.max(64, Math.min(512, parseInt(cote, 10) || 220));
    const chemin = String(filePath || '');
    if (!_cheminUsbPermis(chemin)) return null;
    const img = nativeImage.createFromPath(chemin);
    if (img.isEmpty()) return null;
    const t = img.getSize();
    const ech = Math.min(1, c / Math.max(t.width || 1, t.height || 1));
    const petite = (ech < 1)
      ? img.resize({ width: Math.max(1, Math.round((t.width || 1) * ech)), quality: 'good' })
      : img;
    /* ⚠ ON REND L ORIENTATION PLUTOT QUE DE PIVOTER ICI. Faire tourner les pixels
       coûterait un décodage et un réencodage par vignette, deux cents fois, pour
       une image qu'on ne fait que REGARDER. La fenêtre l'applique en CSS : c'est
       gratuit et exact. L'import, lui, pivote pour de vrai. */
    return { image: petite.toDataURL(), orientation: exifOrientation(chemin) };
  } catch { return null; }
});

// Renvoie les données d'une image du poste en data URL (pour l'aperçu / le traitement).
ipcMain.handle('usb:read', (e, filePath) => {
  try {
    if (!_cheminUsbPermis(filePath)) return null;
    const buf = fs.readFileSync(filePath);
    const ext = (path.extname(filePath).slice(1) || 'jpeg').toLowerCase();
    const mime = ext === 'jpg' ? 'image/jpeg' : ('image/' + ext);
    return 'data:' + mime + ';base64,' + buf.toString('base64');
  } catch { return null; }
});
// Scan à la demande (bouton « Détecter une clé USB » dans la section Photos).
ipcMain.handle('usb:scan', async () => {
  const drives = await listRemovableDrives();
  return drives.map(d => ({ drive: d, photos: scanDrivePhotos(d) }));
});

// Surveillance : quand une NOUVELLE clé amovible apparaît avec des photos, on
// prévient la page (elle propose l'import) + une notification native.
let _knownDrives = new Set();
let _usbTimer = null;
const startUsbWatch = () => {
  /* ⚠⚠ LE PREMIER TOUR NE NOTIFIE RIEN (demande du 2026-08-09 : << pas besoin de
     me faire le toast a chaque ouverture >>). `_knownDrives` partait vide, donc
     TOUT ce qui etait deja branche au lancement passait pour une nouveaute : on
     recevait la meme notification a chaque ouverture de l application, pour une
     cle qui n avait pas bouge depuis des semaines.
     << Une cle est APPARUE >> ne veut rien dire tant qu on ne sait pas ce qui
     etait la avant. Le premier tour ne fait donc que RECENSER. */
  let premierTour = true;
  const tick = async () => {
    const drives = await listRemovableDrives();
    const now = new Set(drives);
    if (premierTour) { premierTour = false; _knownDrives = now; return; }
    for (const d of drives) {
      if (!_knownDrives.has(d)) {
        const photos = scanDrivePhotos(d);
        if (photos.length && mainWindow) {
          siteWC().send('usb:photos', { drive: d, photos });
          /* ⚠ LE SUJET EN TITRE, LE DETAIL EN CORPS, et le clic MENE a la
             photothèque. L ancienne version repetait le nom de l application en
             titre et laissait l information en troisieme ligne, avec un tiret
             de decoration au milieu. */
          notifier(
            photos.length + ' photo' + (photos.length > 1 ? 's' : '') + ' sur la clé ' + d,
            'Ouvrez la photothèque pour les importer. Rien n’est importé sans votre accord.',
            { aller: 'photos' });
        }
      }
    }
    _knownDrives = now;
  };
  tick();
  _usbTimer = setInterval(tick, 5000);
};

// ── Masquage de la barre latérale de l'admin (mode application) ───────────────
// L'app a déjà toute la navigation dans ses menus natifs : on peut donc masquer
// complètement la barre latérale du site. Préférence retenue dans localStorage,
// réappliquée à chaque chargement.
const SIDEBAR_CSS = '.admin-sidebar{display:none!important}.admin-main{margin-left:0!important;width:100%!important;max-width:100%!important}';
const applySidebarPref = (wc) => {
  if (!wc) return;
  wc.executeJavaScript(
    "(function(){try{var on=localStorage.getItem('elg_hide_admin_sidebar')==='1';var s=document.getElementById('elg-hide-rail');"
    + "if(on){if(!s){s=document.createElement('style');s.id='elg-hide-rail';s.textContent=" + JSON.stringify(SIDEBAR_CSS) + ";(document.head||document.documentElement).appendChild(s);}}"
    + "else if(s){s.remove();}}catch(e){}})()", true).catch(() => {});
};
const toggleSidebar = (hide) => {
  const wc = siteWC(); if (!wc) return;
  wc.executeJavaScript("localStorage.setItem('elg_hide_admin_sidebar','" + (hide ? '1' : '0') + "')", true).then(() => applySidebarPref(wc)).catch(() => {});
};

// ── Fenêtre principale ────────────────────────────────────────────────────────
const createWindow = () => {
  // #41 : la barre de titre OS des fenetres a cadre standard doit naitre du bon
  // cote du theme des le demarrage (avant meme d en ouvrir une).
  _majThemeOS();
  /* ⚠ LE PLANCHER DE LA FENÊTRE PRINCIPALE (2026-11-22, sa capture : « tu ne dois pas permettre un redimensionnement trop
     petit ») : à 1024 × 700, le tableau de bord écrasait « À préparer » et « Activité des commandes » en une bande vide.
     1280 × 820 tient le tableau de bord entier — mais jamais plus que la zone utile de l'écran : sur un portable de
     1366 × 768, un plancher plus haut que l'écran rendrait la fenêtre impossible à poser. */
  let _minL = 1280, _minH = 820;
  try { const wa = require('electron').screen.getPrimaryDisplay().workAreaSize; _minL = Math.min(_minL, wa.width); _minH = Math.min(_minH, wa.height); } catch (e) {}
  mainWindow = new BrowserWindow({
    // (2026-10-18, sa capture : la barre des tâches montrait encore l ancien « S ») l icône posée SUR la fenêtre —
    // Windows prend sinon celle de son cache d icônes, qui survit aux mises à jour
    icon: ICON_PATH || undefined,
    width: 1400,
    height: 900,
    minWidth: _minL,
    minHeight: _minH,
    // ⚠ CACHÉE JUSQU À LA DÉCISION DE LA VÉRIFICATION (2026-10-17) — voir _montrerDemarrage.
    show: false,
    backgroundColor: _fondTheme(),
    title: 'Administration Sandriza',
    // ⚠ BARRE DE TITRE PERSONNALISÉE (2026-08-12) : cadre gris de Windows retiré,
    // barre foncée assortie au thème ; les boutons OS (réduire/agrandir/fermer)
    // sont teintés par `titleBarOverlay`. La barre de menu native
    // (Fichier/Affichage/Aide) sert de bande de titre déplaçable — pas de bande
    // maison. ⚠ PAS de `height` forcé : Windows déformait les boutons (2.60.0) ;
    // on laisse la hauteur naturelle des boutons de légende. Réversible : retirer
    // ces deux clés pour revenir au cadre natif.
    titleBarStyle: 'hidden',
    titleBarOverlay: _bandeTheme(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,   // durcissement : la page n'a jamais accès direct à Node
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
      /* ⚠⚠ CETTE PAGE PORTE L'HORLOGE DE SESSION, DONC ON NE L'ÉTRANGLE PAS.
         Signalé le 2026-09-19, capture à l'appui : le décompte d'inactivité
         arrive à zéro et RIEN ne se passe.
         La cause : le minuteur de déconnexion (`_idleLogoutTimer`, staff.js)
         est un `setTimeout` de CETTE page — et la fenêtre du décompte s'ouvre
         avec `focus()`. La fenêtre principale passe donc à l'arrière-plan, où
         Chromium étrangle les minuteurs (jusqu'à un par minute après cinq
         minutes masquée).
         ➡ LA FENÊTRE DU DÉCOMPTE ÉTRANGLAIT L'HORLOGE QU'ELLE ANNONÇAIT.
         ⚠ On le pose ICI et nulle part ailleurs : `backgroundThrottling:false`
         a un coût en énergie, et il ne se justifie que pour la page qui tient
         une échéance de SÉCURITÉ. Les fenêtres natives, elles, restent
         étranglées quand on ne les regarde pas — c'est très bien ainsi. */
      backgroundThrottling: false,
      // ⚠ LA VERSION VOYAGE PAR ICI, ET C'EST LA SEULE VOIE FIABLE. Elle était
      // RECOPIÉE À LA MAIN dans `preload.js` — et elle y annonçait encore 1.18.0
      // alors que la coquille était en 1.19.1. Conséquence : le journal du
      // personnel enregistrait la mauvaise version, et la fenêtre des notes
      // marquait « installée ici » sur la mauvaise ligne. Un numéro recopié
      // finit toujours par mentir.
      // Le préchargement tourne en bac à sable : ni `require('../package.json')`,
      // ni `app` n'y sont accessibles. `additionalArguments` traverse le bac à
      // sable et reste lisible dans `process.argv`.
      // ⚠ LE NOM DU POSTE VOYAGE PAR LE MÊME CHEMIN, ET IL COMBLE UNE COLONNE
      // VIDE. Le journal des impressions (Sécurité → Journaux → Impressions) a une
      // colonne « poste » parce que l'agent d'impression est installé sur PLUSIEURS
      // ordinateurs (sa remarque du 2026-07-28) et que « qui » ne suffit pas pour
      // retrouver une étiquette. Or cette colonne se remplissait UNIQUEMENT depuis
      // le `/ping` de l'agent : imprimer par le navigateur, ou par l'application,
      // laissait la case vide. La coquille, elle, connaît le nom depuis toujours.
      // ⚠ On le passe en ARGUMENT plutôt que par un canal : `printagent.js` écrit
      // sa ligne de journal de façon synchrone, au moment de l'impression. Un appel
      // au principal l'obligerait à attendre — et un journal ne doit jamais faire
      // attendre une impression.
      additionalArguments: ['--sz-version=' + versionVue(),
                            '--sz-poste=' + String(os.hostname() || '').slice(0, 40)],
    },
  });

  // ⚠ ON NE CHARGE PAS L'ADMINISTRATION ICI. La fenêtre s'ouvre sur l'écran
  // d'attente ; c'est `verifierAuLancement()` qui décide d'ouvrir APP_URL, une
  // fois la question de la mise à jour tranchée. Charger l'admin ici laisserait
  // une version périmée entrer pendant que la vérification tourne encore.
  /* LA BARRE AVANCE SUR LES JALONS REELS DU LANCEMENT (A5, 2026-09-04) : 8 ici,
     35 pendant l interrogation du serveur de mises a jour, 92 quand on ouvre
     l administration. Trois etapes qui existent VRAIMENT - on ne fabrique pas
     une animation qui pretend un avancement qu on ignore.
     << Un instant... >> ne disait rien et n avait pas de barre : la charte le
     relevait comme le defaut A5. */
  // La bande des boutons suit la porte dès le démarrage (2026-10-15) — sinon elle garde la couleur nuit
  // de création de la fenêtre au-dessus d'un panneau clair.
  _porteSansTheme = false;
  _bandePorte(true);
  mainWindow.loadURL(portePage(TP('Démarrage'), TP('Préparation de l’application…'), 8)).catch(() => {});
  // Le filet : si la vérification traîne, la fenêtre se montre quand même (jamais d écran absent).
  setTimeout(() => _montrerDemarrage(), DEMARRAGE_ATTENTE_MS);

  // Réapplique la préférence de masquage de la barre latérale à chaque chargement,
  // et remet le menu en accord avec l'état de session de la page qui vient de
  // charger (connexion, déconnexion, changement de compte).
  // ⚠ ICI, PAS SEULEMENT DANS buildMenu(). Au démarrage, `buildMenu()` tourne
  // AVANT `createWindow()` (il faut un menu prêt quand la fenêtre s'ouvre) :
  // `mainWindow` y est donc encore `null` et l'appel à masquer la barre native
  // ne portait sur rien. Résultat : la bande grise de Windows restait affichée
  // par-dessus tout, et c'est elle qu'on voyait à l'écran de connexion.
  mainWindow.setMenuBarVisibility(false);
  mainWindow.autoHideMenuBar = true;

  // Le titre de la fenêtre suivait celui de la PAGE (« SANDRIZA - Boutique de
  // vêtements… »), ce qui n'a aucun sens pour un outil d'administration.
  mainWindow.on('page-title-updated', (e) => { e.preventDefault(); });
  mainWindow.setTitle('Administration Sandriza');

  // Le plein écran de la fenêtre principale agrandit son contenu ET celui des
  // vues ancrées qu'elle porte (voir _zoomPartout).
  _suivrePleinEcran(mainWindow);

  /* ⚠⚠ CES TROIS GARDES SUIVENT LE SITE, PAS LA FENETRE. Ils sont poses ici sur
     `mainWindow.webContents` parce que c est LUI qui porte le site aujourd hui.
     Interrupteur allume, le site vit dans `vueSite` : les memes gardes doivent
     l y suivre, sinon un lien externe s ouvrirait DANS l application et la
     defense en profondeur ne garderait plus que la coquille vide.
     ⚠ D ou une fonction, appelee aux DEUX endroits. Les recopier aurait donne
     deux versions qui divergent — et celle qu on oublie de corriger est celle
     qui garde le site. */
  _poserGardesDeSite(mainWindow.webContents);

  // ⚠ QUATRE CHEMINS MÈNENT À LA FERMETURE, et il faut les quatre : le X du
  // cadre natif, Alt+F4, l'entrée « Quitter » du menu, et le bouton de la barre
  // dessinée dans la page (qui passe par `menu:action`). En couvrir trois laisse
  // le quatrième casser l'installation.
  /* ⚠⚠ ET LE SECOND TROU DES VUES ANCRÉES (2026-08-22). Une vue ANCRÉE n'a pas
     de fenêtre à elle : elle vit DANS celle-ci. Fermer l'application emportait
     donc sa saisie sans un mot — le garde du X ne pouvait rien voir, il n'y
     avait pas de X à surveiller.
     ⚠ CE N'EST PAS LE MÊME GARDE QUE POUR UNE FENÊTRE, et il ne pouvait pas
     l'être : il peut y avoir PLUSIEURS vues ancrées sales à la fois. On traite
     la première, puis on RELANCE la fermeture — elle attrape la suivante, et
     ainsi de suite jusqu'à ce qu'il n'en reste aucune. Poser `_szFermeOk` après
     la première, comme le fait le garde d'une fenêtre, aurait laissé partir
     toutes les autres.
     ⚠ ON REND LA VUE VISIBLE AVANT DE DEMANDER. Elle peut être cachée derrière
     une autre : une question invisible donnerait une application qui refuse de
     se fermer sans dire pourquoi — précisément ce que le garde des fenêtres
     s'applique à éviter.
     ⚠ SORTIE DE SECOURS, comme ailleurs : un second geste ferme toujours, en
     tentant une dernière écriture dans TOUTES les vues. Une application
     incondamnable est pire que la perte qu'on évite. */
  mainWindow.on('close', (ev) => {
    /* ⚠⚠ LE X CACHE, IL NE QUITTE PLUS (2026-09-08, sa demande). C'est le
       PREMIER test de ce gestionnaire, avant même la question des brouillons —
       et c'est délibéré : cacher ne perd RIEN. Les saisies en cours restent en
       mémoire, les vues ancrées restent vivantes, et tout revient tel quel au
       clic suivant sur l'icône. Poser la question des brouillons ici serait
       demander de choisir entre garder et jeter pour un geste qui ne jette rien
       — et on prendrait l'habitude de répondre sans lire.
       ⚠ ET LA MISE À JOUR GARDE LA PRIORITÉ : `fermetureBloquee()` est testée
       AVANT, sinon réduire pendant une installation ferait disparaître le seul
       écran qui dit ce qui se passe.
       ⚠ `_szVraiQuit` est posé par les DEUX seules portes qui quittent pour de
       vrai : Fichier → Quitter, et l'entrée de l'icône. Sans lui, l'application
       serait incondamnable — le pire des deux, comme partout ailleurs ici. */
    /* ⚠⚠ ET LE X QUITTE QUAND PERSONNE N'EST CONNECTÉ (2026-09-09, sa demande) :
       « si l'application n'est pas encore connectée que l'icône ne soit pas
       persistante en cas de fermeture … elle se ferme complètement si on appuie
       sur le x sans être connecté ».
       Il a raison, et pour une raison qui n'est pas seulement de confort : réduire
       dans la zone de notification une application posée sur l'ÉCRAN DE CONNEXION
       laisse tourner, sur un poste que personne ne surveille, un processus dont la
       fenêtre attend un mot de passe. On ne peut même pas la fermer : le X ne
       ferme plus. Et il n'y a rien à garder — aucune saisie, aucune vue ancrée,
       aucun brouillon.
       ⚠ LE DRAPEAU VIENT DE LA PAGE, PAR LE MODÈLE DU MENU (`connecte:` dans
       appbar.js) : la session vit dans le site, ce processus ne la connaît pas.
       Aucun canal ajouté — c'est celui qui repart à coup sûr à la connexion comme
       à la déconnexion, puisque tout le menu change à ces deux instants.
       ⚠ ET LE DÉFAUT EST DU BON CÔTÉ : modèle jamais reçu ⇒ `undefined` ⇒ on
       quitte. C'est l'état vrai au démarrage, et c'est l'erreur qu'on préfère —
       quitter une application où personne ne travaille ne perd rien, la laisser
       vivante sans fenêtre est le pire état atteignable (voir les quatre gardes). */
    if (fermetureBloquee()) { ev.preventDefault(); refuserFermeture(); return; }
    /* ⚠⚠ `_lancementAServi()` ET NON `_sessionOuverte()` — CORRIGÉ LE 2026-09-09
       APRÈS SA PRÉCISION : « quand on est déconnecté l'application doit quand
       même surveiller les nouvelles commandes et retours ». Se déconnecter le
       soir ne doit pas éteindre la veille — c'est la nuit qu'elle sert. Ce qui
       doit vraiment quitter, c'est l'application posée sur l'écran de connexion
       et JAMAIS utilisée : celle-là, on ne pouvait plus la fermer. */
    if (!_szVraiQuit && trayVeille && _lancementAServi()) {
      ev.preventDefault();
      try { mainWindow.hide(); } catch {}
      return;
    }
    const sale = garde.premiereAncreeSale(ancrees, (id) => fenSale.has(id));
    const quoi = garde.decisionFermeture({
      bloqueeParMaj:  fermetureBloquee(),
      dejaAutorise:   !!mainWindow._szFermeOk,
      aUneSaisie:     !!sale,
      demandeEnCours: !!mainWindow._szDemandeEnCours,
    });
    if (quoi === 'refuser_maj') { ev.preventDefault(); refuserFermeture(); return; }
    if (quoi === 'laisser') return;
    const [cle, a] = sale;
    ev.preventDefault();
    if (quoi === 'secours') {
      mainWindow._szFermeOk = true;
      for (const [, x] of ancrees) {
        if (!x.view || x.view.webContents.isDestroyed()) continue;
        try {
          x.view.webContents.executeJavaScript(
            'window.szBrouillonMaintenant ? szBrouillonMaintenant() : null', true).catch(() => {});
        } catch (e) {}
      }
      setTimeout(() => { if (mainWindow && !mainWindow.isDestroyed()) mainWindow.destroy(); }, 400);
      return;
    }
    mainWindow._szDemandeEnCours = true;
    const wc = a.view.webContents;
    // Amener la vue sous les yeux — même gestes que `dock:ancrer`.
    try {
      ancrees.forEach((x, k) => { if (k !== cle && !x.fenetre && x.view) { try { x.view.setVisible(false); } catch {} } });
      mainWindow.show(); mainWindow.focus();
      try { mainWindow.contentView.addChildView(a.view); } catch (e) {}
      // Dimensions AVANT visibilité — même raison qu'à `dock:ouvrir`.
      const b = boundsAncrage();
      if (b) a.view.setBounds(b);
      a.view.setVisible(true);
      ancreeVisible = cle; vueVoilee = null;
      cadreWC().send('dock:ancree', cle);
    } catch (e) {}
    const partir = (js) => {
      let fait = false;
      const uneFois = () => {
        if (fait) return; fait = true;
        mainWindow._szDemandeEnCours = false;
        fenSale.delete(wc.id);
        // ⚠ ON RELANCE : la vue suivante peut être sale elle aussi.
        if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close();
      };
      setTimeout(uneFois, 3000);
      try { wc.executeJavaScript(js, true).then(uneFois, uneFois); } catch (e) { uneFois(); }
    };
    let demande = null;
    try { demande = wc.executeJavaScript('window.szBrouillonDemander ? szBrouillonDemander() : -1', true); }
    catch (e) { demande = null; }
    // La page ne sait pas répondre : on CONSERVE et on ferme. Le défaut d'un
    // mécanisme anti-perte ne peut pas être de perdre.
    if (!demande) { partir('window.szBrouillonMaintenant ? szBrouillonMaintenant() : null'); return; }
    demande.then((choix) => {
      const geste = garde.gestePourChoix(choix);
      // « Revenir au formulaire » : on reste, et le drapeau n'est PAS retiré.
      if (geste === 'revenir') { mainWindow._szDemandeEnCours = false; return; }
      partir(geste === 'jeter'
        ? 'window.szBrouillonJeter ? szBrouillonJeter() : null'
        : 'window.szBrouillonMaintenant ? szBrouillonMaintenant() : null');
    }, () => {
      partir('window.szBrouillonMaintenant ? szBrouillonMaintenant() : null');
    });
  });
  /* ⚠⚠ LA VUE DE CONNEXION SUIT LE CADRE — SANS CECI, ELLE NE LE SUIT PAS.
     Elle est posée en pixels absolus (`setBounds`), pas en pourcentage : agrandir
     ou maximiser la fenêtre laisserait un écran de connexion figé dans un coin,
     avec le vieil écran web visible autour. Ce serait EXACTEMENT le défaut de
     deux écrans empilés qu'il vient de photographier, en pire — car cette fois
     l'un des deux serait sans cadre.
     ⚠ `resize` ET `maximize`/`unmaximize` : sur Windows, maximiser n'émet pas
     toujours `resize` avant que la taille de contenu soit à jour. Les trois
     appellent la même fonction, qui est idempotente. */
  /* ⚠⚠⚠ ET LES VUES ANCRÉES SUIVENT AUSSI — ELLES NE LE FAISAIENT PAS (#127,
     2026-09-14). Sa capture : agrandir, et la vue couvre TOUT, menu compris ;
     on ne peut plus ni réduire ni ouvrir un menu. Enfermé.
     Ces cinq lignes reposaient la vue de CONNEXION et elle seule. Les vues
     ancrées, elles, n'attendaient que le rectangle envoyé par la page — et sur
     Windows, maximiser n'émet pas toujours `resize` dans la page avant que la
     taille de contenu soit à jour. La page mesurait donc au mauvais instant, ou
     ne mesurait pas du tout, et PERSONNE ne revenait sur le sujet.
     ⚠ ON REDEMANDE LA MESURE À LA PAGE, on ne la calcule pas ici. La coquille ne
     sait pas où finit la barre de menus — c'est la page qui la dessine. Lui
     inventer un rectangle serait une deuxième vérité, exactement ce que la note
     de `dock:zone` interdit. */
  const suivreLeCadre = () => {
    poserVueConnexion();
    reposerAncrees();
    /* ⚠ ON PARLE AU SITE PAR `siteWC()`, PAS PAR `mainWindow.webContents` —
       `banc-couture-cadre` l'a refusé, et il a raison : le jour où le cadre
       porte la page, `mainWindow.webContents` n'est plus celui qui dessine
       l'administration, et ce rappel s'adresserait à la mauvaise page. */
    try {
      const wc = siteWC();
      if (wc && !wc.isDestroyed()) {
        wc.executeJavaScript(
          'window.Admin && Admin._dockZonePousser && Admin._dockZonePousser();', true
        ).catch(() => {});
      }
    } catch (e) {}
  };
  mainWindow.on('resize', suivreLeCadre);
  mainWindow.on('maximize', suivreLeCadre);
  mainWindow.on('unmaximize', suivreLeCadre);
  mainWindow.on('enter-full-screen', suivreLeCadre);
  mainWindow.on('leave-full-screen', () => { if (ancreePleine) { ancreePleine = false; ancreePleineOS = false; } suivreLeCadre(); });
  // La coche « Plein écran » du panneau de menu suit (_cocherEtatsFenetre).
  mainWindow.on('enter-full-screen', () => { panneauSale = true; });
  mainWindow.on('leave-full-screen', () => { panneauSale = true; });
  /* (2026-11-20) Plein écran, réduire/restaurer (PAS maximize/unmaximize : repeindre la bande émet un faux « maximize », la boucle serait possible) : Windows peut repeindre la bande _ □ ✕ à son défaut NOIR sans
     qu'Electron le sache — et _overlay, qui ne renvoie pas une couleur « déjà posée », ne la repeignait plus. On oublie la
     dernière couleur et on la repose ; sur la connexion, c'est la sienne, relue dans la page. */
  const _bandeReposer = () => {
    setTimeout(() => {
      try {
        if (!mainWindow || mainWindow.isDestroyed()) return;
        const k = mainWindow._szOvl; mainWindow._szOvl = null;
        if (vueConnexion) { _bandeConnexion(); return; }
        if (k) _overlay(mainWindow, JSON.parse(k));
      } catch (e) {}
    }, 120);
  };
  ['enter-full-screen', 'leave-full-screen', 'restore', 'show'].forEach((ev) => mainWindow.on(ev, _bandeReposer));
  /* ⚠⚠ (2026-10-20) LE RETOUR DE LA FENÊTRE : sa PAGE BLANCHE (seuls les boutons réduire / agrandir / fermer) après
     une mise à jour installée. Les vues étaient reposées au redimensionnement, à l'agrandissement et au plein
     écran — JAMAIS quand la fenêtre revient de la barre des tâches ou réapparaît. Posées pendant qu'elle était
     réduite, elles restaient à 0 × 0. */
  const _auRetour = () => { suivreLeCadre(); try { _ajusterVuesCadre(); } catch (e) {} };
  mainWindow.on('restore', _auRetour);
  mainWindow.on('show', _auRetour);
  mainWindow.on('focus', _auRetour);
  /* Le FILET : toutes les 2 s, une vue visible à 0 × 0 dans une fenêtre visible est reposée, et c'est dit au journal. */
  setInterval(() => {
    try {
      if (!mainWindow || mainWindow.isDestroyed() || !mainWindow.isVisible() || mainWindow.isMinimized()) return;
      const [w, h] = mainWindow.getContentSize();
      if (!(w > 0 && h > 0)) return;
      const nulle = (v) => { try { if (!v) return false; const b = v.getBounds(); return !(b.width > 1 && b.height > 1); } catch (e) { return false; } };
      if (nulle(vueConnexion) || nulle(vueSite) || nulle(vueCadre)) {
        cnxDire('filet : vue a 0 x 0 dans une fenetre visible — reposee a ' + w + ' x ' + h);
        _auRetour();
      }
    } catch (e) {}
  }, 2000);
  /* ⚠ LE BOUTON RESTAURER DE WINDOWS NE RÉPOND PAS sur une fenêtre agrandie avec
     `titleBarOverlay` (défaut d'Electron, prouvé) : la fenêtre n'est donc jamais
     « agrandie », elle prend la pleine zone. Voir `_pleineZoneArmer`. */
  _pleineZoneArmer(mainWindow);
  _verrouArmer();
  _premierPlanEspion(mainWindow);
  /* ⚠ ET ON LA RETIRE AVEC LA FENÊTRE : une vue dont le parent meurt garde son
     processus de rendu et ses minuteries. */
  mainWindow.on('closed', () => { connexionRetirer(); mainWindow = null; });
};

// ── VRAIS BOUTONS D'APPLICATION (barre de menus native) ───────────────────────
// Chaque item déclenche une action de l'admin web via l'objet `Admin` (top-level,
// atteignable depuis un script injecté). Le même code que les boutons de la page,
// donc les gardes de permission s'appliquent telles quelles. Si personne n'est
// connecté (`Admin` indéfini sur l'écran de connexion), on le dit par une bulle du
// site plutôt que d'agir dans le vide.
const runAdmin = (expr) => {
  if (!mainWindow) return;
  const js =
    '(function(){try{' +
      "if(typeof Admin==='undefined'){if(typeof Toast!=='undefined')Toast.show('Connectez-vous pour continuer.','warning');return;}" +
      expr + ';' +
    "}catch(e){if(typeof Toast!=='undefined')Toast.show('Action indisponible : '+(e&&e.message||''),'error');}})()";
  const wc = siteWC();
  if (wc) wc.executeJavaScript(js, true).catch(() => {});
};
/* ⚠ DEUX AIDES RETIREES LE 2026-09-12, ET C EST DU MENAGE REEL. Elles faisaient
   dessiner une SECTION WEB depuis la coquille, et plus AUCUN appelant ne les
   demandait — verifie par recherche sur tout le fichier. Moins la coquille
   nomme Admin.renderSection, moins le panneau web est une piece porteuse.
   ⚠ Les branches it.section / it.tab du gestionnaire de menu RESTENT : elles
   sont le repli d une application plus ancienne que le minApp d une entree, et
   rien ne prouve qu aucun poste ne les atteint. Les retirer demande de MESURER
   d abord, pas de supposer. */

// ── MISES À JOUR (paquets publiés sur GitHub) ────────────────────────────────
// Les installateurs sont publiés en « Release » sur le dépôt PUBLIC
// drankforce-lab/sandriza-desktop-releases (voir `publish:` dans
// electron-builder.yml). Ce dépôt ne contient QUE des binaires : aucun code
// source, donc aucun jeton à embarquer dans l'application — c'est précisément
// pourquoi il est séparé du dépôt Sandriza, qui reste privé.
//
// Deux chemins :
//   - AUTOMATIQUE : une vérification silencieuse au démarrage (téléchargement en
//     tâche de fond, proposition de redémarrer une fois le paquet prêt).
//   - MANUEL : menu « Application → Vérifier les mises à jour… », qui parle même
//     quand il n'y a rien de neuf (sinon on ne sait pas si ça a fonctionné).
let _updBusy = false;
// Positionné par les événements d'electron-updater PENDANT la vérification, et
// lu juste après. On ne compare pas les numéros de version à la main : c'est
// electron-updater qui connaît les règles (semver, canaux, rétrogradations), et
// un `!==` naïf traiterait une VERSION PLUS ANCIENNE comme une mise à jour.
let _majDispo = false;
// Vrai tant que l'écran d'attente au lancement est affiché : les événements de
// progression n'écrivent dedans que dans ce cas.
let _porteActive = false;

// ══ PROTECTION DU PROCESSUS PENDANT UNE MISE À JOUR ═══════════════════════════
// ⚠ UNE MISE À JOUR INTERROMPUE PEUT LAISSER UNE INSTALLATION CASSÉE. Le paquet
// fait ~75 Mo : sur une ligne lente, le téléchargement dure des minutes, et rien
// n'empêchait de fermer la fenêtre au milieu. Pire, l'installateur NSIS est déjà
// lancé au moment de l'installation — le tuer là laisse des fichiers à moitié
// remplacés, et l'application ne redémarre plus.
//
// ⚠ CE N'EST PAS `_updBusy`. Celui-là est vrai dès la simple VÉRIFICATION, qui
// dure une seconde et qu'on peut interrompre sans conséquence : bloquer là-dessus
// empêcherait de fermer l'application pendant un contrôle anodin, ce qui
// ressemblerait à un blocage.
let _majCritique = false;
// ⚠ UN SEUL ENDROIT DÉCIDE. Les quatre chemins de fermeture posaient la même
// condition à la main : en oublier un morceau dans l'un d'eux (le plafond de
// sécurité, par exemple) aurait donné trois gardes qui cèdent et un qui bloque.
const fermetureBloquee = () => _majCritique && !_quitAutorise && !majFigee();

// ⚠⚠ INTERCEPTER LE CLIC NE SUFFIT PAS : IL FAUT DÉSACTIVER LE BOUTON.
// C'est ce qui manquait à la 1.19.2, et l'utilisateur l'a vu tout de suite : le X
// de la barre de titre restait NORMAL, donc il paraissait fonctionner. On cliquait,
// il ne se passait rien de visible, et l'on concluait que la protection était
// inopérante — puis on insistait, ou l'on tuait le processus.
// `setClosable(false)` fait GRISER le X par Windows lui-même : le bouton dit alors
// tout seul qu'il n'est pas disponible, avant même qu'on le presse. L'interception
// reste, comme filet — Alt+F4 et `app.quit()` ne passent pas par le bouton.
// ⚠ ON NE TOUCHE PAS À « RÉDUIRE ». Réduire pendant une mise à jour est inoffensif,
// et souvent ce qu'on veut faire pour continuer à travailler ailleurs.
let _closableActuel = true;
const majBoutonsFermeture = () => {
  const bloque = fermetureBloquee();
  const veut = !bloque;
  if (veut === _closableActuel) return;      // rien à changer
  _closableActuel = veut;
  for (const w of BrowserWindow.getAllWindows()) {
    // ⚠ TOUTES LES FENÊTRES, pas seulement la principale. Fermer la dernière
    // fenêtre déclenche `window-all-closed` → `app.quit()`, donc fermer une fenêtre
    // native pendant une mise à jour pouvait faire quitter l'application par la
    // porte de derrière.
    try { if (!w.isDestroyed()) w.setClosable(veut); } catch {}
  }
};
// Seule la mise à jour elle-même a le droit de quitter. Sans ce laissez-passer, le
// garde ci-dessous empêcherait le redémarrage qui INSTALLE la mise à jour — donc
// la protection tuerait précisément ce qu'elle protège.
let _quitAutorise = false;

/* ⚠⚠ DES VERBES, PAS DES CONSTANTES. Une constante de module est evaluee UNE
   FOIS au premier require : un T() ecrit dedans figerait la langue du
   demarrage, et le reglage marcherait « sauf pour ces deux messages-la ».
   C est le piege deja paye sur les blocs du socle, le 2026-09-12. */
const MSG_MAJ_T = () => TP('Mise à jour en cours');
const MSG_MAJ_D = () => TP('Installation en cours. Ne fermez pas l’application.')
  + '\n\n' + TP('Redémarrage automatique à la fin.');

// ⚠ ON NE SE CONTENTE PAS D'IGNORER LE GESTE. Un bouton qui ne fait rien est un
// défaut qu'on ne peut pas diagnostiquer : on clique plus fort, puis on tue le
// processus par le gestionnaire des tâches — exactement ce qu'on voulait éviter.
// Horodatage du dernier octet reçu. Il sert de PLAFOND DE SÉCURITÉ, voir ci-dessous.
let _majDernierOctet = 0;
const MAJ_SANS_PROGRES_MS = 3 * 60 * 1000;

// ⚠ PLAFOND DE SÉCURITÉ, À NE PAS RETIRER. Le pire défaut possible de cette
// protection serait de rester coincée : un téléchargement figé (serveur qui ne
// répond plus sans jamais émettre d'erreur, veille de la machine, réseau qui
// disparaît) laisserait une application qu'on ne peut plus fermer autrement qu'en
// tuant le processus — ce qui est exactement ce qu'on cherchait à éviter, en pire.
// On vérifie donc AU MOMENT DU GESTE : plus de trois minutes sans un seul octet,
// et la fermeture est rendue. Pas de minuteur à entretenir, et le contrôle a lieu
// précisément quand il compte.
const majFigee = () => _majDernierOctet > 0 && (Date.now() - _majDernierOctet) > MAJ_SANS_PROGRES_MS;

let _avisMajLe = 0;
const refuserFermeture = () => {
  // Un seul avis à la fois : trois clics d'affilée ne doivent pas empiler trois
  // boîtes qu'il faudra fermer une par une.
  const t = Date.now();
  if (t - _avisMajLe < 2500) return;
  _avisMajLe = t;
  if (_porteActive) { montrerPorte(MSG_MAJ_T(), MSG_MAJ_D().replace(/\n\n/g, '<br><br>'), undefined, true); return; }
  try {
    dialog.showMessageBox(mainWindow && !mainWindow.isDestroyed() ? mainWindow : null, {
      type: 'warning', title: MSG_MAJ_T(), message: MSG_MAJ_T(), detail: MSG_MAJ_D(), buttons: [TP('Compris')],
    });
  } catch {}
};

// ══ ÉCRAN DE LANCEMENT — MÊME HABILLAGE QUE LA CONNEXION ══════════════════════
// L'application n'ouvre PAS l'administration avant d'avoir regardé s'il existe
// une version plus récente. Tant que la question n'est pas tranchée, la fenêtre
// montre cet écran — donc personne ne se connecte depuis une version périmée.
//
// ── POURQUOI IL RESSEMBLE À L'ÉCRAN DE CONNEXION (demandé le 2026-08-06) ──────
// C'est le MÊME écran divisé : panneau de marque animé à gauche, panneau crème à
// droite. L'assistant de mise à jour prend exactement la place qu'occupent
// l'identifiant et le mot de passe. Au lancement, on voit donc une seule
// interface qui se remplit, au lieu de deux écrans sans rapport qui se
// succèdent.
//
// ⚠ CE N'EST PAS `Staff._loginShell` RÉUTILISÉ, ET ÇA NE PEUT PAS L'ÊTRE.
// Cet écran est une page LOCALE (data:), affichée AVANT que le site ne charge :
// elle n'a accès ni au code du site, ni à son `localStorage` (autre origine).
// Le style est donc reproduit ici, à partir du même thème. Corollaire à ne pas
// oublier : **si l'habillage de la connexion change dans `staff.js`, il faut le
// reporter ici** — rien ne les tient ensemble automatiquement.
//
// Pour que la marque soit la vraie (logo, couleurs, nom), on la CAPTURE depuis
// la page d'administration à chaque chargement réussi et on la garde dans les
// réglages du poste. Au tout premier lancement, avant toute connexion, on
// retombe sur les mêmes valeurs par défaut que le site.
/* Le defaut francais, ecrit UNE fois : il sert a la fois de repli et de
   signature pour reconnaitre « ce n est pas un choix, c est le defaut ». */
const PORTE_SOUS_DEFAUT = 'Panneau d’administration';
const _sousTitrePorte = (pose) => {
  const v = String(pose == null ? '' : pose).trim();
  /* ⚠ L apostrophe droite ET la courbe : le theme a pu etre ecrit par un ecran
     qui n emploie pas la meme. Les confondre laisserait passer le defaut. */
  const nu = v.replace(/['’]/g, '’');
  /* ⚠⚠ L APPEL RESTE LITTERAL, ET CE N EST PAS UNE COQUETTERIE. `TP(CONSTANTE)`
     marchait, et `banc-langue-processus-principal` l a refuse : une entree que
     personne ne demande EN TOUTES LETTRES est indistinguable d une ligne morte,
     et le jour ou quelqu un fait le menage elle part avec les vraies. C est la
     meme regle qui avait converti la table des motifs du veilleur en switch. */
  if (!v || nu === PORTE_SOUS_DEFAUT) return TP('Panneau d’administration');
  return v;
};

const porteMarque = () => {
  const m = reglages.get('marque') || {};
  const th = m.theme || {};
  return {
    bgFrom:  th.bgFrom || '#191238',
    bgMid:   th.bgMid  || '#2b2262',
    logoG:   'linear-gradient(135deg,' + (th.logoGradFrom || '#4f46e5') + ',' + (th.logoGradTo || '#7c3aed') + ')',
    titre:   th.titleColor || '#f5e6d0',
    sous:    th.subtitleColor || 'rgba(236,229,217,0.92)',
    nom:     m.nom || 'SANDRIZA',
    /* ⚠⚠⚠ LE SOUS-TITRE PAR DEFAUT, DEGUISE EN REGLAGE. Sa capture du
       2026-09-13 : tout l ecran de mise a jour en anglais, et
       « PANNEAU D ADMINISTRATION » en francais au milieu. La traduction
       existait, l appel aussi — mais `th.subtitleText` passe AVANT, et il
       contient la valeur par defaut, recopiee dans le theme a un moment ou
       personne ne l a choisie. Un reglage qui n a jamais ete decide n est pas
       un reglage : c est le defaut, et le defaut suit la langue.
       ⚠ CE QU IL A VRAIMENT TAPE EST RESPECTE : on ne traduit que si le texte
       enregistre est MOT POUR MOT le defaut francais. Un sous-titre choisi,
       meme francais, reste tel quel — c est sa marque, pas notre libelle. */
    sousTitre: _sousTitrePorte(th.subtitleText),
    lettre:  m.lettre || 'S',
    logo:    m.logo || '',
  };
};

/* ⚠⚠ LES ECRANS DE CHARGEMENT SONT TRADUITS EUX AUSSI (sa demande du
   2026-09-12 : « les ecrans de chargement aussi devront etre traduits »).
   Ce sont les SEULS que la coquille dessine avant que le site n existe —
   ceux qu on lit justement parce qu on ne peut rien faire d autre. */
const TP = require('./langue').tr('porte');

/* ── L ECRAN D ATTENTE SUIT LE JEU DE COULEURS DU POSTE (2026-10-15) ─────────
   Sa remarque : « le theme de la page de chargement n est pas applique ». Le
   panneau de droite etait CREME et DORE en dur, et les halos du cote marque
   VIOLETS — l ancien defaut, alors que Lin est impose partout depuis le
   2026-10-12. Le jeu (`themeCouleur`) et le mode (`sombre`) vivent dans
   reglages.json : ils sont donc connus AVANT que le site n existe, ce qui est
   exactement le moment ou cet ecran s affiche.
   ⚠ Couleurs LITTERALES, recopiees de CSS_THEMES (socle.js) : la page est en
   data:, sans la feuille du socle. Contrastes mesures (texte / panneau) :
     lin nuit   #ece6dc 13.1 · #a9a194 6.4 · sauge #a9bb97 7.9
     lin jour   #2e2b27 12.7 · #6f695f 4.9 · sauge #55663f 5.6
     carbone n. #f4f4f5 16.7 · #a1a1aa 7.2 · #fb7185 6.8
     carbone j. #18181b 17.1 · #52525b 7.5 · #be123c 6.1
   ⚠ `defaut` (Dore) garde EXACTEMENT l ancien ecran ; Ocean, Violet, Ardoise,
   Graphite et Emeraude n ont pas de version jour dans le socle : on garde
   leur nuit dans les deux modes plutot que d inventer une teinte. */
const _portePalette = () => {
  let t = 'lin';
  try { t = _themeCouleur(); } catch {}
  let sombre = true;
  try { const v = reglages.get('sombre'); if (typeof v === 'boolean') sombre = v; } catch {}
  const nuit = (fond, h1, sub, acc, accTxt, rgb, orbe) => ({ scheme: 'dark', panel: fond, h1, sub, kicker: accTxt,
    acc, acc2: accTxt, accTxt, rgb, mo: sub, mute: sub, orbe });
  const P = {
    lin:      sombre
      ? { scheme: 'dark', panel: '#22201c', h1: '#ece6dc', sub: '#a9a194', kicker: '#a9bb97', acc: '#a9bb97',
          acc2: '#bccbab', accTxt: '#a9bb97', rgb: '169,187,151', mo: '#ddd6ca', mute: '#a9a194', orbe: ['#7c8d6c', '#5f7150'] }
      : { scheme: 'light', panel: '#f5f3ef', h1: '#2e2b27', sub: '#6f695f', kicker: '#55663f', acc: '#5f7150',
          acc2: '#9fb08d', accTxt: '#55663f', rgb: '95,113,80', mo: '#4f4a43', mute: '#6f695f', orbe: ['#9fb08d', '#7c8d6c'] },
    carbone:  sombre
      ? { scheme: 'dark', panel: '#141417', h1: '#f4f4f5', sub: '#a1a1aa', kicker: '#fb7185', acc: '#f43f5e',
          acc2: '#fb7185', accTxt: '#fb7185', rgb: '244,63,94', mo: '#d4d4d8', mute: '#a1a1aa', orbe: ['#f43f5e', '#3f3f46'] }
      : { scheme: 'light', panel: '#fbfbfc', h1: '#18181b', sub: '#52525b', kicker: '#be123c', acc: '#d6193f',
          acc2: '#f43f5e', accTxt: '#be123c', rgb: '214,25,63', mo: '#3f3f46', mute: '#52525b', orbe: ['#f43f5e', '#71717a'] },
    ocean:    nuit('#122536', '#e8edf5', '#8fa1b8', '#38bdf8', '#38bdf8', '56,189,248', ['#0ea5e9', '#0369a1']),
    violet:   nuit('#1f1838', '#e8edf5', '#a59cc0', '#a78bfa', '#a78bfa', '167,139,250', ['#8b5cf6', '#4338ca']),
    ardoise:  nuit('#1b263f', '#e8edf5', '#94a3b8', '#7dd3fc', '#7dd3fc', '125,211,252', ['#38bdf8', '#334155']),
    graphite: nuit('#1e1e1e', '#ececec', '#a3a3a3', '#fbbf24', '#fbbf24', '251,191,36', ['#f59e0b', '#404040']),
    emeraude: nuit('#102a1c', '#e8f5ee', '#8fb8a3', '#34d399', '#34d399', '52,211,153', ['#10b981', '#065f46']),
    /* (2026-11-18) Le look « Épuré » du relooking : bleu nuit neutre la nuit, gris très clair le jour, brun Sandriza. */
    epure:    sombre
      ? { scheme: 'dark', panel: '#181e29', h1: '#e8ecf2', sub: '#9aa4b5', kicker: '#e3c29e', acc: '#c9a27a',
          acc2: '#d8b892', accTxt: '#e3c29e', rgb: '201,162,122', mo: '#d5dbe5', mute: '#9aa4b5', orbe: ['#c9a27a', '#283142'] }
      : { scheme: 'light', panel: '#ffffff', h1: '#1f2533', sub: '#5b6273', kicker: '#6b431e', acc: '#8a5a2b',
          acc2: '#b07a43', accTxt: '#6b431e', rgb: '138,90,43', mo: '#3d4456', mute: '#5b6273', orbe: ['#d9c3a8', '#c9ced8'] },
  };
  return P[t] || null;     // null = Dore : l ecran d origine, inchange
};

/* ⚠ (2026-10-15, sa capture : « ici retire le thème durant les update, c'est trop sombre ») Les écrans
   d'une VRAIE mise à jour (nouvelle version, téléchargement, installation, refus de fermer) reprennent
   l'écran d'origine. Le démarrage, l'ouverture et la simple vérification GARDENT le jeu de couleurs —
   c'était sa demande du matin (« le thème de la page de chargement n'est pas appliqué »), et une
   vérification sans mise à jour passerait sinon d'une palette à l'autre à chaque lancement. */
let _porteSansTheme = false;
let _porteCleAffichee = null; // écran de mise à jour avec barre actuellement affiché (titre|sansThème), voir montrerPorte
/* L'ÉCRAN DE DÉMARRAGE EN « ÉPURÉ » (2026-11-18, « tout en look épuré ») : le panneau de marque perd son dégradé et
   ses halos — blanc à filet le jour, bleu nuit la nuit —, la marque et les titres prennent la police de la maquette,
   la barre d'avancement le brun. Les autres jeux gardent l'écran d'avant. */
const _porteEpure = (p) => {
  let t = '';
  try { t = _themeCouleur(); } catch (e) { t = ''; }
  if (!p || t !== 'epure') return '';
  let police = ''; try { police = require('./police-epure'); } catch (e) { police = ''; }
  const j = p.scheme === 'light';
  // (2026-11-19) Le THÈME du poste (src/teintes.js) : sa page, son accent, sa carte de nuit — la porte n'est plus toujours brune.
  let te = null; try { const T = require('./teintes'); te = T.teinte(reglages.get('teinte')); } catch (e) { te = null; }
  const aT = te && te.prim ? (j ? te.prim : te.primN) : null;
  let carteN = null; try { carteN = require('./teintes').carteNuit(te, 0); } catch (e) { carteN = null; }
  const fond = j ? '#ffffff' : (carteN || '#181e29'), filet = j ? '#e4e7ee' : '#2a3240';
  const page = te && te.prim ? (j ? te.page : te.pageN) : (j ? '#f4f5f9' : '#11151d');
  const tx = j ? '#1f2533' : '#e8ecf2', tx2 = j ? '#5b6273' : '#9aa4b5', brun = aT || (j ? '#8a5a2b' : '#c9a27a'), neutre = j ? '#eef0f4' : '#252d3b';
  const F = '"SzEpure","Segoe UI",system-ui,sans-serif';
  const hx = String(brun).replace('#', '');
  const rgbA = /^[0-9a-f]{6}$/i.test(hx) ? [0, 2, 4].map((i) => parseInt(hx.slice(i, i + 2), 16)).join(',') : (j ? '138,90,43' : '201,162,122');
  return police
    + 'body{background:' + page + '!important;font-family:' + F + '}'
    + '.orb,.brand::before,.brand::after,.plate::before{display:none!important}'
    + '.brand{background:' + fond + '!important;border-right:1px solid ' + filet + ';color:' + tx + '!important}'
    + '.badge{background:' + brun + '!important;border-radius:14px!important;box-shadow:none!important;font-family:' + F + '!important;color:' + (j ? '#fff' : '#1a1208') + '!important}'
    + '.plate{animation:none}'
    + '.brand{--cx-a-rgb:' + rgbA + '}'
    + '.bname,.h1,.dl-pct{font-family:' + F + '!important;letter-spacing:-.02em!important;color:' + tx + '!important}'
    + '.eyebrow,.sub,.kicker,.ver,.dl-mo,.dl-vit,.dl-fin{color:' + tx2 + '!important}'
    + '.eyebrow .line{background:' + brun + '!important}'
    + '.feat{color:' + (j ? '#3d4456' : '#c9d1dd') + '!important}'
    + '.feat .ic{background:' + neutre + '!important;border:0!important;color:' + (j ? '#3d4456' : '#c9d1dd') + '!important}'
    + '.panel{background:' + page + '!important}'
    + '.pg,.pulse{background:' + neutre + '!important}'
    + '.pg-in{background:' + brun + '!important}'
    + '.pulse::after{background:' + brun + '!important}'
    + '.ver{border-top-color:' + filet + '!important}'
    /* (2026-11-19, sa capture de « Nouvelle version disponible » : « fidèle au thème ») La porte reprend ce que la connexion
       fait du logo (connexion.js) : le halo adapté — lueur de l'accent du thème le jour, lumière claire teintée la nuit —
       et, la nuit, le logo inversé pour rester lisible sur la carte bleu nuit. Sans quoi passer de la connexion à la mise
       à jour fait disparaître le halo, et de nuit le logo noir lui-même. */
    + '.plate::before{display:block!important;filter:blur(18px)!important;background:radial-gradient(60% 70% at 50% 50%,'
    +   (j ? 'rgba(' + rgbA + ',.34) 0%,rgba(' + rgbA + ',.17) 45%' : 'rgba(255,255,255,.18) 0%,rgba(' + rgbA + ',.20) 40%')
    +   ',transparent 78%)!important}'
    + (j ? '' : '.plate-img{filter:invert(1) hue-rotate(180deg)}');
};
const portePage = (titre, message, progression) => {
  const b = porteMarque();
  const p = _porteSansTheme ? null : _portePalette();
  const bg = 'linear-gradient(135deg,' + b.bgFrom + ' 0%,' + b.bgMid + ' 50%,' + b.bgFrom + ' 100%)';

  const barre = (progression === undefined) ? '' :
    '<div class="pg"><div class="pg-in" style="width:' + Math.max(0, Math.min(100, progression)) + '%"></div></div>';

  const logo = b.logo
    ? '<div class="plate"><span class="sz-logo"><img src="' + b.logo + '" alt="" class="plate-img">'
      // (2026-11-26) le reflet doré du portail RH, masqué par le logo lui-même (src/logo-anime.js)
      + '<span class="sz-reflet" style="-webkit-mask-image:url(&quot;' + b.logo + '&quot;);mask-image:url(&quot;' + b.logo + '&quot;)"></span></span></div>'
    : '<div class="badge" style="background:' + b.logoG + '">' + b.lettre + '</div>';
  const nom = b.logo ? '' : '<h1 class="bname">' + b.nom + '</h1>';

  const css = ''
    + ':root{color-scheme:' + (p ? p.scheme : 'dark') + '}'
    + '*{box-sizing:border-box}'
    + 'body{margin:0;min-height:100vh;background:' + bg + ';-webkit-font-smoothing:antialiased;'
    +   'font:15px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}'
    + '.split{display:flex;min-height:100vh;align-items:stretch}'
    + '.brand{position:relative;flex:1 1 46%;display:flex;flex-direction:column;justify-content:center;'
    +   'padding:3.5rem 3.2rem;overflow:hidden;color:' + b.titre + '}'
    + '.orb{position:absolute;border-radius:50%;filter:blur(60px);opacity:.5;z-index:0;pointer-events:none;will-change:transform}'
    + '.o1{width:360px;height:360px;background:' + (p ? 'linear-gradient(135deg,' + p.acc + ',' + p.orbe[1] + ')' : b.logoG) + ';top:-80px;left:-60px;animation:f1 17s ease-in-out infinite}'
    + '.o2{width:300px;height:300px;opacity:.42;background:' + (p ? 'linear-gradient(135deg,' + p.orbe[0] + ',' + p.orbe[1] + ')' : 'linear-gradient(135deg,#7c5cff,#4338ca)') + ';bottom:-70px;right:6%;animation:f2 21s ease-in-out infinite}'
    + '.o3{width:220px;height:220px;opacity:.4;background:' + (p ? 'linear-gradient(135deg,' + p.orbe[1] + ',' + p.orbe[0] + ')' : 'linear-gradient(135deg,#a855f7,#6d28d9)') + ';top:40%;right:-50px;animation:f3 25s ease-in-out infinite}'
    + '.brand::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(115deg,rgba(6,4,16,.55) 0%,rgba(6,4,16,.34) 46%,rgba(6,4,16,.14) 100%)}'
    + '.brand::after{content:"";position:absolute;inset:0;z-index:1;background:radial-gradient(85% 62% at 16% 12%,rgba(255,255,255,.10),transparent 55%)}'
    // ⚠ (2026-11-17, sa demande : « fidèle à la page de connexion ») Mêmes mesures que connexion.js depuis
    // son agrandissement du 2026-11-02 : colonne 560 px, plaque serrée, logo jusqu à 480 px. Changer l un
    // sans l autre refait l écart : le logo rapetisse en passant de la connexion à la mise à jour.
    + '.brand{--cx-a-rgb:' + (p ? p.rgb : '196,154,108') + '}'   // la poussière d'or prend l'accent du thème (logo-anime.js)
    + '.binner{position:relative;z-index:2;max-width:560px}'
    + '.badge{width:74px;height:74px;border-radius:19px;display:inline-flex;align-items:center;justify-content:center;'
    +   'font:800 2rem/1 Georgia,serif;color:#fff;margin:0 0 1.5rem;box-shadow:0 14px 34px rgba(0,0,0,.34)}'
    + '.plate{position:relative;display:inline-block;padding:1.2rem 1.4rem;margin:0 0 1.9rem;animation:float 7s ease-in-out infinite}'
    + '.plate::before{content:"";position:absolute;inset:0;z-index:0;filter:blur(13px);'
    +   'background:radial-gradient(118% 135% at 50% 48%,rgba(248,242,233,.55) 0%,rgba(233,219,200,.32) 42%,rgba(233,219,200,0) 76%)}'
    + '.plate-img{position:relative;z-index:1;display:block;margin:0 auto;width:min(480px,calc(46vw - 7rem),80vw);height:auto}'
    + '.bname{font-family:Georgia,serif;font-size:2.15rem;font-weight:800;margin:0 0 .9rem;line-height:1.12}'
    + '.eyebrow{display:flex;align-items:center;gap:.9rem;margin:0 0 2.4rem;text-transform:uppercase;'
    +   'letter-spacing:.26em;font-size:.8rem;font-weight:600;color:' + b.sous + '}'
    + '.eyebrow .line{flex:0 0 auto;height:2px;width:42px;border-radius:2px;background:linear-gradient(90deg,' + (p ? p.acc + ',rgba(' + p.rgb + ',.08)' : '#C49A6C,rgba(196,154,108,.08)') + ')}'
    + '.feats{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:1.05rem}'
    + '.feat{display:flex;align-items:center;gap:.9rem;font-size:.9rem;line-height:1.4;font-weight:500;color:rgba(243,237,227,.95)}'
    + '.feat .ic{flex:0 0 auto;width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;'
    +   'color:#fff;background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.28)}'
    // ── Panneau de droite : la place de l'identifiant et du mot de passe ──────
    // ⚠ PANNEAU CRÈME UNI, ET C'EST UN CHOIX ASSUMÉ.
    // Un fond travaillé (halos, trame diagonale) a été essayé le 2026-08-06 puis
    // RETIRÉ à la demande de l'utilisateur : à côté du panneau de marque, qui est
    // déjà riche, la moindre texture ici devient du bruit. Ne pas y revenir.
    + '.panel{flex:1 1 54%;display:flex;flex-direction:column;justify-content:center;align-items:center;'
    +   'background:' + (p ? p.panel : '#faf8f5') + ';padding:2.75rem 2rem;overflow-y:auto}'
    + '.wrap{width:100%;max-width:520px;animation:rise .6s cubic-bezier(.16,.84,.44,1) both}'
    + '.kicker{display:block;font-size:.69rem;font-weight:600;color:' + (p ? p.kicker : '#9a7d62') + ';margin-bottom:.7rem;'
    +   'text-transform:uppercase;letter-spacing:.08em}'
    + '.h1{font-size:1.55rem;font-weight:800;color:' + (p ? p.h1 : '#1a1207') + ';font-family:Georgia,serif;letter-spacing:.01em;line-height:1.25;margin:0}'
    + '.sub{font-size:.84rem;color:' + (p ? p.sub : '#7a6652') + ';line-height:1.75;margin-top:.85rem}'
    + '.pg{width:100%;height:7px;border-radius:99px;background:rgba(' + (p ? p.rgb : '196,154,108') + ',.16);overflow:hidden;margin-top:2.1rem}'
    + '.pg-in{height:100%;background:linear-gradient(90deg,' + (p ? p.acc + ',' + p.acc2 : '#C49A6C,#e0bd93') + ');border-radius:99px;transition:width .25s ease}'
    + '.pulse{margin-top:2.1rem;height:7px;border-radius:99px;background:rgba(' + (p ? p.rgb : '196,154,108') + ',.16);overflow:hidden;position:relative}'
    + '.pulse::after{content:"";position:absolute;top:0;bottom:0;width:38%;border-radius:99px;'
    +   'background:linear-gradient(90deg,transparent,' + (p ? p.acc : '#C49A6C') + ',transparent);animation:slide 1.5s ease-in-out infinite}'
    + '.ver{margin-top:2.2rem;padding-top:1.2rem;border-top:1px solid rgba(' + (p ? p.rgb : '196,154,108') + ',.22);'
    +   'font-size:.72rem;color:' + (p ? p.mute : '#9a7d62') + ';letter-spacing:.02em}'
    /* ── LE TÉLÉCHARGEMENT : LE POURCENTAGE EN GROS ─────────────────────────
       Sa demande du 2026-09-06 : « des pourcentages en plus des Mo restants ».
       Le pourcentage EXISTAIT, noyé dans la phrase « Nouvelle version : 47 % » —
       à la même taille que le reste, donc invisible. On lit un écran d'attente
       du coin de l'œil, en faisant autre chose : le chiffre doit se voir sans
       qu'on s'approche.
       ⚠⚠ MAIS PAS PLUS GROS QUE LE TITRE — première version à 3,4 rem contre
       1,55 rem pour le titre, soit plus du DOUBLE, et il l'a dit tout de suite :
       « c'est trop gros ». La hiérarchie s'inversait : on lisait « 50 % » avant
       de savoir de quoi il s'agissait. Corriger un défaut de lisibilité en
       écrasant ce qui l'entoure, c'est déplacer le problème.
       1,5 rem, juste SOUS le titre : c'est la couleur d'accent qui porte la
       mise en avant, pas la taille. Un seul signal suffit.
       ⚠ `tabular-nums` : sans lui, les chiffres n'ont pas la même largeur et le
       nombre TREMBLE à chaque rafraîchissement — sur un compteur qui change
       plusieurs fois par seconde, ça donne l'impression d'un écran instable. */
    + '.dl-pct{font:700 1.5rem/1.15 Georgia,serif;color:' + (p ? p.accTxt : '#C49A6C') + ';margin:.15rem 0 .45rem;'
    +   'font-variant-numeric:tabular-nums;letter-spacing:-.02em}'
    + '.dl-mo{font-size:.95rem;color:' + (p ? p.mo : '#6b5340') + ';font-variant-numeric:tabular-nums}'
    + '.dl-vit{font-size:.78rem;color:' + (p ? p.mute : '#9a7d62') + ';margin-top:.25rem;font-variant-numeric:tabular-nums}'
    + '.dl-fin{font-size:.78rem;color:' + (p ? p.mute : '#9a7d62') + ';margin-top:.9rem}'
    + '@keyframes f1{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(36px,46px) scale(1.08)}}'
    + '@keyframes f2{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(-30px,-34px) scale(1.06)}}'
    + '@keyframes f3{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(28px,-30px) scale(1.1)}}'
    + '@keyframes rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}'
    + '@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}'
    + '@keyframes slide{0%{left:-40%}100%{left:102%}}'
    + '@media (max-width:860px){'
    +   '.split{flex-direction:column}'
    +   '.brand{flex:0 0 auto;padding:2.5rem 1.5rem 2.1rem;text-align:center;align-items:center}'
    +   '.binner{max-width:none;display:flex;flex-direction:column;align-items:center}'
    +   '.bname{font-size:1.7rem}.eyebrow{justify-content:center;margin-bottom:.4rem}'
    +   '.plate{padding:1.2rem 1.5rem}.feats{gap:.65rem;align-items:flex-start;text-align:left}'
    +   '.panel{flex:1 1 auto;padding:2.1rem 1.3rem 2.8rem}'
    + '}'
    + '@media (prefers-reduced-motion:reduce){.orb,.wrap,.plate,.pulse::after{animation:none}}';

  // Sans pourcentage connu, une barre figée à 0 % ressemble à un blocage : on
  // montre une animation de balayage, qui dit « ça travaille » sans mentir sur
  // l'avancement.
  const jauge = (progression === undefined) ? '<div class="pulse"></div>' : barre;

  const html = ''
    + '<!doctype html><html lang="' + require('./langue').langueCourante() + '"><head><meta charset="utf-8"><title>' + b.nom + '</title>'
    + '<style>' + css + _porteEpure(p) + require('./logo-anime').css('.plate', '.brand') + '</style></head><body><div class="split">'
    + '<aside class="brand">'
    +   '<span class="orb o1"></span><span class="orb o2"></span><span class="orb o3"></span>'
    +   require('./logo-anime').POUSSIERE
    // ⚠ PAS DE LISTE DE PROTECTIONS ICI (retirée à la demande de l'utilisateur,
    // 2026-08-06). L'écran de connexion l'affiche, c'est son rôle : rassurer
    // quelqu'un qui s'apprête à taper un mot de passe. Un écran de mise à jour
    // n'a personne à rassurer — le logo et le message suffisent.
    /* (2026-11-26, sa capture : « lors des mises à jour tu peux retirer le panneau d'administration ») Plus de
       sous-titre ici : le logo suffit. La connexion, elle, le garde. */
    +   '<div class="binner">' + logo + nom
    +   '</div></aside>'
    + '<main class="panel"><div class="wrap">'
    +   '<span class="kicker">' + TP('Mise à jour') + '</span>'
    +   '<div class="h1">' + titre + '</div>'
    +   '<div class="sub">' + message + '</div>'
    +   jauge
    +   '<div class="ver">' + TP('Administration {0} · version {1}', b.nom, versionVue()) + '</div>'
    + '</div></main></div></body></html>';

  return 'data:text/html;charset=utf-8,' + encodeURIComponent(html);
};

// ── Capture de la marque, pour l'écran de lancement ──────────────────────────
// L'écran de lancement s'affiche AVANT que le site n'existe : il ne peut pas
// lire `elg_logo_login` ni `elg_login_theme`, qui appartiennent au document de
// adm.sandriza.com. On les relève donc à chaque chargement réussi et on les
// garde dans les réglages du poste — l'écran suivant portera la vraie marque.
// ⚠ Le logo est refusé au-delà de 400 Ko : un fichier de réglages est relu à
// chaque ouverture de fenêtre, il n'a pas à transporter une image lourde.
const capturerMarque = () => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const url = (siteWC() && siteWC().getURL()) || '';
  if (url.indexOf('data:') === 0) return;   // c'est notre propre écran
  const js = '(function(){try{var t={};try{t=JSON.parse(localStorage.getItem("elg_login_theme"))||{}}catch(e){}'
    + 'return{logo:localStorage.getItem("elg_logo_login")||localStorage.getItem("elg_logo_admin")||"",'
    + 'nom:localStorage.getItem("elg_brand_name")||"",lettre:localStorage.getItem("elg_logo_letter")||"",'
    + 'sombre:(localStorage.getItem("elg_admin_ui_theme")||"light")==="dark",theme:t};'
    + '}catch(e){return null}})()';
  const wcT = siteWC();
  if (!wcT) return;
  wcT.executeJavaScript(js, true).then((m) => {
    if (!m || typeof m !== 'object') return;
    if (m.logo && m.logo.length > 400000) m.logo = '';
    const avant = JSON.stringify(reglages.get('marque') || {});
    if (JSON.stringify(m) !== avant) reglages.set('marque', m);
  }).catch(() => {});
};

// La version AFFICHÉE : celle de l'installation plus ses correctifs (src/correctifs-canal.js, versionAffichee).
const versionVue = () => { try { return require('./correctifs-canal').versionAffichee(app.getVersion()); } catch (e) { return app.getVersion(); } };
const annoncerCorrectif = (c) => {
  if (!c || !c.numero) return;
  _correctifPret = { numero: c.numero, version: String(c.version || ''), note: String(c.note || (_correctifPret && _correctifPret.note) || '') };
  try { majEcheanceNoter('correctif', c.numero); } catch (e) {}
  majEtat({ etape: 'disponible', version: _correctifPret.version, correctif: true });
  /* (2026-12-07, sa demande : « retire ça aussi ») Plus de notification Windows « Nouvelle version … disponible » :
     elle restait dans le centre de notifications une fois la mise à jour faite. La barre d'état l'annonce déjà,
     et son clic propose l'installation. */
};
/* ══ « QUOI DE NEUF » APRÈS UN CORRECTIF (2026-12-03, piste F7 de la revue) ══
   Les notes 9.3.x existaient, mais on ne les voyait qu'en allant les chercher. Au démarrage, si la version AFFICHÉE
   (installation + correctifs) a avancé depuis la dernière ouverture, un avis le dit — « Quoi de neuf dans 9.3.20 »,
   combien de versions depuis — et son clic ouvre les Notes des mises à jour. La dernière version vue est retenue
   dans userData (quoi-de-neuf.json). Premier démarrage : rien n'est annoncé, la version est seulement retenue. */
const _cmpVersion = (a, b) => {
  const x = String(a || '').split(/[.-]/).map((n) => parseInt(n, 10) || 0), y = String(b || '').split(/[.-]/).map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; }
  return 0;
};
const annoncerNouveautes = () => {
  try {
    const f = path.join(app.getPath('userData'), 'quoi-de-neuf.json');
    const vue = versionVue();
    let avant = '';
    try { avant = String(JSON.parse(fs.readFileSync(f, 'utf8')).vue || ''); } catch (e) {}
    if (avant === vue) return;
    try { fs.writeFileSync(f, JSON.stringify({ vue, le: new Date().toISOString() })); } catch (e) {}
    /* (2026-12-07, sa demande, après la notification « Nouvelle version … disponible ») Plus de notification Windows
       « Quoi de neuf dans … » : la version vue est seulement retenue. Les notes restent dans Aide › Notes des mises à jour. */
  } catch (e) {}
};
/* ══ L'AVIS HEBDOMADAIRE DE LA DÉMARQUE (2026-12-03, piste F3 de la revue) ══
   La Démarque intelligente trouvait les pièces qui dorment, mais seulement si on allait la voir. Une fois par
   semaine au plus, un avis dit combien de pièces dorment et l'argent qu'elles immobilisent ; son clic ouvre la
   Démarque. Rien n'est dit quand rien ne dort, ni sans session (on réessaie plus tard, six fois au plus), ni
   sans le droit (demarque:donnees refuse). La date du dernier avis est retenue dans userData (demarque-avis.json). */
let _demarqueEssais = 0;
const annoncerDemarque = async () => {
  try {
    const f = path.join(app.getPath('userData'), 'demarque-avis.json');
    let le = 0;
    try { le = Date.parse(JSON.parse(fs.readFileSync(f, 'utf8')).le || '') || 0; } catch (e) {}
    if (Date.now() - le < 7 * 86400000) return;
    const r = await executerOpSite0('demarque:donnees', []);
    if (!r || !r.ok) {
      if (r && /^(session|pont_indisponible|indisponible)$/.test(String(r.motif || '')) && ++_demarqueEssais < 6) setTimeout(annoncerDemarque, 30 * 60000);
      return;
    }
    const res = r.resume || {};
    const n = Number(res.pieces) || 0;
    try { fs.writeFileSync(f, JSON.stringify({ le: new Date().toISOString(), pieces: n })); } catch (e) {}
    if (!n) return;
    // le montant arrondi au dollar ; le symbole et sa place viennent de la phrase traduite (« 1240 $ » / « $1240 »)
    const argent = String(Math.round(Number(res.immobilise) || 0));
    const notif = new Notification({ title: n > 1 ? TP('Démarque : {0} pièces dorment', n) : TP('Démarque : 1 pièce dort'),
      body: TP('{0} $ immobilisés en stock. Cliquez pour proposer un rabais.', argent), silent: true,
      icon: fs.existsSync(ICON_PATH) ? ICON_PATH : undefined });
    notif.on('click', () => { try { if (mainWindow && !mainWindow.isDestroyed()) { mainWindow.show(); mainWindow.focus(); } } catch (e) {} try { actionApp('demarque'); } catch (e) {} });
    _notifsVivantes.add(notif);
    const lacher = () => _notifsVivantes.delete(notif);
    notif.on('click', lacher); notif.on('close', lacher); notif.on('failed', lacher);
    notif.show();
  } catch (e) {}
};
let _correctifDemande = false;
const proposerCorrectif = async () => {
  if (!_correctifPret || _correctifDemande) return;
  _correctifDemande = true;
  try {
    const r = await dialogueApp(null, { genre: 'choix', titre: TP('Nouvelle version {0} disponible', _correctifPret.version),
      texte: _correctifPret.note || TP('Une correction de l’application.'), note: TP('L’application redémarre pour l’installer.'),
      boutons: [{ id: 'maintenant', lib: TP('Installer et redémarrer'), prim: true }, { id: 'plus-tard', lib: TP('Plus tard') }] });
    if (r === 'maintenant') await installerCorrectif();
  } catch (e) {} finally { _correctifDemande = false; }
};
/* ══ L'INSTALLATION D'UN CORRECTIF, AVEC SA BARRE (2026-12-04, sa demande : « remettre une barre d'installation comme
   avant ; là c'est juste un bouton qui applique et redémarre instantanément, ça ne donne pas l'impression que c'est une
   mise à jour ») ══
   Le correctif est déjà téléchargé, vérifié et mis de côté (correctifs-canal.js) ; le redémarrage l'active. Ce qui se
   montre ici est RÉEL, étape par étape (fenetres/maj.js pageInstallation) :
     1. chaque fichier mis de côté est REVÉRIFIÉ (empreinte sha256 contre paquet.json) — un fichier altéré annule tout ;
     2. les opérations critiques déjà parties sont attendues (ventes, étiquettes…), les nouvelles refusées ;
     3. les fenêtres se ferment ;
     4. le redémarrage.
   Au démarrage suivant, la même fenêtre revérifie les fichiers ACTIVÉS et dit « installée » (installationFinir).
   ⚠ Le seul temps ajouté est un pas de quelques ms par fichier (environ 2 s en tout) : sans lui, 186 fichiers se
   vérifient en un éclair et la barre ne se voit pas — c'est précisément sa remarque. */
const TM = require('./langue').tr('maj');
let _installWin = null;
const _installPause = (ms) => new Promise((ok) => setTimeout(ok, ms));
const _installMarque = () => path.join(app.getPath('userData'), 'installation-correctif.json');
const _installOuvrir = (version, mode) => new Promise((ok) => {
  try { if (_installWin && !_installWin.isDestroyed()) _installWin.destroy(); } catch (e) {}
  let x, y;
  try {
    const b = (mainWindow && !mainWindow.isDestroyed()) ? mainWindow.getBounds() : null;
    if (b) { x = Math.round(b.x + (b.width - 480) / 2); y = Math.round(b.y + (b.height - 250) / 3); }
  } catch (e) {}
  const titre = mode === 'fin' ? TM('Finalisation de la mise à jour {0}', version) : TM('Installation de la mise à jour {0}', version);
  const w = new BrowserWindow({ width: 480, height: 250, ...(Number.isFinite(x) && Number.isFinite(y) ? { x, y } : {}),
    resizable: false, minimizable: false, maximizable: false, fullscreenable: false, alwaysOnTop: true, show: false,
    title: titre, autoHideMenuBar: true, backgroundColor: _fondTheme(),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true } });
  _installWin = w;
  let rendu = false;
  const rendre = () => { if (!rendu) { rendu = true; ok(w); } };
  try { w.setAlwaysOnTop(true, 'screen-saver'); } catch (e) {}
  w.on('page-title-updated', (ev) => ev.preventDefault());
  w.on('closed', () => { if (_installWin === w) _installWin = null; });
  w.once('ready-to-show', () => { try { w.show(); w.focus(); } catch (e) {} setTimeout(rendre, 150); });
  setTimeout(rendre, 4000);
  w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(require('./fenetres/maj').pageInstallation(version, mode)));
});
const _installEtape = (i, pct, detail) => {
  try {
    if (_installWin && !_installWin.isDestroyed()) _installWin.webContents.executeJavaScript(
      'window.szInstall&&window.szInstall(' + Number(i) + ',' + Number(pct) + ',' + JSON.stringify(String(detail || '')) + ')', true).catch(() => {});
  } catch (e) {}
};
// Revérifie chaque fichier du correctif n° `numero` ; fait avancer la barre de `de` à `a` % pendant l'étape `i`.
const _installVerifier = async (numero, i, de, a, rapporter, vite) => {
  const etape = typeof rapporter === 'function' ? rapporter : _installEtape;
  const C = require('./correctifs');
  const base = (global.__szCorrectif || {}).base;
  const d = path.join(C.dossierBase(app.getPath('userData'), base), String(numero));
  let liste = [];
  try { liste = JSON.parse(fs.readFileSync(path.join(d, 'paquet.json'), 'utf8')).fichiers || []; } catch (e) { return { ok: false, n: 0 }; }
  const n = liste.length;
  const pas = Math.max(3, Math.min(15, Math.floor(2000 / Math.max(1, n))));
  let bons = 0;
  for (let k = 0; k < n; k++) {
    const f = liste[k];
    let bon = false;
    try { bon = C.sha256(fs.readFileSync(path.join(d, 'fichiers', f.chemin))) === f.sha256; } catch (e) {}
    if (bon) bons++; else cnxDire('mise à jour : fichier ALTÉRÉ ' + f.chemin);
    if (vite) continue;   // contrôle silencieux, sans barre ni pas
    etape(i, de + (a - de) * (k + 1) / n, TM('Fichier {0} sur {1}', k + 1, n) + ' — ' + String(f.chemin).split('/').pop());
    await _installPause(pas);
  }
  return { ok: n > 0 && bons === n, n };
};
const installerCorrectif = async (opts) => {
  const c = _correctifPret;
  if (!c) return;
  const force = !!(opts && opts.force);
  // les données non enregistrées : on demande AVANT de toucher à quoi que ce soit
  let sales = [];
  try { sales = (await _majControler()).filter((b) => b.quoi === 'donnees'); } catch (e) {}
  if (sales.length && !force) {
    const r = await dialogueApp(null, { genre: 'choix', titre: TM('Des données ne sont pas enregistrées'),
      texte: sales.map((b) => b.nom).join(', '), note: TM('Enregistrez-les d’abord, ou installez sans les enregistrer.'),
      boutons: [{ id: 'plus-tard', lib: TM('Plus tard'), prim: true }, { id: 'forcer', lib: TM('Installer sans enregistrer') }] });
    if (r !== 'forcer') return;
  }
  await _installOuvrir(c.version, 'pose');
  // 1. les fichiers mis de côté, un par un
  const v = await _installVerifier(c.numero, 0, 0, 70);
  if (!v.ok) {
    _installEtape(0, 0, TM('Fichiers endommagés : installation annulée. Rien n’a été changé.'));
    setTimeout(() => { try { if (_installWin && !_installWin.isDestroyed()) _installWin.destroy(); } catch (e) {} }, 6000);
    return;
  }
  // 2. les opérations critiques
  majVerrouiller();
  _installEtape(1, 75, '');
  await Promise.all([_attendreOpsCritiques(90000), _installPause(500)]);
  // 3. les fenêtres
  _installEtape(2, 85, '');
  try { _majToutFermerSansEnregistrer(); } catch (e) {}
  await _installPause(500);
  // 4. le redémarrage — la marque dit au prochain démarrage de finir l'affichage
  try { fs.writeFileSync(_installMarque(), JSON.stringify({ numero: c.numero, version: c.version, le: new Date().toISOString() })); } catch (e) {}
  _installEtape(3, 100, TM('Redémarrage de l’application'));
  cnxDire('mise à jour : correctif ' + c.numero + ' — ' + v.n + ' fichier(s) revérifié(s), redémarrage');
  await _installPause(900);
  _quitAutorise = true;
  try { majBoutonsFermeture(); } catch (e) {}
  app.relaunch(); quitterVraiment();
};
// Au démarrage qui suit : les fichiers ACTIVÉS revérifiés, puis « installée ». Rien si le correctif n'a pas été activé.
/* (2026-12-04, sa remarque : « je suis en 9.3.47 mais je n'ai eu aucune installation de mise à jour, rien du tout ») un
   correctif mis de côté s'active AUSSI quand on ferme puis rouvre l'application, sans le bouton « Installer et
   redémarrer » — et rien ne se montrait. ➡ Le dernier correctif ANNONCÉ est retenu (correctif-vu.json) : tout démarrage
   qui en active un plus récent montre la même fenêtre « installée ». */
const _installVu = () => path.join(app.getPath('userData'), 'correctif-vu.json');
/* (2026-12-04, sa capture de la petite fenêtre « Finalisation » par-dessus la connexion : « c'est pas ça que je veux, ça
   doit apparaître comme avant, avant d'afficher l'écran de connexion ») ➡ au démarrage, la fin d'installation se dessine
   sur la PORTE — l'écran qui montre déjà la vérification et le téléchargement des versions complètes —, barre et fichiers,
   puis « installée », et SEULEMENT ENSUITE l'administration et la connexion (verifierAuLancement → ouvrirAdmin).
   La petite fenêtre ne reste qu'en FILET (porte sautée : essai, serveur muet) : le premier qui passe écrit « vu ». */
const installationFinir = async (surPorte) => {
  let m = null;
  try { m = JSON.parse(fs.readFileSync(_installMarque(), 'utf8')); } catch (e) { m = null; }
  try { fs.unlinkSync(_installMarque()); } catch (e) {}
  const info = global.__szCorrectif || {};
  let vu = null; try { vu = JSON.parse(fs.readFileSync(_installVu(), 'utf8')); } catch (e) { vu = null; }
  const dejaVu = !!(vu && String(vu.base) === String(info.base) && Number(vu.numero) >= Number(info.numero));
  if (info.numero) { try { fs.writeFileSync(_installVu(), JSON.stringify({ base: info.base, numero: Number(info.numero) })); } catch (e) {} }
  if (m && (!info.numero || Number(info.numero) !== Number(m.numero))) { cnxDire('mise à jour : le correctif ' + m.numero + ' n’est pas actif à ce démarrage'); return; }
  // Sans « vu » (ce code arrive lui-même par correctif) : c'est le démarrage qui active ce correctif-là — on le montre.
  if (!m && (!info.numero || dejaVu)) return;
  const version = versionVue();
  /* (2026-12-07, sa remarque : « si on fait l'installation directement de l'installation et que l'application redémarre,
     il réinstalle à nouveau la mise à jour ») Après « Installer et redémarrer » (marque `m`), la fenêtre d'installation a
     DÉJÀ montré la barre et ses quatre étapes : la porte ne rejoue plus « Installation de la mise à jour » de 0 à 100 %,
     elle dit seulement « installée » (fichiers revérifiés en silence). Le grand passage reste pour le correctif activé
     par un simple redémarrage (sans marque), qui n'a encore rien montré. */
  if (surPorte && m) {
    const v = await _installVerifier(info.numero, 0, 0, 100, () => {}, true);
    montrerPorte(v.ok ? TM('Mise à jour {0} installée', version) : TM('Fichiers endommagés : installation annulée. Rien n’a été changé.'),
      TP('Ouverture de l’administration'), 100);
    cnxDire('mise à jour : ' + version + ' — ' + v.n + ' fichier(s) actif(s) ' + (v.ok ? 'vérifiés' : 'ALTÉRÉS') + ' (porte, après la fenêtre d’installation)');
    await _installPause(1500);
    return;
  }
  if (surPorte) {
    const titre = TM('Installation de la mise à jour {0}', version);
    montrerPorte(titre, TM('Vérification des fichiers activés'), 0);
    await _installPause(700);   // la porte peinte d'abord : la barre avance ensuite SUR PLACE (montrerPorte, même titre)
    const v = await _installVerifier(info.numero, 0, 0, 95, (_i, pct, detail) => montrerPorte(titre, detail, Math.round(pct)));
    montrerPorte(v.ok ? TM('Mise à jour {0} installée', version) : TM('Fichiers endommagés : installation annulée. Rien n’a été changé.'),
      TP('Ouverture de l’administration'), 100);
    cnxDire('mise à jour : ' + version + ' — ' + v.n + ' fichier(s) actif(s) ' + (v.ok ? 'vérifiés' : 'ALTÉRÉS') + ' (porte)');
    await _installPause(1800);
    return;
  }
  await _installOuvrir(version, 'fin');
  const v = await _installVerifier(info.numero, 0, 0, 90);
  _installEtape(1, 100, v.ok ? TM('Mise à jour {0} installée', version) : TM('Fichiers endommagés : installation annulée. Rien n’a été changé.'));
  cnxDire('mise à jour : ' + version + ' — ' + v.n + ' fichier(s) actif(s) ' + (v.ok ? 'vérifiés' : 'ALTÉRÉS'));
  setTimeout(() => { try { if (_installWin && !_installWin.isDestroyed()) _installWin.destroy(); } catch (e) {} }, 3500);
};
/* ══ AUCUNE MISE À JOUR NE SE REPORTE PLUS DE 24 HEURES (2026-12-04, sa demande : « c'est important que le report
   d'installation d'une nouvelle mise à jour ne dépasse pas une fenêtre de 24 heures ») ══
   Avant : « Plus tard » (correctif) et « Au redémarrage » (version complète) n'avaient AUCUNE limite — une application
   jamais refermée gardait l'ancienne version des jours entiers. Ici, l'heure où la mise à jour est devenue PRÊTE est
   écrite sur le disque (maj-echeance.json : elle survit aux redémarrages et ne bouge plus) ; une heure avant l'échéance
   une notification prévient ; à l'échéance, l'installation part d'office avec un préavis de 30 s :
     · correctif → la fenêtre d'installation (installerCorrectif, force) ;
     · version complète → le compte à rebours forcé existant (_majCompteARebours).
   ⚠ Les opérations critiques en vol (vente, étiquette) sont toujours attendues. Fermer l'application avant l'échéance
   installe de toute façon (correctif au démarrage suivant, version complète à la fermeture). */
const MAJ_ECHEANCE_MS = 24 * 3600 * 1000, MAJ_PREAVIS_MS = 3600 * 1000;
const _echFichier = () => path.join(app.getPath('userData'), 'maj-echeance.json');
const _echLire = () => { try { return JSON.parse(fs.readFileSync(_echFichier(), 'utf8')) || {}; } catch (e) { return {}; } };
const _echEcrire = (o) => { try { fs.writeFileSync(_echFichier(), JSON.stringify(o)); } catch (e) {} };
const majEcheanceNoter = (genre, cle) => {
  if (!cle) return;
  const o = _echLire();
  if (!o[genre] || o[genre].cle !== String(cle)) {
    o[genre] = { cle: String(cle), depuis: Date.now(), preavis: false };
    _echEcrire(o);
    cnxDire('mise à jour : ' + genre + ' ' + cle + ' prête — installation au plus tard le ' + new Date(Date.now() + MAJ_ECHEANCE_MS).toISOString());
  }
};
const _echAviser = (titre, corps) => {
  try { const n = new Notification({ title: titre, body: corps, urgency: 'critical' }); _notifsVivantes.add(n); n.on('close', () => _notifsVivantes.delete(n)); n.show(); } catch (e) {}
};
let _echEnCours = false;
const majEcheanceVerifier = () => {
  if (_echEnCours) return;
  const o = _echLire(), now = Date.now();
  let change = false;
  // ce qui est déjà installé sort du registre
  const info = global.__szCorrectif || {};
  if (o.correctif && info.numero && Number(info.numero) >= Number(o.correctif.cle)) { delete o.correctif; change = true; }
  if (o.version && _cmpVersion(app.getVersion(), o.version.cle) >= 0) { delete o.version; change = true; }
  const suivre = (genre, pret, version, forcer) => {
    const e = o[genre];
    if (!e || !pret) return;
    const age = now - e.depuis;
    if (age >= MAJ_ECHEANCE_MS) {
      _echEnCours = true;
      cnxDire('mise à jour : ' + genre + ' ' + e.cle + ' reportée depuis 24 h — installation d’office');
      try { montrerAdministration(); } catch (er) {}
      _echAviser(TM('La mise à jour {0} s’installe dans 30 secondes', version), TM('Elle est reportée depuis 24 heures. Enregistrez ce qui est ouvert.'));
      setTimeout(() => { Promise.resolve().then(forcer).catch(() => {}).finally(() => { _echEnCours = false; }); }, 30000);
    } else if (age >= MAJ_ECHEANCE_MS - MAJ_PREAVIS_MS && !e.preavis) {
      e.preavis = true; change = true;
      _echAviser(TM('La mise à jour {0} s’installera dans une heure', version), TM('Une mise à jour ne peut pas être reportée plus de 24 heures.'));
    }
  };
  suivre('correctif', !!_correctifPret, _correctifPret ? _correctifPret.version : '', () => installerCorrectif({ force: true }));
  suivre('version', !!_majVersionPrete && o.version && _majVersionPrete === o.version.cle, _majVersionPrete, () => {
    try { reglages.set('majPlanifiee', null); } catch (er) {}
    _majCompteARebours(_majVersionPrete);
  });
  if (change) _echEcrire(o);
};
app.whenReady().then(() => { setTimeout(majEcheanceVerifier, 15000); setInterval(majEcheanceVerifier, 60000); }).catch(() => {});

// ══ FENÊTRE « À PROPOS » ══════════════════════════════════════════════════════
// ⚠ POURQUOI CE N'EST PLUS UNE BOÎTE `dialog.showMessageBox`.
// Le texte y était mis en colonnes avec des ESPACES — or ces boîtes utilisent la
// police proportionnelle du système : « Version » et « Chromium » n'ont pas la
// même largeur, donc rien ne s'alignait, quel que soit le nombre d'espaces. Le
// remède n'est pas d'en ajouter, c'est d'arrêter de faire de la mise en page
// avec du texte : une grille CSS aligne, elle, par construction.
// Et tant qu'à ouvrir une fenêtre, elle porte le même habillage que le reste.
let aproposWin = null;

/* ⚠⚠ ET CELLE-CI EST ARRIVEE DEUX JOURS APRES « 98 FENETRES SUR 98 ». Le
   chantier bilingue a compte les fichiers de `src/fenetres/` ; cette fenetre-ci
   est batie ICI, dans le processus principal, et n a donc jamais ete comptee.
   Elle est restee entierement francaise sous un compte EXACT et des bancs verts
   — pendant que l ecran de mise a jour, quelques lignes plus haut dans le MEME
   fichier, passait deja par `TP()`.
   ➡ Un compte exhaustif ne l est que sur le terrain qu il enumere. */
const TA = require('./langue').tr('apropos');

/* ⚠⚠⚠ LE TITRE DE LA FENETRE — celui que Windows peint dans la barre de titre,
   la barre des taches et l Alt-Tab. Il est pose par `ouvrirNative(cle, titre,…)`
   AVANT que la page existe : aucune traduction de la page ne l atteint. Sa
   capture du 2026-09-13 montrait « New product » DANS la fenetre et « Nouveau
   produit » SUR la fenetre, sur la meme image.
   ⚠ Les appels restent LITTERAUX (`TF('Nouveau produit')`, jamais `TF(x)`) :
   c est ce qui permet a `banc-langue-processus-principal` d exiger l entree.
   Voir src/langue/titres.js. */
const TF = require('./langue').tr('titres');

const infosApropos = () => {
  const cfg = reglages.lire();
  const sys = process.platform === 'win32' ? 'Windows'
    : process.platform === 'darwin' ? 'macOS' : process.platform;
  const arch = { x64: TA('64 bits (x64)'), ia32: TA('32 bits (ia32)'), arm64: TA('ARM 64 bits') }[process.arch] || process.arch;
  /* ⚠ CE SONT LES LIBELLES, PAS LE REGLAGE. La valeur ecrite dans
     `reglages.json` reste `haut`/`gauche`/`droite`/`fenetre` : on traduit ce
     qu on LIT, jamais ce qui est enregistre. */
  const ancrage = { haut: TA('en haut'), gauche: TA('à gauche'), droite: TA('à droite'), fenetre: TA('fenêtre séparée') }[cfg.menuMode] || cfg.menuMode;
  return [
    [TA('Application'), [
      [TA('Version'), app.isPackaged ? versionVue() : TA('{0}  (développement)', versionVue())],
      [TA('Portail'), appUrl()],
      [TA('Mises à jour'), TA('vérifiées à chaque lancement')],
      [TA('Impression'), TA('native, sans agent local')],
    ]],
    [TA('Poste'), [
      [TA('Système'), TA('{0} · {1}', sys, arch)],
      ['Electron', process.versions.electron],
      ['Chromium', process.versions.chrome],
      ['Node', process.versions.node],
    ]],
    [TA('Réglages'), [
      [TA('Menu'), TA('{0} · taille {1} %', ancrage, Math.round(cfg.menuTaille * 100))],
      [TA('Fichier'), path.join(app.getPath('userData'), 'reglages.json')],
      [TA('Exports'), EXPORT_DIR()],
    ]],
  ];
};

// Version TEXTE, pour le presse-papiers. Là, l'alignement par espaces est
// légitime : ce qui est collé atterrit dans un courriel ou un billet, en
// police à chasse fixe la plupart du temps, et de toute façon sans mise en page.
const texteApropos = () => infosApropos()
  .map(([sect, lignes]) => sect + '\n' + lignes.map(([k, v]) => '  ' + (k + ' ').padEnd(16, '.') + ' ' + v).join('\n'))
  .join('\n\n');

const pageApropos = () => {
  const b = porteMarque();
  /* ══ REFAITE LE 2026-10-27 — sa remarque : « le logo n'est pas assez visible, améliore aussi le look ».
     L'ancien côté marque était un DÉGRADÉ violet → sable → violet sous un logo SOMBRE : le « S » noir et
     le « SANDRIZA » se perdaient dans le milieu du dégradé, « Administration » et la version étaient
     presque illisibles. Désormais :
       · la page suit le JEU DE COULEURS DU POSTE (comme l'écran de chargement, `_portePalette`), jour et nuit ;
       · le logo est posé sur une PLAQUE IVOIRE, quel que soit le thème : il est dessiné pour un fond clair,
         on lui donne un fond clair au lieu d'espérer que le thème en soit un ;
       · boutons PLATS (reference_un_bouton_dapplication_est_plat) : la lumière change, jamais la position. */
  const P = _portePalette() || { scheme: 'light', panel: '#f5f3ef', h1: '#2e2b27', sub: '#6f695f', kicker: '#55663f',
    acc: '#5f7150', accTxt: '#55663f', rgb: '95,113,80' };
  const nuitP = P.scheme === 'dark';
  const C = nuitP
    ? { cote: P.panel, fond: '#1b1a17', carte: P.panel, trait: 'rgba(255,255,255,.08)', txt: P.h1, sub: P.sub,
        btn: 'rgba(255,255,255,.04)', btnH: 'rgba(255,255,255,.09)', btnB: 'rgba(255,255,255,.16)', pied: P.panel }
    : { cote: '#ebe6dd', fond: P.panel, carte: '#ffffff', trait: 'rgba(0,0,0,.08)', txt: P.h1, sub: P.sub,
        btn: '#ffffff', btnH: '#f4f1ec', btnB: 'rgba(0,0,0,.16)', pied: '#efebe4' };
  if (nuitP) C.fond = P.panel === '#22201c' ? '#1a1916' : P.panel;
  const logo = b.logo
    ? '<img src="' + b.logo + '" alt="' + String(b.nom).replace(/"/g, '&quot;') + '" class="lg">'
    : '<div class="bd">' + b.lettre + '</div><div class="bn">' + String(b.nom).replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</div>';
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const sections = infosApropos().map(([titre, lignes]) =>
    '<section class="sect"><h2 class="st">' + esc(titre) + '</h2><dl class="grid">'
    + lignes.map(([k, v]) => '<div class="l"><dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd></div>').join('')
    + '</dl></section>').join('');

  const css = ''
    + ':root{color-scheme:' + (nuitP ? 'dark' : 'light') + '}*{box-sizing:border-box}'
    + 'html,body{margin:0;height:100%;overflow:hidden}'
    + 'body{display:flex;font:14px/1.5 "Segoe UI",system-ui,-apple-system,Roboto,sans-serif;color:' + C.txt + ';background:' + C.fond + '}'
    + '.brand{flex:0 0 310px;background:' + C.cote + ';border-right:1px solid ' + C.trait + ';'
    +   'display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2rem 1.5rem;text-align:center;gap:1.1rem}'
    // La plaque : ivoire dans les deux modes — le logo est fait pour un fond clair.
    + '.plaque{width:100%;overflow:hidden;background:#fbf8f2;border:1px solid rgba(0,0,0,.07);border-radius:14px;padding:1.1rem .6rem;'
    +   'box-shadow:0 1px 0 rgba(255,255,255,.6) inset,0 6px 18px rgba(0,0,0,' + (nuitP ? '.35' : '.08') + ')}'
    + '.lg{display:block;width:100%;height:auto;margin:.4rem auto;transform:scale(1.3)}'   // l'image porte sa propre marge blanche (le dessin en occupe 69 %)
    + '.bd{width:64px;height:64px;border-radius:16px;margin:0 auto .7rem;display:grid;place-items:center;'
    +   'font:700 1.9rem/1 Georgia,serif;color:#fbf8f2;background:#2e2b27}'
    + '.bn{font:700 1.25rem/1.2 Georgia,serif;letter-spacing:.08em;color:#2e2b27}'
    + '.bs{font-size:.72rem;font-weight:700;letter-spacing:.26em;text-transform:uppercase;color:' + P.accTxt + '}'
    + '.bv{display:inline-block;font-size:.78rem;font-weight:600;color:' + C.txt + ';padding:.22rem .7rem;border-radius:99px;'
    +   'border:1px solid ' + C.btnB + ';background:' + C.btn + '}'
    + '.panel{flex:1 1 auto;display:flex;flex-direction:column;min-width:0;background:' + C.fond + '}'
    + '.body{flex:1 1 auto;overflow:hidden;padding:1.5rem 1.7rem;display:flex;flex-direction:column;gap:1rem}'
    + '.sect{margin:0;background:' + C.carte + ';border:1px solid ' + C.trait + ';border-radius:10px;padding:.85rem 1.05rem .7rem}'
    + '.st{margin:0 0 .5rem;font-size:.68rem;font-weight:700;color:' + P.accTxt + ';text-transform:uppercase;letter-spacing:.12em}'
    + '.grid{margin:0;display:flex;flex-direction:column}'
    + '.l{display:grid;grid-template-columns:120px 1fr;gap:.9rem;padding:.32rem 0;border-top:1px solid ' + C.trait + '}'
    + '.l:first-child{border-top:0}'
    + 'dt{color:' + C.sub + ';font-size:.8rem}'
    + 'dd{margin:0;font-size:.82rem;color:' + C.txt + ';overflow-wrap:anywhere;-webkit-user-select:text;user-select:text}'
    + '.pied{flex:0 0 auto;display:flex;gap:.55rem;justify-content:flex-end;padding:.85rem 1.7rem;'
    +   'border-top:1px solid ' + C.trait + ';background:' + C.pied + '}'
    + 'button{font:inherit;font-size:.82rem;font-weight:600;padding:.48rem 1rem;border-radius:7px;cursor:pointer;'
    +   'border:1px solid ' + C.btnB + ';background:' + C.btn + ';color:' + C.txt + ';box-shadow:none;transform:none;transition:background .12s}'
    + 'button:hover{background:' + C.btnH + '}'
    + 'button:active{background:' + C.btnB + '}'
    + 'button:focus-visible{outline:2px solid ' + P.acc + ';outline-offset:2px}'
    + 'button.p{background:' + P.acc + ';border-color:' + P.acc + ';color:' + (nuitP ? '#1a1916' : '#ffffff') + '}'
    + 'button.p:hover{background:' + P.acc + ';box-shadow:inset 0 0 0 99px rgba(255,255,255,.1)}'
    + 'button.p:active{box-shadow:inset 0 0 0 99px rgba(0,0,0,.14)}';

  /* ⚠ LA LANGUE DE LA PAGE, comme dans les 99 fenetres : c est elle que lisent
     la coupure des mots, le correcteur et le lecteur d ecran — pas le texte. */
  return '<!doctype html><html lang="' + require('./langue').langueCourante() + '">'
    + '<head><meta charset="utf-8"><title>' + esc(TA('À propos')) + '</title>'
    + '<style>' + css + '</style></head><body>'
    + '<aside class="brand">'
    +   '<div class="plaque">' + logo + '</div>'
    +   '<div class="bs">' + esc(TA('Administration')) + '</div>'
    +   '<div class="bv">' + esc(TA('version {0}', versionVue())) + '</div></aside>'
    + '<main class="panel"><div class="body">' + sections + '</div>'
    +   '<div class="pied">'
    +     '<button onclick="szPalette.action({app:\'about-copy\'})">' + esc(TA('Copier les détails')) + '</button>'
    +     '<button onclick="szPalette.action({app:\'update-check\'})">' + esc(TA('Vérifier les mises à jour')) + '</button>'
    +     '<button class="p" onclick="window.close()">' + esc(TA('Fermer')) + '</button>'
    +   '</div></main>'
    // ⚠ AUCUNE BARRE DE DÉFILEMENT, ET PAS PAR UNE HAUTEUR DEVINÉE.
    // Une fenêtre à hauteur fixe se fait démentir par la première ligne
    // ajoutée, par un chemin de fichier plus long, ou par un poste dont la
    // mise à l'échelle de Windows n'est pas à 100 %. On mesure le contenu
    // réel et on demande à la fenêtre de s'y ajuster.
    + '<script>(function(){function m(){try{'
    +   'var h=Math.max(document.body.scrollHeight,'
    +   'document.querySelector(".panel").scrollHeight,'
    +   'document.querySelector(".brand").scrollHeight);'
    +   'if(window.szPalette&&window.szPalette.ajusterHauteur)window.szPalette.ajusterHauteur(h);'
    + '}catch(e){}}'
    + 'if(document.readyState==="complete")m();else window.addEventListener("load",m);'
    + 'setTimeout(m,120);})();<\/script>'
    + '</body></html>';
};

const ouvrirApropos = () => {
  if (aproposWin && !aproposWin.isDestroyed()) { aproposWin.focus(); return; }
  aproposWin = new BrowserWindow({
    width: 860, height: 560, show: false, resizable: false, minimizable: false, maximizable: false,
    title: TA('À propos'), parent: mainWindow || undefined, modal: false,
    autoHideMenuBar: true, backgroundColor: (_portePalette() || {}).panel || '#f5f3ef',
    webPreferences: {
      preload: path.join(__dirname, 'palette-preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
    },
  });
  aproposWin.on('closed', () => { aproposWin = null; });
  // La fenêtre s'ouvre déjà à la bonne taille quand elle a mesuré son contenu.
  // On la montre seulement à ce moment-là, sinon on verrait un redimensionnement
  // à l'écran — ce qui a l'air d'un défaut, pas d'un ajustement.
  aproposWin.once('ready-to-show', () => { if (aproposWin) aproposWin.show(); });
  aproposWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(pageApropos()));
};

// ═══ PONT DES FENÊTRES NATIVES ═══════════════════════════════════════════════
// Une fenêtre native n'a ni session ni accès au site : elle envoie un NOM
// d'opération, et c'est la fenêtre PRINCIPALE — déjà connectée — qui l'exécute.
//
// ⚠ DEUX LISTES FERMÉES, PAS UNE. Le site en a une (`SzPont`), la coquille garde
// la sienne ici. Ce n'est pas une redondance : sans celle-ci, la coquille
// transmettrait n'importe quel nom reçu d'une fenêtre, et toute faiblesse future
// du site deviendrait atteignable depuis un document local.
// ⚠ CETTE LISTE DOIT SUIVRE `OPS` DE `assets/js/pont.js`. Elles sont deux
// EXPRÈS — voir plus haut — mais c'est aussi le piège : ajouter une opération au
// site sans l'ajouter ICI donne « Cette version de l'application ne connaît pas
// cette opération », et la fenêtre est vide sans que rien n'indique laquelle des
// deux listes manque. C'est arrivé le 2026-08-06 avec les assistants Fournisseur
// et Collection. En ajouter une : LES DEUX FICHIERS, dans le même geste.
const OPS_PONT = new Set([
  'identite',
  'imprimantes:etat', 'imprimantes:choisir', 'imprimantes:tester',
  'imprimantes:liste', 'imprimantes:definir',
  'fournisseur:contexte', 'fournisseur:lire', 'fournisseur:enregistrer',
  // (8.33.0) L'import de produits depuis le site d'un fournisseur (la lecture du site passe par import:* de la coquille).
  'import:contexte', 'import:fiches', 'import:preparer', 'import:modifier', 'import:retirer', 'import:prefill',
  'import:recherches', 'import:rechercheLire', 'import:rechercheGarder', 'import:rechercheRetirer', 'import:recherchePhotos', 'import:trierPhotos', 'import:photoFichier',
  'import:doublons', 'import:ouvrir', 'import:ouvrirFournisseur', 'import:estimer', 'import:traduire', 'import:promos', 'import:decrirePhoto', 'import:depuisFichier',
  'collection:contexte', 'collection:decrire', 'collection:lire', 'collection:enregistrer',
  'produit:contexte', 'produit:sku', 'produit:nip', 'produit:nipExige',
  // Le contour du vêtement pour les mesures (fal, evf-sam ; payant, journalisé au relais).
  'produit:mesureMasque',
  'photos:liste', 'photos:source',   // (lot VOLUME 2) la photo entiere, au choix dans le selecteur pagine
  'produit:decrire', 'produit:lire', 'produit:enregistrer',
  // Le brouillon GENERIQUE de n importe quelle fenetre d edition (portee + cle).
  'brouillon:lire', 'brouillon:ecrire', 'brouillon:jeter',
  // La traduction pendant la frappe (champ FR -> champ anglais), 2026-10-07.
  'langue:traduire',
  // Un exemple de chaque courriel à mon adresse (2026-11-26, fenêtre Gabarits courriel).
  'courriels:exemples',
  'produit:brouillonLire', 'produit:brouillonEcrire', 'produit:brouillonJeter',
  'produit:changements', 'produit:historique', 'produit:ajustement',
  'caisse:etat',
  'commande:contexte', 'commande:lire', 'commande:bon', 'commande:risque', 'commande:risqueVerifier',
  'commande:etiquette', 'commande:prete', 'commande:expedier',
  // Le code scanne se resout DANS LE SITE (Barcode.payload) : la forme compacte
  // du SKU n est pas la forme affichee, et la reecrire ici cesserait de marcher
  // le jour ou l encodage change, sans que rien ne le signale.
  'commande:scan', 'commande:statut',
  // L'avancement du scan, gardé au serveur sur la commande (2026-10-19).
  'commande:verifEcrire', 'commande:verifEffacer',
  'verrou:prendre', 'verrou:rendre',
  // « Il y a quelqu'un » — sans ceci, travailler dans une fenêtre native passe
  // pour une absence et le minuteur d'inactivité déconnecte une personne affairée.
  'session:activite',
  // Les deux gestes du decompte d inactivite, rendus depuis SA fenetre.
  'session:rester', 'session:fermer',
  // Vente au comptoir. ⚠ `caisse:vendre` est la SEULE opération de ce pont qui
  // encaisse de l'argent : toute la règle de vente reste dans le site
  // (`Admin._posVente`), le pont ne porte que des valeurs.
  // L'encan en direct, la vente (2026-10-23) : appelées par le PROCESSUS PRINCIPAL (src/encan-vente.js), jamais par une page.
  'encan:vendre', 'encan:gagne', 'encan:annuler', 'encan:etat',
  // (2026-10-25, lot 4) La séance enregistrée par le processus principal, et la fenêtre des rapports.
  'encan:seance', 'encanrapports:donnees',
  // (8.28.0) Les questions sur les produits : la file, répondre, publier ou masquer, supprimer.
  'questions:donnees', 'questions:repondre', 'questions:statut', 'questions:supprimer',
  // (8.29.0) L'analyse des produits : la prévision de réapprovisionnement et la rentabilité.
  'analyse:reappro', 'analyse:rentabilite',
  // (8.29.0) La seconde vie : les reprises de vêtements (le crédit est créé au serveur) et les réglages des deux sections.
  'secondevie:donnees', 'secondevie:traiter', 'secondevie:regler',
  'caisse:contexte', 'caisse:chercher', 'caisse:article',
  'caisse:totaux', 'caisse:client', 'caisse:vendre', 'caisse:file', 'caisse:fileEnvoyer', 'caisse:fileRelancer',
  // (2026-11-22) Tap to Pay : jeton + code QR, état, annulation (le paiement est vérifié chez Square par le serveur).
  'caisse:tapDemarrer', 'caisse:tapEtat', 'caisse:tapAnnuler',
  /* Verifier a la main un paiement par LIEN. ⚠ Ce recours n existait que dans
     l ecran web : la caisse native s appuie sur la confirmation automatique au
     retour du client, mais quand elle n arrive pas, il faut pouvoir reconcilier
     une vente DEJA PAYEE chez Square avec une facture restee impayee chez nous.
     Porte AVANT de retirer l ecran, pour ne pas fermer cette porte. */
  'caisse:verifierPaiement',
  // ⚠ `caisse:diffuser` passe par la fenetre PRINCIPALE a dessein : le canal
  // `pos:diffuser` n accepte qu elle. Sans cela, une fenetre quelconque pourrait
  // afficher n importe quel montant devant le client au moment de payer.
  'caisse:diffuser', 'caisse:affichage',
  // Le PRIX MODIFIE a la caisse et son NIP (2026-10-14) : verifier rend un jeton a usage
  // unique ; lire / ecrire / retirer sont refuses par le SERVEUR a tout autre role que
  // administrateur général.
  'caisse:nipVerifier', 'caisse:nipLire', 'caisse:nipEcrire', 'caisse:nipRetirer',
  // Configuration > NIP (2026-10-19) : TOUS les NIP au meme endroit ; administrateur général seul,
  // verifie au coeur ET au serveur (nip_etat / nip_ecrire). Aucune valeur ne revient.
  'nip:etat', 'nip:ecrire', 'nip:retirer',
  // Ajustement de stock. ⚠ `stock:enregistrer` écrit un INVENTAIRE : toute la
  // règle reste dans le site (`Admin._stockEcrire`, sans le moindre DOM), le pont
  // ne porte que des valeurs. La version qui lisait le formulaire aurait enregistré
  // une grille de zéros depuis cette fenêtre, sans un message.
  'stock:contexte', 'stock:reappro', 'stock:chercher',
  'stock:lire', 'stock:enregistrer', 'stock:etiquettes',
  // Inventaire COMPLET (les 4 onglets). La pagination et les filtres vivent
  // dans le site ; les lots recoivent des IDENTIFIANTS, jamais des cases.
  'stock:produits', 'stock:skuUn', 'stock:skuTous', 'stock:skuPad6',
  'stock:venteFinale', 'stock:vendre', 'stock:skuLot', 'stock:vendreLot', 'stock:endommages', 'stock:rabaisComptoir', 'stock:rabaisComptoirRapport',
  'stock:endommagesRapport', 'stock:entrepots', 'stock:entrepotEcrire',
  // Les LIEUX (batiment + adresse) au-dessus des emplacements — 2026-08-22.
  'stock:lieuEcrire', 'stock:lieuSupprimer',
  'stock:entrepotSupprimer', 'stock:modifier', 'stock:supprimer',
  // L'apercu de la suppression : le nom et les photos de la mediatheque que la
  // fiche emploie — pour la question << les retirer aussi ? >> (volontaire).
  'stock:supprimerApercu',
  // Expédition. ⚠ `expedition:etiquette` DÉPENSE DE L'ARGENT — une étiquette est
  // facturée dès sa création. Toute la règle (garde anti-double-achat, secrets
  // transporteurs, XML) reste dans le site ; le pont ne porte que le service et
  // le poids, qui sont précisément ce que la fenêtre doit pouvoir choisir.
  'expedition:contexte', 'expedition:lire', 'expedition:comparer', 'expedition:etiquette',
  'expedition:pdf', 'expedition:imprimer', 'expedition:bordereau', 'expedition:vignettes', 'commandes:statuts',
  'expedition:confirmer',
  // (2026-10-20) Annuler l'étiquette : le serveur annule l'envoi chez le transporteur, puis nettoie la commande.
  'expedition:annulerEtiquette',
  // Les deux listes. ⚠ `commandes:liste` sert les DEUX vues (en cours / parties) :
  // ce sont les memes lignes filtrees autrement, et deux operations jumelles
  // finiraient par diverger. Le tri, le filtre et la pagination se font dans le
  // site : envoyer trois mille commandes pour en afficher vingt ferait passer
  // plusieurs megaoctets par ce pont a chaque frappe dans la recherche.
  'commandes:contexte', 'commandes:liste',
  // La recherche partout (Ctrl+K, 2026-10-27) : lecture seule, chaque sorte selon son droit (pont.js).
  'recherche:partout',
  // Le DETAIL d une commande dans la fenetre Commandes : lecture complete,
  // statut (apercu/ecriture, case courriels), suppression (cascade, Square),
  // frais retenus, renvoi vers Remboursement, facture dans la fenetre principale.
  'commandes:detail', 'commandes:statutApercu', 'commandes:statutEcrire',
  'commandes:supprimerApercu', 'commandes:supprimerEcrire',
  /* ⚠ LA CORBEILLE DES COMMANDES (#113, 2026-09-14) — sa demande : << si il y a
     une commande effacer par erreur ou pourra la restaure >>. Supprimer depose
     desormais un DOSSIER complet ; ces quatre ops le lisent, le remettent en
     place ou le purgent. LIRE demande orders:view, REMETTRE et PURGER demandent
     orders:delete (voir les gardes dans pont.js). */
  'commandes:corbeille:liste', 'commandes:corbeille:fiche',
  'commandes:corbeille:restaurer', 'commandes:corbeille:purger',
  // Rattacher la commande a un compte client (ou la detacher) : la fenetre
  // cherche AVANT d ecrire, d ou trois ops. L ecran web n avait pas de jumeau.
  'commande:lierApercu', 'commande:lierChercher', 'commande:lierEcrire',
  'commandes:fraisApercu', 'commandes:fraisEcrire',
  'commandes:rembourser', 'commandes:facture', 'commandes:ouvrirDetail',
  'facture:lire', 'facture:imprimer',
  // La LISTE des factures (fenetre Factures) et l ouverture d une facture
  // depuis cette liste (fenetre Facture existante, une par facture).
  'factures:liste', 'factures:ouvrir',
  // (lot VOLUME) L etat de compte : le client se CHERCHE (20 au plus) au lieu d un menu de 5 000.
  'factures:clients',
  // La LISTE des produits en vente (fenetre Produits) : la page filtree par le
  // site, l ouverture de l assistant sur une fiche, et l assistant vierge.
  'produits:liste', 'produits:ouvrir', 'produits:nouveau',
  // (2026-10-27) Les gestes groupés de la fenêtre Produits : catégorie, prix, solde (products:edit).
  'produits:lot',
  // Les quatre listes restantes du palier 2 (1.54.0) : meme patron — la page
  // filtree par le site, le clic ouvre la fenetre native de la chose.
  'clients:liste', 'clients:ouvrir',
  // Clientèle 360 (2026-11-22) : la vue complète d un client pour sa fiche (lecture seule).
  'client:vue360',
  'collections:liste', 'collections:ouvrir', 'collections:nouvelle',
  'fournisseurs:liste', 'fournisseurs:ouvrir', 'fournisseurs:nouveau',
  'retours:liste', 'retours:ouvrir',
  // Liens d installation (2.9.0, refondus en 2.10.0) : le registre des liens
  // remis au dehors, leur fabrication, leur revocation et le journal des acces.
  // ⚠ TOUT L ETAT VIT AU SERVEUR : c est ce qui rend la revocation immediate et
  // le compte d usages honnete. La SIGNATURE aussi — le secret ne descend jamais
  // dans l app.asar, qui n est pas chiffre.
  'liens:paquets', 'liens:liste', 'liens:creer', 'liens:revoquer',
  'liens:journal', 'liens:comptes', 'liens:courriel', 'liens:motdepasse',
  // Conciliation bancaire (2.11.0) : le rapprochement du releve avec les depots
  // Square et les sorties.
  // ⚠ LE VERROU ET LE DROIT ADMINISTRATEUR GÉNÉRAL VIVENT DANS LE COEUR, pas dans
  // l ecran : ils n etaient que des boutons masques, donc contournables des qu on
  // ajoute une seconde surface — et un document declare definitif qu une autre
  // fenetre peut reecrire ne vaut rien comme piece comptable.
  // Lien comptable (2.12.0) : le carnet des comptables et le lien de l exercice.
  // ⚠ Le droit administrateur général vit dans le COEUR, pas ici : ce lien ouvre
  // l exercice entier a un tiers.
  'comptable:donnees', 'comptable:creer', 'comptable:revoquer',
  'comptable:contact', 'comptable:contact-retirer',
  'banque:donnees', 'banque:creer', 'banque:supprimer',
  'banque:entree', 'banque:entree-jeter',
  'banque:versement', 'banque:versement-jeter',
  'banque:apparier', 'banque:desapparier', 'banque:notes',
  'banque:completer', 'banque:verrouiller', 'banque:importer', 'banque:document',
  // La fenetre Codes-barres : la page filtree par le site, et la grille des
  // variantes d un produit (le choix se fait dans la fenetre, l impression
  // passe par stock:etiquettes — la meme voie que l Inventaire).
  'codesbarres:liste', 'codesbarres:produit',
  // Ramassages et rapport transporteurs (fenetre Ramassages) : la liste,
  // l annulation aupres du transporteur (le coeur vit dans le site), le
  // renvoi vers l assistant de planification du site, et le rapport.
  'ramassages:liste', 'ramassages:annuler', 'ramassages:planifier',
  'ramassages:preparer', 'expeditions:rapport',
  // La moderation des avis (fenetre Avis produits) : liste, lecture entiere,
  // et les quatre gestes — les coeurs vivent dans le site.
  'avis:liste', 'avis:lire', 'avis:approuver', 'avis:masquer',
  'avis:repondre', 'avis:supprimer',
  // La messagerie clients (fenetre Messagerie) : liste (resynchronisee),
  // lecture, reponse (envoyee par courriel) et suppression.
  'messagerie:liste', 'messagerie:lire', 'messagerie:repondre', 'messagerie:supprimer', 'messagerie:retention',
  // Les notes de version (fenetre Notes) : les entrees brutes du site.
  'notes:lire',
  // Les archives (fenetre Archives, 1.60.0) : quatre piles + reactivation.
  'archives:liste', 'archives:reactiver', 'archives:ouvrir',
  // Le solde Facturation (fenetre Factures, 1.61.0) : encaisser, supprimer,
  // etat de compte.
  'factures:payer', 'factures:supprimer', 'factures:etat',
  // Paiements Square (fenetre Paiements, 1.62.0). LIRE sert le cache ;
  // CHARGER va chez Square — reseau, d ou sa limite large plus bas.
  'paiements:lire', 'paiements:charger', 'paiements:masquer', 'paiements:reafficher',
  // L etat de compte, dans sa fenetre : le voir, l imprimer, l envoyer.
  'etat:lire', 'etat:imprimer', 'etat:courriel',
  // Cartes-cadeaux (fenetre Cartes-cadeaux, 1.63.0). La LISTE attend la
  // resynchronisation : ce sont des soldes d argent.
  'cartescadeaux:liste', 'cartescadeaux:lire', 'cartescadeaux:creer',
  'cartescadeaux:activer', 'cartescadeaux:supprimer', 'cartescadeaux:recompense',
  // Coupons (fenetre Coupons, 1.64.0) : ils touchent la CAISSE.
  'coupons:liste', 'coupons:enregistrer', 'coupons:basculer', 'coupons:supprimer',
  // Offres et annonces (fenetre Promotions, 1.68.0). Offres, annonces et
  // badges partagent une meme liste : bascule et suppression sont communes.
  'offres:liste', 'offres:enregistrer', 'annonces:liste', 'annonces:enregistrer',
  'promos:basculer', 'promos:supprimer', 'promos:bandeau', 'promos:catalogue',
  // Chat en ligne (fenetre Chat, 1.69.0) : les OPERATIONS seulement — la
  // liste ATTEND la resynchronisation, quelqu un attend une reponse.
  'chat:liste', 'chat:lire', 'chat:repondre', 'chat:statut', 'chat:supprimer',
  // Configuration du chat (fenetre chat-config, 3.9.0, #31) : la promesse
  // faite en 1.69.0 (<< la configuration suivra >>) n avait jamais ete tenue,
  // et l ecran est devenu INATTEIGNABLE des que le natif a gagne pour de bon.
  'chat:cfg:donnees', 'chat:cfg:ecrire', 'chat:cfg:ia', 'chat:cfg:photo',
  // Liquidation / vente finale (fenetre liquidation, 3.12.0, #30). Trois droits
  // distincts : voir, METTRE dans un regime (add), en RETIRER (edit) — ce qui
  // change ce que la boutique annonce au client et sa politique de retour.
  'liquidation:donnees', 'liquidation:choix', 'liquidation:cats',
  'liquidation:retirer', 'liquidation:lot', 'liquidation:parCategorie',
  // Import / Export de la boutique (fenetre catalogio, 3.13.0, #30). `products`
  // pour voir/exporter/analyser ; `products:edit` pour ECRIRE et pour sortir les
  // marges (cout). Le fichier se lit dans la fenetre ; les telechargements
  // partent de la page principale (comme la sauvegarde).
  'catalogio:etat', 'catalogio:exporter', 'catalogio:modele', 'catalogio:analyser',
  'catalogio:lignes', 'catalogio:appliquer', 'catalogio:rapport', 'catalogio:avis',
  'catalogio:reinit',
  // Attributs produits (fenetre invmeta, 3.14.0, #30) — le plus gros ecran, huit
  // onglets. Un seul droit au pont (inventory) ; chaque coeur d'ecriture reverifie
  // le droit precis (inventory:edit/:add/:delete).
  'invmeta:donnees', 'invmeta:sizeAdd', 'invmeta:sizeRemove', 'invmeta:attrAdd',
  'invmeta:attrRemove', 'invmeta:labelAdd', 'invmeta:labelRemove', 'invmeta:colorAdd',
  'invmeta:colorEdit', 'invmeta:colorRemove', 'invmeta:codeSave', 'invmeta:codesAssign',
  'invmeta:colorSearch', 'invmeta:colToggle', 'invmeta:colMove', 'invmeta:reachatSave',
  'invmeta:catSave', 'invmeta:catDelete',
  // Infolettre — 3 onglets manquants (fenetre newsletter, 3.15.0, #30). Les 4
  // autres onglets ont deja leur fenetre. Ecriture revue `newsletter:edit`.
  'newsletter:dash', 'newsletter:cfgDonnees', 'newsletter:cfgEcrire', 'newsletter:controls',
  'newsletter:testConn', 'newsletter:offerDonnees', 'newsletter:offerEcrire',
  'newsletter:offerImage', 'newsletter:offerReset', 'newsletter:processChains',
  // Publicite ciblee & analytique (fenetre publicite, 3.16.0, #30) — le DERNIER.
  // 5 onglets de lecture + Campagnes qui ecrit (analytics:edit revu au coeur).
  'analytics:overview', 'analytics:segments', 'analytics:promos', 'analytics:social',
  'analytics:satisfaction', 'analytics:campaigns', 'analytics:campForm', 'analytics:audience',
  'analytics:campSave', 'analytics:campLaunch', 'analytics:campDelete', 'analytics:segExport',
  // Reseaux sociaux (fenetre Sociaux, 1.70.0) : la FILE seulement. Publier
  // engage l exterieur et prend du temps — d ou les limites larges.
  // Configuration des reseaux sociaux (fenetre sociaux-config, 3.7.0, #10).
  'sociaux:config:donnees', 'sociaux:config:ecrire', 'sociaux:config:tester',
  // Liste noire et Mon profil (fenetres listenoire / profil, 3.8.0, #30).
  // #33 — deux gestes rouverts apres l audit de couverture (#32) : ils
  // n existaient que dans des ecrans web qui ne s ouvrent plus.
  'fournisseurs:supprimer', 'avis:photoRetirer',
  // Profil d entreprise et aide-memoire fiscal : sans le profil, la fenetre
  // refuse de composer les formulaires — et il n y avait plus ou le saisir.
  'impot:profil', 'impot:profil:ecrire', 'impot:memo',
  // Patrons de publication : promis << au palier 5 >>, jamais portes.
  'patrons:liste', 'patrons:ecrire', 'patrons:basculer', 'patrons:supprimer', 'patrons:apercu',
  // Generateur d agencement : la fenetre y renvoyait, l ecran n existait plus.
  'reco:agencement', 'reco:agencement:publier', 'reco:creer', 'reco:editer',
  // Creer / modifier une campagne et une chaine : la fenetre savait tout faire
  // SAUF en creer une. nl:modele charge un gabarit, nl:apercu batit le courriel
  // COMPLET (en-tete, pied, desabonnement) que la fenetre ne saurait pas refaire.
  'campagnes:form', 'campagnes:ecrire', 'chaines:form', 'chaines:ecrire',
  /* Le repli d un panneau, memorise dans le PROFIL. Generique : une fenetre
     chargee en data:text/html ne peut rien retenir elle-meme (localStorage y
     leve SecurityError), donc chaque panneau repliable passe par ici. */
  'ui:repli',
  'nl:modele', 'nl:apercu',
  /* L editeur par blocs de la fenetre Campagnes (3.53.0). ⚠ La mise en page du
     courriel reste cote site : la fenetre envoie des BLOCS et recoit du HTML. */
  'nl:blocsCatalogue', 'nl:blocsHtml', 'nl:iaRediger', 'nl:iaEtat',
  'nl:epingleDonnees', 'nl:iaEpingle', 'nl:epingleRendu', 'nl:publicationCourriel', 'nl:epingleNoter',
  // Segments d envoi composables : le menu << Segment >> d une campagne lisait
  // deux entrees ECRITES EN DUR. segments:apercu compte SANS enregistrer, pour
  // voir la portee d une recette pendant qu on l ecrit.
  'segments:donnees', 'segments:apercu', 'segments:ecrire', 'segments:supprimer',
  // Le verdict de lisibilite d un code-barres, AVANT d imprimer. Le garde-fou
  // existait deja mais parlait par une bulle de la fenetre PRINCIPALE, donc
  // invisible d ici : des etiquettes qui ne se scannent pas partaient sans
  // que personne ne voie rien (vecu a l entrepot).
  'etiquettes:lisibilite',
  /* La PLANCHE D ESSAI : trois codes choisis autour de la limite de lisibilite
     du poste. Elle COMPOSE, elle n imprime pas — l impression reste
     `stock:etiquettes`, et c est voulu : une seule voie qui imprime. */
  'etiquettes:planche',
  // Le cadenas SUR LA LIGNE d une liste (#22). Sonde toutes les ~3 s, pour
  // qu un collegue voie qu une fiche est prise SANS avoir a l ouvrir.
  'verrous:liste',
  /* PRESENCE DU PERSONNEL (2026-09-09) — sa demande : << voir les connectes ·
     deconnecter a distance · envoyer un message >>, pour l’administrateur général
     seulement.
     ⚠⚠ CES TROIS-CI SONT DANS OPS_PONT, CONTRAIREMENT AUX ANCIENNES OPERATIONS
     DU VEILLEUR — et la difference tient a une seule chose : elles touchent aux
     DONNEES et a la SESSION du site. Les reglages du veilleur vivaient sur le
     poste (un jeton chiffre, une entree de registre) et avaient donc leur canal
     propre, pour que le secret ne traverse pas la page. Ici, il n y a aucun
     secret a proteger : on lit la table des sessions et on ecrit un message.
     C est exactement le terrain du pont.
     ⚠ `presence:deconnecter` COUPE LA SESSION DE QUELQU UN D AUTRE et
     `presence:message` AFFICHE QUELQUE CHOSE SUR SON ECRAN : les deux seules
     operations de ce pont dont l effet visible est chez une tierce personne. Le
     role est verifie au SERVEUR (turso-proxy.php), journalise, et aucun jeton de
     session ne revient au poste — on deconnecte par identifiant de compte. */
  /* Le mode << usage exclusif >> (sa demande du 2026-09-09) vit dans la meme
     fenetre que la presence : voir son commentaire dans admin.js. */
  'maintenance:etat', 'maintenance:ecrire', 'maintenance:ouvrir',
  /* #57 — la connexion native. ⚠ CES DIX OPS S EXÉCUTENT SANS SESSION, et
     c est leur métier de la créer : le garde `_session()` de pont.js est
     volontairement absent côté page. Voir le bloc au-dessus de leurs
     définitions dans `assets/js/pont.js`. */
  'connexion:contexte', 'connexion:captcha', 'connexion:entrer', 'connexion:mfa',
  'connexion:mfaAbandon', 'connexion:oubli', 'connexion:nip', 'connexion:maintenance',
  'connexion:ecranWeb', 'connexion:ouvrir',
  /* La suite du parcours, portée dans la même fenêtre (sa demande du 2026-09-10) :
     configuration du code à six chiffres, changement de mot de passe imposé,
     questions de sécurité. ⚠ Elles n'ont pas de garde de session non plus. */
  'connexion:mfaConfig', 'connexion:mfaConfigConfirmer',
  'connexion:cle', 'connexion:cleEntrer', 'connexion:cleAjouter', 'connexion:cleDecliner',
  'connexion:mdpDonnees', 'connexion:mdpEcrire',
  'connexion:questionsDonnees', 'connexion:questionsEcrire',
  'presence:liste', 'presence:deconnecter', 'presence:message',
  // Les quatre derniers trous fonctionnels de l audit (#6) : le REPERTOIRE de
  // grossistes (ajout en un clic) et la SUPPRESSION d une demande de retour
  // terminee, qui n existaient nulle part dans l application.
  'repertoire:donnees', 'repertoire:ajouter',
  // L explorateur de photos du Studio (#28) : la meme phototheque, filtrable.
  'studio:explorer', 'explorateur:ouvrir',
  /* Les VIGNETTES de cette phototheque (#143). ⚠ SEPAREE de studio:explorer, et
     c est le point : la ligne ne porte une adresse que si la photo est rangee
     sur le reseau. Une photo importee vit en data: URL, donc la case restait sur
     << en cours... >> pour toujours. On demande les images des cases AFFICHEES,
     par petits paquets, plutot que de les coudre a chaque page de 500 lignes. */
  'studio:vignettes',
  // Retirer de la liste un lien PERIME (#30). ⚠ Le journal de ses acces RESTE :
  // on supprime la cle, pas la memoire de ce qu elle a fait.
  'liens:supprimer',
  // Le panier partage entre l explorateur et le Studio (#32) : l un CHOISIT,
  // l autre DECIDE. Deux fenetres natives ne peuvent pas se parler.
  'panier:poser', 'panier:lire', 'panier:vider',
  // Le moteur de LOTS (#27). ⚠ lots:etat est sondee par TOUTES les fenetres —
  // c est elle qui alimente le bandeau qui suit la personne d un module a
  // l autre. Elle doit rester legere : des compteurs, jamais des images.
  'lots:etat', 'lots:creer', 'lots:agir',
  'retour:supprimerApercu', 'retour:supprimerEcrire',
  // Creer et modifier un sondage : la fenetre y renvoyait, l ecran etait mort.
  'fidelisation:sondage:form', 'fidelisation:sondage:ecrire',
  'listenoire:donnees', 'listenoire:ajouter', 'listenoire:retirer', 'adresse:suggerer',
  'profil:donnees', 'profil:motdepasse', 'profil:questions',
  // Son prénom et son nom (2026-11-28) : SA fiche seulement — le cœur relit la session, le serveur revérifie.
  'profil:nom',
  // Ses clés d'identification, une par poste (2026-10-19).
  'profil:cleAjouter', 'profil:cleRetirer', 'profil:cleRenommer',
  'sociaux:liste', 'sociaux:publier', 'sociaux:publierTout', 'sociaux:ignorer', 'sociaux:planifier', 'sociaux:replanifier', 'sociaux:retenir', 'sociaux:liens', 'sociaux:stats', 'sociaux:recyclage', 'sociaux:moments', 'sociaux:miseEnScene', 'sociaux:videoLancer', 'sociaux:videoEtat', 'sociaux:videoDonnees',
  'sociaux:viderHistorique',
  // Fidelisation (fenetre Fidelisation, 1.71.0). La LISTE attend la
  // resynchronisation : un taux de reponse perime est un chiffre FAUX.
  'fidelisation:liste', 'fidelisation:sondage', 'fidelisation:supprimerSondage',
  'fidelisation:supprimerInvite', 'fidelisation:viderInvites', 'fidelisation:notification',
  // Le programme de points (2026-10-06) : réglages, soldes, ajustement manuel (le serveur décide).
  'fidelisation:points', 'fidelisation:points:ecrire', 'fidelisation:points:ajuster',
  // Le programme Ambassadrices (2026-10-07) : réglages, ambassadrices, candidatures, bilan et versement.
  'fidelisation:amb:donnees', 'fidelisation:amb:reglages', 'fidelisation:amb:ecrire',
  'fidelisation:amb:demande', 'fidelisation:amb:verser',
  // Le parrainage et les paliers de fidélité (2026-10-07) : réglages, bilan et versement (le serveur décide).
  'fidelisation:par:donnees', 'fidelisation:par:reglages', 'fidelisation:par:verser',
  'fidelisation:pal:donnees', 'fidelisation:pal:reglages',
  // Recommandations (fenetre Recommandations, 1.72.0) : l ORDRE des regles
  // decide de ce que la cliente voit en premier sur une fiche.
  'reco:liste', 'reco:stats', 'reco:basculer', 'reco:deplacer', 'reco:supprimer',
  'reco:restaurer', 'reco:liaisons', 'reco:viderLiaisons',
  // Recherches sans resultat (fenetre Recherches, 1.73.0) : chaque ligne est
  // une vente manquee.
  'recherches:liste', 'recherches:retirer', 'recherches:vider',
  /* Transferts de stock entre entrepots (fenetre Transferts, 4.9.0). Un
     transfert deplace de la marchandise REELLE : les trois ecritures exigent
     inventory:edit cote pont, et un ecart parti/recu y devient une perte
     inscrite au journal. */
  'transfert:donnees', 'transfert:candidats',
  'transfert:partir', 'transfert:recevoir', 'transfert:annuler',
  /* Images des produits (fenetre Images, 4.13.0). `images:migrer` EFFACE une
     donnee (l image collee dans la fiche) en la remplacant par une adresse :
     products:edit cote pont, et le coeur ne remplace qu apres avoir RELU
     l objet depose. */
  'images:etat', 'images:migrer',
  /* Erreurs JavaScript des clientes (onglet des Journaux, 4.12.0). La LECTURE
     passe par journal:donnees ; ces deux-ci sont les gestes. */
  'journal:jsErreursVues', 'journal:jsErreursPurger',
  // Abonnes de l infolettre (fenetre Abonnes, 1.74.0). La LISTE attend la
  // resynchronisation : une liste d envoi perimee, c est un client qui ne
  // recoit rien ou qui recoit malgre son refus.
  'abonnes:liste', 'abonnes:ajouter', 'abonnes:basculer', 'abonnes:supprimer',
  'abonnes:importer',
  // Journal d envoi (fenetre Journal, 1.75.0) : la seule piece qui reponde a
  // << je n ai jamais recu votre courriel >>.
  'journal:liste', 'journal:vider',
  // Campagnes et chaines (fenetre Campagnes, 2.1.0). ⚠ DE VRAIS COURRIELS :
  // << envoyer >> part vers toute la liste, << traiter >> envoie les etapes
  // echues de toutes les chaines. Les deux sont armes en deux clics.
  'campagnes:liste', 'campagnes:envoyer', 'campagnes:supprimer', 'campagnes:dupliquer', 'campagnes:stats',
  // (lot M, 2026-10-20) Renvoyer les seuls echecs d une campagne : remis dans la file d envoi du SERVEUR.
  'campagnes:renvoyer-echecs',
  'chaines:liste', 'chaines:basculer', 'chaines:supprimer', 'chaines:traiter',
  // Statistiques distantes (fenetre Statistiques, 2.2.0). ⚠ Elles ne lisent PAS
  // la base : la fenetre principale interroge Google et Twilio par le reseau.
  'stats:ga', 'stats:telephonie',
  // Photothèque (fenetre Photos, 2.3.0). ⚠ C EST UN ECRAN D IMPORT : ce qui
  // entre par 'photos:importer' est compresse, depose dans le stockage et
  // conserve par le SITE — la fenetre ne fait que lire un fichier. Et
  // 'photos:attacher' ECRIT SUR UNE FICHE PRODUIT : c est ce que la boutique
  // affichera, d ou un second droit exige cote site.
  'photos:donnees', 'photos:importer', 'photos:isoler', 'photos:fond',
  'photos:attacher', 'photos:produits', 'photos:supprimer', 'photos:vider', 'photos:rattraper', 'photos:rattraper',
  // (2026-11-28) plusieurs photos d un coup : un aller-retour par tranche (au plus 200, le site decoupe en 50)
  'photos:supprimerLot',
  'photos:usb', 'photos:enregistrer',
  // Traitements nommes (detourage, mannequin retire, porte par un mannequin)
  // et le meme geste sur un LOT.
  'photos:traiter', 'photos:lot', 'photos:renommer', 'photos:fraisEtat',
  // Retour en arriere (lot 3e du #29) : une photo, ou toute une selection.
  // ⚠ Aucun appel a un modele, aucun credit — on repointe des adresses R2.
  'photos:annuler', 'photos:annulerLot',
  // Porter le resultat jusqu a la FICHE PRODUIT (lot 3f du #29).
  // ⚠ Jamais automatique : c est une mise EN VITRINE.
  'photos:appliquer', 'photos:appliquerLot',
  'photos:apercu',
  // Retirer le fond uni du CATALOGUE (2026-10-06) : apercu avant / apres, puis
  // seules les photos cochees remplacent celles des fiches (originales gardees).
  'photos:fondApercu', 'photos:fondAppliquer',
  // L assistant de traitement en lot : lire une source SANS importer, montrer,
  // importer ce qui est choisi, puis traiter — chaine imposee par le coeur.
  'lot:sources', 'lot:vignette', 'lot:importer', 'lot:traiter',
  // L historique des lots : ce qui est entre, par quelle porte, et de quoi le
  // defaire d un geste.
  'lot:liste', 'lot:jeter', 'lot:ouvrir', 'lot:clore', 'photos:toutes', 'photos:pivoter', 'photos:ranger', 'photos:espace',
  // Le suivi de consommation Fal.ai (lecture seule).
  'fal:suivi', 'fal:ouvrir', 'photoroom:compte',
  // Configuration en fenêtres natives (palier 5) — 1er onglet : Heures d'ouverture.
  'config:heures:donnees', 'config:heures:ecrire',
  'config:footer:donnees', 'config:footer:ecrire',
  'config:apparence:donnees', 'config:apparence:ecrire',
  'config:marque:donnees', 'config:marque:ecrire', 'config:marque:reinit', 'config:marque:jeu', 'config:marque:fichier',
  'config:icones:donnees', 'config:icones:ajouter', 'config:icones:supprimer',
  'config:icones:ico', 'config:icones:convertir',
  'config:conformite:donnees', 'config:conformite:ecrire',
  'paiements:compte',
  'config:taxes:donnees', 'config:taxes:ecrire', 'config:taxes:reinit',
  'config:taxes:reference', 'config:taxes:revision',
  'config:paiements:donnees', 'config:paiements:ecrire', 'config:paiements:options', 'config:boutique:maint', 'config:boutique:maintEcrire',
  'config:paiements:mode', 'config:paiements:tester',
  // Cles API (fenetre Cles, 2.34.0) — dernier onglet de << Paiement & taxes >>.
  // ⚠ AUCUNE CLE NE TRAVERSE LE PONT : << donnees >> ne rend que l existence et
  // les 4 derniers caracteres. << retirer >> est le geste explicite de retrait.
  'config:cles:donnees', 'config:cles:ecrire', 'config:cles:retirer',
  // Configuration de la livraison (fenetre Livraison, 2.37.0) — pas de secret.
  'config:livraison:donnees', 'config:livraison:ecrire',
  // Les pays desservis, dans la meme fenetre que la livraison.
  'config:pays:donnees', 'config:pays:relire', 'config:pays:exclure',
  'config:retours:donnees', 'config:retours:ecrire',
  // La cabine d essayage dans l administration (2026-10-30) : reglages, fonds.
  'cabine:reglages', 'cabine:reglages:ecrire', 'cabine:fond:deposer', 'cabine:articles',
  'config:nav:donnees', 'config:nav:ecrire', 'config:nav:reinit',
  // Transporteurs (fenetre Transporteurs, 2.39.0) — ⚠ secrets + filet
  // carriers_fetch_full : donnees/ecrire peuvent RECHARGER la config depuis le
  // nuage (reseau), d ou des plafonds larges.
  'config:transporteurs:donnees', 'config:transporteurs:ecrire', 'config:transporteurs:reessayer',
  'config:transporteurs:tester',
  // Automatisations (fenetre Automations, 2.40.0) — pas de secret.
  'config:automations:donnees', 'config:automations:email', 'config:automations:stats',
  'config:telephonie:donnees', 'config:telephonie:ecrire', 'config:telephonie:bloquer', 'config:telephonie:debloquer',
  'tel:resume', 'tel:ia:journal', 'tel:sms:envoyer', 'tel:sms:lu', 'tel:sms:suppr', 'tel:sms:page', 'tel:vm:lu', 'tel:vm:suppr',
  'config:modeles:donnees', 'config:modeles:ecrire', 'config:modeles:retirer',
  // Bibliotheque de MANNEQUINS de l habillage IA (2026-08-20, meme fenetre que
  // les modeles par vue). Portage AVANT retrait : produit:modeles la LISAIT
  // deja, rien ne pouvait l alimenter hors de l ecran web de l editeur produit.
  'config:mannequins:donnees', 'config:mannequins:ajouter', 'config:mannequins:retirer',
  'config:gabarits:donnees', 'config:gabarits:ecrire', 'config:gabarits:copier',
  'config:gabarits:supprimer', 'config:gabarits:attributions', 'config:gabarits:gifApercu',
  'config:logotheque:donnees', 'config:logotheque:ajouter', 'config:logotheque:renommer', 'config:logotheque:retirer',
  'config:analytics:donnees', 'config:analytics:ecrire',
  'config:bd:donnees', 'config:bd:tester', 'config:bd:pousser', 'config:bd:restaurer', 'config:bd:migrer', 'config:bd:stockage', 'config:bt:acces', 'config:bt:accesEcrire', 'config:bt:copie', 'config:bt:journal', 'config:bt:sync', 'config:bt:verrou',
  'config:accueil:donnees', 'config:accueil:ecrire', 'config:accueil:reinit', 'config:saisons:deposer',
  'config:lancement:donnees', 'config:lancement:basculer',
  // Liste VIP du prelancement (carte de la fenetre Mode lancement, 2026-10-07).
  'config:vip:donnees', 'config:vip:ecrire', 'config:vip:envoyer',
  // Pages du site (fenetre Pages, 2.61.0, #5, etape 5a) — editeurs structures.
  'pages:donnees', 'pages:faq:ecrire', 'pages:contact:ecrire', 'pages:sizes:ecrire',
  'pages:vedette:ajouter', 'pages:vedette:retirer', 'pages:footer', 'pages:custom:footer',
  'pages:custom:supprimer', 'pages:inbox', 'pages:inbox:supprimer', 'pages:inbox:vider',
  'pages:politique:ecrire', 'pages:politique:apercu',
  // Pages personnalisees : contenu a l editeur riche (2.63.0, #5, etape 5c).
  'pages:custom:donnees', 'pages:custom:ecrire',
  // Securite (fenetre Accès Utilisateurs, 2.65.0, #6 Lot A) — lecture des comptes
  // + reglages (politique mdp, inactivite, verrouillage session, restriction geo).
  'securite:donnees', 'securite:pwpolicy:ecrire', 'securite:inactivite:ecrire',
  'securite:geo:ecrire', 'securite:geo:malocalisation',
  'securite:verif:staff', 'securite:verif:client',
  // Gestion des comptes (2.66.0, #6 Lot B1) — creation/edition + permissions +
  // suppression + invitation. Le MFA reste au repli web jusqu au Lot B2.
  'securite:form', 'securite:compte:ecrire', 'securite:compte:supprimer',
  /* ⚠ #110, 2026-09-14 : basculer l'état d'un compte depuis le clic droit. Il ne
     remplace PAS `securite:compte:ecrire` — celui-là reconstruit la fiche depuis
     sa charge utile, et la ligne de la liste ne porte ni les noms séparés ni les
     permissions. L'y câbler aurait effacé les droits personnalisés en silence. */
  'securite:compte:actif', 'securite:compte:invitation',
  // MFA (2.67.0, #6 Lot B2) — activation TOTP, exemption, desactivation.
  'securite:mfa:etat', 'securite:mfa:init', 'securite:mfa:confirmer', 'securite:mfa:exempter', 'securite:mfa:desactiver',
  'securite:mfa:reinit', 'securite:mfa:sessions', 'securite:mfa:clesRetirer', 'securite:mfa:cleReproposer',
  // Journaux (2.68.0, #7 Lot 7a) — acces / automatisations / impressions / verrous.
  'journal:donnees', 'journal:verrous', 'journal:purger:acces', 'journal:purger:prints',
  'journal:stats', 'journal:deverrouiller', 'journal:deverrouiller:tout',
  'journal:export:acces', 'journal:export:prints',
  /* Les automatisations ont leur purge et leur export A ELLES (4.58.0). Avant,
     l onglet Automatisations appelait les ops << acces >> : son export rendait
     tout le journal (courriels, IP, ville du personnel) et sa purge annoncait
     le total de TOUT le journal sur un onglet qui montre trente lignes. */
  'journal:purger:auto', 'journal:export:auto',
  // Le GARDIEN (7.5.0, 2026-10-08) : administrateur général, verifie au coeur ET au serveur.
  'gardien:etat', 'gardien:deverrouiller', 'gardien:regler', 'gardien:panique', 'gardien:restaurer',
  // Recherche inter-journaux (2.69.0, #7 Lot 7c).
  'journal:recherche',
  // SMS dans les journaux (2.72.0, #7 Lot 7b-2). Comptable reutilise liens:journal.
  'journal:sms',
  'journal:appels',
  'journal:actions',   // le suivi des actions du personnel (2026-12-28) : administrateur général, revérifié au serveur
  // Incidents de securite (fenetre Incidents, 2.75.0, #26) — registre Loi 25.
  'incidents:donnees', 'incidents:ecrire', 'incidents:supprimer',
  // Sauvegarde & restauration (fenetre Sauvegarde, 2.76.0, #27) — backup.php.
  'sauvegarde:donnees', 'sauvegarde:creer', 'sauvegarde:telecharger',
  /* OU EN EST LA SAUVEGARDE (2026-09-09) : sondage court, appele PENDANT que
     'sauvegarde:creer' est encore en vol. Deux operations du pont en parallele,
     ce qui est licite — chaque invocation est independante. */
  'sauvegarde:progres',
  /* Le test d integrite avant restauration (sa demande du 2026-09-09). Il lit et
     dechiffre la sauvegarde : quelques secondes, jamais plus. */
  'sauvegarde:integrite',
  'sauvegarde:restaurer', 'sauvegarde:supprimer', 'sauvegarde:purger',
  // Demenagement des photos vers photos.sandriza.com (2026-10-28) : compter, puis appliquer.
  'sauvegarde:photosAdresse',
  // Studio virtuel (fenetre Studio, 2.35.0) — mise en scene Photoroom guidee.
  // ⚠ 'studio:traiter' peut enchainer 2-3 appels Photoroom (fantome + decor +
  // agrandissement), chacun long : le plafond de temps est large.
  'studio:presets', 'studio:compte', 'studio:traiter',
  // Plafond de depense (lot 2 du #29) : 'studio:estimer' chiffre un lot AVANT de
  // le lancer, 'fal:plafondPoser' ecrit la limite mensuelle. ⚠ Les deux relais
  // d image (Photoroom et fal.ai) partagent UN SEUL plafond : un plafond par
  // relais ne plafonnerait rien, la depense passerait par l autre porte.
  'studio:estimer', 'fal:plafondPoser',
  // Studio ↔ photothèque : lister pour choisir, ouvrir depuis la photothèque,
  // enregistrer le résultat (import → dépôt R2).
  'studio:phototheque', 'studio:ouvrir', 'studio:enregistrer', 'studio:recadrerExistants',
  // Le Studio rattaché au produit (2026-10-19) : recherche, contexte de l'assistant, teinte, placement, boîte aux lettres.
  'studio:produits', 'studio:produit', 'studio:ouvrirPour', 'studio:contexte', 'studio:teinte', 'studio:harmoniser',
  'studio:placer', 'studio:retours', 'studio:retourPris', 'studio:lierProvisoire',
  // La cabine d essayage dans l editeur d article (2026-10-30) : le tableau des couts du serveur, un essayage
  // (PAYANT, sous les barrieres de tnb-proxy.php), et le suivi d une generation lancee.
  'cabine:etat', 'cabine:attester', 'cabine:essayer', 'cabine:suivre', 'cabine:rejeter', 'cabine:calquer', 'cabine:rafraichir',
  /* ⚠⚠ studio:modeles, studio:modeleGenerer et studio:modelesVider ONT ETE
     RETIREES (3.50.0, a sa demande). ⚠ SANS GUILLEMETS DANS CE COMMENTAIRE, ET
     C EST OBLIGATOIRE : le controle de parite extrait les chaines CITEES de ce
     bloc, commentaires compris — les nommer entre apostrophes les ferait compter
     comme encore declarees, et la parite echouerait sur un produit sain.
     Elles servaient la galerie des seize
     portraits de mannequins, disparue de l ecran le 2026-08-12 : la machinerie
     etait restee injoignable derriere des boutons que plus rien ne dessinait.
     Les seize images de R2 sont effacees par un menage unique (_purgerPortraits
     dans pont.js) — il fallait le faire AVANT de jeter le code qui savait ou
     elles etaient : personne ne balaie 'divers/'. */
  // Le filigrane (lot 3c) : la liste des logos EN PIXELS, et le collage lui-même.
  'studio:logos', 'studio:filigraner',
  // Les recettes de mise en scene (lot 3d) : une commande entiere rangee sous un
  // nom. ⚠ Aucune image n y entre — ni la photo de depart, ni la photo
  // d interieur du fantome, qui appartient a UN vetement.
  'studio:recettes', 'studio:recetteEnregistrer', 'studio:recetteRetirer',
  // Centre d impression (fenetre Promo, 2.4.0). ⚠ PATRON << FENETRE PILOTE >> :
  // le rendu est un CANEVAS, il ne peut vivre que dans la fenetre principale
  // (seule a pouvoir relire une image du stockage sans teindre le canevas, et
  // seule a parler au programme d impression). La fenetre recoit des images
  // deja rendues et commande. ⚠ 'promo:lot' imprime UN lot de 25 : c est la
  // fenetre qui boucle, ce qui donne la progression ET l arret.
  'promo:donnees', 'promo:apercu', 'promo:imprimante', 'promo:calibration',
  'promo:calibrer', 'promo:lot', 'promo:dupliquer', 'promo:supprimer',
  'promo:formatEcrire', 'promo:formatSupprimer', 'promo:nouveau',
  'promo:editeur', 'promo:planche',
  // ⚠ L EDITEUR VISUEL EN FENETRE NATIVE : le MODELE voyage, le RENDU reste.
  // 'promo:modeleLire' rend la structure (geometrie en pourcentages) ET l image
  // deja peinte par la fenetre principale ; 'promo:modeleEcrire' renvoie le
  // modele modifie. La fenetre native ne peint pas : elle n a pas l origine du
  // site, et un canevas teint ne se relit plus — donc plus d apercu ni d impression.
  'promo:modeleLire', 'promo:modeleEcrire',
  // 'promo:elementModele' rend un ELEMENT NEUF, defauts compris : la fenetre
  // n en recopie aucun, ils vivent dans un seul depot. 'promo:logos' rend la
  // logotheque avec, pour chaque image, SON ADRESSE (ce qui s ecrit au modele)
  // ET une vignette 'data:' (ce qui s affiche ici, faute d origine du site).
  'promo:elementModele', 'promo:logos',
  // 'promo:modeleApercu' PEINT un modele qui n est pas encore enregistre : sans
  // lui, ajouter un element ou changer le fond ne produisait aucun retour a l
  // ecran, puisque la fenetre ne peint rien. Il n ECRIT rien.
  'promo:modeleApercu',
  // 'promo:redimensionner' est la SEULE porte qui touche w et h : 'modeleEcrire'
  // les refuse a dessein, pour qu une fenetre un peu ancienne ne reecrive pas
  // des dimensions lues avant un changement. 'promo:reglages' rend les listes de
  // l inspecteur (polices que le peintre sait rendre, teintes) — les recopier
  // ici aurait propose un jour une police qui sort en Arial.
  'promo:redimensionner', 'promo:reglages',
  // Depenses d entreprise (fenetre Depenses, 2.5.0) — premier ecran du palier 5.
  // ⚠ 'depenses:facture' LIT une facture par le service d IA : la cle, pdf.js, le
  // canevas et le taux de change restent au site. La fenetre envoie un fichier et
  // recoit des champs — rien n est enregistre sans confirmation.
  'depenses:donnees', 'depenses:ouvrir', 'depenses:aOuvrir', 'depenses:lire', 'depenses:taxes',
  'depenses:enregistrer',
  'depenses:supprimer', 'depenses:recu', 'depenses:recuOuvrir', 'depenses:facture',
  // Le BROUILLON : rien de ce qui est saisi ne doit pouvoir disparaitre, quelle
  // que soit la maniere dont la fenetre se ferme (meme patron que l assistant
  // Produit). Le recu voyage avec.
  'depenses:brouillonLire', 'depenses:brouillonEcrire', 'depenses:brouillonJeter',
  // L ANNUAIRE des fournisseurs : visible, modifiable, et VERROUILLE pendant
  // qu on le corrige (portee expense_vendors, meme mecanisme que les fiches).
  'depenses:annuaire', 'depenses:annuaireEcrire', 'depenses:annuaireRetirer',
  // Convertir les montants SAISIS depuis le dollar US, au taux de la date de
  // la depense : la conversion n avait lieu qu a la lecture d une facture.
  'depenses:convertir',
  // Remboursements et credits (fenetre Remboursements, 2.7.0). ⚠ ECRAN DE
  // CONSULTATION : rembourser engage de l argent et se fait depuis la COMMANDE,
  // dans la fenetre Remboursement qui porte deja toutes les gardes.
  'remboursements:liste', 'remboursements:ouvrir',
  // Fiscalite et impot (fenetre Impot, 2.8.0). ⚠ PATRON << FENETRE PILOTE >> :
  // les documents fiscaux sont des IMPRIMES composes par le site — les
  // redessiner ici voudrait dire les ecrire deux fois, et deux formulaires
  // fiscaux qui divergent, c est une declaration fausse.
  'impot:donnees', 'impot:document',
  // Rapports comptables et budget (fenetre Comptabilite, #116 phase 1).
  // ⚠ LA FENETRE NE CALCULE RIEN : une seule porte de lecture, qui rend les
  // resultats, la comparaison pluriannuelle, le budget et ses ecarts d un coup.
  // Deux portes pour la meme donnee, ce sont deux reponses qui divergent.
  'compta:donnees', 'compta:budgetEcrire', 'compta:coutsIa',
  // Cloture d un exercice (7.66.0 du site) : lire les exercices clos, clore ou
  // rouvrir. L’administrateur général est revérifié AU SERVEUR (op compta_cloturer).
  'compta:cloturesDonnees', 'compta:cloturer',
  // Livre de comptes en partie double (fenetre Livre, #128 phase 2).
  // ⚠ LA FENETRE NE CALCULE RIEN NON PLUS : une seule porte de lecture, qui rend
  // le journal, le grand livre, la balance, le bilan ET le rapprochement avec le
  // moteur des rapports. Deux portes pour la meme donnee, ce sont deux reponses
  // qui divergent — et sur un livre de comptes, elles divergeraient en silence.
  // ⚠⚠ ELLE SE NOMME <<livreDonnees>> ET PAS <<livre>> : l etape 2 du verificateur
  // du site repere les ops de LECTURE par leur nom (/(liste|donnees|etat|stats)$/).
  // Baptisee <<compta:livre>>, cette porte n aurait ete exercee par RIEN.
  'compta:livreDonnees', 'compta:ecritureAjouter', 'compta:ecritureSupprimer',
  // L imprime du livre : journal, grand livre, balance, bilan.
  // ⚠ LA FENETRE COMMANDE, ELLE NE COMPOSE PAS. Le document est bati et ouvert
  // par la fenetre principale — meme patron que `impot:document`. Le redessiner
  // ici, ce serait l ecrire deux fois, et deux versions d un livre de comptes
  // qui divergent, c est un document qu on remet a un comptable et qui ment.
  'compta:livreDocument',
  // Registre des deplacements et des vehicules (fenetre Vehicules, 2026-10-02).
  // ⚠ UNE SEULE PORTE DE LECTURE, qui rend le registre, les odometres, les
  // depenses de vehicule ET le bilan fiscal d un coup : la part d affaires est
  // calculee par le site (Vehicules.bilanCoeur), jamais par la fenetre.
  // ⚠ Elle se nomme <<donnees>> pour la meme raison que <<livreDonnees>> : l etape
  // 2 du verificateur du site repere les ops de LECTURE par leur nom.
  'vehicules:donnees', 'vehicules:ecrire', 'vehicules:odometre', 'vehicules:supprimer',
  'vehicules:deplacement', 'vehicules:deplacementOter', 'vehicules:changement',
  // La DPA demandee d une annee : moins que le maximum, ou retour au maximum.
  'vehicules:dpa',
  // Le calendrier (2026-11-18) : lecture seule, chaque source selon son droit (pont.js, calendrierMois).
  'calendrier:mois',
  // Les images de la boutique (2026-11-28) : manifeste images_cfg, dépôt R2 (pont.js, imagesDonnees…).
  // Les thèmes d'occasion (2026-11-28) : réglage occasions_cfg, publiable (pont.js, occasionsDonnees / occasionsEcrire).
  'occasions:donnees', 'occasions:ecrire',
  // Les grandes occasions (2026-11-28) : page de chaque fête, offres écrites en vraies promotions, annonce, bilan (pont.js).
  'grandesoccasions:donnees', 'grandesoccasions:chercher', 'grandesoccasions:ecrire', 'grandesoccasions:rapport', 'grandesoccasions:annoncer',
  'imagesboutique:donnees', 'imagesboutique:bannieres', 'imagesboutique:banniere', 'imagesboutique:remplacer', 'imagesboutique:retablir', 'imagesboutique:apercu', 'imagesboutique:collection', 'imagesboutique:lancer', 'imagesboutique:refaire', 'imagesboutique:pause', 'imagesboutique:animer', 'imagesboutique:ecrire', 'imagesboutique:revenir', 'imagesboutique:oublier',
  // La boîte de style (2026-11-23, lot 3) : la règle au serveur (lib-boite.php), le pont relaie.
  'boite:saison', 'boite:proposer', 'boite:composer', 'boite:valider', 'boite:devalider', 'boite:prelever', 'boite:reglages', 'boite:reglagesEcrire', 'boite:produits',
  // La liste des marques et modeles d une annee, demandee a la NHTSA (vPIC).
  'vehicules:catalogue',
  // Atelier de creation (2026-10-16) : les modeles de vetements. ⚠ `atelier:donnees` est l op de
  // LECTURE (nom repere par l etape 2 du verificateur du site) ; `atelier:apercu` trace sans ecrire.
  'atelier:donnees', 'atelier:apercu', 'atelier:modele', 'atelier:produits', 'atelier:analyser', 'atelier:preparer', 'atelier:graduer', 'atelier:egaliser', 'atelier:restaurer', 'atelier:exporter', 'atelier:apercu3d', 'atelier:motifControler', 'atelier:motifExporter', 'atelier:motifImage', 'atelier:motifDetourer', 'atelier:depuisPhoto', 'atelier:croquis', 'atelier:verrou', 'atelier:envoyerFiche', 'atelier:vignette', 'atelier:rendrePhoto', 'atelier:renduPrix', 'atelier:renduTnb', 'atelier:renduResultat', 'atelier:modele3dPrix', 'atelier:modele3dLancer', 'atelier:ecrire', 'atelier:dupliquer', 'atelier:supprimer',
  // Analyses de fibres et etiquettes thermocollantes (2026-10-25). ⚠ `fibres:donnees` est l op de
  // LECTURE ; `fibres:apercu` et `fibres:planche` composent sans ecrire ; `fibres:analyser` porte les photos.
  'fibres:donnees', 'fibres:produits', 'fibres:apercu', 'fibres:analyser', 'fibres:ecrire', 'fibres:supprimer', 'fibres:imprimee', 'fibres:planche',
  // (2026-10-25) L étiquette temporaire (imprimante de codes-barres) et le scan d une étiquette d analyse.
  'fibres:etiquetteTemp', 'fibres:scanner', 'fibres:reserver',
  // Rappels (fenetre Rappels, 2026-10-02). ⚠ `rappels:etat` sert AUSSI au
  // processus principal : c est lui que src/rappels-notif.js interroge pour
  // les notifications de bureau, par la meme porte (executerOpSite).
  'rappels:donnees', 'rappels:etat', 'rappels:ecrire', 'rappels:modele',
  'rappels:fait', 'rappels:reporter', 'rappels:supprimer',
  // Objectifs et défis de vente (fenetre Objectifs, 2026-11-20). `objectifs:etat` sert aussi au tableau de bord.
  'objectifs:donnees', 'objectifs:etat', 'objectifs:ecrire', 'objectifs:supprimer',
  // Employés et paie (fenetre Employes, 2026-11-22) ; `employes:pointer` et `monEtat` servent aussi a la caisse.
  'employes:donnees', 'employes:paie', 'employes:paieCsv', 'employes:periode', 'employes:fiche', 'employes:reglages', 'employes:quart', 'employes:quartSupprimer', 'employes:copierSemaine', 'employes:pointage', 'employes:pointageSupprimer', 'employes:monEtat', 'employes:pointer',
  // (2026-11-23, refonte piste A) taux daté, congés, approbation d'une période.
  'employes:taux', 'employes:conge', 'employes:congeSupprimer', 'employes:approuver', 'employes:rouvrir', 'employes:publier',
  'employes:demander', 'employes:demandeAnnuler', 'employes:mesDemandes', 'employes:demandeTraiter',
  'employes:politiques', 'employes:politiqueEcrire', 'employes:politiqueRetirer',
  'employes:dossier', 'employes:dossierEcrire', 'employes:dossierReveler',
  // (2026-11-28) Les employés sont choisis : un compte du personnel n'en est pas un d'office.
  'employes:ajouter', 'employes:retirer',
  'employes:docs', 'employes:docTeleverser', 'employes:docOuvrir', 'employes:docJournal', 'employes:docRetirer', 'employes:feuillets',
  // Relance des clients endormis (fenetre Relance, 2026-11-20). `relance:envoyer` passe par Resend (infolettre).
  'relance:donnees', 'relance:apercu', 'relance:envoyer', 'relance:reglages',
  // Fermeture de caisse (fenetre Fermeture, 2026-11-21) : journee de comptoir, tiroir, rapport Z.
  'fermeture:donnees', 'fermeture:fermer', 'fermeture:imprimer',
  // Tresorerie des 90 jours (fenetre Tresorerie, 2026-11-22) : projection du solde, reglages.
  'tresorerie:donnees', 'tresorerie:reglages',
  // Prevision des ventes (fenetre Prevision, 2026-11-22) : lecture ; « Passer la commande » ouvre le reappro.
  'prevision:donnees', 'prevision:reappro',
  // Un module renvoie vers ses réglages, déplacés dans Configuration › Modules (2026-11-22).
  'config:ouvrir',
  // Démarque intelligente (2026-11-22) : lecture, et création des promotions choisies.
  'demarque:donnees', 'demarque:appliquer',
  // L assistante d exploitation (2026-11-22) : une question (appel IA par le relais du site), un lien de la liste blanche.
  'assistante:demander', 'assistante:ouvrir',
  // La santé des données (2026-11-22) : le contrôle de nuit, relu ou relancé (lib-fiabilite.php, au serveur).
  'fiabilite:rapport', 'fiabilite:lancer',
  // Bons de commande fournisseurs (2026-10-27). ⚠ `bc:donnees` est l op de LECTURE ; `bc:voeu` lit (ou pose,
  // depuis l Inventaire) l onglet d ouverture.
  'bc:donnees', 'bc:propositions', 'bc:chercher', 'bc:ecrire', 'bc:creerGroupes', 'bc:envoyer',
  'bc:annuler', 'bc:clore', 'bc:recevoir', 'bc:imprimer', 'bc:voeu',
  'produit:apercu', 'produit:fonds', 'produit:detourer', 'produit:modeles', 'produit:photoIa',
  // Tableau de bord : lecture des chiffres, preference des tuiles, et le
  // clic d une tuile qui ouvre sa cible.
  'tableau:lire', 'tableau:soldes', 'tableau:tuiles', 'tableau:attention', 'tableau:ouvrir', 'tableau:verrous', 'tableau:etiquettesVu',
  // Le détail des commandes neuves, pour les annonces du veilleur (2026-10-12).
  'veilleur:annonces',
  // Le vœu d'ouverture de l'Inventaire (onglet ou filtre), posé par un lien du tableau de bord.
  'stock:voeu',
  // Derniere sauvegarde : lue A PART, car elle seule passe par le reseau (#25).
  'tableau:sauvegarde',
  // Variantes par couleur : teinte au CANEVAS par le site (une image, une
  // couleur par appel — la fenetre boucle), aucun service externe.
  'produit:teinter', 'produit:couleurDetecter',
  // La vue 360° générée (Product 360 de The New Black, 2026-10-18 — remplace l'aperçu 3D Hunyuan), les coûts par
  // article et le contrôle des marges (7.16.0).
  'generations:etat', 'generations:lancer3d', 'generations:rattraper', 'generations:agir', 'generations:ouvrir', 'generations:refaireCouleur', 'produit:photosVerrou', 'produit:couts', 'produit:videoLancer', 'produit:videoEtat', 'produit:videoOublier', 'produit:videoReessayer', 'produit:grosPlanZone', 'produit:grosPlan', 'produit:plier', 'produit:plierReprendre', 'produit:plierCadre', 'produit:plierPoser', 'produit:plierDe', 'produit:plierEtat', 'studio:verifierEnsemble', 'studio:decorDe', 'studio:fondBijou', 'studio:fondLier', 'produit:ensEtat', 'produit:ensPiece', 'produit:ensMontage', 'produit:ensPoser', 'produit:photoVerifier', 'produit:photoRefaire', 'produit:photoPoser', 'produit:photoRefuser', 'produit:photoAvance', 'marges:analyser', 'marges:appliquer',
  'commandes:preparer', 'commandes:expedier',
  // La file de préparation (2026-11-18) : la suivante choisie AU CLIC (prioritaires, verrous relus).
  'commandes:fileSuivante',
  // Retours. ⚠ retour:finaliser peut REMBOURSER (Square ou credit boutique) et
  // retour:enregistrer peut generer une etiquette FACTUREE : toute la regle vit
  // dans le site, le pont ne porte que des valeurs.
  'retour:lire', 'retour:enregistrer', 'retour:recu', 'retour:litige',
  'retour:finaliser', 'retour:pdf', 'retour:renvoyer',
  /* ⚠ retour:reprendreEtiquette N EST PAS retour:pdf. Le second ne rend qu un
     PDF DEJA STOCKE ; celui-ci va le RECHERCHER chez Postes Canada pour un envoi
     qui existe deja (cpShipmentId), sans le recreer. C est le seul recours quand
     le PDF local est perdu — et regenerer l etiquette commanderait un SECOND
     envoi facture. */
  'retour:reprendreEtiquette',
  // Remboursement. ⚠ remboursement:ecrire REMBOURSE (Square ou credit) : la
  // regle entiere vit dans le site, le pont ne porte que quantites et choix.
  'remboursement:lire', 'remboursement:totaux', 'remboursement:nip', 'remboursement:ecrire',
  // Fiche client. La regle (unicite du courriel, mot de passe par canal separe
  // et hache serveur, purge refusee des qu il existe une commande) vit dans le
  // site ; le pont ne porte que des valeurs.
  'client:lire', 'client:ecrire', 'client:etat', 'client:corbeille',
  // (2026-10-27) La note interne de la fiche client (customers:edit), rappelée dans la préparation.
  'client:note',
  'client:restaurer', 'client:purger', 'client:etatCompte',
]);

// ⚠ U+2028 et U+2029 sont des SAUTS DE LIGNE en JavaScript alors que
// `JSON.stringify` les laisse tels quels. Une valeur qui en contient couperait
// l'expression en deux et casserait l'appel — ou pire, ferait exécuter la suite
// hors du contexte prévu.
const litteralJs = (v) => JSON.stringify(v === undefined ? null : v)
  .replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

// Ouverture d une preparation depuis le site : c est lui qui sait quelle
// commande est selectionnee, la coquille ne fait que porter la fenetre.
ipcMain.handle('fenetre:commande', (e, id) => {
  const cle = 'commande-' + String(id || '').replace(/[^\w-]/g, '');
  /* ⚠⚠ UNE FENÊTRE DÉJÀ OUVERTE NE CHANGE PAS TOUTE SEULE D'ÉTAPE.
     `ouvrirNative` réutilise la fenêtre existante : restore + focus, rien de
     plus. Les boutons du site (« Préparer », « Vérifier », « Étiquette »)
     passent tous par ici avec la même clé — ils ne faisaient donc que la ramener
     au premier plan, figée sur l'écran d'avant, question du bon comprise.
     Signalé le 2026-08-07 : « je clique sur Vérifier et je n'arrive pas à la
     vérification, l'assistant se recharge et me repose la même question ».
     On demande donc à la page de SE REPLACER (`szRevenir` relit le statut et va
     à l'étape qu'il commande). ⚠ Seulement sur une fenêtre RÉUTILISÉE : une
     fenêtre neuve se place elle-même au chargement (`accueillir`), et lui
     injecter du script avant `did-finish-load` ne trouverait rien. */
  const _avant = fenetresNatives.get(cle);
  const _reutilisee = !!(_avant && !_avant.isDestroyed());
  const win = ouvrirNative(cle, TF('Préparation de commande'), () => pageCommande(String(id || '')),
    { width: 880, height: 700, minHeight: 520, maximiser: true });
  if (_reutilisee && win && !win.isDestroyed()) {
    win.webContents.executeJavaScript('window.szRevenir && window.szRevenir()', true).catch(() => {});
  } else if (win && !win.isDestroyed()) {
    /* ⚠ LE CHAMP DE SCAN REPREND LE CLAVIER À CHAQUE RETOUR DE LA FENÊTRE (2026-10-19) : on revient
       d'une autre application, de la barre des tâches, d'une boîte du système — le lecteur doit taper
       dans le champ, sans clic. La page décide (elle ne vole pas un vrai champ de saisie). */
    win.on('focus', () => {
      try { win.webContents.focus(); } catch {}
      win.webContents.executeJavaScript('window.szFocusScan && window.szFocusScan()', true).catch(() => {});
    });
  }
  return true;
});

/* Ouverture d une expedition depuis le site : c est lui qui sait quelle commande
   est selectionnee. Meme mecanique que la preparation de commande.
   ⚠ UNE FENETRE PAR COMMANDE (la cle porte l identifiant) : deux expeditions
   ouvertes en meme temps sur la meme commande, ce sont deux etiquettes facturees
   et deux courriels au client. */
ipcMain.handle('fenetre:expedition', (e, id) => {
  const cle = 'expedition-' + String(id || '').replace(/[^\w-]/g, '');
  ouvrirNative(cle, TF('Expédier une commande'), () => pageExpedition(String(id || '')),
    { width: 780, height: 720, minWidth: 620, minHeight: 520 });
  return true;
});

/* Ouverture d un retour depuis le site. ⚠ UNE FENETRE PAR DOSSIER, et sur une
   fenetre REUTILISEE on demande a la page de SE RELIRE (szRevenir) — la lecon de
   la preparation : restore + focus laisse l ecran d avant, donnees comprises. */
ipcMain.handle('fenetre:retour', (e, id) => {
  const cle = 'retour-' + String(id || '').replace(/[^\w-]/g, '');
  const _avant = fenetresNatives.get(cle);
  const _reutilisee = !!(_avant && !_avant.isDestroyed());
  const win = ouvrirNative(cle, TF('Demande de retour'), () => pageRetour(String(id || '')),
    { width: 860, height: 760, minWidth: 680, minHeight: 540 });
  if (_reutilisee && win && !win.isDestroyed()) {
    win.webContents.executeJavaScript('window.szRevenir && window.szRevenir()', true).catch(() => {});
  }
  return true;
});

/* Ouverture d un remboursement depuis le site. Une fenetre PAR commande ;
   reutilisee, elle SE RELIT (szRevenir) — l etat d avant pourrait porter des
   quantites perimees, et c est de l argent. */
ipcMain.handle('fenetre:remboursement', (e, id) => {
  const cle = 'remboursement-' + String(id || '').replace(/[^\w-]/g, '');
  const _avant = fenetresNatives.get(cle);
  const _reutilisee = !!(_avant && !_avant.isDestroyed());
  const win = ouvrirNative(cle, TF('Remboursement'), () => pageRemboursement(String(id || '')),
    { width: 760, height: 740, minWidth: 620, minHeight: 520 });
  if (_reutilisee && win && !win.isDestroyed()) {
    win.webContents.executeJavaScript('window.szRevenir && window.szRevenir()', true).catch(() => {});
  }
  return true;
});

/* Ouverture d une fiche client depuis le site. Une fenetre PAR client ;
   reutilisee, elle SE RELIT (szRevenir). */
ipcMain.handle('fenetre:produit', (e, id) => {
  const brut = String(id || '');
  // Sans identifiant, c'est le << Nouveau produit >> du menu : meme cle que lui,
  // pour ne pas ouvrir deux assistants vierges concurrents.
  const cle = brut ? 'produit-' + brut.replace(/[^\w-]/g, '') : 'produit';
  ouvrirNative(cle, brut ? TF('Produit') : TF('Nouveau produit'), () => pageProduit(brut),
    { width: 980, height: 860, minHeight: 520 });
  // Pas de szRevenir ici : l'assistant Produit ne sait pas encore se replacer.
  // Reutilisee, la fenetre revient simplement au premier plan.
  return true;
});

/* L EDITEUR VISUEL d un modele promotionnel — une fenetre PAR modele.
   ⚠⚠ C EST LA FENETRE QUI FERME LE DERNIER RENVOI VERS LE WEB. Le bouton
   << Editeur >> du Centre d impression appelait `promo:editeur`, qui faisait
   dessiner la section web dans la fenetre principale : c est ce fil, et lui
   seul, qui obligeait a garder tout le panneau d administration.
   ⚠ Le MODELE voyage, le RENDU reste : la fenetre recoit une structure plate
   (geometrie en pourcentages) et une image deja peinte par la fenetre
   principale, seule a posseder l origine du site. Elle ne peint rien. */
ipcMain.handle('fenetre:promoEditeur', (e, id) => {
  const brut = String(id || '');
  if (!brut) return false;
  const cle = 'promo-editeur-' + brut.replace(/[^\w-]/g, '');
  ouvrirNative(cle, TF('Editeur visuel'), () => pagePromoEditeur(brut),
    { width: 1120, height: 780, minHeight: 520 });
  return true;
});

/* (2026-11-22, sa demande : « des fenêtres détachées pour la création » — Recommandations) Une règle à créer ou modifier,
   une liaison à faire : LEUR fenêtre. Une fenêtre par élément ; rouvrir la même la ramène. L enregistrement relit la
   fenêtre Recommandations (voir reco:creer / reco:editer / reco:liaisons dans executerOpSite). */
ipcMain.handle('fenetre:recoForme', (e, id) => {
  const brut = String(id || '');
  if (!/^(regle|liaison):[\w-]{1,80}$/.test(brut)) return false;
  const regle = brut.indexOf('regle:') === 0, neuf = /:new$/.test(brut);
  const titre = regle ? (neuf ? 'Nouvelle règle' : 'Modifier la règle') : 'Associer des produits';
  ouvrirNative('reco-forme-' + brut.replace(/[^\w-]/g, '-'), TF(titre), () => pageRecommandations(brut),
    regle ? { width: 760, height: 520, minWidth: 600, minHeight: 440 } : { width: 720, height: 720, minWidth: 560, minHeight: 520 });
  return true;
});

/* (2026-11-22, Photothèque : « l’option de détacher l’aperçu ») La photo de l inspecteur dans SA fenêtre, qui la suit.
   ouvrir = true : on ouvre (ou on ramène) la fenêtre ; false : on ne fait que la mettre à jour SI elle est ouverte —
   la réponse « false » dit à la Photothèque qu elle a été fermée. */
ipcMain.handle('fenetre:photoApercu', (e, d, ouvrir) => {
  const url = String((d && d.url) || '');
  if (!/^(https:|data:image)/.test(url)) return false;
  const donnee = { url, nom: String((d && d.nom) || '').slice(0, 160), code: String((d && d.code) || '').slice(0, 40) };
  const js = 'window.szPoser && window.szPoser(' + JSON.stringify(donnee) + ')';
  const deja = fenetresNatives.get('photo-apercu');
  if (deja && !deja.isDestroyed()) {
    deja.webContents.executeJavaScript(js, true).catch(() => {});
    if (ouvrir) { try { deja.show(); deja.focus(); } catch {} }
    return true;
  }
  if (!ouvrir) return false;
  const win = ouvrirNative('photo-apercu', TF('Aperçu de la photo'), () => pagePhotoApercu(),
    { width: 900, height: 900, minWidth: 420, minHeight: 420 });
  if (win && !win.isDestroyed()) win.webContents.once('did-finish-load', () => { win.webContents.executeJavaScript(js, true).catch(() => {}); });
  return true;
});

/* (2026-11-22, sa demande : « de vraies fenêtres séparées pour la planification ») Planifier un ramassage : SA fenêtre. */
ipcMain.handle('fenetre:ramassagePlan', () => {
  ouvrirNative('ramassage-plan', TF('Planifier un ramassage'), () => pageRamassagePlan(), { width: 980, height: 660, minWidth: 640, minHeight: 480 });
  return true;
});

ipcMain.handle('fenetre:etatcompte', (e, id) => {
  const brut = String(id || '');
  if (!brut) return false;
  // Une fenetre PAR client ; rouvrir la meme la ramene (szRevenir relit).
  const cle = 'etatcompte-' + brut.replace(/[^0-9A-Za-z_-]/g, '');
  const _avant = fenetresNatives.get(cle);
  const _reutilisee = !!(_avant && !_avant.isDestroyed());
  const win = ouvrirNative(cle, TF('État de compte'), () => pageEtatCompte(brut),
    { width: 900, height: 840, minWidth: 640, minHeight: 520 });
  if (_reutilisee && win && !win.isDestroyed()) {
    win.webContents.executeJavaScript('window.szRevenir && window.szRevenir()', true).catch(() => {});
  }
  return true;
});

ipcMain.handle('fenetre:facture', (e, id) => {
  const brut = String(id || '');
  if (!brut) return false;
  // Une fenetre PAR facture ; rouvrir la meme la ramene (szRevenir relit).
  const cle = 'facture-' + brut.replace(/[^0-9A-Za-z_-]/g, '');
  const _avant = fenetresNatives.get(cle);
  const _reutilisee = !!(_avant && !_avant.isDestroyed());
  const win = ouvrirNative(cle, TF('Facture'), () => pageFacture(brut),
    { width: 920, height: 820, minWidth: 680, minHeight: 520 });
  if (_reutilisee && win && !win.isDestroyed()) {
    win.webContents.executeJavaScript('window.szRevenir && window.szRevenir()', true).catch(() => {});
  }
  return true;
});

/* Assistants collection et fournisseur PAR FICHE (listes natives 1.54.0).
   Id vide = assistant vierge, MEME CLE que l entree de menu (pas deux
   assistants vierges concurrents) ; une fiche = une fenetre a elle. Pas de
   szRevenir : comme l assistant Produit, ils ne savent pas se replacer —
   reutilisee, la fenetre revient simplement au premier plan. */
ipcMain.handle('fenetre:collection', (e, id) => {
  const brut = String(id || '');
  const cle = brut ? 'collection-' + brut.replace(/[^\w-]/g, '') : 'collection';
  ouvrirNative(cle, brut ? TF('Collection') : TF('Nouvelle collection'), () => pageCollection(brut),
    { width: 860, height: 640, minHeight: 480 });
  return true;
});
/* (8.33.0) LA FICHE PRODUIT PRÉREMPLIE PAR UN IMPORT — une fenêtre par fiche d'import : deux fiches importées
   se complètent côte à côte sans se mêler. Le pont a déjà vérifié la fiche (import:ouvrir). */
ipcMain.handle('fenetre:produitImport', (e, id) => {
  const brut = String(id || '').replace(/[^\w-]/g, '').slice(0, 40);
  if (!brut) return false;
  ouvrirNative('produit-imp-' + brut, TF('Nouveau produit'), () => pageProduit('', brut),
    { width: 980, height: 860, minHeight: 520 });
  return true;
});
ipcMain.handle('fenetre:fournisseur', (e, id) => {
  const brut = String(id || '');
  const cle = brut ? 'fournisseur-' + brut.replace(/[^\w-]/g, '') : 'fournisseur';
  ouvrirNative(cle, brut ? TF('Fournisseur') : TF('Nouveau fournisseur'), () => pageFournisseur(brut),
    { width: 820, height: 620, minHeight: 460 });
  return true;
});

// La LISTE des factures — ouverte par << Tout voir >> du tableau de bord ou
// par le menu. Reutilisee, elle RELIT (szRevenir) : une facture a pu se payer.
/* (2026-11-19, « ancré partout ») « Tout voir » du tableau de bord ouvrait encore la liste dans une FENÊTRE À PART, alors que
   la même liste ouverte par le menu est ancrée : deux portes, deux comportements. Elle passe par l'ancrage, comme le menu. */
ipcMain.handle('fenetre:factures', () => {
  _ouvrirAncre('factures');
  return true;
});

ipcMain.handle('fenetre:commandeDetail', (e, id) => {
  const brut = String(id || '');
  if (!brut) return false;
  // « id@supprimer » (clic droit du tableau de bord, 2026-10-13) : la MEME fenetre que l id seul — la cle
  // ignore le suffixe ; une fenetre deja ouverte recoit l intention (szIntention) au lieu d en ouvrir une 2e.
  const intention = brut.indexOf('@supprimer') > 0 ? 'supprimer' : '';
  const base = intention ? brut.slice(0, brut.indexOf('@supprimer')) : brut;
  // Une fenetre PAR commande : on compare deux details cote a cote, et rouvrir
  // la meme ramene celle qui existe (szRevenir la fait relire).
  const cle = 'cmd-detail-' + base.replace(/[^\w-]/g, '');
  const _avant = fenetresNatives.get(cle);
  const _reutilisee = !!(_avant && !_avant.isDestroyed());
  const win = ouvrirNative(cle, TF('Détail de commande'), () => pageCommandes('commandes@' + brut),
    /* PLUS GRANDE DEPUIS LE 2026-09-04, sur sa capture : << quand on clique sur
       la fenetre de details d une commande c est trop petit >>. A 780 px de haut,
       le bloc des totaux etait COUPE en plein milieu et la carte des articles
       sortait une glissiere - alors que la regle du socle est justement que le
       corps ne defile pas. Une commande de deux articles ne devrait jamais
       defiler ; a 980 px, il en tient une dizaine.
       La taille est bornee a l ecran par ouvrirNative : sur un portable, elle
       s ouvre aussi grande que la zone de travail le permet, jamais plus.
       ⚠ PUIS TROP GRANDE, LE 2026-09-29, sur sa capture : << ouvre trop grand,
       reduit un peu sa taille >>. Depuis la refonte, une commande d un article
       finit ses totaux a mi-hauteur de 980 : la moitie basse etait vide. 840
       garde les totaux en vue jusqu a huit articles environ. */
    { width: 1000, height: 840, minWidth: 720, minHeight: 560 });
  if (_reutilisee && win && !win.isDestroyed()) {
    win.webContents.executeJavaScript('window.szRevenir && window.szRevenir()', true).catch(() => {});
    if (intention) win.webContents.executeJavaScript('window.szIntention && window.szIntention(' + JSON.stringify(intention) + ')', true).catch(() => {});
  }
  return true;
});

/* ⚠ FENETRE A PART ENTIERE, PAS UN ECRAN ANCRABLE (#32, corrige le 2026-08-14).
   Ouvert par dockOuvrir, l explorateur prenait la place du STUDIO dans la
   fenetre principale : on ouvrait l explorateur et l on perdait le studio
   derriere, remplace par << Ecran detache dans sa propre fenetre >>. Or les
   deux servent ENSEMBLE — on choisit dans l un pour travailler dans l autre.
   Il passe donc par ouvrirNative, qui ne touche pas au dock. */
/* Le mode usage exclusif s ouvre en fenetre a lui (sa demande du 2026-09-09).
   ⚠ On passe par `actionApp` plutot que d appeler `ouvrirNative` ici : c est la
   MEME porte que le reste, donc la reprise au premier plan et la relecture de
   l etat suivent la meme regle. Deux portes vers un ecran finissent par se
   comporter differemment. */
/* La page appelle ceci depuis son écran de connexion (voir app.js). Elle ne
   sait pas si la coquille est là — dans un navigateur, `sandrizaDesktop`
   n existe pas et l écran web reste seul. */
ipcMain.handle('fenetre:connexion', () => {
  try { return { ok: connexionMontrer() }; }
  catch (e) { return { ok: false, motif: 'echec' }; }
});

/* ⚠ FERMER LA PORTE QUAND ON EST ENTRÉ. Sans ceci, la fenêtre de connexion
   resterait ouverte derrière le tableau de bord, avec un formulaire vivant et
   une veille de maintenance qui tourne — et un second mot de passe saisi là
   rouvrirait une session par-dessus la sienne. */
ipcMain.handle('fenetre:connexionFermer', () => {
  try { connexionRetirer(); return { ok: true }; }
  catch (e) { return { ok: false, motif: 'echec' }; }
});

ipcMain.handle('fenetre:maintenance', () => {
  try { actionApp('maintenance'); return { ok: true }; }
  catch (e) { return { ok: false, motif: 'echec' }; }
});

ipcMain.handle('fenetre:explorateur', () => {
  const win = ouvrirNative('explorateur', TF('Explorateur de photos'), () => pageExplorateur(),
    { width: 1180, height: 720, minWidth: 900, minHeight: 520 });
  if (win && !win.isDestroyed()) {
    win.webContents.executeJavaScript('window.szRevenir && window.szRevenir()', true).catch(() => {});
  }
  return true;
});

/* LA PHOTO EN GRAND (2026-10-01, sa demande : « en plus grand mais dans une
   fenetre separee »). UNE seule visionneuse : un second double-clic la ramene
   devant sur l autre photo (szVoir) au lieu d en empiler une deuxieme. La page
   est refaite depuis VISION, pour qu un changement de langue la redessine sur
   la photo affichee et non sur la premiere. */
let VISION = { id: '', liste: [] };
ipcMain.handle('fenetre:visionneuse', (e, id, liste) => {
  const sid = String(id || '').slice(0, 80);
  if (!sid) return false;
  const l = (Array.isArray(liste) ? liste : []).slice(0, 200).map((p) => ({
    id: String((p && p.id) || '').slice(0, 80), nom: String((p && p.nom) || '').slice(0, 200),
    code: String((p && p.code) || '').slice(0, 40) })).filter((p) => p.id);
  VISION = { id: sid, liste: l };
  const deja = fenetresNatives.get('visionneuse');
  if (deja && !deja.isDestroyed()) {
    if (deja.isMinimized()) deja.restore();
    deja.focus();
    deja.webContents.executeJavaScript('window.szVoir && window.szVoir(' + JSON.stringify(VISION) + ')', true).catch(() => {});
    return true;
  }
  ouvrirNative('visionneuse', TF('Photo en grand'), () => pageVisionneuse(VISION.id, VISION.liste),
    { width: 1100, height: 820, minWidth: 560, minHeight: 420 });
  return true;
});

ipcMain.handle('fenetre:client', (e, id) => {
  // « id@modifier|supprimer|purger » (clic droit de la liste Clients, 2026-10-14) : la MEME fenetre que l id
  // seul — la cle ignore le suffixe ; une fiche deja ouverte recoit l intention (szIntention), qui la relit.
  const brut = String(id || '');
  const m = /^(.*)@(modifier|supprimer|purger)$/.exec(brut);
  const base = m ? m[1] : brut;
  const intention = m ? m[2] : '';
  const cle = 'client-' + base.replace(/[^\w-]/g, '');
  const _avant = fenetresNatives.get(cle);
  const _reutilisee = !!(_avant && !_avant.isDestroyed());
  const win = ouvrirNative(cle, TF('Fiche client'), () => pageClient(base, intention),
    { width: 720, height: 720, minWidth: 600, minHeight: 500 });
  if (_reutilisee && win && !win.isDestroyed()) {
    win.webContents.executeJavaScript(intention
      ? 'window.szIntention && window.szIntention(' + JSON.stringify(intention) + ')'
      : 'window.szRevenir && window.szRevenir()', true).catch(() => {});
  }
  return true;
});

/* ⚠ LA TABLE EST RENDUE AU PRECHARGEMENT, QUI NE LA RECOPIE PLUS. Il en tenait
   une jumelle, a la main ; elle ignorait << photos:traiter >> et appliquait donc
   vingt-cinq secondes la ou celle-ci en annonce trois cents. Une seule source. */
const LIMITES_PONT = {
  /* ⚠ LE BROUILLON A UN PLAFOND PLUS LARGE, et pas parce qu'il est lourd :
     parce qu'il part au PIRE MOMENT. L'écriture immédiate se déclenche quand on
     ferme la fenêtre, c'est-à-dire souvent pendant que la fenêtre principale
     redessine un écran. Au plafond ordinaire de 8 s, on obtiendrait un << délai >>
     sur la seule écriture qui n'a pas droit à l'échec. */
  'brouillon:ecrire': 20000, 'brouillon:lire': 20000,
  /* LE CONTOUR DU VÊTEMENT (2026-10-20) : fal.ai segmente puis le relais rapatrie le masque — 10 à 40 s. Au
     plafond de 8 s, la fenêtre renonçait pendant que l appel AUSSI FACTURÉ aboutissait (sa photo du manteau,
     23 h 29 : 0,005 $ payés, rien d inscrit). */
  'produit:mesureMasque': 120000,
  // Groq a 6 s de delai cote site : 10 s couvre l aller-retour.
  'langue:traduire': 10000,
  // Neuf courriels rédigés et envoyés l'un après l'autre (Resend ~2 par seconde, une commande relue chaque fois).
  'courriels:exemples': 300000,   // (2026-11-26) + les quatre réveils du serveur
  /* ⚠⚠ LA CONNEXION A UN PLAFOND LARGE, ET C EST LE CAS OU UN DELAI COUTE LE
     PLUS CHER (#57). `connexion:entrer` fait un aller-retour au serveur pour
     verifier le mot de passe, PUIS lit la fiche complete du compte, PUIS ouvre
     la session, PUIS ecrit au journal. Au plafond ordinaire de 8 s, une
     connexion lente annoncerait << delai >> alors que la session vient de
     s ouvrir : on serait connecte ET refuse en meme temps, et le second essai
     compterait comme un echec dans la limitation de debit. Un mecanisme qui
     AGIT en annonçant qu il a echoue est le defaut de la 5.6.0, et il n a pas
     sa place sur la porte d entree.
     ⚠ `connexion:mfa` fait le meme travail (verification, session, journal), et
     il court en plus contre le decompte de 60 s cote page.
     ⚠ Les autres ops de connexion (contexte, captcha, oubli) sont locales et
     gardent le plafond ordinaire : leur donner 30 s ne ferait qu allonger
     l attente le jour ou la page ne repond vraiment plus. */
  'connexion:entrer': 30000, 'connexion:mfa': 30000, 'connexion:nip': 20000,
  /* ⚠ MÊME RAISON POUR LES TROIS ÉCRIVAINS DE LA SUITE : chacun vérifie, écrit,
     ouvre la session et journalise. Au plafond ordinaire de 8 s, un compte se
     retrouverait configuré ET refusé — et l'écran redemanderait ce qui vient
     d'être fait. */
  'connexion:mfaConfigConfirmer': 30000, 'connexion:mdpEcrire': 30000,
  // La clé d'identification attend la PERSONNE (Windows Hello, téléphone, clé) :
  // le navigateur lui laisse 120 s, on laisse 10 s de plus pour répondre.
  'connexion:cle': 130000, 'connexion:cleEntrer': 130000, 'connexion:cleAjouter': 130000, 'connexion:cleDecliner': 20000,
  'connexion:questionsEcrire': 30000,
  // Depot des photos dans le stockage : le plus long de tous.
  'produit:enregistrer': 90000,
  // Etiquettes demandees a un transporteur (Postes Canada, FedEx).
  'commande:etiquette': 60000, 'expedition:etiquette': 60000, 'expedition:annulerEtiquette': 60000,
  /* Reprendre une etiquette de retour va CHERCHER l imprime chez Postes Canada :
     c est le meme aller-retour que d en creer une, donc le meme plafond. Au
     plafond ordinaire de 8 s, le recours annoncerait un delai pendant que le PDF
     arrive — et l on croirait l envoi perdu alors qu il est bien la. */
  'retour:reprendreEtiquette': 60000,
  // De l'argent chez Square : un remboursement lent n'est pas un remboursement
  // rate — le couper a 8 s en ferait un << echec >> qui a pourtant paye.
  'remboursement:ecrire': 45000, 'commandes:supprimerEcrire': 45000,
  /* ⚠ AUSSI LONG QUE LA SUPPRESSION : remettre une commande en place réécrit
     la commande, ses factures, ses remboursements, ses crédits, ses billets et
     ses retours — c'est la même cascade, dans l'autre sens. */
  'commandes:corbeille:restaurer': 45000,
  'commandes:fraisEcrire': 45000, 'retour:finaliser': 45000,
  /* ⚠ LA VENTE AU COMPTOIR N AVAIT PAS DE PLAFOND PROPRE (2026-10-14) : 8 s pour écrire la commande, la
     facture, le stock, les points, vérifier les autorisations et envoyer le courriel. Elle annonçait
     « délai » pendant qu elle s enregistrait — même défaut que le remboursement, même plafond. */
  'caisse:vendre': 45000, 'caisse:tapDemarrer': 20000, 'caisse:tapEtat': 15000, 'caisse:tapAnnuler': 15000, 'caisse:file': 10000, 'caisse:fileEnvoyer': 120000, 'caisse:fileRelancer': 120000, 'caisse:verifierPaiement': 45000, 'caisse:nipVerifier': 20000,
  /* ⚠⚠ LES TRAITEMENTS D IMAGE PAR MODELE, ET C EST LA CAUSE DE << modele
     delai >> (signale le 2026-08-09 sur un retrait de mannequin). Ces
     operations n etaient PAS dans cette table : elles heritaient du plafond
     ordinaire de 8 SECONDES, alors qu un appel Kontext prend 20 a 60 s. La
     fenetre annoncait un echec pendant que le modele travaillait — et surtout
     pendant qu il FACTURAIT. Un plafond trop court ne rate pas seulement le
     resultat : il le fait payer deux fois.
     ⚠ 180 s ICI, 120 s AU RELAIS : le plafond le plus court doit etre le plus
     INTERIEUR, sinon c est la couche du dessus qui abandonne la premiere et
     l on perd le vrai message d erreur. */
  /* ⚠ LA CHAINE DU RETRAIT DE MANNEQUIN ENCHAINE TROIS MODELES : reperage,
     reconstruction sous le masque, detourage. Trois minutes suffisaient quand
     c etait un seul appel ; elles ne suffisent plus, et un plafond trop court ne
     rate pas seulement un resultat — il MENT sur son sort, en affichant un echec
     pendant que le travail continue et se facture derriere. */
  // (2026-10-26, audit H2-M13) The New Black : ~45 s au relais puis suivi par la page jusqu'a 4 min -> 6 min.
  'photos:traiter': 360000, 'photos:lot': 600000, 'photos:isoler': 180000,
  /* ⚠ ANNULER NE TELEVERSE RIEN : on repointe des adresses deja dans R2, puis on
     ecrit la fiche. C est une ecriture de base, pas un traitement d image — d ou
     un delai ordinaire. Le LOT, lui, ecrit une fiche PAR photo : sur cinq cents,
     ce sont cinq cents ecritures, et il lui faut la meme largeur qu un vrai lot. */
  'photos:annuler': 30000, 'photos:annulerLot': 600000,
  /* ⚠ APPLIQUER TELEVERSE VRAIMENT : une copie de l image part dans R2, puis la
     fiche est ecrite. C est l ordre de grandeur d un enregistrement, pas d une
     lecture — et le LOT le fait une fois PAR photo. */
  'photos:appliquer': 90000, 'photos:appliquerLot': 900000,
  // La garde des frais interroge le relais une fois par empreinte distincte (en
  // parallele) avant un lot : quelques secondes au plus, mais on laisse de la
  // marge pour un lot de soixante photos sur une liaison lente.
  'photos:fraisEtat': 60000,
  // Un apercu sandbox = un appel Photoroom complet (comme un traitement) : meme
  // ordre de grandeur, on lui laisse la meme marge qu'a photos:isoler.
  'photos:apercu': 180000,
  /* Le fond uni du catalogue : un detourage LOCAL par photo de fiche, toutes a la
     suite, puis un televersement par photo cochee — l ordre de grandeur d un lot. */
  'photos:fondApercu': 600000, 'photos:fondAppliquer': 600000,
  /* ⚠⚠ ET VOICI POURQUOI << TOUT VIDER >> LAISSAIT 32 PHOTOS (2026-08-09).
     `photos:vider` n etait pas dans cette table : elle heritait du plafond
     ordinaire de 8 SECONDES, alors qu elle supprime les photos UNE A UNE avec
     un aller-retour reseau chacune. Au bout de 8 s la fenetre recevait
     << delai >>, affichait un verdict, et le travail CONTINUAIT derriere — d ou
     une phototheque a moitie vide et un ecran qui pretendait avoir fini.
     Un plafond trop court ne rate pas une operation : il ment sur son sort. */
  'photos:vider': 600000, 'photos:rattraper': 240000, 'photos:supprimer': 45000, 'photos:supprimerLot': 120000, 'photos:toutes': 30000,
  'photos:pivoter': 90000, 'photos:ranger': 180000, 'photos:espace': 60000,
  'lot:jeter': 600000, 'lot:sources': 90000, 'lot:vignette': 30000,
  'lot:importer': 90000, 'lot:traiter': 360000, 'lot:liste': 30000,
  'photos:importer': 60000, 'photos:usb': 120000, 'fal:suivi': 20000,
  'config:heures:donnees': 15000, 'config:heures:ecrire': 20000,
  'config:footer:donnees': 15000, 'config:footer:ecrire': 20000,
  'config:apparence:donnees': 15000, 'config:apparence:ecrire': 20000,
  // ⚠ L ecriture de la marque porte des IMAGES : le depot dans R2 se fait au
  // coeur, six logos peuvent partir d un coup, et un plafond de 20 s ferait
  // passer un depot lent pour une panne.
  'config:marque:donnees': 15000, 'config:marque:ecrire': 120000, 'config:marque:reinit': 30000, 'config:marque:jeu': 30000, 'config:marque:fichier': 30000,
  // ⚠ L ajout d une icone depose dans R2 ; la conversion .ico redessine six
  // tailles depuis l original. Ni l une ni l autre n est instantanee.
  'config:icones:donnees': 15000, 'config:icones:ajouter': 90000,
  'config:icones:supprimer': 30000, 'config:icones:ico': 60000, 'config:icones:convertir': 90000,
  // Chaque ecriture de taux fait un compare-et-ecris cote serveur.
  // #117 — le registre de conformite : meme compare-et-ecris cote serveur.
  'config:conformite:donnees': 15000, 'config:conformite:ecrire': 30000,
  // #118 — lecture seule, et tout vient du cache local : c est rapide.
  'paiements:compte': 20000,
  'config:taxes:donnees': 15000, 'config:taxes:ecrire': 30000, 'config:taxes:reinit': 30000,
  'config:taxes:reference': 30000, 'config:taxes:revision': 30000,
  // Le test de connexion part chez Square : il depend d un tiers.
  'config:paiements:donnees': 15000, 'config:paiements:ecrire': 45000,
  'config:paiements:options': 30000, 'config:paiements:mode': 15000, 'config:paiements:tester': 45000,
  'config:boutique:maint': 15000, 'config:boutique:maintEcrire': 30000,
  // Cles API : chaque ecriture pousse plusieurs cles vers le nuage, awaitees.
  'config:cles:donnees': 15000, 'config:cles:ecrire': 30000, 'config:cles:retirer': 20000,
  'config:livraison:donnees': 15000, 'config:livraison:ecrire': 30000,
  // 'relire' relit la liste des pays desservis (lecture locale, plus aucun
  // appel exterieur depuis le retrait de Stripe Tax le 2026-10-02).
  'config:pays:donnees': 15000, 'config:pays:relire': 45000, 'config:pays:exclure': 30000,
  'config:retours:donnees': 15000, 'config:retours:ecrire': 30000,
  'cabine:reglages': 20000, 'cabine:reglages:ecrire': 30000, 'cabine:fond:deposer': 120000, 'cabine:articles': 60000,
  'config:nav:donnees': 15000, 'config:nav:ecrire': 30000, 'config:nav:reinit': 30000,
  'config:transporteurs:donnees': 30000, 'config:transporteurs:ecrire': 45000, 'config:transporteurs:reessayer': 30000, 'config:transporteurs:tester': 70000,
  'config:automations:donnees': 15000, 'config:automations:email': 20000, 'config:automations:stats': 20000,
  'config:telephonie:donnees': 15000, 'config:telephonie:ecrire': 30000, 'config:telephonie:bloquer': 20000, 'config:telephonie:debloquer': 20000,
  'tel:resume': 20000, 'tel:ia:journal': 20000, 'tel:sms:envoyer': 20000, 'tel:sms:lu': 15000, 'tel:sms:suppr': 15000, 'tel:sms:page': 20000, 'tel:vm:lu': 15000, 'tel:vm:suppr': 15000,
  'config:modeles:donnees': 15000, 'config:modeles:ecrire': 60000, 'config:modeles:retirer': 20000,
  // Meme profil que les modeles par vue : l ajout televerse une photo dans R2
  // (60 s), le retrait ecrit la liste puis efface l objet (20 s).
  'config:mannequins:donnees': 15000, 'config:mannequins:ajouter': 60000, 'config:mannequins:retirer': 20000,
  'config:gabarits:donnees': 15000, 'config:gabarits:ecrire': 25000, 'config:gabarits:copier': 20000,
  'config:gabarits:supprimer': 20000, 'config:gabarits:attributions': 20000, 'config:gabarits:gifApercu': 25000,
  'config:logotheque:donnees': 15000, 'config:logotheque:ajouter': 60000, 'config:logotheque:renommer': 20000, 'config:logotheque:retirer': 20000,
  'config:analytics:donnees': 15000, 'config:analytics:ecrire': 30000,
  'config:bd:donnees': 15000, 'config:bd:tester': 30000, 'config:bd:pousser': 120000, 'config:bd:restaurer': 60000, 'config:bd:migrer': 300000, 'config:bd:stockage': 30000, 'config:bt:acces': 15000, 'config:bt:accesEcrire': 30000, 'config:bt:copie': 90000, 'config:bt:journal': 15000, 'config:bt:sync': 120000, 'config:bt:verrou': 15000,
  'config:accueil:donnees': 15000, 'config:accueil:ecrire': 30000, 'config:accueil:reinit': 20000,
  // (2026-11-27) Un plan vidéo des bannières des saisons (jusqu'à 5,5 Mo) part vers R2 : on lui laisse 2 minutes.
  'config:saisons:deposer': 120000,
  'config:lancement:donnees': 20000, 'config:lancement:basculer': 20000,
  /* Liste VIP : l envoi des codes enchaine des lots de courriels cote serveur
     (~35 s chacun) et s arrete de lui-meme apres 7 minutes : plafond de 9 min. */
  'config:vip:donnees': 20000, 'config:vip:ecrire': 30000, 'config:vip:envoyer': 540000,
  'pages:donnees': 60000, 'pages:faq:ecrire': 200000, 'pages:contact:ecrire': 40000, 'pages:sizes:ecrire': 200000,
  'pages:vedette:ajouter': 20000, 'pages:vedette:retirer': 20000, 'pages:footer': 20000, 'pages:custom:footer': 20000,
  'pages:custom:supprimer': 20000, 'pages:inbox': 60000, 'pages:inbox:supprimer': 20000, 'pages:inbox:vider': 20000,
  /* ⚠ Une politique s enregistre en DEPOSANT d abord ses images dans R2
     (uploadInlineImages, cote page) : c est un temps de reseau, pas de calcul,
     et il se compte en dizaines de secondes quand la section porte plusieurs
     photos. On l aligne sur les autres depots (produit:enregistrer, 90 s) avec
     de la marge. L apercu, lui, ne fait que resoudre des variables en memoire. */
  'pages:politique:ecrire': 180000, 'pages:politique:apercu': 20000,
  /* Contenu des pages personnalisees (5c) : la lecture est legere ; l ecriture
     depose les images dans R2 comme une politique — meme plafond de 180 s. */
  'pages:custom:donnees': 40000, 'pages:custom:ecrire': 180000,
  /* Securite : lecture et reglages sont legers ; la localisation appelle un
     service d IP externe (reseau) et les verifications d inactivite peuvent
     ENVOYER des courriels a plusieurs comptes — plafonds plus larges. */
  'securite:donnees': 40000, 'securite:pwpolicy:ecrire': 30000, 'securite:inactivite:ecrire': 30000,
  'securite:geo:ecrire': 30000, 'securite:geo:malocalisation': 30000,
  'securite:verif:staff': 120000, 'securite:verif:client': 120000,
  /* Gestion des comptes : ecriture et invitation ENVOIENT un courriel (creation /
     reenvoi) et fabriquent un lien d installation cote serveur -> plafonds larges. */
  'securite:form': 40000, 'securite:compte:ecrire': 60000, 'securite:compte:supprimer': 30000,
  /* ⚠ 30 s comme la suppression : c'est une écriture courte d'un seul champ,
     pas un formulaire complet. */
  'securite:compte:actif': 30000, 'securite:compte:invitation': 60000,
  'securite:mfa:etat': 20000, 'securite:mfa:init': 30000, 'securite:mfa:confirmer': 30000, 'securite:mfa:exempter': 20000, 'securite:mfa:desactiver': 20000, 'securite:mfa:reinit': 20000, 'securite:mfa:sessions': 20000, 'securite:mfa:clesRetirer': 20000, 'securite:mfa:cleReproposer': 20000,
  /* Journaux : lecture locale rapide ; les verrous et le deverrouillage passent
     par le serveur (lock_admin). */
  'journal:donnees': 40000, 'journal:verrous': 30000, 'journal:purger:acces': 20000, 'journal:purger:prints': 20000,
  'journal:stats': 20000, 'journal:deverrouiller': 30000, 'journal:deverrouiller:tout': 30000,
  'journal:export:acces': 30000, 'journal:export:prints': 30000,
  'journal:purger:auto': 20000, 'journal:export:auto': 30000,
  'journal:recherche': 30000, 'journal:sms': 30000, 'journal:appels': 60000, 'journal:actions': 30000,
  'gardien:etat': 30000, 'gardien:deverrouiller': 30000, 'gardien:regler': 30000, 'gardien:panique': 45000, 'gardien:restaurer': 30000,
  /* Incidents : registre local pousse vers Turso a l ecriture (syncPrivateList),
     donc l ecriture attend le reseau — plus large que la lecture. */
  'incidents:donnees': 40000, 'incidents:ecrire': 60000, 'incidents:supprimer': 30000,
  /* Sauvegarde : CREER dompe toute la base Turso puis chiffre et televerse ;
     RESTAURER la reecrit ligne a ligne. Ce sont les deux operations les plus
     longues du pont — leur donner un delai court les ferait passer pour un echec
     alors qu'elles se poursuivent cote serveur, ce qui est le pire des deux. */
  /* La derniere sauvegarde au tableau de bord : c'est `sauvegarde:donnees`
     derriere, donc le meme aller-retour R2. On lui laisse la meme marge — et
     comme elle est lue APRES le premier dessin, elle ne retarde rien. */
  'tableau:sauvegarde': 60000,
  'tableau:verrous': 15000,
  'sauvegarde:donnees': 60000, 'sauvegarde:creer': 600000, 'sauvegarde:telecharger': 180000,
  /* ⚠ COURT, ET C EST VOULU : une lecture d etat qui traine bloquerait le
     sondage suivant, et un etat en retard vaut moins que pas d etat. */
  'sauvegarde:progres': 12000,
  'sauvegarde:integrite': 180000,
  'sauvegarde:restaurer': 600000, 'sauvegarde:supprimer': 45000, 'sauvegarde:purger': 120000,
  'sauvegarde:photosAdresse': 120000,
  // Studio virtuel : les presets et le compte sont legers ; un traitement peut
  // enchainer plusieurs appels Photoroom de ~120 s chacun.
  'studio:presets': 15000, 'studio:compte': 20000, 'studio:traiter': 480000,
  // L estimation est une addition apres UNE lecture de la table des couts ;
  // poser le plafond est une ecriture de configuration. Ni l une ni l autre ne
  // touche a une image, donc pas de plafond de temps genereux ici.
  'studio:estimer': 20000, 'fal:plafondPoser': 20000,
  'studio:phototheque': 20000, 'studio:ouvrir': 8000, 'studio:enregistrer': 90000,
  // cabine:etat telecharge les deux photos au serveur pour en calculer l empreinte ; essayer televerse chez The New Black.
  'cabine:etat': 45000, 'cabine:attester': 60000, 'cabine:essayer': 90000, 'cabine:suivre': 30000, 'cabine:rejeter': 30000, 'cabine:calquer': 300000, 'cabine:rafraichir': 60000,
  /* Toutes les photos de toutes les fiches, une à une (lecture, recadrage, dépôt) : jusqu à 30 min. */
  'studio:recadrerExistants': 1800000,
  'studio:produits': 10000, 'studio:produit': 8000, 'studio:ouvrirPour': 15000, 'studio:contexte': 8000,
  'studio:teinte': 30000, 'studio:harmoniser': 60000, 'studio:placer': 120000, 'studio:retours': 10000,
  'studio:retourPris': 8000, 'studio:lierProvisoire': 30000,
  /* ⚠ 'studio:logos' est GÉNÉREUX : il rapatrie jusqu'à quarante logos depuis R2,
     un par un. 'studio:filigraner' porte une photo de studio dans les deux sens —
     le même ordre de grandeur que l'enregistrement. */
  'studio:logos': 60000, 'studio:filigraner': 90000,
  // les soldes : trois services externes interrogés (Twilio, Photoroom, Fal.ai) — 8 s ne suffisaient pas, la barre restait vide
  'tableau:soldes': 40000,
  /* (2026-10-19, lot VOLUME) Les lots de produits ATTENDENT le serveur (quatre envois à la fois) pour rendre le
     compte de ce qui a été CONFIRMÉ : 10 000 SKU ≈ 500 s. Au plafond ordinaire de 8 s, on rendait « délai »
     alors que le travail avançait très bien. */
  'stock:skuTous': 600000, 'stock:venteFinale': 300000,
  // (2026-10-29) les lots des cases cochées de l Inventaire : même attente du serveur que stock:skuTous
  'stock:skuLot': 300000, 'stock:vendreLot': 300000,
  /* Les recettes ne portent que du texte et des nombres — aucune image. La
     lecture sort du cache local ; les deux ecritures attendent le verdict de la
     base avant de repondre, d ou un delai d ecriture de configuration ordinaire. */
  'studio:recettes': 8000, 'studio:recetteEnregistrer': 30000,
  'studio:recetteRetirer': 30000,
  'photoroom:compte': 20000,
  // Detourage, impressions et rapports.
  'produit:photoIa': 120000,
  'produit:detourer': 30000, 'produit:teinter': 30000, 'produit:couleurDetecter': 30000, 'stock:etiquettes': 30000,
  'generations:etat': 10000, 'generations:lancer3d': 120000, 'generations:rattraper': 30000, 'generations:agir': 20000, 'generations:ouvrir': 15000, 'generations:refaireCouleur': 30000, 'produit:photosVerrou': 15000, 'produit:couts': 30000, 'produit:videoLancer': 90000, 'produit:videoEtat': 10000, 'produit:videoOublier': 10000, 'produit:videoReessayer': 10000,
  /* le gros plan sur la fibre : la zone se trouve au poste (court) ; l agrandissement passe par fal.ai */
  'produit:grosPlanZone': 30000, 'produit:grosPlan': 120000,
  'produit:plier': 320000, 'produit:plierReprendre': 120000, 'produit:plierCadre': 45000, 'produit:plierPoser': 90000, 'studio:verifierEnsemble': 60000, 'produit:ensEtat': 90000, 'produit:ensPiece': 360000, 'produit:ensMontage': 90000, 'produit:ensPoser': 120000, 'produit:photoVerifier': 120000, 'produit:photoRefaire': 480000, 'produit:photoPoser': 90000, 'produit:photoRefuser': 60000,
  'marges:analyser': 60000, 'marges:appliquer': 90000,
  'stock:endommagesRapport': 30000, 'stock:rabaisComptoirRapport': 30000, 'facture:imprimer': 30000, 'expedition:comparer': 30000, 'expedition:vignettes': 30000, 'commande:bon': 30000,
  // La liste des retours RESYNCHRONISE les demandes avant de repondre (la
  // meme fraicheur que l ecran du site) : laisser le temps du nuage.
  'retours:liste': 20000,
  // Square est un service DISTANT : une annee entiere de paiements et de
  // remboursements, paginee, depasse largement le delai ordinaire.
  'paiements:charger': 60000,
  'etat:courriel': 45000,
  'cartescadeaux:liste': 20000,
  'chat:liste': 20000,
  'fidelisation:liste': 20000,
  'fidelisation:points': 20000, 'fidelisation:points:ecrire': 30000, 'fidelisation:points:ajuster': 30000,
  // Le bilan relit toutes les commandes à code ; le versement écrit une requête par ambassadrice.
  'fidelisation:amb:donnees': 30000, 'fidelisation:amb:reglages': 30000, 'fidelisation:amb:ecrire': 30000,
  'fidelisation:amb:demande': 30000, 'fidelisation:amb:verser': 120000,
  // Le bilan du parrainage relit les commandes de chaque amie ; le versement écrit une requête par commande.
  'fidelisation:par:donnees': 45000, 'fidelisation:par:reglages': 45000, 'fidelisation:par:verser': 120000,
  'fidelisation:pal:donnees': 20000, 'fidelisation:pal:reglages': 30000,
  'abonnes:liste': 20000,
  // L import cree un abonne par ligne : une longue liste prend du temps.
  'abonnes:importer': 60000,
  // Une campagne part par paquets de 100 vers TOUS les abonnes, et le canal
  // SMS envoie un appel par numero : c est legitimement long. Abandonner en
  // cours de route ne l arreterait pas — cela ne ferait que cacher le verdict.
  'campagnes:envoyer': 180000,
  // (2026-10-25, audit) Le renvoi des echecs suit la meme file que l envoi : au
  // defaut de 8 s, la fenetre disait « pas repondu » pendant que le renvoi continuait.
  // Le site rend la main avant (enCours) — voir campagnesRenvoyerEchecs, pont.js.
  'campagnes:renvoyer-echecs': 180000,
  // (2026-10-25, audit) Lectures a distance (nl-stats.php, taux de change, liste
  // de configuration du nuage) : un aller-retour reseau, pas une lecture locale.
  'campagnes:stats': 30000,
  'depenses:convertir': 20000,
  'depenses:annuaireEcrire': 30000,
  // Le traitement des chaines envoie une etape par inscription echue.
  'chaines:traiter': 180000,
  // Google assemble plusieurs rapports pour une seule reponse, et Twilio
  // parcourt jusqu a 1000 appels : les deux sont lents avant d etre longs.
  'stats:ga': 60000,
  'stats:telephonie': 45000,
  // Un appel par reseau, et la file peut en compter plusieurs.
  'sociaux:publier': 60000, 'sociaux:planifier': 120000, 'sociaux:stats': 30000, 'sociaux:recyclage': 30000, 'sociaux:liens': 30000, 'sociaux:miseEnScene': 120000, 'sociaux:videoLancer': 60000, 'sociaux:videoDonnees': 120000,
  // Le test interroge Facebook/Instagram : un aller-retour hors de chez nous.
  'sociaux:config:donnees': 20000, 'sociaux:config:ecrire': 30000, 'sociaux:config:tester': 45000,
  /* La photo part en clair vers la PAGE, qui la range dans R2 : un televersement
     reel, pas une ecriture locale — d ou une limite large. */
  'chat:cfg:donnees': 20000, 'chat:cfg:ecrire': 30000, 'chat:cfg:ia': 30000, 'chat:cfg:photo': 90000,
  // ⚠ Les DEUX ecritures en lot sont larges : elles touchent potentiellement TOUT
  // le catalogue (un << tout cocher >>, ou plusieurs categories d un coup), et
  // chaque produit part vers Turso. Un delai court ferait dire << echec >> a une
  // ecriture qui aboutit — le pire des verdicts, puisqu on la refait.
  'liquidation:donnees': 20000, 'liquidation:choix': 20000, 'liquidation:cats': 20000,
  // (lot VOLUME) Les lots ATTENDENT le serveur (quatre envois à la fois) : 3 000 produits ≈ 150 s.
  'liquidation:retirer': 30000, 'liquidation:lot': 300000, 'liquidation:parCategorie': 300000,
  /* Import / Export : appliquer ECRIT des CENTAINES de fiches et peut reprendre
     des dizaines de photos (chacune un transfert serveur) — c est de loin l op la
     plus longue, d ou 10 min, comme la creation de sauvegarde. L export attend au
     besoin la relecture des couts. */
  'catalogio:etat': 20000, 'catalogio:exporter': 120000, 'catalogio:modele': 20000,
  'catalogio:analyser': 60000, 'catalogio:lignes': 20000, 'catalogio:appliquer': 600000,
  'catalogio:rapport': 30000, 'catalogio:avis': 120000, 'catalogio:reinit': 10000,
  /* Attributs produits : chaque geste ecrit une config invMeta/invCats (rapide),
     mais `donnees` recalcule l'usage de chaque valeur sur TOUS les produits. */
  'invmeta:groupes': 30000, 'invmeta:groupeGeste': 30000, 'produit:taillesSections': 15000,
  'invmeta:donnees': 30000, 'invmeta:sizeAdd': 20000, 'invmeta:sizeRemove': 20000,
  'invmeta:attrAdd': 20000, 'invmeta:attrRemove': 20000, 'invmeta:labelAdd': 20000,
  'invmeta:labelRemove': 20000, 'invmeta:colorAdd': 20000, 'invmeta:colorEdit': 20000,
  'invmeta:colorRemove': 20000, 'invmeta:codeSave': 20000, 'invmeta:codesAssign': 30000,
  'invmeta:colorSearch': 15000, 'invmeta:colToggle': 15000, 'invmeta:colMove': 15000,
  'invmeta:reachatSave': 20000, 'invmeta:catSave': 20000, 'invmeta:catDelete': 20000,
  /* Infolettre : testConn et processChains partent de VRAIS courriels (Resend) ;
     offerImage televerse une image dans R2. */
  'newsletter:dash': 20000, 'newsletter:cfgDonnees': 20000, 'newsletter:cfgEcrire': 30000,
  'newsletter:controls': 20000, 'newsletter:testConn': 60000, 'newsletter:offerDonnees': 20000,
  'newsletter:offerEcrire': 30000, 'newsletter:offerImage': 120000, 'newsletter:offerReset': 15000,
  'newsletter:processChains': 300000,
  /* Publicite ciblee : lecture (calcul sur toutes les ventes) ~30 s ; l'ecriture
     de campagne peut declencher une publication sociale. */
  'analytics:overview': 30000, 'analytics:segments': 30000, 'analytics:promos': 30000,
  'analytics:social': 30000, 'analytics:satisfaction': 20000, 'analytics:campaigns': 20000,
  'analytics:campForm': 20000, 'analytics:audience': 15000, 'analytics:campSave': 120000,
  'analytics:campLaunch': 60000, 'analytics:campDelete': 15000, 'analytics:segExport': 30000,
  /* Retirer une photo ecrit dans le nuage PUIS detruit l objet R2 : deux
     allers-retours reseau, pas une ecriture locale. */
  'fournisseurs:supprimer': 30000, 'avis:photoRetirer': 60000,
  'impot:profil': 20000, 'impot:profil:ecrire': 30000, 'impot:memo': 20000,
  /* ⚠ 30 s POUR LE RAPPORT, ET CE N EST PAS DE LA PRUDENCE : il peut porter
     jusqu a DIX exercices, et chacun relit toutes les commandes, tous les
     remboursements et toutes les depenses de son annee. Le delai par defaut
     couperait une demande legitime et l ecran dirait << la fenetre principale
     n a pas repondu a temps >> pour un calcul qui allait aboutir. */
  'compta:donnees': 30000, 'compta:budgetEcrire': 20000, 'compta:coutsIa': 20000,
  'compta:cloturesDonnees': 20000, 'compta:cloturer': 20000,
  /* Le livre RECONSTRUIT toutes ses ecritures a chaque lecture — une par
     commande, par remboursement et par depense de l annee — puis les range en
     comptes. C est le meme ordre de grandeur que le rapport, et pour la meme
     raison : le delai par defaut couperait un calcul qui allait aboutir. */
  'compta:livreDonnees': 30000,
  'compta:ecritureAjouter': 20000, 'compta:ecritureSupprimer': 20000,
  /* L imprime relit tout l exercice ET compose plusieurs pages de HTML. */
  'compta:livreDocument': 30000,
  /* Le registre relit TOUTES les depenses pour en tirer celles du vehicule, et
     refait le bilan de l annee : une lecture longue. Les ecritures passent par
     le nuage (entree par entree) ; un changement de vehicule en fait TROIS. */
  'vehicules:donnees': 15000,
  'vehicules:ecrire': 30000, 'vehicules:odometre': 30000, 'vehicules:supprimer': 30000,
  'vehicules:deplacement': 30000, 'vehicules:deplacementOter': 30000, 'vehicules:changement': 30000,
  'vehicules:dpa': 30000,
  'calendrier:mois': 15000,
  'occasions:donnees': 10000, 'occasions:ecrire': 20000,
  // ecrire : une ecriture par offre (jusqu a une dizaine), chacune attendue ; annoncer : le brouillon et ses images.
  'grandesoccasions:donnees': 15000, 'grandesoccasions:chercher': 10000, 'grandesoccasions:ecrire': 90000, 'grandesoccasions:rapport': 20000, 'grandesoccasions:annoncer': 30000,
  'imagesboutique:donnees': 10000, 'imagesboutique:bannieres': 10000, 'imagesboutique:banniere': 150000, 'imagesboutique:remplacer': 120000, 'imagesboutique:retablir': 20000, 'imagesboutique:apercu': 120000, 'imagesboutique:collection': 10000, 'imagesboutique:lancer': 180000, 'imagesboutique:refaire': 10000, 'imagesboutique:pause': 10000, 'imagesboutique:animer': 10000, 'imagesboutique:ecrire': 30000, 'imagesboutique:revenir': 30000, 'imagesboutique:oublier': 10000,
  'boite:saison': 20000, 'boite:proposer': 60000, 'boite:composer': 20000, 'boite:prelever': 600000, 'boite:reglagesEcrire': 20000,
  /* 37 demandes paralleles a la NHTSA (une par marque), puis l ecriture de la
     configuration partagee : 10 a 30 s d habitude, davantage sur un reseau lent. */
  'vehicules:catalogue': 90000,
  /* L atelier : la lecture est locale ; l apercu retrace toutes les tailles (calcul pur, rapide) ;
     les ecritures passent par le nuage, un modele entier (ses pieces) a la fois. */
  'atelier:donnees': 15000, 'atelier:apercu': 15000, 'atelier:analyser': 15000, 'atelier:preparer': 15000, 'atelier:graduer': 15000, 'atelier:egaliser': 15000, 'atelier:exporter': 30000, 'atelier:apercu3d': 15000, 'atelier:motifControler': 15000, 'atelier:motifExporter': 30000,
  /* une image d'impression (jusqu'à 20 Mo) part vers R2 : sur une connexion lente, il faut du temps */
  'atelier:motifImage': 180000, 'atelier:motifDetourer': 180000, 'atelier:depuisPhoto': 180000, 'atelier:envoyerFiche': 180000, 'atelier:rendrePhoto': 180000, 'atelier:renduPrix': 30000, 'atelier:renduTnb': 120000, 'atelier:renduResultat': 20000, 'atelier:modele3dPrix': 30000, 'atelier:modele3dLancer': 90000,
  'atelier:ecrire': 30000, 'atelier:dupliquer': 30000, 'atelier:supprimer': 30000, 'atelier:restaurer': 30000,
  /* Les analyses de fibres : lecture et apercus locaux ; la LECTURE PAR L IA envoie jusqu a 4 photos et attend
     le modele (jusqu a 90 s chez le relais) ; une impression note chaque analyse puis l historique. */
  'fibres:donnees': 15000, 'fibres:produits': 15000, 'fibres:apercu': 15000, 'fibres:planche': 15000,
  'fibres:analyser': 150000, 'fibres:ecrire': 30000, 'fibres:supprimer': 30000, 'fibres:imprimee': 60000,
  'fibres:etiquetteTemp': 60000, 'fibres:scanner': 15000, 'fibres:reserver': 30000,
  /* Les rapports d encan : la séance part au nuage ; la lecture des rapports relit les ventes au serveur. */
  'encan:seance': 30000, 'encanrapports:donnees': 45000,
  /* Les questions sur les produits : la lecture est locale ; une écriture attend le verdict du serveur. */
  'questions:donnees': 15000, 'questions:repondre': 30000, 'questions:statut': 30000, 'questions:supprimer': 30000,
  /* L'analyse des produits : un calcul local sur toutes les commandes (10 000 au besoin). */
  'analyse:reappro': 30000, 'analyse:rentabilite': 30000,
  /* L'import fournisseur : des lectures locales ; une écriture attend le verdict du nuage (liste import_fiches). */
  'import:contexte': 15000, 'import:fiches': 15000, 'import:preparer': 30000, 'import:modifier': 30000,
  'import:retirer': 30000, 'import:prefill': 15000, 'import:ouvrir': 15000, 'import:ouvrirFournisseur': 15000,
  /* (8.33.2) le taux de la Banque du Canada et la traduction attendent le réseau. */
  'import:recherches': 30000, 'import:rechercheLire': 60000, 'import:rechercheGarder': 60000, 'import:rechercheRetirer': 30000, 'import:recherchePhotos': 120000, 'import:trierPhotos': 240000, 'import:photoFichier': 420000,
  'import:estimer': 30000, 'import:traduire': 45000, 'import:promos': 45000, 'import:decrirePhoto': 60000, 'import:depuisFichier': 90000,
  /* (2026-12-20, « marche pas ») La PREMIÈRE comparaison au catalogue lit toute la vitrine (≈ 20 s pour 700 produits) puis
     télécharge les photos du même type : au plafond par défaut de 25 s, la fenêtre recevait « délai » et retombait en
     silence sur la recherche par nom (une seule piste peu sûre). Le volet Alibaba charge alibaba.com (30 s au plus). */
  'import:comparerCatalogue': 300000, 'import:chercherRef': 300000, 'import:verifierAlibaba': 660000, 'import:catalogue': 300000, 'import:rechercheImage': 60000, 'import:comparerPhotos': 120000,
  /* (2026-12-07) L importation de photos : une photo est compressée PUIS déposée (comme photos:importer) ; l analyse
     envoie 4 photos au relais Claude (jusqu à 90 s chez lui) ; le regroupement relit tout le lot en texte. */
  'importphotos:etat': 60000, 'importphotos:nouveau': 30000, 'importphotos:ajouter': 120000, 'importphotos:vignettes': 30000, 'importphotos:grande': 30000, 'importphotos:deposer': 120000, 'importphotos:analyser': 150000,
  'importphotos:regrouper': 150000, 'importphotos:modifier': 45000, 'importphotos:retirerLot': 30000,
  // (2026-12-07) le lecteur HEIC : décodage libheif (WebAssembly) d une photo d iPhone de 12 Mpx, puis JPEG
  'importphotos:heic': 60000,
  /* (2026-12-07, lot 2) Le Studio d une photo : UNE génération The New Black, le
     détourage, le rangement et le contrôle de qualité (Claude regarde l avant et l après) — 15 minutes au plus. */
  'importphotos:studioUn': 900000, 'importphotos:decompoPlan': 60000, 'importphotos:decomposerPiece': 420000, 'importphotos:decomposerMontage': 600000, 'importphotos:refaireFinition': 420000, 'importphotos:droitesPlan': 420000, 'importphotos:studioEstimer': 150000, 'importphotos:avancement': 30000, 'importphotos:studioPlan': 30000,
  'importphotos:studioChoisir': 30000, 'importphotos:qualiteDecider': 45000, 'importphotos:qualiteToutAccepter': 45000, 'importphotos:studioTerminer': 30000, 'importphotos:studioRouvrir': 30000,
  // (2026-12-07) lot 3 : la fiche construite (rediger = Claude regarde jusqu'à 4 photos ; une seconde demande si une fibre est nommée)
  'importphotos:fichesPlan': 180000, 'importphotos:questions': 30000, 'importphotos:rediger': 240000, 'importphotos:ficheModifier': 60000,
  'importphotos:ficheValider': 30000, 'importphotos:fichesTerminer': 30000, 'importphotos:fichesRouvrir': 30000,
  // (2026-12-07) lot 4 : le rendu (l'aperçu du site), ses mesures (relit chaque photo), la création (produit:enregistrer, cabine comprise),
  // la page en ligne relue sur .com et .ca (deux pages + un HEAD par photo)
  'importphotos:publication': 30000, 'importphotos:cabineDos': 90000, 'importphotos:cabineDevis': 120000, 'importphotos:retablir': 120000, 'importphotos:cabinePiece': 420000, 'importphotos:rendu': 60000, 'importphotos:renduControler': 120000, 'importphotos:verifier': 300000,
  'importphotos:verifReglage': 30000, 'importphotos:approuver': 30000, 'importphotos:publierUn': 180000, 'importphotos:enLigne': 120000,
  'importphotos:terminer': 30000,
  /* La seconde vie : une reprise traitée attend le serveur (crédit) ; les réglages, le verdict du nuage. */
  'secondevie:donnees': 15000, 'secondevie:traiter': 45000, 'secondevie:regler': 30000,
  /* Les rappels se lisent en local ; les ecritures passent par le nuage. */
  'rappels:donnees': 15000, 'rappels:etat': 15000,
  'rappels:ecrire': 30000, 'rappels:modele': 30000, 'rappels:fait': 30000,
  'rappels:reporter': 30000, 'rappels:supprimer': 30000,
  /* Les objectifs recalculent la progression depuis les commandes : lecture locale ; les ecritures passent par le nuage. */
  'objectifs:donnees': 15000, 'objectifs:etat': 15000, 'objectifs:ecrire': 30000, 'objectifs:supprimer': 30000,
  'employes:donnees': 15000, 'employes:paie': 20000, 'employes:paieCsv': 20000, 'employes:copierSemaine': 60000, 'employes:pointer': 30000, 'employes:publier': 120000,
  /* La relance croise clients, commandes et abonnes (lecture locale) ; l envoi attend Resend, un courriel apres l autre. */
  'relance:donnees': 20000, 'relance:apercu': 15000, 'relance:envoyer': 180000, 'relance:reglages': 30000,
  'fermeture:donnees': 15000, 'fermeture:fermer': 30000, 'fermeture:imprimer': 20000,
  'tresorerie:donnees': 20000, 'tresorerie:reglages': 30000,
  'prevision:donnees': 30000, 'prevision:reappro': 15000, 'config:ouvrir': 15000,
  'demarque:donnees': 30000, 'demarque:appliquer': 60000,
  'assistante:demander': 110000, 'assistante:ouvrir': 15000, 'fiabilite:rapport': 20000, 'fiabilite:lancer': 95000, 'commande:risque': 45000, 'commande:risqueVerifier': 20000,
  /* Les bons de commande fournisseurs : lecture locale ; chaque geste est UNE operation serveur (la reception fait
     monter le stock de chaque ligne dans le meme lot) ; « Creer tous les bons » en enchaine une par fournisseur. */
  'bc:donnees': 15000, 'bc:propositions': 15000, 'bc:chercher': 15000, 'bc:voeu': 15000,
  'bc:ecrire': 30000, 'bc:envoyer': 30000, 'bc:annuler': 30000, 'bc:clore': 30000,
  'bc:recevoir': 60000, 'bc:creerGroupes': 120000, 'bc:imprimer': 60000,
  /* Un repli : une lecture ou une ecriture d un seul booleen dans le profil. */
  'ui:repli': 15000,
  'patrons:liste': 20000, 'patrons:ecrire': 30000, 'patrons:basculer': 30000,
  'patrons:supprimer': 30000, 'patrons:apercu': 20000,
  /* Publier un agencement ecrit les liaisons de CHAQUE piece puis la regle. */
  'reco:agencement': 20000, 'reco:agencement:publier': 45000, 'reco:creer': 30000, 'reco:editer': 30000,
  /* Rattacher une commande touche la commande, sa facture ET les statistiques
     d achat des DEUX comptes concernes : plus qu une ecriture simple. */
  'commande:lierApercu': 20000, 'commande:lierChercher': 20000, 'commande:lierEcrire': 30000,
  /* Ecrire une campagne ou une chaine televerse d abord les images collees en
     data URL vers R2 : c est le poste le plus long, et une chaine en a une par
     etape. D ou 60 s a l ecriture, contre 20 s pour lire un formulaire. */
  'campagnes:form': 20000, 'campagnes:ecrire': 60000,
  'chaines:form': 20000, 'chaines:ecrire': 60000,
  'nl:modele': 15000, 'nl:apercu': 20000,
  /* Le catalogue des blocs est une lecture ; la conversion blocs -> HTML est un
     assemblage de chaines, sans reseau ni image. Deux operations legeres. */
  'nl:blocsCatalogue': 15000, 'nl:blocsHtml': 15000,
  /* ⚠ 120 s POUR L ECRITURE IA, ET CE N EST PAS DE LA GENEROSITE. Le chemin fait
     trois sauts : la page appelle notre passerelle, qui lit la cle en base, puis
     interroge le fournisseur — dont la reponse arrive JETON PAR JETON et dont le
     minuteur interne est deja de 90 s. Un plafond plus court ici ferait dire
     << aucune reponse >> a la fenetre pendant que l appel, lui, aboutit et se
     FACTURE : on paierait un texte qu on ne verrait jamais. L etat, lui, est une
     simple lecture du journal. */
  'nl:iaRediger': 120000, 'nl:iaEtat': 20000,
  /* ⚠ L EPINGLE : ecrire son texte est un appel au fournisseur (meme chemin,
     meme plafond) ; la PEINDRE est local, mais la page doit d abord TELECHARGER
     la photo du produit depuis le stockage — d ou 30 s et non 15. Lire le
     catalogue des produits est une simple lecture. */
  'nl:iaEpingle': 120000, 'nl:epingleRendu': 30000, 'nl:epingleDonnees': 20000,
  /* ⚠ 90 s POUR L ENVOI : le message emporte jusqu a six images de 1080 x 1920
     en pieces jointes, et c est le TELEVERSEMENT qui prend le temps, pas le
     fournisseur. Un plafond court ferait dire << aucune reponse >> pendant que
     le courriel, lui, part — et l on cliquerait une deuxieme fois. */
  'nl:publicationCourriel': 90000,
  /* Compter un segment relit TOUTES les commandes pour batir le profil de
     chaque abonnee : plus long qu une simple lecture de config. */
  'segments:donnees': 30000, 'segments:apercu': 30000,
  'segments:ecrire': 30000, 'segments:supprimer': 30000,
  /* Interroge l imprimante pour connaitre sa VRAIE resolution (un 300 ppp rend
     lisible ce qui ne l etait pas a 203) : un appel a l agent, d ou 20 s. */
  'etiquettes:lisibilite': 20000,
  /* Sondage frequent et leger : une lecture de la table des verrous. Court
     expres — un sondage qui traine bloquerait le suivant. */
  'verrous:liste': 15000,
  /* PRESENCE (2026-09-09). La LECTURE est un sondage (aux 4 s) : court, comme
     celui des verrous. Les deux GESTES, eux, ecrivent dans la base ET
     journalisent — deux allers-retours Turso chacun — donc 30 s, comme les
     autres ecritures de ce fichier.
     ⚠ ET SURTOUT PAS 8 s (le defaut) SUR LES GESTES : ce depot a deja paye ce
     plafond trop court, le 2026-08-08. L operation REUSSIT derriere pendant que
     le plafond annonce << delai >>, la personne recommence, et on fabrique un
     doublon. Ici, le doublon serait un second message identique sur l ecran de
     quelqu un, ou une seconde deconnexion — inoffensive, mais qui ferait douter
     du mecanisme. */
  'maintenance:etat': 15000, 'maintenance:ecrire': 30000, 'maintenance:ouvrir': 15000,
  'presence:liste': 15000, 'presence:deconnecter': 30000, 'presence:message': 30000,
  'repertoire:donnees': 20000, 'repertoire:ajouter': 30000,
  /* Parcourt toute la phototheque et rend AUSSI les identifiants du resultat
     complet (pour << tout selectionner >>) : plus lourd qu une page seule. */
  'studio:explorer': 30000, 'explorateur:ouvrir': 15000,
  /* ⚠ GENEREUX, ET POUR UNE RAISON : chaque vignette peut devoir etre RAPATRIEE
     du reseau avant d etre reduite. Un paquet de soixante sur une liaison lente
     depasse largement les 20 s des lectures ordinaires, et une grille qui
     abandonne a mi-chemin est exactement le defaut qu on repare. */
  'studio:vignettes': 120000,
  'liens:supprimer': 20000,
  'panier:poser': 20000, 'panier:lire': 20000, 'panier:vider': 15000,
  /* lots:etat est sondee toutes les 2 s par chaque fenetre : elle doit rendre
     vite ou pas du tout. Creer un lot ecrit la file ; agir la relit. */
  'lots:etat': 10000, 'lots:creer': 30000, 'lots:agir': 20000,
  /* Supprimer un retour efface aussi sa preuve photo du stockage : plus long
     qu une ecriture locale. */
  'retour:supprimerApercu': 20000, 'retour:supprimerEcrire': 30000,
  'fidelisation:sondage:form': 20000, 'fidelisation:sondage:ecrire': 30000,
  /* Le mot de passe passe par le SERVEUR (verification puis ecriture, avec
     hachage) : plus long qu'une ecriture locale. */
  'listenoire:donnees': 20000, 'listenoire:ajouter': 30000, 'listenoire:retirer': 30000,
  'adresse:suggerer': 15000,
  'profil:donnees': 20000, 'profil:motdepasse': 60000, 'profil:questions': 60000,
  'profil:nom': 30000,
  // Ajouter une clé attend Windows Hello (ou le téléphone) : le même plafond que connexion:cleAjouter.
  'profil:cleAjouter': 130000, 'profil:cleRetirer': 20000, 'profil:cleRenommer': 20000,
  'sociaux:publierTout': 180000,
  'ramassages:annuler': 30000,
  'ramassages:planifier': 45000,
  'messagerie:liste': 20000, 'messagerie:repondre': 30000, 'messagerie:retention': 20000,
  // Photothèque. Une photo importee est contenue, reencodee PUIS deposee dans le
  // stockage : c est le meme travail que l enregistrement d un produit, avec la
  // meme dependance a la vitesse de televersement d une boutique.
  'photos:importer': 90000,
  // Le detourage est un calcul local sur un million de pixels, suivi de deux
  // depots (la transparente et le rendu).
  'photos:isoler': 60000, 'photos:fond': 45000,
  'photos:fondApercu': 600000, 'photos:fondAppliquer': 600000,
  // Attacher reencode, depose dans products/ ET ecrit la fiche.
  'photos:attacher': 60000,
  // Le catalogue complet peut etre relu avant la premiere recherche.
  'photos:produits': 20000,
  'photos:enregistrer': 30000,
  // Vider retire les entrees UNE PAR UNE (fusion serveur) : une mediatheque
  // fournie prend du temps, et abandonner en route ne l arreterait pas.
  'photos:vider': 120000,
  // ⚠ JUSQU A 200 PHOTOS D UNE CARTE D APPAREIL, chacune lue, compressee et
  // deposee. C est legitimement long ; sonner << delai >> pendant que l import
  // continue derriere ferait recommencer, et donc doubler la mediatheque.
  'photos:usb': 300000,
  // Le Centre d impression RASTERISE : la liste peint une vignette par modele
  // (donc charge leurs images), et l apercu en peint une grande.
  'promo:donnees': 60000, 'promo:apercu': 45000,
  // Un lot part vers l imprimante, apres une rasterisation a la resolution
  // native au premier appel. Les suivants reutilisent l image.
  'promo:lot': 90000,
  // La planche compose une feuille entiere a 300 dpi.
  'promo:planche': 60000,
  'promo:imprimante': 20000,
  // Le selecteur de logos RASTERISE une vignette par image (jusqu a 60), et
  // chacune peut demander un aller-retour au stockage avant d etre peinte.
  'promo:logos': 60000,
  // Le meme travail que 'promo:apercu' : une image peinte, ses photos chargees.
  'promo:modeleApercu': 45000,
  'promo:redimensionner': 20000, 'promo:reglages': 15000,
  // Une facture passe par la compression, l extraction du texte d un PDF (ou le
  // rendu de ses pages), le service d IA et le taux de change : c est la plus
  // longue chaine du module.
  'depenses:facture': 120000,
  // Le recu est compresse ici, et depose dans le stockage a l enregistrement.
  'depenses:recu': 45000, 'depenses:enregistrer': 90000,
  // Le lien de l exercice CONSTRUIT le rapport comptable complet, cree le
  // partage chiffre et envoie un courriel a chaque destinataire : bien au-dela
  // du plafond ordinaire. L operation donnees fait un aller-retour au registre
  // distant des partages.
  'comptable:creer': 90000, 'comptable:donnees': 20000,
  /* (2026-10-25, audit) DES ÉCRITURES QUI HÉRITAIENT DES 8 s ORDINAIRES. La fenêtre annonçait « délai »
     pendant que le travail continuait derrière — et le geste naturel (recommencer) le DOUBLAIT :
     une carte-cadeau créée deux fois avec de l argent dessus, deux migrations d images sur les mêmes
     fiches, une expédition confirmée (verrou, serveur, courriel) annoncée ratée. */
  'images:migrer': 300000, 'images:etat': 30000,
  'cartescadeaux:creer': 30000, 'cartescadeaux:activer': 30000, 'cartescadeaux:supprimer': 30000,
  'expedition:confirmer': 45000, 'expedition:imprimer': 30000, 'expedition:pdf': 30000, 'expedition:bordereau': 30000,
  /* (2026-10-25, audit F2) LE MÊME PIÈGE, D AUTRES OPS. Elles enchaînent verrou, serveur, service d IA ou
     courriel : à 8 s, la fenêtre disait « délai » pendant que la fiche, le courriel ou la vente aboutissait
     derrière — et la personne recommençait. Mêmes valeurs que leurs jumelles (expedition:confirmer). */
  'produit:decrire': 120000, 'collection:decrire': 120000, 'stock:enregistrer': 120000,
  'commande:expedier': 45000, 'retour:enregistrer': 45000, 'retour:recu': 45000, 'client:ecrire': 30000,
  'liens:creer': 45000, 'liens:courriel': 45000, 'chat:repondre': 30000, 'avis:repondre': 30000,
  'abonnes:ajouter': 30000, 'factures:payer': 45000, 'transfert:partir': 45000, 'transfert:recevoir': 45000,
  'tableau:lire': 60000, 'veilleur:annonces': 60000,
  // L encan : une vente orpheline (créée au serveur, inconnue de la console) naissait du plafond de 8 s.
  'encan:vendre': 45000, 'encan:gagne': 20000, 'encan:annuler': 20000, 'encan:etat': 20000,
};

/* Le prechargement demande la table ICI, une fois, plutot que d en tenir une
   copie. ⚠ SYNCHRONE ET C EST VOULU : c est un seul aller-retour, au tout
   premier appel, et il doit etre resolu AVANT que le premier plafond ne se pose.
   Une promesse ferait courir la premiere operation sans plafond du tout. */
ipcMain.on('pont:limites', (e) => { e.returnValue = LIMITES_PONT; });

/* ⚠ LA FENETRE INVENTAIRE SE TIENT A JOUR TOUTE SEULE (demande du 2026-08-08 :
   << si on met a jour un produit, l inventaire natif doit prendre ses
   modifications sans rafraichissement >>). Quand une operation qui CHANGE les
   produits ou le stock REUSSIT, on demande a la fenetre Inventaire de se
   relire — JAMAIS a celle qui vient d agir (ses propres ecrans rechargent
   deja), et c est la PAGE qui choisit le bon moment : elle refuse pendant une
   saisie ou sous un voile (la regle << ne jamais redessiner pendant une
   saisie >>). Meme mecanique que szRevenir : un crochet execute, inerte si la
   page ne le porte pas. */
const OPS_QUI_CHANGENT_L_INVENTAIRE = new Set([
  'produit:enregistrer',
  'stock:enregistrer', 'stock:supprimer', 'stock:skuUn', 'stock:skuTous',
  'stock:skuPad6', 'stock:venteFinale', 'stock:vendre', 'stock:skuLot', 'stock:vendreLot',
  'stock:entrepotEcrire', 'stock:entrepotSupprimer',
  /* ⚠ RENOMMER UN LIEU RECOMPOSE LE LIBELLE DE SES EMPLACEMENTS : l Inventaire
     ouvert a cote afficherait encore l ancien nom du batiment. */
  'stock:lieuEcrire', 'stock:lieuSupprimer',
  'caisse:vendre', 'retour:finaliser', 'remboursement:ecrire',
  // La file de la caisse hors ligne (2026-11-22) DÉCOMPTE le stock des ventes qu'elle envoie.
  'caisse:fileEnvoyer', 'caisse:fileRelancer',
  /* ⚠ ELLE DECOMPTE LE STOCK quand Square confirme le paiement : l Inventaire
     ouvert a cote doit le voir sans qu on le rafraichisse a la main. */
  'caisse:verifierPaiement',
  // Attacher une photo ECRIT sur la fiche : l Inventaire ouvert a cote doit la
  // voir sans qu on le rafraichisse a la main.
  'photos:attacher',
]);
const actualiserFenetres = (cles, sender) => {
  (cles || []).forEach((cle) => {
    const win = fenetresNatives.get(cle);
    if (win && !win.isDestroyed() && (!sender || win.webContents !== sender)) {
      win.webContents.executeJavaScript('window.szActualiser && window.szActualiser()', true).catch(() => {});
    }
    // Le meme ecran peut vivre ANCRE dans la fenetre principale : il se tient
    // a jour de la meme facon.
    const a = ancrees.get(cle);
    if (a && a.view && !a.view.webContents.isDestroyed() && (!sender || a.view.webContents !== sender)) {
      a.view.webContents.executeJavaScript('window.szActualiser && window.szActualiser()', true).catch(() => {});
    }
  });
};
// Le tableau de bord suit davantage d ecritures que l inventaire : toute
// operation qui change une commande, un retour ou un remboursement le fait
// bouger aussi.
const OPS_QUI_CHANGENT_LE_TABLEAU = new Set([
  'commande:statut', 'commande:prete', 'commande:expedier',
  'commandes:statutEcrire', 'commandes:supprimerEcrire', 'commandes:fraisEcrire',
  // Remettre une commande en place la fait revenir dans les chiffres du jour.
  'commandes:corbeille:restaurer',
  'expedition:confirmer', 'retour:enregistrer', 'retour:recu', 'retour:litige',
  'client:ecrire', 'client:purger', 'client:restaurer',
  'archives:reactiver', 'factures:payer', 'factures:supprimer',
  // (2026-11-20) L objectif epingle s affiche au tableau de bord.
  'objectifs:ecrire', 'objectifs:supprimer',
  // (2026-11-22) Un pointage fait a la caisse se voit dans la fenetre Employes ouverte.
  'employes:pointer', 'employes:pointage', 'employes:fiche', 'employes:quart',
  'employes:conge', 'employes:taux', 'employes:approuver', 'employes:rouvrir',
  'employes:ajouter', 'employes:retirer',
]);

/* ══ LES LIBELLÉS TRADUITS SUR LE TRAJET ════════════════════════════════════
 * ⚠⚠⚠ SA CAPTURE DU 2026-09-13 : une pastille « Confirmée » et une pastille
 * « Payée », en français, sous des en-têtes NUMBER / CUSTOMER / TOTAL / STATUS.
 * Ses mots : « les status sont toujours pas traduit et c'est partout sur
 * l'application ».
 *
 * ⚠⚠ CES MOTS NE SONT DANS AUCUN FICHIER DE LA COQUILLE. Le site les compose
 * (`ORDER_STATUS[o.status]` dans `admin.js`) et les envoie DÉJÀ EN FRANÇAIS ;
 * la fenêtre ne fait que les afficher. Les cinq bancs de langue relèvent la
 * SOURCE, ou dessinent la page SANS DONNÉES — aucun ne pouvait voir une phrase
 * qui arrive par le réseau.
 * ➡ **UN TEXTE QUI ARRIVE AVEC LES DONNÉES N'EST DANS AUCUN FICHIER DE LA
 *   FENÊTRE.** Quatrième forme de la même leçon, après la page qui déclarait sa
 *   langue, les unités fabriquées à l'exécution, et les phrases enveloppées
 *   sans entrée.
 *
 * ⚠⚠ POURQUOI ICI ET PAS DANS LA FENÊTRE. J'ai d'abord posé un lexique dans le
 * script de chaque page. Deux bancs l'ont refusé, et ils avaient raison : une
 * table français→anglais posée dans la page, c'est trente-trois mots français
 * DANS la page anglaise. Traduire sur le trajet ne met rien du tout dans la
 * page — et les quarante affichages n'ont pas eu à bouger.
 *
 * ⚠ CE QUE LE LEXIQUE NE CONNAÎT PAS RESSORT MOT POUR MOT. Ces mêmes champs
 * portent aussi des DONNÉES : le nom d'un segment, d'une campagne, d'un
 * fournisseur — écrit par quelqu'un. « La traduction ne touche que ce qu'on
 * lit, jamais ce qui est écrit. »
 * ⚠ ET ON NE TOUCHE QUE LES CHAMPS NOMMÉS `…Libelle` / `libelle` : c'est la
 * convention que le site emploie déjà pour dire « ceci est fait pour être lu ».
 * Un champ voisin qui porterait un identifiant n'est pas approché.
 *
 * Garde : `tools/banc-langue-libelles.js`, qui confronte le lexique aux tables
 * du site DANS LES DEUX SENS et éprouve cette fonction-ci. */
const { LIBELLES_EN } = require('./langue/libelles');
const _unLibelle = (v) => {
  if (typeof v !== 'string') return v;
  try { if (require('./langue').langueCourante() !== 'en') return v; } catch (er) { return v; }
  return Object.prototype.hasOwnProperty.call(LIBELLES_EN, v) ? LIBELLES_EN[v] : v;
};
const _traduireLibelles = (x, prof) => {
  const p = prof || 0;
  /* ⚠ UNE BORNE DE PROFONDEUR : une réponse du site est une structure qu'on ne
     contrôle pas. Un cycle ou un arbre trop creux ferait boucler le processus
     PRINCIPAL — donc toute l'application, pas seulement une fenêtre. */
  if (p > 8 || x === null || typeof x !== 'object') return x;
  if (Array.isArray(x)) { for (let i = 0; i < x.length; i++) x[i] = _traduireLibelles(x[i], p + 1); return x; }
  /* ⚠⚠⚠ LE COUPLE << CODE + TEXTE >>, ET POURQUOI IL EST SUR. Sa capture du
     2026-09-13, Studio virtuel : sept jetons de filtre en francais
     (<< Jamais traitée >>, << Détourée (fond transparent) >>…) sur un ecran
     anglais. Ils viennent du SITE, qui les envoie en  { cle, nom }  — et la
     regle d ici ne regardait que les cles finissant par << Libelle >>.
     ⚠ CE QUI REND LA TRADUCTION SANS RISQUE ICI : l objet porte les DEUX
     faces d une meme chose. `cle` est ce qui est RENVOYE au site quand on
     choisit le jeton ; `nom` est ce qui est LU a l ecran. Traduire `nom`
     pendant que `cle` reste intacte, c est exactement la doctrine — on ne
     traduit que ce qui se lit, jamais ce qui s ecrit.
     ⚠ ET C EST POURQUOI ON EXIGE LA PRESENCE DE `cle`. Un `nom` tout seul peut
     etre le nom d une personne, d un produit, d un fournisseur : de la donnee.
     C est la cle a cote qui prouve que le texte n est qu un affichage. */
  /* ⚠ `key` COMPTE AUTANT QUE `cle`. Le site ecrit les deux selon l endroit :
     les jetons de filtre arrivent en { cle, nom }, le modele des permissions en
     { key, label, desc }. C est la meme forme — un code qui repart, un texte qui
     se lit — et la refuser sur un nom anglais laisserait la moitie du modele des
     ACCES en francais sur une page anglaise (refonte #103, 2026-09-13). */
  const coupleCodeTexte = (typeof x.cle === 'string') || (typeof x.key === 'string');
  for (const k of Object.keys(x)) {
    if (/[Ll]ibelle$/.test(k)) x[k] = _unLibelle(x[k]);
    /* ⚠⚠ `desc` EST AUSSI DU TEXTE QUI SE LIT, et c est meme le plus important
       de cet ecran : c est la phrase qui dit CE QU UN DROIT OUVRE. La laisser
       en francais rendrait l infobulle inutile a qui travaille en anglais —
       c est-a-dire exactement la personne a qui elle est destinee. */
    else if (coupleCodeTexte && (k === 'nom' || k === 'label' || k === 'titre' || k === 'desc')) x[k] = _unLibelle(x[k]);
    /* ⚠⚠ `genre` EST TOUJOURS UN LIBELLE, JAMAIS UNE DONNEE. Le site le CALCULE
       a l envoi (`l.type === 'campaign' ? 'Campagne' : 'Chaîne'`) : il n est
       lu nulle part, ecrit nulle part, et n existe que pour etre affiche. Sa
       capture du 2026-09-13, journal d envoi : la colonne KIND en anglais et
       cinq << Chaîne >> dessous.
       ⚠ ET LA TRADUCTION NE PEUT RIEN CASSER MEME SI JE ME TROMPE : `_unLibelle`
       ne remplace QUE ce que le lexique connait mot pour mot, et seulement en
       anglais. Un `genre` inattendu ressort intact. */
    else if (k === 'genre') x[k] = _unLibelle(x[k]);
    else x[k] = _traduireLibelles(x[k], p + 1);
  }
  return x;
};

const VITRINES = ['pos-client', 'encan-ecran'];
const _deVitrine = (e) => VITRINES.some((c) => { const w = fenetresNatives.get(c); return !!(w && !w.isDestroyed() && e && e.sender === w.webContents); });
/* ══ UNE ÉCRITURE À LA FOIS, ET JAMAIS DEUX FOIS (2026-11-28, ses mots : « après avoir cliqué sur supprimer
   définitivement, le serveur prend tellement de temps à se rafraîchir qu'on peut relancer une autre suppression », puis
   « assure-toi de mettre ce genre de contrôle sur toutes les données qui sont modifiées en attente du serveur ») ══════
   Toute ÉCRITURE de toute fenêtre passe ici. Sa clé : le module + la FICHE visée (1er argument, ou son id).
   · la MÊME écriture, relancée pendant que la première attend (double clic, second « Supprimer », menu rouvert) : elle
     n'est PAS rejouée — elle reçoit la réponse de la première ;
   · une AUTRE écriture sur la même fiche : elle ATTEND son tour, et part après la réponse du serveur.
   ⚠ La caisse, l'encan et la VENTE au stock en sont exclus : scanner deux fois le même article, ce sont DEUX unités
   (ils ont leur propre file, rejouable sans double). Les autres écritures du stock (lieux, entrepôts) sont gardées. Les lectures ne sont pas touchées. */
const _ECR_EXCLUS = /^(caisse|encan):|^stock:vendre/;   // la vente au scan : deux scans = deux unites
const _ECR_LECTURE = /^(lire|.*Lire|apercu|.*Apercu|donnees|.*Donnees|etat|.*Etat|chercher|recherche|.*Chercher|liste|.*Liste)$/i;
const _ECR_GESTE = /(ecrire|supprim|enregistr|valider|prelever|envoy|statut|rembours|creer|ajout|retir|publi|approuv|rouvrir|import|annul|bascul|appliqu|payer|compos|traiter|expedi|copier|depos|planifi|confirm|renvoy|etiquette|coeur)/i;
const _ecrituresEnVol = new Map();
const _estEcriture = (op) => {
  if (_ECR_EXCLUS.test(op)) return false;
  if (OPS_CRITIQUES.has(op)) return true;
  const action = op.split(':').pop() || '';
  return !_ECR_LECTURE.test(action) && _ECR_GESTE.test(action);
};
const _cibleEcriture = (args) => {
  const a = Array.isArray(args) ? args[0] : undefined;
  if (typeof a === 'string' || typeof a === 'number') return String(a);
  if (a && typeof a === 'object') { const id = a.id || a.aboId || a.orderId || a.staffId; if (id) return String(id); }
  return '';
};
const _ecrireUneFois = (opN, args, lancer) => {
  const cible = _cibleEcriture(args);
  const cle = opN.split(':')[0] + '|' + (cible || ('*' + opN));
  let sig = opN + '|?';
  try { sig = opN + '|' + JSON.stringify(args === undefined ? null : args).slice(0, 4000); } catch (er) {}
  const enCours = _ecrituresEnVol.get(cle);
  if (enCours && enCours.sig === sig) {
    try { _journalFenetre('ecriture en double ignoree : ' + opN + (cible ? ' (' + cible + ')' : '')); } catch (er) {}
    return enCours.promesse;
  }
  const avant = enCours ? enCours.promesse.then(() => null, () => null) : Promise.resolve();
  const promesse = avant.then(() => lancer()).finally(() => {
    const x = _ecrituresEnVol.get(cle);
    if (x && x.promesse === promesse) _ecrituresEnVol.delete(cle);
  });
  _ecrituresEnVol.set(cle, { sig, promesse });
  return promesse;
};
ipcMain.handle('pont:appeler', (e, op, args) => {
  // (2026-12-03) l'import fournisseur : promotions lues et panier rempli chez le fournisseur — ops de la coquille
  // (2026-12-27) Mon profil › Ce poste : les options de l'ordinateur, réglées par la coquille elle-même
  if (String(op || '') === 'coquille:poste') { if (_deVitrine(e)) return { ok: false, motif: 'droit' }; try { return _posteEtat(); } catch (er) { return { ok: false, motif: 'echec' }; } }
  if (String(op || '') === 'coquille:posteRegler') return _deVitrine(e) ? { ok: false, motif: 'droit' } : _posteRegler(String((args || [])[0] || ''), !!(args || [])[1]);
  if (String(op || '') === 'import:lirePromotions') return _deVitrine(e) ? { ok: false, motif: 'droit' } : importPromotions((args || [])[0]);
  if (String(op || '') === 'import:panierFournisseur') return _deVitrine(e) ? { ok: false, motif: 'droit' } : importPanier((args || [])[0]);
  if (String(op || '') === 'import:logo') return _deVitrine(e) ? { ok: false, motif: 'droit' } : Collecteur.logo({ site: String(_imp((args || [])[0]).site || '').slice(0, 300) }).catch(() => ({ ok: false, motif: 'echec' }));
  /* (2026-12-13) La recherche par photo (ressemblance calculée ICI : une page ne lit pas les pixels d'une image d'un
     autre domaine) et la lecture d'un fichier de produits (Excel, CSV ; un PDF arrive déjà lu par pdf.js). Bornés ici. */
  if (String(op || '') === 'import:comparerPhotos') {
    if (_deVitrine(e)) return { ok: false, motif: 'droit' };
    const d = _imp((args || [])[0]);
    const photo = String(d.photo || '');
    if (photo.length > 3 * 1024 * 1024) return { ok: false, motif: 'photo_invalide' };
    return Collecteur.comparerPhotos({ photo, urls: (Array.isArray(d.urls) ? d.urls : []).slice(0, 40) }).catch(() => ({ ok: false, motif: 'echec' }));
  }
  if (String(op || '') === 'import:lireFichier') {
    if (_deVitrine(e)) return { ok: false, motif: 'droit' };
    const d = _imp((args || [])[0]);
    const data = typeof d.data === 'string' ? d.data : '';
    if (data.length > 36 * 1024 * 1024) return { ok: false, motif: 'fichier_trop_lourd' };
    const pages = Array.isArray(d.pages) ? d.pages.slice(0, 60).map((p) => ({ l: Number(p && p.l) || 0, h: Number(p && p.h) || 0,
      textes: (Array.isArray(p && p.textes) ? p.textes : []).slice(0, 4000).map((t) => ({ t: String((t && t.t) || '').slice(0, 300), x: +t.x || 0, y: +t.y || 0, h: +t.h || 0, l: +t.l || 0 })),
      images: (Array.isArray(p && p.images) ? p.images : []).slice(0, 60).map((i) => ({ x: +i.x || 0, y: +i.y || 0, l: +i.l || 0, h: +i.h || 0, data: String((i && i.data) || '').slice(0, 2 * 1024 * 1024) })) })) : null;
    try { return Collecteur.lireFichier({ nom: String(d.nom || '').slice(0, 200), data: pages ? '' : data, pages }); }
    catch (er) { return { ok: false, motif: 'fichier_illisible', detail: String((er && er.message) || er).slice(0, 200) }; }
  }
  /* (2026-12-20) Le catalogue entier d'un fournisseur et la photo d'une ligne comparée à lui seul ; la recherche par image
     d'Alibaba dans un volet (elle choisit, le volet rend le lien). Bornés ici. */
  if (String(op || '') === 'import:comparerCatalogue') {
    if (_deVitrine(e)) return { ok: false, motif: 'droit' };
    const d = _imp((args || [])[0]);
    const photo = String(d.photo || '');
    if (photo.length > 3 * 1024 * 1024) return { ok: false, motif: 'photo_invalide' };
    return Collecteur.comparerCatalogue({ photo, site: String(d.site || '').slice(0, 300),
      mots: (Array.isArray(d.mots) ? d.mots : []).slice(0, 16).map((m) => String(m || '').slice(0, 30)) }).catch(() => ({ ok: false, motif: 'echec' }));
  }
  if (String(op || '') === 'import:chercherRef') {
    if (_deVitrine(e)) return { ok: false, motif: 'droit' };
    const d = _imp((args || [])[0]);
    // seulement les références déjà connues au poste : aucune page n'est lue
    if (Array.isArray(d.refs)) return Collecteur.chercherRef({ site: String(d.site || '').slice(0, 300), refs: d.refs.slice(0, 2000).map((r) => String(r || '').slice(0, 60)) }).catch(() => ({ ok: false, motif: 'echec' }));
    return Collecteur.chercherRef({ site: String(d.site || '').slice(0, 300), ref: String(d.ref || '').slice(0, 60),
      mots: (Array.isArray(d.mots) ? d.mots : []).slice(0, 16).map((m) => String(m || '').slice(0, 30)) }).catch(() => ({ ok: false, motif: 'echec' }));
  }
  if (String(op || '') === 'import:verifierAlibaba') {
    if (_deVitrine(e)) return { ok: false, motif: 'droit' };
    return Collecteur.verifierAlibaba({ url: String(_imp((args || [])[0]).url || '').slice(0, 1000) }, { T: TK }).catch(() => ({ ok: false, motif: 'echec' }));
  }
  if (String(op || '') === 'import:catalogue') {
    if (_deVitrine(e)) return { ok: false, motif: 'droit' };
    const d = _imp((args || [])[0]);
    return Collecteur.catalogue({ site: String(d.site || '').slice(0, 300), relire: !!d.relire })
      .then((r) => (r && r.ok ? { ok: true, n: r.n } : r)).catch(() => ({ ok: false, motif: 'echec' }));
  }
  if (String(op || '') === 'import:rechercheImage') {
    if (_deVitrine(e)) return { ok: false, motif: 'droit' };
    const d = _imp((args || [])[0]);
    const photo = String(d.photo || '');
    if (photo.length > 3 * 1024 * 1024) return { ok: false, motif: 'photo_invalide' };
    const tx = d.textes && typeof d.textes === 'object' ? d.textes : {};
    return Collecteur.rechercheImage({ photo, textes: { attente: String(tx.attente || ''), pasProduit: String(tx.pasProduit || ''),
      retenu: String(tx.retenu || ''), bouton: String(tx.bouton || '') } }, { T: TK }).catch(() => ({ ok: false, motif: 'echec' }));
  }
  if (String(op || '') === 'import:rechercheImageChoix') return _deVitrine(e) ? { ok: false, motif: 'droit' } : Collecteur.rechercheImageChoix();
  // Les ventes de l'encan ne partent QUE du processus principal (src/encan-vente.js) : aucune page ne les déclenche.
  if (/^encan:/.test(String(op || ''))) return { ok: false, motif: 'droit' };
  /* (2026-10-25, audit F2) LES ÉCRANS TOURNÉS VERS LE PUBLIC (affichage client, écran filmé de l encan) ne
     commandent rien : ils portent le même préchargement que les autres fenêtres, donc `szPont.appeler` avec la
     session de l administratrice. Seule la lecture de l état de la caisse leur est permise. */
  if (_deVitrine(e) && String(op || '') !== 'caisse:etat') return { ok: false, motif: 'droit' };
  /* LA PLANCHE AVERY S'OUVRE DANS LA FENÊTRE PRINCIPALE (2026-10-28, signalé deux fois : « en arrière-plan »). Le
     voile du site (_dockVoileBoite) règle la vue ancrée ; mais le Centre d'impression DÉTACHÉ restait devant la
     fenêtre principale. Planche prête → la fenêtre principale passe au premier plan. */
  if (String(op || '') === 'promo:planche') {
    return Promise.resolve(executerOpSite('promo:planche', args, e.sender)).then((r) => {
      if (r && r.ok && mainWindow && !mainWindow.isDestroyed()) {
        try { if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.show(); mainWindow.focus(); } catch (er) {}
      }
      return r;
    });
  }
  const opN = String(op || '');
  const lancer = () => {
    if (OPS_CRITIQUES.has(opN)) {
      if (_majVerrou) return { ok: false, motif: 'maj_en_cours' };
      _opsCritiquesEnVol++;
      return Promise.resolve().then(() => executerOpSite(opN, args, e.sender))
        .finally(() => { _opsCritiquesEnVol = Math.max(0, _opsCritiquesEnVol - 1); });
    }
    // la fiche produit ouverte montre elle-même son aperçu 3D : la carte flottante se tait pour ce produit
    if (opN === 'generations:etat' && args && args[0] && args[0].fiche) { try { taches.ficheSuit(String(args[0].fiche).slice(0, 80), args[0].garder); } catch (er) {} args = []; }
    return executerOpSite(opN, args, e.sender);
  };
  if (_estEcriture(opN)) return _ecrireUneFois(opN, args, lancer);
  return lancer();
});
// L'APERÇU 3D, PRÉPARÉ AU POSTE (7.16.0) : le modèle rendu par Fal.ai (17 à 20 Mo) est téléchargé
// ICI puis compressé (modele3d.js : matière mate, textures 1024 px, géométrie simplifiée + Draco),
// et rendu en donnée à la fenêtre Produit, qui le dépose à l'enregistrement. Domaines de Fal.ai
// seulement ; 60 Mo au plus.
ipcMain.handle('modele3d:preparer', async (_e, url) => {
  try {
    const u = new URL(String(url || ''));
    if (u.protocol !== 'https:' || !/(^|\.)(fal\.media|fal\.run|fal\.ai)$/i.test(u.hostname)) return { ok: false, detail: 'adresse refusée' };
    const r = await fetch(u.href, { signal: AbortSignal.timeout(120000) });
    if (!r.ok) return { ok: false, detail: 'téléchargement ' + r.status };
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 60 * 1024 * 1024) return { ok: false, detail: 'modèle trop lourd' };
    const { compresserGlb } = require('./modele3d');
    const c = await compresserGlb(buf);
    if (c.apres > 5.5 * 1024 * 1024) return { ok: false, detail: 'modèle compressé encore trop lourd' };
    return { ok: true, dataUrl: 'data:model/gltf-binary;base64,' + c.glb.toString('base64'), avant: c.avant, apres: c.apres };
  } catch (e) { return { ok: false, detail: String((e && e.message) || e).slice(0, 200) }; }
});
// L'APERÇU 3D DE THE NEW BLACK, ÉTAPE PAR ÉTAPE (2026-10-18) — appelé par la FILE DES GÉNÉRATIONS de la page principale
// (sandrizaDesktop.modele3dTnb) : téléchargement, recalage et projection des vraies photos devant/dos, couleur,
// compression, conformité. Le calcul lourd tourne dans un fil à part (modele3d-tache.js). Voir modele3d.js.
ipcMain.handle('modele3d:tnb', async (_e, etape, jeton, a, b) => {
  try {
    const { tnb } = require('./modele3d');
    const r = await tnb(String(etape || ''), jeton, a, b);
    return Object.assign({ ok: true }, r);
  } catch (e) { return { ok: false, detail: String((e && e.message) || e).slice(0, 300) }; }
});
// LA PHOTO EN LIGNE RENDUE EN DONNEE (voir imageLocale, pont-preload.js). HTTPS, domaines de la
// boutique et de son stockage seulement, une image, 15 Mo au plus, 15 s au plus.
/* ══ L'IMPORT DE PRODUITS DEPUIS LE SITE D'UN FOURNISSEUR (8.33.0) ══════════════════════════════════════════
   Le collecteur (src/import-fournisseur.js) lit les pages des fournisseurs : le site ne le peut pas (CORS). Il ne
   rend que des DONNÉES (textes, adresses, photos en data:) ; tout ce qui s'enregistre passe ensuite par le pont, qui
   garde les droits et les règles. Chaque entrée est bornée ici : la page qui appelle ne dicte ni la taille ni la forme. */
const Collecteur = require('./import-fournisseur');
const _imp = (o) => (o && typeof o === 'object') ? o : {};
ipcMain.handle('import:chercher', (_e, o) => { const d = _imp(o);
  return Collecteur.chercher({ site: String(d.site || '').slice(0, 300), recherche: String(d.recherche || '').slice(0, 400), nom: String(d.nom || '').slice(0, 120) })
    .catch((e) => ({ ok: false, motif: 'echec', detail: String((e && e.message) || e).slice(0, 200) })); });
ipcMain.handle('import:extraire', (_e, o) => { const d = _imp(o);
  return Collecteur.extraire({ url: String(d.url || '').slice(0, 1000), site: String(d.site || '').slice(0, 300) })
    .catch((e) => ({ ok: false, motif: 'echec', detail: String((e && e.message) || e).slice(0, 200) })); });
ipcMain.handle('import:images', (_e, urls) => Collecteur.telechargerImages((Array.isArray(urls) ? urls : []).slice(0, 12).map((u) => String(u || '').slice(0, 1000)))
  .then((l) => ({ ok: true, images: l })).catch(() => ({ ok: false, motif: 'echec' })));
/* (2026-12-03) Les promotions affichées par le fournisseur, et SON panier rempli d'avance : les adresses sont bâties
   ICI (Collecteur.liensPanier) et ne s'ouvrent dans le navigateur que si elles restent sur son site, en https.
   ⚠ Elles passent par `pont:appeler` (ops de la COQUILLE, jamais envoyées au site) : un préchargement ne se corrige pas
   par correctif, et ces deux portes devaient partir dans le correctif. */
const TK = require('./langue').tr('panierrobot');
const _recettesChemin = () => path.join(app.getPath('userData'), 'import-paniers.json');
const _recettesPanier = () => { try { const o = JSON.parse(fs.readFileSync(_recettesChemin(), 'utf8')); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; } };
const _ecrireRecettesPanier = (o) => { try { fs.writeFileSync(_recettesChemin(), JSON.stringify(o, null, 1)); } catch (e) {} };
const importPromotions = (o) => Collecteur.promotions({ site: String(_imp(o).site || '').slice(0, 300) })
  .catch(() => ({ ok: false, motif: 'echec' }));
const importPanier = (o) => { const d = _imp(o);
  const r = Collecteur.liensPanier({ site: String(d.site || '').slice(0, 300), plateforme: String(d.plateforme || '').slice(0, 20),
    lignes: Array.isArray(d.lignes) ? d.lignes.slice(0, 100) : [], code: String(d.code || '').slice(0, 30) });
  /* (2026-12-03) Aucun lien ne remplit son panier : le ROBOT le fait dans une fenêtre, et retient la « recette » de ce
     site (le bouton d'ajout, le champ de quantité, l'adresse du panier) dans userData/import-paniers.json. */
  if (!r.ok && r.motif === 'panier_impossible') {
    let origine = '';
    try { origine = new URL(String(d.site || '')).origin; } catch (e) { origine = ''; }
    const recettes = _recettesPanier();
    return Collecteur.remplirPanierRobot({ site: String(d.site || '').slice(0, 300), nom: String(d.nom || '').slice(0, 80), code: String(d.code || '').slice(0, 30),
      lignes: Array.isArray(d.lignes) ? d.lignes.slice(0, 100) : [] }, {
      recette: recettes[origine] || {},
      apprendre: (patch) => { const t = _recettesPanier(); t[origine] = Object.assign({}, t[origine] || {}, patch, { maj: new Date().toISOString() }); _ecrireRecettesPanier(t); },
      T: TK,
    });
  }
  if (!r.ok) return r;
  const org = new URL(r.liens[0]).origin;
  if (!/^https:/.test(org) || !r.liens.every((u) => { try { return new URL(u).origin === org; } catch (e) { return false; } })) return { ok: false, motif: 'hors_site' };
  // WooCommerce : un lien par article, un instant entre chacun (le panier du navigateur se remplit dans l'ordre).
  r.liens.forEach((u, i) => setTimeout(() => { try { shell.openExternal(u); } catch (e) {} }, i * 900));
  return { ok: true, plateforme: r.plateforme, n: r.liens.length };
};
ipcMain.handle('import:detecter', (_e, o) => Collecteur.detecter({ site: String(_imp(o).site || '').slice(0, 300) })
  .catch(() => ({ ok: false, motif: 'echec' })));
ipcMain.handle('image:locale', async (_e, url) => {
  try {
    const u = new URL(String(url || ''));
    if (u.protocol !== 'https:') return null;
    if (!/(^|\.)(r2\.dev|r2\.cloudflarestorage\.com|sandriza\.com|sandriza\.ca)$/i.test(u.hostname)) return null;
    const r = await fetch(u.href, { signal: AbortSignal.timeout(15000) });
    if (!r.ok) return null;
    const type = String(r.headers.get('content-type') || '').split(';')[0].trim();
    if (!/^image\//i.test(type)) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 15 * 1024 * 1024) return null;
    return 'data:' + type + ';base64,' + buf.toString('base64');
  } catch (e) { return null; }
});
/* ⚠⚠ LA PORTE DU SITE, UNE SEULE (2026-10-02). Elle vivait DANS le gestionnaire
   `pont:appeler` ; les notifications de rappels (src/rappels-notif.js) ont
   besoin de la meme — meme liste blanche, meme plafond, meme traduction des
   libelles. La recopier aurait fait une seconde porte qui divergerait au
   premier correctif. `emetteur` : la fenetre qui appelle (null depuis le
   processus principal) — elle n est pas rafraichie par sa propre ecriture. */
/* ══ UNE OPÉRATION PAYANTE EN COURS DE DÉPART RETIENT SA FENÊTRE (2026-10-21, son signalement : « j ai fermé la
   fenêtre avant que la génération 3D ne démarre : je ne sais pas si l appel a eu lieu ni si j ai été facturée —
   assure-toi, au moment où tu commets un frais, que l opération soit bien démarrée avant de permettre de quitter »).
   Tant qu une opération qui ENGAGE UN FRAIS n a pas répondu (lancée, ou refusée), sa fenêtre ne se ferme pas : elle
   le dit, et se ferme d elle-même dès la réponse. (L appel, lui, vit dans la page principale : fermer la fenêtre ne
   l arrêtait pas — mais rien ne permettait de le savoir.) ════════════════════════════════════════════════════════ */
/* (2026-10-25, audit F2) UNE LISTE NOMMÉE, et non plus une expression : `:lancer` ne reconnaissait pas
   `atelier:modele3dLancer` (10 crédits), et `renduTnb`, `rendrePhoto`, `photoIa`, `fibres:analyser` n y
   figuraient pas — leur fenêtre se fermait pendant le départ du frais. Une op payante NOUVELLE s ajoute ICI,
   à côté de LIMITES_PONT. */
const PAYANTS = new Set([
  'photos:isoler', 'studio:traiter', 'lot:traiter', 'photos:traiter', 'photos:lot', 'photos:fondAppliquer',
  'promo:lot', 'atelier:apercu3d', 'produit:mesureMasque', 'chaines:traiter', 'liquidation:lot',
  'produit:grosPlanZone', 'produit:grosPlan', 'produit:plier', 'generations:lancer3d',
  'atelier:modele3dLancer', 'atelier:renduTnb', 'atelier:rendrePhoto', 'produit:photoIa', 'fibres:analyser',
  'cabine:essayer', 'importphotos:analyser', 'importphotos:regrouper', 'importphotos:studioUn', 'importphotos:decomposerPiece', 'produit:ensPiece', 'produit:photoRefaire', 'importphotos:droitesPlan', 'importphotos:refaireFinition', 'importphotos:rediger', 'importphotos:cabinePiece',
]);
const payantsEnCours = new Map();   // wc.id -> nombre d opérations payantes en vol
const fermerApres = new Map();      // wc.id -> () => fermer, quand la personne a demandé à fermer pendant ce temps
const payantsDe = (wcId) => payantsEnCours.get(wcId) || 0;
const retenirFermeture = (wc, fermer) => {
  if (!wc || !payantsDe(wc.id)) return false;
  fermerApres.set(wc.id, fermer);
  try {
    wc.executeJavaScript('window.szDire && szDire(' + JSON.stringify(
      'Un traitement payant est en train de démarrer : la fenêtre se fermera d’elle-même dès qu’il sera lancé.') + ', "att")', true).catch(() => {});
  } catch (e) {}
  return true;
};
async function executerOpSite(nom, args, emetteur) {
  /* (2026-12-02, sa capture de l'essai : « Twilio et TNB illisible ») LES MOTIFS DES SOLDES AU JOURNAL, une fois par
     changement : la barre n'affiche que « illisible », et la cause (session, clé, service) ne se devine pas. */
  /* (2026-12-02) « Rester connecté » du décompte, en natif : l'identité native n'a pas de minuterie à relancer — c'est
     la coquille qui compte (inactiviteNatifSurveiller) ; rester = refermer le décompte et son échéance. */
  /* (2026-12-02, sa capture : Publication « L'analyse n'a pas abouti » dans l'essai, et elle marche dans l'application normale)
     La publication (test → en ligne) n'est permise QUE par le serveur de production (lib-boutique-test.php bt_action :
     403 « depuis_la_production ») ; l'essai natif parle au serveur de TEST. Le refus arrivait comme une « connexion
     interrompue ». On le dit tel quel, sans appel voué à l'échec. */
  /* (2026-12-02, 9.3.0 en production : « je suis en production et j'ai ça ») ⚠ Ce raccourci valait pour TOUT le mode
     natif — écrit quand le natif n'existait que sur la boutique de test. Le natif tourne maintenant en PRODUCTION : seule
     la boutique de TEST est refusée d'avance ; la production appelle son serveur, qui publie. */
  if (natifAllume() && enTest() && /^config:bt:(sync|verrou)$/.test(nom)) return { ok: false, motif: 'depuis_la_production' };
  // (2026-12-04) « Se déconnecter » du décompte, en natif : la fermeture menée jusqu'au bout (voir fermerSessionNatif)
  if (nom === 'session:fermer' && natifAllume()) return await fermerSessionNatif('bouton du décompte');
  if (nom === 'session:rester' && natifAllume()) { cnxDire('inactivité : « Rester connecté »'); _travail.vu = Date.now(); fermerDecompte(); return { ok: true }; }
  if (nom === 'tableau:soldes' && natifAllume()) {
    /* (2026-12-02, journal de l'essai) les SOLDES partaient AVANT que la session native soit chargée (12:53:02 contre
       12:53:05) : les quatre services répondaient « session requise » et la barre restait sur « illisible ». Un refus de
       SESSION est donc redemandé (3 fois, 4 s d'écart) au lieu d'être affiché. Chaque appel est écrit au journal. */
    const resume = (r) => ['twilio', 'tnb', 'fal', 'claude'].map((k) => k + '=' + ((r && r[k] && r[k].erreur) ? 'ERREUR ' + r[k].erreur + (r[k].motif ? ' (' + r[k].motif + ')' : '') : (r && r[k] ? 'ok' : '?'))).join(' · ');
    const refusSession = (r) => !r || r.ok === false || ['twilio', 'tnb', 'fal'].some((k) => r[k] && /session|unauthorized/i.test(String(r[k].erreur || '')));
    let r = null;
    for (let essai = 1; essai <= 4; essai++) {
      r = await executerOpSite0(nom, args, emetteur);
      try { cnxDire('soldes (essai ' + essai + ') : ' + (r && r.ok === false ? 'REFUS ' + (r.motif || r.error || '') : resume(r))); } catch (e) {}
      if (!refusSession(r) || essai === 4) break;
      await new Promise((ok) => setTimeout(ok, 4000));
    }
    /* (2026-12-02) TOUT en échec : la barre GARDE 10 MINUTES une réponse « ok » (appbar.js _soldesCache) — une réponse
       ratée d'avant la reconnexion restait donc affichée après. Sans aucun service lisible, on rend un refus : rien
       n'est gardé, la prochaine lecture redemande. */
    try { if (r && r.ok && ['twilio', 'tnb', 'fal', 'claude'].every((k) => !r[k] || r[k].erreur)) return { ok: false, motif: 'aucun_service' }; } catch (e) {}
    return r;
  }
  const finTravail = debuterTravail(nom, emetteur);
  const payant = !!(emetteur && !emetteur.isDestroyed() && PAYANTS.has(nom));
  if (!payant) { try { return await executerOpSite0(nom, args, emetteur); } finally { finTravail(); } }
  const id = emetteur.id;
  payantsEnCours.set(id, payantsDe(id) + 1);
  try { return await executerOpSite0(nom, args, emetteur); }
  finally {
    finTravail();
    const n = payantsDe(id) - 1;
    if (n > 0) payantsEnCours.set(id, n);
    else {
      payantsEnCours.delete(id);
      const f = fermerApres.get(id); fermerApres.delete(id);
      if (f) setTimeout(() => { try { f(); } catch (e) {} }, 300);
    }
  }
}
const ATTENDRE_LE_SITE = new Set(['encan:vendre']);
/* (2026-11-29) LES OPÉRATIONS EN VOL : le rechargement du site (voir « LE SITE A CHANGÉ ») n'a lieu que si aucune n'attend
   une réponse — recharger au milieu d'une génération ou d'un enregistrement perdrait son résultat. */
let _opsSiteEnVol = 0;
/* (2026-11-29) LE MOTEUR NATIF (src/moteur/) : une opération qu'il connaît s'exécute dans l'application, sans la page du
   site ; les autres passent par la page comme avant. « moteurRetour » (réglage du poste, liste d'opérations) les renvoie
   à l'ancien moteur sans relivrer — l'interrupteur de retour du plan. */
const MOTEUR = require('./moteur');
let _ctxMoteur = null;
/* ══ LE MODE NATIF (étape 8.3 — sa décision du 2026-11-30 : tout en natif) ══════════════════════════════════════════
   L'application SANS LA PAGE DU SITE : la connexion, la session, les données (mémoire chiffrée de l'application) et
   toutes les opérations migrées s'exécutent ici. ⚠ TROIS CONDITIONS, toutes nécessaires : la boutique de TEST
   (jamais la production), le réglage du poste « natif », et le cadre natif (c'est lui qui dessine l'administration —
   sans lui, la fenêtre principale EST la page). Lu une fois : changer le réglage demande de relancer l'application.
   Une opération pas encore migrée rend « pas_encore_natif » au lieu de chercher une page qui n'existe pas. */
let _natif = null;
const natifAllume = () => {
  if (_natif === null) { try { _natif = natifImpose() || (enTest() && reglages.get('natif') === true && cadreNatifAllume()); } catch (e) { _natif = false; } }
  return _natif;
};
let _memoireNative = null;
// la mémoire native est écrite une dernière fois quand l'application se ferme (le regroupement des écritures attend 300 ms)
app.on('before-quit', () => { try { if (_memoireNative) _memoireNative.vider(); } catch (e) {} });
const memoireNative = () => {
  if (_memoireNative) return _memoireNative;
  const { MemoireNative, coffreElectron } = require('./moteur/memoire');
  const { safeStorage } = require('electron');
  _memoireNative = new MemoireNative({ fichier: path.join(app.getPath('userData'), 'memoire', enTest() ? 'boutique-test.bin' : 'production.bin'), coffre: coffreElectron(safeStorage) });
  try { _memoireNative.charger(); } catch (e) {}
  return _memoireNative;
};
/* (2026-12-02, sa capture de la 9.3.0 : « encore pas mon logo et ma clé est rendu où ») CE QUE LE POSTE SAVAIT EN MODE
   CLASSIQUE. La mémoire native est un fichier NEUF : le nom retenu, le logo, le thème de la connexion et la liste des clés
   de CE poste vivaient dans le stockage de la page (adm.sandriza.com). Sans eux : champ vide, lettre « É », et l'écran ne
   propose plus la clé (clePosteConnue lit elg_staff_cle_poste). Ce sont aussi les clés que la fermeture de session GARDE. */
const CLES_DU_POSTE = ['elg_staff_remember_user', 'elg_cnx_fermeture', 'elg_login_theme', 'elg_brand_name', 'elg_logo_letter',
  'elg_logo_login', 'elg_logo_admin', 'elg_staff_cle_poste', 'elg_staff_cle_poste_ids', 'elg_staff_cle_refus', 'elg_staff_prenoms'];
/* (2026-12-22) CE QUI N'A PAS ENCORE DE COPIE AU SERVEUR, et que la fin de session effaçait comme le projet d'importation : les
   ventes hors ligne pas encore envoyées, les vidéos et images déjà payées, les files en cours. Gardé ICI en attendant que
   chacune vive au serveur (sa règle : rien au poste) — retirer une clé de cette liste seulement quand c'est fait. */
const CLES_SANS_COPIE = ['elg_caisse_file', 'elg_videos_ia', 'elg_img_collection', 'sz_studio_retours', 'sz_generations', 'elg_photo_lots', 'sz_import_photos'];
/* LA REPRISE, une fois par poste : une vue CACHÉE de la session par défaut (celle du mode classique) ouvre robots.txt de
   l'adresse de la boutique — un texte, aucun script du site ne s'exécute — et lit ces clés-là, rien d'autre. Une clé
   déjà présente dans la mémoire native n'est jamais écrasée. Hors ligne : on réessaiera au lancement suivant. 6 s au plus. */
const reprendreMemoireClassique = async () => {
  const M = memoireNative();
  if (M.get('sz_reprise_classique') === '1') return;
  const origine = new URL(enTest() ? APP_URL_TEST : APP_URL).origin;
  let vue = null;
  try {
    vue = new WebContentsView({ webPreferences: { session: session.defaultSession, javascript: true, sandbox: true, contextIsolation: true, nodeIntegration: false } });
    const charge = vue.webContents.loadURL(origine + '/robots.txt');
    await Promise.race([charge, new Promise((_, n) => setTimeout(() => n(new Error('délai')), 6000))]);
    const u = vue.webContents.getURL();
    if (new URL(u).origin !== origine) throw new Error('origine ' + u);
    const lu = await vue.webContents.executeJavaScript('(function(k){var r={};k.forEach(function(c){try{var v=localStorage.getItem(c);if(v!=null)r[c]=v;}catch(e){}});return r;})(' + JSON.stringify(CLES_DU_POSTE) + ')', true);
    let n = 0;
    for (const k of CLES_DU_POSTE) {
      if (lu && typeof lu[k] === 'string' && M.get(k) == null) { M.set(k, lu[k]); n++; }
    }
    // le logo relevé par l'écran de lancement (capturerMarque) quand la page ne l'avait plus en mémoire
    try { const mq = reglages.get('marque') || {}; if (mq.logo && M.get('elg_logo_login') == null && M.get('elg_logo_admin') == null) { M.set('elg_logo_login', String(mq.logo)); n++; } } catch (e) {}
    M.set('sz_reprise_classique', '1');
    cnxDire('mode natif : reprise de la mémoire du mode classique — ' + n + ' clé(s)');
  } catch (e) {
    cnxDire('mode natif : reprise du mode classique NON faite — ' + ((e && e.message) || e));
  } finally {
    try { if (vue) vue.webContents.close(); } catch (e) {}
  }
};
/* LA CLÉ D'IDENTIFICATION (WebAuthn) EN MODE NATIF. Le navigateur n'accorde une clé qu'à une page de la BONNE ORIGINE
   (celle du site, où la clé a été enregistrée) — une page « data: » n'en a aucune. La fenêtre de connexion est donc
   servie LOCALEMENT sous l'adresse du site, dans une partition qui lui est propre : son protocole https ne répond QUE
   cette page, tiré de l'application ; aucune requête ne part sur le réseau. La demande de clé (navigator.credentials)
   s'exécute dans cette vue, où la personne est en train d'agir (Windows Hello exige une fenêtre au premier plan). */
const PARTITION_CNX = 'sz-connexion-natif';
let _cnxProtocole = false;
const urlConnexionNative = () => { let o = 'https://admtest.sandriza.com'; try { o = new URL(appUrl()).origin; } catch (e) {} return o + '/__sz-connexion'; };
const poserProtocoleConnexion = () => {
  if (_cnxProtocole) return;
  const ses = session.fromPartition(PARTITION_CNX);
  ses.protocol.handle('https', (req) => {
    // ⚠ SÉCURITÉ : seulement à l'ORIGINE de l'application (pas « n'importe quel hôte /__sz-connexion »)
    try { const u = new URL(req.url); if (u.pathname === '/__sz-connexion' && u.origin === new URL(urlConnexionNative()).origin) return new Response(pageConnexion(), { headers: { 'content-type': 'text/html; charset=utf-8' } }); } catch (e) {}
    /* (2026-12-02, sa capture : « mes logos ne sont toujours pas là ») LE LOGO DE LA MARQUE : cette enceinte répondait 404
       à TOUT le reste, l'image de www.sandriza.com comprise (icône d'image cassée). On ne laisse passer que les IMAGES
       de la marque, sur les domaines de la boutique, en GET, relues par la session de l'application. */
    try {
      const u = new URL(req.url);
      if (req.method === 'GET' && /(^|\.)sandriza\.com$/i.test(u.hostname) && /^\/assets\/marque\/[\w\/.-]+\.(png|svg|webp|gif|jpe?g)$/i.test(u.pathname)) {
        return session.defaultSession.fetch(u.href, { method: 'GET' }).catch(() => new Response('', { status: 502 }));
      }
    } catch (e) {}
    return new Response('', { status: 404 });
  });
  // ⚠ SÉCURITÉ : https est servi ci-dessus ; tout le reste (http, ws…) est annulé — la vue de connexion ne parle qu'au moteur
  try { ses.webRequest.onBeforeRequest((d, cb) => cb({ cancel: !/^(https:|data:|blob:|devtools:)/i.test(String(d.url || '')) })); } catch (e) {}
  _cnxProtocole = true;
};
// navigator.credentials dans la vue de connexion : options et réponse sérialisées ({ __b64 } pour les octets)
const _JS_WEBAUTHN = '(async function(genre,o){'
  + 'function de(v){if(v&&typeof v==="object"&&typeof v.__b64==="string"&&Object.keys(v).length===1){var b=atob(v.__b64),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;}'
  + 'if(Array.isArray(v))return v.map(de);if(v&&typeof v==="object"){var r={};for(var k in v)r[k]=de(v[k]);return r;}return v;}'
  + 'function en(b){var u=new Uint8Array(b),s="";for(var i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return {__b64:btoa(s)};}'
  + 'try{var c=await navigator.credentials[genre==="create"?"create":"get"](de(o));if(!c)return {erreur:{name:"NotAllowedError",message:"annulé"}};'
  + 'var r={id:c.id,type:c.type,rawId:en(c.rawId),authenticatorAttachment:c.authenticatorAttachment||"",response:{clientDataJSON:en(c.response.clientDataJSON)}};'
  + 'if(c.response.authenticatorData)r.response.authenticatorData=en(c.response.authenticatorData);'
  + 'if(c.response.signature)r.response.signature=en(c.response.signature);'
  + 'if(c.response.userHandle)r.response.userHandle=en(c.response.userHandle);'
  + 'if(c.response.attestationObject)r.response.attestationObject=en(c.response.attestationObject);'
  + 'try{if(c.response.getTransports)r.response.transports=c.response.getTransports();}catch(e){}'
  + 'return {credential:r};}catch(e){return {erreur:{name:(e&&e.name)||"NotAllowedError",message:String((e&&e.message)||e)}};}})';
const webauthnNatif = async (genre, o) => {
  const v = vueConnexion; const wc = v && v.webContents;
  if (!wc || wc.isDestroyed()) return { erreur: { name: 'NotSupportedError', message: 'La fenêtre de connexion est fermée.' } };
  try { return await wc.executeJavaScript(_JS_WEBAUTHN + '(' + JSON.stringify(String(genre)) + ',' + JSON.stringify(o) + ')', true); }
  catch (e) { return { erreur: { name: 'NotAllowedError', message: String((e && e.message) || e) } }; }
};
const appelCoquille = async (canal, ...args) => {
  const f = _gestionnairesIpc.get(canal);
  if (!f) return undefined;
  const wc = (mainWindow && !mainWindow.isDestroyed()) ? mainWindow.webContents : null;
  return f({ sender: wc, senderFrame: wc ? wc.mainFrame : null }, ...args);
};
const _rien = () => {};
let _posDernierNatif = null;
/* LE MENU DU HAUT EN MODE NATIF (src/moteur/menu-natif.js) : sans page, personne n'envoie le modèle — la coquille le
   construit (pièces d'appbar.js copiées, identité native : entrées filtrées par les DROITS comme sur le site) et le peint
   par son gestionnaire habituel (menu:modele). Repoussé à la connexion, à la déconnexion et après un réglage. */
const menuNatifEnvoyer = () => {
  if (!natifAllume()) return;
  try {
    const Staff = ctxMoteur().identite(); if (!Staff) return;
    const M = memoireNative();
    let u = null; try { u = new URL(appUrl()); } catch (e) {}
    /* l'écran que appbar.js compare à la fenêtre pour dire « plein écran » : ce N'EST PAS une fenêtre (pas de minHeight à
       exiger) ; ses dimensions diffèrent de outerWidth/outerHeight (0) pour que le menu ne se croie pas en plein écran */
    const ecranFactice = {}; ecranFactice.width = 1; ecranFactice.height = 1;
    const env = { Staff, localStorage: { getItem: (k) => M.get(k), setItem: () => {}, removeItem: () => {} },
      window: { matchMedia: (q) => ({ matches: /dark/.test(String(q)) ? !!reglages.get('sombre') : false }), outerWidth: 0, outerHeight: 0 },
      document: { documentElement: { getAttribute: (a) => (a === 'data-admin-ui' && reglages.get('sombre') ? 'dark' : null), classList: { contains: () => false } } },
      Admin: {}, D: { version: versionVue() }, location: { hostname: u ? u.hostname : '' }, screen: ecranFactice };
    const modele = require('./moteur/menu-natif').construire(env, reglages.lire());
    appelCoquille('menu:modele', modele);
  } catch (e) { cnxDire('menu natif : ' + ((e && e.message) || e)); }
};
/* Les actions des entrées que le site confiait à SA page, traduites par menu-natif.js. */
const actionNatif = async (nom) => {
  if (nom === 'natif-deconnexion') {
    let qui = '', role = '';
    try { const s = ctxMoteur().identite().getCurrentStaff(); qui = s ? ((s.firstName || '') + ' ' + (s.lastName || '')).trim() : ''; role = (s && s.role) || ''; } catch (e) {}
    const oui = await appelCoquille('deconnexion:demander', qui, role);
    if (oui) { try { await fermerSessionNatif('menu Déconnexion'); } catch (e) {} }
    return;
  }
  if (nom === 'natif-sombre' || nom === 'natif-sombre:jour' || nom === 'natif-sombre:nuit') {
    // (2026-12-07) Affichage › Mode : « :jour » / « :nuit » POSENT le mode ; sans suffixe, l'ancienne bascule
    const v = nom === 'natif-sombre' ? !reglages.get('sombre') : nom === 'natif-sombre:nuit';
    try { reglages.set('sombre', v); } catch (e) {}
    try { _modele.sombre = v; } catch (e) {}
    appliquerThemePartout(); menuNatifEnvoyer(); return;
  }
  const m = /^natif-regler:([a-z]+):([\w.]+)$/.exec(nom);
  if (m) {
    const cle = m[1] === 'mode' ? 'menuMode' : (m[1] === 'taille' ? 'menuTaille' : m[1]);
    await appelCoquille('menu:set', cle, m[1] === 'taille' ? Number(m[2]) : m[2]);
    menuNatifEnvoyer();
  }
};
// Ce que la page donnait au moteur, fourni par la coquille.
const effetsNatifs = () => ({
  // ── ce que la page demandait à la coquille (window.sandrizaDesktop) : le même gestionnaire, appelé directement ──
  enregistrerExport: async (nom, donnee) => (await appelCoquille('export:save', nom, donnee)) || { ok: false, error: 'echec' },
  usbLecteurs: () => appelCoquille('usb:scan'),
  usbVignette: (chemin, cote) => appelCoquille('usb:vignette', String(chemin || ''), cote || 220),
  usbLire: async (chemin) => (await appelCoquille('usb:read', String(chemin || ''))) || '',
  // un gestionnaire de la coquille, appelé directement (la table des fenêtres natives vit dans contexte.js)
  appelCoquille: (canal, ...args) => appelCoquille(String(canal || ''), ...args),
  posOuvrir: async () => {
    try { await appelCoquille('menu:action', 'affichage-client'); } catch (e) { return 'echec'; }
    if (_posDernierNatif) setTimeout(() => { try { const w = fenetresNatives.get('pos-client'); if (w && !w.isDestroyed()) w.webContents.send('pos:etat', _posDernierNatif); } catch (e) {} }, 800);
    return 'ok';
  },
  ouvrirExplorateur: async () => { try { const r = await appelCoquille('fenetre:explorateur'); return r === false ? 'echec' : 'ok'; } catch (e) { return 'echec'; } },
  dockOuvrir: async (vue, mode) => { try { const r = await appelCoquille('dock:ouvrir', String(vue || ''), mode ? String(mode) : undefined); return r === false ? 'echec' : 'ok'; } catch (e) { return 'echec'; } },
  modele3dPresent: async () => _gestionnairesIpc.has('modele3d:tnb'),
  modele3d: (etape, jeton, a, b) => appelCoquille('modele3d:tnb', String(etape || ''), String(jeton || ''), a, b),
  // l'AFFICHEUR CLIENT : la caisse pousse son état, la coquille le relaie à la fenêtre d'affichage (comme pos:diffuser) ;
  // le dernier état est gardé pour un afficheur ouvert au milieu d'une vente
  posDiffuser: (etat) => {
    _posDernierNatif = Object.assign({ t: Date.now() }, etat || {});
    try { const w = fenetresNatives.get('pos-client'); if (w && !w.isDestroyed()) w.webContents.send('pos:etat', _posDernierNatif); } catch (e) {}
    return true;
  },
  // une adresse EXTERNE (taux de la Banque du Canada…) : par le réseau de l'application, comme la page
  fetchExterne: async (url, init) => {
    try {
      const o = init && typeof init === 'object' ? { method: init.method, headers: init.headers, body: typeof init.body === 'string' ? init.body : undefined } : {};
      const r = await session.defaultSession.fetch(String(url || ''), o);
      return { ok: r.ok, status: r.status, texte: await r.text() };
    } catch (e) { return { ok: false, status: 0, texte: '' }; }
  },
  // ── redessiner la PAGE après un geste : sans page, rien à redessiner (les fenêtres natives relisent elles-mêmes) ──
  rafraichirSections: _rien, offreRafraichir: _rien, bandeauRafraichir: _rien,
  /* l'avis (Toast.show du site) en mode natif. ÉPURÉ (sa règle du 2026-12-01) : seules une ERREUR ou une MISE EN GARDE
     s'affichent, dans la barre d'état — un succès ou une information (« bordereau imprimé ») n'en fait pas : la
     fenêtre native qui a demandé le geste affiche déjà son verdict. */
  avis: (message, genre) => {
    if (genre !== 'error' && genre !== 'warning') return;
    avisEtat(message, genre).catch(() => {});   // (2026-12-29) plus de notification Windows : la barre d'état (src/avis-etat.js)
  },

  voeuFal: async () => '', voeuInventaire: async () => '',
  webauthn: webauthnNatif,
  pageLieu: async () => {
    let u = null; try { u = new URL(appUrl()); } catch (e) {}
    return { origin: u ? u.origin : '', hostname: u ? u.hostname : '', href: u ? u.href : '', ua: (() => { try { return session.defaultSession.getUserAgent(); } catch (e) { return ''; } })(),
      // la clé d'identification : proposée quand la fenêtre de connexion native est là (elle porte la demande)
      cle: !!(vueConnexion && vueConnexion.webContents && !vueConnexion.webContents.isDestroyed()),
      poste: String(os.hostname() || '').slice(0, 40), enLigne: true };
  },
  // la fin de session (staff.js clearSession) : les fenêtres de la session se ferment, la connexion revient
  /* la fin de session : les fenêtres de la session se ferment, la MÉMOIRE OUBLIE les données (seul reste ce que l'écran de
     connexion affiche — revue de sécurité du 2026-12-01), la connexion revient, le menu suit */
  sessionFermee: () => {
    try { sessionNative().oublier(); } catch (e) {}   // une déconnexion voulue n'est pas une session « disparue »
    try { _fermerFenetresDeSession(); } catch (e) {}
    // (2026-12-02) la liste des clés de ce poste et les prénoms restent aussi : sans elles, l'écran ne proposait plus la clé
    _suiviPret = false; try { require('./moteur/serveur').ombre.vider(); } catch (e) {}   // l'ombre part avec la session
    try { memoireNative().oublierSauf(CLES_DU_POSTE.concat(CLES_SANS_COPIE, ['sz_reprise_classique'])); } catch (e) {}
    try { connexionMontrer(); } catch (e) {}
    menuNatifEnvoyer();
    cadreEtatPousser();   // (2026-12-22) sous la connexion, la barre ne garde pas les menus de la personne partie
  },
  // l'avertissement d'inactivité : la fenêtre native du décompte, toujours au-dessus
  /* ⚠ (2026-12-04, sa remarque : « le message d'inactivité est apparu et s'est fermé en une fraction de seconde ») le cœur
     REFERME le décompte par decompte(0) (_hideIdleModal, appelé par chaque déconnexion) : 0 doit FERMER, comme
     session:decompte — ouvrirDecompte(0) l'ouvrait, avec une échéance à zéro, à chaque fin de session. */
  decompte: (sec) => { try { const n = parseInt(sec, 10); if (Number.isFinite(n) && n > 0) ouvrirDecompte(n); else fermerDecompte(); } catch (e) {} },
  compteInactivite: () => true,   // (2026-12-29) inactiviteNatifSurveiller est la SEULE horloge ; voir domaines/connexion.js
  attirerAttention: () => { try { if (mainWindow && !mainWindow.isDestroyed()) mainWindow.flashFrame(true); } catch (e) {} },
  /* LE TÉMOIN DE SESSION du personnel (staff.js : 'elg_adm=<jeton>; path=/; Secure; SameSite=Lax; Max-Age=43200') posé —
     ou retiré (Max-Age=0) — dans la session HTTP de l'application, pour l'adresse de la boutique : les relais du serveur
     l'exigent. ⚠ LISTE BLANCHE : elg_adm seul ; HttpOnly (aucune page ne le lit). */
  cookie: async (texte) => temoinNatif(texte),
  // la version de l'application (pont.js notesLire : window.sandrizaDesktop.version)
  versionApp: () => versionVue(),
  // la fenêtre de maintenance (preload ouvrirMaintenance → fenetre:maintenance)
  ouvrirMaintenance: () => appelCoquille('fenetre:maintenance'),
  // staff.js connexionOuvrir : la connexion réussie referme la fenêtre de connexion
  fermerConnexion: () => { try { connexionRetirer(); } catch (e) {} menuNatifEnvoyer();
    // les boutons _ □ ✕ reprennent la couleur de l'écran de chargement (celle de la connexion restait)
    try { const wc = _vivant(vueCadre); if (wc) wc.executeJavaScript('window.AppBar && window.AppBar.bande && window.AppBar.bande()').catch(() => {}); } catch (e) {} },
});
const ctxMoteur = () => (_ctxMoteur || (_ctxMoteur = require('./moteur/contexte').creer({ siteWC: () => (natifAllume() ? null : siteWC()), appUrl, BrowserWindow,
  natif: natifAllume() ? { memoire: memoireNative(), transport: (u, i) => session.defaultSession.fetch(u, i), effets: effetsNatifs(), impression: impressionNative(), journal: (x) => cnxDire(x),
    ua: (() => { try { return session.defaultSession.getUserAgent(); } catch (e) { return ''; } })() } : null })));
// la page d'impression native (src/moteur/impression-page.js) : créée au premier geste d'impression
function temoinNatif(texte) {
  const parts = String(texte || '').split(';').map((x) => x.trim());
  const eg = parts[0].indexOf('=');
  if (eg <= 0) return false;
  const nom = parts[0].slice(0, eg).trim(), valeur = parts[0].slice(eg + 1).trim();
  if (nom !== 'elg_adm' || !/^[A-Za-z0-9._~-]{0,512}$/.test(valeur)) return false;
  let origine = ''; try { origine = new URL(appUrl()).origin; } catch (e) { return false; }
  const age = parts.map((p) => /^max-age=(-?\d+)$/i.exec(p)).find(Boolean);
  const secondes = age ? parseInt(age[1], 10) : 43200;
  const jar = session.defaultSession.cookies;
  if (!valeur || secondes <= 0) return jar.remove(origine, nom).then(() => true, () => false);
  return jar.set({ url: origine, name: nom, value: valeur, path: '/', secure: true, httpOnly: true, sameSite: 'lax',
    expirationDate: Math.floor(Date.now() / 1000) + Math.min(secondes, 43200) }).then(() => true, () => false);
}
let _impressionNative = null;
const impressionNative = () => (_impressionNative || (_impressionNative = require('./moteur/impression-page').creer({ BrowserWindow, session,
  origine: () => { try { return new URL(appUrl()).origin; } catch (e) { return 'https://admtest.sandriza.com'; } }, preload: path.join(__dirname, 'preload.js') })));
/* Les deux réglages du poste : « moteurRetour » (renvoyer des opérations à l'ancien moteur) et « moteurEssai » (en activer
   d'autres, sur la boutique de TEST seulement — jamais en production). Le mot « produit » vaut tout le domaine. */
function moteurReglages() {
  try { MOTEUR.retour(reglages.get('moteurRetour') || []); } catch (e) {}
  // le mode natif : TOUTES les opérations migrées s'exécutent ici (il n'y a pas de page pour les autres)
  // le mode natif seul tient les verrous des fenêtres (index.js NATIF_SEUL) ; hors natif, la page les garde
  try { MOTEUR.natif(natifAllume()); } catch (e) {}
  if (natifAllume()) { try { MOTEUR.essai(MOTEUR.liste()); } catch (e) {} return; }
  try {
    // Sur la boutique de TEST, le domaine en cours d'essai est actif par défaut (réglage absent) ; une liste vide l'éteint.
    const v = reglages.get('moteurEssai');
    const l = enTest() ? (Array.isArray(v) ? v : ['produit']) : [];
    MOTEUR.essai([].concat(...(Array.isArray(l) ? l : []).map((x) => (/^[a-z]+$/.test(String(x)) ? MOTEUR.liste().filter((o) => o.startsWith(x + ':')) : [String(x)]))));
  } catch (e) { MOTEUR.essai([]); }
}
/* Une page du site (re)chargée, ce que le moteur prend en charge DOIT le lui dire avant qu'elle ne le refasse : la sonde
   des vidéos (deux sondes rapatrieraient deux fois une vidéo payée) — puis le moteur reprend la sienne. */
async function moteurApresChargementSite() {
  try {
    moteurReglages();
    if (!MOTEUR.actif('produit:videoLancer')) return;
    const wc = siteWC(); if (!wc) return;
    await wc.executeJavaScript('window.szMoteurNatif=Object.assign(window.szMoteurNatif||{},{videos:true});true', true).catch(() => {});
    const ctx = await ctxMoteur().ouvrir();
    require('./moteur/domaines/produit').reprendreVideos(ctx);
  } catch (e) {}
}
/* (2026-12-01, constats « travaux de fond » et « file de la caisse ») LE DÉMARRAGE DU MODE NATIF. Avec une page, c'est elle
   qui reprenait à son chargement : la sonde des vidéos, la file des Générations, le travail de la collection d'images, et
   la file des ventes faites hors ligne (renvoyée 8 s après, puis toutes les 30 s). Sans page, PERSONNE ne le faisait avant
   la première opération du domaine — des ventes hors ligne d'une séance précédente attendaient la vente suivante. Une fois
   par séance de l'application, à l'ouverture de session ; l'état du moteur est partagé (contexte.js), ses gardes empêchent
   une seconde reprise quand le domaine est appelé ensuite. Un seul envoyeur de la file : il n'y a pas de page. */
/* (2026-12-02, son essai : après la connexion, « 4 menus » et une zone vide) LA SESSION NATIVE S'OUVRE : la mémoire de
   l'application n'était JAMAIS chargée (memoire:charger n'était appelé qu'après une restauration) — sans elle, ni la liste du
   personnel (le menu filtre par les DROITS : il ne restait que les menus sans droit), ni produits, ni commandes, ni logo.
   À CHAQUE ouverture de session (une personne, une séance) : tout charger, reconstruire le menu, ouvrir le tableau de bord. */
let _natifSessionChargee = '';
/* (2026-12-02) CE QUE LA BARRE DU CADRE LIT DE LA « PAGE » : la session, les droits (précalculés — la fonction ne traverse
   pas la frontière), les clés de la mémoire qu'elle utilise, le thème. Rendu à cadre:etat et poussé à chaque session. */
const cadreEtatInstantane = () => {
  const etat = { session: null, staff: null, ROLES: {}, PERMISSIONS: {}, droits: {}, memo: {},
    sombre: !!reglages.get('sombre'), teinte: String(reglages.get('teinte') || '') };
  try {
    const M = memoireNative();
    for (const k of require('./cadre-barre').CLES_BARRE) { const v = M.get(k); if (v != null) etat.memo[k] = String(v); }
  } catch (e) {}
  // (2026-12-22) la connexion n'a pas pu s'afficher : la barre garde alors ses menus libres (Aide, mises à jour)
  etat.menusLibres = _cnxEchec;
  if (!natifAllume()) return etat;
  try {
    const S = ctxMoteur().identite();
    if (S) {
      const pur = (x) => { try { return JSON.parse(JSON.stringify(x == null ? null : x)); } catch (e) { return null; } };
      etat.session = pur(S.getSession && S.getSession());
      etat.staff = pur(S.getCurrentStaff && S.getCurrentStaff());
      etat.ROLES = pur(S.ROLES) || {};
      etat.PERMISSIONS = pur(S.PERMISSIONS) || {};
      const cles = new Set();
      Object.keys(etat.PERMISSIONS).forEach((k) => { cles.add(k); if (k.includes(':')) cles.add(k.split(':')[0]); });
      cles.forEach((k) => { try { etat.droits[k] = !!S.can(k); } catch (e) {} });
    }
  } catch (e) { cnxDire('cadre : état — ' + ((e && e.message) || e)); }
  return etat;
};
ipcMain.handle('cadre:etat', (e) => {
  try { if (!_vivant(vueCadre) || e.sender !== vueCadre.webContents) return null; } catch (er) { return null; }
  // la barre vient de se charger : elle a manqué l état des mises à jour envoyé avant elle
  setTimeout(() => { try { if (_correctifPret || (_majAJour && (!_majEtape || _majEtape === 'ajour'))) majEtat(null); } catch (er) {} }, 600);
  return cadreEtatInstantane();
});
ipcMain.handle('cadre:memo', (e, cle, valeur) => {
  try { if (!_vivant(vueCadre) || e.sender !== vueCadre.webContents) return false; } catch (er) { return false; }
  const k = String(cle || '');
  if (!require('./cadre-barre').CLES_BARRE.includes(k)) return false;
  try { const M = memoireNative(); if (valeur == null) M.del(k); else M.set(k, String(valeur)); return true; } catch (er) { return false; }
});
const cadreEtatPousser = () => { try { const wc = _vivant(vueCadre); if (wc) wc.send('cadre:etat', cadreEtatInstantane()); } catch (e) {} try { if (_correctifPret || (_majAJour && (!_majEtape || _majEtape === 'ajour'))) majEtat(null); } catch (e) {} };
// les avis que la barre du site reçoit dans le mode classique (réglages, langue, mise à jour) : au cadre aussi
const versCadre = (canal, valeur) => { try { const wc = _vivant(vueCadre); if (wc) wc.send(canal, valeur); } catch (e) {} };

// (2026-12-04) le texte de l écran d attente du cadre (vide : la phrase d origine)
// (2026-12-07) neutre : le texte s affiche sans la couleur d alerte (un chargement qui dure, pas une panne)
const attenteCadre = (t, neutre) => { try { const wc = _vivant(vueCadre); if (wc) wc.executeJavaScript('window.szAttente && window.szAttente(' + JSON.stringify(String(t || '')) + ',' + (neutre ? 'true' : 'false') + ')').catch(() => {}); } catch (e) {} };
async function moteurSessionNative() {
  if (!natifAllume()) return;
  let qui = ''; try { const s = ctxMoteur().identite().getSession && ctxMoteur().identite().getSession(); qui = String((s && (s.token || s.id)) || ''); } catch (e) { qui = ''; }
  if (!qui) { try { qui = String(JSON.parse(memoireNative().get('elg_staff_session') || 'null').token || ''); } catch (e) { qui = ''; } }
  if (!qui || qui === _natifSessionChargee) return;
  _natifSessionChargee = qui;
  /* (2026-12-04, son constat : rouverte après 6 h, l'application s'est montrée CONNECTÉE — tableau de bord, menus, 401 à
     chaque appel — puis l'a déconnecté 20 s plus tard) la session gardée au poste peut être EXPIRÉE au serveur : on le lui
     demande AVANT d'ouvrir quoi que ce soit. Refusée → retour direct à la connexion. Erreur réseau → on ouvre (hors ligne). */
  /* (2026-12-04, sa capture : figé sur « Préparation de votre tableau de bord… » pendant une coupure Internet de 20 s) Si la
     vérification et la mémoire tardent plus de 5 s, l écran d attente du cadre DIT pourquoi ; et il le redit à la reprise. */
  const TC = require('./langue').tr('cadre');
  /* (2026-12-07, son signalement : « plusieurs fois au démarrage » le message de coupure Internet) Son journal le montrait :
     Internet répondait (soldes Twilio, fal, Claude : ok), c est le CHARGEMENT qui prenait ~8 s. Le message accusait une
     coupure qui n existait pas. Désormais : à 5 s, un texte NEUTRE (« chargement de vos données ») ; la coupure n est
     annoncée que si Windows se dit hors ligne ; à 15 s, « le serveur tarde ». Et chaque étape est chronométrée au journal. */
  const _enLigne = () => { try { return require('electron').net.isOnline(); } catch (e) { return true; } };
  const T_COUPE = 'Connexion au serveur interrompue. Nouvelle tentative en cours.';
  let _lent = false, _coupe = false;
  const _t0 = Date.now();
  const _tLent = setTimeout(() => {
    _lent = true;
    const hors = !_enLigne();
    cnxDire('démarrage : chargement de plus de 5 s — ' + (hors ? 'Windows se dit HORS LIGNE' : 'en ligne, le serveur est lent'));
    if (hors) { _coupe = true; attenteCadre(TC(T_COUPE)); } else attenteCadre(TC('Chargement de vos données depuis le serveur…'), true);
  }, 5000);
  const _tTres = setTimeout(() => {
    const hors = !_enLigne();
    cnxDire('démarrage : toujours en attente après 15 s — ' + (hors ? 'hors ligne' : 'en ligne'));
    if (hors) _coupe = true;
    attenteCadre(TC(hors ? T_COUPE : 'Connexion au serveur en cours.'));
  }, 15000);
  const _finLent = () => { clearTimeout(_tLent); clearTimeout(_tTres); if (_lent) { _lent = false; attenteCadre(_coupe ? TC('Connexion rétablie — ouverture du tableau de bord…') : '', true); } };
  const jetonPoste = _jetonPosteNatif();
  if (jetonPoste) {
    let r = null;
    const _tv = Date.now();
    try {
      const rep = await Promise.race([
        session.defaultSession.fetch(new URL('turso-proxy.php', appUrl()).href, { method: 'POST', cache: 'no-store',
          headers: { 'Content-Type': 'application/json', 'X-Sandriza-App': APP_KEY }, body: JSON.stringify({ op: 'session_validate', session: jetonPoste }) }),
        new Promise((ok) => setTimeout(() => ok(null), 8000))]);
      if (rep) { try { r = await rep.json(); } catch (e) { r = null; } }
    } catch (e) { r = null; }
    cnxDire('démarrage : vérification de la session ' + (Date.now() - _tv) + ' ms — ' + (r ? (r.valid === false ? 'expirée' : 'réponse reçue') : 'pas de réponse'));
    if (r && r.ok && r.valid === false) {
      cnxDire('session : expirée au serveur avant l’ouverture — retour à la connexion, rien n’est ouvert');
      _natifSessionChargee = '';
      clearTimeout(_tLent); clearTimeout(_tTres); if (_lent) attenteCadre('');
      try { await fermerSessionNatif('expirée à l’ouverture', true); } catch (e) {}
      return;
    }
  }
  /* (2026-12-27, « c'est long à charger, à tous les redémarrages ») LE TABLEAU N'ATTEND PLUS LES DONNÉES : session vérifiée, il
     s'ouvre AUSSITÔT sur ses derniers chiffres (ceux de cette personne, 7 jours au plus) et le dit ; les vrais les remplacent dès
     que le serveur a tout rendu. Sans derniers chiffres (premier démarrage) : l'attente d'avant. */
  const _tm = Date.now();
  let _tot = false;
  _memEnCharge = true;
  try {
    const c = await _tbCacheLire();
    if (c && c.r && c.r.ok && c.periode === 'jour' && Date.now() - (c.le || 0) < 7 * 86400000 && !(_moduleVoulu && _moduleVoulu !== 'tableau')) {
      try { menuNatifEnvoyer(); } catch (e) {}
      cadreEtatPousser();
      _tot = true;
      _dockOuvrir('tableau', 'ancre').then((ok) => cnxDire('démarrage : tableau de bord ' + (ok === false ? 'NON ouvert' : 'ouvert sur ses derniers chiffres') + ' à ' + (Date.now() - _t0) + ' ms'), () => {});
    }
  } catch (e) {}
  try {
    const r = await executerOpSite0('memoire:charger', [{ prive: true }], null);
    _suiviPret = !(r && r.ok === false);
    cnxDire('mode natif : mémoire chargée en ' + (Date.now() - _tm) + ' ms (démarrage : ' + (Date.now() - _t0) + ' ms) — ' + JSON.stringify(r && r.ok === false ? r : { ok: true }).slice(0, 160) + ' · ' + JSON.stringify((ctxMoteur().etat || {}).__charge || {}));
  } catch (e) { cnxDire('mode natif : mémoire NON chargée — ' + ((e && e.message) || e)); }
  finally { _memEnCharge = false; }
  _finLent();
  try { menuNatifEnvoyer(); } catch (e) {}
  cadreEtatPousser();
  if (_tot) { actualiserFenetres(['tableau'], null); return; }
  // un module déjà ouvert pendant le chargement : on y reste
  if (_moduleVoulu && _moduleVoulu !== 'tableau') { cnxDire('mode natif : « ' + _moduleVoulu + ' » déjà ouvert — le tableau de bord ne s’impose pas'); return; }
  try { const ok = await _dockOuvrir('tableau', 'ancre'); cnxDire('mode natif : tableau de bord ' + (ok === false ? 'NON ouvert' : 'ouvert')); } catch (e) { cnxDire('mode natif : tableau de bord — ' + ((e && e.message) || e)); }
}
let _natifRepris = false;
async function moteurDemarrageNatif() {
  if (natifAllume()) moteurSessionNative().catch(() => {});
  if (_natifRepris || !natifAllume()) return;
  _natifRepris = true;
  try {
    const ctx = await ctxMoteur().ouvrir();
    // data.js privateConfigEnsure : les jetons des tâches planifiées (écran Automatisations), EN MÉMOIRE seulement —
    // window._elgCronJetons des cœurs est relié à cet état (site-env)
    try { const cj = await ctx.turso('cron_jetons', {}); if (cj && cj.jetons) ctx.etat.__cronJetons = cj.jetons; } catch (e) {}
    try { require('./moteur/domaines/produit').reprendreVideos(ctx); } catch (e) {}
    try { require('./moteur/generations').charger(ctx); } catch (e) {}
    try { const IB = require('./moteur/domaines/imagesboutique'); if (IB.reprendre) IB.reprendre(ctx); } catch (e) {}
    let file = []; try { file = JSON.parse(ctx.magasin.get('elg_caisse_file') || '[]'); } catch (e) { file = []; }
    if (Array.isArray(file) && file.some((v) => v && !v.refus)) {
      setTimeout(() => { executerOpSite0('caisse:fileEnvoyer', []).catch(() => {}); }, 8000);
    }
  } catch (e) { _natifRepris = false; }
}
const _OP_LIT = new RegExp(require('./moteur/cles.json').OP_LECTURE);
/* ══ LE SUIVI EN DIRECT DES COLLÈGUES (2026-12-22) ══ Toutes les 12 s, personne connectée : ce qui a changé au serveur entre
   dans la mémoire, et les fenêtres concernées se redessinent (szActualiser — les listes ; un formulaire ouvert n'est pas touché). */
const SUIVI_FENETRES = {
  orders: ['tableau', 'factures', 'clients', 'retours', 'archives', 'commandes', 'expeditions'], invoices: ['factures', 'tableau'], refunds: ['tableau', 'factures', 'commandes'],
  products: ['inventaire', 'tableau', 'produits', 'codesbarres', 'archives'], users: ['clients', 'tableau'], store_credits: ['clients'],
  return_reqs: ['retours', 'tableau'], collections: ['collections'], suppliers: ['fournisseurs'], pickups: ['ramassages'], rec_manual: ['recommandations'], rec_rules: ['recommandations'],
};
let _memEnCharge = false;
let _suiviT = null, _suiviEnVol = false, _suiviPret = false;
async function suivreCollegues() {
  if (_suiviEnVol || !_suiviPret || !natifAllume() || !_modele || !_modele.connecte) return;
  _suiviEnVol = true;
  try {
    const r = await executerOpSite0('memoire:suivre', [], null);
    const t = (r && r.touche) || []; if (!t.length) return;
    const f = new Set(); (t.includes('*') ? Object.keys(SUIVI_FENETRES) : t).forEach((k) => (SUIVI_FENETRES[k] || []).forEach((x) => f.add(x)));
    if (f.size) actualiserFenetres([...f], null);
  } catch (e) {} finally { _suiviEnVol = false; }
}
app.whenReady().then(() => { if (!_suiviT) _suiviT = setInterval(suivreCollegues, 12000); }).catch(() => {});
/* (2026-12-28, « un gros délai avant le rafraîchissement du tableau de l'Inventaire ») LES FENÊTRES PRÉVENUES APRÈS UNE ÉCRITURE,
   pour les DEUX chemins : l'avis ne vivait que dans celui de la page ; une opération menée par le moteur ne prévenait personne,
   et les listes attendaient le suivi des collègues (12 s). */
function prevenirFenetres(nom, emetteur) {
  const fenetres = [];
  // La fenetre Factures suit les memes ecritures que le tableau : une
  // vente, un remboursement ou un statut de commande la font bouger aussi.
  // La liste Produits en vente suit celles de l inventaire (fiches, stock) ;
  // Clients suit les deux (une vente change ses totaux, client:ecrire sa
  // fiche) ; Retours suit les operations de retour des deux ensembles.
  if (OPS_QUI_CHANGENT_L_INVENTAIRE.has(nom)) fenetres.push('inventaire', 'tableau', 'factures', 'produits', 'clients', 'retours', 'codesbarres', 'archives');
  else if (OPS_QUI_CHANGENT_LE_TABLEAU.has(nom)) fenetres.push('tableau', 'factures', 'clients', 'retours', 'archives');
  // Les assistants collection et fournisseur previennent leur liste.
  if (nom === 'collection:enregistrer') fenetres.push('collections');
  if (nom === 'fournisseur:enregistrer') fenetres.push('fournisseurs');
  // (2026-11-22) Les fenêtres détachées des Recommandations préviennent la liste.
  if (nom === 'reco:creer' || nom === 'reco:editer' || nom === 'reco:liaisons') fenetres.push('recommandations');
  if (nom === 'ramassages:planifier') fenetres.push('ramassages');
  if (fenetres.length) actualiserFenetres(fenetres, emetteur);
  /* (2026-10-15, trouvé par l'audit des opérations) La fenêtre Maintenance appelait
     « tableau:rafraichirMaintenance », qui n'existait NULLE PART : refusé en silence, et le bouton
     Maintenance du tableau de bord gardait l'ancien état jusqu'à sa réouverture. Le relais est ICI :
     une écriture de maintenance réussie fait relire son état au tableau (fenêtre ou vue ancrée). */
  if (nom === 'maintenance:ecrire') {
    const js = 'window.szMaintenanceChangee && window.szMaintenanceChangee()';
    const w = fenetresNatives.get('tableau');
    if (w && !w.isDestroyed()) w.webContents.executeJavaScript(js, true).catch(() => {});
    const an = ancrees.get('tableau');
    if (an && an.view && !an.view.webContents.isDestroyed()) an.view.webContents.executeJavaScript(js, true).catch(() => {});
  }
}
async function executerOpSite0(nom, args, emetteur) {
  // les données se chargent encore : le tableau garde ses derniers chiffres, jamais un calcul sur une mémoire vide ou à moitié lue
  if (_memEnCharge && nom === 'tableau:lire') return { ok: false, motif: 'indisponible' };
  _opsSiteEnVol++;
  try {
    moteurReglages();
    if (MOTEUR.actif(nom)) {
      // un contexte NEUF par opération (le stockage de la page lu d'un coup), refermé après : ses écritures y sont reposées
      const ctx = await ctxMoteur().ouvrir();
      // au NOM de la fenêtre qui demande : la base de ses écritures est ce qu'ELLE a lu (serveur.js, l'ombre)
      const quiF = emetteur && !emetteur.isDestroyed() ? 'w' + emetteur.id : '';
      // l'écriture prise par le serveur : les listes se relisent sans attendre la suite de l'opération (coûts, import…)
      ctx.surEcrit = () => { try { prevenirFenetres(nom, emetteur); } catch (e) {} };
      let r;
      try { r = await require('./moteur/serveur').auNomDe(quiF, _OP_LIT.test(nom), () => MOTEUR.executer(nom, args, ctx)); } finally { try { await ctx.fermer(); } catch (e) {} }
      if (r && r.ok) ctx.surEcrit();
      if (r && r.ok === false && r.motif === 'session' && natifAllume()) sessionNatifVerifier('refus');   // refusé faute de session : vérifiée aussitôt
      return r;
    }
    if (natifAllume()) return { ok: false, motif: 'pas_encore_natif', detail: nom };
    return await _executerOpSite0Corps(nom, args, emetteur);
  }
  finally { _opsSiteEnVol = Math.max(0, _opsSiteEnVol - 1); }
}
async function _executerOpSite0Corps(nom, args, emetteur) {
  if (!OPS_PONT.has(nom)) return { ok: false, motif: 'operation_inconnue' };
  const wc = siteWC();
  if (!wc) return { ok: false, motif: 'pont_indisponible' };
  const code = '(function(){try{'
    + 'if(!window.SzPont)return{ok:false,motif:"indisponible"};'
    + 'return SzPont.executer.apply(null,[' + litteralJs(nom) + '].concat('
    + litteralJs(Array.isArray(args) ? args : []) + '));'
    + '}catch(e){return{ok:false,motif:"erreur"};}})()';
  // ⚠⚠ LE PLAFOND EST ICI AUSSI, ET C'EST CELUI QUI COMPTE VRAIMENT.
  // `executeJavaScript` attend la promesse rendue par la page. Si celle-ci ne se
  // règle JAMAIS — une opération du site qui interroge un périphérique muet, par
  // exemple une imprimante Bluetooth éteinte — cet `await` ne rend jamais rien.
  // Aucune exception, aucun journal : l'appel reste simplement en suspens, et la
  // fenêtre native attend pour toujours.
  // Vécu le 2026-08-07 : la fenêtre Imprimantes restait sur « Lecture de l'état… »
  // indéfiniment. J'avais posé un plafond dans le préchargement, mais le vrai
  // blocage est ici — et un garde placé du mauvais côté ne garde rien.
  // ⚠ LE PLAFOND EST PAR OPERATION (2026-08-08). Le << 8 s : au-dela, plus
  // aucune operation n'a de raison d'etre en cours >> etait devenu FAUX :
  // l'enregistrement d'un produit depose ses photos dans le stockage, une
  // etiquette attend le transporteur, un remboursement attend Square. Le
  // plafond sonnait << delai >> pendant que l'operation REUSSISSAIT derriere —
  // et la personne recommencait, fabriquant un doublon. 8 s reste le defaut ;
  // les operations legitimement longues ont leur limite (liste jumelle dans
  // pont-preload.js, qui laisse 5 s de plus a celui-ci pour repondre).
  /* ⚠ LA CLÉ D'IDENTIFICATION EXIGE UNE PAGE QUI A LE FOCUS (2026-09-29).
     Chromium refuse navigator.credentials à un document qui ne l'a pas
     (NotAllowedError) — or c'est la fenêtre native de connexion qui l'a, pas la
     page du site qui exécute la cérémonie. On le lui donne le temps du geste ;
     la boîte de Windows (Hello, téléphone, clé) passe de toute façon devant. */
  if (nom === 'connexion:cle' || nom === 'connexion:cleEntrer' || nom === 'connexion:cleAjouter' || nom === 'profil:cleAjouter') { try { wc.focus(); } catch {} }
  try {
    let fini = false;
    const travail = wc.executeJavaScript(code, true).then((r) => { fini = true; return r; });
    const plafond = new Promise((resoudre) => {
      /* (2026-10-25, audit F2) LA VENTE D ENCAN, demandée par le processus principal (encan-vente.js) : elle naît
         au serveur (article réservé, lien, courriel) et la console a BESOIN de son id. Abandonner sur « délai »
         laissait une vente orpheline, ni suivie ni annulée. On attend donc la page bien plus longtemps. */
      const lim = (!emetteur && ATTENDRE_LE_SITE.has(nom)) ? 180000 : (LIMITES_PONT[nom] || 8000);
      setTimeout(() => { if (!fini) resoudre({ ok: false, motif: 'delai' }); }, lim);
    });
    const r = await Promise.race([travail, plafond]);
    if (r && r.ok) {
      prevenirFenetres(nom, emetteur);
    }
    /* ⚠⚠ LA DERNIÈRE CHOSE AVANT QUE LA RÉPONSE N'ENTRE DANS LA FENÊTRE : les
       libellés composés par le site passent en anglais ici, et NULLE PART
       ailleurs. Voir la fiche de `_traduireLibelles` plus haut.
       ⚠ APRÈS le rafraîchissement des fenêtres ci-dessus, qui ne regarde que le
       nom de l'opération : l'ordre ne compte pas pour lui, mais une traduction
       faite avant serait une traduction faite deux fois le jour où quelqu'un
       relira `r` entre les deux. */
    if (r && typeof r === 'object') { try { _traduireLibelles(r, 0); } catch (er) {} }
    return (r && typeof r === 'object') ? r : { ok: false, motif: 'erreur' };
  } catch { return { ok: false, motif: 'pont_indisponible' }; }
}

// ── RELAIS DE L'AFFICHAGE CLIENT ────────────────────────────────────────────
// La caisse (fenêtre principale) pousse son état ; on le porte à la fenêtre
// d'affichage. Aucun aller-retour réseau : l'afficheur suit le scan à l'instant.
//
// ⚠ CE RELAIS NE VA QUE DANS UN SENS, et c'est délibéré. L'afficheur est posé
// devant une cliente : il ne doit pouvoir NI écrire, NI commander quoi que ce
// soit. Il reçoit, il affiche. Rien ne remonte.
//
// ⚠ ET SEULE LA FENÊTRE PRINCIPALE PEUT ÉMETTRE. Sans ce contrôle, n'importe quel
// document chargé dans n'importe quelle fenêtre pourrait afficher n'importe quel
// montant devant la cliente — un total falsifié sur l'écran qu'elle regarde au
// moment de payer.
ipcMain.on('pos:diffuser', (e, etat) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (!_deLaPrincipale(e)) return;
  const w = fenetresNatives.get('pos-client');
  if (!w || w.isDestroyed()) return;          // afficheur fermé : rien à faire
  try { w.webContents.send('pos:etat', etat || {}); } catch {}
});

/* ══ ENCAN EN DIRECT (2026-10-20, lot 1) ═══════════════════════════════════
   Le MOTEUR vit ici (src/encan.js) : fermer ou recharger la console n'arrête pas
   l'encan, et l'écran filmé ne dépend pas d'elle. La console envoie des GESTES
   (encan:geste) ; le moteur rend un ÉTAT, poussé aux deux fenêtres (encan:etat).
   ⚠ SEULE LA CONSOLE COMMANDE. L'écran filmé est posé devant tout le direct : il
   écoute, il ne peut rien déclencher — même règle que l'affichage client. */
const { Encan } = require('./encan');
const { VentesEncan } = require('./encan-vente');
const { DirectTikTok } = require('./encan-direct');
const ENCAN_GESTES = new Set(['regler', 'modeEssai', 'charger', 'enFile', 'retirerDeFile', 'suivant', 'demarrer', 'pause',
  'reprendre', 'ajouterTemps', 'remettre', 'adjuger', 'annuler', 'confirmerGagne', 'remettreEnVente', 'garde', 'commentaire',
  'confirmerAttente', 'remettreAttente', 'annulerOffre', 'bloquer', 'debloquer', 'nouvelleSeance']);
let _encan = null, _encanBattement = null, _encanDernierEnvoi = 0, _ventesEncan = null, _directEncan = null, _directAlerte = '';
const _encanPousser = (etat) => {
  _encanDernierEnvoi = Date.now();
  // (2026-10-23, lot 3) L'état de la lecture du direct voyage avec celui du moteur.
  etat = Object.assign({}, etat, { direct: _directEncan ? Object.assign(_directEncan.etat(), { alerte: _directAlerte }) : null });
  for (const cle of ['encan', 'encan-ecran']) {
    for (const wc of _wcEncan(cle)) { try { wc.send('encan:etat', etat); } catch {} }
  }
};
const encanMoteur = () => {
  if (_encan) return _encan;
  /* (2026-10-23, lot 2) LA VENTE : chaque gagnante devient une vente au serveur du site (lien de paiement personnel,
     article réservé), suivie jusqu'au paiement — src/encan-vente.js, par le pont du site (ops encan:*). */
  _encan = new Encan({
    surChangement: (etat) => { _encanPousser(etat); if (_ventesEncan) _ventesEncan.observer(); },
    surIssue: (g, issue) => { if (_ventesEncan) _ventesEncan.surIssue(g, issue); },
  });
  _ventesEncan = new VentesEncan({ moteur: _encan, appeler: (op, ...args) => executerOpSite(op, args, null),
    avertir: () => _encanPousser(_encan.etat()) });
  setInterval(() => { _ventesEncan.suivre().catch(() => {}); }, 10000);
  /* (2026-10-25, lot 4) LA SÉANCE S'ENREGISTRE AU NUAGE, toutes les 15 s quand elle a changé (et la séance tout
     juste close, une fois) : fermer la console ou l'application ne perd pas le rapport du direct. */
  let _seanceEnvoi = false;
  setInterval(() => {
    if (!_encan || !_encan.seanceSale || _seanceEnvoi) return;
    const L = _encan.seancesAEcrire();
    if (!L.length) { _encan.seancesEcrites(); return; }
    _seanceEnvoi = true;
    L.reduce((p, s) => p.then((ok) => Promise.resolve(executerOpSite('encan:seance', [s], null))
      .then((r) => ok && !!(r && r.ok)).catch(() => false)), Promise.resolve(true))
      .then((ok) => { if (ok) _encan.seancesEcrites(); })
      .finally(() => { _seanceEnvoi = false; });
  }, 15000);
  /* (2026-10-23, lot 3) LES VRAIS COMMENTAIRES : chaque commentaire du direct est remis au moteur. Si la lecture se
     COUPE ou que le direct se termine pendant un encan en cours, l'encan se met en PAUSE : le temps ne doit pas
     courir pendant que les offres ne nous parviennent plus. La console le dit ; la reprise est à la main. */
  _directEncan = new DirectTikTok({
    charger: () => import('tiktok-live-connector'),
    surCommentaire: (pseudo, texte) => { try { _encan.commentaire(pseudo, texte, 'direct'); } catch {} },
    surEtat: (d) => {
      if ((d.statut === 'coupe' || d.statut === 'fin' || d.statut === 'erreur') && _encan.phase === 'encours') {
        _encan.pause();
        _directAlerte = d.statut === 'fin' ? 'fin' : 'coupe';
      }
      if (d.statut === 'branche') _directAlerte = _directAlerte ? _directAlerte + '_retabli' : '';
      _encanPousser(_encan.etat());
    },
  });
  /* Le battement : la relance à 2 s, le zéro et le délai « GAGNÉ » tombent à 100 ms près.
     Une poussée par seconde au moins tant que l'encan vit, pour qu'un écran ouvert
     en cours de route se recale sans rien demander. */
  _encanBattement = setInterval(() => {
    _encan.battre();
    const vivant = ['encours', 'pause', 'adjuge'].includes(_encan.phase) || _encan.attentes.length > 0;
    if (vivant && Date.now() - _encanDernierEnvoi > 1000) _encanPousser(_encan.etat());
  }, 100);
  return _encan;
};
/* ⚠ (2026-11-22, ses captures : « Votre rôle ne donne pas accès au catalogue de la caisse », « les boutons ne marchent
   pas ») La console d'encan s'ouvre aussi ANCRÉE (vue dans la fenêtre principale, ou détachée) : seule la fenêtre
   native était reconnue, et chaque geste de la vue ancrée était refusé (« droit »). On reconnaît les deux. */
const _wcEncan = (cle) => {
  const out = [];
  try { const w = fenetresNatives.get(cle); if (w && !w.isDestroyed()) out.push(w.webContents); } catch (er) {}
  try { const a = ancrees.get(cle); if (a && a.view && a.view.webContents && !a.view.webContents.isDestroyed()) out.push(a.view.webContents); } catch (er) {}
  return out;
};
const _deLaConsoleEncan = (e) => _wcEncan('encan').indexOf(e.sender) >= 0;
ipcMain.handle('encan:geste', (e, nom, args) => {
  if (!_deLaConsoleEncan(e)) return { ok: false, motif: 'droit' };
  if (!ENCAN_GESTES.has(String(nom))) return { ok: false, motif: 'operation_inconnue' };
  try { return encanMoteur()[nom](...(Array.isArray(args) ? args.slice(0, 4) : [])) || { ok: true }; }
  catch (er) { return { ok: false, motif: 'echec', detail: String((er && er.message) || er) }; }
});
ipcMain.handle('encan:lire', (e) => {
  const de = ['encan', 'encan-ecran'].some((c) => _wcEncan(c).indexOf(e.sender) >= 0);
  if (!de) return null;
  const m = encanMoteur();
  return Object.assign(m.etat(), { direct: _directEncan ? Object.assign(_directEncan.etat(), { alerte: _directAlerte }) : null,
    compteDirect: String(reglages.get('encanCompte') || '') });
});
/* (2026-10-23, lot 3) Se brancher sur le direct (le compte est retenu par POSTE, dans reglages.json), s'en débrancher,
   effacer l'alerte de coupure. Seule la console commande. */
ipcMain.handle('encan:direct', (e, o) => {
  if (!_deLaConsoleEncan(e)) return { ok: false, motif: 'droit' };
  encanMoteur();
  const a = String((o && o.action) || '');
  let r = { ok: false, motif: 'operation_inconnue' };
  if (a === 'brancher') { r = _directEncan.brancher(o && o.compte); if (r.ok) { reglages.set('encanCompte', r.compte); _directAlerte = ''; } }
  else if (a === 'debrancher') { r = _directEncan.debrancher(); _directAlerte = ''; }
  else if (a === 'vu') { _directAlerte = ''; r = { ok: true }; }
  _encanPousser(_encan.etat());
  return r;
});
ipcMain.handle('encan:copier', (e, texte) => {
  if (!_deLaConsoleEncan(e)) return false;
  try { require('electron').clipboard.writeText(String(texte || '').slice(0, 1000)); return true; } catch { return false; }
});
/* L'écran filmé : en fenêtre, ou en PLEIN ÉCRAN sur le moniteur qui n'est pas celui
   de la console (le 2e écran posé devant la caméra). Un seul moniteur : en fenêtre. */
ipcMain.handle('encan:ecran', (e, o) => {
  if (!_deLaConsoleEncan(e)) return { ok: false, motif: 'droit' };
  const w = ouvrirNative('encan-ecran', TF('Écran de l’encan'), () => pageEncanEcran(),
    { width: 540, height: 960, minWidth: 360, minHeight: 640 });
  if (!(o && o.pleinEcran)) return { ok: true };
  const { screen } = require('electron');   // ⚠ seulement après « ready »
  const console_ = fenetresNatives.get('encan');
  const ecrans = screen.getAllDisplays();
  const ici = console_ && !console_.isDestroyed() ? screen.getDisplayMatching(console_.getBounds()) : screen.getPrimaryDisplay();
  const autre = ecrans.find((d) => d.id !== ici.id);
  if (!autre) return { ok: true, motif: 'un_seul_ecran' };
  try { w.setFullScreen(false); w.setBounds(autre.bounds); w.setFullScreen(true); } catch {}
  return { ok: true };
});

/* ══ ÉCRANS NATIFS ANCRÉS DANS LA FENÊTRE PRINCIPALE (2026-08-08) ═══════════
   << c est toujours la portion web qui s ouvre >> : la barre laterale du site
   naviguait vers les ecrans web, seules les entrees de MENU ouvraient les
   fenetres. Une WebContentsView — la MEME page, le MEME pont-preload que la
   fenetre — se pose par-dessus la zone de contenu de la fenetre principale ;
   << Detacher >> DEPLACE la vue (donc son etat, saisies comprises) dans une
   BaseWindow. Le site dit OU se trouve la zone (dock:zone, en px CSS) ; on la
   convertit ici avec le facteur de zoom courant.
   ⚠ Echap ou << fermer >> dans une vue ancree ne doit JAMAIS fermer la fenetre
   principale : pont:fermer distingue les deux (voir plus bas). */
const ancrees = new Map();   // cle -> { view, fenetre: BaseWindow|null }
// Onglet demandé pour un OUVERTURE FRAÎCHE de Journaux via un lien de retour
// (#7 7b-2c). Lu par la carte PAGES_ANCRABLES quand la fenêtre naît ; remis à
// vide juste après, pour qu'une ouverture par le menu reparte sur l'onglet par défaut.
let _journauxOnglet = '';
let zoneAncrage = null;
/* (2026-12-03) VRAI PLEIN ECRAN D UNE VUE ANCREE : la vue couvre aussi la barre
   laterale (elle est posee au-dessus du cadre). Ses mots : << le menu doit
   disparaitre sur le cote, je veux gagner en espace et en vue >>.
   ancreePleineOS : c est NOUS qui avons mis la fenetre en plein ecran, donc
   c est nous qui l en sortons. */
let ancreePleine = false, ancreePleineOS = false;
let _zonesDites = 0;      // { x, y, largeur, hauteur } en px CSS de la page
const PAGES_ANCRABLES = () => ({
  tableau: ['Tableau de bord', () => pageTableau()],
  inventaire: ['Inventaire', () => pageInventaire('')],
  commandes: ['Commandes', () => pageCommandes('commandes')],
  produits: ['Produits en vente', () => pageProduits()],
  clients: ['Clients', () => pageClients()],
  collections: ['Nos Collections', () => pageCollections()],
  fournisseurs: ['Fournisseurs', () => pageFournisseurs()],
  retours: ['Nos Retours', () => pageRetours()],
  factures: ['Factures', () => pageFactures()],
  codesbarres: ['Impression de codes-barres', () => pageCodesbarres()],
  avis: ['Avis produits', () => pageAvis('')],
  messagerie: ['Messagerie clients', () => pageMessagerie()],
  archives: ['Archives', () => pageArchives()],
  paiements: ['Paiements reçus', () => pagePaiements()],
  cartescadeaux: ['Cartes-cadeaux', () => pageCartesCadeaux()],
  coupons: ['Coupons', () => pageCoupons()],
  promotions: ['Offres et annonces', () => pagePromotions()],
  chat: ['Chat en ligne', () => pageChat()],
  sociaux: ['Réseaux sociaux', () => pageSociaux('')],
  fidelisation: ['Fidélisation et sondages', () => pageFidelisation('')],
  liquidation: ['Liquidation / Vente finale', () => pageLiquidation('')],
  catalogio: ['Import / Export Boutique', () => pageCatalogio('')],
  invmeta: ['Attributs produits', () => pageInvMeta('')],
  newsletter: ['Infolettre', () => pageNewsletter('')],
  publicite: ['Publicité ciblée', () => pagePublicite('')],
  recommandations: ['Recommandations', () => pageRecommandations('')],
  recherches: ['Recherches sans résultat', () => pageRecherches()],
  /* ⚠ LA CORBEILLE DES COMMANDES (#113) — l'écran SANS LEQUEL le dossier de
     suppression serait parfaitement conservé et parfaitement inatteignable.
     ⚠⚠ CE COMMENTAIRE A PORTÉ UNE CROYANCE FAUSSE JUSQU'AU 2026-09-14, et c'est
     elle qui a rendu le bouton muet (#126). Il disait : « sa section hôte
     n'existe pas côté site, elle s'ouvrira donc détachée — ce qui est le repli
     prévu ». IL N'Y A PAS DE REPLI. Sans section hôte, le chemin ancrable envoie
     `dock:naviguer` au site, le site ne trouve rien, et il ne se passe
     RIEN — pas une fenêtre détachée, pas un message.
     ➡ Elle reste déclarée ici pour que le bouton « ancrer » fonctionne si on le
     veut un jour, exactement comme `verrous` et `presence` ; son OUVERTURE, elle,
     passe par son propre `case` dans `actionApp`, qui ouvre une vraie fenêtre. */
  corbeille: ['Corbeille des commandes', () => pageCorbeille()],
  transferts: ['Transferts de stock', () => pageTransferts()],
  // Bons de commande FOURNISSEURS (2026-10-27) : nee native, section hote seule cote site.
  'bons-commande': ['Bons de commande fournisseurs', () => pageBonsCommande()],
  images: ['Images des produits', () => pageImages()],
  abonnes: ['Abonnés de l’infolettre', () => pageAbonnes()],
  /* ⚠⚠ `journal` NE S'OUVRE PLUS SEUL — il est devenu un ONGLET des Journaux
     (2026-09-13, sa demande). L'entrée reste, et c'est délibéré : un raccourci,
     un signet ou une version antérieure de la page peuvent encore le demander.
     Elle mène désormais au bon onglet plutôt qu'à un écran disparu. */
  journal: ['Journaux', () => pageJournaux('journal')],
  campagnes: ['Campagnes et chaînes', () => pageCampagnes()],
  statistiques: ['Statistiques', () => pageStatistiques()],
  photos: ['Photos', () => pagePhotos()],
  promo: ['Centre d’impression', () => pagePromo()],
  depenses: ['Dépenses d’entreprise', () => pageDepenses()],
  remboursements: ['Remboursements et crédits', () => pageRemboursements()],
  impot: ['Fiscalité et impôt', () => pageImpot()],
  compta: ['Rapports et budget', () => pageComptabilite()],
  livre: ['Livre de comptes', () => pageLivre()],
  vehicules: ['Véhicules et déplacements', () => pageVehicules()],
  rappels: ['Rappels', () => pageRappels()],
  objectifs: ['Objectifs et défis', () => pageObjectifs()],
  employes: ['Employés et paie', () => pageEmployes()],
  relance: ['Relance des clients endormis', () => pageRelance()],
  fermeture: ['Fermeture de caisse', () => pageFermeture()],
  tresorerie: ['Trésorerie des 90 jours', () => pageTresorerie()],
  prevision: ['Prévision des ventes', () => pagePrevision()],
  demarque: ['Démarque intelligente', () => pageDemarque()],
  assistante: ['Demande à ta boutique', () => pageAssistante()],
  fiabilite: ['Santé des données', () => pageFiabilite()],
  /* (2026-11-22, sa décision : « déplacer vraiment ») Les réglages des modules, dans Configuration › Modules : la fenêtre du
     module en mode « réglages seuls ». Le module n'a plus ses réglages. */
  'config-infolettre': ['Réglages de l’infolettre', () => pageNewsletter('config-seul')],
  'config-fidelite': ['Réglages de la fidélité', () => pageFidelisation('config-seul')],
  'config-relance': ['Réglages de la relance', () => pageRelance('config-seul')],
  'config-secondevie': ['Réglages de la seconde vie', () => pageSecondeVie('config-seul')],
  'config-tresorerie': ['Réglages de la trésorerie', () => pageTresorerie('config-seul')],
  // (2026-11-28) les paliers, les prix et l'interrupteur de la boîte de style ; la composition reste dans « boite »
  'config-boite': ['Réglages de la boîte de style', () => pageBoite('config-seul')],
  // Le calendrier (2026-11-18, relooking) : précommandes, ramassages, échéances fiscales et rappels sur un mois.
  calendrier: ['Calendrier', () => pageCalendrier()],
  // La boîte de style (2026-11-23) : composer la saison, valider, prélever et expédier.
  boite: ['Boîte de style', () => pageBoite()],
  // (2026-11-28) toutes les images de la BOUTIQUE au même endroit (≠ « images », les photos des produits) ; l'assistant suivra
  'images-boutique': ['Images de la boutique', () => pageImagesBoutique()],
  // (2026-11-28) les thèmes d'occasion de la boutique : couper une fête, déplacer ses dates (occasions_cfg, publiable)
  occasions: ['Thèmes d’occasion', () => pageOccasions()],
  // (2026-11-28) les grandes occasions (Marketing) : la page de chaque fête, ses offres toutes prêtes, l annonce, le bilan
  'grandes-occasions': ['Grandes occasions', () => pageGrandesOccasions()],
  // La page Réglages (2026-11-18, maquette) : le menu Configuration mis en page, ouvert par la barre Épuré.
  reglages: ['Réglages', () => pageReglages()],
  atelier: ['Atelier de création', () => pageAtelier('')],
  fibres: ['Analyses de fibres et étiquettes', () => pageFibres('')],
  liens: ['Liens d’installation', () => pageLiens('')],
  comptable: ['Liens comptables', () => pageComptable('')],
  bankrec: ['Conciliation bancaire', () => pageBanque('')],
  'fal-suivi': ['Traitements d’image', () => pageFal('')],
  // #37 : apps de terrain ANCRABLES par défaut + détachables, comme les autres
  // (avant : fenêtres autonomes via ouvrirNative — « toujours pas ancré »).
  expeditions: ['Expéditions', () => pageCommandes('expeditions')],
  caisse: ['Vente au comptoir', () => pageCaisse()],
  ramassages: ['Ramassages et rapport', () => pageRamassages()],
  // Onglets de Configuration portes en fenetre native (palier 5). ⚠ ILS SONT
  // ANCRABLES COMME LES AUTRES : sans cette declaration, dockOuvrir ne connait
  // pas la cle et la fenetre naissait toujours detachee.
  'config-heures': ['Heures d’ouverture', () => pageHeures()],
  'config-footer': ['Pied de page', () => pageFooter()],
  'config-apparence': ['Thème et apparence', () => pageApparence()],
  'config-marque': ['Logos et marque', () => pageMarque()],
  'config-icones': ['Icônes personnalisées', () => pageIcones()],
  'config-taxes': ['Gestion des taxes', () => pageTaxes()],
  'config-conformite': ['Conformité internationale', () => pageConformite()],
  'compte-paiement': ['Compte de paiement', () => pageComptePaiement()],
  'config-paiements': ['Configuration des paiements', () => pagePaiementsConfig()],
  'config-cles': ['Clés API', () => pageClesConfig()],
  'config-livraison': ['Configuration de la livraison', () => pageLivraison()],
  'config-retours': ['Configuration des retours', () => pageConfigRetours()],
  'config-cabine': ['Cabine d’essayage', () => pageConfigCabine()],
  'config-navigation': ['Configuration de la navigation', () => pageConfigNavigation()],
  'config-carriers': ['Transporteurs', () => pageTransporteurs()],
  'config-automations': ['Automatisations', () => pageAutomations()],
  'config-telephonie': ['Téléphonie', () => pageTelephonie()],
  'config-models': ['Modèles par vue', () => pageModeles()],
  'config-gabarits': ['Gabarits courriel', () => pageGabarits()],
  'config-logotheque': ['Logothèque', () => pageLogotheque()],
  'config-analytics': ['Statistiques (Google Analytics)', () => pageAnalytics()],
  'config-turso': ['Base de données', () => pageBd()],
  // (2026-11-25) LE MODULE DE PUBLICATION : la boutique préparée (test) → la boutique en ligne. Ouvert par le bouton « Publier » de la barre.
  'synchro': ['Publication', () => pageSynchro()],
  'config-homepage': ['Page d’accueil', () => pageAccueil()],
  'config-launch': ['Mode lancement', () => pageLancement()],
  'pages': ['Pages du site', () => pagePages()],
  'securite': ['Accès Utilisateurs', () => pageSecurite()],
  'reglages-securite': ['Réglages de sécurité', () => pageReglagesSecurite()],
  'sociaux-config': ['Configuration des réseaux sociaux', () => pageSociauxConfig()],
  'chat-config': ['Configuration du chat en ligne', () => pageChatConfig('')],
  'listenoire': ['Liste noire', () => pageListeNoire('')],
  'profil': ['Mon profil', () => pageProfil()],
  'journaux': ['Journaux', () => pageJournaux(_journauxOnglet || '')],
  /* ⚠ ECRAN A PART, ET C EST TOUT L OBJET DU #35. Les verrous etaient un
     onglet des Journaux — or un journal est une ARCHIVE (ce qui s est passe)
     et un verrou est un ETAT VIVANT (qui travaille sur quoi maintenant).
     Range parmi les archives, l ecran ne se rafraichissait pas : un verrou
     libere restait affiche comme s il bloquait encore. Sorti, il se suit tout
     seul toutes les 3 s. Le droit administrateur général reste dans le COEUR
     (journal:verrous refuse les autres) — la fenetre ne decide de rien. */
  'verrous': ['Verrous', () => pageVerrous()],
  /* ⚠ ECRAN NE NATIF, SANS JUMEAU WEB — comme << Verrous >>, et pour la meme
     raison de fond : la question posee est << qui travaille EN CE MOMENT >>, pas
     << qui a travaille >>. Il n existe aucune section << presence >> cote site,
     donc il est branche en fenetre a part et NON dans le bloc ancrable, qui
     demanderait au site de naviguer vers une section inexistante — le clic
     n ouvrirait RIEN. C est le troisieme ecran de ce genre, et le controle 0b de
     verifier.ps1 a deja rattrape ce piege trois fois.
     ⚠ Le droit ADMINISTRATEUR GÉNÉRAL est dans le COEUR et au SERVEUR : cette
     fenetre ne decide de rien, elle ne dessine pas ce qu elle n a pas le droit
     de montrer. */
  'presence': ['Personnel connecté', () => pagePresence()],
  /* Le GARDIEN (7.5.0) : ne natif, sans jumeau web, comme << presence >>. */
  'gardien': ['Gardien', () => pageGardien()],
  /* Configuration > NIP (2026-10-19, sa demande) : ANCRABLE, section hote << nips >> cote site (_DOCKABLES),
     comme le Gardien. Administrateur général seul : le coeur et le SERVEUR refusent tout autre role. */
  'nips': ['NIP', () => pageNips()],
  /* Configuration › Mon entreprise (2026-11-18, sa demande) : l'onglet de Fiscalité devenu un écran de Configuration —
     même page (impot.js), ouverte seule. Administrateur général pour écrire (cœur + serveur). Section hôte « entreprise ». */
  'entreprise': ['Mon entreprise', () => pageImpot('entreprise-seule')],
  /* (2026-11-18, sa demande : « continue avec les modules non ancrés ») Les derniers MODULES qui s'ouvraient à part
     s'ancrent comme « Générations » : `_dockOuvrir` direct, sans section hôte côté site (_ouvrirAncre). */
  'questions': ['Questions sur les produits', () => pageQuestions('')],
  'secondevie': ['Seconde vie', () => pageSecondeVie('')],
  'reappro': ['Prévision de réapprovisionnement', () => pageAnalyse('reappro')],
  'rentabilite': ['Rentabilité par produit', () => pageAnalyse('rentabilite')],
  'import-fournisseur': ['Import de produits fournisseurs', () => pageImport()],
  'import-photos': ['Importation de photos', () => pageImportPhotos()],
  'encan-rapports': ['Rapports d’encan', () => pageEncanRapports('')],
  'encan': ['Encan en direct', () => pageEncan()],
  'maintenance': ['Mode usage exclusif', () => pageMaintenance()],
  'notes': ['Notes des mises à jour', () => pageNotes()],
  'connexion': ['Connexion', () => pageConnexion()],
  'maj': ['Mise à jour', (id) => pageMaj(id)],
  /* ⚠⚠ « veilleur » A QUITTÉ CE REGISTRE LE 2026-09-09, avec sa fenêtre, son
     entrée de menu et ses sept opérations. Sa demande : « considérant que l'icône
     et l'application font maintenant office de veilleur tout en un tu peut
     retirer les menu de configuration du veilleur dans les configuration aussi ».
     L'écran réglait un SECOND PROCESSUS, disparu en 4.67.0 ; le commentaire qui
     le défendait ici parlait encore d'« autre processus ».
     Ce qu'il portait a trouvé sa porte ailleurs : la PAUSE dans le menu de
     l'icône, l'INTERRUPTEUR dans Affichage (`veille-toggle`), et le ménage de
     l'ancienne entrée de démarrage au lancement de l'application. */
  'incidents': ['Incidents de sécurité', () => pageIncidents('')],
  'sauvegarde': ['Sauvegarde & Restauration', () => pageSauvegarde('')],
  'studio': ['Studio virtuel', () => pageStudio()],
  /* ⚠ FENETRE A PART, ET C EST TOUT L INTERET (#32). Le selecteur vivait dans
     la colonne gauche du Studio : etroit, vignettes minuscules, aucune place
     pour un apercu. Aucun reglage ne corrigeait ca — il fallait sortir l ecran
     de la colonne. Large par defaut : c est un explorateur. */
  'explorateur': ['Explorateur de photos', () => pageExplorateur()],
  /* ⚠ LES GÉNÉRATIONS (2026-10-18, sa capture images\93.png : « je clique, rien ne se passe »). La pastille des
     fenêtres ouvrait un petit panneau dont l'état vivait dans localStorage — or une page `data:` n'y a pas droit
     (SecurityError) : le panneau ne s'ouvrait JAMAIS. Ici, une vraie fenêtre, née native, sans jumeau web : elle
     s'ouvre par `_dockOuvrir` (module:ouvrir), détachée par défaut, et s'ancre si on le veut. */
  'generations': ['Générations', () => pageGenerations()],
});
// L ETAT ANCRE OU DETACHE EST RETENU PAR ECRAN (demande du 2026-08-08 :
// << tu charges la fenetre native appropriee dans son etat enregistre, soit
// ancre ou detache >>). Par POSTE (reglages.json), comme la place du menu :
// l ecran du comptoir n est pas celui du bureau.
// LE TABLEAU DE BORD NE SE DETACHE PAS (demande du 2026-08-09) : c est l ecran
// d ouverture de session — detache, la fenetre principale n aurait qu un fond
// vide. Il est ancre en permanence ; un etat << detache >> retenu d avant
// cette regle est ignore.
/* ⚠⚠ ET LA CONNEXION NON PLUS — sa demande du 2026-09-10 : « la fenêtre de
   connexion ne doit pas être déancrable, elle doit être ancrée en permanence ».
   Elle l'est déjà par CONSTRUCTION : `vueConnexion` n'est pas dans la table
   `ancrees`, donc la boucle de `dock:detacher` ne peut pas la trouver. Mais une
   protection qui repose sur une ABSENCE est invisible pour qui relit — il
   suffirait de l'inscrire dans `ancrees` un jour pour qu'elle redevienne
   détachable, sans que rien ne le signale. Le nom est donc ici AUSSI, là où un
   lecteur cherche la règle.
   ⚠ Même raison que le tableau de bord, en plus fort : détachée, la fenêtre
   principale n'aurait qu'un fond vide — et sur l'écran de CONNEXION, ce fond vide
   serait la seule chose visible avant d'entrer. */
const NON_DETACHABLES = new Set(['tableau', 'connexion']);
/* ⚠⚠ (2026-11-18, sa demande : « retirer ce mode partout, ça doit être ancré permanent partout, sauf pour les écrans
   obligatoires comme la vente de comptoir ») Le bouton « Détacher » n'existe plus que pour CES écrans-ci ; tous les autres
   sont ancrés en permanence, et un état « détaché » retenu d'avant (poste ou profil) est ignoré. */
const DETACHABLES = new Set(['caisse', 'explorateur', 'generations', 'encan']);   // l'encan : la console du direct, comme le comptoir
const _detachable = (c) => DETACHABLES.has(c) && !NON_DETACHABLES.has(c);
/* ⚠ DETACHE PAR DEFAUT (#32). L explorateur de photos n a aucun sens ancre :
   c est justement parce qu il vivait dans la colonne du Studio — etroit,
   vignettes minuscules, aucune place pour l apercu — qu il a fallu l en
   sortir. Il s ouvre donc en fenetre, large, des la premiere fois. Rien
   n empeche de l ancrer ensuite : le choix est retenu comme pour les autres. */
const DETACHES_PAR_DEFAUT = new Set(['explorateur', 'generations']);
const etatAncrage = (cle) => {
  if (!_detachable(cle)) return 'ancre';
  const retenu = (reglages.get('ancrage') || {})[cle];
  if (retenu === 'detache') return 'detache';
  if (retenu === 'ancre') return 'ancre';
  return DETACHES_PAR_DEFAUT.has(cle) ? 'detache' : 'ancre';
};
const etatAncragePoser = (cle, etat) => {
  const tout = { ...(reglages.get('ancrage') || {}) };
  if (tout[cle] === etat) return;
  tout[cle] = etat;
  reglages.set('ancrage', tout);
};
// Emporte la vue dans sa propre BaseWindow (detachement, ou reouverture d un
// ecran laisse detache). La vue VOYAGE — jamais rechargee, l etat suit.
const poserEnFenetre = (c, a) => {
  const defs = PAGES_ANCRABLES();
  /* ⚠ LA TAILLE DE LA ZONE D ANCRAGE, PAS 1080 x 780 (2026-09-26). Chaque ecran
     est range pour TENIR sans barre de defilement dans 1400 x 833 — sa regle :
     aucune barre dans un module. A 1080 x 780, une quarantaine d ecrans
     redefilaient des qu on les detachait. Borne a l ecran : un petit portable
     garde une fenetre qui entre, quitte a defiler. */
  let tl = { l: 1400, h: 833 };
  try {
    const { screen } = require('electron');
    const wa = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workAreaSize;
    tl = { l: Math.min(1400, wa.width - 40), h: Math.min(833, wa.height - 80) };
  } catch {}
  const win = new BaseWindow({
    width: tl.l, height: tl.h, useContentSize: true, minWidth: 760, minHeight: 520,
    title: (defs[c] || [''])[0], autoHideMenuBar: true, backgroundColor: _fondTheme(),
  });
  win.contentView.addChildView(a.view);
  const poser = () => {
    try { const [w, h] = win.getContentSize(); a.view.setBounds({ x: 0, y: 0, width: w, height: h }); } catch {}
  };
  win.on('resize', poser);
  poser();
  try { a.view.setVisible(true); } catch {}
  a.fenetre = win;
  /* ⚠⚠ LE TROU QUI SE REFERME ICI (2026-08-22). Cette fenêtre n'est pas née de
     `ouvrirNative` : son X n'avait donc AUCUN garde, et son `closed` détruit la
     vue — la saisie partait sans un mot. Quatorze écrans ancrables déclarent un
     brouillon, et se détacher est le geste normal pour travailler à deux écrans.
     ⚠ LE `webContents` EST CELUI DE LA VUE, pas de la fenêtre : une `BaseWindow`
     n'en a pas. C'est précisément ce qui rendait le garde d'origine
     inapplicable tel quel, et pourquoi il a fallu l'extraire. */
  brancherGardeBrouillon(win, a.view.webContents);
  win.on('closed', () => {
    // Vue REPRISE par << Ancrer >> juste avant la fermeture : elle vit toujours.
    if (a.reancre) { a.reancre = false; return; }
    // Fenetre detachee fermee : la vue meurt avec elle — la barre laterale
    // en recree une fraiche au prochain clic.
    try { a.view.webContents.close(); } catch {}
    ancrees.delete(c);
    _finPleineAncree();
  });
  a.view.webContents.executeJavaScript('window.szModeAncre && window.szModeAncre(false);', true).catch(() => {});
  return win;
};
const boundsAncrage = () => {
  if (!zoneAncrage || !mainWindow || mainWindow.isDestroyed()) return null;
  const f = mainWindow.webContents.getZoomFactor() || 1;
  if (ancreePleine) {
    return { x: 0, y: Math.round(zoneAncrage.y * f),
             width: Math.max(0, Math.round((zoneAncrage.x + zoneAncrage.largeur) * f)),
             height: Math.max(0, Math.round(zoneAncrage.hauteur * f)) };
  }
  return { x: Math.round(zoneAncrage.x * f), y: Math.round(zoneAncrage.y * f),
           width: Math.max(0, Math.round(zoneAncrage.largeur * f)),
           height: Math.max(0, Math.round(zoneAncrage.hauteur * f)) };
};
/* ⚠⚠ UNE VUE NE SE MONTRE QU AVEC SON CONTENU (2026-09-26). Filmé à l'écran,
   image par image, au démarrage : le menu et la barre d'état paraissent, puis
   le tableau de bord avec « l'administration n'est pas encore chargée » — le
   texte peint au PRÉCHAUFFAGE, quand le site n'était pas prêt — puis ses
   chiffres 150 ms plus tard. `szRevenir` partait sans être attendu.
   ➡ On attend la promesse que la page rend (ses données dessinées), bornée à
   1,5 s : une page qui ne répond pas s'affiche quand même, comme avant. Une
   page qui ne rend rien (la plupart) passe tout de suite. La promesse de
   `dock:ouvrir` ne se règle qu'après, et c'est elle que le site attend pour
   faire tomber son écran de chargement : tout paraît ensemble. */
const _attendreContenu = (view, js) => Promise.race([
  Promise.resolve().then(() => view.webContents.executeJavaScript(js, true)).catch(() => null),
  new Promise((r) => setTimeout(r, 1500)),
]);
const reposerAncrees = () => {
  const b = boundsAncrage();
  if (!b) return;
  ancrees.forEach((a) => { if (!a.fenetre && a.view) { try { a.view.setBounds(b); } catch {} } });
};
ipcMain.on('dock:zone', (e, rect) => {
  if (!_deLaPrincipale(e)) return;
  /* ⚠⚠ QUAND LE CADRE EST LA, C EST LUI QUI DIT OU EST LA ZONE — ET LUI SEUL
     (2026-09-13). Le site continue d envoyer le rectangle de son
     `#admin-content` : c est sa mise en page a lui, et cadre allume elle est
     CACHEE DERRIERE. Deux pages qui declarent la meme zone finissent par se
     contredire, et l ecran ancre irait se poser d apres celle qu on ne voit
     pas.
     ➡ C EST LA BASCULE QUE LE CADRE ANNONCAIT COMME << PAS ENCORE FAITE >> :
     retirer au site son role de cadre. Elle etait nommee en tete de ce fichier
     comme la condition pour que le cadre puisse redevenir le defaut.
     ⚠ ETEINT, RIEN NE CHANGE : `vueCadre` vaut null, la condition est fausse,
     et le site reste la seule source comme depuis toujours. */
  try {
    if (_vivant(vueCadre) && e.sender !== vueCadre.webContents) return;
  } catch (er) {}
  if (!rect || typeof rect !== 'object') return;
  zoneAncrage = { x: Number(rect.x) || 0, y: Number(rect.y) || 0,
    largeur: Number(rect.largeur) || 0, hauteur: Number(rect.hauteur) || 0 };
  reposerAncrees();
  /* (2026-12-02, sa capture : le tableau de bord sur la barre d'état) les premières zones reçues, au journal — avec les bornes
     posées et la taille de la fenêtre, pour COMPARER sur son poste au lieu de deviner */
  try {
    if ((_zonesDites = (_zonesDites || 0) + 1) <= 6) {
      const b = boundsAncrage(); const c = mainWindow && !mainWindow.isDestroyed() ? mainWindow.getContentBounds() : null;
      cnxDire('zone d’ancrage ' + _zonesDites + ' : ' + JSON.stringify(zoneAncrage) + ' → vue ' + JSON.stringify(b) + ' · fenêtre ' + (c ? c.width + '×' + c.height : '?'));
    }
  } catch (er) {}
  /* ⚠ LA VUE DE CONNEXION SUIT LA MÊME ZONE. Elle n est pas dans `ancrees` (elle
     ne se détache jamais), donc `reposerAncrees` ne la voit pas — il faut la
     reposer explicitement, sinon elle garde la zone d avant le redimensionnement
     et la bande de fond réapparaît. */
  poserVueConnexion();
});
ipcMain.handle('dock:ouvrir', async (e, cle, etat) => {
  if (!_deLaPrincipale(e)) return false;
  return _dockOuvrir(cle, etat);
});
/* ⚠ LE CORPS DE `dock:ouvrir`, APPELABLE D'ICI (2026-10-18). La fenêtre « Générations » s'ouvre depuis la pastille
   de N'IMPORTE QUELLE fenêtre (module:ouvrir), et non depuis la seule page principale : elle a besoin du même chemin
   — une seule instance, ancrée ou détachée selon ce qui a été retenu — sans passer par le contrôle d'origine. */
/* ══ LE CLAVIER À LA VUE ANCRÉE — SEULEMENT SI LA PRINCIPALE EST DÉJÀ DEVANT (2026-11-23, 9.2.8) ══
   Son signalement, capture et espion à l'appui : « je clique une commande, le détail s'ouvre et 3 secondes plus tard se
   minimise ». MESURÉ sur son poste : 11:47:04.476 le détail prend le premier plan ; 11:47:08.037 la PRINCIPALE le reprend
   — sans clic. Le détail prend son verrou, le sondage des verrous du site voit la liste changer, redessine la section
   Commandes, qui redemande sa vue ancrée (dockOuvrir) — et `webContents.focus()` d'une vue sous Windows ACTIVE la fenêtre
   qui la porte, par-dessus la fenêtre de travail qu'on venait d'ouvrir.
   ➡ Donner le clavier au module reste voulu (le lecteur de la caisse doit taper dans le champ de scan, 2026-10-17) —
   mais seulement quand la principale A DÉJÀ le premier plan. Un geste de la personne vers la principale (menu, clic)
   la met devant d'abord ; un redessin venu d'un sondage, jamais. */
const _clavierVue = (view) => {
  try {
    if (!view || view.webContents.isDestroyed()) return;
    const devant = BrowserWindow.getFocusedWindow();
    if (devant !== mainWindow) { _journalFenetre('clavier de la vue ancree retenu (devant : ' + ((devant && devant._szCle) || (devant ? 'autre' : 'aucune')) + ')'); return; }
    view.webContents.focus();
  } catch (e) {}
};
/* ══ LE DERNIER MODULE DEMANDÉ GAGNE (2026-12-22) ══
   Son signalement : « quand le tableau de bord est en chargement, si j'ouvre un autre module, il me ramène à lui ».
   Une ouverture attend le contenu de sa vue (plusieurs secondes au démarrage), puis se posait sans regarder si un autre
   module avait été demandé entre-temps. Chaque demande ancrée prend un numéro ; au moment de se poser, une demande
   dépassée laisse sa vue prête, mais CACHÉE. `_moduleVoulu` : ce que la personne a ouvert depuis le début de la séance. */
let _demandeDock = 0, _moduleVoulu = '';
const _dockOuvrir = async (cle, etat) => {
  const defs = PAGES_ANCRABLES();
  const c = String(cle || '');
  if (!defs[c]) return false;
  const versCfg = c !== 'reglages' && (Date.now() - _depuisReglages) < 6000;   // ouvert depuis la page Configuration
  if (versCfg) _depuisReglages = 0;
  /* L ETAT VOULU VIENT DU SITE depuis 1.56.0 (profil de la PERSONNE, Turso) :
     le reglages.json du poste n est plus que le repli des sites plus vieux
     qui n envoient pas le 2e argument. */
  const etatVoulu = !_detachable(c) ? 'ancre'
    : (etat === 'detache' || etat === 'ancre') ? etat : etatAncrage(c);
  // Une fenetre SEPAREE du meme ecran existe (ouverte par le menu) : on la
  // ramene plutot que d empiler une deuxieme instance — deux inventaires,
  // c est deux etats de scan qui se contredisent.
  const exist = fenetresNatives.get(c);
  if (exist && !exist.isDestroyed()) {
    if (exist.isMinimized()) exist.restore();
    exist.show(); exist.focus();
    return { ok: true, deja: 'fenetre' };
  }
  // Une seule vue ancree visible a la fois : la zone est la meme pour toutes.
  /* (2026-11-28, sa demande : « le tableau de bord ne devrait jamais se recharger si on revient… c'est tannant de voir
     toujours chargement du module avec un fond vide ») L'ECRAN QU'ON QUITTE RESTE EN PLACE JUSQU'A CE QUE LE NOUVEAU SOIT
     POSE : on ne le cache plus AVANT d'attendre le suivant (le fond vide et « chargement du module » venaient de ce trou). */
  const cacherLesAutres = () => ancrees.forEach((x, k) => { if (k !== c && !x.fenetre && x.view) { try { x.view.setVisible(false); } catch {} } });
  let a = ancrees.get(c);
  let demande = 0;   // 0 : une fenêtre détachée ne dispute pas la zone
  if (a && a.fenetre && !a.fenetre.isDestroyed()) {
    // Deja detachee : le reclic la ramene au premier plan.
    if (a.fenetre.isMinimized()) a.fenetre.restore();
    a.fenetre.show(); a.fenetre.focus();
    return { ok: true, deja: 'detachee' };
  }
  if (etatVoulu !== 'detache') { demande = ++_demandeDock; _moduleVoulu = c; }
  if (!a || !a.view || a.view.webContents.isDestroyed()) {
    const view = new WebContentsView({ webPreferences: {
      preload: path.join(__dirname, 'pont-preload.js'), minimumFontSize: 11,
      contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: true,
      /* ⚠ LE TABLEAU DE BORD RESTE EN DIRECT DERRIÈRE LES AUTRES MODULES (2026-10-12, sa demande :
         « il doit rester dynamique même quand on change de module »). Une vue ancrée qu'on quitte
         est seulement CACHÉE, et Chromium y freine les minuteries — jusqu'à une par minute après
         quelques minutes. Pour lui seul, pas de frein : il se relit toutes les 12 s. Les autres
         vues gardent le comportement par défaut (rien à y faire tourner en arrière-plan). */
      backgroundThrottling: c !== 'tableau',
    } });
    a = { view, fenetre: null };
    ancrees.set(c, a);
    /* UN FOND DES LA CREATION. Sans lui, la vue est BLANCHE avant sa premiere
       peinture - un rectangle blanc sur un panneau bleu nuit. On lui donne tout
       de suite le fond du theme courant : meme si elle parait un instant vide,
       elle parait de la bonne couleur. */
    try { view.setBackgroundColor(_fondTheme()); } catch {}
    /* ⚠⚠ LA RECETTE, RETENUE (2026-09-13). Sa demande : « si on change de langue
       via ce menu là, les pages ouvertes doivent se recharger dans la bonne
       langue ». Une page `data:` déjà assemblée ne se retraduit pas — il faut
       pouvoir la REFABRIQUER, donc garder la fabrique et non son résultat.
       C'était nommé comme un chantier à part dans `appliquerLangue` ; c'est
       trois lignes ici parce que la fabrique existait déjà. */
    a.refaire = defs[c][1];
    view.webContents.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(a.refaire()));
    /* ON ATTEND LE CHARGEMENT AVANT DE LA MONTRER (2026-09-04). Sa remarque :
       << rajoute des visuels de transition dans les changements de menu pour ne
       pas avoir l impression d avoir des flashs >>. Le flash etait ici, et il
       etait mecanique : la vue etait attachee et rendue VISIBLE tout de suite,
       alors que loadURL est asynchrone - on voyait donc un cadre vide, puis le
       contenu, puis le theme. Trois etats pour une ouverture.
       En attendant ici, la promesse de dock:ouvrir ne se regle qu une fois
       l ecran pret : le site garde son voile de chargement jusque-la (voir
       _dockSuivre dans admin.js) et l on passe d un ecran a l autre sans blanc.
       DELAI MAXIMAL OBLIGATOIRE. Une page qui ne finit jamais de charger
       laisserait la vue invisible POUR TOUJOURS : l ecran ne s ouvrirait plus du
       tout, et rien ne le dirait. Passe le delai, on montre ce qu on a - c est le
       comportement d avant, donc jamais pire. */
    /* ⚠⚠ CET ECOUTEUR EST ENREGISTRE AVANT L ATTENTE CI-DESSOUS, ET L ORDRE EST
       TOUT. En le laissant apres, il etait pose une fois `did-finish-load` DEJA
       PASSE : il ne se declenchait jamais, la vue s ouvrait sans son theme et
       sans son bouton Detacher/Ancrer. Ecrit d abord dans ce sens-la, et attrape
       en relisant - rien ne l aurait signale, la fenetre s affichait. */
    view.webContents.on('did-finish-load', () => {
      // `a.fenetre` est lu AU MOMENT du chargement : la vue a pu etre ouverte
      // directement detachee (etat enregistre) — le bouton doit dire Ancrer.
      // Ancré en permanence : AUCUN bouton (szModeAncre n'est jamais appelé, le bouton ne naît pas).
      if (a.fenetre || _detachable(c)) view.webContents.executeJavaScript('window.szModeAncre && window.szModeAncre(' + (a.fenetre ? 'false' : 'true') + ');', true).catch(() => {});
      appliquerTheme(view.webContents);
      _zoomRattraper(view.webContents);
      if (a.retourCfg) _retourCfgPoser(view.webContents, true);   // un rechargement garde le retour
    });
    await new Promise((resolve) => {
      let fait = false;
      const fini = () => { if (fait) return; fait = true; resolve(); };
      view.webContents.once('did-finish-load', fini);
      view.webContents.once('did-fail-load', fini);
      setTimeout(fini, 1500);
    });
    await _attendreContenu(a.view, 'window.szPret || null');
  } else {
    /* (2026-11-28) Vue conservee cachee : elle se MONTRE TOUT DE SUITE, telle qu'on l'a laissee, et relit ses donnees
       EN ARRIERE-PLAN (szRevenir redessine sur place, sans vider l'ecran). Avant, on attendait la relecture au serveur
       avant de la montrer : c'etait l'ecran de chargement a chaque retour au tableau de bord. */
    /* La regle du 2026-09-26 tient toujours : une vue qui n'a encore RIEN dessine (squelette, ecran vide — le tableau de
       bord prechauffe au demarrage) attend ses chiffres avant de paraitre. Une vue qui a deja son contenu se montre sans
       attendre ; szRevenir la relit quand meme, en arriere-plan. */
    await _attendreContenu(a.view, 'window.szRevenir ? (function(p){ return document.querySelector(".sz-squel, #corps > .vide, .corps > .vide") ? p : null; })(window.szRevenir()) : null');
  }
  if (demande && demande !== _demandeDock) { cnxDire('ouverture de « ' + c + ' » dépassée par « ' + (_moduleVoulu || 'aucun') + ' » : la vue reste prête, cachée'); return { ok: true, depassee: true }; }
  if (etatVoulu === 'detache') {
    // L ecran a ete LAISSE detache : on le rouvre tel quel. Le site montre
    // l ecriteau << detache >> dans la zone (dock:detachee).
    cacherLesAutres();
    poserEnFenetre(c, a);
    a.fenetre.show(); a.fenetre.focus();
    if (ancreeVisible !== c) { /* la vue posee, s il y en avait une, a ete cachee ci-dessus */ }
    ancreeVisible = null; vueVoilee = null;
    try { cadreWC().send('dock:detachee', c); } catch {}
    return { ok: true, detachee: true };
  }
  try { mainWindow.contentView.addChildView(a.view); } catch {}
  /* ⚠⚠ LES DIMENSIONS AVANT LA VISIBILITÉ, ET C'EST UN FLASH DE MOINS.
     L'ordre était `setVisible(true)` PUIS `setBounds(...)` : la vue paraît
     d'abord à ses anciennes mesures — celles d'avant un redimensionnement, ou
     celles d'une autre disposition — puis saute à sa place. Une vue native est
     peinte par le système, au-dessus de la page : ni le voile de chargement du
     site ni un fondu CSS ne peuvent couvrir ce saut. La seule façon de ne pas
     le montrer est de ne jamais l'afficher de travers.
     Signalé le 2026-09-05 : « ça flash et hop j'ai le tableau de bord ». */
  const b = boundsAncrage();
  if (b) { try { a.view.setBounds(b); } catch {} }
  try { a.view.setVisible(true); } catch {}
  cacherLesAutres();   // le nouvel ecran est pose : l'ancien peut partir, sans trou entre les deux
  /* ⚠ LE CLAVIER VA AU MODULE OUVERT (2026-10-17, son signalement : « dans la vente au comptoir, on doit toujours
     cliquer dans la zone de recherche pour scanner »). La vue était montrée sans recevoir le clavier : le curseur
     clignotait dans la zone de scan, mais les frappes du lecteur (un clavier) partaient dans la page du menu. */
  _clavierVue(a.view);
  ancreeVisible = c; vueVoilee = null;
  a.retourCfg = versCfg; _retourCfgPoser(a.view.webContents, versCfg);
  /* ⚠ « VISIBLE » N'EST PAS « PEINTE » (2026-09-26, filmé chez lui) : après
     `setVisible`, une vue restée cachée met ~250 ms à peindre sa première
     image. Le site, lui, fait tomber son écran de chargement dès notre
     réponse : on voyait le menu et la barre d'état au-dessus d'une zone VIDE,
     puis le tableau de bord un quart de seconde plus tard.
     ➡ On attend deux images d'animation DANS la vue : elles ne tournent que
     lorsqu'elle est réellement affichée, et la seconde vient après la peinture
     de la première. Borné à 600 ms, pour ne jamais retenir l'écran. */
  await Promise.race([
    Promise.resolve().then(() => a.view.webContents.executeJavaScript(
      'new Promise(function(r){requestAnimationFrame(function(){requestAnimationFrame(function(){r(1)})})})', true)).catch(() => null),
    new Promise((r) => setTimeout(r, 600)),
  ]);
  return { ok: true };
};
// Le site navigue vers une section ordinaire : les vues ancrees se cachent
// (JAMAIS detruites — revenir est instantane et l etat survit).
ipcMain.on('dock:cacher', (e) => {
  if (!_deLaPrincipale(e)) return;
  ancrees.forEach((a) => { if (!a.fenetre && a.view) { try { a.view.setVisible(false); } catch {} } });
  ancreeVisible = null; vueVoilee = null;
  _demandeDock++; _moduleVoulu = '';
});
// LE VOILE DU MENU DE L APPLICATION : masquer puis remontrer la vue ancree
// SANS la recharger. Les panneaux du menu vivent dans la PAGE, donc sous la
// vue native (releve du 2026-08-09 : << le menu est en dessous du tableau de
// bord >>) — le site voile pendant qu un panneau est deploye. Le repli 1.52
// (dockCacher + dockOuvrir) relisait les donnees a chaque fermeture de menu ;
// ici on ne touche qu a la visibilite, et on ne remontre que ce qu on a cache.
// ⚠⚠ ELECTRON 31 N A PAS view.getVisible() — la 1.54.0 s y fiait pour savoir
// quoi cacher et ne cachait donc JAMAIS rien (le menu repassait dessous,
// deux fois vecu le meme soir). La visibilite est desormais SUIVIE ICI :
// `ancreeVisible` porte la cle de LA vue posee sur la zone (il n y en a
// jamais qu une), et chaque geste qui la change la met a jour.
let ancreeVisible = null;
let vueVoilee = null;
ipcMain.on('dock:voiler', (e, visible) => {
  if (!_deLaPrincipale(e)) return;
  try { if (_dernierOuvert && Date.now() - _dernierOuvert.t < 15000) _journalFenetre('dock:voiler ' + !!visible + ' +' + (Date.now() - _dernierOuvert.t) + 'ms apres ' + _dernierOuvert.cle); } catch (er) {}
  if (visible) {
    const a = vueVoilee && ancrees.get(vueVoilee);
    vueVoilee = null;
    if (a && !a.fenetre && a.view) {
      try { a.view.setVisible(true); } catch {}
      const b = boundsAncrage();
      if (b) { try { a.view.setBounds(b); } catch {} }
      _clavierVue(a.view);   // le menu refermé, le clavier revient au module
    }
    return;
  }
  vueVoilee = null;
  const a = ancreeVisible && ancrees.get(ancreeVisible);
  if (a && !a.fenetre && a.view) {
    vueVoilee = ancreeVisible;
    try { a.view.setVisible(false); } catch {}
  }
});
// << Detacher >> — demande par la VUE elle-meme : on DEPLACE la vue dans une
// BaseWindow, sans recharger : l etat (filtres, saisies, page) voyage avec.
ipcMain.handle('dock:detacher', (e) => {
  /* ⚠ LA VUE DE CONNEXION REFUSE, quel que soit le chemin. La boucle ci-dessous
     ne la trouverait pas aujourd hui (elle n est pas dans `ancrees`), mais ce
     refus-ci ne dépend pas de cette absence : il regarde QUI demande. */
  try {
    if (vueConnexion && e.sender === vueConnexion.webContents) return false;
  } catch (er) {}
  for (const [c, a] of ancrees) {
    if (!a.view || a.view.webContents !== e.sender || a.fenetre) continue;
    if (!_detachable(c)) return false;   // ancré en permanence (seuls les écrans de DETACHABLES se détachent)
    try { mainWindow.contentView.removeChildView(a.view); } catch {}
    poserEnFenetre(c, a);
    etatAncragePoser(c, 'detache');   // l ecran rouvrira DETACHE desormais
    if (ancreeVisible === c) ancreeVisible = null;
    vueVoilee = null;
    try { cadreWC().send('dock:detachee', c); } catch {}
    return true;
  }
  return false;
});
// << Ancrer >> — demande par la VUE detachee : elle REVIENT dans la fenetre
// principale (jamais rechargee, l etat voyage), et l etat retenu redevient
// << ancre >>. Le site est prevenu (dock:ancree) pour naviguer vers la section
// hote — la zone d ancrage n existe que la.
ipcMain.handle('dock:ancrer', (e) => {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  for (const [c, a] of ancrees) {
    if (!a.view || a.view.webContents !== e.sender || !a.fenetre) continue;
    const win = a.fenetre;
    a.reancre = true;   // la fermeture de la fenetre ne doit PAS detruire la vue
    try { win.contentView.removeChildView(a.view); } catch {}
    a.fenetre = null;
    try { win.close(); } catch {}
    etatAncragePoser(c, 'ancre');
    // Une seule vue ancree visible a la fois — comme dock:ouvrir.
    ancrees.forEach((x, k) => { if (k !== c && !x.fenetre && x.view) { try { x.view.setVisible(false); } catch {} } });
    try { mainWindow.contentView.addChildView(a.view); } catch {}
    // Dimensions AVANT visibilité — même raison qu'à `dock:ouvrir`.
    try { const b3 = boundsAncrage(); if (b3) a.view.setBounds(b3); } catch {}
    try { a.view.setVisible(true); } catch {}
    const b = boundsAncrage();
    if (b) { try { a.view.setBounds(b); } catch {} }
    a.view.webContents.executeJavaScript('window.szModeAncre && window.szModeAncre(true);', true).catch(() => {});
    ancreeVisible = c; vueVoilee = null; _demandeDock++; _moduleVoulu = c;
    mainWindow.show(); mainWindow.focus();
    try { a.view.webContents.focus(); } catch {}
    try { cadreWC().send('dock:ancree', c); } catch {}
    return true;
  }
  return false;
});

/* ⚠ LE REPLI DU BANDEAU DE TOTAUX (2026-09-14) — sa demande : << partout ou tu
   a ses tuiles, je doit pouvoir les retirer au besoin en les masquant >>.
   ⚠ ON NE GARDE QUE LES MASQUES : replier ecrit la cle, deplier la RETIRE. Un
   `false` par fenetre ferait grossir reglages.json d une ligne par ecran pour
   dire << rien de special >>, et la table ne dirait plus d un coup d oeil ce qui
   est effectivement replie.
   ⚠ LA CLE EST VALIDEE ICI. Le canal est etroit (une chaine, un booleen) mais
   il vient d une PAGE : une cle avec des points ou des crochets finirait dans
   un JSON qu on relit ensuite les yeux fermes. */
ipcMain.on('vue:tuiles', (e, cle, off) => {
  const c = String(cle || '').trim();
  if (!c || !/^[a-z0-9_-]{1,40}$/i.test(c)) return;
  const t = { ...(reglages.lire().tuilesMasquees || {}) };
  if (off) t[c] = true; else delete t[c];
  reglages.ecrire({ tuilesMasquees: t });
});

/* ══ LES MÉMOIRES DE POSTE DES FENÊTRES NATIVES (2026-10-25, audit) ══════════
   Une fenêtre chargée en data:text/html n a pas de localStorage : la fiche
   produit promettait « le résultat est gardé » (mesure IA payante) et « Retenir
   cette échelle » sans rien garder, et la photothèque oubliait sa vue.
   ⚠ UN FICHIER À PART (memo-poste.json), PAS reglages.json : reglages.json est
   renvoyé en entier au site (menu:reglages) ; des mesures n ont rien à y faire.
   ⚠ LISTE FERMÉE de clés, chacune avec son plafond : la valeur vient d une PAGE. */
const MEMO_POSTE_PLAFONDS = { mesureIA: 60000, echelleMv: 8000, photosVue: 40, photosRattrapage: 40,
  gardienOnglet: 40 };   // l onglet ouvert du Gardien (2026-10-25, audit : localStorage n y marchait pas)
let _memoPoste = null;
const _memoPosteChemin = () => path.join(app.getPath('userData'), 'memo-poste.json');
const _memoPosteTout = () => {
  if (_memoPoste) return _memoPoste;
  try { _memoPoste = JSON.parse(fs.readFileSync(_memoPosteChemin(), 'utf8')) || {}; } catch { _memoPoste = {}; }
  if (typeof _memoPoste !== 'object' || Array.isArray(_memoPoste)) _memoPoste = {};
  return _memoPoste;
};
/* ══ LA DERNIÈRE IMAGE DU TABLEAU DE BORD, SUR LE POSTE (2026-11-29, sa remarque : « l'écran de chargement disparaît
   et le tableau de bord se charge encore 5 à 8 s ») ══
   Le tableau gardait ses derniers chiffres dans localStorage pour s'ouvrir dessus — mais il est chargé en data:text/html,
   où localStorage lève SecurityError : l'erreur était avalée, et il s'ouvrait TOUJOURS sur un squelette. Son propre
   fichier (pas memo-poste.json, réécrit en entier à chaque écriture) : { le, periode, r, soldes }, borné à 3 Mo,
   écrit sans bloquer. */
const _tbCacheChemin = () => path.join(app.getPath('userData'), 'tableau-dernier.json');
/* (2026-12-27) À QUI SONT CES CHIFFRES : la personne ET la boutique (test / production). Le tableau s'ouvre maintenant dessus
   pendant tout le chargement : jamais sur ceux d'un collègue qui n'a pas les mêmes droits. */
const _tbCacheQui = () => { try { const s = JSON.parse(memoireNative().get('elg_staff_session') || 'null'); const id = String((s && (s.staffId || s.id || s.userId)) || ''); return id ? id + '|' + (enTest() ? 'test' : 'prod') : ''; } catch (e) { return ''; } };
const _tbCacheLire = async () => {
  try { const c = JSON.parse(await fs.promises.readFile(_tbCacheChemin(), 'utf8')), q = _tbCacheQui(); return c && (!natifAllume() || (q && c.qui === q)) ? c : null; } catch { return null; }
};
ipcMain.handle('tableau:cache', async (_e, o) => {
  if (o && o.ecrire) {
    let s; try { s = JSON.stringify(o.valeur == null ? null : Object.assign({}, o.valeur, { qui: _tbCacheQui() })); } catch { return false; }
    if (s.length > 3000000) return false;
    try { await fs.promises.writeFile(_tbCacheChemin(), s, 'utf8'); return true; } catch { return false; }
  }
  return _tbCacheLire();
});
ipcMain.handle('poste:memo', (_e, o) => {
  const c = String((o && o.cle) || '');
  if (!Object.prototype.hasOwnProperty.call(MEMO_POSTE_PLAFONDS, c)) return null;
  const tout = _memoPosteTout();
  if (o && o.ecrire) {
    let s;
    try { s = JSON.stringify(o.valeur === undefined ? null : o.valeur); } catch { return null; }
    if (s.length > MEMO_POSTE_PLAFONDS[c]) return null;
    if (o.valeur == null) delete tout[c]; else tout[c] = JSON.parse(s);
    try {
      fs.mkdirSync(path.dirname(_memoPosteChemin()), { recursive: true });
      fs.writeFileSync(_memoPosteChemin(), JSON.stringify(tout), 'utf8');
    } catch { /* disque refusé : le cache tient jusqu à la fermeture */ }
  }
  return tout[c] === undefined ? null : tout[c];
});

/* ══ LES VIGNETTES D'ÉTIQUETTE, FICHIERS TEMPORAIRES DU POSTE (2026-10-19) ══════════════════════
   <temp>/sandriza-etiquettes/<id de commande>/page-N.png — jamais dans la photothèque. Détruites à
   l'expédition (la fenêtre le demande), au balayage de la préparation (commandes expédiées, livrées
   ou annulées) et au-delà de 30 jours. Le serveur garde, lui, le PDF de l'étiquette (réimpression,
   preuve) : on n'y touche pas d'ici. */
const VIGN_RACINE = () => path.join(app.getPath('temp'), 'sandriza-etiquettes');
const _vignDossier = (id) => {
  const sid = String(id || '').replace(/[^\w-]/g, '').slice(0, 80);
  return sid ? path.join(VIGN_RACINE(), sid) : '';
};
const _vignPurger = (id) => { const d = _vignDossier(id); if (!d) return false; try { fs.rmSync(d, { recursive: true, force: true }); return true; } catch { return false; } };
ipcMain.handle('etiquette:vignettes:lire', (_e, id) => {
  const d = _vignDossier(id); if (!d || !fs.existsSync(d)) return [];
  try {
    return fs.readdirSync(d).filter((f) => /^page-\d+\.png$/.test(f)).sort((a, b) => parseInt(a.slice(5), 10) - parseInt(b.slice(5), 10)).slice(0, 8)
      .map((f) => { const m = (() => { try { return JSON.parse(fs.readFileSync(path.join(d, f + '.json'), 'utf8')); } catch { return {}; } })();
        return { src: 'data:image/png;base64,' + fs.readFileSync(path.join(d, f)).toString('base64'), widthIn: m.widthIn || 4, heightIn: m.heightIn || 6 }; });
  } catch { return []; }
});
ipcMain.handle('etiquette:vignettes:garder', (_e, id, pages) => {
  const d = _vignDossier(id); if (!d || !Array.isArray(pages)) return false;
  try {
    _vignPurger(id); fs.mkdirSync(d, { recursive: true });
    pages.slice(0, 8).forEach((p, i) => {
      const src = String((p && p.src) || '');
      if (!/^data:image\/png;base64,/.test(src) || src.length > 8 * 1024 * 1024) return;
      fs.writeFileSync(path.join(d, 'page-' + (i + 1) + '.png'), Buffer.from(src.split(',')[1], 'base64'));
      fs.writeFileSync(path.join(d, 'page-' + (i + 1) + '.png.json'), JSON.stringify({ widthIn: +p.widthIn || 4, heightIn: +p.heightIn || 6 }));
    });
    return true;
  } catch { return false; }
});
ipcMain.handle('etiquette:vignettes:purger', (_e, id) => _vignPurger(id));
// La liste des commandes qui ont une vignette ; au passage, celles de plus de 30 jours partent.
ipcMain.handle('etiquette:vignettes:liste', () => {
  const r = VIGN_RACINE(); const ids = [];
  try {
    if (!fs.existsSync(r)) return [];
    fs.readdirSync(r).forEach((n) => {
      const d = path.join(r, n);
      try {
        const st = fs.statSync(d);
        if (Date.now() - st.mtimeMs > 30 * 86400e3) fs.rmSync(d, { recursive: true, force: true });
        else ids.push(n);
      } catch {}
    });
  } catch {}
  return ids;
});

ipcMain.on('pont:premierPlan', (e) => {
  const w = BrowserWindow.fromWebContents(e.sender);
  if (!w || w.isDestroyed() || w === mainWindow) return;
  try { if (w.isMinimized()) w.restore(); if (!w.isVisible()) w.show(); w.moveTop(); w.focus(); w.webContents.focus(); } catch {}
});
ipcMain.on('pont:fermer', (e) => {
  // Un traitement payant en train de démarrer retient la fermeture (voir retenirFermeture).
  if (retenirFermeture(e.sender, () => { try { ipcMain.emit('pont:fermer', { sender: e.sender }); } catch (er) {} })) return;
  // Une vue ANCREE qui << ferme >> (Echap) se cache — fermer la fenetre
  // principale a sa place serait la pire des surprises.
  for (const [c, a] of ancrees) {
    if (a.view && a.view.webContents === e.sender) {
      if (a.fenetre && !a.fenetre.isDestroyed()) { a.fenetre.close(); return; }
      try { a.view.setVisible(false); } catch {}
      if (ancreeVisible === c) ancreeVisible = null;
      vueVoilee = null;
      try { if (cadreWC()) cadreWC().send('dock:fermee', c); } catch {}
      return;
    }
  }
  const w = BrowserWindow.fromWebContents(e.sender);
  if (w && !w.isDestroyed()) w.close();
});

// ⚠ UN VRAI PLEIN ÉCRAN, pas une classe CSS. L'éditeur du site n'a que la
// seconde solution — il vit dans un onglet et ne peut qu'étirer un bloc dans la
// page. Ici la fenêtre existe pour de bon, donc on demande au système.
// ⚠ CETTE OPÉRATION NE PASSE PAS PAR `OPS_PONT` : cette liste-là garde l'accès
// aux données et à la session du site. Piloter la fenêtre qui appelle n'y a rien
// à faire, et l'y mêler brouillerait ce qu'elle protège.
// Rend le nouvel état, pour que le bouton porte le bon libellé au lieu de
// supposer que sa demande a abouti.
/* ⚠⚠ UNE VUE ANCRÉE N'EST PAS UNE FENÊTRE. `BrowserWindow.fromWebContents` rend
   null pour une WebContentsView : elle appartient au cadre de la fenêtre
   principale, elle n'en est pas une. Le handler rendait donc `false` sans rien
   faire, et le bouton de plein écran d'une vue ancrée était MORT — silencieux,
   donc indiagnosticable. Tant qu'il n'existait que dans produit.js et photos.js
   le défaut passait inaperçu ; en le posant dans les 83 fenêtres, on l'aurait
   multiplié par soixante-quatre (le nombre de sections ancrables).
   C'est le même détour que `pont:fermer` fait déjà quelques lignes plus haut.
   ⚠ ANCRÉE → C'EST LA FENÊTRE PRINCIPALE QU'ON AGRANDIT : la vue occupe son
   cadre, donc c'est bien elle qui doit passer en plein écran. Détachée dans sa
   propre fenêtre (`a.fenetre`), c'est celle-là. Et `_suivrePleinEcran` /
   `_zoomPartout` s'occupent déjà de faire grossir les vues ancrées avec elle. */
const _fenetreDeLAppelant = (sender) => {
  for (const [, a] of ancrees) {
    if (a.view && a.view.webContents === sender) {
      return (a.fenetre && !a.fenetre.isDestroyed()) ? a.fenetre : mainWindow;
    }
  }
  return BrowserWindow.fromWebContents(sender);
};
const _finPleineAncree = () => {
  if (!ancreePleine) return;
  ancreePleine = false;
  if (ancreePleineOS && mainWindow && !mainWindow.isDestroyed() && mainWindow.isFullScreen()) {
    ancreePleineOS = false; try { mainWindow.setFullScreen(false); } catch (e) {}
  }
  ancreePleineOS = false;
  try { reposerAncrees(); } catch (e) {}
};
ipcMain.handle('fenetre:pleinecran', (e, o) => {
  /* Vue ANCREE (pas detachee) : plein ecran = la fenetre principale en plein
     ecran ET la vue par-dessus la barre laterale. */
  for (const [, a] of ancrees) {
    if (a.view && a.view.webContents === e.sender && !(a.fenetre && !a.fenetre.isDestroyed())) {
      if (!mainWindow || mainWindow.isDestroyed()) return false;
      if (ancreePleine) { _finPleineAncree(); _zoomFenetre(e.sender, mainWindow.isFullScreen()); return false; }
      ancreePleine = true;
      if (!mainWindow.isFullScreen()) { ancreePleineOS = true; mainWindow.setFullScreen(true); }
      reposerAncrees();
      _zoomFenetre(e.sender, true);
      return true;
    }
  }
  const w = _fenetreDeLAppelant(e.sender);
  if (!w || w.isDestroyed()) return false;
  // (2026-12-03) << seulement si elle n y est pas deja >> : rien ne change, et l appelant le sait.
  if (o && o.siPasDeja && w.isFullScreen()) return 'deja';
  const vers = !w.isFullScreen();
  w.setFullScreen(vers);
  return vers;
});

// ── Fabrique commune des fenêtres natives ───────────────────────────────────
// ⚠ UNE SEULE PAR CLÉ. Sans ce registre, cliquer deux fois sur « Nouveau
// fournisseur » ouvrirait deux formulaires sur la même fiche : deux verrous
// demandés, un seul obtenu, et la deuxième fenêtre travaillerait pour rien.
// ⚠ LES OUTILS DE DEVELOPPEMENT DANS LES FENETRES NATIVES, ET POURQUOI CELA
// COMPTE. Ctrl+Shift+I ne faisait RIEN : une fenêtre native n'a pas de menu, donc
// aucun raccourci n'y est enregistré. Conséquence vécue le 2026-08-07 : la fenêtre
// Imprimantes est restée bloquée à travers QUATRE versions, et l'erreur — s'il y en
// avait une — n'était visible de personne. Ni de l'usager, ni de moi.
// Une fenêtre qu'on ne peut pas inspecter est une fenêtre qu'on répare en
// devinant. Le raccourci est posé sur chaque fenêtre native, une fois pour toutes.
const brancherOutils = (win) => {
  try {
    win.webContents.on('before-input-event', (ev, entree) => {
      if (entree.type !== 'keyDown') return;
      const k = String(entree.key || '').toLowerCase();
      if ((entree.control || entree.meta) && entree.shift && k === 'i') {
        ev.preventDefault();
        win.webContents.toggleDevTools();
      }
      // F12 aussi : c'est le réflexe de la moitié des gens.
      if (k === 'f12') { ev.preventDefault(); win.webContents.toggleDevTools(); }
    });
  } catch {}
};

/* ── LE MODE JOUR/NUIT SUIT LE SITE (1.58.1) ────────────────────────────────
   Les fenetres natives sont dessinees nuit d abord ; quand l administration
   est en mode jour, la classe `jour` est posee sur leur <html> (la feuille
   CSS_JOUR du socle fait le reste). Le drapeau vient du site avec le modele
   du menu (_modele.sombre, lu du theme de l administration) — pousse au
   chargement de chaque fenetre, et a chaque bascule du theme.
   ⚠ REGLE POUR TOUTE NOUVELLE FENETRE : construire sur le vocabulaire commun
   (tete/carte/pill/pied...) et appendre CSS_JOUR — le theme suit alors tout
   seul, rien d autre a brancher. */
/* ── LE JEU DE COULEURS, PAR POSTE (#26) ────────────────────────────────────
   ⚠ PAR POSTE, PAS EN BASE, et c est deliberé : comme la place du menu, la
   couleur suit l ECRAN devant lequel on est assis, pas le compte. Deux
   personnes sur deux postes n ont aucune raison de se l imposer l une a
   l autre. D ou reglages.json et non Turso.
   La feuille CSS_THEMES du socle fait le reste : on ne pose qu un attribut. */
const THEMES_CONNUS = ['lin', 'carbone', 'defaut', 'ocean', 'violet', 'ardoise', 'graphite', 'emeraude', 'epure'];
/* ⚠ CARBONE DEVIENT LE THÈME DE TOUT LE MONDE (2026-10-12, sa décision : « applique carbone partout »).
   ADOPTÉ UNE SEULE FOIS par poste : un poste resté sur l'ancien défaut (doré) passe à Carbone ; celui
   qui avait CHOISI un autre jeu (océan, violet…) le garde. Après l'adoption, revenir au doré reste
   possible par le menu, et la coquille ne le reprend plus. */
const _themeCouleur = () => {
  try {
    /* ⚠ 2ᵉ ADOPTION (2026-10-12) : la 1ʳᵉ gardait un jeu choisi exprès — son poste, resté sur Ardoise, n a
       jamais vu Carbone (« je ne vois le nouveau thème nulle part »). Sa demande était « partout » : CHAQUE
       poste passe à Carbone UNE fois, quel que soit son jeu d avant ; le menu permet ensuite d en changer. */
    if (!reglages.get('carboneImpose')) {
      reglages.set('themeCouleur', 'carbone');
      reglages.set('carboneAdopte', true);
      reglages.set('carboneImpose', true);
    }
    /* LIN REMPLACE CARBONE (2026-10-12, sa decision : « applique ce theme partout, meme le tableau de bord et le
       menu »). Pose UNE fois sur chaque poste, quel que soit le jeu d avant (regle « partout = partout ») ; le
       menu Affichage › Jeu de couleurs permet ensuite d en changer. */
    if (!reglages.get('linImpose')) {
      reglages.set('themeCouleur', 'lin');
      reglages.set('linImpose', true);
    }
    /* ÉPURÉ PARTOUT (2026-11-18, sa demande : « on refait tout, fenêtre, module, tout tout tout en look épuré ») —
       la bascule de la phase 7. Posé UNE fois sur chaque poste, quel que soit le jeu d avant ; les autres jeux
       restent dans Affichage › Jeu de couleurs (sa condition : « je veux pouvoir revenir »). */
    if (!reglages.get('epureImpose')) {
      reglages.set('themeCouleur', 'epure');
      reglages.set('epureImpose', true);
    }
  } catch {}
  /* ⚠ (2026-11-18, sa demande : « les thèmes doivent obligatoirement toujours utiliser le look épuré ») Lin, Carbone,
     Doré et les autres jeux sont retirés : le look est TOUJOURS Épuré ; ce qui se choisit, c'est son THÈME (réglage
     « teinte », src/teintes.js). Un jeu retenu d'avant est ramené à Épuré (le menu du site le relit). */
  try { if (reglages.get('themeCouleur') !== 'epure') reglages.set('themeCouleur', 'epure'); } catch (e) {}
  return 'epure';
};
const _teinte = () => { try { return require('./teintes').teinteValide(reglages.get('teinte')); } catch (e) { return 'epure'; } };
/* ── LE FOND DES FENETRES ET DES VUES AVANT LEUR PREMIERE PEINTURE (2026-10-15) ──
   Sa remarque, deux fois : « la page de chargement n a toujours pas le theme, c est encore bleu ».
   Une douzaine d endroits peignaient en dur le bleu nuit de l ancien defaut (#0e1522) : fond des
   vues ancrees et du cadre pendant qu elles chargent, fenetres natives, bande de titre, fenetre
   principale (#111827). C est ce qu on voit pendant chaque chargement. Recopie de --f-page
   (CSS_THEMES, socle.js) ; les jeux sans version jour gardent le creme du jour par defaut. */
const _FONDS = {
  lin:      ['#1d1b18', '#f5f3ef'], carbone: ['#0d0d10', '#eceef1'], defaut: ['#0e1522', '#f4f2ec'],
  ocean:    ['#0a1620', '#f4f2ec'], violet:  ['#140f22', '#f4f2ec'], ardoise: ['#0f172a', '#f4f2ec'],
  graphite: ['#121212', '#f4f2ec'], emeraude: ['#08170f', '#f4f2ec'], epure: ['#11151d', '#f4f5f9'],
};
const _sombreCourant = () => {
  // `_modele` est un `let` déclaré plus bas : le lire avant sa ligne lève une erreur, d où le repli.
  try { if (_modele && typeof _modele.sombre === 'boolean') return _modele.sombre; } catch {}
  try { const v = reglages.get('sombre'); if (typeof v === 'boolean') return v; } catch {}
  return true;
};
const _fondTheme = (sombre) => {
  const s = (typeof sombre === 'boolean') ? sombre : _sombreCourant();
  let t = 'lin';
  try { t = _themeCouleur(); } catch {}
  if (t === 'epure') { try { return require('./teintes').fondPage(_teinte(), s); } catch (e) {} }
  return (_FONDS[t] || _FONDS.lin)[s ? 0 : 1];
};
const _bandeTheme = () => {
  const s = _sombreCourant();
  return { color: _fondTheme(s), symbolColor: s ? '#e8edf5' : '#2e2b27' };
};
const jsTheme = () => {
  const jour = !_modele.sombre;
  return 'document.documentElement.classList.toggle("jour",' + jour + ');'
    + 'document.documentElement.setAttribute("data-sz-theme",' + JSON.stringify(_themeCouleur()) + ');'
    + 'document.documentElement.setAttribute("data-sz-teinte",' + JSON.stringify(_teinte()) + ');'
    /* (2026-11-18) La DENSITÉ voyage comme le jeu de couleurs : un réglage du poste, posé sur toutes les fenêtres. */
    + 'document.documentElement.classList.toggle("dense",' + (reglages.get('densite') === 'compacte') + ');'
    + 'document.documentElement.style.colorScheme=' + JSON.stringify(jour ? 'light' : 'dark') + ';';
};
/* Le thème du poste, fourni aux pages natives À LEUR GÉNÉRATION (socle.TETE) : peintes justes dès la première image. */
try {
  require('./fenetres/socle').fournirThemeDepart(() => ({
    jour: !_modele.sombre, theme: _themeCouleur(), dense: reglages.get('densite') === 'compacte', teinte: _teinte(),
  }));
} catch (e) {}
const appliquerTheme = (wc) => {
  try { if (wc && !wc.isDestroyed()) wc.executeJavaScript(jsTheme(), true).catch(() => {}); } catch {}
};
/* ── LA BARRE DE TITRE OS SUIT LE THEME (#41) ───────────────────────────────
   Les fenetres a CADRE STANDARD (ouvrirNative : « Detail de commande », etc.
   — les fenetres de TRAVAIL web sont parties le 2026-08-19) ne posent PAS de
   titleBarOverlay : Windows peint alors leur
   barre de titre selon le theme du SYSTEME — donc BLANCHE quand l ordinateur est
   en clair, meme si l administration est sombre (signale 2026-08-14, capture a
   l appui). On force le theme OS a suivre celui de l administration : toutes ces
   barres de titre deviennent sombres/claires d un coup, sans toucher a chacune
   des ~84 fenetres. La fenetre PRINCIPALE garde son titleBarOverlay explicite
   (couleur reelle envoyee par la page) : il gagne sur themeSource, rien ne
   change pour elle. */
const _majThemeOS = () => {
  try { nativeTheme.themeSource = (_modele && _modele.sombre) ? 'dark' : 'light'; } catch (_) {}
};
/* La bande _ □ ✕ d'une fenêtre détachée sans cadre : la couleur de sa TÊTE (Épuré : blanc le jour, bleu nuit la nuit). */
const _teteSansCadre = () => { try { return process.platform === 'win32' && _themeCouleur() === 'epure'; } catch (_) { return false; } };
const _bandeTete = () => {
  const s = _sombreCourant();
  let t = ''; try { t = _themeCouleur(); } catch (_) { t = ''; }
  /* (2026-11-19, sa capture, « ça fait plusieurs fois que je te le demande ») En Épuré, la bande partait sur la CARTE de nuit
     #181e29 figée, alors que la fenêtre peint la PAGE du thème : un rectangle plus clair derrière _ □ ✕ jusqu'à ce que la
     page envoie sa couleur — et pour toujours si elle ne la renvoyait pas (voir _bandeSig). Elle part sur la page du thème. */
  const fond = _fondTheme(s);
  return { color: fond, symbolColor: s ? '#e8ecf2' : '#1f2533', height: 44 };
};
/* La signature du thème : la couleur RÉELLE qu'une fenêtre a envoyée (fenetre:bande) reste valable tant qu'elle ne change pas. */
const _bandeSig = () => { try { return _themeCouleur() + '|' + _teinte() + '|' + _sombreCourant(); } catch (_) { return ''; } };
const appliquerThemePartout = () => {
  _majThemeOS();
  fenetresNatives.forEach((w) => {
    if (!w || w.isDestroyed()) return;
    appliquerTheme(w.webContents);
    /* ⚠ (2026-11-19) Ne plus ÉCRASER la couleur réelle de la fenêtre par le défaut : la page ne la renvoyait pas (elle la
       croyait déjà reçue) et la bande restait fausse. Même thème → on remet la couleur réelle ; thème changé → le défaut,
       et la page renvoie la sienne dès que ses attributs changent. */
    if (w._szWco) { try { const r = w._szBandeReelle; _overlay(w, r && r.sig === _bandeSig() ? r.o : _bandeTete()); } catch (_) {} }
  });
  ancrees.forEach((a) => { if (a.view && !a.view.webContents.isDestroyed()) appliquerTheme(a.view.webContents); });
  // la petite fenêtre du suivi des générations (src/taches.js)
  try { const wt = taches.fenetreCourante(); if (wt) appliquerTheme(wt.webContents); } catch (e) {}
};

/* ── LE PLEIN ÉCRAN DOIT AUSSI AGRANDIR LE CONTENU ──────────────────────────
   Signalé le 2026-08-14, sur la fenêtre « Nouveau produit » : passée en plein
   écran, elle s'étirait sans que rien ne grossisse. On y gagnait de la surface,
   pas de la LISIBILITÉ — or c'est la lisibilité qu'on vient chercher en passant
   en plein écran.
   La feuille commune des fenêtres (CSS_PLEIN, socle.js) porte déjà la règle
   `html.sz-zoom-fen` ; il ne manquait que de poser la classe. On la pose ici, et
   pas dans chaque fenêtre : l'état « plein écran » appartient à la COQUILLE, la
   page ne le connaît pas.
   ⚠ CLASSE DISTINCTE de `sz-zoom` (le plein écran d'une SURCOUCHE) : refermer un
   assistant appelle szPleinReinit, qui retire `sz-zoom`. Avec une classe unique,
   fermer l'assistant aurait rapetissé une fenêtre pourtant encore en plein
   écran, sans rien pour l'expliquer. */
const _zoomFenetre = (wc, on) => {
  if (!wc || wc.isDestroyed()) return;
  wc.executeJavaScript(
    'document.documentElement.classList.toggle("sz-zoom-fen",' + (on ? 'true' : 'false') + ')'
  ).catch(() => {});
};
/* La fenêtre PRINCIPALE emporte ses vues ANCRÉES : elles vivent dans son cadre
   et passent donc en plein écran avec elle, sans qu'aucun événement ne les en
   avertisse. Sans cette boucle, l'écran ancré serait le seul à ne pas suivre. */
const _zoomPartout = (win, on) => {
  if (!win || win.isDestroyed()) return;
  _zoomFenetre(win.webContents, on);
  if (win === mainWindow) {
    // (2026-11-20) Le site peut vivre dans sa propre vue (cadre natif) : il doit savoir lui aussi qu'il est en plein écran.
    try { const s = siteWC(); if (s && s !== win.webContents) _zoomFenetre(s, on); } catch (e) {}
    ancrees.forEach((a) => { if (a.view) _zoomFenetre(a.view.webContents, on); });
  }
};
const _suivrePleinEcran = (win) => {
  if (!win) return;
  win.on('enter-full-screen', () => _zoomPartout(win, true));
  win.on('leave-full-screen', () => _zoomPartout(win, false));
};
/* Une vue ancrée POSÉE ALORS QUE la fenêtre est DÉJÀ en plein écran n'a reçu
   aucun événement : elle naîtrait à la taille normale au milieu d'un écran
   agrandi. On lui donne l'état courant à son premier chargement. */
const _zoomRattraper = (wc) => {
  try { if (mainWindow && !mainWindow.isDestroyed() && mainWindow.isFullScreen()) _zoomFenetre(wc, true); }
  catch (e) {}
};

/* Les fenêtres qui ont quelque chose à perdre. La page le déclare elle-même par
   `szPont.brouillonSale(true/false)` ; voir le garde de `close` dans
   `ouvrirNative`. Un `Set` d'identifiants de webContents, rien de plus — aucune
   donnée de saisie ne traverse jamais ce canal. */
const fenSale = new Set();
ipcMain.on('pont:brouillonSale', (e, on) => {
  const id = e.sender && e.sender.id;
  if (typeof id !== 'number') return;
  if (on) fenSale.add(id); else fenSale.delete(id);
});

/* ══ LE GARDE DU BOUTON X, POUR N'IMPORTE QUELLE FENÊTRE ═════════════════════
   ⚠⚠ EXTRAIT DE `ouvrirNative` LE 2026-08-22, ET C'EST TOUT L'OBJET DU
   CORRECTIF. Il n'existait que là, si bien qu'il ne couvrait que les fenêtres
   nées de `ouvrirNative`. Une vue ANCRABLE détachée vit dans une `BaseWindow`
   fabriquée par `poserEnFenetre` : son X ne rencontrait AUCUN garde, et la vue
   mourait avec sa saisie.
   ⚠ LA NOTE DU CARNET DISAIT « sans effet aujourd'hui, aucun écran branché
   n'est ancrable ». C'ÉTAIT VRAI, ET ÇA NE L'EST PLUS : il y a 77 écrans
   ancrables, dont **14** dont la page déclare un brouillon (cartes-cadeaux,
   coupons, offres, réseaux sociaux, fidélisation, recommandations, abonnés,
   campagnes, liens, comptable, conciliation bancaire, page d'accueil, pages,
   incidents). Relire l'outil avant de croire la note.

   ⚠ POURQUOI UN `wc` À PART. Une `BrowserWindow` porte son `webContents` ; une
   `BaseWindow` n'en a pas — c'est la VUE posée dedans qui l'a. Le garde parle
   donc à un `webContents` qu'on lui donne, jamais à `win.webContents`.

   ⚠ CE QUI N'EST PAS UN TROU, ET IL NE FAUT PAS LE « CORRIGER » : une vue
   ANCRÉE qu'on ferme par Échap ou par son bouton Fermer ne meurt pas — elle est
   seulement CACHÉE (`pont:fermer` fait `setVisible(false)`), et elle reprend sa
   saisie au retour. Y poser une question serait demander à quelqu'un s'il veut
   garder un travail que personne ne s'apprête à jeter. */
const brancherGardeBrouillon = (win, wc) => {
  const wcId = wc.id;
  win.on('close', (ev) => {
    // Un traitement payant en train de démarrer : on attend sa réponse, puis la fenêtre se ferme d elle-même.
    if (!win._szFermeOk && retenirFermeture(wc, () => { if (!win.isDestroyed()) win.close(); })) { ev.preventDefault(); return; }
    /* ⚠ LA MÊME DÉCISION QUE LA FENÊTRE PRINCIPALE, prise au même endroit.
       Les deux gardes divergeaient : celui-ci laissait passer quand une mise à
       jour bloquait (`return` sans `preventDefault`), l'autre refusait. C'est
       VOULU et ça le reste — ici le chemin existant refusera de lui-même — mais
       l'ordre des questions, lui, doit être un seul. */
    const quoi = garde.decisionFermeture({
      bloqueeParMaj:  false,   // traité juste après : ce garde laisse faire
      dejaAutorise:   !!win._szFermeOk,
      aUneSaisie:     fenSale.has(wcId),
      demandeEnCours: !!win._szDemandeEnCours,
    });
    if (quoi === 'laisser') return;
    if (fermetureBloquee()) return;
    ev.preventDefault();
    /* ⚠ SORTIE DE SECOURS : un SECOND clic sur le X ferme, toujours. Si la page
       n'affiche pas la question — elle est figée, son script a levé, peu importe —
       la fenêtre resterait sinon incondamnable, ce qui est pire que la perte qu'on
       évite. Le second clic tente une dernière écriture, puis part. */
    if (quoi === 'secours') {
      win._szFermeOk = true; fenSale.delete(wcId);
      try {
        wc.executeJavaScript(
          'window.szBrouillonMaintenant ? szBrouillonMaintenant() : null', true).catch(() => {});
      } catch (e) {}
      setTimeout(() => { if (!win.isDestroyed()) win.destroy(); }, 400);
      return;
    }
    win._szDemandeEnCours = true;
    /* La fenêtre passe devant : une question qu'on ne voit pas est une fenêtre qui
       refuse de se fermer sans dire pourquoi. */
    try { if (win.isMinimized()) win.restore(); win.focus(); } catch (e) {}
    const partir = (js) => {
      const finir = () => {
        win._szFermeOk = true; fenSale.delete(wcId);
        if (!win.isDestroyed()) win.close();
      };
      let fait = false;
      const uneFois = () => { if (fait) return; fait = true; finir(); };
      setTimeout(uneFois, 3000);
      try { wc.executeJavaScript(js, true).then(uneFois, uneFois); }
      catch (e) { uneFois(); }
    };
    /* ⚠ LA QUESTION EST DESSINÉE PAR LA PAGE, PAS PAR WINDOWS. Elle l'était par
       `dialog.showMessageBoxSync` en 3.72.0 : fond clair, accent bleu et boutons du
       système au milieu d'une application sombre. C'est mot pour mot la leçon du
       menu système de la 1.55.1. La page est vivante pendant un `close` empêché et
       elle a déjà son thème : on lui demande d'afficher et de rapporter le choix.
       ⚠ ET SI ELLE NE PEUT PAS (fonction absente, script cassé), on CONSERVE et on
       ferme. Jamais l'inverse : le défaut d'un mécanisme anti-perte ne peut pas
       être de perdre. */
    let demande = null;
    try {
      demande = wc.executeJavaScript(
        'window.szBrouillonDemander ? szBrouillonDemander() : -1', true);
    } catch (e) { demande = null; }
    if (!demande) { partir('window.szBrouillonMaintenant ? szBrouillonMaintenant() : null'); return; }
    demande.then((choix) => {
      win._szDemandeEnCours = false;
      const geste = garde.gestePourChoix(choix);
      if (geste === 'revenir') return;               // revenir au formulaire
      partir(geste === 'jeter'
        ? 'window.szBrouillonJeter ? szBrouillonJeter() : null'
        : 'window.szBrouillonMaintenant ? szBrouillonMaintenant() : null');
    }, () => {
      win._szDemandeEnCours = false;
      partir('window.szBrouillonMaintenant ? szBrouillonMaintenant() : null');
    });
  });
};

const fenetresNatives = new Map();
/* ══ À LA DÉCONNEXION, TOUT ÉCRAN DE DONNÉES SE FERME (2026-09-25) ═══════════
   Sa capture : une « Fiche client » restée ouverte PAR-DESSUS l'écran de
   connexion, nom, courriel, téléphone et adresse lisibles, alors que plus
   personne n'était connecté. Ses mots : « tu dois fermer les fenêtres en cours
   au moment de la déconnexion, cela ne devrait jamais arriver ».
   ⚠⚠ LE SIGNAL VIENT DE `Staff.clearSession()` (staff.js), PAR LE CANAL
   `session:fermee`. Une session se termine par CINQ chemins — le bouton,
   l'inactivité, la déconnexion à distance, l'expiration, la session reprise
   ailleurs — et TOUS passent par `clearSession`, qui fermait déjà les fenêtres
   WEB (`closeModal`) depuis le 2026-08-02. Il manquait les fenêtres NATIVES.
   ⚠⚠ PAS SUR LA BASCULE `connecte: false` DU MODÈLE DU MENU, et c'était mon
   premier jet : `connecte()` (appbar.js) rend faux aussi tant que le module
   d'administration n'est pas CHARGÉ — donc à chaque « Recharger », tout se
   serait fermé sous les doigts de quelqu'un toujours connecté. Un état déduit
   n'est pas un événement : on écoute l'événement.
   ⚠ ON DÉTRUIT, ON NE FERME PAS : `close` passe par le garde de brouillon, qui
   peut RETENIR la fenêtre avec une question (« une saisie non terminée »). Une
   fenêtre retenue à la déconnexion, c'est exactement le défaut. Et une saisie
   laissée sur un poste que l'on quitte n'a pas à survivre au départ de
   la personne qui l'a tapée.
   ⚠ LES VUES ANCRÉES SUIVENT, détachées comme posées dans la fenêtre
   principale : elles portent les mêmes données.
   ⚠ CE QUI RESTE : les notes de version (aucune donnée). Les fenêtres qui ne
   sont pas dans ces registres (À propos, imprimantes, décompte, boîte de
   déconnexion) ne montrent rien de l'entreprise. */
const FENETRES_HORS_SESSION = new Set(['notes']);
function _fermerFenetresDeSession(){
  let n = 0;
  for (const [cle, win] of Array.from(fenetresNatives)) {
    if (FENETRES_HORS_SESSION.has(cle)) continue;
    try { if (win && !win.isDestroyed()) { win.destroy(); n++; } } catch (e) {}
    fenetresNatives.delete(cle);
  }
  for (const [c, a] of Array.from(ancrees)) {
    try {
      if (a.fenetre && !a.fenetre.isDestroyed()) { a.fenetre.destroy(); n++; }
      else if (a.view && mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.contentView.removeChildView(a.view); n++;
      }
    } catch (e) {}
    try { if (a.view) a.view.webContents.close(); } catch (e) {}
    ancrees.delete(c);
  }
  try { _finPleineAncree(); } catch (e) {}
  ancreeVisible = null; vueVoilee = null; _demandeDock++; _moduleVoulu = '';
  try { cnxDire('deconnexion : ' + n + ' ecran(s) de session ferme(s)'); } catch (e) {}
  return n;
}
/* ⚠⚠ `page` EST UNE CHAÎNE **OU** UNE FABRIQUE (2026-09-13). Une fabrique laisse
   REFABRIQUER la page — c'est ce qu'exige le changement de langue à chaud
   (« les pages ouvertes doivent se recharger dans la bonne langue »). Une page
   `data:` déjà assemblée, elle, ne se retraduit pas : la coquille n'en garde
   pas la recette, et c'était écrit noir sur blanc dans `appliquerLangue` comme
   une limite assumée.
   ⚠ LES DEUX FORMES SONT ACCEPTÉES À DESSEIN : les appels qui passent encore
   une chaîne continuent de marcher, ils ne savent simplement pas se refaire —
   et `_refabriquerToutesLesFenetres` le DIT plutôt que de les rater en
   silence. */
const ouvrirNative = (cle, titre, page, opts = {}) => {
  const refaire = (typeof page === 'function') ? page : null;
  const html = refaire ? refaire() : page;
  const deja = fenetresNatives.get(cle);
  if (deja && !deja.isDestroyed()) { if (deja.isMinimized()) deja.restore(); deja.focus(); return deja; }
  const b = (reglages.get('fenetres') || {})[cle] || {};
  /* BORNER A L ECRAN, ET LES DEUX SOURCES DE TAILLE (2026-09-04).
     Rien ne bornait la taille demandee : une fenetre plus haute que la zone de
     travail sort de l ecran par le bas, et ses boutons du bas deviennent
     inatteignables - le defaut que verifier-mise-en-page.js traque sur les
     minHeight, mais par l autre bout.
     LA TAILLE RETENUE EST BORNEE AUSSI, et c est le cas qui arrivera vraiment :
     une fenetre agrandie sur un grand ecran, puis rouverte sur le portable.
     Sans ca, elle rouvre plus grande que l ecran et l on ne peut plus la
     redimensionner - il n y a plus de bord a saisir.
     On garde une marge de 60 px : la barre des taches, et de quoi voir que la
     fenetre a un bord. */
  const _borne = (dem, defaut, dispo) => {
    const v = Number(dem) || Number(defaut) || 0;
    return (dispo > 200) ? Math.min(v, dispo - 60) : v;
  };
  /* On rend `{ l, h }` et non `{ width, height }` : le controle de mise en page
     reconnait une ouverture de fenetre au motif `{ width: N, height: N`, et cet
     objet de repli s y faisait prendre - il annoncait << 0x0 sans minHeight >>
     sur une ligne qui n ouvre AUCUNE fenetre.
     ⚠⚠ ET ON N A PAS RESSERRE LE CONTROLE, C ETAIT LA MAUVAISE REPARATION.
     Exiger `new BrowserWindow` devant le motif faisait passer sa couverture de
     23 ouvertures a 3 : la plupart des fenetres recoivent leur taille par une
     AIDE (celle-ci, `poserEnFenetre`...), sous forme d objet d options - et c est
     precisement pour les voir que le motif est large. Le chiffre l a dit tout de
     suite ; sans le regarder, on aurait vide le garde en croyant l affiner.
     La bonne reparation etait ici : ne pas ecrire un leurre. */
  const _wa = (() => {
    try {
      const pt = screen.getCursorScreenPoint();
      const t = screen.getDisplayNearestPoint(pt).workAreaSize;
      return { l: t.width, h: t.height };
    } catch { return { l: 0, h: 0 }; }
  })();
  const win = new BrowserWindow({
    width: _borne(b.width || opts.width, 760, _wa.l),
    height: _borne(b.height || opts.height, 640, _wa.h),
    ...(Number.isFinite(b.x) && Number.isFinite(b.y) ? { x: b.x, y: b.y } : {}),
    minWidth: opts.minWidth || 520, minHeight: opts.minHeight || 420, show: false,
    title: titre, autoHideMenuBar: true, backgroundColor: _fondTheme(),
    /* (2026-11-18, sa capture : « plein de modules non ancrés à vérifier ») En Épuré, plus de barre de titre grise de Windows :
       _ □ ✕ se dessinent DANS la tête de la fenêtre, à sa couleur (socle : html.sz-wco .tete tire la fenêtre). */
    ...(_teteSansCadre() ? { titleBarStyle: 'hidden', titleBarOverlay: _bandeTete() } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'pont-preload.js'), minimumFontSize: 11,
      contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: true,
    },
  });
  if (_teteSansCadre()) win._szWco = true;
  win._szCle = cle;   // nommée dans fenetre.log
  fenetresNatives.set(cle, win);
  /* La recette, portée par la fenêtre : voir la fiche de `ouvrirNative`. */
  win._szRefaire = refaire;
  /* Retenu MAINTENANT : sur `closed`, `win.webContents` est déjà détruit et lire
     son `id` lèverait — on ne pourrait donc plus retirer le drapeau. */
  const wcId = win.webContents.id;
  _suivrePleinEcran(win);
  _gardeRapetissement(win, cle);
  // Le titre reste celui qu'on a demandé, pas celui que la page annonce.
  win.on('page-title-updated', (ev) => { ev.preventDefault(); });
  win.setTitle(titre);
  // Place retenue PAR CLÉ : un second écran reste un second écran.
  // ⚠ MAIS JAMAIS LES BORNES DU PLEIN ÉCRAN. Passer en plein écran émet
  // « resized », et `getBounds()` rend alors la taille de l'ÉCRAN : on aurait
  // retenu 2560×1440 comme taille normale de la fenêtre, et la fois suivante elle
  // se serait ouverte en couvrant tout, sans être en plein écran — impossible à
  // rattraper autrement qu'en la redimensionnant à la main. C'est le même genre de
  // piège qui a fait abandonner la position mémorisée dans l'éditeur du site.
  let minuterie = null;
  const retenir = () => {
    clearTimeout(minuterie);
    minuterie = setTimeout(() => {
      if (win.isDestroyed() || win.isFullScreen()) return;
      const tout = reglages.get('fenetres') || {};
      tout[cle] = win.getBounds();
      reglages.set('fenetres', tout);
    }, 400);
  };
  win.on('moved', retenir);
  win.on('resized', retenir);
  // Le garde du bouton X — voir `brancherGardeBrouillon`, qui le porte pour
  // toutes les fenêtres (natives ET vues ancrables détachées).
  brancherGardeBrouillon(win, win.webContents);
  win.on('closed', () => { fenetresNatives.delete(cle); fenSale.delete(wcId); });
  // (2026-10-25, audit F2) Pas d outil de développement sur un écran tourné vers le public (voir VITRINES).
  if (!VITRINES.includes(cle)) brancherOutils(win);
  win.webContents.on('did-finish-load', () => appliquerTheme(win.webContents));
  // `maximiser` (2026-10-19) : la préparation de commande s'ouvre en plein écran de TRAVAIL (agrandie,
  // pas le mode kiosque).
  /* Sans cadre (Épuré), « agrandir » se défait tout seul (même défaut que la principale) : la fenêtre prend la PLEINE ZONE
     de son écran, et les gestes d'agrandissement de Windows passent par la même parade que la principale. */
  if (win._szWco) _pleineZoneArmer(win);
  win.once('ready-to-show', () => {
    if (opts.maximiser) {
      try {
        if (win._szWco) {
          const { screen } = require('electron');
          const zone = screen.getDisplayMatching(win.getBounds()).workArea;
          win._szPleineZone = { avant: win.getBounds(), zone: { ...zone } };
          win._szPoseT = Date.now();
          win.setBounds(zone);
        } else win.maximize();
      } catch {}
    }
    win.show();
  });
  win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  return win;
};

// ── Fenêtre « Imprimantes », entièrement native ──────────────────────────────
let imprimantesWin = null;
const ouvrirImprimantes = () => {
  if (imprimantesWin && !imprimantesWin.isDestroyed()) { imprimantesWin.focus(); return; }
  const b = (reglages.get('fenetres') || {})['imprimantes'] || {};
  imprimantesWin = new BrowserWindow({
    width: b.width || 720, height: b.height || 600,
    ...(Number.isFinite(b.x) && Number.isFinite(b.y) ? { x: b.x, y: b.y } : {}),
    minWidth: 520, minHeight: 420, show: false,
    title: 'Imprimantes', autoHideMenuBar: true, backgroundColor: _fondTheme(),
    webPreferences: {
      preload: path.join(__dirname, 'pont-preload.js'), minimumFontSize: 11,
      contextIsolation: true, nodeIntegration: false, sandbox: true,
    },
  });
  // La place est retenue par type de fenêtre, comme les fenêtres de travail :
  // un second écran reste un second écran d'une fois à l'autre.
  let minuterie = null;
  const retenir = () => {
    clearTimeout(minuterie);
    minuterie = setTimeout(() => {
      // Même garde que les fenêtres natives : les bornes du plein écran ne sont
      // pas la taille de la fenêtre (voir ouvrirNative).
      if (!imprimantesWin || imprimantesWin.isDestroyed() || imprimantesWin.isFullScreen()) return;
      const tout = reglages.get('fenetres') || {};
      tout['imprimantes'] = imprimantesWin.getBounds();
      reglages.set('fenetres', tout);
    }, 400);
  };
  imprimantesWin.on('moved', retenir);
  imprimantesWin.on('resized', retenir);
  imprimantesWin.on('closed', () => { imprimantesWin = null; });
  brancherOutils(imprimantesWin);
  imprimantesWin.once('ready-to-show', () => { if (imprimantesWin) imprimantesWin.show(); });
  imprimantesWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(pageImprimantes()));
};

/* ⚠ LA BANDE DES BOUTONS SUIT AUSSI LA PORTE (signalé le 2026-08-14, capture à
   l'appui). `appbar.js` pilote la couleur des boutons réduire/agrandir/fermer —
   mais il vit dans le SITE, et la porte de mise à jour n'est pas le site : c'est
   une page servie par la coquille. Elle gardait donc la couleur de création de
   la fenêtre (bleu nuit) au-dessus de son panneau crème, et les trois boutons
   flottaient sur une bande sombre au coin d'un écran clair.
   Les boutons sont posés sur le panneau de DROITE (#faf8f5) : c'est cette
   couleur-là qu'il faut, avec des symboles foncés pour rester lisibles. */
/* ⚠⚠ LA BANDE DU HAUT EST EN DEUX COULEURS, ET C EST ASSUME — SA DECISION DU
   2026-09-12. Il l a signalee (<< la couleur de la barre de menu est en 2
   couleur >>), on a regarde, et il a tranche : << on laisse ca comme ca >>.
   ⚠ NE PAS LA << CORRIGER >> EN LA VOYANT : ce qui ressemble a un oubli est un
   choix, et le refaire coute une version pour revenir au meme endroit.

   LE FAIT, pour ne pas avoir a le rechercher : la bande est peinte par DEUX
   choses qui ne se parlent pas.
     · a GAUCHE, la barre de menu NATIVE — Electron la dessine sur le fond de la
       fenetre, et n offre AUCUN moyen de la colorer ;
     · a DROITE, le `titleBarOverlay` des boutons Windows, que voici.
   Sur la porte, l overlay est CLAIR parce que les boutons se posent sur le
   panneau creme de droite — sans quoi ils flottaient sur une bande sombre au
   coin d un ecran clair, ce qui etait pire.
   ➡ Les deux ont raison separement. La seule bande UNIFORME possible serait
   SOMBRE, et il faudrait alors que l ecran de connexion reserve une bande
   pleine largeur en haut au lieu de faire monter son panneau creme jusqu a
   y = 0. C est ce qui a ete propose, et refuse. */
const PORTE_BANDE = { color: '#faf8f5', symbolColor: '#1d2433' };
/* ⚠ (2026-10-15, sa capture : « pendant l'update les boutons restent blancs et n'ont pas le thème »)
   La porte suit le JEU DE COULEURS depuis la 7.29.x (_portePalette : son panneau de droite prend `panel`),
   mais la bande des boutons restait figée — crème ici, ou la couleur NUIT de création de la fenêtre à la
   porte du démarrage, qui ne passait pas par _bandePorte. Elle prend désormais le panneau de la palette
   courante et la couleur de son titre ; Doré (palette null) garde la bande d'origine. */
const _bandePortePalette = () => {
  let p = null;
  try { p = _porteSansTheme ? null : _portePalette(); } catch (_) { p = null; }
  /* (2026-11-18, sa capture : « c'est pas les mêmes couleurs ») En Épuré, _ □ ✕ tombent sur le côté DROIT de la porte (la
     page, #11151d la nuit, #f4f5f9 le jour), pas sur le panneau de marque : la bande prend la couleur de la page. */
  let t = ''; try { t = _themeCouleur(); } catch (_) { t = ''; }
  if (p && t === 'epure') { let c = p.scheme === 'light' ? '#f4f5f9' : '#11151d'; try { c = require('./teintes').fondPage(reglages.get('teinte'), p.scheme !== 'light'); } catch (e) {} return { color: c, symbolColor: p.h1 }; }
  return p ? { color: p.panel, symbolColor: p.h1 } : PORTE_BANDE;
};
const _bandePorte = (dessus) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (typeof mainWindow.setTitleBarOverlay !== 'function') return;
  try {
    _overlay(mainWindow, dessus
      ? _bandePortePalette()
      // ⚠ On REMET le défaut sombre en quittant la porte : le site reprendra la
      // main dès son premier rendu (chrome:titlebar), mais entre les deux il ne
      // faut pas laisser une bande claire sur l'écran de connexion.
      : _bandeTheme());
  } catch (_) {}
};

/* Le texte de l'écran de téléchargement vit à part, sans Electron : c'est du
   calcul pur (pourcentage, Mo restants, vitesse, temps) avec de vrais cas
   limites qui se cassent EN SILENCE — une vitesse à zéro rendrait
   « environ Infinity s », et rien ne l'aurait signalé.
   `tools/banc-porte-progression.js` les éprouve. */
const { texteProgression } = require('./porte-progression');
const taches = require('./taches');

/* ══════════════════════════════════════════════════════════════════════════
   LA CONNEXION EST UNE VUE DANS LA FENÊTRE PRINCIPALE, PAS UNE FENÊTRE (#65)
   ═══════════════════════════════════════════════════════════════════════════
   Ses mots du 2026-09-10, capture à l'appui : « peux-tu mettre la fenêtre de
   connexion native avec la même taille que la fenêtre web actuelle… de plus je
   ne veux pas deux fenêtres mais une seule et intégrée dans l'application comme
   avant ».

   ⚠⚠ IL AVAIT RAISON, ET MON RAISONNEMENT DE 5.9.0 ÉTAIT À MOITIÉ JUSTE. J'avais
   ouvert une fenêtre PAR-DESSUS pour garder une porte de secours : « la seule
   surface où un portage raté enfermerait tout le monde dehors ». Le filet était
   bon ; sa forme était mauvaise. Deux fenêtres empilées montrent deux écrans de
   connexion, dont un faux — c'est confus, et ça ne rassure personne.

   ⚠ LE FILET SURVIT, SOUS UNE AUTRE FORME : la vue n'est ATTACHÉE qu'après
   `did-finish-load`. Si la page de connexion ne charge pas, rien ne se pose
   par-dessus et l'écran web reste visible dessous — la porte de secours est
   toujours là, simplement invisible tant qu'elle ne sert pas.

   ⚠ POURQUOI PAS LE MÉCANISME D'ANCRAGE EXISTANT (`ancrees`, `zoneAncrage`) :
   il pose la vue dans un RECTANGLE que le site déclare (`dock:zone`), c'est-à-dire
   la zone de contenu du panneau d'administration. Avant la connexion, ce panneau
   n'existe pas et ce rectangle n'a jamais été envoyé. Cette vue-ci couvre le
   cadre ENTIER — la même taille que l'écran web, exactement ce qu'il demande.

   ⚠ ET UNE SEULE VOIE : `actionApp('connexion')` et `fenetre:connexion` mènent
   tous deux ici. Deux chemins vers la même fenêtre finissent par diverger, c'est
   écrit noir sur blanc pour `montrerAdministration`. */
let vueConnexion = null;
let _cnxEchec = false;   // l'écran de connexion n'a pas pu se charger (voir cadreEtatInstantane)

/* ══ UN JOURNAL POUR CET ÉCRAN, ET SEULEMENT POUR LUI ══════════════════════
   ⚠⚠ TROIS VERSIONS ONT CHERCHÉ CE DÉFAUT SUR DES CAPTURES D ÉCRAN. Il a écrit
   « je ne vois pas vraiment de changement », puis « c est pourtant la dernière
   version », puis « et c est toujours la même chose » — et à chaque fois je ne
   pouvais que RAISONNER, parce que rien de ce que fait cette vue ne laissait de
   trace. Une ligne par étape aurait tranché au premier tour.
   ⚠ Dans le dossier de données du poste (`connexion.log`), pas dans la console :
   une application installée n a pas de console, et lui demander d en ouvrir une
   est déjà un aller-retour de trop.
   ⚠ IL NE GROSSIT PAS : réécrit à chaque tentative d ouverture. Ce qui intéresse
   c est la DERNIÈRE, pas l historique — et un journal qui gonfle finit par être
   la panne dont on parle. */
let _cnxJournal = [];
const cnxDire = (x) => {
  try {
    _cnxJournal.push(new Date().toISOString().slice(11, 23) + "  " + x);
    const p = path.join(app.getPath("userData"), "connexion.log");
    fs.writeFileSync(p, _cnxJournal.join("\n") + "\n", "utf8");
  } catch (e) {}
};

/* ══════════════════════════════════════════════════════════════════════════
   LA BARRE DE MENUS PENDANT LA CONNEXION : CELLE D ELECTRON, PAS CELLE DE LA PAGE
   ═══════════════════════════════════════════════════════════════════════════
   ⚠⚠ SES MOTS DU 2026-09-11 : « le menu ne fonctionne pas dans l écran de
   connexion, tu cliques, rien ne se passe ». La 5.20.0 avait rendu la barre
   VISIBLE en mesurant sa hauteur et en descendant la vue en dessous. Elle se
   voyait, elle réagissait au survol — et aucun menu ne s ouvrait.

   ⚠ LA CAUSE, ET ELLE EST STRUCTURELLE : les panneaux du menu sont des `div`
   que la PAGE ajoute dans son propre document (`.sz-panneau`). Une
   `WebContentsView` est une surface native posée PAR-DESSUS le contenu de la
   page — rien de ce que la page dessine ne peut passer devant. Le panneau
   s ouvrait bel et bien, à l endroit prévu, sous la vue.
   ⚠ MONTRER LA BARRE SANS SES PANNEAUX, C ÉTAIT UN DEMI-CORRECTIF — et un
   demi-correctif se remarque à l usage, pas à la relecture : la barre avait
   l air juste.

   ⚠ CE QUI EXISTAIT DÉJÀ ET QUE JE N AVAIS PAS VU : `buildMenu()` construit
   depuis toujours un menu NATIF complet à partir du même modèle
   (`versTemplateNatif`), et le garde MASQUÉ pour ses seuls raccourcis. Tout
   était là. Il suffit de le MONTRER le temps de la connexion : ses panneaux
   sont des fenêtres du système, elles flottent au-dessus de tout, vue
   comprise. Un seul modèle, deux rendus — pas une seconde implémentation.
   ⚠ ET LA VUE REDEVIENT PLEIN CADRE : la barre native vit HORS de la zone de
   contenu (`getContentSize` l exclut), donc plus rien à mesurer, plus de
   facteur de zoom à appliquer, plus de bande à laisser. La barre de la page,
   elle, reste dessinée dessous, invisible — et c est très bien : elle reprend
   la main intacte dès que la vue s en va.

   ⚠ POURQUOI PAS L INVERSE (rendre le menu dans la vue) : il faudrait
   réimplémenter la barre du site dans un second endroit, et
   `src/menubar.js` raconte déjà ce que ça coûte — la copie a dérivé, deux
   menus qui ne se ressemblaient plus. */
/* ⚠⚠ CE QUI NE MARCHE PAS, ET IL FAUT QUE ÇA RESTE ÉCRIT. `setMenuBarVisibility
   (true)` N A AUCUN EFFET SUR CETTE FENÊTRE : elle est créée avec
   `titleBarStyle: hidden` (barre de titre maison, boutons du système teintés),
   donc il n existe aucun cadre où peindre une barre de menus. Mesuré le
   2026-09-11, deux fenêtres côte à côte dans le même Electron :
     · fenêtre ordinaire            → contenu 565 → 539 px, la barre prend 26 px ;
     · fenêtre de l application     → contenu 600 → 600 px, `isMenuBarVisible()`
       rend FAUX, rien n est dessiné.
   ⚠ MON BANC DE LA VEILLE AVAIT OUVERT UNE FENÊTRE ORDINAIRE. Il a répondu
   vert, honnêtement, à une question posée sur une fenêtre qui n était pas la
   sienne. **Un banc qui n emploie pas les mêmes réglages que le produit mesure
   autre chose que le produit** — et il le fait sans jamais avoir l air de se
   tromper. C est le même travers que « tester une mise en page à une taille
   d écran qui n est pas celle de la personne qui la signale ».
   ⚠ D où le PANNEAU FLOTTANT : voir `menu:panneau` plus bas. Et pas le menu du
   système, essayé en 5.23.0 : il s ouvrait bien au-dessus de la vue, mais il
   PREND LA SOURIS — glisser sur l intitulé voisin ne faisait plus rien. */
const cnxBarreNative = () => {};

const poserVueConnexion = () => {
  if (!vueConnexion || !mainWindow || mainWindow.isDestroyed()) return;
  try {
    const [w, h] = mainWindow.getContentSize();
    /* ⚠ (2026-10-20, sa page BLANCHE après une mise à jour, sur son 2e poste) Une fenêtre RÉDUITE ou cachée rend
       une taille de contenu nulle : poser la vue à 0 × 0 la rendait invisible pour de bon, rien ne la reposant au
       retour. On garde donc la taille précédente ; le retour de la fenêtre (restore/show) reposera. */
    if (!(w > 0 && h > 0)) { cnxDire('pose ignoree : fenetre de taille nulle (reduite ou cachee)'); return; }
    vueConnexion.setBounds({ x: 0, y: 0, width: w, height: h });
  } catch (e) {}
};

/* (2026-11-19, sa capture : bande _ □ ✕ noire au-dessus de « Fichier Affichage Aide » de la connexion) La vue de connexion n'envoie
   pas sa couleur (elle n'est pas « la principale ») : la bande gardait la dernière reçue. On y pose celle de SA barre. */
/* ⚠ (2026-11-19, sa capture suivante) Pas une couleur DEVINÉE : avant que la barre « Fichier… » ne soit dessinée, le haut de
   l'écran est la PAGE (#11151d), pas la barre (#181e29). On lit ce qui est réellement peint en haut à droite de la vue
   (voile et barre compris), maintenant puis quand la barre arrive. */
const _JS_COIN = '(function(){try{var p=document.elementsFromPoint(Math.max(0,innerWidth-8),8)||[],c=[255,255,255];'
  + 'for(var i=p.length-1;i>=0;i--){var s=getComputedStyle(p[i]).backgroundColor||"",m=s.match(/[0-9.]+/g);if(!m||m.length<3)continue;'
  /* (2026-11-20) « color(srgb …) » (color-mix) est en 0-1 : remis à l'échelle, sinon c'est du NOIR. */
  + 'var e=s.indexOf("color(")===0?255:1;var a=m.length>3?parseFloat(m[3]):1;if(!(a>0))continue;c=c.map(function(v,k){return v*(1-a)+parseFloat(m[k])*e*a;});}'
  + 'return "#"+c.map(function(v){return Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,"0");}).join("");}catch(e){return "";}})()';
const _bandeConnexion = () => {
  const poser = (fond) => {
    try {
      const h = String(fond || '').replace('#', '');
      if (!/^[0-9a-f]{6}$/i.test(h)) return;
      const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
      const clair = (0.299 * r + 0.587 * g + 0.114 * b) > 140;
      _overlay(mainWindow, { color: '#' + h, symbolColor: clair ? '#1f2533' : '#e8ecf2' });
    } catch (e) {}
  };
  const lire = () => {
    try {
      if (!_vivant(vueConnexion)) return;
      vueConnexion.webContents.executeJavaScript(_JS_COIN, true).then(poser).catch(() => {});
    } catch (e) {}
  };
  lire(); setTimeout(lire, 800); setTimeout(lire, 2500);
};
const connexionMontrer = () => {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  /* Déjà là : on la repose et on la ramène devant plutôt que d'en créer une
     seconde. C'est le seul endroit qui pouvait produire la pile de fenêtres
     qu'il a photographiée. */
  if (vueConnexion) {
    poserVueConnexion();
    try { vueConnexion.setVisible(true); vueConnexion.webContents.focus(); } catch (e) {}
    _bandeConnexion();
    return true;
  }
  let view;
  try {
    if (natifAllume()) poserProtocoleConnexion();
    view = new WebContentsView({ webPreferences: Object.assign({
      preload: path.join(__dirname, 'pont-preload.js'), minimumFontSize: 11,
      contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: true,
    }, natifAllume() ? { partition: PARTITION_CNX } : {}) });
  } catch (e) { return false; }
  /* ⚠ SÉCURITÉ (revue du 2026-12-01) : servie en https, la vue de connexion n'a plus la garde globale des pages « data: ».
     En mode natif : aucune fenêtre ne s'ouvre depuis elle, et elle ne navigue nulle part. */
  if (natifAllume()) {
    try { view.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); } catch (e) {}
    try { view.webContents.on('will-navigate', (ev) => { try { ev.preventDefault(); } catch (er) {} }); } catch (e) {}
  }
  /* UN FOND DÈS LA CRÉATION : sans lui la vue est BLANCHE avant sa première
     peinture, et un rectangle blanc plein cadre se lit comme une panne. */
  try { view.setBackgroundColor('#191238'); } catch (e) {}
  vueConnexion = view; _cnxEchec = false;
  /* ══════════════════════════════════════════════════════════════════════════
     ⚠⚠ ON ATTACHE TOUT DE SUITE — LA DEUXIÈME CORRECTION, ET LA PLUS IMPORTANTE
     ═══════════════════════════════════════════════════════════════════════════
     Mon premier jet n attachait la vue qu APRÈS `did-finish-load`, pour garder
     l écran web visible tant que la nouvelle porte n était pas prête. L intention
     était juste ; la conséquence ne l était pas : LE SUCCÈS dépendait alors d un
     événement, et tout ce qui empêchait cet événement d arriver — ou le faisait
     précéder d un `did-fail-load` bénin — rendait l écran d AVANT, à l identique.
     Il a cherché un changement de dessin pendant que la vue mourait à
     l ouverture (« je ne vois pas vraiment de changement », puis « c est pourtant
     la dernière version » — il avait raison les deux fois).

     ⚠ LE RENVERSEMENT : on attache IMMÉDIATEMENT, et le délai ne sert plus qu au
     cas d ÉCHEC. Le chemin normal ne dépend donc plus d aucun événement — c est
     exactement ce que fait `ouvrirNative`, la voie qui n a jamais eu ce défaut.
     Le filet demeure : si le contenu n a pas fini de charger au bout de huit
     secondes, la vue est retirée et l écran web reparaît.

     ⚠ ET PAS DE PAGE BLANCHE PENDANT LE CHARGEMENT : la vue porte déjà sa
     couleur de fond (voir plus haut), donc on voit le décor, pas un rectangle
     blanc. Le contenu arrive en quelques dizaines de millisecondes — c est une
     URL `data:`, il n y a pas de réseau.

     ⚠ JE N AI PAS PU MESURER CECI : ce poste n a pas Electron installé (pas de
     `node_modules/electron`), donc aucun banc ne peut ouvrir une vraie fenêtre.
     Je n ai donc pas corrigé UNE cause identifiée — j ai retiré la FRAGILITÉ qui
     rendait plusieurs causes possibles. C est dit, et c est la raison pour
     laquelle les deux branches journalisent. */
  let charge = false;
  cnxDire("ouverture demandee — cadre " + JSON.stringify(mainWindow.getContentSize()));
  try { mainWindow.contentView.addChildView(view); cnxDire("addChildView OK"); }
  catch (e) { cnxDire("addChildView ECHEC : " + e.message); vueConnexion = null; return false; }
  poserVueConnexion();
  try { view.setVisible(true); } catch (e) {}
  _bandeConnexion();
  cnxDire("posee " + JSON.stringify(view.getBounds()));
  /* ⚠⚠ ON REPOSE DEUX FOIS, ET C EST LA CAUSE DE SA BANDE NOIRE. Au moment de
     l ouverture, la fenêtre principale n a pas toujours sa taille définitive :
     elle se restaure, l affichage s ajuste, une barre apparaît. Une vue posée
     une seule fois garde donc les dimensions d un instant qui n existe déjà
     plus — et le bas du cadre reste nu.
     ⚠ Deux instants plutôt qu un : tout de suite (le cas normal), puis à 250 ms
     et 1,2 s (le cas où la fenêtre bouge encore). C est trois lignes contre un
     défaut qui, lui, se voit à chaque lancement.
     ⚠ `poserVueConnexion` est idempotente : la rappeler ne coûte rien. */
  /* ⚠ LA MESURE D ABORD, PUIS DEUX REPRISES : la barre est dessinée par la page,
     donc elle peut arriver après nous — c est tout le sujet du défaut #38, « le
     menu apparaît trois secondes après le tableau de bord ». Trois instants
     couvrent le cas normal et le cas lent, et chacun journalise s il change
     quelque chose. */
  /* La barre de menus est dessinée PAR L ÉCRAN lui-même (voir `cnxmenu:labels`) :
     rien à montrer ici. */
  /* ⚠ ON REPOSE QUAND MÊME DEUX FOIS : la fenêtre n a pas toujours sa taille
     définitive à cet instant (elle se restaure, l affichage s ajuste), et
     MONTRER la barre native change elle-même la hauteur de la zone de
     contenu. Une vue posée une seule fois garderait les dimensions d avant. */
  setTimeout(poserVueConnexion, 250);
  setTimeout(poserVueConnexion, 1200);
  try {
    view.webContents.once('did-finish-load', () => {
      charge = true;
      cnxDire("did-finish-load — bornes " + JSON.stringify(view.getBounds()));
      /* ⚠ LE THÈME S APPLIQUE ICI, comme pour toute fenêtre native (voir
         `ouvrirNative`). Je l avais oublié : la vue ne suivait ni le mode jour,
         ni le thème du poste. */
      try { appliquerTheme(view.webContents); } catch (er) {}
      poserVueConnexion();
      try { view.webContents.focus(); } catch (er) {}
    });
    /* ⚠⚠ `did-fail-load` NE VEUT PAS DIRE « ÉCHEC ». Chromium l émet aussi pour
       un abandon bénin (ERR_ABORTED, code -3) et pour n importe quel SOUS-CADRE.
       Mon premier jet détruisait la vue au premier signal, quel qu il soit — un
       garde que la voie éprouvée (`ouvrirNative`) n a même pas. */
    view.webContents.on('did-fail-load', (ev, code, desc, url, principal) => {
      if (code === -3) return;                 // abandon bénin
      if (principal === false) return;         // un sous-cadre ne condamne rien
      cnxDire("did-fail-load " + code + " " + desc + " — on rend la place a l ecran web");
      connexionRetirer();
      _cnxEchec = true; cadreEtatPousser();
    });
  } catch (e) {}
  try {
    view.webContents.loadURL(natifAllume() ? urlConnexionNative() : ('data:text/html;charset=utf-8,'
      + encodeURIComponent(pageConnexion())));
  } catch (e) { connexionRetirer(); return false; }
  /* ⚠ HUIT SECONDES, ET SEULEMENT POUR L ÉCHEC : si le contenu n a jamais fini
     de charger, on rend la place à l écran web plutôt que de laisser un cadre
     figé par-dessus la seule porte d entrée. Et ON LE DIT — la prochaine fois, la
     cause se lira dans la console au lieu de se deviner sur une capture. */
  /* ══ ⚠⚠ LE DÉLAI NE RETIRE PLUS RIEN — MESURÉ LE 2026-09-11 ═══════════════
     Un banc a chronométré cette page : 252 ms toute seule, mais **29 418 ms**
     dès qu on y ajoute le préchargement du pont, parce qu un `sendSync` qui ne
     trouve pas son gestionnaire attend une demi-minute. En production le
     gestionnaire existe — mais le chiffre dit ce qu il faut retenir : UN ÉCRAN
     PEUT METTRE TRENTE SECONDES POUR UNE RAISON QUI N EST PAS UNE PANNE.
     ⚠ Retirer la vue sur un délai, c est donc transformer une lenteur en
     disparition — et la vue est DÉJÀ attachée, avec son fond : un chargement
     lent se voit, il ne casse rien. Le seul vrai échec reste `did-fail-load` sur
     le cadre principal, et lui rend bien la main.
     ⚠ On journalise quand même : une page qui met plus de dix secondes est un
     symptôme, même si ce n est pas une panne. */
  setTimeout(() => {
    if (charge) return;
    cnxDire("LENT : toujours pas chargee apres 10 s (la vue reste en place)");
  }, 10000);
  return true;
};

const connexionRetirer = () => {
  const v = vueConnexion;
  vueConnexion = null;
  if (!v) return false;
  /* La barre de la page reprend la main d elle-même : la vue qui la couvrait
     s en va avec ce retrait. */
  try { if (mainWindow && !mainWindow.isDestroyed()) mainWindow.contentView.removeChildView(v); }
  catch (e) {}
  /* ⚠ ON FERME LE CONTENU, on ne se contente pas de détacher la vue : une vue
     détachée garde son processus de rendu, ses minuteries (la veille de
     maintenance tourne toutes les 20 s) et son formulaire vivant. C'est
     exactement ce que la fenêtre détachée risquait de laisser derrière le
     tableau de bord. */
  try { v.webContents.close(); } catch (e) {}
  return true;
};
/* ══ LA FENÊTRE NE SE MONTRE QU UNE FOIS LA VÉRIFICATION TRANCHÉE (2026-10-17) ══
   Ses mots : « quand on démarre l application et qu il y a une mise à jour, il y a
   un moment où on voit encore le thème lin s appliquer, ensuite on le voit
   disparaître ». Deux de ses décisions se croisaient là :
     · le matin du 2026-10-15 : la page de chargement suit le jeu de couleurs ;
     · le soir : « retire le thème durant les update, c est trop sombre ».
   On ne SAIT qu il y a une mise à jour qu APRÈS la vérification ; l écran de
   démarrage et celui de la vérification, au thème, passaient donc à l écran
   d origine de la mise à jour — le flash.
   ➡ La fenêtre naît CACHÉE et se montre sur le premier écran DÉCISIF : l ouverture
   de l administration (au thème) s il n y a rien, l écran de la mise à jour (sans
   thème) s il y en a une. Rien de ce qui précède ne se voit.
   ⚠ LE FILET : au-delà de DEMARRAGE_ATTENTE_MS, elle se montre quand même — une
   application qui ne paraît pas pendant vingt secondes de réseau lent semble
   plantée, et c est pire qu un flash.
   ⚠ LE DÉMARRAGE CACHÉ (--veilleur, icône présente) RESTE CACHÉ : c est voulu. */
const DEMARRAGE_ATTENTE_MS = 4000;
let _demarrageMontre = false;
const _montrerDemarrage = () => {
  if (_demarrageMontre) return;
  _demarrageMontre = true;
  if (DEMARRER_CACHE && trayVeille) return;
  try { if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible()) mainWindow.show(); } catch (_) {}
};
/* `attente` : un écran qui n est PAS décisif (la vérification en cours) — il se
   peint sans montrer la fenêtre. Tout autre écran la montre, une fois PEINT. */
const montrerPorte = (titre, message, progression, sansTheme, attente) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  /* (2026-11-19, sa capture de « Nouvelle version disponible » : « ça doit être fidèle au thème, jour et nuit ») Le retour à
     l'écran d'origine pendant une vraie mise à jour (2026-10-15) ne vaut plus en Épuré : le look est le même partout. */
  let epureP = false; try { epureP = _themeCouleur() === 'epure'; } catch (e) {}
  _porteSansTheme = !!sansTheme && !epureP;
  /* (2026-11-28, sa capture du téléchargement : « à chaque fois que le pourcentage augmente l'animation repart ») Chaque
     événement de progression RECHARGEAIT la page entière : logo, reflet, orbes et barre repartaient de zéro. Même écran
     (même titre, barre déjà là) → on ne change que le texte et la largeur de la barre, sur place. */
  const _cle = titre + '|' + _porteSansTheme;
  // La porte est dessinée dans la fenêtre VISIBLE : c'est le rôle du cadre (banc-couture-cadre), pas celui du site.
  const _wcP = cadreWC();
  let _urlIci = ''; try { _urlIci = (_wcP && _wcP.getURL()) || ''; } catch (e) {}
  if (_wcP && progression !== undefined && _porteCleAffichee === _cle && _urlIci.startsWith('data:text/html')) {
    const w = Math.max(0, Math.min(100, Number(progression) || 0));
    _wcP.executeJavaScript(
      '(function(){var s=document.querySelector(".sub"),g=document.querySelector(".pg-in");if(!s||!g)return false;'
      + 's.innerHTML=' + JSON.stringify(String(message)) + ';g.style.width="' + w + '%";return true;})()', true)
      .then((ok) => { if (!ok) { _porteCleAffichee = null; montrerPorte(titre, message, progression, sansTheme, attente); } })
      .catch(() => {});
    return;
  }
  _porteCleAffichee = (progression !== undefined) ? _cle : null;
  _bandePorte(true);
  mainWindow.loadURL(portePage(titre, message, progression))
    // La navigation remet la bande au fond de la fenêtre (did-start-navigation) : on repose celle de la porte une fois chargée.
    .then(() => { _bandePorte(true); if (!attente) _montrerDemarrage(); })
    .catch(() => { if (!attente) _montrerDemarrage(); });
};

/* Les gardes qui appartiennent a la PAGE DU SITE, ou qu elle vive. */
const _poserGardesDeSite = (wc) => {
  if (!wc) return;
  /* (2026-11-18, sa remarque : « au chargement, à l'endroit des boutons _ □ ✕, ça fait une zone blanche sur
     noir ») La bande des boutons gardait la couleur envoyée par la page PRÉCÉDENTE (la barre de titre
     blanche d'Épuré) pendant que la nouvelle se chargeait sur le fond sombre de la fenêtre. Au départ d'un
     chargement, elle prend la couleur de ce fond ; la page renvoie la sienne dès que sa barre est dessinée. */
  /* ⚠ (2026-11-18, sa seconde capture) PAS « did-start-loading » : il part aussi pour un CADRE intérieur qui se charge
     après le premier rendu — la bande retombait au fond de la fenêtre (#11151d) sous la barre de titre (#181e29), et le
     site, déjà dessiné, ne la renvoyait pas. Seule une navigation de la PAGE ENTIÈRE remet la bande au fond. */
  wc.on('did-start-navigation', (_e, _url, dansPage, cadrePrincipal) => {
    // Electron récent porte ces deux faits sur l'événement ; les arguments positionnels restent le repli.
    const principal = (_e && typeof _e.isMainFrame === 'boolean') ? _e.isMainFrame : cadrePrincipal;
    const memePage = (_e && typeof _e.isSameDocument === 'boolean') ? _e.isSameDocument : dansPage;
    if (memePage || !principal) return;
    try {
      if (!mainWindow || mainWindow.isDestroyed() || typeof mainWindow.setTitleBarOverlay !== 'function') return;
      if (wc !== mainWindow.webContents) return;
      if (vueConnexion) { _bandeConnexion(); return; }
      // getBackgroundColor rend #RRGGBB, ou #AARRGGBB quand une transparence est posée : on garde la couleur.
      const bg = String(mainWindow.getBackgroundColor() || '');
      const fond = _hexOuRien(bg.length === 9 ? '#' + bg.slice(3) : bg) || _fondTheme();
      const h = fond.replace('#', ''), r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
      const clair = (0.299 * r + 0.587 * g + 0.114 * b) > 140;
      _overlay(mainWindow, { color: fond, symbolColor: clair ? '#2e2b27' : '#e8edf5' });
    } catch (_) {}
  });
  wc.on('did-finish-load', () => {
    applySidebarPref(wc);
    // Un rechargement de la page perd la classe : on la repose si l'on est
    // toujours en plein écran.
    _zoomRattraper(wc);
    capturerMarque();
    // La barre elle-même est dessinée par le SITE (appbar.js). Ici on remet
    // seulement le menu natif — qui porte les raccourcis — et la palette.
    dessinerMenus();
  });
  // Liens externes → navigateur par défaut ; jamais dans l'application.
  wc.setWindowOpenHandler(({ url }) => {
    // La page vierge sert aux documents a imprimer : on la laisse s ouvrir.
    if (estPageVierge(url)) return { action: 'allow' };
    if (!isAllowed(url)) { versLExterieur(url); return { action: 'deny' }; }
    return { action: 'allow' };
  });
  // Navigation hors des hôtes autorisés bloquée (défense en profondeur).
  wc.on('will-navigate', (e, url) => {
    if (estPageVierge(url)) return;
    if (!isAllowed(url)) { e.preventDefault(); versLExterieur(url); }
  });
};

/* ══ LA BASCULE — le site derriere, le cadre devant ═════════════════════════
   ⚠ L ORDRE D ATTACHEMENT EST LE Z : `addChildView` empile, le dernier est
   DEVANT. Le SITE entre en premier, le CADRE par-dessus. C est aussi pourquoi le
   site garde sa TAILLE PLEINE au lieu d etre reduit a un pixel : une page rendue
   dans 1 x 1 px calcule une mise en page qui n a rien a voir avec la vraie, et
   ce qui casse alors ne casse QUE sous l interrupteur — le pire des defauts a
   diagnostiquer. Il est cache parce qu il est DESSOUS, pas parce qu il est petit.
   ⚠ LES VUES ANCREES S ATTACHENT APRES, donc au-dessus du cadre : c est
   exactement ce qu on veut, un ecran ancre se pose SUR la zone. */
const _ajusterVuesCadre = () => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  let l = 0, h = 0;
  try { const t = mainWindow.getContentSize(); l = t[0]; h = t[1]; } catch (e) { return; }
  // ⚠ Même règle que poserVueConnexion : une fenêtre réduite rend 0 × 0 — on ne rétrécit pas les vues à rien.
  if (!(l > 0 && h > 0)) return;
  const b = { x: 0, y: 0, width: l, height: h };
  try { if (vueSite) vueSite.setBounds(b); } catch (e) {}
  try { if (vueCadre) vueCadre.setBounds(b); } catch (e) {}
};
const poserCadreNatif = () => {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  // le mode natif : le cadre SEUL — aucune page du site n'est créée ni chargée
  if (natifAllume()) return poserCadreSeul();
  try {
    /* Le SITE : MEME prechargement et MEMES options que la fenetre principale
       d hier. Il doit rester exactement la page qu il etait — c est lui qui
       porte les 429 coeurs. */
    vueSite = new WebContentsView({ webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: true,
      /* ⚠ MÊME RAISON QUE LA FENÊTRE PRINCIPALE : cette vue EST le site quand le
         cadre est allumé, donc c'est elle qui tient l'horloge de session. Et
         elle est DERRIÈRE le cadre par construction — l'étranglement y serait
         donc permanent, pas seulement pendant le décompte. */
      backgroundThrottling: false,
      /* ⚠ LES MEMES ARGUMENTS QUE LA FENETRE PRINCIPALE, ET C EST OBLIGATOIRE :
         `printagent.js` lit la version et le NOM DU POSTE dans `process.argv`
         pour remplir la colonne << poste >> du journal des impressions. Les
         oublier ici viderait cette colonne des que l interrupteur est allume —
         et personne ne ferait le lien entre un cadre et un journal. */
      additionalArguments: ['--sz-version=' + versionVue(),
                            '--sz-poste=' + String(os.hostname() || '').slice(0, 40)],
    } });
    try { vueSite.setBackgroundColor('#111827'); } catch (e) {}
    mainWindow.contentView.addChildView(vueSite);
    _poserGardesDeSite(vueSite.webContents);
    vueSite.webContents.on('did-finish-load', () => { moteurApresChargementSite(); });

    /* Le CADRE : c est une fenetre NATIVE, donc `pont-preload.js` — celui des
       fenetres, pas celui de la fenetre principale. S y tromper donnerait une
       page sans `szPont`, donc un cadre muet. */
    vueCadre = new WebContentsView({ webPreferences: {
      preload: path.join(__dirname, 'pont-preload.js'), minimumFontSize: 11,
      contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: true,
    } });
    try { vueCadre.setBackgroundColor(_fondTheme()); } catch (e) {}
    mainWindow.contentView.addChildView(vueCadre);

    _ajusterVuesCadre();
    mainWindow.on('resize', _ajusterVuesCadre);

    vueCadre.webContents.loadURL('data:text/html;charset=utf-8,'
      + encodeURIComponent(pageCadre())).catch(() => {});
    vueSite.webContents.loadURL(appUrl()).catch(() => {});
    return true;
  } catch (e) {
    /* ⚠ ON REVIENT AU CHEMIN D HIER PLUTOT QUE DE LAISSER UNE FENETRE VIDE. Un
       interrupteur qui echoue doit rendre l application telle qu elle etait,
       pas un rectangle noir dans lequel on ne peut rien faire — sinon on ne peut
       meme plus l eteindre. */
    vueSite = null; vueCadre = null;
    try { mainWindow.loadURL(appUrl()).catch(() => {}); } catch (er) {}
    return false;
  }
};

/* Le mode natif (étape 8.3) : le cadre seul, puis la connexion native s'il n'y a pas de session dans la mémoire. */
const poserCadreSeul = () => {
  try {
    vueCadre = new WebContentsView({ webPreferences: {
      preload: path.join(__dirname, 'pont-preload.js'), minimumFontSize: 11,
      contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: true,
      // (2026-12-02) --sz-cadre : pont-preload.js expose alors sandrizaDesktop — la barre du site (appbar.js) y tourne
      additionalArguments: ['--sz-cadre', '--sz-version=' + versionVue()],
    } });
    /* LA BARRE DU SITE DANS LE CADRE (src/cadre-barre.js) : injectée à chaque chargement de la page du cadre.
       Une panne laisse la barre de fortune du cadre — elle se dit dans connexion.log. */
    vueCadre.webContents.on('did-finish-load', () => {
      try {
        vueCadre.webContents.executeJavaScript(require('./cadre-barre').script(), true)
          .then(() => cnxDire('cadre natif : barre du site injectée'))
          .catch((er) => cnxDire('cadre natif : barre du site — ' + ((er && er.message) || er)));
      } catch (er) { cnxDire('cadre natif : barre du site — ' + ((er && er.message) || er)); }
    });
    vueCadre.webContents.on('console-message', (ev, niveau, message) => {
      try { if (/^\[barre/.test(String(message || '')) || niveau >= 3) cnxDire('cadre (console) : ' + String(message || '').slice(0, 300)); } catch (er) {}
    });
    try { vueCadre.setBackgroundColor(_fondTheme()); } catch (e) {}
    mainWindow.contentView.addChildView(vueCadre);
    _ajusterVuesCadre();
    mainWindow.on('resize', _ajusterVuesCadre);
    vueCadre.webContents.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(pageCadre())).catch(() => {});
    (async () => {
      if (natifAllume()) { try { await reprendreMemoireClassique(); } catch (e) {} }
      let s = null; try { s = await ctxMoteur().session(); } catch (e) {} menuNatifEnvoyer(); if (!s) { try { connexionMontrer(); } catch (e) {} }
    })();
    return true;
  } catch (e) { vueCadre = null; return false; }
};

/* ══ LE SITE A CHANGÉ : RECHARGER, SANS RIEN CASSER (2026-11-29, sa demande : « fais que l'application se recharge quand
   le site change ») ══════════════════════════════════════════════════════════════════════════════════════════════
   Le CONSTAT : l'application charge le site UNE fois, à l'ouverture, et le garde. Un correctif poussé dans la journée
   restait donc INACTIF jusqu'au prochain redémarrage — il a relancé trois fois une génération payante (le pantalon
   caramel) sur l'ancien code, en croyant essayer le nouveau.
   CE QUI EST FAIT :
     · la SIGNATURE du site = la liste triée des `assets/(js|css)/…?v=…` de sa page d'accueil (chaque fichier modifié
       change son ?v= : verifier.ps1 l'exige). Lue une fois le site chargé, puis toutes les 3 minutes ;
     · elle a changé → un rechargement est EN ATTENTE, et n'a lieu que quand TOUT est calme : aucune opération en vol
       (génération, enregistrement, paiement), aucune fenêtre avec une saisie non enregistrée (fenSale), le site bien
       ouvert sur l'administration, et personne au clavier depuis 90 s (ou 20 minutes d'attente, la fenêtre principale
       n'ayant pas le focus). Sinon on réessaie toutes les 30 s ;
     · le rechargement ignore le cache ; la nouvelle signature est relue après.
   ⚠ La signature vient TOUJOURS du serveur (jamais du DOM, où un script ajouté en cours de route la rendrait différente
     pour toujours, et l'on rechargerait en boucle). */
let _sigSite = null, _sigSiteAttente = 0, _sigSiteMinuteur = null;
const _signatureSite = (html) => (String(html || '').match(/assets\/(?:js|css)\/[\w.\-\/]+\?v=[\w.\-]+/g) || []).sort().join('|');
const _surAdmin = (wc) => { try { const h = new URL(wc.getURL()).hostname; return h === new URL(appUrl()).hostname; } catch (e) { return false; } };
const _lireSignatureSite = async () => {
  try {
    const wc = siteWC(); if (!wc) return null;
    const r = await wc.session.fetch(appUrl(), { cache: 'no-store' });
    if (!r.ok) return null;
    const sig = _signatureSite(await r.text());
    return sig || null;
  } catch (e) { return null; }
};
const _siteCalme = () => {
  const wc = siteWC();
  if (!wc || wc.isLoading() || !_surAdmin(wc)) return false;
  if (_opsSiteEnVol > 0 || fenSale.size > 0) return false;
  /* (2026-11-29, sa capture : « Brouillon non conservé — la fenêtre principale n'a pas répondu à temps ») Une fenêtre de
     travail OUVERTE (une fiche, une caisse…) parle au site même sans saisie « sale » : brouillon, verrou, lectures. Tant
     qu'il y en a une, on ne recharge pas — le rechargement attend qu'elles soient toutes fermées. */
  let ouvertes = 0;
  try { fenetresNatives.forEach((w, k) => { if (!MAJ_FEN_IGNOREES.has(k) && w && !w.isDestroyed() && w.isVisible()) ouvertes++; }); } catch (e) {}
  try { _boites.forEach((b) => { const w = b && b.win; if (w && !w.isDestroyed()) ouvertes++; }); } catch (e) {}
  // les fenêtres ANCRÉES dans la principale aussi (une fiche s'y ouvre) — sauf le tableau de bord, toujours là
  try { ancrees.forEach((x, k) => { if (String(k) === 'tableau') return; const v = x && (x.fenetre || x.view); if (v && !(v.webContents && v.webContents.isDestroyed())) ouvertes++; }); } catch (e) {}
  if (ouvertes > 0) return false;
  let repos = 0; try { repos = require('electron').powerMonitor.getSystemIdleTime(); } catch (e) {}
  if (repos >= 90) return true;
  const focus = mainWindow && !mainWindow.isDestroyed() && mainWindow.isFocused();
  return _sigSiteAttente && Date.now() - _sigSiteAttente > 20 * 60000 && !focus;
};
const _surveillerSite = () => {
  if (_sigSiteMinuteur) return;
  const tour = async () => {
    try {
      const wc = siteWC();
      if (wc && _surAdmin(wc) && !wc.isLoading()) {
        if (!_sigSite) _sigSite = await _lireSignatureSite();
        else if (!_sigSiteAttente) {
          const sig = await _lireSignatureSite();
          if (sig && sig !== _sigSite) { _sigSiteAttente = Date.now(); console.log('[site] nouvelle version publiée — rechargement dès que tout est calme'); }
        }
        if (_sigSiteAttente && _siteCalme()) {
          console.log('[site] rechargement (nouvelle version du site)');
          _sigSite = null; _sigSiteAttente = 0;
          wc.reloadIgnoringCache();
        }
      }
    } catch (e) {}
    _sigSiteMinuteur = setTimeout(tour, _sigSiteAttente ? 30000 : 180000);
  };
  _sigSiteMinuteur = setTimeout(tour, 30000);
};

// Ouvre (enfin) l'administration. Seul endroit qui charge APP_URL après le
// lancement : si la porte ne l'appelle pas, l'admin ne s'ouvre pas.
const _sondeFetch = (u, o) => require('electron').net.fetch(u, o);
const ouvrirAdmin = () => {
  if (!secoursUrl()) { _ouvrirAdminSuite(); return; }
  montrerPorte(TP('Ouverture de l’administration'), TP('Vérification du serveur…'), 90);
  SECOURS.choisir({ principal: APP_URL, secours: secoursUrl(), chercher: _sondeFetch, delaiMs: 6000 })
    .then((c) => {
      _modeServeur = c.mode;
      console.log('[secours] au lancement : ' + c.mode + ' (' + c.raison + ')');
      if (c.mode === 'secours') _avisSecours('partir');
    })
    .catch(() => {})
    .finally(() => { _ouvrirAdminSuite(); _surveillerServeur(); });
};
/* PENDANT LA SÉANCE : une sonde du principal par minute (une opération inexistante : rien n'est lu ni écrit). Deux
   échecs d'affilée avec un secours vivant → on passe au secours ; deux réponses d'affilée du principal → on y revient.
   Le changement recharge l'administration : il attend donc que tout soit calme (_siteCalme : rien en vol, aucune fenêtre
   de travail ouverte). En secours, il faut se reconnecter (autre adresse, autre mémoire du navigateur). */
let _serveurMinuteur = null, _serveurSuiveur = null, _serveurAction = null;
const _avisSecours = (sens) => {
  try {
    avisEtat(sens === 'partir' ? TP('Bascule vers le serveur de secours. Une reconnexion peut être requise.')
      : TP('Retour au serveur principal. Une reconnexion peut être requise.'), 'warning').catch(() => {});
  } catch {}
};
const _surveillerServeur = () => {
  if (_serveurMinuteur || !secoursUrl()) return;
  _serveurSuiveur = SECOURS.suiveur();
  const tour = async () => {
    try {
      if (secoursUrl()) {
        if (!_serveurAction) {
          const p = await SECOURS.sonder(APP_URL, _sondeFetch, 8000);
          const sv = p.etat === 'vivant' && _modeServeur === 'principal' ? true : (await SECOURS.sonder(secoursUrl(), _sondeFetch, 8000)).etat === 'vivant';
          _serveurAction = _serveurSuiveur.noter(_modeServeur, p.etat, sv);
          if (_serveurAction) console.log('[secours] ' + _serveurAction + ' (principal : ' + p.raison + ')');
        }
        // PARTIR : le principal est tombé, l'administration ne marche déjà plus — on n'attend que les saisies non
        // enregistrées (ou une page qui n'est déjà plus sur l'administration). REVENIR : on attend le calme complet.
        const wcs = siteWC();
        const peut = _serveurAction === 'partir' ? (fenSale.size === 0 || !wcs || !_surAdmin(wcs)) : _siteCalme();
        if (_serveurAction && peut) {
          _modeServeur = _serveurAction === 'partir' ? 'secours' : 'principal';
          _avisSecours(_serveurAction);
          _serveurAction = null;
          _sigSite = null; _sigSiteAttente = 0;
          const wc = siteWC(); if (wc) wc.loadURL(appUrl()).catch(() => {});
        }
      }
    } catch (e) {}
    _serveurMinuteur = setTimeout(tour, _serveurAction ? 15000 : 60000);
  };
  _serveurMinuteur = setTimeout(tour, 60000);
};
const _ouvrirAdminSuite = () => {
  _surveillerSite();
  if (!mainWindow || mainWindow.isDestroyed()) return;
  /* UN DERNIER MOT AVANT DE CEDER LA PLACE, ET IL DIT LA VERITE (A5, 2026-09-04).
     Le constat de la charte : << l application recharge tout le site a chaque
     lancement ; l ecran d attente pourrait montrer la progression reelle plutot
     qu un << un instant >> fixe >>.

     ⚠⚠ ET LA PROGRESSION REELLE DU SITE EST HORS DE PORTEE, il faut le savoir
     avant d essayer : la porte et le site partagent le MEME webContents. Charger
     APP_URL remplace la porte - il n y a plus de page a mettre a jour. Ce qu on
     voit pendant ces secondes-la, c est la DERNIERE IMAGE de la porte, que
     Chromium retient jusqu a la premiere peinture du site.
     Donc le seul progres possible, mais il est reel : que cette derniere image
     dise ce qui se passe. Avant, elle restait sur << Verification des mises a
     jour - quelques secondes, le temps d interroger le serveur >>, ce qui etait
     FAUX a ce moment-la : la verification etait finie, c est le site qui charge.

     ⚠ ON ATTEND QUE LA PORTE SOIT PEINTE avant de partir. Enchainer les deux
     loadURL annulerait le premier, et l on n aurait rien change du tout.
     ⚠ FILET DE 900 ms : si la porte ne rend jamais, on part quand meme. Sans lui,
     l administration ne s ouvrirait PLUS - et ce fichier dit lui-meme que si la
     porte n appelle pas ceci, l admin ne s ouvre pas. */
  montrerPorte(TP('Ouverture de l’administration'), TP('Chargement des écrans…'), 92);
  let parti = false;
  const partir = () => {
    if (parti) return;
    parti = true;
    _porteActive = false;
    if (!mainWindow || mainWindow.isDestroyed()) return;
    /* ⚠ LE SEUL ENDROIT OU LE CHEMIN SE SEPARE. Eteint, on charge APP_URL dans
       la fenetre principale comme depuis toujours. Allume, on pose les deux
       vues et la fenetre principale ne charge plus rien elle-meme. */
    if (cadreNatifAllume() && poserCadreNatif()) return;
    mainWindow.loadURL(appUrl()).catch(() => {});
  };
  try {
    // Un souffle apres la peinture : sans lui, l image n a pas le temps d etre
    // vue et l on remplace un message faux par un message invisible.
    mainWindow.webContents.once('did-finish-load', () => setTimeout(partir, 120));
  } catch { partir(); return; }
  setTimeout(partir, 900);
};

// ⚠ LES DEUX ARGUMENTS SONT LE SUJET, PAS UN DÉTAIL.
// `quitAndInstall()` nu, avec un installateur NSIS « assisté » (oneClick:false),
// REJOUE TOUT L'ASSISTANT D'INSTALLATION à chaque mise à jour : bandeau bleu,
// pages Suivant/Fermer, case « Lancer l'application ». Personne ne veut voir ça
// pour une mise à jour qu'il n'a pas demandée, et une fenêtre laissée ouverte à
// la page « Fermer » laisse le poste SANS application ouverte.
//   quitAndInstall(isSilent = true, isForceRunAfter = true)
//     → installation silencieuse, puis RELANCE automatique de l'application.
// ⚠ L'installateur est `perMachine` (C:\Program Files) : Windows demandera quand
// même l'élévation (UAC). Silencieux ne veut pas dire sans autorisation.
/* ══════════════════════════════════════════════════════════════════════════
   LE TOAST DE MISE À JOUR, LE REPORT, ET LE REDÉMARRAGE FORCÉ
   ══════════════════════════════════════════════════════════════════════════
   Sa demande du 2026-09-09, mot pour mot : « ajoute une notification sous
   forme de toast dès qu'une nouvelle version est publiée, aussi en donner le
   choix de l'installer maintenant ou plus tard ; si cette option est choisie
   alors on doit proposer des heures pour le faire, soit 2 heures plus tard, 4
   ou 8 ; si une planification est activée alors à l'heure planifiée on donne un
   message pour le redémarrage de l'application dans 30 sec pour donner le temps
   à la personne de finaliser ses documents, et on relance l'application par la
   force ».

   ⚠⚠ CE QUI ÉTAIT LÀ AVANT, ET POURQUOI ÇA NE SUFFISAIT PAS. Une boîte NATIVE
   d'Electron avec « Redémarrer maintenant » / « Plus tard ». Deux défauts :
   elle est MODALE (elle interrompt un travail pour une mise à jour qui peut
   attendre), et « Plus tard » ne signifiait RIEN — aucune suite, aucune
   échéance. On pouvait donc travailler des semaines sur une version périmée en
   cliquant « Plus tard » chaque fois.

   ⚠⚠ LE REPORT EST ÉCRIT SUR LE DISQUE (`reglages.majPlanifiee`), PAS EN
   MÉMOIRE. Huit heures couvrent forcément un redémarrage de l'application : une
   minuterie en mémoire aurait oublié le report en silence, et la mise à jour ne
   se serait jamais installée — le défaut d'avant, déguisé en fonctionnalité.

   ⚠⚠ ET macOS N'EST PAS SERVI, à dessein. L'application n'y est pas signée
   (`identity: null`), donc `electron-updater` n'installe rien et
   `update-downloaded` ne se déclenche jamais. Planifier un redémarrage qui
   n'installerait rien serait promettre une mise à jour qui n'arrive pas.

   ⚠ CE QUE JE N'AI PAS PU ÉPROUVER : aucun banc ne fabrique une mise à jour
   réelle. Le chemin complet — publication, téléchargement, toast, report,
   compte à rebours, redémarrage — ne se vérifie qu'en publiant une version de
   plus. C'est son essai, et c'est écrit dans la liste.
   ══════════════════════════════════════════════════════════════════════════ */
const MAJ_HEURES = [2, 4, 8];
/* 30 secondes, comme il l'a demandé — « pour donner le temps de finaliser ses
   documents ». C'est court, et c'est voulu : un avertissement long finit ignoré,
   et le redémarrage est de toute façon FORCÉ. */
const MAJ_GRACE_S = 30;
let _majMinuterie = null;
let _majVersionPrete = '';
// (2026-11-29) la version en cours de prétéléchargement, et le choix « au redémarrage » (la question ne revient plus)
let _majFondEnCours = '';
let _majAuRedemarrage = '';
// La version annoncee par update-available, pour la barre d etat (majEtat).
let _majVersionVue = '';
let _majDetecteeA = 0;

/* ⚠⚠ `_majPage` EST PARTI LE 2026-09-10, AVEC LE TOAST QU IL SERVAIT. Il
   injectait `Admin._majPrete(...)` dans la fenêtre principale et attendait sa
   réponse — un mécanisme soigné, avec un long commentaire sur pourquoi il fallait
   ATTENDRE le booléen plutôt que se contenter de « l appel n a pas levé ».
   ⚠ Ce raisonnement était juste ET il est devenu inutile : la mise à jour ne
   passe plus par la page du tout (sa demande — « installation des mises à jour
   aussi doit être en natif »). Une fenêtre native n a besoin que de la coquille.
   ⚠ LE GARDER « AU CAS OÙ » AURAIT LAISSÉ UNE FONCTION QUE PLUS RIEN N APPELLE,
   et qu on croirait éprouvée. C est la leçon de la branche « période dépassée »
   retirée le même jour : du code mort en un jour se retire le jour même.
   ⚠ CE QUI RESTE DU CÔTÉ SITE, et pourquoi ce n est PAS mort : `Admin._majPrete`
   et `Admin._majCompteARebours` servent encore aux coquilles PLUS ANCIENNES que
   ce site. Le site se déploie en une poussée ; une coquille demande un build, une
   publication et un téléchargement. Retirer le toast maintenant ferait installer
   SANS RIEN DEMANDER sur tout poste encore en 5.10.0 ou avant — le repli est sûr,
   mais la surprise ne l est pas. Ils partiront quand plus aucun poste ne portera
   une version antérieure à 5.11.0. */
/* ⚠ LE COMPTE À REBOURS SE VOIT, MÊME RÉDUIT DANS LA ZONE DE NOTIFICATION.
   Sa demande dit « on donne un message […] pour donner le temps de finaliser
   ses documents » : un message que personne ne voit ne donne aucun temps. On
   ramène donc la fenêtre devant, et on double d'une notification du système —
   la fenêtre peut être sur un autre bureau virtuel. */
const _majCompteARebours = async (version) => {
  try { montrerAdministration(); } catch {}
  try {
    if (Notification.isSupported()) {
      new Notification({
        title: 'Redémarrage dans ' + MAJ_GRACE_S + ' secondes',
        body: 'La version ' + version + ' s’installe. Enregistrez ce qui est ouvert.',
      }).show();
    }
  } catch {}
  /* ⚠⚠ LA MÊME FENÊTRE, SUR SON SECOND ÉCRAN. Elle est clouée au-dessus ici et
     seulement ici — voir le cas 'maj' de `actionApp`. La page n est plus
     sollicitée du tout : c était la dernière chose que le décompte lui
     demandait, et c était la plus fragile (trente secondes derrière un site qui
     ne répond pas, ce sont trente secondes que personne ne voit).
     ⚠ ON N ATTEND PAS SON SUCCÈS : la minuterie ci-dessous part de toute façon.
     Une fenêtre qui ne s ouvre pas ne doit pas empêcher l installation. */
  try { actionApp('maj', 'compte|' + String(version) + '|' + MAJ_GRACE_S); } catch (e) {}
  /* ⚠⚠ LA COQUILLE COMPTE ELLE-MÊME, ET NE FAIT PAS CONFIANCE À LA PAGE. Si la
     page ne répond pas (pas chargée, plus ancienne, plantée), le redémarrage
     doit partir quand même — sinon un report se transformerait en mise à jour
     jamais installée. La page AFFICHE le compte à rebours ; elle ne le décide
     pas. */
  setTimeout(async () => {
    /* (2026-11-28) À l'échéance aussi, le contrôle : si quelque chose est ouvert ou non enregistré, on NE FORCE PAS ;
       la fenêtre le dit, et la mise à jour s'installera à la fermeture de l'application. */
    let bl = [];
    try { bl = await _majControler(); } catch (e) { bl = []; }
    if (bl.length) { try { actionApp('maj', 'bloque|' + String(version) + '|' + encodeURIComponent(JSON.stringify(bl))); } catch (e) {} return; }
    try { installerEtRelancer(autoUpdaterCourant || getUpdater()); } catch {}
  }, MAJ_GRACE_S * 1000);
};

/* Armer (ou réarmer au démarrage) la minuterie du report. */
const _majArmer = () => {
  clearTimeout(_majMinuterie); _majMinuterie = null;
  if (process.platform === 'darwin') return;            // voir l'en-tête
  let p = null;
  try { p = reglages.get('majPlanifiee') || null; } catch { p = null; }
  if (!p || !p.quand) return;
  const t = Date.parse(p.quand);
  if (!t) { try { reglages.set('majPlanifiee', null); } catch {} return; }
  const reste = t - Date.now();
  /* ⚠ UNE ÉCHÉANCE DÉPASSÉE PART TOUT DE SUITE, MAIS PAS DANS LA SECONDE : au
     démarrage, l'application ouvre sa fenêtre et charge le panneau. Redémarrer
     pendant ce temps donnerait une suite d'ouvertures dont on ne verrait jamais
     le message. Dix secondes suffisent à ce que l'écran existe. */
  if (reste < -21600000) { try { reglages.set('majPlanifiee', null); } catch {} return; }
  const delai = reste > 0 ? reste : 10000;
  _majMinuterie = setTimeout(() => {
    _majMinuterie = null;
    /* ⚠ ON EFFACE LA PLANIFICATION AVANT D'AGIR. Si le redémarrage échoue ou
       si l'application est tuée pendant le compte à rebours, une planification
       restée en place relancerait un compte à rebours à chaque démarrage — une
       application qui se redémarre en boucle est pire que non mise à jour. */
    try { reglages.set('majPlanifiee', null); } catch {}
    _majCompteARebours(String((p && p.version) || ''));
  }, delai);
};

/* ══ LA PROPOSITION — DANS UNE FENÊTRE NATIVE (sa demande du 2026-09-10) ════
   « Installation des mises à jour aussi doit être en natif. »

   ⚠⚠ CE N EST PAS QU UN CHANGEMENT DE DÉCOR — ÇA RETIRE TROIS FAÇONS DE NE
   RIEN MONTRER. Le toast passait par `_majPage`, qui injecte
   `Admin._majPrete(...)` dans la fenêtre principale : il rendait faux si la
   page n était pas chargée, si le site était plus ancien que la coquille
   (`_majPrete` inexistant), ou s il avait planté. Et le repli, écrit plus bas,
   est « on installe sans rien demander ». Une fenêtre native n a besoin de
   rien d autre que la coquille.

   ⚠ ON RETOURNE QUAND MÊME UN BOOLÉEN, et l appelant garde son repli : si
   `ouvrirNative` échoue (écran débranché, mémoire), il vaut mieux installer que
   laisser une mise à jour en suspens que personne ne voit.
   ⚠ ET ON VÉRIFIE QUE LA FENÊTRE EXISTE VRAIMENT, pas seulement que l appel n a
   pas levé : `actionApp` avale ses erreurs, donc « ça n a pas planté » ne veut
   pas dire « c est affiché ». C est le même défaut que le toast, une couche plus
   bas — et il aurait été invisible. */
const _majProposer = async (version) => {
  if (process.platform === 'darwin') return false;
  _majVersionPrete = String(version || '');
  try {
    actionApp('maj', 'proposition|' + _majVersionPrete);
    /* (2026-11-29, sa capture : « Installation de la mise à jour — Préparation… » par-dessus sa fiche, SANS qu'on lui ait
       demandé) La fenêtre ne s'ouvre pas forcément dans le même tour : la lire aussitôt la disait absente, et l'appelant
       installait d'office. On lui laisse jusqu'à 4 s pour paraître. */
    for (let i = 0; i < 20; i++) {
      const w = fenetresNatives.get('maj');
      if (w && !w.isDestroyed()) return true;
      await new Promise((ok) => setTimeout(ok, 200));
    }
    return false;
  } catch (e) { return false; }
};

/* La page répond. `heures` nul ou 0 = installer maintenant. */
ipcMain.handle('maj:decision', async (e, heures) => {
  const h = parseInt(heures, 10) || 0;
  /* (2026-11-29, sa demande) « AU REDÉMARRAGE » : rien ne s'installe maintenant ; `autoInstallOnAppQuit` installe la
     version prête à la fermeture de l'application (la fenêtre de suivi de copie l'accompagne), donc avant le prochain
     démarrage. La question ne revient pas pour cette version. */
  if (h === -1) {
    try { reglages.set('majPlanifiee', null); } catch {}
    _majAuRedemarrage = _majVersionPrete || '';
    try { const u = autoUpdaterCourant || getUpdater(); u.autoInstallOnAppQuit = true; } catch {}
    return { ok: true, redemarrage: true };
  }
  /* (2026-11-29, sa demande) « FERMER SANS ENREGISTRER ET INSTALLER » : le second choix de l'écran de refus. Les
     brouillons sont abandonnés SCIEMMENT (la page l'a fait confirmer) ; une opération critique en vol est quand même
     attendue par installerEtRelancer — une vente ne se coupe pas en deux. */
  if (h === -2) {
    try { reglages.set('majPlanifiee', null); } catch {}
    try { _majToutFermerSansEnregistrer(); } catch (er) {}
    try { installerEtRelancer(autoUpdaterCourant || getUpdater()); } catch {}
    return { ok: true, quand: null };
  }
  if (!h) {
    /* (2026-11-28) LE CONTRÔLE AVANT D'INSTALLER : une fenêtre ouverte, une donnée non enregistrée ou une opération en
       vol, et l'installation est REFUSÉE ; la mise à jour s'installera à la fermeture de l'application. */
    const bl = await _majControler();
    if (bl.length) return { ok: false, motif: 'bloque', bloquants: bl };
    try { reglages.set('majPlanifiee', null); } catch {}
    try { installerEtRelancer(autoUpdaterCourant || getUpdater()); } catch {}
    return { ok: true, quand: null };
  }
  /* ⚠ ON N'ACCEPTE QUE LES TROIS VALEURS PROPOSÉES. Le choix vient de la page,
     et une page est un document : elle peut envoyer n'importe quoi. Sans cette
     liste, « 9999 » écrirait une échéance dans onze ans — un report qui ne
     revient jamais, donc une mise à jour jamais installée. */
  if (MAJ_HEURES.indexOf(h) < 0) return { ok: false, motif: 'parametre' };
  const quand = new Date(Date.now() + h * 3600000).toISOString();
  try { reglages.set('majPlanifiee', { quand, version: _majVersionPrete }); } catch {}
  _majArmer();
  return { ok: true, quand, heures: h };
});

/* ══ L ETAT DE LA MISE A JOUR, POUR LA BARRE D ETAT DU PANNEAU (2026-09-25) ══
   Sa demande : << que le chargement et l installation de la mise a jour
   apparaissent dans la barre d etat, a droite de Panneau d administration, quand
   on demande une mise a jour directement de l application >>.
   ⚠⚠ LA 6.13.0 N ENVOYAIT QUE LA PROGRESSION DU TELECHARGEMENT — et c est
   justement l etape qui ne se voit pas. Mesure sur son poste le 2026-09-25 : la
   6.14.0 est descendue en DIFFERENTIEL (quelques centaines de Ko), finie avant
   le premier evenement de progression, et la barre s effacait aussitot. La
   recherche, la version prete et l installation ne disaient rien du tout.
   ➡ On envoie donc CHAQUE ETAPE : verif, telechargement, prete, installation.
   ⚠ DES DONNEES, PAS UNE PHRASE (meme regle qu en 6.13.0) : le panneau connait
   sa langue. Et << percent >> reste toujours un nombre, parce que le panneau ne
   garde un etat que si ce champ est fini — un envoi sans lui serait lu comme
   << efface >>.
   ⚠ null efface la barre : a jour, echec. */
let _majEtape = null;
/* (2026-12-02, sa demande) LES CORRECTIFS COMME LES MISES À JOUR : un correctif prêt s'affiche dans la barre d'état
   (« Nouvelle version 9.3.N disponible », cliquable, à gauche du nom), avec une notification ; le clic propose le
   redémarrage (proposerCorrectif). Une barre que l'updater remet à zéro (null) retrouve l'avis du correctif. */
let _correctifPret = null;
/* (2026-12-28, sa demande : « le “vous êtes à jour” devrait toujours être affiché ») Vrai quand la DERNIÈRE vérification réussie n a rien
   trouvé ; une barre remise à zéro (null) le redit. Jamais avant une vérification, ni après une panne : on n affirme que ce qu on sait. */
let _majAJour = false;
const majEtat = (etat) => {
  if (!etat && _correctifPret) etat = { etape: 'disponible', version: _correctifPret.version, correctif: true };
  if (!etat && _majAJour) etat = { etape: 'ajour', version: versionVue(), percent: 100 };
  _majEtape = etat ? etat.etape : null;
  try { const wc = siteWC(); if (wc) wc.send('maj:progression', etat); } catch {}
  versCadre('maj:progression', etat);
};

/* ══ PENDANT L'ATTENTE DE L'INSTALLATION, LES FONCTIONS CRITIQUES SONT SUSPENDUES (2026-11-18, sa demande : « quand tu
   installes une mise à jour, il serait important de désactiver les fonctions critiques qui pourraient être lancées pendant
   l'attente de l'installation »). Dès que l'installation est DÉCIDÉE (« Installer maintenant », la porte, le téléchargement
   demandé), une vente, une étiquette achetée, un remboursement, un envoi… lancé à ce moment serait coupé net par le
   redémarrage : à moitié fait chez Square, chez le transporteur ou dans la base.
   ➡ (1) Ces opérations sont REFUSÉES (motif « maj_en_cours », expliqué dans chaque fenêtre) ; (2) celles déjà parties
   sont ATTENDUES avant de quitter (90 s au plus) ; (3) [retiré le 2026-11-20, sa demande] le bandeau ambre. */
const OPS_CRITIQUES = new Set([
  'caisse:vendre', 'caisse:fileEnvoyer', 'caisse:fileRelancer', 'caisse:verifierPaiement', 'encan:vendre', 'encan:annuler', 'stock:vendre', 'stock:vendreLot',
  'commande:etiquette', 'commande:expedier', 'commande:statut', 'commandes:expedier', 'commandes:statutEcrire', 'commandes:rembourser',
  'expedition:etiquette', 'expedition:confirmer', 'expedition:annulerEtiquette', 'retour:reprendreEtiquette', 'retour:renvoyer',
  'remboursement:ecrire', 'factures:payer', 'bc:envoyer', 'campagnes:envoyer', 'campagnes:renvoyer-echecs', 'config:vip:envoyer',
  'tel:sms:envoyer', 'compta:cloturer', 'sauvegarde:creer', 'sauvegarde:restaurer', 'config:bd:restaurer', 'banque:importer',
  'lot:importer', 'photos:importer', 'abonnes:importer',
]);
let _majVerrou = false;
let _opsCritiquesEnVol = 0;
const _majBandeau = (on) => {
  let txt = 'Mise à jour en cours d’installation : ventes, étiquettes, remboursements et envois sont suspendus jusqu’au redémarrage.';
  try { if (require('./langue').langueCourante() === 'en') txt = 'Update being installed: sales, labels, refunds and sends are paused until the restart.'; } catch (e) {}
  /* (2026-11-19, sa capture : DEUX bandeaux, l'un sur le contenu, l'autre coincé derrière la barre d'état) Il est injecté dans le
     SITE aussi, sous la vue ancrée : à 14 px du bas, le sien tombait dans la bande de la barre d'état, que la vue ne couvre pas.
     Dans le site, il se pose désormais AU-DESSUS de la barre d'état (#sz-statut) — dans la zone de contenu, donc caché par la
     vue ancrée quand il y en a une, seul visible quand il n'y en a pas. */
  const js = '(function(on,t){try{var b=document.getElementById("sz-maj-bandeau");if(!on){if(b)b.remove();return;}if(!b){b=document.createElement("div");b.id="sz-maj-bandeau";b.setAttribute("role","status");'
    + 'var st=document.getElementById("sz-statut");'
    + 'b.style.cssText="position:fixed;left:50%;bottom:"+((st&&st.offsetHeight?st.offsetHeight:0)+14)+"px;transform:translateX(-50%);z-index:99999;max-width:min(720px,calc(100vw - 32px));padding:10px 16px;border-radius:12px;'
    + 'background:#fdebd3;color:#8a3f00;font:600 13px/1.4 system-ui,sans-serif;box-shadow:0 10px 30px -12px rgba(0,0,0,.35);pointer-events:none";document.body.appendChild(b);}b.textContent=t;}catch(e){}})('
    + (on ? 'true' : 'false') + ',' + JSON.stringify(txt) + ');';
  const tous = [];
  try { const w = siteWC(); if (w) tous.push(w); } catch (e) {}
  try { fenetresNatives.forEach((w) => { if (w && !w.isDestroyed()) tous.push(w.webContents); }); } catch (e) {}
  try { ancrees.forEach((a) => { if (a.view && !a.view.webContents.isDestroyed()) tous.push(a.view.webContents); }); } catch (e) {}
  tous.forEach((wc) => { try { wc.executeJavaScript(js, true).catch(() => {}); } catch (e) {} });
};
const majVerrouiller = () => {
  if (_majVerrou) return;
  _majVerrou = true;
  /* (2026-11-20, sa capture de l'écran « Installation » : « retire ce message dans le bas ») Plus de bandeau : l'écran
     d'installation dit déjà ce qui se passe, et chaque opération refusée l'explique dans sa fenêtre (maj_en_cours). */
};
// Attend que les opérations critiques déjà parties aient fini (au plus `max` ms).
const _attendreOpsCritiques = (max) => new Promise((res) => {
  const fin = Date.now() + (max || 90000);
  const tic = () => { if (_opsCritiquesEnVol <= 0 || Date.now() > fin) return res(); setTimeout(tic, 250); };
  tic();
});

/* ══ L'INSTALLATION CONTRÔLÉE (2026-11-28, sa demande) ═══════════════════════════════════════════════════════════════
   Ses mots : « un contrôle plus strict pour l'installation des mises à jour pendant que l'administration roule : un contrôle
   de fenêtre ouverte, un contrôle sur les données non enregistrées, un suivi des fichiers en copie pendant l'installation
   et une désactivation temporaire pendant l'installation. Deux phases : le téléchargement en arrière-plan sans
   interruption ; l'installation, qui applique les contrôles, désactive tout avec un rond d'installation, et si une
   fenêtre ou une donnée non enregistrée est encore active, refuse l'installation et la continue uniquement au redémarrage ».
   ➡ (1) _majControler : la liste de ce qui bloque (fenêtres ouvertes, brouillons, opérations critiques en vol) ;
     (2) _majVoile : un voile et un rond sur TOUTES les pages (site, écrans ancrés, fenêtres) + les fenêtres désactivées ;
     (3) _majLancerSuivi : une petite fenêtre Sandriza, INDÉPENDANTE de l'application (PowerShell + WinForms), qui suit
         la copie des fichiers dans le dossier d'installation pendant que l'installateur tourne, et se ferme au redémarrage.
   Refusée, la mise à jour reste prête : `autoInstallOnAppQuit` l'installe à la fermeture de l'application, donc avant
   son prochain démarrage. */
const MAJ_FEN_IGNOREES = new Set(['maj', 'notes']);
const _majTitre = (k) => { try { const d = PAGES_ANCRABLES()[k]; if (d && d[0]) return d[0]; } catch (e) {} return String(k || ''); };
const _majControler = async () => {
  const bl = [];
  const vus = new Set();
  const ajout = (quoi, nom) => { const k = quoi + '|' + nom; if (vus.has(k)) return; vus.add(k); bl.push({ quoi, nom }); };
  // (a) les FENÊTRES ouvertes : fenêtres de travail, écrans détachés, boîtes-formulaires
  try { fenetresNatives.forEach((w, k) => { if (MAJ_FEN_IGNOREES.has(k) || !w || w.isDestroyed() || !w.isVisible()) return; ajout('fenetre', w.getTitle() || _majTitre(k)); }); } catch (e) {}
  try { ancrees.forEach((a, k) => { if (a && a.fenetre && !a.fenetre.isDestroyed()) ajout('fenetre', _majTitre(k)); }); } catch (e) {}
  try { if (_boites.size) ajout('fenetre', 'Boîte de formulaire'); } catch (e) {}
  // (b) les DONNÉES NON ENREGISTRÉES : chaque page dit si son brouillon est « sale » (szBrouillonEtat, socle)
  const pages = [];
  try { ancrees.forEach((a, k) => { if (a && a.view && !a.view.webContents.isDestroyed()) pages.push([_majTitre(k), a.view.webContents]); }); } catch (e) {}
  try { fenetresNatives.forEach((w, k) => { if (!MAJ_FEN_IGNOREES.has(k) && w && !w.isDestroyed()) pages.push([w.getTitle() || _majTitre(k), w.webContents]); }); } catch (e) {}
  await Promise.all(pages.map(([nom, wc]) => Promise.race([
    Promise.resolve().then(() => wc.executeJavaScript('!!(window.szBrouillonEtat && window.szBrouillonEtat())', true)).catch(() => false),
    new Promise((r) => setTimeout(() => r(false), 1500)),
  ]).then((sale) => { if (sale) ajout('donnees', nom); })));
  // (c) une opération critique EN VOL (vente, étiquette, envoi…)
  if (_opsCritiquesEnVol > 0) ajout('operation', 'Vente, étiquette ou envoi en cours');
  return bl;
};
// Le voile : un rond et l'étape, par-dessus chaque page ; toutes les fenêtres refusent les gestes.
const _majVoile = (on, etape) => {
  const titre = TP('Installation de la mise à jour');
  const js = '(function(on,v,t){try{var id="sz-maj-voile",b=document.getElementById(id);if(!on){if(b)b.remove();return;}'
    + 'if(!b){b=document.createElement("div");b.id=id;b.setAttribute("role","alertdialog");b.setAttribute("aria-busy","true");'
    + 'var st=document.createElement("style");st.textContent="#sz-maj-voile{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;'
    + 'background:rgba(9,12,18,.74);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);font:14px/1.5 system-ui,Segoe UI,sans-serif;color:#e8ecf2;cursor:progress}'
    + '#sz-maj-voile .c{display:flex;flex-direction:column;align-items:center;gap:12px;padding:28px 36px;border-radius:16px;background:#151a24;border:1px solid #283142;'
    + 'box-shadow:0 30px 60px -20px rgba(0,0,0,.6);min-width:300px;text-align:center}'
    + '#sz-maj-voile .r{width:46px;height:46px;border-radius:50%;border:3px solid rgba(201,165,126,.18);border-top-color:#C9A57E;animation:szmv 1s linear infinite}'
    + '@keyframes szmv{to{transform:rotate(360deg)}}#sz-maj-voile b{font-size:15px;font-weight:700}#sz-maj-voile span{color:#9aa4b5;font-size:13px}";'
    + 'b.appendChild(st);var c=document.createElement("div");c.className="c";c.innerHTML="<div class=\\"r\\"></div><b></b><span></span>";b.appendChild(c);'
    + '(document.body||document.documentElement).appendChild(b);'
    + '["keydown","keyup","keypress","mousedown","mouseup","click","dblclick","wheel","contextmenu"].forEach(function(n){window.addEventListener(n,function(e){if(document.getElementById(id)){e.stopPropagation();e.preventDefault();}},true);});}'
    + 'b.querySelector("b").textContent=v;b.querySelector("span").textContent=t;}catch(e){}})('
    + (on ? 'true' : 'false') + ',' + JSON.stringify(titre) + ',' + JSON.stringify(String(etape || '')) + ');';
  const tous = [];
  try { const w = siteWC(); if (w) tous.push(w); } catch (e) {}
  try { ancrees.forEach((a) => { if (a.view && !a.view.webContents.isDestroyed()) tous.push(a.view.webContents); }); } catch (e) {}
  try { fenetresNatives.forEach((w, k) => { if (k !== 'maj' && w && !w.isDestroyed()) tous.push(w.webContents); }); } catch (e) {}
  tous.forEach((wc) => { try { wc.executeJavaScript(js, true).catch(() => {}); } catch (e) {} });
  const lesFenetres = [];
  try { if (mainWindow && !mainWindow.isDestroyed()) lesFenetres.push(mainWindow); } catch (e) {}
  try { fenetresNatives.forEach((w, k) => { if (k !== 'maj' && w && !w.isDestroyed()) lesFenetres.push(w); }); } catch (e) {}
  try { ancrees.forEach((a) => { if (a.fenetre && !a.fenetre.isDestroyed()) lesFenetres.push(a.fenetre); }); } catch (e) {}
  lesFenetres.forEach((w) => { try { w.setEnabled(!on); } catch (e) {} });
};
/* La fenêtre de suivi de la copie. Elle vit HORS de l'application (l'installateur la ferme et remplace ses fichiers) :
   un script PowerShell + WinForms, au thème Sandriza, qui observe le dossier d'installation (FileSystemWatcher), affiche
   le fichier en cours et le compte, puis se ferme quand la nouvelle version a démarré (ou au bout de 6 minutes). */
let _majSuiviLance = false;
const _majLancerSuivi = (version) => {
  if (_majSuiviLance || process.platform !== 'win32' || !app.isPackaged) return;
  _majSuiviLance = true;
  try {
    const os = require('os');
    const dossier = path.dirname(process.execPath);
    const exe = path.basename(process.execPath, '.exe');
    const en = (() => { try { return require('./langue').langueCourante() === 'en'; } catch (e) { return false; } })();
    const f = path.join(os.tmpdir(), 'sandriza-suivi-installation.ps1');
    fs.writeFileSync(f, '﻿' + require('./suivi-installation').script(), 'utf8');
    const { spawn } = require('child_process');
    const p = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', f,
      '-Dossier', dossier, '-Exe', exe, '-Version', String(version || ''), '-Langue', en ? 'en' : 'fr', '-PidAncien', String(process.pid)],
      { detached: true, stdio: 'ignore', windowsHide: true });
    p.unref();
  } catch (e) { try { console.error('[maj] suivi de copie :', e && e.message); } catch (er) {} }
};
/* (2026-11-29) Tout fermer SANS ENREGISTRER : on oublie les brouillons déclarés, on lève le garde de chaque fenêtre et on
   les détruit (destroy ne passe ni par « close » ni par beforeunload). La principale reste : quitAndInstall la ferme. */
const _majToutFermerSansEnregistrer = () => {
  try { fenSale.clear(); } catch (e) {}
  const tuer = (w) => { try { if (w && !w.isDestroyed()) { w._szFermeOk = true; w.destroy(); } } catch (e) {} };
  try { Array.from(fenetresNatives.entries()).forEach(([k, w]) => { if (k !== 'maj') tuer(w); }); } catch (e) {}
  try { ancrees.forEach((a) => { if (a && a.fenetre) tuer(a.fenetre); }); } catch (e) {}
  try { _boites.forEach((b) => { tuer(b && b.win ? b.win : b); }); } catch (e) {}
  // les vues ANCRÉES dans la principale : leur brouillon ne doit plus rien retenir
  try { ancrees.forEach((a) => { if (a && a.view && !a.view.webContents.isDestroyed()) a.view.webContents.executeJavaScript('try{window.onbeforeunload=null}catch(e){}', true).catch(() => {}); }); } catch (e) {}
};
const installerEtRelancer = async (autoUpdater, opts) => {
  const o = opts || {};
  majVerrouiller();
  // (2026-11-28) toute l'administration se désactive sous le voile et son rond (sauf à la porte : rien n'y est ouvert)
  if (!o.sansVoile) _majVoile(true, TP('Attente des opérations en cours…'));
  await _attendreOpsCritiques(90000);
  if (!o.sansVoile) _majVoile(true, TP('Préparation de l’installation — l’application va redémarrer.'));
  // ⚠ LE LAISSEZ-PASSER, SANS QUOI LA PROTECTION SE MORD LA QUEUE. Le garde de
  // fermeture bloque tout départ pendant une mise à jour ; or installer EXIGE de
  // quitter. Sans cette ligne, la mise à jour se téléchargerait indéfiniment sans
  // jamais pouvoir s'installer.
  _quitAutorise = true;
  majBoutonsFermeture();
  /* ⚠ L ANNONCE, PUIS UN TEMPS POUR LA LIRE. quitAndInstall ferme l application
     sur-le-champ, et l installateur tourne ensuite en silence : c est le DERNIER
     instant ou la barre d etat existe. Sans ce delai, le message partirait vers
     une page deja en train de se fermer. Le laissez-passer est pose AVANT, donc
     rien ne peut bloquer la fermeture pendant ces 1,2 s. */
  majEtat({ etape: 'installation', version: _majVersionPrete || '', percent: 100 });
  try { _majLancerSuivi(_majVersionPrete || ''); } catch (e) {}   // la petite fenêtre qui suit la copie des fichiers
  setTimeout(() => {
    try { autoUpdater.quitAndInstall(true, true); }
    catch { autoUpdater.quitAndInstall(); }   // repli : mieux vaut l'assistant que rien
  }, 1200);
};

/* ⚠ ON RETIENT L'UPDATER, parce que la minuterie du report se déclenche HORS de
   tout gestionnaire d'événement : elle n'a personne pour le lui passer. */
let autoUpdaterCourant = null;
const getUpdater = () => {
  /* ⛔ (2026-12-02, sa capture : « ça tourne en boucle ») L'ESSAI N'A PAS DE MOTEUR DE MISE À JOUR, DU TOUT. Sa version
     (9.2.65-essai.N) diffère de celle du flux normal : la porte du lancement a cru à une mise à jour, a lancé l'installateur de
     l'APPLICATION NORMALE (déjà en cache sur le poste), et l'essai a redémarré — en boucle. Couper checkForUpdates ne suffisait
     pas : trois chemins appelaient getUpdater. Tous l'entourent d'un try → ici, ils ouvrent l'administration sans rien faire. */
  if (require('./essai').actif) throw new Error('essai : aucune mise à jour automatique');
  const { autoUpdater } = require('electron-updater');
  autoUpdaterCourant = autoUpdater;
  if (!getUpdater._wired) {
    getUpdater._wired = true;
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;
    /* ══ LE RETOUR EN ARRIÈRE EST AUTORISÉ (2026-09-09, sa demande) ═══════════
       Ses mots : « si une autre application fait une vérification de mise à jour
       et voit que la version la plus récente ne correspond pas à sa version
       actuelle il doit la ramener ».
       ⚠⚠ SANS CETTE LIGNE, TOUT LE MÉCANISME DE RESTAURATION EST DÉCORATIF.
       `electron-updater` compare les versions et n'installe QUE si la distante
       est plus RÉCENTE. Réécrire `desktop/latest.json` avec une version
       antérieure ne suffit donc pas : les autres postes verraient « rien de
       neuf » et resteraient sur la version que nous venons de déclarer périmée.
       Le manifeste ne serait plus la vérité, ce qui est exactement ce que la
       restauration prétend établir.
       ⚠⚠ ET C'EST UN POUVOIR À MANIER AVEC SOIN, IL FAUT LE SAVOIR EN LISANT :
       avec ce réglage, TOUTE divergence entre le manifeste et la version
       installée déclenche une réinstallation sur TOUS les postes. Un manifeste
       erroné rétrograde donc le parc entier. C'est pourquoi `app_retablir`
       (backup.php) copie les installateurs, VÉRIFIE qu'ils sont arrivés, et
       n'écrit le manifeste qu'ensuite : cette garde-là n'est pas un luxe, c'est
       ce qui empêche ce réglage de devenir dangereux. */
    autoUpdater.allowDowngrade = true;

    autoUpdater.on('update-available', (info) => {
      _majDispo = true; _majAJour = false; _majVersionVue = (info && info.version) ? String(info.version) : '';
      /* ⚠ SA DEMANDE DU 2026-10-17 : « dans la zone d'état, une notification quand une nouvelle mise à
         jour est détectée, et un message via le veilleur ». La barre d'état le dit cinq secondes avant de
         passer au pourcentage du téléchargement (qui partait aussitôt et cachait la nouvelle) ; le veilleur
         l'écrit dans son journal et le notifie, une fois par version. */
      _majDetecteeA = Date.now();
      // ⚠ la VEILLE ne fait qu ANNONCER (sa consigne : « juste un avis, pas qu elle s installe toute seule ») :
      // la barre garde l avis tant qu on n a pas choisi d installer (Aide › Vérifier les mises à jour)
      // rien ne se télécharge d office (sauf à la porte du démarrage) : la barre dit « disponible », cliquable
      majEtat({ etape: _porteActive ? 'detectee' : 'disponible', version: _majVersionVue });
      /* ⚠ PAS À LA PORTE DU DÉMARRAGE (2026-10-19, sa demande) : là, la mise à jour s'installe d'elle-même et
         l'application redémarre sur cette version — « Mise à jour X disponible » et ses notes annonceraient une version
         qu'on est en train d'installer. Le veilleur ne parle que d'une mise à jour détectée PENDANT l'utilisation. */
      if (!_porteActive) try { require('./veilleur').annoncerMaj(_majVersionVue, () => { try { if (mainWindow && !mainWindow.isDestroyed()) { mainWindow.show(); mainWindow.focus(); } } catch {} actionApp('notes'); }); } catch {}
    });
    // Rien à télécharger : aucune raison de retenir quoi que ce soit.
    autoUpdater.on('update-not-available', () => { _majDispo = false; _majCritique = false; majBoutonsFermeture(); _majAJour = true; if (_majEtape !== 'verif') majEtat(null); });

    // Une barre qui avance est la différence entre « ça travaille » et « c'est
    // planté ». Un téléchargement de 80 Mo sur une ligne lente prend des minutes.
    autoUpdater.on('download-progress', (p) => {
      // ⚠ C'EST ICI QUE LA ZONE CRITIQUE COMMENCE, pas à la vérification : des
      // octets sont en train d'arriver, et l'interruption a désormais un coût.
      // Posé AVANT le test de la porte : un téléchargement en tâche de fond (hors
      // écran d'attente) doit être protégé tout autant — c'est même le cas où l'on
      // risque le plus de fermer sans savoir ce qui se passe.
      _majCritique = true;
      majBoutonsFermeture();
      _majDernierOctet = Date.now();
      const _tenir = Date.now() - _majDetecteeA < 5000;           // la nouvelle reste lisible 5 s
      /* ⚠⚠ SA DEMANDE DU 2026-09-24 : << quand le telechargement se fait en
         background tu pourrais afficher la progression dans la barre d etat >>.
         Il avait raison, et le defaut etait juste en dessous : la ligne
         `if (!_porteActive) return;` sortait SANS RIEN DIRE des que le
         telechargement se faisait hors de l ecran d attente. C est-a-dire
         exactement le cas ou personne ne sait ce qui se passe — et ou l on
         risque de fermer l application au milieu.
         ⚠ ON ENVOIE AVANT LA SORTIE, et dans les DEUX cas : pendant l ecran
         d attente le site n est pas encore la, l envoi ne coute rien ; apres,
         c est la seule facon de le dire.
         ⚠ DES NOMBRES, PAS UNE PHRASE — le panneau connait sa langue, pas nous. */
      if (!_tenir) try {
        majEtat({
          etape: 'telechargement',
          version: _majVersionVue || '',
          percent: (p && Number.isFinite(p.percent)) ? p.percent : 0,
          transferred: (p && Number.isFinite(p.transferred)) ? p.transferred : 0,
          total: (p && Number.isFinite(p.total)) ? p.total : 0,
          bytesPerSecond: (p && Number.isFinite(p.bytesPerSecond)) ? p.bytesPerSecond : 0,
        });
      } catch {}
      if (!_porteActive) return;
      montrerPorte(TP('Téléchargement en cours'), texteProgression(p), Math.round(p && p.percent ? p.percent : 0), true);
    });

    // ⚠ L'EN-TÊTE D'APPLICATION EST INDISPENSABLE ICI.
    // Le flux de mise à jour est servi par adm-update.php, qui refuse (403) tout
    // client sans lui. Et il ne suffit PAS de l'avoir posé sur la session de la
    // fenêtre : electron-updater fait ses requêtes avec son propre client HTTP,
    // hors session Electron. Sans cette ligne, plus aucune mise à jour.
    autoUpdater.requestHeaders = { 'X-Sandriza-App': APP_KEY };

    // Un flux PAR PLATEFORME ET PAR ARCHITECTURE : un latest.yml commun ferait
    // proposer un paquet x64 à un poste ARM (et inversement).
    const os = process.platform === 'darwin' ? 'mac' : 'win';
    autoUpdater.setFeedURL({
      provider: 'generic',
      url: 'https://adm.sandriza.com/update/' + os + '/' + process.arch + '/',
    });

    autoUpdater.on('update-downloaded', async (info) => {
      _updBusy = false;
      const version = (info && info.version) ? info.version : '';
      /* La barre d etat passe de la progression a << prete >> : le telechargement
         est fini, et une barre restee a << 98 % >> se lirait comme un transfert
         bloque. << Prete >> n est pas une barre figee : c est un etat vrai, qui
         dure jusqu a l installation (au besoin, jusqu a la fermeture). */
      _majVersionPrete = version;
      majEtat({ etape: 'prete', version, percent: 100 });
      try { majEcheanceNoter('version', version); } catch (e) {}

      // ⚠ PENDANT LA PORTE : AUCUN CLIC. On redémarre tout seul.
      // Il y avait ici une fenêtre à un seul bouton « Redémarrer maintenant ».
      // Un bouton unique n'est pas un choix — c'est une interruption qui attend
      // qu'on la voie. Et à cet instant précis, PERSONNE N'EST EN TRAIN DE
      // TRAVAILLER : l'administration n'est même pas chargée, rien ne peut être
      // perdu. On annonce, on laisse le temps de lire, et on repart.
      // (Le report reste impossible : offrir « Plus tard » ici viderait de son
      // sens tout le mécanisme, puisqu'il suffirait de cliquer à côté pour
      // travailler sur une version périmée.)
      if (_porteActive) {
        montrerPorte(TP('Installation'),
          TP('La version {0} est prête.', version) + '<br>'
          + '<span style="opacity:.7">' + TP('L’application redémarre, puis reprend où vous en étiez.') + '</span>',
          100, true);
        _porteActive = false;
        // On reste en zone critique : le redémarrage part dans 1,6 s et il ne doit
        // pas être devancé par un Alt+F4 pendant qu'on lit le message.
        setTimeout(() => installerEtRelancer(autoUpdater, { sansVoile: true }), 1600);
        return;
      }

      // ⚠ ICI LA ZONE CRITIQUE S'ARRÊTE, ET C'EST ESSENTIEL. Le paquet est
      // COMPLET sur le disque ; si l'usager répond « Plus tard »,
      // `autoInstallOnAppQuit` fait que FERMER L'APPLICATION est précisément ce
      // qui installe la mise à jour. Laisser le garde en place empêcherait donc
      // pour toujours l'installation qu'il est censé protéger — la protection
      // deviendrait le blocage.
      _majCritique = false;
      majBoutonsFermeture();

      /* ══ LE TOAST REMPLACE LA BOÎTE NATIVE — sa demande du 2026-09-09 ═══════
         ⚠ La boîte native était MODALE : elle interrompait le travail pour une
         mise à jour qui peut attendre. Et son « Plus tard » ne menait à rien —
         aucune suite, aucune échéance. Le toast propose, le travail continue
         derrière, et « Plus tard » demande MAINTENANT quand.
         ⚠ SI LA PAGE NE MONTRE RIEN, ON INSTALLE. C'est le raisonnement déjà
         écrit plus haut pour la porte de progression : à cet instant personne ne
         travaille dans l'administration, rien ne peut être perdu. Ne rien faire
         laisserait la mise à jour en suspens sans que personne le sache — et
         `_majProposer` rend faux aussi bien quand la fenêtre est absente que
         quand le site est plus ancien que la coquille. */
      _majFondEnCours = '';
      if (_majAuRedemarrage && _majAuRedemarrage === version) return;      // « au redémarrage » : elle s'installera à la fermeture
      if (!(await _majProposer(version))) {
        if (process.platform === 'darwin') return;   // rien à installer ici
        /* (2026-11-29, sa capture et sa règle : on DEMANDE « maintenant ou au redémarrage ») En pleine session, une
           fenêtre de proposition qui ne paraît pas n'autorise JAMAIS une installation d'office : quelqu'un travaille
           peut-être dans une fiche. La version prête s'installera à la fermeture de l'application (« au redémarrage »).
           (À la PORTE, personne ne travaille : ce cas est traité plus haut, il installe.) */
        _majAuRedemarrage = String(version || '');
        try { autoUpdater.autoInstallOnAppQuit = true; } catch (e) {}
        try { console.log('[maj] proposition non affichée — installation à la fermeture de l’application'); } catch (e) {}
      }
    });

    autoUpdater.on('error', async (err) => {
      _updBusy = false;
      /* ⚠ ET LA BARRE D ETAT S EFFACE AUSSI SUR ECHEC — meme raison que la ligne
         d en dessous : un telechargement qui casse a 60 % laisserait sinon une
         barre figee a << 60 % >> pour le reste de la journee, qui annoncerait un
         travail qui n a plus lieu. */
      majEtat(null);
      // ⚠ ON LIBÈRE LE VERROU SUR ÉCHEC. Un téléchargement qui casse à 60 % laisse
      // un poste qu'on ne peut plus fermer si l'on oublie cette ligne — la panne
      // de mise à jour deviendrait un poste condamné, exactement ce que le reste
      // de cette fonction s'emploie à éviter.
      _majCritique = false;
      majBoutonsFermeture();
      const detail = String((err && err.message) || err);

      // ⚠ UNE PANNE DE MISE À JOUR NE DOIT PAS CONDAMNER LE POSTE.
      // Si le flux est injoignable (R2 en panne, réseau coupé, en-tête refusé),
      // bloquer l'entrée transformerait un incident d'infrastructure en arrêt de
      // travail sur TOUS les postes à la fois. On propose donc de réessayer, et
      // on laisse passer en le DISANT — c'est un échec de vérification, pas un
      // refus de mettre à jour.
      /* ⚠ LE PREMIER LANCEMENT SUR UN POSTE NEUF (2026-10-17, son signalement : « à sa première ouverture, Windows
         fait un message qui bloque la vérification de mise à jour, et au final ça fait une erreur — on doit fermer
         et rouvrir »). Le réseau n est pas toujours prêt à la seconde où l application s ouvre (pare-feu, profil
         Windows qui se termine) : UN échec à la porte se RÉESSAIE seul, 4 s plus tard, avant de déranger. */
      if (_porteActive && !_porteReessaye) {
        _porteReessaye = true;
        montrerPorte(TP('Vérification des mises à jour'), TP('Quelques secondes, le temps d’interroger le serveur.'), 35, false, true);
        setTimeout(() => { verifierAuLancement(); }, 4000);
        return;
      }
      if (_porteActive) {
        _montrerDemarrage();
        const { response } = await dialog.showMessageBox(mainWindow, {
          type: 'warning',
          buttons: ['Réessayer', 'Continuer sans vérifier'],
          defaultId: 0,
          cancelId: 1,
          title: 'Mise à jour',
          message: 'Impossible de récupérer la mise à jour.',
          detail: detail + '\n\nVous pouvez continuer, mais cette version n’a pas pu être vérifiée.',
        });
        if (response === 0) { verifierAuLancement(); }
        else { ouvrirAdmin(); }
        return;
      }

      if (!getUpdater._manual) return; // vérification silencieuse : on ne dérange pas
      dialog.showMessageBox(mainWindow, {
        type: 'error',
        title: 'Mise à jour',
        message: 'Impossible de vérifier les mises à jour.',
        detail,
      });
    });
  }
  return autoUpdater;
};

/* ══ LA VEILLE DES MISES A JOUR (2026-10-17) ══ sa capture : « ou est la notification » — la 7.56.0
   etait publiee, la 7.55.0 tournait, et rien ne l avait vu. L application ne cherchait qu AU DEMARRAGE
   (la porte) ou sur « Verifier les mises a jour » : l avis « nouvelle version detectee » (barre d etat
   + veilleur) ne pouvait donc JAMAIS paraitre pendant le travail. Toutes les 15 minutes, une
   verification silencieuse : si une version est la, `update-available` fait le reste (barre, veilleur,
   telechargement). Rien si une mise a jour est deja vue ou en cours. */
const VEILLE_MAJ_MS = 15 * 60 * 1000;
let _veilleMaj = null, _veilleEnCours = false;
const demarrerVeilleMaj = () => {
  if (_veilleMaj || !app.isPackaged) return;
  _veilleMaj = setInterval(() => {
    if (_majDispo || _updBusy) return;   // une version deja annoncee n est pas re-annoncee
    checkForUpdates(false).catch(() => {});
  }, VEILLE_MAJ_MS);
};

let _canalCorrectifs = null;   // { chercher } du canal des correctifs — la vérification manuelle le consulte aussi
/* (2026-12-07, sa capture : « Vous êtes à jour. Version installée : 9.3.0. » alors que 72 correctifs étaient posés — et dans
   la boîte grise de Windows) La vérification MANUELLE cherche aussi les CORRECTIFS, nomme la version AFFICHÉE (9.3.N) et
   répond dans la barre d état. Un correctif trouvé (ou déjà prêt) : la même proposition que la barre d état. */
const _majVerifCorrectifs = async () => {
  let rc = null;
  try { if (_canalCorrectifs && _canalCorrectifs.chercher) rc = await _canalCorrectifs.chercher(); } catch (e) { rc = { erreur: String(e) }; }
  if (_correctifPret) { _correctifDemande = false; await proposerCorrectif(); return; }
  // (2026-12-28, sa demande) JAMAIS DE BOÎTE pour dire que rien n est nouveau : la barre d état le dit, en permanence.
  _majAJour = !(rc && rc.erreur);
  majEtat(_majAJour ? null : { etape: 'injoignable', version: versionVue(), percent: 100 });
  if (!_majAJour) setTimeout(() => { if (_majEtape === 'injoignable') majEtat(null); }, 10000);
};
const checkForUpdates = async (manual) => {
  /* L'application d'ESSAI du mode natif (src/essai.js) ne se met jamais à jour : le flux est celui de l'application normale,
     qui s'installerait par-dessus. Une nouvelle version d'essai se reconstruit (Construire, case essai_natif). */
  if (require('./essai').actif) {
    if (manual && mainWindow && !mainWindow.isDestroyed()) dialog.showMessageBox(mainWindow, { type: 'info', title: 'Mise à jour',
      message: 'Application d’essai du mode natif', detail: 'Elle ne se met pas à jour toute seule : une nouvelle version d’essai sera construite au besoin.' });
    return;
  }
  if (!app.isPackaged) {
    if (manual) {
      dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'Mise à jour',
        message: 'Indisponible en développement.',
        detail: 'Les mises à jour ne fonctionnent que dans l’application installée.',
      });
    }
    return;
  }
  if (_updBusy) return;
  _updBusy = true;
  let updater;
  try { updater = getUpdater(); }
  catch { _updBusy = false; return; } // electron-updater absent : sans effet
  getUpdater._manual = !!manual;
  /* La VEILLE (manual = false) ANNONCE SEULEMENT : sans téléchargement, donc rien à installer à la
     fermeture. Le téléchargement et l installation restent un CHOIX : « Vérifier les mises à jour »
     (manual = true) ou le prochain démarrage. */
  _veilleEnCours = !manual;
  try { updater.autoDownload = false; } catch {}   // ni la veille ni le menu ne téléchargent d office : on propose d abord
  // La barre d etat le dit des le clic : << Recherche d une mise a jour >>.
  // (une verification de VEILLE, toutes les 15 min, ne l affiche pas : la barre clignoterait pour rien)
  if (manual) majEtat({ etape: 'verif', percent: 0 });
  try {
    const res = await updater.checkForUpdates();
    const remote = res && res.updateInfo && res.updateInfo.version;
    const isNew = remote && remote !== app.getVersion();
    if (!isNew) {
      _updBusy = false; _veilleEnCours = false;
      try { updater.autoDownload = true; } catch {}
      if (manual) await _majVerifCorrectifs();
      if (_majEtape === 'verif') majEtat(null);
      return;
    }
    if (!manual) {
      /* (2026-11-29, sa demande) LA PREMIÈRE PHASE : la version trouvée pendant l'utilisation se TÉLÉCHARGE EN ARRIÈRE-PLAN,
         sans rien interrompre ; `update-downloaded` pose ensuite la question « maintenant ou au redémarrage » (_majProposer).
         ⚠ Une seule fois par version : la veille repasse toutes les 15 minutes, et la question ne doit pas revenir — ni
         après « au redémarrage » (_majAuRedemarrage), ni tant que la version est déjà prête. Le lancement n'est PAS touché. */
      _veilleEnCours = false;
      try { updater.autoDownload = true; } catch {}
      const rv = String(remote);
      if (_majVersionPrete === rv || _majFondEnCours === rv) { _updBusy = false; return; }
      _majFondEnCours = rv;
      if (_majEtape !== 'prete') majEtat({ etape: 'telechargement', version: rv, percent: 0 });
      try { await updater.downloadUpdate(); }
      catch (e) { _majFondEnCours = ''; _updBusy = false; majEtat({ etape: 'disponible', version: rv }); }
      return;
    }
    if (manual) {
      // (2026-10-17) on PROPOSE : la question, puis les fenêtres non enregistrées, puis le téléchargement et l installation
      _updBusy = false; _veilleEnCours = false;
      try { updater.autoDownload = true; } catch {}
      if (_majEtape === 'verif') majEtat({ etape: 'disponible', version: String(remote) });
      proposerInstallation(String(remote));
      return;
    }
    // Le téléchargement part tout seul (autoDownload) ; `update-downloaded` prend le relais.
    /* ⚠ LA BARRE PASSE A << TELECHARGEMENT >> SANS ATTENDRE le premier evenement
       de progression : en differentiel, il n arrive parfois qu a la fin. */
    /* ⚠ Seulement si rien n a encore parle : un telechargement differentiel peut
       etre DEJA fini, et l on repasserait alors de << prete >> a << 0 % >>. */
    if (_majEtape === 'verif' || _majEtape === 'disponible') majEtat({ etape: 'telechargement', version: String(remote), percent: 0 });
  } catch (err) {
    _updBusy = false; _veilleEnCours = false;
    try { updater.autoDownload = true; } catch {}
    if (manual) _majAJour = false;
    if (manual || _majEtape === 'verif') majEtat(null);   // une veille en echec ne touche pas la barre
    if (manual) {
      dialog.showMessageBox(mainWindow, {
        type: 'error',
        title: 'Mise à jour',
        message: 'Impossible de vérifier les mises à jour.',
        detail: String((err && err.message) || err),
      });
    }
  }
};

// ══ PORTE DE LANCEMENT : PAS DE CONNEXION SUR UNE VERSION PÉRIMÉE ═════════════
// Demande explicite : l'application vérifie ses mises à jour AU LANCEMENT et ne
// laisse pas ouvrir l'administration tant qu'elle n'est pas à jour.
//
// Trois issues, et une seule ouvre l'admin tout de suite :
//   • à jour            → on ouvre ;
//   • mise à jour dispo → l'écran reste, on télécharge, on redémarre ;
//   • vérification IMPOSSIBLE (réseau, flux en panne) → on ouvre en le disant.
//     Fermer dans ce cas ferait d'une panne de R2 un arrêt de travail général.
//
// ⚠ macOS : `electron-updater` ne peut RIEN installer tant que l'application
// n'est pas signée (Squirrel.Mac refuse un paquet non signé — voir
// electron-builder.yml). Y bloquer l'entrée enfermerait le poste dans une
// impasse : la version est périmée ET ne peut pas être remplacée. Sur Mac, on
// avertit et on laisse passer, jusqu'à ce qu'il y ait un certificat Apple.
/* ══ PROPOSER L'INSTALLATION — Aide › Vérifier les mises à jour, et le clic sur l'avis de la barre d'état ══
   (2026-11-29) Les boîtes natives et `fenetresNonEnregistrees` sont parties avec la passe « deux temps » : le contrôle
   des fenêtres et des brouillons se fait désormais au clic sur « Installer maintenant » (_majControler), pour toutes
   les portes à la fois. Voir proposerInstallation, plus bas. */
/* ⚠ LA VERSION SE REVÉRIFIE AU MOMENT D INSTALLER (2026-10-18, sa capture : « Cannot download … 404 ») : la barre
   annonçait la version vue à la dernière veille ; une version plus récente publiée entre-temps remplace l ancienne
   sur le serveur, et le téléchargement de celle qu on avait vue échouait en 404. On redemande donc au serveur la
   DERNIÈRE version juste avant de proposer, et on l affiche. Rend la version, ou null (rien de plus récent / hors ligne). */
const rafraichirVersionMaj = async (updater) => {
  try {
    const avant = updater.autoDownload; updater.autoDownload = false;
    const r = await updater.checkForUpdates();
    updater.autoDownload = avant;
    const nv = r && r.updateInfo && r.updateInfo.version ? String(r.updateInfo.version) : '';
    if (nv && nv !== app.getVersion()) {
      // un ancien paquet déjà téléchargé ne s installe pas si une version plus récente existe
      if (_majVersionPrete && _majVersionPrete !== nv) _majVersionPrete = '';
      _majVersionVue = nv; _majDispo = true;
      try { majEtat({ etape: 'disponible', version: nv }); } catch (e) {}
      return nv;
    }
  } catch (e) { /* hors ligne : on garde ce qu on savait */ }
  return null;
};

const proposerInstallation = async (version) => {
  /* (2026-11-29, sa demande) LA MÊME QUESTION QUE LA VEILLE. Les boîtes natives « Installer maintenant / Plus tard » puis
     « Installer quand même » sont parties : elles court-circuitaient le contrôle. Version déjà prête → la fenêtre
     « maintenant ou au redémarrage » ; sinon on télécharge, et `update-downloaded` la pose. */
  const parent = (mainWindow && !mainWindow.isDestroyed()) ? mainWindow : undefined;
  if (_majVersionPrete) { _majAuRedemarrage = ''; return _majProposer(_majVersionPrete); }
  let updater0 = null; try { updater0 = getUpdater(); } catch (e) {}
  const fraiche = updater0 && !_updBusy ? await rafraichirVersionMaj(updater0) : null;
  const v = String(fraiche || _majVersionVue || version || '');
  _majAuRedemarrage = '';
  let updater; try { updater = getUpdater(); } catch (e) { return false; }
  if (_majFondEnCours) return true;   // le prétéléchargement est déjà parti : la question suivra
  majEtat({ etape: 'telechargement', version: v, percent: 0 });
  try { _updBusy = true; updater.autoDownload = true; await updater.downloadUpdate(); }
  catch (e) {
    // 404 : la version a été remplacée sur le serveur pendant qu on regardait — on revérifie et l on réessaie UNE fois
    if (/404|not found/i.test(String((e && e.message) || e))) {
      _updBusy = false;
      const nv = await rafraichirVersionMaj(updater);
      if (nv) {
        try { majEtat({ etape: 'telechargement', version: nv, percent: 0 }); _updBusy = true; updater.autoDownload = true; await updater.downloadUpdate(); return true; }
        catch (e2) { e = e2; }
      }
    }
    _updBusy = false; majEtat(null);
    dialog.showMessageBox(parent, { type: 'error', title: TP('Mise à jour'), message: TP('Le téléchargement de la mise à jour a échoué.'), detail: String((e && e.message) || e) }); }
  return true;
};

const PORTE_DELAI_MS = 20000; // au-delà, on considère la vérification impossible
let _porteReessaye = false;     // un échec à la porte se réessaie UNE fois, sans rien demander (voir `error`)

const verifierAuLancement = async () => {
  if (require('./essai').actif) { ouvrirAdmin(); return; }   // l'essai : pas de porte de mise à jour (voir getUpdater)
  _porteActive = true;
  _majDispo = false;
  montrerPorte(TP('Vérification des mises à jour'), TP('Quelques secondes, le temps d’interroger le serveur.'), 35, false, true);

  // En développement (npm start), il n'y a ni paquet ni flux : on ouvre.
  if (!app.isPackaged) { ouvrirAdmin(); return; }

  let updater;
  try { updater = getUpdater(); }
  catch { ouvrirAdmin(); return; }   // electron-updater absent : sans effet
  try { updater.autoDownload = true; } catch {}   // à la PORTE, la mise à jour s installe d elle-même (personne ne travaille encore)

  getUpdater._manual = false;
  _updBusy = true;

  // Une vérification qui ne répond JAMAIS est le pire cas : sans ce garde-fou,
  // l'écran d'attente resterait indéfiniment et l'application paraîtrait figée.
  let tranche = false;
  const minuterie = setTimeout(() => {
    if (tranche || !_porteActive) return;
    tranche = true;
    _updBusy = false;
    montrerPorte(TP('Vérification impossible'),
      TP('Le serveur de mise à jour n’a pas répondu.') + '<br>'
      + '<span style="opacity:.7">' + TP('Ouverture de l’administration.') + '</span>');
    setTimeout(ouvrirAdmin, 1800);
  }, PORTE_DELAI_MS);

  try {
    await updater.checkForUpdates();
    if (tranche) return;
    tranche = true;
    clearTimeout(minuterie);

    if (!_majDispo) { _updBusy = false; try { await installationFinir(true); } catch (e) {} ouvrirAdmin(); return; }

    if (process.platform === 'darwin') {
      montrerPorte(TP('Nouvelle version disponible'),
        TP('Mise à jour manuelle requise sur macOS.'), undefined, true);
      await dialog.showMessageBox(mainWindow, {
        type: 'info',
        buttons: [TP('Continuer')],
        title: TP('Mise à jour disponible'),
        message: TP('Une version plus récente d’Administration Sandriza est disponible.'),
        detail: TP('Mise à jour manuelle requise sur macOS.'),
      });
      _updBusy = false;
      ouvrirAdmin();
      return;
    }

    // Windows : l'écran reste, le téléchargement est déjà parti (autoDownload).
    // `update-downloaded` prendra le relais et redémarrera l'application.
    montrerPorte(TP('Nouvelle version disponible'),
      '<span style="opacity:.7;white-space:nowrap">' + TP('L’application redémarrera dès qu’elle sera prête.') + '</span>', undefined, true);
  } catch (err) {
    if (tranche) return;
    tranche = true;
    clearTimeout(minuterie);
    _updBusy = false;
    // Le gestionnaire `error` d'electron-updater a déjà pu proposer Réessayer /
    // Continuer. S'il ne s'est pas déclenché, on ne laisse pas la porte close.
    if (_porteActive) {
      montrerPorte(TP('Vérification impossible'),
        TP('Impossible de joindre le serveur de mise à jour. Ouverture de l’administration…'));
      setTimeout(ouvrirAdmin, 1800);
    }
  }
};

// ══ MENU — LE DESSIN EST PASSÉ DANS LE SITE ═══════════════════════════════════
// ⚠ CE FICHIER NE DESSINE PLUS LA BARRE. Elle vit désormais dans
// `assets/js/appbar.js`, côté site (canal A), pour une raison de délai : chaque
// retouche d'apparence imposait ici de reconstruire cinq cibles, publier dans R2
// et réinstaller sur chaque poste — un quart d'heure pour changer une couleur.
// Dans le site, la même retouche est visible au rechargement suivant.
//
// Ce qui reste ici est ce que le site ne PEUT pas faire :
//   • les RACCOURCIS CLAVIER (Ctrl+1…5, Ctrl+N) — ils exigent un menu natif ;
//   • la FENÊTRE DÉTACHÉE, qui est une vraie fenêtre du système ;
//   • les ACTIONS D'APPLICATION (quitter, zoom, exports, mises à jour) ;
//   • les RÉGLAGES PAR POSTE (ancrage, taille), qui doivent survivre à un
//     vidage du cache du navigateur et ne pas voyager d'un poste à l'autre.
//
// Le site envoie son modèle par `menu:modele` : UNE SEULE SOURCE. La coquille
// ne décide jamais de ce qui s'affiche, elle en dérive ses raccourcis.

const { pageDetachee, pagePanneau } = require('./menubar');
const { pageImprimantes } = require('./fenetres/imprimantes');
const { pageFournisseur } = require('./fenetres/fournisseur');
const { pageCollection } = require('./fenetres/collection');
const { pageProduit } = require('./fenetres/produit');
const { pageFacture } = require('./fenetres/facture');
const { pageFactures } = require('./fenetres/factures');
const { pageProduits } = require('./fenetres/produits');
const { pageClients } = require('./fenetres/clients');
const { pageCodesbarres } = require('./fenetres/codesbarres');
const { pageRamassages, pageRamassagePlan } = require('./fenetres/ramassages');
const { pageAvis } = require('./fenetres/avis');
const { pageMessagerie } = require('./fenetres/messagerie');
const { pageNotes } = require('./fenetres/notes');
const { pageArchives } = require('./fenetres/archives');
const { pagePaiements } = require('./fenetres/paiements');
const { pageEtatCompte } = require('./fenetres/etatcompte');
const { pageCartesCadeaux } = require('./fenetres/cartescadeaux');
const { pageCoupons } = require('./fenetres/coupons');
const { pagePromotions } = require('./fenetres/promotions');
const { pageChat } = require('./fenetres/chat');
const { pageSociaux } = require('./fenetres/sociaux');
const { pageFidelisation } = require('./fenetres/fidelisation');
const { pageLiquidation } = require('./fenetres/liquidation');
const { pageCatalogio } = require('./fenetres/catalogio');
const { pageInvMeta } = require('./fenetres/invmeta');
const { pageNewsletter } = require('./fenetres/newsletter');
const { pagePublicite } = require('./fenetres/publicite');
const { pageRecommandations } = require('./fenetres/recommandations');
const { pageRecherches } = require('./fenetres/recherches');
const { pageCorbeille } = require('./fenetres/corbeille');
const { pageTransferts } = require('./fenetres/transferts');
const { pageBonsCommande } = require('./fenetres/bons-commande');
const { pageImages } = require('./fenetres/images');
const { pageAbonnes } = require('./fenetres/abonnes');
const { pageCampagnes } = require('./fenetres/campagnes');
const { pageStatistiques } = require('./fenetres/statistiques');
const { pagePhotos, pagePhotoApercu } = require('./fenetres/photos');
const { pagePromo } = require('./fenetres/promo');
const { pagePromoEditeur } = require('./fenetres/promo-editeur');
const { pageCadre } = require('./fenetres/cadre');
const { pageDepenses } = require('./fenetres/depenses');
const { pageRemboursements } = require('./fenetres/remboursements');
const { pageImpot } = require('./fenetres/impot');
const { pageComptabilite } = require('./fenetres/comptabilite');
const { pageLivre } = require('./fenetres/livre');
const { pageVehicules } = require('./fenetres/vehicules');
const { pageCalendrier } = require('./fenetres/calendrier');
const { pageBoite } = require('./fenetres/boite');
const { pageImagesBoutique } = require('./fenetres/images-boutique');   // (2026-11-28) les images de la boutique
const { pageOccasions } = require('./fenetres/occasions');   // (2026-11-28) les thèmes d'occasion
const { pageGrandesOccasions } = require('./fenetres/grandes-occasions');   // (2026-11-28) les grandes occasions
const { pageReglages } = require('./fenetres/reglages');
const { pageRappels } = require('./fenetres/rappels');
const { pageObjectifs } = require('./fenetres/objectifs');
const { pageEmployes } = require('./fenetres/employes');
const { pageRelance } = require('./fenetres/relance');
const { pageFermeture } = require('./fenetres/fermeture');
const { pageTresorerie } = require('./fenetres/tresorerie');
const { pagePrevision } = require('./fenetres/prevision');
const { pageDemarque } = require('./fenetres/demarque');
const { pageAssistante } = require('./fenetres/assistante');
const { pageFiabilite } = require('./fenetres/fiabilite');
const { pageAtelier } = require('./fenetres/atelier');
const { pageFibres } = require('./fenetres/fibres');
const { pageEncanRapports } = require('./fenetres/encan-rapports');
const { pageQuestions } = require('./fenetres/questions');
const { pageAnalyse } = require('./fenetres/analyse');
const { pageImport } = require('./fenetres/import');
const { pageImportPhotos } = require('./fenetres/import-photos');
const { pageSecondeVie } = require('./fenetres/secondevie');
const { pageLiens } = require('./fenetres/liens');
const { pageComptable } = require('./fenetres/comptable');
const { pageInactivite } = require('./fenetres/inactivite');
const { pageBanque } = require('./fenetres/banque');
const { pageFal } = require('./fenetres/fal');
const { pageHeures } = require('./fenetres/heures');
const { pageFooter } = require('./fenetres/footer');
const { pageApparence } = require('./fenetres/apparence');
const { pageMarque } = require('./fenetres/marque');
const { pageIcones } = require('./fenetres/icones');
const { pageTaxes } = require('./fenetres/taxes');
const { pageConformite } = require('./fenetres/conformite');
const { pageComptePaiement } = require('./fenetres/comptepaiement');
const { pagePaiementsConfig } = require('./fenetres/paiements-config');
const { pageClesConfig } = require('./fenetres/cles');
const { pageStudio } = require('./fenetres/studio');
const { pageExplorateur } = require('./fenetres/explorateur');
const { pageVisionneuse } = require('./fenetres/visionneuse');
const { pageLivraison } = require('./fenetres/livraison');
const { pageConfigRetours } = require('./fenetres/config-retours');
const { pageConfigCabine } = require('./fenetres/config-cabine');
const { pageConfigNavigation } = require('./fenetres/config-navigation');
const { pageTransporteurs } = require('./fenetres/transporteurs');
const { pageAutomations } = require('./fenetres/automations');
const { pageTelephonie } = require('./fenetres/telephonie');
const { pageModeles } = require('./fenetres/modeles');
const { pageGabarits } = require('./fenetres/gabarits');
const { pageLogotheque } = require('./fenetres/logotheque');
const { pageAnalytics } = require('./fenetres/analytics');
const { pageBd } = require('./fenetres/bd');
const { pageSynchro } = require('./fenetres/synchro');
const { pageAccueil } = require('./fenetres/accueil');
const { pageLancement } = require('./fenetres/lancement');
const { pagePages } = require('./fenetres/pages');
const { pageSecurite } = require('./fenetres/securite');
const { pageReglagesSecurite } = require('./fenetres/reglages-securite');
const { pageSociauxConfig } = require('./fenetres/sociaux-config');
const { pageChatConfig } = require('./fenetres/chat-config');
const { pageListeNoire } = require('./fenetres/listenoire');
const { pageProfil } = require('./fenetres/profil');
const { pageJournaux } = require('./fenetres/journaux');
const { pageVerrous } = require('./fenetres/verrous');
const { pageGenerations } = require('./fenetres/generations');
const { pagePresence } = require('./fenetres/presence');
const { pageGardien } = require('./fenetres/gardien');
const { pageNips } = require('./fenetres/nips');
const { pageMaintenance } = require('./fenetres/maintenance');
const { pageConnexion } = require('./fenetres/connexion');
const { pageMaj } = require('./fenetres/maj');
const { pageDeconnexion } = require('./fenetres/deconnexion');
const { MENU_EN, MENU_APP_EN, trMenu, origineMenu, pourLePanneau, trItems,
  menusAvecLangue } = require('./menu-langue');
/* ⚠⚠ LA LANGUE DES FENÊTRES SE POSE ICI, AVANT QUE LA PAGE NE SOIT BÂTIE. Les
   gabarits résolvent leurs textes À LA GÉNÉRATION (voir `src/langue/index.js`) :
   une fenêtre naît donc en anglais, au lieu de paraître en français puis de se
   redessiner — ce demi-instant est exactement ce qui trahit une application
   traduite après coup. */
const { poserLangue: poserLangueFenetres } = require('./langue');
const { pageIncidents } = require('./fenetres/incidents');
const { pageSauvegarde } = require('./fenetres/sauvegarde');
const { pageCollections } = require('./fenetres/collections');
const { pageFournisseurs } = require('./fenetres/fournisseurs');
const { pageRetours } = require('./fenetres/retours');
const { pageCommande } = require('./fenetres/commande');
const { pageAffichage } = require('./fenetres/affichage');
const { pageEncan } = require('./fenetres/encan');
const { pageEncanEcran } = require('./fenetres/encan-ecran');
const { pageCaisse } = require('./fenetres/caisse');
const { pageInventaire } = require('./fenetres/inventaire');
const { pageExpedition } = require('./fenetres/expedition');
const { pageTableau } = require('./fenetres/tableau');
const { pageCommandes } = require('./fenetres/commandes');
const { pageRetour } = require('./fenetres/retour');
const { pageRemboursement } = require('./fenetres/remboursement');
const { pageClient } = require('./fenetres/client');
const reglages = require('./reglages');
/* ══ LES NOTIFICATIONS DE RAPPELS (2026-10-02) — voir src/rappels-notif.js.
   Armees a l ouverture de session (le modele du menu, plus bas), puis toutes
   les 15 minutes ; par la porte du site, comme les fenetres. */
const rappelsNotif = require('./rappels-notif').creer({
  executerOp: (nom, args) => executerOpSite(nom, args, null),
  notifier: (titre, corps, options) => notifier(titre, corps, options),
  sessionOuverte: () => _sessionOuverte(),
  reglages,
});
/* Le reglage « Notifications de rappels », lu et change depuis la fenetre
   Rappels. Rend toujours l etat en vigueur. A la remise en marche, on
   verifie tout de suite. */
ipcMain.handle('rappels:notif', (e, v) => {
  if (v === true || v === false) {
    try { reglages.set('notifRappels', v); } catch (er) {}
    if (v) rappelsNotif.verifier().catch(() => {});
  }
  return rappelsNotif.actif();
});

// Dernier modèle reçu du site. Vide tant que la page n'a rien envoyé (site pas
// encore chargé, ou version du site antérieure à appbar.js).
let _modele = { menus: [], taille: 1.15, mode: 'haut', sombre: !!reglages.get('sombre') };

// ── ACTIONS DE L'APPLICATION ─────────────────────────────────────────────────
/* ⚠ UN SECOND ARGUMENT, FACULTATIF (2026-09-10, #64). La fenêtre de mise à jour
   porte DEUX écrans et a besoin de savoir lequel ouvrir, avec sa version et son
   décompte. Les huit autres appelants passent un seul nom et ne changent pas.
   ⚠ Étendre CE répartiteur plutôt qu ouvrir une seconde voie vers les fenêtres :
   deux chemins vers la même fenêtre finissent par diverger — c est écrit noir sur
   blanc pour `montrerAdministration`, et ça vaut ici aussi. */
const actionApp = (nom, arg) => {
  // les entrées traduites du menu natif (natif-deconnexion, natif-sombre, natif-regler:…) — mode natif seulement
  if (natifAllume() && /^natif-/.test(String(nom || ''))) { actionNatif(String(nom)); return; }
  const id = String(arg == null ? '' : arg);
  const wc = mainWindow && !mainWindow.isDestroyed() ? mainWindow.webContents : null;
  switch (nom) {
    /* (lot 5) LA BASCULE PRODUCTION ⇄ BOUTIQUE DE TEST. Vers le test : on demande d'abord au serveur si CE poste y
       entre (sa porte IP) — sinon l'application s'ouvrirait sur un renvoi vers la boutique. Puis on enregistre et on
       redémarre. */
    case 'env-test':
    case 'env-prod': {
      const versTest = nom === 'env-test';
      if (versTest === enTest()) break;
      const parent = mainWindow && !mainWindow.isDestroyed() ? mainWindow : null;
      const basculer = () => {
        if (fermetureBloquee()) { refuserFermeture(); return; }
        reglages.set('environnement', versTest ? 'test' : 'production');
        app.relaunch();
        quitterVraiment();
      };
      if (!versTest) {
        dialog.showMessageBox(parent, { type: 'question', title: TA('Boutique de test'), message: TA('Revenir à la production ?'),
          detail: TA('L’application redémarre sur la vraie boutique. Vous devrez vous reconnecter.'), buttons: [TA('Redémarrer'), TA('Annuler')], defaultId: 0, cancelId: 1, noLink: true })
          .then((r) => { if (r.response === 0) basculer(); }).catch(() => {});
        break;
      }
      const { net } = require('electron');
      net.fetch(APP_URL_TEST, { redirect: 'manual', headers: { 'X-Sandriza-App': APP_KEY }, cache: 'no-store' })
        .then((rep) => rep.status)
        .catch(() => 0)
        .then((st) => {
          if (st !== 200) {
            const pourquoi = (st >= 300 && st < 400) ? TA('Ce poste n’est pas autorisé : ajoutez son adresse IP dans Configuration › Base de données › Boutique de test — accès.')
              : TA('Le serveur de la boutique de test ne répond pas (code {0}). Vérifiez que admtest.sandriza.com est bien branché sur le service de test.', String(st || '—'));
            dialog.showMessageBox(parent, { type: 'warning', title: TA('Boutique de test'), message: TA('Impossible d’ouvrir la boutique de test'), detail: pourquoi, buttons: [TA('Fermer')], noLink: true }).catch(() => {});
            return;
          }
          return dialog.showMessageBox(parent, { type: 'question', title: TA('Boutique de test'), message: TA('Basculer vers la boutique de test ?'),
            detail: TA('L’application redémarrera sur la boutique de test. Une nouvelle connexion sera requise.'),
            buttons: [TA('Redémarrer sur le test'), TA('Annuler')], defaultId: 0, cancelId: 1, noLink: true })
            .then((r) => { if (r.response === 0) basculer(); });
        }).catch(() => {});
      break;
    }
    // Le bouton de la barre dessinée et l'entrée « Quitter » du menu passent tous
    // deux par ici : un seul garde couvre les deux.
    /* ⚠ `quitterVraiment()` ET NON `app.quit()` (2026-09-08) : depuis que le X
       cache, il faut poser `_szVraiQuit` — sinon le `close` de la fenêtre
       principale intercepterait ce quit-ci et se contenterait de la cacher.
       « Quitter » qui réduit l'application serait exactement le genre de
       mensonge qui fait chercher un processus dans le gestionnaire des tâches.
       Le refus pendant une mise à jour est dans `quitterVraiment`. */
    /* ⚠⚠ LE BASCULE DE LANGUE PASSE PAR LE MEME VERBE QUE L ECRAN DE CONNEXION
       (`appliquerLangue`) — pas une seconde implementation. Deux chemins pour
       le meme reglage finissent par ne plus faire la meme chose, et c est la
       lecon de ce depot sur les mecanismes reinventes. */
    case 'langue-fr':   appliquerLangue('fr'); break;
    case 'langue-en':   appliquerLangue('en'); break;
    case 'quit':        quitterVraiment(); break;
    case 'minimize':    if (mainWindow) mainWindow.minimize(); break;
    case 'reload':      if (wc) wc.reload(); break;
    case 'reload-hard': if (wc) wc.reloadIgnoringCache(); break;
    case 'devtools':    if (wc) wc.toggleDevTools(); break;
    case 'fullscreen':  if (mainWindow) mainWindow.setFullScreen(!mainWindow.isFullScreen()); break;
    case 'zoom-in':     if (wc) { wc.setZoomLevel(wc.getZoomLevel() + 0.5); setTimeout(reposerAncrees, 60); } break;
    case 'zoom-out':    if (wc) { wc.setZoomLevel(wc.getZoomLevel() - 0.5); setTimeout(reposerAncrees, 60); } break;
    case 'zoom-reset':  if (wc) { wc.setZoomLevel(0); setTimeout(reposerAncrees, 60); } break;
    case 'exports':     shell.openPath(EXPORT_DIR()); break;
    /* CHANGER LE DOSSIER DEPUIS LE MENU (2026-09-04). Le selecteur existait
       depuis longtemps, mais uniquement dans la fenetre Import / Export du
       catalogue : un ecran ou personne ne pense a aller pour regler un chemin.
       Sa demande : << aussi dans les configurations >>.
       ON PASSE PAR choisirDossierExports, la MEME fonction que l IPC - pas une
       copie. Elle refuse deja un dossier en lecture seule AVANT d enregistrer (un
       partage reseau se selectionne comme les autres et refuse le premier
       fichier), et elle garde le choix quand le dossier ne repond plus.
       ON DIT CE QUI S EST PASSE dans les trois cas. Un selecteur qui se ferme
       sans un mot laisse croire que rien n a ete retenu - sauf a l annulation, ou
       il n y a justement rien a dire. */
    case 'exports-choisir': {
      const parent = (mainWindow && !mainWindow.isDestroyed()) ? mainWindow : null;
      choisirDossierExports(parent).then((r) => {
        if (r && r.ok) {
          dialog.showMessageBox(parent, { type: "info", title: "Dossier des exports",
            message: "Les fichiers exportés sortiront maintenant ici :",
            detail: r.info.dir, buttons: ["Parfait"], noLink: true });
          return;
        }
        if (!r || r.motif === 'annule') return;          // il a ferme la boite
        const detail = (r.motif === 'lecture_seule')
          ? "Impossible d’écrire dans " + (r.chemin || "ce dossier") + "."
            + String.fromCharCode(10) + String.fromCharCode(10)
            + "Le dossier n’a PAS été changé — les exports continuent de sortir dans "
            + r.info.dir + ". Choisissez-en un autre, ou demandez les droits d’écriture"
            + " sur celui-là."
          : "Le dossier n’a pas pu être changé : " + (r.detail || "motif inconnu");
        dialog.showMessageBox(parent, { type: "warning", title: "Dossier des exports",
          message: "Le dossier n’a pas été changé", detail, buttons: ["Fermer"], noLink: true });
      });
      break;
    }
    case 'update-check': checkForUpdates(true); break;
    // le clic sur « Nouvelle version X disponible » (barre d état) : la version est connue, on propose tout de suite
    case 'update-install': if (_correctifPret && !_majVersionPrete && !_majVersionVue) { proposerCorrectif(); break; } if (_majVersionVue || _majVersionPrete) proposerInstallation(_majVersionPrete || _majVersionVue); else checkForUpdates(true); break;
    case 'about':       ouvrirApropos(); break;
    case 'imprimantes': ouvrirImprimantes(); break;
    /* Le CADRE natif : la barre laterale et la zone d ancrage, dessinees par la
       coquille. Il n a pas encore remplace la fenetre principale — il le DIT a
       l ecran, et c est en le regardant qu on decide de la bascule. */
    case 'cadre':
      ouvrirNative('cadre', TF('Cadre de l administration'), () => pageCadre(),
        { width: 1180, height: 760, minWidth: 900, minHeight: 560 });
      break;
    /* ⚠ Les quatre onglets de Configuration natifs ne s'ouvrent PLUS ici :
       ils sont passés au flux d'ancrage (voir la liste des ecrans ancrables
       plus bas), a la demande du 2026-08-10 — « fais attention de creer les
       fenetres en mode ancrable ». */
    case 'fournisseur-nouveau':
      ouvrirNative('fournisseur', TF('Nouveau fournisseur'), () => pageFournisseur(''), { width: 1120, height: 680, minHeight: 460 });
      break;
    case 'collection-nouvelle':
      ouvrirNative('collection', TF('Nouvelle collection'), () => pageCollection(''), { width: 1120, height: 700, minHeight: 480 });
      break;
    case 'produit-nouveau':
      ouvrirNative('produit', TF('Nouveau produit'), () => pageProduit(''), { width: 980, height: 860, minHeight: 520 });
      break;
    // ⚠ L AFFICHAGE CLIENT EST FAIT POUR ÊTRE POSÉ SUR UN SECOND ÉCRAN, face à la
    // cliente. D'où une fenêtre plus grande et une hauteur minimale généreuse : le
    // total doit rester lisible à un mètre, et c'est le bloc du bas qu'on lit.
    /* ⚠ LA CAISSE EST LA PLUS GRANDE DES FENETRES, et c est justifie : deux
       colonnes, une liste d articles qui grandit, et un ecran qui ne doit JAMAIS
       defiler pour atteindre son bouton d encaissement. 1180 px de large est le
       minimum ou les deux colonnes tiennent sans se serrer ; sous 1000 px la
       fenetre repasse d elle-meme en une colonne (voir sa feuille de style).
       ⚠ ELLE S OUVRE A COTE DE L ECRAN DU SITE, jamais a sa place : les deux
       coexistent le temps qu elle soit eprouvee en boutique. */
    // #37 : 'caisse' est désormais ANCRABLE — traité par le bloc d'ancrage
    // plus bas (dock:naviguer vers la section 'pos'), plus de fenêtre autonome.
    case 'affichage-client':
      ouvrirNative('pos-client', TF('Affichage client'), () => pageAffichage(),
        { width: 1000, height: 720, minWidth: 620, minHeight: 480 });
      break;
    // (2026-10-25, lot 4) Les rapports d'encan : une séance par direct, et la comparaison entre séances.
    // (8.28.0) Les questions posées sur les fiches : répondre, publier, masquer.
    case 'questions': _ouvrirAncre('questions'); break;
    // (8.29.0) L'analyse des produits : une fenêtre, deux portes (l'onglet ouvert d'abord).
    // (8.29.0) La seconde vie : les reprises de vêtements et les réglages des deux sections.
    case 'secondevie': _ouvrirAncre('secondevie'); break;
    case 'reappro': _ouvrirAncre('reappro'); break;
    // (8.33.0) L'import de produits depuis le site d'un fournisseur.
    case 'import-fournisseur': _ouvrirAncre('import-fournisseur'); break;
    case 'import-photos': _ouvrirAncre('import-photos'); break;
    case 'rentabilite': _ouvrirAncre('rentabilite'); break;
    /* (2026-11-22, sa capture : « quand on entre dans Rapport d'encan, plus moyen de sortir ») Ancrés, les rapports
       remplaçaient la console de l'encan dans la fenêtre principale. Ils s'ouvrent dans LEUR fenêtre : la console reste. */
    case 'encan-rapports': ouvrirNative('encan-rapports', TF('Rapports d’encan'), () => pageEncanRapports(''), { width: 1200, height: 820, minWidth: 820, minHeight: 560 }); break;
    // (2026-10-20) L'encan en direct : la console de l'animatrice (l'écran filmé s'ouvre depuis elle).
    case 'encan': _ouvrirAncre('encan'); break;
    /* ⚠⚠ (2026-11-22, « gros bug : Tableau de bord ouvre les attributs de vêtement ») CES CAS VIVENT ICI, AVANT le
       groupe des écrans ancrables qui suit — un `case` posé AU MILIEU d'une liste de `case` qui tombent les uns dans
       les autres capture TOUS ceux qui le précèdent : Tableau de bord, Inventaire, Commandes, Produits… ouvraient les
       attributs. Ne jamais insérer de bloc à l'intérieur d'une telle liste. */
    /* (2026-11-22) Configuration › Produit : chaque attribut dans SA fenêtre, sans onglets (pageInvMeta('seul:…')). */
    case 'attr-sizes': case 'attr-genres': case 'attr-ageGroups': case 'attr-styles': case 'attr-colors':
    case 'attr-labels': case 'attr-categories': case 'attr-reachat': {
      const t = nom.slice(5);
      ouvrirNative('invmeta-' + t, TF('Attributs produits'), () => pageInvMeta('seul:' + t), { width: 980, height: 720, minWidth: 720, minHeight: 520 });
      break;
    }
    /* (2026-11-22) Configuration › Communications › Messagerie clients : la durée de conservation, sortie du module. */
    case 'messagerie-config':
      ouvrirNative('messagerie-config', TF('Configuration de la messagerie'), () => pageMessagerie('config'), { width: 640, height: 320, minWidth: 520, minHeight: 280 });
      break;
    /* ⚠ TOUS LES ECRANS ANCRABLES DU MENU PASSENT PAR LE FLUX D ANCRAGE
       (demande du 2026-08-09 : << si je passe par le menu, ca doit etre ancre,
       sauf si je l ai detache — l etat persiste par profil >>). On ne pose plus
       de fenetre separee ici : le site navigue vers la section hote
       (dock:naviguer) et rouvre ancre OU detache selon l etat de la PERSONNE,
       sans le changer. Deja detachee : on ramene sa fenetre. Une fenetre
       separee HERITEE d un ancien menu est ramenee plutot que doublee. */
    case 'expeditions': case 'caisse': case 'ramassages':   // #37 : désormais ancrables
    case 'tableau': case 'inventaire': case 'commandes': case 'produits':
    case 'factures': case 'clients': case 'collections': case 'fournisseurs':
    case 'retours': case 'codesbarres': case 'avis': case 'messagerie':
    case 'archives': case 'paiements': case 'cartescadeaux': case 'coupons':
    case 'promotions': case 'chat': case 'sociaux': case 'fidelisation':
    case 'liquidation':
    case 'catalogio':
    case 'invmeta':
    case 'newsletter':
    case 'publicite':
    case 'recommandations': case 'recherches': case 'abonnes': case 'journal':
    // Ancrable depuis 4.11.0, sur sa demande. Sa section hote cote site
    // n existe que pour porter la zone (voir _DOCKABLES dans admin.js).
    case 'transferts':
    // Bons de commande fournisseurs (2026-10-27) : meme cas, nee native.
    case 'bons-commande':
    // Images des produits (4.13.0) : meme cas, section hote seule cote site.
    case 'images':
    case 'campagnes': case 'statistiques': case 'photos': case 'promo':
    case 'depenses': case 'remboursements': case 'impot': case 'liens':
    case 'comptable': case 'bankrec': case 'fal-suivi': case 'compta':
    // Livre de comptes (#128 phase 2) : meme cas que <<compta>>, nee native,
    // sa section hote cote site n existe que pour porter la zone d ancrage.
    case 'livre':
    // Vehicules et deplacements (2026-10-02) : meme cas que <<livre>>, nee native,
    // sa section hote cote site (admin.js, _DOCKABLES) ne porte que la zone.
    case 'vehicules':
    // Rappels (2026-10-02) : meme cas, sa section hote cote site ne porte que la zone.
    case 'rappels':
    // Objectifs et défis (2026-11-20) : meme cas, section hote cote site sans autre corps que la zone.
    case 'objectifs':
    // Employés et paie (2026-11-22) : meme cas.
    case 'employes':
    case 'relance':
    case 'fermeture':
    case 'tresorerie':
    case 'prevision':
    case 'demarque':
    case 'assistante':
    case 'fiabilite':
    case 'config-infolettre': case 'config-fidelite': case 'config-relance': case 'config-secondevie': case 'config-tresorerie': case 'config-boite':
    // Calendrier (2026-11-18) : meme cas, ne natif ; sa section hote cote site ne porte que la zone.
    case 'calendrier':
    case 'boite':
    case 'images-boutique':
    case 'occasions':
    case 'grandes-occasions':
    case 'reglages':
    // Atelier de creation (2026-10-16) : meme cas, nee native.
    case 'atelier':
    // Analyses de fibres et etiquettes (2026-10-25) : meme cas, nee native.
    case 'fibres':
    case 'config-heures': case 'config-footer': case 'config-apparence':
    case 'config-marque': case 'config-icones': case 'config-taxes': case 'config-conformite':
    case 'compte-paiement':
    case 'config-paiements': case 'config-cles': case 'studio':
    case 'config-cabine':
    case 'config-livraison': case 'config-retours': case 'config-navigation': case 'config-carriers': case 'config-automations': case 'config-telephonie': case 'config-models': case 'config-gabarits': case 'config-logotheque': case 'config-analytics': case 'config-turso': case 'config-homepage': case 'config-launch': case 'pages': case 'securite': case 'reglages-securite': case 'sociaux-config': case 'chat-config': case 'listenoire': case 'profil': case 'journaux': case 'incidents': case 'sauvegarde': case 'gardien': case 'nips': case 'entreprise': {
      /* ⚠ Le parametre s appelle NOM — << action >> a plante en production
         (ReferenceError au premier clic de menu, 2026-08-09). */
      const _aA = ancrees.get(nom);
      if (_aA && _aA.fenetre && !_aA.fenetre.isDestroyed()) { _aA.fenetre.show(); _aA.fenetre.focus(); break; }
      const _avA = fenetresNatives.get(nom);
      if (_avA && !_avA.isDestroyed()) { _avA.show(); _avA.focus(); break; }
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.show(); mainWindow.focus();
        _naviguerModule(nom);
        break;
      }
      break;
    }
    /* ⚠ FENETRE A PART, PAS UN ECRAN DU DOCK (#35). Le chemin ancrable
       demande au SITE de naviguer vers une section du meme nom — or << verrous >>
       n existe pas cote site : c est un ecran ne natif, sans jumeau web. Passe
       par la, le clic de menu n aurait rien ouvert du tout.
       Il reste declare dans PAGES_ANCRABLES pour que le bouton << ancrer >>
       fonctionne si on le veut dans la fenetre principale — meme montage que
       l explorateur de photos. */
    /* ⚠⚠⚠ LA CORBEILLE EST UNE FENETRE A PART, ET ELLE ETAIT DANS LA MAUVAISE
       BRANCHE — LE BOUTON NE FAISAIT RIEN (#126, 2026-09-14).
       Elle etait rangee avec les ecrans ANCRABLES, qui font tous la meme chose :
       << dock:naviguer >> vers une section du SITE portant le meme nom. Or il
       n existe AUCUNE section << corbeille >> cote site — c est un ecran ne
       natif, sans jumeau web, exactement comme << verrous >> juste en dessous.
       Le message partait, le site ne trouvait rien, et le bouton restait muet.

       ⚠⚠ ET LE PIEGE ETAIT ECRIT, A TROIS LIGNES D ICI, DEPUIS #35 : << passe
       par la, le clic de menu n aurait rien ouvert du tout >>. Je l ai lu, j ai
       range la corbeille juste au-dessus, et je ne me suis pas demande si elle
       avait un jumeau. Il me l avait signale UNE PREMIERE FOIS (<< le menu
       corbeille ne marche pas >>) : j avais alors deplace le declencheur — du
       menu vers un bouton — sans jamais suivre le chemin jusqu au bout. On ne
       repare pas un bouton muet en changeant l endroit ou l on appuie.
       ➡ Un banc suit maintenant ce chemin : `banc-modules-ouvrables.js`. */
    case 'corbeille': _ouvrirAncre('corbeille'); break;   // (2026-11-18) ancré, comme les autres modules
    /* (2026-11-25) LA PUBLICATION : née native, sans section du site — donc PAS la branche « dock:naviguer » (clic muet,
       le piège de la corbeille). Ancrée comme les modules ; elle se détache. */
    case 'synchro': _ouvrirAncre('synchro'); break;
    /* ⚠ LES GÉNÉRATIONS (2026-10-18) : ni `dock:naviguer` (aucune section du site ne la porte — le clic serait
       muet, le piège de la corbeille), ni `ouvrirNative` (elle ne pourrait plus s'ancrer) : `_dockOuvrir`, le corps
       de dock:ouvrir. Ancrée, elle a besoin de la fenêtre principale à l'écran. */
    case 'generations': {
      if (etatAncrage('generations') !== 'detache' && mainWindow && !mainWindow.isDestroyed()) { mainWindow.show(); mainWindow.focus(); }
      _dockOuvrir('generations').catch(() => {});
      break;
    }
    case 'verrous': _ouvrirAncre('verrous'); break;   // (2026-11-18) ancré, comme les autres modules
    /* ⚠ FENETRE A PART, PAS UN ECRAN DU DOCK — meme montage que << Verrous >>,
       et pour la meme raison : aucune section << presence >> n existe cote site.
       ⚠ ELLE MONTRE LA FENETRE PRINCIPALE D ABORD quand elle est cachee. C est
       le point qui compte : cette entree est cliquee DEPUIS LE MENU DE L ICONE,
       donc typiquement alors que l application est reduite dans la zone de
       notification. Sans cela, la fenetre native s ouvrirait seule, orpheline,
       et refermer la ferait quitter l application par la porte de derriere.
       C est le meme raisonnement que la deconnexion depuis l icone (4.67.0). */
    /* ⚠ SA DEMANDE DU 2026-09-09 : « si je clique sur mode exclusif, une autre
       fenêtre native s'ouvre en détaché et me propose les options ». Elle porte
       un formulaire avec un sélecteur de date, et un formulaire n'a rien à
       faire dans un écran qui se réécrit tout seul : sa première version vivait
       dans « Personnel connecté », dont le rafraîchissement de 4 s refermait le
       sélecteur une seconde après le clic.
       ⚠ PETITE ET NON REDIMENSIONNABLE EN LARGEUR UTILE : c'est un formulaire de
       quatre champs, pas un tableau. Lui donner la taille d'un écran de liste
       ferait flotter quatre champs au milieu du vide. */
    /* ══ L ÉCRAN DE CONNEXION : UNE VUE, PAS UNE FENÊTRE (#57 puis #65) ════
       ⚠⚠ C ÉTAIT UNE FENÊTRE DÉTACHÉE JUSQU AU 2026-09-10, et sa capture a
       tranché : « je ne veux pas deux fenêtres mais une seule et intégrée dans
       l application comme avant ». Elle est maintenant une vue plein cadre dans
       la fenêtre principale — donc exactement la taille de l écran web qu elle
       remplace, et il n y a plus qu une fenêtre. Voir `connexionMontrer`.
       ⚠ Les tailles calculées (1180 × 900) sont devenues sans objet : la vue
       prend le cadre. Ce qui reste vrai, c est le CSS de la fenêtre — le panneau
       du formulaire défile si la hauteur ne suffit pas.
       ⚠ ET LE FILET N A PAS DISPARU, il a changé de forme : la vue ne s attache
       qu après `did-finish-load`, donc un échec de chargement laisse l écran web
       visible dessous au lieu de poser un rectangle vide par-dessus la seule
       porte d entrée. */
    case 'connexion': { connexionMontrer(); return; }
    /* (2026-11-19, sa décision : « ancré partout », les deux) « Mode usage exclusif » et les « Notes des mises à jour »
       s'ouvrent ANCRÉS dès qu'une session a posé sa zone d'ancrage. Sans zone (écran de connexion — les notes y sont
       permises, FENETRES_HORS_SESSION), la fenêtre à part reste le repli : un bouton ne doit jamais être muet. */
    case 'maintenance': {
      if (zoneAncrage) { _ouvrirAncre('maintenance'); break; }
      const _avM = fenetresNatives.get('maintenance');
      const _reuM = !!(_avM && !_avM.isDestroyed());
      const winM = ouvrirNative('maintenance', TF('Mode usage exclusif'), () => pageMaintenance(),
        { width: 640, height: 620, minWidth: 520, minHeight: 460 });
      /* ⚠ ON RELIT EN LA RAMENANT AU PREMIER PLAN : quelqu'un a pu lever le mode
         ailleurs pendant qu'elle était derrière. C'est le seul rafraîchissement
         de cette fenêtre, et il vient d'un geste — jamais d'une minuterie. */
      if (_reuM && winM && !winM.isDestroyed()) {
        winM.webContents.executeJavaScript('window.szRevenir && window.szRevenir()', true).catch(() => {});
      }
      break;
    }
    /* Le GARDIEN : fenetre a part de 7.5.0 a 7.8.x ; ANCRABLE depuis 7.9.0
       (2026-10-09, sa demande) — il est dans le bloc ancrable plus haut, avec
       sa section hote << gardien >> cote site. */
    case 'presence': _ouvrirAncre('presence'); break;   // (2026-11-18) ancré, comme les autres modules
    /* ⚠ `case 'veilleur'` EST PARTI LE 2026-09-09 avec sa fenêtre. Une action de
       menu qui ouvre un écran retiré ne « fait rien » — c'est le défaut MUET que
       ce fichier traque partout ailleurs. Voir le registre des fenêtres, plus
       haut, pour où sont passés les trois réglages qu'il portait. */
    case 'notes': {
      if (zoneAncrage) { _ouvrirAncre('notes'); break; }
      const _avN = fenetresNatives.get('notes');
      const _reuN = !!(_avN && !_avN.isDestroyed());
      const winN = ouvrirNative('notes', TF('Notes des mises à jour'), () => pageNotes(),
        { width: 760, height: 680, minWidth: 560, minHeight: 460 });
      if (_reuN && winN && !winN.isDestroyed()) {
        winN.webContents.executeJavaScript('window.szRevenir && window.szRevenir()', true).catch(() => {});
      }
      break;
    }
    // #37 : 'ramassages' et 'expeditions' sont désormais ANCRABLES — traités par
    // le bloc d'ancrage plus haut (dock:naviguer vers 'ramassages' / 'shipping').
    case 'about-copy':
      try { require('electron').clipboard.writeText(texteApropos()); } catch {}
      break;
    case 'print-test':
      if (wc) wc.print({ silent: true, printBackground: true }, (ok, why) => {
        const msg = ok ? 'Impression silencieuse envoyée à l’imprimante par défaut.'
                       : ('Échec de l’impression : ' + why);
        wc.executeJavaScript('console.log(' + JSON.stringify('[bureau] ' + msg) + ')').catch(() => {});
      });
      break;
    case 'sidebar-toggle':
      if (wc) wc.executeJavaScript("localStorage.getItem('elg_hide_admin_sidebar')==='1'", true)
        .then((masquee) => toggleSidebar(!masquee)).catch(() => {});
      break;
    /* ⚠ ON DIT CE QUI S'EST PASSÉ. Une bascule muette est exactement le défaut
       qu'on vient de corriger : la coche du menu se relit déjà toute seule, mais
       elle ne peut pas expliquer un ÉCHEC — elle se contenterait de rester au
       même endroit, ce qui se lit comme « le clic n'a rien fait ». */
    /* ⚠⚠ L INTERRUPTEUR DU CADRE NATIF. Il se lit AU DEMARRAGE — les deux vues
       naissent avec la fenetre —, donc le changer demande un redemarrage. On le
       fait tout de suite plutot que de laisser croire que c est pris en compte :
       un reglage qui n agit qu au prochain lancement, sans le dire, se lit comme
       un bouton qui ne fait rien.
       ⚠ ET C EST UN ALLER-RETOUR, pas un aller simple : la meme entree l eteint.
       ⚠⚠⚠ MAIS CETTE PHRASE A LONGTEMPS DIT << C EST CE QUI REND L ESSAI SANS
       RISQUE >>, ET C ETAIT FAUX. Le cadre RECOUVRE la page du site — or c est
       elle qui dessine le menu ou vit cette entree. Si la barre du cadre ne
       vient pas (le modele tarde, la session n est pas ouverte), il ne reste ni
       administration NI moyen de revenir. C est exactement ce qui est arrive le
       2026-09-12, et c est pour ca que personne n a ose refaire l essai depuis.
       ➡ UNE PORTE DE SORTIE QUI PASSE PAR LA PIECE QU ON VEUT QUITTER N EN EST
         PAS UNE.
       ⚠ L ESSAI EST SANS RISQUE DEPUIS LE 2026-09-13, ET PAS GRACE A CETTE
       ENTREE : le cadre porte son PROPRE bouton << Revenir au mode classique >>
       (voir `cadre:eteindre`), qui ne depend d aucun menu. */
    case 'cadre-bascule': {
      const _cn = !cadreNatifAllume();
      reglages.set('cadreNatif', _cn);
      // natif imposé (9.3.0) : éteindre = sortie de secours ; rallumer = la retirer
      try { if (!enTest()) reglages.set('natifSecours', !_cn); } catch (e) {}
      try {
        app.relaunch();
        app.exit(0);
      } catch (e) {
        /* Si le redemarrage echoue, le reglage est POSE quand meme : il prendra
           au prochain lancement. On le dit, plutot que de le taire. */
        if (wc) {
          wc.executeJavaScript('window.Toast && Toast.show('
            + JSON.stringify((_cn ? 'Cadre natif activé' : 'Cadre natif désactivé')
                + ' — fermez et rouvrez l’application pour voir le changement.')
            + ",'warning',9000)", true).catch(() => {});
        }
      }
      break;
    }
    case 'autolaunch-toggle': {
      const _al = autoLaunchPoser(!autoLaunchEtat());
      const _alMsg = _al.ok
        ? (_al.actif ? 'L\u2019application d\u00e9marrera avec Windows.'
                     : 'L\u2019application ne d\u00e9marrera plus avec Windows.')
        : ('Impossible de r\u00e9gler le d\u00e9marrage avec Windows'
            + (_al.detail ? ' \u2014 ' + _al.detail : '.'));
      if (wc) {
        wc.executeJavaScript('window.Toast && Toast.show('
          + JSON.stringify(_alMsg) + ',' + JSON.stringify(_al.ok ? 'success' : 'error')
          + ',7000);', true).catch(() => {});
      }
      break;
    }
    /* ⚠⚠ L'INTERRUPTEUR DE LA VEILLE (2026-09-09). Il vivait dans l'écran
       « Veilleur de commandes », retiré ce jour-là sur sa demande. Il ne pouvait
       PAS descendre dans le menu de l'icône : décocher retire l'icône, donc le
       menu par lequel on serait venu recocher. Sa place est dans un menu qui
       existe toujours.
       ⚠ ON RÉPOND SUR CE QUI EST OBSERVABLE, PAS SUR CE QU'ON A DEMANDÉ. La pose
       de l'icône peut échouer (image absente, zone de notification refusée) : on
       relit donc `trayVeille` après coup et le message dit l'état RÉEL. Un
       « veille activée » sur une icône absente est exactement le mensonge que
       4.67.0 s'est donné du mal à éliminer côté écran.
       ⚠ C'EST LE SEUL CHEMIN MAINTENANT : `veilleur:avecApp` est parti avec
       l'écran, et il n'y a donc plus deux façons d'écrire ce réglage. */
    case 'veille-toggle': {
      const _vOn = !(reglages.get('veilleurAvecApp') !== false);
      const _vReel = _veillePoser(_vOn);
      const _vMsg = _vOn
        ? (_vReel
            ? 'Veille des commandes activée — l’icône est dans la zone de notification.'
            : 'La veille n’a pas pu poser son icône : elle reste inactive, et le bouton X quitte l’application.')
        : 'Veille des commandes arrêtée — plus d’icône, et le bouton X quitte l’application.';
      if (wc) {
        wc.executeJavaScript('window.Toast && Toast.show('
          + JSON.stringify(_vMsg) + ',' + JSON.stringify(_vOn && !_vReel ? 'error' : 'success')
          + ',8000);', true).catch(() => {});
      }
      break;
    }
    default:
      if (nom.indexOf('dock:') === 0) {
        const mode = nom.slice(5);
        if (['haut', 'gauche', 'droite', 'fenetre'].includes(mode)) { poserReglage('menuMode', mode); }
        break;
      }
      if (nom.indexOf('taille:') === 0) {
        const op = nom.slice(7);
        const a = reglages.get('menuTaille');
        poserReglage('menuTaille', op === '0' ? reglages.DEFAUTS.menuTaille : op === '+' ? a + 0.1 : a - 0.1);
        break;
      }
      break;
  }
};

// Un réglage change ⇒ il faut le dire AU SITE, qui est celui qui dessine.
// Sans cet avis, changer l'ancrage depuis la fenêtre détachée ne se verrait
// qu'au prochain rechargement de la page.
const poserReglage = (cle, valeur) => {
  reglages.set(cle, valeur);
  const wc = mainWindow && !mainWindow.isDestroyed() ? mainWindow.webContents : null;
  if (wc) wc.send('menu:reglages', reglages.lire());
  versCadre('menu:reglages', reglages.lire());
  appliquerModeMenu();
};

ipcMain.handle('menu:action', (e, nom) => { _traceMenu('menu:action ' + String(nom || '') + (_estCadre(e) ? ' (barre du cadre)' : '')); actionApp(String(nom || '')); return true; });
/* (2026-12-02, « tous les clics dans le menu ne font rien ») LA TRACE DES MENUS en mode natif : chaque demande, au journal. */
const _estCadre = (e) => { try { return !!(_vivant(vueCadre) && e.sender === vueCadre.webContents); } catch (er) { return false; } };
const _traceMenu = (m) => { try { if (natifAllume()) cnxDire('menu : ' + m); } catch (e) {} };

// ── LIEN DE RETOUR VERS LES JOURNAUX (#7 7b-2c) ──────────────────────────────
// Une fenêtre (Recherches, Téléphonie, Liens) demande d'ouvrir le module Journaux
// sur un onglet. Ouverture FRAÎCHE : la carte lit `_journauxOnglet`. DÉJÀ ouverte
// (dock ou détachée) : on lui envoie `szAllerOnglet`. Onglet réduit aux lettres —
// aucune donnée n'entre dans le code exécuté.
const _ONGLETS_JOURNAUX = ['recherche', 'acces', 'automatisations', 'impressions', 'sms', 'appels', 'comptable', 'recherches', 'jserreurs'];
ipcMain.handle('journaux:ouvrir', (e, onglet) => {
  const t = _ONGLETS_JOURNAUX.indexOf(String(onglet || '').toLowerCase()) >= 0 ? String(onglet).toLowerCase() : '';
  _journauxOnglet = t;
  actionApp('journaux');
  setTimeout(() => {
    try {
      const a = ancrees.get('journaux');
      const wc = a ? (a.fenetre && !a.fenetre.isDestroyed() ? a.fenetre.webContents : (a.view && a.view.webContents)) : null;
      if (wc && t) wc.executeJavaScript("window.szAllerOnglet && window.szAllerOnglet('" + t + "')", true).catch(() => {});
    } catch (_) {}
    _journauxOnglet = '';   // ne pas laisser fuiter vers une prochaine ouverture par le menu
  }, 400);
  return true;
});

/* ── OUVRIR UN AUTRE MODULE DEPUIS UNE FENETRE (#35) ──────────────────────────
   Le bouton « Verrous » des Journaux mene a l ecran qui en est sorti. Une
   fenetre ne choisit pas ce qu elle ouvre : elle nomme, et le principal
   verifie ce nom contre une LISTE BLANCHE avant de le passer a actionApp.
   Sans ce filtre, n importe quel nom traverserait le pont vers la commande
   d ouverture d ecran. */
// ⚠ 'config-logotheque' EST DANS CETTE LISTE DEPUIS QUE L EDITEUR VISUEL EST
// NATIF : c est la SEULE porte d import d une image, et l editeur doit pouvoir
// l ouvrir. Sans elle, son bouton << Importer >> serait muet — et un bouton
// muet se lit comme une fonction cassee, pas comme une fonction absente.
/* ⚠ 'corbeille' Y EST DEPUIS LE 2026-09-14, ET C EST SA SEULE PORTE. Il a
   demande de retirer l entree de menu : << met pas un lien dans les menu pour
   la corbeille, juste mettre un petit bouton dans la page des commande
   directement >>. La corbeille s ouvre donc UNIQUEMENT depuis la fenetre
   Commandes, par ce canal — c est la bonne place : on la cherche au moment ou
   l on vient de comprendre qu on a supprime la mauvaise ligne, sans quitter des
   yeux l ecran d ou l on vient. */
/* ⚠ 'depenses' et 'vehicules' (2026-10-02) : chacune ouvre l autre — les depenses
   de vehicule se SAISISSENT dans Depenses et se REPARTISSENT dans Vehicules.
   Les deux ont leur section hote cote site : le chemin d ancrage les trouve. */
/* ⚠ Les modules qu un RAPPEL peut ouvrir (bouton « Ouvrir » de la fenetre
   Rappels, 2026-10-02) : les cles de `Rappels.MODULES` du site. */
/* Ouvre un module ANCRÉ sans section hôte côté site (le chemin de « Générations ») : la fenêtre principale d'abord. */
/* ══ OUVRIR UN MODULE ANCRABLE, EN MODE NATIF COMME EN CLASSIQUE (2026-12-02, sa capture de l'essai : « les menus du volet
   latéral, quand on clique on reste toujours sur le tableau de bord ») ══
   En classique, la coquille envoie `dock:naviguer` à la PAGE DU SITE, qui va à la section hôte, laquelle redemande sa vue
   (dock:ouvrir). En NATIF IL N'Y A PLUS DE PAGE DU SITE : le message partait vers la vue du cadre, que personne n'écoute —
   chaque entrée de menu était MUETTE. Les clics DANS le tableau de bord marchaient parce qu'ils ouvrent la vue directement.
   ➡ En natif, on ouvre la vue ancrée soi-même (_dockOuvrir) ; toutes les clés de cette branche ont leur page dans
   PAGES_ANCRABLES (relevé : 111 sur 111). */
const _naviguerModule = (nom) => {
  const c = String(nom || '');
  try {
    if (natifAllume() && PAGES_ANCRABLES()[c]) { _traceMenu('ouverture native de « ' + c + ' »'); _ouvrirAncre(c); return; }
  } catch (e) {}
  try { cadreWC().send('dock:naviguer', c); } catch (e) {}
};
const _ouvrirAncre = (cle) => {
  if (mainWindow && !mainWindow.isDestroyed()) { try { if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.show(); mainWindow.focus(); } catch (e) {} }
  _dockOuvrir(cle).catch(() => {});
};
const _MODULES_OUVRABLES = ['generations', 'verrous', 'journaux', 'securite', 'incidents', 'config-logotheque', 'corbeille', 'depenses', 'vehicules',
  'rappels', 'impot', 'bankrec', 'livre', 'compta', 'factures', 'inventaire', 'commandes',
  // Configuration > NIP (2026-10-19) : ses liens (Atelier, mode usage exclusif) et le lien des anciens emplacements vers elle.
  'nips', 'atelier', 'maintenance', 'entreprise',
  // Analyses de fibres (2026-10-25) : un rappel ou un lien peut l ouvrir ; elle-meme ouvre « impot » (le numero CA).
  'fibres',
  // Les rapports d encan (2026-10-25) : la console de l encan les ouvre (bouton « Rapports »).
  'encan-rapports',
  // Bons de commande fournisseurs (2026-10-27) : le bouton « Commander » de l Inventaire (Reapprovisionnement) les ouvre.
  'bons-commande',
  // Le calendrier (2026-11-18) : un evenement ouvre le module qui le porte.
  'calendrier', 'ramassages', 'produits', 'reglages',
  // Produits (Épuré, 2026-11-18) : « Importer d’un fournisseur », comme dans la maquette.
  'import-fournisseur',
  // (2026-12-07) L importation de photos : dépôt, analyse et regroupement d une séance photo.
  'import-photos',
  // Les onglets de l Infolettre (2026-11-22) : Abonnes, Campagnes et chaines, Relance, ouverts depuis elle.
  'abonnes', 'campagnes', 'relance',
  // Les grandes occasions (2026-11-28) : « Changer les dates » ouvre les Thèmes d occasion ; l annonce ouvre les Campagnes.
  'occasions', 'grandes-occasions'];
ipcMain.handle('module:ouvrir', (e, nom) => {
  const n = String(nom || '').toLowerCase();
  if (_MODULES_OUVRABLES.indexOf(n) < 0) return false;
  actionApp(n);
  return true;
});

// ══ FENÊTRES DE TRAVAIL — RETIRÉES LE 2026-08-19 (étape 3/4 du « tout natif ») ══
// ⚠⚠ NE PAS LES REMETTRE. Ce bloc portait `ipcMain.handle('fenetre:ouvrir')` et
// la carte `fenetresTravail` : une fenêtre qui chargeait `adm.sandriza.com` avec
// le marqueur `?szwin=1`, et où la barre de menu du site se reconnaissait pour
// masquer son décor. Autrement dit — une PAGE WEB DÉGUISÉE EN FENÊTRE.
//
// ⚠ POURQUOI C'ÉTAIT LE RETRAIT QUI TIENT LA PROMESSE. Tant que ce mécanisme
// existait, une entrée de menu posée sans `app:` refabriquait cette page web
// SANS QUE RIEN NE LE SIGNALE : à l'œil, une fenêtre ; en vérité, le site
// entier téléchargé pour un formulaire. C'est exactement ce qui a coûté des
// heures avec les DEUX entrées « Imprimantes » (2026-08-08) : les deux portaient
// le même nom, l'une ouvrait la fenêtre native, l'autre cette coquille web — et
// l'on croyait la fenêtre native cassée alors qu'elle n'était jamais ouverte.
//
// ⚠ CE QUI L'A REMPLACÉ, ET QUI EXISTAIT DÉJÀ : les quatre dernières entrées qui
// s'en servaient — Nouveau produit, Nouvelle collection, Nouveau fournisseur,
// Imprimantes — ont toutes leur `app:` et leur `case` dans `actionApp`
// (`produit-nouveau`, `collection-nouvelle`, `fournisseur-nouveau`,
// `imprimantes`), en `minApp` 1.6.0 à 1.8.0. On est à 3.55.0 : aucun poste en
// service ne tombait encore sur le repli.
//
// ⚠ `preload.js` n'expose plus `ouvrirFenetre`, et `verifier.ps1` (étape 1g)
// REFUSE désormais toute réapparition de `szwin`, de `ouvrirFenetre` ou d'un
// `fenetre:` dans le modèle de menu — la porte ne peut plus se réouvrir en
// silence, ce qui était le seul vrai risque de ce mécanisme.
//
// Les VRAIES fenêtres, elles, passent par `ouvrirNative(...)` : du HTML écrit
// ici, sans session de site ni module à télécharger.
ipcMain.handle('menu:reglages', () => reglages.lire());
ipcMain.handle('menu:set', (e, cle, valeur) => {
  if (cle === 'menuMode' || cle === 'menuTaille') { poserReglage(cle, valeur); }
  /* « PLUS TARD » À LA CLÉ D IDENTIFICATION, RETENU PAR POSTE (2026-10-19). Sa demande :
     plusieurs clés, une par poste — le refus d un poste ne doit pas valoir pour l autre,
     donc il vit ICI (reglages.json du poste), pas dans le compte. { staffId: dateISO },
     vingt au plus ; staff.js le fait expirer après 30 jours. Rien de secret. */
  if (cle === 'cleRefus') {
    const o = {};
    if (valeur && typeof valeur === 'object' && !Array.isArray(valeur)) {
      Object.keys(valeur).slice(-20).forEach((k) => {
        const v = String(valeur[k] || '');
        if (/^[\w.@-]{1,80}$/.test(k) && !isNaN(Date.parse(v))) o[k] = v.slice(0, 40);
      });
    }
    reglages.set('cleRefus', o);
  }
  /* ⚠ LE JEU DE COULEURS S APPLIQUE TOUT DE SUITE, PARTOUT (#26). Sans
     `appliquerThemePartout`, il ne se verrait qu au prochain chargement de
     chaque fenetre — donc jamais sur celles deja ouvertes, et l on croirait
     que le reglage ne marche pas. C est exactement le defaut de l ancien. */
  /* (2026-11-18, relooking) LA DENSITÉ : même chemin que le jeu de couleurs — enregistrée pour le poste,
     appliquée TOUT DE SUITE à toutes les fenêtres ouvertes. */
  if (cle === 'densite') {
    reglages.set('densite', valeur === 'compacte' ? 'compacte' : 'confortable');
    appliquerThemePartout();
    const wcD = mainWindow && !mainWindow.isDestroyed() ? mainWindow.webContents : null;
    if (wcD) { appliquerTheme(wcD); wcD.send('menu:reglages', reglages.lire()); }
    versCadre('menu:reglages', reglages.lire());
  }
  /* (2026-11-18) LE THÈME du look Épuré : même chemin que la densité — enregistré pour le poste, appliqué tout de suite. */
  if (cle === 'teinte') {
    reglages.set('teinte', require('./teintes').teinteValide(valeur));
    panneauSale = true;   // le panneau du menu se reconstruit avec le nouvel accent
    appliquerThemePartout();
    const wcT = mainWindow && !mainWindow.isDestroyed() ? mainWindow.webContents : null;
    if (wcT) { appliquerTheme(wcT); wcT.send('menu:reglages', reglages.lire()); }
    versCadre('menu:reglages', reglages.lire());
  }
  if (cle === 'themeCouleur') {
    const t = 'epure';   // (2026-11-18) le look est toujours Épuré : un ancien menu qui demanderait Lin n'y change rien
    reglages.set('themeCouleur', THEMES_CONNUS.indexOf(t) >= 0 ? t : 'defaut');
    appliquerThemePartout();
    const wc0 = mainWindow && !mainWindow.isDestroyed() ? mainWindow.webContents : null;
    if (wc0) { appliquerTheme(wc0); wc0.send('menu:reglages', reglages.lire()); }
    versCadre('menu:reglages', reglages.lire());
  }
  return reglages.lire();
});
// Le site pousse son modèle : on en tire les raccourcis et la fenêtre détachée.
/* LE PANNEAU FLOTTANT DU MENU (1.56.1). Quand un ecran est ANCRE, un panneau
   dessine dans la page passe DESSOUS la vue native. Le menu du SYSTEME
   (1.55.1) reglait la superposition mais imposait le theme de Windows et ne
   s ouvrait qu au clic (releve du 2026-08-09 : << je perds mon theme et je
   dois cliquer >>). Ici : une petite fenetre SANS CADRE de l application —
   le THEME DU SITE (cssRail), l ouverture au survol (montree SANS voler le
   focus, pour que le survol de la barre continue de fonctionner), au-dessus
   de tout puisque c est une fenetre. Clics par palette:action, comme la
   palette. Le survol tient le panneau ouvert ; le quitter (barre ET panneau)
   le referme en differe court. */
let panneauWin = null;
let panneauSurvole = false;
let panneauFermeT = null;
let panneauPret = false;    // la page (TOUS les menus) est chargee
let panneauSale = true;     // le modele a change depuis le dernier chargement
/* ⚠ (2026-11-20, sa capture : « quand ma souris sort du menu, le menu devrait se fermer ») La fermeture reposait sur deux
   annonces : la colonne du site (« la souris part », mais PAS si elle part vers la droite, réputée aller au panneau) et le
   panneau (« la souris me quitte », mais seulement s'il l'a d'abord RECUE). Une souris qui file sur le tableau de bord sans
   toucher le panneau ne déclenchait ni l'une ni l'autre : il restait ouvert. On regarde donc le CURSEUR lui-même tant que le
   panneau est visible : hors de la colonne d'origine ET hors du panneau deux relevés de suite (~0,3 s) → on ferme. */
let panneauGardeT = null, panneauGardeHors = 0;
const _panneauGardeArreter = () => { clearInterval(panneauGardeT); panneauGardeT = null; panneauGardeHors = 0; };
const _panneauGardeArmer = () => {
  _panneauGardeArreter();
  panneauGardeT = setInterval(() => {
    try {
      if (!panneauWin || panneauWin.isDestroyed() || !panneauWin.isVisible() || !mainWindow || mainWindow.isDestroyed()) { _panneauGardeArreter(); return; }
      const { screen } = require('electron');
      const c = screen.getCursorScreenPoint();
      const dans = (r, m) => c.x >= r.x - m && c.x <= r.x + r.width + m && c.y >= r.y - m && c.y <= r.y + r.height + m;
      const pb = panneauWin.getBounds(), cb = mainWindow.getContentBounds();
      let origine = null;
      /* ⚠ (2026-11-22, sa remarque : « tant que le curseur est dans la partie des menus de gauche, le menu reste ouvert »)
         En rail, l'origine était TOUTE la colonne, sur toute sa hauteur : le panneau ne se fermait jamais tant que le curseur
         restait à gauche. L'origine est maintenant la BANDE DU BOUTON qui l'a ouvert (sa hauteur, à la hauteur du panneau) :
         le chemin bouton → panneau reste couvert, le reste de la colonne referme. Survoler une autre rubrique ouvre la sienne. */
      const bande = Math.round(58 * (panneauPose.f || 1));
      if (panneauPose.mode === 'droite') origine = { x: cb.x, y: panneauPose.y - 6, width: Math.max(0, panneauPose.x - cb.x), height: bande };
      else if (panneauPose.mode === 'gauche') origine = { x: panneauPose.x, y: panneauPose.y - 6, width: Math.max(0, cb.x + cb.width - panneauPose.x), height: bande };
      else origine = { x: cb.x, y: cb.y, width: cb.width, height: Math.max(0, panneauPose.y - cb.y) };
      if (dans(pb, 6) || dans(origine, 4)) { panneauGardeHors = 0; return; }
      if (++panneauGardeHors >= 2) fermerPanneauMenu();
    } catch (e) {}
  }, 150);
};
const fermerPanneauMenu = () => {
  _panneauGardeArreter();
  clearTimeout(panneauFermeT); panneauFermeT = null; panneauSurvole = false;
  if (panneauWin && !panneauWin.isDestroyed()) { try { panneauWin.hide(); } catch {} }
};
const fermerPanneauBientot = () => {
  clearTimeout(panneauFermeT);
  panneauFermeT = setTimeout(() => { if (!panneauSurvole) fermerPanneauMenu(); }, 320);
};
/* ⚠ OU POSER LE PANNEAU. Il s ouvrait TOUJOURS sous le bouton — juste pour la
   barre du haut, faux partout ailleurs : en rail vertical il RECOUVRAIT le
   rail, et la poignee d ancrage, tout en bas, ouvrait son panneau HORS DE
   L ECRAN — on ne pouvait donc plus remettre le menu en haut (2026-08-09).
   La pose est retenue ici et appliquee quand la page a MESURE son contenu :
   avant, on ignore la largeur, donc on ne peut pas aligner un bord droit. */
let panneauPose = { mode: 'bas', x: 0, y: 0 };
let panneauContexte = '';

/* ══════════════════════════════════════════════════════════════════════════
   QUI A LE DROIT D OUVRIR UN PANNEAU DE MENU
   ═══════════════════════════════════════════════════════════════════════════
   ⚠⚠ LA PAGE PRINCIPALE, ET DÉSORMAIS LA VUE DE CONNEXION. Trois versions ont
   cherché comment donner un menu à l écran de connexion, et la réponse était
   dans ce fichier depuis la 1.56.1 — lisez le commentaire de `pagePanneau` :
   « quand un écran est ANCRÉ, un panneau dessiné dans la page passe DESSOUS la
   vue native ; et le menu du SYSTÈME imposait le thème de Windows et NE
   S OUVRAIT QU AU CLIC ». Les deux phrases décrivent mot pour mot les deux
   impasses de la 5.20.0 et de la 5.23.0.
   ⚠ RÉINVENTER UN MÉCANISME, C EST REPRENDRE L APPRENTISSAGE DE SES CAS
   LIMITES À ZÉRO — et les repayer un par un, en public. Le panneau flottant est
   une petite fenêtre de l application : elle passe au-dessus de la vue native,
   elle porte le thème du site, et elle s affiche SANS PRENDRE LE FOYER
   (`showInactive`) — c est précisément ce qui laisse le survol continuer à
   atteindre la barre, donc le passage d un menu à l autre à la souris.
   ⚠ LE FACTEUR DE ZOOM VIENT DE L EXPÉDITEUR, pas de la fenêtre principale : la
   vue de connexion a le sien. Prendre celui de la fenêtre poserait le panneau à
   côté du bouton dès que les deux diffèrent. */
const _peutOuvrirPanneau = (e) => {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  if (_deLaPrincipale(e)) return true;
  try { if (vueConnexion && e.sender === vueConnexion.webContents) return true; } catch (er) {}
  return false;
};

/* ⚠ LE BASCULE FR / EN VIT DANS `menu-langue.js`, PAS ICI — c est la leçon de
   la 5.28.0, ecrite en tete de ce fichier-la : un morceau de logique qu on ne
   peut pas eprouver sans lancer toute l application finit par n etre eprouve
   par personne. Ici on ne fait que lui donner la langue courante. */
const _menusLangue = () => {
  let l = 'fr';
  try { l = require('./langue').langueCourante(); } catch (e) {}
  return menusAvecLangue(_modele.menus || [], l);
};

/* (2026-11-19, sa capture : « le crochet ne se coche toujours pas ») « Plein écran » : c'est la COQUILLE qui sait si la fenêtre
   l'est (isFullScreen). La page devinait d'après la taille de l'écran, et le zoom de la fenêtre faussait la comparaison. La coche
   est donc posée ici, au moment de dessiner le panneau ; entrer ou sortir du plein écran marque le panneau à refaire. */
const _cocherEtatsFenetre = (menus) => {
  let pe = false; try { pe = !!(mainWindow && !mainWindow.isDestroyed() && mainWindow.isFullScreen()); } catch (e) {}
  const voir = (items) => (items || []).map((it) => {
    if (!it || typeof it !== 'object') return it;
    let r = it;
    if (it.app === 'fullscreen') r = Object.assign({}, it, { coche: pe });
    if (it.items) r = Object.assign({}, r, { items: voir(it.items) });
    if (it.sub) r = Object.assign({}, r, { sub: voir(it.sub) });
    return r;
  });
  return voir(menus);
};
ipcMain.on('menu:panneau', (e, label, x, y, ancrage) => {
  if (!_peutOuvrirPanneau(e)) return;
  /* ⚠⚠ ON RETROUVE LE MENU PAR SON INTITULÉ TRADUIT *OU* D ORIGINE, et ce
     second essai est né d une panne réelle (5.28.0). L écran de connexion
     affiche des intitulés traduits ; si sa barre et le panneau ne sont pas
     rafraîchis au même instant, l un demande « Affichage » quand l autre ne
     connaît plus que « View » — et le menu devient MUET. Le clic part, la
     coquille cherche, ne trouve rien, et ne dit rien.
     ⚠ LA VRAIE CORRECTION EST AILLEURS (la barre se refait maintenant au
     changement de langue). Celle-ci est le FILET : une désynchronisation ne
     doit pas se solder par un menu mort, parce qu un menu mort ne ressemble pas
     à sa cause et coûte un aller-retour complet pour être compris. */
  const _menus = _menusLangue();
  const _cherche = (x) => _menus.find((mm) => mm && mm.label === x);
  const _brut = String(label || '');
  let m = _cherche(_brut);
  if (!m) {
    /* ⚠⚠ LA RECHERCHE INVERSE COUVRE LES **DEUX** TABLES DEPUIS LE 2026-09-13.
       Elle ne lisait que MENU_EN — les quatorze entrées de l'écran de connexion.
       Or la barre du site affiche maintenant TOUS ses intitulés traduits : un
       clic sur « Shop » renvoyait « Shop », introuvable dans un modèle qui ne
       connaît que « Boutique ». Le menu se serait tu, exactement comme en
       5.28.0. `origineMenu` vit dans `menu-langue.js` pour être éprouvable. */
    const orig = origineMenu(_brut);
    if (orig !== _brut) m = _cherche(orig);
  }
  _traceMenu('panneau « ' + _brut + ' » ' + (m ? (m.items || []).length + ' entrée(s)' : 'INTROUVABLE parmi ' + _menus.map((x) => x && x.label).join(', ')) + ' @' + x + ',' + y + ' ' + ancrage);
  if (!m || !(m.items || []).length) return;
  clearTimeout(panneauFermeT); panneauFermeT = null; panneauSurvole = false;
  if (!panneauWin || panneauWin.isDestroyed()) {
    /* ⚠ TRANSPARENTE : chaque panneau (colonne et sous-menu) peint SON fond
       dans la page — la fenetre elle-meme n en a pas, sinon le fond
       << se poursuit >> derriere le sous-menu plus court que la colonne
       (releve du 2026-08-09). L ombre aussi vient de la page (hasShadow
       suivrait le rectangle de la fenetre, pas les boites). */
    panneauWin = new BrowserWindow({
      parent: mainWindow, frame: false, show: false, resizable: false, movable: false,
      skipTaskbar: true, hasShadow: false, minimizable: false, maximizable: false,
      transparent: true,
      width: 300, height: 200,
      webPreferences: {
        preload: path.join(__dirname, 'palette-preload.js'),
        contextIsolation: true, nodeIntegration: false, sandbox: true,
      },
    });
    panneauWin.on('closed', () => { panneauWin = null; panneauPret = false; panneauSale = true; });
    panneauSale = true;
  }
  let f = 1;
  try { f = e.sender.getZoomFactor() || 1; } catch (er) {}
  const cb = mainWindow.getContentBounds();
  const _mode = ['bas', 'droite', 'gauche'].indexOf(String(ancrage || 'bas')) >= 0
    ? String(ancrage || 'bas') : 'bas';
  panneauPose = {
    mode: _mode, f,
    x: Math.round(cb.x + (Number(x) || 0) * f),
    y: Math.round(cb.y + (Number(y) || 0) * f),
  };
  try {
    const _b = panneauWin.getBounds();
    panneauWin.setBounds({
      x: _mode === 'gauche' ? panneauPose.x - _b.width : panneauPose.x,
      y: panneauPose.y, width: _b.width, height: _b.height,
    });
  } catch {}
  // MEME TAILLE APPARENTE QUE LA BARRE : le panneau suit le zoom de la
  // fenetre principale (la feuille du site porte deja l echelle du menu —
  // aucun zoom ajoute dans la page, voir pagePanneau).
  const montrer = () => {
    try { panneauWin.webContents.setZoomFactor(f); } catch {}
    /* ⚠⚠⚠ LE PANNEAU NE CONNAÎT QUE LES INTITULÉS **TRADUITS**, et c'est le
       défaut que j'ai introduit le 2026-09-13 en traduisant le panneau.
       Sa page est bâtie avec `_trItems(…)` : en anglais, ses menus s'appellent
       « Shop », « Catalogue », « Accounting ». Or `label` est ce que la BARRE a
       envoyé — le nom d'ORIGINE, « Boutique ». On demandait donc à une page qui
       ne connaît que « Shop » de montrer « Boutique » : elle ne trouvait rien,
       et ne disait rien. Ses mots : « le menu ne marche pas en anglais, quand
       on clique rien ne se passe ».
       ➡ **TRADUIRE UN CÔTÉ D'UNE CORRESPONDANCE, C'EST LA ROMPRE.** La leçon
       était écrite vingt lignes plus haut (la panne de la 5.28.0) et je l'ai
       refaite en sens inverse : là-bas la barre parlait anglais et le modèle
       français ; ici le modèle parle anglais et la barre envoie du français.
       ⚠ ON NORMALISE EN DEUX TEMPS — vers l'origine, puis vers la langue du
       panneau — pour que ça tienne QUEL QUE SOIT ce que la barre envoie : le
       site envoie l'original, le cadre natif envoie ce qu'il affiche. */
    const _pourLePanneau = pourLePanneau(String(label || ''), _langueCourante());
    panneauWin.webContents.executeJavaScript(
      'window.montrer && window.montrer(' + JSON.stringify(_pourLePanneau) + ');', true).catch(() => {});
    try { panneauWin.showInactive(); } catch {}
    _panneauGardeArmer();
  };
  /* ⚠ LA PAGE (tous les menus) N EST CHARGEE QU UNE FOIS — la recharger a
     chaque survol etait le << lag >> releve le 2026-08-09. `montrer` ne fait
     ensuite que basculer l affichage. Rechargee seulement si le modele a
     change (menu:modele pose panneauSale). */
  /* ⚠⚠ LE CONTEXTE FAIT PARTIE DE LA PAGE MISE EN CACHE. Elle n'est bâtie
     qu'une fois ; si l'on change de langue, ou qu'on passe de l'écran de
     connexion à l'administration, la page gardée en mémoire n'est plus la
     bonne. Un cache dont la clé oublie un paramètre sert la mauvaise réponse
     sans jamais se plaindre — et ce défaut-là ne se voit qu'au deuxième
     usage, jamais au premier. */
  {
    const ctx = (vueConnexion && e.sender === vueConnexion.webContents ? 'cnx' : 'page')
      + '|' + _langueCourante();
    if (ctx !== panneauContexte) { panneauContexte = ctx; panneauSale = true; }
  }
  if (panneauSale || !panneauPret) {
    panneauSale = false; panneauPret = false;
    panneauWin.webContents.once('did-finish-load', () => { panneauPret = true; montrer(); });
    /* ⚠⚠ LE PANNEAU EST TRADUIT PARTOUT DEPUIS LE 2026-09-13 — sa demande, mot
       pour mot : « si je change la langue dans l'affichage le menu doit aussi
       être en anglais ».
       ⚠ IL NE L'ÉTAIT QU'À LA CONNEXION, et c'était écrit ici comme une limite
       assumée : « la traduction intégrale est le chantier gardé pour la fin ».
       Le chantier a eu lieu ; la limite n'a plus de raison d'être, et elle
       laissait un menu FRANÇAIS au-dessus d'écrans anglais.
       ⚠ `panneauSale` EST POSÉ PLUS BAS DÈS QUE LE CONTEXTE CHANGE : cette page
       est mise en cache et seulement RÉAFFICHÉE aux ouvertures suivantes. Sans
       ça, le premier panneau ouvert figerait sa langue pour toute la session —
       exactement le genre de défaut qu'on ne voit qu'en changeant de langue
       APRÈS avoir ouvert un menu. */
    panneauWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(pagePanneau({
      menus: _trItems(_cocherEtatsFenetre(_menusLangue())),
      cssRail: _modele.cssRail || '', sombre: !!_modele.sombre, theme: _themeCouleur(), teinte: _teinte(),
    })));
  } else {
    montrer();
  }
});
// Le site annonce que la souris a quitte la barre (ou qu on a clique ailleurs).
ipcMain.on('menu:panneau:fermer', (e) => {
  if (!_peutOuvrirPanneau(e)) return;
  fermerPanneauBientot();
});
// (2026-11-18, maquette) Le ✕ de l'en-tête du panneau Épuré : seul le panneau lui-même peut le demander.
ipcMain.on('panneau:fermer', (e) => {
  if (!panneauWin || panneauWin.isDestroyed() || e.sender !== panneauWin.webContents) return;
  /* (2026-11-20, sa capture : « le X des menus ne marche pas ») Le ✕ passait par fermerPanneauBientot, qui
     ne ferme QUE si la souris a quitté le panneau — or on clique le ✕ la souris DANS le panneau : rien ne
     se fermait jamais. Le ✕ est un ordre explicite : on ferme tout de suite. */
  clearTimeout(panneauFermeT);
  fermerPanneauMenu();
});
// Le panneau annonce sa taille reelle : la fenetre s ajuste, position gardee
// (bornee a l ecran — un panneau coupe par le bord ne se lit pas).
ipcMain.on('panneau:taille', (e, w, h) => {
  if (!panneauWin || panneauWin.isDestroyed() || e.sender !== panneauWin.webContents) return;
  try {
    // La page mesure en px CSS ; la fenetre, elle, vit en px physiques — le
    // facteur de zoom pose sur le panneau s applique donc ici aussi.
    const f = (mainWindow && !mainWindow.isDestroyed() && mainWindow.webContents.getZoomFactor()) || 1;
    const b = panneauWin.getBounds();
    const { screen } = require('electron');
    const wa = screen.getDisplayMatching(b).workArea;
    /* ⚠ BORNE = L ESPACE D ECRAN, jamais un chiffre en dur : le plafond de
       520 px tranchait le sous-menu ouvert (bord droit sans coins ronds,
       releve du 2026-08-09). Au pire, la fenetre glisse vers la gauche pour
       que tout tienne. */
    const W = Math.min(Math.max(170, Math.round((w || 260) * f)), wa.width - 16);
    /* ⚠ LE PANNEAU SE DEPLACE, IL NE SE COUPE PAS. La hauteur etait bornee a
       « ce qui tient SOUS le point d ouverture » : un menu ouvert en bas d un
       rail se reduisait donc a quelques pixels, ou sortait de l ecran. On lui
       laisse sa taille et on le remonte pour qu il tienne en entier. */
    const H = Math.min(Math.max(40, Math.round((h || 120) * f)), wa.height - 8);
    const xVoulu = panneauPose.mode === 'gauche' ? panneauPose.x - W : panneauPose.x;
    const X = Math.max(wa.x + 4, Math.min(xVoulu, wa.x + wa.width - W - 4));
    const Y = Math.max(wa.y + 4, Math.min(panneauPose.y, wa.y + wa.height - H - 4));
    panneauWin.setBounds({ x: X, y: Y, width: W, height: H });
  } catch {}
});
ipcMain.on('panneau:survol', (e, dedans) => {
  if (!panneauWin || panneauWin.isDestroyed() || e.sender !== panneauWin.webContents) return;
  panneauSurvole = !!dedans;
  if (dedans) { clearTimeout(panneauFermeT); panneauFermeT = null; }
  else fermerPanneauBientot();
});

/* LE THEME A L INSTANT (1.58.3) : la bascule jour/nuit du site arrivait par
   le battement du modele du menu — le menu se repeignait tout de suite, les
   fenetres natives 3 secondes plus tard (releve du 2026-08-09). Le site
   pousse maintenant le theme DES la bascule ; il est aussi RETENU (reglages)
   pour que les fenetres du prochain demarrage naissent du bon cote. */
ipcMain.on('theme:changer', (e, sombre) => {
  if (!_deLaPrincipale(e)) return;
  const v = !!sombre;
  if (v === !!_modele.sombre) return;
  _modele.sombre = v;
  try { reglages.set('sombre', v); } catch {}
  panneauSale = true;
  appliquerThemePartout();
});

// ── BANDE DES BOUTONS DE FENÊTRE (réduire / agrandir / fermer) — correctif #24 ──
// Depuis la 2.59.0, Windows dessine ces trois boutons dans un `titleBarOverlay`
// dont on avait FIGÉ le fond en sombre (#0e1522). Juste en thème sombre, faux en
// clair et surtout sur l'écran de CONNEXION, dont la barre a un autre fond : la
// bande y jurait. C'est désormais la page (appbar.js) qui envoie la couleur RÉELLE
// du bord droit de sa barre — là où sont les boutons — et celle de son texte.
// ⚠ `setTitleBarOverlay` n'existe QUE sur une fenêtre créée avec `titleBarOverlay`
// (la principale, Windows) : ailleurs c'est absent, d'où le garde. On n'accepte
// qu'une couleur hexadécimale : une valeur inattendue jetterait sinon Electron.
const _hexOuRien = (v) => {
  let s = String(v || '').trim();
  /* (2026-11-18) Une couleur CALCULÉE arrive en « rgb(r, g, b) » : on la convertit au lieu de la rejeter (le rejet
     peignait le gris de repli derrière _ □ ✕ — le rectangle de sa capture). Une couleur transparente reste refusée. */
  const m = s.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?\s*\)$/i);
  if (m) {
    if (m[4] !== undefined && parseFloat(m[4]) === 0) return '';
    s = '#' + [m[1], m[2], m[3]].map((x) => Math.max(0, Math.min(255, parseInt(x, 10))).toString(16).padStart(2, '0')).join('');
  }
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(s) ? s : '';
};
// (2026-11-18) Une fenêtre à part SANS CADRE envoie la couleur réellement peinte sous ses boutons (voile compris).
/* ⚠⚠ (2026-12-13, sa capture : bande _ □ ✕ NOIRE « au changement » de thème) Le préchargement lit la couleur du coin par
   expression régulière ; pendant le FONDU du thème, Chromium rend la couleur intermédiaire en « oklab(0.21 -0.01 -0.03) »
   (0 à 1, parfois négatif) → lue en 0-255, du NOIR ; et la fin du fondu ne touche pas au DOM : la bande restait noire.
   Le préchargement ne se corrige pas par correctif signé (il est corrigé pour la prochaine version complète) : la coquille
   RELIT donc elle-même la couleur dans la page — le navigateur la peint sur un canevas d'un pixel, on lit les octets sRGB,
   quelle que soit la notation — tout de suite, puis après la fin du fondu. */
const JS_COIN_BANDE = `(() => { try {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = (css) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = 'rgba(0,0,0,0)'; cx.fillStyle = String(css || '');
    cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const pile = document.elementsFromPoint(Math.max(0, innerWidth - 8), 8) || [];
  let c = [255, 255, 255];
  for (let i = pile.length - 1; i >= 0; i--) {
    const p = rgba(getComputedStyle(pile[i]).backgroundColor || '');
    if (!(p[3] > 0)) continue;
    c = c.map((v, k) => v * (1 - p[3]) + p[k] * p[3]);
  }
  const hex = '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  return [hex, (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) > 140 ? '#1f2533' : '#e8ecf2'];
} catch (e) { return null; } })()`;
const _bandePoser = (w, color, symbol) => {
  const c = _hexOuRien(color); if (!c) return;
  const o = { color: c, symbolColor: _hexOuRien(symbol) || '#1f2533', height: 44 };
  w._szBandeReelle = { o, sig: _bandeSig() };
  _overlay(w, o);
};
// Si la page ne répond pas, on garde la couleur envoyée par le préchargement (repli : l'ancien comportement).
const _bandeRelire = (w, repliC, repliS) => {
  const repli = () => { if (repliC && w && !w.isDestroyed()) _bandePoser(w, repliC, repliS); };
  try {
    if (!w || w.isDestroyed() || w.webContents.isDestroyed()) return;
    w.webContents.executeJavaScript(JS_COIN_BANDE, true).then((r) => {
      if (!w || w.isDestroyed()) return;
      if (Array.isArray(r)) _bandePoser(w, r[0], r[1]); else repli();
    }).catch(repli);
  } catch (_) { repli(); }
};
ipcMain.on('fenetre:bande', (e, color, symbol) => {
  try {
    const w = BrowserWindow.fromWebContents(e.sender);
    if (!w || w.isDestroyed() || !w._szWco || w === mainWindow) return;
    _bandeRelire(w, color, symbol);
    // Les fondus des fenêtres durent au plus ~0,3 s : une seconde lecture après coup rattrape la couleur d'arrivée.
    clearTimeout(w._szBandeRelT);
    w._szBandeRelT = setTimeout(() => _bandeRelire(w), 450);
  } catch (_) {}
});
ipcMain.on('chrome:titlebar', (e, color, symbol) => {
  try {
    if (!_deLaPrincipale(e)) return;
    if (typeof mainWindow.setTitleBarOverlay !== 'function') return;
    /* ⚠ (2026-11-20, ses deux captures : bande _ □ ✕ NOIRE sur la connexion, en plein écran puis après réduire/restaurer)
       Le site reste chargé SOUS la vue de connexion : chaque redimensionnement lui fait renvoyer la couleur de SA barre,
       qui écrasait celle de la connexion. Tant que la connexion est posée, c'est elle qui décide. */
    if (vueConnexion) { _bandeConnexion(); return; }
    _overlay(mainWindow, {
      color: _hexOuRien(color) || _fondTheme(),
      symbolColor: _hexOuRien(symbol) || '#e8edf5',
    });
  } catch (_) {}
});

ipcMain.handle('menu:modele', (e, m) => {
  if (m && typeof m === 'object' && Array.isArray(m.menus)) {
    /* ⚠⚠ LA TRACE D'ENTRÉE S'ARRÊTAIT AVANT LE SEUL MENU QU'IL VOIT.
       `_trace` (app.js) datait « voile LEVÉ » et « barre DESSINÉE » — deux
       événements de la PAGE. Or dans l'application, la barre de menus visible
       est celle que la COQUILLE peint à partir de ce modèle : entre « barre
       DESSINÉE » côté site et le menu réellement à l'écran, il y a un
       aller-retour vers ce processus, qui est occupé au démarrage. Ces
       millisecondes-là n'étaient mesurées par personne, et c'est très
       exactement l'intervalle qu'il décrit (« 2 ou 3 secondes plus tard »).
       On renvoie donc la marque DANS la page, pour qu'elle s'inscrive sur la
       MÊME ligne de temps que le reste — deux horloges séparées ne se
       comparent pas.
       ⚠ Signalé APRÈS le modèle appliqué et `buildMenu()`, pas avant : ce qui
       nous intéresse est l'instant où le menu EXISTE, pas celui où on a reçu
       de quoi le faire. */
    const _marquer = (quoi) => {
      try {
        if (!mainWindow || mainWindow.isDestroyed()) return;
        siteWC().executeJavaScript(
          'window._szTrace && window._szTrace(' + JSON.stringify(quoi) + ')', true
        ).catch(() => {});
      } catch {}
    };
    const sombreAvant = !!_modele.sombre;
    /* ⚠⚠ LE RÔLE AVANT / APRÈS, POUR RECONSTRUIRE LE MENU DE L'ICÔNE (2026-09-09).
       L'entrée « Personnel connecté… » dépend du rôle ; sans ceci, elle
       n'apparaîtrait qu'au prochain battement de la veille — jusqu'à 60 s après
       la connexion. L’administrateur général cliquerait sur l'icône, ne trouverait
       rien, et conclurait que ça ne marche pas. Le sens inverse compte autant : à
       la déconnexion, un menu qui propose encore ce pouvoir sur un poste où plus
       personne n'est connecté est le vrai défaut.
       ⚠ ON NE RECONSTRUIT QUE SI ÇA A CHANGÉ : ce modèle arrive souvent (thème,
       taille, ancrage), et reconstruire le menu de l'icône à chaque fois serait
       du travail pour rien — et c'est la règle de ce fichier depuis le
       clignotement de la barre du 2026-08-09. */
    const roleAvant = String(_modele.role || '') + '|' + (_modele.connecte ? '1' : '0');
    _modele = m;
    /* ⚠ ON RETIENT QUE CE LANCEMENT A SERVI, et on ne l'oublie jamais : c'est ce
       qui distingue « jamais connectée » de « déconnectée après usage ». Voir
       `_lancementAServi`. Posé ICI parce que c'est le seul endroit où l'état de
       session arrive dans ce processus. */
    if (_modele.connecte) _aServi = true;
    /* Les rappels s arment a l ouverture de session et se taisent a sa fermeture. */
    try { rappelsNotif.surSession(!!_modele.connecte); } catch (er) {}
    if (_modele.connecte) moteurDemarrageNatif().catch(() => {});   // mode natif : les travaux de fond reprennent (sans page)
    /* ⚠⚠ LE CADRE NATIF NE SURVIT PAS À UN CHANGEMENT DE PERSONNE (#142).
       `cadreNatif` vit dans `reglages` — donc DANS LA MACHINE, pas dans le
       compte —, et `partir()` le lit AVANT toute connexion. Ce qu'il a vécu :
       un usager tout neuf ouvre l'administration pour la première fois et tombe
       dans l'aperçu du cadre, la barre à moitié dessinée parce que le modèle
       n'était pas encore arrivé quand la page est née.
       ⚠⚠ ET IL NE POUVAIT PAS EN SORTIR PAR LE MENU : l'entrée qui bascule
       l'interrupteur est `role: 'superadmin'` (appbar.js · cadre-bascule). Une
       garde posée sur l'INTERRUPTEUR mais pas sur son EFFET n'est qu'un décor :
       elle empêche d'allumer, pas de subir. Il ne restait que la sortie de
       secours du cadre — qui est un RECOURS, pas un réglage.
       ➡ Dès qu'une session s'ouvre pour quelqu'un qui n'est pas
       administrateur général, l'aperçu se range et le poste revient au mode
       classique. L’administrateur général le rallume d'un clic ; l'autre n'avait
       aucun moyen de l'éteindre.
       ⚠ ON EXIGE `_modele.connecte` VRAI AVANT DE TRANCHER. `_estSuperAdmin()`
       est faux par défaut — la bonne valeur pour ce qu'il garde ailleurs, mais
       ici elle rangerait le cadre au premier modèle venu, AVANT même l'écran de
       connexion, et l'aperçu ne s'ouvrirait plus jamais. Hors session, on ne
       décide rien.
       ⚠ ON POSE LE RÉGLAGE AVANT DE RELANCER, comme `cadre:eteindre` : si la
       relance échoue, le prochain lancement est déjà le bon. */
    if (_modele.connecte && _vivant(vueCadre) && cadreNatifAllume() && !natifImpose() && !_estSuperAdmin()) {
      try { reglages.set('cadreNatif', false); } catch (er) {}
      cnxDire('cadre natif ETEINT : session ouverte par un compte non administrateur général — retour au mode classique');
      try { app.relaunch(); app.exit(0); } catch (er) {}
    }
    if (roleAvant !== String(_modele.role || '') + '|' + (_modele.connecte ? '1' : '0')) {
      try { require('./veilleur').rafraichir(); } catch {}
    }
    panneauSale = true;   // le panneau flottant se reconstruira a sa prochaine ouverture
    buildMenu();
    if (reglages.get('menuMode') === 'fenetre') majPalette();
    // Le theme a bascule : toutes les fenetres et vues ancrees suivent.
    if (sombreAvant !== !!_modele.sombre) {
      try { reglages.set('sombre', !!_modele.sombre); } catch {}
      appliquerThemePartout();
    }
    _marquer('menu NATIF posé (' + _modele.menus.length + ' menus)');
  }
  return true;
});

// Ajuste une fenêtre à la hauteur reelle de son contenu (voir pageApropos).
// ⚠ Bornée à l'écran : un contenu inattendu ne doit pas produire une fenêtre
// plus haute que le moniteur, qu'on ne pourrait plus ni lire ni fermer.
ipcMain.on('fenetre:hauteur', (e, h, garder) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  if (!win || win.isDestroyed() || !h) return;
  try {
    const { screen } = require('electron');
    const ecran = screen.getDisplayMatching(win.getBounds());
    const dispo = ecran.workAreaSize.height;
    const [larg] = win.getContentSize();
    win._szPoseT = Date.now();
    win.setContentSize(larg, Math.min(Math.max(320, Math.round(h)), dispo - 60));
    // ⚠ `garder` : la fenetre reste OU ELLE EST (l assistant Produit se recale a
    // chaque etape — la recentrer arracherait la fenetre des mains de la
    // personne qui l a placee). On la ramene seulement si le bas sort de
    // l ecran. Sans `garder`, comportement historique : centree (palette,
    // reglages, qui s ouvrent pres du menu).
    if (!garder) { win.center(); return; }
    const b = win.getBounds();
    const wa = ecran.workArea;
    const x = Math.max(wa.x, Math.min(b.x, wa.x + wa.width - b.width));
    const y = Math.max(wa.y, Math.min(b.y, wa.y + wa.height - b.height));
    if (x !== b.x || y !== b.y) win.setPosition(x, y);
  } catch {}
});

ipcMain.on('palette:action', (e, it) => {
  if (!it || typeof it !== 'object') return;
  _traceMenu('entrée choisie ' + JSON.stringify({ app: it.app, section: it.section, tab: it.tab, run: it.run ? 'oui' : undefined }));
  // Un clic dans le PANNEAU FLOTTANT du menu : il a fait son travail, il se
  // range — et la barre du site deballe son bouton (AppBar.fermer, expose
  // pour ca ; jamais un Echap simule, qui fermerait aussi une modale du site).
  if (panneauWin && !panneauWin.isDestroyed() && e.sender === panneauWin.webContents) {
    fermerPanneauMenu();
    /* ⚠ ET ON REND SON AIR NORMAL AU BOUTON DE L ÉCRAN DE CONNEXION, quand
       c est lui qui a ouvert le panneau : sa barre n est pas celle du site,
       `AppBar.fermer` ne la connaît pas. Sans ça, l intitulé resterait allumé
       après le clic — un menu fermé sous un bouton qui dit le contraire. */
    try {
      if (vueConnexion && !vueConnexion.webContents.isDestroyed()) {
        vueConnexion.webContents.executeJavaScript(
          'window.szBarreFermee && window.szBarreFermee();', true).catch(() => {});
      }
    } catch (er) {}
    try {
      if (mainWindow && !mainWindow.isDestroyed()) {
        siteWC().executeJavaScript(
          'window.AppBar && AppBar.fermer && AppBar.fermer();', true).catch(() => {});
      }
    } catch {}
  }
  if (it.app) { actionApp(String(it.app)); return; }
  if (it.section) { runAdmin(`Admin.renderSection('${String(it.section).replace(/'/g, '')}')`); if (mainWindow) mainWindow.focus(); return; }
  if (it.tab) {
    runAdmin(`Admin.renderSection('config');if(Admin.switchConfigTab)Admin.switchConfigTab('${String(it.tab).replace(/'/g, '')}')`);
    if (mainWindow) mainWindow.focus();
    return;
  }
  /* (2026-10-25, audit F2) `run` EXÉCUTE DU CODE DANS LA PAGE CONNECTÉE : il n est plus accepté que s il figure
     tel quel dans le modèle de menu courant (`_modele`, envoyé par le site). Tout document chargé avec
     palette-preload.js pouvait sinon faire exécuter n importe quoi avec la session de l administratrice. */
  if (it.run && _runDuModele(String(it.run))) { runAdmin(String(it.run)); if (mainWindow) mainWindow.focus(); }
});
const _runDuModele = (code) => {
  const vus = new Set();
  const chercher = (x, prof) => {
    if (!x || typeof x !== 'object' || prof > 12 || vus.has(x)) return false;
    vus.add(x);
    if (typeof x.run === 'string' && x.run === code) return true;
    return Object.keys(x).some((k) => chercher(x[k], prof + 1));
  };
  try { return chercher(_modele, 0); } catch { return false; }
};

/* ══════════════════════════════════════════════════════════════════════════
   LE MENU DE L ÉCRAN DE CONNEXION — DES INTITULÉS D UN CÔTÉ, UN POPUP DE L AUTRE
   ═══════════════════════════════════════════════════════════════════════════
   ⚠ L écran de connexion est une vue native : tout ce que la page dessine passe
   DESSOUS, panneaux de menu compris. Et la barre native d Electron ne se peint
   pas ici (barre de titre masquée — voir `cnxBarreNative`). Il reste une seule
   chose qui passe au-dessus d une vue native : une autre fenêtre du SYSTÈME.
   Un menu contextuel en est une.
   ⚠ L écran dessine donc les INTITULÉS, et demande à la coquille d ouvrir le
   sous-menu correspondant, au pixel où il l affiche. Le contenu du menu — les
   entrées, leurs actions, leurs droits — ne quitte jamais ce fichier.
   ⚠ `_sansPseudo` DES DEUX CÔTÉS : les entrées techniques (préfixe `__`) ne sont
   pas des menus, et les compter d un côté seulement décalerait tous les indices
   — on ouvrirait « Aide » en cliquant « Affichage ». */
/* ══════════════════════════════════════════════════════════════════════════
   LA LANGUE — RANGÉE DANS LA COQUILLE, PAS DANS L ÉCRAN QUI S EN SERT
   ═══════════════════════════════════════════════════════════════════════════
   ⚠⚠ SA DEMANDE DU 2026-09-11 : « un switcheur de langue français et anglais
   (EN/FR) dans la page de connexion », et « traduire l application
   intégralement en anglais dans un projet final, mais à mettre en dernier ».
   ⚠ LE RÉGLAGE VIT DONC ICI DÈS MAINTENANT, même si un seul écran le lit
   encore. Le poser dans la fenêtre de connexion aurait coûté zéro aujourd hui
   et un déménagement le jour du grand chantier — avec, entre les deux, une
   période où deux endroits décident de la langue. Un réglage qui concerne
   toute l application n a qu un seul domicile, choisi tout de suite.
   ⚠ ET IL SURVIT AU REDÉMARRAGE : c est un réglage de poste, pas une humeur de
   session. Quelqu un qui travaille en anglais ne redemande pas l anglais à
   chaque lancement. */
/* ⚠ AU DÉMARRAGE : le réglage survit au redémarrage, donc la première fenêtre de
   la session doit déjà être dans la bonne langue. L’oublier aurait donné le défaut
   le plus vicieux qui soit : tout marche « sauf au lancement ». */
try { poserLangueFenetres(reglages.get('langue')); } catch (e) {}

ipcMain.handle('langue:lire', () => {
  try { return (reglages.get('langue') === 'en') ? 'en' : 'fr'; }
  catch (e) { return 'fr'; }
});

/* ══ LA LANGUE DU MENU, SERVIE AU SITE ══════════════════════════════════════
 * ⚠⚠ SA DEMANDE DU 2026-09-13 : « si je change la langue dans l'affichage le
 * menu doit aussi être en anglais ». Le menu NATIF et le PANNEAU obéissent
 * depuis `_menusLangue()` — mais LA BARRE QU'IL VOIT est dessinée par le SITE
 * (`assets/js/appbar.js`, `#sz-menubar`), pas par la coquille. Elle restait
 * donc entièrement française au-dessus d'écrans anglais.
 *
 * ⚠ POURQUOI LA TABLE VOYAGE AU LIEU D'ÊTRE LUE SUR PLACE : `preload.js`
 * tourne en BAC À SABLE (`sandbox: true`, voir la fenêtre principale) — il n'a
 * ni `require` ni accès au disque. Il ne peut donc pas charger
 * `menu-langue.js`. Le seul chemin est ce verbe-ci.
 * ⚠ ET LA TABLE RESTE LA SEULE : on envoie une COPIE de celle de la coquille,
 * on n'en écrit pas une seconde dans le site. Deux tables finiraient par
 * diverger, et la divergence ne ressemble jamais à sa cause.
 *
 * ⚠ EN FRANÇAIS ON ENVOIE UNE TABLE VIDE, à dessein : le site applique alors
 * l'identité sans avoir à connaître la règle « le français est le passe-droit ».
 * Une seule décision, prise ici. */
ipcMain.handle('menu:langue', () => {
  const l = _langueCourante();
  return { langue: l, table: (l === 'en') ? { ...MENU_EN, ...MENU_APP_EN } : {} };
});
/* ⚠⚠ UN SEUL VERBE POUR LES DEUX PORTES : l ecran de connexion (par
   `langue:ecrire`) et le menu Affichage (par `actionApp`). Il etait tentant
   d ecrire deux fois trois lignes ; deux chemins pour le meme reglage finissent
   toujours par diverger, et la divergence ne ressemble jamais a sa cause.
   ⚠ IL REPOSE AUSSI LE MENU ET SALIT LE PANNEAU EN CACHE : sans ca la coche
   resterait sur l ancienne langue jusqu au prochain changement de contexte. */
/* ══ REFABRIQUER CE QUI EST DÉJÀ OUVERT ═════════════════════════════════════
 * ⚠⚠ SA DEMANDE DU 2026-09-13 : « si on change de langue via ce menu là, les
 * pages ouvertes doivent se recharger dans la bonne langue ».
 * C'était une limite ASSUMÉE, écrite ici même et annoncée dans la note de la
 * 5.47.0 : « les fenêtres déjà ouvertes gardent leur langue ». Sa capture de
 * l'écran Commandes l'a montrée pour ce qu'elle est — un écran ENTIÈREMENT
 * français, jusqu'à « Détacher » qui vient du socle, au milieu d'une
 * application anglaise. Le fichier n'était pas en cause : il rend bien en
 * anglais. La page avait simplement été assemblée avant la bascule.
 *
 * ⚠⚠⚠ ET UNE SAISIE EN COURS NE SE JETTE PAS. Dix-huit fenêtres portent un
 * brouillon. Recharger sans prévenir effacerait le travail de quelqu'un —
 * exactement la perte que tout le mécanisme de brouillon existe pour éviter.
 * On demande donc À CHAQUE PAGE d'écrire son brouillon MAINTENANT
 * (`szBrouillonMaintenant`, la même porte que le bouton X), on attend, puis on
 * refabrique. La saisie revient par la boîte « Une saisie non terminée ».
 * ⚠ Une page qui ne répond pas ne bloque personne : on refabrique quand même
 * après le délai. Une fenêtre figée ne doit pas retenir le réglage de langue —
 * c'est la leçon de `banc-brouillon-garde` : trop strict est pire.
 *
 * ⚠ CE QUI NE SE REFABRIQUE PAS LE DIT. Les ouvertures qui passent encore une
 * CHAÎNE à `ouvrirNative` n'ont pas de recette ; elles sont comptées et
 * journalisées, pas ignorées en silence. */
/* La photo et la reprise de la saisie (voir refaireUne, ci-dessous). Des CHAÎNES : elles s'exécutent dans la page. */
const _PHOTO_SAISIE = `(function(){try{var c={};Array.prototype.forEach.call(document.querySelectorAll('input[id],select[id],textarea[id]'),function(e){
  var t=String(e.type||'').toLowerCase(); if(t==='password'||t==='file'||t==='hidden')return;
  if(t==='checkbox'||t==='radio'){c[e.id]={k:!!e.checked};return;} if(e.value!=='')c[e.id]={v:String(e.value)};});
  var p=null;try{p=window.szEtatLangue?window.szEtatLangue():null;}catch(x){p=null;}
  return JSON.stringify({c:c,p:p});}catch(e){return null;}})()`;
const _REPOSER_SAISIE = `function(E){if(!E)return;var touche={},pFait=false;
  document.addEventListener('input',function(ev){if(ev.isTrusted&&ev.target&&ev.target.id)touche[ev.target.id]=1;},true);
  var tour=function(){
    try{if(E.p!=null&&!pFait&&window.szEtatLangueReprendre){if(window.szEtatLangueReprendre(E.p)!==false)pFait=true;}}catch(x){}
    Object.keys(E.c||{}).forEach(function(id){if(touche[id])return;var e=document.getElementById(id);if(!e||document.activeElement===e&&e.value!=='')return;var s=E.c[id];
      try{if('k' in s){if(e.checked!==s.k){e.checked=s.k;e.dispatchEvent(new Event('change',{bubbles:true}));}return;}
      if(e.tagName==='SELECT'&&!Array.prototype.some.call(e.options,function(o){return o.value===s.v;}))return;
      if(e.value!==s.v){e.value=s.v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}}catch(x){}});};
  [50,400,1200,2500].forEach(function(t){setTimeout(tour,t);});}`;
const _refabriquerToutesLesFenetres = () => {
  let faites = 0, sansRecette = 0;

  const refaireUne = (wc, refaire, quoi) => {
    /* ⚠ UNE PAGE DISPARUE N EST PAS UNE PAGE SANS RECETTE : on ne la compte
       nulle part, sans quoi le journal accuserait une ouverture correcte. */
    if (!wc || wc.isDestroyed()) return;
    if (typeof refaire !== 'function') { sansRecette++; return; }
    faites++;
    /* ⚠⚠ LA SAISIE EN COURS SURVIT AU CHANGEMENT DE LANGUE (2026-11-22, 9.1.3, sa capture : « si on a commencé à éditer,
       par exemple une vente de comptoir, les données disparaissent — il faut corriger pour toute l'application »).
       Seules les pages à BROUILLON sauvaient leur saisie ; les autres (la caisse : ses lignes vivent en mémoire)
       repartaient de zéro. Avant de refaire la page, on PHOTOGRAPHIE : chaque champ portant un id (valeur ou coche —
       jamais un mot de passe ni un fichier) et l'état propre que la page déclare (`window.szEtatLangue()`). Après, on
       REPOSE : la page reprend son état (`szEtatLangueReprendre(etat)`, qui rend `false` tant qu'elle n'est pas prête),
       puis les champs, en quatre passages (50 ms → 2,5 s) pour ceux qui n'apparaissent qu'après le chargement. Un champ
       que la personne a déjà touché n'est jamais réécrit. */
    let photo = null;
    const poser = () => {
      try {
        if (wc.isDestroyed()) return;
        if (photo) {
          const E = photo;
          wc.once('did-finish-load', () => {
            try { if (!wc.isDestroyed()) wc.executeJavaScript('(' + _REPOSER_SAISIE + ')(' + E + ')', true).catch(() => {}); } catch (er) {}
          });
        }
        wc.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(refaire()));
      } catch (er) { cnxDire('refabrication impossible (' + quoi + ') : ' + ((er && er.message) || er)); }
    };
    /* On écrit le brouillon D ABORD, et on ne part pas sans avoir attendu. */
    let parti = false;
    const allerY = () => { if (!parti) { parti = true; poser(); } };
    try {
      wc.executeJavaScript(_PHOTO_SAISIE, true).then((j) => { if (typeof j === 'string' && j.length < 4000000) photo = j; }, () => {})
        .then(() => wc.executeJavaScript('window.szBrouillonMaintenant ? szBrouillonMaintenant() : null', true))
        .then(allerY, allerY);
    } catch (er) { allerY(); }
    setTimeout(allerY, 1200);
  };

  try {
    for (const [cle, a] of ancrees) {
      if (!a) continue;
      refaireUne(a.view && a.view.webContents, a.refaire, 'ancrée ' + cle);
    }
  } catch (er) {}
  try {
    for (const [cle, w] of fenetresNatives) {
      if (!w || w.isDestroyed()) continue;
      refaireUne(w.webContents, w._szRefaire, 'fenêtre ' + cle);
    }
  } catch (er) {}

  cnxDire('langue : ' + faites + ' page(s) refabriquee(s)'
    + (sansRecette ? ', ' + sansRecette + ' SANS RECETTE (elles gardent leur langue)' : ''));
};

const appliquerLangue = (l) => {
  const v = (String(l || '') === 'en') ? 'en' : 'fr';
  try { reglages.set('langue', v); } catch (er) {}
  poserLangueFenetres(v);
  /* ⚠ APRÈS `poserLangueFenetres`, JAMAIS AVANT : les fabriques lisent la langue
     courante au moment où elles s'exécutent. */
  try { _refabriquerToutesLesFenetres(); } catch (er) {}
  try { taches.refaire(); } catch (er) {}
  /* ⚠⚠ LE PANNEAU EST MIS EN CACHE ENTRE DEUX OUVERTURES : sans ce drapeau, la
     coche resterait sur l’ancienne langue jusqu’au prochain changement de
     contexte — un réglage qui a pris effet mais que le menu dément. */
  panneauSale = true;
  try { buildMenu(); } catch (er) {}
  /* ⚠⚠ ET LA BARRE VISIBLE, QUI N'EST PAS À NOUS. Elle est dessinée par le
     SITE (`appbar.js`) : la coquille ne peut que lui DIRE que la langue a
     changé, à charge pour lui de relire la table et de se redessiner.
     ⚠ Sans cette ligne, la barre ne suivrait qu'au prochain rechargement de la
     page — soit, pour quelqu'un qui travaille, jamais. */
  try {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('menu:langue:changee', v);
      versCadre('menu:langue:changee', v);
    }
  } catch (er) {}
  cnxDire('langue reglee : ' + v);
  return v;
};

/* ⚠ L’ÉCRAN DE CONNEXION PASSE PAR LA MÊME PORTE. Cette poignée ne fait plus
   que déléguer : elle avait sa propre copie des trois gestes, et c’est
   exactement ainsi que deux chemins pour un même réglage se mettent à diverger.
   ⚠ Le menu Affichage, lui, entre par `actionApp` — même verbe, même effet. */
ipcMain.handle('langue:ecrire', (e, l) => appliquerLangue(l));

/* ══════════════════════════════════════════════════════════════════════════
   LE MENU DE L ÉCRAN DE CONNEXION, DANS LA LANGUE CHOISIE
   ═══════════════════════════════════════════════════════════════════════════
   ⚠⚠ SA DEMANDE DU 2026-09-11 : « dans le changement de langue de la page de
   connexion tu dois aussi traduire les menus, c'est important ». Il a raison :
   un écran anglais surmonté d'un menu français n'est pas un écran traduit,
   c'est un écran à moitié fait — et la moitié qui reste est celle qu'on voit en
   premier.

   ⚠ LA TRADUCTION SE FAIT ICI, PAS DANS LE SITE. Le menu appartient au site et
   il est FRANÇAIS partout ailleurs : la traduction intégrale est le chantier
   qu'il a demandé de garder pour la fin. Traduire dans `appbar.js` aurait donc
   changé le menu de TOUTE l'application pour une demande qui ne porte que sur
   l'écran de connexion. On traduit donc au point de passage, et seulement quand
   la demande vient de la vue de connexion.
   ⚠ CONSÉQUENCE ASSUMÉE : hors session seules les entrées LIBRES paraissent —
   une dizaine. C'est exactement le terrain concerné, ni plus ni moins.

   ⚠ CE QUI N EST PAS DANS LA TABLE RESTE EN FRANÇAIS, sans erreur ni trou : une
   entrée ajoutée demain s'affichera dans sa langue d'origine plutôt que de
   disparaître. `tools/banc-menu-langue.js` refuse ce silence-là — il relève les
   entrées libres DANS `appbar.js` et exige que chacune ait sa traduction. */
/* ⚠ LA TABLE ET LES DEUX AIDES ONT DÉMÉNAGÉ dans `src/menu-langue.js` le
   2026-09-11, et ce n'est pas du rangement : ici, aucun banc ne pouvait les
   éprouver sans lancer Electron, ouvrir un panneau et lire une AUTRE fenêtre.
   Ma première version ne traduisait donc QUE le premier niveau — « View »,
   « Help », et dessous « Recharger », « Plein écran » — et c'est LUI qui l'a vu,
   sur une capture.
   ➡ UN MORCEAU DE LOGIQUE QU'ON NE PEUT PAS ÉPROUVER SANS LANCER TOUTE
     L'APPLICATION FINIT PAR N'ÊTRE ÉPROUVÉ PAR PERSONNE. */

const _langueCourante = () => {
  try { return (reglages.get('langue') === 'en') ? 'en' : 'fr'; } catch (e) { return 'fr'; }
};
const _trMenu = (x) => trMenu(x, _langueCourante());
const _trItems = (items) => trItems(items, _langueCourante());

/* ⚠⚠⚠ LA SORTIE DE SECOURS DU CADRE — voir la fiche de `cadreEteindre` dans
   `pont-preload.js`. L interrupteur vit dans le menu, le cadre recouvre la page
   qui dessine ce menu, et la barre du cadre depend d un modele qui peut ne
   jamais arriver. Sans cette porte-ci, un cadre sans barre laisse le poste sans
   administration ET sans retour — vecu le 2026-09-12.
   ⚠ ON N ACCEPTE QUE DE LA VUE DU CADRE : `_deLaPrincipale` accepterait aussi
   le site, qui n a aucune raison d eteindre ce reglage.
   ⚠ ON POSE LE REGLAGE AVANT DE RELANCER : si la relance echoue, le prochain
   lancement est deja le bon. L inverse laisserait le poste coince une fois de
   plus, ce qui est exactement ce que cette porte existe pour empecher. */
ipcMain.handle('cadre:eteindre', (e) => {
  try {
    if (!_vivant(vueCadre) || e.sender !== vueCadre.webContents) return false;
  } catch (er) { return false; }
  try { reglages.set('cadreNatif', false); if (natifImpose()) reglages.set('natifSecours', true); } catch (er) {}
  cnxDire('cadre natif ETEINT depuis le cadre lui-meme — relance');
  try { app.relaunch(); app.exit(0); } catch (er) {}
  return true;
});

ipcMain.handle('cnxmenu:labels', () => {
  try {
    const noms = _sansPseudo(_modele.menus)
      .filter((m) => m && (m.items || []).length)
      .map((m) => _trMenu(String(m.label || '')));
    /* ⚠ ON JOURNALISE LE COMPTE, ET SURTOUT LE ZERO. Un modele pas encore
       arrive rend une liste vide, et l ecran ne dessine alors AUCUNE barre --
       comportement voulu (une bande vide serait pire), mais impossible a
       distinguer d une panne sur une capture d ecran. Une ligne dans
       `connexion.log` tranche la question sans un aller-retour de plus. */
    cnxDire('intitules de menu servis : ' + noms.length
      + (noms.length ? ' (' + noms.join(', ') + ')' : ' — MODELE PAS ENCORE ARRIVE'));
    return noms;
  } catch (e) { cnxDire('intitules de menu refuses : ' + ((e && e.message) || e)); return []; }
});

/* ⚠ LE MENU DU SYSTÈME A ÉTÉ RETIRÉ (5.25.0), ET VOICI POURQUOI C EST NOTÉ.
   `Menu.popup` marchait — il s ouvrait bien au-dessus de la vue native. Mais
   un menu du système PREND LA SOURIS : une fois ouvert, glisser sur l intitulé
   voisin ne fait plus rien, il faut refermer puis recliquer. Ses mots : « si je
   glisse la souris sur un autre menu, il ne se déroule pas ».
   ⚠ C EST ÉCRIT NOIR SUR BLANC DANS CE FICHIER DEPUIS LA 1.56.1, en tête de
   `pagePanneau` : « le menu du SYSTÈME imposait le thème de Windows et ne
   s ouvrait qu au clic ». J ai repayé la leçon plutôt que de la lire.
   ⚠ ON PASSE DONC PAR `menu:panneau`, le panneau flottant — même mécanisme que
   les écrans ancrés, aucune seconde implémentation. */

// ── MENU NATIF : MASQUÉ, GARDÉ POUR SES RACCOURCIS ───────────────────────────
// ⚠ On ne le supprime pas : c'est lui qui porte Ctrl+1…5 et Ctrl+N. Les
// réenregistrer en raccourcis GLOBAUX les volerait aux autres applications.
const versTemplateNatif = (items) => items.map((it) => {
  if (it.sep) return { type: 'separator' };
  if (it.sub) return { label: it.label, submenu: versTemplateNatif(it.sub) };
  if (it.app) return { label: it.label, accelerator: it.accel, click: () => actionApp(it.app) };
  if (it.section) return { label: it.label, accelerator: it.accel, click: () => runAdmin(`Admin.renderSection('${String(it.section).replace(/'/g, '')}')`) };
  if (it.tab) return { label: it.label, click: () => runAdmin(`Admin.renderSection('config');if(Admin.switchConfigTab)Admin.switchConfigTab('${String(it.tab).replace(/'/g, '')}')`) };
  return { label: it.label, accelerator: it.accel, click: () => runAdmin(String(it.run || '')) };
});

const _sansPseudo = (menus) => (menus || []).filter((m) => m && !String(m.label || '').startsWith('__'));

/* ══ LE CADRE NATIF ═════════════════════════════════════════════════════════
   ⚠⚠ Le panneau d administration web n est pas un ECRAN, c est le CADRE : 36
   ecrans natifs s y ANCRENT (admin.js / _DOCKABLES), le site envoie la position
   de sa zone #admin-content et on y pose la vue. src/fenetres/cadre.js est
   cette piece, dessinee par la coquille.
   ⚠ IL N Y A PLUS DE GESTIONNAIRE cadre:navigation NI cadre:aller, ET C EST UNE
   DECISION. La 5.36.0 dessinait une barre laterale batie sur le modele de
   navigation ; sa reponse en la regardant : << retire la barre laterale, garde
   juste la zone d ancrage >>. Le depot le disait deja — dans l application, LA
   NAVIGATION EST LE MENU DU HAUT, et << Afficher la barre laterale >> avait ete
   retiree du site le 2026-08-17 pour cette raison exacte.
   ⚠ Les deux verbes du prechargement sont partis AVEC elle : un verbe que plus
   rien n appelle se lit comme une fonction, et on batit dessus. */

const buildMenu = () => {
  /* ⚠ TRADUIT AUSSI (2026-09-13). Ce menu-ci est MASQUÉ sous Windows — il ne
     sert qu'à porter Ctrl+1…5 — mais il paraît sur macOS et à l'Alt. Le laisser
     français faisait de lui la dernière surface à ne pas suivre le réglage. */
  const template = _trItems(_sansPseudo(_menusLangue()))
    .map((m) => ({ label: m.label, submenu: versTemplateNatif(m.items || []) }))
    .filter((m) => m.submenu.length);
  // Tant que le site n'a rien envoyé, un minimum : sans menu du tout, plus aucun
  // raccourci ne fonctionne et la fenêtre n'a plus de « Quitter ».
  if (!template.length) {
    template.push({ label: 'Fichier', submenu: [
      { label: 'Recharger', role: 'reload' },
      { type: 'separator' },
      /* ⚠⚠ PAS `role: 'quit'` (2026-09-08). Le rôle d'Electron appelle
         `app.quit()` sans passer par nous : `_szVraiQuit` resterait faux, le
         `close` de la fenêtre principale intercepterait, et « Quitter »
         RÉDUIRAIT l'application au lieu de la fermer. C'est le menu de REPLI —
         celui qu'on voit avant que le site n'envoie le vrai — donc c'est
         exactement celui qu'on utilise quand quelque chose va déjà mal. */
      { label: 'Quitter', accelerator: 'Alt+F4', click: () => quitterVraiment() },
    ] });
  }
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setMenuBarVisibility(false);
    mainWindow.autoHideMenuBar = true;
  }
};

// ── FENÊTRE DE MENU DÉTACHÉE ─────────────────────────────────────────────────
// Une vraie fenêtre, sans `parent:` — c'est ce qui lui permet de vivre sur un
// SECOND ÉCRAN. Avec un parent, Windows la garderait collée à la principale.
let paletteWin = null;
let _paletteSauve = null;

const sauverBornes = () => {
  if (!paletteWin || paletteWin.isDestroyed()) return;
  clearTimeout(_paletteSauve);
  // Un déplacement à la souris émet des dizaines d'événements : on n'écrit pas
  // un fichier à chaque pixel.
  _paletteSauve = setTimeout(() => {
    try { reglages.set('menuFenetre', paletteWin.getBounds()); } catch {}
  }, 400);
};

const fermerPalette = () => {
  if (paletteWin && !paletteWin.isDestroyed()) {
    paletteWin.removeAllListeners('closed');
    paletteWin.close();
  }
  paletteWin = null;
};

const majPalette = () => {
  const cfg = reglages.lire();
  const desc = {
    /* ⚠ TRADUITE COMME LES DEUX AUTRES (2026-09-13). Elle servait `_modele.menus`
       BRUT : le menu posé sur un second écran restait français pendant que la
       barre et le panneau passaient à l'anglais. Trois surfaces pour un seul
       menu, et c'est toujours celle qu'on regarde le moins qui garde la vieille
       langue. */
    menus: _trItems(_sansPseudo(_menusLangue())),
    version: versionVue(),
    taille: cfg.menuTaille,
    sombre: !!_modele.sombre, theme: _themeCouleur(),
    // ⚠ La feuille de style vient DU SITE, avec le modèle. La coquille n'en
    // tient plus de copie : celle qu'elle avait a dérivé (emojis absents,
    // espacements différents), et deux menus censés être le même ne se
    // ressemblaient plus.
    cssRail: _modele.cssRail || '',
  };
  if (!desc.menus.length) return;   // rien à montrer tant que le site n'a rien dit

  if (!paletteWin || paletteWin.isDestroyed()) {
    const b = cfg.menuFenetre || {};
    paletteWin = new BrowserWindow({
      width: b.width || 260,
      height: b.height || 620,
      ...(Number.isFinite(b.x) && Number.isFinite(b.y) ? { x: b.x, y: b.y } : {}),
      title: 'Menu — Administration Sandriza',
      alwaysOnTop: !!cfg.menuToujoursDevant,
      minWidth: 200, minHeight: 260, autoHideMenuBar: true,
      backgroundColor: _fondTheme(!!desc.sombre),
      webPreferences: {
        preload: path.join(__dirname, 'palette-preload.js'),
        contextIsolation: true, nodeIntegration: false, sandbox: true,
      },
    });
    paletteWin.on('moved', sauverBornes);
    paletteWin.on('resized', sauverBornes);
    // Refermer la palette à la main ne doit pas laisser l'application SANS
    // menu : on revient à l'ancrage en haut, comme si on l'avait rangée.
    paletteWin.on('closed', () => {
      paletteWin = null;
      if (reglages.get('menuMode') === 'fenetre') { poserReglage('menuMode', 'haut'); }
    });
  }
  paletteWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(pageDetachee(desc)));
};

// Applique le mode courant : la palette s'ouvre ou se referme. Le reste du
// dessin appartient au site.
const appliquerModeMenu = () => {
  if (reglages.get('menuMode') === 'fenetre') majPalette();
  else fermerPalette();
};

const dessinerMenus = () => { buildMenu(); appliquerModeMenu(); };

/* ══ LES LIENS « sandriza:// » (2026-10-06, sa demande) ══════════════════════════════
   « Mettre un lien qui appelle l'administration » dans les avis internes (taxes…). Un
   courriel ne peut pas ouvrir une application avec un lien https ; il mène donc à une
   page du site (#ouvrir) dont le bouton porte `sandriza://ouvrir/<section>`. Windows
   (ligne de commande de la seconde instance) et macOS (`open-url`) remettent le lien
   ICI. ⚠ Liste BLANCHE : un lien venu de l'extérieur ne peut ouvrir que ce qui est
   nommé ci-dessous — jamais une action arbitraire de `actionApp` (quitter, recharger…). */
// (2026-11-22) + tableau (« Ta semaine en 5 points ») et fiabilite (courriel de la santé des données) : leurs boutons ne faisaient rien.
const LIENS_OUVRABLES = new Set(['config-taxes', 'rappels', 'journaux', 'securite', 'config-automations', 'chat-config', 'sauvegarde', 'incidents', 'config-telephonie', 'tableau', 'fiabilite', 'gardien']);   // (2026-11-26) + gardien : les alertes de sécurité
/* Les liens des notifications de rappel (voir `_toastRappel`) : `fait` et `demain` agissent SANS
   montrer la fenêtre (on répond à la notification, on ne change pas d'écran) ; `ouvrir` montre le
   module du rappel. Un geste refusé (session fermée, droit) le dit par une notification. */
const MODULES_RAPPEL = new Set(['depenses', 'vehicules', 'impot', 'bankrec', 'livre', 'compta', 'factures', 'inventaire', 'commandes', 'rappels']);
const lienRappel = (url) => {
  const m = String(url || '').match(/^sandriza:\/\/rappel\/(fait|demain|ouvrir)\/([a-z0-9_-]{1,60})\/?$/i);
  if (!m) return false;
  const geste = m[1].toLowerCase(), val = m[2];
  const TX = require('./rappels-notif').textes();
  if (geste === 'ouvrir') {
    montrerAdministration();
    if (MODULES_RAPPEL.has(val)) setTimeout(() => _naviguerModule(val), 900);
    return true;
  }
  const op = geste === 'fait' ? executerOpSite('rappels:fait', [val], null) : executerOpSite('rappels:reporter', [val, 1], null);
  Promise.resolve(op).then((r) => {
    if (!r || !r.ok) notifier(TX.refus, TX.refusCorps, { aller: 'rappels' });
  }).catch(() => notifier(TX.refus, TX.refusCorps, { aller: 'rappels' }));
  return true;
};
const ouvrirLienSandriza = (url) => {
  if (lienRappel(url)) return;
  montrerAdministration();
  const m = String(url || '').match(/^sandriza:\/\/ouvrir\/([a-z0-9-]+)/i);
  const nom = m ? m[1].toLowerCase() : '';
  if (!LIENS_OUVRABLES.has(nom)) return;
  // Laisser la fenêtre principale se montrer (et la session se relire) avant d'ouvrir la section.
  setTimeout(() => { try { actionApp(nom); } catch (e) {} }, 900);
};

// ── Une seule instance ────────────────────────────────────────────────────────
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  /* ⚠⚠ LE RACCOURCI DU BUREAU NE FAISAIT RIEN (2026-09-18, sa demande) :
     « si l'application a été fermée même si le veilleur est toujours actif et
     l'application en zone d'état, que si on double-clique à nouveau sur le
     raccourci du bureau l'application se rouvre automatiquement, car pour le
     moment il ne fait rien ».
     LA CAUSE, ET ELLE EST ÉCRITE PLUS HAUT DANS CE FICHIER : ce gestionnaire
     était une SECONDE COPIE, appauvrie, de `montrerAdministration` — « deux
     chemins vers la même fenêtre, et deux chemins finissent par diverger ».
     Ils ont divergé, et il manquait les deux gestes qui comptent :
       · pas de `show()` — or le X CACHE la fenêtre (voir le `close` plus haut) :
         elle existe, n'est pas détruite, n'est pas réduite. `focus()` sur une
         fenêtre cachée ne montre RIEN. C'est exactement « il ne fait rien ».
       · pas de `createWindow()` — quand la fenêtre a bel et bien été DÉTRUITE
         (sortie de secours du garde des brouillons) et que la veille garde le
         processus vivant sans fenêtre, `if (mainWindow)` est faux et la seconde
         instance repartait en silence.
     ➡ ON N'EN RÉÉCRIT PAS UNE TROISIÈME : on appelle la porte de l'icône, celle
       qui marche déjà (« sa marche bien », ses mots). Sans raison : cliquer le
       raccourci de l'application et arriver sur son écran de connexion n'a rien
       d'inexpliqué — le toast est là pour le clic sur une NOTIFICATION. */
  app.on('second-instance', (ev, argv) => {
    const lien = (argv || []).find((x) => /^sandriza:\/\//i.test(String(x)));
    if (lien) { ouvrirLienSandriza(lien); return; }
    montrerAdministration();
  });
  // macOS : le lien arrive par cet événement, et non par la ligne de commande.
  app.on('open-url', (ev, url) => { ev.preventDefault(); ouvrirLienSandriza(url); });

  /* ⚠ QUIRK WINDOWS (releve DEUX FOIS le 2026-08-09, fenetre A propos —
     qui n est PAS une fenetre ouvrirNative, d ou le premier correctif rate) :
     fermer une fenetre pendant qu un ENFANT INVISIBLE de la principale
     existe (le panneau du menu) peut REDUIRE la principale dans la barre des
     taches. Garde GLOBAL : a la fermeture de N IMPORTE QUELLE fenetre, si la
     principale vient d etre reduite, elle est relevee. Une seule place —
     patcher fenetre par fenetre, c est en oublier une. */
  app.on('browser-window-created', (ev, win) => {
    /* (lot 5) EN TEST, CHAQUE FENÊTRE LE DIT dans son titre — une fenêtre native ressemble trait pour trait à celle de
       la production ; seul ce mot les distingue. */
    if (enTest()) {
      const marquer = (t) => (String(t || '').indexOf('[TEST]') === 0 ? String(t || '') : '[TEST] ' + String(t || ''));
      try { win.setTitle(marquer(win.getTitle())); } catch {}
      win.on('page-title-updated', (e, t) => { e.preventDefault(); try { win.setTitle(marquer(t)); } catch {} });
    }
    win.on('closed', () => {
      setTimeout(() => {
        try {
          if (mainWindow && !mainWindow.isDestroyed() && mainWindow.isMinimized()) {
            mainWindow.restore(); mainWindow.focus();
          }
        } catch {}
      }, 80);
    });
  });

  app.whenReady().then(() => {
    /* (2026-12-02) LES CORRECTIFS SIGNÉS : confirmer le correctif en essai après un démarrage tenu, chercher les nouveaux
       (src/correctifs-canal.js ; l'amorce les a appliqués avant main.js). Jamais bloquant. */
    // (2026-12-03, F7) « Quoi de neuf » : après le premier affichage, pour que la fenêtre soit là au clic.
    setTimeout(annoncerNouveautes, 12000);
    // FILET seulement : la porte (verifierAuLancement) montre la fin d'installation avant la connexion et écrit « vu »
    setTimeout(() => { installationFinir().catch(() => {}); }, 45000);
    // (2026-12-03, F3) la démarque de la semaine : quand la session a eu le temps de s'ouvrir
    setTimeout(annoncerDemarque, 4 * 60000);
    try { _canalCorrectifs = require('./correctifs-canal')({ app, dialog, fenetre: () => mainWindow, relancer: () => { app.relaunch(); quitterVraiment(); }, demander: (o) => dialogueApp(null, o), annoncer: (c) => annoncerCorrectif(c), journal: (m) => { try { cnxDire(m); } catch (e) { console.log(m); } } }); } catch (e) {}
    // L'application répond aux liens sandriza:// (avis internes). Sans effet si déjà inscrite.
    try { if (!app.isDefaultProtocolClient('sandriza')) app.setAsDefaultProtocolClient('sandriza'); } catch (e) {}
    // Lancée PAR un lien (Windows, premier démarrage) : le lien est sur la ligne de commande.
    try { const lien0 = process.argv.find((x) => /^sandriza:\/\//i.test(String(x))); if (lien0) setTimeout(() => ouvrirLienSandriza(lien0), 2500); } catch (e) {}
    /* ⚠⚠ L'IDENTITÉ DE L'APPLICATION, ET C'EST CE QUI ÉCRIVAIT
       « electron.app.Administration Sandriza » EN TÊTE DE CHAQUE NOTIFICATION.
       Sans AppUserModelID, Windows en fabrique un à partir du binaire — d'où ce
       préfixe « electron.app. » que tout le monde voit et que personne ne
       comprend. La valeur doit être EXACTEMENT l'appId de l'installateur
       (electron-builder.yml) : c'est par lui que Windows relie la notification
       au raccourci du menu Démarrer, donc au nom et à l'icône.
       ⚠ Et cela doit se faire AVANT la première notification, pas au moment de
       l'émettre : Windows retient l'identité de la première. */
    try { app.setAppUserModelId(require('./essai').actif ? 'com.sandriza.admin.essai-natif' : 'com.sandriza.admin'); } catch {}

    // ⚠ AVANT createWindow() : le tout premier chargement de adm.sandriza.com doit
    // déjà porter l'en-tête, sinon le serveur nous prend pour un navigateur et
    // sert la page « Utilisez l'application » à notre propre fenêtre.
    armAppHeader();
    buildMenu();       // repli minimal ; le vrai menu arrive du site
    createWindow();
    startUsbWatch();
    demarrerVeilleMaj();
    /* LE SUIVI DES GÉNÉRATIONS DANS SA PETITE FENÊTRE (2026-10-19, sa décision : la boîte de suivi des Photos devient le
       modèle ; une vraie fenêtre Windows à part, rien de dessiné dans les fenêtres de travail). Le service lit la file
       des générations par le pont du site ; la fenêtre naît cachée et ne paraît que s'il y a une génération à montrer. */
    try { taches.demarrer({ appeler: (op, args) => executerOpSite(op, args || [], null), appliquerTheme }); } catch (e) {}

    /* PRECHAUFFAGE DU TABLEAU DE BORD (1.58.3) : la vue ancree n etait creee
       qu apres le chargement complet du site — on voyait le menu, puis
       l ecran arriver (releve du 2026-08-09 : << jamais instantane >>). La
       vue nait ICI, cachee, avec le DERNIER THEME RETENU : quand le site
       demande l ancrage, elle existe deja (szRevenir la fait relire) et se
       pose a l instant. */
    setTimeout(() => {
      try {
        if (ancrees.get('tableau')) return;
        const view = new WebContentsView({ webPreferences: {
          preload: path.join(__dirname, 'pont-preload.js'), minimumFontSize: 11,
          contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: true,
        } });
        /* ⚠⚠ `refaire` — OUBLIÉ JUSQU'AU 2026-09-14, ET C'EST LA FAUTE QU'IL A
           SIGNALÉE : « quand je change pour le français le tableau de bord ne
           change pas de langue ».
           `_refabriquerToutesLesFenetres()` refait chaque vue ancrée en appelant
           `a.refaire()`. Sans cette propriété, la vue est comptée « SANS
           RECETTE » et GARDE SA LANGUE — silencieusement. Le tableau de bord
           était donc le SEUL écran à ne pas suivre, et c'est celui que tout le
           monde a sous les yeux en permanence.
           ⚠ POURQUOI LUI SEUL : le chemin d'ancrage ordinaire (`dockOuvrir`)
           pose `a.refaire = defs[c][1]` en même temps qu'il crée la vue. Celle-ci
           est créée À LA MAIN au démarrage, pour être prête avant le premier
           clic — et la recette a été oubliée en chemin. Une seconde façon de
           faire la même chose finit toujours par en oublier un morceau. */
        ancrees.set('tableau', { view, fenetre: null, refaire: () => pageTableau() });
        view.webContents.on('did-finish-load', () => {
          appliquerTheme(view.webContents);   // (2026-11-18) le tableau de bord ne se détache pas : pas de bouton
          _zoomRattraper(view.webContents);
        });
        view.webContents.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(pageTableau()));
      } catch {}
    }, 250);

    /* ══ LA VEILLE, DANS CE PROCESSUS-CI (2026-09-08) ═════════════════════════
       Sa demande : « se mettre en mode veille pour les commandes AU LIEU DU
       VEILLEUR ». Il n y a plus de second processus a lancer : `_veilleAttacher()`
       pose l icone de la zone de notification et demarre le sondage ICI.
       ⚠⚠ SI LA POSE DE L ICONE ECHOUE, `trayVeille` RESTE NUL — et le bouton X
       reprend son ancien comportement (il quitte). C est le garde qui empeche le
       pire scenario : une fenetre cachee SANS icone pour la rappeler,
       c est-a-dire une application vivante et introuvable.
       ⚠ APRES `createWindow()` : montrer et quitter s appuient sur `mainWindow`.
       ⚠ Le reglage `veilleurAvecApp` est encore lu, a dessein : quelqu un avait
       pu couper la veille, et ce choix reste le sien. */
    if (reglages.get('veilleurAvecApp') !== false) _veilleAttacher();

    /* ⚠⚠ UN REPORT EN COURS SE RÉARME AU DÉMARRAGE, et c'est tout l'intérêt de
       l'avoir écrit sur le disque. Huit heures couvrent forcément un
       redémarrage : sans cette ligne, le report serait oublié en silence. */
    try { _majArmer(); } catch {}

    /* ⚠⚠ ET LE MÉNAGE DE L'ANCIENNE ENTRÉE `--veilleur`, À CHAQUE DÉMARRAGE
       (2026-09-09). Il vivait dans trois boutons de l'écran « Veilleur de
       commandes », retiré ce jour-là : sans reprise, un poste qui porte encore
       ce raccourci ouvrirait chaque matin une SECONDE instance de
       l'administration en caché — que le verrou d'instance éteint en silence —
       et il n'existerait plus aucun moyen de s'en débarrasser.
       ⚠ ICI PLUTÔT QUE DANS UN BOUTON, ET C'EST MIEUX : un bouton de réparation
       ne répare que les postes où quelqu'un a cliqué. Celui-ci tourne partout.
       ⚠ APRÈS l'attachement, pas avant : l'entrée qu'on retire est celle d'un
       processus mort, elle n'a rien à voir avec la veille qu'on vient de poser —
       mais l'ordre rend la lecture évidente, et un doute sur cet ordre coûterait
       plus cher qu'une ligne de commentaire. */
    _menageAncienneEntreeVeilleur();

    /* ⚠⚠ DEMARRAGE CACHE : un raccourci de demarrage pose par une version
       anterieure porte `--veilleur`. Sans ceci, Windows ouvrirait
       l ADMINISTRATION COMPLETE a l ouverture de session chez tous ceux qui
       avaient active le veilleur — une fenetre qui surgit tous les matins sans
       qu on l ait demandee.
       ⚠ ET SEULEMENT SI L ICONE EST LA, meme raison qu au-dessus. */
    if (DEMARRER_CACHE && trayVeille) {
      try { if (mainWindow && !mainWindow.isDestroyed()) mainWindow.hide(); } catch {}
    }

    /* ⚠⚠ DÉMARRAGE CACHÉ : un raccourci de démarrage posé par une version
       antérieure porte `--veilleur`. Sans ceci, Windows ouvrirait
       l'ADMINISTRATION COMPLÈTE à l'ouverture de session chez tous ceux qui
       avaient activé le veilleur — une fenêtre qui surgit sans qu'on l'ait
       demandée, tous les matins.
       ⚠ ET SEULEMENT SI L'ICÔNE EST LÀ, même raison qu'au-dessus. */
    if (DEMARRER_CACHE && trayVeille) {
      try { if (mainWindow && !mainWindow.isDestroyed()) mainWindow.hide(); } catch {}
    }

    // PORTE DE LANCEMENT : vérifie la version AVANT d'ouvrir l'administration.
    // C'est elle, et elle seule, qui charge APP_URL — voir verifierAuLancement().
    verifierAuLancement();

    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });

  app.on('before-quit', (ev) => {
    // Dernier rempart : `app.quit()` ne passe pas forcément par le `close` d'une
    // fenêtre (extinction de session, appel direct). Le laissez-passer
    // `_quitAutorise` est posé par la mise à jour juste avant de redémarrer.
    if (fermetureBloquee()) { ev.preventDefault(); refuserFermeture(); return; }
    if (_usbTimer) clearInterval(_usbTimer);
    // (2026-11-28) une mise à jour prête s'installe à la fermeture (autoInstallOnAppQuit) : la copie est suivie elle aussi
    try { if (_majVersionPrete && process.platform === 'win32') _majLancerSuivi(_majVersionPrete); } catch (e) {}
  });

  /* ⚠⚠ NE PAS QUITTER TANT QUE L'ICÔNE VEILLE (2026-09-08). Sans ce garde, tout
     le « X cache » serait annulé par la porte de derrière : cacher la dernière
     fenêtre ne déclenche pas `window-all-closed`, mais FERMER une fenêtre native
     alors que la principale est cachée, oui — et l'application quitterait au
     moment où l'on croit juste refermer un écran. La veille mourrait avec elle,
     en silence.
     ⚠ SANS ICÔNE, ON QUITTE COMME AVANT : c'est le même garde qu'au bouton X.
     Un processus sans fenêtre ET sans icône n'est pas une veille, c'est une
     fuite. */
  app.on('window-all-closed', () => {
    /* ⚠ LA MÊME CONDITION QU'AU BOUTON X, ET C'EST OBLIGATOIRE : deux gardes qui
       décident de la même chose selon deux règles différentes finissent par se
       contredire. Sans `_sessionOuverte()` ici, une session révoquée à distance
       (le menu de l'icône, administrateur général) pendant que la fenêtre est cachée
       laisserait le processus vivre indéfiniment sur un poste où plus personne
       n'est connecté — exactement ce qu'il demande d'éviter. */
    /* ⚠ MÊME DRAPEAU QU'AU BOUTON X (2026-09-09) : deux gardes qui décident de
       la même chose selon deux règles finissent par se contredire. « Ce
       lancement a-t-il servi » décide de ce qu'on garde vivant. */
    if (trayVeille && _lancementAServi()) return;
    if (process.platform !== 'darwin') app.quit();
  });
}
