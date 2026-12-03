'use strict';

/*
 * FENÊTRE « LOGOS ET MARQUE » — NATIVE (Configuration, palier 5, 4e onglet)
 * =============================================================================
 * Le nom de marque, les slogans, les six logos, et les couleurs des deux pages
 * de connexion (cliente et personnel). Aucun secret.
 *
 * ⚠ AUCUNE RÈGLE ICI. Lecture `config:marque:donnees`, écriture
 * `config:marque:ecrire`, remise à zéro `config:marque:reinit`. Le cœur
 * `Admin._marqueEcrire` dépose les logos dans R2, valide et persiste ; le droit
 * d'écriture (`config:edit`) est décidé au cœur.
 *
 * ⚠ UN LOGO CHOISI N'EST PAS UN LOGO ENREGISTRÉ. La fenêtre lit le fichier et
 * en garde le base64 EN MÉMOIRE, pour l'aperçu ; il ne part qu'à
 * « Enregistrer » — comme l'écran web. Le pied dit combien sont en attente,
 * sinon on ferme la fenêtre en croyant avoir posé son logo.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, CSS_JOUR, ICO, TETE, JS_BORNER } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('marque');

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
.onglets{flex:0 0 auto;display:flex;gap:.2rem;padding:.35rem .9rem 0;
  border-bottom:1px solid var(--v08);background:var(--f-pill)}
.onglets button{font:inherit;font-size:.8rem;color:var(--tx2);background:none;border:none;
  border-bottom:2px solid transparent;padding:.45rem .8rem;cursor:pointer;
  -webkit-user-select:none;user-select:none}
.onglets button:hover{color:var(--tx)}
.onglets button[aria-selected="true"]{color:var(--tx-or);border-bottom-color:var(--or);font-weight:700}
/* ⚠ LA ZONE EST PLEINE PAGE, ET LES CARTES DOIVENT LA REMPLIR. Plafonnees en
   largeur, elles laissaient la moitie de l ecran vide une fois la fenetre
   ANCREE (releve le 2026-08-10, capture a l appui). Une colonne unique etiree a
   1900 px serait pire : on repartit donc en colonnes qui se replient seules. */
.corps{flex:1 1 auto;min-height:0;padding:.9rem 1.05rem;overflow:hidden;
  display:grid;grid-template-columns:repeat(auto-fit,minmax(30rem,1fr));
  gap:1rem;align-content:start}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;
  padding:1rem 1.1rem;margin:0;min-width:0}
.pleine{grid-column:1/-1}
.carte h2{margin:0 0 .2rem;font:700 .78rem/1.2 system-ui;text-transform:uppercase;
  letter-spacing:.06em;color:var(--tx2)}
.carte .sous{margin:0 0 .9rem;font-size:.78rem;color:var(--tx3)}
.jeux{display:grid;grid-template-columns:repeat(auto-fill,minmax(15rem,1fr));gap:.8rem}
.jeu{border:1px solid var(--v08);border-radius:10px;padding:.7rem;display:flex;flex-direction:column;gap:.35rem}
.jeu.on{border:2px solid var(--or)}
.jeu .vig{border-radius:8px;height:5.5rem;display:flex;align-items:center;justify-content:center;overflow:hidden}
.jeu .vig img{max-width:100%;max-height:100%;object-fit:contain}
.jeu .nom{margin:0;font-weight:600;font-size:.85rem}
.jeu .actuel{color:var(--tx-ok);font-weight:600}
.jeu .aide{margin:0;font-size:.75rem;color:var(--tx3)}
.jeu button{align-self:flex-start}
.ch{margin:0 0 .8rem}
.ch:last-child{margin-bottom:0}
.ch label{display:block;margin-bottom:.25rem;font-size:.78rem;color:var(--tx2)}
.ch label .pt{color:var(--tx3);font-size:.72rem}
.ch input[type=text]{width:100%;box-sizing:border-box;font:inherit;color:var(--tx);background:var(--f-champ);
  border:1px solid var(--v12);border-radius:8px;padding:.42rem .55rem}
.ch input[type=text]:focus{outline:none;border-color:var(--or)}
.deux{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.8rem}
.trois{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1fr);gap:.8rem}
@media (max-width:620px){.deux,.trois{grid-template-columns:minmax(0,1fr)}}
select{font:inherit;color:var(--tx);background:var(--f-champ);border:1px solid var(--v12);
  border-radius:8px;padding:.4rem .5rem;width:100%}
input[type=color]{width:100%;height:2.1rem;padding:0;border:1px solid var(--v12);
  border-radius:8px;background:var(--f-champ);cursor:pointer}
input[type=color]:disabled,input[type=text]:disabled,select:disabled{opacity:.55;cursor:default}
.bascule{display:flex;align-items:center;gap:.5rem;font-size:.82rem;cursor:pointer;
  -webkit-user-select:none;user-select:none}
.bascule input{width:1rem;height:1rem;accent-color:var(--or);cursor:pointer}
/* Un logo : sa vignette, son bouton de choix, son retrait. Les six se
   repartissent en colonnes plutot qu en une pile etiree. */
.logos{display:grid;grid-template-columns:repeat(auto-fit,minmax(24rem,1fr));gap:.9rem}
.logo{display:grid;grid-template-columns:9.5rem minmax(0,1fr);gap:.9rem;align-items:start;min-width:0;
  border:1px solid var(--v07);border-radius:10px;padding:.7rem .8rem;background:var(--f-pill)}
