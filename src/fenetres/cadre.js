'use strict';

/*
 * FENÊTRE « CADRE » — la zone d'ancrage, et rien d'autre
 * =============================================================================
 * ⚠⚠ POURQUOI CETTE FENÊTRE EXISTE.
 * Le panneau d'administration web n'est pas un ÉCRAN : c'est le CADRE. Trente-six
 * écrans natifs s'y ANCRENT — `admin.js` · `_DOCKABLES` les déclare, le site
 * envoie la position de sa zone `#admin-content` (`dock:zone`, en px CSS), et la
 * coquille pose sa `WebContentsView` par-dessus. Tous les écrans ont beau être
 * portés (5.32 → 5.34), le panneau ne se retire pas : on retirerait la pièce
 * dans laquelle toute l'interface native se dessine.
 *
 * ➡ Cette fenêtre est cette pièce, DESSINÉE PAR LA COQUILLE.
 *
 * ⚠⚠ ELLE N'A PAS DE BARRE LATÉRALE, ET C'EST UNE DÉCISION — PAS UN MANQUE.
 * La première version (5.36.0) en dessinait une, bâtie sur les 92 entrées du
 * modèle de navigation. Sa réponse, en la regardant : « retire la barre
 * latérale, garde juste la zone d'ancrage ». Il a raison, et le dépôt le disait
 * déjà : « Afficher la barre latérale » avait été RETIRÉE du site le
 * 2026-08-17 parce que, dans l'application, LA NAVIGATION EST LE MENU DU HAUT.
 * En redessiner une ici, c'était refaire le doublon qu'on venait d'enlever —
 * la même navigation, pour 268 px de largeur.
 * ⚠ NE PAS LA REMETTRE « pour la découvrabilité ». La question a été posée, elle
 * a été tranchée en regardant, et ce qui manquait à la coquille n'a jamais été
 * une liste d'écrans : c'est LA ZONE.
 *
 * ⚠ Ce qui est parti avec elle : les verbes `cadreNavigation` et `cadreAller`,
 * et leurs deux gestionnaires. Un verbe du préchargement que plus rien n'appelle
 * n'est pas inoffensif — il se lit comme une fonction, et on bâtit dessus.
 *
 * 🔴🔴 CE QUI A ÉTÉ APPRIS EN L'ALLUMANT PAR DÉFAUT (5.40.0 → 5.42.0), ET QUI
 * INTERDIT DE RECOMMENCER : allumé, le CADRE recouvre la page du site — et LA
 * BARRE DE MENU EST DESSINÉE PAR LE SITE (appbar.js). L'utilisateur se retrouve
 * donc sans menu, c'est-à-dire SANS NAVIGATION : « je n'ai plus mon menu »
 * (capture du 2026-09-12). Et comme l'interrupteur vit DANS ce menu, il ne
 * pouvait même plus l'éteindre — la seule issue était la touche Alt, qui révèle
 * le menu natif de Windows.
 * ⚠⚠ C'EST LE MÊME FAIT QUE CELUI QUI A FAIT RETIRER LA BARRE LATÉRALE, VU PAR
 * L'AUTRE BOUT : « dans l'application, la navigation EST le menu du haut ». Le
 * cadre doit donc porter ce menu AVANT de pouvoir devenir le défaut — sinon il
 * ne remplace pas le panneau web, il l'ampute.
 * ⚠ TANT QUE CE N'EST PAS FAIT, cette fenêtre reste un APERÇU qu'on ouvre
 * volontairement, et l'interrupteur reste ÉTEINT par défaut.
 *
 * ⚠ CE QU'ELLE NE FAIT PAS ENCORE, ET ELLE LE DIT À L'ÉCRAN : elle n'a pas
 * remplacé la fenêtre principale. Tant que ce n'est pas fait, c'est toujours le
 * site qui envoie `dock:zone`. La bascule demande de retirer au site son rôle de
 * cadre en lui LAISSANT son rôle de pont — 36 renvois à `mainWindow.webContents`
 * et 8 à `runAdmin` pointent vers la page du site, qui héberge les 429 cœurs.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit, il se refermerait. Les
 * noms de code s'y écrivent NUS — la règle est en tête, elle se paie quand même.
 * ⚠⚠ Les textes visibles portent leurs accents, et les apostrophes s'écrivent ’.
 */

