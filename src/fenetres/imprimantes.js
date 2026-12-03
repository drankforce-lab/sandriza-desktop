'use strict';

/*
 * FENÊTRE « IMPRIMANTES » — NATIVE
 * =============================================================================
 * Écrite ici, dans l'application. Elle ne charge AUCUNE page du site, n'hérite
 * d'aucune de ses feuilles de style, et ne fait aucun appel web. Tout ce qu'elle
 * sait, elle le demande par le pont — qui interroge la fenêtre principale, seule
 * porteuse de la session.
 *
 * ⚠ POURQUOI ELLE EST RÉÉCRITE ET NON HABILLÉE.
 * La version précédente ouvrait `adm.sandriza.com` dans une fenêtre et masquait
 * le décor par-dessus. Résultat : la barre de menu et le rail d'icônes du site
 * revenaient au moindre défaut de masquage — et c'est arrivé. Une fenêtre qui
 * doit cacher ce qu'elle contient n'est pas une fenêtre d'application, c'est une
 * page web déguisée.
 *
 * ⚠ AUCUNE DONNÉE N'EST INVENTÉE ICI. Quand le pont ne répond pas, la fenêtre le
 * DIT. Elle ne montre jamais un état d'imprimante plausible faute de réponse :
 * on croirait l'imprimante prête alors que rien n'a été vérifié.
 */

const { JS_ACTIVITE, JS_DIRE, CSS_JOUR, ICO, TETE, LIEU } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('imprimantes');

const CSS = `
:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:var(--f-page);color:var(--tx);
  font:14px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  display:flex;flex-direction:column;overflow:hidden}
.tete{flex:0 0 auto;display:flex;align-items:center;gap:.7rem;
  padding:.75rem 1.1rem;border-bottom:1px solid var(--v08);
  background:linear-gradient(180deg,#131c2b,#0e1522)}
.tete .sous{margin-left:auto;font-size:.74rem;color:var(--tx2)}
.corps{flex:1 1 auto;overflow-y:auto;padding:1.1rem}
.corps::-webkit-scrollbar{width:9px}
.corps::-webkit-scrollbar-thumb{background:var(--v13);border-radius:9px}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;
  padding:.95rem 1.05rem;margin-bottom:.85rem}
.carte h2{margin:0 0 .55rem;font-size:.76rem;text-transform:uppercase;
  letter-spacing:.09em;color:var(--tx2);font-weight:700}
.lg{display:flex;gap:.9rem;align-items:baseline;padding:.34rem 0;
  border-top:1px solid var(--v055)}
.lg:first-of-type{border-top:0}
.lg .k{flex:0 0 10.5rem;font-size:.75rem;color:var(--tx2)}
.lg .v{flex:1 1 auto;min-width:0;word-break:break-word}
.pastille{display:inline-block;padding:.04rem .5rem;border-radius:99px;
  font-size:.7rem;font-weight:600;border:1px solid currentColor}
.ok{color:var(--tx-ok)}.att{color:var(--tx-att)}.non{color:var(--tx-err)}.gris{color:var(--tx2)}
.svc{display:flex;align-items:center;gap:.9rem;padding:.7rem 0;
  border-top:1px solid var(--v055)}
.svc:first-of-type{border-top:0}
.svc .d{flex:1 1 auto;min-width:0}
.svc .n{font-weight:600;font-size:.95rem}
.svc .m{font-size:.78rem;color:var(--tx2);margin-top:.12rem}
/* La liste deroulante EST le controle : elle prend la largeur, comme un champ de
   formulaire, et non la taille d un bouton perdu au bout de la ligne. */
/* Refonte fine (2026-09-26) : la liste deroulante aux mesures des champs du
   socle — 2,4 rem, 10 px, chevron dessine, anneau d or a la mise au point. */
.svc .d select{width:100%;max-width:34rem;margin-top:.35rem;font:inherit;min-height:2.4rem;
  color:var(--tx);background:var(--f-0f1826);border:1px solid var(--v16);
  border-radius:10px;padding:.45rem 2rem .45rem .7rem;-webkit-appearance:none;appearance:none;
  background-image:url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right .7rem center;background-size:12px}
.svc .d select:focus{box-shadow:0 0 0 3px rgba(var(--or-rgb),.18)}
.svc .d select:focus{outline:none;border-color:var(--or)}
.svc .d select:disabled{opacity:.5}
.svc .a{flex:0 0 auto;display:flex;gap:.4rem;align-self:flex-end}
button{font:inherit;cursor:pointer;border-radius:8px;padding:.36rem .8rem;
  border:1px solid var(--v16);background:var(--v05);
  color:var(--tx);transition:background .13s,border-color .13s}
button:hover:not(:disabled){background:var(--v10);border-color:var(--v30)}
button:disabled{opacity:.45;cursor:default}
button.prim{background:var(--or);border-color:var(--or);color:#17202c;font-weight:600}
button.prim:hover:not(:disabled){background:var(--or-clair);border-color:var(--or-clair)}
.pied{flex:0 0 auto;display:flex;justify-content:space-between;align-items:center;
  gap:.6rem;padding:.65rem 1.1rem;border-top:1px solid var(--v08);
  background:transparent}
.msg{font-size:.8rem;color:var(--tx2);min-height:1.2em}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}
.vide{padding:2.2rem 1rem;text-align:center;color:var(--tx2)}
.vide .gros{font-size:1.02rem;color:var(--tx);margin-bottom:.4rem}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

/** Page complète de la fenêtre native « Imprimantes ». */
function pageImprimantes() {
  return `${TETE()}
