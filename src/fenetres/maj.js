'use strict';

/*
 * L'INSTALLATION DES MISES À JOUR — EN NATIF
 * =============================================================================
 * Sa demande du 2026-09-10 : « installation des mises à jour aussi doit être en
 * natif ».
 *
 * Deux écrans, et un seul mécanisme derrière :
 *   · PROPOSITION — la version est prête (téléchargée en arrière-plan). Installer
 *     maintenant, ou AU REDÉMARRAGE (2026-11-29, sa demande ; les reports de
 *     2 h / 4 h / 8 h sont partis de l'écran).
 *   · REFUS — « maintenant », mais le contrôle a trouvé des fenêtres ouvertes ou
 *     des données non enregistrées : la liste, puis deux sorties (enregistrer et
 *     réessayer ; tout fermer sans enregistrer et installer).
 *   · DÉCOMPTE — les trente secondes avant le redémarrage forcé, « pour donner
 *     le temps de finaliser ses documents ».
 *
 * ⚠⚠ POURQUOI CETTE FENÊTRE EST PLUS SÛRE QUE LE TOAST QU'ELLE REMPLACE, et pas
 * seulement plus jolie. Le toast vivait dans la PAGE : la coquille l'affichait en
 * injectant Admin._majPrete(...) dans la fenêtre principale. Trois façons de ne
 * rien montrer — la page pas encore chargée, la page plus ancienne que la coquille
 * (Admin._majPrete inexistant), la page plantée — et dans les trois cas la
 * coquille se rabattait sur « installer tout de suite, sans rien demander ». Une
 * fenêtre native n'a besoin de RIEN d'autre que la coquille : elle s'affiche même
 * si le site ne répond plus.
 *
 * ⚠⚠ ELLE NE DÉCIDE RIEN, ET ICI C'EST VITAL. Le décompte est DESSINÉ ici, mais
 * l'échéance appartient au processus principal, qui lance quitAndInstall à
 * trente secondes quoi qu'il arrive. Si cette fenêtre ne s'ouvre pas, plante, ou
 * est fermée d'un clic, le redémarrage part quand même — sinon un report se
 * transformerait en mise à jour jamais installée. Elle AFFICHE le temps qui
 * reste ; elle ne l'accorde pas.
 *
 * ⚠ LE DÉCOMPTE EST TOUJOURS AU-DESSUS, la proposition NON. Même raisonnement que
 * inactivite.js : un avertissement dont la visibilité dépend de l'endroit où se
 * trouve une autre fenêtre n'est pas un avertissement. Mais une PROPOSITION qui
 * se clouerait par-dessus le travail serait exactement la boîte modale retirée le
 * 2026-09-09 — « elle interrompait le travail pour une mise à jour qui peut
 * attendre ».
 *
 * ⚠ LES CODES DE DÉCISION : 0 = maintenant, -1 = au redémarrage, -2 = tout fermer
 * sans enregistrer et installer (voir maj:decision dans main.js).
 * ⚠ (historique) LES TROIS VALEURS D'HEURES VIENNENT DU PRINCIPAL, pas d'ici. Il les filtre à
 * la réception (MAJ_HEURES.indexOf(h) < 0) : une fenêtre est un document, elle
 * peut envoyer n'importe quoi, et « 9999 » écrirait une échéance dans onze ans.
 * Les recopier ici en aurait fait deux listes à tenir d'accord.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_DIRE, CSS_JOUR, TETE } = require('./socle.js');

/* La langue du poste, resolue A LA GENERATION : la page naît dans la bonne
   langue. ⚠⚠ On ne traduit QUE ce qui se lit — jamais le numero de version, qui
   vient de la coquille (voir src/langue/maj.js). */
const T = require('../langue').tr('maj');

