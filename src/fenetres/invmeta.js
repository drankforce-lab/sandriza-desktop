'use strict';

/*
 * FENÊTRE « ATTRIBUTS PRODUITS » — NATIVE (3.14.0, #30)
 * =============================================================================
 * Le plus gros écran du projet : HUIT onglets — Tailles, Genres, Groupes d'âge,
 * Styles, Couleurs, Étiquettes, Catégories, Réachat.
 *
 * ⚠⚠ LA FENÊTRE NE CALCULE RIEN et n'écrit jamais dans invMeta/invCats
 * elle-même. Les cœurs sans DOM (`_invMeta*Coeur`) vivent dans admin.js, servent
 * AUSSI l'écran web, et font toute l'écriture sur la page (là où sont DB, Shop,
 * la session). La fenêtre lit `invmeta:donnees` et redessine après chaque geste.
 *
 * ⚠ UNE SUPPRESSION EST BLOQUÉE tant qu'une valeur sert encore à des produits :
 * le cœur rend { motif:'utilise', used:N }, la fenêtre l'explique (pas de modal).
 *
 * ⚠ CHOIX ASSUMÉ (onglet Couleurs) : la pipette EyeDropper et la recherche
 * couleur EN LIGNE ne sont pas reprises. Le sélecteur de couleur natif + un
 * dictionnaire FR (~150 teintes, `invmeta:colorSearch`) les remplacent.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : tout ce script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, CSS_JOUR, ICO, TETE, JS_BORNER } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('invmeta');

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
.onglets{flex:0 0 auto;display:flex;gap:.25rem;padding:.5rem 1.05rem 0;flex-wrap:wrap;
  border-bottom:1px solid var(--v08)}
.onglets button{background:transparent;border:none;border-bottom:2px solid transparent;
  color:var(--tx2);padding:.38rem .6rem;font-weight:600;font-size:.82rem;border-radius:6px 6px 0 0}
.onglets button:hover{background:var(--v05);color:var(--tx)}
.onglets button.actif{color:var(--tx-creme);border-bottom-color:var(--or)}
.corps{flex:1 1 auto;min-height:0;padding:.9rem 1.05rem;overflow-y:auto;
  display:flex;flex-direction:column;gap:.7rem}
.corps::-webkit-scrollbar{width:8px}
.corps::-webkit-scrollbar-thumb{background:var(--v12);border-radius:8px}
input,button,select{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.3rem .5rem}
button{cursor:pointer;-webkit-user-select:none;user-select:none}
input:focus,button:focus,select:focus{outline:none;border-color:var(--or)}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.4;cursor:default}
button.mini{padding:.12rem .45rem;font-size:.74rem}
/* (2026-11-18) Épuré : sa police est ~8 % plus large — « #FF6B6B » ne tenait plus dans 105 px. */
html[data-sz-theme="epure"] #inv-color-hex{width:136px!important}
button.prim{background:#8f6f42;border-color:#a3824f;color:var(--tx-sur-accent);font-weight:600;padding:.34rem .7rem}
button.prim:hover:not(:disabled){background:#a3824f}
button.ghost{background:transparent}
button.actif{border-color:var(--or);background:rgba(var(--or-rgb),.14)}
button.danger{border-color:rgba(239,68,68,.5);color:var(--tx-err2)}
button.ic{width:28px;height:28px;padding:0;display:inline-flex;align-items:center;justify-content:center;font-size:1rem;line-height:1}
button.ic.plus{background:#8f6f42;border-color:#a3824f;color:var(--tx-sur-accent)}
/* LE « + » DES TABLEAUX, CENTRÉ (2026-10-14, sa demande : « corrige l alignement du + dans le tableau dans tous
   les onglets »). C était le caractère pleine chasse « ＋ » : sa boîte de glyphe n est pas centrée sur la ligne,
   il tombait sous le milieu du bouton et à gauche. Un trait SVG est centré par construction ; l en-tête qui le
   porte se cale au milieu de la rangée et colle au bord droit, au-dessus des boutons des lignes. */
button.ic.plus svg{width:14px;height:14px;display:block}
th:last-child:has(> button.ic.plus){vertical-align:middle;padding-top:.2rem;padding-bottom:.2rem}
/* ⚠ UN BOUTON QUI PORTE LA CLASSE .ic HERITE DU FILTRE DES ICONES du socle
   (gris + assombri en jour) — sur TOUT le bouton, fond compris : il sortait en
   carre gris fonce (vu le 2026-09-26). Ses glyphes sont du texte, pas des
   emojis : aucun filtre. */
button.ic,html.jour button.ic{filter:none}
.aide{font-size:.79rem;color:var(--tx2);line-height:1.5;margin:0 0 .6rem}
.avis{background:rgba(148,163,184,.1);border:1px solid rgba(148,163,184,.22);
  border-radius:10px;padding:.5rem .65rem;font-size:.79rem;color:var(--tx-bleute);line-height:1.5}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;padding:.6rem .75rem}
table{width:100%;border-collapse:collapse;font-size:.83rem}
thead th{text-align:left;padding:.28rem .45rem;font-size:.6875rem;text-transform:uppercase;
  letter-spacing:.05em;color:var(--tx2);font-weight:700;border-bottom:1px solid var(--v10)}
tbody td{padding:.32rem .45rem;border-top:1px solid var(--v055);vertical-align:middle}
tbody tr:hover td{background:var(--v03)}
tr.edit td{background:rgba(var(--or-rgb),.09)}
/* (2026-11-22, refonte « plus professionnel ») Plus de chasse fixe : une clé ou un code se lit en pastille discrète. */
code{font-family:inherit;font-size:.76rem;font-weight:600;color:var(--tx-bleute);background:var(--v06);padding:.08rem .4rem;border-radius:5px;letter-spacing:.01em}
.mono{font-family:inherit;letter-spacing:.04em}
/* Les cartes de la page ne se TASSENT plus : la colonne est plus courte que leur contenu, et la carte
   (overflow:hidden) coupait « noir » et « corail rosé » à mi-hauteur. La page défile, les cartes restent entières. */
.corps>*{flex-shrink:0}
/* Dans l alerte (fond rouge pâle de jour), la pastille de code reprend la couleur de l alerte. */
.alerte code{background:transparent;color:inherit;padding:0}
/* La carte d un onglet : un titre, une phrase, le contenu. */
.im-carte{background:var(--f-carte);border:1px solid var(--v08);border-radius:12px;padding:.9rem 1rem;display:flex;flex-direction:column;gap:.55rem}
.im-tete{display:flex;align-items:baseline;gap:.6rem;flex-wrap:wrap}
.im-tete h2{margin:0;font-size:.95rem;font-weight:700}
.im-tete .n{font-size:.76rem;color:var(--tx2)}
.im-carte .aide{margin:0}
.chip .lk{display:inline-flex;color:var(--tx2)}
.chip .lk svg{width:11px;height:11px}
.chip .u{font-size:.7rem;font-weight:700;color:var(--tx);margin-left:.1rem}
/* Gestes d une ligne : côte à côte, jamais empilés. */
td.gestes{white-space:nowrap;text-align:right}
td.gestes .gs{display:inline-flex;gap:.3rem;align-items:center}
button.icb{display:inline-flex;align-items:center;justify-content:center;width:30px;height:28px;padding:0}
button.icb svg{width:15px!important;height:15px!important;flex:none}
/* Réachat : deux réglages, deux cartes côte à côte. */
.im-reglages{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:.8rem}
.im-reg{background:var(--f-carte);border:1px solid var(--v08);border-radius:12px;padding:.9rem 1rem;display:flex;flex-direction:column;gap:.6rem}
.im-reg h2{margin:0;font-size:.92rem;font-weight:700}
.im-reg p{margin:0;font-size:.79rem;color:var(--tx2);line-height:1.5}
.im-reg .ligne{display:flex;gap:.5rem;align-items:center;margin-top:auto}
.im-reg .ligne input{width:7.5rem}
.im-reg .ligne .u{font-size:.78rem;color:var(--tx2)}
.im-reg .ligne button{margin-left:auto}
.chips{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center;width:100%;padding:.45rem .5rem;
  border:1px solid var(--v16);border-radius:10px;background:var(--v03);min-height:44px}
.chip{display:inline-flex;align-items:center;gap:.25rem;background:rgba(var(--or-rgb),.14);
  border:1px solid var(--v14);border-radius:7px;padding:.24rem .2rem .24rem .55rem;font-weight:600;font-size:.82rem}
.chip button{background:none;border:none;color:var(--tx);opacity:1;font-size:1.05rem;line-height:1;padding:0 3px}
.chip button:hover{color:var(--tx-err);background:none}
.chip .lock{font-size:.7rem;opacity:.65}
.chips input{flex:1;min-width:110px;border:none;background:transparent;padding:.26rem .2rem}
/* Les groupes de tailles : des cartes côte à côte quand la fenêtre le permet. */
.gt-neuf{display:flex;flex-wrap:wrap;gap:.5rem;margin:0 0 .8rem}
.gt-neuf input{flex:1 1 14rem;min-width:0}.gt-neuf select{flex:0 1 15rem;min-width:0}
.gt-grille{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,24rem),1fr));gap:.8rem;margin-bottom:.8rem;align-items:start}
.gt-tete{align-items:center;flex-wrap:nowrap}.gt-tete .n{white-space:nowrap}
.gt-tete .gt-titre{flex:1 1 auto;min-width:0;font-weight:700;font-size:.95rem}
.gt-lib{font-size:.74rem;font-weight:600;color:var(--tx2);margin-bottom:-.3rem}
.chip.sec{background:var(--v05)}
.chips select{max-width:11rem;font-size:.8rem;padding:.2rem .4rem;height:auto}
.gt-serie{align-self:flex-start;max-width:100%;font-size:.8rem}
.badge{display:inline-block;font-size:.7rem;font-weight:700;padding:.08rem .5rem;border-radius:99px}
/* La pastille a point de la refonte (2026-09-25) : la forme de rf-pill, les memes sens. */
.pill{display:inline-flex;align-items:center;gap:.4rem;font-size:.72rem;font-weight:600;padding:.22rem .65rem;border-radius:99px;white-space:nowrap}
.pill::before{content:"";width:6px;height:6px;border-radius:99px;background:currentColor;flex:0 0 auto}
.pill.used{background:rgba(99,102,241,.2);color:var(--tx-bleu)}
/* Un COMPTE (3x) n est pas un etat : pas de point. */
.pill.used::before{display:none}
.pill.no{background:rgba(148,163,184,.15);color:var(--tx2)}
.pill.auto{background:rgba(148,163,184,.18);color:var(--tx-gris2)}
.pastille{width:20px;height:20px;border-radius:50%;display:inline-block;border:2px solid rgba(0,0,0,.2);vertical-align:middle}
.tinp{width:100%;padding:.32rem .5rem;font-size:.84rem}
.reco-sec{border:1px solid var(--v09);border-radius:11px;margin-bottom:.7rem;overflow:hidden}
.reco-head{display:flex;align-items:center;gap:.5rem;padding:.5rem .7rem;cursor:pointer;background:var(--f-carte)}
.reco-head:hover{background:var(--f-bande)}
/* Survol de l'en-tete de recommandation. */
html.jour .reco-head:hover{background:var(--f-bande)}
.reco-head .caret{color:var(--tx2)}
.reco-head .titre{font-weight:700;font-size:.86rem;flex:1}
.reco-head .outils{display:flex;gap:.3rem}
.reco-body{padding:.75rem .8rem;border-top:1px solid var(--v06)}
.champ label{display:block;font-size:.6875rem;text-transform:uppercase;letter-spacing:.05em;color:var(--tx2);margin:0 0 .25rem}
.rangee{display:flex;gap:.7rem;flex-wrap:wrap;align-items:flex-end}
.swatches{display:flex;flex-wrap:wrap;gap:.4rem}
.sw{display:flex;flex-direction:column;align-items:center;gap:.2rem;padding:.4rem .3rem;border:1.5px solid var(--v12);
  border-radius:8px;cursor:pointer;width:70px}
