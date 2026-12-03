'use strict';

/*
 * FENÊTRE « HEURES D'OUVERTURE » — NATIVE (Configuration, palier 5)
 * =============================================================================
 * Le PREMIER onglet de Configuration porté en fenêtre native. Un formulaire
 * simple, sans secret : l'horaire de la boutique, affiché dans le pied de page.
 *
 * ⚠ AUCUNE RÈGLE ICI. La fenêtre lit (`config:heures:donnees`) et écrit
 * (`config:heures:ecrire`) par le pont ; c'est le cœur `Admin._hoursEcrire` qui
 * VALIDE et NORMALISE les sept jours et qui persiste en Turso. La fenêtre ne fait
 * que présenter et transmettre — si elle envoyait n'importe quoi, le cœur le
 * corrige. Le droit d'écriture (`config:edit`) est décidé au cœur, jamais ici.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, CSS_JOUR, ICO, TETE } = require('./socle.js');

/* La langue du poste, resolue A LA GENERATION : la page naît dans la bonne
   langue. ⚠⚠ On ne traduit QUE ce qui se lit — jamais le nom d un jour, qui
   vient du coeur (voir src/langue/heures.js). */
const T = require('../langue').tr('heures');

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
.corps{flex:1 1 auto;min-height:0;padding:.9rem 1.05rem;overflow-y:auto}
.corps::-webkit-scrollbar{width:8px}
.corps::-webkit-scrollbar-thumb{background:var(--v12);border-radius:8px}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;
  padding:1rem 1.1rem}
.chef{display:flex;align-items:flex-start;gap:1rem;flex-wrap:wrap;margin-bottom:1rem}
.chef p{margin:.15rem 0 0;font-size:.8rem;color:var(--tx2);max-width:32rem}
.chef .bascule{margin-left:auto;display:flex;align-items:center;gap:.5rem;font-size:.8rem;color:var(--tx2)}
label{cursor:pointer}
input[type=checkbox]{accent-color:var(--or);width:1.1rem;height:1.1rem;cursor:pointer}
input[type=time]{font:inherit;color:var(--tx);background:var(--f-champ);border:1px solid var(--v12);
  border-radius:8px;padding:.3rem .5rem;width:9rem}
input[type=time]:disabled{opacity:.4}
/* ── RELOOKING (2026-10-04) : un jour FERMÉ ne montre plus deux champs vides
   « --:-- » — il dit « Fermé ». L interrupteur « Ouvert » remplace la case
   « Fermé ce jour » (le sens se lit dans le geste : allumé = ouvert). */
tr.ferme td.h input[type=time],tr.ferme td.h .sep-h{display:none}
td.h .ferme-txt{display:none;font-size:.78rem;font-weight:600;color:var(--tx2);padding:.32rem .7rem;border-radius:99px;background:var(--v05)}
tr.ferme td.h .ferme-txt{display:inline-block}
tr.ferme td.jour{color:var(--tx2)}
td.h{white-space:nowrap}
.sep-h{color:var(--tx3);margin:0 .5rem}
table{width:100%;border-collapse:collapse;font-size:.86rem}
th{text-align:left;padding:.4rem .5rem;font-size:.6875rem;text-transform:uppercase;
  letter-spacing:.06em;color:var(--tx2);border-bottom:1px solid var(--v12)}
th.c,td.c{text-align:center}
td{padding:.45rem .5rem;border-bottom:1px solid var(--v06)}
td.jour{font-weight:600}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;
  padding:.55rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-jaune)}
