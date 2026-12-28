'use strict';

/*
 * FENÊTRE « MON PROFIL » — NATIVE (#30)
 * =============================================================================
 * Un des six écrans qui n'avaient AUCUNE version dans l'application (audit du
 * 2026-08-14). Ses informations, son mot de passe, ses questions de sécurité.
 *
 * ⚠ CET ÉCRAN N'A PAS DE PERMISSION DE SECTION, ET C'EST VOULU : c'est SON
 * compte. Le pont n'exige donc qu'une session — mais les cœurs relisent
 * `getCurrentStaff`, si bien qu'on ne peut modifier que le sien.
 *
 * ⚠ LE MOT DE PASSE ACTUEL EST VÉRIFIÉ PAR LE SERVEUR. Il l'était autrefois
 * dans le navigateur, ce qui ne marchait que parce que le mot de passe en clair
 * y séjournait — il n'y est plus, et une vérification d'authentification se
 * contourne en changeant une variable.
 * ⚠ LES RÉPONSES DE SÉCURITÉ NE SE RÉAFFICHENT JAMAIS : elles sont hachées. On
 * dit seulement si elles sont configurées ; pour les changer, on redonne les
 * deux.
 *
 * ⚠ ANCRÉE = PLEINE PAGE.
 * ⚠⚠ AUCUN ACCENT GRAVE ( ` ) DANS LA PORTION DE SCRIPT — il refermerait le
 * littéral de gabarit et la fenêtre tomberait. ⚠ « Accent grave » désigne LE
 * CARACTÈRE ` , PAS les lettres accentuées : les textes VISIBLES doivent être en
 * français correct, avec leurs é, è, ê, à, ç. J'ai confondu les deux en écrivant
 * la refonte du 2026-08-19 et livré « Questions de securite » à l'écran : une
 * faute, pas un choix. Ce qui n'a pas d'accents, ce sont les COMMENTAIRES.
 *
 * ── REFONTE DU 2026-08-19 (#43) ──────────────────────────────────
 * Sa demande, capture à l'appui : « plus beau visuellement que ça ».
 *
 * CE QUI N'ALLAIT PAS, ET QUI SE VOYAIT SUR LA CAPTURE :
 *   1. ⚠ LA COURONNE ÉTAIT EN COULEUR. L'avatar affichait l'émoji du rôle
 *      (`roleIcone`), et il échappait à la règle « tout pictogramme en gris » de
 *      la 3.52.0 : le filtre du socle ne porte que sur `.tete .ic`, pas sur le
 *      contenu d'un rond d'avatar. **Le corriger par un filtre aurait été un
 *      palliatif** — on grise le dessin, on ne le remplace pas. L'avatar porte
 *      donc un MONOGRAMME (les initiales), qui n'est pas un pictogramme du tout.
 *   2. Une GRILLE À DEUX COLONNES avec une carte courte (Informations) à côté
 *      d'une carte longue (mot de passe) : un trou béant sous la première.
 *   3. TROIS FORMULAIRES OUVERTS EN MÊME TEMPS, tous au même poids visuel — or
 *      on ne change pas son mot de passe et ses questions dans le même geste.
 *      Un mur de champs vides, et rien qui dise où regarder.
 *
 * CE QUE C'EST MAINTENANT : une CARTE D'IDENTITÉ en haut (monogramme, nom,
 * pastille de rôle, et les quatre faits), puis DEUX ONGLETS — Mot de passe,
 * Questions de sécurité. Deux et non trois : un onglet « Informations » aurait
 * été VIDE, puisque la carte d'identité porte déjà tout ce qu'il aurait dit.
 * L'état des questions est une pastille SUR l'onglet : c'est le seul fait qui
 * demande une action, il doit se voir sans cliquer.
 *
 * ⚠ LES CŒURS N'ONT PAS BOUGÉ. C'est une refonte d'APPARENCE : `profil:donnees`,
 * `profil:motdepasse` et `profil:questions` sont appelés exactement comme avant,
 * avec les mêmes identifiants de champ. Rien à revérifier côté sécurité.
 * ⚠ `roleIcone` reste dans le cœur (staff.js) : d'autres écrans s'en servent.
 * Il n'est simplement plus AFFICHÉ ici.
 */

const { JS_ACTIVITE, JS_DIRE, CSS_JOUR, ICO, TETE, LIEU } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('profil');