.sw:hover{border-color:var(--or)}
.sw .pt{width:28px;height:28px;border-radius:50%;border:1px solid rgba(0,0,0,.15)}
.sw .nm{font-size:.6875rem;text-align:center;line-height:1.15;word-break:break-word;max-height:2.3em;overflow:hidden}
.cc{display:flex;align-items:center;gap:.6rem;padding:.4rem .2rem;border-bottom:1px solid var(--v06)}
.cc .nm{flex:1;min-width:0;font-size:.85rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cc input{width:84px;text-align:center;text-transform:uppercase;font-family:Consolas,monospace;font-weight:700}
.alerte{background:rgba(220,38,38,.12);border:1px solid rgba(220,38,38,.35);border-radius:9px;
  padding:.5rem .65rem;font-size:.8rem;color:var(--tx-err2);margin-bottom:.7rem;line-height:1.5}
.cust{display:flex;align-items:center;gap:.65rem;padding:.4rem .2rem;border-bottom:1px solid var(--v06)}
.cust .nm{flex:1;font-weight:600;font-size:.86rem}
.voile{position:fixed;inset:0;background:rgba(6,10,18,.72);display:flex;align-items:center;justify-content:center;z-index:50;padding:1rem}
.boite{background:var(--f-carte2);border:1px solid var(--v14);border-radius:13px;max-width:26rem;width:100%;padding:.9rem 1rem}
.boite h3{margin:0 0 .7rem;font:700 .98rem/1.3 Georgia,serif}
.pied-boite{display:flex;gap:.5rem;justify-content:flex-end;margin-top:.85rem}
.vide{padding:1.2rem .6rem;text-align:center;color:var(--tx2);font-size:.84rem}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;padding:.5rem 1.05rem;
  border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-att)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

/**
 * Page complète de la fenêtre « Attributs produits ».
 * `ouverture` : '' (Tailles) · un id d'onglet (genres, ageGroups, styles,
 * colors, labels, categories, reachat) · 'attr-nouveau' (onglet Genres, ligne
 * d'ajout ouverte) · 'cat-nouvelle' (onglet Catégories, ligne d'ajout ouverte).
 * ⚠ Les lignes d'AJOUT ont leur id d'ouverture : le banc ne clique pas.
 */
