'use strict';

/*
 * FENÊTRE « CONFIGURATION DU CHAT EN LIGNE » — NATIVE (3.9.0, #31)
 * =============================================================================
 * L'écran qui avait disparu sans que rien ne le signale. La fenêtre `chat.js`
 * (1.69.0) porte les OPÉRATIONS — la file, les réponses, la satisfaction — et
 * elle écrivait elle-même dans son en-tête que « la configuration suivra avec
 * la Configuration, au palier 5 ». Elle ne l'a jamais suivie. Comme la fenêtre
 * native gagne désormais toujours sur l'écran web, les réglages du chat sont
 * devenus INATTEIGNABLES : le repli web les portait encore, mais plus personne
 * n'y passait. Signalé le 2026-08-14 : « il n'existe plus nulle part et
 * pourtant je l'avais en mode web ».
 *
 * ⚠ MÊME DÉCOUPE QUE LES RÉSEAUX SOCIAUX : `sociaux.js` = la file de
 * publication, `sociaux-config.js` = les comptes et les jetons. Ici,
 * `chat.js` = les conversations, cette fenêtre = les réglages.
 *
 * ⚠ LE NOM DE L'AGENT SE LIT BRUT. Quand la rotation est active, le site
 * remplace le nom configuré par celui de l'agent du moment ; le cœur nous rend
 * les DEUX (`nomAgent`, le nom de repli enregistré, et `nomAffiche`, celui qui
 * parle en ce moment). Ne jamais réenregistrer le second à la place du premier.
 *
 * ⚠ LA PHOTO NE MONTE PAS D'ICI : la fenêtre lit le fichier, envoie l'image à
 * la page, et c'est ELLE qui la range dans R2 (op `chat:cfg:photo`). Un `fetch`
 * vers R2 depuis une fenêtre échouerait sans un mot.
 *
 * ⚠ ANCRÉE = PLEINE PAGE (aucun max-width sur le conteneur).
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, CSS_JOUR, ICO, TETE, JS_BORNER } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('chat-config');

const CSS = `
:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:var(--f-page);color:var(--tx);font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  display:flex;flex-direction:column;overflow:hidden}
.tete{flex:0 0 auto;display:flex;align-items:center;gap:.7rem;padding:.55rem 1.1rem;
  border-bottom:1px solid var(--v08);background:linear-gradient(180deg,#131c2b,#0e1522)}
.ong{flex:0 0 auto;display:flex;gap:.4rem;padding:.5rem 1.05rem 0;border-bottom:1px solid var(--v08)}
.ong button{font:inherit;font-size:.83rem;padding:.35rem .85rem;border:1px solid transparent;border-bottom:none;
  border-radius:9px 9px 0 0;background:transparent;color:var(--tx2);cursor:pointer;margin-bottom:-1px;
  -webkit-user-select:none;user-select:none}
.ong button:hover{color:var(--tx)}
.ong button.actif{background:var(--f-page);border-color:var(--v12);color:var(--tx);font-weight:600}
.ro{flex:0 0 auto;margin:.55rem 1.05rem 0;border:1px solid rgba(240,180,80,.35);
  background:rgba(200,140,40,.1);color:var(--tx-or2);border-radius:9px;padding:.45rem .7rem;font-size:.78rem}
.corps{flex:1 1 auto;min-height:0;padding:1rem 1.1rem;overflow:hidden;display:flex;flex-direction:column}
/* Aucune glissiere (2026-10-12) : le corps est une colonne bornee, la grille
   prend la hauteur qui reste et la carte << Qui repond >> s etire jusqu en bas :
   c est cette hauteur-la qui decide combien d agents tiennent par page
   (data-pages, JS_PAGES du socle). */
.corps>#corps{flex:1 1 auto;min-height:0;display:flex;flex-direction:column}
.corps>#corps>.grille{flex:1 1 0;min-height:0;grid-auto-rows:minmax(0,1fr)}
.carte.qui{align-self:stretch;min-height:0}
.quoi{font-size:.79rem;color:var(--tx2);line-height:1.6;margin:0 0 1rem}
.quoi b{color:var(--tx)}
.grille{display:grid;grid-template-columns:repeat(auto-fit,minmax(28rem,1fr));gap:.9rem;align-items:start}
.carte{background:var(--v03);border:1px solid var(--v10);border-radius:13px;padding:1rem 1.1rem}
.carte h2{margin:0 0 .8rem;font:700 .93rem/1.2 Georgia,serif}
.carte.large{grid-column:1/-1}
.bascules{display:flex;gap:1.4rem;flex-wrap:wrap;margin:0 0 .9rem}
label.bascule{display:flex;align-items:center;gap:.45rem;font-size:.84rem;cursor:pointer;-webkit-user-select:none;user-select:none}
label.bascule input{width:16px;height:16px;accent-color:var(--or);flex:0 0 auto}
label.champ{display:block;margin:0 0 .8rem}
label.champ .lbl{display:block;font-size:.74rem;text-transform:uppercase;letter-spacing:.05em;color:var(--tx2);margin:0 0 .25rem}
label.champ .sub{display:block;font-size:.72rem;color:var(--tx-gris);margin:.25rem 0 0;line-height:1.5}
input.t,textarea.t{width:100%;background:var(--f-champ);border:1px solid var(--v12);border-radius:8px;
  color:var(--tx);font:inherit;font-size:.85rem;padding:.45rem .6rem}