const CSS = `
:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;height:100%;overflow:hidden}
body{background:var(--f-page);color:var(--tx);
  font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  display:flex;flex-direction:column}
.tete{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;
  padding:.6rem .95rem;border-bottom:1px solid var(--v08);
  background:linear-gradient(180deg,#1b2233,#0e1522)}
.tete h1{margin:0;font:700 .95rem/1.3 inherit;color:var(--tx)}
/* La teinte de l entete change avec l ecran : bleu pour une proposition,
   rouge pour un decompte. C est la seule difference de couleur, et elle est
   voulue - le second alarme, le premier informe. */
body.presse .tete{background:linear-gradient(180deg,#2a1418,#0e1522)}
body.presse .tete h1{color:var(--tx-err2)}
.corps{flex:1 1 auto;min-height:0;overflow:hidden;padding:1rem .95rem}
.pied{flex:0 0 auto;display:flex;gap:.5rem;align-items:center;flex-wrap:wrap;
  padding:.6rem .95rem;border-top:1px solid var(--v08);background:transparent}
button{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.45rem .8rem;cursor:pointer}
button:hover:not(:disabled){background:var(--v10)}
button:focus{outline:none;border-color:var(--or)}
button:disabled{opacity:.55;cursor:default}
button.prim{background:var(--or);border-color:var(--or);color:#1a1208;font-weight:700}
button.prim:hover:not(:disabled){background:var(--or-clair)}
.ecart{flex:1 1 auto}
.msg{font-size:.75rem;color:var(--tx2);flex:1 1 100%;min-width:0;line-height:1.5;min-height:1.5em;   /* sa place est gardee : un message ne pousse rien */
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-jaune)}
/* La version, en gros : c est l information qu on cherche du regard. */
.ver{display:flex;align-items:center;gap:.85rem;margin-bottom:.85rem}
.ver .pill{flex:0 0 auto;padding:.35rem .7rem;border-radius:99px;
  background:var(--v08);border:1px solid var(--v18);font:700 1.05rem/1.2 inherit;
  color:var(--tx-or2)}
html.jour .ver .pill{color:#655a41}
.ver .txt{min-width:0}
.ver .txt b{display:block;font-size:.9rem;color:var(--tx)}
.ver .txt span{font-size:.78rem;color:var(--tx2)}
p{margin:0 0 .6rem;font-size:.83rem;line-height:1.55;color:var(--tx-bleute)}
p.fine{font-size:.76rem;color:var(--tx2)}
/* Les trois reports : trois boutons, jamais une liste deroulante. Un report
   se choisit d un clic ou ne se choisit pas. */
.heures{display:flex;gap:.5rem;margin:.2rem 0 0}
.heures button{flex:1 1 0;justify-content:center;text-align:center}
ul.bl{margin:.35rem 0 0;padding-left:1.1rem;font-size:.84rem;line-height:1.55}
/* (2026-11-29) Les deux sorties de l ecran de refus, cote a cote ; le geste qui jette du travail en rouge, jamais plein. */
.choix{display:flex;gap:.6rem;flex-wrap:wrap}
.choix .bloc{flex:1 1 200px;display:flex;flex-direction:column;gap:.45rem}
.choix .bloc p{margin:0}
.choix .bloc button{align-self:flex-start;margin-top:auto}
button.danger{background:transparent;border-color:var(--tx-err);color:var(--tx-err);font-weight:600}
button.danger:hover:not(:disabled){background:var(--v05)}
body.bloque .corps{overflow:auto}
ul.bl li{margin:.1rem 0}
.bloc{background:var(--v03);border:1px solid var(--v08);border-radius:10px;
  padding:.8rem .85rem;margin:.85rem 0 0}
.bloc .t{font:700 .72rem/1.3 inherit;text-transform:uppercase;letter-spacing:.08em;
  color:var(--tx2);margin-bottom:.45rem}
/* L anneau du decompte, comme celui de l inactivite : la meme information
   doit se lire de la meme facon. */
.anneau{flex:0 0 auto;width:84px;height:84px;border-radius:50%;display:flex;
  align-items:center;justify-content:center;font:800 1.7rem/1 system-ui;
  color:var(--tx-blanc);background:conic-gradient(#ef4444 100%,var(--v10) 0)}
.ligne{display:flex;align-items:center;gap:1rem}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

/**
 * @param {string} arg  "proposition|<version>" ou "compte|<version>|<secondes>"
 *   ⚠ UN SEUL ARGUMENT, PARCE QUE C EST CE QUE LE REGISTRE DES FENÊTRES SAIT
 *   PASSER (fabrique(id)). Découpé ici plutôt que d'ajouter des paramètres que
 *   le registre ignorerait — et c'est aussi ce qui rend les cas d'épreuve
 *   possibles : un id suffit à choisir l'écran.
 */
function pageMaj(arg) {
  const bouts = String(arg || '').split('|');
  const ecran = bouts[0] === 'compte' ? 'compte' : (bouts[0] === 'bloque' ? 'bloque' : 'proposition');
  // (2026-11-28) « bloque|version|<liste JSON encodée> » : l'installation a été refusée par le contrôle (main.js, _majControler)
  let bloquants = [];
  if (ecran === 'bloque') { try { bloquants = JSON.parse(decodeURIComponent(bouts[2] || '')) || []; } catch (e) { bloquants = []; } }
  const version = (bouts[1] || '').replace(/[^0-9a-zA-Z.\-]/g, '');
  const secondes = ecran === 'compte' ? Math.max(5, Math.min(600, parseInt(bouts[2], 10) || 30)) : 30;
  return `${TETE()}