button{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.4rem .8rem;cursor:pointer}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.5;cursor:default}
button.prim{background:var(--or);border-color:var(--or);color:#1a1208;font-weight:700}
button.prim:hover:not(:disabled){background:var(--or-clair)}
.vide{padding:1.1rem .6rem;text-align:center;color:var(--tx2);font-size:.82rem}
.ro{margin:0 0 .8rem;border:1px solid rgba(240,180,80,.35);background:rgba(200,140,40,.1);
  color:var(--tx-or2);border-radius:9px;padding:.5rem .7rem;font-size:.78rem}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

function pageHeures() {
  return `${TETE()}
<title>${T("Heures d’ouverture — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.clock}</span><h1>${T("Heures d’ouverture")}</h1>
  <span class="sous">${T("Heure de l’Est — Montréal / Québec")}</span></div>
<div class="corps" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span>
  <button class="prim" id="b-save" disabled>${T("Enregistrer")}</button></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;

  /* ── MODE ANCRE ── le meme bouton d'ancrage/detachement que les autres ecrans.
     La coquille appelle szModeAncre(true) quand la vue est ANCREE, (false) quand
     elle est DETACHEE ; on montre le bon libelle et on route vers le pont. */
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
        + 'color:var(--tx);cursor:pointer;flex:0 0 auto;-webkit-user-select:none;user-select:none');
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
${JS_ACTIVITE()}${JS_DIRE()}
  var corps = document.getElementById('corps');
  var bsave = document.getElementById('b-save');
  var CFG = null, RO = false;
  var JOURS = ['${T("Lundi")}','${T("Mardi")}','${T("Mercredi")}','${T("Jeudi")}','${T("Vendredi")}','${T("Samedi")}','${T("Dimanche")}'];

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne donne pas accès à la configuration.")}',
    lecture_seule:      '${T("Votre rôle est en lecture seule : les heures ne peuvent pas être modifiées.")}',
    indisponible:       '${T("La configuration n’est pas prête dans la fenêtre principale.")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    nuage:              '${T("L’enregistrement dans le nuage a échoué. Réessayez.")}',
    echec:              '${T("L’opération a échoué.")}'
  };
  function expliquer(r){
    var m = r && r.motif;
    return (MOTIFS[m] || ('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + esc(m || '?') + '.'))
      + (r && r.detail ? ' (' + esc(r.detail) + ')' : '');
  }
  function appeler(op, args){
    var p;
    try { p = P.appeler.apply(P, [op].concat(args || [])); }
    catch (e) { return Promise.resolve({ ok: false, motif: 'pont_indisponible' }); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ ok: false, motif: 'pont_indisponible' });
    return p.then(function(r){ return r || { ok: false, motif: 'echec' }; })
            .catch(function(e){ return { ok: false, motif: 'echec', detail: (e && e.message) || e }; });
  }

  function dessiner(){
    var days = (CFG && CFG.days) || [];
    var h = [];
    if (RO) { h.push('<div class="ro">${T("Lecture seule : vous pouvez consulter les heures, pas les modifier.")}</div>'); }
    h.push('<div class="carte">');
    h.push('<div class="chef"><div><strong>${T("Afficher les heures dans le pied de page")}</strong>'
      + '<p>${T("Statut « ouvert / fermé » calculé en temps réel à l’heure de l’Est.")}</p></div>'
      + '<label class="bascule"><input type="checkbox" id="h-on"' + (CFG && CFG.enabled ? ' checked' : '')
      + (RO ? ' disabled' : '') + '> ${T("Afficher")}</label></div>');
    h.push('<table><thead><tr><th>${T("Jour")}</th><th>${T("Ouvert")}</th><th>${T("Heures")}</th>'
      + '</tr></thead><tbody>');
    JOURS.forEach(function(nom, i){
      var d = days[i] || {};
      var fer = !!d.closed, dis = (RO || fer) ? ' disabled' : '';
      h.push('<tr id="h-r' + i + '"' + (fer ? ' class="ferme"' : '') + '>'
        + '<td class="jour">' + esc(nom) + '</td>'
        + '<td><label class="bascule"><input type="checkbox" id="h-v' + i + '"'
        + ' aria-label="' + esc('${T("Ouvert le ")}' + nom) + '"' + (fer ? '' : ' checked')
        + (RO ? ' disabled' : '') + '></label></td>'
        + '<td class="h">'
        /* ⚠ SEPT LIGNES DE TROIS CHAMPS, ET AUCUN NE DIT SON JOUR. Le jour est
           dans la premiere cellule, le sujet dans l en-tete de colonne : a
           l oeil c est limpide. En tabulant, le lecteur d ecran annonce vingt
           et une fois << heure >> ou << case a cocher >>, sans jamais dire
           lequel des sept jours on modifie. Le nom se compose ligne + colonne. */
        + '<input type="time" id="h-o' + i + '" value="' + esc(d.open || '') + '"'
        + ' aria-label="' + esc('${T("Heure d’ouverture — ")}' + nom) + '"' + dis + '>'
        + '<span class="sep-h" aria-hidden="true">→</span>'
        + '<input type="time" id="h-c' + i + '" value="' + esc(d.close || '') + '"'
        + ' aria-label="' + esc('${T("Heure de fermeture — ")}' + nom) + '"' + dis + '>'
        + '<span class="ferme-txt">${T("Fermé")}</span>'
        + '</td></tr>');
    });
    h.push('</tbody></table></div>');
    corps.innerHTML = h.join('');
    // Éteindre « Ouvert » ferme le jour sur-le-champ : les heures cèdent la place à « Fermé ».
    JOURS.forEach(function(nom, i){
      var v = document.getElementById('h-v' + i);
      if (v) v.onchange = function(){
        var o = document.getElementById('h-o' + i), c = document.getElementById('h-c' + i);
        var r = document.getElementById('h-r' + i);
        if (o) o.disabled = !v.checked; if (c) c.disabled = !v.checked;
        if (r) r.className = v.checked ? '' : 'ferme';
      };
    });
    bsave.disabled = RO;
  }

  function lire(){
    var days = JOURS.map(function(nom, i){
      var v = document.getElementById('h-v' + i);
      return {
        closed: !(v && v.checked),
        open: (document.getElementById('h-o' + i) || {}).value || '',
        close: (document.getElementById('h-c' + i) || {}).value || ''
      };
    });
    var on = document.getElementById('h-on');
    return { enabled: !!(on && on.checked), days: days };
  }

  function enregistrer(){
    if (RO) return;
    bsave.disabled = true;
    dire('${T("Enregistrement…")}');
    appeler('config:heures:ecrire', [lire()]).then(function(r){
      bsave.disabled = false;
      if (r && r.ok) { CFG = r.cfg || CFG; dire('${T("Heures enregistrées.")}', 'bon'); }
      else { dire(expliquer(r), 'err'); }
    });
  }
  bsave.onclick = enregistrer;

  function charger(){
    dire('${T("Lecture…")}');
    appeler('config:heures:donnees').then(function(r){
      if (!r || !r.ok) {
        corps.innerHTML = '<div class="carte"><div class="vide m-' + ((r && r.motif) || 'echec') + '">' + expliquer(r) + '</div></div>';
        dire(expliquer(r), 'err');
        return;
      }
      CFG = r.cfg || { enabled: false, days: [] };
      RO = !r.peutModifier;
      dessiner();
      dire('');
    });
  }

  charger();
})();
</script></body></html>`;
}

module.exports = { pageHeures };