textarea.t{min-height:4.2em;resize:vertical;line-height:1.5}
input.t:focus,textarea.t:focus{outline:none;border-color:var(--or)}
input.t:disabled,textarea.t:disabled{opacity:.45}
.rang{display:flex;gap:.45rem;align-items:center}
/* (2026-11-19, banc des champs : la photo de l'agent FIXE prenait sa taille naturelle — le champ changeait de largeur une fois
   rempli) La vignette et le repère vide ont la même taille partout, pas seulement dans la liste des agents. */
.rang .vign,.rang .sansph{width:32px;height:32px;border-radius:50%;flex:0 0 auto}
.rang .vign{object-fit:cover;border:1px solid var(--v18)}
.rang .sansph{background:var(--v08);display:flex;align-items:center;justify-content:center}
.rang > input.t{flex:1 1 0;min-width:0}
/* (2026-11-18) base nulle : le champ garde sa largeur vide ou rempli (banc-champs S_ETIRE, vu sous Épuré). */
.rang>input.t{flex:1 1 0;min-width:0}
.rang input.t{flex:1 1 auto;min-width:0}
.sources{display:grid;grid-template-columns:repeat(auto-fill,minmax(13rem,1fr));gap:.45rem;margin:0 0 .9rem}
.sources label{display:flex;align-items:center;gap:.45rem;font-size:.82rem;cursor:pointer;
  border:1px solid var(--v10);border-radius:9px;padding:.35rem .6rem;background:var(--v03)}
