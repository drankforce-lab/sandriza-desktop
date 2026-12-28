'use strict';

/*
 * FENÊTRE « CONCILIATION BANCAIRE » — NATIVE
 * =============================================================================
 * Rapprocher le relevé de banque avec les dépôts Square et les sorties, ligne à
 * ligne, jusqu'à ce que l'écart tombe à zéro. Puis verrouiller — c'est ce
 * verrou qui fait du document une pièce comptable opposable.
 *
 * Quatre onglets, parce que ce sont quatre gestes différents et qu'on ne les
 * fait pas dans le même ordre selon le mois : le RELEVÉ (ce que la banque dit),
 * les DÉPÔTS ET SORTIES (ce que Square et les dépenses disent), l'APPARIEMENT
 * (mettre les deux face à face), et le RÉSUMÉ (l'écart, et ce qu'on en note).
 *
 * ⚠ LA FENÊTRE NE DÉCIDE RIEN. Le droit administrateur général, le verrou, le
 * calcul de l'écart et la règle qui interdit de déclarer « complétée » une
 * conciliation qui ne balance pas vivent tous dans le cœur (BankRec._banque*).
 * Ils y sont descendus AVEC cette fenêtre, et ce n'est pas un détail : avant,
 * c'étaient des boutons masqués dans l'écran du site — donc contournables dès
 * qu'une deuxième surface existe.
 *
 * ⚠ PATRON « FENÊTRE PILOTE » pour le rapport et les exports. Le rapport de
 * conciliation est un IMPRIMÉ (en-tête d'entreprise, colonnes millimétrées,
 * totaux) et le fichier d'année est une archive composée par le site. Les
 * redessiner ici voudrait dire les écrire deux fois — et deux rapports
 * comptables qui divergent, c'est une pièce fausse. La fenêtre COMMANDE.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, JS_BROUILLON, JS_TUILES, CSS_JOUR, ICO, TETE, LIEU, SEP_DEC } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la langue du
   poste. ⚠⚠ On ne traduit QUE ce qui se lit — le nom d'une conciliation, les
   descriptions des lignes du relevé et les notes sont saisis par la
   comptabilité et relus par elle. ⚠⚠⚠ Les phrases du VERROUILLAGE ne
   s'adoucissent pas : voir l'en-tête de src/langue/banque.js. */
const T = require('../langue').tr('banque');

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
/* Aucune glissiere (2026-10-12) : chaque liste se pagine dans la hauteur qui
   reste (data-pages, JS_PAGES du socle). */
.corps{flex:1 1 auto;min-height:0;overflow:hidden}
/* ── LA GRAMMAIRE DE LA COMPTABILITE (2026-10-16, esquisse Conciliation.dc) ──
   Tete : titre, onglets segmentes du rapprochement ouvert, resume, gestes
   (#actions, rempli par la vue). Corps (.cx) : quatre chiffres, puis le travail.
   La liste de l annee devient des CARTES (.cx-tuile), deux par rangee. */
