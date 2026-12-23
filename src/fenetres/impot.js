'use strict';

/*
 * FENÊTRE « FISCALITÉ ET IMPÔT » — NATIVE (2.8.0)
 * =============================================================================
 * Les chiffres qui vont dans une déclaration : TPS/TVQ à remettre après crédits
 * sur intrants, résumé trimestriel et mensuel, état des résultats — et les
 * documents fiscaux, imprimés d'un clic.
 *
 * ⚠ PATRON « FENÊTRE PILOTE », comme le Centre d'impression. Les documents
 * fiscaux (GST34, FPZ-500-V, T2125, TP-80, grand livre, inventaire) sont des
 * IMPRIMÉS de plusieurs pages composés par le site : en-tête d'entreprise,
 * attestation, blocs de signature, millimétrage. Les redessiner ici voudrait
 * dire les écrire deux fois — et deux formulaires fiscaux qui divergent, c'est
 * une déclaration fausse. La fenêtre affiche les chiffres et commande.
 *
 * ⚠⚠ LE PROFIL D'ENTREPRISE EST ICI DEPUIS #33, ET IL A MANQUÉ TROP LONGTEMPS.
 * Cette fenêtre REFUSE de composer un document tant que le profil est
 * incomplet — et elle renvoyait vers « l'onglet Mon entreprise, dans la fenêtre
 * principale », un onglet devenu inatteignable dès que la section est passée
 * ancrable (2.8.0). On pouvait donc rester bloqué net, sans aucune sortie.
 * Trouvé par l'audit de couverture (#32). L'aide-mémoire l'a suivi.
 * ⚠ L'onglet « Inventaire » de l'écran web n'a jamais manqué : c'est un des
 * DOCUMENTS (inventaire de fin d'exercice).
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, JS_TUILES, CSS_JOUR, ICO, TETE, LIEU } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('impot');

const CSS = `
/* (2026-11-19, banc des tableaux rognés : +123 px à 1080) « Par période » porte SIX colonnes de montants, « Taxe nette » trois avec un
   libellé qui passe à la ligne : la place va à celle qui en a besoin. */
.cx-deux.moitie.imp-tps{grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr)}
/* Et sur une fenêtre étroite (détachée, ou sous Linux où la police est plus large — travail « contrastes » : +111 px), les
   deux tableaux de MONTANTS se resserrent : rien ne s'y abrège, un montant ne se coupe pas. */
@media (max-width:1250px){.imp-tps :is(td,th){padding-left:.38rem!important;padding-right:.38rem!important}
  .imp-tps td.arg,.imp-tps tr.total td{font-size:.8rem}.imp-tps th{font-size:.62rem;letter-spacing:.04em}}

:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:var(--f-page);color:var(--tx);
  font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  display:flex;flex-direction:column;overflow:hidden}
.tete{flex:0 0 auto;display:flex;align-items:center;gap:.7rem;
  padding:.6rem 1.1rem;border-bottom:1px solid var(--v08);
  background:linear-gradient(180deg,#131c2b,#0e1522)}
/* Aucune glissiere (2026-10-16) : le corps ne defile plus, les listes longues
   se paginent (data-pages, JS_PAGES du socle). */
.corps{flex:1 1 auto;min-height:0;overflow:hidden}
.barreoutils{flex:0 0 auto;display:flex;gap:.5rem;align-items:center;flex-wrap:wrap}
/* ── LA GRAMMAIRE DE LA COMPTABILITE (2026-10-16, esquisse Impot.dc) ──
   Tete : titre, onglets segmentes (#onglets), resume, puis l annee et le geste
   principal (#actions) — les deux redessines a chaque vue. Corps (.cx) : quatre
   chiffres, les avis en PASTILLES (detail au clic), puis deux moities. */
.ed-seg:empty{display:none}
.tete .ed-seg button{white-space:nowrap}
.cx>.sz-pagee,.cx-col>.sz-pagee{flex:1 1 0;min-height:0}
.cx-deux,.cx-trois{grid-template-rows:minmax(0,1fr)}
.cx-trois{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.9rem}
.cx>.cx-trois{flex:1 1 0;min-height:0}
.cx-etat.fort:not(:last-child){border-bottom:1px solid var(--v08)}
.cx-col{display:flex;flex-direction:column;gap:.9rem;min-height:0;min-width:0;overflow:hidden}
.cx-col>.cx-carte{flex:0 1 auto}
.cx-col>.cx-carte.sz-pagee{flex:1 1 0;min-height:0}
.cx-carte>[data-perv]:not([hidden]){flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:.4rem}
[data-perv]>[data-pages]{flex:1 1 auto;min-height:0}
details.cx-det>summary{list-style:none;cursor:pointer;display:inline-flex}
details.cx-det>summary::-webkit-details-marker{display:none}
details.cx-det>.cx-sub{margin:.4rem 0 0 .2rem;max-width:60rem}
.cx-etat .sub{font-size:.6875rem;color:var(--tx3);margin-left:.4rem}
.cx-tuile .t{font-weight:600;font-size:.88rem}
.cx-tuile .d{font-size:.74rem;color:var(--tx2);line-height:1.4;flex:1 1 auto}
.docs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.8rem}
select,button{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.3rem .55rem;cursor:pointer}
select:focus,button:focus{outline:none;border-color:var(--or)}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.4;cursor:default}
button.mini{padding:.12rem .42rem;font-size:.74rem}
button.actif{border-color:var(--or);background:rgba(var(--or-rgb),.14)}
button.prim{background:var(--or);border-color:var(--or);color:#1a1208;font-weight:700}
button.prim:hover:not(:disabled){background:var(--or-clair)}
table{width:100%;border-collapse:collapse;font-size:.84rem}
thead th{text-align:left;padding:.24rem .4rem;font-size:.6875rem;text-transform:uppercase;
  letter-spacing:.06em;color:var(--tx2);font-weight:700;border-bottom:1px solid var(--v10)}
tbody td{padding:.28rem .4rem;border-top:1px solid var(--v055)}
tbody .arg{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
tbody tr.total td{border-top:2px solid var(--v22);font-weight:700}
tbody tr.credit td{color:var(--tx-ok)}
/* Un graphe MINUSCULE, en barres : douze mois se lisent d un coup d oeil, et
   une colonne vide dit tout de suite qu il n y a rien eu ce mois-la. */
.graphe{display:flex;align-items:flex-end;gap:.25rem;height:5rem;margin-top:.4rem}
.graphe .b{flex:1 1 0;background:rgba(var(--or-rgb),.5);border-radius:3px 3px 0 0;min-height:2px}
.graphe .b:hover{background:var(--or)}
.mois{display:flex;gap:.25rem;margin-top:.2rem}
.mois span{flex:1 1 0;text-align:center;font-size:.6875rem;color:var(--tx3)}
.aide{font-size:.75rem;color:var(--tx2);line-height:1.45}
/* ── Onglets « Mon entreprise » et « Aide-mémoire » (#33) ── */
.deux{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 .7rem}
label.champ{display:block;margin:0 0 .7rem}
label.champ .lbl{display:block;font-size:.6875rem;text-transform:uppercase;letter-spacing:.05em;
  color:var(--tx2);margin:0 0 .22rem}
label.champ .req{color:var(--tx-att);text-transform:none;letter-spacing:0;font-size:.6875rem}
label.champ .sub{display:block;font-size:.6875rem;color:var(--tx3);margin:.2rem 0 0;line-height:1.45}
input.t,select.t{width:100%;background:var(--f-champ);border:1px solid var(--v12);border-radius:8px;
  color:var(--tx);font:inherit;font-size:.85rem;padding:.4rem .55rem}
input.t.mono{font-family:Consolas,monospace;font-size:.8rem;text-transform:uppercase}
input.t:focus,select.t:focus{outline:none;border-color:var(--or)}
input.t:disabled,select.t:disabled{opacity:.45}
button .n{display:inline-block;margin-left:.3rem;font-size:.6875rem;font-weight:700;
  background:rgba(148,163,184,.18);border-radius:99px;padding:0 .4rem}
button .n.hi{background:rgba(245,158,11,.28);color:var(--tx-att)}
.liens{display:flex;gap:.9rem;flex-wrap:wrap;margin-top:.9rem;font-size:.76rem}
.liens a{color:var(--tx-or);text-decoration:none}
.liens a:hover{text-decoration:underline}
.sstitre{font-size:.6875rem;text-transform:uppercase;letter-spacing:.06em;color:var(--tx3);
  font-weight:700;margin:.6rem 0 .3rem}
.ech{display:flex;gap:.6rem;align-items:flex-start;padding:.3rem .45rem;margin:0 0 .25rem;
  border-radius:7px;border:1px solid rgba(var(--or-rgb),.32);background:rgba(var(--or-rgb),.06)}
.ech.passe{border-color:transparent;background:transparent;color:var(--tx3)}
.ech .d{font-family:Consolas,monospace;font-size:.72rem;color:var(--tx-or);white-space:nowrap;min-width:6.6rem}
.ech.passe .d{color:var(--tx3)}
.ech strong{display:block;font-size:.8rem;font-weight:600}
.ech.passe strong{font-weight:400}
.ech .dt{display:block;font-size:.6875rem;color:var(--tx3)}
.ded{padding:.28rem 0;border-bottom:1px solid var(--v055)}
.ded strong{display:block;font-size:.78rem}
.ded .dt{display:block;font-size:.6875rem;color:var(--tx3)}
.form{display:flex;align-items:center;gap:.5rem;padding:.28rem 0;
  border-bottom:1px solid var(--v055)}
.form .code{font-family:Consolas,monospace;font-size:.74rem;font-weight:700;color:var(--tx-or);
  min-width:5.4rem;flex:0 0 auto}
.form .dt{flex:1 1 auto;font-size:.73rem;color:var(--tx2)}
.form a.mini{text-decoration:none;color:var(--tx);border:1px solid var(--v16);
  border-radius:7px;padding:.12rem .42rem;font-size:.74rem;white-space:nowrap}
.form a.mini:hover{background:var(--v10)}
.vide{padding:1.2rem .6rem;text-align:center;color:var(--tx2);font-size:.84rem}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;
  padding:.5rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-att)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}

