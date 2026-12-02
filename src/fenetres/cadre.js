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
  background:#111111;color:#F8F6F3;font:500 2rem/1 'Playfair Display',Georgia,"Times New Roman",serif;
  box-shadow:0 10px 30px rgba(0,0,0,.45);animation:attRespire 2.4s ease-in-out infinite}
/* (2026-12-02, sa capture : « mon logo manque ») le MONOGRAMME Sz de la marque — le même que la pastille du menu. */
.att-s i{display:inline-block;font-style:italic;font-weight:400;color:#C49A6C;font-size:.8em;margin-left:-.1em;transform:translateY(.3em)}
.att-nom{font-size:.78rem;font-weight:700;letter-spacing:.34em;text-transform:uppercase;color:var(--tx);margin-top:.2rem}
.att-texte{font-size:.9rem;color:var(--tx2)}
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
`;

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
    <div class="att-s" aria-hidden="true">S<i>z</i></div>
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
