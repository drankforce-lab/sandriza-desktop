'use strict';

/*
 * FENÊTRE « RECOMMANDATIONS » — NATIVE (1.72.0, palier 4)
 * =============================================================================
 * Trois onglets : RÈGLES (l'ordre décide de ce que la cliente voit en premier
 * sur une fiche), LIAISONS MANUELLES (rapprocher deux produits à la main) et
 * STATISTIQUES (la couverture de chaque règle, les articles qui reviennent).
 *
 * ⚠⚠ LE GÉNÉRATEUR D'AGENCEMENT EST ICI DEPUIS #33. Cet en-tête disait qu'il
 * « restait à l'écran web » — un écran que plus personne ne peut ouvrir depuis
 * que la section est ancrable (1.72.0). La fenêtre y renvoyait quand même, en
 * toutes lettres. Trouvé par l'audit de couverture (#32).
 * ⚠ Le look reste DANS la fenêtre jusqu'à la publication : l'écran web
 * réenregistrait à chaque clic sur un article, ce qui écrivait des liaisons à
 * moitié faites. Un seul appel pose les liaisons ET la règle.
 *
 * ⚠ UNE RÈGLE PAR DÉFAUT SUPPRIMÉE N'EST PAS DÉTRUITE : elle est mise de côté
 * et se restaure. La fenêtre les montre, sans quoi on croirait les avoir
 * perdues.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, JS_BROUILLON, CSS_JOUR, ICO, TETE, JS_BORNER } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('recommandations');

const CSS = `
:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:var(--f-page);color:var(--tx);
  font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  display:flex;flex-direction:column;overflow:hidden}
.tete{flex:0 0 auto;display:flex;align-items:center;gap:.7rem;
  padding:.6rem 1.1rem;border-bottom:1px solid var(--v08);
  background:linear-gradient(180deg,#131c2b,#0e1522)}
.tete .sous{font-size:.73rem;color:var(--tx2);margin-left:auto}
.corps{flex:1 1 auto;min-height:0;padding:.8rem 1.05rem;overflow:hidden;
  display:flex;flex-direction:column;gap:.7rem}
/* 2026-10-12 : AUCUNE GLISSIERE. Les regles, les liaisons, les statistiques, les articles du
   generateur et ceux de la boite << Associer >> sont en PAGES mesurees (JS_PAGES du socle) :
   la carte .sz-pagee prend la hauteur qui reste, son [data-pages] la remplit. */
.corps>*{flex:0 0 auto}
.corps>.sz-pagee{flex:1 1 0;min-height:7rem}
.barreoutils{flex:0 0 auto;display:flex;gap:.5rem;align-items:center;flex-wrap:wrap}
/* ── La refonte de l Inventaire (2026-09-25) ── */
.barreoutils .rf-jet{height:2.4rem;padding:0 .75rem;border-radius:10px;font-size:.8rem;background:var(--f-0f1826);
  border:1px solid var(--v10);color:var(--tx-gris2)}
.barreoutils .rf-jet.on{background:rgba(var(--or-rgb),.14);border-color:rgba(var(--or-rgb),.55);color:var(--tx-or2);font-weight:700}
.rf-jet .n{margin-left:.45rem;font-weight:800;opacity:.8}
/* La barre d onglets commune (2026-09-26) : les quatre vues etaient des puces
   de filtre, alors que partout ailleurs une vue est un onglet. */
.onglets{display:flex;gap:.25rem;flex-wrap:wrap;align-items:center;border-bottom:1px solid var(--v08);padding:0 0 .5rem}
.onglets > button{background:transparent;border:1px solid transparent;color:var(--tx2);padding:.38rem .7rem;
  font:inherit;font-weight:600;font-size:.82rem;cursor:pointer}
.onglets > button:hover{background:var(--v05);color:var(--tx)}
.onglets .n{margin-left:.45rem;font-weight:800}
td.rang{font-weight:800;color:var(--tx2);width:2rem}
.barreoutils .droite{margin-left:auto;display:flex;gap:.5rem;align-items:center;
  font-size:.78rem;color:var(--tx2)}
input,select,button{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.3rem .55rem}
input[type=search]{min-width:190px}
input[type=checkbox]{width:auto;margin:0}
select,button{cursor:pointer}
input:focus,select:focus,button:focus{outline:none;border-color:var(--or)}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.4;cursor:default}
button.mini{padding:.12rem .42rem;font-size:.74rem}
button.geste{padding:.14rem .5rem;font-size:.73rem;white-space:nowrap}
button.actif{border-color:var(--or);background:rgba(var(--or-rgb),.14)}
button.prim{background:#8f6f42;border-color:#a3824f;color:var(--tx-sur-accent);font-weight:600}
button.prim:hover:not(:disabled){background:#a3824f}
button.danger{border-color:rgba(239,68,68,.5);color:var(--tx-err2)}
button .n{display:inline-block;margin-left:.3rem;font-size:.6875rem;font-weight:700;
  background:rgba(148,163,184,.18);border-radius:99px;padding:0 .4rem}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;
  padding:.95rem 1.1rem}
.carte h2{margin:0 0 .5rem;font-size:.72rem;text-transform:uppercase;
  letter-spacing:.07em;color:var(--tx2);font-weight:700;
  /* ⚠ FLEX, sinon le compteur de droite se colle au titre : on lisait
     << ARTICLES0 retenu >> en un seul mot (vu en capture). */
  display:flex;align-items:baseline;gap:.5rem;flex-wrap:wrap}
table{width:100%;border-collapse:collapse;font-size:.84rem}
thead th{text-align:left;padding:.24rem .4rem;font-size:.6875rem;text-transform:uppercase;
  letter-spacing:.06em;color:var(--tx2);font-weight:700;border-bottom:1px solid var(--v10)}
tbody td{padding:.32rem .4rem;border-top:1px solid var(--v055);vertical-align:middle}
tbody tr:hover td{background:var(--v04)}
.num{text-align:right;white-space:nowrap}
.fin{white-space:nowrap;text-align:right}
.rang{font-family:'Courier New',monospace;color:var(--tx2);width:2.2rem}
.dt{font-size:.72rem;color:var(--tx2)}
.pill{display:inline-block;font-size:.6875rem;padding:.06rem .5rem;border-radius:99px;white-space:nowrap;margin-right:.2rem}
.pill.bon{background:rgba(34,197,94,.14);color:var(--tx-ok)}
.pill.neutre{background:rgba(148,163,184,.16);color:var(--tx-gris2)}
.jauge{height:.4rem;border-radius:99px;background:var(--v08);overflow:hidden;min-width:5rem}
.jauge i{display:block;height:100%;background:var(--or)}
.voile{position:fixed;inset:0;background:rgba(6,10,18,.72);display:flex;
  align-items:center;justify-content:center;z-index:50;padding:1rem}
.boite{background:var(--f-carte2);border:1px solid var(--v14);border-radius:13px;
  max-width:36rem;width:100%;max-height:86vh;display:flex;flex-direction:column;padding:.9rem 1rem}
.boite h3{margin:0 0 .6rem;font:700 .98rem/1.3 Georgia,serif}
.choix{flex:1 1 auto;min-height:6rem;overflow:hidden;border:1px solid var(--v10);
  border-radius:9px;padding:.4rem .5rem}
/* La boite << Associer >> : la liste prend la hauteur qui reste, en pages. */
.boite>*{flex:0 0 auto}
.boite>.choix{flex:1 1 auto;min-height:6rem}
.choix>*{flex-shrink:0}
.choix label{display:flex;align-items:center;gap:.45rem;padding:.14rem 0;font-size:.83rem}
.choix .sku{font-size:.74rem;color:var(--tx2);margin-left:auto;font-variant-numeric:tabular-nums}
.pied-boite{display:flex;gap:.5rem;justify-content:flex-end;margin-top:.8rem;flex-wrap:wrap}
/* ── Generateur d agencement (#33) ── */
.styles{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center}
button.sty{font:inherit;font-size:.79rem;padding:.24rem .7rem;border-radius:99px;
  border:1px solid var(--v16);background:var(--v05);color:var(--tx);
  cursor:pointer;white-space:nowrap;-webkit-user-select:none;user-select:none}
button.sty:hover{background:var(--v10)}
button.sty.actif{border-color:var(--or);background:rgba(var(--or-rgb),.16);font-weight:700}
label.champ{display:block;margin:0 0 .6rem}
label.champ .lbl{display:block;font-size:.6875rem;text-transform:uppercase;letter-spacing:.05em;
  color:var(--tx2);margin:0 0 .22rem}
input.t{width:100%;background:var(--f-champ);border:1px solid var(--v12);border-radius:8px;
  color:var(--tx);font:inherit;font-size:.85rem;padding:.4rem .55rem}
input.t:focus{outline:none;border-color:var(--or)}
label.case{display:inline-flex;align-items:center;gap:.35rem;font-size:.82rem;cursor:pointer;
  border:1px solid var(--v12);border-radius:9px;padding:.22rem .55rem;
  background:var(--v03);-webkit-user-select:none;user-select:none}
label.case input{width:15px;height:15px;accent-color:var(--or)}
.carte h2 .n{margin-left:auto;font-weight:400;text-transform:none;letter-spacing:0;
  font-size:.72rem;color:var(--tx2)}
.carte h2 .n.hi{color:var(--tx-att)}
.vide{padding:1.3rem .6rem;text-align:center;color:var(--tx2);font-size:.84rem}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;
  padding:.5rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-att)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