<title>${T("Mise à jour")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body class="${ecran === 'compte' ? 'presse' : ''}">
<div class="tete"><h1 id="titre"></h1></div>
<div class="corps" id="corps"></div>
<div class="pied" id="pied"></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_DIRE()}
  var ECRAN = '${ecran}';
  var VERSION = '${version}';
  var TOTAL = ${secondes};
  var BLOQUANTS = ${JSON.stringify(bloquants).replace(/</g, '\\u003c')};
  var depart = Date.now();
  var tic = null;

  function el(id){ return document.getElementById(id); }
  function esc(v){
    return String(v == null ? '' : v).replace(/&/g,'&amp;').replace(/</g,'&lt;')
      .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  /* ⚠ UN APPEL QUI N EST PAS UNE PROMESSE N EST PAS UN APPEL. Si le canal
     manque (coquille plus ancienne que cette fenetre), on le dit au lieu de
     laisser un bouton inerte. */
  function decider(heures){
    var pr;
    try { pr = P.majDecision(heures); } catch (e) { pr = null; }
    if (!pr || typeof pr.then !== 'function') {
      return Promise.resolve({ ok: false, motif: 'indisponible',
        message: '${T("Ce poste ne sait pas planifier une mise à jour.")}' });
    }
    return pr.then(function(r){ return r || { ok: false, motif: 'vide' }; })
      .catch(function(e){ return { ok: false, motif: 'echec',
        message: String((e && e.message) || e) }; });
  }

  /* ══ L ECRAN DE PROPOSITION (2026-11-29, sa demande : « maintenant ou au redemarrage ») ══════════════
     La version a ete telechargee en arriere-plan pendant qu on travaillait. Deux choix, rien d autre :
     · MAINTENANT : la coquille controle d abord (fenetres ouvertes, donnees non enregistrees, operation en cours) ;
       si quelque chose bloque, l ecran de refus le liste et propose ses deux sorties ;
     · AU REDEMARRAGE : rien ne s interrompt ; elle s installe a la fermeture de l application. */
  function dessinerProposition(){
    el('titre').textContent = '${T("Mise à jour disponible")}';
    el('corps').innerHTML =
      '<div class="ver"><span class="pill">' + esc(VERSION || '?') + '</span>'
      + '<div class="txt"><b>${T("Cette version est téléchargée et prête.")}</b>'
      + '<span>${T("L’installation redémarre l’application.")}</span></div></div>'
      + '<p>'
      + '${T("Installez-la maintenant, ou laissez-la s’installer au prochain redémarrage de l’application. Avant d’installer maintenant, l’application vérifie qu’aucune fenêtre n’est ouverte et que rien n’attend d’être enregistré.")}'
      + '</p>';
    el('pied').innerHTML =
      '<button id="b-tard">${T("Au redémarrage")}</button>'
      + '<span class="ecart"></span>'
      + '<button class="prim" id="b-maintenant">${T("Installer maintenant")}</button>'
      + '<span class="msg" id="msg"></span>';
    var t = el('b-tard'); if (t) t.onclick = function(){ envoyer(-1, t); };
    var m = el('b-maintenant'); if (m) { m.onclick = function(){ envoyer(0, m); }; m.focus(); }
  }

  /* ══ L ECRAN DE REFUS (2026-11-29, sa demande) ══════════════════════════════════════════════════════
     Le controle a trouve une fenetre ouverte, une donnee non enregistree ou une operation en cours : on N installe PAS.
     On liste ce qui est encore actif, et on offre DEUX sorties :
     1. ENREGISTRER D ABORD : la personne enregistre et ferme ce qui est liste, puis « Reessayer » refait le controle ;
     2. FERMER SANS ENREGISTRER ET INSTALLER : tout se ferme, les modifications sont perdues — un second clic le confirme.
     « Au redemarrage » reste possible : rien ne se perd, elle s installera a la fermeture. */
  function dessinerBloque(liste){
    var l = liste || [];
    var lib = function(b){
      if (b.quoi === 'donnees') return esc(b.nom) + ' : ${T("modifications non enregistrées")}';
      if (b.quoi === 'operation') return esc(b.nom);
      return '${T("Fenêtre ouverte : ")}' + esc(b.nom);
    };
    document.body.className = 'bloque';
    el('titre').textContent = '${T("Installation impossible pour l’instant")}';
    el('corps').innerHTML =
      '<div class="ver"><span class="pill">' + esc(VERSION || '?') + '</span>'
      + '<div class="txt"><b>${T("Des éléments sont encore ouverts.")}</b>'
      + '<span>${T("Pour ne rien perdre, la mise à jour ne s’installe que lorsque tout est fermé et enregistré.")}</span></div></div>'
      + '<div class="bloc"><div class="t">${T("Encore actif")}</div><ul class="bl">'
      + l.slice(0, 8).map(function(b){ return '<li>' + lib(b) + '</li>'; }).join('')
      + (l.length > 8 ? '<li>' + (l.length - 8) + ' ${T("autre(s)")}</li>' : '') + '</ul></div>'
      + '<div class="choix">'
      + '<div class="bloc"><div class="t">${T("1. Enregistrer d’abord")}</div>'
      + '<p class="fine">${T("Enregistrez et fermez les éléments ci-dessus, puis cliquez « Réessayer ».")}</p>'
      + '<button class="prim" id="b-reessayer">${T("Réessayer")}</button></div>'
      + '<div class="bloc"><div class="t">${T("2. Fermer sans enregistrer")}</div>'
      + '<p class="fine">${T("Tout se ferme et la mise à jour s’installe. Les modifications non enregistrées seront perdues.")}</p>'
      + '<button class="danger" id="b-forcer">${T("Fermer sans enregistrer et installer")}</button></div>'
      + '</div>';
    el('pied').innerHTML =
      '<button id="b-tard">${T("Au redémarrage")}</button>'
      + '<span class="ecart"></span>'
      + '<span class="msg" id="msg"></span>';
    var t = el('b-tard'); if (t) t.onclick = function(){ envoyer(-1, t); };
    var r = el('b-reessayer'); if (r) { r.onclick = function(){ envoyer(0, r); }; r.focus(); }
    var f = el('b-forcer');
    if (f) f.onclick = function(){
      /* Un geste qui jette du travail se confirme, dans une VRAIE boite (la regle de l application :
         jamais un bouton qui change de texte sur place). La boite reprend la liste de ce qui sera perdu. */
      var q = null;
      try {
        if (P && typeof P.dialogue === 'function') q = P.dialogue({ genre: 'confirmer', danger: true,
          titre: '${T("Fermer sans enregistrer ?")}',
          texte: '${T("Tout se ferme et la mise à jour s’installe. Les modifications non enregistrées seront perdues.")}',
          listeTitre: '${T("Encore actif")}', liste: l.slice(0, 8).map(function(b){ return String(b.nom || ''); }),
          oui: '${T("Fermer sans enregistrer et installer")}', non: '${T("Annuler")}' });
      } catch (e) { q = null; }
      Promise.resolve(q).then(function(r){
        var oui = (r === undefined || r === null) ? window.confirm('${T("Fermer sans enregistrer ?")}') : (r === 'oui');
        if (oui) envoyer(-2, f);
      });
    };
  }

  /* ⚠ TOUS LES BOUTONS SE FIGENT PENDANT L ENVOI, pas seulement celui qu on a
     clique : deux decisions envoyees coup sur coup ecriraient deux echeances,
     et la seconde ecraserait la premiere sans que personne le sache. */
  function envoyer(code, bouton){
    var tous = document.querySelectorAll('button');
    for (var i = 0; i < tous.length; i++) tous[i].disabled = true;
    var avant = bouton ? bouton.textContent : '';
    if (code === -1) szDire('${T("Un instant…")}');
    else { if (bouton) bouton.textContent = '${T("Vérification…")}'; szDire('${T("Vérification des fenêtres et des enregistrements…")}'); }
    decider(code).then(function(r){
      if (r && r.ok && r.redemarrage) {
        szDire('${T("Elle s’installera à la fermeture de l’application.")}', 'bon');
        setTimeout(function(){ try { P.fermer(); } catch (e) {} }, 1400);
        return;
      }
      if (r && r.ok) {
        /* L application va redemarrer : rien a reactiver. */
        if (bouton) bouton.textContent = '${T("Installation…")}';
        szDire('${T("L’application redémarre…")}', 'bon');
        return;
      }
      if (r && r.motif === 'bloque') { dessinerBloque(r.bloquants || []); szDire('${T("Installation refusée : des éléments sont encore ouverts.")}', 'err'); return; }
      for (var j = 0; j < tous.length; j++) tous[j].disabled = false;
      if (bouton) bouton.textContent = avant;
      szDire((r && r.message) || ('${T("Refusé (")}' + ((r && r.motif) || 'inconnu') + ').'), 'err');
    });
  }

  /* ══ L ECRAN DU DECOMPTE ═════════════════════════════════════════════════
     ⚠⚠ IL N Y A PAS DE BOUTON POUR ANNULER, ET C EST VOULU. Le redemarrage est
     FORCE : le processus principal lance l installation a l echeance, que cette
     fenetre existe ou non. Un bouton << Annuler >> qui ne peut rien annuler
     serait un mensonge de plus dans le pire moment.
     ⚠ << Redemarrer maintenant >> existe, lui, parce qu il fait vraiment
     quelque chose : il n attend pas les trente secondes. */
  function dessinerCompte(){
    el('titre').textContent = '${T("Redémarrage dans ")}' + TOTAL + '${T(" secondes")}';
    el('corps').innerHTML =
      '<div class="ligne">'
      + '<div class="anneau" id="anneau"><span id="n">' + TOTAL + '</span></div>'
      + '<div class="txt">'
      + '<p style="margin:0 0 .3rem"><strong>${T("La version ")}' + esc(VERSION || '?')
      + '${T(" s’installe.")}</strong></p>'
      + '<p class="fine" style="margin:0">'
      + '${T("Enregistrez ce qui est ouvert. L’application va redémarrer d’elle-même.")}'
      + '</p>'
      + '</div></div>';
    el('pied').innerHTML =
      '<span class="ecart"></span>'
      + '<button class="prim" id="b-vite">${T("Redémarrer maintenant")}</button>'
      + '<span class="msg" id="msg"></span>';
    var v = el('b-vite');
    if (v) v.onclick = function(){
      v.disabled = true;
      szDire('${T("Redémarrage…")}');
      /* (2026-10-25, audit) Un refus se dit et rend le bouton : sinon il restait
         grise sous un « Redémarrage… » qui ne venait pas. */
      decider(0).then(function(r){
        if (r && r.ok) return;
        v.disabled = false;
        szDire((r && r.message) || ('${T("Refusé (")}' + ((r && r.motif) || 'inconnu') + ').'), 'err');
      });
    };
    demarrerTic();
  }

  function demarrerTic(){
    if (tic) clearInterval(tic);
    tic = setInterval(function(){
      var reste = Math.max(TOTAL * 1000 - (Date.now() - depart), 0);
      var s = Math.ceil(reste / 1000);
      var n = el('n');
      if (n) n.textContent = s;
      var t = el('titre');
      /* Deux formes ENTIERES : un << s >> colle a part ne se traduit pas. */
      if (t) t.textContent = '${T("Redémarrage dans ")}' + s + (s === 1 ? '${T(" seconde")}' : '${T(" secondes")}');
      var a = el('anneau');
      var pct = Math.max(0, Math.min(100, (reste / (TOTAL * 1000)) * 100));
      if (a) a.style.background = 'conic-gradient(#ef4444 ' + pct + '%,var(--v10) 0)';
      /* ⚠ A ZERO ELLE S IMMOBILISE, elle ne ferme rien. C est le principal qui
         lance l installation ; si elle arrivait a zero avant lui, s arreter est
         la seule chose honnete a faire. */
      if (reste <= 0) { clearInterval(tic); tic = null; }
    }, 250);
  }

  window.addEventListener('beforeunload', function(){ if (tic) clearInterval(tic); });

  if (ECRAN === 'compte') dessinerCompte(); else if (ECRAN === 'bloque') dessinerBloque(BLOQUANTS); else dessinerProposition();
})();
</script></body></html>`;
}

/* ══ L INSTALLATION D UN CORRECTIF, AVEC SA BARRE (2026-12-04, sa demande : « remettre une barre d installation comme
   avant ; là c est juste un bouton qui applique et redémarre instantanément, ça ne donne pas l impression que c est une
   mise à jour ») ══
   ⚠ LA BARRE EST MESURÉE, JAMAIS ANIMÉE AU CHRONOMÈTRE. C est le processus principal qui la fait avancer (szInstall), à
   chaque fichier revérifié, à chaque étape franchie. Mode « pose » : avant le redémarrage ; mode « fin » : au démarrage
   suivant, la vérification des fichiers activés, puis « installée ». */
function pageInstallation(version, mode) {
  const fin = mode === 'fin';
  const etapes = fin
    ? [T("Vérification des fichiers activés"), T("Mise à jour installée")]
    : [T("Vérification des fichiers de la mise à jour"), T("Attente des opérations en cours"), T("Fermeture des fenêtres"), T("Redémarrage de l’application")];
  const titre = fin ? T("Finalisation de la mise à jour {0}", version) : T("Installation de la mise à jour {0}", version);
  return `${TETE()}
