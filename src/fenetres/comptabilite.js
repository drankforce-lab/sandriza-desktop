'use strict';

/*
 * FENÊTRE « RAPPORTS ET BUDGET » — NATIVE (#116, phase 1)
 * =============================================================================
 * Sa demande du 2026-09-14 : « un outil de génération de rapports efficace qui
 * peut me donner des résultats pour les années demandées, la possibilité de
 * consulter les données des années précédentes, et la possibilité de créer une
 * gestion budgétaire pour l'entreprise ».
 *
 * TROIS ONGLETS, UN PAR PHRASE DE SA DEMANDE :
 *   · Résultats — l'état des résultats d'un exercice, mois par mois ;
 *   · Comparer  — plusieurs exercices côte à côte, avec les variations ;
 *   · Budget    — le prévu par poste, et l'écart contre le réel.
 *
 * ⚠⚠ CETTE FENÊTRE NE CALCULE RIEN. Pas une addition, pas un pourcentage. Tout
 * vient de `Compta` (assets/js/compta.js), par l'op `compta:donnees`, et y est
 * éprouvé au cent près par `tools/check/banc-compta.js`. La raison est concrète
 * et déjà payée : quatorze endroits du site recopiaient la même formule de
 * rabais et la comptaient tous DEUX FOIS. Un quinzième ici n'aurait fait
 * qu'agrandir le problème. La fenêtre affiche.
 *
 * ⚠⚠ ELLE DIT CE QU'ELLE IGNORE, ET CE N'EST PAS UNE POLITESSE. Ces chiffres se
 * calculent sur ce que le SITE enregistre : un apport du propriétaire, un prêt,
 * un amortissement, une paie hors dépenses ou un ajustement du comptable n'y
 * sont pas. Un rapport muet sur ses trous se lit comme un rapport complet — et
 * un résultat net qu'on croit exact oriente de vraies décisions. La mention est
 * portée par le RAPPORT lui-même (champ << limite >>), pas écrite en dur ici :
 * ainsi elle ne peut pas être oubliée à l'écran le jour où quelqu'un remanie
 * cette fenêtre.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit. Cinq fois que ça casse
 * une fenêtre dans ce projet.
 */

const { JS_ACTIVITE, JS_DIRE, JS_TUILES, CSS_JOUR, ICO, TETE, LIEU, SEP_DEC } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la langue du
   poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur enregistrable
   (voir src/langue/index.js). Les LIBELLÉS DES POSTES, eux, viennent du site
   avec les chiffres : les recopier ici ferait deux listes qui divergeraient. */
const T = require('../langue').tr('comptabilite');
const LANGUE = require('../langue');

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
.tete h1{margin:0;font:700 .95rem/1.2 system-ui}
.tete .ico{display:inline-flex;width:19px;height:19px;color:var(--or,var(--or))}
.tete .ico svg{width:100%;height:100%}
/* 2026-10-16 : la grammaire de la Comptabilite (CSS_COMPTA du socle). La tete porte les onglets
   segmentes (#onglets), le resume (#sous) et le choix de l exercice (#outils, a droite). */
.tete>.ed-seg{margin-left:.4rem;flex:0 0 auto}
.tete .cx-actions select{height:2.1rem}
.tete .cx-actions .gris{font-size:.76rem}
#corps{overflow-y:auto}
#corps::-webkit-scrollbar{width:8px}
#corps::-webkit-scrollbar-thumb{background:var(--v12);border-radius:8px}
/* Les deux cartes des resultats grandissent jusqu en bas, mais ne retrecissent pas sous leur contenu :
   rien ne se coupe en silence. */
