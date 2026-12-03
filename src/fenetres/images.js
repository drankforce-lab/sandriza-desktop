'use strict';

/*
 * FENÊTRE « IMAGES DES PRODUITS » — NATIVE (Catalogue)
 * =============================================================================
 * Une seule chose ici, et elle est invisible depuis la boutique : les fiches
 * qui portent encore leur image COLLÉE DANS LA FICHE (base64) au lieu d'une
 * adresse vers le seau d'images. Elles s'affichent parfaitement — c'est bien le
 * problème : rien ne les signale, et chacune fait voyager son image entière à
 * CHAQUE chargement du catalogue, sans que le navigateur puisse la garder en
 * cache. Une seule fiche de 2 Mo suffit à rendre la boutique poussive sur un
 * téléphone.
 *
 * ⚠⚠ LA RÈGLE, DANS SES MOTS : « une fiche sans image est pire qu'une image
 * lente ». Le cœur (`assets/js/images.js`) n'efface une image collée QUE si le
 * dépôt a rendu une vraie adresse ET que cette adresse a été relue avec
 * succès. Cette fenêtre ne fait donc RIEN d'astucieux de son côté : elle
 * appelle, elle rappelle tant qu'il reste du travail, et elle MONTRE ce qui a
 * échoué. Un échec masqué serait pire qu'un échec bruyant.
 *
 * ⚠ PAR LOTS, ET C'EST VOULU. Une fiche peut porter vingt images ; tout envoyer
 * d'un coup fait tomber le relais et l'on ne sait plus ce qui est passé. Le
 * cœur borne chaque appel ; la fenêtre boucle, en affichant l'avancement.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, CSS_JOUR, ICO, TETE, SEP_DEC } = require('./socle.js');

/* La langue du poste, resolue A LA GENERATION : la page naît dans la bonne
   langue. ⚠⚠ On ne traduit QUE ce qui se lit — jamais le nom d une fiche, son
   SKU ni le chemin d une image (voir src/langue/images.js). */
const T = require('../langue').tr('images');

const CSS = `
:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:var(--f-page);color:var(--tx);font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  display:flex;flex-direction:column;overflow:hidden}
.tete{flex:0 0 auto;display:flex;align-items:center;gap:.7rem;padding:.6rem 1.1rem;
  border-bottom:1px solid var(--v08);background:linear-gradient(180deg,#131c2b,#0e1522)}
h1{font-size:1rem;margin:0;font-weight:650}
.corps{flex:1 1 auto;min-height:0;padding:1rem 1.1rem;overflow-y:auto}
.corps::-webkit-scrollbar{width:8px}
.corps::-webkit-scrollbar-thumb{background:var(--v12);border-radius:8px}
.zone{columns:34rem;column-gap:1.1rem}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;padding:1rem 1.1rem;
  margin:0 0 1.1rem;break-inside:avoid;-webkit-column-break-inside:avoid}
.carte h2{font-size:.84rem;margin:0 0 .7rem;color:var(--tx-or);letter-spacing:.03em;text-transform:uppercase}
.info{background:rgba(80,120,190,.1);border:1px solid rgba(120,160,220,.28);color:#bcd2f0;
  border-radius:9px;padding:.7rem .85rem;font-size:.78rem;line-height:1.6;margin:0 0 1rem}
.info b{color:#dbe7fb}
.ic-info{vertical-align:-3px;margin-right:.35rem}
.ic-info svg{width:15px;height:15px}
.bien{background:rgba(60,160,110,.1);border-color:rgba(90,200,140,.3);color:#a9e6c6}
.bien b{color:#d3f6e4}
.chiffres{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.7rem;margin:0 0 .9rem}
.kpi{background:var(--f-champ);border:1px solid var(--v12);border-radius:9px;padding:.6rem .7rem;text-align:center}
.kpi .n{font-size:1.35rem;font-weight:700;line-height:1.15;font-variant-numeric:tabular-nums}
.kpi .l{font-size:.6875rem;color:var(--tx2);margin-top:.15rem}
.kpi.chaud .n{color:var(--tx-jaune)}
table{width:100%;border-collapse:collapse;font-size:.79rem}
thead th{text-align:left;font-weight:600;color:var(--tx2);font-size:.71rem;letter-spacing:.04em;
  text-transform:uppercase;padding:.3rem .4rem;border-bottom:1px solid var(--v10)}
tbody td{padding:.32rem .4rem;border-top:1px solid var(--v055);vertical-align:middle}
td.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.sku{font-size:.7rem;color:var(--tx3)}
.echec{border:1px solid rgba(240,120,120,.35);background:rgba(200,60,60,.09);color:#f6bdbd;
  border-radius:9px;padding:.6rem .8rem;font-size:.77rem;margin-top:.8rem}
.echec b{color:#ffd9d9}
.echec ul{margin:.4rem 0 0;padding-left:1.1rem}
.jauge{height:7px;border-radius:99px;background:var(--f-champ);border:1px solid var(--v12);overflow:hidden;margin:.6rem 0 .3rem}
.jauge i{display:block;height:100%;background:var(--or);width:0;transition:width .25s}
.vide{padding:1rem;text-align:center;color:var(--tx2);font-size:.82rem}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;padding:.55rem 1.05rem;
  border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-jaune)}
button.prim{font:inherit;background:var(--or);border:1px solid var(--or);color:#1a1208;font-weight:700;
  border-radius:8px;padding:.42rem .9rem;cursor:pointer}
button.prim:hover:not(:disabled){background:var(--or-clair)}
button.prim:disabled{opacity:.5;cursor:default}
.mini{font:inherit;font-size:.74rem;padding:.14rem .5rem;margin-left:.6rem;border:1px solid var(--v16);
  border-radius:7px;background:var(--v05);color:var(--tx);cursor:pointer;-webkit-user-select:none;user-select:none}
.mini:hover:not(:disabled){background:var(--v10)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

function pageImages() {
  return `${TETE()}
