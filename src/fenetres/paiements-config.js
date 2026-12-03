'use strict';

/*
 * FENÊTRE « CONFIGURATION DES PAIEMENTS » — NATIVE (Configuration, palier 5)
 * =============================================================================
 * Les identifiants Square, le choix de l'environnement, et les modes de paiement
 * offerts à la caisse.
 *
 * ⚠⚠ LE JETON D'ACCÈS N'ARRIVE JAMAIS ICI. Le cœur ne rend que son EXISTENCE et
 * ses quatre derniers caractères. Conséquence directe, et elle est visible à
 * l'écran : un champ « jeton » laissé VIDE veut dire « garde celui qui est
 * enregistré », jamais « efface-le ». Sans cette règle, ouvrir la fenêtre et
 * changer une option effacerait le jeton de production.
 *
 * ⚠ AUCUNE RÈGLE ICI. Le refus d'un environnement incomplet (jeton, application
 * et emplacement) vit au cœur : c'est lui qui empêche des paiements de test de
 * partir vers l'emplacement réel de la boutique.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, CSS_JOUR, ICO, TETE } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('paiements-config');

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
.tete .env{font-size:.72rem;margin-left:auto;border-radius:99px;padding:.12rem .6rem;font-weight:700}
.tete .env.prod{background:rgba(248,113,113,.16);color:var(--tx-err2);border:1px solid rgba(248,113,113,.45)}
.tete .env.bac{background:rgba(250,204,21,.14);color:var(--tx-jaune);border:1px solid rgba(250,204,21,.4)}
.ro{flex:0 0 auto;margin:.7rem 1.05rem 0;border:1px solid rgba(240,180,80,.35);
  background:rgba(200,140,40,.1);color:var(--tx-or2);border-radius:9px;
  padding:.5rem .7rem;font-size:.78rem}
.corps{flex:1 1 auto;min-height:0;padding:.9rem 1.05rem;overflow:hidden;
  display:flex;flex-direction:column;gap:1rem}
/* ⚠ LES CARTES D UNE MEME RANGEE SE TERMINENT A LA MEME HAUTEUR (2026-08-10,
   capture a l appui). Avec << align-items:start >>, chacune prenait sa hauteur
   naturelle et la rangee finissait en escalier. On laisse donc l etirement par
   defaut, et les contenus restent en haut de leur carte. */
.rangee{display:grid;grid-template-columns:repeat(auto-fit,minmax(28rem,1fr));gap:1rem}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;
  padding:1rem 1.1rem;min-width:0}
.carte h2{margin:0 0 .2rem;font:700 .78rem/1.2 system-ui;text-transform:uppercase;
  letter-spacing:.06em;color:var(--tx2)}
.carte .sous{margin:0 0 .9rem;font-size:.78rem;color:var(--tx3)}
.ch{margin:0 0 .8rem}
.ch label{display:block;margin-bottom:.25rem;font-size:.78rem;color:var(--tx2)}
.ch .aide{font-size:.72rem;color:var(--tx3);margin-top:.2rem}
.ch input{width:100%;font:inherit;font-family:ui-monospace,Consolas,monospace;font-size:.84rem;
  color:var(--tx);background:var(--f-champ);border:1px solid var(--v12);border-radius:8px;padding:.42rem .55rem}
.ch input:focus{outline:none;border-color:var(--or)}
.ch input:disabled{opacity:.55}
.modes{display:flex;gap:1.2rem;margin:0 0 .9rem;flex-wrap:wrap}
.modes label{display:flex;align-items:center;gap:.4rem;font-size:.84rem;cursor:pointer;
  -webkit-user-select:none;user-select:none}
.modes input{accent-color:var(--or);cursor:pointer}
.bascule{display:flex;align-items:flex-start;gap:.6rem;font-size:.85rem;cursor:pointer;
  margin:0 0 .7rem;-webkit-user-select:none;user-select:none}