@media (max-width:620px){.logo{grid-template-columns:minmax(0,1fr)}}
.vig{height:5rem;border-radius:9px;display:flex;align-items:center;justify-content:center;
  padding:.5rem;overflow:hidden;border:1px solid var(--v08)}
.vig img{max-width:100%;max-height:100%;object-fit:contain;display:block}
.vig .rien{font-size:.72rem;color:var(--tx3);text-align:center;line-height:1.35}
.logo .nom{font-size:.82rem;font-weight:700;margin:0 0 .15rem}
.logo .aide{font-size:.75rem;color:var(--tx3);margin:0 0 .5rem}
.logo .gestes{display:flex;gap:.4rem;flex-wrap:wrap;align-items:center}
.att{font-size:.72rem;color:var(--tx-jaune)}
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
button.pt{font-size:.76rem;padding:.25rem .55rem}
button.dgr{color:var(--tx-err);border-color:rgba(248,113,113,.4)}
/* Telechargements (2026-11-06) : une tuile par fichier, sa vignette sur le fond ou il sert. */
.fichiers{display:grid;grid-template-columns:repeat(auto-fill,minmax(13rem,1fr));gap:.8rem}
.fic{border:1px solid var(--v07);border-radius:10px;padding:.6rem;background:var(--f-pill);
  display:flex;flex-direction:column;gap:.35rem;min-width:0}
