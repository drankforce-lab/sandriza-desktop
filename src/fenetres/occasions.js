'use strict';

/*
 * LES THÈMES D'OCCASION (2026-11-28)
 * =============================================================================
 * La boutique se met en fête toute seule (site : assets/js/occasions.js) : Noël, soldes d'après Noël, Saint-Valentin,
 * Pâques, Fête nationale, Halloween, Vendredi fou, Cyber lundi. Cette fenêtre montre les huit, avec leurs dates de
 * l'année (calculées par le moteur du site : Pâques et le Vendredi fou bougent chaque année) et celle qui est en vitrine
 * aujourd'hui. Pour chacune : la couper (coupees) ou lui donner d'autres dates (decalages, « MM-JJ »), et revenir aux
 * dates par défaut.
 * Le réglage `occasions_cfg` est PUBLIABLE, comme images_cfg : depuis l'application, il s'écrit dans la boutique
 * préparée (test) et « Publication » l'envoie en ligne. La fenêtre le dit à l'enregistrement.
 * Pont : occasions:donnees, occasions:ecrire (site, assets/js/pont.js).
 * ⚠ AUCUN CARACTÈRE accent grave dans la portion de script, COMMENTAIRES COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, CSS_JOUR, ICO, TETE } = require('./socle.js');
const T = require('../langue').tr('occasions');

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
#corps{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;overflow:hidden;padding:.8rem 1.1rem .5rem;gap:.6rem}
.oc-bandeau{flex:none;display:flex;flex-direction:column;gap:.1rem;padding:.5rem .85rem;border-radius:10px;background:var(--v05);border:1px solid var(--v12,var(--v16))}
.oc-bandeau b{font-size:.9rem}
.oc-bandeau span{font-size:.78rem;color:var(--tx2)}
.oc-l{flex:1 1 auto;min-height:0;overflow:hidden;display:flex;flex-direction:column;gap:.35rem}
.oc-r{display:grid;grid-template-columns:minmax(11rem,1.3fr) minmax(9rem,1fr) 9.5rem 9.5rem auto auto;gap:.6rem;align-items:center;
  background:var(--v04,var(--v05));border:1px solid var(--v08);border-radius:10px;padding:.35rem .7rem}
.oc-r.active{border-color:var(--or)}
.oc-n{display:flex;flex-direction:column;gap:.15rem;min-width:0}
.oc-n b{font-size:.88rem}
.oc-past{display:flex;gap:.3rem;flex-wrap:wrap}
.oc-past i{font-style:normal;font-size:.66rem;font-weight:700;padding:.05rem .45rem;border-radius:99px;border:1px solid var(--v16);color:var(--tx)}
.oc-past i.on{border-color:var(--or)}
.oc-def{font-size:.76rem;color:var(--tx2)}
.oc-ch{display:flex;flex-direction:column;gap:.1rem;font-size:.7rem;color:var(--tx2)}
.oc-ch input{width:100%;font:inherit;font-size:.8rem;color:var(--tx);background:var(--f-champ,var(--v05));border:1px solid var(--v12,var(--v16));border-radius:8px;padding:.2rem .45rem}
.oc-ch input:focus{outline:none;border-color:var(--or)}
.oc-r .ret{font-size:.74rem;padding:.25rem .55rem;white-space:nowrap}
.oc-sw{display:flex;align-items:center;gap:.4rem;font-size:.78rem;cursor:pointer;white-space:nowrap;-webkit-user-select:none;user-select:none}
.oc-sw input{width:1.05rem;height:1.05rem;accent-color:var(--or);cursor:pointer;margin:0}
.oc-err{grid-column:1/-1;font-size:.74rem;color:var(--tx-err)}
@media (max-width:860px){.oc-r{grid-template-columns:1fr 1fr}.oc-n,.oc-def{grid-column:1/-1}}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;padding:.5rem 1.1rem;border-top:1px solid var(--v08);min-height:2.4rem}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0}
.msg.bon{color:var(--tx-ok)} .msg.err{color:var(--tx-err)} .msg.att{color:var(--tx-att,var(--tx))}
.vide{padding:1rem;text-align:center;color:var(--tx2);font-size:.82rem}
`;

/* L ORDRE ET LES NOMS (ceux du menu « Soldes » du site restent dans occasions.js ; ici, le nom de la fete). */
function nomsTraduits() {
  return {
    noel: T('Noël'), apres: T('Soldes d’après Noël'), valentin: T('Saint-Valentin'), paques: T('Pâques'),
    fete: T('Fête nationale'), halloween: T('Halloween'), black: T('Vendredi fou'), cyber: T('Cyber lundi'),
    hiver: T('Le Grand Tri (janvier)'), printemps: T('L’Éclosion (printemps)'), proches: T('Pour les nôtres (fêtes des mères et des pères)'),
    ete: T('L’Escapade (été)'), rentree: T('Le Nouveau Chapitre (rentrée)'), automne: T('L’Automne enchanteur (octobre)')
  };
}