const CSS = `
:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:var(--f-page);color:var(--tx);font:14px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  display:flex;flex-direction:column;overflow:hidden}
.tete{flex:0 0 auto;display:flex;align-items:center;gap:.7rem;padding:.55rem 1.1rem;
  border-bottom:1px solid var(--v08);background:linear-gradient(180deg,#131c2b,#0e1522)}
.corps{flex:1 1 auto;min-height:0;padding:1.35rem 1.5rem 2rem;overflow-y:auto}
.corps::-webkit-scrollbar{width:8px}
.corps::-webkit-scrollbar-thumb{background:var(--v12);border-radius:8px}

/* ══ LA GRILLE — C EST ELLE QUI REPARE L ECRAN ════════════════════════════
   Sa remarque : le formulaire tenait dans 530 px et les deux tiers de la
   fenetre restaient en friche. Un mot de passe ne doit PAS s etirer (un champ
   large suggere une saisie longue) — mais la place libre doit servir a autre
   chose, pas rester vide.
   Deux colonnes : le geste a gauche, l etat du compte a droite. La droite ne
   remplit pas, elle REPOND a une question qu on se pose sur cet ecran : ou en
   est mon compte.
   ⚠ ANCREE, LA ZONE EST PLEINE PAGE : minmax + auto, jamais de max-width sur la
   grille elle-meme, sinon on recree le trou qu on vient de boucher. */
.grille{display:grid;grid-template-columns:minmax(0,7fr) minmax(19rem,4fr);
  gap:1.35rem;align-items:start}
@media(max-width:1000px){.grille{grid-template-columns:minmax(0,1fr)}}

/* ══ L EN-TETE D IDENTITE ═══════════════════════════════════════════════ */
.ident{display:flex;align-items:center;gap:1.1rem;flex-wrap:wrap;
  background:linear-gradient(135deg,var(--v06),var(--v02));
  border:1px solid var(--v08);border-radius:16px;padding:1.15rem 1.35rem;margin:0 0 1.35rem}
.mono{width:56px;height:56px;flex:0 0 auto;border-radius:18px;
  background:linear-gradient(145deg,rgba(var(--or-rgb),.3),rgba(var(--or-rgb),.12));
  border:1px solid rgba(var(--or-rgb),.45);color:var(--tx-e7cfa8);
  display:flex;align-items:center;justify-content:center;
  font:700 1.3rem/1 system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:.02em;
  -webkit-user-select:none;user-select:none}
.qui{flex:1 1 16rem;min-width:0}
.qui .nom{font-weight:700;font-size:1.3rem;line-height:1.2;letter-spacing:-.01em}
.qui .sous2{display:flex;align-items:center;gap:.55rem;flex-wrap:wrap;margin:.42rem 0 0}
.qui .id{font-size:.84rem;color:var(--tx2)}
.qui .sep{color:var(--tx3)}

/* ══ LES ONGLETS — un segment, pas des chemises a onglets ════════════════
   L ancienne barre imitait les chemises cartonnees de 2010 : coins releves,
   trait qui se raccorde au panneau. On garde le meme geste (un seul formulaire
   a la fois) avec la forme d aujourd hui : un segment pose sur le panneau. */
.onglets{display:inline-flex;gap:.25rem;padding:.25rem;margin:0 0 1.1rem;
  background:var(--v04);border:1px solid var(--v07);border-radius:12px}
.onglet{font:inherit;font-size:.86rem;font-weight:600;color:var(--tx2);cursor:pointer;
  display:inline-flex;align-items:center;gap:.45rem;
  background:transparent;border:0;border-radius:9px;padding:.5rem 1rem;
  transition:background .12s ease,color .12s ease}
.onglet:hover{color:var(--tx);background:var(--v05)}
.onglet.on{color:var(--tx);background:var(--v10);box-shadow:0 1px 2px rgba(0,0,0,.25)}
.onglet:focus-visible{outline:2px solid var(--or);outline-offset:2px}

/* ══ LES CARTES ═════════════════════════════════════════════════════════ */
.carte{background:var(--v03);border:1px solid var(--v08);border-radius:16px;padding:1.35rem 1.45rem}
.carte h3{margin:0 0 .3rem;font:700 1.06rem/1.25 Georgia,"Times New Roman",serif}
.carte .intro{margin:0 0 1.35rem;font-size:.86rem;color:var(--tx2);line-height:1.6;max-width:46rem}
.carte .intro b{color:var(--tx)}
.cote{display:flex;flex-direction:column;gap:1.1rem}
.cote .carte{padding:1.1rem 1.2rem}
.cote h4{margin:0 0 .85rem;font:700 .72rem/1.2 system-ui;text-transform:none;
  letter-spacing:0;color:var(--tx2)}

/* Les faits du compte : une ligne = une etiquette et sa valeur. */
.faits{display:flex;flex-direction:column;gap:.7rem}
.fait{display:flex;flex-direction:column;gap:.14rem;min-width:0}
.fait .k{font-size:.75rem;color:var(--tx2)}
.fait .v{font-size:.92rem;overflow-wrap:anywhere}

/* Ce poste : la case a cocher, et le chemin du dossier qui passe a la ligne. */
.po-c{width:1.15rem;height:1.15rem;accent-color:var(--or);cursor:pointer}
.po-ch{overflow-wrap:anywhere}

/* La liste de protection : un etat par ligne, avec sa pastille. */
.prot{display:flex;flex-direction:column;gap:.65rem}
.prot .l{display:flex;align-items:flex-start;gap:.6rem}
.prot .l .t{flex:1 1 auto;min-width:0}
.prot .l .t b{display:block;font-size:.88rem;font-weight:600}
.prot .l .t span{display:block;font-size:.78rem;color:var(--tx2);line-height:1.45}

/* ══ LE FORMULAIRE ══════════════════════════════════════════════════════
   ⚠ LES ETIQUETTES NE SONT PLUS EN PETITES CAPITALES ESPACEES. C etait la
   signature de 2013, et c est ce qu il a vu en premier. Une etiquette de champ
   est une phrase courte, pas un intertitre. */
.mince{max-width:26rem}
label.champ{display:block;margin:0 0 1.05rem}
label.champ .lbl{display:block;font-size:.86rem;font-weight:600;color:var(--tx);margin:0 0 .35rem}
label.champ .sub{display:block;font-size:.79rem;color:var(--tx2);margin:.4rem 0 0;line-height:1.5}
.zsaisie{position:relative;display:block}
input.t,select.t{width:100%;background:var(--f-champ);border:1px solid var(--v14);border-radius:10px;
  color:var(--tx);font:inherit;font-size:.95rem;padding:.7rem .8rem;transition:border-color .12s ease,box-shadow .12s ease}
input.t{padding-right:2.9rem}
select.t{padding-right:.8rem}
input.t:hover,select.t:hover{border-color:var(--v20)}
input.t:focus,select.t:focus{outline:none;border-color:var(--or);box-shadow:0 0 0 3px rgba(var(--or-rgb),.22)}
/* L oeil : il PORTE le sens (il n a pas de libelle a cote), donc il se lit et
   ne se declare pas decoratif. */
.oeil{position:absolute;top:50%;right:.45rem;transform:translateY(-50%);
  width:2rem;height:2rem;display:flex;align-items:center;justify-content:center;
  background:transparent;border:0;border-radius:8px;color:var(--tx2);cursor:pointer;font-size:.95rem}
.oeil:hover{background:var(--v08);color:var(--tx)}
.oeil:focus-visible{outline:2px solid var(--or);outline-offset:1px}

/* La jauge : quatre segments, remplis selon ce qui est saisi. Elle est
   INDICATIVE et le dit — c est le serveur qui accepte ou refuse. */
.jauge{display:flex;gap:.28rem;margin:.55rem 0 .3rem}
.jauge i{flex:1 1 0;height:4px;border-radius:99px;background:var(--v12);transition:background .18s ease}
/* ⚠ VIDE = GRIS (2026-10-01) : la regle des themes du socle (.jauge i, couleur
   d accent) passait apres et peignait les quatre segments en OR, mot de passe
   vide compris — « robuste » sur rien. Specificite doublee, AVANT les niveaux. */
.jauge.jauge i{background:var(--v12)}
.jauge.n1 i:nth-child(-n+1),.jauge.n2 i:nth-child(-n+2){background:var(--tx-err2)}
.jauge.n3 i:nth-child(-n+3){background:var(--tx-att)}
.jauge.n4 i{background:var(--tx-ok2)}
.jmot{font-size:.79rem;color:var(--tx2)}

.actions{display:flex;align-items:center;gap:.7rem;flex-wrap:wrap;margin:1.3rem 0 0}
.prim{font:inherit;font-size:.9rem;font-weight:700;border:0;border-radius:11px;
  padding:.72rem 1.25rem;background:var(--or);color:#1a1408;cursor:pointer;
  transition:background .12s ease,transform .06s ease}
.prim:hover:not(:disabled){background:var(--or-clair)}
.prim:active:not(:disabled){transform:translateY(1px)}
.prim:disabled{opacity:.5;cursor:default}
.prim:focus-visible{outline:2px solid var(--or);outline-offset:3px}
.mini{font:inherit;font-size:.76rem;padding:.2rem .6rem;border:1px solid var(--v16);border-radius:8px;
  background:var(--v05);color:var(--tx);cursor:pointer;-webkit-user-select:none;user-select:none}
/* ══ L ENCADRE D ERREUR — IL DIT, IL NE DEFORME PAS ══════════════════════
   Sa remarque : << les messages d erreur apparaissent en double et surtout
   deforment la fenetre >>. Deux defauts distincts, deux corrections.
   ⚠ IL SE POSE JUSTE AU-DESSUS DU BOUTON, PAS EN TETE DE CARTE. Pose en tete,
   il faisait descendre TOUT le formulaire d un cran a chaque echec : les champs
   bougeaient sous le curseur. Juste au-dessus du bouton, rien de ce qu on vient
   de saisir ne se deplace.
   ⚠ ET IL EST BORNE. Un message de serveur long, ou sans espace, etirait la
   colonne de gauche et decalait la carte de droite avec elle. */
.ferr{display:none;color:var(--tx-err2);font-size:.85rem;padding:.65rem .85rem;background:rgba(248,113,113,.1);
  border:1px solid rgba(248,113,113,.3);border-radius:11px;margin:.35rem 0 0;
  max-width:34rem;overflow-wrap:anywhere;line-height:1.5}
/* ══ LES CLES D IDENTIFICATION (2026-10-19) — une ligne par cle ══════════
   Jetons du theme seulement : le mode jour les redefinit, rien a reprendre. */
.cles{display:flex;flex-direction:column;gap:.55rem;margin:0 0 1.35rem}
.cle{display:flex;align-items:center;gap:.8rem;flex-wrap:wrap;padding:.75rem .9rem;
  border:1px solid var(--v08);border-radius:12px;background:var(--v02)}
.cle .t{flex:1 1 14rem;min-width:0}
.cle .t b{font-size:.92rem;font-weight:600;overflow-wrap:anywhere}
.cle .t span.q{display:block;font-size:.78rem;color:var(--tx2);margin-top:.15rem}
.cle .g{display:flex;gap:.4rem;flex:0 0 auto}
.cle input.t{padding-right:.8rem;max-width:20rem}
.cle-vide{font-size:.86rem;color:var(--tx2);margin:0 0 1.35rem}
.cols2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.1rem}
@media(max-width:760px){.cols2{grid-template-columns:minmax(0,1fr)}}
.vide{padding:2.4rem 1rem;text-align:center;color:var(--tx2);font-size:.86rem}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;padding:.5rem 1.05rem;
  border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-jaune)}

/* ══ MODE CLAIR ═════════════════════════════════════════════════════════
   Le socle habille body, input, select, .pill.*, .vide, .msg et .pied — mais
   PAS les classes propres a cette fenetre. Un fond clair avec une encre pensee
   pour le sombre est illisible : chaque classe nouvelle a sa reprise ici, sinon
   la moitie de l ecran disparait en mode jour. */
html.jour .ident{background:linear-gradient(135deg,#fff,#f7f5f0);border-color:rgba(15,23,42,.1)}
html.jour .mono{background:linear-gradient(145deg,#f0e2cc,#e6d3b6);
  border-color:rgba(160,120,60,.4);color:#6b4d1f}
html.jour .qui .id{color:#5b6779}
html.jour .qui .sep{color:#5b6779}
html.jour .onglets{background:rgba(15,23,42,.045);border-color:rgba(15,23,42,.09)}
html.jour .onglet{color:#5b6779}
html.jour .onglet:hover{color:#141c28;background:rgba(15,23,42,.05)}
html.jour .onglet.on{color:#141c28;background:#fff;box-shadow:0 1px 3px rgba(15,23,42,.12)}
html.jour .carte{background:#fff;border-color:rgba(15,23,42,.1)}
html.jour .carte .intro{color:#5b6779}
html.jour .carte .intro b{color:#141c28}
html.jour .cote h4{color:#5b6779}
html.jour .fait .k{color:#5b6779}
html.jour .prot .l .t span{color:#5b6779}
html.jour label.champ .lbl{color:#141c28}
html.jour label.champ .sub{color:#5b6779}
html.jour .jmot{color:#5b6779}
html.jour .oeil{color:#5b6779}
html.jour .oeil:hover{background:rgba(15,23,42,.07);color:#141c28}
html.jour .mini{background:#f1f3f7;border-color:rgba(15,23,42,.14);color:#141c28}
html.jour .ferr{color:#9b1c1c;background:#fdecec;border-color:#f3b9b9}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

function pageProfil() {
  return `${TETE()}
