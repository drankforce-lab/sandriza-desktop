'use strict';

/*
 * PONT DES FENÊTRES NATIVES
 * =============================================================================
 * Une fenêtre native est un document LOCAL : elle n'a ni session, ni cookies du
 * portail, ni accès au site. Elle ne peut donc RIEN demander au serveur — et
 * c'est le point de départ du dessin, pas une limite qu'on contourne. Une
 * deuxième porte vers les données serait une deuxième porte à surveiller.
 *
 * Ce pont n'expose qu'UNE chose : « fais cette opération-là ». Le nom part au
 * processus principal, qui le fait exécuter par la fenêtre PRINCIPALE — celle
 * qui porte la session — via `SzPont` du site. Les droits s'y vérifient, pas
 * ici : une fenêtre locale pourrait affirmer n'importe quoi sur qui elle est.
 *
 * ⚠ AUCUN `ipcRenderer` BRUT N'EST EXPOSÉ. Sans quoi la page pourrait émettre
 * n'importe quel message vers le processus principal, y compris ceux prévus pour
 * la fenêtre principale.
 */

const { contextBridge, ipcRenderer } = require('electron');

// Rempli a la premiere operation, depuis le processus principal (voir plus bas).
let LONGUES = null;

contextBridge.exposeInMainWorld('szPont', {
  // ANCRAGE : la page demande a etre emportee dans sa propre fenetre. Inerte
  // quand la page vit deja dans une fenetre (le principal l ignore alors).
  detacher: () => ipcRenderer.invoke('dock:detacher').catch(() => false),
  // ANCRAGE : la vue detachee demande a REVENIR dans la fenetre principale.
  // Inerte pour une page qui vit ancree ou dans une fenetre ordinaire.
  ancrer: () => ipcRenderer.invoke('dock:ancrer').catch(() => false),
  /* ⚠⚠ LE CADRE DIT OU EST SA ZONE (2026-09-13). C est LE verbe qui manquait
     pour que le cadre natif cesse d etre un apercu : jusqu ici, c est le SITE
     qui envoyait `dock:zone` (le rectangle de son `#admin-content`), et les
     ecrans s ancraient donc d apres une page qui, cadre allume, est CACHEE
     DERRIERE. Le cadre mesurait sa zone et l affichait pour qu on puisse
     comparer — il ne l envoyait a personne.
     ⚠ LE PROCESSUS PRINCIPAL NE L ACCEPTE QUE DE LA VUE DU CADRE, et il ignore
     alors celui du site : deux pages qui declarent la meme zone finiraient par
     se contredire, et c est la vue VISIBLE qui a raison.
     ⚠ Inerte dans une fenetre native ordinaire : elle n est le cadre de rien. */
  dockZone: (rect) => ipcRenderer.send('dock:zone', rect || {}),
  /* UNE PHOTO EN LIGNE, LUE PAR L APPLICATION (2026-10-09). Le stockage des photos (R2) ne
     donne pas d en-tete CORS : une page ne peut pas lire les pixels d une photo deja en ligne
     (canevas « sali »), et l outil de mesure ne trouvait pas la feuille. Le processus principal,
     lui, n a pas cette regle : il rend la photo en donnee. Domaines de la boutique seulement ;
     null si refuse ou illisible (la page garde alors l adresse et mesure a la main). */
  imageLocale: (url) => ipcRenderer.invoke('image:locale', String(url || '')).catch(() => null),
  /* L'IMPORT FOURNISSEUR (8.33.0) : le processus principal lit le site du fournisseur (voir src/import-fournisseur.js).
     Toujours un objet, jamais d'exception vers la page. */
  importFournisseur: {
    chercher: (o) => ipcRenderer.invoke('import:chercher', o || {}).catch(() => ({ ok: false, motif: 'pont' })),
    extraire: (o) => ipcRenderer.invoke('import:extraire', o || {}).catch(() => ({ ok: false, motif: 'pont' })),
    images: (urls) => ipcRenderer.invoke('import:images', Array.isArray(urls) ? urls : []).catch(() => ({ ok: false, motif: 'pont' })),
    detecter: (o) => ipcRenderer.invoke('import:detecter', o || {}).catch(() => ({ ok: false, motif: 'pont' })),
  },
  // L'aperçu 3D de Fal.ai, téléchargé et compressé par le processus principal (modele3d.js).
  modele3dPreparer: (url) => ipcRenderer.invoke('modele3d:preparer', String(url || '')).catch(() => ({ ok: false, detail: 'pont' })),
  // Rend toujours un objet : { ok:true, … } ou { ok:false, motif:'…' }.
  // ⚠ Jamais d'exception vers la page : une fenêtre qui plante sur un refus de
  // droit est plus difficile à comprendre qu'une fenêtre qui l'affiche.
  // ⚠⚠ UN DÉLAI MAXIMUM, ET C'EST LA CORRECTION LA PLUS IMPORTANTE DE CE FICHIER.
  // Il n'y en avait AUCUN. Le `.catch` ne se déclenche que sur un REJET ; une
  // opération qui ne se termine jamais ne rejette pas — elle reste en suspens. La
  // promesse ne se règle donc jamais, et la fenêtre native attend indéfiniment,
  // sans message et sans moyen de savoir pourquoi. Vécu le 2026-08-07 : la fenêtre
  // Imprimantes restait sur « Lecture de l'état… » pour toujours, et j'ai d'abord
  // cherché le défaut dans l'opération plutôt que dans l'absence de délai.
  //
  // ⚠ ET C'EST STRUCTUREL, pas propre à une fenêtre : chaque fenêtre devait sinon
  // poser son propre garde, sur chaque appel. En oublier un — ce que j'ai fait —
  // suffit à figer l'écran.
  //
  // 25 secondes, parce que certaines opérations sont LÉGITIMEMENT longues : une
  // étiquette demandée à un transporteur, un test d'impression, une rédaction par
  // le service d'IA. Trop court abandonnerait un travail en cours ; l'important
  // n'est pas d'être rapide, c'est de finir par répondre.
  appeler: (op, ...args) => {
    let fini = false;
    const nom = String(op || '');
    const attente = ipcRenderer.invoke('pont:appeler', nom, args)
      .then((r) => { fini = true; return r; })
      .catch(() => { fini = true; return { ok: false, motif: 'pont_indisponible' }; });
    // ⚠ L'ENREGISTREMENT D'UN PRODUIT DEPOSE SES PHOTOS DANS LE STOCKAGE : sur
    // une connexion de boutique, 25 s ne suffisent pas toujours. Le plafond
    // sonnait, la fenetre affichait << n'a pas repondu a temps >>... et la fiche
    // s'enregistrait quand meme derriere — une invitation au doublon
    // (2026-08-08). 90 s pour cette operation-la, 25 s pour tout le reste :
    // l'important n'est pas d'etre rapide, c'est de finir par repondre VRAI.
    // Liste JUMELLE de LIMITES_PONT (main.js) : ici +5 s, pour que le
    // principal reponde toujours en premier et que son verdict arrive entier.
    /* ══════════════════════════════════════════════════════════════════════
       LES PLAFONDS VIENNENT DU PROCESSUS PRINCIPAL — ILS NE SONT PLUS RECOPIES
       ⚠⚠ IL Y AVAIT DEUX TABLES JUMELLES, TENUES A LA MAIN. Celle-ci ignorait
       << photos:traiter >> : le plafond applique etait donc le defaut, VINGT-CINQ
       SECONDES, pendant que l autre table annoncait trois minutes. Le retrait de
       mannequin, qui enchaine trois modeles, se faisait donc refuser a chaque
       fois — et le travail CONTINUAIT derriere, jusqu a aboutir et se facturer,
       sur un ecran qui affichait << modele delai >>. Deux jours a chercher
       ailleurs.
       ⚠ ET LE GARDE-FOU NE VOYAIT RIEN : il verifie que les deux listes
       d OPERATIONS concordent, jamais leurs DELAIS. Une operation absente d une
       table n est pas une operation manquante — c est une operation muette.
       ⚠ POURQUOI PAS UN MODULE PARTAGE : ce prechargement tourne en BAC A SABLE,
       ou << require >> ne sait pas lire un fichier voisin. On demande donc la
       table au processus principal, une fois, a la premiere operation. Un
       aller-retour synchrone, et plus jamais de recopie.
       ══════════════════════════════════════════════════════════════════════ */
    if (!LONGUES) {
      try { LONGUES = ipcRenderer.sendSync('pont:limites') || {}; }
      catch (e) { LONGUES = {}; }
    }
    /* ⚠ LE PLAFOND DU PRECHARGEMENT EST PLUS LARGE QUE CELUI DU PRINCIPAL : il est
       le filet du filet. S il sonnait le premier, il masquerait le verdict
       precis du principal par un << delai >> sans detail. */
    const limite = (LONGUES[nom] || 20000) + 5000;
    const plafond = new Promise((resoudre) => {
      setTimeout(() => { if (!fini) resoudre({ ok: false, motif: 'delai' }); }, limite);
    });
    return Promise.race([attente, plafond]);
  },

  /* ══ LA DÉCISION DE MISE À JOUR — SA DEMANDE DU 2026-09-10 ════════════════
     « Installation des mises à jour aussi doit être en natif. »
     ⚠⚠ POURQUOI ÇA NE PASSE PAS PAR `appeler`. Cette voie-là mène à la fenêtre
     PRINCIPALE, donc au site et à sa session — et c'est exactement ce dont la
     mise à jour ne doit PAS dépendre. Le toast qu'elle remplace en dépendait :
     page pas encore chargée, page plus ancienne que la coquille, page plantée,
     et dans les trois cas la coquille installait sans rien demander. Une
     décision de mise à jour appartient à la coquille seule.
     ⚠ LE CANAL EXISTE DÉJÀ (`maj:decision`) : on l'ouvre à la fenêtre native,
     on n'en invente pas un second qui divergerait. Le principal filtre la
     valeur (0 = maintenant, sinon 2, 4 ou 8) — une fenêtre est un document,
     elle peut envoyer n'importe quoi.
     ⚠ UN SEUL VERBE, UN SEUL NOMBRE. Pas de « annuler », pas de « repousser
     encore » : le redémarrage est forcé côté principal, et un verbe qui ne peut
     rien annuler serait un mensonge dans le pire moment. */
  majDecision: (heures) => ipcRenderer.invoke('maj:decision', parseInt(heures, 10) || 0)
    .catch((e) => ({ ok: false, motif: 'echec', detail: String((e && e.message) || e) })),

  // Fermer proprement — la fenêtre n'a pas de barre de menu à elle.
  /* ══ LE MENU DE L APPLICATION, POUR L ÉCRAN DE CONNEXION ══════════════════
     ⚠⚠ SES MOTS DU 2026-09-11 : « mauvaise nouvelle le menu n apparaît plus ».
     Deux tentatives avant celle-ci, et les deux ratées pour la même raison de
     fond : une vue native recouvre TOUT ce que la page dessine.
       · 5.20.0 — je descends la vue sous la barre de la page. Elle se voit, et
         ses panneaux s ouvrent dessous : visible, morte.
       · 5.22.0 — je montre la barre NATIVE d Electron. Elle ne se dessine pas :
         la fenêtre a sa barre de titre masquée (`titleBarStyle: hidden`), il n y
         a donc aucun cadre où la peindre. Plus de menu du tout.
     ⚠ CE QUI PASSE PAR-DESSUS UNE VUE NATIVE : une autre fenêtre du SYSTÈME. Un
     menu contextuel en est une. On garde donc le menu natif — construit depuis
     toujours à partir du même modèle — et on le fait sortir en POPUP, sous une
     barre que l écran de connexion dessine lui-même.
     ⚠ `labels` SEULEMENT : la fenêtre reçoit les intitulés du premier niveau, pas
     les entrées ni leurs actions. Le contenu ne quitte jamais la coquille — une
     seconde copie du menu est exactement ce que `src/menubar.js` raconte avoir
     payé. */
  menuLabels: () => ipcRenderer.invoke('cnxmenu:labels').catch(() => []),
  /* ⚠⚠⚠ LA SORTIE DE SECOURS DU CADRE (2026-09-13), ET ELLE NE DEPEND D AUCUN
     MENU. L interrupteur `cadreNatif` s eteint par l entree << Cadre natif :
     allumer / eteindre >> du menu Affichage — et `actionApp` affirme en
     commentaire que l essai est << sans risque >> puisque la meme entree
     l eteint. C EST FAUX QUAND LA BARRE NE VIENT PAS : le cadre recouvre la
     page du site, la barre est dessinee a partir d un modele qui peut tarder ou
     ne jamais arriver, et l interrupteur vit DANS cette barre. Vecu le
     2026-09-12 : plus d administration du tout au lancement, et plus rien pour
     revenir en arriere.
     ➡ UNE PORTE DE SORTIE QUI PASSE PAR LA PIECE QU ON VEUT QUITTER N EST PAS
       UNE PORTE DE SORTIE.
     ⚠ UN VERBE ETROIT PLUTOT QU UN PASSE-PLAT VERS `actionApp` : celui-ci ne
     sait faire qu UNE chose, et le processus principal ne l accepte que de la
     vue du cadre. Un passe-plat generique laisserait n importe quelle fenetre
     native declencher n importe quelle action de l application. */
  cadreEteindre: () => ipcRenderer.invoke('cadre:eteindre').catch(() => false),
  /* La recherche partout (Ctrl+K, 2026-10-27) : un verbe étroit, qui n'ouvre que la palette — elle-même ne lit
     que par l'opération recherche:partout du site, chaque sorte selon son droit. */
  recherchePartout: () => ipcRenderer.send('recherche:partout:ouvrir'),
  /* ⚠ LE PANNEAU FLOTTANT, PAS LE MENU DU SYSTÈME. Le second s ouvrait bien
     au-dessus de la vue native, mais il PREND LA SOURIS : une fois ouvert,
     glisser sur l intitulé voisin ne faisait plus rien. Le panneau, lui, est une
     petite fenêtre de l application affichée SANS PRENDRE LE FOYER — le survol
     continue d atteindre la barre. Mêmes canaux que les écrans ancrés.
     ⚠ `x` ET `y` SONT CEUX DU BOUTON dans la vue, en pixels de page : la
     coquille y ajoute la position de la fenêtre et le facteur de zoom. */
  /* ⚠ LA LANGUE. Elle ne passe pas par `appeler` : ce canal-là va au SITE, et
     la langue est un réglage du POSTE — elle doit répondre même quand la page
     principale ne répond pas, c est-à-dire exactement à l écran de connexion.
     ⚠ `langue()` REND TOUJOURS QUELQUE CHOSE : en cas de refus, « fr ». Un
     écran qui attend une langue et reçoit une exception ne s affiche pas. */
  /* ⚠ LA RÉPONSE DE LA BOÎTE DE DÉCONNEXION. Un `send`, pas un `invoke` : la
     boîte n'attend rien en retour, elle annonce et se fait fermer. Un aller
     simple qui n'a rien à attendre ne doit pas ouvrir de promesse — c'est une
     promesse de plus qui peut rester en l'air. */
  deconnexionReponse: (oui) => ipcRenderer.send('deconnexion:reponse', !!oui),
  /* ══ LES BOÎTES DE DIALOGUE EN VRAIES FENÊTRES (2026-11-27, sa demande) — fenetres/dialogue.js ══
     `dialogue(o)` ouvre la boîte (modale, fille de la fenêtre qui demande) et rend sa réponse :
     'oui' | 'non' | { valeur } | l'id d'un bouton | null. ⚠ UNDEFINED veut dire « pas de boîte native
     possible » (pont refusé) : le socle retombe alors sur sa boîte dessinée dans la page. */
  dialogue: (o) => ipcRenderer.invoke('dialogue:demander', o || {}).catch(() => undefined),
  dialogueReponse: (r) => ipcRenderer.send('dialogue:reponse', r == null ? null : r),
  dialogueTaille: (h) => ipcRenderer.send('dialogue:taille', parseInt(h, 10) || 0),
  /* ══ LES BOÎTES-FORMULAIRES EN VRAIES FENÊTRES (2026-11-27, phase 2) — src/boite-native.js ══
     boite({ nom, args, titre }) : la coquille rouvre la page en mode « boîte seule » dans une fenêtre modale
     fille et rend { fini, message, type } à sa fermeture — UNDEFINED si c'est impossible (la mère ouvre alors
     sa boîte chez elle). boiteTaille / boiteFin : dits par la page fille. */
  boite: (o) => ipcRenderer.invoke('boite:ouvrir', o || {}).catch(() => undefined),
  boiteTaille: (l, h) => ipcRenderer.send('boite:taille', parseInt(l, 10) || 0, parseInt(h, 10) || 0),
  boiteFin: (info) => ipcRenderer.send('boite:fin', info || {}),
  /* Le code à 6 chiffres avant une exportation (fenetres/code-export.js) : le code tapé, ou
     null pour « annuler ». C'est le principal qui le fait vérifier par le serveur. */
  codeExportReponse: (code) => ipcRenderer.send('codeexport:reponse', code == null ? null : String(code)),
  langue: () => ipcRenderer.invoke('langue:lire').catch(() => 'fr'),
  langueEcrire: (l) => ipcRenderer.invoke('langue:ecrire', String(l || 'fr'))
    .catch(() => 'fr'),
  menuPanneau: (label, x, y) => ipcRenderer.send('menu:panneau',
    String(label || ''), Math.round(x) || 0, Math.round(y) || 0, 'bas'),
  menuPanneauFermer: () => ipcRenderer.send('menu:panneau:fermer'),
  fermer: () => ipcRenderer.send('pont:fermer'),
  /* (2026-11-29, sa demande : « à la connexion, on n'est pas capable de déplacer la fenêtre ») La vue de connexion
     couvre toute la fenêtre principale : sa barre « Fichier Affichage Aide » doit pouvoir la tirer. Mêmes canaux que la
     barre du site (win:glisse:*) — aucune coordonnée ne traverse le pont, le principal lit lui-même le curseur. */
  fenetreGlisserDebut: () => ipcRenderer.send('win:glisse:debut'),
  fenetreGlisserBouge: () => ipcRenderer.send('win:glisse:bouge'),
  fenetreGlisserFin: () => ipcRenderer.send('win:glisse:fin'),
  fenetreBasculerMax: () => ipcRenderer.send('win:togglemax'),
  /* (2026-10-19) La fenêtre se remet AU PREMIER PLAN (restaurée si réduite). La préparation l'appelle
     après la création et l'impression d'une étiquette : elle passait derrière la fenêtre principale. */
  premierPlan: () => ipcRenderer.send('pont:premierPlan'),
  /* Les vignettes d'étiquette, fichiers TEMPORAIRES du poste (2026-10-19) : voir main.js. */
  vignettesLire: (id) => ipcRenderer.invoke('etiquette:vignettes:lire', String(id || '')).catch(() => []),
  vignettesGarder: (id, pages) => ipcRenderer.invoke('etiquette:vignettes:garder', String(id || ''), Array.isArray(pages) ? pages.slice(0, 8) : []).catch(() => false),
  vignettesPurger: (id) => ipcRenderer.invoke('etiquette:vignettes:purger', String(id || '')).catch(() => false),
  vignettesListe: () => ipcRenderer.invoke('etiquette:vignettes:liste').catch(() => []),
  /* LA PHOTO EN GRAND, DANS SA PROPRE FENETRE (2026-10-01, sa demande). Un canal
     etroit : un identifiant et la liste de la page (id, nom, code) — jamais
     l image elle-meme, que la fenetre demande seule par studio:vignettes. */
  ouvrirVisionneuse: (id, liste) => ipcRenderer.invoke('fenetre:visionneuse', String(id || ''),
    Array.isArray(liste) ? liste.slice(0, 200) : []).catch(() => false),
  /* ⚠ << J'AI UNE SAISIE EN COURS >>. Le bouton de fermeture DESSINÉ dans la page
     passe par `fermer` ci-dessus, donc la page peut demander avant de partir.
     Mais le bouton X du CADRE DE WINDOWS, lui, ne traverse pas la page : le
     principal ferme la fenêtre et personne n'a rien demandé. La page lève donc ce
     drapeau dès qu'il y a quelque chose à perdre, et le principal s'en sert pour
     poser la question à SA place, avant de laisser partir.
     ⚠ Un canal ÉTROIT, un booléen : le préchargement n'expose toujours aucun
     `ipcRenderer` brut (une page pourrait sinon émettre n'importe quel message
     vers le principal, y compris ceux de la fenêtre principale). */
  brouillonSale: (on) => ipcRenderer.send('pont:brouillonSale', !!on),

  /* ⚠ LE REPLI DU BANDEAU DE TOTAUX (2026-09-14) — un réglage de POSTE, donc il
     va dans `reglages.json` et non en Turso : c'est la hauteur de l'écran qui
     décide, et l'écran du comptoir n'est pas celui du bureau.
     ⚠ `send` ET NON `invoke` : la page a déjà replié le bandeau quand elle
     appelle. Attendre une réponse pour un changement de classe déjà fait
     n'ajouterait qu'une promesse à tenir — et, si le disque refuse, le pire est
     que le bandeau revienne à la prochaine ouverture.
     ⚠ Canal ÉTROIT : une clé et un booléen, validés côté principal. */
  tuilesMasquer: (cle, off) => ipcRenderer.send('vue:tuiles', String(cle || ''), !!off),
  /* ⚠ LES MÉMOIRES DE POSTE D UNE FENÊTRE NATIVE (2026-10-25, audit). Chargée en
     data:text/html, la page n a PAS de localStorage (SecurityError) : l échelle
     retenue du poste photo, la mesure IA déjà payée, la vue de la photothèque ne
     survivaient pas à la fermeture. Canal ÉTROIT : une clé d une liste fermée
     (validée côté principal) et une valeur JSON bornée. Lire : valeur omise. */
  /* (2026-11-29) La dernière image du tableau de bord (voir tableau:cache, main.js) : il s'ouvre dessus. */
  tableauCacheLire: () => ipcRenderer.invoke('tableau:cache', {}).catch(() => null),
  tableauCacheEcrire: (valeur) => ipcRenderer.invoke('tableau:cache', { ecrire: true, valeur: valeur }).catch(() => false),
  memoPosteLire: (cle) => ipcRenderer.invoke('poste:memo', { cle: String(cle || '') }).catch(() => null),
  memoPosteEcrire: (cle, valeur) => ipcRenderer.invoke('poste:memo', { cle: String(cle || ''), ecrire: true, valeur: valeur })
    .catch(() => null),

  // ⚠ LE PLEIN ÉCRAN EST UNE ACTION DE FENÊTRE, PAS UNE DONNÉE. Il ne passe donc
  // pas par `appeler` : cette voie-là mène aux données du site et à sa session,
  // et y mêler le pilotage de la fenêtre brouillerait ce qu'elle protège.
  // ⚠ Et c'est un VRAI plein écran du système, pas une classe CSS qui étire un
  // bloc dans une page — l'éditeur du site n'a que la seconde solution parce
  // qu'il vit dans un onglet ; ici la fenêtre existe pour de bon.
  // Rend le nouvel état (true = plein écran) pour que le bouton dise la vérité.
  pleinEcran: () => ipcRenderer.invoke('fenetre:pleinecran').catch(() => null),

  /* (2026-11-18, relooking phase 1) La palette Ctrl K trouve aussi les FONCTIONS DU MENU. Une entrée se
     désigne par son CHEMIN d'indices dans le modèle que la coquille détient déjà (« 2.0.3|Libellé ») —
     jamais par du code : le principal retrouve l'entrée chez lui et la déclenche comme le menu natif. */
  menuEntree: (chemin) => ipcRenderer.invoke('recherche:menu:agir', String(chemin || '')).catch(() => false),
  /* (2026-11-18) La page Réglages : le menu Configuration mis en page par le principal (reglagesPage). */
  reglagesPage: () => ipcRenderer.invoke('reglages:page').catch(() => ({ ok: false, motif: 'pont' })),

  // ⚠ LE SEUL FLUX POUSSÉ VERS UNE FENÊTRE NATIVE, et il existe pour une raison
  // précise. L'affichage client de la caisse doit suivre le scan à l'instant : le
  // faire demander l'état en boucle serait un sondage permanent pour une
  // information que la caisse connaît déjà. Elle la POUSSE donc.
  // ⚠ Et c'est indispensable, pas un confort : la caisse et l'afficheur se
  // parlaient par `BroadcastChannel` et l'événement `storage`, qui exigent tous
  // deux une ORIGINE COMMUNE. Une fenêtre native est chargée en `data:`, son
  // origine est `null` : aucun des deux ne peut l'atteindre.
  // ⚠ ÉCOUTE SEULEMENT. Cette fenêtre ne peut RIEN émettre vers la caisse — elle
  // affiche, elle ne décide de rien, et on doit pouvoir la poser devant une
  // cliente sans y penser à deux fois.
  /* ══ L'ENCAN EN DIRECT (2026-10-20) ══ La console envoie des GESTES ; les deux fenêtres reçoivent
     l'ÉTAT poussé par le moteur (processus principal). ⚠ Le principal refuse tout geste qui ne vient
     pas de la console : l'écran filmé n'a que `lire` et `surEtat` d'utiles. */
  encan: {
    geste: (nom, args) => ipcRenderer.invoke('encan:geste', String(nom || ''), Array.isArray(args) ? args : []).catch(() => ({ ok: false, motif: 'indisponible' })),
    lire: () => ipcRenderer.invoke('encan:lire').catch(() => null),
    ecran: (o) => ipcRenderer.invoke('encan:ecran', { pleinEcran: !!(o && o.pleinEcran) }).catch(() => ({ ok: false })),
    copier: (t) => ipcRenderer.invoke('encan:copier', String(t || '')).catch(() => false),
    // (2026-10-23, lot 3) La lecture du vrai direct : { action: 'brancher', compte } | { action: 'debrancher' } | { action: 'vu' }.
    direct: (o) => ipcRenderer.invoke('encan:direct', { action: String((o && o.action) || ''), compte: String((o && o.compte) || '') }).catch(() => ({ ok: false, motif: 'indisponible' })),
    surEtat: (cb) => {
      const h = (e, etat) => { try { cb(etat); } catch {} };
      ipcRenderer.on('encan:etat', h);
      return () => ipcRenderer.removeListener('encan:etat', h);
    },
  },

  surEtatCaisse: (cb) => {
    const h = (e, etat) => { try { cb(etat); } catch {} };
    ipcRenderer.on('pos:etat', h);
    return () => ipcRenderer.removeListener('pos:etat', h);
  },

  // La fenêtre annonce la hauteur réelle de son contenu ; le principal ajuste.
  // Même raison que la palette : une hauteur devinée d'avance se fait démentir
  // par la moindre ligne ajoutée ou par une mise à l'échelle Windows autre
  // que 100 %.
  // `garder` = true : la fenêtre reste où elle est (juste ramenée dans l'écran
  // si le bas déborde) au lieu d'être recentrée — pour l'assistant Produit, qui
  // se recale à CHAQUE étape.
  ajusterHauteur: (h, garder) => ipcRenderer.send('fenetre:hauteur', Math.round(h) || 0, !!garder),

  // Ouvre le module Journaux depuis une AUTRE fenêtre (lien de retour, #7 7b-2c) —
  // sur l'onglet voulu si la fenêtre s'ouvre à neuf, sinon on lui dit d'y aller.
  // Les fenêtres ancrées n'avaient aucun moyen d'ouvrir une autre section.
  ouvrirJournaux: (onglet) => ipcRenderer.invoke('journaux:ouvrir', String(onglet || '')).catch(() => false),

  /* L ÉDITEUR VISUEL d un modèle promotionnel, dans sa propre fenêtre.
     ⚠⚠ ET C EST ICI QU IL DOIT VIVRE, PAS DANS `preload.js`. Je l avais posé
     dans le préchargement de la FENÊTRE PRINCIPALE : le bouton du Centre
     d impression n y a aucun accès, donc il se serait affiché et n aurait RIEN
     fait — le défaut « le bouton ne fait rien », celui qu on croit être un
     mauvais clic et qu on recommence. C est `verifier-verbes-pont` qui l a
     attrapé, pas la relecture. */
  ouvrirPromoEditeur: (id) => ipcRenderer.invoke('fenetre:promoEditeur', String(id || '')).catch(() => false),
  // (2026-11-22) Recommandations : « regle:new|<id> », « liaison:new|<id> » dans leur fenêtre.
  ouvrirRecoForme: (id) => ipcRenderer.invoke('fenetre:recoForme', String(id || '')).catch(() => false),
  // (2026-11-22) Ramassages : la planification dans sa fenêtre.
  ouvrirRamassagePlan: () => ipcRenderer.invoke('fenetre:ramassagePlan').catch(() => false),
  // (2026-11-22) Photothèque : l aperçu détaché ({ url, nom, code }, ouvrir).
  photoApercu: (d, ouvrir) => ipcRenderer.invoke('fenetre:photoApercu', d && typeof d === 'object' ? { url: String(d.url || ''), nom: String(d.nom || ''), code: String(d.code || '') } : {}, !!ouvrir).catch(() => false),

  /* Ouvre un AUTRE module depuis une fenêtre (#35 : le bouton « Verrous » des
     Journaux, qui pointe vers l'écran sorti de là). Le nom est filtré côté
     principal contre une liste blanche — une fenêtre ne choisit pas ce qu'elle
     ouvre dans l'application, elle le demande. */
  ouvrirModule: (nom) => ipcRenderer.invoke('module:ouvrir', String(nom || '')).catch(() => false),

  /* Les notifications de bureau des rappels (2026-10-02) : sans argument, LIT
     l interrupteur ; avec true / false, le pose. Rend toujours l etat en
     vigueur (null si le principal ne repond pas). Le reglage vit dans le
     POSTE (reglages.json), pas dans le site. */
  rappelsNotif: (v) => ipcRenderer.invoke('rappels:notif', (v === true || v === false) ? v : null).catch(() => null),

  /* ══ ÉCRIRE UN FICHIER D EXPORT — DEPUIS LA FENÊTRE QUI L A DEMANDÉ ════════
     ⚠⚠ POURQUOI CE CANAL EXISTE (2026-08-20, signalé : « ça apparaît dans les
     Import mais rien ne se télécharge »). Une fenêtre native qui demandait un
     fichier faisait partir le téléchargement dans la fenêtre PRINCIPALE, la
     seule qui porte la session. Là, le site le RETIENT volontairement et
     l affiche dans un panneau de la barre latérale — un panneau qui se trouve
     DERRIÈRE la fenêtre native. Message vert, et rien à voir nulle part.
     ⚠ Ce n est PAS une porte vers le disque : le principal impose le dossier
     (Documents\SANDRIZA\Exports, celui du menu « Exports ») et assainit le nom.
     Une fenêtre ne choisit ni où elle écrit, ni comment le fichier s appelle
     vraiment — elle demande, et on lui dit où c est allé.
     ⚠ Le canal existait déjà pour la fenêtre principale (`export:save`) : on
     l ouvre ici, on n en invente pas un second qui divergerait. */
  enregistrerExport: (nom, contenu) => ipcRenderer
    .invoke('export:save', String(nom || ''), String(contenu == null ? '' : contenu))
    .catch((e) => ({ ok: false, error: String((e && e.message) || e) })),
  ouvrirDossierExports: () => ipcRenderer.invoke('export:openFolder').catch(() => false),
  /* Un document HTML changé en PDF par le principal (Atelier, 2026-10-17) :
     `{ pageCss: true }` garde la taille de page que le document déclare, sans
     marge. Le PDF revient en base64 et part ensuite par enregistrerExport —
     aucun chemin n'entre depuis la fenêtre. */
  documentPdf: (html, opts) => ipcRenderer.invoke('doc:pdf', String(html || ''), { pageCss: !!(opts && opts.pageCss) })
    .catch((e) => ({ ok: false, error: String((e && e.message) || e) })),

  /* ══ OU LES EXPORTS ATTERRISSENT — LE LIRE ET LE CHANGER ═══════════════════
     ⚠ La fenetre ne choisit toujours PAS le chemin elle-meme : elle demande
     l ouverture du selecteur, et c est le principal qui montre la boite,
     eprouve l ecriture et enregistre. Le canal reste donc aussi etroit
     qu avant — trois verbes, aucun chemin qui entre depuis la fenetre.
     ⚠ En cas d echec on rend `info:null` plutot que rien : la fenetre doit
     pouvoir dire << je ne sais pas ou c est >> au lieu d afficher un chemin
     vide qui se lirait comme la racine du disque. */
  dossierExports: () => ipcRenderer.invoke('export:dossier').catch(() => null),
  dossierExportsChoisir: () => ipcRenderer.invoke('export:dossierChoisir')
    .catch((e) => ({ ok: false, motif: 'echec', detail: String((e && e.message) || e), info: null })),
  dossierExportsDefaut: () => ipcRenderer.invoke('export:dossierDefaut')
    .catch((e) => ({ ok: false, motif: 'echec', detail: String((e && e.message) || e), info: null })),

  /* ⚠⚠ LE GROUPE `veilleur` EST PARTI LE 2026-09-09, avec l'écran qui était son
     seul appelant. Ses mots : « considérant que l'icône et l'application font
     maintenant office de veilleur tout en un tu peut retirer les menu de
     configuration du veilleur dans les configuration aussi ».
     Six opérations (`etat`, `activer`, `demarrageAuto`, `avecApp`, `relancer`,
     `arreter`) qui pilotaient un SECOND PROCESSUS, disparu en 4.67.0. Le long
     commentaire qui vivait ici expliquait pourquoi elles ne passaient pas par
     `appeler` — « un secret ne traverse pas le pont » — et il avait raison ;
     seulement il n'y a plus ni secret, ni processus, ni fenêtre pour appeler.
     ⚠ LA SURFACE EXPOSÉE PAR UN PRÉCHARGEMENT EST UNE SURFACE D'ATTAQUE : un
     verbe qu'aucune fenêtre n'utilise reste appelable par tout document chargé
     dans une fenêtre native. On ne laisse donc pas traîner ce qui ne sert plus.
     ⚠ Ce qui a survécu, et où : la PAUSE dans le menu de l'icône, l'INTERRUPTEUR
     de la veille dans le menu Affichage (`veille-toggle`), et le retrait de
     l'ancienne entrée de démarrage `--veilleur` au lancement de main.js. */
});

