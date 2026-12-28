'use strict';

/*
 * EXÉCUTER LE SCRIPT D'UNE FENÊTRE, PAS SEULEMENT LE COMPILER
 * =============================================================================
 * ⚠ CE FICHIER EXISTE À CAUSE D'UNE PANNE QUI A COÛTÉ QUATRE VERSIONS PUBLIÉES.
 *
 * La fenêtre Imprimantes restait sur « Lecture de l'état… » indéfiniment. Le
 * garde-fou disait « tout est sain », parce qu'il COMPILE le script produit. Or la
 * faute était une variable libre — `s`, laissée orpheline en retirant par mégarde
 * un `forEach` — et une variable libre est parfaitement licite à la compilation :
 * elle n'échoue qu'à la lecture, à l'exécution. Le dessin s'arrêtait donc juste
 * avant la ligne qui remplit l'écran, et l'erreur était avalée.
 *
 * Compiler prouve que le texte est du JavaScript. Cela ne prouve pas qu'il marche.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠⚠ DEUX FAUX DÉPARTS, LE MÊME JOUR, ET IL FAUT LES GARDER ÉCRITS : cet outil a
 * d'abord été construit DEUX FOIS de travers, chaque fois en reproduisant très
 * exactement l'aveuglement qu'il devait corriger. Il annonçait « aucune faute »
 * sur des fenêtres dont le code de dessin levait réellement une erreur.
 *
 *   1. `process.on('unhandledRejection')` NE VOIT PAS les rejets nés dans un
 *      contexte `vm` : cette détection est rattachée au contexte principal.
 *      Mesuré sur un cas minimal. → on intercepte donc à la source, dans le faux
 *      pont, avec `surveille()` : c'est le seul point par lequel on est certain
 *      de passer.
 *   2. UN `Proxy` COMME OBJET GLOBAL SUPPRIME L'ERREUR. Avec un objet simple,
 *      lire un nom inexistant lève « n'est pas défini » ; avec un mandataire, la
 *      même lecture rend `undefined` EN SILENCE, et le piège `has` n'est même pas
 *      consulté. Mon détecteur de variables libres ne pouvait rien détecter — et
 *      il rendait muette la faute même qu'il cherchait. → objet simple, et c'est
 *      le moteur qui lève, pas nous.
 *
 * Ces deux fautes n'ont été trouvées qu'en INJECTANT un défaut exprès pour voir si
 * l'outil le voyait. Un contrôle qu'on n'a pas essayé de tromper ne vaut rien :
 * `tools/banc-executer-page.js` fait cette injection, et il doit rester vert.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Le script tourne dans un contexte isolé, avec un faux document et un faux pont
 * qui RÉPOND — indispensable : le premier essai n'avait pas de pont, la réponse
 * était donc un refus, la fenêtre affichait poliment « indisponible », et le code
 * du dessin (le seul cassé) n'était jamais atteint.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠⚠ TROISIÈME AVEUGLEMENT, TROUVÉ LE 2026-09-04 — ET IL A LAISSÉ PASSER UNE
 * FENÊTRE RÉELLEMENT MORTE. En retirant le bouton « Fermer » du pied des
 * fenêtres, le balisage d'`imprimantes.js` est parti mais son gestionnaire est
 * resté :
 *
 *     document.getElementById('btn-fermer').onclick = function(){ … };
 *
 * Dans un vrai navigateur, `getElementById` d'un identifiant ABSENT rend `null`,
 * et lire `.onclick` dessus lève — l'initialisation entière s'arrête, la fenêtre
 * s'ouvre morte. Ici, le faux document rendait un élément complaisant : aucune
 * erreur, et le garde annonçait « OK imprimantes.js ». Exactement l'aveuglement
 * que ce fichier existe pour corriger, une troisième fois, sous une autre forme.
 *
 * ⚠ LE REMÈDE NE PEUT PAS ÊTRE « rendre null pour tout ce qui n'est pas encore
 * dessiné » : un gestionnaire d'étape 3 se branche quand l'étape 3 paraît, et un
 * cas d'épreuve n'en dessine qu'une. On rendrait des null partout, donc des
 * fautes inventées. La question juste est plus étroite : **le fichier écrit-il ce
 * `id="…"` QUELQUE PART ?** Un identifiant qu'aucun balisage ne produit est mort
 * à coup sûr ; un identifiant produit ailleurs dans le fichier ne prouve rien
 * contre le cas courant. D'où `opts.ids`, relevé sur la page ENTIÈRE par
 * l'appelant.
 * ⚠ Et c'est OPTIONNEL : sans `opts.ids`, l'ancien comportement complaisant
 * reste — `banc-executer-page.js` continue de mesurer ce qu'il mesurait.
 * ─────────────────────────────────────────────────────────────────────────────
 * * ⚠ CE N'EST PAS UN NAVIGATEUR. Le faux document est complaisant : il accepte tout
 * et ne dessine rien. Ce contrôle ne dit donc pas « la fenêtre est belle » ; il dit
 * « la fenêtre ne meurt pas en silence », ce qui est ce qui nous manquait.
 */

