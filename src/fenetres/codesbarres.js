'use strict';

/*
 * FENÊTRE « IMPRESSION DE CODES-BARRES » — NATIVE
 * =============================================================================
 * Le geste d'entrepôt : choisir des variantes, bâtir une FILE d'étiquettes,
 * l'imprimer. La liste des produits vient du cœur du site
 * (Admin._codesbarresDonnees, la même règle que l'écran web) ; la grille des
 * variantes d'un produit vient de codesbarres:produit ; l'impression passe
 * par stock:etiquettes — la même voie et le même verdict que la fenêtre
 * Inventaire (imprimante du poste, jamais de boîte de dialogue muette).
 *
 * ⚠ LA FILE EST UNE LISTE EN MÉMOIRE DE CETTE PAGE, jamais le tableau
 * affiché : c'était le piège de l'écran web (une file lue dans le DOM), et la
 * raison d'extraire le cœur AVANT de dessiner cette fenêtre.
 *
 * ⚠ PAS D'IMPRESSION BLUETOOTH, ET PLUS NULLE PART — le 2026-08-21, sur sa
 * décision. Ce commentaire disait jusqu'ici « le Bluetooth reste le chemin de
 * la tablette web » : c'était FAUX depuis le lot 4a, où l'écran web des
 * codes-barres est devenu l'avis natif et a emporté le bouton avec lui. La
 * moitié vraie tenait : Web Bluetooth exige un geste dans la page qui l'appelle,
 * donc il ne peut PAS être rappelé d'ici, à travers le pont.
 * Ce qui a tranché n'est pas le code mais l'APPAREIL : l'administration se fait
 * depuis une Surface Windows depuis le 2026-07-27, où le Phomemo D245BT
 * s'appaire comme imprimante du poste et rentre par stock:etiquettes, comme
 * tout le reste. Web Bluetooth n'existait que parce qu'Android/Chrome ne voyait
 * pas la thermique comme une imprimante. `btprint.js` et
 * `Admin._bcPrintBluetooth` sont donc supprimés du site.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, JS_TUILES, CSS_JOUR, ICO, TETE } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('codesbarres');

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
.barreoutils{flex:0 0 auto;display:flex;gap:.5rem;align-items:center;flex-wrap:wrap}
/* ── La refonte de l Inventaire (2026-09-25) ── */
.rf-tb select{height:2.4rem;border-radius:10px;background:var(--f-0f1826);border-color:var(--v10);max-width:13rem}
.stk{display:flex;align-items:center;gap:.5rem}
.stk b{min-width:1.6rem;text-align:right}
.barreoutils .droite{margin-left:auto;display:flex;gap:.5rem;align-items:center;
  font-size:.78rem;color:var(--tx2)}
input[type=search],input[type=number],select,button{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.3rem .55rem}
input[type=search]{min-width:200px}
input[type=number]{width:4.2rem;text-align:center;padding:.2rem .3rem}
select,button{cursor:pointer}
input:focus,select:focus,button:focus{outline:none;border-color:var(--or)}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.4;cursor:default}
button.mini{padding:.12rem .42rem;font-size:.74rem}
button.prim{background:var(--or);border-color:var(--or);color:#1a1208;font-weight:700}
button.prim:hover:not(:disabled){background:var(--or-clair)}
button.danger{border-color:rgba(239,68,68,.5);color:var(--tx-err2)}
/* << Aucun scroll bar dans l application >> (2026-10-12) : le corps ne defile
   plus. Les deux colonnes prennent la hauteur qui reste ; a gauche, la liste
   des produits est BORNEE et sa hauteur reelle decide du nombre de lignes
   demandees au site (szAutoPagination) ; a droite, la FILE se lit par pages
   (data-pages) au lieu de s allonger sans fin. */
.corps.plein>.deux{flex:1 1 0;min-height:0}
.deux{display:flex;gap:.7rem;align-items:stretch}
.deux .principal{flex:1 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column}
.deux .cote{flex:0 0 320px;min-height:0;display:flex;flex-direction:column}
.deux .principal>.carte.plein{flex:1 1 0;min-height:0;display:flex;flex-direction:column}
.deux .principal>.carte.plein>.liste{flex:1 1 auto;min-height:0;overflow:hidden}
.deux .principal>.carte.plein>.pagi{flex:0 0 auto}
.cb-fcarte>*{flex:0 0 auto}
.cb-fcarte>.cb-flist{flex:1 1 auto;min-height:0}
@media (max-width:920px){.deux{flex-direction:column}
  .deux .principal,.deux .cote{flex:1 1 0;width:100%}}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;
  padding:.95rem 1.1rem}
.carte h2{margin:0 0 .45rem;font-size:.71rem;text-transform:uppercase;
  letter-spacing:.09em;color:var(--tx2);font-weight:700;display:flex;align-items:center;gap:.5rem}
table{width:100%;border-collapse:collapse;font-size:.84rem}
thead th{text-align:left;padding:.24rem .4rem;font-size:.6875rem;text-transform:uppercase;
  letter-spacing:.06em;color:var(--tx2);font-weight:700;border-bottom:1px solid var(--v10)}