.ed-seg:empty{display:none}
.tete .cx-actions select{width:auto}
.tete .cx-actions label{margin:0}
.cx>.sz-pagee,.cx-deux>.sz-pagee,.cx-col>.sz-pagee{flex:1 1 0;min-height:0}
.cx-deux{grid-template-rows:minmax(0,1fr)}
.cx-col{display:flex;flex-direction:column;gap:.9rem;min-height:0;min-width:0;overflow:hidden}
.cx-col>.cx-carte{flex:0 1 auto}
.cx-col>.cx-carte.sz-pagee{flex:1 1 0;min-height:0}
.cx-grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(20rem,1fr));gap:.7rem;align-content:start}
.cx-tuile.lg{padding:.75rem .85rem;gap:.5rem}
.cx-trio{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.4rem}
.cx-trio div{background:var(--v04);border:1px solid var(--v08);border-radius:9px;padding:.3rem .5rem;display:flex;flex-direction:column;min-width:0}
.cx-trio span{font-size:.68rem;color:var(--tx2)}
.cx-trio b{font-size:.88rem;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cx-trio .ec.ok{background:rgba(74,222,128,.10);border-color:rgba(74,222,128,.28)} .cx-trio .ec.ok b{color:var(--tx-ok)}
.cx-trio .ec.non{background:rgba(248,113,113,.10);border-color:rgba(248,113,113,.28)} .cx-trio .ec.non b{color:var(--tx-err2)}
html.jour .cx-trio .ec.ok b{color:#1d6a3b} html.jour .cx-trio .ec.non b{color:#a3302b}
.cx-tuile.lg .cx-gestes{border-top:1px solid var(--v08);padding-top:.45rem}
.cx-tuile.lg .t1{flex-wrap:wrap;row-gap:.1rem}
.cx-tuile.lg .t1 b{flex:0 1 auto}
.cx-tuile.lg .t1 .cx-sub{margin-left:0;flex-basis:100%;font-size:.72rem}
.cx-tuile.lg .cx-ligne{grid-template-columns:auto minmax(0,1fr) auto;gap:.5rem;font-size:.74rem}
.cx-tuile.lg:hover{border-color:rgba(var(--or-rgb),.55)}
.cx-tuile .t1{display:flex;align-items:center;gap:.6rem;min-width:0}
.cx-tuile .t1 b{font-size:.95rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cx-tuile .t1 .cx-sub{margin-left:auto;white-space:nowrap}
.cx-champs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.6rem}
.cx-champs .cx-sub{display:block}
.cx-champs b{font-size:.95rem;font-variant-numeric:tabular-nums}
.cx-ecart{display:flex;align-items:baseline;gap:.6rem}
.cx-ecart b{font-size:1.3rem;font-variant-numeric:tabular-nums}
.cx-gestes{display:flex;align-items:center;gap:.5rem}
.cx-gestes .droite{margin-left:auto;display:flex;gap:.5rem}
.cx-tuile .cx-ligne{grid-template-columns:8rem minmax(0,1fr) 5rem}
.cx-tuile.form{background:var(--f-carte);gap:.3rem}
label{display:block;font-size:.73rem;color:var(--tx2);margin:.5rem 0 .18rem}
input,select,textarea{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.34rem .5rem;width:100%}
textarea{resize:vertical;min-height:4rem}
button{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.34rem .6rem;cursor:pointer;width:auto}
input:focus,select:focus,textarea:focus,button:focus{outline:none;border-color:var(--or)}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.5;cursor:default}
button.prim{background:var(--or);border-color:var(--or);color:#1a1208;font-weight:700}
button.prim:hover:not(:disabled){background:var(--or-clair)}
button.mini{font-size:.72rem;padding:.16rem .45rem}
button.dgr{border-color:rgba(248,113,113,.5);color:var(--tx-err2)}
.duo{display:flex;gap:.65rem;flex-wrap:wrap}
.duo>div{flex:1 1 9rem;min-width:0}
.barreoutils{display:flex;gap:.5rem;align-items:center;flex-wrap:wrap}
.barreoutils .droite{margin-left:auto;display:flex;gap:.5rem;align-items:center}
table{width:100%;border-collapse:collapse;font-size:.79rem}
thead th{text-align:left;padding:.22rem .35rem;font-size:.6875rem;text-transform:uppercase;
  letter-spacing:.06em;color:var(--tx2);font-weight:700;border-bottom:1px solid var(--v10)}
tbody td{padding:.3rem .35rem;border-top:1px solid var(--v055);vertical-align:top}
tbody tr:hover td{background:var(--v03)}
td.num,th.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.dt{font-size:.7rem;color:var(--tx2)}
.pill{display:inline-block;font-size:.6875rem;padding:.05rem .45rem;border-radius:99px;
  white-space:nowrap;font-weight:700}
.pill.open{background:rgba(59,130,246,.16);color:var(--tx-bleu)}
.pill.in_progress{background:rgba(245,158,11,.16);color:var(--tx-att)}
.pill.completed{background:rgba(16,185,129,.16);color:var(--tx-ok2)}
.pill.locked{background:rgba(148,163,184,.18);color:var(--tx-gris2)}
.pill.g{background:rgba(148,163,184,.14);color:var(--tx-94a3b8);font-weight:600}
.lg{cursor:pointer}
.vide{padding:1.1rem .6rem;text-align:center;color:var(--tx2);font-size:.82rem}
.paire{border:1px solid rgba(16,185,129,.35);background:rgba(16,185,129,.07);
  border-radius:8px;padding:.35rem .5rem;margin-bottom:.3rem;display:flex;
  align-items:center;gap:.5rem}
.paire .d{flex:1 1 auto;min-width:0}
.seule{border:1px solid var(--v12);border-radius:8px;padding:.35rem .5rem;
  margin-bottom:.3rem;display:flex;align-items:center;gap:.5rem}
.seule .d{flex:1 1 auto;min-width:0}
.aide{font-size:.71rem;color:var(--tx2);margin:.3rem 0 0}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;
  padding:.5rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-jaune)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

/**
 * @param {string} ouverture '' (la liste) ou l'onglet du PREMIER rapprochement :
 *        'releve' | 'depots' | 'appariement' | 'resume'
 */
function pageBanque(ouverture) {
  const dep = JSON.stringify(String(ouverture || ''));
  return `${TETE()}
<title>${T("Conciliation bancaire — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.bankrec}</span><h1>${T("Conciliation bancaire")}</h1>
  <div class="ed-seg" id="onglets" role="tablist"></div>
  <span class="cx-resume" id="sous"></span>
  <div class="cx-actions" id="actions"></div></div>
<div class="corps cx" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}${JS_TUILES('banque')}${JS_BROUILLON()}
  var corps = document.getElementById('corps');
  var sous  = document.getElementById('sous');
  var barre = document.getElementById('onglets');
  var actions = document.getElementById('actions');
  var DEPART = ${dep};

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("La conciliation bancaire est réservée à l’administrateur général.")}',
    indisponible:       '${T("Le module de conciliation n’est pas chargé dans la fenêtre principale.")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    introuvable:        '${T("Cette conciliation n’existe plus.")}',
    verrouille:         '${T("Cette conciliation est verrouillée : elle ne peut plus être modifiée.")}',
    cache_vide:         '${T("Aucune transaction Square en mémoire pour cette année. Chargez-les d’abord depuis l’écran Paiements.")}',
    aucune_depense:     '${T("Aucune dépense enregistrée pour cette année.")}',
    echec:              '${T("L’opération a échoué.")}'
  };
  /* (2026-10-25, audit) SANS esc : ce texte part vers dire() (textContent) ; ce qui le pose en HTML l echappe. */
  function expliquer(r){
    var m = r && r.motif;
    var base = MOTIFS[m] || ('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + (m || '?') + '.');
    return base + (r && r.detail ? ' (' + r.detail + ')' : '');
  }
  function appeler(op, args){
    var p;
    try { p = P.appeler.apply(P, [op].concat(args || [])); }
    catch (e) { return Promise.resolve({ ok: false, motif: 'pont_indisponible' }); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ ok: false, motif: 'pont_indisponible' });
    return p.then(function(r){ return r || { ok: false, motif: 'echec' }; })
            .catch(function(e){ return { ok: false, motif: 'echec', detail: (e && e.message) || e }; });
  }

  var D = null;                 // la reponse de banque:donnees
  var ANNEE = 0;
  var REC = '';                 // le rapprochement ouvert
  var VUE = 'releve';
  var EDIT_E = null;            // '' = nouveau, sinon l id
  var EDIT_V = null;
  /* (2026-10-19, audit — lot VOLUME) UN SEUL SELECTEUR D APPARIEMENT, OUVERT A LA DEMANDE. Chaque ligne du releve
     portait son propre <select> avec TOUS les versements non apparies : 800 lignes x 800 versements = 640 000
     options construites a chaque dessin (la fenetre gelait plusieurs secondes). Maintenant chaque ligne porte un
     bouton ; un clic ouvre UN selecteur sous cette ligne, filtre (montant, date, description) et classe par
     proximite du montant, 40 par page (<< Plus >> en ajoute). */
  var APP_OUVERT = '', APP_Q = '', APP_LIM = 40;
  function candidatsApp(liste, e, q, lim){
    var cible = Math.abs(+(e && e.amount) || 0);
    var qq = String(q || '').trim().toLowerCase();
    var l = liste.filter(function(p){
      if (!qq) return true;
      return (String(p.description || '') + ' ' + String(p.arrivalDate || '') + ' ' + String(p.amount)).toLowerCase().indexOf(qq) >= 0;
    }).sort(function(a, b){ return Math.abs(Math.abs(+a.amount || 0) - cible) - Math.abs(Math.abs(+b.amount || 0) - cible); });
    return { total: l.length, vus: l.slice(0, lim) };
  }
  function optionsApp(liste, e){
    var c = candidatsApp(liste, e, APP_Q, APP_LIM);
    return { total: c.total, html: '<option value="">${T("— apparier avec…")}</option>' + c.vus.map(function(p){
      return '<option value="' + esc(p.id) + '">' + esc(szQuand(p.arrivalDate) || '?') + ' · ' + sou(p.amount)
        + (p.description ? ' · ' + esc(String(p.description).slice(0, 40)) : '') + '</option>';
    }).join('') };
  }
  var ARME = '';

  var STATUTS = { open: '${T("Ouvert")}', in_progress: '${T("En cours")}', completed: '${T("Complété")}', locked: '${T("Verrouillé")}' };
  /* Une couleur = un sens (rf-pill, refonte du 2026-09-25) : bleu ouverte,
     ambre en cours, vert completee, gris verrouillee. */
  var TON_ST = { open: 'bleu', in_progress: 'ambre', completed: 'vert', locked: '' };
  function pilStatut(st){ return '<span class="rf-pill ' + (TON_ST[st] || '') + '">' + esc(STATUTS[st] || st) + '</span>'; }
  function pilApparie(st){
    return st === 'matched' ? '<span class="rf-pill vert">${T("apparié")}</span>'
                            : '<span class="rf-pill">${T("seul")}</span>';   /* << seul >> etait ecrit en dur */
  }
  var ONGLETS = [['releve', '${T("Relevé bancaire")}'], ['depots', '${T("Dépôts et sorties")}'],
                 ['appariement', '${T("Appariement")}'], ['resume', '${T("Résumé")}']];

  /* ⚠⚠ LES DEUX SEPARATEURS D UN MONTANT CHANGENT AVEC LE LIEU, pas seulement
     la virgule decimale : le francais groupe par ESPACE (1 234,56) et l anglais
     par VIRGULE (1,234.56). Les poser a la main demandait donc DEUX regles, et
     la seconde manquait. toLocaleString les tient toutes les deux. */
  function sou(n){
    /* ⚠ LE SIGNE RESTE DEVANT LE MONTANT ENTIER, symbole compris : en anglais
       le << $ >> passe devant le nombre, et << − $12.50 >> se lit, alors que
       << $− 12.50 >> non. Le formatage vient de szArgent (socle). */
    var v = parseFloat(n) || 0;
    return (v < 0 ? '− ' : '') + szArgent(Math.abs(v));
  }
  function jour(s){
    if (!s) return '—';
    var d = new Date(s);
    if (isNaN(d.getTime())) return esc(s);
    return d.toLocaleDateString('${LIEU()}', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  // ════════════════════════════════════════════════════════════════════════
  function dessinerOnglets(){
    if (!REC) { barre.innerHTML = ''; return; }
    barre.innerHTML = ONGLETS.map(function(o){
      return '<button data-vue="' + o[0] + '"' + (VUE === o[0] ? ' class="on"' : '') + '>' + o[1] + '</button>';
    }).join('');
    Array.prototype.forEach.call(barre.querySelectorAll('[data-vue]'), function(b){
      b.onclick = function(){ VUE = b.getAttribute('data-vue'); EDIT_E = null; EDIT_V = null; dessiner(); };
    });
  }

  function barreAnnees(){
    var a = (D.annees || []).map(function(y){
      return '<option value="' + y + '"' + (y === ANNEE ? ' selected' : '') + '>' + y + '</option>';
    }).join('');
    return '<label style="margin:0" for="b-annee">${T("Année")}</label><select id="b-annee" style="width:auto">' + a + '</select>';
  }

  // ── LISTE ───────────────────────────────────────────────────────────────
  /* ══ CE QUI MANQUAIT VRAIMENT A CET ECRAN — ET CE QUI NE MANQUAIT PAS ══════
     ⚠⚠ J AI FAILLI POSER UN DEUXIEME EXPORT ICI. Le detail d une conciliation
     EN A DEJA UN : le bouton << CSV >> de l en-tete (banque:document ->
     _exportCSV) sort les lignes du releve ET les depots dans un seul fichier,
     avec une colonne << Type >> qui les distingue. C est une reunion legitime —
     les deux formes partagent date, description, montant, statut et note, donc
     aucune cellule vide ambigue.
     ➡ Lui ajouter un export par onglet aurait mis DEUX CONVENTIONS D EXPORT
     DANS LE MEME ECRAN, exactement ce que le socle refuse en toutes lettres
     (<< deux conventions seraient pires qu une seule imparfaite : le comptable
     en apprend UNE >>). On ne double pas ce qui existe.

     ⚠ CE QUI MANQUAIT : LA LISTE DE L ANNEE. Le bouton CSV ne vit que dans le
     detail d UNE conciliation ; la vue d ensemble — douze conciliations, leurs
     totaux et leurs ecarts — ne sortait par aucune porte. C est pourtant elle
     qu on tend a un comptable en fin d exercice.

     ✅ ET LES DEUX SORTIES SONT MAINTENANT LA MEME. Le bouton << CSV >> du
     detail telechargeait par la fenetre principale ; il ecrit desormais dans le
     dossier des exports comme celui-ci (sa decision du 2026-09-24, voir
     exporterDetail juste au-dessus). Un seul endroit ou chercher ses fichiers,
     et un message qui nomme le vrai chemin dans les deux cas.

     ⚠ LES MONTANTS PARTENT EN NOMBRES BRUTS. sou() rend << 1 234,56 $ >> avec
     l espace groupante du francais et un signe moins TYPOGRAPHIQUE — trois
     raisons pour qu un tableur en fasse du texte. Sur un ecran de
     RAPPROCHEMENT BANCAIRE, un montant qu on ne peut pas additionner ne sert a
     rien. */
  /* ══ LE CSV DU DETAIL — MEME FICHIER, NOUVELLE DESTINATION (2026-09-24) ════
     ⚠⚠ SA DECISION : une seule convention de sortie dans l application. Ce
     bouton TELECHARGEAIT par la fenetre principale (banque:document 'csv' ->
     _exportCSV -> _dlBlob, cote site) ; il ECRIT desormais dans le dossier des
     exports et NOMME le chemin, comme les dix autres ecrans.

     ⚠⚠⚠ ET LE COTE SITE N EST PAS TOUCHE, POUR DEUX RAISONS MESUREES :
      ① << _exportCSV >> sert AUSSI l ecran web de conciliation (<< renderAdmin >>,
         toujours au menu de l administration). Le navigateur n a pas de
         << dossier des exports >> : lui imposer szExporter casserait sa seule
         sortie.
      ② L op << banque:document >> doit continuer de repondre 'csv' : **le site
         sert aussi les anciennes coquilles**, et une version installee plus
         ancienne appelle encore ce chemin. Une op sans appelant dans la
         DERNIERE coquille n est pas morte.
     ➡ On change ce que la FENETRE fait de son bouton, pas ce que le site sait
     faire.

     🔴 ET LA FENETRE NE REFABRIQUE PAS LE FICHIER — j avais commence par la,
     et c etait contre le patron que l en-tete de ce fichier pose lui-meme :
     << la fenetre COMMANDE >>, parce que deux definitions du meme document
     comptable finissent par diverger, et << deux rapports comptables qui
     divergent, c est une piece fausse >>. Recopier les sept colonnes ici en
     aurait fait une SECONDE definition, qui aurait tenu jusqu au premier
     changement de colonne fait d un seul cote.
     ➡ Le site compose le texte (<< _banqueCSVTexte >>, une seule fonction pour
     les DEUX surfaces), la fenetre l ECRIT. Meme en-tete, meme ordre, meme nom
     de fichier que ce que l ecran web telecharge. Il a demande a changer la
     DESTINATION, pas le fichier.

     ⚠ LE BOUTON RESTE DANS L EN-TETE, pas dans un pied : le fichier couvre LES
     DEUX tables a la fois. Sous l une d elles, il laisserait croire qu il ne
     sort que celle-la. C est pour ca que les deux pieds n ont qu un compte. */
  function exporterDetail(){
    dire('${T("Préparation du document…")}');
    appeler('banque:document', [ANNEE, REC, 'csvtexte']).then(function(r){
      /* ⚠ ON VERIFIE LE TEXTE, PAS SEULEMENT LE ok. Une coquille neuve devant
         un site plus ancien recevrait un ok rendu par le repli PDF, sans csv :
         ecrire un fichier vide serait pire que de le dire. */
      if (!r || !r.ok || typeof r.csv !== 'string') {
        dire(r && r.ok ? '${T("Rien à exporter.")}' : expliquer(r), r && r.ok ? 'att' : 'err');
        return;
      }
      szExporter(r.nom || ('conciliation-' + ANNEE + '.csv'), r.csv,
        '${T("La conciliation")}');
    });
  }

  function exporterListe(){
    var liste = (D && D.liste) || [];
    if (!liste.length) { dire('${T("Rien à exporter.")}', 'att'); return; }
    /* ⚠ << Lignes >> EST UNE CELLULE A DEUX CHIFFRES A L ECRAN (<< 12 / 8 >>) :
       les lignes de banque et les versements. Dans un fichier ce sont deux
       colonnes — on compte les unes OU les autres, jamais la chaine. */
    szExporter('conciliations-' + ANNEE + '-' + new Date().toISOString().slice(0, 10) + '.csv',
      szCSV(['${T("État")}', '${T("Nom")}', '${T("Relevé")}', '${T("Dépôts")}',
        '${T("Écart")}', '${T("Lignes du relevé")}', '${T("Lignes de dépôts")}',
        '${T("Modifié")}'],
        liste.map(function(c){
          var s = c.resume || {};
          return [STATUTS[c.status] || c.status || '', c.label || '',
            Number(s.bankTotal || 0), Number(s.squareTotal || 0),
            Number(s.difference || 0),
            Number(c.nbBanque || 0), Number(c.nbVersements || 0),
            String(c.updatedAt || '').slice(0, 10)];
        })),
      '${T("La liste des conciliations")}');
  }

  function dessinerListe(){
    var h = [];
    /* ══ LA REFONTE DE L INVENTAIRE, APPLIQUEE A LA CONCILIATION (2026-09-25) ═
       Quatre tuiles sur les conciliations de l annee (liste ENTIERE) ; la
       ligne riche (nom en gras, lignes et modification dessous) ; l ecart en
       gras dans sa couleur. Crochets gardes : tr[data-ouvrir], data-pdf,
       data-jeter, #b-nouveau, #b-zip, #b-recharger, #b-exporter. */
    /* ══ LA GRAMMAIRE DE LA COMPTABILITE (2026-10-16, esquisse Conciliation.dc) ═
       L annee, l archive, Recharger et le geste principal montent dans la tete
       (memes id). Chaque conciliation devient une CARTE (.cx-tuile) : on clique
       la carte pour l ouvrir, comme on cliquait la ligne. Crochets gardes :
       [data-ouvrir], data-pdf, data-jeter, data-pages="banque", #b-exporter. */
    var L0 = D.liste || [];
    // Le bouton de creation a DROITE, apres les autres, comme dans toutes les
    // listes (2026-10-01) ; l annee reste devant, c est un filtre.
    actions.innerHTML = barreAnnees()
      + '<button id="b-zip">${T("Archive de l’année")}</button>'
      + '<button id="b-recharger">${T("Recharger")}</button>'
      + (D.peutEcrire ? '<button class="prim" id="b-nouveau">${T("+ Nouvelle conciliation")}</button>' : '');
    if (L0.length) {
      var nEq = L0.filter(function(r){ return (r.resume || {}).isBalanced; }).length;
      var nVer = L0.filter(function(r){ return r.status === 'locked'; }).length;
      var tu = function(lib, val, sous, ton){
        return '<div class="cx-kpi' + (val && ton ? ' ' + ton : '') + '"><span>' + lib + '</span><b>'
          + val + '</b><small>' + sous + '</small></div>';
      };
      h.push(szTuiles('<div class="cx-kpis">'
        + tu('${T("Conciliations")}', L0.length, '${T("pour l’année")} ' + ANNEE, '')
        + tu('${T("Équilibrées")}', nEq, '${T("écart nul")}', 'ok')
        + tu('${T("À équilibrer")}', L0.length - nEq, '${T("écart non résolu")}', 'att')
        + tu('${T("Verrouillées")}', nVer, '${T("closes, en lecture seule")}', '')
        + '</div>'));
    }

    // La liste en PAGES mesurees, jamais de glissiere (JS_PAGES du socle, 2026-10-12).
    h.push('<div class="cx-carte sz-pagee"><h2>${T("Conciliations")} ' + ANNEE + '</h2>');
    if (!(D.liste || []).length) {
      h.push('<div class="vide">${T("Aucune conciliation pour cette année.")}</div>');
    } else {
      h.push('<div class="cx-pages cx-grille" data-pages="banque">');
      D.liste.forEach(function(r){
        var s = r.resume || {};
        var nb = parseInt(r.nbBanque, 10) || 0;
        var app = parseInt(s.matchedBank, 10);
        var pct = (nb && app >= 0) ? Math.round(app / nb * 100) : 0;
        h.push('<div class="cx-tuile lg' + (s.isBalanced ? '' : ' att') + '" data-ouvrir="' + esc(r.id) + '">'
          + '<div class="t1"><b>' + esc(r.label || '—') + '</b>' + pilStatut(r.status)
          + '<span class="cx-sub">' + r.nbBanque + ' / ' + r.nbVersements + ' ${T("lignes")} · ' + jour(r.updatedAt) + '</span></div>'
          /* (2026-11-21, sa capture : « les tuiles sont trop grosses, zéro professionnel ») Trois chiffres sur une ligne,
             l’écart en dernier et coloré ; la piste d’appariement dessous ; les gestes au pied, petits. */
          + '<div class="cx-trio"><div><span>${T("Relevé")}</span><b>' + sou(s.bankTotal) + '</b></div>'
          + '<div><span>${T("Dépôts")}</span><b>' + sou(s.squareTotal) + '</b></div>'
          + '<div class="ec ' + (s.isBalanced ? 'ok' : 'non') + '"><span>${T("Écart")}</span><b>' + sou(s.difference) + '</b></div></div>'
          + ((nb && app >= 0)
              ? '<div class="cx-ligne"><span>${T("Lignes du relevé appariées")}</span><div class="cx-piste"><i class="'
                + (pct >= 100 ? 'ok' : '') + '" style="width:' + pct + '%"></i></div><span>' + app + ' / ' + nb + '</span></div>'
              : '')
          + '<div class="cx-gestes">'
            + '<button class="mini" data-pdf="' + esc(r.id) + '">${T("Rapport")}</button>'
            + (D.peutEcrire
                ? '<span class="droite"><button class="mini dgr" data-jeter="' + esc(r.id) + '">'
                  + '${T("Supprimer")}' + '</button></span>'
                : '')
          + '</div></div>');
      });
      h.push('</div>');
      /* Le pied ferme la liste de l annee et porte l export (2026-09-24). */
      h.push(szPied(
        (D.liste.length > 1 ? (D.liste.length + ' ${T("conciliations")}')
                            : '${T("une conciliation")}'),
        '<button class="mini" id="b-exporter"><span class="ic">⬇</span>${T(" Exporter")}</button>'));
    }
    h.push('</div>');
    corps.innerHTML = h.join('');
    brancherListe();
  }

  function brancherListe(){
    var an = document.getElementById('b-annee');
    if (an) an.onchange = function(){ ANNEE = parseInt(an.value, 10); REC = ''; charger(); };
    var nv = document.getElementById('b-nouveau');
    if (nv) nv.onclick = creer;
    var rc = document.getElementById('b-recharger');
    if (rc) rc.onclick = function(){ charger(); };
    var zp = document.getElementById('b-zip');
    if (zp) zp.onclick = function(){ document_(''); };
    /* ⚠ A COTE DE << Archive de l annee >>, ET CE N EST PAS LA MEME CHOSE :
       l archive prepare un RAPPORT mis en page dans la fenetre principale (fait
       pour etre lu et classe), ce bouton-ci ecrit un TABLEAU dans le dossier
       des exports (fait pour etre trie et additionne). */
    var ex = document.getElementById('b-exporter');
    if (ex) ex.onclick = exporterListe;
    Array.prototype.forEach.call(corps.querySelectorAll('[data-ouvrir]'), function(tr){
      tr.onclick = function(ev){
        if (ev.target && ev.target.tagName === 'BUTTON') return;
        REC = tr.getAttribute('data-ouvrir'); VUE = 'releve'; charger();
      };
    });
    Array.prototype.forEach.call(corps.querySelectorAll('[data-pdf]'), function(b){
      b.onclick = function(){ REC = b.getAttribute('data-pdf'); document_('pdf'); };
    });
    Array.prototype.forEach.call(corps.querySelectorAll('[data-jeter]'), function(b){
      b.onclick = function(){ supprimer(b.getAttribute('data-jeter')); };
    });
  }

  // ── ENTÊTE DU DÉTAIL ────────────────────────────────────────────────────
  function enteteDetail(){
    var r = D.rec, s = D.resume || {};
    /* Le retour, le CSV et le rapport montent dans la tete (memes id) ; l ecart
       devient la bande des quatre chiffres. ⚠ PAS dans szTuiles : c est le
       verdict de l ecran, il ne se masque pas (banc-tuiles-masquables). */
    actions.innerHTML = '<button id="b-retour">${T("← Toutes les conciliations")}</button>'
      + '<button id="b-csv">${T("CSV")}</button>'
      + '<button id="b-pdf">${T("Rapport")}</button>';
    return '<div class="cx-barre">'
      + pilStatut(r.status)
      + '<strong>' + esc(r.label || '') + '</strong>'
      + (D.verrouille ? '<span class="rf-pill">${T("verrouillée le")} ' + jour(r.lockedAt) + '</span>' : '')
      + '</div>'
      + '<div class="cx-kpis">'
      + '<div class="cx-kpi"><span>${T("Relevé")}</span><b>' + sou(s.bankTotal) + '</b><small>' + r.bankEntries.length + ' ${T("lignes")}</small></div>'
      + '<div class="cx-kpi"><span>${T("Dépôts et sorties")}</span><b>' + sou(s.squareTotal) + '</b><small>' + r.squarePayouts.length + ' ${T("lignes")}</small></div>'
      + '<div class="cx-kpi ' + (s.isBalanced ? 'ok' : 'err') + '"><span>${T("Écart")}</span><b>' + sou(s.difference) + '</b><small>'
      + (s.isBalanced ? '${T("écart nul")}' : '${T("écart non résolu")}') + '</small></div>'
      + '<div class="cx-kpi ' + (s.isBalanced ? 'ok' : 'err') + '"><span>${T("État")}</span><b class="mot">'
      + (s.isBalanced ? '${T("✓ Équilibrée")}' : '${T("Écart non résolu")}') + '</b><small>' + esc(STATUTS[r.status] || r.status || '') + '</small></div>'
      + '</div>';
  }

  // ── ONGLET RELEVÉ ───────────────────────────────────────────────────────
  function vueReleve(){
    var r = D.rec;
    var h = [enteteDetail()];
    // Les lignes en PAGES mesurees, jamais de glissiere (2026-10-12).
    h.push('<div class="cx-carte sz-pagee"><h2>${T("Lignes du relevé")}'
      + (D.verrouille || !D.peutEcrire ? '' : '<span class="droite"><button class="prim" id="e-ajouter">${T("+ Ligne")}</button></span>')
      + '</h2>');
    if (EDIT_E !== null) h.push(formEntree());
    if (!r.bankEntries.length) {
      h.push('<div class="vide">${T("Aucune ligne. Saisissez le relevé, ou collez-le ligne par ligne.")}</div>');
    } else {
      h.push('<div class="cx-pages" data-pages="banque-releve"><table><thead><tr><th>${T("Date")}</th><th>${T("Description")}</th><th>${T("Type")}</th>'
        + '<th class="num">${T("Montant")}</th><th>${T("État")}</th><th></th></tr></thead><tbody>');
      r.bankEntries.forEach(function(e){
        h.push('<tr><td class="dt">' + esc(szQuand(e.date) || '—') + '</td>'
          + '<td>' + esc(e.description || '—')
            + (e.notes ? '<div class="dt">' + esc(e.notes) + '</div>' : '') + '</td>'
          + '<td class="dt">' + esc(e.type || '—') + '</td>'
          + '<td class="num">' + sou(e.amount) + '</td>'
          + '<td>' + pilApparie(e.status) + '</td>'
          + '<td style="white-space:nowrap">'
            + (D.verrouille || !D.peutEcrire ? ''
                : '<button class="mini" data-e-mod="' + esc(e.id) + '">${T("Modifier")}</button> '
                  + '<button class="mini dgr" data-e-jeter="' + esc(e.id) + '">'
                  + '${T("Retirer")}' + '</button>')
          + '</td></tr>');
      });
      h.push('</tbody></table></div>');
      /* ⚠ COMPTE SEUL, SANS BOUTON : le detail porte deja son bouton << CSV >>
         dans l en-tete, et szPied rend le compte sans gestes quand on ne lui en
         donne pas — il est ecrit pour ce cas. Poser un second bouton ici
         donnerait deux sorties differentes pour la meme table. */
      h.push(szPied(r.bankEntries.length > 1 ? (r.bankEntries.length + ' ${T("lignes")}')
                                             : '${T("une ligne")}'));
    }
    h.push('</div>');
    return h.join('');
  }

  function formEntree(){
    var e = null;
    if (EDIT_E) {
      for (var i = 0; i < D.rec.bankEntries.length; i++) {
        if (D.rec.bankEntries[i].id === EDIT_E) { e = D.rec.bankEntries[i]; break; }
      }
    }
    e = e || {};
    return '<div class="cx-tuile form">'
      + '<h2>' + (EDIT_E ? '${T("Modifier la ligne")}' : '${T("Nouvelle ligne du relevé")}') + '</h2>'
      + '<div class="duo">'
      + '<div><label for="e-date">${T("Date")}</label><input id="e-date" type="date" value="' + esc(e.date || '') + '"></div>'
      + '<div style="flex:2 1 16rem"><label for="e-desc">${T("Description")}</label>'
      + '<input id="e-desc" type="text" value="' + esc(e.description || '') + '"></div>'
      + '<div><label for="e-type">${T("Type")}</label><input id="e-type" type="text" value="' + esc(e.type || '') + '" placeholder="${T("dépôt, retrait…")}"></div>'
      + '<div><label for="e-mnt">${T("Montant")}</label><input id="e-mnt" type="number" step="0.01" value="' + esc(e.amount != null ? e.amount : '') + '"></div>'
      + '</div>'
      + '<label for="e-notes">${T("Note")}</label><input id="e-notes" type="text" value="' + esc(e.notes || '') + '">'
      + '<div class="barreoutils" style="margin-top:.5rem"><span class="aide" style="margin:0;flex:1 1 auto">${T("Une SORTIE se saisit en négatif — c’est ce qui fait que l’écart tombe à zéro quand elle est appariée.")}</span>'
      + '<span class="droite"><button id="e-annuler">${T("Annuler")}</button><button class="prim" id="e-enregistrer">${T("Enregistrer")}</button></span></div></div>';
  }

  // ── ONGLET DÉPÔTS ET SORTIES ────────────────────────────────────────────
  function vueDepots(){
    var r = D.rec, sq = D.square || {};
    var h = [enteteDetail()];
    // Les lignes en PAGES mesurees, jamais de glissiere (2026-10-12).
    h.push('<div class="cx-carte sz-pagee"><h2>${T("Dépôts Square et sorties")}'
      + (D.verrouille || !D.peutEcrire ? '' : '<span class="droite">'
          + '<button id="v-square">${T("Importer Square")}</button>'
          + '<button id="v-depenses">${T("Importer les dépenses")}</button>'
          + '<button class="prim" id="v-ajouter">${T("+ Ligne")}</button></span>')
      + '</h2>');
    h.push('<div class="cx-sub">${T("Square en mémoire pour")} ' + ANNEE + '&nbsp;: ' + (sq.nbTx || 0)
      + ' ' + ((sq.nbTx || 0) > 1 ? '${T("transactions")}' : '${T("transaction")}') + ' · ${T("brut")} ' + sou(sq.brut)
      + ' · ${T("frais")} ' + sou(sq.frais) + ' · ${T("net")} ' + sou(sq.net) + '.</div>');
    if (EDIT_V !== null) h.push(formVersement());
    if (!r.squarePayouts.length) {
      h.push('<div class="vide">${T("Aucun dépôt ni sortie.")}</div>');
    } else {
      h.push('<div class="cx-pages" data-pages="banque-depots"><table><thead><tr><th>${T("Arrivée")}</th><th>${T("Description")}</th><th>${T("Période")}</th>'
        + '<th class="num">${T("Montant")}</th><th>${T("État")}</th><th></th></tr></thead><tbody>');
      r.squarePayouts.forEach(function(p){
        h.push('<tr><td class="dt">' + esc(szQuand(p.arrivalDate) || '—') + '</td>'
          + '<td>' + esc(p.description || '—')
            + (p.notes ? '<div class="dt">' + esc(p.notes) + '</div>' : '')
            + (p.source ? ' <span class="rf-pill bleu">' + esc(p.source === 'expense' ? '${T("dépense")}' : 'Square') + '</span>' : '') + '</td>'
          + '<td class="dt">' + esc(szJour(p.periodFrom) || '?') + ' → ' + esc(szJour(p.periodTo) || '?') + '</td>'
          + '<td class="num">' + sou(p.amount) + '</td>'
          + '<td>' + pilApparie(p.status) + '</td>'
          + '<td style="white-space:nowrap">'
            + (D.verrouille || !D.peutEcrire ? ''
                : '<button class="mini" data-v-mod="' + esc(p.id) + '">${T("Modifier")}</button> '
                  + '<button class="mini dgr" data-v-jeter="' + esc(p.id) + '">'
                  + '${T("Retirer")}' + '</button>')
          + '</td></tr>');
      });
      h.push('</tbody></table></div>');
      /* ⚠ Compte seul ici aussi : le bouton << CSV >> de l en-tete sort DEJA
         les depots, dans le meme fichier que les lignes du releve. */
      h.push(szPied(r.squarePayouts.length > 1 ? (r.squarePayouts.length + ' ${T("lignes")}')
                                               : '${T("une ligne")}'));
    }
    h.push('</div>');
    return h.join('');
  }

  function formVersement(){
    var p = null;
    if (EDIT_V) {
      for (var i = 0; i < D.rec.squarePayouts.length; i++) {
        if (D.rec.squarePayouts[i].id === EDIT_V) { p = D.rec.squarePayouts[i]; break; }
      }
    }
    p = p || {};
    return '<div class="cx-tuile form">'
      + '<h2>' + (EDIT_V ? '${T("Modifier la ligne")}' : '${T("Nouveau dépôt ou sortie")}') + '</h2>'
      + '<div class="duo">'
      + '<div><label for="v-date">${T("Arrivée")}</label><input id="v-date" type="date" value="' + esc(p.arrivalDate || '') + '"></div>'
      + '<div><label for="v-du">${T("Période du")}</label><input id="v-du" type="date" value="' + esc(p.periodFrom || '') + '"></div>'
      + '<div><label for="v-au">${T("au")}</label><input id="v-au" type="date" value="' + esc(p.periodTo || '') + '"></div>'
      + '<div><label for="v-mnt">${T("Montant")}</label><input id="v-mnt" type="number" step="0.01" value="' + esc(p.amount != null ? p.amount : '') + '"></div>'
      + '</div>'
      /* ⚠ DESCRIPTION ET NOTE COTE A COTE, l aide sur la ligne des boutons
         (2026-10-04) : la ligne en edition faisait defiler l onglet de 27 px. */
      + '<div class="duo"><div style="flex:2 1 16rem"><label for="v-desc">${T("Description")}</label><input id="v-desc" type="text" value="' + esc(p.description || '') + '"></div>'
      + '<div style="flex:2 1 16rem"><label for="v-notes">${T("Note")}</label><input id="v-notes" type="text" value="' + esc(p.notes || '') + '"></div></div>'
      + '<div class="barreoutils" style="margin-top:.5rem"><span class="aide" style="margin:0">${T("Une SORTIE (dépense payée) se saisit en négatif.")}</span>'
      + '<span class="droite"><button id="v-annuler">${T("Annuler")}</button><button class="prim" id="v-enregistrer">${T("Enregistrer")}</button></span></div></div>';
  }

  // ── ONGLET APPARIEMENT ──────────────────────────────────────────────────
  function vueAppariement(){
    var r = D.rec;
    var seulesB = r.bankEntries.filter(function(e){ return e.status !== 'matched'; });
    var seulesV = r.squarePayouts.filter(function(p){ return p.status !== 'matched'; });
    var paires  = r.bankEntries.filter(function(e){ return e.status === 'matched'; });
    var h = [enteteDetail()];

    /* Trois listes qui grandissent : les deux colonnes de << seules >> et les
       appariements. Chacune dans une carte bornee, paginee (2026-10-12). */
    h.push('<div class="cx-deux moitie">');
    h.push('<div class="cx-col"><div class="cx-carte sz-pagee"><h2>${T("Relevé — non appariés (")}' + seulesB.length + ')</h2>');
    if (!seulesB.length) h.push('<div class="vide">${T("Toutes les lignes du relevé sont appariées ✓")}</div>');
    else h.push('<div class="cx-pages" data-pages="banque-seules-releve">');
    seulesB.forEach(function(e){
      h.push('<div class="seule"><div class="d"><div>' + esc(e.description || '—') + '</div>'
        + '<div class="dt">' + esc(szQuand(e.date) || '—') + ' · ' + esc(e.type || '—') + '</div></div>'
        + '<div style="font-variant-numeric:tabular-nums;font-weight:700">' + sou(e.amount) + '</div>'
        + (D.verrouille || !D.peutEcrire || !seulesV.length ? ''
            : (APP_OUVERT === e.id ? (function(){
                var o = optionsApp(seulesV, e);
                return '<span class="app-choix" style="display:flex;flex-direction:column;gap:.25rem;max-width:16rem">'
                  + '<input type="search" data-app-q="' + esc(e.id) + '" value="' + esc(APP_Q) + '" placeholder="${T("Filtrer : montant, date…")}"'
                  + ' aria-label="${T("Filtrer les versements")}">'
                  + '<select data-app="' + esc(e.id) + '" aria-label="${T("Apparier cette écriture avec un versement")}">' + o.html + '</select>'
                  + '<span class="dt" data-app-compte>' + Math.min(o.total, APP_LIM) + ' / ' + o.total
                  + (o.total > APP_LIM ? ' <button type="button" data-app-plus>${T("Plus")}</button>' : '') + '</span></span>';
              })()
              : '<button type="button" data-app-ouvrir="' + esc(e.id) + '">${T("Apparier…")}</button>'))
        + '</div>');
    });
    if (seulesB.length) h.push('</div>');
    h.push('</div></div>');

    h.push('<div class="cx-col"><div class="cx-carte sz-pagee"><h2>${T("Dépôts et sorties — non appariés (")}' + seulesV.length + ')</h2>');
    if (!seulesV.length) h.push('<div class="vide">${T("Tout est apparié ✓")}</div>');
    else h.push('<div class="cx-pages" data-pages="banque-seules-depots">');
    seulesV.forEach(function(p){
      h.push('<div class="seule"><div class="d"><div>' + esc(p.description || '—') + '</div>'
        + '<div class="dt">' + esc(szQuand(p.arrivalDate) || '—') + '</div></div>'
        + '<div style="font-variant-numeric:tabular-nums;font-weight:700">' + sou(p.amount) + '</div></div>');
    });
    if (seulesV.length) h.push('</div>');
    h.push('</div></div>');
    h.push('</div>');

    if (paires.length) {
      h.push('<div class="cx-carte sz-pagee"><h2>${T("Appariements confirmés (")}' + paires.length + ')</h2><div class="cx-pages" data-pages="banque-paires">');
      paires.forEach(function(e){
        var p = null;
        for (var i = 0; i < r.squarePayouts.length; i++) {
          if (r.squarePayouts[i].id === e.matchedPayoutId) { p = r.squarePayouts[i]; break; }
        }
        var ec = p ? (parseFloat(e.amount) - parseFloat(p.amount)) : null;
        h.push('<div class="paire"><div class="d">'
          + '<div>' + esc(e.description || '—') + ' <span style="color:var(--tx-ok2)">→</span> '
          + esc((p && p.description) || '—') + '</div>'
          + '<div class="dt">' + esc(szQuand(e.date) || '—') + ' ${T("· relevé")} ' + sou(e.amount)
          + ' ${T("· dépôt")} ' + sou(p ? p.amount : 0) + ' · '
          + (ec !== null && Math.abs(ec) > 0.005
              ? '<span style="color:var(--tx-err2)">${T("écart ")}' + sou(ec) + '</span>'
              : '<span style="color:var(--tx-ok2)">exact</span>') + '</div></div>'
          + (D.verrouille || !D.peutEcrire ? ''
              : '<button class="mini" data-desapp="' + esc(e.id) + '">${T("Défaire")}</button>')
          + '</div>');
      });
      h.push('</div></div>');
    }
    return h.join('');
  }

  // ── ONGLET RÉSUMÉ ───────────────────────────────────────────────────────
  function vueResume(){
    var r = D.rec, s = D.resume || {};
    var h = [enteteDetail()];
    /* Deux moities : le compte des lignes a gauche (etats .cx-etat), les notes et
       la cloture a droite. */
    h.push('<div class="cx-deux moitie"><div class="cx-col">');
    h.push('<div class="cx-carte"><h2>${T("Compte des lignes")}</h2>'
      + '<div class="cx-etat"><span>${T("Lignes du relevé appariées")}</span><span>' + s.matchedBank + '</span></div>'
      + '<div class="cx-etat"><span>${T("Lignes du relevé seules")}</span><span>' + s.unmatchedBank + '</span></div>'
      + '<div class="cx-etat"><span>${T("Dépôts et sorties seuls")}</span><span>' + s.unmatchedSquare + '</span></div>'
      + '<div class="cx-etat fort"><span>${T("Ajustements")}</span><span>' + sou(s.adjTotal) + '</span></div>'
      + '</div>');
    h.push('</div><div class="cx-col">');

    h.push('<div class="cx-carte"><h2>${T("Notes de conciliation")}</h2>'
      + '<textarea id="r-notes" maxlength="2000" aria-label="${T("Notes du rapprochement")}"' + (D.verrouille || !D.peutEcrire ? ' readonly' : '') + '>' + esc(r.notes || '') + '</textarea>'
      + (D.verrouille || !D.peutEcrire ? ''
          : '<div class="barreoutils"><button id="r-notes-ok">${T("Enregistrer les notes")}</button></div>')
      + '</div>');

    if (!D.verrouille && D.peutEcrire) {
      /* ⚠ L avertissement du verrou devient une PASTILLE, et sa phrase reste
         ENTIERE juste dessous : elle ne s adoucit pas (src/langue/banque.js). */
      h.push('<div class="cx-carte"><h2>${T("Clore")}</h2>'
        + '<div class="barreoutils">'
        + '<button id="r-completer">${T("Marquer complétée")}</button>'
        + '<button class="prim' + (s.isBalanced ? '' : ' ') + '" id="r-verrouiller">'
        + '${T("Verrouiller")}' + '</button>'
        + '</div>'
        + '<div class="cx-sub">« ${T("Complétée")} ${T("» n’est accordé que si l’écart est nul&nbsp;: sinon le statut ")}'
        + '${T("reste « en cours ». Le bouton ne peut donc pas mentir.")}</div>'
        + '<div><span class="cx-averti"><span><b>${T("Le verrouillage est définitif.")}</b></span></span></div>'
        + '<div class="cx-sub">'
        + '${T("La conciliation ne pourra plus jamais être modifiée — c’est ce qui en fait une pièce")} '
        + '${T("comptable opposable. Elle restera consultable et imprimable.")}'
        + (s.isBalanced ? '' : ' <strong>${T("L’écart n’est pas nul&nbsp;;")}</strong>${T(" verrouiller le fige tel quel.")}')
        + '</div></div>');
    }
    h.push('</div></div>');
    return h.join('');
  }

  // ════════════════════════════════════════════════════════════════════════
  function dessiner(){
    if (!D || !D.ok) return;
    dessinerOnglets();
    if (!REC || !D.rec) { dessinerListe(); return; }
    corps.innerHTML = VUE === 'depots' ? vueDepots()
      : VUE === 'appariement' ? vueAppariement()
      : VUE === 'resume' ? vueResume() : vueReleve();
    brancherDetail();
  }

  /* == LE BROUILLON DES DEUX FORMULAIRES DE BANQUE ==========================
     Le rapprochement bancaire se fait ligne par ligne, chacune avec sa date, sa
     description, son type, son montant et sa note. On en saisit plusieurs de
     suite, et c'est de l'ARGENT : recommencer une ligne veut dire retourner au
     releve pour relire un chiffre.
     ⚠ DEUX FORMULAIRES DISTINCTS — les lignes du releve (EDIT_E) et les depots ou
     sorties (EDIT_V) — avec des champs differents. La cle porte donc lequel des
     deux, et l'identifiant de la ligne modifiee : sans elle, une saisie laissee sur
     une ligne serait proposee sur la suivante, dans un rapprochement ou toutes les
     lignes se ressemblent. C'est le pire endroit pour confondre deux fiches. */
  var BR_E = ['e-date', 'e-desc', 'e-type', 'e-mnt', 'e-notes'];
  var BR_V = ['v-date', 'v-du', 'v-au', 'v-mnt', 'v-desc', 'v-notes'];
  function brQuel(){
    if (EDIT_E !== null && document.getElementById('e-desc')) return 'e';
    if (EDIT_V !== null && document.getElementById('v-desc')) return 'v';
    return '';
  }
  szBrouillonBrancher({
    portee: 'banque',
    libelle: '${T("Une ligne")}',
    ttlMin: 720,
    cle: function(){
      var q = brQuel(); if (!q) return '';
      var id = q === 'e' ? EDIT_E : EDIT_V;
      return q + ':' + (id || '__new__');
    },
    actif: function(){ return !!brQuel(); },
    valeurs: function(){
      var q = brQuel(); if (!q) return null;
      var v = szBrouillonDuDom(q === 'e' ? BR_E : BR_V, []);
      if (v) v._quel = q;
      return v;
    },
    rempli: function(){
      var q = brQuel(); if (!q) return false;
      var l = q === 'e' ? BR_E : BR_V;
      var v = szBrouillonDuDom(l, []); if (!v) return false;
      /* La date d'un champ << date >> peut etre prete d'avance : on ne compte que
         la description, le montant et la note — ce qu'on tape vraiment. */
      return szBrouillonQuelqueChose(v, q === 'e'
        ? ['e-desc', 'e-type', 'e-mnt', 'e-notes']
        : ['v-desc', 'v-mnt', 'v-notes']);
    },
    remplir: function(v){
      /* Un brouillon de l'AUTRE formulaire ne se repose pas : ses champs n'ont
         rien a voir, et remplir une ligne de releve avec un depot ferait un
         formulaire incoherent. La cle l'evite deja ; ceci est la ceinture. */
      if (v._quel && v._quel !== brQuel()) return false;
      szBrouillonAuDom(v);
    },
  });
  szBrouillonEcouter();

  function brancherDetail(){
    var ret = document.getElementById('b-retour');
    if (ret) ret.onclick = function(){ REC = ''; ARME = ''; charger(); };
    /* ⚠ NE VA PLUS CHERCHER LE SITE. Le fichier se fabrique ici et s ecrit dans
       le dossier des exports — une seule convention de sortie dans toute
       l application (sa decision du 2026-09-24). L op banque:document 'csv'
       reste servie par le site pour les anciennes coquilles. */
    var csv = document.getElementById('b-csv');
    if (csv) csv.onclick = exporterDetail;
    var pdf = document.getElementById('b-pdf');
    if (pdf) pdf.onclick = function(){ document_('pdf'); };

    var ea = document.getElementById('e-ajouter');
    if (ea) ea.onclick = function(){ EDIT_E = ''; dessiner(); szBrouillonProposer(); };
    var eo = document.getElementById('e-enregistrer');
    if (eo) eo.onclick = enregistrerEntree;
    var en = document.getElementById('e-annuler');
    /* ⚠ IMMEDIAT, valeurs prises MAINTENANT : le formulaire disparait a la ligne
       suivante. */
    if (en) en.onclick = function(){ szFermerBoite(function(){ EDIT_E = null; dessiner(); }); };
    Array.prototype.forEach.call(corps.querySelectorAll('[data-e-mod]'), function(b){
      b.onclick = function(){ EDIT_E = b.getAttribute('data-e-mod'); dessiner(); szBrouillonProposer(); };
    });
    Array.prototype.forEach.call(corps.querySelectorAll('[data-e-jeter]'), function(b){
      b.onclick = function(){ jeter('banque:entree-jeter', b.getAttribute('data-e-jeter'), '${T("cette ligne du relevé")}'); };
    });

    var va = document.getElementById('v-ajouter');
    if (va) va.onclick = function(){ EDIT_V = ''; dessiner(); szBrouillonProposer(); };
    var vo = document.getElementById('v-enregistrer');
    if (vo) vo.onclick = enregistrerVersement;
    var vn = document.getElementById('v-annuler');
    if (vn) vn.onclick = function(){ EDIT_V = null; dessiner(); };
    Array.prototype.forEach.call(corps.querySelectorAll('[data-v-mod]'), function(b){
      b.onclick = function(){ EDIT_V = b.getAttribute('data-v-mod'); dessiner(); };
    });
    Array.prototype.forEach.call(corps.querySelectorAll('[data-v-jeter]'), function(b){
      b.onclick = function(){ jeter('banque:versement-jeter', b.getAttribute('data-v-jeter'), '${T("ce dépôt ou cette sortie")}'); };
    });
    var vs = document.getElementById('v-square');
    if (vs) vs.onclick = function(){ importer('square'); };
    var vd = document.getElementById('v-depenses');
    if (vd) vd.onclick = function(){ importer('depenses'); };

    Array.prototype.forEach.call(corps.querySelectorAll('[data-app]'), function(sel){
      sel.onchange = function(){
        if (!sel.value) return;
        APP_OUVERT = ''; APP_Q = ''; APP_LIM = 40;
        agir('banque:apparier', [ANNEE, REC, sel.getAttribute('data-app'), sel.value], '${T("Apparié.")}');
      };
    });
    Array.prototype.forEach.call(corps.querySelectorAll('[data-app-ouvrir]'), function(b){
      b.onclick = function(){ APP_OUVERT = b.getAttribute('data-app-ouvrir'); APP_Q = ''; APP_LIM = 40; dessiner(); };
    });
    /* Le filtre ne redessine QUE le selecteur (le champ garde le focus et le curseur). */
    Array.prototype.forEach.call(corps.querySelectorAll('[data-app-q]'), function(inp){
      inp.oninput = function(){
        APP_Q = inp.value; APP_LIM = 40;
        var id = inp.getAttribute('data-app-q');
        var e = (D.rec.bankEntries || []).filter(function(x){ return x.id === id; })[0];
        var libres = (D.rec.squarePayouts || []).filter(function(p){ return p.status !== 'matched'; });
        var o = optionsApp(libres, e);
        var sel = corps.querySelector('select[data-app="' + id + '"]');
        if (sel) sel.innerHTML = o.html;
        /* Le compteur est refait AVEC son bouton « Plus » (2026-10-25, audit) : textContent effacait le
           bouton, et il ne revenait plus apres un filtrage meme s il restait plus de 40 resultats. */
        var cpt = corps.querySelector('[data-app-compte]');
        if (cpt) {
          cpt.innerHTML = Math.min(o.total, APP_LIM) + ' / ' + o.total
            + (o.total > APP_LIM ? ' <button type="button" data-app-plus>${T("Plus")}</button>' : '');
          brancherPlus();
        }
      };
    });
    function brancherPlus(){
      var plus = corps.querySelector('[data-app-plus]');
      if (plus) plus.onclick = function(){ APP_LIM += 40; dessiner(); };
    }
    brancherPlus();
    Array.prototype.forEach.call(corps.querySelectorAll('[data-desapp]'), function(b){
      b.onclick = function(){
        agir('banque:desapparier', [ANNEE, REC, b.getAttribute('data-desapp')], '${T("Appariement défait.")}');
      };
    });

    var no = document.getElementById('r-notes-ok');
    if (no) no.onclick = function(){
      var t = document.getElementById('r-notes');
      agir('banque:notes', [ANNEE, REC, t ? t.value : ''], '${T("Notes enregistrées.")}');
    };
    var cp = document.getElementById('r-completer');
    if (cp) cp.onclick = function(){
      dire('${T("Vérification de l’écart…")}');
      appeler('banque:completer', [ANNEE, REC]).then(function(r){
        if (!r.ok) { dire(expliquer(r), 'err'); return; }
        dire(r.equilibre
          ? '${T("Conciliation marquée complétée — l’écart est nul.")}'
          : '${T("L’écart n’est pas nul : le statut reste « en cours ».")}', r.equilibre ? 'bon' : 'att');
        charger();
      });
    };
    var vr = document.getElementById('r-verrouiller');
    if (vr) vr.onclick = function(){
      if (ARME !== 'verrou') {
        var rV = D.rec || {}, sV = D.resume || {};
        szConfirmer({ prudent: true, titre: '${T("Verrouiller la conciliation")}',
          texte: '${T("La conciliation")}' + ' « ' + (rV.label || '—') + ' » ' + '${T("sera close et passera en lecture seule. Ses lignes, ses dépôts et ses appariements ne pourront plus être modifiés. Cette action est irréversible.")}'
            + (sV.isBalanced ? '' : ' ' + '${T("Attention : l’écart n’est pas nul.")}'),
          details: [['${T("Relevé")}', sou(sV.bankTotal)], ['${T("Dépôts")}', sou(sV.squareTotal)], ['${T("Écart")}', sou(sV.difference)]],
          oui: '${T("Verrouiller la conciliation")}' }).then(function(ok){ if (ok) { ARME = 'verrou'; vr.onclick(); } });
        return;
      }
      ARME = '';
      agir('banque:verrouiller', [ANNEE, REC], '${T("Conciliation verrouillée.")}');
    };
  }

  // ── Gestes ──────────────────────────────────────────────────────────────
  /* ⚠ UNE SUITE APPELEE SEULEMENT AU SUCCES, et elle repare un defaut plus ancien :
     les deux formulaires se refermaient (EDIT_E = null) AVANT de savoir si
     l'ecriture avait abouti. En cas d'echec, la saisie etait donc perdue et il ne
     restait qu'un message d'erreur. Avec le brouillon elle survit — a condition de
     ne le jeter QU'ICI. */
  /* bouton (2026-10-25, audit) : l id du bouton qui a lance le geste, FERME pendant l appel. L ecriture passe
     par la garde « verdict serveur », qui dure plusieurs secondes : un double-clic sur « Enregistrer » creait
     deux lignes, et l ecart de la conciliation devenait faux. Il se rouvre sur un refus ; au succes, charger()
     redessine. */
  function agir(op, args, mot, apres, bouton){
    var b = bouton ? document.getElementById(bouton) : null;
    if (b) { if (b.disabled) return; b.disabled = true; }
    dire('…');
    appeler(op, args).then(function(r){
      if (!r.ok) { if (b) b.disabled = false; dire(expliquer(r), 'err'); return; }
      if (typeof apres === 'function') apres();
      dire(mot, 'bon');
      charger();
    });
  }
  function jeter(op, id, quoi){
    if (ARME !== id) {
      var rJ = D.rec || {}, lJ = null;
      ((rJ.bankEntries || []).concat(rJ.squarePayouts || [])).forEach(function(x){ if (x.id === id) lJ = x; });
      szConfirmer({ danger: true, titre: '${T("Retirer la ligne")}',
        texte: '${T("Vous allez retirer")}' + ' ' + quoi + ' ' + '${T("de la conciliation. Si la ligne est appariée, l’appariement sera défait. Cette action est irréversible.")}',
        details: lJ ? [['${T("Date")}', szQuand(lJ.date || lJ.arrivalDate) || '—'], ['${T("Description")}', lJ.description || '—'], ['${T("Montant")}', sou(lJ.amount)]] : [],
        oui: '${T("Retirer la ligne")}' }).then(function(ok){ if (ok) { ARME = id; jeter(op, id, quoi); } });
      return;
    }
    ARME = '';
    agir(op, [ANNEE, REC, id], '${T("Ligne retirée.")}');
  }
  function supprimer(id){
    if (ARME !== id) {
      var cS = ((D && D.liste) || []).filter(function(x){ return x.id === id; })[0], sS = (cS && cS.resume) || {};
      szConfirmer({ danger: true, titre: '${T("Supprimer la conciliation")}',
        texte: '${T("La conciliation")}' + ' « ' + ((cS && cS.label) || '—') + ' » ' + '${T("sera supprimée définitivement, avec ses lignes et ses appariements. Les transactions bancaires et les dépenses ne sont pas touchées. Cette action est irréversible.")}',
        details: cS ? [['${T("Relevé")}', sou(sS.bankTotal)], ['${T("Dépôts")}', sou(sS.squareTotal)], ['${T("Écart")}', sou(sS.difference)]] : [],
        oui: '${T("Supprimer la conciliation")}' }).then(function(ok){ if (ok) { ARME = id; supprimer(id); } });
      return;
    }
    ARME = '';
    dire('${T("Suppression…")}');
    appeler('banque:supprimer', [ANNEE, id]).then(function(r){
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      dire('${T("Conciliation supprimée.")}', 'bon');
      charger();
    });
  }
  var CREE = false;   // (2026-12-22) deux clics : une seule conciliation
  function creer(){
    if (CREE) return;
    CREE = true;
    // ⚠ Aucun prompt() : l ancien ecran en posait un, et une boite du systeme
    // bloque le processus. Le nom se corrige de toute facon en deux clics.
    /* ⚠ Le nom PAR DEFAUT d une conciliation : c est une DONNEE, enregistree et
       relue. Il suit quand meme le poste, parce qu il ne sort pas de la
       comptabilite — et la date, elle, suit le lieu comme partout ailleurs. */
    var nom = '${T("Conciliation ")}' + new Date().toLocaleDateString('${LIEU()}');
    dire('${T("Création…")}');
    appeler('banque:creer', [ANNEE, nom]).then(function(r){
      CREE = false;
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      REC = r.id; VUE = 'releve';
      dire('${T("Conciliation créée.")}', 'bon');
      charger();
    });
  }
  function enregistrerEntree(){
    var g = function(id){ var e = document.getElementById(id); return e ? e.value : ''; };
    /* Le brouillon est mis a jour AVANT que le formulaire ne se referme : sans
       cela, enregistrer moins de trois secondes apres la derniere frappe laisserait
       un brouillon perime derriere, si l'ecriture echouait. */
    szBrouillonMaintenant();
    /* ⚠ EDIT_E NE RETOMBE A null QU AU SUCCES (2026-10-25, audit) : remis a null avant la reponse, alors que le
       formulaire restait affiche, un nouvel essai apres un echec envoyait EDIT_E || '' — une CREATION au lieu
       de la modification de la ligne d origine. */
    agir('banque:entree', [ANNEE, REC, EDIT_E || '', {
      date: g('e-date'), description: g('e-desc'), type: g('e-type'),
      amount: g('e-mnt'), notes: g('e-notes')
    }], '${T("Ligne enregistrée.")}', function(){ szBrouillonJeter(); EDIT_E = null; }, 'e-enregistrer');
  }
  function enregistrerVersement(){
    var g = function(id){ var e = document.getElementById(id); return e ? e.value : ''; };
    szBrouillonMaintenant();
    // Meme regle que enregistrerEntree : EDIT_V ne retombe qu au succes, et le bouton est ferme pendant l appel.
    agir('banque:versement', [ANNEE, REC, EDIT_V || '', {
      arrivalDate: g('v-date'), periodFrom: g('v-du'), periodTo: g('v-au'),
      amount: g('v-mnt'), description: g('v-desc'), notes: g('v-notes')
    }], '${T("Ligne enregistrée.")}', function(){ szBrouillonJeter(); EDIT_V = null; }, 'v-enregistrer');
  }
  function importer(quoi){
    dire('Import…');
    appeler('banque:importer', [ANNEE, REC, quoi]).then(function(r){
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      dire(r.ajoutes
        ? (r.ajoutes + ' ' + (r.ajoutes > 1 ? '${T("lignes importées")}' : '${T("ligne importée")}') + '.')
        : '${T("Rien de neuf à importer — tout y était déjà.")}', r.ajoutes ? 'bon' : 'att');
      charger();
    });
  }
  /* ⚠ PATRON << FENETRE PILOTE >> : le rapport et l archive sont composes par le
     SITE, dans la fenetre principale. Les redessiner ici, ce serait ecrire deux
     fois le meme document comptable — et deux qui divergent, c est une piece
     fausse. */
  function document_(quoi){
    dire('${T("Préparation du document…")}');
    appeler('banque:document', [ANNEE, REC, quoi]).then(function(r){
      dire(r.ok ? '${T("Document préparé dans la fenêtre principale.")}' : expliquer(r), r.ok ? 'bon' : 'err');
    });
  }

  // ════════════════════════════════════════════════════════════════════════
  function charger(){
    appeler('banque:donnees', [{ annee: ANNEE || undefined, id: REC || undefined }]).then(function(r){
      if (!r.ok) {
        corps.innerHTML = '<div class="cx-carte"><div class="vide m-' + ((r && r.motif) || 'echec') + '">' + esc(expliquer(r)) + '</div></div>';
        dire(expliquer(r), 'err');
        return;
      }
      D = r;
      ANNEE = r.annee;
      if (REC && !r.rec) { REC = ''; }
      sous.textContent = (r.liste || []).length + ' '
        + ((r.liste || []).length > 1 ? '${T("conciliations")}' : '${T("conciliation")}') + ' · ' + ANNEE
        + (r.peutEcrire ? '' : ' ${T("· lecture seule")}');
      // L etat d ouverture : on ouvre le PREMIER rapprochement sur l onglet
      // demande. Sans lui, aucun jeu d essai ne dessinerait jamais les trois
      // autres onglets — ils ne s atteignent qu au clic.
      if (DEPART && !REC && (r.liste || []).length) {
        REC = r.liste[0].id;
        VUE = DEPART;
        DEPART = '';
        charger();
        return;
      }
      dessiner();
    });
  }

  charger();
})();
</script></body></html>`;
}

module.exports = { pageBanque };