[data-perv][hidden]{display:none}

/* ══ LA REFONTE (2026-10-25, sa demande : « une interface plus claire, plus professionnelle, et les onglets aussi ») ══
   Les ONGLETS quittent la tête (ils s y serraient contre le titre) : une barre pleine largeur, une icône par
   onglet, l onglet courant souligné en caramel ; l année et le geste principal à droite de la même barre. */
.ong-barre{flex:0 0 auto;display:flex;align-items:flex-end;gap:1rem;padding:0 1.3rem;border-bottom:1px solid var(--v10);background:var(--f-page)}
.ongf{display:flex;gap:.25rem;flex:1 1 auto;min-width:0}
.ongf button{display:inline-flex;align-items:center;gap:.5rem;background:transparent;border:0;border-bottom:2px solid transparent;
  border-radius:0;padding:.85rem .95rem .7rem;color:var(--tx2);font-size:.88rem;font-weight:550;white-space:nowrap}
.ongf button svg{width:17px;height:17px;flex:0 0 auto}
.ongf button:hover:not(:disabled){background:transparent;color:var(--tx)}
.ongf button.on{color:var(--tx);border-bottom-color:var(--or);font-weight:700}
.ongf button.on svg{color:var(--tx-or)}
/* Le mode jour habille les boutons en cartes blanches : pas les onglets. */
html.jour .ongf button,html.jour .ongf button:hover:not(:disabled){background:transparent;border-color:transparent;border-bottom-color:transparent;box-shadow:none}
html.jour .ongf button.on{border-bottom-color:var(--or)}
.ongf .n{margin-left:.15rem}
.ong-barre .cx-actions{display:flex;gap:.55rem;align-items:center;padding:.5rem 0}
.tete h1{font-size:1.05rem}
.corps.cx{padding:1.1rem 1.3rem}
/* ── MON ENTREPRISE : la fiche ── */
.ent{display:flex;flex-direction:column;gap:1rem;min-height:0}
.ent-id{display:flex;align-items:center;gap:1rem;flex-wrap:wrap;padding:1rem 1.2rem;border-radius:14px;
  background:linear-gradient(135deg,rgba(var(--or-rgb),.10),rgba(var(--or-rgb),.02));border:1px solid rgba(var(--or-rgb),.28)}