<title>${T("Mon profil — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.staffaccess}</span><h1>${T("Mon profil")}</h1></div>
<div class="corps"><div id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;

  window.szModeAncre = function(actif){
    var t = document.querySelector('.tete'); if (!t) return;
    var b = document.getElementById('sz-detacher');
    if (!b) { b = document.createElement('button'); b.id='sz-detacher'; b.type='button'; b.className='mini'; b.style.marginLeft='auto'; t.appendChild(b); }
    if (actif) { b.textContent='${T("⧉ Détacher")}'; b.title='${T("Ouvrir cet écran dans sa propre fenêtre")}'; b.onclick=function(){ if(P&&P.detacher)P.detacher(); }; }
    else { b.textContent='${T("⚓ Ancrer")}'; b.title='${T("Ramener cet écran dans la fenêtre principale")}'; b.onclick=function(){ if(P&&P.ancrer)P.ancrer(); }; }
  };
${JS_ACTIVITE()}${JS_DIRE()}
  var corps = document.getElementById('corps');
  var D = null, OCCUPE = false;

  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }
  function txv(id){ var e=document.getElementById(id); return e?String(e.value||''):''; }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:'${T("Aucune session ouverte. Connectez-vous dans la fenêtre principale.")}',
    invalide:'${T("Saisie invalide.")}',
    refus:'${T("Le serveur a refusé la modification.")}',
    droit:'${T("Ce geste n’est pas permis.")}',
    indisponible:'${T("L’administration n’est pas encore chargée dans la fenêtre principale.")}',
    pont_indisponible:'${T("La fenêtre principale ne répond pas.")}',
    delai:'${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue:'${T("Cette version de l’application ne connaît pas cette opération.")}',
    echec:'${T("L’opération a échoué.")}'
  };
  // (2026-10-25, audit) Texte BRUT : szDire / ferr l ecrivent en textContent (echappe, « & » s y lisait « &amp; »).
  // Ce qui part dans du HTML est echappe a l endroit ou on l y met.
  function expliquer(r){ var m=r&&r.motif; return (MOTIFS[m]||('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}'+(m||'?')+'.'))+(r&&r.detail?' — '+r.detail:''); }
  function appeler(op, args){
    var p; try { p = P.appeler.apply(P, [op].concat(args||[])); } catch(e){ return Promise.resolve({ok:false,motif:'pont_indisponible'}); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ok:false,motif:'pont_indisponible'});
    return p.then(function(r){ return r||{ok:false,motif:'echec'}; }).catch(function(e){ return {ok:false,motif:'echec',detail:(e&&e.message)||e}; });
  }

  function fmtTs(iso){ if (!iso) return '—'; try { return new Date(iso).toLocaleString('${LIEU()}', { dateStyle:'medium', timeStyle:'short' }); } catch(e){ return '—'; } }
  function qOpts(sel, exclu){
    var l = D.questions || [], o = '<option value="">${T("— Choisir —")}</option>';
    for (var i=0;i<l.length;i++){
      if (exclu && l[i] === exclu) continue;
      o += '<option value="'+esc(l[i])+'"'+(sel===l[i]?' selected':'')+'>'+esc(l[i])+'</option>';
    }
    return o;
  }

  /* L onglet courant. Il SURVIT a un rechargement de donnees : apres avoir
     enregistre ses questions, on reste sur les questions — se faire renvoyer
     ailleurs par sa propre reussite est desagreable. */
  var ONGLET = 'nom';
  // La cle en cours de renommage (son id), ou rien.
  var RENOMME = '';

  /* Les INITIALES, tirees du nom. Meme regle que la pastille du compte dans la
     barre de menu : on coupe sur les espaces et les separateurs, on garde les
     deux premieres lettres. Si le nom est en fait un courriel (le coeur y
     retombe quand il n y a ni prenom ni nom), on prend ce qui precede l arobase
     — sinon on afficherait la premiere lettre du domaine. */
  function initiales(nom){
    var t = String(nom || '').trim();
    var a = t.indexOf('@');
    if (a > 0) t = t.slice(0, a);
    /* ⚠ SANS EXPRESSION REGULIERE : dans ce litteral de gabarit, l ancien
       motif « crochet, antislash-s, point, souligne, tiret » perdait ses antislashs — il coupait
       sur la LETTRE s : « Bob Brousseau » donnait « Bob Brou » + « eau », donc BE. */
    var m = t.split('.').join(' ').split('_').join(' ').split('-').join(' ')
      .split(' ').filter(function(x){ return x; });
    var r = '';
    for (var i = 0; i < m.length && r.length < 2; i++) r += m[i].charAt(0);
    return r.toUpperCase() || '?';
  }

  function carteIdentite(){
    return '<div class="ident">'
      + '<div class="mono" aria-hidden="true">' + esc(initiales(D.nom)) + '</div>'
      + '<div class="qui">'
        + '<div class="nom">' + esc(D.nom) + '</div>'
        + '<div class="sous2">'
          + '<span class="rf-pill">' + esc(D.role) + '</span>'
          + (D.identifiant ? '<span class="id">@' + esc(D.identifiant) + '</span>' : '')
          + (D.identifiant && D.courriel ? '<span class="sep" aria-hidden="true">·</span>' : '')
          + (D.courriel ? '<span class="id">' + esc(D.courriel) + '</span>' : '')
        + '</div>'
      + '</div>'
      + '</div>';
  }

  /* ══ LA COLONNE DE DROITE — ELLE REPOND, ELLE NE REMPLIT PAS ══════════════
     Sa remarque : les deux tiers de la fenetre etaient vides. On ne les comble
     pas avec du decor : on y met ce qu on vient chercher sur cet ecran quand on
     n y vient pas pour changer son mot de passe — l etat de son compte.
     ⚠ AUCUNE DONNEE INVENTEE. Tout ce qui est affiche ici vient de profil:donnees
     et de rien d autre : le jour ou l on voudra montrer l etat du MFA ou la liste
     des appareils, il faudra que le coeur les RENDE. Une carte qui affiche une
     valeur plausible mais fabriquee est pire qu une carte absente. */
  function coteDroit(){
    var qOk = !!D.questionsPosees;
    return '<div class="cote">'
      + '<div class="carte">'
        + '<h4>${T("Votre compte")}</h4>'
        + '<div class="faits">'
          + (D.courriel ? '<div class="fait"><span class="k">${T("Courriel")}</span>'
              + '<span class="v">' + esc(D.courriel) + '</span></div>' : '')
          + (D.identifiant ? '<div class="fait"><span class="k">${T("Identifiant")}</span>'
              + '<span class="v">@' + esc(D.identifiant) + '</span></div>' : '')
          + '<div class="fait"><span class="k">${T("Rôle")}</span>'
            + '<span class="v">' + esc(D.role) + '</span></div>'
          + '<div class="fait"><span class="k">${T("Dernière connexion")}</span>'
            + '<span class="v">' + esc(fmtTs(D.derniereConnexion)) + '</span></div>'
        + '</div>'
      + '</div>'
      + '<div class="carte">'
        + '<h4>${T("Ce qui protège votre compte")}</h4>'
        + '<div class="prot">'
          + '<div class="l"><span class="rf-pill vert">${T("Actif")}</span><span class="t">'
            + '${T("<b>Mot de passe</b><span>Vérifié par le serveur à chaque connexion.</span>")}'
            + '</span></div>'
          + '<div class="l">'
            + (qOk ? '<span class="rf-pill vert">${T("Prêtes")}</span>' : '<span class="rf-pill ambre">${T("Absentes")}</span>')
            + '<span class="t"><b>${T("Questions de sécurité")}</b><span>'
            + (qOk ? '${T("Elles permettront de retrouver votre accès si vous perdez votre mot de passe.")}'
                   : '${T("Sans elles, votre compte ne pourra pas être récupéré par cette voie.")}')
            + '</span></span></div>'
          + '<div class="l">'
            + ((D.cles || []).length ? '<span class="rf-pill vert">' + (D.cles || []).length + '</span>' : '<span class="rf-pill">${T("Aucune")}</span>')
            + '<span class="t"><b>${T("Clés d’identification")}</b><span>'
            + (D.cleIci ? '${T("Ce poste en a une : vous entrez ici d’un seul geste.")}'
                        : '${T("Aucune sur ce poste — l’onglet Clés d’identification permet d’en ajouter une.")}')
            + '</span></span></div>'
        + '</div>'
      + '</div>'
      + '</div>';
  }

  function barreOnglets(){
    var etat = D.questionsPosees
      ? '<span class="pill bon">✓</span>'
      : '<span class="pill att">${T("À faire")}</span>';
    return '<div class="onglets" role="tablist">'
      + '<button type="button" class="onglet' + (ONGLET === 'nom' ? ' on' : '') + '"'
        + ' data-ong="nom" role="tab" aria-selected="' + (ONGLET === 'nom') + '">${T("Prénom et nom")}</button>'
      + '<button type="button" class="onglet' + (ONGLET === 'pw' ? ' on' : '') + '"'
        + ' data-ong="pw" role="tab" aria-selected="' + (ONGLET === 'pw') + '">${T("Mot de passe")}</button>'
      + '<button type="button" class="onglet' + (ONGLET === 'q' ? ' on' : '') + '"'
        + ' data-ong="q" role="tab" aria-selected="' + (ONGLET === 'q') + '">'
        + '${T("Questions de sécurité")}' + etat + '</button>'
      + '<button type="button" class="onglet' + (ONGLET === 'cle' ? ' on' : '') + '"'
        + ' data-ong="cle" role="tab" aria-selected="' + (ONGLET === 'cle') + '">${T("Clés d’identification")}</button>'
      + '<button type="button" class="onglet' + (ONGLET === 'poste' ? ' on' : '') + '"'
        + ' data-ong="poste" role="tab" aria-selected="' + (ONGLET === 'poste') + '">${T("Ce poste")}</button>'
      + '</div>';
  }

  /* ══ SES CLES D IDENTIFICATION (2026-10-19) ═══════════════════════════════
     Sa demande : << je me connecte sur deux postes differents, je veux pouvoir
     utiliser plus d une cle >>. Une ligne par cle (nom, creee le, derniere
     utilisation), << Renommer >>, << Retirer >> (boite de confirmation), et
     << Ajouter une cle sur ce poste >> avec le nom de l ordinateur propose.
     ⚠ C EST LE SERVEUR QUI DIT << SOI >> : il refuse d ajouter une cle pour un
     autre compte, et ne retire que les cles de la session (staff_mfa). */
  function panneauCles(){
    var cles = D.cles || [];
    var h = '<div class="carte">'
      + '<h3>${T("Clés d’identification")}</h3>'
      + '<p class="intro">${T("Une clé par poste ou par appareil — Windows Hello, téléphone ou clé de sécurité. Sur l’appareil où elle vit, elle remplace le mot de passe et le code.")}</p>';
    if (!cles.length) h += '<p class="cle-vide">${T("Aucune clé pour le moment.")}</p>';
    else {
      h += '<div class="cles">';
      for (var i = 0; i < cles.length; i++) {
        var c = cles[i];
        if (RENOMME === c.id) {
          h += '<div class="cle"><span class="t"><input class="t" id="k-ren" maxlength="60" value="' + esc(c.nom) + '"'
            + ' aria-label="${T("Nom de la clé")}"></span>'
            + '<span class="g"><button class="mini" data-k-ok="' + esc(c.id) + '">${T("Enregistrer")}</button>'
            + '<button class="mini" data-k-annuler="1">${T("Annuler")}</button></span></div>';
          continue;
        }
        h += '<div class="cle"><span class="t"><b>' + esc(c.nom || '${T("Clé")}') + '</b>'
          + (c.ici ? ' <span class="rf-pill vert">${T("Ce poste")}</span>' : '')
          + '<span class="q">${T("Créée le ")}' + esc(fmtTs(c.creeLe)) + ' · '
          + (c.vuLe ? '${T("dernière utilisation ")}' + esc(fmtTs(c.vuLe)) : '${T("jamais utilisée")}') + '</span></span>'
          + '<span class="g"><button class="mini" data-k-ren="' + esc(c.id) + '">${T("Renommer")}</button>'
          + '<button class="mini" data-k-ret="' + esc(c.id) + '">${T("Retirer")}</button></span></div>';
      }
      h += '</div>';
    }
    if (!D.mfa) {
      h += '<p class="cle-vide">${T("Une clé s’ajoute à la vérification en deux étapes : demandez à un administrateur de l’activer pour votre compte.")}</p>';
    } else if (!D.clePossible) {
      h += '<p class="cle-vide">${T("Ce poste ne propose pas de clé d’identification.")}</p>';
    } else {
      h += '<div class="mince">'
        + '<label class="champ"><span class="lbl">${T("Nom de la clé")}</span>'
        + '<input class="t" id="k-nom" maxlength="60" style="padding-right:.8rem" value="' + esc(D.cleNom || '${T("Ce poste")}') + '">'
        + '<span class="sub">' + (D.cleIci ? '${T("Ce poste a déjà une clé : vous pouvez en ajouter une autre, par exemple une clé de sécurité USB ou votre téléphone.")}'
                                           : '${T("Le nom de l’ordinateur est proposé ; vous pouvez le changer.")}') + '</span></label>'
        + '<div class="ferr" id="k-err" role="alert"></div>'
        + '<div class="actions"><button class="prim" id="k-go">${T("Ajouter une clé sur ce poste")}</button></div>'
        + '</div>';
    }
    return h + '</div>';
  }
  function cleAjouter(){
    if (OCCUPE) return; OCCUPE=true; ferr('k-err','');
    var b = document.getElementById('k-go'); if (b) b.disabled = true;
    dire('${T("En attente de la clé (Windows Hello, téléphone ou clé de sécurité)…")}');
    appeler('profil:cleAjouter',[txv('k-nom')]).then(function(r){ OCCUPE=false;
      if (r&&r.ok){ if (r.nom) D=r; ONGLET='cle'; dessiner(); dire('${T("Clé d’identification ajoutée.")}', 'bon'); }
      else { var b2=document.getElementById('k-go'); if (b2) b2.disabled=false; ferr('k-err', expliquer(r)); } });
  }
  function cleRenommer(id){
    if (OCCUPE) return; OCCUPE=true; dire('${T("Enregistrement…")}');
    appeler('profil:cleRenommer',[id, txv('k-ren')]).then(function(r){ OCCUPE=false;
      if (r&&r.ok){ if (r.nom) D=r; RENOMME=''; dessiner(); dire('${T("Clé renommée.")}', 'bon'); }
      else dire(expliquer(r), 'err'); });
  }
  function cleRetirer(id){
    if (OCCUPE) return;
    var cles = D.cles || [];
    var c = cles.filter(function(x){ return x.id === id; })[0] || {};
    szConfirmer({ danger: true, titre: '${T("Retirer la clé d’identification")}',
      texte: '${T("La clé")}' + ' « ' + (c.nom || '${T("Clé")}') + ' » ' + '${T("ne permettra plus d’entrer dans votre compte. Vos autres clés, votre mot de passe et votre code restent valides.")}'
        + (cles.length > 1 ? '' : ' ${T("C’est votre dernière clé : vous entrerez avec le mot de passe et le code.")}'),
      details: [['${T("Créée le")}', fmtTs(c.creeLe)], ['${T("Dernière utilisation")}', c.vuLe ? fmtTs(c.vuLe) : '${T("jamais utilisée")}']],
      oui: '${T("Retirer la clé")}' }).then(function(ok){
        if (!ok) return;
        OCCUPE=true; dire('${T("Enregistrement…")}');
        appeler('profil:cleRetirer',[id]).then(function(r){ OCCUPE=false;
          if (r&&r.ok){ if (r.nom) D=r; dessiner(); dire('${T("Clé d’identification retirée.")}', 'bon'); }
          else dire(expliquer(r), 'err'); });
      });
  }

  /* Un champ de mot de passe avec son oeil. L oeil PORTE le sens (il n a pas de
     libelle a cote) : il a donc un nom accessible et il se lit, il n est pas
     declare decoratif. */
  /* L oeil DESSINE (2026-09-29), le meme que l ecran de connexion : un « o »
     et un « - » en guise de pictogramme ne se lisaient pas comme un oeil. */
  var OEIL = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>';
  var OEIL_BARRE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-10-8-10-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 10 8 10 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><path d="m2 2 20 20"/></svg>';
  function champMdp(id, lbl, autoc, aide){
    return '<label class="champ"><span class="lbl">' + lbl + '</span>'
      + '<span class="zsaisie">'
        + '<input class="t" type="password" id="' + id + '" autocomplete="' + autoc + '">'
        + '<button type="button" class="oeil" data-oeil="' + id + '"'
          + ' title="${T("Afficher le mot de passe")}" aria-label="${T("Afficher le mot de passe")}">' + OEIL + '</button>'
      + '</span>'
      + (aide ? '<span class="sub">' + aide + '</span>' : '')
      + '</label>';
  }

  /* ══ SON PRENOM ET SON NOM (2026-11-28, sa demande) ══════════════════════
     << On doit pouvoir entrer notre prenom et nom dans chaque compte et pouvoir
     le modifier dans le profil ; ce prenom doit servir pour le Bonjour de la
     connexion. >> Deux champs etiquetes, requis, bornes (D.nomMax, le meme
     plafond qu au serveur). C est le serveur qui juge : le coeur relit SA fiche
     (getCurrentStaff), jamais un id recu de cette fenetre. */
  function panneauNom(){
    var mx = +D.nomMax || 60;
    return '<div class="carte">'
      + '<h3>${T("Prénom et nom")}</h3>'
      + '<p class="intro">${T("Ils vous nomment dans l’administration, au journal et dans les avis. Le <b>prénom</b> sert aussi à vous accueillir à la connexion.")}</p>'
      + '<div class="mince"><div class="cols2">'
      + '<label class="champ"><span class="lbl">${T("Prénom")}</span>'
        + '<input class="t" id="n-prenom" maxlength="' + mx + '" autocomplete="given-name" required aria-required="true" style="padding-right:.8rem" value="' + esc(D.prenom || '') + '"></label>'
      + '<label class="champ"><span class="lbl">${T("Nom")}</span>'
        + '<input class="t" id="n-nom" maxlength="' + mx + '" autocomplete="family-name" required aria-required="true" style="padding-right:.8rem" value="' + esc(D.nomFamille || '') + '"></label>'
      + '</div>'
      + '<div class="ferr" id="n-err" role="alert"></div>'
      + '<div class="actions"><button class="prim" id="n-go">${T("Enregistrer mon nom")}</button></div>'
      + '</div></div>';
  }

  /* ══ CE POSTE (2026-12-27) ════════════════════════════════════════════════
     Sa demande : ces trois options vivent dans la page du profil, pas dans les
     reglages. Elles valent pour CET ORDINATEUR, pas pour le compte : la carte le
     dit. L etat vient de la coquille (coquille:poste) et se relit apres chaque geste. */
  var POSTE = null;
  function ligneBascule(quoi, on, titre, detail){
    return '<div class="cle"><span class="t"><label for="po-' + quoi + '"><b>' + titre + '</b></label><span class="q">' + detail + '</span></span>'
      + '<span class="g"><input type="checkbox" class="po-c" id="po-' + quoi + '" data-poste="' + quoi + '"' + (on ? ' checked' : '') + '></span></div>';
  }
  function panneauPoste(){
    var h = '<div class="carte"><h3>${T("Ce poste")}</h3>'
      + '<p class="intro">${T("Ces options valent pour cet ordinateur seulement, quel que soit le compte connecté.")}</p>';
    if (!POSTE) return h + '<p class="cle-vide">${T("Chargement…")}</p></div>';
    if (!POSTE.ok) return h + '<p class="cle-vide">${T("Les options de ce poste n’ont pas pu être lues.")}</p></div>';
    return h + '<div class="cles">'
      + ligneBascule('demarrage', POSTE.demarrage, '${T("Démarrer avec Windows")}', '${T("L’application s’ouvre à l’ouverture de la session Windows.")}')
      + ligneBascule('veille', POSTE.veille, '${T("Veille des commandes")}', '${T("Une icône près de l’horloge annonce les nouvelles commandes ; le bouton X garde l’application en veille.")}')
      + '<div class="cle"><span class="t"><b>${T("Dossier des exports")}</b><span class="q po-ch">' + esc(POSTE.dossier) + '</span></span>'
        + '<span class="g"><button type="button" class="mini" id="po-ouvrir">${T("Ouvrir")}</button>'
        + '<button type="button" class="mini" id="po-choisir">${T("Changer…")}</button>'
        + '<button type="button" class="mini" id="po-defaut">${T("Dossier standard")}</button></span></div>'
      + '</div></div>';
  }
  function posteLire(){
    return appeler('coquille:poste', []).then(function(r){ POSTE = r || { ok: false }; }, function(){ POSTE = { ok: false }; });
  }
  function posteRedessiner(){ if (ONGLET === 'poste') dessiner(); }
  function brancherPoste(){
    if (!POSTE) { posteLire().then(posteRedessiner); return; }
    var l = corps.querySelectorAll('[data-poste]');
    for (var i = 0; i < l.length; i++) l[i].onchange = function(){
      var quoi = this.getAttribute('data-poste'), on = this.checked; this.disabled = true;
      appeler('coquille:posteRegler', [quoi, on]).then(function(r){
        if (r && r.ok) POSTE = r;
        posteRedessiner();
        if (r && r.ok && r.fait) dire('${T("Enregistré sur ce poste.")}', 'bon');
        else dire('${T("Windows n’a pas accepté ce changement.")}', 'err');
      });
    };
    var o = document.getElementById('po-ouvrir'), c = document.getElementById('po-choisir'), d = document.getElementById('po-defaut');
    if (o) o.onclick = function(){ P.ouvrirDossierExports(); };
    function apres(r){
      if (r && r.motif === 'annule') return;
      if (r && r.ok) { posteLire().then(function(){ posteRedessiner(); dire('${T("Dossier des exports changé.")}', 'bon'); }); return; }
      dire(r && r.motif === 'lecture_seule' ? '${T("Impossible d’écrire dans ce dossier : il n’a pas été changé.")}' : '${T("Le dossier n’a pas pu être changé.")}', 'err');
    }
    if (c) c.onclick = function(){ Promise.resolve(P.dossierExportsChoisir()).then(apres); };
    if (d) d.onclick = function(){ Promise.resolve(P.dossierExportsDefaut()).then(apres); };
  }

  function panneauMotDePasse(){
    return '<div class="carte">'
      + '<h3>${T("Changer le mot de passe")}</h3>'
      + '<p class="intro">${T("Le mot de passe <b>actuel</b> est vérifié par le serveur, pas par cette fenêtre.")}</p>'
      + '<div class="mince">'
      + champMdp('p-cur', '${T("Mot de passe actuel")}', 'current-password', '')
      + champMdp('p-new', '${T("Nouveau mot de passe")}', 'new-password',
          '${T("Huit caractères au moins. Un mot de passe déjà utilisé sera refusé.")}')
      /* ⚠ LA JAUGE EST INDICATIVE, ET ELLE LE DIT. C est le serveur qui accepte
         ou refuse ; une jauge qui aurait l air de decider ferait croire qu un
         mot de passe << fort >> passera forcement. */
      + '<div class="jauge" id="p-jauge"><i></i><i></i><i></i><i></i></div>'
      + '<div class="jmot" id="p-jmot">${T("Indication de robustesse")}</div>'
      + champMdp('p-cnf', '${T("Confirmer")}', 'new-password', '')
      + '<div class="ferr" id="p-err" role="alert"></div>'
      + '<div class="actions">'
        + '<button class="prim" id="p-go">${T("Enregistrer le nouveau mot de passe")}</button>'
      + '</div>'
      + '</div></div>';
  }

  /* La robustesse, mesuree sur ce qui est saisi : longueur d abord (c est le
     facteur qui compte vraiment), puis variete. Quatre crans, pas dix. */
  function forceMdp(v){
    if (!v) return 0;
    var n = 0;
    if (v.length >= 8) n++;
    if (v.length >= 12) n++;
    var varietes = 0;
    if (/[a-z]/.test(v)) varietes++;
    if (/[A-Z]/.test(v)) varietes++;
    if (/[0-9]/.test(v)) varietes++;
    if (/[^a-zA-Z0-9]/.test(v)) varietes++;
    if (varietes >= 3) n++;
    if (v.length >= 16 && varietes >= 3) n++;
    return Math.max(1, Math.min(4, n));
  }
  var MOTS_FORCE = ['', '${T("Court")}', '${T("Correct")}', '${T("Bon")}', '${T("Excellent")}'];

  function panneauQuestions(){
    return '<div class="carte">'
      + '<h3>${T("Questions de sécurité")}</h3>'
      + ''
      + '<div class="cols2">'
      + '<label class="champ"><span class="lbl">${T("Question 1")}</span><select class="t" id="q-q1">' + qOpts(D.q1, D.q2) + '</select></label>'
      + '<label class="champ"><span class="lbl">${T("Réponse 1")}</span><input class="t" id="q-a1" autocomplete="off"></label>'
      + '<label class="champ"><span class="lbl">${T("Question 2")}</span><select class="t" id="q-q2">' + qOpts(D.q2, D.q1) + '</select></label>'
      + '<label class="champ"><span class="lbl">${T("Réponse 2")}</span><input class="t" id="q-a2" autocomplete="off"></label>'
      + '</div>'
      + '<div class="ferr" id="q-err" role="alert"></div>'
      + '<button class="prim" id="q-go">${T("Enregistrer les questions")}</button></div>';
  }

  function dessiner(){
    /* L en-tete d identite tient toute la largeur ; en dessous, deux colonnes :
       le geste a gauche, l etat du compte a droite. */
    corps.innerHTML = carteIdentite()
      + '<div class="grille"><div>' + barreOnglets()
      + (ONGLET === 'nom' ? panneauNom() : (ONGLET === 'q' ? panneauQuestions() : (ONGLET === 'cle' ? panneauCles() : (ONGLET === 'poste' ? panneauPoste() : panneauMotDePasse()))))
      + '</div>' + coteDroit() + '</div>';

    var ongs = corps.querySelectorAll('.onglet');
    for (var i = 0; i < ongs.length; i++) {
      ongs[i].onclick = function(){ ONGLET = this.getAttribute('data-ong'); dessiner(); };
    }

    if (ONGLET === 'nom') {
      document.getElementById('n-go').onclick = enregistrerNom;
      var nf = function(ev){ if (ev.key === 'Enter') enregistrerNom(); };
      document.getElementById('n-prenom').onkeydown = nf; document.getElementById('n-nom').onkeydown = nf;
    } else if (ONGLET === 'poste') {
      brancherPoste();
    } else if (ONGLET === 'cle') {
      var kg = document.getElementById('k-go'); if (kg) kg.onclick = cleAjouter;
      var l = corps.querySelectorAll('[data-k-ren]');
      for (var a = 0; a < l.length; a++) l[a].onclick = function(){ RENOMME = this.getAttribute('data-k-ren'); dessiner();
        var ch = document.getElementById('k-ren'); if (ch) { ch.focus(); ch.select(); } };
      l = corps.querySelectorAll('[data-k-ret]');
      for (a = 0; a < l.length; a++) l[a].onclick = function(){ cleRetirer(this.getAttribute('data-k-ret')); };
      l = corps.querySelectorAll('[data-k-ok]');
      for (a = 0; a < l.length; a++) l[a].onclick = function(){ cleRenommer(this.getAttribute('data-k-ok')); };
      l = corps.querySelectorAll('[data-k-annuler]');
      for (a = 0; a < l.length; a++) l[a].onclick = function(){ RENOMME = ''; dessiner(); };
      var kr = document.getElementById('k-ren');
      if (kr) kr.onkeydown = function(ev){ if (ev.key === 'Enter') cleRenommer(RENOMME); else if (ev.key === 'Escape') { RENOMME = ''; dessiner(); } };
    } else if (ONGLET === 'q') {
      document.getElementById('q-go').onclick = questions;
      /* ⚠ LES DEUX LISTES S EXCLUENT L UNE L AUTRE. Choisir deux fois la meme
         question ne protege plus rien, et le serveur refuse : autant l empecher
         AVANT la saisie des reponses, plutot que d annoncer l echec apres. */
      var s1 = document.getElementById('q-q1'), s2 = document.getElementById('q-q2');
      function resync(){
        var v1 = s1.value, v2 = s2.value;
        s1.innerHTML = qOpts(v1, v2); s2.innerHTML = qOpts(v2, v1);
      }
      s1.onchange = resync; s2.onchange = resync;
    } else {
      document.getElementById('p-go').onclick = motDePasse;
      /* L oeil : il bascule le type du champ ET son propre libelle — un bouton
         qui ne dit pas ce qu il fera au prochain clic se lit a l envers. */
      var yeux = corps.querySelectorAll('[data-oeil]');
      for (var y = 0; y < yeux.length; y++) {
        yeux[y].onclick = function(){
          var champ = document.getElementById(this.getAttribute('data-oeil'));
          if (!champ) return;
          var montre = champ.type === 'password';
          champ.type = montre ? 'text' : 'password';
          this.innerHTML = montre ? OEIL_BARRE : OEIL;
          var t = montre ? '${T("Masquer le mot de passe")}' : '${T("Afficher le mot de passe")}';
          this.title = t; this.setAttribute('aria-label', t);
        };
      }
      var nouveau = document.getElementById('p-new');
      var jauge = document.getElementById('p-jauge'), jmot = document.getElementById('p-jmot');
      if (nouveau && jauge && jmot) {
        nouveau.oninput = function(){
          var n = forceMdp(this.value);
          jauge.className = 'jauge' + (n ? ' n' + n : '');
          jmot.textContent = n ? MOTS_FORCE[n] + '${T(" — indication, le serveur décide")}'
                               : '${T("Indication de robustesse")}';
        };
      }
    }
  }
  /* ⚠ L ENCADRE EFFACE LA LIGNE DU PIED. Les deux disaient la meme phrase, et
     on la lisait deux fois. L encadre gagne : il est a cote du bouton qu on
     vient de presser, il porte role="alert" (donc il s annonce aussi a qui
     n ecoute pas l ecran), et il RESTE tant qu on n a pas retente — la ligne du
     pied, elle, s efface toute seule au bout de cinq secondes.
     La regle est DANS la fonction, pas chez ses appelants : c est la seule
     facon que le prochain echec ajoute ne revienne pas en double. */
  function ferr(id, msg){
    var e=document.getElementById(id);
    if (e){ e.textContent=msg; e.style.display=msg?'block':'none'; }
    if (msg) dire('');
  }

  function motDePasse(){
    if (OCCUPE) return; OCCUPE=true; ferr('p-err',''); dire('${T("Vérification…")}');
    appeler('profil:motdepasse',[txv('p-cur'), txv('p-new'), txv('p-cnf')]).then(function(r){ OCCUPE=false;
      if (r&&r.ok){ ONGLET='pw'; dire('${T("Mot de passe modifié.")}', 'bon'); charger(); }
      else ferr('p-err', expliquer(r)); });
  }
  function enregistrerNom(){
    if (OCCUPE) return;
    var pr = txv('n-prenom').trim(), no = txv('n-nom').trim();
    if (!pr) { ferr('n-err', '${T("Le prénom est obligatoire.")}'); return; }
    if (!no) { ferr('n-err', '${T("Le nom est obligatoire.")}'); return; }
    OCCUPE=true; ferr('n-err',''); dire('${T("Enregistrement…")}');
    appeler('profil:nom',[pr, no]).then(function(r){ OCCUPE=false;
      if (r&&r.ok){ if (r.nom) D=r; ONGLET='nom'; dessiner(); dire('${T("Prénom et nom enregistrés.")}', 'bon'); }
      else ferr('n-err', expliquer(r)); });
  }
  function questions(){
    if (OCCUPE) return; OCCUPE=true; ferr('q-err',''); dire('${T("Enregistrement…")}');
    appeler('profil:questions',[txv('q-q1'), txv('q-a1'), txv('q-q2'), txv('q-a2')]).then(function(r){ OCCUPE=false;
      if (r&&r.ok){ if (r.nom) D=r; ONGLET='q'; dessiner(); dire('${T("Questions de sécurité enregistrées.")}', 'bon'); }
      else ferr('q-err', expliquer(r)); });
  }

  function charger(){
    dire('${T("Chargement…")}');
    appeler('profil:donnees',[]).then(function(r){
      if (!r||!r.ok){ corps.innerHTML='<div class="vide m-'+esc((r&&r.motif)||'echec')+'">'+esc(expliquer(r))+'</div>'; dire(expliquer(r), 'err'); return; }
      D=r; dessiner(); dire('');
    });
  }

  window.szRevenir = function(){ if (!OCCUPE) { POSTE = null; charger(); } };
  charger();
})();
</script></body></html>`;
}

module.exports = { pageProfil };
