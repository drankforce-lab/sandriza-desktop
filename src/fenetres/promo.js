'use strict';

/*
 * FENÊTRE « CENTRE D'IMPRESSION » — NATIVE (2.4.0)
 * =============================================================================
 * Le pilote du studio d'objets promotionnels : les modèles avec leur aperçu, les
 * formats, et surtout l'IMPRESSION PAR LOT — calibration, quantité, progression,
 * arrêt en cours de route, planche Avery.
 *
 * ⚠ PATRON « FENÊTRE PILOTE », ET CE N'ÉTAIT PAS UN CHOIX. Le rendu d'un objet
 * promotionnel est un CANEVAS : il ne peut vivre que dans la fenêtre principale,
 * seule à posséder l'origine du site (donc le droit de relire une image du
 * stockage sans teindre le canevas) et seule à parler au programme d'impression
 * du poste. Cette fenêtre-ci ne dessine RIEN : elle reçoit des images déjà
 * rendues, et elle commande.
 *
 * ⚠ CE QUI RESTE À L'ÉCRAN WEB, ET C'EST DIT DANS LA FENÊTRE : l'ÉDITEUR (plan
 * de travail, poignées, inspecteur) et la LOGOTHÈQUE (assistant d'import avec
 * rognage). Ce sont des éditeurs visuels — même famille que les Pages du site.
 * Les porter à moitié aurait donné une fenêtre qui montre sans permettre de
 * corriger.
 *
 * ⚠ L'IMPRESSION BOUCLE ICI. Le pont est une question suivie d'une réponse : le
 * site imprime UN lot de 25 et rend son verdict, la fenêtre rappelle jusqu'à la
 * quantité voulue. C'est ce qui donne la progression — et l'arrêt, qui n'est
 * rien d'autre que cesser de rappeler.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, JS_TUILES, CSS_JOUR, ICO, TETE, LIEU } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('promo');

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
.corps{flex:1 1 auto;min-height:0;padding:.8rem 1.05rem;overflow-y:auto;
  display:flex;flex-direction:column;gap:.7rem}
.corps::-webkit-scrollbar{width:8px}
.corps::-webkit-scrollbar-thumb{background:var(--v12);border-radius:8px}
/* ══════════════════════════════════════════════════════════════════════════
   LE CONTROLE DE SUIVI — le meme que la phototheque, et pour les memes raisons
   --------------------------------------------------------------------------
   ⚠ UNE IMPRESSION DE 500 ETIQUETTES DURE DES MINUTES. Jusqu ici elle ne disait
   son avancement que dans le bandeau du bas, en une ligne qui s efface :
   personne ne sait ou en est le travail, et rien ne permet de l arreter sans
   fermer la fenetre — ce qui n arrete rien du tout, l imprimante ayant deja
   recu les lots partis.
   ⚠ LA JAUGE AVANCE PAR LOT ENVOYE, jamais toute seule.
   ⚠ << ARRETER >> N ANNULE PAS CE QUI EST DEJA CHEZ L IMPRIMANTE : le lot en
   vol part, les suivants non. L ecran le dit — promettre le contraire ferait
   chercher des etiquettes qui vont sortir quand meme.
   ══════════════════════════════════════════════════════════════════════════ */
.suivi{position:fixed;right:1rem;bottom:3rem;width:min(26rem,calc(100vw - 2rem));
  display:flex;flex-direction:column;background:var(--f-carte);
  border:1px solid rgba(var(--or-rgb),.45);border-radius:11px;
  box-shadow:0 18px 44px rgba(0,0,0,.5);z-index:60}
.suivi.arret{border-color:rgba(248,113,113,.5)}
.suivi .st{display:flex;align-items:center;gap:.5rem;padding:.55rem .8rem;
  border-bottom:1px solid var(--v08);font:700 .78rem/1.2 system-ui;
  text-transform:uppercase;letter-spacing:.06em;color:var(--tx2)}
.suivi .st .n{margin-left:auto;font-weight:600;text-transform:none;letter-spacing:0;color:var(--tx)}
.suivi .pd{padding:.55rem .8rem;display:flex;align-items:center;gap:.5rem;
  flex-wrap:wrap;font-size:.74rem;color:var(--tx2)}
.suivi .jauge{flex:1 0 100%;height:5px;border-radius:99px;background:var(--v10);
  overflow:hidden}
.suivi .jauge i{display:block;height:100%;border-radius:99px;
  background:linear-gradient(90deg,var(--or),#e0c9a6);transition:width .25s ease}
.suivi .pc{font-variant-numeric:tabular-nums;font-weight:700;color:var(--tx)}
.suivi .bt{margin-left:auto;display:flex;gap:.4rem}
.barreoutils{flex:0 0 auto;display:flex;gap:.5rem;align-items:center;flex-wrap:wrap}
.barreoutils .droite{margin-left:auto;display:flex;gap:.5rem;align-items:center;
  font-size:.78rem;color:var(--tx2)}
input[type=search],input[type=text],input[type=number],select,button{font:inherit;color:var(--tx);
  background:var(--v05);border:1px solid var(--v16);
  border-radius:8px;padding:.3rem .55rem}
input[type=search]{min-width:190px}
select,button{cursor:pointer}
input:focus,select:focus,button:focus{outline:none;border-color:var(--or)}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.4;cursor:default}
button.mini{padding:.12rem .42rem;font-size:.74rem}
button.actif{border-color:var(--or);background:rgba(var(--or-rgb),.14)}
button.prim{background:var(--or);border-color:var(--or);color:#1a1208;font-weight:700}
button.prim:hover:not(:disabled){background:var(--or-clair)}
button.danger{border-color:rgba(239,68,68,.5);color:var(--tx-err2)}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;
  padding:.95rem 1.1rem}
.carte h2{margin:0 0 .5rem;font-size:.7rem;text-transform:uppercase;letter-spacing:.08em;
  color:var(--tx2);font-weight:700}
/* Les compteurs aux mesures des tuiles de l Inventaire (refonte du 2026-09-25),
   comme Remboursements et Depenses : meme balisage, le libelle passe AU-DESSUS
   du chiffre, le chiffre neutre sauf s il porte un sens (du, ok). La reprise
   d accent du theme est surpassee par div.stats. */
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(9rem,1fr));gap:.6rem}
.stats .s{display:flex;flex-direction:column;background:var(--f-carte);border:1px solid var(--v07);
  border-radius:13px;padding:.75rem .95rem;min-width:0}
.stats .s .l{order:0;font-size:.76rem;font-weight:600;color:var(--tx2)}
.stats .s .n{order:1;font-size:1.6rem;font-weight:800;line-height:1.15;margin:.2rem 0 .1rem}
.stats .s .sub{order:2;font-size:.72rem;color:var(--tx3)}
div.stats .s .n:not(.du):not(.ok){color:var(--tx)}
div.stats .s .n.du{color:var(--tx-err)}
div.stats .s .n.ok{color:var(--tx-ok)}
html.jour div.stats .s{background:var(--f-carte)}
html.jour div.stats .s .n:not(.du):not(.ok){color:var(--tx)}

table{width:100%;border-collapse:collapse;font-size:.84rem}
thead th{text-align:left;padding:.24rem .4rem;font-size:.6875rem;text-transform:uppercase;
  letter-spacing:.06em;color:var(--tx2);font-weight:700;border-bottom:1px solid var(--v10)}
tbody tr{cursor:pointer}
tbody tr:hover td{background:var(--v04)}
tbody td{padding:.3rem .4rem;border-top:1px solid var(--v055);vertical-align:middle}
tbody .num{font-weight:600}
tbody .dt{font-size:.72rem;color:var(--tx2)}
/* Un damier CLAIR derriere les vignettes : un objet promotionnel est imprime sur
   du blanc, le montrer sur fond sombre mentirait sur son rendu. */