.bascule input{width:1.05rem;height:1.05rem;accent-color:var(--or);cursor:pointer;margin-top:.15rem;flex:0 0 auto}
.bascule .d{font-size:.76rem;color:var(--tx3);display:block;margin-top:.1rem}
.note{border-radius:9px;padding:.5rem .7rem;font-size:.78rem;margin:0 0 .8rem;
  border:1px solid rgba(120,160,220,.28);background:rgba(80,120,190,.1);color:#bcd2f0}
.note.garde{border-color:rgba(240,180,80,.35);background:rgba(200,140,40,.1);color:var(--tx-or2)}
.jeton{font-size:.76rem;color:var(--tx2);margin-top:.35rem;display:flex;align-items:center;gap:.45rem;flex-wrap:wrap}
.jeton b{color:var(--tx-ok)}
.jeton.non b{color:var(--tx-jaune)}
.tarifs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.5rem}   /* une ligne : la carte partage sa rangée avec la maintenance (2026-11-23) */
/* Fenetre basse (detachee, 2026-10-12 : 14 px de trop). */
@media (max-height:820px){.tarifs{gap:.4rem}.tarifs>*{padding-top:.4rem!important;padding-bottom:.4rem!important}.corps .aide,.corps .sous{margin-bottom:.15rem!important}}
.tarif{background:var(--f-pill);border:1px solid var(--v07);border-radius:9px;padding:.55rem .7rem}
.tarif .t{font-size:.76rem;font-weight:700}
.tarif .r{font-size:.95rem;font-weight:700;color:var(--tx);margin:.1rem 0}
.tarif .n{font-size:.7rem;color:var(--tx3)}
.res{font-size:.8rem;margin-top:.6rem;line-height:1.6}
.res.bon{color:var(--tx-ok)}.res.err{color:var(--tx-err)}.res.att{color:var(--tx-jaune)}
.res .id{font-family:ui-monospace,Consolas,monospace;font-size:.74rem;color:var(--tx2)}
.gestes{display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.9rem}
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
.vide{padding:1rem .6rem;text-align:center;color:var(--tx2);font-size:.82rem}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