.fic .vig{height:6rem}
.fic .nom{margin:0;font-size:.82rem;font-weight:700}
.fic .fn{margin:0;font-size:.72rem;color:var(--tx3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fic button{align-self:flex-start}
.gestes-tl{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center}
.vide{padding:1.1rem .6rem;text-align:center;color:var(--tx2);font-size:.82rem}
/* ⚠ LE BANDEAU DE LECTURE SEULE VIT HORS DE LA GRILLE. Place dedans avec
   << grid-column:1/-1 >>, il OCCUPE la derniere piste : auto-fit ne la voit plus
   vide, ne la replie plus, et les cartes cessent de remplir la largeur (releve
   au rendu le 2026-08-10). */
.ro{flex:0 0 auto;margin:.7rem 1.05rem 0;border:1px solid rgba(240,180,80,.35);
  background:rgba(200,140,40,.1);color:var(--tx-or2);border-radius:9px;
  padding:.5rem .7rem;font-size:.78rem}
/* Apercus des deux pages de connexion. */
.apc{border-radius:10px;padding:1.4rem 1rem;text-align:center;min-height:7rem;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.4rem}
.apc img{max-width:12rem;max-height:3.4rem;object-fit:contain}
.apc .nm{font:700 1.05rem/1.2 Georgia,serif;letter-spacing:.1em}
.apc .st{font-size:.76rem;opacity:.8}
.lgn{border-radius:10px;padding:1.1rem .9rem;display:flex;flex-direction:column;
  align-items:center;gap:.35rem}
.lgn .pastille{width:2.4rem;height:2.4rem;border-radius:10px;display:flex;align-items:center;
  justify-content:center;font:800 1.05rem/1 Georgia,serif;color:var(--tx-blanc)}
.lgn .tt{font-size:.78rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase}
.lgn .ss{font-size:.6875rem;letter-spacing:.1em;text-transform:uppercase}
.lgn .cadre{border-radius:8px;padding:.6rem;width:100%;max-width:15rem;margin-top:.2rem}
.lgn .champ{background:var(--f-0f172a);border:1px solid var(--v18);border-radius:4px;
  padding:.25rem .45rem;margin-bottom:.35rem;color:var(--tx-f1f5f9);font-size:.6875rem;text-align:left}
.lgn .bt{border-radius:4px;padding:.28rem;text-align:center;color:var(--tx-blanc);font-size:.6875rem;font-weight:600}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

/* ⚠ L ONGLET D OUVERTURE EST UN PARAMETRE, pas un etat interne : sans lui,
   aucun jeu d essai ne peut atteindre les onglets « Logos » et « Pages de
   connexion » — ils ne sont joignables qu au clic, et le garde-fou ne clique
   pas. Trois cas d ouverture sont declares dans reponses-fenetres.js. */
const ONGLETS_VALIDES = ['marque', 'logos', 'connexion', 'telechargements'];

function pageMarque(onglet) {
  const depart = ONGLETS_VALIDES.indexOf(String(onglet || '')) >= 0 ? String(onglet) : 'marque';
  return `${TETE()}
<title>${T("Logos et marque — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.image}</span><h1>${T("Logos et marque")}</h1></div>
<div class="onglets" id="onglets"></div>
<div class="ro" id="ro" hidden>${T("Lecture seule : vous pouvez consulter les logos, pas les modifier.")}</div>
<div class="corps" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span>
  <button id="b-reinit" disabled>${T("Réinitialiser")}</button>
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
${JS_ACTIVITE()}${JS_DIRE()}${JS_BORNER({'m-name':40,'m-slogan':80,'m-slogan-en':80,'m-sub':120,'m-letter':2})}
  var corps = document.getElementById('corps');
  var ongl = document.getElementById('onglets');
  var bsave = document.getElementById('b-save');
  var breinit = document.getElementById('b-reinit');
  var D = null, RO = false, ONGLET = '${depart}';
  // Les logos choisis mais PAS ENCORE ENREGISTRES : type -> base64.
  var ENATTENTE = {};

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne donne pas accès à la configuration.")}',
    lecture_seule:      '${T("Votre rôle est en lecture seule : les logos ne peuvent pas être modifiés.")}',
    depot:              '${T("Le dépôt du logo dans le stockage a échoué. Rien n’a été modifié.")}',
    pas_une_image:      '${T("Ce fichier n’est pas une image.")}',
    logo_inconnu:       '${T("Ce type de logo n’existe pas dans cette version.")}',
    jeu_inconnu:        '${T("Ce jeu de logos n’existe pas dans cette version.")}',
    quoi_inconnu:       '${T("Cette remise à zéro n’existe pas dans cette version.")}',
    rien_a_ecrire:      '${T("Aucun changement à enregistrer.")}',
    indisponible:       '${T("La configuration n’est pas prête dans la fenêtre principale.")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    nuage:              '${T("L’enregistrement dans le nuage a échoué. Réessayez.")}',
    fichier_inconnu:    '${T("Ce fichier ne fait pas partie des logos à télécharger.")}',
    reseau:             '${T("Le fichier n’a pas pu être lu sur le site. Vérifiez la connexion.")}',
    code_requis:        '${T("Téléchargement annulé : le code n’a pas été confirmé.")}',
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

  /* ── Les six logos, leur libelle et le fond sur lequel on les juge ────────
     ⚠ Le fond compte : un logo blanc sur fond blanc parait absent. Chacun est
     montre sur le fond ou il servira vraiment. */
  var LOGOS = [
    { t:'store',          nom:'${T("Boutique — FR")}',    aide:'${T("Barre de navigation et connexion client.")}', fond:'#f5f2ec' },
    { t:'store_en',       nom:'${T("Boutique — EN")}',    aide:'${T("Utilise le logo français si vide.")}',         fond:'#f5f2ec' },
    { t:'admin',          nom:'${T("Barre latérale")}',   aide:'${T("Remplace l’icône lettre si défini.")}',        fond:'#1a2035' },
    { t:'login',          nom:'${T("Connexion du personnel")}', aide:'${T("Indépendant de la barre latérale.")}',   fond:'#0f172a' },
    { t:'transparent',    nom:'${T("Sans fond — FR")}',   aide:'${T("Factures et courriels.")}',                    fond:'#f9f5ee' },
    { t:'transparent_en', nom:'${T("Sans fond — EN")}',   aide:'${T("Utilise le logo français si vide.")}',         fond:'#f9f5ee' }
  ];

  // Valeur d un champ, quel que soit son type. Absent = chaine vide.
  function v(id){ var e = document.getElementById(id); return e ? e.value : ''; }
  function coche(id){ var e = document.getElementById(id); return !!(e && e.checked); }

  function champ(id, lib, val, pt){
    return '<div class="ch"><label for="' + id + '">' + esc(lib) + (pt ? ' <span class="pt">' + esc(pt) + '</span>' : '')
      + '</label><input id="' + id + '" type="text" value="' + esc(val || '') + '"'
      + (RO ? ' disabled' : '') + '></div>';
  }
  function couleur(id, lib, val){
    return '<div class="ch"><label for="' + id + '">' + esc(lib) + '</label><input id="' + id + '" type="color" value="'
      + esc(val || '#000000') + '"' + (RO ? ' disabled' : '') + '></div>';
  }

  /* ── ONGLET 1 : la marque ────────────────────────────────────────────── */
  function dessinerMarque(){
    var m = (D && D.marque) || {}, g = m.gradient || {};
    var h = [];
    h.push('<div class="carte"><h2>${T("Identité")}</h2>');
    h.push('<p class="sous">${T("Le nom et les slogans repris partout : boutique, courriels, documents.")}</p>');
    h.push(champ('m-name', '${T("Nom de marque")}', m.name));
    h.push('<div class="deux">' + champ('m-slogan', '${T("Slogan — FR")}', m.slogan, '${T("sous le nom, dans la barre")}')
      + champ('m-slogan-en', '${T("Slogan — EN")}', m.sloganEN) + '</div>');
    h.push(champ('m-sub', '${T("Sous-titre de la connexion client")}', m.sub));
    h.push(champ('m-letter', '${T("Lettre de l’icône")}', m.letter, '${T("1 ou 2 caractères, si aucun logo")}'));
    h.push('</div>');
    h.push('<div class="carte"><h2>${T("Dégradé sur le nom")}</h2>');
    h.push('<p class="sous">${T("Appliqué au nom de marque quand aucun logo d’image ne le remplace.")}</p>');
    h.push('<label class="bascule"><input type="checkbox" id="m-grad"' + (g.enabled ? ' checked' : '')
      + (RO ? ' disabled' : '') + '> ${T("Colorer le nom en dégradé")}</label>');
    h.push('<div class="trois" id="m-grad-opts" style="margin-top:.7rem'
      + (g.enabled ? '' : ';display:none') + '">');
    h.push(couleur('m-grad-from', '${T("Couleur A")}', g.from));
    h.push(couleur('m-grad-to', '${T("Couleur B")}', g.to));
    h.push('<div class="ch"><label for="m-grad-dir">${T("Direction")}</label><select id="m-grad-dir"' + (RO ? ' disabled' : '') + '>'
      /* ⚠⚠ LA VALEUR ET L ETIQUETTE SEPAREES, ET C EST VOLONTAIRE. Ecrites dans
         une seule chaine (<< 135deg,↗ Diagonale >>) puis coupees au virgule,
         elles ne faisaient qu un texte pour qui traduit : une traduction du
         mauvais cote et c est << 135deg >> qui partait dans la base, donc un
         degrade qui ne s affiche plus. Ce qui se LIT est a droite ; ce qui
         s ECRIT est a gauche, et ne se traduit jamais. */
      + [['135deg', '${T("↗ Diagonale")}'], ['90deg', '${T("→ Horizontale")}'], ['180deg', '${T("↓ Verticale")}']].map(function(p){
          return '<option value="' + p[0] + '"'
            + ((g.dir || '135deg') === p[0] ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join('')
      + '</select></div>');
    h.push('</div></div>');
    h.push('<div class="carte"><h2>${T("Aperçu")}</h2><div id="m-apercu"></div></div>');
    corps.innerHTML = h.join('');
    var gb = document.getElementById('m-grad');
    if (gb) gb.onchange = function(){
      var o = document.getElementById('m-grad-opts');
      if (o) o.style.display = gb.checked ? 'grid' : 'none';
      majApercuMarque();
    };
    ['m-name', 'm-letter', 'm-grad-from', 'm-grad-to'].forEach(function(id){
      var e = document.getElementById(id); if (e) e.oninput = majApercuMarque; });
    var dir = document.getElementById('m-grad-dir');
    if (dir) dir.onchange = majApercuMarque;
    majApercuMarque();
  }
  function styleDegrade(){
    if (!coche('m-grad')) return '';
    return 'background:linear-gradient(' + v('m-grad-dir') + ',' + v('m-grad-from') + ',' + v('m-grad-to')
      + ');-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text';
  }
  function logoActuel(type){
    // Le choix en attente prime sur ce qui est enregistre : c est ce qu on verra.
    if (ENATTENTE[type]) return ENATTENTE[type];
    return (D && D.logos && D.logos[type]) || '';
  }
  function majApercuMarque(){
    var el = document.getElementById('m-apercu');
    if (!el) return;
    var nom = v('m-name') || 'SANDRIZA';
    var img = logoActuel('store');
    var gs = styleDegrade();
    var h = '<div class="apc" style="background:#f5f2ec;color:#1d2433">';
    h += img ? '<img src="' + esc(img) + '" alt="">'
             : '<div class="nm" style="' + (gs || 'color:#1d2433') + '">' + esc(nom) + '</div>';
    var sl = v('m-slogan');
    if (!img && sl) h += '<div class="st" style="letter-spacing:.18em;font-size:.6875rem;text-transform:uppercase">' + esc(sl) + '</div>';
    h += '</div>';
    el.innerHTML = h;
  }

  /* ── ONGLET 2 : les logos ────────────────────────────────────────────── */
  /* LE JEU DE LOGOS (2026-10-18, sa demande : « applique le nouveau logo… mais fais-moi un retour en arrière
     possible avec l'ancien »). Un geste pose les six emplacements ET l'en-tête des courriels ; rien n'est effacé,
     l'autre jeu reste prêt. Les icônes et l'image de partage suivent avec tools/marque/logo.ps1 (site) et
     tools/logo.ps1 (application). */
  function carteJeu(){
    var jeux = (D && D.jeux) || null; if (!jeux) return '';
    var jeu = (D && D.jeu) || 'ancien';
    var tuile = function(k, nom, aide){
      var on = jeu === k;
      return '<div class="jeu' + (on ? ' on' : '') + '"><div class="vig" style="background:#f5f2ec"><img src="' + esc(jeux[k].store) + '" alt=""></div>'
        + '<p class="nom">' + nom + (on ? ' <span class="actuel">${T("· en ligne")}</span>' : '') + '</p><p class="aide">' + aide + '</p>'
        + (on ? '' : '<button class="pt" data-jeu="' + k + '"' + (RO ? ' disabled' : '') + '>${T("Utiliser ce logo")}</button>') + '</div>';
    };
    return '<div class="carte pleine"><h2>${T("Jeu de logos")}</h2>'
      + '<p class="sous">${T("Bascule d’un coup les six logos et l’en-tête des courriels. L’autre jeu reste prêt : on peut revenir à tout moment.")}</p>'
      + '<div class="jeux">' + tuile('nouveau', '${T("Nouveau logo")}', '${T("Monogramme « Sz », noir et caramel.")}')
      + tuile('ancien', '${T("Ancien logo")}', '${T("Monogramme « SS », marine et bordeaux.")}') + '</div></div>';
  }
  function basculerJeu(k){
    if (RO) return;
    szConfirmer({ titre: k === 'nouveau' ? '${T("Passer au nouveau logo ?")}' : '${T("Revenir à l’ancien logo ?")}',
      texte: '${T("Les six logos (boutique, connexion, factures) et l’en-tête des courriels changent tout de suite. L’autre jeu reste disponible ici.")}',
      oui: k === 'nouveau' ? '${T("Passer au nouveau logo")}' : '${T("Revenir à l’ancien logo")}' }).then(function(ok){
      if (!ok) return;
      occuper(true); dire('${T("Changement du logo…")}');
      appeler('config:marque:jeu', [k]).then(function(r){
        occuper(false);
        if (r && r.ok) { ENATTENTE = {}; poserGarde(r, ['marque', 'clientLogin', 'loginTheme']); dessiner(); dire(k === 'nouveau' ? '${T("Nouveau logo en place.")}' : '${T("Ancien logo remis en place.")}', 'bon'); }
        else dire(expliquer(r), 'err');
      });
    });
  }
  function dessinerLogos(){
    var h = [carteJeu(), '<div class="carte pleine"><h2>${T("Les six logos")}</h2>'];
    h.push('<p class="sous">${T("Un logo choisi n’est déposé qu’à l’enregistrement. PNG ou SVG, fond transparent recommandé.")}</p>');
    h.push('<div class="logos">');
    LOGOS.forEach(function(L){
      var src = logoActuel(L.t);
      var enAttente = !!ENATTENTE[L.t];
      h.push('<div class="logo">');
      h.push('<div class="vig" style="background:' + esc(L.fond) + '">'
        + (src ? '<img src="' + esc(src) + '" alt="">'
               : '<span class="rien">${T("Aucun logo")}</span>') + '</div>');
      h.push('<div><p class="nom">' + esc(L.nom) + (enAttente ? ' <span class="att">${T("· en attente")}</span>' : '')
        + '</p><p class="aide">' + esc(L.aide) + '</p><div class="gestes">');
      h.push('<button class="pt" data-choisir="' + esc(L.t) + '"' + (RO ? ' disabled' : '') + '>${T("Choisir un fichier…")}</button>');
      if (enAttente) h.push('<button class="pt" data-annuler="' + esc(L.t) + '">${T("Annuler ce choix")}</button>');
      else if (src) h.push('<button class="pt dgr" data-effacer="' + esc(L.t) + '"' + (RO ? ' disabled' : '') + '>${T("✕ Supprimer")}</button>');
      h.push('</div></div></div>');
    });
    h.push('</div></div>');
    corps.innerHTML = h.join('');
    brancherLogos();
  }
  function brancherLogos(){
    var js = corps.querySelectorAll('[data-jeu]');
    for (var q = 0; q < js.length; q++) js[q].onclick = function(e){ basculerJeu(e.currentTarget.getAttribute('data-jeu')); };
    var bs = corps.querySelectorAll('[data-choisir]');
    for (var i = 0; i < bs.length; i++) bs[i].onclick = function(e){ choisirFichier(e.currentTarget.getAttribute('data-choisir')); };
    var an = corps.querySelectorAll('[data-annuler]');
    for (var j = 0; j < an.length; j++) an[j].onclick = function(e){
      delete ENATTENTE[e.currentTarget.getAttribute('data-annuler')]; dessiner(); dire('${T("Choix annulé.")}'); };
    var ef = corps.querySelectorAll('[data-effacer]');
    for (var k = 0; k < ef.length; k++) ef[k].onclick = function(e){ effacerLogo(e.currentTarget.getAttribute('data-effacer')); };
  }
  function choisirFichier(type){
    if (RO) return;
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    inp.onchange = function(){
      var f = inp.files && inp.files[0];
      if (!f) return;
      var r = new FileReader();
      r.onload = function(){
        ENATTENTE[type] = String(r.result || '');
        dessiner();
        dire('${T("Logo prêt. Il partira à l’enregistrement.")}', 'att');
      };
      r.onerror = function(){ dire('${T("Ce fichier n’a pas pu être lu.")}', 'err'); };
      r.readAsDataURL(f);
    };
    inp.click();
  }
  /* ⚠ UNE REPONSE DU SERVEUR NE REMPLACE QUE CE QU ELLE CONCERNE (2026-10-25,
     audit). << D = r >> ecrasait aussi la marque et les couleurs de connexion
     retenues (retenir) mais pas encore enregistrees : supprimer un logo ou
     changer de jeu effacait des modifications d un autre onglet. On garde les
     parties nommees, telles que retenues. */
  function poserGarde(r, garder){
    retenir();
    var g = {};
    (garder || []).forEach(function(k){ if (D && D[k] !== undefined) g[k] = D[k]; });
    D = r; RO = !r.peutModifier;
    Object.keys(g).forEach(function(k){ D[k] = g[k]; });
  }
  function effacerLogo(type){
    if (RO) return;
    /* (2026-10-25, audit) Le logo s efface AU SERVEUR : on confirme d abord. */
    szConfirmer({ danger: true, titre: '${T("Supprimer ce logo ?")}',
      texte: '${T("Le logo sera retiré de la boutique tout de suite. Cette action est irréversible.")}',
      oui: '${T("Supprimer le logo")}' }).then(function(ok){
    if (!ok) return;
    occuper(true);
    dire('${T("Suppression…")}');
    appeler('config:marque:ecrire', [{ logosEffaces: [type] }]).then(function(r){
      occuper(false);
      if (r && r.ok) { poserGarde(r, ['marque', 'clientLogin', 'loginTheme']); dessiner(); dire('${T("Logo supprimé.")}', 'bon'); }
      else dire(expliquer(r), 'err');
    });
    });
  }

  /* ── ONGLET 3 : les deux pages de connexion ──────────────────────────── */
  function dessinerConnexion(){
    var c = (D && D.clientLogin) || {}, t = (D && D.loginTheme) || {};
    var h = [];
    h.push('<div class="carte"><h2>${T("Connexion de la clientèle")}</h2>');
    h.push('<p class="sous">${T("Couleurs de l’en-tête de la page de connexion de la boutique.")}</p>');
    h.push('<div class="trois">' + couleur('c-from', '${T("Fond — couleur A")}', c.bgFrom)
      + couleur('c-to', '${T("Fond — couleur B")}', c.bgTo)
      + couleur('c-text', '${T("Texte")}', c.textColor) + '</div>');
    h.push('<div id="c-apercu" style="margin-top:.6rem"></div></div>');
    h.push('<div class="carte"><h2>${T("Connexion du personnel")}</h2>');
    h.push('<p class="sous">${T("La page par laquelle on entre dans l’administration.")}</p>');
    h.push(champ('t-sub', '${T("Sous-titre")}', t.subtitleText));
    h.push('<div class="trois">' + couleur('t-bg-from', '${T("Fond — couleur A")}', t.bgFrom)
      + couleur('t-bg-mid', '${T("Fond — couleur B")}', t.bgMid)
      + couleur('t-card', '${T("Fond de la carte")}', t.cardBg) + '</div>');
    h.push('<div class="trois">' + couleur('t-logo-from', '${T("Icône — couleur A")}', t.logoGradFrom)
      + couleur('t-logo-to', '${T("Icône — couleur B")}', t.logoGradTo)
      + couleur('t-title', '${T("Couleur du titre")}', t.titleColor) + '</div>');
    h.push('<div class="trois">' + couleur('t-btn-from', '${T("Bouton — couleur A")}', t.btnGradFrom)
      + couleur('t-btn-to', '${T("Bouton — couleur B")}', t.btnGradTo)
      + couleur('t-sub-col', '${T("Couleur du sous-titre")}', t.subtitleColor) + '</div>');
    h.push('<div id="t-apercu" style="margin-top:.6rem"></div></div>');
    corps.innerHTML = h.join('');
    ['c-from', 'c-to', 'c-text'].forEach(function(id){
      var e = document.getElementById(id); if (e) e.oninput = majApercuClient; });
    ['t-sub', 't-bg-from', 't-bg-mid', 't-card', 't-logo-from', 't-logo-to',
     't-title', 't-btn-from', 't-btn-to', 't-sub-col'].forEach(function(id){
      var e = document.getElementById(id); if (e) e.oninput = majApercuPersonnel; });
    majApercuClient();
    majApercuPersonnel();
  }
  function majApercuClient(){
    var el = document.getElementById('c-apercu');
    if (!el) return;
    var m = (D && D.marque) || {};
    var img = logoActuel('store');
    var txt = v('c-text') || '#ffffff';
    var h = '<div class="apc" style="background:linear-gradient(135deg,' + v('c-from') + ',' + v('c-to') + ')">';
    h += img ? '<img src="' + esc(img) + '" alt="">'
             : '<div class="nm" style="color:' + esc(txt) + '">' + esc(m.name || 'SANDRIZA') + '</div>';
    h += '<div class="st" style="color:' + esc(txt) + '">' + esc(m.sub || '') + '</div></div>';
    el.innerHTML = h;
  }
  function majApercuPersonnel(){
    var el = document.getElementById('t-apercu');
    if (!el) return;
    var m = (D && D.marque) || {};
    var img = logoActuel('login') || logoActuel('admin');
    var h = '<div class="lgn" style="background:linear-gradient(135deg,' + v('t-bg-from') + ' 0%,'
      + v('t-bg-mid') + ' 50%,' + v('t-bg-from') + ' 100%)">';
    h += img ? '<img src="' + esc(img) + '" alt="" style="max-width:11rem;max-height:3rem;object-fit:contain">'
             : '<div class="pastille" style="background:linear-gradient(135deg,' + v('t-logo-from') + ','
               + v('t-logo-to') + ')">' + esc(m.letter || 'É') + '</div>';
    h += '<div class="tt" style="color:' + esc(v('t-title')) + '">' + esc(m.name || 'SANDRIZA') + '</div>';
    h += '<div class="ss" style="color:' + esc(v('t-sub-col')) + '">' + esc(v('t-sub')) + '</div>';
    h += '<div class="cadre" style="background:' + esc(v('t-card')) + ';border:1px solid var(--v18)">'
      + '<div class="champ">${T("utilisateur")}</div><div class="champ">••••••••</div>'
      + '<div class="bt" style="background:linear-gradient(135deg,' + v('t-btn-from') + ',' + v('t-btn-to') + ')">${T("Se connecter")}</div>'
      + '</div></div>';
    el.innerHTML = h;
  }

  /* ── ONGLET 4 : les fichiers du logo a telecharger (2026-11-06) ─────────
     Sa demande : « une section ou je serais toujours en mesure de telecharger
     mes logos, incluant les SVG et les presentations ». La LISTE vient du site
     (D.telechargements) : un fichier ajoute au depot y parait sans nouvelle
     version de l application. Le fichier est lu PAR LA PAGE DU SITE
     (config:marque:fichier) puis enregistre dans le dossier des exports.
     ⚠ La lecture seule n y change rien : telecharger n ecrit rien au serveur. */
  var TL_GROUPES = {
    svg:          ['${T("Vectoriel (SVG)")}', '${T("Agrandissable sans perte : imprimeur, enseigne, broderie, présentation.")}'],
    presentation: ['${T("Présentation (fond blanc)")}', '${T("Images prêtes à projeter ou à glisser dans une diapo.")}'],
    png:          ['${T("Images (PNG transparent)")}', '${T("Les logos tels qu’ils servent sur le site.")}'],
    icones:       ['${T("Icônes")}', '${T("Icônes d’application, pastille de l’administration, image de partage.")}']
  };
  var TL_OCCUPE = false;
  function tousLesFichiers(){
    var l = [];
    ((D && D.telechargements) || []).forEach(function(g){ (g.fichiers || []).forEach(function(x){ l.push(x); }); });
    return l;
  }
  function dessinerTelechargements(){
    var gs = (D && D.telechargements) || [];
    if (!gs.length) {
      corps.innerHTML = '<div class="carte pleine"><div class="vide">${T("Le site ne propose encore aucun fichier à télécharger. Rechargez la fenêtre principale (Ctrl+R) puis rouvrez cet onglet.")}</div></div>';
      return;
    }
    var h = [];
    h.push('<div class="carte pleine"><h2>${T("Les fichiers du logo")}</h2>');
    h.push('<p class="sous">${T("Chaque fichier est enregistré dans le dossier des exports (Documents › SANDRIZA › Exports).")}</p>');
    h.push('<div class="gestes-tl"><button class="prim" id="tl-tout">${T("Tout télécharger")} (' + tousLesFichiers().length + ')</button>'
      + '<button id="tl-dossier">${T("Ouvrir le dossier des exports")}</button></div></div>');
    gs.forEach(function(g){
      var tg = TL_GROUPES[g.cle] || [g.titre, g.aide];
      h.push('<div class="carte pleine"><h2>' + esc(tg[0]) + '</h2><p class="sous">' + esc(tg[1]) + '</p><div class="fichiers">');
      (g.fichiers || []).forEach(function(x){
        var fn = String(x.chemin || '').split('/').pop();
        h.push('<div class="fic"><div class="vig" style="background:' + esc(x.fond || '#ffffff') + '"><img src="' + esc(x.url) + '" alt="" loading="lazy"></div>'
          + '<p class="nom">' + esc(x.nom) + '</p><p class="fn" title="' + esc(fn) + '">' + esc(fn) + '</p>'
          + '<button class="pt" data-tl="' + esc(x.chemin) + '">${T("⬇ Télécharger")}</button></div>');
      });
      h.push('</div></div>');
    });
    corps.innerHTML = h.join('');
    var bs = corps.querySelectorAll('[data-tl]');
    for (var i = 0; i < bs.length; i++) bs[i].onclick = function(e){
      telecharger([e.currentTarget.getAttribute('data-tl')]);
    };
    var bt = document.getElementById('tl-tout');
    if (bt) bt.onclick = function(){ telecharger(tousLesFichiers().map(function(x){ return x.chemin; })); };
    var bd = document.getElementById('tl-dossier');
    if (bd) bd.onclick = function(){ if (P && P.ouvrirDossierExports) P.ouvrirDossierExports(); };
  }
  /* Un a un, dans l ordre. Un echec arrete la file et dit pourquoi. */
  function telecharger(chemins){
    if (TL_OCCUPE || !chemins.length) return;
    if (!P || typeof P.enregistrerExport !== 'function') { dire('${T("Cette version de l’application ne sait pas enregistrer un export.")}', 'err'); return; }
    TL_OCCUPE = true;
    var faits = 0, n = chemins.length;
    var suivant = function(){
      if (faits >= n) {
        TL_OCCUPE = false;
        dire(n > 1 ? n + '${T(" fichiers enregistrés dans le dossier des exports.")}'
                   : '${T("Enregistré dans le dossier des exports :")} ' + String(chemins[0]).split('/').pop(), 'bon');
        return;
      }
      var c = chemins[faits];
      dire('${T("Téléchargement…")} ' + (n > 1 ? '(' + (faits + 1) + ' / ' + n + ') ' : '') + String(c).split('/').pop());
      appeler('config:marque:fichier', [c]).then(function(r){
        if (!r || !r.ok || !r.dataUrl) { TL_OCCUPE = false; dire(expliquer(r), 'err'); return; }
        return Promise.resolve(P.enregistrerExport(r.nom, r.dataUrl)).then(function(w){
          if (w && w.ok === false) { TL_OCCUPE = false; dire(expliquer({ motif: w.error || 'echec' }), 'err'); return; }
          faits++; suivant();
        });
      });
    };
    suivant();
  }

  /* ── Coquille : onglets, pied, lecture, ecriture ─────────────────────── */
  var ONGLETS = [
    { k:'marque',   lib:'${T("Marque")}' },
    { k:'logos',    lib:'${T("Logos")}' },
    { k:'connexion', lib:'${T("Pages de connexion")}' },
    { k:'telechargements', lib:'${T("Téléchargements")}' }
  ];
  function dessinerOnglets(){
    ongl.innerHTML = ONGLETS.map(function(o){
      var att = o.k === 'logos' && Object.keys(ENATTENTE).length
        ? ' (' + Object.keys(ENATTENTE).length + ')' : '';
      return '<button data-ong="' + o.k + '"' + (ONGLET === o.k ? ' class="actif"' : '') + ' aria-selected="' + (ONGLET === o.k ? 'true' : 'false') + '">'
        + esc(o.lib) + att + '</button>';
    }).join('');
    var bs = ongl.querySelectorAll('[data-ong]');
    for (var i = 0; i < bs.length; i++) bs[i].onclick = function(e){
      // ⚠ On RETIENT la saisie de l onglet quitte avant de le remplacer :
      // changer d onglet ne doit pas effacer ce qui vient d etre tape.
      retenir();
      ONGLET = e.currentTarget.getAttribute('data-ong');
      dessiner();
    };
  }
  /* La saisie en cours, gardee dans D. Sans cela, ecrire depuis l onglet
     << Logos >> renverrait les valeurs LUES au chargement pour les deux autres. */
  function retenir(){
    if (!D) return;
    if (ONGLET === 'marque' && document.getElementById('m-name')) {
      D.marque = { name: v('m-name'), sub: v('m-sub'), slogan: v('m-slogan'),
        sloganEN: v('m-slogan-en'), letter: v('m-letter'),
        gradient: { enabled: coche('m-grad'), from: v('m-grad-from'),
                    to: v('m-grad-to'), dir: v('m-grad-dir') } };
    }
    if (ONGLET === 'connexion' && document.getElementById('c-from')) {
      D.clientLogin = { bgFrom: v('c-from'), bgTo: v('c-to'), textColor: v('c-text') };
      D.loginTheme = { bgFrom: v('t-bg-from'), bgMid: v('t-bg-mid'),
        logoGradFrom: v('t-logo-from'), logoGradTo: v('t-logo-to'),
        btnGradFrom: v('t-btn-from'), btnGradTo: v('t-btn-to'),
        cardBg: v('t-card'), titleColor: v('t-title'),
        subtitleColor: v('t-sub-col'), subtitleText: v('t-sub') };
    }
  }
  function dessiner(){
    var av = document.getElementById('ro');
    if (av) av.hidden = !RO;
    dessinerOnglets();
    if (ONGLET === 'marque') dessinerMarque();
    else if (ONGLET === 'logos') dessinerLogos();
    else if (ONGLET === 'telechargements') dessinerTelechargements();
    else dessinerConnexion();
    // Rien a enregistrer ni a reinitialiser dans les telechargements.
    bsave.disabled = RO || ONGLET === 'telechargements';
    breinit.disabled = RO || ONGLET === 'telechargements';
    breinit.textContent = ONGLET === 'connexion' ? '${T("Réinitialiser les couleurs")}' : '${T("Réinitialiser")}';
  }
  function occuper(o){
    bsave.disabled = o || RO;
    breinit.disabled = o || RO;
  }

  function enregistrer(){
    if (RO) return;
    retenir();
    var saisie = { marque: D.marque, clientLogin: D.clientLogin, loginTheme: D.loginTheme };
    var n = Object.keys(ENATTENTE).length;
    if (n) saisie.logosNouveaux = ENATTENTE;
    occuper(true);
    /* ⚠ LE SINGULIER ET LE PLURIEL, CHACUN ENTIER : coupe en << logo >> + << s >>,
       le message ne laissait que des morceaux a traduire. */
    dire(n ? (n > 1 ? '${T("Dépôt de ")}' + n + '${T(" logos…")}' : '${T("Dépôt de ")}' + n + '${T(" logo…")}') : '${T("Enregistrement…")}');
    appeler('config:marque:ecrire', [saisie]).then(function(r){
      occuper(false);
      if (r && r.ok) {
        ENATTENTE = {};
        D = r; RO = !r.peutModifier;
        dessiner();
        dire('${T("Logos et marque enregistrés.")}', 'bon');
      } else {
        // ⚠ On GARDE les choix en attente : un depot refuse ne doit pas faire
        // perdre le fichier que la personne vient de choisir.
        dire(expliquer(r), 'err');
      }
    });
  }
  bsave.onclick = enregistrer;

  breinit.onclick = function(){
    if (RO) return;
    var quoi = ONGLET === 'connexion' ? 'theme' : 'logos';
    /* ⚠ (2026-10-25, audit) UN SEUL CLIC EFFACAIT AU SERVEUR le nom, les slogans,
       la lettre, le degrade ET LES SIX LOGOS. On confirme, dans sa boite. */
    szConfirmer({ danger: true,
      titre: quoi === 'theme' ? '${T("Réinitialiser les couleurs de connexion")}' : '${T("Réinitialiser la marque et les logos")}',
      texte: quoi === 'theme'
        ? '${T("Les couleurs de la page de connexion de l’administration reviennent à celles d’origine. Cette action est irréversible.")}'
        : '${T("Le nom de marque, les slogans, la lettre, le dégradé et les six logos de la boutique seront effacés. Cette action est irréversible.")}',
      oui: quoi === 'theme' ? '${T("Réinitialiser les couleurs")}' : '${T("Tout réinitialiser")}' }).then(function(ok){
    if (!ok) return;
    occuper(true);
    dire('${T("Remise à zéro…")}');
    appeler('config:marque:reinit', [quoi]).then(function(r){
      occuper(false);
      if (r && r.ok) {
        if (quoi === 'logos') ENATTENTE = {};
        poserGarde(r, quoi === 'theme' ? ['marque', 'clientLogin'] : ['clientLogin', 'loginTheme']);
        dessiner();
        dire(quoi === 'theme' ? '${T("Couleurs de connexion réinitialisées.")}' : '${T("Marque et logos réinitialisés.")}', 'bon');
      } else dire(expliquer(r), 'err');
    });
    });
  };

  function charger(){
    dire('${T("Lecture…")}');
    appeler('config:marque:donnees').then(function(r){
      if (!r || !r.ok) {
        ongl.innerHTML = '';
        corps.innerHTML = '<div class="carte pleine"><div class="vide m-' + ((r && r.motif) || 'echec') + '">' + expliquer(r) + '</div></div>';
        dire(expliquer(r), 'err');
        return;
      }
      D = r;
      RO = !r.peutModifier;
      dessiner();
      dire('');
    });
  }

  charger();
})();
</script></body></html>`;
}

module.exports = { pageMarque };
