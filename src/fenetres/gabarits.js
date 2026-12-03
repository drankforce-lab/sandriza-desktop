'use strict';

/*
 * FENÊTRE « GABARITS COURRIEL » — NATIVE (Communications, palier 5)
 * =============================================================================
 * Le style des courriels : dégradés d'en-tête et de pied, sous-titre, effet
 * animé CSS, bannière GIF ; plus l'attribution d'un gabarit à chaque fonction
 * (confirmation de commande, expédition, retours, campagnes…). Aucun secret :
 * ce sont des couleurs.
 *
 * ⚠ L'APERÇU DE LA BANNIÈRE GIF passe par le pont (config:gabarits:gifApercu) :
 * la fenêtre native n'a pas d'origine pour appeler email-gif.php ; la fenêtre
 * principale la récupère et rend un dataURL.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, CSS_JOUR, ICO, TETE, LIEU, JS_BORNER } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('gabarits');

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
.tete .droite{margin-left:auto}
.ro{flex:0 0 auto;margin:.7rem 1.05rem 0;border:1px solid rgba(240,180,80,.35);
  background:rgba(200,140,40,.1);color:var(--tx-or2);border-radius:9px;padding:.5rem .7rem;font-size:.78rem}
.corps{flex:1 1 auto;min-height:0;padding:1rem 1.1rem;overflow:hidden}
/* ⚠ ANCRÉE = PLEINE PAGE : cartes en colonnes pour remplir la largeur. */
.zone{columns:36rem;column-gap:1.1rem}
/* Aucune glissiere (2026-10-12) : en LISTE, les deux cartes (gabarits,
   attributions) sont cote a cote sur toute la hauteur qui reste, et chacune
   pagine ses lignes (data-pages, JS_PAGES du socle). La grille l emporte sur la
   colonne que le socle pose sur un #corps niche (specificite plus forte). */
.corps>#corps.zone.lv{display:grid;columns:auto;gap:1.1rem;
  grid-template-columns:repeat(auto-fit,minmax(min(30rem,100%),1fr));grid-auto-rows:minmax(0,1fr)}
.corps>#corps.zone.lv>.carte{margin:0;min-height:0}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;padding:1rem 1.1rem;
  margin:0 0 1.1rem;break-inside:avoid;-webkit-column-break-inside:avoid}
.carte.edit{border-color:var(--or)}
.ged{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:1.1rem;align-items:start}
.ged .apercu,.ged .gifwrap{max-width:none}
@media (max-width:900px){.ged{grid-template-columns:minmax(0,1fr)}}
/* Le titre suit son icone (2026-09-29) : << space-between >> l envoyait a l autre bout de la carte. */
.stitre{font-size:.9rem;font-weight:700;color:var(--tx-bleute);margin:0 0 .1rem;display:flex;align-items:center;gap:.45rem}
.sdesc{font-size:.76rem;color:var(--tx2);margin:.1rem 0 .8rem}
.gr2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.7rem}
@media (max-width:640px){.gr2{grid-template-columns:minmax(0,1fr)}}
.ch{margin:0 0 .7rem}
.ch:last-child{margin-bottom:0}
.ch label{display:block;margin-bottom:.22rem;font-size:.75rem;color:var(--tx2)}
.ch input[type=text],.ch select{width:100%;font:inherit;font-size:.83rem;color:var(--tx);background:var(--f-champ);
  border:1px solid var(--v12);border-radius:8px;padding:.4rem .5rem}
.ch input:focus,.ch select:focus{outline:none;border-color:var(--or)}
.ch input:disabled,.ch select:disabled{opacity:.55}
.coul{display:flex;gap:.5rem;align-items:center}
.coul input[type=color]{height:36px;width:48px;padding:0;border:1px solid var(--v12);border-radius:8px;background:var(--f-champ);cursor:pointer;flex:0 0 auto}
.coul input[type=text]{flex:1;font-family:ui-monospace,Consolas,monospace}
.bascule,.ch label.bascule{display:flex;align-items:flex-start;gap:.6rem;cursor:pointer;padding:.55rem .7rem;background:var(--f-champ);
  border:1px solid var(--v12);border-radius:9px;margin:0 0 .7rem;-webkit-user-select:none;user-select:none}
