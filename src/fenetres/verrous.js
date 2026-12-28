'use strict';

/*
 * FENÊTRE « VERROUS » — NATIVE (#35)
 * =============================================================================
 * Sortie de la fenêtre Journaux, et c'est tout l'objet de ce module.
 *
 * ⚠⚠ UN VERROU N'EST PAS UNE ARCHIVE, C'EST UN ÉTAT VIVANT. Les Journaux
 * répondent à « qu'est-ce qui s'est passé ? » — on les consulte après coup, on
 * ne les regarde pas changer. Les verrous répondent à « qui travaille sur quoi
 * EN CE MOMENT ? ». Rangé parmi les journaux, l'écran était figé : il fallait
 * cliquer « Actualiser » pour voir la vérité, et un verrou libéré entre-temps
 * restait affiché comme s'il bloquait encore.
 *
 * Il se rafraîchit donc TOUT SEUL, toutes les 3 s — comme les cadenas des
 * listes (#22) et le tableau de bord (#38).
 *
 * ⚠ ADMINISTRATEUR GÉNÉRAL SEULEMENT. Forcer un déverrouillage peut faire perdre
 * le travail en cours de quelqu'un d'autre : son enregistrement sera refusé.
 * Le droit est vérifié par le SITE (`journal:verrous` le refuse autrement) —
 * cette fenêtre ne fait que ne pas dessiner ce qu'elle n'a pas le droit de
 * montrer.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, JS_TUILES, CSS_JOUR, ICO, TETE, LIEU } = require('./socle.js');

/* La langue du poste, resolue A LA GENERATION : la page naît dans la bonne
   langue. ⚠⚠ On ne traduit QUE ce qui se lit — jamais le nom d une section, le
   libelle d une fiche ni le nom de qui la tient (voir src/langue/verrous.js). */
const T = require('../langue').tr('verrous');

const CSS = `
:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:var(--f-page);color:var(--tx);
  font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  display:flex;flex-direction:column;overflow:hidden}
.tete{flex:0 0 auto;display:flex;align-items:center;gap:.7rem;
  padding:.6rem 1.05rem;border-bottom:1px solid var(--v08);
  background:linear-gradient(180deg,#131c2b,#0e1522)}
.tete .sous{font-size:.73rem;color:var(--tx2);margin-left:auto}
.corps{flex:1 1 auto;min-height:0;padding:.8rem 1.05rem;overflow-y:auto;
  display:flex;flex-direction:column;gap:.7rem}
.corps::-webkit-scrollbar{width:8px}
.corps::-webkit-scrollbar-thumb{background:var(--v12);border-radius:8px}
.barre{display:flex;gap:.45rem;align-items:center;flex-wrap:wrap}
button{font:inherit;color:var(--tx);background:var(--v05);cursor:pointer;
  border:1px solid var(--v16);border-radius:8px;padding:.28rem .55rem}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.4;cursor:default}
button:focus{outline:none;border-color:var(--or)}
button.dgr{border-color:rgba(239,68,68,.5);color:var(--tx-err)}
button.dgr:hover:not(:disabled){background:rgba(239,68,68,.14)}
button.mini{font-size:.74rem;padding:.14rem .45rem}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;
  padding:.6rem .75rem}
.carte h3{margin:0 0 .5rem;font:700 .92rem/1.2 Georgia,serif}
.note{font-size:.78rem;color:var(--tx2);line-height:1.6;background:var(--v03);
  border:1px solid var(--v07);border-radius:10px;padding:.5rem .7rem}
table{width:100%;border-collapse:collapse;font-size:.82rem}
thead th{text-align:left;padding:.24rem .4rem;font-size:.6875rem;text-transform:uppercase;
  letter-spacing:.06em;color:var(--tx2);font-weight:700;border-bottom:1px solid var(--v10)}
tbody td{padding:.3rem .4rem;border-top:1px solid var(--v05);vertical-align:top}
.sub{font-size:.71rem;color:var(--tx2)}
.mono{font-family:ui-monospace,Consolas,monospace;font-size:.72rem}
.mut{color:var(--tx2)}
.pill{display:inline-block;font-size:.6875rem;padding:.06rem .5rem;border-radius:99px;white-space:nowrap}
.pill.vif{background:rgba(22,163,74,.2);color:var(--tx-ok2)}
.pill.mort{background:rgba(220,38,38,.18);color:var(--tx-err2)}
.pill.moi{background:rgba(var(--or-rgb),.2);color:#dcc39b}
/* ── La refonte de l Inventaire (2026-09-25) ── */
.tuiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.6rem;flex:0 0 auto;margin-bottom:.7rem}
.tuile{background:var(--f-carte);border:1px solid var(--v07);min-width:0}
.tuile .sub{font-size:.72rem;color:var(--tx3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.val.att{color:var(--tx-att)}
.vide{padding:1.4rem .6rem;text-align:center;color:var(--tx2);font-size:.84rem}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;
  padding:.5rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-att)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

/** Page complète de la fenêtre native « Verrous ». */
function pageVerrous() {
  return `${TETE()}