const vm = require('vm');

// Le message qu'une fenêtre native reçoit réellement en touchant au stockage : son
// document est chargé en `data:`, son origine est nulle. Mesuré le 2026-08-06.
const _SEC = 'SecurityError (origine null) — le stockage est inaccessible à une fenêtre native';

// ── UN FAUX DOCUMENT COMPLAISANT ────────────────────────────────────────────
// Chaque élément accepte n'importe quelle propriété et n'importe quel appel. Le
// but n'est pas de simuler un navigateur — c'est de laisser le script ALLER AU
// BOUT pour voir s'il trébuche.
// ⚠ ON COMPTE LES ÉCRITURES D'ÉCRAN, et ce n'est pas une statistique : c'est la
// preuve que l'essai a bien traversé le code de DESSIN. Sans elle, un jeu de
// réponses mal formé ferait prendre le chemin du refus à la fenêtre, l'outil
// dirait « aucune faute », et l'on croirait avoir vérifié quelque chose.
const faireElement = (compteur) => ({
  get innerHTML() { return this._html || ''; },
  set innerHTML(v) {
    this._html = v;
    if (compteur && String(v).length > 40) compteur.ecritures++;
    /* ⚠ ON GARDE AUSSI LE TEXTE ÉCRIT, pas seulement le compte. Compter prouve
       que la fenêtre a dessiné QUELQUE CHOSE ; il faut parfois prouver qu'elle a
       dessiné CECI. Un cas d'épreuve qui ne distingue pas la version saine de la
       version cassée ne prouve rien — et un bouton absent ne fait pas mourir la
       page, il la laisse simplement incomplète, donc verte. Voir `exige` dans
       verifier-fenetres.js. */
    if (compteur && compteur.ecrit) compteur.ecrit.push(String(v));
  },
  /* ⚠ `style` N'EST PAS UN OBJET NU : c'est une CSSStyleDeclaration, et elle a des
     MÉTHODES. Sans `setProperty`, toute fenêtre qui pose une variable CSS
     (`--quelque-chose`) meurt ici — et il n'y a pas d'autre façon d'en poser une,
     `style.maVariable` n'existe pas. Trouvé le 2026-09-11 sur la barre de menus de
     l'écran de connexion : le banc a refusé, et il avait raison de refuser, mais
     le défaut était DANS CE FAUX DOCUMENT, pas dans la fenêtre.
     ⚠ Même famille que le contexte 2D ajouté le 2026-09-08 : un faux document
     incomplet ne dit pas « je ne sais pas faire », il fait ÉCHOUER du code sain. */
  style: { setProperty() {}, removeProperty() {}, getPropertyValue() { return ''; } },
  dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
  children: [], childNodes: [], attributes: {},
  // ⚠ PAS de `innerHTML` en propriété simple ici : dans un littéral d'objet la
  // dernière définition gagne, et elle écraserait l'accesseur ci-dessus — le
  // compteur resterait à zéro sans que rien ne le signale.
  /* ⚠⚠ `textContent` COMPTE AUSSI, ET IL NE COMPTAIT PAS. Le compteur ne
     regardait que `innerHTML` : une fenêtre qui dessine en posant du TEXTE dans
     des éléments déjà présents dans le gabarit — ce que fait la fenêtre du
     veilleur, et ce qui est la bonne façon d'écrire un état — était déclarée
     « ne dessine RIEN », alors que son dessin s'était parfaitement exécuté.
     Le contrôle accusait donc le jeu de réponses au lieu d'accuser sa propre
     cécité, et la seule façon de le faire taire aurait été de réécrire la
     fenêtre en `innerHTML` pour plaire à la mesure. C'est l'inverse qu'il faut
     faire : la mesure suit le code, pas le contraire.
     ⚠ Seuil plus bas que pour `innerHTML` (40) : du texte est bien plus dense
     que du balisage. 12 caractères laissent passer une vraie phrase d'état et
     écartent un compteur (« 3 ») ou une pastille. */
  get textContent() { return this._texte || ''; },
  set textContent(v) {
    this._texte = v;
    if (compteur && String(v).length > 12) compteur.ecritures++;
    if (compteur && compteur.ecrit) compteur.ecrit.push(String(v));
  },
  outerHTML: '', value: '', checked: false,
  disabled: false, selected: false, id: '', className: '', tagName: 'DIV',
  files: [], options: [], selectedIndex: 0, scrollHeight: 100, offsetHeight: 100,
  appendChild(c) { this.children.push(c); return c; },
  removeChild() {}, replaceChild() {}, insertBefore() {}, remove() {},
  setAttribute() {}, getAttribute() { return null; }, removeAttribute() {},
  hasAttribute() { return false; },
  addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true; },
  focus() {}, blur() {}, click() {}, scrollIntoView() {}, select() {},
  /* ⚠⚠ UNE TOILE, PARCE QUE LE FAUX DOM N EN AVAIT PAS — ET TROIS FENÊTRES EN
     DESSINENT (2026-09-10). `connexion.js` (le casse-tête à glissière),
     `logotheque.js` et `studio.js` appellent `getContext`. Sans cette méthode,
     un cas d'épreuve qui atteint le dessin meurt sur
     « bg.getContext is not a function » — et les deux autres fenêtres passaient
     au VERT depuis des mois uniquement parce que leur cas n'atteignait jamais
     leur toile. Le trou n'était donc pas dans les fenêtres : il était ICI, et il
     rendait tout code de dessin sur toile INÉPROUVABLE.

     ⚠ CE CONTEXTE NE DESSINE RIEN, ET C'EST SUFFISANT. Ce que le banc doit
     prouver, c'est que le code de dessin S'EXÉCUTE SANS LEVER — pas que les
     pixels sont beaux (ça, c'est `banc-contraste-rendu.js`, dans un vrai
     Chrome). Chaque verbe rend donc ce que l'appelant attend de lui plutôt que
     `undefined` : `createLinearGradient` doit rendre un objet qui a
     `addColorStop`, et `getImageData` un objet qu'on peut repasser à
     `putImageData`. Rendre `undefined` ferait mourir la ligne suivante, et on
     accuserait la fenêtre d'un défaut du harnais. */
  getContext() {
    const rien = () => {};
    return {
      fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', globalAlpha: 1,
      lineCap: 'butt', lineJoin: 'miter', textAlign: 'start', textBaseline: 'alphabetic',
      fillRect: rien, strokeRect: rien, clearRect: rien, drawImage: rien,
      beginPath: rien, closePath: rien, moveTo: rien, lineTo: rien, arc: rien,
      arcTo: rien, ellipse: rien, rect: rien, quadraticCurveTo: rien,
      bezierCurveTo: rien, fill: rien, stroke: rien, clip: rien,
      save: rien, restore: rien, translate: rien, rotate: rien, scale: rien,
      setTransform: rien, transform: rien, setLineDash: rien,
      fillText: rien, strokeText: rien,
      measureText: () => ({ width: 40, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }),
      createLinearGradient: () => ({ addColorStop: rien }),
      createRadialGradient: () => ({ addColorStop: rien }),
      createPattern: () => null,
      /* Les données sont VRAIES (un tableau de la bonne taille) : du code qui
         parcourt les pixels doit pouvoir le faire sans sortir du tableau. */
      getImageData: (x, y, w, h) => ({
        width: Math.max(1, w | 0), height: Math.max(1, h | 0),
        data: new Uint8ClampedArray(Math.max(1, (w | 0)) * Math.max(1, (h | 0)) * 4),
      }),
      putImageData: rien, createImageData: (w, h) => ({
        width: Math.max(1, w | 0), height: Math.max(1, h | 0),
        data: new Uint8ClampedArray(Math.max(1, (w | 0)) * Math.max(1, (h | 0)) * 4),
      }),
    };
  },
  toDataURL() { return 'data:image/png;base64,'; },
  querySelector() { return faireElement(compteur); },
  querySelectorAll() { return []; },
  closest() { return null; },
  getBoundingClientRect() { return { top: 0, left: 0, width: 100, height: 100, bottom: 100, right: 100 }; },
});