#corps>.cx-deux.rap{flex:1 0 auto;grid-template-columns:minmax(0,.82fr) minmax(0,1.18fr)}
#corps>.cx-deux.rap>.cx-carte{overflow:visible}
select,input,button{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.3rem .55rem;cursor:pointer}
input{cursor:text;text-align:right;font-variant-numeric:tabular-nums;font-size:.78rem}
select:focus,input:focus,button:focus{outline:none;border-color:var(--or)}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.45;cursor:default}
button.prim{background:var(--or);border-color:var(--or);color:#1a1208;font-weight:700}
button.prim:hover:not(:disabled){background:var(--or-clair)}
button.mini{padding:.12rem .42rem;font-size:.74rem}
button.actif{border-color:var(--or);background:rgba(var(--or-rgb),.14)}
/* ── Tableaux ────────────────────────────────────────────────────────────── */
table{width:100%;border-collapse:collapse;font-size:.79rem}
/* ⚠⚠ UN ETAT FINANCIER EST UN DOCUMENT, PAS UNE LISTE (2026-09-29) — la meme
   lecon que le Livre de comptes : la couche commune (CSS_REFONTE) faisait de
   chaque ligne une carte espacee, et l etat des resultats plus les douze mois
   debordaient de 880 px. Ces regles plus precises rendent le tableau serre. */
#corps table{border-collapse:collapse;border-spacing:0}
#corps tbody td{padding:.26rem .35rem;border:0;border-top:1px solid var(--v055);border-radius:0;background:transparent}
#corps tbody tr:hover>td{background:var(--v03);border-color:var(--v055)}
#corps thead th{padding:.22rem .35rem;background:transparent}
.info-bulle{cursor:help;color:var(--tx2);font-weight:400;text-transform:none;letter-spacing:0}
thead th{text-align:left;padding:.22rem .35rem;font-size:.6875rem;text-transform:uppercase;
  letter-spacing:.06em;color:var(--tx3);font-weight:650;border-bottom:1px solid var(--v10)}
thead th.n,tbody td.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
tbody td{padding:.26rem .35rem;border-top:1px solid var(--v055);vertical-align:middle}
/* L etat des resultats en lignes (.cx-etat) : le dernier, le resultat net, en fort et en couleur. */
.cx-etat.tot{font-weight:700}
/* Onze lignes d etat : un peu plus serrees que la grammaire, sinon la vue Resultats depassait de 14 px
   et faisait paraitre une glissiere (banc-debordement, 2026-10-16). */
#corps .cx-etat{padding-top:.3rem;padding-bottom:.3rem}
/* Les sous-totaux arrivent en capitales (« REVENU TOTAL ») : ils se lisent ici en casse de phrase,
   comme l esquisse, sans toucher au libelle. */
.cx-etat.tot>span:first-child,.cx-etat.fort>span:first-child{display:inline-block;text-transform:lowercase}
.cx-etat.tot>span:first-child::first-letter,.cx-etat.fort>span:first-child::first-letter{text-transform:uppercase}
/* Le graphique des douze mois, DANS le tableau : la barre dit le revenu du mois, sans retirer une colonne. */
#corps td.barre{width:16%;min-width:4.5rem;padding-right:.6rem}
#corps td.barre .cx-piste{height:.45rem}
/* Fenetre basse (detachee, 2026-10-12 : 52 px de trop) : les douze mois et l etat des resultats se resserrent. */
@media (max-height:820px){#corps tbody td,tbody td{padding-top:.06rem!important;padding-bottom:.06rem!important}
  #corps .cx-etat{padding-top:.12rem;padding-bottom:.12rem}}
tbody tr:hover td{background:var(--v03)}
tbody tr.tot td{border-top:1px solid var(--v16);font-weight:700}
tbody tr.sous td{color:var(--tx2)}
tbody tr.msans td{color:var(--tx3)}
.bon{color:var(--tx-ok)}.mauvais{color:var(--tx-err)}.gris{color:var(--tx2)}
/* ── L'avertissement : une PASTILLE, et son détail au clic ────────────────── */
.avert{display:flex;flex-direction:column;align-items:flex-start;gap:.45rem}
.avert>summary{cursor:pointer;list-style:none}
.avert>summary::-webkit-details-marker{display:none}
.avert>summary::after{content:"▾";margin-left:.2rem;font-size:.7rem}
.avert[open]>summary::after{content:"▴"}
.avert ul{margin:0;padding:.55rem .8rem .55rem 1.8rem;font-size:.78rem;line-height:1.45;color:var(--tx2);
  border:1px solid var(--sz-bord);border-radius:12px;background:var(--f-carte)}
.avert ul strong{color:var(--tx-att)}
.limite{font-size:.75rem;color:var(--tx2);line-height:1.5;
  border-left:2px solid var(--v16);padding-left:.6rem}
/* ── Le budget ───────────────────────────────────────────────────────────── */
.mois12{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:.25rem;margin-top:.3rem}
.mois12 label{display:block;font-size:.6875rem;color:var(--tx3);text-align:center}
.mois12 input{width:100%;padding:.18rem .2rem;font-size:.7rem}
#corps td.n input{padding:.12rem .45rem;min-height:0;height:auto}
#corps td button.mini{padding:0 .45rem;line-height:1.45;min-height:0;height:auto}
/* EN LECTURE SEULE, UN CHAMP DESACTIVE SE LIT COMME UNE VALEUR (2026-09-29) :
   les boutons d enregistrement disparaissent, mais un champ qui garde son cadre
   invite a taper — et rien ne se passe. Sans cadre ni fond, c est un chiffre. */
td.n input:disabled,.mois12 input:disabled,html.jour td.n input:disabled,html.jour .mois12 input:disabled{
  background:transparent;border-color:transparent;box-shadow:none;color:var(--tx);opacity:1;cursor:default;text-align:right}
.vide{padding:1.3rem .6rem;text-align:center;color:var(--tx2);font-size:.84rem}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;
  padding:.5rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-att)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

/**
 * Page complète de la fenêtre native « Rapports et budget ».
 * `onglet` = 'resultats', 'comparer' ou 'budget' pour ouvrir dessus.
 * ⚠ Sans ce paramètre, le garde-fou ne dessinerait que le premier onglet : il
 * ne simule aucun clic, et les deux autres resteraient dans l'ombre — c'est
 * exactement comme ça qu'un écran entier passe des mois sans être regardé.
 */
function pageComptabilite(onglet) {
  const ok = ['comparer', 'budget', 'ia'];
  const depart = (ok.indexOf(String(onglet || '')) >= 0) ? String(onglet) : 'resultats';
  return `${TETE()}
<title>${T("Rapports et budget — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.mktstats}</span><h1>${T("Rapports et budget")}</h1>
  <div class="ed-seg" id="onglets"></div>
  <span class="cx-resume" id="sous"></span><div class="cx-actions" id="outils"></div></div>
<div class="cx" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}${JS_TUILES('comptabilite')}
  var corps = document.getElementById('corps');
  var elOnglets = document.getElementById('onglets');
  var elOutils = document.getElementById('outils');
  var elSous = document.getElementById('sous');

  var D = null;              /* le rapport, tel que le site le rend */
  var IA = null, IA_OCC = false;   /* (2026-11-22) les coûts d'IA, lus à la première visite de leur onglet */
  var ONGLET = '${depart}';
  var ANNEES = [];           /* les exercices demandes, tries */
  var RO = true;             /* pas de droit d ecriture tant qu on ne l a pas lu */
  var OCCUPE = false;
  var SAISIE = null;         /* le budget en cours d edition : { cle: [12] } */
  var OUVERTS = {};          /* postes dont les douze mois sont deplies */
  var VOIR_VIDES = false;    /* montrer les postes sans budget ni activite */
  /* (7.66.0 du site) Les exercices clos, tels que le SERVEUR les tient : { clotures: { an: { date, par, le } },
     superadmin }. null tant qu on ne les a pas lus — on n affiche alors ni pastille ni bouton. */
  var CLOT = null;

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }
  /* « 0,00 $ » et jamais « −0,00 $ » : un montant nul negatif (livraison
     remboursee quand il n y en a pas) sortait avec son signe (2026-09-29). */
  function argent(n){ var v = Number(n) || 0; return szArgent(v === 0 ? 0 : v); }
  /* Un montant SAISI se relit avec virgule ou point, et SANS les espaces de
     milliers que l affichage y met (« 28 800,00 ») : sans ca, parseFloat
     s arrete au premier espace et lit 28. Pas d expression reguliere ici.
     ⚠ (2026-10-25, audit) EN ANGLAIS, LA VIRGULE EST LE SEPARATEUR DE MILLIERS :
     l affichage rend « 28,800.00 », et la changer en point lisait 28.8 — chaque
     poste de 1 000 $ ou plus etait divise par mille a l enregistrement. La
     virgule n est une decimale qu en francais ; en anglais, on la saute. */
  var DEC = '${SEP_DEC()}';
  function nbLu(t){
    var s = String(t == null ? '' : t), o = '';
    for (var k = 0; k < s.length; k++) {
      var c = s.charCodeAt(k);
      if (c === 32 || c === 160 || c === 8239 || c === 8201) continue;
      var ch = s.charAt(k);
      if (ch === ',') { if (DEC === '.') continue; o += '.'; }
      else o += ch;
    }
    return Math.round((parseFloat(o) || 0) * 100) / 100;
  }
  /* (2026-10-25, audit) Un total reparti sur douze mois GARDE SON TOTAL : onze
     mois a la part arrondie, l ecart d arrondi sur le douzieme (1 000 $ donnait
     12 x 83,33 = 999,96 $). */
  function douzeParts(total){
    var v = Math.round((Number(total) || 0) * 100) / 100;
    var par = Math.round((v / 12) * 100) / 100;
    var t = []; for (var i = 0; i < 11; i++) t.push(par);
    t.push(Math.round((v - 11 * par) * 100) / 100);
    return t;
  }
  function pct(n){
    if (n === null || n === undefined) return '—';
    return (n > 0 ? '+' : '') + String(n).replace('.', '${SEP_DEC()}') + ' %';
  }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne donne pas accès aux rapports comptables.")}',
    indisponible:       '${T("L’administration n’est pas encore chargée dans la fenêtre principale.")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    annee:              '${T("Cette année n’est pas valable.")}',
    saisie:             '${T("Le budget envoyé n’a pas la forme attendue.")}',
    superadmin_requis:  '${T("Réservé à l’administrateur général.")}',
    role_perime:        '${T("Votre rôle a changé depuis la connexion. Reconnectez-vous.")}',
    date_cloture:       '${T("Cette date de clôture n’est pas valable (elle ne peut pas être dans le futur).")}',
    echec:              '${T("L’opération a échoué.")}'
  };
  function expliquer(r){
    var m = r && r.motif;
    var t = MOTIFS[m] || ('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + esc(m || '?') + '.');
    if (r && r.detail) t += ' (' + esc(String(r.detail).slice(0, 150)) + ')';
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

  var MOIS = ['${T("Jan")}','${T("Fév")}','${T("Mar")}','${T("Avr")}','${T("Mai")}','${T("Jun")}',
              '${T("Jul")}','${T("Aoû")}','${T("Sep")}','${T("Oct")}','${T("Nov")}','${T("Déc")}'];

  /* ── LE CHARGEMENT ────────────────────────────────────────────────────────
     ⚠ UNE SEULE PORTE, ET ELLE REND TOUT : les resultats des annees demandees,
     la comparaison, le budget de la derniere annee et ses ecarts. Deux portes
     pour la meme donnee, ce sont deux reponses qui peuvent diverger d un
     rafraichissement a l autre. */
  function charger(){
    if (OCCUPE) return Promise.resolve();
    OCCUPE = true;
    return appeler('compta:donnees', [{ annees: ANNEES }]).then(function(r){
      OCCUPE = false;
      if (!r || !r.ok) { D = null; dessiner(); vide('${T("Rapports indisponibles")}', expliquer(r)); return; }
      D = r;
      RO = !r.peutEcrire;
      ANNEES = (r.annees || []).slice();
      SAISIE = null; OUVERTS = {};
      dessiner();
      chargerClotures();
    });
  }

  /* ── LA CLÔTURE D UN EXERCICE (7.66.0 du site) ─────────────────────────────
     Clore un exercice FIGE ses chiffres : une depense ou une ecriture datee de
     cette periode ne se cree, ne se modifie et ne se supprime plus (le serveur
     refuse, 423). C est le geste qu on fait une fois la declaration remise.
     ⚠ RESERVE AU ADMINISTRATEUR GÉNÉRAL, ET C EST LE SERVEUR QUI LE VERIFIE (role
     courant, relu) : CLOT.superadmin ne sert qu a montrer ou cacher le bouton.
     ⚠ CONFIRMATION FORTE : une boite a part (szConfirmer) qui dit l effet, puis
     l annee a RETAPER — un clic de trop ne ferme pas une annee. */
  function chargerClotures(){
    return appeler('compta:cloturesDonnees', []).then(function(r){
      CLOT = (r && r.ok) ? r : null;
      outils();
    });
  }
  function dateLongue(iso){
    var p = String(iso || '').split('-');
    if (p.length !== 3) return esc(iso);
    return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('${LIEU()}', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  function anneesCloses(){
    var c = (CLOT && CLOT.clotures) || {};
    return Object.keys(c).filter(function(a){ return c[a] && c[a].date; }).sort();
  }
  /* La pastille des exercices clos, et le bouton de l’administrateur général pour l exercice affiche. */
  function outilsCloture(an){
    if (!CLOT) return '';
    var c = CLOT.clotures || {};
    var clos = anneesCloses();
    var h = '';
    if (clos.length) {
      var detail = clos.map(function(a){ return a + ' — ${T("clos au")} ' + dateLongue(c[a].date); }).join(' · ');
      h += '<span class="rf-pill vert" id="clos" title="' + esc(detail) + '">${T("Exercices clos :")} ' + clos.join(', ') + '</span>';
    }
    if (!CLOT.superadmin || ONGLET === 'comparer' || !an) return h;
    if (c[String(an)] && c[String(an)].date) {
      h += '<button class="mini" id="rouvrir">${T("Rouvrir l’exercice")} ' + an + '</button>';
    } else if (an < new Date().getFullYear()) {
      h += '<button class="mini" id="clore">${T("Clôturer l’exercice")}</button>';
    }
    return h;
  }
  /* L annee a retaper, dans une boite a part (memes habits que szConfirmer). Rend true si elle est exacte. */
  function retaperAnnee(an){
    return new Promise(function(resoudre){
      var v = document.createElement('div');
      v.className = 'szc-voile';
      v.innerHTML = '<div class="szc-boite danger" role="dialog" aria-modal="true" aria-labelledby="cl-t">'
        + '<h3 id="cl-t">${T("Clôturer l’exercice")} ' + an + '</h3>'
        + '<p>${T("Pour confirmer, tapez l’année de l’exercice à clore.")}</p>'
        + '<label class="szc-nip"><span>${T("Exercice")}</span><input id="cl-an" type="text" inputmode="numeric" autocomplete="off" maxlength="4" aria-label="${T("Année de l’exercice à clore")}"></label>'
        + '<div class="szc-nip-err" role="alert"></div>'
        + '<div class="szc-pied"><button type="button" class="szc-non">${T("Annuler")}</button>'
        + '<button type="button" class="szc-oui">${T("Clôturer")} ' + an + '</button></div></div>';
      document.body.appendChild(v);
      var champ = v.querySelector('input');
      var fini = function(ok){
        if (v.parentNode) v.parentNode.removeChild(v);
        document.removeEventListener('keydown', clavier, true);
        resoudre(!!ok);
      };
      var valider = function(){
        if (String(champ.value).trim() !== String(an)) {
          v.querySelector('.szc-nip-err').textContent = '${T("L’année tapée ne correspond pas à l’exercice")} ' + an + '.';
          champ.focus(); return;
        }
        fini(true);
      };
      var clavier = function(ev){
        if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); fini(false); }
        else if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); valider(); }
      };
      document.addEventListener('keydown', clavier, true);
      v.addEventListener('mousedown', function(ev){ if (ev.target === v) fini(false); });
      v.querySelector('.szc-non').onclick = function(){ fini(false); };
      v.querySelector('.szc-oui').onclick = valider;
      try { champ.focus(); } catch (e) {}
    });
  }
  function cloreExercice(an){
    if (OCCUPE || !CLOT || !CLOT.superadmin) return;
    var fin = an + '-12-31';
    szConfirmer({ danger: true, titre: '${T("Clôturer l’exercice")} ' + an,
      texte: '${T("Les dépenses et les écritures manuelles datées jusqu’au")} ' + dateLongue(fin)
        + ' ${T("ne pourront plus être ajoutées, modifiées ni supprimées. Faites-le une fois la déclaration remise. Seul un administrateur général peut rouvrir l’exercice, et le geste est inscrit au journal.")}',
      details: [['${T("Exercice")}', String(an)], ['${T("Date de clôture")}', dateLongue(fin)]],
      oui: '${T("Continuer")}' }).then(function(oui){
      if (!oui) return false;
      return retaperAnnee(an);
    }).then(function(ok){
      if (!ok) return;
      OCCUPE = true;
      dire('${T("Clôture en cours…")}', 'att');
      appeler('compta:cloturer', [an, fin, false]).then(function(r){
        OCCUPE = false;
        if (!r || !r.ok) { dire(expliquer(r), 'err'); return; }
        chargerClotures().then(function(){ dire('${T("Exercice")} ' + an + ' ${T("clos au")} ' + dateLongue(fin) + '.', 'bon'); });
      });
    });
  }
  function rouvrirExercice(an){
    if (OCCUPE || !CLOT || !CLOT.superadmin) return;
    szConfirmer({ danger: true, titre: '${T("Rouvrir l’exercice")} ' + an,
      texte: '${T("Les dépenses et les écritures de cet exercice redeviendront modifiables. Le geste est inscrit au journal.")}',
      oui: '${T("Rouvrir l’exercice")} ' + an }).then(function(oui){
      if (!oui) return;
      OCCUPE = true;
      appeler('compta:cloturer', [an, '', true]).then(function(r){
        OCCUPE = false;
        if (!r || !r.ok) { dire(expliquer(r), 'err'); return; }
        chargerClotures().then(function(){ dire('${T("Exercice")} ' + an + ' ${T("rouvert.")}', 'bon'); });
      });
    });
  }

  /* ── LE CHOIX DES EXERCICES ───────────────────────────────────────────────
     ⚠ SUR L ONGLET << COMPARER >>, ON COCHE PLUSIEURS ANNEES ; ailleurs, on en
     choisit UNE. C est la difference entre ses deux phrases : << des resultats
     pour les annees demandees >> et << consulter les donnees des annees
     precedentes >>. Un seul selecteur pour les deux aurait force a choisir
     laquelle des deux demandes on servait. */
  function outils(){
    if (!D) { elOutils.innerHTML = ''; return; }
    var dispo = D.anneesDisponibles || [];
    var h = '';
    if (ONGLET === 'comparer') {
      h += '<span class="gris">${T("Exercices comparés :")}</span>';
      h += dispo.map(function(a){
        var on = ANNEES.indexOf(a) >= 0;
        return '<button class="mini' + (on ? ' actif' : '') + '" data-an="' + a + '">' + a + '</button>';
      }).join('');
    } else {
      var an = ANNEES.length ? ANNEES[ANNEES.length - 1] : (dispo[0] || 0);
      h += '<label for="an" class="gris">${T("Exercice")}</label>'
         + '<select id="an" aria-label="${T("Exercice financier à afficher")}">'
         + dispo.map(function(a){
             return '<option value="' + a + '"' + (a === an ? ' selected' : '') + '>'
                  + '${T("1er janv. au 31 déc.")} ' + a + '</option>';
           }).join('')
         + '</select>';
    }
    h += outilsCloture(ONGLET === 'comparer' ? 0 : (ANNEES.length ? ANNEES[ANNEES.length - 1] : (dispo[0] || 0)));
    if (ONGLET === 'budget' && !RO) {
      h += '<button class="mini" id="egal">${T("Répartir également")}</button>'
         + '<button class="prim" id="enr">${T("Enregistrer le budget")}</button>';
    }
    /* En lecture seule, la raison se dit a la place des boutons absents — une
       pastille dans la barre plutot qu un bloc sous le tableau. */
    if (ONGLET === 'budget' && RO) {
      h += '<span class="rf-pill ambre" title="${T("Lecture seule — votre rôle ne permet pas de poser un budget.")}">${T("Lecture seule")}</span>';
    }
    elOutils.innerHTML = h;

    var sel = document.getElementById('an');
    /* (2026-10-25, audit) Changer d exercice RECHARGE et remet SAISIE a zero : avec
       un budget tape et non enregistre, on demande d abord (et on remet le menu
       sur l exercice affiche si l on renonce). */
    if (sel) sel.onchange = function(){
      var choisi = parseInt(sel.value, 10);
      var avant = ANNEES.length ? ANNEES[ANNEES.length - 1] : choisi;
      if (!saisieModifiee()) { ANNEES = [choisi]; charger(); return; }
      szConfirmer({ prudent: true, titre: '${T("Changer d’exercice")}',
        texte: '${T("Le budget saisi n’est pas enregistré. Changer d’exercice le perdra.")}',
        oui: '${T("Changer sans enregistrer")}' }).then(function(oui){
        if (!oui) { sel.value = String(avant); return; }
        ANNEES = [choisi]; charger();
      });
    };
    Array.prototype.forEach.call(elOutils.querySelectorAll('button[data-an]'), function(b){
      b.onclick = function(){
        var a = parseInt(b.getAttribute('data-an'), 10);
        var i = ANNEES.indexOf(a);
        /* ⚠ ON NE DESELECTIONNE PAS LA DERNIERE : un ecran de comparaison sans
           aucun exercice n a rien a montrer, et le bouton semblerait casse. */
        if (i >= 0) { if (ANNEES.length > 1) ANNEES.splice(i, 1); else { dire('${T("Gardez au moins un exercice.")}', 'att'); return; } }
        else ANNEES.push(a);
        ANNEES.sort(function(x, y){ return x - y; });
        charger();
      };
    });
    var eg = document.getElementById('egal'); if (eg) eg.onclick = repartirEgalement;
    var en = document.getElementById('enr');  if (en) en.onclick = enregistrer;
    var anAff = ANNEES.length ? ANNEES[ANNEES.length - 1] : (dispo[0] || 0);
    var cl = document.getElementById('clore');   if (cl) cl.onclick = function(){ cloreExercice(anAff); };
    var ro = document.getElementById('rouvrir'); if (ro) ro.onclick = function(){ rouvrirExercice(anAff); };
  }

  function onglets(){
    var L = [['resultats', '${T("Résultats")}'], ['comparer', '${T("Comparer")}'], ['budget', '${T("Budget")}'], ['ia', '${T("Coûts d’IA")}']];
    elOnglets.innerHTML = L.map(function(o){
      return '<button data-o="' + o[0] + '" class="' + (ONGLET === o[0] ? 'on' : '') + '">' + o[1] + '</button>';
    }).join('');
    Array.prototype.forEach.call(elOnglets.querySelectorAll('button[data-o]'), function(b){
      b.onclick = function(){
        /* (2026-10-25, audit) On RELIT les champs du budget avant de quitter
           l onglet : sans ca, les montants tapes disparaissaient au retour. */
        ramasser();
        ONGLET = b.getAttribute('data-o');
        /* ⚠ PASSER A << COMPARER >> N AJOUTE PAS D ANNEE TOUT SEUL : on montre ce
           qui est deja choisi. Ajouter d office l annee precedente ferait
           apparaitre des chiffres que personne n a demandes. */
        dessiner();
      };
    });
  }

  /* ── ONGLET 1 : LES RÉSULTATS D UN EXERCICE ───────────────────────────── */
  function vueResultats(){
    var r = D.resultats[D.resultats.length - 1];
    if (!r) return '<div class="vide">${T("Aucun exercice à afficher.")}</div>';
    var h = '';

    /* ⚠ szTuiles(...) ENVELOPPE, il ne remplace rien : le bandeau est ecrit tel
       quel, la piece commune y ajoute le bouton de repli et retient l etat pour
       ce poste (#114). Sans elle, ce bandeau-ci serait le seul des vingt-six a
       ne pas se replier — et une exception qu on ne peut pas expliquer se lit
       comme un oubli. */
    h += szTuiles('<div class="cx-kpis">'
      + tuile('${T("Revenu total")}', argent(r.revenuTotal), '${T("Ventes nettes + livraison, retours déduits")}')
      + tuile('${T("Marge brute")}', argent(r.margeBrute),
              r.margePct === null ? '${T("Aucune vente")}' : (pct(r.margePct) + ' ${T("du revenu")}'))
      + tuile('${T("Charges")}', argent(r.chargesTotal), '${T("Dépenses d’exploitation + frais d’encaissement")}')
      + tuile('${T("Résultat net")}', argent(r.resultatNet), '${T("Avant impôt")}', r.resultatNet >= 0 ? 'ok' : 'err')
      + '</div>');

    h += avertissements(r);

    /* ── L état des résultats, ligne par ligne ───────────────────────────── */
    /* L etat et les douze mois COTE A COTE : empiles, ils depassaient la
       fenetre (sa regle : aucune barre de defilement). */
    h += '<div class="cx-deux rap">';
    /* La LIMITE du rapport (texte fixe) en bulle sur le titre : un paragraphe
       identique a chaque ouverture poussait les tableaux hors de la fenetre. */
    var lim = (D && D.limite) ? '${T("Ces chiffres se calculent sur ce que la boutique enregistre : ventes, remboursements, dépenses, encaissements et stock. Un apport du propriétaire, un prêt, un amortissement, une paie hors dépenses ou un ajustement demandé par votre comptable n’y figurent pas — ce sera l’objet du livre de comptes complet.")}' : '';
    h += '<div class="cx-carte"><h2>${T("État des résultats")} ' + r.annee
      + (lim ? ' <span class="info-bulle" title="' + esc(lim) + '" aria-label="' + esc(lim) + '">ⓘ</span>' : '') + '</h2><div>'
      + etat('${T("Ventes brutes de marchandise")}', r.ventesBrutes)
      + etat('${T("Moins : rabais et coupons")}', -r.rabais, 'ret')
      + etat('${T("Moins : retours de marchandise")}', -r.retoursMarchandise, 'ret')
      + etat('${T("Ventes nettes")}', r.ventesNettes, 'tot')
      + etat('${T("Livraison facturée")}', r.livraison, 'ret')
      + etat('${T("Moins : livraison remboursée")}', -r.retoursLivraison, 'ret')
      + etat('${T("REVENU TOTAL")}', r.revenuTotal, 'tot')
      + etat('${T("Coût des marchandises vendues")}', -r.coutMarchandises, 'ret')
      + etat('${T("MARGE BRUTE")}', r.margeBrute, 'tot')
      + etat('${T("Frais d’encaissement")}', -r.fraisPaiement, 'ret')
      + etat('${T("Dépenses d’exploitation")}', -r.depensesExploitation, 'ret')
      + etat('${T("RÉSULTAT NET")}', r.resultatNet, 'fort ' + (r.resultatNet >= 0 ? 'net-pos' : 'net-neg'))
      + '</div>'
      + '</div>';

    /* ── Les douze mois ──────────────────────────────────────────────────────
       ⚠ LE GRAPHIQUE NE REMPLACE PAS LA TABLE (2026-10-16) : une barre ne dit que le revenu,
       et la table porte six colonnes (commandes, revenu, cout, marge, depenses, resultat). La
       barre du revenu prend donc une colonne DE la table : toutes les colonnes restent. */
    var maxRev = 0;
    r.mois.forEach(function(m){ if ((Number(m.revenu) || 0) > maxRev) maxRev = Number(m.revenu) || 0; });
    h += '<div class="cx-carte"><h2>${T("Mois par mois")} <span class="cx-sub">${T("La barre : le revenu du mois.")}</span></h2><table>'
      + '<thead><tr><th>${T("Mois")}</th><th aria-hidden="true"></th><th class="n">${T("Cmd")}</th><th class="n">${T("Revenu")}</th>'
      + '<th class="n">${T("Coût")}</th><th class="n">${T("Marge")}</th><th class="n">${T("Dépenses")}</th>'
      + '<th class="n">${T("Résultat")}</th></tr></thead><tbody>'
      + r.mois.map(function(m, i){
          var w = maxRev > 0 ? Math.max(0, Math.round(((Number(m.revenu) || 0) / maxRev) * 100)) : 0;
          /* UN MOIS SANS RIEN (2026-10-27, sa demande) — un mois à venir, ou vide : des tirets pâles au lieu d une
             rangée de « 0,00 $ » qui se lisait comme un vrai résultat nul. */
          if (!m.commandes && !Number(m.revenu) && !Number(m.coutMarchandises) && !Number(m.depenses) && !Number(m.resultat)) {
            return '<tr class="msans"><td>' + MOIS[i] + '</td><td aria-hidden="true"></td>'
              + '<td class="n">—</td><td class="n">—</td><td class="n">—</td><td class="n">—</td><td class="n">—</td><td class="n">—</td></tr>';
          }
          return '<tr><td>' + MOIS[i] + '</td>'
            + '<td class="barre" aria-hidden="true"><div class="cx-piste"><i style="width:' + w + '%"></i></div></td>'
            + '<td class="n">' + (m.commandes || '—') + '</td>'
            + '<td class="n">' + argent(m.revenu) + '</td>'
            + '<td class="n">' + argent(m.coutMarchandises) + '</td>'
            + '<td class="n">' + argent(m.margeBrute) + '</td>'
            + '<td class="n">' + argent(m.depenses) + '</td>'
            + '<td class="n ' + (m.resultat >= 0 ? 'bon' : 'mauvais') + '">' + argent(m.resultat) + '</td></tr>';
        }).join('')
      + '</tbody></table></div>';
    h += '</div>';
    return h;
  }

  function tuile(lbl, val, sous, cl){
    return '<div class="cx-kpi' + (cl ? ' ' + cl : '') + '"><span>' + esc(lbl) + '</span>'
      + '<b>' + esc(val) + '</b>'
      + (sous ? '<small title="' + esc(sous) + '">' + esc(sous) + '</small>' : '') + '</div>';
  }
  /* Une ligne de l etat des resultats : retrait (ret) pour ce qui s ajoute ou se retranche, gras (tot)
     pour un sous-total, et le resultat net en fort, dans sa couleur. */
  function etat(lbl, montant, cl){
    var c = cl || '';
    var coul = c.indexOf('net-neg') >= 0 ? ' class="cx-neg"' : (c.indexOf('net-pos') >= 0 ? ' class="cx-pos"' : '');
    return '<div class="cx-etat ' + c + '"><span>' + esc(lbl) + '</span><span' + coul + '>' + argent(montant) + '</span></div>';
  }
  function lig(lbl, montant, cl){
    return '<tr class="' + (cl || '') + '"><td>' + esc(lbl) + '</td>'
      + '<td class="n">' + argent(montant) + '</td></tr>';
  }

  /* ── ONGLET 2 : COMPARER DES EXERCICES ────────────────────────────────── */
  function vueComparer(){
    var c = D.comparaison;
    if (!c || c.resultats.length < 1) return '<div class="vide">${T("Choisissez au moins un exercice.")}</div>';
    var LIGNES = [
      ['revenuTotal', '${T("Revenu total")}'],
      ['ventesNettes', '${T("Ventes nettes")}'],
      ['coutMarchandises', '${T("Coût des marchandises")}'],
      ['margeBrute', '${T("Marge brute")}'],
      ['depensesExploitation', '${T("Dépenses d’exploitation")}'],
      ['chargesTotal', '${T("Charges totales")}'],
      ['resultatNet', '${T("Résultat net")}'],
      ['nbCommandes', '${T("Commandes")}']
    ];
    var h = '';
    if (c.resultats.length === 1) {
      h += '<div class="cx-barre"><span class="cx-averti" title="${T("Un seul exercice est choisi : il n’y a rien à comparer. Cochez une autre année dans la barre du haut.")}">'
        + '<span>${T("Un seul exercice est choisi : il n’y a rien à comparer. Cochez une autre année dans la barre du haut.")}</span></span></div>';
    }
    h += '<div class="cx-carte"><h2>${T("Exercices côte à côte")}</h2><table>'
      + '<thead><tr><th>${T("Poste")}</th>'
      + c.resultats.map(function(r){ return '<th class="n">' + r.annee + '</th>'; }).join('')
      + (c.resultats.length > 1 ? '<th class="n">${T("Écart")}</th><th class="n">${T("Variation")}</th>' : '')
      + '</tr></thead><tbody>'
      + LIGNES.map(function(L){
          var derniere = c.variations.length ? c.variations[c.variations.length - 1].champs[L[0]] : null;
          var tr = '<tr><td>' + L[1] + '</td>'
            + c.resultats.map(function(r){
                var v = r[L[0]];
                return '<td class="n">' + (L[0] === 'nbCommandes' ? String(v) : argent(v)) + '</td>';
              }).join('');
          if (c.resultats.length > 1 && derniere) {
            var bon = derniere.ecart >= 0;
            /* ⚠ LE SENS DU BON DEPEND DE LA LIGNE : une hausse des CHARGES n est
               pas une bonne nouvelle. Peindre tout ce qui monte en vert
               obligerait a relire chaque ligne pour savoir quoi en penser. */
            if (L[0] === 'coutMarchandises' || L[0] === 'depensesExploitation' || L[0] === 'chargesTotal') bon = derniere.ecart <= 0;
            tr += '<td class="n ' + (bon ? 'bon' : 'mauvais') + '">'
               + (L[0] === 'nbCommandes' ? (derniere.ecart > 0 ? '+' : '') + derniere.ecart : argent(derniere.ecart)) + '</td>'
               + '<td class="n ' + (bon ? 'bon' : 'mauvais') + '">' + pct(derniere.pct) + '</td>';
          }
          return tr + '</tr>';
        }).join('')
      + '</tbody></table>'
      + (c.resultats.length > 1
          ? '<div class="cx-sub">'
            + '${T("Écart et variation portent sur les deux derniers exercices affichés.")}</div>'
          : '')
      + '</div>';

    if (c.resultats.length > 1) {
      h += '<div class="cx-carte"><h2>${T("Cumul des")} ' + c.resultats.length + ' ${T("exercices")}</h2><table><tbody>'
        + lig('${T("Revenu total")}', c.cumul.revenuTotal)
        + lig('${T("Marge brute")}', c.cumul.margeBrute)
        + lig('${T("Charges totales")}', c.cumul.chargesTotal)
        + lig('${T("Résultat net")}', c.cumul.resultatNet, 'tot')
        + '</tbody></table></div>';
    }
    h += avertissements() + limite();
    return h;
  }

  /* ── ONGLET 3 : LE BUDGET ─────────────────────────────────────────────────
     ⚠⚠ DOUZE MONTANTS PAR POSTE, PAS UN. Un budget annuel unique ne repond pas
     a la seule question qu on se pose en cours d annee : << suis-je en avance
     ou en retard, MAINTENANT ? >> Avec un montant annuel on ne peut comparer
     qu a un douzieme theorique, ce qui est faux des qu un poste est saisonnier
     — et dans le vetement, tout est saisonnier.
     ⚠ MAIS ON NE FORCE PERSONNE A SAISIR DOUZE CASES : on tape le total annuel,
     et << Repartir egalement >> remplit les douze. Le detail ne s ouvre que si
     on le demande. L inverse (douze cases obligatoires) aurait fait abandonner
     l ecran a la troisieme ligne. */
  function vueBudget(){
    if (!SAISIE) {
      SAISIE = {};
      var b = (D.budget && D.budget.postes) || {};
      Object.keys(b).forEach(function(k){ SAISIE[k] = b[k].slice(); });
    }
    var e = D.ecart || { lignes: [] };
    var postes = D.postes || [];
    var reelPar = {};
    e.lignes.forEach(function(l){ reelPar[l.cle] = l; });
    /* ⚠ UN POSTE SANS BUDGET NI ACTIVITE SE REPLIE (2026-09-29, sa regle : aucune
       barre de defilement) : une ligne de « — » ne dit rien et en poussait vingt
       sous le bas de la fenetre. Un clic les montre ; un poste deplie, ou qui a
       une saisie en cours, ne se cache jamais. */
    var nbVides = postes.filter(function(p){ return posteVide(p, reelPar[p.cle]); }).length;

    var h = '';
    h += '<div class="cx-carte"><h2>${T("Budget")} ' + (D.budget ? D.budget.annee : '') + '</h2>'
      + '<div class="cx-sub">'
      + '${T("Le prévu est comparé au réel jusqu’à")} ' + new Date(2000, (e.jusquAuMois || 12) - 1, 1).toLocaleDateString('${LIEU()}', { month: 'long' })
      + ' ${T("inclusivement — comparer douze mois de budget à quelques mois de ventes annoncerait une catastrophe tous les printemps.")}'
      + '</div>'
      + '<table><thead><tr><th>${T("Poste")}</th><th class="n">${T("Prévu (année)")}</th>'
      + '<th class="n">${T("Prévu à ce jour")}</th><th class="n">${T("Réel")}</th>'
      + '<th class="n">${T("Écart")}</th><th></th></tr></thead><tbody>'
      + postes.filter(function(p){ return VOIR_VIDES || !posteVide(p, reelPar[p.cle]); })
          .map(function(p){ return ligneBudget(p, reelPar[p.cle]); }).join('')
      + '</tbody></table>'
      + (nbVides ? '<div><button class="mini" id="voir-vides">'
          + (VOIR_VIDES ? '${T("Masquer les postes sans budget ni dépense")}'
                        : '${T("Afficher les")} ' + nbVides + ' ' + szPl(nbVides, '${T("poste sans budget ni dépense")}', '${T("postes sans budget ni dépense")}'))
          + '</button></div>' : '')
      + '</div>';

    h += avertissements();
    return h;
  }

  /* Le nom d un poste A L AFFICHAGE : le site envoie aussi son nom anglais
     (libelleEn, 2026-09-25). ⚠ Lecture seule : la cle reste p.cle, et rien de
     ce nom ne repart vers le site. Un poste sans nom anglais garde le sien. */
  var EN = ${LANGUE.langueCourante() === 'en' ? 'true' : 'false'};
  function nomPoste(p){ return (EN && p && p.libelleEn) ? p.libelleEn : (p ? p.libelle : ''); }

  function posteVide(p, l){
    if (OUVERTS[p.cle]) return false;
    var douze = SAISIE && SAISIE[p.cle];
    var budg = (douze || []).reduce(function(a, v){ return a + (parseFloat(v) || 0); }, 0);
    return !budg && (!l || (!l.reel && !l.prevu));
  }
  function ligneBudget(p, l){
    var douze = SAISIE[p.cle] || [0,0,0,0,0,0,0,0,0,0,0,0];
    var annuel = douze.reduce(function(s, v){ return s + (parseFloat(v) || 0); }, 0);
    var ouvert = !!OUVERTS[p.cle];
    var h = '<tr><td>' + esc(nomPoste(p))
      + (p.sens === 'revenu' ? ' <span class="rf-pill bleu">${T("revenu")}</span>' : '')
      + '</td>'
      + '<td class="n"><input data-an="' + esc(p.cle) + '" inputmode="decimal" maxlength="14" value="' + (annuel ? szArgentNombre(annuel, 2) : '')
      + '" placeholder="0${SEP_DEC()}00" aria-label="' + esc(nomPoste(p)) + ' — ${T("budget annuel")}"'
      + (RO ? ' disabled' : '') + ' style="width:6.2rem"></td>'
      + '<td class="n gris">' + (l ? argent(l.prevu) : '—') + '</td>'
      + '<td class="n">' + (l ? argent(l.reel) : '—') + '</td>';
    if (l && l.budgete) {
      h += '<td class="n ' + (l.favorable ? 'bon' : 'mauvais') + '">' + argent(l.ecart)
        + (l.partiel && p.sens === 'charge' ? ' <span class="rf-pill ambre" title="${T("Le réel de ce poste est annuel ; le prévu est coupé au mois. L’écart est indicatif.")}">${T("partiel")}</span>' : '')
        + '</td>';
    } else {
      h += '<td class="n gris">${T("non budgété")}</td>';
    }
    h += '<td><button class="mini" data-ouvre="' + esc(p.cle) + '">'
      + (ouvert ? '${T("Replier")}' : '${T("Détailler")}') + '</button></td></tr>';
    if (ouvert) {
      h += '<tr><td colspan="6"><div class="mois12">'
        + douze.map(function(v, i){
            return '<div><label for="m_' + esc(p.cle) + '_' + i + '">' + MOIS[i] + '</label>'
              + '<input id="m_' + esc(p.cle) + '_' + i + '" data-m="' + esc(p.cle) + '" data-i="' + i
              + '" value="' + (v ? szArgentNombre(v, 2) : '') + '" placeholder="0"'
              + ' aria-label="' + esc(nomPoste(p)) + ' — ' + MOIS[i] + '"' + (RO ? ' disabled' : '') + '></div>';
          }).join('')
        + '</div></td></tr>';
    }
    return h;
  }

  /* ⚠ LA SAISIE SE RELIT DEPUIS LE DOM AVANT TOUT REDESSIN. Sans ca, deplier un
     poste effacerait ce qu on venait de taper dans un autre — le genre de perte
     silencieuse qui fait abandonner un ecran de saisie pour de bon. */
  function ramasser(){
    if (!SAISIE) return;
    Array.prototype.forEach.call(corps.querySelectorAll('input[data-an]'), function(inp){
      var cle = inp.getAttribute('data-an');
      var v = nbLu(inp.value);
      var actuel = (SAISIE[cle] || []).reduce(function(s, x){ return s + (parseFloat(x) || 0); }, 0);
      if (Math.abs(v - actuel) < 0.005) return;   /* inchange : on garde le detail mensuel */
      /* Le total annuel a change : on repartit egalement, c est le geste attendu. */
      SAISIE[cle] = douzeParts(v);
    });
    Array.prototype.forEach.call(corps.querySelectorAll('input[data-m]'), function(inp){
      var cle = inp.getAttribute('data-m'), i = parseInt(inp.getAttribute('data-i'), 10);
      if (!SAISIE[cle]) SAISIE[cle] = [0,0,0,0,0,0,0,0,0,0,0,0];
      SAISIE[cle][i] = nbLu(inp.value);
    });
  }

  /* (2026-10-25, audit) LA SAISIE DIFFERE-T-ELLE DU BUDGET ENREGISTRE ? Visiter
     l onglet Budget initialise SAISIE sans rien taper : « SAISIE existe » ne
     voulait donc pas dire « quelque chose a perdre », et bloquait pour toujours
     la relecture au retour au premier plan. */
  function saisieModifiee(){
    if (!SAISIE) return false;
    ramasser();
    var b = (D && D.budget && D.budget.postes) || {};
    var cles = {};
    Object.keys(SAISIE).forEach(function(k){ cles[k] = 1; });
    Object.keys(b).forEach(function(k){ cles[k] = 1; });
    return Object.keys(cles).some(function(k){
      var a = SAISIE[k] || [], o = b[k] || [];
      for (var i = 0; i < 12; i++) {
        if (Math.abs((parseFloat(a[i]) || 0) - (parseFloat(o[i]) || 0)) >= 0.005) return true;
      }
      return false;
    });
  }

  function repartirEgalement(){
    ramasser();
    Object.keys(SAISIE || {}).forEach(function(cle){
      var t = SAISIE[cle].reduce(function(s, v){ return s + (parseFloat(v) || 0); }, 0);
      SAISIE[cle] = douzeParts(t);
    });
    dessiner();
    dire('${T("Chaque poste a été réparti également sur les douze mois.")}', 'bon');
  }

  function enregistrer(){
    if (RO || OCCUPE) return;
    ramasser();
    var annee = D.budget ? D.budget.annee : (ANNEES[ANNEES.length - 1] || 0);
    OCCUPE = true;
    dire('${T("Enregistrement…")}', 'att');
    /* (lot S2) l annee telle qu elle a ete AFFICHEE : changee ailleurs entre-temps, le serveur refuse. */
    appeler('compta:budgetEcrire', [annee, SAISIE, (D.budget && D.budget.postes) || {}]).then(function(r){
      OCCUPE = false;
      if (!r || !r.ok) { dire(expliquer(r), 'err'); return; }
      SAISIE = null;
      /* ⚠ ON RELIT TOUT APRES L ECRITURE. Les ecarts dependent du budget : garder
         l affichage d avant montrerait des ecarts calcules contre un budget qui
         n existe plus, et ils auraient l air justes. */
      charger().then(function(){ dire('${T("Budget enregistré.")}', 'bon'); });
    });
  }

  /* ── CE QUE LE RAPPORT NE SAIT PAS ───────────────────────────────────────
     ⚠⚠ C EST LA PARTIE LA PLUS IMPORTANTE DE L ECRAN, et c est pour ca qu elle
     n est pas en bas en petit. Un rapport muet sur ses trous se lit comme un
     rapport complet. */
  function avertissements(r){
    var A = (D && D.avertissements) || [];
    /* La note des achats et la limite du rapport SONT des « ce que ces chiffres
       ne disent pas » : elles vivaient sous les tableaux et les poussaient hors
       de la fenetre ; elles rejoignent la liste (onglet Resultats). */
    var extra = '';
    if (r && r.achatsMarchandise) {
      extra += '<li>${T("Achats de marchandise saisis dans les Dépenses :")} ' + argent(r.achatsMarchandise)
        + ' — ${T("écartés des charges à dessein : ils appartiennent au coût des marchandises, déjà calculé ci-dessus sur les unités vendues. Les additionner facturerait la même marchandise deux fois.")}</li>';
    }
    if (!A.length && !extra) return '';
    var items = A.map(function(a){
      if (a.code === 'cout-inconnu') {
        return '<li>' + a.annee + ' — <strong>' + a.nombre + ' ' + szPl(a.nombre, '${T("unité vendue sans coût d’acquisition connu")}', '${T("unités vendues sans coût d’acquisition connu")}') + '</strong>. '
          + '${T("La marge et le résultat net sont donc SURESTIMÉS : un produit sans coût est compté comme gratuit. Inscrivez le coût d’acquisition sur")} '
          + esc((a.produits || []).join(', ')) + '.</li>';
      }
      if (a.code === 'frais-inconnus') {
        return '<li>' + a.annee + ' — ${T("les frais d’encaissement n’ont pas été rapatriés pour cet exercice : ils comptent pour zéro, ce qui n’est pas la même chose que « aucun frais ». Ouvrez Paiements et actualisez l’année.")}</li>';
      }
      if (a.code === 'aucun-budget') {
        return '<li>' + a.annee + ' — ${T("aucun budget n’a été posé : la colonne « écart » ne compare rien.")}</li>';
      }
      return '<li>' + esc(a.code) + '</li>';
    }).join('') + extra;
    var nbPts = A.length + (extra ? extra.split('<li').length - 1 : 0);
    /* REPLIE quand rien n est grave ; ⚠ OUVERT des qu un point dit que le
       resultat est SURESTIME (cout inconnu) : on ne replie pas ce qui fausse le
       chiffre qu on est en train de lire. */
    /* Ouvert d office seulement sous l etat des RESULTATS (r fourni) : c est la
       que le chiffre surestime se lit. Sous le budget, replie. */
    var grave = !!r && A.some(function(a){ return a.code === 'cout-inconnu'; });
    /* (2026-11-18, sa capture : « retire le 2 points ici ») En Épuré, le bandeau disparaît — SAUF quand un point fausse le
       résultat qu'on lit (coût inconnu : bénéfice surestimé), qui reste affiché et ouvert. */
    if (!grave && document.documentElement.getAttribute('data-sz-theme') === 'epure') return '';
    /* La PASTILLE (.cx-averti) est le resume ; le detail entier s ouvre dessous, au clic. */
    return '<details class="avert"' + (grave ? ' open' : '') + '><summary class="cx-averti"><b>' + nbPts + ' ' + szPl(nbPts, '${T("point")}', '${T("points")}') + '</b>'
      + '<span>${T("Ce que ces chiffres ne disent pas")}</span></summary><ul>' + items + '</ul></details>';
  }

  /* ⚠ LA LIMITE VIENT DU RAPPORT (champ << limite >>), PAS D UNE CHAINE ECRITE
     ICI : le jour ou la phase 2 arrive et que la limite tombe, le site cesse de
     l envoyer et l ecran cesse de l afficher, sans qu il faille y penser. */
  function limite(){
    if (!D || !D.limite) return '';
    return '<div class="limite">' + '${T("Ces chiffres se calculent sur ce que la boutique enregistre : ventes, remboursements, dépenses, encaissements et stock. Un apport du propriétaire, un prêt, un amortissement, une paie hors dépenses ou un ajustement demandé par votre comptable n’y figurent pas — ce sera l’objet du livre de comptes complet.")}' + '</div>';
  }

  function dessiner(){
    onglets(); outils();
    if (!D) return;
    elSous.textContent = (D.annees || []).join(' · ');
    var h = '';
    if (ONGLET === 'comparer') h = vueComparer();
    else if (ONGLET === 'budget') h = vueBudget();
    else if (ONGLET === 'ia') h = vueIa();
    else h = vueResultats();
    corps.innerHTML = h;
    brancher();
  }

  /* ══ LES COÛTS D'IA (2026-11-22, sa demande : « je dois avoir les chiffres des coûts associés dans ma comptabilité ») ══
     Le journal des appels à Claude (recherche par photo, conseillère de style, rédaction, réceptionniste), mois par mois
     et par fonction, en $ US et en $ CA au taux du jour. Des ESTIMATIONS d'après les jetons : la facture du fournisseur
     fait foi et se saisit dans les Dépenses — ici, on ne l'écrit pas (elle compterait deux fois). */
  var GESTES = { 'recherche-photo': '${T("Recherche par photo")}', 'conseillere': '${T("Conseillère de style")}',
    'telephone': '${T("Réceptionniste téléphonique")}', 'assistante': '${T("Assistante de rédaction")}', 'fibres': '${T("Analyse des fibres")}',
    'campagne': '${T("Campagnes courriel")}', 'fantome': '${T("Rédaction de fiches")}' };
  function usd(n){ return (Math.round((Number(n) || 0) * 10000) / 10000).toLocaleString('${LIEU()}', { minimumFractionDigits: 2, maximumFractionDigits: 4 }) + ' $ US'; }
  function vueIa(){
    if (!IA) {
      if (!IA_OCC) { IA_OCC = true; appeler('compta:coutsIa', []).then(function(r){ IA_OCC = false; IA = r; if (ONGLET === 'ia') dessiner(); }); }
      return '<div class="vide">${T("Chargement des coûts d’IA…")}</div>';
    }
    if (!IA.ok) return '<div class="vide">' + esc(expliquer(IA)) + '</div>';
    var t = Number(IA.taux) || 1.36, parMois = {}, ordre = [];
    (IA.lignes || []).forEach(function(l){ if (!parMois[l.mois]) { parMois[l.mois] = []; ordre.push(l.mois); } parMois[l.mois].push(l); });
    var h = '';
    if (IA.budget) {
      h += '<div class="limite">' + '${T("Ce mois-ci : {0} dépensés sur un plafond de {1}.")}'.split('{0}').join(usd(IA.budget.depense)).split('{1}').join(usd(IA.budget.plafond)) + '</div>';
    }
    if (!ordre.length) return h + '<div class="vide">${T("Aucun appel à l’IA enregistré depuis 12 mois.")}</div>';
    h += '<table><thead><tr><th>${T("Mois")}</th><th>${T("Fonction")}</th><th class="n">${T("Appels")}</th><th class="n">${T("Coût ($ US)")}</th><th class="n">${T("Coût ($ CA)")}</th></tr></thead><tbody>';
    ordre.forEach(function(m){
      var tot = 0, n = 0;
      parMois[m].forEach(function(l){
        tot += Number(l.cout) || 0; n += Number(l.appels) || 0;
        h += '<tr><td>' + esc(m) + '</td><td>' + esc(GESTES[l.geste] || l.geste || '—') + '</td><td class="n">' + (Number(l.appels) || 0) + '</td>'
          + '<td class="n">' + usd(l.cout) + '</td><td class="n">' + argent((Number(l.cout) || 0) * t) + '</td></tr>';
      });
      h += '<tr class="tot"><td><b>' + esc(m) + '</b></td><td><b>${T("Total du mois")}</b></td><td class="n"><b>' + n + '</b></td><td class="n"><b>' + usd(tot) + '</b></td><td class="n"><b>' + argent(tot * t) + '</b></td></tr>';
    });
    h += '</tbody></table>';
    h += '<div class="limite">${T("Estimations calculées d’après le nombre de jetons de chaque appel. La facture du fournisseur fait foi : saisissez-la dans les Dépenses à sa réception. Le $ CA suit le taux du jour.")}</div>';
    return h;
  }

  function brancher(){
    Array.prototype.forEach.call(corps.querySelectorAll('button[data-ouvre]'), function(b){
      b.onclick = function(){
        var cle = b.getAttribute('data-ouvre');
        ramasser();
        OUVERTS[cle] = !OUVERTS[cle];
        dessiner();
      };
    });
    var vv = document.getElementById('voir-vides');
    if (vv) vv.onclick = function(){ ramasser(); VOIR_VIDES = !VOIR_VIDES; dessiner(); };
  }

  /* ⚠ ON RECHARGE QUAND LA FENETRE REVIENT AU PREMIER PLAN : les depenses et les
     commandes se saisissent AILLEURS, et un rapport fige sur l etat d il y a
     deux heures est un rapport faux qui ne se declare pas comme tel.
     ⚠⚠ ON NE RECHARGE PAS PENDANT UNE SAISIE DE BUDGET. Recharger remet
     << SAISIE >> a zero : quelqu un qui a tape dix postes, change de fenetre pour
     verifier un chiffre et revient perdrait tout, sans message. */
  document.addEventListener('visibilitychange', function(){
    if (!document.hidden && !saisieModifiee()) charger();
  });

  charger();
})();
</script></body></html>`;
}

module.exports = { pageComptabilite };