.bascule input{margin-top:.15rem;accent-color:var(--or);cursor:pointer;flex:0 0 auto}
.bascule .t{font-size:.82rem;font-weight:600}
.bascule .d{font-size:.72rem;color:var(--tx2);line-height:1.45}
.apercu{border-radius:9px;overflow:hidden;font-size:12px;max-width:420px;margin:.2rem 0 .8rem;border:1px solid var(--v12)}
.apercu .head{padding:16px 24px;text-align:center}
.apercu .head .ti{font-family:Georgia,serif;font-size:16px;font-weight:700;letter-spacing:4px;color:var(--tx-blanc)}
.apercu .head .su{font-size:8px;letter-spacing:2px;text-transform:uppercase;margin-top:4px}
.apercu .body{background:#fff;padding:10px 20px;color:#555;font-size:11px}
.apercu .foot{padding:10px 24px;text-align:center;background:#FAF7F2;border-top:1px solid #EFE7DA}
.apercu .foot .cp{font-size:10px;color:#565B6B;letter-spacing:.04em}
/* Le gabarit << Logo Sz >> (2026-11-24) : le bandeau noir du logo, un filet caramel, le monogramme au pied. */
.apercu .head.logo{padding:0;background:#111!important;border-bottom:3px solid #C49A6C;line-height:0}
.apercu .head.logo img{display:block;width:100%;height:auto}
.apercu .foot.logo{background:#FAF6EF}
.apercu .foot img{display:block;margin:0 auto 6px;width:20px;height:24px}
.swatch .b1.logo{background:#111!important;border-bottom:3px solid #C49A6C;height:11px}
.gifwrap{max-width:420px;margin:0 0 .8rem}
.ic-lg{vertical-align:-3px}
.ic-lg svg{width:15px;height:15px}
/* (2026-11-26) Épuré : le mot suffit sur les boutons des gabarits. */
html[data-sz-theme="epure"] :is(button.b,button.prim) > .ic{display:none}
.gifwrap .lg{font-size:.73rem;color:var(--tx2);margin-bottom:.3rem;display:flex;align-items:center;gap:.5rem}
.gifwrap img{display:block;width:100%;border-radius:8px;border:1px solid var(--v12);background:var(--f-champ);min-height:60px}
@keyframes szshine{0%{background-position:0% 50%}100%{background-position:220% 50%}}
.anim{animation:szshine 6s linear infinite}
.ligne{display:flex;align-items:center;gap:1rem;padding:.6rem .8rem;background:var(--f-champ);border:1px solid var(--v12);border-radius:9px;margin:0 0 .55rem}
.ligne .nom{flex:1;font-size:.85rem;font-weight:600}
.ligne .def{font-size:.7rem;color:var(--tx2);font-weight:400;margin-left:.4rem}
.swatch{display:flex;gap:6px;align-items:center;margin-top:4px}
.swatch .b1{width:44px;height:11px;border-radius:3px}
.swatch .b2{width:11px;height:11px;border-radius:3px}
.swatch .lb{font-size:.6875rem;color:var(--tx2)}
.tbl{width:100%;border-collapse:collapse;font-size:.8rem}
.tbl th{text-align:left;color:var(--tx2);font-weight:600;padding:.45rem .6rem;border-bottom:1px solid var(--v10);font-size:.72rem;text-transform:uppercase}
.tbl td{padding:.4rem .6rem;border-bottom:1px solid var(--v05);vertical-align:middle}
.tbl td .mod{color:var(--tx2)}
.tbl select{width:100%;font:inherit;font-size:.8rem;color:var(--tx);background:var(--f-page);border:1px solid var(--v12);border-radius:7px;padding:.3rem .4rem}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;padding:.55rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-jaune)}
button.b{font:inherit;color:var(--tx);background:var(--v05);border:1px solid var(--v16);
  border-radius:8px;padding:.34rem .7rem;cursor:pointer;font-size:.78rem}
button.b:hover:not(:disabled){background:var(--v10)}
button.b:disabled{opacity:.5;cursor:default}
button.b.dgr{color:var(--tx-err2);border-color:rgba(248,113,113,.4)}
button.prim{font:inherit;background:var(--or);border:1px solid var(--or);color:#1a1208;font-weight:700;border-radius:8px;padding:.42rem .9rem;cursor:pointer;font-size:.82rem}
button.prim:hover:not(:disabled){background:var(--or-clair)}
button.prim:disabled{opacity:.5;cursor:default}
.vide{padding:1rem;text-align:center;color:var(--tx2);font-size:.82rem}
.mini{font:inherit;font-size:.74rem;padding:.14rem .5rem;margin-left:.6rem;border:1px solid var(--v16);
  border-radius:7px;background:var(--v05);color:var(--tx);cursor:pointer;-webkit-user-select:none;user-select:none}
.mini:hover:not(:disabled){background:var(--v10)}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`;

function pageGabarits(ouverture) {
  return `${TETE()}
<title>${T("Gabarits courriel — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.gabarit}</span><h1>${T("Gabarits courriel")}</h1><span class="droite"><button class="b" id="b-exemples" style="margin-right:.5rem" title="${T("Chaque courriel envoyé aux clients, rédigé par le vrai code, part à votre adresse avec le mot « [Exemple] » : rien n’est marqué, les vrais courriels partiront toujours.")}">${T("Recevoir un exemple de chaque courriel")}</button><button class="prim" id="b-nouveau" style="display:none">${T("+ Nouveau gabarit")}</button></span></div>
<div class="ro" id="ro" hidden>${T("Lecture seule : vous pouvez consulter, pas modifier.")}</div>
<div class="corps"><div class="zone" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;

  window.szModeAncre = function(actif){
    var t = document.querySelector('.tete'); if (!t) return;
    var b = document.getElementById('sz-detacher');
    if (!b) { b = document.createElement('button'); b.id = 'sz-detacher'; b.type = 'button'; b.className = 'mini'; t.appendChild(b); }
    if (actif) { b.textContent = '${T("⧉ Détacher")}'; b.title = '${T("Ouvrir cet écran dans sa propre fenêtre")}';
      b.onclick = function(){ if (P && P.detacher) P.detacher(); }; }
    else { b.textContent = '${T("⚓ Ancrer")}'; b.title = '${T("Ramener cet écran dans la fenêtre principale")}';
      b.onclick = function(){ if (P && P.ancrer) P.ancrer(); }; }
  };
${JS_ACTIVITE()}${JS_DIRE()}${JS_BORNER({'g-name':60,'g-sub':160,'g-hfrom-t':7,'g-hto-t':7,'g-fcol-t':7})}
  var corps = document.getElementById('corps');
  var bnouveau = document.getElementById('b-nouveau');
  /* (2026-11-26, sa demande : « fais le bouton d'abord ») UN EXEMPLE DE CHAQUE COURRIEL À MON ADRESSE : le pont
     (courriels:exemples) fait rédiger chaque courriel par le vrai code, sujet « [Exemple] », à l'adresse du membre du
     personnel connecté. Le bilan dit, courriel par courriel, ce qui est parti. */
  var bexemples = document.getElementById('b-exemples');
  if (bexemples) bexemples.onclick = function(){
    szConfirmer({ titre: '${T("Recevoir un exemple de chaque courriel")}',
      texte: '${T("Une dizaine de courriels vont partir à votre adresse, chacun marqué « [Exemple] ». Ils utilisent votre dernière commande, votre dernier retour et des cartes-cadeaux fictives : aucun client ne reçoit rien, et rien n’est marqué comme envoyé.")}',
      oui: '${T("Envoyer les exemples")}', non: '${T("Annuler")}' }).then(function(ok){
      if (!ok) return;
      bexemples.disabled = true; dire('${T("Envoi des exemples… (environ une minute)")}', 'info');
      appeler('courriels:exemples', []).then(function(r){
        bexemples.disabled = false;
        if (!r || !r.ok) { dire('${T("Les exemples n’ont pas pu partir.")}', 'err'); return; }
        dire('', '');
        szConfirmer({ titre: '${T("Exemples envoyés")}' + (r.a ? ' — ' + r.a : ''), seul: true, oui: '${T("Fermer")}',
          texte: '${T("Ouvrez votre boîte de réception : chaque courriel commence par « [Exemple] ».")}',
          details: (r.lignes || []).map(function(l){ return [l.nom, l.etat]; }) });
      });
    });
  };
  var D = null, RO = false, OCCUPE = false;
  // Ouverture directe sur un éditeur (utilisé par le banc d'essai ; vide en prod).
  var OUVERTURE = ${JSON.stringify(String(ouverture || ''))};
  var EDIT = null;      // null = liste ; '' = nouveau ; id = modification
  var DELCONF = '';     // id en attente de confirmation de suppression
  var gifTimer = null;
  // Les images du gabarit << Logo Sz >> : celles que recoit la cliente (lib-courriel.php), dans la langue du poste.
  var LG = ('${LIEU()}'.slice(0, 2) === 'en') ? 'en' : 'fr';
  var IMG_ENTETE = 'https://www.sandriza.com/assets/marque/nouveau/courriel-entete-noir-anime-' + LG + '.gif';
  var IMG_MONO = 'https://www.sandriza.com/assets/marque/nouveau/monogramme-sz.png';

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }
  function val(id){ var e = document.getElementById(id); return e ? String(e.value) : ''; }
  function chk(id){ var e = document.getElementById(id); return !!(e && e.checked); }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:'${T("Aucune session ouverte. Connectez-vous dans la fenêtre principale.")}',
    droit:'${T("Votre rôle ne donne pas accès à la configuration.")}',
    lecture_seule:'${T("Votre rôle est en lecture seule.")}',
    indisponible:"${T('L\'administration n\'est pas encore chargée dans la fenêtre principale.')}",
    pont_indisponible:'${T("La fenêtre principale ne répond pas.")}',
    delai:"${T('La fenêtre principale n\'a pas répondu à temps.')}",
    operation_inconnue:'${T("Cette version de l’application ne connaît pas cette opération.")}',
    nom_requis:'${T("Le nom du gabarit est requis.")}',
    introuvable:'${T("Ce gabarit n’existe plus.")}',
    defaut_protege:'${T("Le gabarit « Défaut » ne peut pas être supprimé.")}',
    integre_protege:'${T("Le gabarit « Logo Sz » est fourni avec l’application : il ne peut pas être supprimé.")}',
    echec:"${T('L\'opération a échoué.')}",
  };
  function expliquer(r){
    var m = r && r.motif;
    return (MOTIFS[m] || ('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + esc(m || '?') + '.')) + (r && r.detail ? ' (' + esc(r.detail) + ')' : '');
  }
  function appeler(op, args){
    var p;
    try { p = P.appeler.apply(P, [op].concat(args || [])); }
    catch (e) { return Promise.resolve({ ok: false, motif: 'pont_indisponible' }); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ ok: false, motif: 'pont_indisponible' });
    return p.then(function(r){ return r || { ok: false, motif: 'echec' }; })
            .catch(function(e){ return { ok: false, motif: 'echec', detail: (e && e.message) || e }; });
  }
  function occuper(o){ OCCUPE = o; bnouveau.disabled = o || RO; }

  function gabParId(id){ var g = (D && D.gabarits) || []; for (var i = 0; i < g.length; i++) if (g[i].id === id) return g[i]; return null; }

  // ── VUE LISTE + ATTRIBUTIONS ────────────────────────────────────────────────
  /* (2026-10-25, audit) LA COULEUR QUI S ENREGISTRE EST CELLE DU CHAMP TEXTE. Le nuancier (input
     type=color) assainit sa valeur : « #fff » ou une valeur non hexadecimale y devenait #000000, et
     c est lui qu on lisait — la couleur partait en NOIR. On lit le texte : #rrggbb ou #rgb (deplie) ;
     inchange, une ancienne valeur d un autre format est gardee telle quelle ; modifie et invalide, on refuse. */
  function hex6(v){
    var s = String(v || '').trim();
    if (/^#[0-9a-fA-F]{6}$/.test(s)) return s;
    if (/^#[0-9a-fA-F]{3}$/.test(s)) return '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
    return '';
  }
  function coul(id){
    var tx = document.getElementById(id + '-t');
    if (!tx) return { ok: true, v: val(id) };
    var h = hex6(tx.value);
    if (h) return { ok: true, v: h };
    var orig = tx.getAttribute('data-orig') || '';
    if (orig && tx.value.trim() === orig) return { ok: true, v: orig };
    return { ok: false, el: tx };
  }
  function coulChamp(id, label, v){
    /* ⚠ DEUX CHAMPS POUR UNE SEULE ETIQUETTE : le nuancier et sa valeur en
       texte. Le for= ne peut en designer qu UN — il va au nuancier, et le
       champ texte porte son propre nom, sinon il annoncait << zone de texte >>
       sans dire de quelle couleur il s agit. */
    return '<div class="ch"><label for="' + id + '">' + esc(label) + '</label><div class="coul">'
      + '<input type="color" id="' + id + '" value="' + esc(hex6(v) || '#000000') + '"' + (RO ? ' disabled' : '') + '>'
      + '<input type="text" id="' + id + '-t" aria-label="' + esc(label) + '${T(" — code hexadécimal")}" value="' + esc(v) + '" data-orig="' + esc(v) + '"' + (RO ? ' disabled' : '') + '></div></div>';
  }
  function editeurHtml(){
    var t = (EDIT ? gabParId(EDIT) : null) || { name: '', headerBgFrom: '#1a1a2e', headerBgTo: '#2d1b69',
      headerSubtitle: '', footerBg: '#1a1a2e', footerTextColor: '#c4a882', animated: false, gifBanner: false, logoSz: false };
    var brand = (D && D.marque) || 'SANDRIZA';
    var h = '<div class="carte edit"><div class="stitre">' + (EDIT ? '${T("Modifier — ")}' + esc(t.name || '') : '${T("Nouveau gabarit")}') + '</div>';
    /* ⚠ DEUX COLONNES (sa demande : aucune barre de defilement) — reglages a
       gauche, apercus a droite. Empiles, ils depassaient la fenetre de 466 px. */
    h += '<div class="ged"><div class="ged-g">';
    h += '<div class="ch"><label for="g-name">${T("Nom du gabarit")}</label><input type="text" id="g-name" value="' + esc(t.name || '') + '"' + (RO ? ' disabled' : '') + '></div>';
    h += '<label class="bascule"><input type="checkbox" id="g-logo"' + (t.logoSz ? ' checked' : '') + (RO ? ' disabled' : '') + '>'
      + '<span><span class="t"><span class="ico ic-lg" aria-hidden="true">${ICO.image}</span>${T(" Logo Sz animé (bandeau noir et monogramme)")}</span><br><span class="d">${T("L’en-tête devient le bandeau noir du logo Sandriza, souligné d’un filet caramel ; le pied crème porte le monogramme Sz. Le logo est animé (un reflet doré) ; Outlook de bureau montre le logo net. Les couleurs, l’effet animé et la bannière GIF ne s’appliquent pas.")}</span></span></label>';
    h += '<div class="gr2 g-coul"' + (t.logoSz ? ' hidden' : '') + '>' + coulChamp('g-hfrom', '${T("En-tête : couleur de départ")}', t.headerBgFrom || '#1a1a2e')
      + coulChamp('g-hto', '${T("En-tête : couleur de fin")}', t.headerBgTo || '#2d1b69') + '</div>';
    h += '<div class="ch"><label for="g-sub">${T("Sous-titre (vide = tagline du pied de page)")}</label>'
      + '<input type="text" id="g-sub" value="' + esc(t.headerSubtitle || '') + '" placeholder="${T("ÉLÉGANCE · RAFFINEMENT · STYLE")}"' + (RO ? ' disabled' : '') + '></div>';
    h += '<div class="g-coul"' + (t.logoSz ? ' hidden' : '') + '>';
    h += '<label class="bascule"><input type="checkbox" id="g-anim"' + (t.animated ? ' checked' : '') + (RO ? ' disabled' : '') + '>'
      + '<span><span class="t"><span class="ic">✨</span>${T(" Effet animé CSS (en-tête)")}</span><br><span class="d">${T("Léger dégradé chatoyant, sans image. Visible dans Apple Mail / Mail iOS ; ailleurs (Gmail, Outlook) le dégradé reste fixe.")}</span></span></label>';
    h += '<label class="bascule"><input type="checkbox" id="g-gif"' + (t.gifBanner ? ' checked' : '') + (RO ? ' disabled' : '') + '>'
      + '<span><span class="t"><span class="ico ic-lg" aria-hidden="true">${ICO.image}</span>${T(" Bannière animée GIF (compatible Gmail)")}</span><br><span class="d">${T("Remplace l’en-tête par une bannière GIF générée à partir des couleurs. S’anime dans Gmail et Outlook. Nom de marque et sous-titre intégrés à l’image.")}</span></span></label>';
    /* LE PIED N'A PLUS DE COULEUR À RÉGLER (2026-10-06, sa demande) : il est clair dans tous les
       courriels (lib-courriel.php). La « couleur du texte » ne colore plus que le SOUS-TITRE de
       l'en-tête (et de la bannière GIF) : le champ porte désormais ce nom-là. */
    h += '<div class="gr2">' + coulChamp('g-fcol', '${T("En-tête : couleur du sous-titre")}', t.footerTextColor || '#c4a882') + '</div>';
    h += '</div>';
    // Aperçu CSS
    h += '</div><div class="ged-d">';
    h += '<div class="apercu" id="g-prev">'
      + '<div class="head" id="g-prev-head"><img id="g-prev-logo" alt="" hidden><div class="ti">' + esc(brand.toUpperCase()) + '</div><div class="su" id="g-prev-sub"></div></div>'
      + '<div class="body">${T("…contenu du courriel…")}</div>'
      + '<div class="foot" id="g-prev-foot"><img id="g-prev-mono" alt="" hidden><div class="cp" id="g-prev-cp">' + esc(brand.toUpperCase()) + ' · © ' + esc(brand) + '</div></div></div>';
    // Aperçu GIF (relayé)
    h += '<div class="gifwrap" id="g-gifwrap" style="display:' + ((t.gifBanner && !t.logoSz) ? 'block' : 'none') + '">'
      + '<div class="lg"><span class="ico ic-lg" aria-hidden="true">${ICO.image}</span>${T(" Aperçu de la bannière GIF ")}<button class="b" type="button" id="g-gifrefr" style="padding:.1rem .5rem">↻</button></div>'
      + '<img id="g-gifimg" alt="${T("Aperçu bannière")}"></div>';
    h += '</div></div>';
    if (!RO) {
      h += '<div style="display:flex;gap:.6rem;margin-top:.3rem">'
        + '<button class="prim" id="g-save"><span class="ic">💾</span>${T(" Enregistrer")}</button>'
        + '<button class="b" id="g-cancel">${T("Annuler")}</button></div>';
    } else {
      h += '<div style="margin-top:.3rem"><button class="b" id="g-cancel">${T("← Retour")}</button></div>';
    }
    return h + '</div>';
  }
  function listeHtml(){
    var g = (D && D.gabarits) || [];
    // Les gabarits en PAGES mesurees, jamais de glissiere (JS_PAGES du socle, 2026-10-12).
    var h = '<div class="carte sz-pagee"><div class="stitre"><span class="ic">🎨</span>${T(" Gabarits disponibles")}</div><div class="sdesc">${T("Le style (couleurs, sous-titre, bannière) partagé par les courriels.")}</div>'
      + '<div data-pages="gabarits-liste">';
    for (var i = 0; i < g.length; i++) {
      var t = g[i];
      h += '<div class="ligne"><div class="nom">' + esc(t.name)
        /* « (defaut) » seulement si le nom ne le dit pas deja — « Defaut (defaut) » (2026-10-01). */
        + ((t.id === 'default' && !/^(d[ée]faut|default)$/i.test(String(t.name || '').trim())) ? '<span class="def">${T("(défaut)")}</span>' : '')
        + '<div class="swatch"><div class="b1' + (t.logoSz ? ' logo' : '') + '" style="background:linear-gradient(90deg,' + esc(t.headerBgFrom) + ',' + esc(t.headerBgTo) + ')"></div>'
        + '<span class="lb">' + (t.logoSz ? '${T("en-tête : logo Sz")}' : '${T("en-tête")}') + '</span></div></div>'
        + '<div style="display:flex;gap:.35rem">'
        + '<button class="b" type="button" data-edit="' + esc(t.id) + '"><span class="ic">✎</span>${T(" Modifier")}</button>'
        + (RO ? '' : '<button class="b" type="button" data-copy="' + esc(t.id) + '"><span class="ic">📋</span>${T(" Copier")}</button>')
        + ((!RO && t.supprimable) ? ('<button class="b dgr" type="button" data-del="' + esc(t.id) + '">' + '<span class="ic">🗑</span>${T(" Supprimer")}' + '</button>') : '')
        + '</div></div>';
    }
    h += '</div></div>';
    // Attributions
    var fns = (D && D.fonctions) || [];
    var opts = g.map(function(t){ return { id: t.id, name: t.name }; });
    h += '<div class="carte sz-pagee"><div class="stitre"><span class="ic">📋</span>${T(" Attribution par module / fonction")}</div><div class="sdesc">${T("Choisissez quel gabarit s’applique à chaque type de courriel.")}</div>';
    h += '<div data-pages="gabarits-attributions"><table class="tbl"><thead><tr><th>${T("Module")}</th><th>${T("Fonction")}</th><th>${T("Gabarit")}</th></tr></thead><tbody>';
    for (var j = 0; j < fns.length; j++) {
      var f = fns[j], cur = (D.attributions && D.attributions[f.key]) || 'default';
      /* ⚠ Meme motif que la matrice des droits : le module et la fonction sont
         dans les deux premieres cellules, << Gabarit >> dans l en-tete. En
         tabulant, le lecteur d ecran n annonce ni l un ni l autre. */
      var sel = '<select data-assign="' + esc(f.key) + '"'
        + ' aria-label="' + esc('${T("Gabarit de ")}' + szTd(f.label) + ' — ' + szTd(f.module)) + '"'
        + (RO ? ' disabled' : '') + '>';
      for (var k = 0; k < opts.length; k++) sel += '<option value="' + esc(opts[k].id) + '"' + (cur === opts[k].id ? ' selected' : '') + '>' + esc(opts[k].name) + '</option>';
      sel += '</select>';
      h += '<tr><td class="mod">' + esc(szTd(f.module)) + '</td><td>' + esc(String(szTd(f.label)).replace(/^[\\p{Extended_Pictographic}\\uFE0F\\u200D]+\\s*/u, '')) + '</td><td>' + sel + '</td></tr>';
    }
    h += '</tbody></table></div>';
    if (!RO) h += '<div style="margin-top:.8rem"><button class="prim" id="g-assign-save"><span class="ic">💾</span>${T(" Enregistrer les attributions")}</button></div>';
    return h + '</div>';
  }

  function dessiner(){
    var av = document.getElementById('ro'); if (av) av.hidden = !RO;
    bnouveau.style.display = (EDIT === null && !RO) ? 'inline-block' : 'none';
    corps.className = 'zone' + (EDIT === null ? ' lv' : '');
    corps.innerHTML = (EDIT === null) ? listeHtml() : editeurHtml();
    brancher();
    if (EDIT !== null) { majApercu(); if (chk('g-gif')) rafraichirGif(); }
    // De retour a la liste : le gabarit qu on vient d ecrire ou de copier reste sous les yeux.
    else if (VOIR) { montrerNouveau(corps.querySelector('[data-edit="' + VOIR + '"]')); }
    VOIR = '';
  }

  /* ⚠ LE GABARIT AJOUTE DOIT SE VOIR : le socle revient a la page 1 quand le
     nombre change. On pagine tout de suite, puis on avance page par page
     (borne) jusqu a ce qu il paraisse. */
  var VOIR = '';
  function montrerNouveau(el){
    if (!el || typeof szPagesAjuster !== 'function') return;
    var c = el.closest('[data-pages]'); if (!c) return;
    var it = el; while (it.parentNode && it.parentNode !== c && it.parentNode.tagName !== 'TBODY') it = it.parentNode;
    try { szPagesAjuster(c); } catch (e) { return; }
    for (var n = 0; n < 200 && it.style.display === 'none'; n++) {
      var p = c.nextElementSibling;
      var b = (p && p.classList.contains('sz-pages')) ? p.querySelector('[data-szpg="1"]') : null;
      if (!b || b.disabled) break;
      b.click();
    }
  }
  // L id du gabarit neuf : celui qui n existait pas avant l ecriture.
  function idNeuf(avant){
    var g = (D && D.gabarits) || [];
    for (var i = g.length - 1; i >= 0; i--) if (avant.indexOf(g[i].id) < 0) return g[i].id;
    return '';
  }

  function brancher(){
    if (EDIT === null) {
      var eds = corps.querySelectorAll('[data-edit]'); for (var i = 0; i < eds.length; i++) eds[i].onclick = function(){ DELCONF = ''; EDIT = this.getAttribute('data-edit'); dessiner(); };
      var cps = corps.querySelectorAll('[data-copy]'); for (var c = 0; c < cps.length; c++) cps[c].onclick = function(){ copier(this.getAttribute('data-copy')); };
      var dls = corps.querySelectorAll('[data-del]'); for (var d = 0; d < dls.length; d++) dls[d].onclick = function(){ var id = this.getAttribute('data-del'); if (DELCONF === id) { DELCONF = ''; supprimer(id); } else { var bD = this, gD = gabParId(id);
        szConfirmer({ danger: true, titre: '${T("Supprimer le gabarit")}',
          texte: '${T("Le gabarit")}' + ' « ' + (gD ? gD.name : id) + ' » ' + '${T("sera supprimé définitivement. Les courriels qui lui étaient attribués utiliseront le gabarit par défaut. Cette action est irréversible.")}',
          oui: '${T("Supprimer le gabarit")}' }).then(function(ok){ if (ok) { DELCONF = id; bD.click(); } }); } };
      var asv = document.getElementById('g-assign-save'); if (asv) asv.onclick = enregistrerAttributions;
      return;
    }
    // Éditeur : synchro couleur + aperçu
    ['g-hfrom','g-hto','g-fcol'].forEach(function(id){
      var c = document.getElementById(id), tx = document.getElementById(id + '-t');
      if (c) c.oninput = function(){ var tt = document.getElementById(this.id + '-t'); if (tt) tt.value = this.value; majApercu(); planGif(); };
      if (tx) tx.oninput = function(){ var cc = document.getElementById(this.id.replace('-t','')); if (cc && hex6(this.value)) cc.value = hex6(this.value); majApercu(); planGif(); };
    });
    var sub = document.getElementById('g-sub'); if (sub) sub.oninput = function(){ majApercu(); planGif(); };
    var anim = document.getElementById('g-anim'); if (anim) anim.onchange = majApercu;
    var lgo = document.getElementById('g-logo'); if (lgo) lgo.onchange = function(){
      var zs = corps.querySelectorAll('.g-coul'); for (var z = 0; z < zs.length; z++) zs[z].hidden = this.checked;
      var w = document.getElementById('g-gifwrap'); if (w) w.style.display = (!this.checked && chk('g-gif')) ? 'block' : 'none';
      majApercu(); if (!this.checked && chk('g-gif')) rafraichirGif(); };
    var gif = document.getElementById('g-gif'); if (gif) gif.onchange = function(){ var w = document.getElementById('g-gifwrap'); if (w) w.style.display = this.checked ? 'block' : 'none'; if (this.checked) rafraichirGif(); };
    var gr = document.getElementById('g-gifrefr'); if (gr) gr.onclick = rafraichirGif;
    var sv = document.getElementById('g-save'); if (sv) sv.onclick = enregistrer;
    var cn = document.getElementById('g-cancel'); if (cn) cn.onclick = function(){ VOIR = EDIT || ''; EDIT = null; dessiner(); dire(''); };
  }

  function majApercu(){
    var hFrom = coul('g-hfrom').v || '#1a1a2e', hTo = coul('g-hto').v || '#2d1b69';
    var fCol = coul('g-fcol').v || '#c4a882';
    var sub = val('g-sub'), anim = chk('g-anim');
    var head = document.getElementById('g-prev-head');
    if (head) {
      head.style.background = anim ? ('linear-gradient(120deg,' + hFrom + ' 0%,' + hTo + ' 45%,' + hFrom + ' 90%)') : ('linear-gradient(135deg,' + hFrom + ' 0%,' + hTo + ' 100%)');
      head.style.backgroundSize = anim ? '220% 220%' : ''; if (anim) head.classList.add('anim'); else head.classList.remove('anim');
    }
    var ps = document.getElementById('g-prev-sub'); if (ps) { ps.style.color = fCol; ps.textContent = sub; }
    // Le gabarit << Logo Sz >> : l image du bandeau remplace le nom et le degrade ; le monogramme coiffe le pied.
    var lg = chk('g-logo'), il = document.getElementById('g-prev-logo'), im = document.getElementById('g-prev-mono');
    var ft = document.getElementById('g-prev-foot');
    if (head) { head.classList.toggle('logo', lg); var ti = head.querySelector('.ti'); if (ti) ti.hidden = lg; if (ps) ps.hidden = lg; }
    if (il) { if (lg && !il.getAttribute('src')) il.src = IMG_ENTETE; il.hidden = !lg; }
    if (im) { if (lg && !im.getAttribute('src')) im.src = IMG_MONO; im.hidden = !lg; }
    if (ft) ft.classList.toggle('logo', lg);
  }
  function planGif(){ if (!chk('g-gif')) return; if (gifTimer) clearTimeout(gifTimer); gifTimer = setTimeout(rafraichirGif, 600); }
  function rafraichirGif(){
    if (gifTimer) { clearTimeout(gifTimer); gifTimer = null; }
    var img = document.getElementById('g-gifimg'); if (!img) return;
    var sub = val('g-sub') || (D && D.tagline) || '';
    appeler('config:gabarits:gifApercu', [{ h1: coul('g-hfrom').v || val('g-hfrom'), h2: coul('g-hto').v || val('g-hto'), tc: coul('g-fcol').v || val('g-fcol'),
      brand: (D && D.marque) || 'SANDRIZA', sub: sub }]).then(function(r){
      if (r && r.ok && r.dataUrl) img.src = r.dataUrl;
      else { img.removeAttribute('src'); dire('${T("Aperçu GIF indisponible : ")}' + expliquer(r), 'att'); }
    });
  }

  function saisieEditeur(){
    return { id: (EDIT || '__new__'), name: val('g-name'),
      headerBgFrom: coul('g-hfrom').v, headerBgTo: coul('g-hto').v, headerSubtitle: val('g-sub'),
      footerTextColor: coul('g-fcol').v, animated: chk('g-anim'), gifBanner: chk('g-gif'), logoSz: chk('g-logo') };
  }
  function adopter(r){ D = r; RO = !r.peutModifier; }

  function enregistrer(){
    if (RO || OCCUPE) return;
    if (!val('g-name').trim()) { dire('${T("Le nom du gabarit est requis.")}', 'err'); return; }
    var mauvaise = chk('g-logo') ? null : ['g-hfrom', 'g-hto', 'g-fcol'].map(coul).filter(function(c){ return !c.ok; })[0];
    if (mauvaise) { dire('${T("Couleur invalide : utilisez un code hexadécimal comme #1a1a2e.")}', 'err'); mauvaise.el.focus(); return; }
    occuper(true); dire('${T("Enregistrement…")}');
    var avant = ((D && D.gabarits) || []).map(function(x){ return x.id; });
    appeler('config:gabarits:ecrire', [saisieEditeur()]).then(function(r){
      occuper(false);
      if (r && r.ok) { adopter(r); VOIR = EDIT || idNeuf(avant); EDIT = null; dessiner(); dire('${T("Gabarit enregistré.")}', 'bon'); }
      else dire(expliquer(r), 'err');
    });
  }
  function copier(id){
    if (RO || OCCUPE) return;
    occuper(true); dire('${T("Duplication…")}');
    appeler('config:gabarits:copier', [id]).then(function(r){
      occuper(false);
      if (r && r.ok) { adopter(r); EDIT = r.id || null; dessiner(); dire('${T("Gabarit dupliqué.")}', 'bon'); }
      else dire(expliquer(r), 'err');
    });
  }
  function supprimer(id){
    if (RO || OCCUPE) return;
    occuper(true); dire('${T("Suppression…")}');
    appeler('config:gabarits:supprimer', [id]).then(function(r){
      occuper(false);
      if (r && r.ok) { adopter(r); dessiner(); dire('${T("Gabarit supprimé — attributions au défaut.")}', 'bon'); }
      else dire(expliquer(r), 'err');
    });
  }
  function enregistrerAttributions(){
    if (RO || OCCUPE) return;
    var map = {};
    var sels = corps.querySelectorAll('[data-assign]');
    for (var i = 0; i < sels.length; i++) map[sels[i].getAttribute('data-assign')] = sels[i].value;
    occuper(true); dire('${T("Enregistrement des attributions…")}');
    appeler('config:gabarits:attributions', [map]).then(function(r){
      occuper(false);
      if (r && r.ok) { adopter(r); dessiner(); dire('${T("Attributions enregistrées.")}', 'bon'); }
      else dire(expliquer(r), 'err');
    });
  }

  bnouveau.onclick = function(){ if (RO) return; DELCONF = ''; EDIT = ''; dessiner(); dire(''); };

  function charger(){
    dire('${T("Lecture…")}');
    appeler('config:gabarits:donnees').then(function(r){
      if (!r || !r.ok) { corps.innerHTML = '<div class="vide m-' + ((r && r.motif) || 'echec') + '">' + expliquer(r) + '</div>'; dire(expliquer(r), 'err'); return; }
      adopter(r); EDIT = (OUVERTURE && gabParId(OUVERTURE)) ? OUVERTURE : null; dessiner(); dire('');
    });
  }

  charger();
})();
</script></body></html>`;
}

module.exports = { pageGabarits };