/**
 * @param {string} script    le contenu de la portion <script> de la page
 * @param {object} reponses  { 'operation:nom': valeur } — ce que le faux pont rend
 * @returns {Promise<{fautes:string[], journal:string[], ecritures:number, html:string}>}
 */
function executerPage(script, reponses, opts) {
  const fautes = [];
  // Identifiants que le fichier écrit vraiment (`id="…"`), fournis par l'appelant.
  // Absent → on garde le faux document complaisant d'avant.
  const idsConnus = (opts && opts.ids) ? new Set(opts.ids) : null;
  const compteur = { ecritures: 0, ecrit: [] };
  const appels = [];
  const journal = [];
  const rep = reponses || {};

  const document = {
    /* ⚠ `null` COMME UN VRAI NAVIGATEUR, mais seulement pour un identifiant que
       le fichier n'écrit NULLE PART. C'est ce qui distingue un gestionnaire
       orphelin (défaut certain) d'un élément simplement pas encore dessiné. */
    getElementById: (id) => (idsConnus && !idsConnus.has(String(id))) ? null : faireElement(compteur),
    querySelector: () => faireElement(compteur),
    querySelectorAll: () => [],
    createElement: () => faireElement(compteur),
    createTextNode: () => faireElement(compteur),
    createDocumentFragment: () => faireElement(compteur),
    addEventListener() {}, removeEventListener() {},
    body: faireElement(compteur), head: faireElement(compteur), documentElement: faireElement(compteur),
    readyState: 'complete', title: '', activeElement: null,
    execCommand() { return true; },
  };

  // ⚠ L'INTERCEPTION EST ICI, ET PAS SUR `process`. Un rejet né dans le contexte
  // isolé n'est jamais signalé à `process.on('unhandledRejection')` — voir l'en-tête.
  // Ces fonctions-ci sont le seul passage obligé entre la page et le monde
  // extérieur : ce qu'une suite de promesse lève y est donc toujours vu.
  /* ⚠ CE QUE `garde` A DÉJÀ NOTÉ. Il relaie la levée pour que la page réagisse
     comme en vrai ; ce relais devient alors une promesse rejetée que personne
     n’attrape, et l’écouteur plus bas la verrait une SECONDE fois. Un banc qui
     compte deux fois la même faute apprend à se faire relire de travers. */
  const dejaNotees = new WeakSet();
  const direFaute = (e) => ((e && e.message) || e);
  const garde = (fn) => {
    try { return fn(); }
    catch (e) {
      fautes.push('levée dans une suite de promesse : ' + direFaute(e));
      if (e && typeof e === 'object') dejaNotees.add(e);
      throw e;                      // on ne masque rien : la page réagit comme en vrai
    }
  };
  const surveille = (p) => ({
    then(ok, ko) {
      return surveille(p.then(
        ok ? (v) => garde(() => ok(v)) : undefined,
        ko ? (e) => garde(() => ko(e)) : undefined
      ));
    },
    catch(ko) { return this.then(undefined, ko); },
    finally(f) { return surveille(p.finally(() => garde(() => (f ? f() : undefined)))); },
  });

  // ⚠ LE FAUX PONT RÉPOND, et c'est tout l'intérêt. Une opération sans réponse
  // prévue rend `{ ok:true }` : la page prend donc le chemin du SUCCÈS — celui où
  // vivait la faute — au lieu de celui du refus.
  const szPont = {
    /* (2026-10-19, lot VOLUME) Une réponse peut être une FONCTION des arguments — un appel par mois, une page
       par numéro : sans ça, un banc ne pouvait pas éprouver une fenêtre qui pagine ou découpe ses appels. Chaque
       appel est aussi RELEVÉ (`appels` du résultat) pour qu'un banc compte ce que la page a demandé. */
    appeler: (op, ...args) => {
      appels.push({ op, args });
      const v = Object.prototype.hasOwnProperty.call(rep, op) ? rep[op] : { ok: true };
      return surveille(Promise.resolve(typeof v === 'function' ? v(...args) : v));
    },
    fermer() {}, pleinEcran: () => surveille(Promise.resolve(false)),
    /* ⚠ LA DÉCISION DE MISE À JOUR (2026-09-10, #64). Elle ne passe PAS par
       `appeler` — c est un canal étroit du préchargement, parce qu une mise à
       jour ne doit pas dépendre du site. Sans ce faux verbe, `P.majDecision`
       serait `undefined`, la fenêtre prendrait son chemin « indisponible », et
       le chemin du SUCCÈS — celui où vivent les fautes — ne serait jamais joué.
       ⚠ Le jeu de réponses peut le piloter sous la clé `maj:decision`, comme
       n importe quelle opération. Sans réponse prévue : succès. */
    majDecision: () => surveille(Promise.resolve(
      Object.prototype.hasOwnProperty.call(rep, 'maj:decision')
        ? rep['maj:decision'] : { ok: true, quand: null }
    )),
    /* ⚠ LES INTITULÉS DU MENU (2026-09-11). Même raison que `majDecision` : ce
       verbe ne passe pas par `appeler`, et sans lui la barre de l'écran de
       connexion n'est jamais bâtie — donc jamais éprouvée. Le jeu de réponses le
       pilote sous la clé `__menuLabels`. */
    /* (2026-11-18) La page Réglages : son modèle sous `__reglagesPage` ; une entrée déclenchée répond vrai. */
    reglagesPage: () => surveille(Promise.resolve(rep['__reglagesPage'] || { ok: false, motif: 'sans_jeu' })),
    dossierExportsChoisir: () => surveille(Promise.resolve({ ok: true, info: { dir: 'D:\\Exports' } })),
    dossierExportsDefaut: () => surveille(Promise.resolve({ ok: true, info: { dir: 'D:\\Exports' } })),
    menuEntree: () => surveille(Promise.resolve(true)),
    menuLabels: () => surveille(Promise.resolve(
      Object.prototype.hasOwnProperty.call(rep, '__menuLabels')
        ? rep['__menuLabels'] : ['Fichier', 'Affichage', 'Aide']
    )),
    /* ⚠ LA LANGUE, pilotable par le jeu de réponses sous `__langue`. Sans ce
       faux verbe, `P.langue()` serait `undefined`, la fenêtre partirait par son
       repli et le chemin de la langue ne serait JAMAIS joué — le même trou que
       `majDecision` et `menuLabels` avant lui. */
    langue: () => surveille(Promise.resolve(
      Object.prototype.hasOwnProperty.call(rep, '__langue') ? rep['__langue'] : 'fr'
    )),
    langueEcrire: (l) => surveille(Promise.resolve(String(l || 'fr'))),
    menuPanneau() {}, menuPanneauFermer() {},
    /* (8.33.0) L'IMPORT FOURNISSEUR : un canal du préchargement (le collecteur vit dans le principal). Chaque verbe se
       pilote sous `importFournisseur:<verbe>` (relevé dans `appels`). Sans réponse prévue : un succès vide. */
    importFournisseur: (() => {
      const v = (verbe, defaut) => (...args) => { appels.push({ op: 'importFournisseur:' + verbe, args });
        const k = 'importFournisseur:' + verbe; const r = Object.prototype.hasOwnProperty.call(rep, k) ? rep[k] : defaut;
        return surveille(Promise.resolve(typeof r === 'function' ? r(...args) : r)); };
      return { chercher: v('chercher', { ok: true, plateforme: 'shopify', candidats: [] }), extraire: v('extraire', { ok: false, motif: 'page_illisible' }),
        images: v('images', { ok: true, images: [] }), detecter: v('detecter', { ok: true, plateforme: 'shopify' }) };
    })(),
    surEtatCaisse: () => () => {}, ajusterHauteur() {},
    /* (2026-10-20) L'ENCAN : un canal à part du préchargement (le moteur vit dans le principal). L'état se
       pilote sous `encan:etat`, chaque geste sous `encan:geste` (relevés dans `appels`, op « encan:<geste> »). */
    encan: {
      geste: (nom, args) => { appels.push({ op: 'encan:' + nom, args: args || [] });
        const v = Object.prototype.hasOwnProperty.call(rep, 'encan:geste') ? rep['encan:geste'] : { ok: true };
        return surveille(Promise.resolve(typeof v === 'function' ? v(nom, args) : v)); },
      lire: () => surveille(Promise.resolve(Object.prototype.hasOwnProperty.call(rep, 'encan:etat') ? rep['encan:etat'] : null)),
      ecran: () => surveille(Promise.resolve({ ok: true })),
      copier: () => surveille(Promise.resolve(true)),
      surEtat: () => () => {},
    },
    /* ⚠ LE FAUX GROUPE `veilleur` EST PARTI LE 2026-09-09, avec la fenêtre qu'il
       servait et avec le groupe réel du préchargement. Il n'y a plus une seule
       fenêtre native qui l'appelle : le simuler encore ferait croire à une
       surface qui n'existe plus. */
  };

  const socle = {
    window: null, document, szPont,
    navigator: { platform: 'Win32', userAgent: 'essai', clipboard: {} },
    location: { hash: '', href: '', search: '' },
    console: {
      log: (...a) => journal.push(a.join(' ')), warn: (...a) => journal.push(a.join(' ')),
      error: (...a) => journal.push('erreur: ' + a.join(' ')), info() {}, debug() {},
    },
    // ⚠ LES MINUTERIES PARTENT TOUT DE SUITE, ET AVEC UN COMPTEUR. Tout de suite,
    // parce qu'on ne va pas attendre 3 secondes pour éprouver un garde de 3
    // secondes ; avec un compteur, parce qu'une minuterie qui se replante
    // elle-même — ce que fait tout rafraîchissement périodique — boucherait la
    // pile à l'infini et ferait passer un simple contrôle pour un blocage.
    setTimeout: (f) => {
      if (++socle._minuteries > 200) return 0;
      try { f(); } catch (e) { fautes.push('minuterie : ' + ((e && e.message) || e)); }
      return 0;
    },
    _minuteries: 0,
    clearTimeout() {}, setInterval: () => 0, clearInterval() {},
    requestAnimationFrame: (f) => {
      try { f(0); } catch (e) { fautes.push('image : ' + ((e && e.message) || e)); }
      return 0;
    },
    cancelAnimationFrame() {},
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    alert() {}, confirm: () => true, prompt: () => null,
    fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve({}), text: () => Promise.resolve('') }),
    // ⚠ `localStorage` LÈVE, comme dans une vraie fenêtre native : le document est
    // chargé en `data:`, son origine est `null`, et y toucher jette une
    // SecurityError. Un faux stockage complaisant laisserait passer du code qui
    // s'effondre chez le client — mesuré le 2026-08-06.
    // ⚠ CE SONT LES MÉTHODES QUI LÈVENT, pas la lecture de la propriété. Un
    // accesseur qui lève ne survit pas à la mise en contexte : la propriété
    // paraissait ABSENTE, et le message devenait « localStorage n'est pas défini »
    // — vrai symptôme, mauvaise explication, et le banc le refusait à juste titre.
    // Dans une vraie fenêtre native c'est l'accès lui-même qui échoue ; ici c'est
    // le premier usage. Dans les deux cas le code fautif est arrêté et nommé.
    localStorage: {
      getItem() { throw new Error(_SEC); }, setItem() { throw new Error(_SEC); },
      removeItem() { throw new Error(_SEC); }, clear() { throw new Error(_SEC); },
      key() { throw new Error(_SEC); },
    },
    devicePixelRatio: 1, innerWidth: 1200, innerHeight: 800,
    btoa: (s) => Buffer.from(String(s), 'binary').toString('base64'),
    atob: (s) => Buffer.from(String(s), 'base64').toString('binary'),
  };
  // `window` est le socle lui-même : une page appelle `window.addEventListener`,
  // `window.szPont`, `window.innerWidth`… tout doit s'y trouver.
  socle.addEventListener = () => {};
  socle.removeEventListener = () => {};
  socle.dispatchEvent = () => true;
  socle.window = socle;

  // ⚠ UN OBJET SIMPLE, JAMAIS UN `Proxy` — voir le point 2 de l'en-tête. Le
  // contexte apporte ses propres objets natifs (Object, Array, JSON, Math…) ; ce
  // socle n'ajoute que ce qu'un navigateur fournirait en plus. Et surtout, lire un
  // nom inexistant y lève « n'est pas défini », ce qui est précisément le signal
  // que cet outil existe pour capter.
  const contexte = vm.createContext(socle);

  try {
    // ⚠ 10 SECONDES, ET C'EST UNE CORRECTION, PAS UNE MOLLESSE. La première version
    // plafonnait à 2 s : suffisant sur cette machine, DÉPASSÉ sur le coureur arm64
    // de la construction, plus lent — la fenêtre Imprimantes y était déclarée
    // « morte à l'exécution » alors qu'elle allait très bien, et la construction
    // arm64 a échoué pour cette seule raison (2026-08-07).
    // Un garde-fou qui accuse au hasard selon la machine finit par être désactivé,
    // et l'on perd alors ce qu'il protégeait vraiment. Le plafond n'est pas là pour
    // mesurer la vitesse : il est là pour qu'une boucle infinie ne fige pas la
    // construction. 10 s laisse dix fois la marge d'un cas normal (≈ 0,2 s) et
    // reste très en dessous de la patience d'un coureur.
    new vm.Script('(function(){' + script + '})()').runInContext(contexte, { timeout: 10000 });
  } catch (e) {
    fautes.push(String((e && e.message) || e));
  }

  // On laisse les promesses se dérouler avant de conclure. Le faux pont répond
  // immédiatement : il n'y a rien à attendre du réseau, mais les suites de
  // promesses s'enchaînent sur plusieurs tours — conclure trop tôt raterait
  // précisément la faute que l'on cherche.
  // ⚠ CE GUET NE DÉTECTE RIEN — IL EMPÊCHE L'OUTIL DE MOURIR, et la nuance compte.
  // `garde` note la faute puis la RELAIE, pour que la page réagisse comme en vrai
  // (son propre rattrapage doit pouvoir s'exécuter). Mais ce relais part alors dans
  // une promesse que personne ne suit : sans écouteur, Node arrête le processus au
  // premier défaut trouvé, et le contrôle s'interrompt en pleine liste au lieu de
  // rendre son verdict. La détection, elle, est déjà faite — voir `garde`.
  /* ⚠⚠ IL NOTAIT RIEN, ET CÉTAIT UN TROU — TROUVÉ LE 2026-09-12 EN INJECTANT UNE
     VARIABLE LIBRE DANS LE VOILE DE REPRISE D’UNE SAISIE. La page a bien cessé
     d’écrire (une écriture d’écran en moins), et le contrôle est resté VERT.
     La raison tient en une phrase de la norme : UNE LEVÉE DANS L’EXÉCUTEUR D’UN
     `new Promise(...)` NE REMONTE PAS — elle REJETTE la promesse. Elle ne passe
     donc jamais par `garde`, qui n’attrape que les levées SYNCHRONES des suites.
     Et comme l’appelant écrit souvent `szBrouillonProposer();` sans attendre la
     promesse, plus personne ne l’attrape : elle tombait dans cet écouteur, qui
     ne faisait rien. Le commentaire d’avant disait « la détection est déjà faite
     — voir garde » : c’était vrai pour une forme d’erreur sur deux.
     ⚠ IL DOIT TOUJOURS EMPÊCHER NODE DE MOURIR : sans écouteur, le processus
     s’arrête au premier défaut et le contrôle s’interrompt en pleine liste au lieu
     de rendre son verdict. Il garde ce rôle — il cesse seulement d’être muet. */
  const rejet = (e) => {
    if (e && typeof e === 'object' && dejaNotees.has(e)) return;
    fautes.push('promesse rejetée que personne n’attrape : ' + direFaute(e));
  };
  process.on('unhandledRejection', rejet);
  return new Promise((fin) => {
    // `opts.tours` : plus de tours pour une page qui enchaîne ses appels (une lecture mois par mois).
    let reste = Math.max(4, (opts && +opts.tours) || 4);
    const tour = () => {
      if (--reste > 0) { setImmediate(tour); return; }
      process.removeListener('unhandledRejection', rejet);
      fin({ fautes, journal, ecritures: compteur.ecritures, html: compteur.ecrit.join('\n'), appels });
    };
    setImmediate(tour);
  });
}

module.exports = { executerPage };