function pageOccasions() {
  const NOMS_JSON = JSON.stringify(nomsTraduits());
  return `${TETE()}
<title>${T("Thèmes d’occasion — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.star}</span><h1>${T("Thèmes d’occasion")}</h1>
  <span class="cx-resume" id="sous"></span></div>
<div id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span>
  <button type="button" id="b-tout">${T("Tout rétablir par défaut")}</button>
  <button type="button" class="prim" id="b-save" disabled>${T("Enregistrer dans la boutique de test")}</button></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}
  var NOMS = ${NOMS_JSON};
  var corps = document.getElementById('corps'), elSous = document.getElementById('sous');
  var bsave = document.getElementById('b-save'), btout = document.getElementById('b-tout');
  var D = null, E = {}, RO = false, OCCUPE = false, SALE = false;
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl){ szDire(t, cl); }
  var MOTIFS = {
    maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session: '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit: '${T("Votre rôle ne permet pas de changer les thèmes d’occasion.")}',
    indisponible: '${T("La fenêtre principale ne répond pas. Rechargez-la (Ctrl+R).")}',
    parametre: '${T("Ces réglages ne sont pas valides.")}',
    echec: '${T("L’opération a échoué.")}'
  };
  function expliquer(r){ var m = r && r.motif; return (MOTIFS[m] || MOTIFS.echec) + (r && r.detail ? ' (' + r.detail + ')' : ''); }
  function appeler(op, args){
    var p;
    try { p = P.appeler.apply(P, [op].concat(args || [])); } catch (e) { return Promise.resolve({ ok: false, motif: 'indisponible' }); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ ok: false, motif: 'indisponible' });
    return p.then(function(r){ return r || { ok: false, motif: 'echec' }; }).catch(function(){ return { ok: false, motif: 'echec' }; });
  }
  function periode(du, au){ return '${T("du {0} au {1}")}'.replace('{0}', szJour(du)).replace('{1}', szJour(au)); }
  function jours(a, b){ var x = Date.parse(a + 'T12:00:00Z'), y = Date.parse(b + 'T12:00:00Z'); return Math.round((y - x) / 864e5); }

  /* E : ce qui est a l ecran, par occasion — { on, du, au } (dates completes AAAA-MM-JJ). */
  function depuisDonnees(){
    E = {};
    (D.liste || []).forEach(function(o){ E[o.id] = { on: !o.coupee, du: o.du, au: o.au }; });
  }
  function personnalisee(o){ var e = E[o.id]; return !!(e && (e.du.slice(5) !== o.defDu.slice(5) || e.au.slice(5) !== o.defAu.slice(5))); }
  function erreur(o){
    var e = E[o.id];
    if (!e || !e.du || !e.au) return '${T("Indiquez une date de début et une date de fin.")}';
    if (e.du.slice(0, 4) !== String(D.annee)) return '${T("Le début doit tomber dans l’année affichée.")}';
    var n = jours(e.du, e.au);
    if (!(n >= 0)) return '${T("La fin doit suivre le début.")}';
    if (n > 330) return '${T("Une occasion dure moins d’un an.")}';
    return '';
  }

  function resume(){
    if (!D) return;
    var n = (D.liste || []).filter(function(o){ return E[o.id] && E[o.id].on; }).length;
    elSous.textContent = '${T("{0} sur {1} en service · année {2}")}'.replace('{0}', n).replace('{1}', (D.liste || []).length).replace('{2}', D.annee);
    var fautes = (D.liste || []).filter(function(o){ return E[o.id] && E[o.id].on && erreur(o); }).length;
    bsave.disabled = RO || OCCUPE || !SALE || fautes > 0;
    btout.disabled = RO || OCCUPE;
  }

  function ligne(o){
    var e = E[o.id], dis = RO ? ' disabled' : '', nom = NOMS[o.id] || o.id, f = e.on ? erreur(o) : '', perso = personnalisee(o);
    var past = '';
    if (D.active === o.id) past += '<i class="on">${T("En vitrine aujourd’hui")}</i>';
    if (!e.on) past += '<i>${T("Coupée")}</i>';
    if (perso) past += '<i>${T("Dates personnalisées")}</i>';
    var minDu = D.annee + '-01-01', maxDu = D.annee + '-12-31', maxAu = (D.annee + 1) + '-12-31';
    return '<div class="oc-r' + (D.active === o.id ? ' active' : '') + '" data-id="' + esc(o.id) + '">'
      + '<div class="oc-n"><b>' + esc(nom) + '</b><span class="oc-past">' + past + '</span></div>'
      + '<div class="oc-def">${T("Par défaut :")} ' + esc(periode(o.defDu, o.defAu)) + '</div>'
      + '<label class="oc-ch">${T("Début")}<input type="date" data-k="du" min="' + minDu + '" max="' + maxDu + '" value="' + esc(e.du) + '" aria-label="' + esc('${T("Début")} — ' + nom) + '"' + dis + '></label>'
      + '<label class="oc-ch">${T("Fin")}<input type="date" data-k="au" min="' + minDu + '" max="' + maxAu + '" value="' + esc(e.au) + '" aria-label="' + esc('${T("Fin")} — ' + nom) + '"' + dis + '></label>'
      + '<button type="button" class="ret" data-ret="1" title="${T("Rétablir les dates par défaut")}" aria-label="' + esc('${T("Rétablir les dates par défaut")} — ' + nom) + '"' + (RO || !perso ? ' disabled' : '') + '>${T("Dates par défaut")}</button>'
      + '<label class="oc-sw"><input type="checkbox" role="switch" data-k="on"' + (e.on ? ' checked' : '') + ' aria-label="' + esc('${T("En service")} — ' + nom) + '"' + dis + '>${T("En service")}</label>'
      + (f ? '<div class="oc-err">' + esc(f) + '</div>' : '')
      + '</div>';
  }

  function dessiner(){
    if (!D) return;
    var act = D.active ? (NOMS[D.active] || D.active) : '';
    var h = '<div class="oc-bandeau">'
      + '<b>' + esc(act ? '${T("Aujourd’hui ({0}) : {1} est en vitrine, jusqu’au {2}.")}'.replace('{0}', szJour(D.aujourdhui)).replace('{1}', act).replace('{2}', szJour(D.activeAu))
        : '${T("Aujourd’hui ({0}) : aucune occasion en vitrine.")}'.replace('{0}', szJour(D.aujourdhui))) + '</b>'
      + '<span>${T("Selon les réglages enregistrés. Quand deux occasions se chevauchent, la plus courte l’emporte.")}</span>'
      + '<span>${T("L’enregistrement va dans la boutique de test ; la boutique en ligne change seulement après Publication.")}</span>'
      + (RO ? '<span>${T("Lecture seule : votre rôle ne permet pas de modifier ces réglages.")}</span>' : '')
      + '</div>';
    h += '<div class="oc-l" data-pages="occasions">' + (D.liste || []).map(ligne).join('') + '</div>';
    corps.innerHTML = h;
    resume();
  }
  function redessinerLigne(id){
    var o = (D.liste || []).filter(function(x){ return x.id === id; })[0];
    var vieille = corps.querySelector('.oc-r[data-id="' + id + '"]');
    if (!o || !vieille) return;
    var t = document.createElement('div'); t.innerHTML = ligne(o);
    var neuve = t.firstChild;
    neuve.style.display = vieille.style.display;
    vieille.parentNode.replaceChild(neuve, vieille);
    resume();
  }

  corps.addEventListener('change', function(ev){
    var el = ev.target, r = el.closest && el.closest('.oc-r'); if (!r || RO) return;
    var id = r.getAttribute('data-id'), e = E[id], k = el.getAttribute('data-k'); if (!e || !k) return;
    if (k === 'on') e.on = !!el.checked; else e[k] = el.value || '';
    SALE = true; dire('${T("Modifications non enregistrées.")}', 'att');
    redessinerLigne(id);
  });
  corps.addEventListener('click', function(ev){
    var b = ev.target.closest && ev.target.closest('[data-ret]'); if (!b || b.disabled || RO) return;
    var r = b.closest('.oc-r'), id = r && r.getAttribute('data-id');
    var o = (D.liste || []).filter(function(x){ return x.id === id; })[0]; if (!o) return;
    E[id].du = o.defDu; E[id].au = o.defAu;
    SALE = true; dire('${T("Modifications non enregistrées.")}', 'att');
    redessinerLigne(id);
  });
  btout.onclick = function(){
    if (RO || OCCUPE || !D) return;
    (D.liste || []).forEach(function(o){ E[o.id] = { on: true, du: o.defDu, au: o.defAu }; });
    SALE = true; dessiner(); dire('${T("Toutes les occasions en service, aux dates par défaut. Enregistrez pour confirmer.")}', 'att');
  };

  function enregistrer(){
    if (RO || OCCUPE || !D) return;
    var coupees = [], decalages = {};
    (D.liste || []).forEach(function(o){
      var e = E[o.id]; if (!e) return;
      if (!e.on) coupees.push(o.id);
      if (personnalisee(o) && (!e.on || !erreur(o))) decalages[o.id] = { du: e.du.slice(5), au: e.au.slice(5) };
    });
    OCCUPE = true; resume(); dire('${T("Enregistrement…")}');
    appeler('occasions:ecrire', [{ coupees: coupees, decalages: decalages }]).then(function(r){
      OCCUPE = false;
      if (r && r.ok) {
        D = r; RO = !r.peutModifier; SALE = false; depuisDonnees(); dessiner();
        dire('${T("Enregistré dans la boutique de test. Publiez-le avec Publication pour la boutique en ligne.")}', 'bon');
      } else { resume(); dire(expliquer(r), 'err'); }
    });
  }
  bsave.onclick = enregistrer;

  function charger(){
    dire('${T("Lecture…")}');
    appeler('occasions:donnees').then(function(r){
      if (!r || !r.ok) {
        corps.innerHTML = '<div class="vide">' + esc(expliquer(r)) + '</div>';
        dire(expliquer(r), 'err');
        return;
      }
      D = r; RO = !r.peutModifier; SALE = false; depuisDonnees(); dessiner(); dire('');
    });
  }
  charger();
})();
</script></body></html>`;
}

module.exports = { pageOccasions };