const { JS_ACTIVITE, JS_DIRE, CSS_JOUR, ICO, TETE } = require('./socle.js');

/* La langue du poste, resolue A LA GENERATION : la page naît dans la bonne
   langue. ⚠ On ne traduit QUE ce qui se lit — jamais les mesures, ni les
   intitules du menu, qui viennent de l application (voir src/langue/cadre.js). */
const T = require('../langue').tr('cadre');

const CSS = `
:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
/* (2026-12-02, sa capture : la barre de menus disparue, « plus aucun module ne répond ») LA PAGE DU CADRE NE DÉFILE JAMAIS.
   overflow:hidden sur body seul laissait le DOCUMENT défiler par programme (focus, scrollIntoView) : la barre sortait de la
   fenêtre, la zone se remesurait décalée, et l'écran ancré venait recouvrir ce qui restait des menus. */
html{overflow:hidden}
body{background:var(--f-page);color:var(--tx);
  font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  display:flex;flex-direction:column;overflow:hidden}

/* ── LA BARRE DU HAUT ────────────────────────────────────────────────────────
   Elle reste : c est elle qui nommera l ecran ancre. Ce n est pas de la
   navigation — on ne choisit rien ici, on lit ce qui est ouvert. */
.tete{flex:0 0 auto;display:flex;align-items:center;gap:.7rem;
  padding:.6rem 1.1rem;border-bottom:1px solid var(--v08);
  background:linear-gradient(180deg,#131c2b,#0e1522)}
.tete h1{font-size:1rem;margin:0;font-weight:650}
.tete .sous{font-size:.73rem;color:var(--tx2)}
.tete .fin{margin-left:auto;display:flex;gap:.5rem;align-items:center}

/* ── LA BARRE DE MENUS ───────────────────────────────────────────────────────
   ⚠⚠ ELLE OUVRE LE VRAI MENU NATIF, elle n en fabrique pas une copie. Les
   intitules viennent de la coquille (menuLabels) et le clic lui demande
   d ouvrir SON panneau (menuPanneau) : il n y a donc qu UNE navigation dans
   l application, et elle ne peut pas se desynchroniser de celle du menu.
   ⚠ C est exactement ce que fait deja l ecran de connexion. Reinventer un
   deroulant ici aurait perdu ce que celui-la a appris — le survol qui change de
   menu quand un autre est ouvert, le retour << szBarreFermee >>, le delai de
   fermeture cote coquille quand la souris descend vers le panneau. */
.barre{display:flex;align-items:center;gap:.1rem}
.barre button{background:transparent;border:0;color:var(--tx);font:inherit;
  font-size:.84rem;padding:.3rem .6rem;border-radius:7px;cursor:pointer}
.barre button:hover{background:var(--v08)}
.barre button.on{background:var(--v12)}

/* ── LA ZONE D ANCRAGE — la seule raison d etre de cette fenetre ──────────────
   ⚠ LE DAMIER DIT << RIEN N EST ENCORE POSE ICI >>. Une zone vide et unie se lit
   comme un ecran casse ; le damier dit qu elle attend. */
#ancrage{flex:1 1 auto;min-height:0;display:flex;align-items:center;
  justify-content:center;padding:1.6rem;overflow:auto;
  /* (2026-12-02, sa demande : « fais-moi un beau chargement ») plus de damier : un fond uni, celui de la page — ce qui
     s'y montre en attendant, c'est l'écran de chargement ci-dessous */
  background:var(--f-page)}
.carte{max-width:38rem;background:var(--f-carte);border:1px solid var(--v12);
  border-radius:12px;padding:1.15rem 1.25rem}
.carte h2{margin:0 0 .55rem;font-size:.95rem}
.carte p{margin:0 0 .6rem;font-size:.84rem;color:var(--tx2);line-height:1.48}
.carte p:last-child{margin-bottom:0}
.carte[hidden]{display:none}
/* ── L ÉCRAN DE CHARGEMENT (2026-12-02, sa demande : « fais-moi un beau chargement ») ──────────────────────────
   La marque (le carré « S » de la bande de titre), le nom, une phrase, une barre qui file. Couleurs de la marque
   (Épuré), mêmes dans les deux modes ; le texte suit le thème. Sans animation si le poste le demande. */
.attente{display:flex;flex-direction:column;align-items:center;gap:1rem;text-align:center;animation:attApparait .5s ease-out both}
.att-s{width:64px;height:64px;border-radius:16px;display:grid;place-items:center;
  background:#1a2035;border:1px solid rgba(201,162,122,.28);
  box-shadow:0 10px 30px rgba(0,0,0,.45);animation:attRespire 2.4s ease-in-out infinite}
/* (2026-12-02, sa capture : « c'est même pas notre logo ») LE VRAI LOGO : adm-mono.png, sur le bleu nuit de la pastille de l'administration. */
.att-s img{height:54px;width:auto;display:block}
.att-nom{font-size:.78rem;font-weight:700;letter-spacing:.34em;text-transform:uppercase;color:var(--tx);margin-top:.2rem}
.att-texte{font-size:.9rem;color:var(--tx2)}
.att-texte.att-lent{color:var(--tx-att);max-width:30rem}
.att-barre{position:relative;width:220px;height:3px;border-radius:3px;background:var(--v12);overflow:hidden;margin-top:.2rem}
.att-barre span{position:absolute;top:0;bottom:0;width:40%;border-radius:3px;
  background:linear-gradient(90deg,transparent,#c9a27a,transparent);animation:attFile 1.3s ease-in-out infinite}
@keyframes attFile{0%{left:-40%}100%{left:100%}}
@keyframes attRespire{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
@keyframes attApparait{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.attente,.att-s,.att-barre span{animation:none}.att-barre span{left:30%}}
/* ⚠ (2026-12-02, sa capture : le tableau de bord recouvrait la barre d état, on n en voyait que le bout sous le rail)
   LA BANDE DE LA BARRE D ÉTAT EST RÉSERVÉE ICI, par le cadre lui-même, dès qu elle est posée (html.sz-avec-statut,
   mis par appbar.js) — sans dépendre du moment où appbar.js a calculé sa hauteur. 26 px = STATUT_H d appbar.js. */
html.sz-barre.sz-avec-statut .admin-layout{height:calc(100vh - 26px)!important;max-height:calc(100vh - 26px)!important}
.carte strong{color:var(--tx)}
/* Les mesures se lisent en colonne : ce sont des NOMBRES qu on compare a ceux
   que le site envoie, pas de la prose. */
.mes{margin-top:.7rem;padding-top:.6rem;border-top:1px solid var(--v08);
  font-size:.79rem;font-variant-numeric:tabular-nums;color:var(--tx);
  display:flex;flex-wrap:wrap;gap:.25rem 1.4rem}
.mes b{font-weight:650}
.btn{padding:.34rem .7rem;border-radius:7px;border:1px solid var(--v12);
  background:var(--v04);color:var(--tx);font:inherit;font-size:.8rem;cursor:pointer}
.btn:hover{background:var(--v08)}
#b-chercher{display:inline-flex;align-items:center;gap:.35rem}
#b-chercher svg{width:14px;height:14px;color:var(--tx2)}
#b-chercher kbd{font:600 .64rem system-ui,sans-serif;color:var(--tx2);border:1px solid var(--v16);border-radius:4px;padding:0 .3rem}
.pied{flex:0 0 auto;padding:.42rem 1.05rem;border-top:1px solid var(--v08);
  font-size:.76rem;min-height:1.9rem;background:var(--f-carte)}

/* ── LA REPRISE DE JOUR ──────────────────────────────────────────────────────
   ⚠ En mode jour la fenetre passe en clair : une piece laissee sombre y reste
   sombre. Seule la barre du haut porte un degrade en dur, elle a sa reprise. */
html.jour .tete{background:linear-gradient(180deg,#f3f1ec,#e9e6df)}
/* ── LA BARRE DU SITE (2026-12-02, src/cadre-barre.js) ─────────────────────────────────────────────────
   appbar.js s'ancre sur .admin-layout (comme dans la page) : il y pose sa marge (rail Épuré à gauche) et sa hauteur
   (barre d'état en bas) — #ancrage rétrécit d'autant, et l'observateur de taille renvoie la zone. La barre de fortune
   (.tete) et le pied ne partent qu'une fois la vraie barre posée (html.sz-barre). */
.admin-layout{flex:1 1 auto;min-height:0;display:flex;flex-direction:column}
html.sz-barre .tete,html.sz-barre .pied{display:none}
/* (2026-12-22) pendant le chargement : ni menus ni bande noire — la barre reste (on y déplace la fenêtre), fondue dans la
   page ; les boutons _ □ ✕ prennent la même couleur (appbar.js lit --sz-bande et --sz-fg). cadre-barre.js pose la classe. */
html.sz-chargement #sz-menubar{--sz-bande:var(--f-page)!important;--sz-fg:var(--tx)!important;background:var(--f-page)!important;border-color:transparent!important;box-shadow:none!important}
html.sz-chargement #sz-menubar>*{visibility:hidden!important}
`;