/* La regle en edition : deux colonnes (2026-10-04). */
.reg-grille{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.45rem .9rem;align-items:end}
.reg-grille .champ{margin:0}
.reg-grille .champ select,.reg-grille .champ input{width:100%;min-height:2.2rem}
/* Refaite (2026-10-15, lot E) : un rang par regle, son numero d ordre en tete. */
.reco-rang{grid-template-columns:minmax(0,1.5fr) minmax(0,1.2fr) 7rem 6.5rem auto}
/* (2026-11-22, refonte) Les liaisons en rangs ; le numéro d'ordre RESTE visible en compact (c'est lui qui décide). */
.reco-li{grid-template-columns:minmax(0,1.1fr) minmax(0,2fr) auto}
.reco-ls{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:.6rem}
.ls.compacte .reco-rang .reco-no{display:flex!important;width:1.7rem;height:1.7rem;border-radius:8px;font-size:.8rem!important}
.ls.compacte .reco-rang .bilan b{font-size:.92rem}
.reco-vue{display:inline-flex;border:1px solid var(--sz-bord-fort);border-radius:9px;overflow:hidden;margin-right:.3rem}
.reco-vue button{font:inherit;font-size:.78rem;font-weight:600;border:0;border-radius:0;background:transparent;color:var(--tx2);padding:.35rem .8rem;cursor:pointer;height:auto}
.reco-vue>button{background:transparent!important;box-shadow:none!important}
.reco-vue>button.on{background:var(--f-pill)!important;color:var(--tx)!important;box-shadow:inset 0 0 0 1px var(--sz-bord-fort)!important}
/* LA FENÊTRE DÉTACHÉE (regle:… / liaison:…) : le formulaire remplit la fenêtre, sans voile. */
body.forme .corps{padding:1rem 1.2rem;display:flex;flex-direction:column;min-height:0}
body.forme .voile{position:static;inset:auto;background:none;display:flex;align-items:stretch;justify-content:stretch;flex:1 1 auto;padding:0;min-height:0}
body.forme .boite{width:100%;max-width:none;max-height:none;flex:1 1 auto;box-shadow:none}
body.forme .carte{flex:0 0 auto;margin:0}
/* La liste enveloppée garde l'alignement de la tête (le .ls du socle ajoute ses marges). */
.ls.reco-ls{padding:0}
.reco-no{font-size:.95rem!important;color:var(--tx)!important}
.reco-ou{flex-direction:row!important;flex-wrap:wrap;gap:.3rem!important;align-items:center}
.reco-rang .gestes button[data-monter],.reco-rang .gestes button[data-descendre]{width:2.1rem;padding:0}
/* Les cases a cocher (gestes groupes, 2026-10-29) : les rangs sont des <div> en grille, pas un tableau. La case
   est la premiere colonne, dans un <span class="szk-c"> (le socle la reconnait a cette classe) ; la surbrillance
   du rang coche est posee ici (lotSurligner), le socle ne la pose que sur un <tr>. */
.reco-rang.lot{grid-template-columns:1.3rem minmax(0,1.5fr) minmax(0,1.2fr) 7rem 6.5rem auto}
.reco-rang .lot-c,.reco-sup .lot-c{display:flex;align-items:center;justify-content:center;align-self:stretch;cursor:pointer}
.reco-rang .lot-c{margin-right:-.7rem}
.reco-rang.coche{border-color:rgba(var(--or-rgb),.6);background:rgba(var(--or-rgb),.1)}
.reco-sup{border-radius:8px}
.reco-sup.coche{background:rgba(var(--or-rgb),.1)}
.lot-rang{flex:0 0 auto;display:flex;align-items:center;gap:.5rem;margin:0 0 .55rem}
.lot-rang .szk-barre{flex:1 1 auto;margin:0}
.lot-rang .lot-tout{flex:0 0 auto;display:flex;align-items:center;justify-content:center;width:1.3rem;
  margin-left:calc(.9rem + 1px);cursor:pointer}
`;

/**
 * Page complète de la fenêtre native « Recommandations ».
 * `onglet` = 'liaisons', 'stats' ou 'agencement' pour ouvrir dessus.
 * ⚠ Le garde-fou ne clique pas : sans ce paramètre, le générateur — celui qui
 * avait disparu — resterait invisible pour lui.
 */
function pageRecommandations(onglet) {
  /* (2026-11-22, sa demande : « des fenêtres détachées pour la création ») « regle:new », « regle:<id> »,
     « liaison:new », « liaison:<id> » : la fenêtre ne porte QUE le formulaire (fenetre:recoForme, main.js). */
  const forme = /^(regle|liaison):[\w-]{1,80}$/.test(String(onglet || '')) ? String(onglet) : '';
  const depart = forme ? (forme.indexOf('liaison:') === 0 ? 'liaisons' : 'regles')
    : (['liaisons', 'stats', 'agencement'].indexOf(String(onglet || '')) >= 0) ? String(onglet) : 'regles';
  return `${TETE()}