.vign{width:76px;height:44px;border-radius:6px;overflow:hidden;display:flex;
  align-items:center;justify-content:center;background:#f2f2f2}
.vign img{max-width:100%;max-height:100%;object-fit:contain}
.vign .att{font-size:.6875rem;color:#b45309;text-align:center;line-height:1.1;padding:2px}
.pill{display:inline-block;font-size:.6875rem;padding:.06rem .5rem;border-radius:99px;white-space:nowrap}
.pill.bon{background:rgba(34,197,94,.14);color:var(--tx-ok)}
.pill.att{background:rgba(245,158,11,.16);color:var(--tx-att)}
.pill.err{background:rgba(239,68,68,.14);color:var(--tx-err)}
.pill.neutre{background:rgba(148,163,184,.16);color:var(--tx-gris2)}
.pagi{display:flex;align-items:center;justify-content:flex-end;gap:.5rem;
  padding-top:.4rem;font-size:.74rem;color:var(--tx2)}
.vide{padding:1.2rem .6rem;text-align:center;color:var(--tx2);font-size:.84rem}
.aide{font-size:.75rem;color:var(--tx2);line-height:1.45}
.avis{background:rgba(180,120,10,.1);border:1px solid rgba(180,120,10,.4);color:var(--tx-att);
  border-radius:9px;padding:.45rem .65rem;font-size:.79rem;line-height:1.5}

/* Le volet d impression : deux colonnes, et une seule barre de progression. */
.deux{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.7rem}
@media (max-width:860px){.deux{grid-template-columns:minmax(0,1fr)}}
.champ{display:flex;flex-direction:column;gap:.2rem;margin-bottom:.55rem}
.champ label{font-size:.7rem;color:var(--tx2)}
.rapide{display:flex;gap:.28rem;flex-wrap:wrap;margin-top:.3rem}
.rang{display:flex;justify-content:space-between;gap:.6rem;font-size:.8rem;
  padding:.16rem 0;border-bottom:1px solid var(--v055)}
.rang strong{font-weight:600}
/* ⚠⚠ LA CARTE D APERCU EST UNE COLONNE FLEXIBLE, ET C EST TOUT LE CORRECTIF DE
   #151. La grille .deux egalise ses deux colonnes : la carte de droite prenait
   donc la hauteur de celle de gauche, et son contenu s arretait 130 px plus
   haut — 130 px de carte grise avec RIEN dedans, mesures au rendu le
   2026-09-24. On ne rajoute pas de hauteur : on donne celle qui existe deja a
   l apercu, qui est la seule chose ici qui gagne a etre plus grande. */
.colapercu{display:flex;flex-direction:column}
.colapercu .gapercu{flex:1 1 auto;min-height:9rem}
/* ⚠ L APERCU A UNE HAUTEUR BORNEE (2026-09-30). Une etiquette 2 x 1 po tient,
   mais un format EN PORTRAIT (4 x 6 po d expedition, par exemple) prenait toute
   sa hauteur a pleine largeur et poussait la planche et ses boutons hors de la
   fenetre (+528 px a la sonde, des que son image temoin a eu une vraie taille). */
.colapercu .gapercu img{max-height:19rem;width:auto;max-width:100%;object-fit:contain}
/* Fenetre basse (detachee, 2026-10-12 : 46 px de trop) : l apercu cede la place, le formulaire reste entier. */
@media (max-height:820px){.colapercu .gapercu img{max-height:13rem}.colapercu .gapercu{min-height:6rem}.rang{padding-top:.12rem!important;padding-bottom:.12rem!important}.champ{margin-bottom:.4rem!important}.champ input,.champ select{padding-top:.3rem!important;padding-bottom:.3rem!important}}
.gapercu{background:#f2f2f2;border-radius:10px;min-height:9rem;display:flex;
  align-items:center;justify-content:center;padding:.5rem;overflow:hidden}
/* ⚠ << 100% >> ET NON PLUS 16rem. Agrandir le cadre en laissant le plafond a
   16rem aurait donne une image inchangee au milieu d un plus grand rectangle
   GRIS — la << grande carte vide >>, pire que le vide qu on corrigeait.
   ⚠ Un plafond ne GROSSIT rien : une petite etiquette garde sa taille (pas
   d agrandissement qui la rendrait floue), elle ne se fait juste plus rogner. */
.gapercu img{max-width:100%;max-height:100%;object-fit:contain}
.barre{height:9px;background:var(--v08);border-radius:99px;overflow:hidden;margin:.45rem 0}
.barre i{display:block;height:100%;width:0;background:var(--or);transition:width .18s}
.cal3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.4rem}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;
  padding:.5rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-att)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}

/* Refonte fine (2026-09-26) : la barre d onglets commune — l actif prend l or
   du socle (.onglets .actif) ; ce qui suit les onglets reste a droite. */
.onglets{display:flex;gap:.25rem;flex-wrap:wrap;align-items:center;border-bottom:1px solid var(--v08);padding:0 0 .5rem}
.onglets > button{background:transparent;border:1px solid transparent;color:var(--tx2);padding:.38rem .7rem;
  font:inherit;font-weight:600;font-size:.82rem;cursor:pointer}
.onglets > button:hover{background:var(--v05);color:var(--tx)}
.onglets .droite{margin-left:auto}
`;

/**
 * Page complète de la fenêtre native « Centre d'impression ».
 * `onglet` = l'onglet d'ouverture ('modeles' par défaut, ou 'impression' /
 * 'formats'). ⚠ Il n'est pas décoratif : il permet au garde-fou d'ouvrir
 * DIRECTEMENT le volet d'impression, qu'aucun clic simulé n'atteindrait
 * autrement — et c'est le volet où le travail se fait.
 */
function pagePromo(onglet) {
  const depart = (['modeles', 'impression', 'formats'].indexOf(String(onglet || '')) >= 0)
    ? String(onglet) : 'modeles';
  return `${TETE()}