tbody td{padding:.3rem .4rem;border-top:1px solid var(--v055);vertical-align:middle}
tbody .num{font-weight:700}
tbody .dt{font-size:.72rem;color:var(--tx2)}
.sku{font-family:'Courier New',monospace;font-size:.74rem;font-weight:800;color:var(--tx-or)}
.pill{display:inline-block;font-size:.6875rem;padding:.06rem .5rem;border-radius:99px;white-space:nowrap}
.pill.bon{background:rgba(34,197,94,.14);color:var(--tx-ok)}
.pill.att{background:rgba(245,158,11,.16);color:var(--tx-att)}
.pill.err{background:rgba(239,68,68,.16);color:var(--tx-err)}
.pill.neutre{background:rgba(148,163,184,.16);color:var(--tx-gris2)}
.pagi{display:flex;align-items:center;justify-content:flex-end;gap:.5rem;
  padding-top:.4rem;font-size:.74rem;color:var(--tx2)}
.vide{padding:1.2rem .6rem;text-align:center;color:var(--tx2);font-size:.84rem}
.stats{display:flex;gap:.45rem;margin-bottom:.5rem}
.stats .s{flex:1;text-align:center;background:var(--v04);border-radius:9px;padding:.4rem .3rem}
.stats .s .n{font-weight:800;font-size:1.15rem;line-height:1.2;color:var(--tx)}
/* Des comptes, pas une selection : neutres (2026-10-01). Specificite haussee :
   la regle des themes (.stats .s .n, couleur d accent) passe apres celle-ci. */