<title>${titre}</title>
<style>${CSS}${CSS_JOUR}
.ins{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:.8rem;padding:1rem 1.1rem}
.ins .insb{height:10px;border-radius:99px;background:var(--v08);overflow:hidden}
.ins .insb i{display:block;height:100%;width:0;border-radius:99px;background:var(--or);transition:width .25s ease}
.ins .insl{font-size:.8rem;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ins .insp{font-weight:700;color:var(--tx)}
.ins ol{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:.3rem}
.ins li{display:flex;gap:.55rem;align-items:center;font-size:.85rem;color:var(--tx3)}
.ins li b{width:1.2rem;text-align:center;font-weight:700}
.ins li.cours{color:var(--tx)}.ins li.cours b{color:var(--or)}
.ins li.fait{color:var(--tx2)}.ins li.fait b{color:var(--tx-ok)}
.ins.ok .insb i{background:var(--tx-ok)}
</style></head><body>
<div class="tete"><h1>${titre}</h1></div>
<div class="ins" id="ins"></div>
<script>
(function(){
  'use strict';
  var ETAPES = ${JSON.stringify(etapes)};
  var ins = document.getElementById('ins');
  ins.innerHTML = '<div class="insb"><i id="ins-i"></i></div>'
    + '<div class="insl" id="ins-d">${T("Préparation…")}</div>'
    + '<ol id="ins-o"></ol>';
  var o = document.getElementById('ins-o');
  ETAPES.forEach(function(t, k){
    var li = document.createElement('li'); li.id = 'e' + k;
    var b = document.createElement('b'); b.textContent = String(k + 1);
    var s = document.createElement('span'); s.textContent = t;
    li.appendChild(b); li.appendChild(s); o.appendChild(li);
  });
  /* i : l etape en cours ; pct : 0 a 100 ; detail : le texte sous la barre (fichier 42 sur 186) */
  window.szInstall = function(i, pct, detail){
    var p = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
    document.getElementById('ins-i').style.width = p + '%';
    document.getElementById('ins-d').textContent = p + ' %  ·  ' + (detail || ETAPES[Math.min(i, ETAPES.length - 1)] || '');
    ETAPES.forEach(function(t, k){
      var li = document.getElementById('e' + k);
      var fait = k < i || (p >= 100 && k <= i);
      li.className = fait ? 'fait' : (k === i ? 'cours' : '');
      li.querySelector('b').textContent = fait ? '✓' : (k === i ? '●' : String(k + 1));
    });
    if (p >= 100 && i >= ETAPES.length - 1) ins.className = 'ins ok';
  };
  window.szInstall(0, 0, '');
})();
</script></body></html>`;
}

module.exports = { pageMaj, pageInstallation };