function pagePaiementsConfig() {
  return `${TETE()}
<title>${T("Configuration des paiements — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.payments}</span><h1>${T("Configuration des paiements")}</h1>
  <span class="env" id="env" hidden></span></div>
<div class="ro" id="ro" hidden>${T("Lecture seule : vous pouvez consulter les réglages, pas les modifier.")}</div>
<div class="corps" id="corps"><div class="carte"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div></div>
<div class="pied"><span class="msg" id="msg"></span>
  <button id="b-tester">${T("Tester la connexion")}</button>
  <button class="prim" id="b-save" disabled>${T("Enregistrer les identifiants")}</button></div>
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
  var envEl = document.getElementById('env');
  var bsave = document.getElementById('b-save');
  var btest = document.getElementById('b-tester');
  var D = null, RO = false, OCCUPE = false;
  // Le mode AFFICHE, qui n est pas encore le mode ENREGISTRE : il ne le devient
  // qu a << Enregistrer >>. Basculer une case ne doit pas activer la production.
  var MODE = 'sandbox';
  var TEST = null;

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne donne pas accès aux paiements.")}',
    lecture_seule:      '${T("Votre rôle est en lecture seule : les paiements ne peuvent pas être modifiés.")}',
    sans_jeton:         '${T("Entrez d’abord un jeton d’accès, puis enregistrez.")}',
    jeton_masque:       '${T("Rien n’a été enregistré : la clé contient un caractère qui n’existe pas dans une clé Square, souvent le masque ●●●● du tableau de bord Square. Cliquez « Show » à côté du jeton, copiez-le, puis recollez-le ici.")}',
    api:                '${T("Square a refusé la connexion.")}',
    rien_a_ecrire:      '${T("Aucun changement à enregistrer.")}',
    indisponible:       '${T("Le module de paiement n’est pas prêt dans la fenêtre principale.")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    nuage:              '${T("L’enregistrement dans le nuage a échoué. Réessayez.")}',
    echec:              '${T("L’opération a échoué.")}'
  };
  function expliquer(r){
    var m = r && r.motif;
    if (m === 'incomplet') return r.message || '${T("Environnement incomplet.")}';
    return (MOTIFS[m] || ('${T("Erreur inattendue (")}' + esc(m || '?') + ').'))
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

  var TARIFS = [
    /* Les taux et les montants mis en forme dans la langue du poste (2026-10-25,
       audit) : ecrits en dur, l anglais lisait << 2,8 % + 0,30 $ >>. */
    ['${T("En ligne (carte)")}', szNombre(2.8) + ' % + ' + szArgent(0.30), '${T("Par transaction web")}'],
    ['${T("En personne (lecteur)")}', szNombre(2.65) + ' %', '${T("Glissement, puce, sans contact")}'],
    ['${T("Saisie manuelle")}', szNombre(3.5) + ' % + ' + szArgent(0.15), '${T("Numéro entré à la main")}'],
    ['${T("Virement ACH")}', szNombre(1) + ' % (${T("max.")} ' + szArgent(10) + ')', '${T("Transfert bancaire")}']
  ];

  /* ⚠ UN ENREGISTREMENT NE REDESSINE PLUS L AUTRE CARTE PAR-DESSUS SA SAISIE
     (2026-10-25, audit). << D = r; dessiner(); >> reconstruisait les deux cartes :
     enregistrer les modes de paiement effacait un jeton tape, et l inverse. On
     lit les champs de l autre carte avant, et on les repose apres. */
  var IDS_IDENT = ['f-app', 'f-loc', 'f-jeton'];
  var IDS_OPTIONS = ['o-heb', 'o-after', 'o-apple', 'o-google', 'o-express'];
  function lireChamps(ids){
    var o = {};
    ids.forEach(function(id){ var e = document.getElementById(id); if (e) o[id] = (e.type === 'checkbox') ? e.checked : e.value; });
    return o;
  }
  function reposerChamps(o){
    Object.keys(o || {}).forEach(function(id){
      var e = document.getElementById(id); if (!e) return;
      if (e.type === 'checkbox') e.checked = !!o[id]; else e.value = o[id];
    });
  }

  function envDe(m){ return (D && D[m]) || { appId: '', locId: '', jeton: { defini: false, fin: '' } }; }

  function dessiner(){
    var av = document.getElementById('ro');
    if (av) av.hidden = !RO;
    var d = D || {};
    envEl.hidden = false;
    envEl.className = 'env ' + (d.mode === 'production' ? 'prod' : 'bac');
    envEl.textContent = d.mode === 'production' ? '${T("Production — paiements réels")}' : '${T("Bac à sable — paiements de test")}';

    var e = envDe(MODE);
    var h = [];
    h.push('<div class="rangee">');

    // ── Identifiants ───────────────────────────────────────────────────────
    h.push('<div class="carte"><h2>${T("Identifiants Square")}</h2>');
    h.push('<p class="sous">${T("Chaque environnement garde ses propres identifiants. Le mode enregistré ")}'
      + '${T("ne change qu’au moment où vous enregistrez.")}</p>');
    h.push('<div class="modes">'
      + '<label><input type="radio" name="mode" value="sandbox"' + (MODE !== 'production' ? ' checked' : '')
      + (RO ? ' disabled' : '') + '> ${T("Bac à sable — test")}</label>'
      + '<label><input type="radio" name="mode" value="production"' + (MODE === 'production' ? ' checked' : '')
      + (RO ? ' disabled' : '') + '> ${T("Production — réel")}</label></div>');
    if (MODE === 'production') {
      h.push('<div class="note garde">${T("Environnement de production : les paiements sont réels et les ")}'
        + '${T("cartes sont débitées.")}</div>');
    }
    h.push('<div class="ch"><label>${T("Identifiant d’application")}</label>'
      + '<input id="f-app" type="text" aria-label="${T("Identifiant d’application")}" value="' + esc(e.appId) + '" placeholder="sq0idp-…"'
      + (RO ? ' disabled' : '') + '>'
      + '<div class="aide">${T("Tableau de bord développeur, section Credentials.")}</div></div>');
    h.push('<div class="ch"><label>${T("Jeton d’accès")}</label>'
      + '<input id="f-jeton" type="password" aria-label="${T("Jeton d’accès")}" value="" placeholder="' + (e.jeton.defini ? '${T("inchangé")}' : 'EAAAl…')
      + '" autocomplete="off"' + (RO ? ' disabled' : '') + '>'
      + '<div class="jeton' + (e.jeton.defini ? '' : ' non') + '">'
      + (e.jeton.defini
          ? '<span class="rf-pill vert">${T("Jeton enregistré")}</span><span class="rf-code">…' + esc(e.jeton.fin) + '</span>'
          : '<span class="rf-pill ambre">${T("Aucun jeton enregistré")}</span><span>${T("pour cet environnement")}</span>')
      + '</div></div>');
    h.push('<div class="ch"><label>${T("Identifiant d’emplacement")}</label>'
      + '<input id="f-loc" type="text" aria-label="${T("Identifiant d’emplacement")}" value="' + esc(e.locId) + '" placeholder="L…"'
      + (RO ? ' disabled' : '') + '>'
      + '<div class="aide">${T("Testez la connexion pour voir vos emplacements.")}</div></div>');
    h.push('<div class="res" id="res"></div>');
    h.push('</div>');

    // ── Où la cliente saisit sa carte ──────────────────────────────────────
    h.push('<div class="carte"><h2>${T("Où le client saisit sa carte")}</h2>');
    h.push('');
    h.push('<label class="bascule"><input type="checkbox" id="o-heb"' + (d.hebergee ? ' checked' : '')
      + (RO ? ' disabled' : '') + '><span><strong>${T("Payer sur la page sécurisée de Square")}</strong>'
      + '<span class="d">${T("Le client est dirigé vers Square, paie, puis revient sur un écran d’attente. ")}'
      + '${T("Aucun numéro de carte ne passe par notre site.")}</span></span></label>');
    h.push('');
    if (d.mode !== 'production') {
      h.push('');
    }
    h.push('<h2 style="margin-top:1.1rem">${T("Modes de paiement à la caisse")}</h2>');
    h.push('<label class="bascule"><input type="checkbox" id="o-after"' + (d.afterpay ? ' checked' : '')
      + (RO ? ' disabled' : '') + '><span><strong>Afterpay</strong>'
      + '<span class="d">${T("À activer d’abord dans le tableau de bord Square.")}</span></span></label>');
    h.push('<label class="bascule"><input type="checkbox" id="o-apple"' + (d.applepay ? ' checked' : '')
      + (RO ? ' disabled' : '') + '><span><strong>${T("Apple Pay")}</strong>'
      + '<span class="d">${T("Visible seulement dans Safari, sur un appareil compatible.")}</span></span></label>');
    /* GOOGLE PAY (2026-10-07, sa demande) : meme jeton Square, a la caisse et en express. */
    h.push('<label class="bascule"><input type="checkbox" id="o-google"' + (d.googlepay ? ' checked' : '')
      + (RO ? ' disabled' : '') + '><span><strong>${T("Google Pay")}</strong>'
      + '<span class="d">${T("Visible dans Chrome et sur Android, avec une carte enregistrée dans un compte Google.")}</span></span></label>');
    h.push('<label class="bascule"><input type="checkbox" id="o-express"' + (d.express ? ' checked' : '')
      + (RO ? ' disabled' : '') + '><span><strong>${T("Paiement express sur la fiche et le panier")}</strong>'
      /* 2026-10-07 : « ne fait rien sur le site » — c est un bouton APPLE PAY, et il ne
         parait que sur iPhone ou iPad (ecran de 1024 px ou moins, Safari, carte dans
         Wallet) et si Apple Pay ci-dessus est active. La phrase le dit desormais. */
      + '<span class="d">${T("Des boutons Apple Pay et Google Pay sur la fiche produit et le panier, pour ceux activés ci-dessus. Apple Pay ne paraît que sur iPhone ou iPad (Safari, carte dans Wallet) ; Google Pay dans Chrome et sur Android.")}</span></span></label>');
    h.push('<div class="gestes"><button class="prim" id="b-options"' + (RO ? ' disabled' : '')
      + '>${T("Enregistrer les modes de paiement")}</button></div>');
    h.push('</div>');
    h.push('</div>');

    // ── Maintenance de la boutique (2026-11-23) — sa propre carte, redessinée seule ─────────────────────
    h.push('<div class="rangee"><div class="carte" id="maint"></div>');

    // ── Tarifs (informatif) ────────────────────────────────────────────────
    h.push('<div class="carte"><h2>${T("Tarifs Square — Canada")} <span style="font-weight:500;text-transform:none;letter-spacing:0;color:var(--tx3)">· squareup.com/ca</span></h2><div class="tarifs">');
    TARIFS.forEach(function(t){
      h.push('<div class="tarif"><div class="t">' + esc(t[0]) + '</div><div class="r">' + esc(t[1])
        + '</div><div class="n">' + esc(t[2]) + '</div></div>');
    });
    h.push('</div></div></div>');

    corps.innerHTML = h.join('');
    dessinerMaint();
    brancher();
    montrerTest();
    bsave.disabled = RO || OCCUPE;
  }

  function brancher(){
    var r = corps.querySelectorAll('input[name="mode"]');
    for (var i = 0; i < r.length; i++) r[i].onchange = surMode;
    var bo = document.getElementById('b-options');
    if (bo) bo.onclick = enregistrerOptions;
  }

  function surMode(e){
    if (RO) return;
    MODE = e.currentTarget.value === 'production' ? 'production' : 'sandbox';
    TEST = null;
    var gO = lireChamps(IDS_OPTIONS);
    dessiner();
    reposerChamps(gO);
    var en = envDe(MODE);
    /* ⚠⚠ LA PHRASE ENTIERE, PAS LE MOT SEUL. Ecrit
       << (MODE === 'production' ? 'production' : 'bac à sable') >>, le meme mot
       servait DEUX FOIS : une fois comme valeur comparee, une fois comme texte
       affiche. Une cle << production >> se serait posee sur les deux, et c est
       la COMPARAISON qui serait partie en anglais — le mode se serait choisi
       tout seul. Ici chaque phrase est complete, et la comparaison reste nue. */
    dire(en.jeton.defini
      ? (MODE === 'production'
          ? '${T("Identifiants du mode production rechargés. Enregistrez pour l’activer.")}'
          : '${T("Identifiants du mode bac à sable rechargés. Enregistrez pour l’activer.")}')
      : '${T("Aucun identifiant mémorisé pour ce mode. Saisissez-les, puis enregistrez.")}',
      en.jeton.defini ? 'att' : 'err');
  }

  function montrerTest(){
    var el = document.getElementById('res');
    if (!el || !TEST) return;
    if (TEST.ok) {
      el.className = 'res bon';
      /* ⚠ Le singulier et le pluriel, chacun entier. */
      el.innerHTML = '${T("Connexion réussie — ")}' + TEST.emplacements.length
        + (TEST.emplacements.length > 1 ? '${T(" emplacements :")}<br>' : '${T(" emplacement :")}<br>')
        + TEST.emplacements.map(function(l){
            return '<strong>' + esc(l.nom) + '</strong> <span class="id">' + esc(l.id) + '</span>'; }).join('<br>');
    } else {
      el.className = 'res ' + (TEST.motif === 'sans_jeton' ? 'att' : 'err');
      el.textContent = expliquer(TEST);
    }
  }

  function occuper(o){
    OCCUPE = o;
    bsave.disabled = o || RO;
    btest.disabled = o;
    var bo = document.getElementById('b-options');
    if (bo) bo.disabled = o || RO;
  }

  function enregistrer(){
    if (RO || OCCUPE) return;
    var v = function(id){ var e = document.getElementById(id); return e ? e.value : ''; };
    occuper(true); dire('${T("Enregistrement…")}');
    appeler('config:paiements:ecrire', [{ mode: MODE, appId: v('f-app'), locId: v('f-loc'), jeton: v('f-jeton') }])
      .then(function(r){
        occuper(false);
        if (r && r.ok) {
          var gO = lireChamps(IDS_OPTIONS);
          D = r; RO = !r.peutModifier; MODE = r.mode; TEST = null;
          dessiner();
          reposerChamps(gO);
          /* ⚠ Meme raison qu au-dessus : la phrase entiere, la comparaison nue. */
          dire(r.mode === 'production'
            ? '${T("Identifiants enregistrés — environnement production.")}'
            : '${T("Identifiants enregistrés — environnement bac à sable.")}', 'bon');
        } else dire(expliquer(r), 'err');
      });
  }
  bsave.onclick = enregistrer;

  function enregistrerOptions(){
    if (RO || OCCUPE) return;
    var c = function(id){ var e = document.getElementById(id); return !!(e && e.checked); };
    occuper(true); dire('${T("Enregistrement…")}');
    appeler('config:paiements:options', [{ hebergee: c('o-heb'), afterpay: c('o-after'),
      applepay: c('o-apple'), googlepay: c('o-google'), express: c('o-express') }]).then(function(r){
      occuper(false);
      if (r && r.ok) { var gI = lireChamps(IDS_IDENT); D = r; RO = !r.peutModifier; dessiner(); reposerChamps(gI); dire('${T("Modes de paiement enregistrés.")}', 'bon'); }
      else dire(expliquer(r), 'err');
    });
  }

  btest.onclick = function(){
    if (OCCUPE) return;
    /* ⚠ (2026-10-25, audit) LE TEST EPROUVE LES IDENTIFIANTS ENREGISTRES, du mode
       enregistre — pas ceux de l ecran. Un << Connexion reussie >> sur un autre
       environnement que celui affiche tromperait : on demande d enregistrer d abord. */
    var en0 = envDe(MODE), vu = lireChamps(IDS_IDENT);
    if (D && (MODE !== (D.mode === 'production' ? 'production' : 'sandbox') || (vu['f-app'] || '') !== (en0.appId || '') || (vu['f-loc'] || '') !== (en0.locId || '') || (vu['f-jeton'] || ''))) {
      dire('${T("Enregistrez d’abord : le test éprouve les identifiants enregistrés, pas ceux affichés.")}', 'att');
      return;
    }
    occuper(true); dire('${T("Connexion à Square…")}');
    appeler('config:paiements:tester').then(function(r){
      occuper(false);
      TEST = r;
      montrerTest();
      dire(r && r.ok ? '${T("Connexion réussie.")}' : expliquer(r), r && r.ok ? 'bon' : 'err');
    });
  };

  /* ══ LA MAINTENANCE DE LA BOUTIQUE (2026-11-23, sa demande) ══════════════════════════════════════════════
     Pendant la maintenance, le SERVEUR refuse tout paiement EN LIGNE des clientes (caisse, paiement hébergé,
     cartes-cadeaux en ligne, encan, boîte de style) ; le comptoir et les remboursements restent permis. Un avis
     planifié s'affiche sur le site avant ; la maintenance s'active seule au début et se lève seule à la fin.
     ⚠ À ne pas confondre avec l'usage exclusif de l'administration. Cette carte se redessine seule (#maint) :
     les saisies des cartes voisines ne sont pas touchées. */
  var MT = null;
  function versLocal(iso){ if (!iso) return ''; var d = new Date(iso); if (isNaN(d)) return '';
    var z = function(n){ return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + 'T' + z(d.getHours()) + ':' + z(d.getMinutes()); }
  function versIso(v){ if (!v) return ''; var d = new Date(v); return isNaN(d) ? '' : d.toISOString(); }
  function quandLisible(iso){ var d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
  /* ⚠ COMPACTE (2026-11-23) : la fenêtre n'a pas de glissière (sa règle) et le contrôle « contrastes » l’a mesuré — les dates
     sortaient sous le bas à 1400 × 833. La carte montre l'état et les deux gestes immédiats ; la planification (dates et
     messages) s'ouvre dans une boîte. */
  function dessinerMaint(){
    var el = document.getElementById('maint'); if (!el) return;
    var m = MT || {};
    var etat = m.maintenance ? '<span class="rf-pill ambre">${T("Maintenance EN COURS — paiements en ligne suspendus")}</span>'
      : (m.avis ? '<span class="rf-pill ambre">${T("Avis affiché sur le site")}</span>'
      : (m.debut ? '<span class="rf-pill vert">${T("Planifiée")}</span>' : '<span class="rf-pill vert">${T("Boutique ouverte")}</span>'));
    var quand = m.maintenance && m.fin ? '${T("Levée automatique :")} ' + esc(quandLisible(m.fin))
      : (m.debut ? '${T("Activation automatique :")} ' + esc(quandLisible(m.debut)) + (m.fin ? ' → ' + esc(quandLisible(m.fin)) : '') : '');
    var dis = RO ? ' disabled' : '';
    el.innerHTML = '<h2>${T("Maintenance de la boutique")}</h2>'
      + '<p class="sous">${T("Aucun paiement en ligne pendant la maintenance ; le comptoir et les remboursements restent permis.")}</p>'
      + '<div class="ch">' + etat + (quand ? ' <span class="aide">' + quand + '</span>' : '') + '</div>'
      + '<div class="gestes" style="justify-content:flex-start;flex-wrap:wrap">'
      + '<label class="bascule" style="margin:0 auto 0 0"><input type="checkbox" id="m-man"' + (m.manuel ? ' checked' : '') + dis + '><span><strong>${T("Activer maintenant")}</strong></span></label>'
      + ((m.maintenance || m.debut) ? '<button id="m-lever"' + dis + '>${T("Lever maintenant")}</button>' : '')
      + '<button class="prim" id="m-plan"' + dis + '>${T("Planifier…")}</button></div>';
    var man = document.getElementById('m-man'), lv = document.getElementById('m-lever'), pl = document.getElementById('m-plan');
    if (man) man.onchange = function(){ ecrireMaint({ manuel: man.checked, avisDes: m.avisDes || '', debut: m.debut || '', fin: m.fin || '', message: m.message || '', messageAvis: m.messageAvis || '' }, man); };
    if (lv) lv.onclick = function(){ ecrireMaint({ manuel: false, debut: '', fin: '', avisDes: '', message: m.message || '', messageAvis: m.messageAvis || '' }, null, true); };
    // (2026-11-28) la planification dans une vraie fenetre de l application (szBoite) ; sans pont, ici comme avant
    if (pl) pl.onclick = function(){ szBoite('planif', null, ouvrirPlanif).then(function(r){ if (r) chargerMaint(); }); };
  }
  function ouvrirPlanif(){
    var m = MT || {};
    var v = document.createElement('div');
    v.className = 'voile';
    v.setAttribute('style', 'position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:rgba(5,8,14,.55)');
    v.innerHTML = '<div class="boite" role="dialog" aria-modal="true" aria-label="${T("Planifier une maintenance")}" style="width:min(46rem,94vw);border-radius:14px;padding:1.1rem 1.2rem;border:1px solid var(--v12)">'
      + '<h3>${T("Planifier une maintenance")}</h3>'
      + '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.8rem">'
      + '<div class="ch"><label>${T("Afficher l’avis à partir du")}</label><input type="datetime-local" id="m-avis" value="' + esc(versLocal(m.avisDes)) + '"></div>'
      + '<div class="ch"><label>${T("Début (activation automatique)")}</label><input type="datetime-local" id="m-deb" value="' + esc(versLocal(m.debut)) + '"></div>'
      + '<div class="ch"><label>${T("Fin (levée automatique)")}</label><input type="datetime-local" id="m-fin" value="' + esc(versLocal(m.fin)) + '"></div></div>'
      + '<div class="ch"><label>${T("Message de l’avis (facultatif)")}</label><input type="text" id="m-txa" maxlength="300" value="' + esc(m.messageAvis || '') + '" placeholder="${T("Par défaut : la date, les heures, et « les paiements en ligne seront suspendus »")}"></div>'
      + '<div class="ch"><label>${T("Message pendant la maintenance (facultatif)")}</label><input type="text" id="m-txm" maxlength="300" value="' + esc(m.message || '') + '" placeholder="${T("Par défaut : « paiements en ligne suspendus jusqu’au … »")}"></div>'
      + '<div class="pied-boite gestes"><button id="m-x">${T("Annuler")}</button><button class="prim" id="m-ok">${T("Enregistrer la maintenance")}</button></div></div>';
    document.body.appendChild(v);
    var fermer = function(){ document.removeEventListener('keydown', clav, true); v.remove(); };
    var clav = function(ev){ if (ev.key === 'Escape') { ev.preventDefault(); fermer(); } };
    document.addEventListener('keydown', clav, true);
    v.addEventListener('click', function(ev){ if (ev.target === v) fermer(); });
    document.getElementById('m-x').onclick = fermer;
    document.getElementById('m-ok').onclick = function(){
      var val = function(id){ var e = document.getElementById(id); return e ? e.value : ''; };
      var r = { manuel: !!m.manuel, avisDes: versIso(val('m-avis')), debut: versIso(val('m-deb')), fin: versIso(val('m-fin')), message: val('m-txm'), messageAvis: val('m-txa') };
      if (r.debut && !r.fin) { dire('${T("Indiquez aussi la fin : la maintenance planifiée se lève seule à l’heure prévue.")}', 'att'); return; }
      ecrireMaint(r, null, false, fermer);
    };
    try { document.getElementById('m-avis').focus(); } catch (e) {}
  }
  /* r : les réglages complets ; case : l'interrupteur à remettre si on renonce ; lever : levée ; ok : rappel au succès. */
  function ecrireMaint(r, caseMan, lever, ok){
    if (RO) return;
    var go = function(){
      dire('${T("Enregistrement…")}');
      appeler('config:boutique:maintEcrire', [r]).then(function(x){
        if (!x || !x.ok) {
          var M = { fin_avant_debut: '${T("La fin doit suivre le début.")}', avis_apres_debut: '${T("L’avis doit commencer avant la maintenance.")}' };
          if (caseMan) caseMan.checked = !caseMan.checked;
          dire(M[x && x.motif] || expliquer(x), 'err'); return;
        }
        MT = x; dessinerMaint(); if (ok) ok();
        dire(lever ? '${T("Maintenance levée : la boutique accepte de nouveau les paiements en ligne.")}'
          : (x.maintenance ? '${T("Maintenance ACTIVE : les paiements en ligne sont suspendus.")}' : '${T("Maintenance enregistrée.")}'), x.maintenance ? 'att' : 'bon');
      });
    };
    if (!lever && r.manuel && !(MT && MT.manuel)) {
      szConfirmer({ danger: true, titre: '${T("Activer la maintenance maintenant")}', texte: '${T("Aucun client ne pourra payer en ligne tant que vous ne la lèverez pas. Le bandeau s’affiche sur le site.")}', oui: '${T("Activer")}' })
        .then(function(oui){ if (oui) go(); else if (caseMan) caseMan.checked = false; });
      return;
    }
    go();
  }
  function chargerMaint(){
    appeler('config:boutique:maint').then(function(x){ MT = (x && x.ok) ? x : { erreur: true }; dessinerMaint(); if (x && x.ok) szBoiteSiDemandee({ planif: ouvrirPlanif }); });
  }

  function charger(){
    dire('${T("Lecture…")}');
    appeler('config:paiements:donnees').then(function(r){
      if (!r || !r.ok) {
        corps.innerHTML = '<div class="carte"><div class="vide m-' + ((r && r.motif) || 'echec') + '">' + expliquer(r) + '</div></div>';
        dire(expliquer(r), 'err');
        return;
      }
      D = r;
      RO = !r.peutModifier;
      MODE = r.mode === 'production' ? 'production' : 'sandbox';
      dessiner();
      dire('');
      chargerMaint();
    });
  }

  charger();
})();
</script></body></html>`;
}

module.exports = { pagePaiementsConfig };