.ent-id .mono{width:3rem;height:3rem;border-radius:12px;display:flex;align-items:center;justify-content:center;
  font:700 1.45rem Georgia,"Times New Roman",serif;background:var(--or);color:#1a1208;flex:0 0 auto}
.ent-nom{display:flex;flex-direction:column;min-width:0;flex:1 1 14rem}
.ent-nom strong{font-size:1.15rem;letter-spacing:.01em}
.ent-nom span{font-size:.8rem;color:var(--tx2)}
.ent-etat{display:flex;flex-direction:column;font-weight:700;font-size:.84rem;padding:.4rem .8rem;border-radius:10px}
.ent-etat small{font-weight:400;font-size:.72rem}
.ent-etat.ok{color:var(--tx-ok);background:rgba(34,197,94,.10);border:1px solid rgba(34,197,94,.30)}
.ent-etat.manque{color:var(--tx-att);background:rgba(245,158,11,.10);border:1px solid rgba(245,158,11,.32)}
.ent-liens{display:flex;gap:.45rem;flex-wrap:wrap;width:100%;padding-top:.2rem}
.ent-liens a{font-size:.76rem;color:var(--tx-or);text-decoration:none;padding:.22rem .65rem;border-radius:999px;border:1px solid var(--v14);background:var(--v03)}
.ent-liens a:hover{background:var(--v08)}
/* Le jour, sur le fond teinté du bandeau, le caramel tombait à 4.07 ; le vert de l état à 4.13 : textes plus foncés. */
html.jour .ent-liens a{color:var(--tx);background:#ffffff}
html.jour .ent-etat.ok{color:#1b5631;background:#e4f1e6}
html.jour .ent-etat.manque{color:#6e4308;background:#fbf0dc}
.ent-grille{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:1rem;align-items:start}
.ent-col{display:flex;flex-direction:column;gap:1rem;min-width:0}
.sec{border:1px solid var(--v10);border-radius:14px;background:var(--f-carte);padding:1rem 1.15rem 1.05rem}
.sec>header{display:flex;gap:.75rem;align-items:flex-start;margin-bottom:.85rem}
.sec-ic{width:2rem;height:2rem;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;
  background:rgba(var(--or-rgb),.12);color:var(--tx-or);flex:0 0 auto}
.sec-ic svg{width:18px;height:18px}
.sec h2{margin:0;font-size:.95rem}
.sec header p{margin:.1rem 0 0;font-size:.76rem;color:var(--tx2);line-height:1.4}
.chps{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.75rem .9rem}
.chp{display:flex;flex-direction:column;gap:.3rem;min-width:0}
.chp.large{grid-column:1/-1}
.chp-l{display:flex;align-items:baseline;justify-content:space-between;gap:.5rem;font-size:.78rem;color:var(--tx2);font-weight:600}
.chp-l .req{color:var(--tx-att)}
.chp-a{font-size:.7rem;color:var(--tx3);line-height:1.35}
.chp .t{padding:.5rem .65rem;font-size:.88rem}
.et-ok{font-size:.68rem;color:var(--tx-ok);font-weight:600}
.et-manque{font-size:.68rem;color:var(--tx-att);font-weight:700}
.et-vide{font-size:.68rem;color:var(--tx3);font-weight:500}
/* ── DOCUMENTS : groupés ── */
.doc-grp{display:flex;flex-direction:column;gap:.55rem}
.doc-grp h3{margin:.2rem 0 0;font-size:.72rem;text-transform:uppercase;letter-spacing:.07em;color:var(--tx3)}
.docs{grid-template-columns:repeat(2,minmax(0,1fr))}
.docs-col{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem;align-items:start}
.cx-tuile{padding:.9rem 1rem;gap:.55rem}
@media (max-width:1180px){.ent-grille{grid-template-columns:minmax(0,1fr)}.docs-col{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}
`;

/**
 * Page complète de la fenêtre native « Fiscalité et impôt ».
 * `onglet` = 'revenus', 'documents', 'entreprise' ou 'memo' pour ouvrir dessus.
 * ⚠ Sans ce paramètre, le garde-fou ne dessinerait que l'onglet des taxes : il
 * ne simule aucun clic, et les deux autres resteraient dans l'ombre.
 */
function pageImpot(onglet) {
  /* (2026-11-18, sa demande) « Mon entreprise » est passée dans Configuration : la même vue, ouverte SEULE (mode
     « entreprise-seule », clé d'ancrage « entreprise »), sans les onglets de la fiscalité. Ici elle n'est plus un onglet. */
  const seule = String(onglet || '') === 'entreprise-seule';
  const ok = ['revenus', 'documents', 'memo'];
  const depart = seule ? 'entreprise' : ((ok.indexOf(String(onglet || '')) >= 0) ? String(onglet) : 'taxes');
  return `${TETE()}
<title>${seule ? T("Mon entreprise — Administration Sandriza") : T("Fiscalité et impôt — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete" id="tete"><span class="ico">${ICO.impot}</span><h1>${seule ? T("Mon entreprise") : T("Fiscalité et impôt")}</h1>
  <span class="cx-resume" id="sous"></span></div>
<div class="ong-barre" id="barre-onglets"><nav class="ongf" id="onglets" role="tablist" aria-label="${T("Sections de la fiscalité")}"></nav>
  <div class="cx-actions" id="actions"></div></div>
<div class="corps cx" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}${JS_TUILES('impot')}
  var corps = document.getElementById('corps');

  var D = null;
  var ONGLET = '${depart}';
  var SEULE = ${seule ? 'true' : 'false'};   // « Mon entreprise » ouverte depuis Configuration
  var ANNEE = 0;
  var TRIM = 0;             // trimestre choisi pour les documents trimestriels
  var OCCUPE = false;
  /* ⚠ LE PROFIL ET L AIDE-MEMOIRE SE LISENT A PART, ET SEULEMENT QUAND ON
     OUVRE LEUR ONGLET. Les charger avec le reste ferait attendre l ecran
     d ouverture pour deux panneaux qu on consulte quelques fois par annee. */
  var PROFIL = null;        // impot:profil — le profil COMPLET, editable
  var PROFIL_LU = '';      // le profil tel que LU au serveur (JSON), pour savoir s il a change
  /* ⚠ LA SAISIE DU PROFIL SURVIT AUX REDESSINS (2026-10-25, audit). dessiner()
     refait les champs depuis PROFIL : un aller-retour d onglet, ou une
     actualisation poussee par la coquille, rendait NEQ, TPS et TVQ a leur
     valeur lue. On releve les champs dans PROFIL.profil avant chaque dessin. */
  var CHAMPS_E = [['e-nom','name'],['e-neq','neq'],['e-ne','sinBn'],['e-type','type'],['e-tps','tpsNo'],['e-tvq','tvqNo'],
    ['e-ca','caNo'],['e-adresse','address'],['e-ville','city'],['e-cp','postal'],['e-tel','phone'],['e-courriel','email']];
  function profilVu(p){ var o = {}; CHAMPS_E.forEach(function(c){ o[c[1]] = String((p && p[c[1]]) || ''); }); return JSON.stringify(o); }
  function releverProfil(){
    if (!PROFIL || !document.getElementById('e-nom')) return;
    PROFIL.profil = PROFIL.profil || {};
    CHAMPS_E.forEach(function(c){ var el = document.getElementById(c[0]); if (el) PROFIL.profil[c[1]] = el.value; });
  }
  function profilModifie(){ releverProfil(); return !!PROFIL && !RO && profilVu(PROFIL.profil) !== PROFIL_LU; }
  var MEMO = null;          // impot:memo — echeances, deductions, formulaires
  var RO = true;            // pas de droit d ecriture tant qu on ne l a pas lu

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne donne pas accès à la fiscalité.")}',
    indisponible:       '${T("L’administration n’est pas encore chargée dans la fenêtre principale.")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    document_inconnu:   '${T("Ce document n’existe pas.")}',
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

  /* ── LES DOCUMENTS ─────────────────────────────────────────────────────────
     ⚠ CHACUN DIT A QUOI IL SERT ET A QUI IL VA. Un nom de formulaire seul
     (<< FPZ-500-V >>) ne dit rien a qui ne le manipule pas tous les jours. */
  var DOCS = [
    { cle: 'tps-trim', trim: true, titre: '${T("Remise TPS / TVQ — trimestrielle")}',
      desc: '${T("GST34 (ARC) et FPZ-500-V (Revenu Québec) pour un trimestre, avec les crédits sur intrants déjà déduits.")}' },
    { cle: 'tps-annuel', trim: false, titre: '${T("Remise TPS / TVQ — annuelle")}',
      desc: '${T("Le même sommaire pour l’année entière, si votre fréquence de remise est annuelle.")}' },
    { cle: 't2125', trim: false, titre: '${T("T2125 — État des résultats (fédéral)")}',
      desc: '${T("Revenus et dépenses ventilés par ligne fiscale, prêts à reporter dans votre déclaration.")}' },
    { cle: 'tp80', trim: false, titre: '${T("TP-80-V — État des résultats (Québec)")}',
      desc: '${T("L’équivalent québécois, aux mêmes chiffres.")}' },
    { cle: 'grand-livre', trim: false, titre: '${T("Grand livre des ventes")}',
      desc: '${T("Chaque vente de l’année, avec la TPS et la TVQ perçues — le registre que demande un comptable.")}' },
    { cle: 'inventaire', trim: false, titre: '${T("Inventaire de fin d’exercice")}',
      desc: '${T("La valeur du stock à la date de clôture, au coût — nécessaire au calcul du coût des marchandises vendues.")}' }
  ];

  /* Les icônes des onglets (trait courant : elles suivent le thème). */
  var IC_O = {
    taxes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/></svg>',
    revenus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    documents: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>',
    entreprise: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21h18M5 21V8l7-4 7 4v13"/><path d="M9 21v-5h6v5M9 11h.01M15 11h.01"/></svg>',
    memo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>'
  };
  /* Le résumé de la tête : un montant NÉGATIF est un remboursement — il se dit « en votre faveur »,
     dans la monnaie du poste (le site l envoie en « -52.55 $ »). */
  function resumeTete(){
    var t = D.taxes || {}, v = parseFloat(String(t.totalRemettre || '0').replace(/[^0-9.,-]/g, '').replace(',', '.')) || 0;
    return (D.profil.nom || '${T("entreprise sans nom")}') + ' · ' + D.annee + ' · '
      + (v < 0 ? szArgent(-v) + ' ${T("en votre faveur")}' : szArgent(v) + ' ${T("à remettre")}');
  }

  function dessiner(){
    releverProfil();
    if (!D) { corps.innerHTML = '<div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div>'; return; }
    var h = '';

    /* ⚠ LE PROFIL INCOMPLET SE DIT EN HAUT, TOUJOURS : un document imprime sans
       numero de TPS ni de TVQ ne vaut rien, et l on ne s en apercoit qu apres
       l avoir envoye. */
    /* ⚠ L AVIS OFFRE MAINTENANT LA SORTIE. Il renvoyait vers << l onglet Mon
       entreprise, dans la fenetre principale >> — un onglet que plus personne ne
       peut ouvrir depuis que cette section est ancrable. On pouvait donc rester
       bloque net : la fenetre refuse les documents sans profil, et le seul
       endroit ou saisir ce profil etait inatteignable. Rouvert par #33. */
    /* ⚠ LA PASTILLE, PAS LE BANDEAU (grammaire du 2026-10-16) : le titre court
       dans la pastille, la phrase ENTIERE au clic, et la sortie juste a cote. */
    if (!D.profil.complet && ONGLET !== 'entreprise' && !SEULE) {
      h += '<div class="cx-barre"><details class="cx-det"><summary class="cx-averti"><span><b>${T("Profil d’entreprise incomplet")}</b>'
        + ' ${T("· détail")}</span></summary><div class="cx-sub">${T("— il manque le nom, ")}'
        + '${T("le NEQ ou vos numéros de TPS/TVQ. Les documents s’imprimeront sans eux, et ils ne")} '
        + '${T("seront pas recevables. ")}</div></details><button class="mini" data-onglet="entreprise">${T("Compléter maintenant")}</button></div>';
    }

    /* Les onglets segmentes et les gestes vivent dans la TETE (esquisse Impot.dc). */
    var ong = function(cle, ic, lbl, extra){
      return '<button type="button" role="tab" aria-selected="' + (ONGLET === cle) + '" class="' + (ONGLET === cle ? 'on' : '') + '" data-onglet="' + cle + '">'
        + ic + '<span>' + lbl + '</span>' + (extra || '') + '</button>';
    };
    document.getElementById('onglets').innerHTML = SEULE ? '' :
        ong('taxes', IC_O.taxes, 'TPS / TVQ')
      + ong('revenus', IC_O.revenus, '${T("Revenus")}')
      + ong('documents', IC_O.documents, '${T("Documents")}')
      + ong('memo', IC_O.memo, '${T("Aide-mémoire")}');
    /* Le nom de l entreprise passe dans le resume de la tete (il s abrege au
       besoin) : la tete porte deja cinq onglets, l annee et le geste principal. */
    var sr = document.getElementById('sous');
    if (sr) sr.textContent = resumeTete();
    document.getElementById('actions').innerHTML = ''
      /* Le choix d annee n a aucun sens sur le profil ni sur l aide-memoire :
         l un decrit l entreprise, l autre le calendrier a venir. */
      + ((ONGLET === 'entreprise' || ONGLET === 'memo') ? ''
          : '<select id="i-annee" aria-label="${T("Année d’imposition")}">' + (D.annees || []).map(function(a){
              return '<option value="' + a + '"' + (String(a) === String(D.annee) ? ' selected' : '') + '>'
                + a + '</option>'; }).join('') + '</select>')
      /* Le geste principal : un simple changement d onglet (le meme data-onglet
         que l onglet Documents), et sur le profil, son enregistrement. */
      + (ONGLET === 'entreprise'
          ? ((PROFIL && !RO) ? '<button class="prim" id="e-enr">${T("Enregistrer le profil")}</button>' : '')
          : (ONGLET === 'documents' ? '' : '<button type="button" class="prim" data-onglet="documents">${T("Documents de l’exercice")}</button>'));

    if (ONGLET === 'revenus') h += vueRevenus();
    else if (ONGLET === 'documents') h += vueDocuments();
    else if (ONGLET === 'entreprise') h += vueEntreprise();
    else if (ONGLET === 'memo') h += vueMemo();
    else h += vueTaxes();

    corps.innerHTML = h;
    brancher();
  }

  /* ── MON ENTREPRISE (#33) ──────────────────────────────────────────────────
     ⚠ CET ONGLET MANQUAIT, ET C ETAIT UNE IMPASSE : la fenetre refuse de
     composer les formulaires tant que le profil est incomplet, et le seul
     ecran ou le saisir etait l ancien onglet web, devenu inatteignable.
     ⚠ ON N ENREGISTRE PAS AU FIL DE LA FRAPPE. Un numero de TVQ a moitie tape
     serait pousse dans le nuage a chaque caractere, et un formulaire compose
     entre-temps le porterait tel quel. Un seul bouton, un seul enregistrement.
     ⚠ AUCUN FORMAT N EST REFUSE : un NEQ que le Registraire accepte et que nous
     refuserions empecherait de travailler pour rien. On SIGNALE ce qui manque. */
  var LIENS_OFFICIELS = [
    ['https://www.registreentreprises.gouv.qc.ca', '${T("Registraire des entreprises (REQ)")}'],
    ['https://www.canada.ca/fr/agence-revenu/services/services-electroniques/services-electroniques-entreprises/mon-dossier-entreprise.html', '${T("Mon dossier d’entreprise — ARC")}'],
    ['https://rqen.revenuquebec.ca', '${T("Mon dossier — Revenu Québec")}']
  ];

  /* ══ MON ENTREPRISE — LA FICHE (2026-10-25, sa demande : « plus clair, plus professionnel ») ══
     En haut, l IDENTITÉ en un coup d oeil (monogramme, raison sociale, type, état
     du profil, liens officiels) ; dessous, quatre sections nommées, chacune avec
     ce qu elle sert à remplir. Les champs courts vont par deux. Chaque numéro dit
     s il est renseigné. ⚠ Les IDENTIFIANTS des champs ne changent pas (e-nom,
     e-neq, e-ne, e-ca, e-type, e-tps, e-tvq, e-adresse, e-ville, e-cp, e-tel,
     e-courriel) : enregistrerProfil les lit. */
  var IC_E = {
    id: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="11" r="2.5"/><path d="M5.5 17c.8-1.8 2-2.6 3.5-2.6s2.7.8 3.5 2.6M14.5 9.5h4M14.5 13h4"/></svg>',
    taxe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>',
    etiq: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/></svg>',
    lieu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>'
  };
  function champE(id, lbl, val, aide, opts){
    var o = opts || {};
    var rempli = String(val || '').trim() !== '';
    var etat = o.statut ? (rempli ? '<span class="et-ok">✓ ${T("renseigné")}</span>'
      : (o.obligatoire ? '<span class="et-manque">${T("à compléter")}</span>' : '<span class="et-vide">${T("facultatif")}</span>')) : '';
    return '<label class="chp' + (o.large ? ' large' : '') + '" for="' + id + '"><span class="chp-l"><span>' + esc(lbl)
      + (o.obligatoire && !o.statut ? ' <span class="req">*</span>' : '') + '</span>' + etat + '</span>'
      + '<input class="t' + (o.mono ? ' mono' : '') + '" id="' + id + '" value="' + esc(val || '') + '"'
      + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.max ? ' maxlength="' + o.max + '"' : '')
      + (o.filtre ? ' data-sz-filtre="' + o.filtre + '"' + (o.filtre === 'chiffres' ? ' inputmode="numeric"' : '') : '') + (RO ? ' disabled' : '') + '>'
      + (aide ? '<span class="chp-a">' + esc(aide) + '</span>' : '') + '</label>';
  }
  function section(ic, titre, desc, corpsS){
    return '<section class="sec"><header><span class="sec-ic">' + ic + '</span><div><h2>' + titre + '</h2>'
      + (desc ? '<p>' + desc + '</p>' : '') + '</div></header><div class="sec-corps">' + corpsS + '</div></section>';
  }
  function vueEntreprise(){
    if (!PROFIL) return '<div class="vide charge">${T("Lecture du profil…")}</div>';
    var p = PROFIL.profil || {};
    var typeL = ''; ((PROFIL && PROFIL.types) || []).forEach(function(t){ if (t.v === p.type) typeL = t.l; });
    var nom = String(p.name || '').trim();
    var h = '<div class="ent">';
    /* L IDENTITÉ */
    h += '<div class="ent-id"><div class="mono" aria-hidden="true">' + esc((nom || '?').charAt(0).toUpperCase()) + '</div>'
      + '<div class="ent-nom"><strong>' + esc(nom || '${T("Entreprise sans nom")}') + '</strong>'
      + '<span>' + esc(typeL) + (p.neq ? ' · NEQ ' + esc(p.neq) : '') + (p.city ? ' · ' + esc(p.city) : '') + '</span></div>'
      + (PROFIL.complet
          ? '<span class="ent-etat ok">✓ ${T("Profil complet")}<small>${T("vos documents fiscaux se remplissent tout seuls")}</small></span>'
          : '<span class="ent-etat manque">${T("Profil incomplet")}<small>${T("il manque le nom, le NEQ ou un numéro de taxe")}</small></span>')
      + '<div class="ent-liens">' + LIENS_OFFICIELS.map(function(l){
          return '<a href="' + esc(l[0]) + '" target="_blank" rel="noopener">' + esc(l[1]) + ' ↗</a>'; }).join('') + '</div></div>';
    /* LES QUATRE SECTIONS */
    h += '<div class="ent-grille"><div class="ent-col">';
    h += section(IC_E.id, '${T("Identité légale")}', '${T("Telle qu’inscrite au Registraire des entreprises.")}',
      '<div class="chps">'
      + champE('e-nom', '${T("Raison sociale")}', p.name, '', { obligatoire: true, large: true, max: 120 })
      + '<label class="chp large" for="e-type"><span class="chp-l"><span>${T("Type d’entreprise")}</span></span>'
      + '<select class="t" id="e-type"' + (RO ? ' disabled' : '') + '>'
      + ((PROFIL && PROFIL.types) || []).map(function(t){
          return '<option value="' + esc(t.v) + '"' + (p.type === t.v ? ' selected' : '') + '>' + esc(t.l) + '</option>'; }).join('')
      + '</select></label>'
      + champE('e-neq', '${T("NEQ (Québec)")}', p.neq, '${T("10 chiffres · Registraire des entreprises")}', { mono: true, obligatoire: true, statut: true, max: 10, filtre: 'chiffres' })
      + champE('e-ne', '${T("Numéro d’entreprise (NE)")}', p.sinBn, '${T("9 chiffres · Agence du revenu du Canada")}', { mono: true, statut: true, max: 20, filtre: 'code' })
      + '</div>');
    h += section(IC_E.taxe, '${T("Numéros de taxes")}', '${T("Imprimés sur vos factures et vos remises TPS / TVQ.")}',
      '<div class="chps">'
      + champE('e-tps', 'TPS / TVH', p.tpsNo, '${T("123456789 RT0001 · ARC")}', { mono: true, obligatoire: true, statut: true, max: 30, filtre: 'code' })
      + champE('e-tvq', 'TVQ', p.tvqNo, '${T("1234567890 TQ0001 · Revenu Québec")}', { mono: true, obligatoire: true, statut: true, max: 30, filtre: 'code' })
      + '</div>');
    h += '</div><div class="ent-col">';
    h += section(IC_E.etiq, '${T("Étiquettes de vêtements")}', '${T("Le numéro CA du Bureau de la concurrence, imprimé sur les étiquettes de composition.")}',
      '<div class="chps">'
      + champE('e-ca', '${T("Numéro CA")}', p.caNo, p.caNo ? '' : '${T("Vide : les étiquettes portent « CA xxxxxxx » et l’export attend le vrai numéro.")}', { mono: true, statut: true, large: true, ph: 'CA 000000', max: 20 })
      + '</div>');
    h += section(IC_E.lieu, '${T("Coordonnées")}', '${T("L’en-tête de vos documents fiscaux et de vos factures.")}',
      '<div class="chps">'
      + champE('e-adresse', '${T("Adresse")}', p.address, '', { large: true, max: 120 })
      + champE('e-ville', '${T("Ville")}', p.city, '', { max: 60 })
      + champE('e-cp', '${T("Code postal")}', p.postal, '', { mono: true, max: 10 })
      + champE('e-tel', '${T("Téléphone")}', p.phone, '', { max: 30 })
      + champE('e-courriel', '${T("Courriel professionnel")}', p.email, '', { max: 120 })
      + '</div>');
    h += '</div></div></div>';
    return h;
  }

  /* ── AIDE-MEMOIRE (#33) ────────────────────────────────────────────────────
     ⚠ LE CONTENU EST SERIALISE PAR LE COEUR, jamais recopie ici : deux listes
     d echeances a tenir d accord finiraient par diverger, et ce qui manquerait
     est exactement ce qu on oublierait de remettre au fisc. */
  function jourLigne(j){
    return '<div class="ech' + (j.passee ? ' passe' : '') + '">'
      + '<span class="d">' + esc(j.date) + '</span>'
      + '<span><strong>' + esc(j.libelle) + (j.passee ? ' ✓' : '') + '</strong>'
      + '<span class="dt">' + esc(j.note) + '</span></span></div>';
  }

  function vueMemo(){
    if (!MEMO) return '<div class="vide charge">${T("Lecture de l’aide-mémoire…")}</div>';
    /* L avis devient une PASTILLE en tete (la phrase entiere au clic), puis trois
       colonnes, chacune paginee : rien ne defile. */
    var h = '<div class="cx-barre"><details class="cx-det"><summary class="cx-info"><span><b>${T("À titre indicatif seulement.")}</b>'
      + ' ${T("· détail")}</span></summary><div class="cx-sub">${T("<strong>À titre indicatif seulement.</strong> Les lois fiscales changent ")}'
      + '${T("chaque année : faites confirmer votre situation par un comptable agréé. Les chiffres viennent")} '
      + '${T("des ventes de")} ' + esc(MEMO.marque) + '.</div></details></div>';

    h += '<div class="cx-trois">';
    h += '<div class="cx-carte sz-pagee"><h2>${T("Dates limites —")} ' + esc(MEMO.annee) + ' / ' + esc(MEMO.annee + 1) + '</h2>'
      + '<div class="cx-pages" data-pages="impot-echeances">'
      + '<div class="sstitre">${T("Remises TPS / TVQ (trimestriel)")}</div>'
      + (MEMO.remises || []).map(jourLigne).join('')
      + '<div class="sstitre">${T("Déclarations de revenus")}</div>'
      + (MEMO.declarations || []).map(jourLigne).join('')
      + '</div></div>';

    h += '<div class="cx-carte sz-pagee"><h2>${T("Déductions — boutique en ligne")}</h2>'
      + '<div class="cx-pages" data-pages="impot-deductions">'
      + (MEMO.deductions || []).map(function(d){
          return '<div class="ded"><strong><span class="ic">☑</span> ' + esc(d.libelle) + '</strong>'
            + '<span class="dt">' + esc(d.detail) + '</span></div>'; }).join('')
      + '</div></div>';

    h += '<div class="cx-carte sz-pagee"><h2>${T("Formulaires de référence")}</h2>'
      + '<div class="cx-pages" data-pages="impot-formulaires">'
      + (MEMO.formulaires || []).map(function(f){
          return '<div class="form"><span class="code">' + esc(f.code) + '</span>'
            + '<span class="dt">' + esc(f.quoi) + '</span>'
            + (f.lien
                ? '<a class="mini" href="' + esc(f.lien) + '" target="_blank" rel="noopener">${T("Site officiel")}</a>'
                : '<button class="mini" data-onglet="documents">${T("Onglet Documents")}</button>')
            + '</div>'; }).join('')
      + '</div></div>';
    h += '</div>';
    return h;
  }

  var PER = 'tri';   // la periode montree : par trimestre ou par mois
  function vueTaxes(){
    var t = D.taxes;
    /* ⚠ szTuiles(...) ENVELOPPE, il ne remplace rien : le bandeau est ecrit tel
       quel, la piece commune y ajoute le bouton de repli et l etat retenu pour
       ce poste. Voir JS_TUILES dans socle.js. */
    var h = szTuiles('<div class="cx-kpis">'
      + tuile(arg(t.ventesNettes), '${T("Ventes nettes taxables")}', t.nbCommandes + ' ' + (t.nbCommandes > 1 ? '${T("commandes")}' : '${T("commande")}'), '')
      + tuile(arg(t.tps), '${T("TPS perçue (5 %)")}', '${T("à remettre — ARC")}', '')
      + tuile(arg(t.tvq), '${T("TVQ perçue (9,975 %)")}', '${T("à remettre — Revenu Québec")}', '')
      + tuile(arg(t.totalRemettre), '${T("Net à remettre")}', t.enFaveur ? '${T("remboursement en votre faveur")}' : '${T("après crédits sur intrants")}',
          t.enFaveur ? 'ok' : 'or')
      + '</div>');

    /* ⚠ LE SEUIL DE PETIT FOURNISSEUR EST LA PREMIERE QUESTION qu on se pose
       quand on demarre : sous 30 000 $, l inscription n est pas obligatoire. */
    /* ⚠ DEUX COLONNES, PAS SIX ETAGES (sa demande : aucune barre de defilement).
       A gauche : la taxe nette a remettre, puis les avis ; a droite : UNE carte
       par periode (trimestre / mois) au lieu de deux tableaux empiles — avec
       douze mois, l onglet depassait la fenetre de pres de 500 px. */
    /* Les avis deviennent des PASTILLES (grammaire du 2026-10-16) : le mot court
       dans la pastille, la phrase entiere au clic — rien n est efface. */
    var av = '<div class="cx-barre">';
    av += '<details class="cx-det"><summary class="' + (t.souSeuil ? 'cx-bon' : 'cx-averti') + '"><span>'
      + (t.souSeuil
          ? '<b>${T("Sous le seuil de")} ' + arg(t.seuil) + '</b>'
          : '<b>${T("Seuil de")} ' + arg(t.seuil) + ' ${T("dépassé")}</b> ${T("· inscription obligatoire")}')
      + '</span></summary><div class="cx-sub">'
      + (t.souSeuil
          ? ('${T("Vos ventes (")}' + arg(t.ventesNettes) + '${T(") sont sous le seuil de")} ' + arg(t.seuil)
             + ' ${T(": l’inscription aux taxes n’est pas obligatoire. À confirmer avec votre comptable.")}')
          : ('${T("Vos ventes dépassent le seuil de")} ' + arg(t.seuil)
             + ' ${T(": l’inscription aux taxes est obligatoire, et les remises doivent être faites régulièrement.")}'))
      + '</div></details>';

    if ((t.pst || []).length) {
      /* ⚠ LA PST NE SE DECLARE PAS SUR LES MEMES FORMULAIRES : elle se remet a
         CHAQUE province de destination. La taire ferait croire a une remise
         complete alors qu il en manque une par province. */
      av += '<details class="cx-det"><summary class="cx-info"><span><b>${T("PST / RST perçues hors Québec")}</b> : '
        + t.pst.map(function(p){ return esc(p.province) + ' ' + arg(p.montant); }).join(' · ')
        + '</span></summary><div class="cx-sub">${T("<strong>Taxes provinciales perçues (PST / RST)</strong> — ")}'
        + '${T("à remettre à CHAQUE province séparément, elles ne sont ni dans les chiffres")} '
        + '${T("ci-dessus ni dans GST34 / FPZ-500-V :")} '
        + t.pst.map(function(p){
            return '<span class="rf-pill bleu">' + esc(p.province) + ' : ' + arg(p.montant) + '</span>'; }).join(' ')
        + '</div></details>';
    }
    av += '</div>';
    h += av;

    var remb = '';
    if (t.nbRemb) {
      remb = '<div class="cx-sub">↩ ' + t.nbRemb + ' '
        + (t.nbRemb > 1 ? '${T("remboursements déduits")}' : '${T("remboursement déduit")}')
        + ' ${T("de ces chiffres : −")}' + arg(t.rembSousTotal)
        + ' ${T("taxable, −")}' + arg(t.rembTps) + ' ${T("TPS")}, −' + arg(t.rembTvq) + ' ${T("TVQ.")}</div>';
    }

    h += '<div class="cx-deux moitie imp-tps"><div class="cx-col">';
    h += '<div class="cx-carte"><h2>${T("Taxe nette")} ${T("à remettre")} <span class="cx-sub">${T("après crédits sur intrants")} ${T("(CTI / RTI)")}</span></h2>'
      + '<table><thead><tr><th></th><th style="text-align:right">TPS</th>'
      + '<th style="text-align:right">TVQ</th><th style="text-align:right">${T("Total")}</th></tr></thead><tbody>'
      + '<tr><td>${T("Taxes perçues sur les ventes")}</td><td class="arg">' + arg(t.tps)
      + '</td><td class="arg">' + arg(t.tvq) + '</td><td class="arg">' + arg(t.total) + '</td></tr>'
      + '<tr class="credit"><td>${T("Moins : taxes payées sur les dépenses")}</td><td class="arg">−' + arg(t.cti)
      + '</td><td class="arg">−' + arg(t.rti) + '</td><td class="arg">−' + arg(t.ctiTotal) + '</td></tr>'
      + '<tr class="total"><td>${T("Net à remettre")}</td><td class="arg">' + arg(t.tpsRemettre)
      + '</td><td class="arg">' + arg(t.tvqRemettre) + '</td><td class="arg">'
      + arg(t.totalRemettre) + '</td></tr>'
      + '</tbody></table>'
      + '<div class="cx-sub">'
      + (t.aucunCredit
          ? '${T("Aucune taxe payée sur des dépenses n’est saisie — vos crédits sur intrants sont donc à zéro. Saisissez vos dépenses avec leur TPS et leur TVQ pour les récupérer.")}'
          : '${T("Un montant négatif est un remboursement de taxe en votre faveur, pas une erreur.")}')
      + '</div>' + remb + '</div>';
    h += '</div><div class="cx-col">';

    h += '<div class="cx-carte sz-pagee"><h2>${T("Par période")}<span class="droite"><span class="ed-seg">'
      + '<button type="button" data-per="tri" class="' + (PER === 'tri' ? 'on' : '') + '">${T("Par trimestre")}</button>'
      + '<button type="button" data-per="mois" class="' + (PER === 'mois' ? 'on' : '') + '">${T("Par mois")}</button></span></span></h2>'
      + '<div data-perv="tri"' + (PER === 'tri' ? '' : ' hidden') + '><div class="cx-sub">${T("fréquence de remise habituelle d’une PME")}</div>'
      + '<div class="cx-pages" data-pages="impot-trimestres"><table><thead><tr><th>${T("Trimestre")}</th><th style="text-align:right">${T("Ventes nettes")}</th>'
      + '<th style="text-align:right">TPS</th><th style="text-align:right">TVQ</th>'
      + '<th style="text-align:right">${T("À remettre")}</th><th style="text-align:right">${T("Cmdes")}</th></tr></thead><tbody>'
      + (t.trimestres || []).map(function(q){
          return '<tr><td style="white-space:nowrap">' + esc(nomTrim(q)) + '</td><td class="arg">' + arg(q.net)
            + '</td><td class="arg">' + arg(q.tps) + '</td><td class="arg">' + arg(q.tvq)
            + '</td><td class="arg">' + arg(q.total) + '</td><td class="arg">' + q.n + '</td></tr>';
        }).join('')
      + '<tr class="total"><td>${T("Année")} ' + D.annee + '</td><td class="arg">' + arg(t.ventesNettes)
      + '</td><td class="arg">' + arg(t.tps) + '</td><td class="arg">' + arg(t.tvq)
      + '</td><td class="arg">' + arg(t.total) + '</td><td class="arg">' + t.nbCommandes + '</td></tr>'
      + '</tbody></table></div></div>'
      + '<div data-perv="mois"' + (PER === 'mois' ? '' : ' hidden') + '><div class="cx-pages" data-pages="impot-mois"><table><thead><tr><th>${T("Mois")}</th><th style="text-align:right">${T("Ventes nettes")}</th>'
      + '<th style="text-align:right">TPS</th><th style="text-align:right">TVQ</th>'
      + '<th style="text-align:right">${T("Cmdes")}</th></tr></thead><tbody>'
      + (t.mensuel || []).map(function(m, i){
          return '<tr><td>' + esc(nomMois(m.mois, i, 'long')) + '</td><td class="arg">' + arg(m.net)
            + '</td><td class="arg">' + arg(m.tps) + '</td><td class="arg">' + arg(m.tvq)
            + '</td><td class="arg">' + m.n + '</td></tr>';
        }).join('') + '</tbody></table></div></div></div>';
    h += '</div></div>';
    return h;
  }

  function vueRevenus(){
    var r = D.revenus;
    /* Deux colonnes (aucune barre de defilement) : resultats et encaissements a
       gauche, depenses et graphique a droite. */
    var h = '<div class="cx-deux moitie"><div class="cx-col">' + '<div class="cx-carte"><h2>${T("État des résultats")} <span class="cx-sub">${T("T2125 fédéral · TP-80-V Québec")}</span></h2>'
      + rang('${T("Ventes brutes de marchandises")}', arg(r.brut), '${T("ligne")} 8000')
      + rang('${T("Remises et coupons")}', '−' + arg(r.remises), '')
      + (r.nbRemb ? rang('${T("Remboursements émis")}', '−' + arg(r.rembourse), r.nbRemb + ' ${T("remb.")}') : '')
      + rang('${T("Revenus d’expédition facturés")}', arg(r.livraison), '${T("ligne")} 8290')
      /* (2026-10-25, audit) Le site compte la recuperation de DPA des vehicules
         dans le total des revenus : sans cette ligne, l etat ne s additionnait
         plus a son propre total. */
      + (r.recuperationDpa ? rang('${T("Récupération de DPA — véhicules")}', arg(r.recuperationDpa), '${T("ligne")} 8230') : '')
      + rang('${T("Revenus nets d’entreprise")}', arg(r.totalRevenus), '${T("ligne")} 8299', true)
      + rang('${T("Total des dépenses")}', '−' + arg(r.depenses), '${T("section Dépenses")}')
      + rang(r.perte ? '${T("Perte nette d’entreprise")}' : '${T("Bénéfice net d’entreprise")}', arg(r.benefice), '${T("ligne")} 9946', true)
      + '</div>';

    if (D.square) {
      h += '<div class="cx-carte"><h2>${T("Encaissements réels ")}<span class="cx-sub">Square</span></h2>'
        + rang('${T("Revenu brut encaissé")}', arg(D.square.brut), D.square.n + ' ' + (D.square.n > 1 ? '${T("transactions")}' : '${T("transaction")}'))
        + rang('${T("Frais de traitement")}', '−' + arg(D.square.frais), '${T("déductibles · ligne 8710")}')
        + rang('${T("Revenu net après frais")}', arg(D.square.net), '', true)
        + '</div>';
    }

    h += '</div><div class="cx-col">';
    if ((r.categories || []).length) {
      // La liste des postes en PAGES mesurees, jamais de glissiere.
      h += '<div class="cx-carte sz-pagee"><h2>${T("Dépenses par ligne fiscale")}</h2><div class="cx-pages" data-pages="impot-categories"><table><thead><tr>'
        + '<th>${T("Catégorie")}</th><th>${T("Ligne")}</th><th style="text-align:right">${T("Montant")}</th>'
        + '</tr></thead><tbody>'
        + r.categories.map(function(c){
            return '<tr><td>' + esc(c.libelle) + '</td><td>' + esc(c.ligne)
              + '</td><td class="arg">' + arg(c.montant) + '</td></tr>'; }).join('')
        + '<tr class="total"><td colspan="2">${T("Total")}</td><td class="arg">' + arg(r.depenses)
        + '</td></tr></tbody></table></div></div>';
    } else {
      h += '<div class="cx-carte"><div class="cx-sub">${T("Aucune dépense saisie pour")} ' + D.annee
        + ' ${T("— le bénéfice net ci-dessus ne tient donc compte d’aucune déduction.")}</div></div>';
    }

    var mx = r.maxMois || 1;
    h += '<div class="cx-carte"><h2>${T("Ventes nettes par mois")}</h2>'
      + '<div class="graphe">' + (r.mensuel || []).map(function(m, i){
          var p = Math.max(2, Math.round((m.brutN / mx) * 100));
          return '<div class="b" style="height:' + p + '%" title="' + esc(nomMois(m.mois, i, 'short')) + ' : '
            + arg(m.net) + '"></div>'; }).join('') + '</div>'
      + '<div class="mois">' + (r.mensuel || []).map(function(m, i){
          return '<span>' + esc(nomMois(m.mois, i, 'short')) + '</span>'; }).join('') + '</div></div>';
    h += '</div></div>';
    return h;
  }

  function vueDocuments(){
    var h = '';
    /* Le trimestre en onglets segmentes, les documents en CARTES (.cx-tuile). */
    h += '<div class="cx-barre"><span class="cx-sub">${T("Trimestre")} — ${T("pour les documents trimestriels")}</span>'
      + '<span class="ed-seg">'
      + ['${T("T1 — jan · mar")}', '${T("T2 — avr · juin")}', '${T("T3 — juil · sep")}', '${T("T4 — oct · déc")}'].map(function(l, i){
          return '<button class="' + (TRIM === i ? 'on' : '') + '" data-trim="' + i + '">'
            + l + '</button>'; }).join('')
      + '</span></div>';
    /* Les documents GROUPÉS par usage (2026-10-25) : on cherche « ma remise », pas un code de formulaire. */
    var tuileDoc = function(d){
        return '<div class="cx-tuile"><div class="t">' + esc(d.titre) + '</div>'
          + '<div class="d">' + esc(d.desc) + '</div>'
          + '<div><button class="prim" data-doc="' + esc(d.cle) + '"'
          + (OCCUPE ? ' disabled' : '') + '>${T("Ouvrir")}'
          + (d.trim ? '${T(" — T")}' + (TRIM + 1) : '') + '</button></div></div>';
      };
    var groupe = function(titre, cles){
      return '<div class="doc-grp"><h3>' + titre + '</h3>' + DOCS.filter(function(d){ return cles.indexOf(d.cle) >= 0; }).map(tuileDoc).join('') + '</div>';
    };
    h += '<div class="docs-col">'
      + groupe('${T("Remises de taxes")}', ['tps-trim', 'tps-annuel'])
      + groupe('${T("États des résultats")}', ['t2125', 'tp80'])
      + groupe('${T("Registres")}', ['grand-livre', 'inventaire'])
      + '</div>';
    h += '<div class="cx-sub" style="margin-top:1rem">${T("L’en-tête de ces documents vient de l’onglet")} <button class="mini" data-onglet="entreprise">${T("Mon entreprise")}</button></div>';
    return h;
  }

  /* Trimestres et mois A L AFFICHAGE (2026-09-29). Le site les envoie deja en
     mots francais (T1 — jan · fev · mar, Janvier…) mais aussi leur rang (indice
     du trimestre, ordre des douze mois) : en anglais on les remet en forme dans
     la langue du poste ; en francais on garde son texte tel quel. */
  var EN_TRIM = ('${LIEU()}' === 'en-CA');
  function nomMoisLieu(i, forme){
    var s = new Date(2000, i, 1).toLocaleDateString('${LIEU()}', { month: forme });
    return s.replace('.', '');
  }
  function nomMois(txt, i, forme){
    if (!EN_TRIM || typeof i !== 'number' || i < 0 || i > 11) return txt;
    return nomMoisLieu(i, forme);
  }
  function nomTrim(q){
    if (!q) return '';
    if (!EN_TRIM || typeof q.indice !== 'number' || q.indice < 0 || q.indice > 3) return q.libelle;
    var k = q.indice;
    return 'Q' + (k + 1) + ' — ' + [0, 1, 2].map(function(j){ return nomMoisLieu(k * 3 + j, 'short'); }).join(' · ');
  }

  /* LES MONTANTS ARRIVENT DEJA MIS EN FORME PAR LE SITE (fmt : << 1234.56 $ >>,
     point decimal, sans espace des milliers). Les afficher tels quels donnait,
     sur un meme ecran francais, << 1 234,56 $ >> dans la tete et << 1234.56 $ >>
     dans les tableaux (2026-10-25, audit). On relit le nombre et on le remet en
     forme dans la langue du poste ; ce qui ne se lit pas reste tel quel. */
  function arg(s){
    var t = String(s == null ? '' : s).replace(/[^0-9.\\-]/g, '');
    var n = parseFloat(t);
    return (t === '' || isNaN(n)) ? esc(s) : szArgent(n);
  }
  function tuile(v, l, sub, cl){
    return '<div class="cx-kpi' + (cl ? ' ' + cl : '') + '"><span>' + esc(l) + '</span><b>' + esc(v) + '</b>'
      + '<small>' + esc(sub) + '</small></div>';
  }
  function rang(l, v, sub, fort){
    return '<div class="cx-etat' + (fort ? ' fort' : '') + '"><span>' + esc(l)
      + (sub ? '<span class="sub">' + esc(sub) + '</span>' : '') + '</span><span><b>' + esc(v) + '</b></span></div>';
  }

  function brancher(){
    var a = document.getElementById('i-annee');
    if (a) a.onchange = function(){ ANNEE = parseInt(a.value, 10) || 0; charger(); };
    var e = document.getElementById('e-enr');
    if (e) e.onclick = enregistrerProfil;
  }

  /* ⚠ UN SEUL ENREGISTREMENT, PAS UN PAR FRAPPE. Un numero de TVQ a moitie
     tape serait pousse dans le nuage a chaque caractere, et un formulaire
     compose entre-temps le porterait tel quel. */
  function enregistrerProfil(){
    if (RO || OCCUPE) return;
    var v = function(id){ var el = document.getElementById(id); return el ? el.value : ''; };
    OCCUPE = true;
    dire('${T("Enregistrement…")}');
    appeler('impot:profil:ecrire', [{
      name: v('e-nom'), neq: v('e-neq'), sinBn: v('e-ne'), type: v('e-type'),
      tpsNo: v('e-tps'), tvqNo: v('e-tvq'), caNo: v('e-ca'),
      address: v('e-adresse'), city: v('e-ville'), postal: v('e-cp'),
      phone: v('e-tel'), email: v('e-courriel')
    }]).then(function(r){
      OCCUPE = false;
      if (!r || !r.ok) { dire('${T("Échec :")} ' + expliquer(r), 'err'); return; }
      PROFIL = r; RO = !r.peutEcrire; PROFIL_LU = profilVu(r.profil);
      /* On relit le reste : l en-tete et l avis << profil incomplet >> viennent
         de l op impot:donnees, ils mentiraient sinon jusqu au prochain passage. */
      charger();
      dire(r.complet ? '${T("Profil enregistré — vos documents seront complets.")}'
                     : '${T("Profil enregistré, mais il manque encore le nom, le NEQ ou un numéro de taxe.")}',
        r.complet ? 'bon' : 'att');
    });
  }

  /* ⚠ LU A LA DEMANDE. Le profil et l aide-memoire se consultent quelques fois
     par annee : les charger avec le reste ferait attendre l ecran d ouverture
     pour rien. On ne relit pas non plus ce qu on a deja. */
  function chargerOnglet(){
    if (ONGLET === 'entreprise' && !PROFIL) {
      appeler('impot:profil', []).then(function(r){
        if (!r || !r.ok) { dire('${T("Profil illisible :")} ' + expliquer(r), 'err'); return; }
        PROFIL = r; RO = !r.peutEcrire; PROFIL_LU = profilVu(r.profil);
        if (ONGLET === 'entreprise') dessiner();
      });
      return;
    }
    if (ONGLET === 'memo' && !MEMO) {
      appeler('impot:memo', []).then(function(r){
        if (!r || !r.ok) { dire('${T("Aide-mémoire illisible :")} ' + expliquer(r), 'err'); return; }
        MEMO = r;
        if (ONGLET === 'memo') dessiner();
      });
    }
  }

  /* ⚠ UN SEUL AIGUILLAGE POUR LE CORPS ET LA TETE : les onglets et le geste
     principal sont montes dans la tete (2026-10-16), avec les memes data-onglet. */
  var aiguiller = function(ev){
    var bp = ev.target && ev.target.closest ? ev.target.closest('[data-per]') : null;
    if (bp) {   // bascule sur place : rien n est redessine
      PER = bp.getAttribute('data-per');
      var bs = corps.querySelectorAll('[data-per]'), vs = corps.querySelectorAll('[data-perv]'), k;
      for (k = 0; k < bs.length; k++) bs[k].className = bs[k].getAttribute('data-per') === PER ? 'on' : '';
      for (k = 0; k < vs.length; k++) vs[k].hidden = vs[k].getAttribute('data-perv') !== PER;
      /* La liste qui vient d apparaitre etait cachee : on remesure ses pages. */
      if (typeof szPagesTout === 'function') szPagesTout();
      return;
    }
    var t = ev.target;
    if (!t || !t.closest) return;
    var og = t.closest('[data-onglet]');
    if (og) {
      // « Mon entreprise » vit dans Configuration désormais : les liens vers elle ouvrent CET écran-là.
      if (og.getAttribute('data-onglet') === 'entreprise' && !SEULE) { try { if (P && P.ouvrirModule) P.ouvrirModule('entreprise'); } catch (e) {} return; }
      ONGLET = og.getAttribute('data-onglet'); dessiner(); chargerOnglet(); return;
    }
    var tq = t.closest('[data-trim]');
    if (tq) { TRIM = parseInt(tq.getAttribute('data-trim'), 10) || 0; dessiner(); return; }
    var dc = t.closest('[data-doc]');
    if (dc) {
      if (OCCUPE) return;
      OCCUPE = true; dessiner();
      dire('${T("Composition du document…")}');
      appeler('impot:document', [dc.getAttribute('data-doc'), D.annee, TRIM]).then(function(r){
        OCCUPE = false; dessiner();
        // l'application autonome l'enregistre en PDF dans les exports ; sinon la page du site l'ouvre
        dire(r.ok ? (r.pdf ? '${T("Document enregistré en PDF dans les exports.")}' : '${T("Document ouvert dans la fenêtre principale — prêt à imprimer.")}') : expliquer(r),
          r.ok ? 'bon' : 'err');
      });
    }
  };
  corps.onclick = aiguiller;
  document.getElementById('tete').onclick = aiguiller;
  document.getElementById('barre-onglets').onclick = aiguiller;

  var enCours = false;
  function charger(){
    if (enCours) return;
    enCours = true;
    appeler('impot:donnees', [{ annee: ANNEE, onglet: ONGLET }]).then(function(r){
      enCours = false;
      if (!r || !r.ok) { vide('${T("Fiscalité indisponible")}', expliquer(r)); return; }
      D = r;
      ANNEE = D.annee;
      var s = document.getElementById('sous');
      if (s) s.textContent = resumeTete();
      dessiner();
      chargerOnglet();
    });
  }

  /* ⚠ JAMAIS PENDANT LA COMPOSITION D UN DOCUMENT. */
  /* (2026-12-22) Ni par-dessus une saisie : un champ dont la valeur differe de celle posee au dessin. */
  function saisieEnCours(){
    var l = document.querySelectorAll('input.t, textarea');
    for (var i = 0; i < l.length; i++) if (l[i].value !== l[i].defaultValue) return true;
    return false;
  }
  window.szActualiser = function(){ if (!OCCUPE && !saisieEnCours()) charger(); };
  window.szRevenir = window.szActualiser;

  /* ── MODE ANCRE ── Le meme bouton que les autres ecrans. */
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
        + 'color:var(--tx);cursor:pointer;flex:0 0 auto');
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

  document.addEventListener('keydown', function(ev){
    /* ⚠ (2026-10-25, audit) Echap ne ferme plus en jetant un profil modifie :
       on demande d abord, dans sa boite. */
    if (ev.key !== 'Escape') return;
    ev.preventDefault();
    if (!profilModifie()) { P.fermer(); return; }
    szConfirmer({ danger: true, titre: '${T("Fermer sans enregistrer le profil ?")}',
      texte: '${T("Les modifications du profil d’entreprise n’ont pas été enregistrées. Elles seront perdues.")}',
      oui: '${T("Fermer sans enregistrer")}' }).then(function(ok){ if (ok) P.fermer(); });
  });

  charger();
})();
</script>
</body></html>`;
}

module.exports = { pageImpot };