<title>${T("Verrous — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.verrou}</span><h1>${T("Verrous")}</h1>
  <span class="sous" id="sous"></span></div>
<div class="corps" id="corps"><div class="vide charge">${T("Lecture des verrous…")}</div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}${JS_TUILES()}
  var corps = document.getElementById('corps');
  var sousEl = document.getElementById('sous');

  var VERR = null;      // null = pas encore lu ; [] = lu, et il n y en a pas
  var PEUT = false;     // droit d ecriture (deverrouiller)
  var CONF = '';        // confirmation deux clics : '' | 'tout' | scope+SEP+id
  var OCC = false;
  var TIMER = null;
  var SEP = '\\u0001';

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }
  function fdate(ts){ if (!ts) return ''; try { return new Date(ts).toLocaleString('${LIEU()}', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return ''; } }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte dans l’application.")}',
    droit:              '${T("Seul un administrateur général peut voir et forcer les verrous.")}',
    indisponible:       '${T("L’administration n’est pas encore chargée dans la fenêtre principale.")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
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

  function initiales(nom){
    var m = String(nom || '').trim().split(' ').filter(Boolean);
    if (!m.length || m[0] === '—') return '?';
    return ((m[0][0] || '') + (m.length > 1 ? (m[m.length - 1][0] || '') : '')).toUpperCase();
  }
  function tableau(liste, vide){
    if (!liste.length) return '<div class="vide">' + vide + '</div>';
    var h = '<table><thead><tr><th>${T("Enregistrement")}</th><th>${T("Détenu par")}</th>'
      + '<th>${T("Depuis")}</th><th>${T("État")}</th>' + (PEUT ? '<th></th>' : '') + '</tr></thead><tbody>';
    for (var i = 0; i < liste.length; i++) {
      var l = liste[i];
      var mort = l.expired || l.sessionAlive === false;
      var motif = l.expired ? '${T("Périmé")}' : (l.sessionAlive === false ? '${T("Session fermée")}' : '');
      var cle = l.scope + SEP + l.id;
      /* La cellule riche : la fiche en gras, sa section et son identifiant
         dessous ; la personne aux initiales, comme partout. */
      h += '<tr><td><div class="rf-nom">' + (l.label ? esc(l.label) : '<em class="mut">${T("sans libellé")}</em>') + '</div>'
        + '<div class="rf-sous"><span>' + esc(l.scopeLabel || l.scope) + '</span><span>·</span>'
        + '<span class="rf-code">' + esc(l.id) + '</span></div></td>'
        + '<td><div class="rf-prod"><span class="rf-av" aria-hidden="true">' + esc(initiales(l.who)) + '</span>'
        + '<span class="rf-nom">' + esc(l.who || '—') + '</span>'
        + (l.mine ? '<span class="rf-pill bleu">${T("vous")}</span>' : '') + '</div></td>'
        + '<td style="white-space:nowrap">' + esc(l.age || '')
        + '<div class="sub">' + esc(l.since ? fdate(l.since) : '') + '</div></td>'
        + '<td>' + (mort
            ? '<span class="rf-pill">' + esc(motif) + '</span>'
            : '<span class="rf-pill ambre">${T("Actif · ")}' + Math.max(0, l.expiresIn) + ' s</span>') + '</td>'
        + (PEUT ? '<td style="text-align:right"><button class="mini dgr" data-unl="' + esc(cle) + '">'
            + '<span class="ic" aria-hidden="true">🔓</span>${T(" Déverrouiller")}' + '</button></td>' : '')
        + '</tr>';
    }
    return h + '</tbody></table>';
  }

  function dessiner(){
    if (VERR === null) { corps.innerHTML = '<div class="vide charge">${T("Lecture des verrous…")}</div>'; return; }
    var actifs = VERR.filter(function(l){ return !l.expired && l.sessionAlive !== false; });
    var morts = VERR.filter(function(l){ return l.expired || l.sessionAlive === false; });
    /* Deux formes ENTIERES : un << s >> colle a part ne se traduit pas. */
    sousEl.textContent = actifs.length
      ? (actifs.length + (actifs.length > 1 ? '${T(" fiches en cours de modification")}'
                                            : '${T(" fiche en cours de modification")}'))
      : '${T("personne ne tient de fiche")}';

    /* ⚠ L'EXPOSÉ EST PARTI (2026-09-06), L'AVERTISSEMENT RESTE. Le jumeau web
       (staff.js) a subi le même retrait le même jour : « Ce que vous regardez »
       racontait le verrouillage à quelqu'un qui a l'écran sous les yeux, et
       finissait par « normalement, il n'y a rien à faire ici ».
       Ce qui suit prévient d'une conséquence avant le geste qui la provoque —
       ça, c'est utile au moment où on le lit. */
    /* ══ LA REFONTE DE L INVENTAIRE, APPLIQUEE AUX VERROUS (2026-09-25) ═══════
       Trois tuiles sur la liste ENTIERE ; l ambre ne s allume que s il y a un
       verrou actif. Crochets gardes : #v-reload, #v-all, data-unl. */
    var miens = VERR.filter(function(l){ return l.mine; }).length;
    var tu = function(lib, val, sous, ton){
      return '<div class="tuile"><div class="lbl">' + lib + '</div><div class="val' + (val && ton ? ' ' + ton : '') + '">'
        + val + '</div><div class="sub">' + sous + '</div></div>';
    };
    var h = szTuiles('<div class="tuiles">'
      + tu('${T("Actifs")}', actifs.length, '${T("fiches en cours de modification")}', 'att')
      + tu('${T("Tenus par vous")}', miens, '${T("dans cette session")}', '')
      + tu('${T("Éteints")}', morts.length, '${T("ne bloquent personne")}', '')
      + '</div>');

    h += '<div class="barre"><button class="mini" id="v-reload"><span class="ic">🔄</span>${T(" Actualiser")}</button>'
      + (VERR.length && PEUT
          ? '<button class="mini dgr" id="v-all">'
            + '<span class="ic" aria-hidden="true">🔓</span>${T(" Tout déverrouiller (")}' + VERR.length + ')' + '</button>'
          : '') + '</div>';

    h += '<div class="carte"><h3>${T("Verrous actifs (")}' + actifs.length + ')</h3>'
      + tableau(actifs, '${T("Aucun verrou actif — personne ne tient de fiche en ce moment.")}') + '</div>';
    h += '<div class="carte"><h3>${T("Verrous éteints (")}' + morts.length + ')</h3>'
      + '<div class="sub" style="margin:0 0 .5rem">${T("Ne bloquent personne — affichés pour information.")}</div>'
      + tableau(morts, '${T("Aucun.")}') + '</div>';

    corps.innerHTML = h;
    var vr = document.getElementById('v-reload');
    if (vr) vr.onclick = function(){ CONF = ''; charger(true); };
    var va = document.getElementById('v-all');
    if (va) va.onclick = function(){
      if (CONF === 'tout') { CONF = ''; deverrouillerTout(); }
      else {
        var nT = (VERR || []).length;
        szConfirmer({ danger: true, titre: '${T("Libérer tous les verrous")}',
          texte: '${T("Tous les verrous de fiches seront libérés de force. Les personnes qui modifient actuellement une fiche risquent de perdre leurs changements non enregistrés.")}',
          details: [['${T("Verrous")}', String(nT)]],
          oui: '${T("Libérer tous les verrous")}' }).then(function(ok){ if (ok) { CONF = 'tout'; va.onclick(); } });
      }
    };
    var us = corps.querySelectorAll('[data-unl]');
    for (var u = 0; u < us.length; u++) {
      us[u].onclick = function(){
        var cle = this.getAttribute('data-unl');
        if (CONF === cle) { CONF = ''; var p = cle.split(SEP); deverrouiller(p[0], p[1]); }
        else {
          var bU = this;
          var lU = (VERR || []).filter(function(x){ return (x.scope + SEP + x.id) === cle; })[0] || {};
          szConfirmer({ danger: true, titre: '${T("Forcer le déverrouillage")}',
            texte: '${T("Le verrou de la fiche")}' + ' « ' + (lU.label || lU.id || '') + ' » ' + '${T("sera libéré de force. Si la personne qui la tient la modifie encore, ses changements non enregistrés risquent d’être perdus.")}',
            details: [['${T("Section")}', String(lU.scopeLabel || lU.scope || '')], ['${T("Tenu par")}', String(lU.who || '—')]],
            oui: '${T("Libérer le verrou")}' }).then(function(ok){ if (ok) { CONF = cle; bU.onclick(); } });
        }
      };
    }
  }

  function deverrouiller(scope, id){
    if (OCC) return; OCC = true; dire('${T("Déverrouillage…")}');
    appeler('journal:deverrouiller', [scope, id]).then(function(r){
      OCC = false;
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      dire('${T("Verrou libéré.")}', 'bon');
      charger(true);
    });
  }
  function deverrouillerTout(){
    if (OCC) return; OCC = true; dire('${T("Libération de tous les verrous…")}');
    appeler('journal:deverrouiller:tout', []).then(function(r){
      OCC = false;
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      dire('${T("Verrous libérés.")}', 'bon');
      charger(true);
    });
  }

  function charger(fort){
    if (OCC) return;
    appeler('journal:verrous', []).then(function(r){
      if (!r || !r.ok) {
        if (VERR === null) corps.innerHTML = '<div class="carte"><div class="vide">'
          + expliquer(r) + '</div></div>';
        if (fort) dire(expliquer(r), 'err');
        return;
      }
      VERR = r.locks || [];
      PEUT = !!r.peutModifier;
      dessiner();
      if (fort) dire('');
    });
  }

  /* ⚠ RAFRAICHISSEMENT VIVANT — C EST LA RAISON D ETRE DU MODULE. Range dans
     les Journaux, l ecran etait fige : un verrou libere restait affiche comme
     s il bloquait encore, et il fallait cliquer pour voir la verite.
     ⚠ ON NE REDESSINE PAS PENDANT UNE CONFIRMATION : le bouton arme
     disparaitrait sous le doigt, et le second clic tomberait dans le vide. */
  function suivre(){
    if (TIMER) return;
    TIMER = setInterval(function(){
      if (document.hidden || OCC || CONF) return;
      charger(false);
    }, 3000);
  }
  window.addEventListener('pagehide', function(){ if (TIMER) { clearInterval(TIMER); TIMER = null; } });

  window.szActualiser = function(){ if (!CONF) charger(false); };
  window.szRevenir = function(){ charger(true); };

  document.addEventListener('keydown', function(ev){
    if (ev.key === 'Escape') { ev.preventDefault(); P.fermer(); }
  });

  charger(true);
  suivre();
})();
</script>
</body></html>`;
}

module.exports = { pageVerrous };
