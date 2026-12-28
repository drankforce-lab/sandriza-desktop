'use strict';

/*
 * FENÊTRE « CABINE D'ESSAYAGE » — NATIVE (Configuration, 2026-10-30)
 * =============================================================================
 * Sa demande : « la gestion de la cabine aussi dans l'administration, comme les
 * fonds par défaut etc. — tout doit être modifiable ». Ici :
 *   · la cabine OUVERTE ou FERMÉE (fermée : la boutique ne la montre plus, et la
 *     base n'exige plus de cabine pour enregistrer un vêtement — la fenêtre le dit) ;
 *   · les TYPES de hauts que la cabine distingue (t-shirt, veston…) ;
 *   · les SUPERPOSITIONS permises : les paires de types qu'une cliente peut porter
 *     l'une sur l'autre (sa règle : « seulement des combinaisons autorisées ») ;
 *   · le FOND par défaut (le studio d'origine, ou une image) et les fonds
 *     PROGRAMMÉS (dates MM-JJ ; une promotion passe devant une saison).
 * Le type d'un article se choisit dans sa fiche (Produit) ; sans choix, il est
 * déduit de son nom.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, CSS_JOUR, ICO, TETE } = require('./socle.js');
const T = require('../langue').tr('config-cabine');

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
.ro{flex:0 0 auto;margin:.7rem 1.05rem 0;border:1px solid rgba(240,180,80,.35);
  background:rgba(200,140,40,.1);color:var(--tx-or2);border-radius:9px;padding:.5rem .7rem;font-size:.78rem}
.corps{flex:1 1 auto;min-height:0;padding:.9rem 1.05rem;overflow-y:auto;
  display:grid;grid-template-columns:repeat(auto-fit,minmax(26rem,1fr));gap:1rem;align-content:start}
.corps::-webkit-scrollbar{width:8px}
.corps::-webkit-scrollbar-thumb{background:var(--v12);border-radius:8px}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;
  padding:1rem 1.1rem;min-width:0;display:flex;flex-direction:column;gap:.55rem}
.carte.large{grid-column:1/-1}
.carte h2{margin:0;font:700 .8rem/1.2 system-ui;text-transform:uppercase;letter-spacing:.05em;color:var(--tx-bleute)}
.carte .sous{margin:0;font-size:.78rem;color:var(--tx3)}
.bascule{display:flex;align-items:flex-start;gap:.6rem;font-size:.86rem;cursor:pointer;-webkit-user-select:none;user-select:none}
.bascule input{width:1.1rem;height:1.1rem;accent-color:var(--or);cursor:pointer;margin-top:.15rem;flex:0 0 auto}
.bascule .d{font-size:.74rem;color:var(--tx3);display:block;margin-top:.1rem}
.puces{display:flex;flex-wrap:wrap;gap:.35rem}
.puce{display:inline-flex;align-items:center;gap:.3rem;border:1px solid var(--v12);border-radius:999px;padding:.15rem .25rem .15rem .65rem;font-size:.82rem;background:var(--v05)}
.puce button{border:0;background:none;padding:0 .35rem;font-size:1rem;line-height:1;color:var(--tx3)}
.ajout{display:flex;gap:.4rem;flex-wrap:wrap;align-items:center}
input[type=text],select{font:inherit;color:var(--tx);background:var(--f-champ);border:1px solid var(--v12);border-radius:8px;padding:.38rem .5rem}
input[type=text]:focus,select:focus{outline:none;border-color:var(--or)}
input.mmjj{width:5.4rem}
.ligne{display:grid;grid-template-columns:64px minmax(7rem,1fr) auto auto auto auto auto auto;gap:.5rem;align-items:center;padding:.45rem 0;border-bottom:1px solid var(--v07)}
.ligne.pause{opacity:.55}
input[type=date]{font:inherit;color:var(--tx);background:var(--f-champ);border:1px solid var(--v12);border-radius:8px;padding:.32rem .45rem;color-scheme:dark}
.auj{display:flex;align-items:center;gap:.7rem;flex-wrap:wrap;font-size:.82rem;color:var(--tx2);padding:.5rem .65rem;border-radius:9px;background:var(--v05)}
.auj b{color:var(--tx)}
.auj .vign{width:40px;height:52px}
.art{display:grid;grid-template-columns:36px minmax(0,1fr) auto;gap:.6rem;align-items:center;padding:.35rem 0;border-bottom:1px solid var(--v07);font-size:.84rem}
.art img{width:36px;height:44px;object-fit:cover;border-radius:6px;background:var(--v06)}
.etat{font-size:.74rem;border-radius:999px;padding:.12rem .55rem;white-space:nowrap}
.etat.e6{background:rgba(80,190,120,.18);color:var(--tx-ok)}
html.jour .etat.e6{color:#1d5c34}html.jour .etat.efd{color:#1f4f8a}html.jour .etat.enon{color:#7a4d00}
.etat.efd{background:rgba(90,150,240,.16);color:var(--tx-bleute)}
.etat.enon{background:rgba(240,180,80,.14);color:var(--tx-or2)}
.compte{font-size:.82rem;color:var(--tx2)}
.onglets{flex:0 0 auto;display:flex;gap:.4rem;padding:.5rem 1.05rem 0;border-bottom:1px solid var(--v08)}
.onglets button{background:transparent;border:none;border-bottom:2px solid transparent;border-radius:0;padding:.45rem .8rem;color:var(--tx2)}
.onglets button:hover{background:var(--v05);color:var(--tx)}
.onglets button.actif{color:var(--tx-creme);border-bottom-color:var(--or)}
textarea{width:100%;font:inherit;color:var(--tx);background:var(--f-champ);border:1px solid var(--v12);border-radius:8px;padding:.4rem .5rem;min-height:3.4em;resize:vertical}
.gr2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.5rem .7rem}
.gr2 label{font-size:.76rem;color:var(--tx2);display:block;margin-bottom:.2rem}
.gr2 input[type=text]{width:100%}
.vign{width:64px;height:48px;border-radius:7px;background:var(--v06) center/cover no-repeat;border:1px solid var(--v10)}
.fondchoix{display:flex;gap:.8rem;align-items:center;flex-wrap:wrap}
.prets{display:flex;gap:.6rem;flex-wrap:wrap}
.pret{display:flex;flex-direction:column;align-items:center;gap:.25rem;padding:.35rem;border-radius:10px;border:2px solid transparent;background:var(--v05);font-size:.74rem;color:var(--tx2)}
.pret .vign{width:72px;height:96px}
.pret.choisi{border-color:var(--or);color:var(--tx)}
.vide{padding:.6rem;text-align:center;color:var(--tx3);font-size:.8rem}
.alerte{border:1px solid rgba(240,180,80,.35);background:rgba(200,140,40,.08);color:var(--tx-or2);border-radius:9px;padding:.45rem .65rem;font-size:.78rem}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;
  padding:.55rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-jaune)}
button{font:inherit;color:var(--tx);background:var(--v05);border:1px solid var(--v16);border-radius:8px;padding:.38rem .75rem;cursor:pointer}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.5;cursor:default}
button.prim{background:var(--or);border-color:var(--or);color:#1a1208;font-weight:700}
button.prim:hover:not(:disabled){background:var(--or-clair)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
/* ══ (2026-11-25, sa demande : « refais complètement le menu et les onglets, plus propre et épuré ») ══════════════════ */
.tete{background:transparent;border-bottom:0;padding:1rem 1.5rem .2rem;gap:.85rem}
.tete h1{margin:0;font-size:1.18rem;font-weight:650;letter-spacing:-.01em}
.tete .ti{display:flex;flex-direction:column;min-width:0;flex:1 1 auto}
.tete .ti p{margin:.1rem 0 0;font-size:.78rem;color:var(--tx3)}
.tete .ico{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;background:var(--v05);border:1px solid var(--v08)}
.cb-onglets{flex:0 0 auto;display:flex;border-bottom:0;padding:.8rem 1.5rem .9rem;gap:0}
.cb-onglets .seg{display:inline-flex;padding:3px;border-radius:11px;background:var(--v04);border:1px solid var(--v07)}
.cb-onglets button{border:0;border-radius:8px;padding:.42rem 1rem;font-size:.82rem;color:var(--tx2);background:transparent;display:inline-flex;align-items:center;gap:.45rem}
.cb-onglets button:hover{background:transparent;color:var(--tx)}
.cb-onglets button.actif{background:var(--f-carte);color:var(--tx);box-shadow:0 1px 2px rgba(0,0,0,.25);font-weight:600}
.cb-onglets .nb{min-width:1.2rem;padding:0 .35rem;border-radius:99px;background:var(--v08);font-size:.68rem;font-weight:700;line-height:1.2rem;text-align:center;color:var(--tx2)}
.cb-onglets .nb:empty{display:none}
html.jour .cb-onglets .nb{color:#3f4856}
.corps{padding:0 1.5rem 1.5rem;padding-top:.4rem;grid-template-columns:repeat(auto-fit,minmax(24rem,1fr));gap:1rem}
.carte{border-radius:16px;padding:1.15rem 1.25rem;gap:.7rem;border-color:var(--v07);background:var(--v02)}
.carte h2{font:650 .95rem/1.3 inherit;text-transform:none;letter-spacing:0;color:var(--tx)}
.carte .sous{font-size:.8rem;line-height:1.55;color:var(--tx3)}
.bascule{padding:.75rem .85rem;border-radius:12px;background:var(--v03);border:1px solid var(--v06)}
.puce{padding:.22rem .3rem .22rem .75rem;background:var(--v04);border-color:var(--v10)}
.alerte{border-radius:11px}
.pied{background:transparent;border-top:1px solid var(--v06);padding:.75rem 1.5rem}
button.prim{border-radius:10px;padding:.5rem 1.2rem}
/* Les articles : l'état dit ce qu'il faut faire, et la fiche s'ouvre d'un clic. */
.art-t{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap}
.art-t .compte{margin-right:auto}
.art-f{display:inline-flex;gap:.3rem}
.art-f button{border-radius:99px;padding:.25rem .75rem;font-size:.76rem;color:var(--tx2);background:transparent;border-color:var(--v10)}
.art-f button.on{background:var(--tx);color:var(--f-page);border-color:var(--tx);font-weight:600}
.art{grid-template-columns:44px minmax(0,1fr) auto auto;gap:.85rem;padding:.6rem .2rem;border-bottom:1px solid var(--v05)}
.art:last-child{border-bottom:0}
.art img{width:44px;height:56px;border-radius:9px}
.art .nm{display:flex;flex-direction:column;min-width:0}
.art .nm b{font-weight:600;font-size:.86rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.art .nm small{font-size:.74rem;color:var(--tx3)}
.art .ouvrir{font-size:.76rem;padding:.3rem .75rem;border-radius:9px}
.etat{font-weight:600;padding:.18rem .65rem}
`;

function pageConfigCabine() {
  return `${TETE()}
<title>${T("Cabine d’essayage — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.config || ''}</span><div class="ti"><h1>${T("Cabine d’essayage")}</h1><p>${T("Ce que la boutique montre dans la cabine, et pour quels articles.")}</p></div></div>
<div class="cb-onglets" id="onglets"><div class="seg" role="tablist"><button type="button" role="tab" data-o="general">${T("Général")}</button><button type="button" role="tab" data-o="fonds">${T("Fonds")}</button><button type="button" role="tab" data-o="textes">${T("Textes")}</button><button type="button" role="tab" data-o="articles">${T("Articles")}<span class="nb" id="nb-art"></span></button></div></div>
<div class="ro" id="ro" hidden>${T("Lecture seule : vous pouvez consulter les réglages, pas les modifier.")}</div>
<div class="corps" id="corps"><div class="carte"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div></div>
<div class="pied"><span class="msg" id="msg"></span>
  <button class="prim" id="b-save" disabled>${T("Enregistrer")}</button></div>
<input type="file" id="f-fichier" accept="image/jpeg,image/png,image/webp" hidden>
<script>
(function(){
  'use strict';
  var P = window.szPont;
  window.szModeAncre = function(actif){
    var t = document.querySelector('.tete'); if (!t) return;
    var b = document.getElementById('sz-detacher');
    if (!b) {
      b = document.createElement('button'); b.id = 'sz-detacher'; b.type = 'button';
      b.setAttribute('style', 'font:inherit;font-size:.74rem;padding:.14rem .5rem;margin-left:.6rem;border:1px solid var(--v16);border-radius:7px;background:var(--v05);color:var(--tx);cursor:pointer;flex:0 0 auto');
      t.appendChild(b);
    }
    b.textContent = actif ? '${T("⧉ Détacher")}' : '${T("⚓ Ancrer")}';
    b.title = actif ? '${T("Ouvrir cet écran dans sa propre fenêtre")}' : '${T("Ramener cet écran dans la fenêtre principale")}';
    b.onclick = function(){ if (actif) { if (P && P.detacher) P.detacher(); } else if (P && P.ancrer) P.ancrer(); };
  };
${JS_ACTIVITE()}${JS_DIRE()}
  var corps = document.getElementById('corps'), bsave = document.getElementById('b-save'), fichier = document.getElementById('f-fichier');
  var D = null, R = null, RO = false, OCCUPE = false, CIBLE = null, APERCU = '', ARTICLES = null, ONGLET = 'general', FA = 'tous';
  /* (2026-10-30) EN ONGLETS : la règle de l application — jamais de glissière dans une fenêtre ; les listes se paginent. */
  Array.prototype.forEach.call(document.querySelectorAll('#onglets button'), function(b){ b.onclick = function(){ ONGLET = b.getAttribute('data-o'); if (R) dessiner(); }; });
  // Le retour sur l'écran (module ancré) relit l'état des articles : une fiche préparée entre-temps y paraît.
  window.szRevenir = function(){ if (R) appeler('cabine:articles').then(function(a){ ARTICLES = a || { ok: false, motif: 'echec' }; dessiner(); }); };
  // LE FOND D'UN JOUR — la même règle que le serveur (lib-cabine.php cabine_fond_actif) : événement d'abord, puis des dates
  // précises avant une période annuelle, puis l'ordre de la liste ; un fond en pause ne compte pas.
  function aujourdhui(){ var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function fondDuJour(date){
    var jour = date.slice(5), fs = (R.fonds || []);
    var dedans = function(f){ var d = String(f.debut || ''), e = String(f.fin || '');
      if (d.length === 10) return e.length === 10 && date >= d && date <= e;
      if (d.length !== 5 || e.length !== 5) return false;
      return d <= e ? (jour >= d && jour <= e) : (jour >= d || jour <= e); };
    var ordre = [[true, 10], [true, 5], [false, 10], [false, 5]];
    for (var k = 0; k < ordre.length; k++) for (var i = 0; i < fs.length; i++) {
      var f = fs[i]; if (f.actif !== false && !!f.promo === ordre[k][0] && String(f.debut || '').length === ordre[k][1] && dedans(f)) return f.image;
    }
    return R.fond || 'studio';
  }
  function nomDe(u){ if (u === 'studio') return '${T("Studio")}'; var f = (R.fonds || []).filter(function(x){ return x.image === u && x.nom; })[0]; return (f && f.nom) || nomFond(u) || '${T("Votre image")}'; }
  function vignStyle(u){ return u === 'studio' ? 'background:linear-gradient(180deg,#F4EEE6,#E6DCCE)' : 'background-image:url(' + esc(src(u)) + ')'; }
  var RE_ESC = new RegExp('[&<>"' + String.fromCharCode(39) + ']', 'g');
  function esc(s){ return String(s == null ? '' : s).replace(RE_ESC, function(c){ return '&#' + c.charCodeAt(0) + ';'; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }
  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session: '${T("Aucune session ouverte. Connectez-vous dans la fenêtre principale.")}',
    droit: '${T("Votre rôle ne permet pas de modifier la cabine d’essayage.")}',
    serveur: '${T("Les réglages de la cabine n’ont pas pu être lus.")}',
    nuage: '${T("L’enregistrement dans le nuage a échoué. Réessayez.")}',
    types_vides: '${T("Il faut au moins un type de haut.")}',
    photo_format: '${T("Image illisible : choisissez un JPEG, un PNG ou un WebP.")}',
    stockage: '${T("L’image n’a pas pu être déposée.")}',
    pont_indisponible: '${T("La fenêtre principale ne répond pas.")}',
    delai: '${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    echec: '${T("L’opération a échoué.")}'
  };
  function expliquer(r){ var m = r && r.motif; return (MOTIFS[m] || ('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + (m || '?') + '.')) + (r && r.detail ? ' (' + r.detail + ')' : ''); }
  function appeler(op, args){
    var p;
    try { p = P.appeler.apply(P, [op].concat(args || [])); } catch (e) { return Promise.resolve({ ok: false, motif: 'pont_indisponible' }); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ ok: false, motif: 'pont_indisponible' });
    return p.then(function(r){ return r || { ok: false, motif: 'echec' }; }).catch(function(e){ return { ok: false, motif: 'echec', detail: (e && e.message) || e }; });
  }
  function sale(){ bsave.disabled = RO || OCCUPE; }
  // un fond LIVRÉ avec le site est un chemin (cabine/fonds/…) : sa vignette se lit sur le site
  function src(u){ u = String(u || ''); return u.indexOf('cabine/') === 0 && D && D.origine ? D.origine + '/' + u : u; }
  function nomFond(u){ var p = (R.prets || []).filter(function(x){ return x.image === u; })[0]; return p ? p.nom : ''; }

  function dessiner(){
    document.getElementById('ro').hidden = !RO;
    var dis = RO ? ' disabled' : '', h = [], types = R.types || [], O = ONGLET;
    Array.prototype.forEach.call(document.querySelectorAll('#onglets button'), function(b){ var on = b.getAttribute('data-o') === O; b.classList.toggle('actif', on); b.setAttribute('aria-selected', on); });
    if (O === 'general') h.push('<div class="carte"><h2>${T("État")}</h2>'
      + '<label class="bascule"><input type="checkbox" id="f-ouverte"' + (D.ouverte ? ' checked' : '') + dis + '><span><strong>${T("Cabine ouverte")}</strong>'
      + '<span class="d">${T("Ouverte : la boutique montre la cabine (menu Vêtements), et un vêtement ou un chapeau ne s’enregistre qu’avec sa cabine prête. Fermée : la cabine disparaît de la boutique, et rien n’est plus exigé.")}</span></span></label>'
      + (D.ouverte ? '' : '<div class="alerte">${T("La cabine est fermée.")}</div>') + '</div>');
    if (O === 'general') h.push('<div class="carte"><h2>${T("Types de hauts")}</h2><p class="sous">${T("Les sortes de hauts que la cabine distingue. Le type d’un article se choisit dans sa fiche ; sans choix, il est déduit de son nom.")}</p>'
      + '<div class="puces">' + types.map(function(t, i){ return '<span class="puce">' + esc(t) + (RO ? '' : '<button type="button" data-rt="' + i + '" aria-label="${T("Retirer")} ' + esc(t) + '">×</button>') + '</span>'; }).join('') + '</div>'
      + (RO ? '' : '<div class="ajout"><input type="text" id="f-type" maxlength="30" placeholder="${T("Type (ex. polo)")}" aria-label="${T("Nouveau type (ex. polo)")}"><button type="button" id="b-type">${T("Ajouter")}</button></div>') + '</div>');
    var opts = types.map(function(t){ return '<option>' + esc(t) + '</option>'; }).join('');
    if (O === 'general') h.push('<div class="carte"><h2>${T("Superpositions permises")}</h2><p class="sous">${T("Deux hauts portés l’un sur l’autre dans la cabine — seulement ces paires. Hors liste, le second haut remplace le premier.")}</p>'
      + ((R.superpositions || []).length ? '<div class="puces">' + R.superpositions.map(function(p, i){ return '<span class="puce">' + esc(p[0]) + ' + ' + esc(p[1]) + (RO ? '' : '<button type="button" data-rs="' + i + '" aria-label="${T("Retirer")}">×</button>') + '</span>'; }).join('') + '</div>'
        : '<div class="vide">${T("Aucune superposition : un seul haut à la fois.")}</div>')
      + (RO ? '' : '<div class="ajout"><select id="f-sa" aria-label="${T("Premier haut")}">' + opts + '</select> + <select id="f-sb" aria-label="${T("Second haut")}">' + opts + '</select><button type="button" id="b-sup">${T("Permettre")}</button></div>') + '</div>');
    var studio = (R.fond || 'studio') === 'studio';
    var prets = R.prets || [], estPret = prets.some(function(x){ return x.image === R.fond; });
    if (O === 'fonds') h.push('<div class="carte large"><h2>${T("Fond par défaut")}</h2><p class="sous">${T("Derrière la mannequin, partout dans la boutique (ordinateur, tablette, téléphone), quand aucun fond programmé n’est en cours.")}</p>'
      + '<div class="prets">'
      + '<button type="button" class="pret' + (studio ? ' choisi' : '') + '" data-fond="studio"' + dis + '><span class="vign" style="background:linear-gradient(180deg,#F4EEE6,#E6DCCE)"></span>${T("Studio")}</button>'
      + prets.map(function(x){ return '<button type="button" class="pret' + (R.fond === x.image ? ' choisi' : '') + '" data-fond="' + esc(x.image) + '"' + dis + '><span class="vign" style="background-image:url(' + esc(src(x.image)) + ')"></span>' + esc(x.nom) + '</button>'; }).join('')
      + (!studio && !estPret ? '<span class="pret choisi"><span class="vign" style="background-image:url(' + esc(src(R.fond)) + ')"></span>${T("Votre image")}</span>' : '')
      + '</div>'
      + (RO ? '' : '<div class="ajout"><button type="button" id="b-fond">${T("Choisir une image…")}</button></div>') + '</div>');
    var fonds = R.fonds || [];
    var auj = fondDuJour(aujourdhui()), apercu = APERCU ? fondDuJour(APERCU) : null;
    if (O === 'fonds') h.push('<div class="carte large"><h2>${T("Fonds programmés")}</h2><p class="sous">${T("Chaque fond a sa période : CHAQUE ANNÉE (l’été, l’hiver) ou des DATES PRÉCISES (un lancement de collection). Un ÉVÉNEMENT passe devant les périodes ; des dates précises passent devant une période annuelle. Un fond en pause ne s’affiche pas.")}</p>'
      + '<div class="auj">${T("Aujourd’hui :")} <span class="vign" style="' + vignStyle(auj) + '"></span><b>' + esc(nomDe(auj)) + '</b>'
      + '<span style="margin-left:auto">${T("Voir le fond du")}</span> <input type="date" id="f-apercu" value="' + esc(APERCU || '') + '" aria-label="${T("Voir le fond du")}">'
      + (apercu ? '<span class="vign" style="' + vignStyle(apercu) + '"></span><b>' + esc(nomDe(apercu)) + '</b>' : '') + '</div>'
      + (fonds.length ? '<div data-pages="cab-fonds">' + fonds.map(function(f, i){
          var precis = String(f.debut || '').length === 10 || f.precis;
          var champ = function(c){ return precis
            ? '<input type="date" data-f="' + i + '" data-c="' + c + '" value="' + esc(f[c]) + '" aria-label="' + (c === 'debut' ? '${T("Début")}' : '${T("Fin")}') + '"' + dis + '>'
            : '<input type="text" class="mmjj" data-f="' + i + '" data-c="' + c + '" value="' + esc(f[c]) + '" placeholder="' + (c === 'debut' ? '06-21' : '08-31') + '" aria-label="' + (c === 'debut' ? '${T("Début")}' : '${T("Fin")}') + '"' + dis + '>'; };
          return '<div class="ligne' + (f.actif === false ? ' pause' : '') + '"><span class="vign" style="background-image:url(' + esc(src(f.image)) + ')"></span>'
            + '<input type="text" data-f="' + i + '" data-c="nom" value="' + esc(f.nom) + '" maxlength="40" placeholder="${T("Nom (ex. Été)")}" aria-label="${T("Nom (ex. Été)")}"' + dis + '>'
            + '<select data-f="' + i + '" data-c="sorte" aria-label="${T("Période")}"' + dis + '><option value="an"' + (precis ? '' : ' selected') + '>${T("Chaque année")}</option><option value="dates"' + (precis ? ' selected' : '') + '>${T("Dates précises")}</option></select>'
            + champ('debut') + champ('fin')
            + '<label class="bascule"><input type="checkbox" data-f="' + i + '" data-c="promo"' + (f.promo ? ' checked' : '') + dis + '><span>${T("Événement")}</span></label>'
            + '<label class="bascule"><input type="checkbox" data-f="' + i + '" data-c="actif"' + (f.actif !== false ? ' checked' : '') + dis + '><span>${T("Actif")}</span></label>'
            + (RO ? '<span></span>' : '<button type="button" data-rf="' + i + '" aria-label="${T("Retirer")}">×</button>') + '</div>'; }).join('') + '</div>'
        : '<div class="vide">${T("Aucun fond programmé.")}</div>')
      + (RO ? '' : '<div class="ajout"><button type="button" id="b-fprog">${T("Ajouter un fond (image)…")}</button>'
        + prets.map(function(x){ return '<button type="button" data-ajout-pret="' + esc(x.image) + '">+ ' + esc(x.nom) + '</button>'; }).join('') + '</div>') + '</div>');
    // LES TEXTES DE LA PAGE (vides : ceux de la boutique)
    var tx = R.textes || {};
    if (O === 'textes') h.push('<div class="carte large"><h2>${T("Textes de la page")}</h2><p class="sous">${T("Le titre et la phrase d’accueil de la cabine, en français et en anglais. Vides : ceux de la boutique.")}</p>'
      + '<div class="gr2"><div><label for="t-titreFr">${T("Titre (français)")}</label><input type="text" id="t-titreFr" data-t="titreFr" maxlength="60" value="' + esc(tx.titreFr || '') + '" placeholder="${T("Vide : celui de la boutique")}"' + dis + '></div>'
      + '<div><label for="t-titreEn">${T("Titre (anglais)")}</label><input type="text" id="t-titreEn" data-t="titreEn" maxlength="60" value="' + esc(tx.titreEn || '') + '" placeholder="${T("Vide : celui de la boutique")}"' + dis + '></div>'
      + '<div><label for="t-sousFr">${T("Phrase d’accueil (français)")}</label><textarea id="t-sousFr" data-t="sousFr" maxlength="200"' + dis + '>' + esc(tx.sousFr || '') + '</textarea></div>'
      + '<div><label for="t-sousEn">${T("Phrase d’accueil (anglais)")}</label><textarea id="t-sousEn" data-t="sousEn" maxlength="200"' + dis + '>' + esc(tx.sousEn || '') + '</textarea></div></div></div>');
    // LES ARTICLES DE LA CABINE (ce que voient les clientes)
    var A = ARTICLES;
    /* (2026-11-25, sa capture : il croyait ses articles déjà dans la cabine) La liste est celle des articles QUI POURRAIENT y
       être (vêtements et accessoires de tête en vente) ; l'état dit si le client peut les essayer, et quoi faire sinon. */
    var vis = A && A.ok ? A.lignes.filter(function(x){ return FA === 'tous' || (FA === 'prets' ? x.etat !== 'non' : x.etat === 'non'); }) : [];
    if (O === 'articles') h.push('<div class="carte large"><h2>${T("Articles et cabine")}</h2><p class="sous">${T("Les vêtements et accessoires de tête en vente. « Essayable » : le client peut le passer dans la cabine. « À préparer » : l’essayage n’est pas fait — ouvrez la fiche (carte « Cabine d’essayage ») pour le lancer.")}</p>'
      + (!A ? '<div class="vide">${T("Lecture…")}</div>' : !A.ok ? '<div class="vide">' + esc(expliquer(A)) + '</div>'
        : '<div class="art-t"><span class="compte">' + '${T("{0} essayable(s) sur {1}")}'.split('{0}').join(A.prets).split('{1}').join(A.total) + '</span>'
          + '<span class="art-f"><button type="button" data-fa="tous" class="' + (FA === 'tous' ? 'on' : '') + '">${T("Tous")}</button><button type="button" data-fa="afaire" class="' + (FA === 'afaire' ? 'on' : '') + '">${T("À préparer")}</button><button type="button" data-fa="prets" class="' + (FA === 'prets' ? 'on' : '') + '">${T("Essayables")}</button></span></div>'
          + '<div data-pages="cab-articles">'
          + (vis.map(function(x){ return '<div class="art"><img src="' + esc(x.image) + '" alt="" onerror="this.style.visibility=&quot;hidden&quot;"><span class="nm"><b>' + esc(x.nom) + '</b>' + (x.type ? '<small>' + esc(x.type) + '</small>' : '') + '</span>'
            + (x.etat === '6' ? '<span class="etat e6">${T("Essayable · 6 angles")}</span>' : x.etat === 'fd' ? '<span class="etat efd">${T("Essayable · face et dos")}</span>' : x.etat === 'f' ? '<span class="etat efd">${T("Essayable · face")}</span>' : '<span class="etat enon">${T("À préparer")}</span>')
            + '<button type="button" class="ouvrir" data-ouvrir="' + esc(x.id) + '">${T("Ouvrir la fiche")}</button></div>'; }).join('') || '<div class="vide">${T("Aucun article ici.")}</div>')
          + '</div>') + '</div>');
    var nb = document.getElementById('nb-art'); if (nb) nb.textContent = A && A.ok ? String(A.total - A.prets || '') : '';
    corps.innerHTML = h.join('');
    lier(); sale();
  }
  function lier(){
    function on(id, f){ var e = document.getElementById(id); if (e) e.onclick = f; }
    var ouv = document.getElementById('f-ouverte'); if (ouv) ouv.onchange = function(){ D.ouverteVoulue = ouv.checked; sale(); };
    Array.prototype.forEach.call(corps.querySelectorAll('[data-rt]'), function(b){ b.onclick = function(){
      var t = R.types[+b.getAttribute('data-rt')]; R.types.splice(+b.getAttribute('data-rt'), 1);
      R.superpositions = (R.superpositions || []).filter(function(p){ return p[0] !== t && p[1] !== t; }); dessiner(); }; });
    Array.prototype.forEach.call(corps.querySelectorAll('[data-rs]'), function(b){ b.onclick = function(){ R.superpositions.splice(+b.getAttribute('data-rs'), 1); dessiner(); }; });
    Array.prototype.forEach.call(corps.querySelectorAll('[data-rf]'), function(b){ b.onclick = function(){ R.fonds.splice(+b.getAttribute('data-rf'), 1); dessiner(); }; });
    Array.prototype.forEach.call(corps.querySelectorAll('[data-f]'), function(e){ e.onchange = function(){
      var f = R.fonds[+e.getAttribute('data-f')], c = e.getAttribute('data-c');
      if (c === 'sorte') { f.precis = e.value === 'dates'; f.debut = ''; f.fin = ''; dessiner(); return; }
      f[c] = (c === 'promo' || c === 'actif') ? e.checked : e.value.trim();
      if (c === 'actif' || c === 'debut' || c === 'fin' || c === 'promo') dessiner(); else sale(); }; });
    Array.prototype.forEach.call(corps.querySelectorAll('[data-t]'), function(e){ e.oninput = function(){ (R.textes = R.textes || {})[e.getAttribute('data-t')] = e.value; sale(); }; });
    var fa = document.getElementById('f-apercu'); if (fa) fa.onchange = function(){ APERCU = fa.value; dessiner(); };
    on('b-type', function(){ var e = document.getElementById('f-type'), v = (e.value || '').trim().toLowerCase();
      if (v && R.types.indexOf(v) < 0) R.types.push(v); dessiner(); });
    on('b-sup', function(){ var a = document.getElementById('f-sa').value, b = document.getElementById('f-sb').value;
      if (a === b) { dire('${T("Choisissez deux types différents.")}', 'err'); return; }
      var deja = (R.superpositions || []).some(function(p){ return (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a); });
      if (!deja) (R.superpositions = R.superpositions || []).push([a, b]); dessiner(); });
    Array.prototype.forEach.call(corps.querySelectorAll('[data-fond]'), function(b){ b.onclick = function(){ R.fond = b.getAttribute('data-fond'); dessiner(); sale(); }; });
    Array.prototype.forEach.call(corps.querySelectorAll('[data-ajout-pret]'), function(b){ b.onclick = function(){
      var u = b.getAttribute('data-ajout-pret'); (R.fonds = R.fonds || []).push({ nom: nomFond(u), image: u, debut: '', fin: '', promo: false }); dessiner(); }; });
    Array.prototype.forEach.call(corps.querySelectorAll('[data-fa]'), function(b){ b.onclick = function(){ FA = b.getAttribute('data-fa'); dessiner(); }; });
    Array.prototype.forEach.call(corps.querySelectorAll('[data-ouvrir]'), function(b){ b.onclick = function(){
      appeler('produits:ouvrir', [b.getAttribute('data-ouvrir')]).then(function(r){ if (r && r.ok === false) dire(expliquer(r), 'err'); }); }; });
    on('b-fond', function(){ CIBLE = 'defaut'; fichier.click(); });
    on('b-fprog', function(){ CIBLE = 'nouveau'; fichier.click(); });
  }
  fichier.onchange = function(){
    var f = fichier.files && fichier.files[0]; fichier.value = '';
    if (!f) { dessiner(); return; }
    var lect = new FileReader();
    lect.onload = function(){
      dire('${T("Dépôt de l’image…")}');
      appeler('cabine:fond:deposer', [String(lect.result)]).then(function(r){
        if (!r || !r.ok) { dire(expliquer(r), 'err'); dessiner(); return; }
        if (CIBLE === 'defaut') R.fond = r.url;
        else (R.fonds = R.fonds || []).push({ nom: '', image: r.url, debut: '', fin: '', promo: false });
        dire('${T("Image déposée — pensez à enregistrer.")}', 'att'); dessiner();
      });
    };
    lect.readAsDataURL(f);
  };
  bsave.onclick = function(){
    if (RO || OCCUPE) return;
    var MD = /^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/, AMD = /^20[0-9][0-9]-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/;
    var mauvais = (R.fonds || []).filter(function(f){ return !((MD.test(f.debut) && MD.test(f.fin)) || (AMD.test(f.debut) && AMD.test(f.fin) && f.debut <= f.fin)); });
    if (mauvais.length) { dire('${T("Chaque fond programmé doit avoir un début et une fin : mois-jour (ex. 06-21) chaque année, ou deux dates précises dans l’ordre.")}', 'err'); return; }
    var ouv = document.getElementById('f-ouverte'), ouverte = ouv ? ouv.checked : D.ouverte;
    var envoyer = function(){
      OCCUPE = true; sale(); dire('${T("Enregistrement…")}');
      appeler('cabine:reglages:ecrire', [{ ouverte: ouverte, types: R.types, superpositions: R.superpositions, fond: R.fond, fonds: R.fonds, textes: R.textes || {} }]).then(function(r){
        OCCUPE = false;
        if (r && r.ok) { recevoir(r); dire('${T("Réglages de la cabine enregistrés.")}', 'bon'); } else { sale(); dire(expliquer(r), 'err'); }
      });
    };
    if (D.ouverte && !ouverte && typeof szConfirmer === 'function') {
      szConfirmer({ prudent: true, titre: '${T("Fermer la cabine d’essayage")}', texte: '${T("La cabine disparaît de la boutique, et la base n’exige plus de cabine pour enregistrer un vêtement.")}', oui: '${T("Fermer la cabine")}' })
        .then(function(ok){ if (ok) envoyer(); });
    } else envoyer();
  };
  function recevoir(r){
    D = r; RO = !r.peutModifier;
    var g = r.reglages || {};
    R = { prets: (g.fondsPrets || []).slice(), types: (g.types || []).slice(), superpositions: (g.superpositions || []).map(function(p){ return [p[0], p[1]]; }), fond: g.fond || 'studio',
      fonds: (g.fonds || []).map(function(f){ return { nom: f.nom || '', image: f.image, debut: f.debut, fin: f.fin, promo: !!f.promo, actif: f.actif !== false, precis: String(f.debut || '').length === 10 }; }),
      textes: JSON.parse(JSON.stringify(g.textes || {})) };
    dessiner();
  }
  dire('${T("Lecture…")}');
  appeler('cabine:reglages').then(function(r){
    if (!r || !r.ok) { corps.innerHTML = '<div class="carte"><div class="vide">' + esc(expliquer(r)) + '</div></div>'; dire(expliquer(r), 'err'); return; }
    recevoir(r); dire('');
    appeler('cabine:articles').then(function(a){ ARTICLES = a || { ok: false, motif: 'echec' }; dessiner(); });
  });
})();
</script></body></html>`;
}

module.exports = { pageConfigCabine };