<title>${T("Images des produits — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.image}</span><h1>${T("Images des produits")}</h1></div>
<div class="corps"><div class="zone" id="corps"><div class="vide charge">${T("Lecture du catalogue…")}</div></div></div>
<div class="pied"><span class="msg" id="msg"></span>
  <button class="prim" id="b-migrer" disabled>${T("Déplacer les images")}</button></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;

  window.szModeAncre = function(actif){
    var t = document.querySelector('.tete'); if (!t) return;
    var b = document.getElementById('sz-detacher');
    if (!b) { b = document.createElement('button'); b.id='sz-detacher'; b.type='button'; b.className='mini'; t.appendChild(b); }
    if (actif) { b.textContent='${T("⧉ Détacher")}'; b.title='${T("Ouvrir cet écran dans sa propre fenêtre")}'; b.onclick=function(){ if(P&&P.detacher)P.detacher(); }; }
    else { b.textContent='${T("⚓ Ancrer")}'; b.title='${T("Ramener cet écran dans la fenêtre principale")}'; b.onclick=function(){ if(P&&P.ancrer)P.ancrer(); }; }
  };
${JS_ACTIVITE()}${JS_DIRE()}
  var corps = document.getElementById('corps');
  var bmig = document.getElementById('b-migrer');
  var E = null, OCCUPE = false, ECHECS = [], DEPART = 0;

  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }

  function poids(o){ return szOctets(o); }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:'${T("Aucune session ouverte. Connectez-vous dans la fenêtre principale.")}',
    droit:'${T("Votre rôle ne permet pas de modifier les fiches produits.")}',
    indisponible:'${T("Le catalogue n’est pas encore chargé dans la fenêtre principale.")}',
    pont_indisponible:'${T("La fenêtre principale ne répond pas.")}',
    delai:'${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue:'${T("Cette version de l’application ne connaît pas cette opération.")}',
    echec:'${T("L’opération a échoué.")}',
  };
  /* Les motifs d'un ÉCHEC PAR IMAGE. Ils ne sont pas décoratifs : chacun mène à
     un geste différent, et confondre les deux premiers ferait chercher au
     mauvais endroit pendant des heures. */
  var MOTIFS_IMG = {
    televersement:'${T("le dépôt de l’image a échoué (relais indisponible, ou fichier refusé)")}',
    illisible:'${T("l’image a bien été déposée, mais impossible de la relire ensuite — rien n’a donc été remplacé")}',
    enregistrement:'${T("les images sont déposées, mais la fiche n’a pas pu être enregistrée")}',
  };
  // (2026-10-25, audit) Texte BRUT : szDire l ecrit en textContent ; ce qui va dans du HTML est echappe sur place.
  function expliquer(r){ var m=r&&r.motif; return (MOTIFS[m]||('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}'+(m||'?')+'.'))+(r&&r.detail?' ('+r.detail+')':''); }
  function appeler(op, args){
    var p; try { p = P.appeler.apply(P, [op].concat(args||[])); } catch(e){ return Promise.resolve({ok:false,motif:'pont_indisponible'}); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ok:false,motif:'pont_indisponible'});
    return p.then(function(r){ return r||{ok:false,motif:'echec'}; }).catch(function(e){ return {ok:false,motif:'echec',detail:(e&&e.message)||e}; });
  }

  function dessiner(){
    if (!E) { corps.innerHTML = '<div class="vide charge">${T("Lecture du catalogue…")}</div>'; return; }
    var h = '';

    if (!E.base64) {
      h += '<div class="carte"><div class="info bien"><span class="ic">✅</span> '
        + szPl(E.champs,
            '${T("<b>Rien à déplacer.</b>")} ' + E.champs + ' ${T("image du catalogue est déjà dans le seau d’images : le navigateur des clients peut la garder en cache, et le catalogue ne la transporte plus à chaque visite.")}',
            '${T("<b>Rien à déplacer.</b> Les ")}' + E.champs + ' ${T("images du catalogue sont déjà dans le seau d’images : le navigateur des clients peut les garder en cache, et le catalogue ne les transporte plus à chaque visite.")}')
        + '</div>';
      if (ECHECS.length) h += echecsHtml();
      h += '</div>';
      corps.innerHTML = h;
      bmig.disabled = true;
      return;
    }

    h += '<div class="carte">'
      /* Deux paragraphes ENTIERS, chacun dans un seul litteral : les <b> coupent
         la phrase, pas la pensee — une cle par paragraphe, balises comprises. */
      + '<div class="info"><span class="ico ic-info" aria-hidden="true">${ICO.image}</span>'
      + '${T("Ces fiches portent encore leur image <b>collée dans la fiche</b> plutôt qu’une adresse. Elles s’affichent très bien — c’est pour ça que personne ne les voit passer : leur image voyage <b>entière, à chaque chargement du catalogue</b>, et le navigateur ne peut pas la garder en cache.")}'
      + '<br><br>'
      + '${T("Le déplacement <b>ne perd rien</b> : une image n’est retirée de la fiche que si son dépôt a réussi <b>et</b> qu’elle a pu être relue ensuite. Il peut être interrompu et repris — ce qui est déjà fait ne sera pas refait.")}'
      + '</div>';

    h += '<div class="chiffres">'
      + '<div class="kpi chaud"><div class="n">' + E.fiches.length + '</div><div class="l">' + szPl(E.fiches.length, '${T("fiche concernée")}', '${T("fiches concernées")}') + '</div></div>'
      + '<div class="kpi chaud"><div class="n">' + E.base64 + '</div><div class="l">' + szPl(E.base64, '${T("image à déplacer")}', '${T("images à déplacer")}') + '</div></div>'
      + '<div class="kpi chaud"><div class="n">' + poids(E.octets) + '</div><div class="l">${T("transportés à chaque visite")}</div></div>'
      + '</div>';

    if (DEPART > 0) {
      var faits = Math.max(0, DEPART - E.fiches.length);
      h += '<div class="jauge"><i style="width:' + Math.round(faits * 100 / DEPART) + '%"></i></div>'
        + '<div style="font-size:.72rem;color:var(--tx2)">' + faits + ' / ' + DEPART + ' ' + szPl(DEPART, '${T("fiche traitée")}', '${T("fiches traitées")}') + '</div>';
    }

    h += '<table><thead><tr><th>${T("Fiche")}</th><th style="text-align:right">${T("Images")}</th><th style="text-align:right">${T("Poids")}</th></tr></thead><tbody>';
    E.fiches.slice(0, 40).forEach(function(f){
      h += '<tr><td><div class="rf-prod"><span class="rf-av" aria-hidden="true">'
        + esc(String(f.nom || f.id || '?').trim().charAt(0).toUpperCase() || '?') + '</span><div>'
        + '<div class="rf-nom">' + esc(f.nom || f.id) + '</div>'
        + (f.sku ? '<div class="rf-sous"><span class="rf-code">' + esc(f.sku) + '</span></div>' : '')
        + '</div></div></td><td class="n">' + f.champs + '</td><td class="n">' + poids(f.octets) + '</td></tr>';
    });
    h += '</tbody></table>';
    if (E.fiches.length > 40) h += '<div style="font-size:.72rem;color:var(--tx2);margin-top:.4rem">${T("… et ")}' + (E.fiches.length - 40) + ' ' + szPl(E.fiches.length - 40, '${T("autre.")}', '${T("autres.")}') + '</div>';

    if (ECHECS.length) h += echecsHtml();
    h += '</div>';
    corps.innerHTML = h;
    bmig.disabled = OCCUPE;
  }

  /* ⚠ LES ÉCHECS SONT MONTRÉS, PAS RÉSUMÉS EN « quelques erreurs ». Sans le nom
     de la fiche et le motif, on ne peut rien en faire — et une migration qui se
     bloque toujours sur les deux mêmes fiches passerait pour terminée. */
  function echecsHtml(){
    var h = '<div class="echec"><b>' + ECHECS.length + ' '
      + szPl(ECHECS.length, '${T("image n’a pas pu être déplacée")}', '${T("images n’ont pas pu être déplacées")}') + '</b> '
      + szPl(ECHECS.length, '${T("— elle est <b>restée intacte</b> dans sa fiche, rien n’a été perdu. Vous pouvez relancer.")}', '${T("— elles sont <b>restées intactes</b> dans leur fiche, rien n’a été perdu. Vous pouvez relancer.")}')
      + '<ul>';
    ECHECS.slice(0, 12).forEach(function(e){
      h += '<li>' + esc(e.nom || e.id) + ' <span class="sku">(' + esc(e.chemin) + ')</span> — '
        + esc(MOTIFS_IMG[e.motif] || e.motif) + '</li>';
    });
    h += '</ul>';
    if (ECHECS.length > 12) h += '<div style="margin-top:.3rem">${T("… et ")}' + (ECHECS.length - 12) + ' ' + szPl(ECHECS.length - 12, '${T("autre.")}', '${T("autres.")}') + '</div>';
    return h + '</div>';
  }

  function charger(){
    dire('${T("Lecture…")}');
    return appeler('images:etat').then(function(r){
      if (!r || !r.ok) { corps.innerHTML = '<div class="vide m-' + esc((r && r.motif) || 'echec') + '">' + esc(expliquer(r)) + '</div>'; dire(expliquer(r), 'err'); bmig.disabled = true; return false; }
      E = r; dessiner(); dire(''); return true;
    });
  }

  /* La boucle. Elle s'arrête sur trois conditions, et la troisième est la plus
     importante : SI UN TOUR NE FAIT PLUS RIEN AVANCER, on s'arrête. Sans elle,
     une fiche qui échoue toujours ferait tourner la fenêtre indéfiniment.
     ⚠ LES FICHES EN ÉCHEC SONT SAUTÉES (2026-10-25, audit) : le cœur prenait toujours les trois
     PREMIÈRES fiches à faire — trois fiches qui échouent toujours bloquaient toutes les suivantes
     (et le motif « illisible » re-déposait l'image dans R2 à chaque tour). Chaque tour envoie donc
     la liste des fiches déjà en échec (sauter), et « rien n'a avancé » veut dire désormais : aucune
     fiche de moins ET aucun échec nouveau. Les échecs sont dédoublonnés (fiche + chemin). */
  function idsEchec(){
    var vus = {}, l = [];
    ECHECS.forEach(function(e){ var k = String(e.id); if (!vus[k]) { vus[k] = 1; l.push(k); } });
    return l;
  }
  function ajouterEchecs(n){
    var cles = {};
    ECHECS.forEach(function(e){ cles[e.id + '|' + e.chemin] = 1; });
    var neufs = 0;
    (n || []).forEach(function(e){ var k = e.id + '|' + e.chemin; if (!cles[k]) { cles[k] = 1; ECHECS.push(e); neufs++; } });
    return neufs;
  }
  function migrer(){
    if (OCCUPE || !E || !E.base64) return;
    OCCUPE = true; bmig.disabled = true; ECHECS = []; DEPART = E.fiches.length;
    var tours = 0;

    function tour(){
      tours++;
      dire('${T("Déplacement en cours… (")}' + Math.max(0, DEPART - (E ? E.fiches.length : 0)) + ' / ' + DEPART + ')', 'att');
      var avant = E.fiches.length;
      return appeler('images:migrer', [{ lot: 3, sauter: idsEchec() }]).then(function(r){
        if (!r || !r.ok) { OCCUPE = false; bmig.disabled = false; dire(expliquer(r), 'err'); return; }
        var neufs = ajouterEchecs(r.echecs);
        return charger().then(function(bon){
          if (!bon) { OCCUPE = false; return; }
          if (!E.base64) { OCCUPE = false; bmig.disabled = true; dessiner(); dire('${T("Terminé : toutes les images sont dans le seau.")}', 'bon'); return; }
          // Plus rien a examiner hors des fiches en echec : la passe est finie, les echecs sont montres.
          if (r.examines === 0 || (E.fiches.length >= avant && !neufs)) {
            OCCUPE = false; bmig.disabled = false; dessiner();
            dire('${T("Arrêté : le dernier tour n’a rien fait avancer. Voyez les échecs ci-dessus.")}', 'err');
            return;
          }
          if (tours > 400) { OCCUPE = false; bmig.disabled = false; dessiner(); dire('${T("Arrêté par sécurité après 400 tours. Relancez pour continuer.")}', 'att'); return; }
          dessiner();
          return tour();
        });
      });
    }
    tour();
  }
  bmig.onclick = migrer;

  charger();
})();
</script></body></html>`;
}

module.exports = { pageImages };