function pageInvMeta(ouverture) {
  /* (2026-11-22, sa demande : « au lieu de tous ces onglets, une zone Produit dans Configuration, et chacun dedans »)
     « seul:<onglet> » : la fenêtre ne montre QUE cet attribut — pas de rangée d'onglets, son nom en titre. */
  const seul = /^seul:/.test(String(ouverture || '')) ? String(ouverture).slice(5) : '';
  const ouv = seul || String(ouverture || '');
  const ONGLETS = ['sizes', 'genres', 'ageGroups', 'styles', 'colors', 'labels', 'categories', 'reachat'];
  const tabDepart = ouv === 'attr-nouveau' ? 'genres'
    : ouv === 'cat-nouvelle' ? 'categories'
    : (ONGLETS.indexOf(ouv) >= 0 ? ouv : 'sizes');
  const ouvreAttr = (ouv === 'attr-nouveau');
  const ouvreCat = (ouv === 'cat-nouvelle');
  return `${TETE()}
<title>${T("Attributs produits — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.invmeta}</span><h1>${T("Attributs produits")}</h1>
  <span class="sous" id="sous"></span></div>
<div class="onglets" id="onglets"${seul ? ' hidden style="display:none"' : ''}></div>
<div class="corps" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
  // Le « + » des en-têtes de tableau : un trait centré par construction (voir button.ic.plus svg).
  var PLUS_SVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg>';
  var SVG_A = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var ICO_LOCK = SVG_A + '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  var ICO_EDIT = SVG_A + '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
  var ICO_DEL = SVG_A + '<path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13"/><path d="M9 7V4h6v3"/></svg>';
${JS_ACTIVITE()}${JS_DIRE()}${JS_BORNER({'inv-color-name':30,'inv-color-hex':7,'ec-name':30,'ec-hex':7,'sz-input':120,'at-key':40,'at-fr':40,'at-en':40,'ic-name':40,'ic-nameen':40,'ic-key':40})}
  var corps = document.getElementById('corps');
  var sous = document.getElementById('sous');
  var ongletsEl = document.getElementById('onglets');

  var TAB = '${tabDepart}';
  var D = null;
  var ADDING = null;       // 'genres' | 'ageGroups' | 'styles' | 'labels' — ligne d ajout ouverte
  var CATEDIT = null;      // id | '__new__' — editeur de categorie
  var CFILTER = 'all';     // couleurs integrees : all | used | unused
  var CVARIANTS = null;    // variantes proposees par la recherche couleur
  var EDITCOLOR = null;    // { nom, hex } — surcouche edition couleur perso

  var LIBELLES = { sizes:'${T("Tailles")}', genres:'${T("Genres")}', ageGroups:'${T("Groupes d’âge")}', styles:'${T("Styles")}',
    colors:'${T("Couleurs")}', labels:'${T("Étiquettes")}', categories:'${T("Catégories")}', reachat:'${T("Réachat")}' };
  var ATTRLBL = { genres:'${T("genre")}', ageGroups:'${T("groupe d’âge")}', styles:'${T("style")}' };

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }
  /* (2026-10-25, audit) DES PHRASES ENTIERES, singulier et pluriel : plur() collait
     un « s » (et des fragments francais hors T()) — l anglais lisait « 3 products
     ont its own threshold ». {0} recoit le nombre. */
  function phrase(n, sing, plu){ return szPl(n, sing, plu).split('{0}').join(n); }
  /* (2026-10-25, audit) Une suppression passe par une boite a part (un clic, ou
     Retour arriere dans le champ vide, retirait aussitot sur le serveur). */
  function confirmerRetrait(titre, texte, oui, suite){
    szConfirmer({ danger: true, titre: titre, texte: texte, oui: oui }).then(function(ok){ if (ok) suite(); });
  }
  function val(id){ var e = document.getElementById(id); return e ? e.value : ''; }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:'${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:'${T("Votre rôle ne permet pas cette modification.")}',
    indisponible:'${T("L’administration n’est pas encore chargée dans la fenêtre principale.")}',
    incomplet:'${T("Remplissez les champs requis.")}', existe:'${T("Cet élément existe déjà.")}',
    integree:'${T("C’est déjà une couleur intégrée.")}', hex:'${T("Format hex invalide (ex : #FF6B6B).")}',
    nom:'${T("Nom requis.")}', vide:'${T("Champ vide.")}', slug:'${T("Identifiant (slug) requis.")}',
    code:'${T("Le code SKU doit faire au moins 2 lettres.")}', seuil:'${T("Seuil invalide.")}',
    limite:'${T("Limite invalide (minimum 1).")}', introuvable:'${T("Élément introuvable.")}',
    type:'${T("Type inconnu.")}', bord:'${T("Déjà à l’extrémité.")}', dernier_groupe:'${T("Il faut garder au moins un groupe.")}', echec:'${T("L’opération a échoué.")}'
  };
  function expliquer(r){
    if (!r) return '${T("Aucune réponse de la fenêtre principale.")}';
    if (r.motif === 'utilise') return phrase(r.used, '${T("{0} produit utilise encore cette valeur — retirez-la d’abord du produit concerné.")}', '${T("{0} produits utilisent encore cette valeur — retirez-la d’abord des produits concernés.")}');
    if (r.motif === 'conflit') return '${T("Le code «")} ' + r.code + ' ${T("» est déjà pris par «")} ' + r.autre + ' ${T("». Choisissez-en un autre.")}';
    if (r.detail) return String(r.detail);
    return MOTIFS[r.motif] || MOTIFS.echec;
  }

  function appeler(op, arg){
    if (!P || !P.appeler) return Promise.resolve({ ok:false, motif:'indisponible' });
    return P.appeler(op, arg).catch(function(){ return { ok:false, motif:'echec' }; });
  }

  function charger(){
    return appeler('invmeta:donnees', {}).then(function(r){
      if (!r || !r.ok) { vide('${T("Attributs indisponibles")}', expliquer(r)); return false; }
      D = r;
      return TAB !== 'sizes' ? true : appeler('invmeta:groupes', {}).then(function(g){ D.G = g && g.ok && Array.isArray(g.groupes) ? g : null; return true; });
    });
  }
  function vide(titre, detail){
    ongletsEl.innerHTML = '';
    corps.innerHTML = '<div class="vide"><div style="font:700 1.3rem/1 system-ui,sans-serif;color:var(--tx-creme)">'
      + esc(titre) + '</div><div style="margin-top:.35rem">' + esc(detail || '') + '</div></div>';
  }
  // Recharge puis redessine — après chaque écriture.
  function relire(){ return charger().then(function(ok){ if (ok) dessiner(); return ok; }); }

  // ══ ÉCRITURE générique : appelle l op, explique un refus, recharge sinon ══════
  function ecrire(op, arg, bon){
    return appeler(op, arg).then(function(r){
      if (!r || !r.ok) { dire(expliquer(r), 'err'); return false; }
      return relire().then(function(){ if (bon) dire(bon(r), 'bon'); return true; });
    });
  }

  /* ══ ONGLETS ═══════════════════════════════════════════════════════════════ */
  function dessinerOnglets(){
    if (${seul ? 'true' : 'false'}) { ongletsEl.innerHTML = ''; var h1 = document.querySelector('.tete h1'); if (h1) h1.textContent = LIBELLES[TAB] || h1.textContent; return; }
    ongletsEl.innerHTML = ['sizes','genres','ageGroups','styles','colors','labels','categories','reachat']
      .map(function(id){ return '<button data-tab="' + id + '" class="' + (TAB === id ? 'actif' : '') + '">'
        + esc(LIBELLES[id]) + '</button>'; }).join('');
  }

  /* ══ ONGLET TAILLES ════════════════════════════════════════════════════════ */
  /* (2026-12-27, sa demande) LES TAILLES PAR GROUPE : chaque groupe a ses tailles et les sections de la boutique où elles
     sont offertes. Une taille retenue par un produit d une de ces sections ne se retire pas. */
  var SERIES = { lettres:'${T("Vêtements, lettres (XS à XXL)")}', nombres:'${T("Vêtements, nombres (32 à 44)")}', pointures:'${T("Chaussures (35 à 42)")}',
    bagues:'${T("Bagues (5 à 10)")}', ceintures:'${T("Ceintures (S à XL)")}', unique:'${T("Taille unique (TU)")}' };
  function optSeries(prem){ return '<option value="">' + prem + '</option>' + D.G.series.map(function(s){ return '<option value="' + esc(s.cle) + '">' + esc(SERIES[s.cle] || s.nom) + '</option>'; }).join(''); }
  function vueGroupes(){
    var G = D.G, ed = D.peut.edit, nomS = {};
    G.sections.forEach(function(s){ nomS[s.cle] = s.nom; });
    var h = '<p class="aide">${T("Chaque groupe a ses tailles et ses sections de la boutique. Une fiche produit propose les tailles des groupes de sa section. Une section peut être dans plusieurs groupes ; sans groupe, elle propose toutes les tailles.")}</p>';
    if (ed) h += '<div class="gt-neuf"><input id="gt-nom" maxlength="40" aria-label="${T("Nom du nouveau groupe")}" placeholder="${T("Nom du nouveau groupe, ex. Bagues")}" autocomplete="off">'
      + '<select id="gt-serie" aria-label="${T("Tailles de départ")}">' + optSeries('${T("Sans taille au départ")}') + '</select>'
      + '<button class="prim" data-gt="creer">${T("Créer le groupe")}</button></div>';
    h += '<div class="gt-grille">' + G.groupes.map(function(g){
      var id = esc(g.id), reste = G.sections.filter(function(s){ return g.sections.indexOf(s.cle) < 0; });
      return '<section class="im-carte"><div class="im-tete gt-tete">'
        + (ed ? '<input class="gt-titre" data-gnom="' + id + '" maxlength="40" aria-label="${T("Nom du groupe")}" value="' + esc(g.nom) + '">' : '<h2>' + esc(g.nom) + '</h2>')
        + '<span class="n">' + phrase(g.tailles.length, '${T("{0} taille")}', '${T("{0} tailles")}') + '</span>'
        + (ed && G.groupes.length > 1 ? '<button class="icb danger" data-gt="supprimer" data-g="' + id + '" data-v="' + esc(g.nom) + '" title="${T("Supprimer le groupe")}" aria-label="${T("Supprimer le groupe")}">' + ICO_DEL + '</button>' : '') + '</div>'
        + '<div class="gt-lib">${T("Sections de la boutique")}</div><div class="chips">'
        + (g.sections.map(function(k){ return '<span class="chip sec">' + esc(nomS[k] || k) + (ed ? '<button data-gt="section_moins" data-g="' + id + '" data-v="' + esc(k) + '" title="${T("Retirer")}" aria-label="${T("Retirer")} ' + esc(nomS[k] || k) + '">×</button>' : '') + '</span>'; }).join('')
          || '<span class="aide">${T("Aucune section : ces tailles ne sont proposées nulle part.")}</span>')
        + (ed && reste.length ? '<select data-gsec="' + id + '" aria-label="${T("Ajouter une section")}"><option value="">${T("+ Section…")}</option>' + reste.map(function(s){ return '<option value="' + esc(s.cle) + '">' + esc(s.nom) + '</option>'; }).join('') + '</select>' : '') + '</div>'
        + '<div class="gt-lib">${T("Tailles")}</div><div class="chips">'
        + g.tailles.map(function(s){
            return '<span class="chip">' + esc(s.nom) + (s.used > 0 ? '<span class="lk" title="' + phrase(s.used, '${T("Utilisée par {0} produit")}', '${T("Utilisée par {0} produits")}') + '">' + ICO_LOCK + '</span><span class="u">' + s.used + '</span>' : '')
              + (ed ? '<button data-gt="taille_moins" data-g="' + id + '" data-v="' + esc(s.nom) + '" title="' + (s.used > 0 ? '${T("Utilisée — suppression bloquée")}' : '${T("Retirer")}') + '" aria-label="${T("Retirer")} ' + esc(s.nom) + '">×</button>' : '') + '</span>'; }).join('')
        + (ed ? '<input id="gt-' + id + '" data-gtaille="' + id + '" maxlength="120" aria-label="${T("Ajouter une taille")}" placeholder="${T("Ajouter une taille…")}" autocomplete="off">' : '') + '</div>'
        + (ed ? '<select class="gt-serie" data-gserie="' + id + '" aria-label="${T("Ajouter une série de tailles")}">' + optSeries('${T("Ajouter une série de tailles…")}') + '</select>' : '')
        + '</section>';
    }).join('') + '</div>';
    if (G.sans.length) h += '<section class="im-carte"><div class="im-tete"><h2>${T("Tailles sans groupe")}</h2></div><p class="aide">${T("Elles ne sont proposées dans aucune section qui a un groupe. Choisissez où les placer.")}</p><div class="chips">'
      + G.sans.map(function(s){ return '<span class="chip">' + esc(s.nom) + (s.used > 0 ? '<span class="u">' + s.used + '</span>' : '')
        + (ed ? '<select data-gplacer="' + esc(s.nom) + '" aria-label="${T("Placer dans…")} ' + esc(s.nom) + '"><option value="">${T("Placer dans…")}</option>' + G.groupes.map(function(g){ return '<option value="' + esc(g.id) + '">' + esc(g.nom) + '</option>'; }).join('') + '</select>' : '') + '</span>'; }).join('') + '</div></section>';
    if (ed) h += '<p class="aide">${T("Tapez une taille puis <strong>Entrée</strong> ou <strong>,</strong> — ou collez-en plusieurs séparées par des virgules. Le cadenas et le chiffre disent combien de produits de ces sections l’utilisent : elle ne peut alors pas être retirée.")}</p>';
    return h;
  }
  function gesteTaille(quoi, id, v){
    var arg = { quoi: quoi, id: id }, bon = '${T("Enregistré.")}', foyer = '';
    if (quoi === 'creer') { arg.nom = val('gt-nom'); arg.serie = val('gt-serie'); bon = '${T("Groupe créé. Ajoutez maintenant ses sections.")}'; }
    else if (quoi === 'nommer') { arg.nom = v; }
    else if (quoi === 'section_plus' || quoi === 'section_moins') arg.section = v;
    else if (quoi === 'serie') { arg.quoi = 'taille_plus'; arg.serie = v; }
    else if (quoi === 'taille_plus') { if (!v.trim()) return; arg.text = v; foyer = 'gt-' + id; }
    else if (quoi === 'taille_moins') arg.sz = v;
    var partir = function(){
      ecrire('invmeta:groupeGeste', arg, function(r){ return r.added === 0 ? '${T("Cette taille existe déjà.")}' : bon; }).then(function(ok){
        if (!ok && quoi === 'nommer') dessiner();
        var e = foyer && document.getElementById(foyer); if (e) e.focus();
      });
    };
    if (quoi === 'supprimer') confirmerRetrait('${T("Supprimer le groupe")}', '${T("Le groupe")} « ' + v + ' » ${T("sera supprimé. Les tailles des produits ne changent pas.")}', '${T("Supprimer le groupe")}', partir);
    else if (quoi === 'taille_moins') { var gr = D.G.groupes.filter(function(x){ return x.id === id; })[0], t = gr && gr.tailles.filter(function(x){ return x.nom === v; })[0];
      if (t && t.used > 0) { dire(expliquer({ motif: 'utilise', used: t.used }), 'att'); return; } partir(); }
    else partir();
  }
  document.addEventListener('change', function(e){
    var t = e.target; if (!t || !t.getAttribute || !D || !D.G || TAB !== 'sizes') return;
    var g = function(n){ return t.getAttribute(n); };
    if (g('data-gnom')) { gesteTaille('nommer', g('data-gnom'), t.value); return; }
    if (!t.value) return;
    if (g('data-gsec')) gesteTaille('section_plus', g('data-gsec'), t.value);
    else if (g('data-gserie')) gesteTaille('serie', g('data-gserie'), t.value);
    else if (g('data-gplacer')) gesteTaille('taille_plus', t.value, g('data-gplacer'));
  });

  function vueSizes(){
    if (D.G) return vueGroupes();
    var chips = D.sizes.map(function(s){
      var lock = s.used > 0 ? '<span class="lk" title="' + phrase(s.used, '${T("Utilisée par {0} produit")}', '${T("Utilisée par {0} produits")}') + '">' + ICO_LOCK + '</span><span class="u">' + s.used + '</span>' : '';
      var x = D.peut.edit ? '<button data-sizerm="' + esc(s.nom) + '" title="' + (s.used > 0 ? '${T("Utilisée — suppression bloquée")}' : '${T("Retirer")}') + '">×</button>' : '';
      return '<span class="chip">' + esc(s.nom) + lock + x + '</span>';
    }).join('');
    var inp = D.peut.edit ? '<input id="sz-input" aria-label="${T("Ajouter une taille")}" placeholder="' + (D.sizes.length ? '${T("Ajouter une taille…")}' : '${T("Ex : 46, OS, 2XL…")}') + '" autocomplete="off">' : '';
    return '<section class="im-carte"><div class="im-tete"><h2>${T("Tailles")}</h2></div>'
      + '<p class="aide">${T("Ces tailles s’affichent dans le formulaire d’édition des produits. Le cadenas et le chiffre disent combien de produits l’utilisent : elle ne peut alors pas être retirée.")}</p>'
      + '<div class="chips">' + chips + inp + '</div>'
      + (D.peut.edit ? '<div class="aide">${T("Tapez une taille puis <strong>Entrée</strong> ou <strong>,</strong> — ou collez-en plusieurs séparées par des virgules. <strong>Retour arrière</strong> (champ vide) retire la dernière.")}</div>' : '')
      + '</section>';
  }

  /* ══ ONGLETS GENRES / GROUPES D ÂGE / STYLES ═══════════════════════════════ */
  function vueAttr(type){
    var items = D[type] || [];
    var addRow = (ADDING === type) ? '<tr class="edit">'
      + '<td><input aria-label="${T("clé (ex: sport-luxe)")}" class="tinp mono" id="at-key" placeholder="${T("clé (ex: sport-luxe)")}"></td>'
      + '<td><input aria-label="${T("Étiquette FR")}" class="tinp" id="at-fr" placeholder="${T("Étiquette FR")}"></td>'
      + '<td><input aria-label="${T("Étiquette EN")}" class="tinp" id="at-en" placeholder="${T("Étiquette EN")}"></td>'
      + '<td style="text-align:right"><button class="ic prim" data-attrsave="' + type + '">✓</button> '
      + '<button class="ic" data-attrcancel="1">×</button></td></tr>' : '';
    var rows = items.map(function(it){
      var rm = D.peut.edit ? '<button class="mini danger" data-attrrm="' + type + '|' + esc(it.key) + '" title="' + (it.used > 0 ? it.used + ' ' + szPl(it.used, '${T("produit — bloqué")}', '${T("produits — bloqué")}') : '${T("Supprimer")}') + '">${T("Retirer")}</button>' : '';
      return '<tr><td><code>' + esc(it.key) + '</code>' + (it.used > 0 ? ' <span class="pill used">' + it.used + '×</span>' : '') + '</td>'
        + '<td style="font-weight:500">' + esc(it.label) + '</td>'
        + '<td style="color:var(--tx2)">' + esc(it.labelEN || '') + '</td>'
        + '<td style="text-align:right">' + rm + '</td></tr>';
    }).join('');
    var empty = (!items.length && ADDING !== type) ? '<tr><td colspan="4" class="vide">${T("Aucun élément — cliquez sur + pour en ajouter.")}</td></tr>' : '';
    var plus = (D.peut.edit && ADDING !== type) ? '<button class="ic plus" data-attradd="' + type + '" title="${T("Ajouter")}">' + PLUS_SVG + '</button>' : '';
    return '<p class="aide">${T("Utilisés comme filtres dans la boutique et dans le formulaire produit.")}</p>'
      + '<div class="carte"><table><thead><tr><th>${T("Clé interne")}</th><th>${T("Étiquette FR")}</th><th>${T("Étiquette EN")}</th>'
      + '<th style="width:90px;text-align:right">' + plus + '</th></tr></thead>'
      + '<tbody>' + addRow + empty + rows + '</tbody></table></div>';
  }

  /* ══ ONGLET ÉTIQUETTES ═════════════════════════════════════════════════════ */
  function vueLabels(){
    var items = D.labels || [];
    var addRow = (ADDING === 'labels') ? '<tr class="edit">'
      + '<td style="color:var(--tx2);font-size:.78rem">${T("aperçu à l’ajout")}</td>'
      + '<td><input aria-label="${T("Nom FR (ex: Coup de cœur)")}" class="tinp" id="lb-fr" placeholder="${T("Nom FR (ex: Coup de cœur)")}"></td>'
      + '<td><input aria-label="${T("Nom EN")}" class="tinp" id="lb-en" placeholder="${T("Nom EN")}"></td>'
      + '<td><input type="color" id="lb-color" aria-label="${T("Couleur de l’étiquette")}" value="#c0392b" style="width:44px;height:32px;padding:2px"></td>'
      + '<td style="text-align:right"><button class="ic prim" data-labelsave="1">✓</button> '
      + '<button class="ic" data-attrcancel="1">×</button></td></tr>' : '';
    var rows = items.map(function(l){
      var rm = D.peut.edit ? '<button class="mini danger" data-labelrm="' + esc(l.key) + '" title="' + (l.used > 0 ? l.used + ' ' + szPl(l.used, '${T("produit — bloqué")}', '${T("produits — bloqué")}') : '${T("Supprimer")}') + '">${T("Retirer")}</button>' : '';
      return '<tr><td><span class="badge" style="background:' + esc(l.color) + ';color:' + esc(l.textColor) + '">' + esc(l.label) + '</span></td>'
        + '<td style="font-weight:500">' + esc(l.label) + (l.used > 0 ? ' <span class="pill used">' + l.used + '×</span>' : '') + '</td>'
        + '<td style="color:var(--tx2)">' + esc(l.labelEN || '') + '</td>'
        + '<td><code>' + esc(l.color) + '</code></td>'
        + '<td style="text-align:right">' + rm + '</td></tr>';
    }).join('');
    var empty = (!items.length && ADDING !== 'labels') ? '<tr><td colspan="5" class="vide">${T("Aucune étiquette — cliquez sur + pour en ajouter.")}</td></tr>' : '';
    var plus = (D.peut.edit && ADDING !== 'labels') ? '<button class="ic plus" data-attradd="labels" title="${T("Ajouter")}">' + PLUS_SVG + '</button>' : '';
    return ''
      + '<div class="carte"><table><thead><tr><th>${T("Aperçu")}</th><th>${T("Nom FR")}</th><th>${T("Nom EN")}</th><th>${T("Couleur")}</th>'
      + '<th style="width:90px;text-align:right">' + plus + '</th></tr></thead>'
      + '<tbody>' + addRow + empty + rows + '</tbody></table></div>';
  }

  /* ══ ONGLET COULEURS ═══════════════════════════════════════════════════════ */
  function secAdd(){
    return '<div class="rangee">'
      + '<div class="champ"><label for="inv-color-name">${T("Nom")}</label><input id="inv-color-name" placeholder="${T("Ex: corail rosé")}" style="width:170px"></div>'
      + '<div class="champ"><label for="inv-color-hex">${T("Valeur hex")}</label><div style="display:flex;gap:.35rem;align-items:center">'
      +   '<input id="inv-color-hex" placeholder="#FF6B6B" class="mono" style="width:130px">'
      +   '<input type="color" id="inv-color-picker" aria-label="${T("Choisir la couleur au nuancier")}" value="#FF6B6B" data-syncHex="1" style="width:38px;height:34px;padding:2px"></div></div>'
      + '<div class="champ"><label>${T("Ou chercher par nom")}</label><button class="ghost mini" data-act="colorsearch"><span class="ic">🔍</span> ${T("Chercher")}</button></div>'
      + '</div>'
      + (CVARIANTS && CVARIANTS.length ? '<div style="margin-top:.6rem"><div class="aide" style="margin:0 0 .35rem">' + phrase(CVARIANTS.length, '${T("{0} variante — cliquez pour choisir")}', '${T("{0} variantes — cliquez pour choisir")}') + '</div><div class="swatches">'
          + CVARIANTS.map(function(v){ return '<button class="sw" data-pick="' + esc(v.nom) + '|' + esc(v.hex) + '"><span class="pt" style="background:' + esc(v.hex) + '"></span><span class="nm">' + esc(v.nom) + '</span></button>'; }).join('')
          + '</div></div>' : '')
      + '<div style="margin-top:.7rem"><button class="prim" data-act="coloradd">${T("+ Ajouter la couleur")}</button></div>';
  }
  function secCodes(){
    var alerte = D.conflits.length ? '<div class="alerte"><span class="ic">⚠</span> <strong>' + phrase(D.conflits.length, '${T("{0} code porté par plusieurs couleurs")}', '${T("{0} codes portés par plusieurs couleurs")}') + '</strong> — '
      + D.conflits.map(function(c){ return '<code>' + esc(c.code) + '</code> : ' + esc(c.noms.join(', ')); }).join(' · ')
      + '${T(". Ces variantes partagent le même code-barres.")}</div>' : '';
    var bouton = D.suggestions.length ? '<div style="margin-bottom:.7rem"><button class="prim" data-act="codesassign">${T("Attribuer des codes courts (")}' + D.suggestions.length + ')</button> '
      + '<span class="aide" style="display:inline">${T("Deux caractères distincts. Les codes déjà fixés ne bougent pas.")}</span></div>' : '';
    var rows = D.codes.length ? D.codes.map(function(c){
      var autoTag = c.hasCode ? '' : ' <span class="pill auto">AUTO</span>';
      var ro = D.peut.edit ? '' : ' disabled';
      var save = D.peut.edit ? '<button class="mini" data-codesave="' + esc(c.nom) + '" title="${T("Enregistrer")}"><span class="ic">💾</span></button>' : '';
      return '<div class="cc"><span class="pt pastille" style="background:' + esc(c.hex) + ';width:22px;height:22px"></span>'
        + '<span class="nm">' + esc(c.nom) + autoTag + '</span>'
        + '<span class="mono" style="color:var(--tx2);font-size:.72rem">…-<strong style="color:var(--tx-creme)">' + esc(c.code) + '</strong></span>'
        + '<input id="cc-' + esc(c.nom) + '" aria-label="' + esc('${T("Code SKU de")} ' + c.nom) + '" value="' + esc(c.code) + '" maxlength="6"' + ro + '>'
        + save + '</div>';
    }).join('') : '<p class="aide" style="margin:0">${T("Aucune couleur utilisée par un produit pour l’instant.")}</p>';
    return ''
      + alerte + bouton + rows;
  }
  function secCustom(){
    if (!D.custom.length) return '<p class="aide" style="margin:0">${T("Aucune couleur personnalisée. Ajoutez-en via « Ajouter une nouvelle couleur ».")}</p>';
    return D.custom.map(function(c){
      var use = c.used > 0 ? '<span class="pill used">' + c.used + ' ' + (c.used > 1 ? '${T("produits")}' : '${T("produit")}') + '</span>' : '<span class="pill no">${T("non utilisée")}</span>';
      var act = D.peut.edit ? '<button class="mini" data-coloredit="' + esc(c.nom) + '|' + esc(c.hex) + '"><span class="ic">✎</span> ${T("Modifier")}</button> <button class="mini danger" data-colorrm="' + esc(c.nom) + '" title="' + (c.used > 0 ? '${T("utilisée — bloqué")}' : '${T("Supprimer")}') + '">${T("Supprimer")}</button>' : '';
      return '<div class="cust"><span class="pastille" style="' + (c.gradient ? 'border-radius:4px;' : '') + 'background:' + esc(c.hex) + '"></span>'
        + '<span class="nm">' + esc(c.nom) + '</span>' + use
        + '<span class="mono" style="color:var(--tx2);font-size:.72rem">' + (c.gradient ? '${T("dégradé")}' : esc(c.hex)) + '</span>' + act + '</div>';
    }).join('');
  }
  function secBuiltin(){
    var list = D.builtin.slice();
    if (CFILTER === 'used') list = list.filter(function(c){ return c.used > 0; });
    else if (CFILTER === 'unused') list = list.filter(function(c){ return !c.used; });
    list.sort(function(a, b){ return (b.used || 0) - (a.used || 0); });
    var used = D.builtin.filter(function(c){ return c.used > 0; }).length;
    var dispo = D.builtin.length - used;
    var fbtn = function(v, txt){ return '<button class="mini ' + (CFILTER === v ? 'actif' : '') + '" data-cfilter="' + v + '">' + txt + '</button>'; };
    var sw = list.map(function(c){
      return '<button class="sw" data-pick="' + esc(c.nom) + '|' + esc(c.hex) + '" title="' + esc(c.nom) + (c.used ? ' — ' + phrase(c.used, '${T("{0} produit")}', '${T("{0} produits")}') : ' ${T("— non utilisée")}') + '"' + (c.used ? '' : ' style="opacity:.55"') + '>'
        + '<span class="pt" style="background:' + esc(c.hex) + '"></span><span class="nm">' + esc(c.nom) + '</span>'
        + (c.used ? '<span class="pill used" style="font-size:.6875rem">' + c.used + '×</span>' : '') + '</button>';
    }).join('');
    return '<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:.4rem;margin-bottom:.5rem">'
      + '<span class="aide" style="margin:0">' + phrase(used, '${T("{0} utilisée")}', '${T("{0} utilisées")}') + ' · ' + phrase(dispo, '${T("{0} disponible")}', '${T("{0} disponibles")}') + '</span>'
      + '<span style="display:inline-flex;gap:.35rem;flex-wrap:wrap">' + fbtn('all', '${T("Toutes")}') + fbtn('used', '${T("Utilisées (")}' + used + ')') + fbtn('unused', '${T("Non utilisées (")}' + dispo + ')') + '</span></div>'
      + '<div class="aide" style="margin:0 0 .5rem">${T("Cliquez une couleur pour la sélectionner dans le formulaire d’ajout.")}</div>'
      + '<div class="swatches">' + sw + '</div>';
  }
  function vueColors(){
    var titres = { add:'${T("Ajouter une nouvelle couleur")}', codes:'${T("Codes couleur — SKU de variante")}',
      custom:'${T("Couleurs personnalisées (")}' + D.custom.length + ')', builtin:'${T("Couleurs intégrées (")}' + D.builtin.length + ')' };
    var inner = { add:secAdd, codes:secCodes, custom:secCustom, builtin:secBuiltin };
    var order = D.colOrder;
    return order.map(function(k, i){
      var collapsed = !!D.colCollapsed[k];
      return '<div class="reco-sec"><div class="reco-head" data-coltoggle="' + k + '">'
        + '<span class="caret">' + (collapsed ? '▸' : '▾') + '</span>'
        + '<span class="titre">' + esc(titres[k]) + '</span>'
        + '<span class="outils">'
        +   '<button class="mini" ' + (i === 0 ? 'disabled' : '') + ' data-colmove="' + k + '|-1" title="${T("Monter")}">↑</button>'
        +   '<button class="mini" ' + (i === order.length - 1 ? 'disabled' : '') + ' data-colmove="' + k + '|1" title="${T("Descendre")}">↓</button>'
        + '</span></div>'
        + (collapsed ? '' : '<div class="reco-body">' + inner[k]() + '</div>') + '</div>';
    }).join('');
  }

  /* ══ ONGLET CATÉGORIES ═════════════════════════════════════════════════════ */
  function catEditRow(cat){
    var isNew = !cat;
    return '<tr class="edit">'
      + '<td><input type="color" id="ic-color" aria-label="${T("Couleur de la catégorie")}" value="' + (cat ? esc(cat.color) : '#888888') + '" style="width:38px;height:30px;padding:2px"></td>'
      + '<td><input aria-label="${T("Nom FR")}" class="tinp" id="ic-name" value="' + (cat ? esc(cat.name) : '') + '" placeholder="${T("Nom FR")}"></td>'
      + '<td><input aria-label="${T("Nom EN")}" class="tinp" id="ic-nameen" value="' + (cat ? esc(cat.nameEN) : '') + '" placeholder="${T("Nom EN")}"></td>'
      + '<td><input aria-label="slug" class="tinp mono" id="ic-key" value="' + (cat ? esc(cat.catKey) : '') + '" placeholder="slug"' + (isNew ? '' : ' readonly style="opacity:.55"') + '></td>'
      + '<td><input aria-label="ROB" class="tinp mono" id="ic-code" value="' + (cat ? esc(cat.code) : '') + '" maxlength="6" placeholder="ROB" style="width:76px;text-transform:uppercase;font-weight:700"></td>'
      /* ⚠ DEUX CASES QUI S EXCLUENT, dans deux colonnes voisines : sans nom, le
         lecteur d ecran annonce << case a cocher, cochee >> deux fois de suite,
         et l on ne sait pas laquelle des deux on vient de decocher. Le nom
         reprend l en-tete de sa colonne (IA, Photos). */
      + '<td style="text-align:center"><input type="checkbox" id="ic-ai" aria-label="${T("Traitement par IA")}" ' + (!cat || cat.aiOn ? 'checked' : '') + ' data-excl="simple"></td>'
      + '<td style="text-align:center"><input type="checkbox" id="ic-simple" aria-label="${T("Photos simples")}" ' + (cat && cat.simpleOn ? 'checked' : '') + ' data-excl="ai"></td>'
      + '<td style="text-align:center;color:var(--tx2)">' + (isNew ? '—' : cat.used) + '</td>'
      + '<td style="text-align:right">' + (isNew ? '<label class="ic-ban"><input type="checkbox" id="ic-ban" checked> ${T("Bannières des 4 saisons (environ 0,24 $)")}</label> ' : '')
      + '<button class="ic prim" data-catsave="' + (cat ? esc(cat.id) : '') + '">✓</button> '
      + '<button class="ic" data-catcancel="1">×</button></td></tr>';
  }
  function vueCategories(){
    var cats = D.categories || [];
    var rows = cats.map(function(c){
      if (CATEDIT === c.id) return catEditRow(c);
      var edit = D.peut.edit ? '<button class="mini icb" data-catedit="' + esc(c.id) + '" title="${T("Modifier")}" aria-label="${T("Modifier")}">' + ICO_EDIT + '</button>' : '';
      var del = D.peut.supprime ? '<button class="mini icb danger" data-catdel="' + esc(c.id) + '" aria-label="${T("Supprimer")}" title="' + (c.used > 0 ? c.used + ' ' + szPl(c.used, '${T("produit — bloqué")}', '${T("produits — bloqué")}') : '${T("Supprimer")}') + '">' + ICO_DEL + '</button>' : '';
      return '<tr><td><span class="pastille" style="background:' + esc(c.color) + '"></span></td>'
        + '<td style="font-weight:600">' + esc(c.name) + '</td>'
        + '<td style="color:var(--tx2)">' + esc(c.nameEN || '—') + '</td>'
        + '<td><code>' + esc(c.catKey) + '</code></td>'
        + '<td><span class="mono" style="font-weight:700;background:rgba(150,130,105,.18);padding:.1rem .45rem;border-radius:4px">' + esc(c.code) + '</span></td>'
        + '<td style="text-align:center">' + (c.aiOn ? '<span style="color:var(--tx-or)" title="Canvas auto">✓</span>' : '<span style="color:var(--tx2)">—</span>') + '</td>'
        + '<td style="text-align:center">' + (c.simpleOn ? '<span style="color:var(--tx-or)">✓</span>' : '<span style="color:var(--tx2)">—</span>') + '</td>'
        + '<td style="text-align:center">' + c.used + '</td>'
        + '<td class="gestes"><span class="gs">' + edit + del + '</span></td></tr>';
    }).join('');
    var empty = (!cats.length && CATEDIT !== '__new__') ? '<tr><td colspan="9" class="vide">${T("Aucune catégorie — cliquez sur + pour en créer une.")}</td></tr>' : '';
    var plus = (D.peut.ajout && CATEDIT !== '__new__') ? '<button class="ic plus" data-catadd="1" title="${T("Ajouter")}">' + PLUS_SVG + '</button>' : '';
    return ''
      + '<div class="carte" style="overflow-x:auto"><table><thead><tr>'
      + '<th>${T("Couleur")}</th><th>${T("Nom affiché")}</th><th>${T("Nom EN")}</th><th>${T("Slug")}</th><th>${T("Code SKU")}</th>'
      + '<th style="text-align:center">${T("IA")}</th><th style="text-align:center">Photos</th><th style="text-align:center">${T("Produits")}</th>'
      + '<th style="width:90px;text-align:right">' + plus + '</th></tr></thead>'
      + '<tbody>' + (CATEDIT === '__new__' ? catEditRow(null) : '') + empty + rows + '</tbody></table></div>';
  }

  /* ══ ONGLET RÉACHAT ════════════════════════════════════════════════════════ */
  function vueReachat(){
    var r = D.reachat, ro = D.peut.edit ? '' : ' disabled';
    /* (2026-11-22, refonte) Deux réglages, deux cartes côte à côte : un titre, ce qu il fait, le champ et son bouton
       sur une ligne. Les boutons pleine largeur faisaient « formulaire » plus que « réglage ». */
    return '<div class="im-reglages">'
      + '<section class="im-reg"><h2><label for="rc-low">${T("Seuil général")}</label></h2>'
      + '<p>${T("Le seuil se règle à trois niveaux, <strong>le plus précis l’emporte</strong> : exception sur la variante, sinon seuil du produit, sinon celui-ci.")}<br>'
      + '${T("Actuellement :")} <strong>' + r.regles + '</strong> ' + szPl(r.regles, '${T("produit a son propre seuil,")}', '${T("produits ont leur propre seuil,")}')
      + ' <strong>' + r.exceptions + '</strong> ' + szPl(r.exceptions, '${T("variante fait exception.")}', '${T("variantes font exception.")}') + '</p>'
      + '<div class="ligne"><input type="number" min="0" step="1" id="rc-low" value="' + r.lowStockDefault + '"' + ro + '><span class="u">${T("unités")}</span>'
      + (D.peut.edit ? '<button class="prim" data-act="reachatlow">${T("Enregistrer le seuil")}</button>' : '') + '</div></section>'
      + '<section class="im-reg"><h2><label for="rc-buymax">${T("Limite d’achat par commande")}</label></h2>'
      + '<p>${T("Le nombre maximal d’exemplaires d’un même article dans une commande.")}</p>'
      + '<div class="ligne"><input type="number" min="1" step="1" id="rc-buymax" value="' + r.buyMax + '"' + ro + '><span class="u">${T("par article")}</span>'
      + (D.peut.edit ? '<button class="prim" data-act="reachatbuymax">${T("Enregistrer la limite")}</button>' : '') + '</div></section>'
      + '</div>';
  }

  /* ══ LE PIED ET L EXPORT, ONGLET PAR ONGLET (2026-09-24, #148) ═════════════
     ⚠⚠ HUIT ONGLETS, MAIS PAS HUIT FORMES — ET PAS HUIT REGISTRES NON PLUS.
     C est le meme cas qu << archives >> (quatre onglets, quatre jeux de
     colonnes), qui a ete EXCLUE de #148 pour ca. Ici la mesure donne cinq
     registres et une exception :

       sizes                      des jetons, mais une vraie liste (taille + usage)
       genres / ageGroups / styles UNE forme pour TROIS onglets
       labels                     nom FR/EN + couleur + usage
       colors                     la reference des couleurs (voir plus bas)
       categories                 la table la plus riche de l ecran
       reachat                    ❌ DEUX CHAMPS DE REGLAGE — PAS UNE LISTE

     🔴 << reachat >> N A NI PIED NI EXPORT, et ce n est pas un oubli : ce sont
     un seuil general et une limite d achat. Un fichier de deux reglages n aide
     personne — c est exactement la raison pour laquelle << apparence >> a ete
     retiree de #148 le meme jour. Un pied sous deux champs compterait quoi ?

     ⚠ UN SEUL PIED ET UN SEUL EXPORT, PILOTES PAR L ONGLET, plutot que six
     copies dans six fonctions de vue. Six copies, c est six occasions de
     diverger — et la sixieme qu on oublie de corriger.
     ⚠ LE PIED SE POSE APRES LA CARTE ET AVANT LE VOILE : apres la carte comme
     le font coupons et produits (conformite est l exception, parce qu elle
     empile quatre cartes) ; avant le voile parce qu un pied dessine par-dessus
     une boite ouverte flotterait au milieu de rien. */
  function compteOnglet(){
    if (TAB === 'sizes')      return (D.sizes || []).length;
    if (TAB === 'labels')     return (D.labels || []).length;
    if (TAB === 'colors')     return (D.custom || []).length + (D.builtin || []).length;
    if (TAB === 'categories') return (D.categories || []).length;
    return (D[TAB] || []).length;
  }
  /* ⚠ LES DEUX ALTERNATIVES EN ENTIER POUR CHAQUE ONGLET. Le depot a un banc
     pour ca (banc-pluriel-colle) : le pluriel ne se fabrique pas en ajoutant
     une lettre. La fonction plur() de ce fichier faisait exactement ca — elle a
     ete retiree le 2026-10-25 (audit) au profit de phrase().
     ⚠ Et le singulier porte son article (<< une taille >>), sinon l anglais
     dirait << 1 sizes >>. */
  function motsOnglet(n){
    var p = (n > 1);
    if (TAB === 'sizes')      return p ? '${T("tailles")}'     : '${T("une taille")}';
    if (TAB === 'labels')     return p ? '${T("étiquettes")}'  : '${T("une étiquette")}';
    if (TAB === 'colors')     return p ? '${T("couleurs")}'    : '${T("une couleur")}';
    if (TAB === 'categories') return p ? '${T("catégories")}'  : '${T("une catégorie")}';
    return p ? '${T("éléments")}' : '${T("un élément")}';
  }
  function piedOnglet(){
    if (TAB === 'reachat') return '';
    var n = compteOnglet();
    if (!n) return '';
    return szPied((n > 1 ? (n + ' ' + motsOnglet(n)) : motsOnglet(n)),
      '<button class="mini" data-act="exporter"><span class="ic">⬇</span>${T(" Exporter")}</button>');
  }

  /* ⚠ LE NOM DU FICHIER PORTE L ONGLET, et en toutes lettres plutot qu en cle
     interne : cinq fichiers sortis le meme jour se seraient ecrases sous un
     meme << invmeta-<date>.csv >>, et rien ne l aurait dit. */
  var NOMS_ONGLET = { sizes: 'tailles', genres: 'genres', ageGroups: 'groupes-age',
    styles: 'styles', labels: 'etiquettes', colors: 'couleurs', categories: 'categories' };

  function exporterOnglet(){
    /* ⚠⚠ LE MEME REFUS QUE piedOnglet, ECRIT ICI AUSSI — et ce n est pas une
       ceinture de plus. D.reachat est un OBJET (un seuil, une limite), pas un
       tableau : la branche generique ferait << D[TAB].map is not a function >>
       et tuerait le dessin. Aujourd hui ce chemin est injoignable puisque
       l onglet n a pas de bouton — mais faire reposer la surete d une fonction
       sur l ABSENCE d un bouton ailleurs, c est attendre le jour ou quelqu un
       ajoutera le bouton. La regle vit aux deux endroits qui l appliquent.
       ⚠ Trouve par une sonde : exporterOnglet() appele depuis dessiner() le
       temps d un passage du verificateur, pour executer ce que le controle ne
       clique jamais. */
    if (TAB === 'reachat') return;
    var jour = new Date().toISOString().slice(0, 10);
    var entetes, lignes;

    if (TAB === 'sizes') {
      /* ⚠ A L ECRAN C EST UN JETON AVEC UN CADENAS ; dans le fichier, l usage
         est un NOMBRE. Le cadenas dit << on ne peut pas la retirer >>, le
         nombre dit COMBIEN — et c est lui qu on trie. */
      entetes = ['${T("Taille")}', '${T("Produits")}', '${T("Groupes")}'];
      lignes = (D.sizes || []).map(function(s){ return [s.nom || '', Number(s.used || 0), ((D.G && D.G.groupes) || []).filter(function(g){ return g.tailles.some(function(t){ return t.nom === s.nom; }); }).map(function(g){ return g.nom; }).join(', ')]; });

    } else if (TAB === 'labels') {
      /* ⚠ L APERCU NE PART PAS : c est une pastille coloree, donc une IMAGE du
         nom qu on a deja en colonne. Ce qui part, c est la COULEUR en clair —
         elle se compare et se cherche, un carre de couleur non. */
      entetes = ['${T("Nom FR")}', '${T("Nom EN")}', '${T("Couleur")}', '${T("Produits")}'];
      lignes = (D.labels || []).map(function(l){
        return [l.label || '', l.labelEN || '', l.color || '', Number(l.used || 0)];
      });

    } else if (TAB === 'colors') {
      /* ⚠⚠ UN SEUL FICHIER POUR LES QUATRE SECTIONS, ET C EST UNE DECISION.
         L onglet empile un FORMULAIRE d ajout (rien a exporter), les codes SKU,
         les couleurs personnalisees et les integrees. Les trois dernieres
         decrivent LA MEME CHOSE — une couleur — vue sous trois angles :
         personnalisee ou non, son code de variante, son usage. Les separer
         donnerait trois fichiers qu il faudrait rapprocher a la main sur le
         nom, alors que c est exactement ce que le fichier doit faire pour lui.
         ⚠ Et ici la reunion NE CREE PAS de cellule vide ambigue : une couleur
         sans code SKU est une couleur qu aucun produit n emploie, et la colonne
         << Produits >> le dit a cote (0).
         ⚠ LE FILTRE << Utilisees / Non >> N EST PAS APPLIQUE, contrairement a
         la regle des listes filtrees. Raison : il ne filtre QUE la section des
         integrees, pas l onglet — l appliquer a un fichier qui porte aussi les
         personnalisees donnerait un melange que personne n a regarde. Le
         fichier est la REFERENCE complete, et la colonne << Produits >> permet
         de refaire le filtre dans le tableur. */
      var parNom = {};
      (D.codes || []).forEach(function(c){ parNom[c.nom] = c; });
      entetes = ['${T("Nom")}', '${T("Valeur hex")}', '${T("Origine")}',
        '${T("Code SKU")}', '${T("Code attribué automatiquement")}', '${T("Produits")}'];
      var rang = function(c, origine){
        var k = parNom[c.nom];
        return [c.nom || '',
          /* ⚠ UN DEGRADE N A PAS DE VALEUR HEX, et ecrire son code CSS dans une
             colonne << hex >> ferait mentir la colonne. On dit ce que c est. */
          (c.gradient ? '${T("dégradé")}' : (c.hex || '')),
          origine,
          k ? (k.code || '') : '',
          k ? (k.hasCode ? '${T("Non")}' : '${T("Oui")}') : '',
          Number(c.used || 0)];
      };
      lignes = (D.custom || []).map(function(c){ return rang(c, '${T("personnalisée")}'); })
        .concat((D.builtin || []).map(function(c){ return rang(c, '${T("intégrée")}'); }));

    } else if (TAB === 'categories') {
      /* ⚠ LES DEUX PICTOGRAMMES DEVIENNENT OUI/NON. A l ecran, << IA >> est un
         eclair et << Photos >> un crochet ; dans un tableur ce sont deux
         criteres sur lesquels on filtre. Un eclair ne se filtre pas. */
      entetes = ['${T("Nom affiché")}', '${T("Nom EN")}', '${T("Slug")}',
        '${T("Code SKU")}', '${T("Couleur")}', '${T("IA")}', '${T("Photos simples")}',
        '${T("Produits")}'];
      lignes = (D.categories || []).map(function(c){
        return [c.name || '', c.nameEN || '', c.catKey || '', c.code || '', c.color || '',
          c.aiOn ? '${T("Oui")}' : '${T("Non")}',
          c.simpleOn ? '${T("Oui")}' : '${T("Non")}',
          Number(c.used || 0)];
      });

    } else {
      /* genres, ageGroups, styles — une seule forme pour trois onglets. */
      entetes = ['${T("Clé interne")}', '${T("Étiquette FR")}', '${T("Étiquette EN")}',
        '${T("Produits")}'];
      lignes = (D[TAB] || []).map(function(it){
        return [it.key || '', it.label || '', it.labelEN || '', Number(it.used || 0)];
      });
    }

    if (!lignes.length) { dire('${T("Rien à exporter.")}', 'att'); return; }
    szExporter((NOMS_ONGLET[TAB] || 'attributs') + '-' + jour + '.csv',
      szCSV(entetes, lignes), '${T("La liste")}');
  }

  /* ══ DESSIN ════════════════════════════════════════════════════════════════ */
  function dessiner(){
    if (!D) return;
    dessinerOnglets();
    sous.textContent = D.peut.edit ? '' : '${T("Lecture seule")}';
    var h;
    if (TAB === 'sizes') h = vueSizes();
    else if (TAB === 'genres' || TAB === 'ageGroups' || TAB === 'styles') h = vueAttr(TAB);
    else if (TAB === 'labels') h = vueLabels();
    else if (TAB === 'colors') h = vueColors();
    else if (TAB === 'categories') h = vueCategories();
    else if (TAB === 'reachat') h = vueReachat();
    h += piedOnglet();
    if (EDITCOLOR) h += vueEditColor();
    corps.innerHTML = h;
    var sz = document.getElementById('sz-input');
    if (sz) sz.focus();
  }
  function vueEditColor(){
    return '<div class="voile" id="ec-voile"><div class="boite"><h3>${T("Modifier la couleur")}</h3>'
      + '<div class="champ" style="margin-bottom:.6rem"><label for="ec-name">${T("Nom")}</label><input id="ec-name" value="' + esc(EDITCOLOR.nom) + '" style="width:100%"></div>'
      + '<div class="champ"><label for="ec-hex">${T("Valeur hex")}</label><div style="display:flex;gap:.4rem;align-items:center">'
      +   '<input id="ec-hex" value="' + esc(EDITCOLOR.hex) + '" class="mono" style="flex:1">'
      +   '<input type="color" id="ec-picker" aria-label="${T("Choisir la couleur au nuancier")}" value="' + (EDITCOLOR.hex.charAt(0) === '#' && EDITCOLOR.hex.length <= 7 ? esc(EDITCOLOR.hex) : '#000000') + '" data-syncEc="1" style="width:38px;height:34px;padding:2px"></div></div>'
      + '<div class="pied-boite"><button data-eccancel="1">${T("Annuler")}</button><button class="prim" data-ecsave="1">${T("Enregistrer")}</button></div></div></div>';
  }

  /* ══ GESTES ════════════════════════════════════════════════════════════════ */
  function addSize(){
    var v = val('sz-input');
    if (!v.trim()) return;
    ecrire('invmeta:sizeAdd', { text: v }, function(r){ return r.added ? (r.added > 1 ? r.added + ' ${T("tailles ajoutées.")}' : '${T("Taille ajoutée.")}') : '${T("Cette taille existe déjà.")}'; });
  }
  function saveAttr(type){
    ecrire('invmeta:attrAdd', { type: type, key: val('at-key'), label: val('at-fr'), labelEN: val('at-en') }, function(){ ADDING = null; return '${T("Attribut ajouté.")}'; });
  }
  function saveLabel(){
    ecrire('invmeta:labelAdd', { fr: val('lb-fr'), en: val('lb-en'), color: val('lb-color') }, function(){ ADDING = null; return '${T("Étiquette ajoutée.")}'; });
  }
  function addColor(){
    ecrire('invmeta:colorAdd', { name: val('inv-color-name'), hex: val('inv-color-hex') }, function(r){ CVARIANTS = null; return '${T("Couleur «")} ' + r.nom + ' ${T("» ajoutée.")}'; });
  }
  function searchColor(){
    var nm = val('inv-color-name');
    if (!nm.trim()) { dire('${T("Entrez un nom de couleur d’abord.")}', 'att'); return; }
    appeler('invmeta:colorSearch', { name: nm }).then(function(r){
      if (!r || !r.ok) { CVARIANTS = null; dire('${T("Couleur non trouvée. Entrez la valeur hex à la main.")}', 'err'); dessiner(); return; }
      if (r.variants) { CVARIANTS = r.variants; dessiner(); dire(phrase(r.variants.length, '${T("{0} variante — cliquez pour choisir.")}', '${T("{0} variantes — cliquez pour choisir.")}'), 'bon'); return; }
      CVARIANTS = null;
      var hx = document.getElementById('inv-color-hex'); if (hx) hx.value = r.hex;
      var pk = document.getElementById('inv-color-picker'); if (pk) { try { pk.value = r.hex; } catch(e){} }
      dire('${T("Couleur trouvée :")} ' + r.hex + (r.source ? ' (' + r.source + ')' : ''), 'bon');
    });
  }
  function saveCode(nm){
    var el = document.getElementById('cc-' + nm);
    /* ⚠ « code » EST LE NOM DU CHAMP QUI PART PAR LE PONT, pas un texte. Il s etait
       enveloppe d un T() : en anglais l objet serait parti avec un autre nom et
       le code SKU ne se serait jamais enregistre, EN ANGLAIS SEULEMENT.
       ⚠ Et l entree qui le permettait etait « code » -> « code » : une valeur
       egale a sa cle ne change RIEN a l ecran, donc rien ne la signale. Elle a
       ete retiree du dictionnaire — c est la seule facon qu elle ne revienne
       pas se poser a la prochaine execution du poseur. */
    ecrire('invmeta:codeSave', { name: nm, code: el ? el.value : '' }, function(r){ return '${T("Code «")} ' + r.code + ' ${T("» enregistré pour «")} ' + r.nom + ' ».'; });
  }
  function saveEditColor(){
    /* (2026-11-27) On redessine APRES avoir retire EDITCOLOR : relire() a deja redessine, boite comprise,
       et sans ce second dessin elle restait ouverte apres l enregistrement (la fenetre fille ne se fermait pas). */
    ecrire('invmeta:colorEdit', { original: EDITCOLOR.nom, name: val('ec-name'), hex: val('ec-hex') }, function(){ EDITCOLOR = null; dessiner(); return '${T("Couleur mise à jour.")}'; });
  }
  function saveCat(id){
    var eb = document.getElementById('ic-ban'), banAuto = !id && !!(eb && eb.checked), cleBan = String(val('ic-key') || '').trim().toLowerCase(), nomBan = String(val('ic-name') || '').trim();
    ecrire('invmeta:catSave', {
      /* ⚠⚠ DEUX FOIS DU CODE SUR LA MEME LIGNE : le NOM du champ envoye par le
         pont, et l IDENTIFIANT de l element « ic-code ». Enveloppes tous les deux,
         la categorie serait repartie sans son code SKU — en anglais seulement. */
      id: id, name: val('ic-name'), nameEN: val('ic-nameen'), catKey: val('ic-key'), code: val('ic-code'),
      color: val('ic-color'),
      aiOn: (function(){ var e = document.getElementById('ic-ai'); return e ? e.checked : true; })(),
      simpleOn: (function(){ var e = document.getElementById('ic-simple'); return e ? e.checked : false; })(),
    }, function(r){ CATEDIT = null; return r.cree ? ('${T("Catégorie «")} ' + r.name + ' ${T("» créée (")}' + r.code + ').') : '${T("Catégorie mise à jour.")}'; })
    .then(function(ok){ if (ok && banAuto) bannieresCategorie(cleBan, nomBan); });
  }
  /* (2026-11-28, sa demande) UNE CATÉGORIE NEUVE A SES BANNIÈRES DE SAISON : 4 images (0,06 $ l'une), fidèles au thème de chaque
     saison, écrites dans la boutique préparée — à publier depuis Publication. Une à la fois ; un échec n'arrête pas les autres. */
  function bannieresCategorie(cle, nom){
    var S = [['printemps', '${T("printemps")}'], ['ete', '${T("été")}'], ['automne', '${T("automne")}'], ['hiver', '${T("hiver")}']], i = 0, faites = 0;
    (function suivant(){
      if (i >= S.length) { dire(faites + ' / 4 ${T("bannières de saison écrites dans la boutique préparée — à publier depuis Publication.")}', faites === 4 ? 'bon' : 'att'); return; }
      var s = S[i++]; dire('${T("Bannière")} ' + nom + ' · ' + s[1] + '… (' + i + ' / 4)');
      appeler('imagesboutique:banniere', [cle, s[0], nom, 0.06]).then(function(r){ if (r && r.ok) faites++; suivant(); });
    })();
  }
  function saveReachat(which){
    var arg = which === 'low' ? { lowStockDefault: val('rc-low') } : { buyMax: val('rc-buymax') };
    ecrire('invmeta:reachatSave', arg, function(){ return which === 'low' ? '${T("Seuil enregistré.")}' : '${T("Limite enregistrée.")}'; });
  }

  /* ══ ÉCOUTEURS ═════════════════════════════════════════════════════════════ */
  document.addEventListener('click', function(e){
    var t = e.target; if (!t || !t.closest) return;
    var b = t.closest('button'); if (!b) return;
    var g = function(n){ return b.getAttribute(n); };

    if (EDITCOLOR) {
      if (g('data-eccancel')) { EDITCOLOR = null; dessiner(); return; }
      if (g('data-ecsave')) { saveEditColor(); return; }
      return;
    }
    if (g('data-tab')) { TAB = g('data-tab'); ADDING = null; CATEDIT = null; CVARIANTS = null; if (TAB === 'sizes' && !D.G) { relire(); return; } dessiner(); return; }
    if (g('data-gt')) { gesteTaille(g('data-gt'), g('data-g') || '', g('data-v') || ''); return; }
    if (g('data-sizerm')) { var szR = g('data-sizerm');
      confirmerRetrait('${T("Retirer la taille")}', '${T("La taille")} « ' + szR + ' » ${T("sera retirée de la liste proposée dans les fiches produits.")}', '${T("Retirer la taille")}',
        function(){ ecrire('invmeta:sizeRemove', { sz: szR }, function(){ return '${T("Taille retirée.")}'; }); }); return; }
    if (g('data-attradd')) { ADDING = g('data-attradd'); dessiner(); var f = document.getElementById(ADDING === 'labels' ? 'lb-fr' : 'at-key'); if (f) f.focus(); return; }
    if (g('data-attrcancel')) { ADDING = null; dessiner(); return; }
    if (g('data-attrsave')) { saveAttr(g('data-attrsave')); return; }
    if (g('data-attrrm')) { var p = g('data-attrrm').split('|'); ecrire('invmeta:attrRemove', { type: p[0], key: p[1] }, function(){ return '${T("Attribut supprimé.")}'; }); return; }
    if (g('data-labelsave')) { saveLabel(); return; }
    if (g('data-labelrm')) { ecrire('invmeta:labelRemove', { key: g('data-labelrm') }, function(){ return '${T("Étiquette supprimée.")}'; }); return; }
    if (g('data-act') === 'exporter') { exporterOnglet(); return; }
    if (g('data-act') === 'coloradd') { addColor(); return; }
    if (g('data-act') === 'colorsearch') { searchColor(); return; }
    if (g('data-act') === 'codesassign') { ecrire('invmeta:codesAssign', {}, function(r){ return phrase(r.n, '${T("{0} code enregistré.")}', '${T("{0} codes enregistrés.")}'); }); return; }
    if (g('data-codesave')) { saveCode(g('data-codesave')); return; }
    /* (2026-11-27, phase 2) La boite s ouvre dans une VRAIE FENETRE (szBoite) ; les donnees se relisent a sa fermeture. */
    if (g('data-coloredit')) { var cp = g('data-coloredit').split('|'); var ec = { nom: cp[0], hex: cp[1] };
      szBoite('couleur', ec, function(){ EDITCOLOR = ec; dessiner(); }).then(function(r){ if (r) relire(); }); return; }
    if (g('data-colorrm')) { var coR = g('data-colorrm');
      confirmerRetrait('${T("Supprimer la couleur")}', '${T("La couleur")} « ' + coR + ' » ${T("sera supprimée de la liste des couleurs.")}', '${T("Supprimer la couleur")}',
        function(){ ecrire('invmeta:colorRemove', { name: coR }, function(){ return '${T("Couleur supprimée.")}'; }); }); return; }
    if (g('data-pick')) { var pk = g('data-pick').split('|'); var nEl = document.getElementById('inv-color-name'); var hEl = document.getElementById('inv-color-hex'); var pEl = document.getElementById('inv-color-picker'); if (nEl) nEl.value = pk[0]; if (hEl) hEl.value = pk[1]; if (pEl) { try { pEl.value = pk[1]; } catch(er){} } CVARIANTS = null; dire('« ' + pk[0] + ' ${T("» sélectionnée.")}', 'bon'); return; }
    if (g('data-cfilter')) { CFILTER = g('data-cfilter'); dessiner(); return; }
    if (g('data-coltoggle')) { appeler('invmeta:colToggle', { key: g('data-coltoggle') }).then(relire); return; }
    if (g('data-colmove')) { var mv = g('data-colmove').split('|'); appeler('invmeta:colMove', { key: mv[0], dir: parseInt(mv[1], 10) }).then(function(r){ if (r && r.ok) relire(); }); return; }
    if (g('data-catadd')) { CATEDIT = '__new__'; dessiner(); var cf = document.getElementById('ic-name'); if (cf) cf.focus(); return; }
    if (g('data-catedit')) { CATEDIT = g('data-catedit'); dessiner(); var ce = document.getElementById('ic-name'); if (ce) { ce.focus(); ce.select(); } return; }
    if (g('data-catcancel')) { CATEDIT = null; dessiner(); return; }
    if (g('data-catsave') !== null && g('data-catsave') !== undefined) { saveCat(g('data-catsave')); return; }
    if (g('data-catdel')) { var caR = g('data-catdel');
      confirmerRetrait('${T("Supprimer la catégorie")}', '${T("Cette catégorie sera supprimée de l’inventaire.")}', '${T("Supprimer la catégorie")}',
        function(){ ecrire('invmeta:catDelete', { id: caR }, function(r){ return '${T("Catégorie «")} ' + r.name + ' ${T("» supprimée.")}'; }); }); return; }
    if (g('data-act') === 'reachatlow') { saveReachat('low'); return; }
    if (g('data-act') === 'reachatbuymax') { saveReachat('buymax'); return; }
  });

  document.addEventListener('keydown', function(e){
    var gT = e.target && e.target.getAttribute ? e.target.getAttribute('data-gtaille') : '';
    if (gT) { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); gesteTaille('taille_plus', gT, e.target.value); return; } }
    else if (e.key === 'Enter' && e.target && e.target.id === 'gt-nom') { gesteTaille('creer', '', ''); return; }
    else if (e.key === 'Enter' && e.target && e.target.getAttribute && e.target.getAttribute('data-gnom')) { e.target.blur(); return; }
    if (e.target && e.target.id === 'sz-input') {
      if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addSize(); }
      else if (e.key === 'Backspace' && !e.target.value && D && D.sizes.length && D.peut.edit) {
        e.preventDefault();
        var last = D.sizes[D.sizes.length - 1];
        confirmerRetrait('${T("Retirer la taille")}', '${T("La taille")} « ' + last.nom + ' » ${T("sera retirée de la liste proposée dans les fiches produits.")}', '${T("Retirer la taille")}',
          function(){ ecrire('invmeta:sizeRemove', { sz: last.nom }, function(){ return '${T("Taille retirée.")}'; }); });
      }
      return;
    }
    if (e.key === 'Enter') {
      var id = e.target && e.target.id;
      if (id === 'at-key' || id === 'at-fr' || id === 'at-en') { if (ADDING) saveAttr(ADDING); return; }
      if (id === 'lb-fr' || id === 'lb-en') { saveLabel(); return; }
      if (id && id.indexOf('ic-') === 0) { saveCat(CATEDIT === '__new__' ? '' : CATEDIT); return; }
      if (id && id.indexOf('cc-') === 0) { saveCode(id.slice(3)); return; }
    }
    if (e.key === 'Escape') {
      if (EDITCOLOR) { EDITCOLOR = null; dessiner(); return; }
      if (ADDING) { ADDING = null; dessiner(); return; }
      if (CATEDIT) { CATEDIT = null; dessiner(); return; }
      if (P && P.fermer) P.fermer();
    }
  });

  // Le sélecteur de couleur natif recopie sa valeur dans le champ hex.
  document.addEventListener('input', function(e){
    var t = e.target; if (!t) return;
    if (t.getAttribute && t.getAttribute('data-syncHex')) { var h = document.getElementById('inv-color-hex'); if (h) h.value = t.value; }
    if (t.getAttribute && t.getAttribute('data-syncEc')) { var eh = document.getElementById('ec-hex'); if (eh) eh.value = t.value; }
  });
  // Les deux cases IA / Photos d une categorie sont exclusives.
  document.addEventListener('change', function(e){
    var t = e.target; if (!t || !t.getAttribute) return;
    var ex = t.getAttribute('data-excl');
    if (ex && t.checked) { var o = document.getElementById(ex === 'ai' ? 'ic-ai' : 'ic-simple'); if (o) o.checked = false; }
  });

  window.szModeAncre = function(actif){ document.documentElement.classList.toggle('ancre', !!actif); };

  charger().then(function(ok){
    if (!ok) return;
    ${ouvreAttr ? "ADDING = 'genres';" : ''}
    ${ouvreCat ? "CATEDIT = '__new__';" : ''}
    dessiner();
    // En fenetre fille (szBoite) : on rouvre la boite demandee, seule a l ecran.
    szBoiteSiDemandee({ couleur: function(a){ if (a && a.nom) { EDITCOLOR = { nom: String(a.nom), hex: String(a.hex || '') }; dessiner(); } } });
  });
})();
</script></body></html>`;
}

module.exports = { pageInvMeta };