/* (2026-11-18) Dans CHAQUE fenêtre native : (1) « sz-wco » sur <html> quand Windows dessine _ □ ✕ dans la tête (fenêtre
   sans cadre — le socle fait alors de la tête la poignée de la fenêtre) ; (2) un nom coupé par « … » dans un tableau montre
   son texte entier au survol. Ici et non dans la page : le préchargement est le seul code que TOUTES les fenêtres partagent. */
try {
  const _szWco = () => {
    try { const o = navigator.windowControlsOverlay; document.documentElement.classList.toggle('sz-wco', !!(o && o.visible)); } catch (e) {}
  };
  /* (2026-11-18, sa capture : bande _ □ ✕ restée blanche sur une fenêtre voilée par une boîte de dialogue) La bande prend
     la couleur RÉELLEMENT peinte en haut à droite : on empile les fonds des éléments sous ce point (voile compris, avec
     sa transparence) et on l'envoie à la coquille. Refaite à chaque changement de la page (boîte ouverte, thème…). */
  /* ⚠⚠ (2026-12-13, sa capture : bande _ □ ✕ NOIRE « au changement » de thème) Pendant la transition du fond, Chromium rend
     la couleur intermédiaire en « oklab(0.21 -0.01 -0.03) » (interpolation entre rgb() et color-mix) : des valeurs de 0 à 1,
     parfois négatives, que la lecture par expression régulière prenait pour du 0-255 → du NOIR, et la transition finie ne
     touche pas au DOM : rien ne renvoyait la bonne couleur. ➡ On ne déchiffre plus le texte : le navigateur PEINT la couleur
     sur un canevas d'un pixel et on relit les octets sRGB (toutes notations : rgb, color(), oklab, lab, oklch…). */
  let _szCx = null;
  const _szRgba = (css) => {
    try {
      if (!_szCx) { const cv = document.createElement('canvas'); cv.width = cv.height = 1; _szCx = cv.getContext('2d', { willReadFrequently: true }); }
      _szCx.clearRect(0, 0, 1, 1);
      _szCx.fillStyle = 'rgba(0,0,0,0)'; _szCx.fillStyle = String(css || '');
      _szCx.fillRect(0, 0, 1, 1);
      const d = _szCx.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2], d[3] / 255];
    } catch (e) { return null; }
  };
  const _szCouleurCoin = () => {
    try {
      const pile = document.elementsFromPoint(Math.max(0, innerWidth - 8), 8) || [];
      let c = [255, 255, 255];
      for (let i = pile.length - 1; i >= 0; i--) {
        const p = _szRgba(getComputedStyle(pile[i]).backgroundColor || '');
        if (!p || !(p[3] > 0)) continue;
        const a = p[3];
        c = c.map((v, k) => v * (1 - a) + p[k] * a);
      }
      const hex = '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
      const clair = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) > 140;
      return { couleur: hex, symbole: clair ? '#1f2533' : '#e8ecf2' };
    } catch (e) { return null; }
  };
  let _szBandeT = 0, _szBandeDer = '';
  const _szBande = () => {
    if (!document.documentElement.classList.contains('sz-wco')) return;
    clearTimeout(_szBandeT);
    _szBandeT = setTimeout(() => {
      const r = _szCouleurCoin(); if (!r) return;
      // (2026-11-19) Plus de « déjà envoyée » ici : la coquille pouvait avoir remis son défaut entre-temps, et la bande restait
      // fausse. Le tri des doublons se fait côté coquille (_overlay compare à la bande RÉELLEMENT posée).
      _szBandeDer = r.couleur + r.symbole;
      try { ipcRenderer.send('fenetre:bande', r.couleur, r.symbole); } catch (e) {}
    }, 120);
  };
  window.addEventListener('DOMContentLoaded', () => {
    _szWco();
    _szBande();
    // (2026-12-13) La fin d'une transition de fond ne touche pas au DOM : sans ceci la bande garde la couleur du milieu.
    document.addEventListener('transitionend', _szBande, true);
    document.addEventListener('transitioncancel', _szBande, true);
    try { new MutationObserver(_szBande).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'data-sz-teinte', 'data-sz-theme'] }); } catch (e) {}
    try { const o = navigator.windowControlsOverlay; if (o && o.addEventListener) o.addEventListener('geometrychange', _szWco); } catch (e) {}
    document.addEventListener('mouseover', (ev) => {
      try {
        const t = ev.target;
        if (!t || !t.closest || t.title || !t.closest('tbody td')) return;
        if (t.scrollWidth > t.clientWidth + 1) t.title = (t.textContent || '').trim();
      } catch (e) {}
    }, true);
  });
} catch (e) {}