<title>${T("Centre d’impression — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.promoprint}</span><h1>${T("Centre d’impression")}</h1>
  <span class="sous" id="sous"></span></div>
<div class="corps" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}${JS_TUILES('promo')}
  var corps = document.getElementById('corps');

  var D = null;
  var ONGLET = '${depart}';   // modeles | impression | formats
  var Q = '';
  var TRI = 'updated';
  var PAGE = 0;
  var CIBLE = '';            // le modele choisi pour l impression
  var APERCU = null;         // reponse de promo:apercu
  var IMPR = null;           // etat de l imprimante
  var CAL = null;            // calibration du modele cible
  var QTE = 100;
  var PLANCHE = '';
  var SUPPR_ARME = '';       // id du modele arme pour suppression
  var FMT_ARME = '';
  var NOUVEAU = false;       // le formulaire de format est deploye
  var NOUVMOD = false;       // le choix de format pour un NOUVEAU MODELE est deploye (onglet Modeles)
  var EN_COURS = false;      // un travail long est en cours
  var JOB = null;            // { id, faites, total, arret }
  var JOB_N = 0;             // compteur des travaux : chaque lancement a son id (2026-10-25, audit)

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne donne pas accès au Centre d’impression.")}',
    indisponible:       '${T("L’administration n’est pas encore chargée dans la fenêtre principale.")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    module_promo:       '${T("Le Centre d’impression n’a pas pu être chargé dans la fenêtre principale. Rechargez-la (Ctrl+R).")}',
    introuvable:        '${T("Ce modèle n’existe plus.")}',
    format_introuvable: '${T("Ce format n’existe plus.")}',
    nom_requis:         '${T("Donnez un nom au format.")}',
    dimensions:         '${T("Dimensions invalides — en pouces, au moins 0,2.")}',
    agent_absent:       '${T("Le programme d’impression n’est pas disponible sur ce poste.")}',
    imprimante:         '${T("L’imprimante d’étiquettes n’est pas prête.")}',
    image_illisible:    '${T("Une image de ce modèle n’est pas lisible par le navigateur : rien n’a été imprimé. Réenregistrez-la depuis la logothèque (écran web), puis réessayez.")}',
    envoi:              '${T("L’envoi à l’imprimante a échoué.")}',
    aucune_planche:     '${T("Aucun gabarit de planche ne correspond à ce format.")}',
    planche:            '${T("La planche n’a pas pu être générée.")}',
    echec:              '${T("L’opération a échoué.")}'
  };
  /* (2026-10-25, audit) SANS esc : ce texte part vers dire() (textContent) ; ce qui le pose en HTML l echappe. */
  function expliquer(r){
    var m = r && r.motif;
    var t = MOTIFS[m] || ('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + (m || '?') + '.');
    if (r && r.detail && m !== 'image_illisible') t += ' (' + String(r.detail).slice(0, 160) + ')';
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
  function dateFr(ts){
    if (!ts) return '—';
    try { return new Date(ts).toLocaleDateString('${LIEU()}', { year: 'numeric', month: 'short', day: 'numeric' }); }
    catch (e) { return '—'; }
  }
  function ligneCible(){
    if (!D) return null;
    var l = D.lignes || [];
    for (var i = 0; i < l.length; i++) if (l[i].id === CIBLE) return l[i];
    return null;
  }

  /* ── LE DESSIN ─────────────────────────────────────────────────────────── */
  function dessiner(){
    if (!D) { corps.innerHTML = '<div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div>'; return; }
    var ro = !D.peutModifier;
    var k = D.kpis || {};
    var h = '';

    if (ro) {
      h += '<div class="avis"><span class="ic">👁</span> ${T("Lecture seule — votre rôle permet de consulter, pas de modifier ni d’imprimer.")}</div>';
    }

    h += '<div class="onglets">'
      + '<button type="button" class="' + (ONGLET === 'modeles' ? 'actif' : '') + '" data-onglet="modeles">${T("Modèles")}<span></span></button>'
      + '<button type="button" class="' + (ONGLET === 'impression' ? 'actif' : '') + '" data-onglet="impression">${T("Impression par lot")}</button>'
      + '<button type="button" class="' + (ONGLET === 'formats' ? 'actif' : '') + '" data-onglet="formats">${T("Formats")}</button>'
      + '<span class="droite">' + (k.imprimees || 0) + ' '
      + ((k.imprimees || 0) > 1 ? '${T("étiquettes imprimées")}' : '${T("étiquette imprimée")}') + '</span>'
      + '</div>';

    /* ⚠ szTuiles(...) ENVELOPPE, il ne remplace rien : le bandeau est ecrit tel
       quel, la piece commune y ajoute le bouton de repli et l etat retenu pour
       ce poste. Voir JS_TUILES dans socle.js. */
    h += szTuiles('<div class="stats">'
      /* Le libelle d une tuile commence par une majuscule, comme partout. */
      + tuile(k.modeles, '${T("Modèles")}') + tuile(k.formats, '${T("Formats")}')
      + tuile(k.logos, '${T("Logos")}') + tuile(D.trouves, '${T("Affichés")}')
      + '</div>');

    if (ONGLET === 'modeles') h += vueModeles(ro);
    else if (ONGLET === 'formats') h += vueFormats(ro);
    else h += vueImpression(ro);

    /* ⚠ CE QUI N EST PAS ICI EST DIT ICI (regle de la 2.0.0 : une fenetre au
       perimetre partiel annonce ou trouver le reste). */
    if (!(document.documentElement.getAttribute('data-sz-theme') === 'epure'))   // (2026-11-19) en Épuré, pas de renvoi vers un autre écran
    h += '<div class="aide" style="padding:.2rem .1rem">'
      + '${T("La <strong>mise en page d’un modèle</strong> et la <strong>logothèque</strong> ")}'
      + '${T("restent à l’écran Catalogue → Centre d’impression de la fenêtre principale :")} '
      + '${T("ce sont des éditeurs visuels. Le bouton « Ouvrir l’éditeur » vous y mène.")}'
      + '</div>';

    /* ⚠ UN SEUL ONGLET PORTE UNE LISTE. Les deux autres empilent des cartes qui
       doivent defiler EN ENTIER : leur imposer overflow:hidden couperait leur
       bas sans barre de defilement et sans rien dire. */
    corps.className = (ONGLET === 'modeles') ? 'corps plein' : 'corps';
    corps.innerHTML = h;
    brancher();
    /* ⚠ APRES le dessin, jamais avant : on mesure la boite REELLE. Ca rattrape
       aussi un redimensionnement de la fenetre, sans ecouter le redimensionnement
       — le prochain dessin s en charge. */
    ajusterApercu();
  }

  function tuile(n, l){
    return '<div class="s"><div class="n">' + (n || 0) + '</div><div class="l">' + l + '</div></div>';
  }
  function vignette(r){
    if (r.vignette) return '<div class="vign"><img src="' + esc(r.vignette) + '" alt=""></div>';
    /* Pas d aperçu = le canevas a ete teinte par une image du modele, et c est
       exactement ce qui empechera de l imprimer. On le DIT ici plutot que de
       laisser decouvrir au moment du lot. */
    return '<div class="vign"><span class="att">${T("image non<br>lisible")}</span></div>';
  }

  function vueModeles(ro){
    var h = '<div class="barreoutils" style="margin-top:.1rem">'
      + '<input aria-label="${T("Nom ou format (3 caractères au moins)")}" type="search" id="p-q" placeholder="${T("Nom ou format…")}" value="' + esc(Q) + '">'
      + '<select id="p-tri" aria-label="${T("Ordre de tri")}">'
      + '<option value="updated"' + (TRI === 'updated' ? ' selected' : '') + '>${T("Modifié récemment")}</option>'
      + '<option value="name"' + (TRI === 'name' ? ' selected' : '') + '>${T("Nom")}</option>'
      + '<option value="size"' + (TRI === 'size' ? ' selected' : '') + '>${T("Format")}</option>'
      + '</select>'
      + (ro ? '' : '<button class="' + (NOUVMOD ? 'actif' : 'prim') + '" id="p-newmod-btn" style="margin-left:auto">'
          + (NOUVMOD ? '${T("Annuler")}' : '${T("＋ Nouveau modèle")}') + '</button>')
      + '</div>';

    // Un nouveau modèle part TOUJOURS d'un format (il calibre l'imprimante) : on
    // choisit le format, puis on ouvre l'éditeur pour la mise en page.
    if (!ro && NOUVMOD) {
      var fmts = D.formats || [];
      h += '<div class="carte" style="margin-bottom:.6rem"><div class="deux">'
        + '<div class="champ"><label for="p-newmod-fmt">${T("Format du nouveau modèle")}</label><select id="p-newmod-fmt">'
        /* Les modèles PRÊTS d abord (2026-10-28) : déjà mis en page, il ne reste qu à imprimer. Un modèle prêt
           peut en créer plusieurs — la carte d affaires Sandriza donne son recto ET son verso. */
        + ((D.prets || []).length
            ? '<optgroup label="${T("Modèles prêts")}">' + D.prets.map(function(x){
                return '<option value="' + esc(x.cle) + '">' + esc(szTd(x.nom)) + ' — ' + esc(x.dim) + '</option>'; }).join('')
              + '</optgroup><optgroup label="${T("Format vierge")}">'
            : '')
        + fmts.map(function(x){ return '<option value="' + esc(x.cle) + '">' + esc(x.nom) + ' — ' + esc(x.dim) + '</option>'; }).join('')
        + ((D.prets || []).length ? '</optgroup>' : '')
        + '</select></div>'
        + '<div class="champ" style="align-self:end"><button class="prim" id="p-newmod-ok">${T("Créer et ouvrir l’éditeur")}</button></div>'
        + '</div>'
        + '<div class="aide">${T("Besoin d’un autre gabarit ? Ajoutez un format dans l’onglet <strong>Formats</strong>.")}</div></div>';
    }

    /* ⚠ PLEINE HAUTEUR (2026-09-19), et SEULEMENT dans cet onglet : la carte
       prend le reste du corps, la liste defile. Les onglets Formats et
       Impression par lot sont d autres mises en page — voir dessiner(). */
    h += '<div class="carte plein">';
    var rows = D.lignes || [];
    if (!rows.length) {
      h += '<div class="vide">' + (!D.charge
        ? '${T("Lecture des modèles…")}'
        : (D.total ? '${T("Aucun modèle ne correspond.")}'
                   : '${T("Aucun modèle. Créez-en un depuis l’onglet Formats.")}')) + '</div>';
    } else {
      h += '<div class="liste"><table><thead><tr><th>${T("Aperçu")}</th><th>${T("Nom")}</th><th>${T("Format")}</th>'
        + '<th style="text-align:center">${T("Éléments")}</th><th>${T("Modifié")}</th>'
        + '<th style="text-align:right">Actions</th></tr></thead><tbody>'
        + rows.map(function(r){
            return '<tr data-mod="' + esc(r.id) + '">'
              + '<td style="width:84px">' + vignette(r) + '</td>'
              + '<td><span class="num">' + esc(r.nom) + '</span>'
              + '<div class="dt">' + esc(szTd(r.type)) + (r.rond ? '${T(" · rond")}' : '') + '</div></td>'
              + '<td><span class="rf-pill">' + esc(r.dim) + '</span></td>'
              + '<td style="text-align:center">' + r.elements + '</td>'
              + '<td class="dt">' + dateFr(r.modifie) + '</td>'
              + '<td style="text-align:right;white-space:nowrap">'
              + '<button class="mini" data-imprimer="' + esc(r.id) + '">${T("Imprimer")}</button> '
              + '<button class="mini" data-editeur="' + esc(r.id) + '">${T("Éditeur")}</button>'
              + (ro ? '' : ' <button class="mini" data-dup="' + esc(r.id) + '">${T("Dupliquer")}</button>'
                  + ' <button class="mini danger" data-suppr="' + esc(r.id) + '" title="${T("Supprimer le modèle")}" aria-label="${T("Supprimer le modèle")}">'
                  + '✕' + '</button>')
              + '</td></tr>';
          }).join('')
        + '</tbody></table></div>';
      if ((D.pages || 1) > 1) {
        h += '<div class="pagi">'
          + '<button class="mini" id="p-prec"' + (D.page <= 0 ? ' disabled' : '') + '>◀</button>'
          + '<span>Page ' + (D.page + 1) + ' / ' + D.pages + '</span>'
          + '<button class="mini" id="p-suiv"' + (D.page >= D.pages - 1 ? ' disabled' : '') + '>▶</button>'
          + '</div>';
      }
    }
    h += '</div>';
    return h;
  }

  function vueFormats(ro){
    var f = D.formats || [];
    var h = '<div class="carte"><h2>${T("Formats disponibles")}</h2>';
    if (!ro) {
      h += '<div class="barreoutils" style="margin-bottom:.5rem">'
        + '<button class="' + (NOUVEAU ? 'actif' : 'prim') + '" id="p-fmtnouv">'
        + (NOUVEAU ? '${T("Annuler")}' : '${T("＋ Ajouter un format")}') + '</button></div>';
      if (NOUVEAU) {
        h += '<div class="carte" style="margin-bottom:.6rem">'
          + '<div class="deux">'
          + '<div class="champ"><label for="f-nom">${T("Nom")}</label><input type="text" id="f-nom" placeholder="${T("ex. Étiquette bijou")}"></div>'
          + '<div class="champ"><label for="f-type">Type</label><select id="f-type">'
          + '<option value="label">${T("Étiquette")}</option><option value="stick">${T("Autocollant")}</option>'
          + '<option value="card">${T("Carte d’affaires")}</option></select></div>'
          + '<div class="champ"><label for="f-forme">${T("Forme")}</label><select id="f-forme">'
          + '<option value="rect">${T("Rectangle")}</option><option value="square">${T("Carré")}</option>'
          + '<option value="circle">${T("Rond")}</option></select></div>'
          + '<div class="champ"><label id="f-lw">${T("Largeur (po)")}</label>'
          + '<input type="number" id="f-w" aria-label="${T("Largeur en pouces")}" step="0.1" min="0.4" value="2"></div>'
          + '<div class="champ" id="f-boxh"><label for="f-h">${T("Hauteur (po)")}</label>'
          + '<input type="number" id="f-h" step="0.1" min="0.4" value="1"></div>'
          + '</div>'
          + '<div class="aide" style="margin-bottom:.5rem">${T("C’est ce format qui calibrera")} '
          + '${T("l’imprimante d’étiquettes au moment d’imprimer.")}</div>'
          + '<button class="prim" id="p-fmtok">${T("Enregistrer le format")}</button></div>';
      }
    }
    h += '<table><thead><tr><th>${T("Nom")}</th><th>${T("Dimensions")}</th><th>${T("Origine")}</th><th>${T("Planche")}</th>'
      + '<th style="text-align:right">Actions</th></tr></thead><tbody>'
      + f.map(function(x){
          return '<tr>'
            + '<td><span class="num">' + esc(x.perso ? x.nom : szTd(x.nom)) + '</span><div class="dt">' + esc(szTd(x.type)) + '</div></td>'
            + '<td><span class="rf-pill">' + esc(x.dim) + '</span></td>'
            + '<td class="dt">' + (x.perso ? '${T("personnalisé")}' : '${T("standard")}') + '</td>'
            + '<td class="dt">' + (x.planches
                ? x.planches + ' ' + (x.planches > 1 ? '${T("gabarits Avery")}' : '${T("gabarit Avery")}')
                : '${T("impression directe")}') + '</td>'
            + '<td style="text-align:right;white-space:nowrap">'
            + (ro ? '' : '<button class="mini" data-creer="' + esc(x.cle) + '">${T("Créer un modèle")}</button>'
                + (x.perso ? ' <button class="mini danger" data-fmtsuppr="' + esc(x.id) + '" title="${T("Supprimer le format")}" aria-label="${T("Supprimer le format")}">'
                    + '✕' + '</button>' : ''))
            + '</td></tr>';
        }).join('')
      + '</tbody></table></div>';
    return h;
  }

  function vueImpression(ro){
    var l = D.lignes || [];
    if (!D.total) {
      return '<div class="carte"><div class="vide">${T("Aucun modèle à imprimer.")} '
        + '${T("Créez-en un depuis l’onglet Formats.")}</div></div>';
    }
    var cible = ligneCible();
    var opts = l.map(function(r){
      return '<option value="' + esc(r.id) + '"' + (r.id === CIBLE ? ' selected' : '') + '>'
        + esc(r.nom) + ' — ' + esc(r.dim) + '</option>';
    }).join('');
    var rapides = [10, 25, 50, 100, 250, 500, 1000];

    var h = '<div class="deux">';

    //  ── Colonne 1 : le travail ──
    h += '<div class="carte"><h2>${T("Impression directe — imprimante d’étiquettes")}</h2>'
      + '<div class="champ"><label for="p-cible">${T("Modèle")}</label><select id="p-cible">' + opts + '</select>'
      + (l.length < D.total ? '<div class="aide">${T("Seuls les modèles de la page affichée sont listés —")} '
          + '${T("changez de page dans l’onglet Modèles pour en atteindre d’autres.")}</div>' : '')
      + '</div>'
      + '<div class="champ"><label for="p-qte">${T("Quantité")}</label>'
      + '<input type="number" id="p-qte" min="1" max="5000" value="' + QTE + '">'
      + '<div class="rapide">' + rapides.map(function(n){
          return '<button class="mini" data-qte="' + n + '">' + n + '</button>'; }).join('') + '</div></div>';

    // L état de l imprimante : un tiret tant qu on ne sait pas, jamais une
    // affirmation qu on dementira 100 ms plus tard.
    h += '<div style="margin:.5rem 0">'
      + rang('${T("Format du modèle")}', cible ? (cible.dim + (cible.rond ? ' ${T("(rond)")}' : '')) : '—')
      + rang('${T("Imprimante")}', IMPR ? (IMPR.imprimante || '${T("non détectée")}') : '—')
      + rang('${T("Résolution détectée")}', IMPR ? (IMPR.dpi + ' dpi') : '—')
      + rang('${T("Rendu envoyé")}', CAL ? CAL.rendu : '—')
      + '</div>';

    if (IMPR && !IMPR.prete) {
      h += '<div class="avis" style="margin-bottom:.5rem">' + esc(IMPR.message || MOTIFS.imprimante) + '</div>';
    }
    if (cible && !cible.rendable) {
      h += '<div class="avis" style="margin-bottom:.5rem">${T("Une image de ce modèle n’est pas lisible")} '
        + '${T("par le navigateur : l’impression échouera. Réenregistrez-la depuis la logothèque")} '
        + '${T("(écran web), puis revenez.")}</div>';
    }

    if (!ro && CAL) {
      h += '<div class="carte" style="margin-bottom:.5rem"><h2>${T("Ajustement fin (si l’étiquette sort décalée)")}</h2>'
        + '<div class="cal3">'
        + '<div class="champ"><label for="c-scale">${T("Échelle (%)")}</label><input type="number" id="c-scale" step="0.5" min="80" max="120" value="' + CAL.echelle + '"></div>'
        + '<div class="champ"><label for="c-x">${T("Décalage X (mm)")}</label><input type="number" id="c-x" step="0.5" min="-10" max="10" value="' + CAL.decX + '"></div>'
        + '<div class="champ"><label for="c-y">${T("Décalage Y (mm)")}</label><input type="number" id="c-y" step="0.5" min="-10" max="10" value="' + CAL.decY + '"></div>'
        + '</div><div class="aide">${T("Retenu <strong>par imprimante et par format</strong>, dans votre profil.")}</div></div>';
    }

    if (JOB) {
      var pct = Math.round(JOB.faites / JOB.total * 100);
      h += '<div><div class="rang"><span>${T("Impression en cours")}</span><strong>'
        + JOB.faites + ' / ' + JOB.total + '</strong></div>'
        + '<div class="barre"><i style="width:' + pct + '%"></i></div>'
        + '<button class="danger" id="p-arret">' + (JOB.arret ? '${T("Arrêt demandé…")}' : '${T("Arrêter")}') + '</button></div>';
    } else if (!ro) {
      h += '<div class="barreoutils">'
        + '<button class="prim" id="p-lancer"' + (EN_COURS ? ' disabled' : '') + '>${T("Lancer l’impression")}</button>'
        + '<button id="p-test"' + (EN_COURS ? ' disabled' : '') + '>${T("Imprimer 1 test")}</button>'
        + '<button id="p-relire">${T("Relire l’imprimante")}</button>'
        + '</div>';
    }
    h += '</div>';

    //  ── Colonne 2 : aperçu et planche ──
    h += '<div class="carte colapercu"><h2>${T("Aperçu — ce qui sera imprimé")}</h2>'
      + '<div class="gapercu">'
      + (APERCU && APERCU.image ? '<img src="' + esc(APERCU.image) + '" alt="">'
          : '<span class="aide" style="text-align:center;color:#6b7280">'
            + (APERCU ? '${T("Ce modèle n’a pas pu être rendu.")}' : '${T("Rendu…")}') + '</span>')
      + '</div>'
      + '<div class="aide" style="text-align:center;margin-top:.4rem">${T("Rendu identique à l’impression (même moteur).")}</div>';

    var pl = (APERCU && APERCU.planches) || [];
    h += '<div style="border-top:1px solid var(--v08);margin:.7rem 0 .5rem"></div>'
      + '<h2>${T("Planche sur feuille Lettre (imprimante ordinaire)")}</h2>';
    if (!pl.length) {
      h += '<div class="aide">${T("Aucun gabarit Avery ne correspond exactement à ce format.")} '
        + '${T("L’impression directe sur l’imprimante d’étiquettes reste la voie recommandée.")}</div>';
    } else {
      h += '<div class="champ"><select id="p-planche" aria-label="${T("Modèle")}${T(" de planche")}">'
        + pl.map(function(t){
            return '<option value="' + esc(t.id) + '"' + (PLANCHE === t.id ? ' selected' : '') + '>'
              + esc(t.nom) + '</option>'; }).join('')
        + '</select></div>'
        + '<button id="p-genplanche"' + (ro ? ' disabled' : '') + '>${T("Générer la planche")}</button>'
        + '<div class="aide" style="margin-top:.35rem">${T("Elle s’ouvre dans la fenêtre principale :")} '
        + '${T("c’est une page à imprimer par le navigateur.")}</div>';
    }
    h += '</div></div>';
    return h;
  }

  function rang(l, v){
    return '<div class="rang"><span>' + esc(l) + '</span><strong>' + esc(v) + '</strong></div>';
  }

  /* ── LE PANNEAU DE SUIVI ───────────────────────────────────────────────── */
  var PANNEAU = null;

  function suiviOuvrir(total, nom){
    suiviFermer();
    var d = document.createElement('div');
    d.className = 'suivi';
    d.innerHTML = '<div class="st"><span id="sv-t">${T("Impression en cours")}</span>'
      + '<span class="n" id="sv-n">0 / ' + total + '</span></div>'
      + '<div class="pd"><div class="jauge"><i id="sv-j" style="width:0%"></i></div>'
      + '<span class="pc" id="sv-pc">0 %</span>'
      + '<span id="sv-r">' + esc(nom || '') + '</span>'
      + '<span class="bt"><button class="mini dgr" id="sv-a">${T("Arrêter")}</button>'
      + '<button class="mini" id="sv-x">${T("Fermer")}</button></span></div>';
    document.body.appendChild(d);
    PANNEAU = d;
    var x = document.getElementById('sv-x');
    if (x) x.onclick = suiviFermer;
    var a = document.getElementById('sv-a');
    if (a) a.onclick = function(){
      if (JOB) JOB.arret = true;
      a.disabled = true;
      if (PANNEAU) PANNEAU.className = 'suivi arret';
      var r = document.getElementById('sv-r');
      if (r) r.textContent = '${T("Arrêt demandé — le lot déjà envoyé sortira quand même.")}';
      dire('${T("Arrêt demandé. Le lot déjà parti à l’imprimante sortira ; les suivants sont abandonnés.")}', 'att');
    };
  }
  function suiviFermer(){
    if (PANNEAU && PANNEAU.parentNode) PANNEAU.parentNode.removeChild(PANNEAU);
    PANNEAU = null;
  }
  function suiviAvance(faites, total, mot){
    var n = document.getElementById('sv-n');
    if (n) n.textContent = faites + ' / ' + total;
    var pct = total ? Math.round(faites * 100 / total) : 0;
    var j = document.getElementById('sv-j');
    if (j) j.style.width = pct + '%';
    var p = document.getElementById('sv-pc');
    if (p) p.textContent = pct + ' %';
    var r = document.getElementById('sv-r');
    if (r && mot) r.textContent = mot;
  }
  function suiviFin(titre, mot){
    var t = document.getElementById('sv-t');
    if (t) t.textContent = titre;
    var r = document.getElementById('sv-r');
    if (r) r.textContent = mot;
    var a = document.getElementById('sv-a');
    if (a) a.remove();
  }

  /* ── L IMPRESSION, LOT PAR LOT ─────────────────────────────────────────── */
  function lancer(total){
    if (!CIBLE) { dire('${T("Choisissez un modèle.")}', 'att'); return; }
    /* ⚠ ON NE REFUSE PAS EN SILENCE : un bouton qui ne fait rien passe pour
       casse, un bouton qui dit pourquoi passe pour occupe. */
    if (EN_COURS) { dire('${T("Une impression est déjà en cours — attendez-la ou arrêtez-la.")}', 'att'); return; }
    EN_COURS = true;
    // L identifiant du travail : une reponse d un travail precedent (abandonne par le chien de garde) est ignoree.
    var jobId = ++JOB_N;
    JOB = { id: jobId, faites: 0, total: total, arret: false };
    var nomModele = '';
    (D && D.lignes || []).forEach(function(x){ if (x.id === CIBLE) nomModele = x.nom; });
    suiviOuvrir(total, nomModele);
    dessiner();
    /* ⚠ CHIEN DE GARDE. Le drapeau etait pose a la main et rendu a la main :
       une reponse perdue laissait la fenetre bloquee jusqu a sa reouverture,
       sans un mot. Meme defaut que la phototheque, meme remede.
       ⚠ IL VEILLE SUR CHAQUE LOT, PAS SUR LE TRAVAIL ENTIER (2026-10-25, audit) : un seul delai de 240 s
       coupait toute impression de plus de quelques lots (un promo:lot peut durer 90 s, LIMITES_PONT), en
       disant « n a pas repondu » alors qu elle repondait. Il est rearme a chaque lot (120 s). */
    var veille = null;
    var armer = function(){
      clearTimeout(veille);
      veille = setTimeout(function(){
        if (!EN_COURS || !JOB || JOB.id !== jobId) return;
        EN_COURS = false; JOB = null;
        dessiner();
        suiviFin('${T("Sans réponse")}', '${T("La fenêtre principale n’a pas répondu. Des étiquettes ont peut-être été imprimées — vérifiez l’imprimante.")}');
        dire('${T("Aucune réponse pour cette impression. Vérifiez l’imprimante avant de relancer.")}', 'err');
      }, 120000);
    };
    var fini = function(){ clearTimeout(veille); EN_COURS = false; JOB = null; dessiner(); };

    var suite = function(){
      if (!JOB || JOB.id !== jobId) return;
      if (JOB.arret || JOB.faites >= JOB.total) {
        var faites = JOB.faites, arrete = JOB.arret;
        fini();
        suiviFin(arrete ? '${T("Impression arrêtée")}' : '${T("Impression terminée")}',
          faites + ' / ' + total + ' ' + (total > 1 ? '${T("étiquettes")}' : '${T("étiquette")}') + '.');
        if (!arrete) setTimeout(suiviFermer, 2500);
        dire(arrete
          ? ('${T("Impression arrêtée après")} ' + faites + ' / ' + total + ' '
             + (total > 1 ? '${T("étiquettes")}' : '${T("étiquette")}') + '.')
          : (faites > 1 ? '${T("{0} étiquettes envoyées à {1}.")}' : '${T("{0} étiquette envoyée à {1}.")}')
             .split('{0}').join(faites).split('{1}').join((IMPR && IMPR.imprimante) || '${T("l’imprimante")}'),
          arrete ? 'att' : 'bon');
        charger();
        return;
      }
      var n = Math.min(25, JOB.total - JOB.faites);
      suiviAvance(JOB.faites, JOB.total, '${T("Lot de")} ' + n + ' ${T("en cours d’envoi…")}');
      dire('${T("Impression")} ' + (JOB.faites + n) + ' / ' + JOB.total + '…');
      armer();
      appeler('promo:lot', [CIBLE, n]).then(function(r){
        // Reponse d un travail abandonne (chien de garde, ou travail relance depuis) : elle n est plus a nous.
        if (!JOB || JOB.id !== jobId) return;
        if (!r.ok) {
          var faites = JOB.faites;
          fini();
          suiviFin('${T("Impression interrompue")}',
            expliquer(r) + (faites ? ' — ' + faites + ' ' + szPl(faites, '${T("déjà envoyée.")}', '${T("déjà envoyées.")}') : ''));
          dire(expliquer(r) + (faites ? ' — ' + faites + ' ' + szPl(faites, '${T("étiquette déjà envoyée.")}', '${T("étiquettes déjà envoyées.")}') : ''), 'err');
          lireImprimante();
          return;
        }
        JOB.faites += r.envoyees || n;
        suiviAvance(JOB.faites, JOB.total, '');
        dessiner();
        suite();
      });
    };
    suite();
  }

  /* ── BRANCHEMENTS ──────────────────────────────────────────────────────── */
  function brancher(){
    var q = document.getElementById('p-q');
    if (q) q.oninput = function(){
      Q = q.value; PAGE = 0;
      clearTimeout(window._pq);
      window._pq = setTimeout(function(){ charger(true); }, 300);
    };
    var tri = document.getElementById('p-tri');
    if (tri) tri.onchange = function(){ TRI = tri.value; PAGE = 0; charger(); };
    var bp = document.getElementById('p-prec');
    if (bp) bp.onclick = function(){ PAGE = Math.max(0, (D.page || 0) - 1); charger(); };
    var bs = document.getElementById('p-suiv');
    if (bs) bs.onclick = function(){ PAGE = (D.page || 0) + 1; charger(); };

    var cible = document.getElementById('p-cible');
    if (cible) cible.onchange = function(){ CIBLE = cible.value; APERCU = null; dessiner(); lireApercu(); };
    var qte = document.getElementById('p-qte');
    if (qte) qte.oninput = function(){
      var v = parseInt(qte.value, 10);
      QTE = (v > 0 ? Math.min(5000, v) : 1);
    };
    var lancerB = document.getElementById('p-lancer');
    if (lancerB) lancerB.onclick = function(){
      var v = document.getElementById('p-qte');
      var n = Math.max(1, Math.min(5000, parseInt(v ? v.value : QTE, 10) || QTE));
      QTE = n;
      lancer(n);
    };
    var test = document.getElementById('p-test');
    if (test) test.onclick = function(){ lancer(1); };
    var relire = document.getElementById('p-relire');
    if (relire) relire.onclick = function(){ dire('${T("Lecture de l’imprimante…")}'); lireImprimante(true); };
    var arret = document.getElementById('p-arret');
    if (arret) arret.onclick = function(){ if (JOB) { JOB.arret = true; dessiner(); } };

    var gp = document.getElementById('p-genplanche');
    if (gp) gp.onclick = function(){
      var s = document.getElementById('p-planche');
      var id = s ? s.value : '';
      PLANCHE = id;
      dire('${T("Génération de la planche…")}');
      appeler('promo:planche', [CIBLE, id]).then(function(r){
        if (!r.ok) { dire(expliquer(r), 'err'); return; }
        // l'application autonome l'enregistre en PDF dans les exports ; sinon la page du site l'ouvre
        dire('${T("Planche «")} ' + r.planche + (r.pdf ? ' ${T("» enregistrée en PDF dans les exports (")}' : ' ${T("» ouverte dans la fenêtre principale (")}')
          + r.parFeuille + ' ${T("par feuille).")}', 'bon');
      });
    };

    ['c-scale', 'c-x', 'c-y'].forEach(function(id){
      var e = document.getElementById(id);
      if (!e) return;
      e.onchange = function(){
        var champ = id === 'c-scale' ? 'scale' : (id === 'c-x' ? 'offX' : 'offY');
        appeler('promo:calibrer', [CIBLE, champ, e.value]).then(function(r){
          if (!r.ok) { dire(expliquer(r), 'err'); return; }
          CAL = r; dessiner(); dire('${T("Calibration enregistrée.")}', 'bon');
        });
      };
    });

    var fn = document.getElementById('p-fmtnouv');
    if (fn) fn.onclick = function(){ NOUVEAU = !NOUVEAU; dessiner(); };
    var forme = document.getElementById('f-forme');
    if (forme) forme.onchange = function(){
      var lw = document.getElementById('f-lw');
      var bh = document.getElementById('f-boxh');
      if (lw) lw.textContent = forme.value === 'circle' ? '${T("Diamètre (po)")}'
        : (forme.value === 'square' ? '${T("Côté (po)")}' : '${T("Largeur (po)")}');
      if (bh) bh.style.display = (forme.value === 'rect') ? '' : 'none';
    };
    var fok = document.getElementById('p-fmtok');
    if (fok) fok.onclick = function(){
      var g = function(id){ var e = document.getElementById(id); return e ? e.value : ''; };
      dire('${T("Enregistrement…")}');
      appeler('promo:formatEcrire', [{ nom: g('f-nom'), type: g('f-type'), forme: g('f-forme'),
        w: g('f-w'), h: g('f-h') }]).then(function(r){
        if (!r.ok) { dire(expliquer(r), 'err'); return; }
        dire('${T("Format «")} ' + r.nom + ' ${T("» enregistré (")}' + r.dim + ').', 'bon');
        NOUVEAU = false;
        charger();
      });
    };
  }

  /* ⚠ UN CLIC SUR UNE COMMANDE EST TRAITE PAR SA COMMANDE : la garde du
     gestionnaire general sort avant de desarmer, sinon le clic qui vient
     d ARMER un bouton le desarme dans la meme foulee (le piege de 1.72.0). */
  corps.onclick = function(ev){
    var t = ev.target;
    if (!t || !t.closest) return;
    var og = t.closest('[data-onglet]');
    if (og) {
      ONGLET = og.getAttribute('data-onglet');
      SUPPR_ARME = ''; FMT_ARME = '';
      dessiner();
      if (ONGLET === 'impression') preparerImpression();
      return;
    }
    var qb = t.closest('[data-qte]');
    if (qb) {
      QTE = parseInt(qb.getAttribute('data-qte'), 10) || 100;
      var e = document.getElementById('p-qte'); if (e) e.value = QTE;
      return;
    }
    var im = t.closest('[data-imprimer]');
    if (im) {
      CIBLE = im.getAttribute('data-imprimer');
      ONGLET = 'impression'; APERCU = null;
      dessiner(); preparerImpression();
      return;
    }
    var ed = t.closest('[data-editeur]');
    if (ed) {
      var idE = ed.getAttribute('data-editeur');
      /* ⚠⚠ L EDITEUR EST UNE FENETRE NATIVE (5.32.0). Avant, ce bouton appelait
         << promo:editeur >>, qui faisait dessiner la SECTION WEB dans la fenetre
         principale : c etait le dernier fil qui obligeait a garder tout le
         panneau d administration web.
         ⚠ Le repli reste, et il est volontaire : dans un navigateur il n y a
         aucune application a qui demander une fenetre. Il se declenche sur
         << la fenetre n a pas pu s ouvrir >>, jamais sur un refus — sans quoi le
         bouton cesserait d agir sans rien dire, le defaut qui a coute quatre
         versions sur l ecran de connexion. */
      dire('${T("Ouverture de l’éditeur…")}');
      var natif = null;
      try { natif = (P && P.ouvrirPromoEditeur) ? P.ouvrirPromoEditeur(idE) : null; }
      catch (e) { natif = null; }
      if (natif && typeof natif.then === 'function') {
        natif.then(function(ok){
          if (ok) { dire('${T("Éditeur ouvert dans sa fenêtre.")}', 'bon'); return; }
          appeler('promo:editeur', [idE]).then(function(r){
            dire(r.ok ? ('« ' + r.nom +' ${T("» ouvert dans la fenêtre principale.")}') : expliquer(r), r.ok ? 'bon' : 'err');
          });
        }).catch(function(){
          appeler('promo:editeur', [idE]).then(function(r){
            dire(r.ok ? ('« ' + r.nom +' ${T("» ouvert dans la fenêtre principale.")}') : expliquer(r), r.ok ? 'bon' : 'err');
          });
        });
        return;
      }
      appeler('promo:editeur', [idE]).then(function(r){
        dire(r.ok ? ('« ' + r.nom +' ${T("» ouvert dans la fenêtre principale.")}') : expliquer(r), r.ok ? 'bon' : 'err');
      });
      return;
    }
    var du = t.closest('[data-dup]');
    if (du) {
      dire('${T("Duplication…")}');
      appeler('promo:dupliquer', [du.getAttribute('data-dup')]).then(function(r){
        if (!r.ok) { dire(expliquer(r), 'err'); return; }
        dire('« ' + r.nom + ' ${T("» créé.")}', 'bon');
        charger();
      });
      return;
    }
    var su = t.closest('[data-suppr]');
    if (su) {
      var idS = su.getAttribute('data-suppr');
      /* ⚠ CONFIRME DANS UNE BOITE A PART (szConfirmer, 2026-10-15) : un modele
         supprime ne se reconstitue pas. */
      if (SUPPR_ARME !== idS) {
        var mS = (D.lignes || []).filter(function(x){ return x.id === idS; })[0];
        szConfirmer({ danger: true, titre: '${T("Supprimer le modèle")}',
          texte: '${T("Le modèle")}' + ' « ' + (mS ? mS.nom : '') + ' » ' + '${T("sera supprimé définitivement. Les impressions déjà faites ne sont pas touchées. Cette action est irréversible.")}',
          details: mS && mS.dim ? [['${T("Format")}', mS.dim]] : [],
          oui: '${T("Supprimer le modèle")}' }).then(function(ok){ if (ok) { SUPPR_ARME = idS; su.click(); } });
        return;
      }
      SUPPR_ARME = '';
      appeler('promo:supprimer', [idS]).then(function(r){
        if (!r.ok) { dire(expliquer(r), 'err'); return; }
        dire('« ' + r.nom + ' » (' + r.dim + '${T(") supprimé. Les impressions déjà faites ne sont pas touchées.")}', 'bon');
        if (CIBLE === idS) { CIBLE = ''; APERCU = null; }
        charger();
      });
      return;
    }
    if (t.closest('#p-newmod-btn')) { NOUVMOD = !NOUVMOD; dessiner(); return; }
    if (t.closest('#p-newmod-ok')) {
      var selNm = document.getElementById('p-newmod-fmt');
      var cleNm = selNm ? selNm.value : '';
      if (!cleNm) { dire('${T("Choisissez un format.")}', 'att'); return; }
      dire('${T("Création…")}');
      appeler('promo:nouveau', [cleNm]).then(function(r){
        if (!r.ok) { dire(expliquer(r), 'err'); return; }
        NOUVMOD = false;
        // Un modèle prêt en crée plusieurs (recto ET verso) : ils sont déjà mis en page.
        if (r.ids && r.ids.length > 1) dire('« ' + r.nom + ' ${T("» créés — déjà mis en page, prêts pour la planche Avery.")}', 'bon');
        else dire('« ' + r.nom + ' ${T("» créé — ouvrez l’éditeur pour le mettre en page.")}', 'bon');
        ONGLET = 'modeles';
        charger();
      });
      return;
    }
    var cr = t.closest('[data-creer]');
    if (cr) {
      dire('${T("Création…")}');
      appeler('promo:nouveau', [cr.getAttribute('data-creer')]).then(function(r){
        if (!r.ok) { dire(expliquer(r), 'err'); return; }
        dire('« ' + r.nom + ' ${T("» créé — ouvrez l’éditeur pour le mettre en page.")}', 'bon');
        ONGLET = 'modeles';
        charger();
      });
      return;
    }
    var fs = t.closest('[data-fmtsuppr]');
    if (fs) {
      var idF = fs.getAttribute('data-fmtsuppr');
      if (FMT_ARME !== idF) {
        var fS = (D.formats || []).filter(function(x){ return x.id === idF; })[0];
        szConfirmer({ danger: true, titre: '${T("Supprimer le format")}',
          texte: '${T("Le format personnalisé")}' + ' « ' + (fS ? fS.nom : '') + ' » ' + '${T("sera supprimé définitivement. Les modèles déjà créés dans ce format ne sont pas modifiés. Cette action est irréversible.")}',
          details: fS && fS.dim ? [['${T("Dimensions")}', fS.dim]] : [],
          oui: '${T("Supprimer le format")}' }).then(function(ok){ if (ok) { FMT_ARME = idF; fs.click(); } });
        return;
      }
      FMT_ARME = '';
      appeler('promo:formatSupprimer', [idF]).then(function(r){
        if (!r.ok) { dire(expliquer(r), 'err'); return; }
        dire('${T("Format «")} ' + r.nom + ' ${T("» retiré. Les modèles déjà créés ne changent pas.")}', 'bon');
        charger();
      });
      return;
    }
    if (t.closest('button') || t.closest('input') || t.closest('select')) return;
    var tr = t.closest('tr[data-mod]');
    if (tr) {
      CIBLE = tr.getAttribute('data-mod');
      ONGLET = 'impression'; APERCU = null;
      dessiner(); preparerImpression();
    }
  };

  /* ── CHARGEMENT ────────────────────────────────────────────────────────── */
  function preparerImpression(){
    if (!CIBLE) {
      var l = (D && D.lignes) || [];
      if (l.length) CIBLE = l[0].id;
    }
    if (!CIBLE) return;
    lireApercu();
    lireImprimante();
  }
  /* ══ LA LARGEUR DU RENDU SUIT LA PLACE, ELLE N EST PLUS ECRITE A LA MAIN ═══
     🔴 MESURE DU 2026-09-24 : la boite d apercu fait 501 px de large, et la
     fenetre demandait un rendu de 320. L apercu n occupait donc que 64 % de la
     largeur qu il avait — AVANT meme qu on parle d etirement. C est le defaut
     principal de cet onglet, et il ne se voyait pas dans le CSS : il etait dans
     un nombre passe en argument, a 440 lignes de la.
     ⚠ UN SEUIL, SANS QUOI C EST UNE BOUCLE : chaque rendu redessine, chaque
     redessin remesure. On ne redemande que si l ecart se VOIT (48 px).
     ⚠ UN PLAFOND AUSSI : la fenetre peut etre tres large, et rien ne justifie
     de peindre une etiquette de 2000 px pour la regarder. */
  var APERCU_L = 0;
  function mesurerApercu(){
    var g = corps.querySelector('.gapercu');
    if (!g) return 0;
    /* Le rembourrage de .gapercu, .5rem de chaque cote. */
    var l = Math.round(g.clientWidth) - 16;
    return l >= 200 ? Math.min(l, 900) : 0;
  }
  function ajusterApercu(){
    if (!CIBLE || ONGLET !== 'impression' || JOB) return;
    var l = mesurerApercu();
    if (!l || Math.abs(l - APERCU_L) < 48) return;
    lireApercu(l);
  }
  function lireApercu(largeur){
    if (!CIBLE) return;
    APERCU_L = largeur || APERCU_L || mesurerApercu() || 320;
    appeler('promo:apercu', [CIBLE, APERCU_L]).then(function(r){
      APERCU = r.ok ? r : { image: '', planches: [] };
      if (r.ok && (r.planches || []).length && !PLANCHE) PLANCHE = r.planches[0].id;
      if (ONGLET === 'impression' && !JOB) dessiner();
    });
  }
  function lireImprimante(annonce){
    appeler('promo:imprimante', []).then(function(r){
      if (r.ok) IMPR = r;
      return appeler('promo:calibration', [CIBLE]);
    }).then(function(c){
      if (c && c.ok) CAL = c;
      if (ONGLET === 'impression' && !JOB) dessiner();
      if (annonce) dire(IMPR && IMPR.prete ? ('${T("Prête —")} ' + IMPR.imprimante + '.') : (IMPR ? IMPR.message : ''),
        IMPR && IMPR.prete ? 'bon' : 'att');
    });
  }

  var enCours = false, RELANCE = false;
  function charger(garderSaisie){
    if (enCours) { RELANCE = true; return; }
    enCours = true;
    appeler('promo:donnees', [{ q: Q, tri: TRI, page: PAGE, taille: 12 }]).then(function(r){
      enCours = false;
      if (RELANCE) { RELANCE = false; charger(garderSaisie); return; }
      if (!r || !r.ok) { vide('${T("Centre d’impression indisponible")}', expliquer(r)); return; }
      D = r;
      /* Ouverture directe sur « Impression par lot » (2026-10-25, audit) : le premier preparerImpression()
         partait avant cette reponse, CIBLE vide, et imprimante, resolution et « Ajustement fin » restaient a
         « — » jusqu a « Relire l imprimante ». Le premier modele connu, on la relance une fois. */
      var premiereCible = !CIBLE && (D.lignes || []).length;
      if (!CIBLE && (D.lignes || []).length) CIBLE = D.lignes[0].id;
      var s = document.getElementById('sous');
      if (s) s.textContent = (D.kpis && D.kpis.modeles || 0) + ' '
        + ((D.kpis && D.kpis.modeles || 0) > 1 ? '${T("modèles")}' : '${T("modèle")}');
      if (garderSaisie) redessinerSansPerdreLaSaisie();
      else dessiner();
      if (premiereCible && ONGLET === 'impression') preparerImpression();
    });
  }

  /* ⚠ NE JAMAIS REDESSINER LE CHAMP SOUS LES DOIGTS. */
  function redessinerSansPerdreLaSaisie(){
    var q = document.getElementById('p-q');
    var debut = q ? q.selectionStart : null;
    var fin = q ? q.selectionEnd : null;
    dessiner();
    var q2 = document.getElementById('p-q');
    if (q2) {
      q2.focus({ preventScroll: true });
      try { if (debut != null) q2.setSelectionRange(debut, fin); } catch (e) {}
    }
  }

  /* ⚠ JAMAIS PENDANT UNE IMPRESSION : redessiner sous un lot en cours ferait
     disparaitre la progression et le bouton d arret. */
  window.szActualiser = function(){
    if (EN_COURS || JOB) return;
    var q = document.getElementById('p-q');
    if (q && document.activeElement === q && q.value) return;
    charger();
  };
  window.szRevenir = function(){ if (!EN_COURS && !JOB) charger(); };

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
    if (ev.key === 'Escape') {
      ev.preventDefault();
      /* ⚠ On ne ferme PAS pendant un lot : l impression continuerait sans que
         personne ne puisse plus l arreter ni voir son verdict. */
      if (JOB) { JOB.arret = true; dessiner(); dire('${T("Arrêt demandé.")}', 'att'); return; }
      P.fermer();
    }
  });

  charger();
  if (ONGLET === 'impression') setTimeout(preparerImpression, 0);
})();
</script>
</body></html>`;
}

module.exports = { pagePromo };