.carte .stats .s .n{color:var(--tx)}
html.jour .carte .stats .s .n{color:#1d2433}
.stats .s .l{font-size:.6875rem;text-transform:uppercase;letter-spacing:.05em;color:var(--tx2)}
.fileligne{display:flex;align-items:center;gap:.45rem;padding:.3rem 0;
  border-top:1px solid var(--v055);font-size:.8rem}
/* PAS << .info >> : le socle le peint en panneau BLEU en mode jour. */
.fileligne .finfo{flex:1 1 auto;min-width:0}
.fileligne .finfo .dt{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.voile{position:fixed;inset:0;background:rgba(6,10,18,.72);display:flex;
  align-items:center;justify-content:center;z-index:50;padding:1rem}
.boite{background:var(--f-carte2);border:1px solid var(--v14);border-radius:13px;
  max-width:34rem;width:100%;max-height:82vh;overflow:hidden;padding:.9rem 1rem;
  display:flex;flex-direction:column}
/* La boite ne defile plus (2026-10-12) : les variantes et les codes illisibles
   se lisent par pages (data-pages) ; le reste garde sa taille. */
.boite>*{flex:0 0 auto}
.boite>.rangs,.boite>ul{flex:0 1 auto;min-height:3rem}
.boite h3{margin:0 0 .6rem;font:700 .95rem/1.3 Georgia,serif}
.boite .rangs{display:flex;flex-direction:column}
.boite .rang{display:flex;align-items:center;gap:.55rem;padding:.3rem 0;
  border-top:1px solid var(--v055)}
.boite .rang label{flex:1 1 auto;display:flex;align-items:center;gap:.5rem;cursor:pointer}
.boite .pied-boite{display:flex;gap:.5rem;justify-content:flex-end;margin-top:.7rem}
.boite p{margin:.35rem 0;font-size:.85rem;line-height:1.55}
.boite ul{margin:.5rem 0 0;padding-left:0}
.boite li.item{list-style:none;background:var(--v05);border-radius:7px;
  padding:.35rem .55rem;margin-bottom:.3rem;font-size:.82rem;line-height:1.45}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;
  padding:.5rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

/** Page complète de la fenêtre native « Impression de codes-barres ». */
function pageCodesbarres(mode) {
  /* ⚠ IDENTIFIANT D OUVERTURE << lisibilite >> : le banc ne clique pas, et la
     surcouche du garde-fou n apparait qu au moment d imprimer. Sans lui,
     l ECRAN QUI EMPECHE L ERREUR resterait hors de tout controle — c est
     exactement le defaut qu on est en train de corriger. */
  const essai = String(mode || '') === 'lisibilite';
  return `${TETE()}
<title>${T("Impression de codes-barres — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.barcode}</span><h1>${T("Impression de codes-barres")}</h1>
  <span class="sous" id="sous"></span></div>
<div class="corps plein" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}${JS_TUILES('codesbarres')}
  var msg = document.getElementById('msg');
  var corps = document.getElementById('corps');

  var D = null;
  var Q = '';
  var CAT = '';
  var PAGE = 0;
  /* La taille de page est MESUREE (szAutoPagination, apres chaque dessin) :
     20 n est que le repli tant que la liste n a pas encore ete disposee. */
  var TAILLE = 20;
  /* ⚠ LA FILE : une liste en memoire — { pid, sku, name, size, color, qty }.
     Jamais relue du tableau affiche. */
  var FILE = [];
  var ESSAI_LISIBILITE = ${essai ? 'true' : 'false'};
  var PICKER = null;       // { id, nom, variantes } — le choix des variantes
  var VIDER_ARME = false;  // le bouton Vider demande une confirmation

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  /* Le bandeau de message : une seule regle, dans le socle (szDire) —
     tout verdict s efface seul apres cinq secondes, sauf ce qui se termine
     par des points de suspension, qui annonce un travail en cours. */
  function dire(t, cl, ci){ szDire(t, cl, ci); }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne donne pas accès à l’inventaire.")}',
    indisponible:       '${T("L’administration n’est pas encore chargée dans la fenêtre principale.")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    introuvable:        '${T("Cette fiche n’existe plus.")}',
    sans_sku:           '${T("Ce produit n’a pas de SKU — assignez-lui un SKU d’abord.")}',
    agent_absent:       '${T("L’impression n’est pas disponible dans la fenêtre principale.")}',
    aucune_etiquette:   '${T("La file d’impression est vide.")}',
    imprimante:         '${T("Aucune imprimante d’étiquettes prête. Vérifiez Configuration → Imprimantes.")}',
    impression:         '${T("L’impression a échoué. Vérifiez l’imprimante, puis réessayez.")}',
    echec:              '${T("L’opération a échoué.")}'
  };
  function expliquer(r){
    var m = r && r.motif;
    var t = MOTIFS[m] || ('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + esc(m || '?') + '.');
    if (r && r.detail) t += ' (' + esc(String(r.detail).slice(0, 120)) + ')';
    return t;
  }
  function appeler(op, args){
    var p;
    try { p = P.appeler.apply(P, [op].concat(args || [])); }
    catch (e) { return Promise.resolve({ ok: false, motif: 'pont_indisponible' }); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ ok: false, motif: 'pont_indisponible' });
    return p.then(function(r){ return r || { ok: false, motif: 'echec' }; })
            .catch(function(e){ return { ok: false, motif: 'echec', detail: (e && e.message) || e }; });
  }
  function vide(titre, detail){
    corps.innerHTML = '<div class="vide"><strong>' + esc(titre)
      + '</strong><div style="margin-top:.4rem">' + esc(detail || '') + '</div></div>';
  }

  function fileHtml(){
    /* ⚠⚠⚠ CES VARIABLES NE S APPELLENT PLUS << lignes >> NI << produits >>, ET
       C EST DELIBERE. Ce sont aussi les MOTS AFFICHES sous les trois compteurs :
       le poseur a donc enveloppe le NOM DE CODE dans sa declaration meme,
       et le banc sur-code l a refuse (11e signature). La page francaise serait
       restee juste, T rendant le meme mot ; en anglais la variable se serait
       appelee << lines >> et la fenetre serait morte. Un nom de code ne doit
       jamais pouvoir etre une cle de dictionnaire. */
    var nbLignes = FILE.length;
    var etiquettes = FILE.reduce(function(n, it){ return n + (parseInt(it.qty, 10) || 0); }, 0);
    var parProduit = {};
    FILE.forEach(function(it){ parProduit[it.pid] = true; });
    /* ⚠ szTuiles(...) ENVELOPPE, il ne remplace rien : le bandeau est ecrit tel
       quel, la piece commune y ajoute le bouton de repli et l etat retenu pour
       ce poste. Voir JS_TUILES dans socle.js. */
    var h = '<div class="carte sz-pagee cb-fcarte"><h2>${T("File d’impression")}</h2>'
      + szTuiles('<div class="stats">'
      /* ⚠ Le singulier et le pluriel, chacun entier : coupes en morceaux, ils ne
         laissaient au poseur que des bouts de mots. */
      + '<div class="s"><div class="n">' + Object.keys(parProduit).length + '</div><div class="l">'
      + (Object.keys(parProduit).length > 1 ? '${T("produits")}' : '${T("produit")}') + '</div></div>'
      + '<div class="s"><div class="n">' + nbLignes + '</div><div class="l">'
      + (nbLignes > 1 ? '${T("lignes")}' : '${T("ligne")}') + '</div></div>'
      + '<div class="s"><div class="n">' + etiquettes + '</div><div class="l">'
      + (etiquettes > 1 ? '${T("étiquettes")}' : '${T("étiquette")}') + '</div></div>'
      + '</div>');
    if (!FILE.length) {
      h += '<div class="vide">${T("Rien à imprimer. Choisissez des variantes à gauche.")}</div>';
    } else {
      /* La file en PAGES (data-pages) : cent lignes ne poussent plus les
         boutons Imprimer et Vider sous le bas de la fenetre. */
      h += '<div class="cb-flist" data-pages="cb-file">' + FILE.map(function(it, i){
        return '<div class="fileligne">'
          + '<div class="finfo"><div class="dt"><strong>' + esc(it.name) + '</strong></div>'
          + '<div class="dt">' + esc(it.size) + ' / ' + esc(it.color)
          + ' · <span class="sku">' + esc(it.sku) + '</span></div></div>'
          + '<button class="mini" data-fmoins="' + i + '" title="${T("Moins")}">−</button>'
          + '<span style="min-width:1.8rem;text-align:center;font-weight:800">' + it.qty + '</span>'
          + '<button class="mini" data-fplus="' + i + '" title="${T("Plus")}">+</button>'
          + '<button class="mini" data-fret="' + i + '" title="${T("Retirer")}">✕</button>'
          + '</div>';
      }).join('') + '</div>';
    }
    h += '<div style="display:flex;gap:.5rem;margin-top:.6rem">'
      + '<button class="danger" id="cb-vider"' + (FILE.length ? '' : ' disabled') + '>'
      + '<span class="ic">🗑</span> ${T("Vider")}' + '</button>'
      + '<button class="prim" id="cb-imprimer" style="flex:1"' + (FILE.length ? '' : ' disabled') + '><span class="ic">🖨</span> ${T("Imprimer ")}'
      + (etiquettes ? etiquettes + (etiquettes > 1 ? '${T(" étiquettes")}' : '${T(" étiquette")}') : '') + '</button>'
      + '</div>'
      /* ⚠⚠ LA PLANCHE D ESSAI, ET ELLE N EST PAS UN GADGET. Eprouver
         l imprimante demandait jusqu ici de mettre de VRAIS produits en file et
         d imprimer de vraies etiquettes de marchandise — personne ne fait ca
         pour verifier un reglage, et l essai restait a faire indefiniment.
         ⚠ ELLE NE TOUCHE AUCUN PRODUIT : trois codes fabriques, choisis AUTOUR
         DE LA LIMITE de lisibilite de ce poste (voir plancheEssai). Le
         troisieme ne doit PAS se scanner — c est le resultat le plus utile.
         ⚠ EN DEHORS DE LA FILE, et volontairement : elle ne s ajoute pas au
         travail en cours, elle ne le vide pas non plus. */
      + '<div style="margin-top:.55rem;border-top:1px solid var(--v07);padding-top:.55rem">'
      + '<button id="cb-planche" style="width:100%"><span class="ic">📏</span> '
      + '${T("Imprimer une planche d’essai")}</button>'
      + '<div style="font-size:.7rem;color:var(--tx2);margin-top:.3rem;line-height:1.5">'
      + '${T("Trois codes d’essai autour de la limite de lisibilité de cette imprimante. Le dernier ne doit PAS se scanner : c’est ce qui vous dit où est la limite. Aucun produit n’est touché.")}'
      + '</div></div>'
      + '</div>';
    return h;
  }

  function dessiner(){
    if (!D) { corps.innerHTML = '<div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div>'; return; }
    /* ══ LA REFONTE DE L INVENTAIRE, APPLIQUEE AUX CODES-BARRES (2026-09-25) ══
       Barre a loupe sur une ligne ; ligne riche comme a l Inventaire (initiale
       de la categorie, nom en gras, SKU et categorie dessous) ; le stock en
       chiffre et en pastille a point. Crochets gardes : #cb-q, #cb-cat,
       data-choisir, data-toutstock, #cb-prec, #cb-suiv, la file et le voile. */
    var h = '<div class="carte" style="margin-bottom:.6rem"><div class="rf-tb">'
      + '<label class="rf-rch">${ICO.loupe}<input aria-label="${T("Nom ou SKU")}" type="search" id="cb-q" placeholder="${T("Nom ou SKU…")}" value="' + esc(Q) + '"></label>'
      + '<select id="cb-cat"><option value="">${T("Toutes les catégories")}</option>'
      + (D.cats || []).map(function(c){
          /* Le NOM se traduit a l affichage, comme dans les lignes ; la valeur (c.cle) jamais (2026-10-25, audit). */
          return '<option value="' + esc(c.cle) + '"' + (CAT === c.cle ? ' selected' : '') + '>' + esc(szTd(c.nom)) + '</option>';
        }).join('')
      + '</select>'
      + '<span class="rf-droite"><span class="dt">' + (D.total || 0) + (D.total > 1 ? '${T(" produits")}' : '${T(" produit")}') + '</span></span>'
      + '</div></div>';

    h += '<div class="deux"><div class="principal"><div class="carte plein">';
    var rows = D.lignes || [];
    if (!rows.length) {
      h += '<div class="vide">${T("Aucun produit trouvé.")}</div>';
    } else {
      h += '<div class="liste"><table><thead><tr><th>${T("Produit")}</th>'
        + '<th>${T("Stock")}</th><th style="text-align:right">${T("Ajouter")}</th></tr></thead><tbody>'
        + rows.map(function(r){
            var actions = r.sku
              ? '<button class="mini" data-choisir="' + esc(r.id) + '"><span class="ic">🏷️</span> ${T("Étiquettes")}</button>'
                + (r.stock > 0 ? ' <button class="mini" data-toutstock="' + esc(r.id) + '" title="${T("Ajouter toutes les variantes en stock (quantité = stock)")}">${T("+ Stock")}</button>' : '')
              : '<span class="dt">${T("SKU requis")}</span>';
            return '<tr>'
              + '<td><div class="rf-prod">' + szVignette(r.image, szTd(r.categorie) || r.nom, r.couleurCat, szTd(r.categorie || ''))
              + '<div style="min-width:0"><div class="rf-nom">' + esc(r.nom) + '</div>'
              + '<div class="rf-sous">' + (r.sku ? '<span class="rf-code">' + esc(r.sku) + '</span>' : '<span>${T("sans SKU")}</span>')
              + (r.categorie ? '<span>·</span><span>' + esc(szTd(r.categorie)) + '</span>' : '') + '</div></div></div></td>'
              + '<td><div class="stk"><b>' + r.stock + '</b>' + (r.stock === 0 ? '<span class="rf-pill rouge">${T("Rupture")}</span>'
                : r.bas ? '<span class="rf-pill ambre">${T("bas")}</span>' : '') + '</div></td>'
              + '<td style="text-align:right;white-space:nowrap">' + actions + '</td>'
              + '</tr>';
          }).join('')
        + '</tbody></table></div>';
      /* ⚠ Le pied de pages est TOUJOURS pose, meme sur une seule page : s il
         apparaissait apres la mesure, il mangerait la hauteur deja comptee. */
      if (rows.length) {
        h += '<div class="pagi">'
          + '<button class="mini" id="cb-prec"' + (D.page <= 0 ? ' disabled' : '') + '>◀</button>'
          + '<span>${T("Page ")}' + (D.page + 1) + ' / ' + D.pages + '</span>'
          + '<button class="mini" id="cb-suiv"' + (D.page >= D.pages - 1 ? ' disabled' : '') + '>▶</button>'
          + '</div>';
      }
    }
    h += '</div></div><div class="cote" id="cb-file">' + fileHtml() + '</div></div>';

    if (PICKER) {
      h += '<div class="voile" id="cb-voile"><div class="boite">'
        + '<h3><span class="ic">🏷️</span> ' + esc(PICKER.nom) + '${T(" — choisir les variantes")}</h3>'
        + '<div class="rangs" data-pages="cb-variantes">'
        + PICKER.variantes.map(function(v, i){
            var deja = null;
            FILE.forEach(function(it){ if (it.sku === v.sku) deja = it; });
            var qte = deja ? deja.qty : (v.stock > 0 ? v.stock : 1);
            return '<div class="rang">'
              + '<label><input type="checkbox" data-vcoche="' + i + '"' + ((deja || v.stock > 0) ? ' checked' : '') + '>'
              + '<span>' + esc(v.taille) + ' / ' + esc(v.couleur) + '</span>'
              + '<span class="sku">' + esc(v.sku) + '</span>'
              + '<span class="dt">${T("stock : ")}' + v.stock + '</span></label>'
              + '<input type="number" min="1" value="' + qte + '" data-vqte="' + i + '"'
      +   ' aria-label="' + esc('${T("Quantité à imprimer — ")}' + (v.taille || '') + ' / ' + (v.couleur || '')) + '">'
              + '</div>';
          }).join('')
        + '</div>'
        + '<div class="pied-boite">'
        + '<button id="cb-p-annuler">${T("Annuler")}</button>'
        + '<button class="prim" id="cb-p-ajouter">${T("＋ Ajouter à la file")}</button>'
        + '</div></div></div>';
    }
    corps.innerHTML = h;
    brancher();
    // La mesure : combien de lignes tiennent VRAIMENT dans la liste bornee.
    szAutoPagination('.liste', function(n){ if (n === TAILLE) return; TAILLE = n; PAGE = 0; charger(); });
  }

  function redessinerFile(){
    var el = document.getElementById('cb-file');
    if (el) { el.innerHTML = fileHtml(); brancherFile(); }
    else dessiner();
  }

  function brancherFile(){
    var v = document.getElementById('cb-vider');
    if (v) v.onclick = function(){
      if (!FILE.length) return;
      if (!VIDER_ARME) {
        var nEt = FILE.reduce(function(s, it){ return s + (Number(it.qty) || 0); }, 0);
        szConfirmer({ danger: true, titre: '${T("Vider la file d’impression")}',
          texte: '${T("Toutes les lignes de la file d’impression seront retirées. Aucune étiquette ne sera imprimée et aucun stock n’est modifié.")}',
          details: [['${T("Lignes")}', String(FILE.length)], ['${T("Étiquettes")}', String(nEt)]],
          oui: '${T("Vider la file")}' }).then(function(ok){ if (ok) { VIDER_ARME = true; v.click(); } });
        return;
      }
      VIDER_ARME = false; FILE = []; redessinerFile();
      dire('${T("File vidée.")}');
    };
    var imp = document.getElementById('cb-imprimer');
    if (imp) imp.onclick = imprimer;
    var pl = document.getElementById('cb-planche');
    if (pl) pl.onclick = planche;
  }

  /* ⚠ LA PLANCHE PASSE PAR LA MEME VOIE D IMPRESSION QUE TOUT LE RESTE
     (stock:etiquettes) : une seconde voie d impression serait une seconde
     facon de se tromper, et celle qu on eprouve ne serait plus celle qui sert.
     ⚠ ET ELLE NE PASSE PAS PAR LE GARDE-FOU DE LISIBILITE : il refuserait le
     troisieme code, qui est la EXPRES pour ne pas se scanner. */
  function planche(){
    var b = document.getElementById('cb-planche');
    if (b) b.disabled = true;
    dire('${T("Préparation de la planche d’essai…")}');
    appeler('etiquettes:planche', []).then(function(p){
      /* ⚠ UNE ETIQUETTE TROP ETROITE N EST PAS UNE PANNE, C EST UN VERDICT.
         Meme le code le plus court n y tiendrait pas : on le DIT, plutot que
         d imprimer une planche qui se contredirait ligne apres ligne. */
      if (p && p.ok && p.tropEtroit) {
        if (b) b.disabled = false;
        dire('${T("Étiquette trop étroite : à {0} po et {1} ppp, même le code le plus court ({2} modules) dépasse la limite de {3}. Aucun code-barres ne se scannera sur ce format.")}'
            .split('{0}').join(p.largeurPo).split('{1}').join(p.dpi)
            .split('{2}').join(p.modulesMini).split('{3}').join(p.limiteModules), 'err');
        return;
      }
      if (!p || !p.ok || !(p.items || []).length) {
        if (b) b.disabled = false;
        dire(expliquer(p), 'err');
        return;
      }
      appeler('stock:etiquettes', [p.items]).then(function(r){
        if (b) b.disabled = false;
        if (!r || !r.ok) { dire(expliquer(r), 'err'); return; }
        /* ⚠ ON DIT LES CHIFFRES DE CE POSTE — largeur, resolution, limite. Une
           planche qui sort sans eux laisse deviner ce qu on vient de mesurer.
           ⚠⚠ UNE PHRASE A TROUS, PAS DES MORCEAUX COLLES. Ecrite en fragments
           (<< po · >>, << ppp · limite >>, << modules >>), elle aurait demande
           quatre entrees de dictionnaire qui ne veulent rien dire seules — et
           l ordre des mots n est pas le meme d une langue a l autre. */
        dire('${T("{0} étiquettes d’essai envoyées — {1} po, {2} ppp, limite {3} modules.")}'
            .split('{0}').join(p.items.length)
            .split('{1}').join(p.largeurPo)
            .split('{2}').join(p.dpi)
            .split('{3}').join(p.limiteModules)
          + (p.sansTropLong ? ' ${T("Aucun code trop long n’a pu être fabriqué : cette étiquette est large.")}' : ''),
          'bon');
      });
    });
  }

  function brancher(){
    var q = document.getElementById('cb-q');
    if (q) {
      q.oninput = function(){
        Q = q.value; PAGE = 0;
        clearTimeout(window._cbq);
        window._cbq = setTimeout(function(){ charger(true); }, 300);
      };
    }
    var cat = document.getElementById('cb-cat');
    if (cat) cat.onchange = function(){ CAT = cat.value; PAGE = 0; charger(); };
    var bp = document.getElementById('cb-prec');
    if (bp) bp.onclick = function(){ PAGE = Math.max(0, (D.page || 0) - 1); charger(); };
    var bs = document.getElementById('cb-suiv');
    if (bs) bs.onclick = function(){ PAGE = (D.page || 0) + 1; charger(); };
    brancherFile();
    var pa = document.getElementById('cb-p-annuler');
    if (pa) pa.onclick = function(){ PICKER = null; dessiner(); };
    var pj = document.getElementById('cb-p-ajouter');
    if (pj) pj.onclick = ajouterDuPicker;
  }

  corps.onclick = function(ev){
    var t = ev.target;
    if (!t || !t.closest) return;
    var ch = t.closest('[data-choisir]');
    if (ch) { ouvrirPicker(ch.getAttribute('data-choisir'), false); return; }
    var ts = t.closest('[data-toutstock]');
    if (ts) { ouvrirPicker(ts.getAttribute('data-toutstock'), true); return; }
    var fm = t.closest('[data-fmoins]');
    if (fm) { var i = +fm.getAttribute('data-fmoins'); if (FILE[i]) { FILE[i].qty -= 1; if (FILE[i].qty <= 0) FILE.splice(i, 1); redessinerFile(); } return; }
    var fp = t.closest('[data-fplus]');
    if (fp) { var j = +fp.getAttribute('data-fplus'); if (FILE[j]) { FILE[j].qty += 1; redessinerFile(); } return; }
    var fr = t.closest('[data-fret]');
    if (fr) { FILE.splice(+fr.getAttribute('data-fret'), 1); redessinerFile(); return; }
  };

  /* Le choix des variantes. toutStock = le raccourci << + Stock >> : toutes
     les variantes en stock partent dans la file, quantite = stock, sans boite. */
  function ouvrirPicker(pid, toutStock){
    dire('${T("Lecture des variantes…")}');
    appeler('codesbarres:produit', [pid]).then(function(r){
      if (!r || !r.ok) { dire(expliquer(r), 'err'); return; }
      dire('');
      if (toutStock) {
        var ajouts = 0;
        (r.variantes || []).forEach(function(v){
          if ((v.stock || 0) <= 0) return;
          var deja = null;
          FILE.forEach(function(it){ if (it.sku === v.sku) deja = it; });
          if (deja) deja.qty = v.stock;
          else FILE.push({ pid: r.id, sku: v.sku, name: r.nom, size: v.taille, color: v.couleur, qty: v.stock });
          ajouts++;
        });
        if (!ajouts) { dire('${T("Aucune variante en stock pour ce produit.")}', 'err'); return; }
        redessinerFile();
        return;
      }
      /* (2026-11-27, phase 2) Le choix des variantes s ouvre dans une VRAIE FENETRE ; elle rend les lignes
         choisies (szBoiteRendre) et c est ICI, dans la file de cette fenetre, qu elles sont ajoutees. */
      szBoite('variantes', r, function(){ PICKER = r; dessiner(); }).then(function(res){
        if (res && res.valeur && res.valeur.choix) appliquerChoix(res.valeur.choix);
      });
    });
  }

  // Les lignes choisies rejoignent la file d impression (la meme quantite remplace l ancienne).
  function appliquerChoix(choix){
    var ajouts = 0;
    (choix || []).forEach(function(c){
      var deja = null;
      FILE.forEach(function(it){ if (it.sku === c.sku) deja = it; });
      if (deja) deja.qty = c.qty;
      else FILE.push({ pid: c.pid, sku: c.sku, name: c.name, size: c.size, color: c.color, qty: c.qty });
      ajouts++;
    });
    dessiner();
    if (!ajouts) dire('${T("Aucune variante cochée avec une quantité au-dessus de zéro.")}', 'err');
  }

  function ajouterDuPicker(){
    if (!PICKER) return;
    var choix = [];
    PICKER.variantes.forEach(function(v, i){
      var cb = document.querySelector('[data-vcoche="' + i + '"]');
      if (!cb || !cb.checked) return;
      var qi = document.querySelector('[data-vqte="' + i + '"]');
      var qte = parseInt(qi && qi.value, 10) || 0;
      if (qte <= 0) return;
      choix.push({ pid: PICKER.id, sku: v.sku, name: PICKER.nom, size: v.taille, color: v.couleur, qty: qte });
    });
    PICKER = null;
    // En fenetre fille : on rend le choix a la mere (la fenetre se ferme avec la boite).
    if (window.__szBoite) { szBoiteRendre({ choix: choix }); dessiner(); return; }
    appliquerChoix(choix);
  }

  /* Une surcouche jetable, posee dans le corps du document. La surcouche du
     choix de variantes, elle, est dessinee par l etat PICKER : celle-ci est
     ponctuelle et ne survit pas a un redessin, ce qui est exactement voulu. */
  function voile(html, apres){
    var v = document.createElement('div');
    v.className = 'voile';
    v.innerHTML = '<div class="boite">' + html + '</div>';
    document.body.appendChild(v);
    var fermer = function(){ if (v.parentNode) v.parentNode.removeChild(v); };
    if (apres) apres(fermer);
    return fermer;
  }

  /* ══ LE GARDE-FOU DU CODE ILLISIBLE ══════════════════════════════════════
     Le pire defaut du lot, vecu a l entrepot : l etiquette sort JOLIE et ne se
     scanne pas. Le controle existait deja cote site, mais il criait dans une
     bulle de la fenetre PRINCIPALE — invisible derriere celle-ci — et il
     criait PENDANT que les etiquettes partaient. On demande donc le verdict
     AVANT le premier envoi, et on laisse le choix. */
  function imprimer(){
    if (!FILE.length) return;
    var imp = document.getElementById('cb-imprimer');
    if (imp) imp.disabled = true;
    dire('${T("Vérification de la lisibilité…")}');
    appeler('etiquettes:lisibilite', [FILE.slice()]).then(function(v){
      // ⚠ Un controle qui ECHOUE ne doit pas bloquer l impression : ce serait
      // remplacer un defaut rare par une panne totale. On le dit, et on passe.
      if (!v || !v.ok) { dire('${T("Lisibilité non vérifiable — impression lancée.")}', 'att'); lancer(); return; }
      if (!(v.problemes || []).length) { lancer(); return; }
      avertirLisibilite(v);
    });
  }

  function avertirLisibilite(v){
    var p = v.problemes;
    /* (2026-11-27) Une vraie fenetre de l application (szConfirmer), plus une surimpression.
       Chaque code fautif est une ligne de la liste : son SKU, son nom, et la largeur qu il lui faudrait.
       La fenetre ne montre que 14 lignes : au-dela, on le DIT au lieu de couper en silence. */
    var lignes = p.map(function(x){
      return [x.sku, x.nom, x.modules + '${T(" modules · il faudrait une ")}' + '${T("étiquette d’au moins ")}'
        + szNombre(x.largeurMiniPo) + '${T(" po")}'].filter(Boolean).join(' — ');
    });
    if (lignes.length > 14) lignes = lignes.slice(0, 13).concat([('… ' + '${T("et {0} autres")}').split('{0}').join(p.length - 13)]);
    // ⚠ « prudent » : le foyer sur Annuler. Imprimer quand meme est le choix par
    // defaut de personne — Annuler doit rester le geste facile.
    szConfirmer({
      titre: '${T("Ces codes ne se scanneront pas")}',
      texte: '${T("Sur une étiquette de {0} po à {1} ppp, {2} : la barre la plus fine tomberait à 1 point, sous le seuil de lecture des lecteurs.")}'
          .split('{0}').join(szNombre(v.largeurPo)).split('{1}').join(String(v.dpi))
          .split('{2}').join(p.length > 1 ? '${T("ces codes sont trop longs")}' : '${T("ce code est trop long")}')
        + ' ${T("L’étiquette s’imprimera correctement — mais elle ne se lira pas.")}',
      listeTitre: '${T("Codes concernés :")}',
      liste: lignes,
      note: '${T("Deux leviers : raccourcir le code couleur (Inventaire → Attributs → Couleurs) ou passer à une étiquette plus large. Une imprimante 300 ppp règle aussi le cas.")}',
      oui: '${T("Imprimer quand même")}',
      prudent: true
    }).then(function(oui){
      if (oui) { lancer(); return; }
      var b = document.getElementById('cb-imprimer');
      if (b) b.disabled = false;
      dire('${T("Impression annulée.")}', 'att');
    });
  }

  function lancer(){
    var total = FILE.reduce(function(n, it){ return n + (parseInt(it.qty, 10) || 0); }, 0);
    dire('${T("Impression de ")}' + total + (total > 1 ? '${T(" étiquettes…")}' : '${T(" étiquette…")}'));
    var imp = document.getElementById('cb-imprimer');
    if (imp) imp.disabled = true;
    appeler('stock:etiquettes', [FILE.slice()]).then(function(r){
      if (r && r.ok) {
        var n = (r.envoyees || total);
        // ⚠ FILET : si l impression a quand meme rencontre un code illisible
        // (controle contourne, ou un cas que le calcul n avait pas vu), on le
        // DIT ici. Cet avertissement se perdait dans la fenetre principale.
        var av = r.avertissements || [];
        dire(n + (n > 1 ? '${T(" étiquettes envoyées")}' : '${T(" étiquette envoyée")}')
          + (r.imprimante ? '${T(" à « ")}' + r.imprimante + ' »' : '') + '.'
          + (av.length ? ' ' + esc(av[0].sku) + '${T(" ne se scannera pas (")}'
             + av[0].points + '${T(" point par barre).")}' : ''), av.length ? 'att' : 'bon');
        FILE = [];
        redessinerFile();
      } else {
        dire(expliquer(r), 'err');
        if (imp) imp.disabled = false;
      }
    });
  }

  var enCours = false, RELANCE = false;
  function charger(garderSaisie){
    if (enCours) { RELANCE = true; return; }
    enCours = true;
    appeler('codesbarres:liste', [{ q: Q, cat: CAT, page: PAGE, taille: TAILLE }]).then(function(r){
      enCours = false;
      if (RELANCE) { RELANCE = false; charger(garderSaisie); return; }
      if (!r || !r.ok) { vide('${T("Codes-barres indisponibles")}', expliquer(r)); return; }
      D = r;
      dire('');
      if (garderSaisie) redessinerSansPerdreLaSaisie();
      else dessiner();
      szBoiteSiDemandee({ variantes: function(r){ if (r && r.variantes) { PICKER = r; dessiner(); } } });
    });
  }

  /* ⚠ NE JAMAIS REDESSINER LE CHAMP SOUS LES DOIGTS. */
  function redessinerSansPerdreLaSaisie(){
    var q = document.getElementById('cb-q');
    var debut = q ? q.selectionStart : null;
    var fin = q ? q.selectionEnd : null;
    dessiner();
    var q2 = document.getElementById('cb-q');
    if (q2) {
      q2.focus({ preventScroll: true });
      try { if (debut != null) q2.setSelectionRange(debut, fin); } catch (e) {}
    }
  }

  /* ⚠ ACTUALISATION POUSSEE PAR LA COQUILLE : un stock qui bouge fait relire
     la page — jamais pendant une saisie, ni pendant le CHOIX des variantes
     (on redessinerait la boite sous les doigts). La FILE, elle, ne bouge pas. */
  window.szActualiser = function(){
    if (PICKER) return;
    var q = document.getElementById('cb-q');
    if (q && document.activeElement === q && q.value) return;
    charger();
  };
  window.szRevenir = function(){ if (!PICKER) charger(); };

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
      if (PICKER) { PICKER = null; dessiner(); return; }
      /* (2026-10-25, audit) Echap ferme d abord la surcouche ouverte (<< Ces codes ne
         se scanneront pas >>) — par son bouton Annuler, qui rend aussi le bouton
         Imprimer — et jamais la fenetre en jetant une file construite a la main. */
      var vo = document.querySelector('.voile');
      if (vo) { var vn = document.getElementById('v-non'); if (vn) vn.click(); else if (vo.parentNode) vo.parentNode.removeChild(vo); return; }
      if (FILE.length) {
        szConfirmer({ danger: true, titre: '${T("Fermer et perdre la file ?")}',
          texte: '${T("La file d’impression n’existe que dans cette fenêtre : elle sera perdue.")}',
          oui: '${T("Fermer et perdre la file")}' }).then(function(ok){ if (ok) P.fermer(); });
        return;
      }
      P.fermer();
    }
  });

  var sous = document.getElementById('sous');
  if (sous) sous.textContent = '';
  charger();
  // Ouverture directe sur le garde-fou, avec une file d essai : la surcouche
  // ne s atteint autrement qu apres avoir coche des variantes et clique.
  if (ESSAI_LISIBILITE) {
    FILE = [{ pid: 'prod_1', sku: 'ROB-0001-XXL-BOURGOGNE', name: '${T("Robe Élégance mi-longue")}',
              size: 'XXL', color: 'Bourgogne', qty: 3 }];
    imprimer();
  }
})();
</script>
</body></html>`;
}

module.exports = { pageCodesbarres };