<title>${T("Imprimantes — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.imprimante}</span><h1>${T("Imprimantes")}</h1>
  <span class="sous" id="sous"></span></div>
<div class="corps" id="corps"><div class="vide charge">${T("Lecture de l’état…")}</div></div>
<div class="pied"><span class="msg" id="msg"></span>
  <span><button id="btn-relire">${T("Actualiser")}</button>
  </span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}
  var corps = document.getElementById('corps');
  var msg   = document.getElementById('msg');
  var sous  = document.getElementById('sous');

  /* Le bandeau de message : une seule regle, dans le socle (szDire) —
     tout verdict s efface seul apres cinq secondes, sauf ce qui se termine
     par des points de suspension, qui annonce un travail en cours. */
  function dire(t, cl, ci){ szDire(t, cl, ci); }

  /* ══ DIAGNOSTIC AFFICHE DANS LA FENETRE ════════════════════════════════════
     ⚠ POURQUOI IL EST LA. Cette fenetre est restee bloquee sur
     << Lecture de l etat… >> a travers QUATRE versions. Les outils de
     developpement ne s ouvrent pas dans une fenetre native, donc l erreur — s il
     y en avait une — n etait visible de personne : ni de l usager, ni de moi. J ai
     publie trois correctifs sur des hypotheses, dont deux fausses.
     Une fenetre qui ne peut pas dire ce qui lui arrive est une fenetre qu on ne
     peut pas reparer. Celle-ci le dit maintenant, a l ecran, sans outil.
     Le journal reste DISCRET quand tout va bien : il n apparait que si l ecran
     n a rien affiche au bout de trois secondes, ou si une erreur survient. */
  // ⚠ LE SAUT DE LIGNE PASSE PAR UNE CONSTANTE, ET CE N EST PAS UN CAPRICE.
  // Ecrire la sequence d echappement directement ici la ferait RESOUDRE a la
  // lecture du module — un vrai saut de ligne se retrouverait au milieu d une
  // chaine entre apostrophes, et le script de la page serait casse. Deja vecu deux
  // fois aujourd hui. String.fromCharCode traverse le gabarit sans rien resoudre.
  var SAUT = String.fromCharCode(10);
  var JOURNAL = [];
  var rendu = false;
  function noter(t){
    JOURNAL.push(new Date().toLocaleTimeString('${LIEU()}') + ' — ' + t);
    var z = document.getElementById('diag');
    if (z) z.textContent = JOURNAL.join(SAUT);
  }
  function montrerJournal(titre){
    corps.innerHTML = '<div class="vide"><div class="gros">' + esc(titre) + '</div>'
      + '<div style="font-size:.82rem;margin-bottom:.6rem">${T("Ce que la fenêtre a pu faire, étape par étape :")}</div>'
      + '<pre id="diag" style="text-align:left;white-space:pre-wrap;font:12px/1.5 ui-monospace,Consolas,monospace;'
      + 'background:var(--f-pied);border:1px solid var(--v12);border-radius:8px;padding:.7rem .8rem;'
      + 'max-width:52rem;color:var(--tx-bleute)">' + esc(JOURNAL.join(SAUT)) + '</pre></div>';
  }
  // ⚠ UNE ERREUR NON RATTRAPEE NE DOIT PLUS ETRE INVISIBLE. Sans ces deux
  // ecouteurs, un defaut de script laissait la fenetre sur son message initial —
  // exactement ce qu on a vu pendant quatre versions.
  window.onerror = function(m, src, l, c){
    noter('${T("ERREUR : ")}' + m + '${T(" (ligne ")}' + l + ')');
    montrerJournal('${T("Une erreur a interrompu la fenêtre")}');
    return true;
  };
  window.addEventListener('unhandledrejection', function(ev){
    noter('${T("PROMESSE REJETEE : ")}' + ((ev.reason && ev.reason.message) || ev.reason));
    montrerJournal('${T("Une opération a échoué")}');
  });
  noter('${T("page chargée")}');
  noter('${T("pont : ")}' + (P ? '${T("présent")}' : '${T("ABSENT")}') + (P && P.appeler ? '${T(", appeler présent")}' : '${T(", appeler ABSENT")}'));
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }

  // ⚠ CE QUE CETTE FENETRE FAIT QUAND ELLE NE SAIT PAS : elle le dit.
  // Un ecran d imprimantes qui affiche « pret » faute de reponse est pire
  // qu un ecran vide — on lance une impression en croyant que c est verifie.
  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:        '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:          '${T("Votre rôle ne donne pas accès à la configuration des imprimantes.")}',
    agent_absent:   '${T("L’agent d’impression n’est pas joignable sur ce poste.")}',
    indisponible:   '${T("L’administration n’est pas encore chargée dans la fenêtre principale.")}',
    pont_indisponible: '${T("La fenêtre principale ne répond pas.")}',
    // ⚠ Cette fenêtre a sa PROPRE table de motifs (elle n'utilise pas le socle) :
    // un motif ajouté au socle doit aussi l'être ici, sinon il s'affiche comme
    // « Erreur inattendue » — c'est-à-dire comme rien.
    delai:          '${T("La fenêtre principale n’a pas répondu à temps. « Actualiser » pour réessayer ; si cela persiste, rechargez la fenêtre principale (Ctrl+R).")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    echec:          '${T("L’opération a échoué.")}'
  };
  function expliquer(m){ return MOTIFS[m] || '${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + esc(m || '?') + '.'; }

  function vide(titre, detail){
    corps.innerHTML = '<div class="vide"><div class="gros">' + esc(titre) + '</div>'
      + '<div>' + esc(detail || '') + '</div></div>';
  }

  function fmtFormat(l, h){
    if (!l || !h) return '${T("format non défini")}';
    return '${T("format ")}' + szNombre(l) + ' × ' + szNombre(h) + '${T(" po")}';
  }

  function dessiner(e){
    var dispo = e.disponible;
    var etatPastille = dispo
      ? '<span class="pastille ok">${T("détecté")}</span>'
      : '<span class="pastille non">${T("absent")}</span>';
    var aJour = !e.versionDisponible || e.version === e.versionDisponible;
    var h = [];

    // ⚠⚠ AUCUNE CARTE << AGENT D IMPRESSION >> EN MODE APPLICATION, et ce n est pas
    // une simplification d affichage : c etait un MENSONGE. En mode application il
    // n y a pas de programme d impression separe — c est l application qui imprime.
    // Le site interrogeait quand meme PrintAgent, qui rend alors une fiche
    // SYNTHETIQUE (<< Ordinateur : Application de bureau >>, une version, une aide
    // PDF << presente >>), et cette fenetre la dessinait comme un composant reel,
    // avec son etat et sa mise a jour. On annoncait un logiciel inexistant.
    // Releve par l utilisateur le 2026-08-07. Cette fenetre ne s ouvre QUE dans
    // l application : la carte n a donc aucun cas ou elle serait vraie.
    if (!e.natif) {
      h.push('<div class="carte"><h2>${T("Agent d’impression de ce poste")}</h2>');
      h.push('<div class="lg"><div class="k">${T("État")}</div><div class="v">' + etatPastille + '</div></div>');
      if (dispo) {
        h.push('<div class="lg"><div class="k">${T("Ordinateur")}</div><div class="v">' + (esc(e.poste) || '—') + '</div></div>');
        h.push('<div class="lg"><div class="k">${T("Version installée")}</div><div class="v">' + (esc(e.version) || '—')
          + (aJour ? ' <span class="pastille ok">${T("à jour")}</span>'
                   : ' <span class="pastille att">' + esc(e.versionDisponible) + '${T(" disponible")}</span>') + '</div></div>');
        h.push('<div class="lg"><div class="k">${T("Aide PDF")}</div><div class="v">'
          + (e.aidePdf
              ? '<span class="pastille ok">' + (esc(e.aidePdfNom) || '${T("présente")}') + '</span>'
              : '<span class="pastille att">${T("absente")}</span> <span style="color:var(--tx2);font-size:.8rem">${T("— requise pour les étiquettes d’expédition, qui arrivent en PDF du transporteur.")}</span>')
          + '</div></div>');
      }
      h.push('</div>');
    }

    // ⚠ ON NOMME LE POSTE. La configuration est PAR POSTE (elle vit dans le profil,
    // mais rangee par ordinateur) : sans cette mention, une imprimante differente
    // d un poste a l autre passe pour une configuration perdue.
    h.push('<div class="carte"><h2>${T("Association par service — ce poste")}'
      + (e.poste6 ? ' <span class="note" style="font-weight:400;text-transform:none;'
          + 'letter-spacing:0;color:var(--tx3)">(' + esc(e.poste6) + ')</span>' : '')
      + '</h2>');
    if (!e.services || !e.services.length) {
      h.push('<div class="lg"><div class="v" style="color:var(--tx2)">${T("Aucun service à associer.")}</div></div>');
    } else {
      // ⚠ UNE LISTE DEROULANTE, PLUS UN BOUTON QUI OUVRE UNE BOITE AILLEURS.
      // << Choisir… >> deleguait la selection a la fenetre PRINCIPALE : on quittait
      // cette fenetre pour choisir, et sur un second ecran la boite apparaissait
      // sur l autre moniteur — on la cherchait. Le choix se fait ici, sur place.
      // ⚠ LES IMPRIMANTES VIRTUELLES (PDF, fax, OneNote) SONT RANGEES A PART :
      // elles n impriment sur rien, et les proposer au meme rang qu une vraie
      // machine fait choisir << Microsoft Print to PDF >> pour des etiquettes.
      // ⚠⚠⚠ CETTE BOUCLE EST LA PANNE QUI A COUTE QUATRE VERSIONS (2026-08-07).
      // En 1.6.0 le bloc etait enveloppe dans une boucle sur e.services, qui
      // nommait chaque service « s ». En 1.19.3, en le reecrivant pour les listes
      // deroulantes, j ai perdu l enveloppe : « s » est devenue une VARIABLE
      // LIBRE — et le bloc en dessous la lit vingt fois. Lire une variable non
      // definie leve une ReferenceError — donc le dessin s arretait avant sa
      // derniere ligne, celle qui remplit le corps de la page. La fenetre restait
      // sur << Lecture de l etat… >> POUR TOUJOURS, sans message.
      //
      // Pourquoi rien ne l a vue, et c est la vraie lecon :
      //   — le garde-fou compile le script : une variable libre est licite a la
      //     compilation, elle n echoue qu a l execution ;
      //   — mon essai local n avait pas de pont, donc la reponse etait un REFUS et
      //     le code du dessin n etait jamais atteint. J ai eprouve le chemin d a
      //     cote et j en ai conclu que la page allait bien ;
      //   — et l erreur etait AVALEE : voir la note du rattrapage, plus bas.
      // J ai accuse le pont pendant quatre versions. Le pont n avait rien.
      e.services.forEach(function(s){
        var opts = '';
        if (!IMPRS) {
          opts = '<option value="">${T("Liste non chargée…")}</option>';
        } else {
          var reelles = IMPRS.filter(function(p){ return !p.virtuelle; });
          var virt    = IMPRS.filter(function(p){ return p.virtuelle; });
          var ligne = function(p, choisie){
            return '<option value="' + esc(p.nom) + '"' + (p.nom === choisie ? ' selected' : '') + '>'
              + esc(p.nom) + (p.defaut ? '${T(" (par défaut)")}' : '') + '</option>';
          };
          opts = '<option value="">${T("— aucune —")}</option>';
          // ⚠ Une imprimante ASSOCIEE mais ABSENTE de la liste doit rester visible,
          // sinon on croirait qu elle a ete effacee alors qu elle est seulement
          // eteinte ou debranchee — et l enregistrer a nouveau la remplacerait.
          var connue = IMPRS.some(function(p){ return p.nom === s.imprimante; });
          if (s.imprimante && !connue) {
            opts += '<option value="' + esc(s.imprimante) + '" selected>' + esc(s.imprimante) + '${T(" (hors ligne)")}</option>';
          }
          opts += reelles.map(function(p){ return ligne(p, s.imprimante); }).join('');
          if (virt.length) {
            opts += '<optgroup label="${T("Sorties virtuelles (n’impriment sur rien)")}">'
              + virt.map(function(p){ return ligne(p, s.imprimante); }).join('') + '</optgroup>';
          }
        }
        h.push('<div class="svc"><div class="d">'
          /* Le titre du site porte parfois le format (« Factures (8,5 × 11 po) ») : la
             ligne du dessous le dit deja, on ne le repete pas (2026-10-01). */
          + '<div class="n">' + esc(szTd(String(s.titre || '').replace(/\\s*\\([^)]*×[^)]*\\)\\s*$/, ''))) + '</div>'
          + '<div class="m">' + esc(fmtFormat(s.largeurPo, s.hauteurPo))
          + (s.imprimante ? '' : ' · <span class="att">${T("aucune imprimante choisie")}</span>') + '</div>'
          + '<select data-svc="' + esc(s.cle) + '"'
          + ' aria-label="' + esc('${T("Imprimante pour ")}' + szTd(s.titre)) + '"'
          + (dispo && IMPRS ? '' : ' disabled') + '>' + opts + '</select>'
          + '</div><div class="a">'
          + '<button data-tester="' + esc(s.cle) + '"' + (dispo && s.imprimante ? '' : ' disabled') + '>${T("Test d’impression")}</button>'
          + '</div></div>');
      });
    }
    h.push('</div>');
    corps.innerHTML = h.join('');
    // ⚠ MEME LA LIGNE D ETAT DISAIT << agent detecte >> EN MODE APPLICATION. Retirer
    // la carte et laisser ce libelle-la aurait garde le mensonge, juste plus petit.
    sous.textContent = e.natif ? '${T("impression par l’application")}'
      : (dispo ? '${T("agent détecté")}' : '${T("agent absent")}');
  }

  // ⚠ LA LISTE DES IMPRIMANTES EST LUE UNE FOIS, PAS A CHAQUE REDESSIN.
  // Interroger l agent ouvre LE PILOTE DE CHAQUE IMPRIMANTE (c est ecrit dans
  // printagent.js) : le refaire a chaque changement bloquerait une thermique
  // Bluetooth en train de recevoir. null = pas encore lue, ce qui n est pas la
  // meme chose qu une liste vide — et la fenetre le dit.
  var IMPRS = null;

  // ⚠⚠ ON N ATTEND JAMAIS LA LISTE POUR AFFICHER L ECRAN. C etait ma regression :
  // je demandais la liste des imprimantes AVANT de dessiner, et la fenetre restait
  // sur << Lecture de l etat… >> indefiniment. Enumerer les imprimantes OUVRE LE
  // PILOTE DE CHACUNE — c est ecrit dans printagent.js — et une thermique Bluetooth
  // peut mettre tres longtemps a repondre, voire ne jamais repondre. L ancienne
  // version ne la demandait jamais au chargement, et c etait la bonne intuition.
  // L etat se lit donc SEUL et s affiche tout de suite ; la liste arrive apres, en
  // arriere-plan, et les menus se remplissent quand elle est la.
  var enCours = false;
  function relire(){
    if (enCours) { noter('${T("relire ignoré : une lecture est déjà en cours")}'); return; }
    enCours = true;
    dire('${T("Lecture…")}');
    noter('${T("appel de imprimantes:etat…")}');
    // ⚠ ON JOURNALISE LES TROIS ISSUES : la reponse, le refus, et l exception
    // synchrone. C est la troisieme qui nous a echappe pendant quatre versions —
    // un « then » ne rattrape pas une erreur levee AVANT lui.
    var p;
    try { p = P.appeler('imprimantes:etat'); }
    catch (e) {
      enCours = false;
      noter('${T("APPEL IMPOSSIBLE : ")}' + (e && e.message));
      montrerJournal('${T("Le pont a refusé l’appel")}');
      return;
    }
    if (!p || typeof p.then !== 'function') {
      enCours = false;
      noter('${T("le pont n’a pas rendu de promesse (type ")}' + typeof p + ')');
      montrerJournal('${T("Réponse inattendue du pont")}');
      return;
    }
    p.then(function(r){
      enCours = false;
      noter('${T("réponse reçue : ")}' + (r ? ('ok=' + r.ok + (r.motif ? ' motif=' + r.motif : '')) : '${T("vide")}'));
      if (!r || !r.ok) { sous.textContent = ''; vide('${T("État indisponible")}', expliquer(r && r.motif)); dire(''); return; }
      rendu = true;
      DERNIER = r;
      dessiner(r);
      dire(IMPRS ? '' : '${T("Liste des imprimantes : lecture en cours…")}');
    // ⚠⚠ UN RATTRAPAGE CHAINE, ET NON UN SECOND ARGUMENT — CETTE NUANCE A CACHE LA
    // PANNE CI-DESSUS PENDANT QUATRE VERSIONS. Le second argument de then ne
    // rattrape que le REJET de la promesse d avant ; ce que le PREMIER argument
    // leve lui passe a cote et devient un rejet non traite — invisible dans une
    // fenetre native, qui n a pas de console que l on regarde. Chaine, le
    // rattrapage couvre les deux : le refus du pont ET un defaut de notre dessin.
    }).catch(function(e){
      enCours = false;
      noter('${T("ECHEC : ")}' + ((e && e.message) || e));
      montrerJournal('${T("L’appel au pont, ou le dessin, a échoué")}');
    });
  }

  // ⚠ LE GARDE QUI MANQUAIT A TOUS LES AUTRES. Si rien n est dessine au bout de
  // trois secondes, la fenetre montre son journal AU LIEU de rester sur son
  // message d attente. Trois secondes, parce que l usager a demande cinq au pire.
  setTimeout(function(){
    if (rendu) return;
    noter('${T("rien n’est arrivé après 3 s — le pont ne répond pas")}');
    montrerJournal('${T("La fenêtre n’a pas reçu de réponse")}');
  }, 3000);

  // Le dernier etat lu, pour redessiner quand la liste arrive sans redemander
  // l etat a l agent.
  var DERNIER = null;
  var listeEnCours = false;

  // ⚠ AVEC UN PLAFOND. Sans lui, une imprimante qui ne repond pas laisserait le
  // message << lecture en cours >> pour toujours — le defaut qu on vient de
  // corriger, deplace d un cran. Au-dela, on le DIT et on offre de reessayer.
  function chargerListe(){
    if (listeEnCours) return;
    listeEnCours = true;
    var fini = false;
    var minuterie = setTimeout(function(){
      if (fini) return;
      fini = true; listeEnCours = false;
      dire('${T("Liste des imprimantes trop longue à lire — « Actualiser » pour réessayer.")}', 'att');
    }, 12000);
    P.appeler('imprimantes:liste').then(function(l){
      if (fini) return;
      fini = true; clearTimeout(minuterie); listeEnCours = false;
      if (!l || !l.ok) {
        // Un echec de liste n empeche PAS d utiliser l ecran : les associations
        // existantes restent visibles, et le test reste possible.
        dire('${T("Liste des imprimantes indisponible : ")}' + expliquer(l && l.motif), 'att');
        return;
      }
      IMPRS = l.imprimantes || [];
      if (DERNIER) dessiner(DERNIER);
      dire('');
    });
  }

  // ⚠ DELEGATION plutot qu un ecouteur par bouton : le corps est REDESSINE a
  // chaque lecture, et des ecouteurs poses sur les anciens boutons seraient
  // perdus sans que rien ne le signale — les boutons cesseraient de repondre.
  corps.addEventListener('click', function(ev){
    var b = ev.target.closest('button'); if (!b || b.disabled) return;
    var t = b.getAttribute('data-tester');
    if (t) {
      dire('${T("Envoi du test…")}');
      b.disabled = true;
      P.appeler('imprimantes:tester', t).then(function(r){
        b.disabled = false;
        if (!r || !r.ok) { dire(expliquer(r && r.motif), 'err'); return; }
        dire('${T("Test envoyé à l’imprimante.")}', 'bon');
      });
    }
  });

  // ⚠ LE CHOIX S ENREGISTRE AU CHANGEMENT, et l on RELIT ensuite. C est l agent
  // qui fait foi : croire la reponse afficherait un format que l agent n a peut-
  // etre pas retenu. Le << change >> est delegue pour la meme raison que les
  // boutons — le corps est redessine a chaque lecture.
  corps.addEventListener('change', function(ev){
    var s = ev.target.closest('select[data-svc]'); if (!s || s.disabled) return;
    var cle = s.getAttribute('data-svc');
    var nom = s.value;
    s.disabled = true;
    dire(nom ? '${T("Association…")}' : '${T("Retrait de l’association…")}');
    P.appeler('imprimantes:definir', cle, nom).then(function(r){
      s.disabled = false;
      if (!r || !r.ok) { dire(expliquer(r && r.motif), 'err'); relire(); return; }
      relire();
      dire(nom ? '${T("Imprimante associée.")}' : '${T("Association retirée.")}', 'bon');
    });
  });

  // « Relire » recharge AUSSI la liste des imprimantes : c est le geste qu on fait
  // apres avoir branche une machine, et ne relire que l etat ne la ferait pas
  // apparaitre.
  // « Actualiser » relit l état ET retente la liste : c est le geste qu on fait
  // apres avoir branche une machine, ou quand la liste n a pas abouti.
  document.getElementById('btn-relire').onclick = function(){ IMPRS = null; relire(); chargerListe(); };
  relire();
  chargerListe();
})();
</script></body></html>`;
}

module.exports = { pageImprimantes };
