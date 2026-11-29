'use strict';

/*
 * LES GRANDES OCCASIONS (2026-11-28, son « j'adore, construis »)
 * =============================================================================
 * Menu Marketing. Pour chaque fête de l'année (Noël, soldes d'après Noël, Saint-Valentin, Pâques, Fête nationale,
 * Halloween, Vendredi fou, Cyber lundi) :
 *   - le calendrier de l'année en tête, la prochaine occasion mise en avant ;
 *   - ses dates (calculées par le moteur du site ; « Changer les dates » ouvre la fenêtre Thèmes d'occasion) ;
 *   - les PIÈCES de sa page dans la boutique (une à une depuis l'inventaire, ou toutes celles d'une catégorie) ;
 *   - ses OFFRES toutes prêtes (un interrupteur par offre, des pourcentages modifiables). Le site les écrit comme de
 *     VRAIES promotions et de vrais coupons aux dates de l'occasion (assets/js/grandes-occasions.js) : le panier et la
 *     caisse au serveur les appliquent comme les autres ;
 *   - l'annonce par courriel (un BROUILLON de campagne, ouvert dans Campagnes et chaînes : rien ne part tout seul) ;
 *   - le bilan après l'occasion (ventes des pièces de la page pendant ses dates, offres utilisées, meilleures pièces).
 * Le réglage `grandes_occasions` et les promotions vont dans la boutique de TEST : Publication les envoie en ligne.
 * Pont : grandesoccasions:donnees, :chercher, :ecrire, :rapport, :annoncer (site, assets/js/pont.js).
 * ⚠ AUCUN CARACTÈRE accent grave dans la portion de script, COMMENTAIRES COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, CSS_JOUR, ICO, TETE } = require('./socle.js');
const T = require('../langue').tr('grandes-occasions');

const CSS = `
:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:var(--f-page);color:var(--tx);font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;display:flex;flex-direction:column;overflow:hidden}
.tete{flex:0 0 auto;display:flex;align-items:center;gap:.7rem;padding:.6rem 1.1rem;border-bottom:1px solid var(--v08);background:linear-gradient(180deg,#131c2b,#0e1522);flex-wrap:wrap}
.tete h1{margin:0;font:700 .95rem/1.2 system-ui}
.tete .ico{display:inline-flex;width:19px;height:19px;color:var(--or)}
.tete .ico svg{width:100%;height:100%}
.tete .cx-resume{color:var(--tx2);font-size:.8rem}
button{font:inherit;color:var(--tx);background:var(--v05);border:1px solid var(--v16);border-radius:9px;padding:.3rem .65rem;cursor:pointer}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.45;cursor:default}
button.prim{background:var(--sz-btn-prim,var(--or));border-color:transparent;color:var(--sz-btn-prim-txt,#1a1208);font-weight:800}
button:focus-visible{outline:2px solid var(--or);outline-offset:2px}
input,select{font:inherit;font-size:.8rem;color:var(--tx);background:var(--f-champ,var(--v05));border:1px solid var(--v12,var(--v16));border-radius:8px;padding:.2rem .45rem}
input:focus,select:focus{outline:none;border-color:var(--or)}
#corps{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;overflow:hidden;padding:.7rem 1.1rem .4rem;gap:.55rem}
.go-cal{flex:none;display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:.35rem}
.go-jour{display:flex;flex-direction:column;align-items:flex-start;gap:.05rem;text-align:left;padding:.35rem .5rem;border-radius:10px;min-width:0}
.go-jour b{font-size:.8rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.go-jour span{font-size:.7rem;color:var(--tx);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.go-jour i{font-style:normal;font-size:.64rem;font-weight:700;padding:0 .4rem;border-radius:99px;border:1px solid var(--v16);color:var(--tx)}
.go-jour i.on{border-color:var(--or)}
.go-jour[aria-pressed="true"]{border-color:var(--or);background:var(--v10)}
.go-jour.prochaine{box-shadow:inset 0 0 0 1px var(--or)}
.go-det{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:.45rem;border:1px solid var(--v08);border-radius:12px;padding:.55rem .75rem;background:var(--v03)}
.go-det-t{flex:none;display:flex;align-items:center;gap:.55rem;flex-wrap:wrap}
.go-det-t h2{margin:0;font:700 .92rem/1.2 system-ui}
.go-det-t .go-dates{font-size:.8rem;color:var(--tx2)}
.go-det-t .go-etat{font-size:.72rem;font-weight:700;padding:.05rem .5rem;border-radius:99px;border:1px solid var(--v16)}
.go-det-t .go-etat.att{border-color:var(--tx-att);color:var(--tx-att)}
.go-det-t .esp{flex:1 1 auto}
.go-ong{flex:none;display:flex;gap:.3rem;border-bottom:1px solid var(--v08);padding-bottom:.35rem}
.go-ong button[aria-selected="true"]{border-color:var(--or);background:var(--v10);font-weight:700}
.go-pan{flex:1 1 auto;min-height:0;display:flex;gap:.6rem;overflow:hidden}
.go-col{flex:1 1 0;min-width:0;min-height:0;display:flex;flex-direction:column;gap:.35rem}
.go-col h3{margin:0;font:700 .78rem/1.3 system-ui;color:var(--tx2);text-transform:uppercase;letter-spacing:.04em}
.go-l{flex:1 1 auto;min-height:0;overflow:hidden;display:flex;flex-direction:column;gap:.25rem}
.go-r{display:flex;align-items:center;gap:.5rem;padding:.25rem .5rem;border:1px solid var(--v08);border-radius:9px;background:var(--v04,var(--v05));font-size:.8rem}
.go-r .n{flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.go-r .m{color:var(--tx2);font-size:.74rem;white-space:nowrap}
.go-r button{font-size:.74rem;padding:.15rem .5rem}
.go-r input[type="number"]{width:4.2rem}
.go-chk{display:flex;align-items:center;gap:.45rem;font-size:.8rem;cursor:pointer}
.go-chk input{width:1rem;height:1rem;accent-color:var(--or);margin:0}
.go-rech{flex:none;display:flex;gap:.35rem}
.go-rech input{flex:1 1 auto;min-width:0}
.go-of{display:flex;flex-direction:column;gap:.35rem;padding:.45rem .65rem;border:1px solid var(--v08);border-radius:10px;background:var(--v04,var(--v05))}
.go-of.eteinte{opacity:.75}
.go-of-t{display:flex;align-items:center;gap:.5rem}
.go-of-t b{flex:1 1 auto;font-size:.84rem}
.go-ch{display:flex;flex-wrap:wrap;gap:.6rem;align-items:flex-end}
.go-ch label{display:flex;flex-direction:column;gap:.1rem;font-size:.7rem;color:var(--tx2)}
.go-ch input[type="number"]{width:5rem}
.go-ch input[type="text"]{width:10rem;text-transform:uppercase}
.go-note{font-size:.74rem;color:var(--tx2)}
.go-note.att{color:var(--tx-att)}
.go-sw{display:flex;align-items:center;gap:.4rem;font-size:.78rem;cursor:pointer;white-space:nowrap}
.go-sw input{width:1.05rem;height:1.05rem;accent-color:var(--or);margin:0}
.go-ch label.go-sw-ch{flex-direction:row;font-size:.78rem;color:var(--tx)}
.go-col-cats{flex:0 0 13rem}
.go-l-of{max-height:12rem;min-height:4rem}
.go-kpi{flex:none;display:flex;gap:.5rem}
.go-kpi div{flex:1 1 0;border:1px solid var(--v08);border-radius:10px;padding:.35rem .6rem;background:var(--v04,var(--v05))}
.go-kpi b{display:block;font-size:1.05rem}
.go-kpi span{font-size:.72rem;color:var(--tx2)}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;padding:.5rem 1.1rem;border-top:1px solid var(--v08);min-height:2.4rem}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0}
.msg.bon{color:var(--tx-ok)} .msg.err{color:var(--tx-err)} .msg.att{color:var(--tx-att,var(--tx))}
.vide{padding:1rem;text-align:center;color:var(--tx2);font-size:.82rem}
@media (max-width:980px){.go-cal{grid-template-columns:repeat(4,minmax(0,1fr))}}
`;

function nomsTraduits() {
  return {
    noel: T('Noël'), apres: T('Soldes d’après Noël'), valentin: T('Saint-Valentin'), paques: T('Pâques'),
    fete: T('Fête nationale'), halloween: T('Halloween'), black: T('Vendredi fou'), cyber: T('Cyber lundi')
  };
}
// Les offres de chaque occasion (la clé et le genre viennent du site, grandes-occasions.js, MODELES) et leur titre.
function offresTraduites() {
  return {
    noel: [['paliers', 'paliers', T('Paliers cumulatifs sur la page Cadeaux')], ['livraison', 'livraison', T('Livraison offerte sans minimum (code)')]],
    apres: [['demarque', 'demarque', T('Démarque croissante de fin de collection')]],
    valentin: [['ensemble', 'ensemble', T('Ensemble haut + accessoire')]],
    paques: [['troisieme', 'troisieme', T('2 pièces achetées, la 3e à rabais')]],
    fete: [['quebec', 'pourcent', T('Rabais sur les pièces faites au Québec')], ['livraison', 'livraison', T('Livraison offerte sans minimum (code)')]],
    halloween: [['frisson', 'code', T('Code promo sur les tenues de soirée')]],
    black: [['selection', 'pourcent', T('Rabais sur la sélection')]],
    cyber: [['pieces', 'parPiece', T('Un rabais par pièce')], ['livraison', 'livraison', T('Livraison offerte ce jour-là (code)')]]
  };
}

function pageGrandesOccasions() {
  const NOMS_JSON = JSON.stringify(nomsTraduits()), OFFRES_JSON = JSON.stringify(offresTraduites());
  return `${TETE()}
<title>${T("Grandes occasions — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.promotions}</span><h1>${T("Grandes occasions")}</h1>
  <span class="cx-resume" id="sous"></span></div>
<div id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span>
  <button type="button" id="b-maj" hidden>${T("Mettre les offres à jour")}</button>
  <button type="button" class="prim" id="b-save" disabled>${T("Enregistrer dans la boutique de test")}</button></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}
  var NOMS = ${NOMS_JSON};
  var OFFRES = ${OFFRES_JSON};
  var corps = document.getElementById('corps'), elSous = document.getElementById('sous');
  var bsave = document.getElementById('b-save'), bmaj = document.getElementById('b-maj');
  var D = null, SEL = '', ONGLET = 'pieces', E = {}, SALE = {}, RO = false, OCCUPE = false, PROD = {}, RECH = null, BIL = {};
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl){ szDire(t, cl); }
  var MOTIFS = {
    maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session: '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit: '${T("Votre rôle ne permet pas cette opération.")}',
    indisponible: '${T("La fenêtre principale ne répond pas. Rechargez-la (Ctrl+R).")}',
    parametre: '${T("Ces réglages ne sont pas valides.")}',
    dates: '${T("Cette occasion est coupée : elle n’a pas de dates à venir.")}',
    nuage: '${T("Une partie des offres n’a pas été enregistrée en ligne.")}',
    echec: '${T("L’opération a échoué.")}'
  };
  function expliquer(r){ var m = r && r.motif; return (MOTIFS[m] || MOTIFS.echec) + (r && r.detail ? ' (' + r.detail + ')' : ''); }
  function appeler(op, args){
    var p;
    try { p = P.appeler.apply(P, [op].concat(args || [])); } catch (e) { return Promise.resolve({ ok: false, motif: 'indisponible' }); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ ok: false, motif: 'indisponible' });
    return p.then(function(r){ return r || { ok: false, motif: 'echec' }; }).catch(function(){ return { ok: false, motif: 'echec' }; });
  }
  function occ(id){ return ((D && D.occasions) || []).filter(function(o){ return o.id === id; })[0] || null; }
  function periode(du, au){
    if (!du) return '${T("Aucune date à venir")}';
    return du === au ? '${T("le {0}")}'.replace('{0}', szJour(du)) : '${T("du {0} au {1}")}'.replace('{0}', szJour(du)).replace('{1}', szJour(au));
  }
  function copie(o){ return JSON.parse(JSON.stringify(o)); }
  function prod(id){ return PROD[id] || (D && D.produits && D.produits[id]) || null; }
  function catNom(cle){ var c = ((D && D.categories) || []).filter(function(x){ return x.cle === cle; })[0]; return c ? c.nom : cle; }

  /* Les pièces de la page telles qu a l ecran (meme regle que le site : choisies une a une, ou leur categorie). */
  function piecesEcran(id){
    var e = E[id]; if (!e) return [];
    var r = [], vus = {};
    e.produits.forEach(function(x){ var p = prod(x); if (!vus[x] && p && p.actif !== false) { vus[x] = 1; r.push(x); } });
    Object.keys((D && D.produits) || {}).forEach(function(x){
      var p = prod(x); if (!vus[x] && p && p.actif !== false && e.categories.indexOf(p.cat) >= 0) { vus[x] = 1; r.push(x); }
    });
    return r;
  }

  function resume(){
    if (!D) return;
    var pro = occ(D.prochaine);
    elSous.textContent = pro ? '${T("Prochaine : {0}, {1}")}'.replace('{0}', NOMS[pro.id] || pro.id).replace('{1}', periode(pro.du, pro.au)) : '';
    var stales = (D.occasions || []).filter(function(o){ return o.configuree && o.changements > 0 && !SALE[o.id]; });
    bmaj.hidden = !stales.length || RO;
    bmaj.textContent = '${T("Mettre les offres à jour ({0})")}'.replace('{0}', stales.length);
    bsave.disabled = RO || OCCUPE || !SALE[SEL];
    bmaj.disabled = OCCUPE;
  }

  function calendrier(){
    var l = (D.occasions || []).slice().sort(function(a, b){ return (a.du || '9') < (b.du || '9') ? -1 : 1; });
    return '<div class="go-cal" role="group" aria-label="${T("Calendrier des occasions")}">' + l.map(function(o){
      var pas = '';
      if (o.enCours) pas = '<i class="on">${T("En cours")}</i>';
      else if (o.id === D.prochaine) pas = '<i class="on">${T("Prochaine")}</i>';
      else if (o.coupee) pas = '<i>${T("Coupée")}</i>';
      return '<button type="button" class="go-jour' + (o.id === D.prochaine ? ' prochaine' : '') + '" data-occ="' + esc(o.id) + '" aria-pressed="' + (o.id === SEL) + '">'
        + '<b>' + esc(NOMS[o.id] || o.id) + '</b><span>' + esc(o.du ? (o.du === o.au ? szJour(o.du) : szJour(o.du) + ' – ' + szJour(o.au)) : '${T("Coupée")}') + '</span>' + pas + '</button>';
    }).join('') + '</div>';
  }

  function entete(o){
    var etat = SALE[o.id] ? '<span class="go-etat att">${T("Modifications non enregistrées")}</span>'
      : (o.configuree && o.changements > 0) ? '<span class="go-etat att">' + esc(szPl(o.changements, '${T("{0} changement à appliquer")}', '${T("{0} changements à appliquer")}').replace('{0}', o.changements)) + '</span>'
      : o.configuree ? '<span class="go-etat">' + esc(szPl(o.offresActives, '${T("Offres à jour ({0} écrite)")}', '${T("Offres à jour ({0} écrites)")}').replace('{0}', o.offresActives)) + '</span>'
      : '<span class="go-etat">${T("Pas encore préparée")}</span>';
    return '<div class="go-det-t"><h2>' + esc(NOMS[o.id] || o.id) + '</h2><span class="go-dates">' + esc(periode(o.du, o.au)) + '</span>' + etat
      + '<span class="esp"></span>'
      + '<button type="button" data-act="dates">${T("Changer les dates")}</button>'
      + '<button type="button" data-act="annoncer"' + ((!D.peutAnnoncer || !o.du) ? ' disabled' : '') + '>${T("Annoncer par courriel")}</button></div>';
  }
  function onglets(){
    var L = [['pieces', '${T("Pièces de la page")}'], ['offres', '${T("Offres")}'], ['bilan', '${T("Bilan")}']];
    return '<div class="go-ong" role="tablist" aria-label="${T("Sections de l’occasion")}">' + L.map(function(x){
      return '<button type="button" role="tab" data-ong="' + x[0] + '" aria-selected="' + (ONGLET === x[0]) + '">' + x[1] + '</button>';
    }).join('') + '</div>';
  }

  /* ── PIÈCES ── */
  function ligneProduit(p, bouton){
    return '<div class="go-r"><span class="n">' + esc(p.nom) + '</span><span class="m">' + esc(catNom(p.cat)) + '</span><span class="m">' + esc(szArgent(p.prix)) + '</span>' + bouton + '</div>';
  }
  function panPieces(o){
    var e = E[o.id], dis = RO ? ' disabled' : '';
    var cats = (D.categories || []).map(function(c){
      return '<label class="go-chk"><input type="checkbox" data-cat="' + esc(c.cle) + '"' + (e.categories.indexOf(c.cle) >= 0 ? ' checked' : '') + dis
        + ' aria-label="' + esc('${T("Toutes les pièces de la catégorie")} — ' + c.nom) + '">' + esc(c.nom) + ' <span class="m">(' + c.n + ')</span></label>';
    }).join('');
    var choisies = e.produits.filter(function(x){ return prod(x); }).map(function(x){
      var p = prod(x);
      return ligneProduit(p, '<button type="button" data-retirer="' + esc(x) + '"' + dis + ' aria-label="' + esc('${T("Retirer")} — ' + p.nom) + '">${T("Retirer")}</button>');
    }).join('');
    var nbPage = piecesEcran(o.id).length;
    var res = RECH ? RECH.produits.map(function(p){
      var deja = e.produits.indexOf(p.id) >= 0;
      return ligneProduit(p, '<button type="button" data-ajouter="' + esc(p.id) + '"' + (deja || RO ? ' disabled' : '') + ' aria-label="' + esc('${T("Ajouter")} — ' + p.nom) + '">' + (deja ? '${T("Choisie")}' : '${T("Ajouter")}') + '</button>');
    }).join('') : '';
    var optCats = '<option value="">${T("Toutes les catégories")}</option>' + (D.categories || []).map(function(c){ return '<option value="' + esc(c.cle) + '">' + esc(c.nom) + '</option>'; }).join('');
    return '<div class="go-pan">'
      + '<div class="go-col go-col-cats"><h3>${T("Catégories entières")}</h3><div class="go-l" data-pages="go-cats">' + (cats || '<div class="vide">${T("Aucune catégorie")}</div>') + '</div></div>'
      + '<div class="go-col"><h3>' + esc('${T("Pièces choisies ({0}) · {1} sur la page")}'.replace('{0}', e.produits.length).replace('{1}', nbPage)) + '</h3>'
      + '<div class="go-l" data-pages="go-choisies">' + (choisies || '<div class="vide">${T("Aucune pièce choisie une à une.")}</div>') + '</div>'
      + '<div class="go-note">${T("Sans pièce, l’entrée du menu mène aux soldes, comme d’habitude.")}</div></div>'
      + '<div class="go-col"><h3>${T("Ajouter depuis l’inventaire")}</h3>'
      + '<div class="go-rech"><input type="search" id="rq" placeholder="${T("Nom ou SKU")}" aria-label="${T("Chercher une pièce par nom ou SKU")}"><select id="rc" aria-label="${T("Catégorie")}">' + optCats + '</select>'
      + '<button type="button" data-act="chercher">${T("Chercher")}</button></div>'
      + (RECH && RECH.total > RECH.produits.length ? '<div class="go-note">' + esc('${T("{0} premières sur {1} : précisez la recherche.")}'.replace('{0}', RECH.produits.length).replace('{1}', RECH.total)) + '</div>' : '')
      + '<div class="go-l" data-pages="go-inventaire">' + (RECH ? (res || '<div class="vide">${T("Aucune pièce trouvée.")}</div>') : '<div class="vide">${T("Cherchez une pièce, ou laissez vide pour tout l’inventaire.")}</div>') + '</div></div>'
      + '</div>';
  }

  /* ── OFFRES ── */
  function champNb(k, v, lib, nom, min, max){
    return '<label>' + lib + '<input type="number" data-o="' + k + '" min="' + (min || 1) + '" max="' + (max || 90) + '" step="1" value="' + esc(v) + '"' + (RO ? ' disabled' : '') + ' aria-label="' + esc(lib + ' — ' + nom) + '"></label>';
  }
  function notesOffre(o, cle){
    return (o.notes || []).filter(function(n){ return n.cle === cle; }).map(function(n){
      var t = n.motif === 'pieces' ? '${T("Choisissez des pièces pour la page : cette offre ne s’applique qu’à elles.")}'
        : n.motif === 'ensemble' ? '${T("Cochez 2 à 6 pièces pour former l’ensemble.")}'
        : '${T("La date de fin de cette offre précède le début de l’occasion.")}';
      return '<div class="go-note att">' + t + '</div>';
    }).join('');
  }
  function carteOffre(o, def){
    var cle = def[0], genre = def[1], nom = def[2], x = E[o.id].offres[cle] || { on: false }, dis = RO ? ' disabled' : '', h = '', ch = '';
    if (genre === 'paliers') ch = champNb('p2', x.p2, '${T("2 pièces (%)")}', nom) + champNb('p3', x.p3, '${T("3 pièces (%)")}', nom) + champNb('p4', x.p4, '${T("4 pièces et plus (%)")}', nom);
    else if (genre === 'demarque') ch = champNb('p1', x.p1, '${T("Dès le 1er jour (%)")}', nom) + champNb('p2', x.p2, '${T("Dès le 3e jour (%)")}', nom) + champNb('p3', x.p3, '${T("Dès le 5e jour (%)")}', nom);
    else if (genre === 'troisieme') ch = champNb('pct', x.pct, '${T("Rabais sur la 3e pièce (%)")}', nom, 1, 100);
    else if (genre === 'pourcent') {
      ch = champNb('pct', x.pct, '${T("Rabais (%)")}', nom);
      if ('bonus' in x) ch += '<label class="go-sw go-sw-ch"><input type="checkbox" role="switch" data-o="bonus"' + (x.bonus ? ' checked' : '') + dis + ' aria-label="' + esc('${T("Rabais de plus selon la quantité")} — ' + nom) + '">${T("Rabais de plus selon la quantité")}</label>'
        + champNb('bonusPct', x.bonusPct, '${T("De plus (%)")}', nom, 1, 50) + champNb('bonusQte', x.bonusQte, '${T("Dès (pièces)")}', nom, 2, 10);
    }
    else if (genre === 'code') ch = '<label>${T("Code")}<input type="text" data-o="code" maxlength="20" value="' + esc(x.code) + '"' + dis + ' aria-label="' + esc('${T("Code")} — ' + nom) + '"></label>' + champNb('pct', x.pct, '${T("Rabais (%)")}', nom);
    else if (genre === 'livraison') {
      ch = '<label>${T("Code")}<input type="text" data-o="code" maxlength="20" value="' + esc(x.code) + '"' + dis + ' aria-label="' + esc('${T("Code")} — ' + nom) + '"></label>';
      if (x.jusqua) ch += '<label>${T("Jusqu’au")}<input type="date" data-o="jusqua" value="' + esc((o.du ? o.du.slice(0, 4) : String(D.annee)) + '-' + x.jusqua) + '"' + dis + ' aria-label="' + esc('${T("Jusqu’au")} — ' + nom) + '"></label>';
    }
    else if (genre === 'ensemble') ch = champNb('pct', x.pct, '${T("Rabais sur l’ensemble (%)")}', nom);
    else if (genre === 'parPiece') ch = champNb('pct', x.pct, '${T("Rabais par défaut (%)")}', nom);
    h += '<div class="go-of' + (x.on ? '' : ' eteinte') + '" data-cle="' + esc(cle) + '"><div class="go-of-t"><b>' + esc(nom) + '</b>'
      + '<label class="go-sw"><input type="checkbox" role="switch" data-o="on"' + (x.on ? ' checked' : '') + dis + ' aria-label="' + esc('${T("Offre active")} — ' + nom) + '">${T("Active")}</label></div>'
      + '<div class="go-ch">' + ch + '</div>';
    if (genre === 'troisieme') h += '<div class="go-note">' + esc('${T("Appliqué comme {0} % sur les 3 pièces (même total à prix égaux).")}'.replace('{0}', Math.round((x.pct || 0) / 3))) + '</div>';
    if (genre === 'livraison') h += '<div class="go-note">${T("Les clients entrent le code à la caisse ; il vaut pour toutes les destinations et se cumule avec les rabais de la page.")}</div>';
    if (genre === 'code') h += '<div class="go-note">${T("Le code s’applique à toute la commande, à entrer à la caisse.")}</div>';
    if (genre === 'ensemble' || genre === 'parPiece') {
      var pcs = piecesEcran(o.id);
      h += '<div class="go-l go-l-of" data-pages="go-of-' + esc(cle) + '">' + (pcs.length ? pcs.map(function(pid){
        var p = prod(pid);
        if (genre === 'ensemble') return '<label class="go-r go-chk"><input type="checkbox" data-piece="' + esc(pid) + '"' + ((x.pieces || []).indexOf(pid) >= 0 ? ' checked' : '') + dis
          + ' aria-label="' + esc('${T("Dans l’ensemble")} — ' + p.nom) + '"><span class="n">' + esc(p.nom) + '</span><span class="m">' + esc(catNom(p.cat)) + '</span></label>';
        return '<div class="go-r"><span class="n">' + esc(p.nom) + '</span><span class="m">' + esc(szArgent(p.prix)) + '</span><input type="number" data-pct="' + esc(pid) + '" min="1" max="90" step="1" value="' + esc((x.pcts || {})[pid] || x.pct) + '"' + dis
          + ' aria-label="' + esc('${T("Rabais (%)")} — ' + p.nom) + '"></div>';
      }).join('') : '<div class="vide">${T("Aucune pièce sur la page.")}</div>') + '</div>';
    }
    h += notesOffre(o, cle);
    (o.conflits || []).forEach(function(c){ if (x.code === c) h += '<div class="go-note att">' + esc('${T("Le code {0} appartient déjà à un autre coupon : cette offre n’est pas écrite.")}'.replace('{0}', c)) + '</div>'; });
    return h + '</div>';
  }
  function panOffres(o){
    return '<div class="go-pan"><div class="go-col"><div class="go-note">${T("Chaque offre active devient une vraie promotion (ou un code) aux dates de l’occasion : elle commence et s’arrête toute seule. Une seule offre par pièce : la plus prioritaire.")}</div>'
      + '<div class="go-l" data-pages="go-offres">' + (OFFRES[o.id] || []).map(function(def){ return carteOffre(o, def); }).join('') + '</div></div></div>';
  }

  /* ── BILAN ── */
  function panBilan(o){
    var b = BIL[o.id];
    if (!b) return '<div class="vide">${T("Lecture du bilan…")}</div>';
    if (!b.ok) return '<div class="vide">' + esc(expliquer(b)) + '</div>';
    if (b.vide) return '<div class="vide">${T("Cette occasion n’a pas encore eu lieu.")}</div>';
    var off = (b.offres || []).map(function(x){ return '<div class="go-r"><span class="n">' + esc(x.nom) + '</span><span class="m">' + esc(szCompte(x.commandes, x.commandes, '${T("commande")}', '${T("commandes")}')) + '</span><span class="m">' + esc(szArgent(x.montant)) + '</span></div>'; }).join('');
    var top = (b.top || []).map(function(x){ return '<div class="go-r"><span class="n">' + esc(x.nom) + '</span><span class="m">' + esc(szCompte(x.unites, x.unites, '${T("pièce")}', '${T("pièces")}')) + '</span><span class="m">' + esc(szArgent(x.ventes)) + '</span></div>'; }).join('');
    return '<div class="go-col"><div class="go-note">' + esc((b.enCours ? '${T("En cours, {0} : chiffres jusqu’à aujourd’hui.")}' : '${T("Dernière édition, {0}.")}').replace('{0}', periode(b.du, b.au))) + ' ${T("Les ventes des pièces de la page pendant ces dates (commandes annulées exclues).")}</div>'
      + '<div class="go-kpi"><div><b>' + esc(b.commandes) + '</b><span>${T("Commandes")}</span></div><div><b>' + esc(b.unites) + '</b><span>${T("Pièces vendues")}</span></div><div><b>' + esc(szArgent(b.ventes)) + '</b><span>${T("Ventes")}</span></div></div>'
      + '<div class="go-pan"><div class="go-col"><h3>${T("Offres utilisées")}</h3><div class="go-l" data-pages="go-bil-offres">' + (off || '<div class="vide">${T("Aucune offre utilisée.")}</div>') + '</div></div>'
      + '<div class="go-col"><h3>${T("Meilleures pièces")}</h3><div class="go-l" data-pages="go-bil-top">' + (top || '<div class="vide">${T("Aucune vente.")}</div>') + '</div></div></div></div>';
  }

  function dessiner(){
    if (!D) return;
    var o = occ(SEL);
    var h = calendrier();
    if (o) {
      h += '<div class="go-det">' + entete(o) + onglets()
        + (ONGLET === 'pieces' ? panPieces(o) : ONGLET === 'offres' ? panOffres(o) : panBilan(o)) + '</div>';
    }
    if (RO) h += '<div class="go-note">${T("Lecture seule : votre rôle ne permet pas de modifier les offres.")}</div>';
    corps.innerHTML = h;
    resume();
    if (ONGLET === 'bilan' && o && !BIL[o.id]) chargerBilan(o.id);
  }

  function depuisDonnees(garder){
    (D.occasions || []).forEach(function(o){
      if (garder && SALE[o.id]) return;
      E[o.id] = copie(o.cfg); SALE[o.id] = false;
    });
  }
  function marquer(){ SALE[SEL] = true; dire('${T("Modifications non enregistrées.")}', 'att'); }

  corps.addEventListener('click', function(ev){
    var t = ev.target, b;
    if ((b = t.closest('[data-occ]'))) { SEL = b.getAttribute('data-occ'); dessiner(); return; }
    if ((b = t.closest('[data-ong]'))) { ONGLET = b.getAttribute('data-ong'); dessiner(); return; }
    if (RO && !t.closest('[data-act="dates"],[data-act="annoncer"],[data-act="chercher"]')) return;
    if ((b = t.closest('[data-retirer]'))) { var id = b.getAttribute('data-retirer'); E[SEL].produits = E[SEL].produits.filter(function(x){ return x !== id; }); marquer(); dessiner(); return; }
    if ((b = t.closest('[data-ajouter]'))) { var a = b.getAttribute('data-ajouter'); if (E[SEL].produits.indexOf(a) < 0) E[SEL].produits.push(a); marquer(); dessiner(); return; }
    if ((b = t.closest('[data-act]'))) {
      var act = b.getAttribute('data-act');
      if (act === 'chercher') chercher();
      else if (act === 'dates') { if (P && P.ouvrirModule) { P.ouvrirModule('occasions'); dire('${T("Ouverture de Thèmes d’occasion…")}'); } }
      else if (act === 'annoncer') annoncer();
    }
  });
  corps.addEventListener('keydown', function(ev){ if (ev.key === 'Enter' && ev.target && ev.target.id === 'rq') { ev.preventDefault(); chercher(); } });
  corps.addEventListener('change', function(ev){
    var el = ev.target; if (RO || !E[SEL]) return;
    if (el.hasAttribute('data-cat')) {
      var c = el.getAttribute('data-cat'), l = E[SEL].categories.filter(function(x){ return x !== c; });
      if (el.checked) l.push(c);
      E[SEL].categories = l; marquer(); dessiner(); return;
    }
    var carte = el.closest && el.closest('.go-of'); if (!carte) return;
    var x = E[SEL].offres[carte.getAttribute('data-cle')]; if (!x) return;
    if (el.hasAttribute('data-piece')) {
      var pid = el.getAttribute('data-piece'), ps = (x.pieces || []).filter(function(y){ return y !== pid; });
      if (el.checked) ps.push(pid);
      if (ps.length > 6) { el.checked = false; dire('${T("Un ensemble compte 6 pièces au plus.")}', 'err'); return; }
      x.pieces = ps; marquer(); return;
    }
    if (el.hasAttribute('data-pct')) { x.pcts = x.pcts || {}; var v0 = parseInt(el.value, 10); if (v0 >= 1 && v0 <= 90) x.pcts[el.getAttribute('data-pct')] = v0; marquer(); return; }
    var k = el.getAttribute('data-o'); if (!k) return;
    if (k === 'on' || k === 'bonus') { x[k] = !!el.checked; marquer(); dessiner(); return; }
    if (k === 'code') { x.code = String(el.value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); el.value = x.code; marquer(); return; }
    if (k === 'jusqua') { x.jusqua = String(el.value || '').slice(5); marquer(); return; }
    var v = parseInt(el.value, 10); if (!isNaN(v)) x[k] = v; marquer();
  });

  function chercher(){
    var q = document.getElementById('rq'), c = document.getElementById('rc');
    var qv = q ? q.value : '', cv = c ? c.value : '';
    dire('${T("Recherche…")}');
    appeler('grandesoccasions:chercher', [qv, cv]).then(function(r){
      if (!r || !r.ok) { dire(expliquer(r), 'err'); return; }
      RECH = r; (r.produits || []).forEach(function(p){ PROD[p.id] = p; });
      dessiner();
      var q2 = document.getElementById('rq'), c2 = document.getElementById('rc');
      if (q2) q2.value = qv; if (c2) c2.value = cv;
      dire(szCompte(r.produits.length, r.total, '${T("pièce trouvée")}', '${T("pièces trouvées")}'));
    });
  }
  function chargerBilan(id){
    appeler('grandesoccasions:rapport', [id]).then(function(r){ BIL[id] = r || { ok: false, motif: 'echec' }; if (SEL === id && ONGLET === 'bilan') dessiner(); });
  }
  function annoncer(){
    if (OCCUPE) return;
    OCCUPE = true; resume(); dire('${T("Préparation du brouillon…")}');
    appeler('grandesoccasions:annoncer', [SEL]).then(function(r){
      OCCUPE = false; resume();
      if (!r || !r.ok) { dire(expliquer(r), 'err'); return; }
      dire('${T("Brouillon « {0} » créé dans Campagnes et chaînes : relisez-le, rien n’est envoyé.")}'.replace('{0}', r.nom || ''), 'bon');
      if (P && P.ouvrirModule) P.ouvrirModule('campagnes');
    });
  }
  function apres(r, garder){
    D = r; RO = !r.peutModifier; depuisDonnees(garder); BIL = {};
  }
  function enregistrer(){
    if (RO || OCCUPE || !D || !SALE[SEL]) return;
    OCCUPE = true; resume(); dire('${T("Enregistrement…")}');
    var id = SEL;
    appeler('grandesoccasions:ecrire', [id, E[id]]).then(function(r){
      OCCUPE = false;
      if (r && r.occasions) { SALE[id] = false; apres(r, true); dessiner(); }
      else resume();
      if (r && r.ok) dire('${T("Enregistré dans la boutique de test (écritures : {0}, retraits : {1}). Les promotions partent en ligne avec Publication ; les codes sont actifs à leurs dates.")}'.replace('{0}', r.ecrits || 0).replace('{1}', r.retires || 0), 'bon');
      else dire(expliquer(r), 'err');
    });
  }
  bsave.onclick = enregistrer;
  // Les occasions préparées dont les offres ne sont plus à jour (l occasion est passée : dates de l an prochain).
  bmaj.onclick = function(){
    if (OCCUPE || RO || !D) return;
    var ids = (D.occasions || []).filter(function(o){ return o.configuree && o.changements > 0 && !SALE[o.id]; }).map(function(o){ return o.id; });
    if (!ids.length) return;
    OCCUPE = true; resume(); dire('${T("Mise à jour des offres…")}');
    var fautes = 0, i = 0;
    (function suivant(){
      if (i >= ids.length) {
        OCCUPE = false; dessiner();
        dire(fautes ? '${T("Mise à jour incomplète : réessayez.")}' : '${T("Offres à jour, dans la boutique de test. Publiez-les avec Publication.")}', fautes ? 'err' : 'bon');
        return;
      }
      appeler('grandesoccasions:ecrire', [ids[i++], null]).then(function(r){ if (r && r.occasions) apres(r, true); if (!r || !r.ok) fautes++; suivant(); });
    })();
  };

  function charger(){
    dire('${T("Lecture…")}');
    appeler('grandesoccasions:donnees').then(function(r){
      if (!r || !r.ok) {
        corps.innerHTML = '<div class="vide">' + esc(expliquer(r)) + '</div>';
        dire(expliquer(r), 'err');
        return;
      }
      apres(r, false); SEL = r.prochaine || ((r.occasions || [])[0] || {}).id || ''; dessiner(); dire('');
    });
  }
  charger();
})();
</script></body></html>`;
}

module.exports = { pageGrandesOccasions };