/* ══ LE CADRE NATIF PORTE LA BARRE DU SITE (2026-12-02, sa décision « barres + barre latérale ») ══════════════════════
   Le mode natif n'a pas de page du site : la barre de menus, la barre latérale (Épuré) et la barre d'état — appbar.js,
   exécuté TEL QUEL dans le cadre (src/cadre-barre.js) — ont besoin de `window.sandrizaDesktop`, comme dans la
   page. ⚠ SEULEMENT pour la vue du cadre (`--sz-cadre`, posé par main.js) : les autres fenêtres natives n'en ont rien à
   faire. Mêmes canaux que src/preload.js ; main.js les accepte de la vue du cadre (_deLaPrincipale).
   ⚠ menuModele ne fait RIEN ici : en mode natif, le modèle du menu est construit par la coquille (menu-natif.js, entrées
   TRADUITES) — celui d'appbar.js, non traduit, l'écraserait. */
try {
  const _argv = (process && process.argv) || [];
  if (_argv.indexOf('--sz-cadre') >= 0) {
    const _v = _argv.find((a) => String(a).indexOf('--sz-version=') === 0);
    const _ecoute = (canal) => (cb) => {
      if (typeof cb !== 'function') return () => {};
      const h = (e, x) => { try { cb(x); } catch (er) {} };
      ipcRenderer.on(canal, h);
      return () => ipcRenderer.removeListener(canal, h);
    };
    contextBridge.exposeInMainWorld('sandrizaDesktop', {
      isDesktop: true,
      menuBarreSite: true,
      cadreNatif: true,
      version: _v ? String(_v).slice('--sz-version='.length) : '',
      menuAction: (nom) => ipcRenderer.invoke('menu:action', String(nom || '')).catch(() => false),
      menuReglages: () => ipcRenderer.invoke('menu:reglages').catch(() => ({})),
      menuSetReglage: (cle, valeur) => ipcRenderer.invoke('menu:set', String(cle || ''), valeur).catch(() => ({})),
      menuModele: () => Promise.resolve(true),
      onMenuReglages: _ecoute('menu:reglages'),
      menuLangue: () => ipcRenderer.invoke('menu:langue').catch(() => null),
      surMenuLangue: (cb) => { _ecoute('menu:langue:changee')((l) => cb(String(l || 'fr'))); },
      onMajProgression: _ecoute('maj:progression'),
      themeChange: (sombre) => ipcRenderer.send('theme:changer', !!sombre),
      bandeauTitre: (color, symbol) => ipcRenderer.send('chrome:titlebar', String(color || ''), String(symbol || '')),
      recherchePartout: () => ipcRenderer.send('recherche:partout:ouvrir'),
      menuPanneau: (label, x, y, ancrage) => ipcRenderer.send('menu:panneau', String(label || ''), Number(x) || 0, Number(y) || 0, String(ancrage || 'bas')),
      menuPanneauFermer: () => ipcRenderer.send('menu:panneau:fermer'),
      dockCacher: () => ipcRenderer.send('dock:cacher'),
      dockVoiler: (visible) => ipcRenderer.send('dock:voiler', !!visible),
      minimize: () => ipcRenderer.send('win:minimize'),
      fenetreGlisserDebut: () => ipcRenderer.send('win:glisse:debut'),
      fenetreGlisserBouge: () => ipcRenderer.send('win:glisse:bouge'),
      fenetreGlisserFin: () => ipcRenderer.send('win:glisse:fin'),
      fenetreBasculerMax: () => ipcRenderer.send('win:togglemax'),
      getAutoLaunch: () => ipcRenderer.invoke('autolaunch:get').catch(() => false),
      // ce que la barre lit de la PAGE dans le mode classique (session, droits, mémoire) — tiré de l'application
      cadreEtat: () => ipcRenderer.invoke('cadre:etat').catch(() => null),
      cadreMemo: (cle, valeur) => ipcRenderer.invoke('cadre:memo', String(cle || ''), valeur == null ? null : String(valeur)).catch(() => false),
      onCadreEtat: _ecoute('cadre:etat'),
    });
  }
} catch (e) {}