.sources input{width:15px;height:15px;accent-color:#7c5fce}
.agent{display:flex;align-items:center;gap:.45rem;padding:.45rem .55rem;margin:0 0 .5rem;
  background:var(--v03);border:1px solid var(--v10);border-radius:10px}
.agent input.nom{flex:0 0 9rem}
.agent input.ph{flex:1 1 auto;min-width:0;font-family:Consolas,monospace;font-size:.76rem}
.agent .vign{width:32px;height:32px;border-radius:50%;object-fit:cover;border:1px solid var(--v18);flex:0 0 auto}
.agent .sansph{width:32px;height:32px;border-radius:50%;background:var(--v08);display:flex;
  align-items:center;justify-content:center;font-size:.95rem;flex:0 0 auto}
.pill{display:inline-block;font-size:.6875rem;font-weight:700;padding:2px 8px;border-radius:99px;white-space:nowrap}
.pill.ok{background:rgba(22,163,74,.2);color:var(--tx-ok2)}
.pill.non{background:rgba(234,179,8,.18);color:var(--tx-att)}
.avis{border-radius:9px;padding:.5rem .75rem;font-size:.79rem;margin:0 0 .9rem;line-height:1.5}
.avis.ok{background:rgba(22,163,74,.1);border:1px solid rgba(22,163,74,.3);color:#93e6b5}
.avis.non{background:rgba(234,179,8,.1);border:1px solid rgba(234,179,8,.3);color:#e8d08a}
.avis code{font-family:Consolas,monospace;font-size:.94em}
.b{font:inherit;font-size:.79rem;border:1px solid var(--v16);border-radius:8px;
  padding:.4rem .7rem;background:var(--v05);color:var(--tx);cursor:pointer;white-space:nowrap}
.b:hover:not(:disabled){background:var(--v09)}
.b:disabled{opacity:.45;cursor:default}
.b.prim{background:#8f6f42;border-color:#a3824f;color:var(--tx-sur-accent);font-weight:600}
.b.prim:hover:not(:disabled){background:#a3824f}
.b.danger{border-color:rgba(239,68,68,.5);color:var(--tx-err2);padding:.2rem .45rem}
.mini{font:inherit;font-size:.74rem;padding:.14rem .5rem;border:1px solid var(--v16);border-radius:7px;
  background:var(--v05);color:var(--tx);cursor:pointer;-webkit-user-select:none;user-select:none}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;padding:.5rem 1.05rem;
  border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-jaune)}
.vide{padding:2rem 1rem;text-align:center;color:var(--tx2);font-size:.84rem}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}

.colg{display:flex;flex-direction:column;gap:.9rem;min-width:0}
.grc{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 .75rem;align-items:start}
`;

function pageChatConfig(onglet) {
  const ONG0 = (onglet === 'ia') ? 'ia' : 'widget';
  return `${TETE()}
<title>${T("Configuration du chat en ligne — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.chat}</span><h1>${T("Configuration du chat en ligne")}</h1></div>
<div class="ong">
  <button type="button" id="o-widget" data-onglet="widget"><span class="ic">⚙</span> ${T("Widget")}</button>
  <button type="button" id="o-ia" data-onglet="ia"><span class="ic">🤖</span> ${T("Assistant IA")}</button>
</div>
<div class="ro" id="ro" hidden>${T("Lecture seule : vous pouvez consulter ces réglages, pas les modifier.")}</div>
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
${JS_ACTIVITE()}${JS_DIRE()}${JS_BORNER({'c-nom':40,'c-photo':500,'c-courriel':120,'c-accueil':300,'c-accueil-en':300,'c-horsligne':600,'c-horsligne-en':600,'input[data-ag-nom]':40,'input[data-ag-photo]':500,'i-transfert':300,'i-regles':4000})}
  var corps = document.getElementById('corps');
  var D = null, RO = true, OCCUPE = false;
  var ONGLET = ${JSON.stringify(ONG0)};
  /* Les agents s editent EN MEMOIRE et ne partent qu au clic sur Enregistrer :
     une frappe par requete ferait un aller-retour par lettre tapee. */
  var AGENTS = [];

  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }
  function el(id){ return document.getElementById(id); }
  function txv(id){ var e=el(id); return e?String(e.value||''):''; }
  function coche(id){ var e=el(id); return !!(e&&e.checked); }

  /* ⚠ LA SAISIE DES DEUX ONGLETS SURVIT AU CHANGEMENT D ONGLET (2026-10-25, audit).
     dessiner() refait le formulaire depuis D : passer a << Assistant IA >> et
     revenir rendait nom, courriel et accueils a leur valeur lue. On releve le
     DOM dans D avant chaque changement d onglet (comme rot.onchange le faisait
     deja), et deux drapeaux disent ce qui n est pas enregistre — pour ne pas
     l ecraser au retour au premier plan, ni a l enregistrement de l autre onglet. */
  var SALE_W = false, SALE_I = false;
  var CHAMPS_W = [['c-nom','nomAgent'],['c-photo','photoAgent'],['c-courriel','courrielAvis'],['c-accueil','accueil'],
    ['c-accueil-en','accueilEN'],['c-horsligne','horsLigne'],['c-horsligne-en','horsLigneEN']];
  var COCHES_W = [['c-actif','actif'],['c-enligne','enLigne'],['c-rotation','rotation']];
  function relever(){
    if (!D) return;
    CHAMPS_W.forEach(function(c){ if (el(c[0])) D[c[1]] = txv(c[0]); });
    COCHES_W.forEach(function(c){ if (el(c[0])) D[c[1]] = coche(c[0]); });
    if (el('i-regles')) {
      D.ia = D.ia || {};
      D.ia.active = coche('i-actif'); D.ia.regles = txv('i-regles'); D.ia.transfert = txv('i-transfert');
      for (var i=0;i<SOURCES.length;i++) D.ia[SOURCES[i][0]] = coche('i-'+SOURCES[i][0]);
    }
  }
  function widgetRetenu(){ var o = {}; CHAMPS_W.concat(COCHES_W).forEach(function(c){ o[c[1]] = D[c[1]]; }); return o; }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:'${T("Aucune session ouverte. Connectez-vous dans la fenêtre principale.")}',
    droit:'${T("Votre rôle ne donne pas accès au chat en ligne.")}',
    indisponible:'${T("L’administration n’est pas encore chargée dans la fenêtre principale.")}',
    invalide:'${T("Ce fichier n’est pas une image.")}',
    trop_gros:'${T("Image trop lourde : 800 Ko au maximum.")}',
    courriel:'${T("Le courriel de notification est mal écrit.")}',
    agents:'${T("Il faut au moins un agent portant un nom.")}',
    perime:'${T("Modifié depuis un autre poste pendant que vous travailliez : rien n’a été écrit.")}',
    nuage:'${T("L’enregistrement dans le nuage a échoué. Réessayez.")}',
    pont_indisponible:'${T("La fenêtre principale ne répond pas.")}',
    delai:'${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue:'${T("Cette version de l’application ne connaît pas cette opération.")}',
    echec:'${T("L’opération a échoué.")}'
  };
  function expliquer(r){ var m=r&&r.motif; return (MOTIFS[m]||('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}'+esc(m||'?')+'.'))+(r&&r.detail?' — '+esc(String(r.detail).slice(0,140)):''); }
  function appeler(op, args){
    var p; try { p = P.appeler.apply(P, [op].concat(args||[])); } catch(e){ return Promise.resolve({ok:false,motif:'pont_indisponible'}); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ok:false,motif:'pont_indisponible'});
    return p.then(function(r){ return r||{ok:false,motif:'echec'}; }).catch(function(e){ return {ok:false,motif:'echec',detail:(e&&e.message)||e}; });
  }

  /* ⚠ L ECHEC DE CHARGEMENT SE CABLE EN JS, JAMAIS DANS UN onerror= EN LIGNE :
     une apostrophe echappee dans un attribut est AVALEE par le litteral de
     gabarit de la fenetre et casse tout le script (piege vecu en 2.67.0). Une
     photo dont l adresse ne repond plus laisserait sinon une icone brisee, ce
     qui ressemble a un defaut de la fenetre et non a une adresse morte. */
  function reparerVignettes(){
    var v = document.querySelectorAll('img.vign');
    for (var i=0;i<v.length;i++) v[i].onerror = function(){
      var s = document.createElement('span');
      s.className = 'sansph'; s.textContent = '—'; s.title = '${T("Photo introuvable à cette adresse")}';
      if (this.parentNode) this.parentNode.replaceChild(s, this);
    };
  }

  function majOnglets(){
    var w=el('o-widget'), i=el('o-ia');
    if (w) w.className = (ONGLET==='widget'?'actif':'');
    if (i) i.className = (ONGLET==='ia'?'actif':'');
  }

  /* ── ONGLET WIDGET ─────────────────────────────────────────────────────── */
  function vueWidget(){
    var d = D || {};
    var dis = RO ? ' disabled' : '';
    var h = '';

    h += '<div class="grille">';

    /* ⚠ DEUX COLONNES PLEINES (sa demande : aucune barre de defilement) :
       presence et messages a gauche, « qui repond » a droite. La carte des
       messages, en pleine largeur dessous, faisait depasser de 200 px. */
    var hPres = '<div class="carte"><h2>${T("Présence")}</h2>'
      + '<div class="bascules">'
      + '<label class="bascule"><input type="checkbox" id="c-actif"'+(d.actif?' checked':'')+dis+'> ${T("Actif")}</label>'
      + '<label class="bascule"><input type="checkbox" id="c-enligne"'+(d.enLigne?' checked':'')+dis+'> ${T("En ligne")}</label>'
      + '<label class="bascule"><input type="checkbox" id="c-rotation"'+(d.rotation?' checked':'')+dis+'> ${T("Rotation des noms")}</label>'
      + '</div>'
      + '<label class="champ"><span class="lbl">${T("Nom de l’agent")}</span>'
      + '<input class="t" id="c-nom" value="'+esc(d.nomAgent||'')+'" placeholder="${T("Support")}"'+dis+'>'
      + '</label>'
      + '<label class="champ"><span class="lbl">${T("Courriel d’avis (hors ligne)")}</span>'
      + '<input class="t" id="c-courriel" type="email" value="'+esc(d.courrielAvis||'')+'" placeholder="admin@sandriza.com"'+dis+'>'
      + '<span class="sub">${T("Prévenu quand quelqu’un laisse un message pendant que le chat est hors ligne. Vide : personne n’est prévenu.")}</span></label>'
      + '</div>';

    /* La photo de l agent fixe et la liste de rotation sont DANS LA MEME
       CARTE : ce sont les deux moities d une seule question — qui repond, et
       avec quel visage. Separees, la premiere laissait une carte presque vide
       a cote d une carte pleine, et rien ne disait qu elles s excluent. */
    var hQui = '<div class="carte qui sz-pagee"><h2>${T("Qui répond")}</h2>'
      + '<label class="champ"><span class="lbl">${T("Photo de l’agent fixe")}</span>'
      + '<span class="rang">'
      + (d.photoAgent
          ? '<img class="vign" src="'+esc(d.photoAgent)+'" alt="">'
          : '<span class="sansph"><span class="ic">👤</span></span>')
      + '<input class="t" id="c-photo" value="'+esc(d.photoAgent||'')+'" placeholder="https://…"'+dis+'>'
      + (RO ? '' : '<button class="b" type="button" id="c-photo-imp"><span class="ic">📁</span> ${T("Importer")}</button>')
      + '</span>'
      + '<span class="sub">${T("Servie quand la rotation des noms est <b>désactivée</b>.")}</span></label>'
      + '<input type="file" id="c-photo-f" accept="image/*" hidden>'
      + '<label class="champ" style="margin-bottom:.35rem"><span class="lbl">${T("Agents de la rotation")}</span></label>'
      + '<p class="quoi" style="margin:0 0 .6rem">${T("Chacun a son nom et sa photo. Décoché, un agent est sauté par la rotation sans être perdu.")}</p>'
      + '<div id="c-agents" data-pages="chat-agents"></div>'
      + (RO ? '' : '<button class="b" type="button" id="c-agent-plus">${T("＋ Ajouter un agent")}</button>')
      + '<input type="file" id="c-agent-f" accept="image/*" hidden>'
      + '</div>';

    var hMsg = '<div class="carte"><h2>${T("Messages")}</h2><div class="grc">'
      + '<label class="champ"><span class="lbl">${T("Accueil — français")}</span>'
      + '<input class="t" id="c-accueil" value="'+esc(d.accueil||'')+'" placeholder="${T("Bonjour ! Mon nom est {{AGENT}}, comment puis-je vous aider ?")}"'+dis+'>'
      + '<span class="sub">${T("Écrivez <b>{{AGENT}}</b> là où le nom de l’agent doit paraître.")}</span></label>'
      + '<label class="champ"><span class="lbl">${T("Accueil — anglais")}</span>'
      + '<input class="t" id="c-accueil-en" value="'+esc(d.accueilEN||'')+'" placeholder="Hello! My name is {{AGENT}}, how can I help you today?"'+dis+'></label>'
      + '<label class="champ"><span class="lbl">${T("Hors ligne — français")}</span>'
      + '<textarea class="t" id="c-horsligne"'+dis+'>'+esc(d.horsLigne||'')+'</textarea></label>'
      + '<label class="champ"><span class="lbl">${T("Hors ligne — anglais")}</span>'
      + '<textarea class="t" id="c-horsligne-en" placeholder="We are currently offline. Leave us your contact details and we will get back to you as soon as possible."'+dis+'>'+esc(d.horsLigneEN||'')+'</textarea></label>'
      + '</div></div>';

    h += '<div class="colg">' + hPres + hMsg + '</div>' + hQui;
    h += '</div>';
    if (!RO) h += '<div style="margin-top:1rem"><button class="b prim" type="button" id="c-enr">${T("Enregistrer les réglages du widget")}</button></div>';
    return h;
  }

  function dessinerAgents(){
    var z = el('c-agents'); if (!z) return;
    if (!AGENTS.length) { z.innerHTML = '<div class="vide" style="padding:1rem">${T("Aucun agent. La rotation servira le nom de repli.")}</div>'; return; }
    var dis = RO ? ' disabled' : '';
    var h = '';
    for (var i=0;i<AGENTS.length;i++){ var a = AGENTS[i];
      h += '<div class="agent">'
        /* ⚠ TROIS NOMS ACCESSIBLES QUI MANQUAIENT. Ces champs sont dans une
           LISTE : ils n ont pas d etiquette, et le lecteur d ecran annoncait
           trois fois « zone de texte » sans dire de quel agent. Le placeholder
           ne compte pas — il disparait des qu on tape. */
        + '<input type="checkbox" aria-label="${T("Agent actif")}" data-ag-actif="'+i+'"'+(a.actif?' checked':'')+dis+' style="width:15px;height:15px;accent-color:var(--or);flex:0 0 auto">'
        + '<input class="t nom" aria-label="${T("Nom de l’agent")}" data-ag-nom="'+i+'" value="'+esc(a.nom)+'" placeholder="${T("Nom")}"'+dis+'>'
        + '<input class="t ph" aria-label="${T("URL de la photo de l’agent")}" data-ag-photo="'+i+'" value="'+esc(a.photo)+'" placeholder="${T("URL de la photo (vide = sans photo)")}"'+dis+'>'
        + (RO ? '' : '<button class="mini" type="button" data-ag-imp="'+i+'" title="${T("Importer une photo")}"><span class="ic">📁</span></button>')
        + (a.photo ? '<img class="vign" src="'+esc(a.photo)+'" alt="">' : '<span class="sansph"><span class="ic">👤</span></span>')
        + (RO ? '' : '<button class="b danger" type="button" data-ag-suppr="'+i+'" title="${T("Retirer cet agent")}">✕</button>')
        + '</div>';
    }
    z.innerHTML = h;
    lierAgents();
    reparerVignettes();
  }

  function lierAgents(){
    var z = el('c-agents'); if (!z) return;
    var n = z.querySelectorAll('[data-ag-nom]');
    for (var i=0;i<n.length;i++) n[i].oninput = function(){ AGENTS[+this.getAttribute('data-ag-nom')].nom = this.value; };
    var p = z.querySelectorAll('[data-ag-photo]');
    for (var j=0;j<p.length;j++) p[j].oninput = function(){ AGENTS[+this.getAttribute('data-ag-photo')].photo = this.value; };
    var c = z.querySelectorAll('[data-ag-actif]');
    for (var k=0;k<c.length;k++) c[k].onchange = function(){ AGENTS[+this.getAttribute('data-ag-actif')].actif = this.checked; };
    var s = z.querySelectorAll('[data-ag-suppr]');
    for (var m=0;m<s.length;m++) s[m].onclick = function(){ AGENTS.splice(+this.getAttribute('data-ag-suppr'),1); dessinerAgents(); dire('${T("Agent retiré — pensez à enregistrer.")}', 'att'); };
    var im = z.querySelectorAll('[data-ag-imp]');
    for (var q=0;q<im.length;q++) im[q].onclick = function(){ choisirPhoto(+this.getAttribute('data-ag-imp')); };
  }

  /* ⚠ L AGENT AJOUTE DOIT SE VOIR : le socle revient a la page 1 quand le
     nombre change. On pagine tout de suite, puis on avance page par page
     (borne) jusqu a ce qu il paraisse. */
  function montrerNouveau(e){
    if (!e || typeof szPagesAjuster !== 'function') return;
    var c = e.closest('[data-pages]'); if (!c) return;
    var it = e; while (it.parentNode && it.parentNode !== c && it.parentNode.tagName !== 'TBODY') it = it.parentNode;
    try { szPagesAjuster(c); } catch (x) { return; }
    for (var n = 0; n < 200 && it.style.display === 'none'; n++) {
      var p = c.nextElementSibling;
      var b = (p && p.classList.contains('sz-pages')) ? p.querySelector('[data-szpg="1"]') : null;
      if (!b || b.disabled) break;
      b.click();
    }
  }

  /* ── PHOTOS ────────────────────────────────────────────────────────────────
     Un seul champ de fichier sert tous les agents : CIBLE dit lequel attend
     (-1 = la photo de l agent fixe). Sans ca, il faudrait un champ par ligne et
     les recabler a chaque redessin. */
  var CIBLE = -1;
  function choisirPhoto(idx){
    if (RO) return;
    CIBLE = idx;
    var f = el(idx < 0 ? 'c-photo-f' : 'c-agent-f');
    if (f) { f.value = ''; f.click(); }
  }

  function lirePhoto(input){
    var fichier = input && input.files && input.files[0];
    if (!fichier) return;
    if (fichier.size > 800000) { dire('${T("Image trop lourde : 800 Ko au maximum.")}', 'err'); return; }
    var lecteur = new FileReader();
    lecteur.onerror = function(){ dire('${T("Lecture du fichier impossible.")}', 'err'); };
    lecteur.onload = function(ev){
      /* (2026-10-25, audit) Une photo choisie pendant un enregistrement n est plus abandonnee en silence. */
      if (OCCUPE) { dire('${T("Enregistrement en cours — réessayez dans un instant.")}', 'att'); return; }
      OCCUPE = true; SALE_W = true;
      dire('${T("Envoi de la photo…")}');
      appeler('chat:cfg:photo', [String(ev.target.result||'')]).then(function(r){
        OCCUPE = false;
        if (!r || !r.ok) { dire('${T("Échec : ")}'+expliquer(r), 'err'); return; }
        if (CIBLE < 0) { var e = el('c-photo'); if (e) e.value = r.url; }
        else if (AGENTS[CIBLE]) { AGENTS[CIBLE].photo = r.url; dessinerAgents(); }
        dire('${T("Photo rangée dans le nuage — pensez à enregistrer.")}', 'att');
      });
    };
    lecteur.readAsDataURL(fichier);
  }

  function enregistrerWidget(){
    if (RO || OCCUPE) return; OCCUPE = true;
    dire('${T("Enregistrement…")}');
    appeler('chat:cfg:ecrire', [{
      actif:        coche('c-actif'),
      enLigne:      coche('c-enligne'),
      rotation:     coche('c-rotation'),
      nomAgent:     txv('c-nom'),
      photoAgent:   txv('c-photo'),
      courrielAvis: txv('c-courriel'),
      accueil:      txv('c-accueil'),
      accueilEN:    txv('c-accueil-en'),
      horsLigne:    txv('c-horsligne'),
      horsLigneEN:  txv('c-horsligne-en'),
      agents:       AGENTS
    }]).then(function(r){
      OCCUPE = false;
      if (!r || !r.ok) { dire('${T("Échec : ")}'+expliquer(r), 'err'); return; }
      /* L onglet IA garde ce qui y est tape et non enregistre. */
      var gI = (SALE_I && D) ? D.ia : null;
      poser(r); if (gI) D.ia = gI; SALE_W = false;
      dessiner(); dire('${T("Réglages du widget enregistrés.")}', 'bon');
    });
  }

  /* ── ONGLET ASSISTANT IA ───────────────────────────────────────────────── */
  var SOURCES = [
    ['produits','${T("Produits et inventaire")}'], ['collections','${T("Collections")}'], ['faq','FAQ'],
    ['retours','${T("Politique de retours")}'], ['expedition','${T("Politique d’expédition")}'], ['promotions','${T("Promotions en cours")}']
  ];

  function vueIa(){
    var d = D || {}, ia = d.ia || {};
    var dis = RO ? ' disabled' : '';
    var h = '';

    h += d.groqPosee
      ? '<div class="avis ok">${T("Clé Groq en place — modèle ")}<code>'+esc(d.groqModele||'')+'</code>.</div>'
      : '<div class="avis non">${T("Aucune clé Groq enregistrée : l’assistant ne peut pas répondre. Elle se pose dans <b>Configuration → Clés API</b>.")}</div>';

    h += '<div class="grille">';
    h += '<div class="carte large">'
      + '<div class="bascules"><label class="bascule"><input type="checkbox" id="i-actif"'+(ia.active?' checked':'')+dis+'> <b>${T("Activer l’assistant")}</b></label></div>'
      + '<label class="champ"><span class="lbl">${T("Ce qu’il a le droit de lire")}</span></label>'
      + '<div class="sources">';
    for (var i=0;i<SOURCES.length;i++){
      h += '<label><input type="checkbox" id="i-'+SOURCES[i][0]+'"'+(ia[SOURCES[i][0]]?' checked':'')+dis+'> <span>'+esc(SOURCES[i][1])+'</span></label>';
    }
    h += '</div>'
      + '<label class="champ"><span class="lbl">${T("Règles maison")}</span>'
      + '<textarea class="t" id="i-regles" style="min-height:6em" placeholder="${T("Exemple : ne jamais nommer un concurrent. Toujours proposer le programme de fidélité.")}"'+dis+'>'+esc(ia.regles||'')+'</textarea>'
      + '<span class="sub">${T("Instructions supplémentaires, suivies à chaque réponse.")}</span></label>'
      + '<label class="champ"><span class="lbl">${T("Message de passage à l’équipe")}</span>'
      + '<input class="t" id="i-transfert" value="'+esc(ia.transfert||'')+'" placeholder="${T("Je transmets votre question à notre équipe. Merci de patienter.")}"'+dis+'>'
      + '<span class="sub">${T("Affiché quand l’assistant préfère ne pas répondre.")}</span></label>'
      + '</div>';
    h += '</div>';
    if (!RO) h += '<div style="margin-top:1rem"><button class="b prim" type="button" id="i-enr">${T("Enregistrer l’assistant")}</button></div>';
    return h;
  }

  function enregistrerIa(){
    if (RO || OCCUPE) return; OCCUPE = true;
    dire('${T("Enregistrement…")}');
    var p = { active: coche('i-actif'), regles: txv('i-regles'), transfert: txv('i-transfert') };
    for (var i=0;i<SOURCES.length;i++) p[SOURCES[i][0]] = coche('i-'+SOURCES[i][0]);
    appeler('chat:cfg:ia', [p]).then(function(r){
      OCCUPE = false;
      if (!r || !r.ok) { dire('${T("Échec : ")}'+expliquer(r), 'err'); return; }
      /* L onglet Widget (champs ET agents) garde ce qui y est tape et non enregistre. */
      var gW = (SALE_W && D) ? widgetRetenu() : null, gA = SALE_W ? AGENTS : null;
      poser(r); if (gW) Object.assign(D, gW); if (gA) AGENTS = gA; SALE_I = false;
      dessiner(); dire('${T("Assistant enregistré.")}', 'bon');
    });
  }

  /* ── SOCLE ─────────────────────────────────────────────────────────────── */
  function poser(r){
    D = r; RO = !r.peutEcrire;
    AGENTS = (r.agents||[]).map(function(a){ return { nom:a.nom, photo:a.photo, actif:a.actif }; });
    var av = el('ro'); if (av) av.hidden = !RO;
  }

  function dessiner(){
    majOnglets();
    if (!D) { corps.innerHTML = '<div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div>'; return; }
    corps.innerHTML = (ONGLET === 'ia') ? vueIa() : vueWidget();
    /* LE BOUTON D ENREGISTREMENT DANS LE PIED (2026-10-11, etape 1 du plan de lisibilite) : il flottait
       sous la derniere carte, a gauche ; il rejoint le pied, a droite, comme dans les autres fenetres.
       Meme id, meme geste : on DEPLACE le bouton de l onglet ouvert, on retire celui de l autre. */
    var pied = document.querySelector('.pied');
    if (pied) {
      Array.prototype.forEach.call(pied.querySelectorAll('#c-enr,#i-enr'), function(x){ x.remove(); });
      var bm = el(ONGLET === 'ia' ? 'i-enr' : 'c-enr');
      if (bm) { var hote = bm.parentNode; pied.appendChild(bm); if (hote && !hote.children.length) hote.remove(); }
    }
    if (ONGLET === 'ia') {
      var bi = el('i-enr'); if (bi) bi.onclick = enregistrerIa;
      return;
    }
    dessinerAgents();
    reparerVignettes();
    var b = el('c-enr'); if (b) b.onclick = enregistrerWidget;
    var pl = el('c-agent-plus');
    if (pl) pl.onclick = function(){ AGENTS.push({ nom:'', photo:'', actif:true }); dessinerAgents();
      var z = el('c-agents'), der = z && z.querySelector('.agent:last-child .nom'); if (der) { montrerNouveau(der); der.focus(); } };
    var imp = el('c-photo-imp'); if (imp) imp.onclick = function(){ choisirPhoto(-1); };
    var f1 = el('c-photo-f'); if (f1) f1.onchange = function(){ lirePhoto(this); };
    var f2 = el('c-agent-f'); if (f2) f2.onchange = function(){ lirePhoto(this); };
    /* La rotation change ce que dit le champ du nom : on redessine pour que
       l explication suive, sans rien enregistrer. */
    var rot = el('c-rotation');
    if (rot) rot.onchange = function(){ if (D) { D.rotation = this.checked; } var g=el('c-nom'); if (g) D.nomAgent = g.value;
      var etat = { photoAgent: txv('c-photo'), courrielAvis: txv('c-courriel'), accueil: txv('c-accueil'),
                   accueilEN: txv('c-accueil-en'), horsLigne: txv('c-horsligne'), horsLigneEN: txv('c-horsligne-en') };
      D.photoAgent=etat.photoAgent; D.courrielAvis=etat.courrielAvis; D.accueil=etat.accueil;
      D.accueilEN=etat.accueilEN; D.horsLigne=etat.horsLigne; D.horsLigneEN=etat.horsLigneEN;
      dessiner(); dire('${T("Rotation modifiée — pensez à enregistrer.")}', 'att'); };
  }

  var ow = el('o-widget'), oi = el('o-ia');
  if (ow) ow.onclick = function(){ if (ONGLET!=='widget'){ relever(); ONGLET='widget'; dessiner(); } };
  if (oi) oi.onclick = function(){ if (ONGLET!=='ia'){ relever(); ONGLET='ia'; dessiner(); } };
  function marquer(){ if (ONGLET === 'ia') SALE_I = true; else SALE_W = true; }
  corps.addEventListener('input', marquer);
  corps.addEventListener('change', marquer);
  corps.addEventListener('click', function(e){
    if (e.target && e.target.closest && e.target.closest('[data-ag-suppr],#c-agent-plus')) SALE_W = true;
  });

  function charger(){
    dire('${T("Chargement…")}');
    appeler('chat:cfg:donnees', []).then(function(r){
      if (!r || !r.ok) { corps.innerHTML = '<div class="vide m-'+((r&&r.motif)||'echec')+'">'+expliquer(r)+'</div>'; dire(expliquer(r), 'err'); return; }
      poser(r); dessiner(); dire('');
    });
  }

  /* ⚠ On ne recharge PAS pendant une saisie : la fenetre revient au premier
     plan des qu on clique dedans, et ecraser ce qui est tape serait pire que
     des donnees d une minute. */
  window.szRevenir = function(){
    if (OCCUPE) return;
    var a = document.activeElement;
    /* (2026-10-25, audit) Le foyer ne suffit pas : taper puis cliquer dans le vide
       le rend au corps, et le rechargement effacait tout. Les drapeaux, eux, restent. */
    if (SALE_W || SALE_I || (a && /^(INPUT|TEXTAREA)$/.test(a.tagName))) { dire('${T("Saisie en cours : les réglages ne sont pas rechargés.")}', 'att'); return; }
    charger();
  };
  charger();
})();
</script></body></html>`;
}

module.exports = { pageChatConfig };