const SZ_MONO = 'data:image/png;base64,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';   // assets/marque/nouveau/fixes/adm-mono.png (2026-12-02)
function pageCadre() {
  return `${TETE()}
<title>${T("Cadre de l’administration — Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.tableau || ''}</span>
  <div class="barre" id="barre" role="menubar"></div>
  <span class="sous" id="sous"></span>
  <span class="fin"><button class="btn" id="b-chercher" type="button" title="${T("Rechercher partout : commandes, clients, produits, factures")}">${ICO.loupe} ${T("Rechercher")} <kbd>${T("Ctrl K")}</kbd></button>
    <button class="btn" id="b-mesurer" type="button">${T("↻ Remesurer")}</button>
    <!-- ⚠⚠⚠ LA SORTIE DE SECOURS, ET ELLE EST ICI PARCE QUE LE MENU PEUT
         MANQUER. L'interrupteur du cadre vit dans le menu Affichage ; ce cadre
         recouvre la page qui dessine ce menu, et sa propre barre dépend d'un
         modèle qui peut tarder ou ne jamais venir. Le 2026-09-12, il n'est
         resté ni administration ni moyen de revenir.
         ➡ UNE PORTE DE SORTIE QUI PASSE PAR LA PIÈCE QU'ON VEUT QUITTER N'EN
           EST PAS UNE. Ce bouton ne dépend de rien d'autre que de lui-même. -->
    <button class="btn" id="b-classique" type="button">${T("← Revenir au mode classique")}</button></span></div>
<div class="admin-layout" id="sz-layout"><div id="ancrage" class="zone">
  <!-- (2026-12-02, sa capture : cette fiche de chantier s'affichait 3-4 s à chaque ouverture, le temps que le tableau de bord
       se pose) ce qu'on voit en attendant : une ligne simple. La fiche reste, cachée — ses mesures servent au bouton Remesurer. -->
  <div class="attente" id="attente" role="status" aria-live="polite">
    <div class="att-s" aria-hidden="true"><img alt="" src="${SZ_MONO}"></div>
    <div class="att-nom">Sandriza</div>
    <div class="att-texte">${T("Préparation de votre tableau de bord…")}</div>
    <div class="att-barre" aria-hidden="true"><span></span></div>
  </div>
  <div class="carte" id="corps" hidden>
    <h2>${T("Cette zone est la place d’un écran")}</h2>
    <p>${T("Elle est dessinée par l’application, plus par la page web. C’est la pièce qui manquait pour que le panneau d’administration web puisse être retiré : <strong>trente-six écrans natifs s’y ancrent</strong> aujourd’hui, et c’est le site qui dit où elle se trouve.")}</p>
    <p>${T("<strong>Le menu du haut est le vrai :</strong> les intitulés viennent de l’application, et cliquer ouvre <em>son menu</em> — pas une copie. Il n’y a donc qu’une navigation, et elle ne peut pas se désynchroniser. Pas de barre latérale : ce serait le doublon retiré en août.")}</p>
    <p>${T("<strong>Cette zone est maintenant la vraie :</strong> c’est cette fenêtre qui envoie sa position, et les écrans s’y ancrent. Le site n’a plus ce rôle — tant qu’il l’avait, un écran allait se poser d’après une page cachée derrière celle-ci.")}</p>
    <p>${T("<strong>Ce qui reste à faire :</strong> cette fenêtre n’a pas encore remplacé la fenêtre principale, et l’interrupteur garde sa position « éteint ». Il ne se retirera qu’une fois ce cadre éprouvé sur un vrai poste.")}</p>
    <div class="mes" id="mesures"></div>
  </div>
</div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}

  /* ⚠ ELLE NE S APPELLE PAS mesurer : ce nom est DEJA pris par le socle, et le
     redeclarer ici tuait la sienne en silence — le dernier gagne. C est
     verifier-fenetres qui l a nomme, pas la relecture. ⚠ Et en ecrivant CE
     commentaire la premiere fois, j ai pose un accent grave autour du nom : le
     gabarit s est referme la, et node a refuse le fichier dans la seconde.
     ⚠⚠ ON MESURE LA ZONE, ET ON L AFFICHE. C est exactement le nombre que le
     site envoie aujourd hui (dock:zone) et que cette fenetre devra envoyer a sa
     place. L afficher, c est pouvoir COMPARER les deux au lieu de croire. */
  /* ⚠⚠ ET ELLE L ENVOIE, DEPUIS LE 2026-09-13. C est la bascule que cette
     fenetre annoncait comme << pas encore faite >> : jusqu ici le SITE envoyait
     dock:zone, donc les ecrans s ancraient d apres le rectangle d une page
     CACHEE DERRIERE ce cadre. Mesurer sans envoyer, c etait un apercu.
     ⚠ LES DEUX VUES COUVRENT TOUTE LA FENETRE (voir _ajusterVuesCadre) : le
     rectangle mesure ici est deja dans les memes coordonnees que celui du site.
     Aucun decalage a corriger — et c est pour ca que la bascule tient en un
     verbe plutot qu en une arithmetique qu on aurait fini par avoir fausse. */
  function envoyerZone(r){
    try {
      if (!P || !P.dockZone) return;
      P.dockZone({ x: Math.round(r.left), y: Math.round(r.top),
        largeur: Math.round(r.width), hauteur: Math.round(r.height) });
    } catch (e) {}
  }

  window.__szMesurerZone = function(){ try { mesurerZone(); } catch (e) {} };   // appelé par la barre du site (Admin._dockZonePousser)
  function mesurerZone(direAussi){
    var z = document.getElementById('ancrage');
    var m = document.getElementById('mesures');
    if (!z || !m) return;
    var r = z.getBoundingClientRect();
    envoyerZone(r);
    var d = window.devicePixelRatio || 1;
    m.innerHTML = '<span><b>${T("Position")}</b> ' + Math.round(r.left) + ', ' + Math.round(r.top) + ' px</span>'
      + '<span><b>${T("Taille")}</b> ' + Math.round(r.width) + ' × ' + Math.round(r.height) + ' px</span>'
      + '<span><b>${T("Densité")}</b> ×' + (Math.round(d * 100) / 100) + '</span>';
    if (direAussi === true) szDire('${T("Zone mesurée : ")}' + Math.round(r.width) + ' × ' + Math.round(r.height)
      + '${T(" px à ")}' + Math.round(r.left) + ', ' + Math.round(r.top) + '.', 'bon');
  }

  /* ══ LA BARRE DE MENUS ═══════════════════════════════════════════════════
     ⚠⚠ C EST LA PIECE QUI MANQUAIT, ET SON ABSENCE A COUTE UNE REGRESSION. Le
     cadre recouvre la page du site — or LA BARRE DE MENU EST DESSINEE PAR LE
     SITE. Allume par defaut en 5.40.0, il ne restait donc plus AUCUNE
     navigation : << je n ai plus mon menu >>, et l interrupteur lui-meme vivait
     dans ce menu. Un cadre sans menu n ampute pas un detail : il ampute la
     seule facon de se deplacer.
     ⚠ ON N EN FAIT PAS UN PREALABLE : si les intitules n arrivent pas (le
     modele vient de la page principale, il peut tarder), la fenetre s ouvre
     quand meme. Une barre absente vaut mieux qu un ecran qui attend. */
  var BARRE_FAITE = false, BARRE_OUVERT = null;
  function barreEteindre(){
    if (BARRE_OUVERT) { BARRE_OUVERT.className = ''; BARRE_OUVERT = null; }
  }
  function barreMontrer(b){
    if (!b || !P || !P.menuPanneau) return;
    if (BARRE_OUVERT === b) return;
    barreEteindre();
    BARRE_OUVERT = b;
    b.className = 'on';
    /* Sous le bouton, pas sous le pointeur : un panneau qui s ouvre a deux
       pixels pres de la ou on a clique a l air de flotter. */
    var r = b.getBoundingClientRect();
    P.menuPanneau(b.textContent, Math.round(r.left), Math.round(r.bottom));
  }
  /* La coquille appelle ceci quand le panneau se referme — sans ce retour,
     l intitule resterait allume au-dessus d un menu ferme. */
  window.szBarreFermee = function(){ barreEteindre(); };
  function barrePoser(){
    if (BARRE_FAITE || !P || !P.menuLabels) return;
    P.menuLabels().then(function(noms){
      if (BARRE_FAITE || !noms || !noms.length) return;
      BARRE_FAITE = true;
      var z = document.getElementById('barre');
      if (!z) return;
      noms.forEach(function(nom){
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = nom;
        /* Clic pour ouvrir, survol pour CHANGER — mais seulement si un menu est
           deja ouvert, sinon un simple passage de souris deplierait des menus
           qu on ne demandait pas. */
        b.onclick = function(){ barreMontrer(this); };
        b.onmouseenter = function(){ if (BARRE_OUVERT) barreMontrer(this); };
        z.appendChild(b);
      });
      /* Sortir de la barre referme — la coquille attend un court instant, elle
         sait si la souris est passee DANS le panneau. */
      z.onmouseleave = function(){
        if (P && P.menuPanneauFermer) P.menuPanneauFermer();
        barreEteindre();
      };
      document.getElementById('sous').textContent = noms.length + ' ' + szPl(noms.length, '${T("menu")}', '${T("menus")}');
      /* ⚠⚠ LA BARRE VIENT D APPARAITRE, DONC LA ZONE A BOUGE — et l evenement
         de redimensionnement ne se declenche PAS : la fenetre n a pas change de
         taille, c est la mise en page qui s est decalee. Sans ceci, la vue
         ancree resterait a la place d avant la barre et la RECOUVRIRAIT,
         exactement la panne du 2026-08-09 cote site (<< j ai tente de l ancrer
         a gauche et le menu a disparu >>).
         ⚠ DEUX PASSES : tout de suite, puis apres la mise en page — les
         rectangles ne sont pas encore a jour au moment ou l on ecrit le HTML.
         C est le patron de _dockZonePousser dans le site, repris tel quel. */
      mesurerZone();
      requestAnimationFrame(function(){ try { mesurerZone(); } catch (e) {} });
      setTimeout(function(){ try { mesurerZone(); } catch (e) {} }, 180);
    }).catch(function(){});
  }
  barrePoser();
  /* ⚠⚠ ON REDEMANDE JUSQU A CE QUE LE MODELE ARRIVE, PLUS << UNE FOIS >>.
     L ancienne note disait : << on redemande UNE fois, pas en boucle — un
     sondage permanent pour une barre de menus serait hors de proportion >>.
     La proportion est la bonne question, la conclusion etait fausse : le modele
     vient de la page principale, qui doit d abord CHARGER LE SITE et OUVRIR UNE
     SESSION. Deux secondes ne suffisent pas a un poste qui demarre, et une
     barre absente n est pas un detail — c est toute la navigation, et
     l interrupteur qui ramene au mode classique.
     ⚠ CE N EST PAS UN SONDAGE PERMANENT : barrePoser s arrete au premier
     succes (BARRE_FAITE), et le compteur borne les essais a une minute. On
     paie douze appels dans le pire des cas — celui ou l ecran est inutilisable.
     ⚠ ET LE BOUTON DE SORTIE, LUI, NE DEPEND DE RIEN DE TOUT CA. */
  var BARRE_ESSAIS = 0;
  var BARRE_MINUTERIE = setInterval(function(){
    if (BARRE_FAITE || ++BARRE_ESSAIS > 12) { clearInterval(BARRE_MINUTERIE); return; }
    barrePoser();
  }, 5000);

  /* (2026-12-04, sa capture : figé sur « Préparation de votre tableau de bord… » pendant une coupure Internet) L application
     dit ici pourquoi l attente dure ; un texte vide remet la phrase d origine. */
  var ATT_TEXTE = (document.querySelector('#attente .att-texte') || {}).textContent || '';
  // appelée par main.js (executeJavaScript) : le préchargement ne se corrige pas par correctif
  // (2026-12-07) neutre : un chargement qui dure s affiche sans la couleur d alerte
  window.szAttente = function(t, neutre){
    var e = document.querySelector('#attente .att-texte'); if (!e) return;
    e.textContent = t ? String(t) : ATT_TEXTE; e.classList.toggle('att-lent', !!t && !neutre);
  };
  document.getElementById('b-mesurer').addEventListener('click', function(){ var c = document.getElementById('corps'), a = document.getElementById('attente'); if (c) c.hidden = false; if (a) a.hidden = true; mesurerZone(true); });
  // La recherche partout (2026-10-27) : le bouton pour qui ne connaît pas encore Ctrl+K.
  document.getElementById('b-chercher').addEventListener('click', function(){ try { window.szPont.recherchePartout(); } catch (e) {} });
  /* ⚠ ON ARME EN DEUX TEMPS, comme toute action qui redemarre l application :
     un clic distrait ne doit pas fermer la fenetre de quelqu un. */
  var CLASSIQUE_ARME = false;
  document.getElementById('b-classique').addEventListener('click', function(){
    if (!CLASSIQUE_ARME) {
      var bC = this;
      szConfirmer({ prudent: true, titre: '${T("Revenir au mode classique")}',
        texte: '${T("L’application va redémarrer en mode classique. Enregistrez au préalable toute saisie en cours.")}',
        oui: '${T("Redémarrer en mode classique")}' }).then(function(ok){ if (ok) { CLASSIQUE_ARME = true; bC.click(); } });
      return;
    }
    CLASSIQUE_ARME = false;
    szDire('${T("Retour au mode classique…")}', '');
    if (P && P.cadreEteindre) P.cadreEteindre();
  });
  /* ⚠ LA ZONE SE REMESURE AU REDIMENSIONNEMENT : ses pixels dependent de la
     fenetre, et un nombre fige serait faux des le premier coin tire. */
  window.addEventListener('resize', function(){ mesurerZone(); });
  // et si quelque chose la fait quand même défiler : on la remet en place, puis on remesure
  window.addEventListener('scroll', function(){ if (window.scrollY || window.scrollX) { window.scrollTo(0, 0); } mesurerZone(); }, true);
  /* ⚠ (2026-12-02, sa capture de l'essai natif : une bande en damier sous le tableau de bord) LA ZONE CHANGE AUSSI SANS QUE
     LA FENÊTRE BOUGE : la barre de menus arrive après coup, un message passe à la ligne dans le pied — la zone grandit ou
     rétrécit, et l'écran ancré gardait l'ancienne taille. On observe donc la ZONE elle-même, pas seulement la fenêtre. */
  try {
    if (window.ResizeObserver) {
      var _zObs = document.getElementById('ancrage');
      if (_zObs) new ResizeObserver(function(){ try { mesurerZone(); } catch (e) {} }).observe(_zObs);
    }
  } catch (e) {}

  document.addEventListener('keydown', function(ev){
    if (ev.key === 'Escape') { ev.preventDefault(); P.fermer(); }
  });

  mesurerZone();
})();
</script>
</body></html>`;
}

module.exports = { pageCadre };