<title>${T("Recommandations — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.reco}</span><h1>${T("Recommandations")}</h1>
  <span class="sous" id="sous"></span></div>
<div class="corps" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}${JS_BORNER({'ag-nom':60})}${JS_BROUILLON()}
  var msg = document.getElementById('msg');
  var corps = document.getElementById('corps');
  var sous = document.getElementById('sous');

  var D = null;
  var STATS = null;
  var ONGLET = '${depart}';  // regles | liaisons | stats | agencement
  var FORME = '${forme}';    // '' (la fenêtre entière) | regle:… | liaison:… (fenêtre détachée)
  var COMPACT = true; try { COMPACT = localStorage.getItem('sz-reco-compact') !== '0'; } catch (e) {}
  /* Ouvre le formulaire dans SA fenêtre ; une coquille sans le verbe retombe sur le formulaire en place. */
  function ouvrirForme(cle, repli){
    if (P && typeof P.ouvrirRecoForme === 'function') { P.ouvrirRecoForme(cle); return; }
    repli();
  }
  function fermerForme(){ setTimeout(function(){ try { window.close(); } catch (e) {} }, 650); }
  /* ── GENERATEUR D AGENCEMENT (#33) ──────────────────────────────────────────
     ⚠ IL N ETAIT JOIGNABLE NULLE PART : cette fenetre affichait << Generateur
     d agencement : ecran Recommandations, fenetre principale >> en designant un
     ecran que la section ancrable a rendu inatteignable. Trouve par l audit #32.
     ⚠ LE LOOK RESTE DANS LA FENETRE jusqu a la publication. L ecran web
     reenregistrait a chaque clic sur un article, ce qui ecrivait des liaisons a
     moitie faites ; ici un seul appel pose les liaisons ET la regle. */
  var AGEN = null;           // reco:agencement — styles, categories, catalogue
  var STYLE = null;          // style choisi (filtre le catalogue)
  var LOOK = [];             // ids des articles retenus
  var CATF = 'all';          // filtre de categorie
  var ARME = '';
  var LIAISON = null;        // { id, nom, choisis:[] } en cours d'édition
  var REG_FORM = null;       // { mode:'creer' } | { mode:'editer', r } — formulaire de règle
  var QPROD = '';
  /* ⚠ CE QUI VIENT D ETRE AJOUTE (OU DEPLACE) DOIT SE VOIR. Les listes sont en
     pages, et le socle revient a la page 1 quand le nombre change : sans ce
     renvoi, une regle creee atterrirait sur une page qu on ne regarde pas.
     { id } | { nom } d une regle, ou { liaison } — lu une fois, au dessin suivant. */
  var VOIR = null;

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  /* Le bandeau de message : une seule regle, dans le socle (szDire) —
     tout verdict s efface seul apres cinq secondes, sauf ce qui se termine
     par des points de suspension, qui annonce un travail en cours. */
  function dire(t, cl, ci){ szDire(t, cl, ci); }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne donne pas accès aux recommandations.")}',
    indisponible:       '${T("L’administration n’est pas encore chargée dans la fenêtre principale.")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    introuvable:        '${T("Cet élément n’existe plus.")}',
    nom:                '${T("Le nom interne est requis.")}',
    titre:              '${T("Le titre affiché est requis.")}',
    bord:               '${T("Cette règle est déjà au bout de la liste.")}',
    echec:              '${T("L’opération a échoué.")}'
  };
  function expliquer(r){
    var m = r && r.motif;
    var t = MOTIFS[m] || ('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + esc(m || '?') + '.');
    if (r && r.detail) t += ' (' + esc(String(r.detail).slice(0, 140)) + ')';
    return t;
  }
  function appeler(op, args){
    var p;
    try { p = P.appeler.apply(P, [op].concat(args || [])); }
    catch (e) { return Promise.resolve({ ok: false, motif: 'pont_indisponible' }); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ ok: false, motif: 'pont_indisponible' });
    return p.then(function(r){ return r || { ok: false, motif: 'echec' }; })
            .catch(function(e){ return { ok: false, motif: 'echec' }; });
  }
  function vide(titre, detail){
    corps.innerHTML = '<div class="vide"><strong>' + esc(titre)
      + '</strong><div style="margin-top:.4rem">' + esc(detail || '') + '</div></div>';
  }

  /* Formulaire natif : créer / modifier une règle typée (op reco:creer /
     reco:editer). En édition, le TYPE n'est pas modifiable (comme le web). */
  function formulaireRegle(){
    var f = REG_FORM, creer = f.mode === 'creer', r = f.r || {};
    var sur = (r.surBrut && r.surBrut.length) ? r.surBrut : ['product'];
    var typeSel = creer
      ? '<label class="champ"><span class="lbl">${T("Type de règle")}</span><select class="t" id="reg-type">'
        + (D.types || []).map(function(ty){ return '<option value="' + esc(ty.v) + '">' + esc(ty.l) + '</option>'; }).join('')
        + '</select></label>'
      : '';
    /* ⚠ DEUX COLONNES (2026-10-04) : empiles sur toute la largeur, les quatre
       champs poussaient la liste des regles hors de vue (+102 px). */
    return '<div class="carte"><h2>' + (creer ? '${T("Nouvelle règle")}' : '${T("Modifier la règle")}') + '</h2>'
      + '<div class="reg-grille"><label class="champ"><span class="lbl">${T("Nom interne *")}</span><input class="t" id="reg-nom" placeholder="${T("Ex : Accessoires tendance")}" value="' + esc(creer ? '' : (r.nom || '')) + '"></label>'
      + typeSel
      + '<label class="champ"><span class="lbl">${T("Titre affiché *")}</span><input class="t" id="reg-titre" placeholder="${T("Ex : Vous aimerez aussi")}" value="' + esc(creer ? '' : (r.titre || '')) + '"></label>'
      + '<label class="champ"><span class="lbl">${T("Sous-titre (optionnel)")}</span><input class="t" id="reg-sous" placeholder="${T("Description courte")}" value="' + esc(creer ? '' : (r.soustitre || '')) + '"></label>'
      + '<label class="champ"><span class="lbl">${T("Articles max (1 à 16)")}</span><input class="t" type="number" id="reg-max" min="1" max="16" value="' + esc(creer ? '4' : String(r.max || 4)) + '" ></label>'
      + '<div class="champ"><span class="lbl">${T("Afficher sur")}</span>'
      + '<div class="styles">'
      + '<label class="case"><input type="checkbox" id="reg-on-product"' + (sur.indexOf('product') >= 0 ? ' checked' : '') + '> ${T("Fiche produit")}</label>'
      + '<label class="case"><input type="checkbox" id="reg-on-cart"' + (sur.indexOf('cart') >= 0 ? ' checked' : '') + '> ${T("Panier")}</label>'
      + '<label class="case"><input type="checkbox" id="reg-on-home"' + (sur.indexOf('home') >= 0 ? ' checked' : '') + '> ${T("Accueil")}</label>'
      + '</div></div></div>'
      + '<div class="pied-boite"><button class="mini" id="reg-annuler">${T("Annuler")}</button> '
      + '<button class="mini prim" id="reg-ok">' + (creer ? '${T("Créer la règle")}' : '${T("Enregistrer")}') + '</button></div>'
      + '</div>';
  }

  function soumettreRegle(){
    if (!REG_FORM) return;
    var creer = REG_FORM.mode === 'creer';
    var g = function(id){ var e = document.getElementById(id); return e ? e.value : ''; };
    var ck = function(id){ var e = document.getElementById(id); return !!(e && e.checked); };
    if (!g('reg-nom').trim())   { dire('${T("Le nom interne est requis.")}', 'err'); return; }
    if (!g('reg-titre').trim()) { dire('${T("Le titre affiché est requis.")}', 'err'); return; }
    var on = [];
    if (ck('reg-on-product')) on.push('product');
    if (ck('reg-on-cart'))    on.push('cart');
    if (ck('reg-on-home'))     on.push('home');
    var payload = { name: g('reg-nom'), title: g('reg-titre'), subtitle: g('reg-sous'), max: g('reg-max'), on: on };
    var btn = document.getElementById('reg-ok'); if (btn) btn.disabled = true;
    dire(creer ? '${T("Création…")}' : '${T("Enregistrement…")}');
    if (creer) {
      payload.type = g('reg-type');
      appeler('reco:creer', [payload]).then(function(r){
        if (!r || !r.ok) { if (btn) btn.disabled = false; dire('${T("Échec :")} ' + expliquer(r), 'err'); return; }
        /* ⚠ LE BROUILLON MEURT ICI, et seulement ici : le garder ferait
           concurrence a la fiche enregistree sans qu on sache laquelle fait foi. */
        szBrouillonJeter(); dire('${T("Règle «")} ' + (r.nom || '') + ' ${T("» créée.")}', 'bon');
        if (FORME) { fermerForme(); return; }
        REG_FORM = null; VOIR = { nom: r.nom || payload.name }; charger();
      });
    } else {
      var REG_ID = REG_FORM.r.id;   // le formulaire est ferme a la reponse : on garde l id
      appeler('reco:editer', [REG_ID, payload]).then(function(r){
        if (!r || !r.ok) { if (btn) btn.disabled = false; dire('${T("Échec :")} ' + expliquer(r), 'err'); return; }
        szBrouillonJeter(); dire('${T("Règle mise à jour.")}', 'bon');
        if (FORME) { fermerForme(); return; }
        REG_FORM = null; VOIR = { id: REG_ID }; charger();
      });
    }
  }

  /* LES GESTES GROUPES (2026-10-29, sa demande : cases toujours visibles). Activer, Desactiver (reco:basculer
     prend l ETAT VOULU : chaque geste ne vise que les regles dans l etat inverse), Supprimer (une regle par
     defaut est mise de cote et se restaure, une regle creee est detruite — la confirmation compte les deux),
     Restaurer (les regles par defaut retirees, cochees dans leur carte). Pas de deplacement en lot : l ordre
     se regle une regle a la fois.
     ⚠ Les cases n apparaissent qu a qui peut modifier : en consultation seule, aucun geste n existe.
     ⚠ << Tout cocher >> = ce qu on VOIT : lignes() ne rend que les rangs affiches (la page mesuree) et les
     regles retirees. */
  var CK = szCoches({
    zone: corps, barre: 'k-barre',
    lignes: function(){ return (D && ONGLET === 'regles' && lotOn()) ? lotVisibles(lotToutes()) : []; },
    contexte: function(){ return ONGLET; },
    id: function(r){ return r.id; },
    nom: function(r){ return r.nom || r.id; },
    fiche: function(r){ return Object.assign({}, r); },
    compte: ['${T("{0} règle sélectionnée")}', '${T("{0} règles sélectionnées")}'],
    actions: [
      { cle: 'activer', libelle: '${T("Activer")}', prim: true, cache: function(){ return !lotOn(); },
        pour: function(f){ return !f.supprimee && !f.active; } },
      { cle: 'desactiver', libelle: '${T("Désactiver")}', cache: function(){ return !lotOn(); },
        pour: function(f){ return !f.supprimee && !!f.active; } },
      { cle: 'restaurer', libelle: '${T("Restaurer")}', cache: function(){ return !lotOn() || !(D.supprimees || []).length; },
        pour: function(f){ return !!f.supprimee; } },
      { cle: 'supprimer', libelle: '${T("Supprimer")}', danger: true, cache: function(){ return !lotOn(); },
        pour: function(f){ return !f.supprimee; } }
    ],
    geste: function(cle, ids, tous){ return lotGeste(cle, ids, tous); }
  });
  function lotOn(){ return !!(D && D.peutModifier); }
  function lotToutes(){
    var R = (D.regles || []).map(function(r){ return Object.assign({}, r, { supprimee: false }); });
    var vus = {}; R.forEach(function(r){ vus[r.id] = 1; });
    return R.concat((D.supprimees || []).filter(function(s){ return !vus[s.id]; })
      .map(function(s){ return Object.assign({}, s, { supprimee: true, pardefaut: true }); }));
  }
  function lotVisibles(L){
    var V = L.filter(function(r){ var c = corps.querySelector('[data-szk="' + String(r.id).replace(/"/g, '') + '"]');
      return !!(c && c.getClientRects && c.getClientRects().length); });
    return V.length ? V : L;
  }
  function lotCase(h){ return String(h).replace('<td', '<span').replace('<th', '<span').replace('</td>', '</span>').replace('</th>', '</span>'); }
  function lotSurligner(){
    corps.querySelectorAll('.reco-rang [data-szk], .reco-sup [data-szk]').forEach(function(c){
      var l = c.closest('.reco-rang, .reco-sup'); if (l) l.classList.toggle('coche', !!c.checked); });
  }
  function lotFiche(id){ return CK.fiches()[id] || {}; }
  function lotNom(id){ return lotFiche(id).nom || id; }
  function lotMotif(r){ return (r && r.detail) ? String(r.detail) : expliquer(r); }
  function lotEcartes(ids, tous){
    var n = tous.length - ids.length;
    return n ? ' ' + szPl(n, '${T("{0} autre règle sélectionnée ne s’y prête pas : elle ne change pas.")}', '${T("{0} autres règles sélectionnées ne s’y prêtent pas : elles ne changent pas.")}').split('{0}').join(n) : '';
  }
  function lotGeste(cle, ids, tous){
    if (!ids.length) return;
    var n = ids.length, o, faire, titre, fait;
    var details = ids.slice(0, 8).map(function(id){ var f = lotFiche(id);
      return [f.nom || id, (f.typeLibelle || '') + (f.pardefaut ? ' · ${T("par défaut")}' : '')]; });
    if (cle === 'activer' || cle === 'desactiver') {
      var on = cle === 'activer';
      faire = function(id){ return appeler('reco:basculer', [id, on]); };
      titre = on ? '${T("Activation des règles")}' : '${T("Désactivation des règles")}';
      fait = function(k){ return (on ? szPl(k, '${T("{0} règle activée.")}', '${T("{0} règles activées.")}')
        : szPl(k, '${T("{0} règle désactivée.")}', '${T("{0} règles désactivées.")}')).split('{0}').join(k); };
      o = { prudent: true, titre: on ? '${T("Activer les règles")}' : '${T("Désactiver les règles")}',
        texte: (on
          ? szPl(n, '${T("{0} règle sera activée : ses recommandations paraîtront sur la boutique.")}', '${T("{0} règles seront activées : leurs recommandations paraîtront sur la boutique.")}')
          : szPl(n, '${T("{0} règle sera désactivée : ses recommandations ne paraîtront plus sur la boutique, jusqu’à ce qu’elle soit réactivée.")}', '${T("{0} règles seront désactivées : leurs recommandations ne paraîtront plus sur la boutique, jusqu’à ce qu’elles soient réactivées.")}')).split('{0}').join(n) + lotEcartes(ids, tous),
        oui: (on ? szPl(n, '${T("Activer {0} règle")}', '${T("Activer {0} règles")}') : szPl(n, '${T("Désactiver {0} règle")}', '${T("Désactiver {0} règles")}')).split('{0}').join(n) };
    } else if (cle === 'restaurer') {
      faire = function(id){ return appeler('reco:restaurer', [id]); };
      titre = '${T("Restauration des règles")}';
      fait = function(k){ return szPl(k, '${T("{0} règle remise en service.")}', '${T("{0} règles remises en service.")}').split('{0}').join(k); };
      o = { prudent: true, titre: '${T("Restaurer les règles par défaut")}',
        texte: szPl(n, '${T("{0} règle par défaut sera remise en service.")}', '${T("{0} règles par défaut seront remises en service.")}').split('{0}').join(n) + lotEcartes(ids, tous),
        oui: szPl(n, '${T("Restaurer {0} règle")}', '${T("Restaurer {0} règles")}').split('{0}').join(n) };
    } else {
      /* Une regle par defaut est MISE DE COTE (restaurable) ; une regle creee est DETRUITE. La boite compte
         les deux, et ne prend le ton << danger >> que si quelque chose sera vraiment detruit — comme le bouton
         de la ligne. */
      var nDef = ids.filter(function(id){ return !!lotFiche(id).pardefaut; }).length, nPerso = n - nDef;
      var tx = [];
      if (nPerso) tx.push(szPl(nPerso, '${T("{0} règle sera supprimée définitivement. Cette action est irréversible.")}', '${T("{0} règles seront supprimées définitivement. Cette action est irréversible.")}').split('{0}').join(nPerso));
      if (nDef) tx.push(szPl(nDef, '${T("{0} règle par défaut sera retirée des recommandations ; vous pourrez la restaurer ultérieurement.")}', '${T("{0} règles par défaut seront retirées des recommandations ; vous pourrez les restaurer ultérieurement.")}').split('{0}').join(nDef));
      faire = function(id){ return appeler('reco:supprimer', [id, !!lotFiche(id).pardefaut]); };
      titre = '${T("Suppression des règles")}';
      fait = function(k){ return szPl(k, '${T("{0} règle supprimée.")}', '${T("{0} règles supprimées.")}').split('{0}').join(k); };
      o = { titre: '${T("Supprimer les règles")}', texte: tx.join(' ') + lotEcartes(ids, tous),
        oui: szPl(n, '${T("Supprimer {0} règle")}', '${T("Supprimer {0} règles")}').split('{0}').join(n) };
      if (nPerso) o.danger = true; else o.prudent = true;
    }
    o.details = details;
    return szConfirmer(o).then(function(oui){
      if (!oui) return;
      ARME = '';
      if (cle === 'supprimer' && REG_FORM && REG_FORM.r && ids.indexOf(REG_FORM.r.id) >= 0) REG_FORM = null;
      return szLotDerouler({ titre: titre, ids: ids, nom: lotNom, motif: lotMotif, faire: faire, fait: fait })
        .then(function(){ CK.vider(); charger(); });
    });
  }

  function vueRegles(){
    var h = '';
    if (REG_FORM) h += formulaireRegle();
    /* ══ REFAITE (2026-10-15, lot E de la refonte du marketing) : la note d ordre en une ligne, puis un
       RANG aere par regle — son numero d ordre en tete (c est lui qui decide ce que le client voit en
       premier). « + Nouvelle regle » est monte dans la tete. Crochets gardes : data-monter,
       data-descendre, data-basculer, data-editer, data-suppr, data-defaut, data-restaurer. */
    h += '<div class="ls-note">${T("Une règle plus haute passe avant :")} '
      + '${T("c’est elle que le client voit en premier sur une fiche.")}</div>';
    h += '<div class="ls-liste sz-pagee">';
    if (lotOn() && ((D.regles || []).length || (D.supprimees || []).length))
      h += '<div class="lot-rang">' + lotCase(CK.th()).replace('class="c szk-c"', 'class="szk-c lot-tout"') + '<span class="lot-lib">${T("Tout sélectionner")}</span>' + CK.barre() + '</div>';
    if (!(D.regles || []).length) {
      h += '<div class="ls-vide">${T("Aucune règle pour l’instant")}'
        + (D.peutModifier ? ' ${T("— utilisez « + Nouvelle règle » ci-dessus pour en créer une.")}' : '.') + '</div>';
    } else {
      h += '<div data-pages="reco-regles">' + D.regles.map(function(r, i){
        var gestes = '';
        if (D.peutModifier) {
          gestes = '<button class="mini geste" data-monter="' + esc(r.id) + '"'
            + (r.premiere ? ' disabled' : '') + ' title="${T("Monter")}">&#9650;</button>'
            + '<button class="mini geste" data-descendre="' + esc(r.id) + '"'
            + (r.derniere ? ' disabled' : '') + ' title="${T("Descendre")}">&#9660;</button>'
            + '<button class="mini geste" data-basculer="' + esc(r.id) + '" data-actif="'
            + (r.active ? '0' : '1') + '">' + (r.active ? '${T("Désactiver")}' : '${T("Activer")}') + '</button>'
            + '<button class="mini geste" data-editer="' + esc(r.id) + '">${T("Modifier")}</button>'
            + '<button class="mini geste danger" data-suppr="' + esc(r.id) + '" data-defaut="'
            + (r.pardefaut ? '1' : '0') + '">' + '${T("Supprimer")}' + '</button>';
        }
        return '<div data-ctx-ligne class="ls-rang reco-rang' + (r.active ? '' : ' eteint') + (lotOn() ? ' lot' : '') + CK.classe(r) + '">'
          + (lotOn() ? lotCase(CK.td(r)).replace('class="c szk-c"', 'class="szk-c lot-c"') : '')
          + '<div class="qui"><span class="bico reco-no" aria-hidden="true">' + (i + 1) + '</span>'
          + '<div class="tx"><b class="reco-nom">' + esc(r.nom) + '</b><span>' + esc(r.typeLibelle)
          + (r.pardefaut ? ' · ${T("par défaut")}' : '') + '</span></div></div>'
          + '<div class="ou reco-ou">' + (r.ou.length
              ? r.ou.map(function(x){ return '<span class="rf-pill bleu">' + esc(x) + '</span>'; }).join('')
              : '<span>—</span>') + '</div>'
          + '<div class="bilan"><b>' + (r.max || '—') + '</b><span>${T("articles au plus")}</span></div>'
          + '<div class="etat"><span class="rf-pill ' + (r.active ? 'vert' : '') + '">'
          + (r.active ? '${T("Active")}' : '${T("Inactive")}') + '</span></div>'
          + '<div class="gestes">' + gestes + '</div></div>';
      }).join('') + '</div>';
    }
    h += '</div>';

    /* Les regles par defaut RETIREES : sans cette liste on les croirait
       perdues, alors qu elles se restaurent d un clic. */
    if ((D.supprimees || []).length) {
      h += '<div class="carte"><h2>${T("Règles par défaut retirées")}</h2>'
        + '<div class="dt" style="margin-bottom:.4rem">${T("Elles ne sont pas détruites :")} '
        + '${T("vous pouvez les remettre en service.")}</div>'
        + D.supprimees.map(function(s){
            return '<div class="reco-sup' + CK.classe(s) + '" style="display:flex;align-items:center;gap:.5rem;padding:.25rem 0">'
              + (lotOn() ? lotCase(CK.td(s)).replace('class="c szk-c"', 'class="szk-c lot-c"') : '')
              + '<strong>' + esc(s.nom) + '</strong>'
              + '<span class="dt">' + esc(s.typeLibelle) + '</span>'
              + (D.peutModifier
                  ? '<button class="mini geste" style="margin-left:auto" data-restaurer="' + esc(s.id) + '">${T("Restaurer")}</button>'
                  : '') + '</div>';
          }).join('')
        + '</div>';
    }
    return h;
  }

  function vueLiaisons(){
    var ls = D.liaisons || [];
    var h = '<div class="barreoutils">'
      + (D.peutModifier ? '<button class="mini prim" id="rc-lier">${T("Associer des produits")}</button>' : '')
      + '<div class="droite">'
      + (D.peutModifier && ls.length
          ? '<button class="mini danger" id="rc-vider">'
            + '${T("Tout effacer")}' + '</button>' : '')
      + '<span>' + ls.length + '${T(" produit")}' + (ls.length > 1 ? '${T("s liés")}' : '${T(" lié")}') + '</span></div></div>';
    /* (2026-11-22, refonte : « meilleur visuel, des listes compactes ») Une liaison = un RANG : le produit source, ses
       articles liés en pastilles (quatre au plus, le reste en « +n »), le geste. En pages mesurées. */
    h += '<div class="ls-liste sz-pagee">';
    if (!ls.length) {
      h += '<div class="ls-vide">${T("Aucune liaison manuelle.")} ${T("Les recommandations automatiques s’appliquent seules.")}</div>';
    } else {
      h += '<div data-pages="reco-liaisons">' + ls.map(function(l){
        var lies = l.lies || [];
        return '<div data-ctx-ligne class="ls-rang reco-li" data-liaison="' + esc(l.id) + '">'
          + '<div class="qui"><span class="bico" aria-hidden="true">' + esc(String(l.nom || '?').slice(0, 2).toUpperCase()) + '</span>'
          + '<div class="tx"><b>' + esc(l.nom) + '</b><span>' + lies.length + ' '
          + (lies.length > 1 ? '${T("articles liés")}' : '${T("article lié")}') + '</span></div></div>'
          + '<div class="ou reco-ou">' + lies.slice(0, 4).map(function(x){ return '<span class="rf-pill">' + esc(x.nom) + '</span>'; }).join('')
          + (lies.length > 4 ? '<span class="rf-pill">+' + (lies.length - 4) + '</span>' : '') + '</div>'
          + '<div class="gestes">' + (D.peutModifier ? '<button class="mini geste" data-modifier-liaison="' + esc(l.id) + '">${T("Modifier")}</button>' : '') + '</div></div>';
      }).join('') + '</div>';
    }
    h += '</div>';
    return h;
  }

  function vueStats(){
    if (!STATS) return '<div class="vide charge">${T("Chargement des statistiques…")}</div>';
    var max = 0;
    (STATS.regles || []).forEach(function(r){ if (r.couverture > max) max = r.couverture; });
    // Les deux tableaux en PAGES mesurees : chacun prend la moitie de la hauteur qui reste.
    var h = '<div class="carte sz-pagee"><h2>${T("Couverture des règles")}</h2>';
    if (!(STATS.regles || []).length) {
      h += '<div class="vide">${T("Aucune règle.")}</div>';
    } else {
      h += '<div data-pages="reco-stats-regles"><table><thead><tr><th>${T("Règle")}</th><th>${T("État")}</th><th class="num">${T("Articles couverts")}</th>'
        + '<th style="width:40%"></th></tr></thead><tbody>'
        + STATS.regles.map(function(r){
            var pc = max ? Math.round(r.couverture / max * 100) : 0;
            return '<tr><td>' + esc(r.nom) + '</td>'
              + '<td><span class="rf-pill ' + (r.active ? 'vert' : '') + '">'
              + (r.active ? '${T("Active")}' : '${T("Inactive")}') + '</span></td>'
              + '<td class="num">' + r.couverture + '</td>'
              + '<td><div class="jauge"><i style="width:' + pc + '%"></i></div></td></tr>';
          }).join('')
        + '</tbody></table></div>';
    }
    h += '</div>';

    h += '<div class="carte sz-pagee"><h2>${T("Articles les plus demandés")}</h2>';
    if (!(STATS.populaires || []).length) {
      h += '<div class="vide">${T("Pas encore assez de commandes pour en tirer un classement.")}</div>';
    } else {
      h += '<div data-pages="reco-stats-populaires"><table><thead><tr><th></th><th>${T("Article")}</th><th class="num">${T("Score")}</th></tr></thead><tbody>'
        + STATS.populaires.map(function(p, i){
            return '<tr><td class="rang">' + (i + 1) + '</td><td>' + esc(p.nom) + '</td>'
              + '<td class="num">' + p.score + '</td></tr>';
          }).join('')
        + '</tbody></table></div>';
    }
    h += '</div>';
    return h;
  }

  var QSRC = '', MINU_SRC = null, MINU_PROD = null;
  function listeSources(tout){
    var q = QSRC.trim().toLowerCase();
    if (!q) return '<div class="dt">${T("Tapez quelques lettres du nom ou du SKU.")}</div>';
    var l = [];
    for (var i = 0; i < tout.length && l.length < 20; i++) {
      var p = tout[i];
      if ((String(p.nom) + ' ' + String(p.sku)).toLowerCase().indexOf(q) !== -1) l.push(p);
    }
    if (!l.length) return '<div class="dt">${T("Aucun produit ne correspond.")}</div>';
    return l.map(function(p){
      return '<button type="button" class="mini" data-src="' + esc(p.id) + '">' + esc(p.nom)
        + ' <span class="sku">' + esc(p.sku || '') + '</span></button>';
    }).join('');
  }
  function boiteLiaison(){
    var L = LIAISON;
    if (!L) return '';
    var q = QPROD.trim().toLowerCase();
    var tout = D.catalogue || [];
    /* (lot VOLUME) un ensemble, pas indexOf dans la boucle : 10 000 produits x 200 choisis = 2 M comparaisons. */
    var pris = {}; L.choisis.forEach(function(id){ pris[id] = 1; });
    var choisis = tout.filter(function(p){ return pris[p.id] === 1; });
    var reste = tout.filter(function(p){
      if (p.id === L.id || pris[p.id] === 1) return false;
      if (!q) return true;
      return (String(p.nom) + ' ' + String(p.sku)).toLowerCase().indexOf(q) !== -1;
    });
    var vus = choisis.concat(q ? reste.slice(0, 120) : reste.slice(0, 40));

    return '<div class="voile" id="rc-voile"><div class="boite">'
      + '<h3>' + (L.nom ? '${T("Articles liés à «")} ' + esc(L.nom) + ' »' : '${T("Associer des produits")}') + '</h3>'
      /* (2026-10-19, audit — lot VOLUME) LE PRODUIT SOURCE SE CHERCHE, IL NE SE DEROULE PLUS. Le <select> portait
         TOUT le catalogue (10 000 <option> reconstruites a chaque frappe dans la boite) : une recherche, et les
         20 premiers qui correspondent, suffisent a trouver un produit. */
      + (L.id ? '' : '<div class="ch" style="margin-bottom:.5rem">'
          + '<input type="search" id="rc-qsrc" aria-label="${T("Produit source")}" placeholder="${T("Produit source : chercher un nom ou un SKU…")}" value="' + esc(QSRC) + '">'
          + '<div class="choix" id="rc-src-liste">' + listeSources(tout) + '</div></div>')
      + '<input aria-label="${T("Chercher un nom ou un SKU")}" type="search" id="rc-qprod" placeholder="${T("Chercher un nom ou un SKU…")}" value="' + esc(QPROD) + '" style="margin-bottom:.4rem">'
      // Les articles en PAGES mesurees (la boite ne defile plus) ; cocher ne redessine rien.
      + '<div class="choix" id="rc-choix" data-pages="reco-choix">'
      + (vus.length ? vus.map(function(p){
          return '<label><input type="checkbox" class="rc-p" value="' + esc(p.id) + '"'
            + (L.choisis.indexOf(p.id) >= 0 ? ' checked' : '') + '> ' + esc(p.nom)
            + '<span class="sku">' + esc(p.sku || '') + '</span></label>';
        }).join('') : '<div class="dt">${T("Aucun produit ne correspond.")}</div>')
      + '</div>'
      + '<div class="dt" style="margin-top:.35rem" id="rc-cpt">' + L.choisis.length
      + '${T(" article")}' + (L.choisis.length > 1 ? '${T("s choisis")}' : '${T(" choisi")}') + '</div>'
      + '<div class="pied-boite"><button class="mini" id="rc-annuler">${T("Annuler")}</button>'
      + '<button class="mini prim" id="rc-enr">${T("Enregistrer")}</button></div>'
      + '</div></div>';
  }

  function dessiner(){
    if (!D) { corps.innerHTML = '<div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div>'; return; }
    if (sous) sous.textContent = D.peutModifier ? '' : '${T("consultation seulement")}';
    if (FORME) {
      document.body.classList.add('forme');
      // La fenêtre EST le formulaire : pas de bouton « Plein écran » sur la boîte (socle).
      document.documentElement.setAttribute('data-sans-plein', '1');
      corps.innerHTML = REG_FORM ? formulaireRegle() : LIAISON ? boiteLiaison()
        : '<div class="vide">${T("Cet élément n’existe plus.")}</div>';
      brancher();
      return;
    }

    /* ══ LA TETE REFAITE (2026-10-15, lot E) : les onglets en boutons a choix — le mot seul, sans compte
       (le generateur garde le sien : c est la selection en cours, pas un compte de liste). HORS de
       .onglets : le socle y peint l onglet courant en pastille doree. */
    var og = function(v, lib){
      return '<button type="button" class="' + (ONGLET === v ? 'on' : '') + '" data-onglet="' + v + '">' + lib + '</button>';
    };
    var h = '<div class="ls-tete"><div class="ed-seg ls-onglets">'
      + og('regles', '${T("Règles")}') + og('liaisons', '${T("Liaisons manuelles")}') + og('stats', '${T("Statistiques")}')
      + og('agencement', '${T("Générateur d’agencement")}' + (LOOK.length ? ' <span class="n hi">' + LOOK.length + '</span>' : ''))
      + '</div><div class="droite">'
      + ((ONGLET === 'regles' || ONGLET === 'liaisons')
          ? '<span class="reco-vue" role="group" aria-label="${T("Affichage")}"><button type="button" data-recovue="detail" class="' + (COMPACT ? '' : 'on') + '">${T("Détaillé")}</button>'
            + '<button type="button" data-recovue="compact" class="' + (COMPACT ? 'on' : '') + '">${T("Compact")}</button></span>' : '')
      + (ONGLET === 'regles' && D.peutModifier && !REG_FORM ? '<button class="ed-bt fort" id="reg-nouvelle">${T("+ Nouvelle règle")}</button>' : '')
      + '</div></div>';

    var corpsOnglet = ONGLET === 'liaisons' ? vueLiaisons()
       : ONGLET === 'stats' ? vueStats()
       : ONGLET === 'agencement' ? vueAgencement()
       : vueRegles();
    h += (ONGLET === 'regles' || ONGLET === 'liaisons') ? '<div class="ls reco-ls' + (COMPACT ? ' compacte' : '') + '">' + corpsOnglet + '</div>' : corpsOnglet;
    if (LIAISON) h += boiteLiaison();
    corps.innerHTML = h;
    CK.apres(); lotSurligner();
    brancher();
    if (VOIR) { var v = VOIR; VOIR = null; montrerNouveau(trouverVoir(v)); }
  }

  // La ligne a montrer : par l id (geste de la ligne), par le nom (regle neuve), ou la liaison.
  function trouverVoir(v){
    if (v.liaison) return corps.querySelector('[data-liaison="' + String(v.liaison).replace(/"/g, '') + '"]');
    var rangs = corps.querySelectorAll('[data-pages="reco-regles"] > .ls-rang'), trouve = null;
    for (var i = 0; i < rangs.length; i++) {
      var tr = rangs[i];
      if (v.id && tr.querySelector('[data-editer="' + String(v.id).replace(/"/g, '') + '"]')) return tr;
      var n = tr.querySelector('.reco-nom');
      if (v.nom && n && n.firstChild && String(n.firstChild.textContent).trim() === String(v.nom).trim()) trouve = tr;
    }
    return trouve;
  }

  /* L element neuf : on pagine tout de suite, on repart de la premiere page, puis on
     avance (borne) jusqu a ce qu il paraisse. */
  function montrerNouveau(el){
    if (!el || typeof szPagesAjuster !== 'function') return;
    var c = el.closest('[data-pages]'); if (!c) return;
    var it = el; while (it.parentNode && it.parentNode !== c && it.parentNode.tagName !== 'TBODY') it = it.parentNode;
    try { szPagesAjuster(c); } catch (e) { return; }
    if (it.style.display !== 'none') return;
    var bouton = function(sens){
      var p = c.nextElementSibling;
      var b = (p && p.classList.contains('sz-pages')) ? p.querySelector('[data-szpg="' + sens + '"]') : null;
      return (b && !b.disabled) ? b : null;
    };
    var b0;
    for (var m = 0; m < 200 && (b0 = bouton('-1')); m++) b0.click();
    for (var n = 0; n < 200 && it.style.display === 'none'; n++) {
      var b1 = bouton('1');
      if (!b1) break;
      b1.click();
    }
  }

  function brancherSources(){
    [].forEach.call(document.querySelectorAll('[data-src]'), function(b){
      b.onclick = function(){
        var id = b.getAttribute('data-src');
        var p = (D.catalogue || []).filter(function(x){ return x.id === id; })[0];
        var l = (D.liaisons || []).filter(function(x){ return x.id === id; })[0];
        LIAISON = { id: id, nom: (p && p.nom) || '',
                    choisis: l ? l.lies.map(function(x){ return x.id; }) : [] };
        QSRC = '';
        dessiner();
      };
    });
  }
  function brancher(){
    var bl = document.getElementById('rc-lier');
    if (bl) bl.onclick = function(){ ouvrirForme('liaison:new', function(){ LIAISON = { id: '', nom: '', choisis: [] }; QPROD = ''; dessiner(); }); };
    var ba = document.getElementById('rc-annuler');
    if (ba) ba.onclick = function(){ if (FORME) { try { window.close(); } catch (e) {} return; } LIAISON = null; dessiner(); };
    var vo = document.getElementById('rc-voile');

    var qs = document.getElementById('rc-qsrc');
    /* Temporisee (250 ms) : on ne cherche qu une fois la frappe posee, et on ne redessine QUE la liste. */
    if (qs) qs.oninput = function(){
      QSRC = qs.value;
      clearTimeout(MINU_SRC);
      MINU_SRC = setTimeout(function(){
        var z = document.getElementById('rc-src-liste');
        if (z) { z.innerHTML = listeSources(D.catalogue || []); brancherSources(); }
      }, 250);
    };
    brancherSources();

    var qp = document.getElementById('rc-qprod');
    if (qp) qp.oninput = function(){
      QPROD = qp.value;
      /* (lot VOLUME) TEMPORISEE, 250 ms : chaque frappe refiltrait 10 000 produits et redessinait la boite. */
      clearTimeout(MINU_PROD);
      MINU_PROD = setTimeout(function(){
        var z = document.getElementById('rc-choix');
        if (!z) return;
        // On ne redessine QUE la liste : le champ garde le curseur.
        var q1 = document.getElementById('rc-qprod');
        var deb = q1 ? q1.selectionStart : 0, fin = q1 ? q1.selectionEnd : 0;
        dessiner();
        var q2 = document.getElementById('rc-qprod');
        if (q2) { q2.focus({ preventScroll: true }); try { q2.setSelectionRange(deb, fin); } catch (e) {} }
      }, 250);
    };

    [].forEach.call(document.querySelectorAll('.rc-p'), function(cb){
      cb.onchange = function(){
        if (!LIAISON) return;
        var i = LIAISON.choisis.indexOf(cb.value);
        if (cb.checked && i < 0) LIAISON.choisis.push(cb.value);
        if (!cb.checked && i >= 0) LIAISON.choisis.splice(i, 1);
        var c = document.getElementById('rc-cpt');
        if (c) c.textContent = LIAISON.choisis.length + '${T(" article")}'
          + (LIAISON.choisis.length > 1 ? '${T("s choisis")}' : '${T(" choisi")}');
      };
    });

    var be = document.getElementById('rc-enr');
    if (be) be.onclick = function(){
      if (!LIAISON || !LIAISON.id) { dire('${T("Choisissez d’abord le produit source.")}', 'err'); return; }
      be.disabled = true;
      var idLie = LIAISON.id;
      appeler('reco:liaisons', [LIAISON.id, LIAISON.choisis]).then(function(r){
        be.disabled = false;
        if (!r.ok) { dire(expliquer(r), 'err'); return; }
        if (FORME) {
          dire(r.nb ? ('« ' + r.nom + ' » : ' + r.nb + '${T(" article")}' + (r.nb > 1 ? '${T("s liés.")}' : '${T(" lié.")}')) : ('${T("Liaisons de «")} ' + r.nom + ' ${T("» retirées.")}'), 'bon');
          fermerForme(); return;
        }
        LIAISON = null;
        VOIR = { liaison: idLie };
        dire(r.nb ? ('« ' + r.nom + ' » : ' + r.nb + '${T(" article")}' + (r.nb > 1 ? '${T("s liés.")}' : '${T(" lié.")}'))
                  : ('${T("Liaisons de «")} ' + r.nom + ' ${T("» retirées.")}'), 'bon');
        charger();
      });
    };

    var bv = document.getElementById('rc-vider');
    if (bv) bv.onclick = function(){
      if (ARME !== '__liaisons') {
        szConfirmer({ danger: true, titre: '${T("Effacer toutes les liaisons")}',
          texte: '${T("Toutes les associations de produits faites manuellement seront supprimées définitivement. Les recommandations automatiques continueront de s’appliquer. Cette action est irréversible.")}',
          details: [['${T("Produits liés")}', szNombre((D.liaisons || []).length, 0)]],
          oui: '${T("Effacer les liaisons")}' }).then(function(ok){ if (ok) { ARME = '__liaisons'; bv.onclick(); } });
        return;
      }
      ARME = '';
      appeler('reco:viderLiaisons', []).then(function(r){
        if (!r.ok) { dire(expliquer(r), 'err'); dessiner(); return; }
        dire(r.efface + '${T(" liaison")}' + (r.efface > 1 ? '${T("s effacées")}' : '${T(" effacée")}') + '.', 'bon');
        charger();
      });
    };
  }

  corps.addEventListener('click', function(ev){
    var t = ev.target;
    if (!t || !t.closest || t.closest('.boite')) return;
    if (CK.clic(ev)) { lotSurligner(); return; }   // une case, << tout cocher >> ou la barre d actions

    var rv = t.closest('[data-recovue]');
    if (rv) { COMPACT = rv.getAttribute('data-recovue') === 'compact'; try { localStorage.setItem('sz-reco-compact', COMPACT ? '1' : '0'); } catch (e) {} dessiner(); return; }

    var og = t.closest('[data-onglet]');
    if (og) {
      ONGLET = og.getAttribute('data-onglet'); ARME = '';
      if (ONGLET === 'stats' && !STATS) { chargerStats(); return; }
      if (ONGLET === 'agencement' && !AGEN) { chargerAgencement(); dessiner(); return; }
      dessiner();
      return;
    }

    var st = t.closest('[data-style]');
    if (st) {
      var v = st.getAttribute('data-style');
      /* Recliquer le style actif le retire : c est le geste qu on cherche
         quand on s est trompe, et il evite un bouton de plus. */
      STYLE = (STYLE === v) ? null : v;
      CATF = 'all'; AGEN = null; dessiner(); chargerAgencement();
      return;
    }
    var cf = t.closest('[data-catf]');
    if (cf) { CATF = cf.getAttribute('data-catf'); dessiner(); return; }
    var lk = t.closest('[data-look]');
    if (lk) {
      var id = lk.getAttribute('data-look');
      var k = LOOK.indexOf(id);
      if (k >= 0) LOOK.splice(k, 1); else LOOK.push(id);
      dessiner();
      return;
    }
    if (t.closest('#ag-reinit')) { STYLE = null; LOOK = []; CATF = 'all'; AGEN = null; dessiner(); chargerAgencement(); return; }
    if (t.closest('#ag-publier')) { publierAgencement(); return; }

    /* ⚠ << dessiner() >> D ABORD, << szBrouillonProposer() >> ENSUITE : la boite de reprise
       remplit des champs, et ces champs n existent qu apres le dessin. */
    if (t.closest('#reg-nouvelle')) { ouvrirForme('regle:new', function(){ REG_FORM = { mode: 'creer' }; ARME = ''; dessiner(); szBrouillonProposer(); }); return; }
    var bed = t.closest('[data-editer]');
    if (bed) {
      var idE = bed.getAttribute('data-editer');
      var rr = (D.regles || []).filter(function(x){ return x.id === idE; })[0];
      if (rr) ouvrirForme('regle:' + idE, function(){ REG_FORM = { mode: 'editer', r: rr }; ARME = ''; dessiner(); szBrouillonProposer(); });
      return;
    }
    /* ⚠ << Annuler >> N EFFACE PAS LE BROUILLON, et c est voulu : la personne
       ferme son formulaire, elle ne declare pas jeter son travail. Il lui sera
       propose a la reouverture. Pour repartir a neuf, la boite de reprise a son
       bouton — le geste est explicite.
       ⚠ ET L ECRITURE EST IMMEDIATE, avec les valeurs prises MAINTENANT : trois
       lignes plus bas le formulaire n existe plus. C est le defaut n°1 des
       Depenses, qui ne gardait que la categorie. */
    if (t.closest('#reg-annuler')) { szFermerBoite(function(){ if (FORME) { try { window.close(); } catch (e) {} return; } REG_FORM = null; dessiner(); }); return; }
    if (t.closest('#reg-ok')) { soumettreRegle(); return; }

    var bm = t.closest('[data-monter]');
    var bd = t.closest('[data-descendre]');
    if (bm || bd) {
      var b = bm || bd;
      b.disabled = true;
      appeler('reco:deplacer', [b.getAttribute(bm ? 'data-monter' : 'data-descendre'), bm ? -1 : 1])
        .then(function(r){
          if (!r.ok) { b.disabled = false; dire(expliquer(r), 'err'); return; }
          dire('${T("Ordre modifié — «")} ' + (r.nom || '') + ' ${T("» a changé de place.")}', 'bon');
          VOIR = { id: b.getAttribute(bm ? 'data-monter' : 'data-descendre') };   // elle peut changer de page
          charger();
        });
      return;
    }

    var bb = t.closest('[data-basculer]');
    if (bb) {
      bb.disabled = true;
      appeler('reco:basculer', [bb.getAttribute('data-basculer'), bb.getAttribute('data-actif') === '1'])
        .then(function(r){
          if (!r.ok) { bb.disabled = false; dire(expliquer(r), 'err'); return; }
          dire('« ' + (r.nom || '') + ' » ' + (r.active ? '${T("activée.")}' : '${T("désactivée.")}'), 'bon');
          charger();
        });
      return;
    }

    var bs = t.closest('[data-suppr]');
    if (bs) {
      var idS = bs.getAttribute('data-suppr');
      var pard = bs.getAttribute('data-defaut') === '1';
      if (ARME !== idS) {
        var rS = (D.regles || []).filter(function(x){ return x.id === idS; })[0];
        var nomS = ' « ' + (rS ? rS.nom : '') + ' » ';
        szConfirmer({ danger: !pard, titre: '${T("Supprimer la règle")}',
          texte: pard
            ? '${T("La règle par défaut")}' + nomS + '${T("sera retirée des recommandations. Vous pourrez la restaurer ultérieurement.")}'
            : '${T("La règle")}' + nomS + '${T("sera supprimée définitivement. Cette action est irréversible.")}',
          oui: '${T("Supprimer la règle")}' }).then(function(ok){ if (ok) { ARME = idS; bs.click(); } });
        return;
      }
      ARME = '';
      appeler('reco:supprimer', [idS, pard]).then(function(r){
        if (!r.ok) { dire(expliquer(r), 'err'); dessiner(); return; }
        dire('« ' + (r.nom || '') + ' ${T("» supprimée")}'
          + (r.restaurable ? ' ${T("— restaurable plus bas.")}' : '.'), 'bon');
        charger();
      });
      return;
    }

    var br = t.closest('[data-restaurer]');
    if (br) {
      br.disabled = true;
      appeler('reco:restaurer', [br.getAttribute('data-restaurer')]).then(function(r){
        if (!r.ok) { br.disabled = false; dire(expliquer(r), 'err'); return; }
        dire('« ' + (r.nom || '') + ' ${T("» remise en service.")}', 'bon');
        VOIR = { nom: r.nom || '' };
        charger();
      });
      return;
    }

    var bml = t.closest('[data-modifier-liaison]');
    if (bml) {
      var idL = bml.getAttribute('data-modifier-liaison');
      var l = (D.liaisons || []).filter(function(x){ return x.id === idL; })[0];
      if (l) ouvrirForme('liaison:' + idL, function(){ LIAISON = { id: l.id, nom: l.nom, choisis: l.lies.map(function(x){ return x.id; }) }; QPROD = ''; dessiner(); });
      return;
    }

    /* ⚠⚠ UN CLIC SUR UN BOUTON NE DOIT PAS DÉSARMER CE QU'IL VIENT D'ARMER.
       Les boutons branches par la fonction de branchement posent l armement,
       puis le clic REMONTE jusqu ici : la ligne de desarmement ci-dessous
       s executait dans la foulee, et le bouton revenait a son libelle
       d origine : on voyait l avertissement sans jamais voir Confirmer ?
       (2026-08-09). Un clic sur une commande est traite par SA commande. */
    if (t.closest('button, input, select, label')) return;
    if (ARME) { ARME = ''; dessiner(); }
  });

  function charger(){
    appeler('reco:liste', []).then(function(r){
      if (!r || !r.ok) { vide('${T("Recommandations indisponibles")}', expliquer(r)); return; }
      D = r;
      if (FORME) {
        var k = FORME.split(':'), idF = k.slice(1).join(':');
        if (k[0] === 'regle') {
          if (idF === 'new') REG_FORM = { mode: 'creer' };
          else { var rf = (D.regles || []).filter(function(x){ return x.id === idF; })[0]; REG_FORM = rf ? { mode: 'editer', r: rf } : null; }
          if (sous) sous.textContent = REG_FORM && REG_FORM.mode === 'editer' ? '${T("Modifier la règle")}' : '${T("Nouvelle règle")}';
        } else {
          if (idF === 'new') LIAISON = { id: '', nom: '', choisis: [] };
          else { var lf = (D.liaisons || []).filter(function(x){ return x.id === idF; })[0]; LIAISON = lf ? { id: lf.id, nom: lf.nom, choisis: lf.lies.map(function(x){ return x.id; }) } : null; }
        }
        dessiner(); if (REG_FORM) szBrouillonProposer(); return;
      }
      if (ONGLET === 'stats') { chargerStats(); return; }
      dessiner();
      if (ONGLET === 'agencement' && !AGEN) chargerAgencement();
      if (ONGLET === 'stats' && !STATS) chargerStats();
    });
  }
  /* ── GENERATEUR D AGENCEMENT : LA VUE ─────────────────────────────────────
     Trois temps, dans l ordre ou on travaille : choisir un STYLE (qui filtre le
     catalogue), cocher les ARTICLES, nommer et publier. */
  function vueAgencement(){
    if (!AGEN) return '<div class="carte"><div class="vide charge">${T("Lecture du catalogue…")}</div></div>';
    var h = '<div class="carte"><h2>${T("1 · Style")}</h2>'
      + '<div class="styles">'
      + (AGEN.styles || []).map(function(s){
          return '<button class="sty' + (STYLE === s.v ? ' actif' : '') + '" data-style="' + esc(s.v) + '">'
            + esc(s.icone) + ' ' + esc(s.nom) + '</button>';
        }).join('')
      + (STYLE ? '<button class="mini" id="ag-reinit">${T("✕ Réinitialiser")}</button>' : '')
      + '</div>';
    var S = (AGEN.styles || []).find(function(x){ return x.v === STYLE; });
    h += S
      ? '<div class="dt" style="margin-top:.45rem"><strong>' + esc(S.quoi) + '</strong>'
        + '<div>${T("Recette :")} ' + esc(S.recette) + ' ${T("· Catégories :")} ' + esc(S.categories.join(', ')) + '</div></div>'
      : '<div class="dt" style="margin-top:.45rem">${T("Choisissez un style pour filtrer le catalogue.")} '
        + '${T("Sans style, tous les articles actifs sont proposés.")}</div>';
    h += '</div>';

    // Les articles en PAGES mesurees : la carte prend la hauteur qui reste.
    h += '<div class="carte sz-pagee"><h2>${T("2 · Articles")}<span class="n">' + LOOK.length + ' '
      + (LOOK.length > 1 ? '${T("retenus")}' : '${T("retenu")}') + '</span></h2>'
      + '<div class="styles" style="margin-bottom:.45rem">'
      + '<button class="sty' + (CATF === 'all' ? ' actif' : '') + '" data-catf="all">${T("Toutes")}</button>'
      + (AGEN.categories || []).map(function(c){
          return '<button class="sty' + (CATF === c.v ? ' actif' : '') + '" data-catf="' + esc(c.v) + '">'
            + esc(c.l) + '</button>'; }).join('')
      + '</div>';
    var liste = (AGEN.produits || []).filter(function(p){ return CATF === 'all' || p.categorie === CATF; });
    if (!liste.length) {
      h += '<div class="vide">${T("Aucun article actif dans cette catégorie.")}</div>';
    } else {
      h += '<div class="choix" data-pages="reco-look-' + esc(CATF) + '">' + liste.map(function(p){
        return '<label><input type="checkbox" data-look="' + esc(p.id) + '"'
          + (LOOK.indexOf(p.id) >= 0 ? ' checked' : '') + (AGEN.peutEcrire ? '' : ' disabled') + '> '
          + esc(p.nom) + '<span class="sku">' + esc(p.categorieLibelle) + ' · '
          + szArgent(p.prix) + '</span></label>';
      }).join('') + '</div>';
    }
    h += '</div>';

    var total = (AGEN.produits || []).filter(function(p){ return LOOK.indexOf(p.id) >= 0; })
      .reduce(function(s, p){ return s + p.prix; }, 0);
    h += '<div class="carte"><h2>${T("3 · Publier")}<span class="n">' + szArgent(total) + ' ${T("au total")}</span></h2>';
    if (!AGEN.peutEcrire) {
      h += '<div class="vide">${T("Consultation seulement.")}</div></div>';
      return h;
    }
    h += '<label class="champ"><span class="lbl">${T("Nom de la suggestion")}</span>'
      + '<input class="t" id="ag-nom" placeholder="${T("Look d’automne")}" value=""></label>'
      + '<div class="styles">'
      + '<label class="case"><input type="checkbox" id="ag-produit" checked> ${T("Sur les fiches produit")}</label>'
      + '<label class="case"><input type="checkbox" id="ag-panier"> ${T("Dans le panier")}</label>'
      + '</div>'
      /* ⚠ ON DIT LE MINIMUM AVANT LE CLIC, pas apres : une suggestion d une
         seule piece renverrait le client vers le produit qu il regarde deja. */
      + '<div class="dt" style="margin-top:.4rem">${T("Deux articles au minimum — chaque pièce du look sera")} '
      + '${T("liée à toutes les autres.")}</div>'
      + '<div class="pied-boite"><button class="mini prim" id="ag-publier"'
      + ((LOOK.length < 2 || PUBLIE_EN_COURS) ? ' disabled' : '') + '>${T("Publier la suggestion")}</button></div>'
      + '</div>';
    return h;
  }

  function chargerAgencement(){
    appeler('reco:agencement', [STYLE || '']).then(function(r){
      if (!r || !r.ok) { dire('${T("Catalogue illisible :")} ' + expliquer(r), 'err'); return; }
      AGEN = r;
      if (ONGLET === 'agencement') dessiner();
    });
  }

  /* ⚠ UNE PUBLICATION A LA FOIS (2026-10-25, audit) : le bouton restait actif pendant l appel, et un
     double-clic creait deux suggestions identiques (regle et liaisons). Ferme pendant l appel, rouvert
     sur un echec ; le drapeau tient meme si un redessin recree le bouton entre-temps. */
  var PUBLIE_EN_COURS = false;
  function publierAgencement(){
    if (PUBLIE_EN_COURS) return;
    var n = document.getElementById('ag-nom');
    var ou = [];
    var cp = document.getElementById('ag-produit');
    var cc = document.getElementById('ag-panier');
    if (cp && cp.checked) ou.push('product');
    if (cc && cc.checked) ou.push('cart');
    PUBLIE_EN_COURS = true;
    var bp = document.getElementById('ag-publier'); if (bp) bp.disabled = true;
    dire('${T("Publication…")}');
    appeler('reco:agencement:publier', [{
      nom: n ? n.value : '', style: STYLE || '', articles: LOOK, afficher: ou
    }]).then(function(r){
      PUBLIE_EN_COURS = false;
      if (!r || !r.ok) {
        var bp2 = document.getElementById('ag-publier'); if (bp2) bp2.disabled = false;
        dire('${T("Échec :")} ' + expliquer(r), 'err'); return;
      }
      LOOK = []; STYLE = null; CATF = 'all'; AGEN = null;
      chargerAgencement();
      /* On revient aux REGLES : la suggestion vient d y naitre, et c est la
         qu on verifie qu elle est bien en place. */
      ONGLET = 'regles';
      VOIR = { nom: r.nom || '' };   // la suggestion neuve, sur sa page
      charger();
      dire('« ' + r.nom + ' ${T("» publiée —")} ' + r.pieces + ' ${T("pièces, visible sur")} ' + r.ou + '.', 'bon');
    });
  }

  function chargerStats(){
    appeler('reco:stats', []).then(function(r){
      STATS = r && r.ok ? r : { regles: [], populaires: [] };
      dessiner();
    });
  }

  /* ══ LE BROUILLON DU FORMULAIRE DE REGLE ═══════════════════════
     ⚠ LES VALEURS NE VIVENT QUE DANS LE DOM. << REG_FORM >> ne porte que le MODE et
     la fiche d origine ; ce qu on tape n existe nulle part ailleurs que dans les
     champs. Un redessin, une fermeture, et c est perdu sans un mot.
     ⚠ LA CLE DISTINGUE CREATION ET FICHE. Sans elle, une saisie laissee sur une
     regle serait proposee pour la suivante — un formulaire qui a l air simplement
     rempli, la perte la plus difficile a voir. */
  var _brChamps = ['reg-nom', 'reg-type', 'reg-titre', 'reg-sous', 'reg-max'];
  var _brCases = ['reg-on-product', 'reg-on-cart', 'reg-on-home'];
  szBrouillonBrancher({
    portee: 'reco-regle',
    libelle: '${T("Une règle de recommandation")}',
    ttlMin: 720,
    cle: function(){
      if (!REG_FORM) return '';
      return REG_FORM.mode === 'creer' ? '__new__' : ('r:' + ((REG_FORM.r || {}).id || ''));
    },
    actif: function(){ return !!REG_FORM; },
    /* Y a-t-il quelque chose a perdre ? En creation, le moindre mot tape. En
       modification, seulement ce qui DIFFERE de la fiche enregistree — sinon on
       proposerait de << reprendre >> un formulaire identique a ce qui est en base. */
    rempli: function(){
      if (!REG_FORM) return false;
      var v = this.valeurs(); if (!v) return false;
      if (REG_FORM.mode === 'creer') {
        return !!(String(v.nom || '').trim() || String(v.titre || '').trim()
          || String(v.sous || '').trim());
      }
      var r = REG_FORM.r || {};
      return String(v.nom || '') !== String(r.nom || '')
        || String(v.titre || '') !== String(r.titre || '')
        || String(v.sous || '') !== String(r.soustitre || '')
        || String(v.max || '') !== String(r.max || 4)
        || v.on.join(',') !== ((r.surBrut && r.surBrut.length ? r.surBrut : ['product']).join(','));
    },
    /* ⚠ SYNCHRONE, et appele AU MOMENT OU l on ferme : les champs existent encore. */
    valeurs: function(){
      if (!document.getElementById('reg-nom')) return null;
      var v = { on: [] };
      _brChamps.forEach(function(id){
        var e = document.getElementById(id);
        v[id.slice(4)] = e ? e.value : '';
      });
      _brCases.forEach(function(id){
        var e = document.getElementById(id);
        if (e && e.checked) v.on.push(id.slice(7));
      });
      return v;
    },
    remplir: function(v){
      _brChamps.forEach(function(id){
        var e = document.getElementById(id);
        if (e && v[id.slice(4)] !== undefined) e.value = v[id.slice(4)];
      });
      var on = v.on || [];
      _brCases.forEach(function(id){
        var e = document.getElementById(id);
        if (e) e.checked = on.indexOf(id.slice(7)) >= 0;
      });
    },
  });
  szBrouillonEcouter();

  window.szActualiser = function(){ if (!LIAISON && !ARME && !REG_FORM) charger(); };
  window.szRevenir = function(){ if (!LIAISON && !REG_FORM) charger(); };

  /* ── MODE ANCRE ── Le meme bouton que les autres ecrans. */
  window.szModeAncre = function(actif){
    var t = document.querySelector('.tete');
    if (!t) return;
    var b = document.getElementById('sz-detacher');
    if (!b) {
      b = document.createElement('button');
      b.id = 'sz-detacher';
      b.type = 'button';
      b.setAttribute('style', 'font:inherit;font-size:.74rem;padding:.14rem .5rem;margin-left:.6rem;'
        + 'border:1px solid var(--v16);border-radius:7px;background:var(--v05);'
        + 'color:var(--tx);cursor:pointer;flex:0 0 auto');
      t.appendChild(b);
    }
    if (actif) {
      b.textContent = '${T("⧉ Détacher")}';
      b.title = '${T("Ouvrir cet écran dans sa propre fenêtre")}';
      b.onclick = function(){ if (P && P.detacher) P.detacher(); };
    } else {
      b.textContent = '${T("⚓ Ancrer")}';
      b.title = '${T("Ramener cet écran dans la fenêtre principale")}';
      b.onclick = function(){ if (P && P.ancrer) P.ancrer(); };
    }
  };

  document.addEventListener('keydown', function(ev){
    if (ev.key === 'Escape') {
      ev.preventDefault();
      if (LIAISON) { LIAISON = null; dessiner(); return; }
      if (ARME) { ARME = ''; dessiner(); return; }
      P.fermer();
    }
  });

  charger();
})();
</script>
</body></html>`;
}

module.exports = { pageRecommandations };
