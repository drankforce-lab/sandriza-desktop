'use strict';

/*
 * FENÊTRE « IMPORTATION DE PHOTOS » — NATIVE (2026-12-07, sa demande)
 * =============================================================================
 * « Un module complet pour l'importation de photos : qui analyse mes photos, me
 *   demande de choisir — photo 1 et 2 c'est une pièce face/dos, photo 3 c'est un
 *   bijou —, ensuite une création de fiche automatisée… un game changer. »
 * Maquettes validées : artefact 8cc14373 (« oui c'est parfait, construis le module »).
 *
 * LE PARCOURS, EN 7 ÉTAPES — LOT 1 (cette version) : l'étape 1.
 *   1 Analyse et regroupement  — déposer une séance entière (photos ou dossier) ;
 *     chaque photo entre dans la Photothèque (lot « Import photos — date »), est
 *     regardée par l'IA (genre, catégorie, rôle face/dos/détail/portée/étiquette,
 *     mannequin, couleurs, étiquette lue), puis les photos sont REGROUPÉES par
 *     pièce. Elle corrige : rôle, pièce d'une photo, fusion, nom, catégorie ; puis
 *     elle CONFIRME le regroupement.
 *   2 à 7 (Studio, contrôle de qualité, fiche, rendu, vérification, résumé) :
 *     les lots suivants. Montrées « à venir », jamais cliquables.
 *
 * ⚠ LA FENÊTRE NE DÉCIDE RIEN : tout est dans le moteur (src/moteur/domaines/import-photos.js).
 * ⚠ RIEN N'EST CRÉÉ dans la boutique : les photos vont dans la Photothèque, c'est tout.
 * ⚠ LISTES EN PAGES MESURÉES (data-pages), jamais de glissière.
 * ⚠ AUCUN CARACTÈRE accent grave NI ANTISLASH dans la portion de script.
 */

const { JS_ACTIVITE, JS_DIRE, CSS_JOUR, ICO, TETE, SEP_DEC } = require('./socle.js');
const T = require('../langue').tr('import-photos');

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
.tete h1{margin:0;font:700 .95rem/1.2 system-ui;white-space:nowrap}
.tete .ico{display:inline-flex;width:19px;height:19px;color:var(--or)}
.tete .ico svg{width:100%;height:100%}
.tete .sous{font-size:.78rem;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tete .esp{flex:1}
.etapes{display:flex;gap:.3rem;font-size:.72rem}
.etapes span{padding:.15rem .55rem;border-radius:999px;background:var(--v05);color:var(--tx2);white-space:nowrap}
.etapes span.fait{background:rgba(74,222,128,.14);color:var(--tx-ok)}
.etapes span.cour{background:var(--or);color:#1a1208;font-weight:700}
.corps{flex:1 1 auto;min-height:0;padding:1rem 1.2rem;overflow:hidden;display:flex;flex-direction:column;gap:.8rem}
button,select,input{font:inherit;color:var(--tx);background:var(--v05);border:1px solid var(--v16);border-radius:8px}
button{padding:.32rem .75rem;cursor:pointer;white-space:nowrap}
select,input{padding:.25rem .45rem}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.45;cursor:default}
button:focus,select:focus,input:focus{outline:none;border-color:var(--or)}
button.prim{background:var(--or);border-color:var(--or);color:#1a1208;font-weight:700}
button.prim:hover:not(:disabled){background:var(--or-clair)}
button.lien{background:transparent;border-color:transparent;color:var(--or);padding:.2rem .3rem;font-size:.8rem;font-weight:600}
button.lien:hover:not(:disabled){background:transparent;text-decoration:underline}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;padding:.55rem 1.1rem;border-top:1px solid var(--v08)}
.pied .msg{flex:1;font-size:.8rem;color:var(--tx2);min-width:0}
/* l accueil */
.acc{flex:1;display:flex;gap:1.4rem;min-height:0}
.acc-g{flex:1 1 0;display:flex;flex-direction:column;gap:.8rem;min-width:0;min-height:0}
.acc-g h2{margin:0;font-size:1.5rem;font-weight:600;letter-spacing:-.01em}
.acc-g p{margin:0;color:var(--tx2);max-width:44rem}
.depot{flex:1 1 auto;min-height:11rem;border:2px dashed rgba(201,169,126,.55);border-radius:16px;background:rgba(201,169,126,.05);
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.6rem;text-align:center;padding:1rem}
.depot.sur{background:rgba(201,169,126,.14);border-color:var(--or)}
.depot .gros{font-size:1.1rem;font-weight:600}
.depot .petit{font-size:.8rem;color:var(--tx2)}
.depot .ico-d{width:46px;height:46px;color:var(--or)}
.depot .ico-d svg{width:100%;height:100%}
.depot .btns{display:flex;gap:.5rem;margin-top:.3rem}
.acc-d{flex:0 0 22rem;display:flex;flex-direction:column;gap:.45rem;min-height:0}
.titre-c{font-size:.72rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--tx2)}
.etp{display:flex;gap:.6rem;padding:.5rem .7rem;background:var(--f-carte);border-radius:10px;border:1px solid var(--v05)}
.etp .n{flex:0 0 1.6rem;height:1.6rem;border-radius:50%;background:rgba(201,169,126,.16);color:var(--or);font-weight:700;display:flex;align-items:center;justify-content:center;font-size:.8rem}
.etp .t{font-weight:600;font-size:.84rem}
.etp .d{font-size:.76rem;color:var(--tx2);line-height:1.35}
.etp.avenir{opacity:.55}
.etp .bientot{font-size:.68rem;color:var(--tx-att);margin-left:.3rem;font-weight:600}
.lots{display:flex;flex-direction:column;gap:.35rem;min-height:0;flex:1 1 auto}
.lot{display:flex;align-items:center;gap:.6rem;padding:.4rem .6rem;border-radius:8px;background:var(--f-carte);border:1px solid var(--v05);font-size:.82rem}
.lot .ln{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lot .le{color:var(--tx2);white-space:nowrap}
/* le travail en cours */
.prog{display:flex;align-items:center;gap:.8rem}
.barre{flex:1;height:8px;border-radius:4px;background:var(--v08);overflow:hidden}
.barre i{display:block;height:100%;background:var(--or);transition:width .25s}
.prog .pt{font-size:.85rem;white-space:nowrap}
.grille{flex:1 1 auto;min-height:0;display:flex;flex-wrap:wrap;gap:.55rem;align-content:flex-start}
.vg{width:7.4rem;display:flex;flex-direction:column;gap:.2rem;font-size:.72rem}
.vg .im{width:7.4rem;height:9.6rem;border-radius:8px;background:var(--v05);object-fit:cover;display:block}
.vg .et{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--tx2)}
.vg .et.ok{color:var(--tx-ok)}.vg .et.att{color:var(--tx-att)}.vg .et.err{color:var(--tx-err)}
/* le regroupement */
.pieces{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:.6rem}
.piece{background:var(--f-carte);border:1px solid var(--v08);border-radius:12px;padding:.6rem .75rem;display:flex;flex-direction:column;gap:.5rem}
.piece.doute{border-color:rgba(251,191,36,.5)}
.p-tete{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap}
.p-num{font-size:.72rem;font-weight:700;color:var(--tx2);white-space:nowrap}
.p-tete input{flex:1 1 14rem;min-width:10rem;font-weight:600}
.conf{padding:.1rem .55rem;border-radius:999px;font-size:.74rem;font-weight:700;white-space:nowrap;border:1px solid var(--v10)}
.conf.ok{color:var(--tx-ok)}.conf.att{color:var(--tx-att)}
.raison{font-size:.78rem;color:var(--tx-att)}
.p-photos{display:flex;flex-wrap:wrap;gap:.55rem}
.ph{width:8.6rem;display:flex;flex-direction:column;gap:.25rem;font-size:.72rem}
.ph .im{width:8.6rem;height:10.6rem;border-radius:8px;background:var(--v05);object-fit:cover;display:block}
.ph.ecarte .im{opacity:.35}
.ph select{width:100%;font-size:.74rem;padding:.15rem .3rem}
.ph .n{color:var(--tx2)}
.badges{display:flex;flex-wrap:wrap;gap:.2rem}
.badge{padding:0 .35rem;border-radius:5px;background:var(--v08);color:var(--tx2);font-size:.66rem;white-space:nowrap}
.badge.att{color:var(--tx-att)}
.p-pied{display:flex;align-items:center;gap:.5rem;font-size:.78rem;color:var(--tx2)}
.p-pied select{font-size:.76rem}
/* le Studio (lot 2) */
.st-opts{display:flex;flex-wrap:wrap;align-items:center;gap:.6rem;font-size:.82rem;color:var(--tx2)}
.st-opts label{display:flex;align-items:center;gap:.35rem}
.st-ph{width:9.4rem;display:flex;flex-direction:column;gap:.25rem;font-size:.72rem}
.st-ph .im{width:9.4rem;height:11.4rem;border-radius:8px;background:var(--v05);object-fit:cover;display:block}
.st-ph select{width:100%;font-size:.74rem;padding:.15rem .3rem}
.st-ph .rs{color:var(--tx2);line-height:1.3}
.st-ph .rs.prop{color:var(--or)}
.etat-st{font-weight:700;font-size:.72rem}
.etat-st.ok{color:var(--tx-ok)}.etat-st.att{color:var(--tx-att)}.etat-st.non{color:var(--tx-err)}
.qc{flex:1;display:flex;min-height:0;gap:0;margin:-1rem -1.2rem}
.qc-l{flex:0 0 15.5rem;padding:.8rem;display:flex;flex-direction:column;gap:.4rem;border-right:1px solid var(--v08);min-height:0}
.qc-it{display:flex;gap:.55rem;align-items:center;padding:.4rem;border-radius:10px;border:1px solid var(--v05);background:transparent;width:100%;text-align:left}
.qc-it.sel{border-color:var(--or);background:rgba(201,169,126,.12)}
.qc-it img,.qc-it .im0{width:2.2rem;height:2.8rem;border-radius:6px;object-fit:cover;background:var(--v05);flex:0 0 auto}
.qc-it .n{font-size:.8rem;line-height:1.3;white-space:normal}
.qc-c{flex:1;padding:.8rem 1rem;display:flex;flex-direction:column;gap:.6rem;min-width:0;min-height:0}
.qc-c h2{margin:0;font-size:1.05rem}
.qc-c .tr{font-size:.8rem;color:var(--tx2)}
.qc-av{flex:1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.8rem;min-height:0}
.qc-av>div{display:flex;flex-direction:column;gap:.3rem;min-height:0}
.qc-av .lb{font-size:.74rem;color:var(--tx2)}
.qc-av .cadre{flex:1;min-height:0;border-radius:12px;background:#8a8f98;display:flex;align-items:center;justify-content:center;overflow:hidden}
.qc-av .cadre.blanc{background:#fff}
.qc-av img{max-width:100%;max-height:100%;object-fit:contain;display:block}
.qc-r{flex:0 0 20rem;padding:.8rem;display:flex;flex-direction:column;gap:.5rem;border-left:1px solid var(--v08);background:rgba(0,0,0,.12);min-height:0}
.ctl{display:flex;gap:.55rem;font-size:.8rem;line-height:1.35}
.ctl .sg{flex:0 0 1rem;font-weight:800}
.ctl .sg.ok{color:var(--tx-ok)}.ctl .sg.att{color:var(--tx-att)}.ctl .sg.non{color:var(--tx-err)}
.ctl .lbc{font-weight:600}.ctl .ms{color:var(--tx2)}
.qc-act{display:flex;flex-direction:column;gap:.4rem;margin-top:auto}
.qc-act .ligne{display:flex;gap:.4rem}
.qc-act .ligne button{flex:1}
.fige{padding:.7rem .9rem;border-radius:10px;background:rgba(74,222,128,.08);border:1px solid rgba(74,222,128,.3);font-size:.86rem}
`;

function pageImportPhotos() {
  return `${TETE()}
<title>${T("Importation de photos — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.image}</span><h1>${T("Importation de photos")}</h1>
  <span class="sous" id="sous"></span><span class="esp"></span><span class="etapes" id="etapes"></span></div>
<div class="corps" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied" id="pied"><span class="msg" id="msg"></span></div>
<input type="file" id="f-photos" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" multiple hidden>
<input type="file" id="f-dossier" webkitdirectory multiple hidden>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}
  var corps = document.getElementById('corps'), pied = document.getElementById('pied');
  var LOTS = [], LOT = null, CATS = [], OCCUPE = false, ARRET = false;
  /* (lot 2) VUE_ST : plan | qualite ; ESTIME : la dernière estimation du Studio ; SEL_QC : la photo regardée au contrôle. */
  var VUE_ST = 'plan', ESTIME = null, SEL_QC = '', T_EST = 0;
  var PROG = null;     /* { quoi, i, n } pendant le travail */
  var VIGN = {};       /* photo → vignette de cette session (la photo locale, avant que le stockage ne la serve) */
  var ETAT_PH = {};    /* photo ou fichier → { t: texte, c: ok|att|err } pendant le travail */
  var MAX_OCTETS = 40 * 1024 * 1024;

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function dire(t, cl){ szDire(t, cl); }
  var MOTIFS = {
    maj_en_cours:      '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:           '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:             '${T("Votre rôle ne permet pas d’ajouter des produits.")}',
    droit_photos:      '${T("Votre rôle ne permet pas d’ajouter des photos à la Photothèque.")}',
    pont_indisponible: '${T("La fenêtre principale ne répond pas.")}',
    delai:             '${T("L’application n’a pas répondu à temps.")}',
    operation_inconnue:'${T("Cette version de l’application ne connaît pas cette opération : mettez-la à jour.")}',
    lot_introuvable:   '${T("Ce lot n’existe plus.")}',
    lot_fige:          '${T("Le regroupement de ce lot est confirmé : rouvrez-le pour le changer.")}',
    lot_plein:         '${T("300 photos au plus par lot : commencez un nouveau lot pour les suivantes.")}',
    image_absente:     '${T("Cette image n’a pas pu être lue.")}',
    photo_illisible:   '${T("Ces photos n’ont pas pu être relues pour l’analyse.")}',
    rien_a_analyser:   '${T("Aucune photo à analyser.")}',
    rien_a_regrouper:  '${T("Aucune photo analysée à regrouper.")}',
    piece_introuvable: '${T("Cette pièce n’existe plus.")}',
    photo_introuvable: '${T("Cette photo n’est plus dans le lot.")}',
    piece_sans_photo:  '${T("Une pièce n’a plus aucune photo gardée : fusionnez-la ou rendez-lui une photo.")}',
    photo_sans_piece:  '${T("Une photo n’appartient à aucune pièce.")}',
    heic_indisponible: '${T("Le lecteur HEIC n’est pas disponible dans cette version de l’application.")}',
    heic_illisible:    '${T("HEIC illisible")}',
    heic_lourd:        '${T("HEIC de plus de 40 Mo")}',
    lot_pas_confirme:  '${T("Confirmez d’abord le regroupement.")}',
    rien_a_faire:      '${T("Aucun traitement choisi pour cette photo.")}',
    studio_en_attente: '${T("Des photos attendent encore le Studio.")}',
    qualite_a_decider: '${T("Des photos attendent votre décision au contrôle de qualité.")}',
    rien_a_accepter:   '${T("Aucun résultat à accepter.")}',
    lot_pas_fini:      '${T("Le Studio de ce lot n’est pas terminé.")}',
    plafond:           '${T("Le plafond de dépense des images est atteint : Configuration › Clés et plafond de dépense IA.")}',
    prix_change:       '${T("Le prix du Studio a changé depuis l’estimation : vérifiez le nouveau montant, puis relancez.")}',
    detourage:         '${T("Le détourage a échoué.")}',
    tnb_delai:         '${T("Le Studio n’a pas rendu l’image à temps.")}',
    tnb_echec:         '${T("Le Studio a refusé ou raté le traitement.")}',
    tnb_injoignable:   '${T("Le Studio est injoignable.")}',
    interrompu:        '${T("Traitement interrompu.")}',
    photo_absente:     '${T("La photo d’origine est introuvable dans la Photothèque.")}',
    photo_format:      '${T("La photo d’origine n’a pas pu être relue.")}',
    estimation:        '${T("Le coût n’a pas pu être estimé.")}',
    depot:             '${T("Le résultat n’a pas pu être rangé dans la Photothèque.")}',
    budget:            '${T("Le plafond mensuel de dépense IA est atteint : Configuration › Clés et plafond de dépense IA.")}',
    cle_absente:       '${T("Clé d’écriture IA absente : Configuration › Clés et plafond de dépense IA.")}',
    ia_injoignable:    '${T("Le service d’analyse IA est injoignable.")}',
    ia:                '${T("L’analyse IA a échoué.")}',
    import:            '${T("Le dépôt de la photo a échoué.")}',
    echec:             '${T("L’opération a échoué.")}'
  };
  function expliquer(r){ var m = r && r.motif; return (MOTIFS[m] || ('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + esc(m || '?') + '.')) + (r && r.detail && m === 'ia' ? ' (' + esc(r.detail) + ')' : ''); }
  function appeler(op, args){
    var p;
    try { p = P.appeler.apply(P, [op].concat(args || [])); }
    catch (e) { return Promise.resolve({ ok: false, motif: 'pont_indisponible' }); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ ok: false, motif: 'pont_indisponible' });
    return p.then(function(r){ return r || { ok: false, motif: 'echec' }; })
            .catch(function(){ return { ok: false, motif: 'echec' }; });
  }
  var ROLES = [['face', '${T("Face")}'], ['dos', '${T("Dos")}'], ['detail', '${T("Détail")}'], ['porte', '${T("Portée")}'],
    ['plat', '${T("À plat")}'], ['etiquette', '${T("Étiquette")}'], ['ecarter', '${T("Ne pas garder")}']];
  var GENRES = [['vetement', '${T("Vêtement")}'], ['bijou', '${T("Bijou")}'], ['accessoire', '${T("Accessoire")}'],
    ['chaussure', '${T("Chaussure")}'], ['autre', '${T("Autre")}']];
  var ETAPES = [
    ['${T("Analyse et regroupement")}', '${T("Chaque photo reconnue (face, dos, détail, portée, bijou) et rangée avec sa pièce.")}'],
    ['${T("Studio, à votre demande")}', '${T("Isoler du mannequin, fond blanc, mise à plat : coût affiché avant.")}'],
    ['${T("Contrôle de qualité")}', '${T("Restes de mannequin, bords, netteté, fond, couleur : refait si raté.")}'],
    ['${T("Fiche construite")}', '${T("Tout est proposé ; on vous demande seulement prix, coût, tailles, stock.")}'],
    ['${T("Contrôle de rendu")}', '${T("La fiche vue comme le client la verra : ordinateur, téléphone, liste, anglais.")}'],
    ['${T("Vérification")}', '${T("Rien ne se publie sur un contrôle bloquant ; la page en ligne est revérifiée.")}'],
    ['${T("Création et résumé")}', '${T("Une ligne par produit : ce qui a été fait et ce qui reste.")}']
  ];
  function opts(liste, v){ return liste.map(function(x){ return '<option value="' + esc(x[0]) + '"' + (x[0] === v ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join(''); }
  function dollars(n){ return (Math.round((Number(n) || 0) * 100) / 100).toFixed(2).replace('.', '${SEP_DEC()}') + ' $ US'; }
  function quand(t){ try { return new Date(t).toLocaleDateString(document.documentElement.lang === 'en' ? 'en-CA' : 'fr-CA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
  function imgDe(p){ var u = VIGN[p.id] || p.apercu || ''; return u ? '<img class="im" src="' + esc(u) + '" alt="" loading="lazy">' : '<span class="im"></span>'; }

  // ── la tête : le lot et les 7 étapes ──
  function tete(){
    document.getElementById('sous').textContent = LOT ? (LOT.nom + ' · ' + LOT.photos.length + ' ' + (LOT.photos.length > 1 ? '${T("photos")}' : '${T("photo")}')) : '';
    var et = LOT ? LOT.etape : '';
    var cour = !LOT ? 0 : (et === 'studio_fini' ? 4 : (et === 'studio' ? (VUE_ST === 'qualite' ? 3 : 2) : (et === 'confirme' ? 2 : 1)));
    var h = '';
    ETAPES.forEach(function(e, i){
      var n = i + 1;
      var cl = n < cour ? 'fait' : (n === cour ? 'cour' : '');
      h += '<span class="' + cl + '" title="' + esc(e[1]) + (n > 3 ? ' — ${T("à venir")}' : '') + '">' + n + (n === cour ? ' ' + esc(e[0]) : '') + (n < cour ? ' ✓' : '') + '</span>';
    });
    document.getElementById('etapes').innerHTML = h;
  }

  // ── l accueil : déposer, et les lots précédents ──
  function vueAccueil(){
    var h = '<div class="acc"><div class="acc-g">'
      + '<h2>${T("Déposez vos photos : on s’occupe du reste")}</h2>'
      + '<p>${T("Une séance photo entière, dans le désordre. L’application les regarde une par une, reconnaît les pièces et les regroupe ; vous confirmez. Les photos sont rangées dans la Photothèque.")}</p>'
      + '<div class="depot" id="depot"><span class="ico-d"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg></span>'
      + '<div class="gros">${T("Glissez ici un dossier ou des photos")}</div>'
      + '<div class="petit">${T("JPG, PNG, WebP, HEIC · jusqu’à 300 photos par lot · originaux gardés dans la Photothèque")}</div>'
      + '<div class="btns"><button type="button" class="prim" data-a="photos">${T("Choisir des photos")}</button>'
      + '<button type="button" data-a="dossier">${T("Choisir un dossier")}</button></div></div>'
      + '</div><div class="acc-d"><div class="titre-c">${T("Le parcours, en 7 étapes")}</div>';
    ETAPES.forEach(function(e, i){
      h += '<div class="etp' + (i > 2 ? ' avenir' : '') + '"><span class="n">' + (i + 1) + '</span><div><div class="t">' + esc(e[0])
        + (i > 2 ? '<span class="bientot">${T("à venir")}</span>' : '') + '</div><div class="d">' + esc(e[1]) + '</div></div></div>';
    });
    h += '</div></div>';
    if (LOTS.length) {
      h += '<div class="titre-c">${T("Lots précédents")}</div><div class="lots" data-pages="ip-lots" style="flex:0 1 auto;max-height:12rem">';
      LOTS.forEach(function(l){
        h += '<div class="lot"><span class="ln">' + esc(l.nom) + '</span><span class="le">' + quand(l.cree) + ' · ' + l.photos + ' ${T("photos")} · '
          + l.pieces + ' ${T("pièces")}' + (l.etape === 'confirme' ? ' · ${T("confirmé")}' : '') + '</span>'
          + '<button type="button" data-ouvrir="' + esc(l.id) + '">${T("Ouvrir")}</button>'
          + '<button type="button" class="lien" data-oublier="' + esc(l.id) + '">${T("Oublier")}</button></div>';
      });
      h += '</div>';
    }
    corps.innerHTML = h;
    pied.innerHTML = '<span class="msg" id="msg">${T("Rien n’est créé dans la boutique à cette étape : les photos vont dans la Photothèque.")}</span>';
  }

  // ── le travail : dépôt, analyse, regroupement ──
  function vueTravail(){
    var n = LOT ? LOT.photos.length : 0, an = LOT ? LOT.photos.filter(function(p){ return p.analyse; }).length : 0;
    var h = '';
    if (PROG) {
      var pc = PROG.n ? Math.round(100 * PROG.i / PROG.n) : 0;
      h += '<div class="prog"><span class="pt">' + esc(PROG.quoi) + ' · ' + PROG.i + ' / ' + PROG.n + '</span><div class="barre"><i style="width:' + pc + '%"></i></div></div>';
    } else {
      h += '<div class="prog"><span class="pt">' + n + ' ${T("photos dans le lot")} · ' + an + ' ${T("analysées")}</span><span style="flex:1"></span></div>';
    }
    h += '<div class="grille" data-pages="ip-grille">';
    (LOT ? LOT.photos : []).forEach(function(p){
      var e = ETAT_PH[p.id] || (p.analyse ? { t: (p.analyse.piece || '${T("analysée")}'), c: 'ok' } : { t: '${T("importée")}', c: '' });
      h += '<div class="vg">' + imgDe(p) + '<span class="et ' + (e.c || '') + '" title="' + esc(e.t) + '">' + esc(p.ordre + ' · ' + e.t) + '</span></div>';
    });
    Object.keys(ETAT_PH).forEach(function(k){
      if (k.indexOf('f:') !== 0) return;
      var e = ETAT_PH[k];
      h += '<div class="vg"><span class="im"></span><span class="et ' + (e.c || '') + '" title="' + esc(e.t) + '">' + esc(e.t) + '</span></div>';
    });
    h += '</div>';
    corps.innerHTML = h;
    var b = '<span class="msg" id="msg">' + (LOT && LOT.cout ? '${T("Analyse :")} ' + dollars(LOT.cout) : '') + '</span>';
    if (OCCUPE) b += '<button type="button" data-a="arreter">${T("Arrêter")}</button>';
    else {
      b += '<button type="button" data-a="accueil">${T("Lots")}</button><button type="button" data-a="photos">${T("Ajouter des photos")}</button>';
      if (n) b += '<button type="button" class="prim" data-a="analyser">' + (an < n ? '${T("Analyser et regrouper")}' : '${T("Regrouper")}') + '</button>';
    }
    pied.innerHTML = b;
  }

  function nomPiece(g, i){ return '${T("Pièce")} ' + (i + 1) + (g.nom ? ' · ' + g.nom : ''); }
  function vueRegroupement(){
    var G = LOT.groupes || [], fige = LOT.etape === 'confirme';
    var parG = {}; LOT.photos.forEach(function(p){ (parG[p.groupe] = parG[p.groupe] || []).push(p); });
    var doutes = G.filter(function(g){ return g.confiance < 80; }).length;
    var h = '';
    if (fige) h += '<div class="fige">${T("Regroupement confirmé.")} <b>' + G.length + ' ${T("pièces")}</b> ${T("prêtes pour le Studio.")}</div>';
    else h += '<div style="font-size:.86rem;color:var(--tx2)">${T("Vérifiez chaque pièce : le rôle de chaque photo, la pièce à laquelle elle appartient, le nom et la catégorie. Les pièces encadrées en ambre sont celles où l’analyse doute.")}</div>';
    h += '<div class="pieces" data-pages="ip-pieces">';
    G.forEach(function(g, i){
      var ph = parG[g.id] || [];
      var doute = g.confiance < 80;
      h += '<div class="piece' + (doute && !fige ? ' doute' : '') + '" data-g="' + esc(g.id) + '"><div class="p-tete"><span class="p-num">' + (i + 1) + '</span>'
        + '<input type="text" data-gnom="' + esc(g.id) + '" value="' + esc(g.nom) + '" maxlength="70"' + (fige ? ' disabled' : '') + ' aria-label="${T("Nom de la pièce")}">'
        + '<select data-gcat="' + esc(g.id) + '"' + (fige ? ' disabled' : '') + ' aria-label="${T("Catégorie")}"><option value="">${T("Catégorie ?")}</option>'
        + opts(CATS.map(function(c){ return [c.cle, c.libelle]; }), g.categorie || '') + '</select>'
        + '<select data-ggenre="' + esc(g.id) + '"' + (fige ? ' disabled' : '') + ' aria-label="${T("Genre")}">' + opts(GENRES, g.genre) + '</select>'
        + '<span class="conf ' + (doute ? 'att' : 'ok') + '" title="${T("Confiance du regroupement")}">' + g.confiance + ' %</span>'
        + (doute && !fige ? '<button type="button" data-gok="' + esc(g.id) + '">${T("C’est bon")}</button>' : '') + '</div>';
      if (doute && g.raison && !fige) h += '<div class="raison">' + esc(g.raison) + '</div>';
      h += '<div class="p-photos">';
      ph.forEach(function(p){
        var a = p.analyse || {};
        var bd = [];
        if (a.mannequin) bd.push(['${T("mannequin")}', '']);
        if (a.nette === false) bd.push(['${T("floue")}', 'att']);
        if (a.eclairage === 'sombre') bd.push(['${T("sombre")}', 'att']);
        if (a.eclairage === 'surexpose') bd.push(['${T("surexposée")}', 'att']);
        if (a.coupee) bd.push(['${T("coupée")}', 'att']);
        if (a.fond === 'encombre') bd.push(['${T("fond chargé")}', '']);
        if (a.etiquette && (a.etiquette.composition || []).length) bd.push(['${T("composition lue")}', '']);
        if (p.doublon) bd.push(['${T("déjà dans la Photothèque")}', '']);
        var titre = (a.signature || '') + (a.etiquette && a.etiquette.texte ? ' — ' + a.etiquette.texte : '');
        h += '<div class="ph' + (p.role === 'ecarter' ? ' ecarte' : '') + '" title="' + esc(titre) + '">' + imgDe(p)
          + '<span class="n">n° ' + p.ordre + ((a.couleurs || []).length ? ' · ' + esc(a.couleurs.join(', ')) : '') + '</span>'
          + '<select data-role="' + esc(p.id) + '"' + (fige ? ' disabled' : '') + ' aria-label="${T("Rôle de la photo")}">' + opts(ROLES, p.role) + '</select>';
        if (!fige) {
          h += '<select data-dep="' + esc(p.id) + '" aria-label="${T("Pièce de la photo")}">'
            + G.map(function(x, j){ return '<option value="' + esc(x.id) + '"' + (x.id === g.id ? ' selected' : '') + '>' + esc(nomPiece(x, j)) + '</option>'; }).join('')
            + '<option value="nouveau">${T("+ Nouvelle pièce")}</option></select>';
        }
        h += (bd.length ? '<span class="badges">' + bd.map(function(b){ return '<span class="badge ' + b[1] + '">' + esc(b[0]) + '</span>'; }).join('') + '</span>' : '') + '</div>';
      });
      h += '</div>';
      if (!fige && G.length > 1) {
        h += '<div class="p-pied">${T("Même pièce que :")} <select data-fus="' + esc(g.id) + '"><option value="">—</option>'
          + G.filter(function(x){ return x.id !== g.id; }).map(function(x){ return '<option value="' + esc(x.id) + '">' + esc(nomPiece(x, G.indexOf(x))) + '</option>'; }).join('')
          + '</select></div>';
      }
      h += '</div>';
    });
    h += '</div>';
    corps.innerHTML = h;
    var b = '<span class="msg" id="msg">' + G.length + ' ${T("pièces")} · ' + LOT.photos.length + ' ${T("photos")}'
      + (doutes && !fige ? ' · <span style="color:var(--tx-att)">' + doutes + ' ${T("à vérifier")}</span>' : '')
      + (LOT.cout ? ' · ${T("analyse")} ' + dollars(LOT.cout) : '') + '</span>';
    b += '<button type="button" data-a="accueil">${T("Lots")}</button>';
    if (fige) b += '<button type="button" data-a="rouvrir">${T("Rouvrir le regroupement")}</button><button type="button" class="prim" data-a="studio">${T("Passer au Studio")}</button>';
    else {
      b += '<button type="button" data-a="photos">${T("Ajouter des photos")}</button><button type="button" data-a="reregrouper">${T("Regrouper de nouveau")}</button>'
        + '<button type="button" class="prim" data-a="confirmer">${T("Confirmer le regroupement")}</button>';
    }
    pied.innerHTML = b;
  }

  // ══ LOT 2 : LE STUDIO, À SA DEMANDE, ET LE CONTRÔLE DE QUALITÉ ══
  var GESTES = [['aucun', '${T("Aucun traitement")}'], ['detourage', '${T("Fond uni")}'], ['fantome', '${T("Isoler du mannequin")}'], ['plat', '${T("Mise à plat")}']];
  var PALIERS = [['standard', '${T("Standard (1K)")}'], ['pro', '${T("Pro (2K)")}'], ['ultra', '${T("Ultra (4K)")}']];
  var RAISONS = {
    mannequin: '${T("Sur mannequin : isoler le vêtement")}', fond_charge: '${T("Fond chargé : le rendre uni")}',
    deja_fond_blanc: '${T("Déjà sur fond blanc")}', fond_uni: '${T("Fond déjà uni")}', deja_plat: '${T("Déjà à plat")}',
    objet_fond: '${T("Fond à uniformiser")}', role_detail: '${T("Photo de détail : gardée telle quelle")}',
    role_porte: '${T("Photo portée : gardée telle quelle")}', role_etiquette: '${T("Étiquette : gardée telle quelle")}',
    role_ecarter: '${T("Écartée")}'
  };
  var CTRL = { resolution: '${T("Résolution")}', fond: '${T("Fond")}', cadrage: '${T("Cadrage")}', nettete: '${T("Netteté")}',
    couleur: '${T("Couleur fidèle")}', mannequin: '${T("Restes du mannequin")}', forme: '${T("Forme conservée")}', bords: '${T("Bords")}',
    details: '${T("Détails")}', couleurVue: '${T("Couleur, au regard")}', regard: '${T("Regard de l’IA")}', pixels: '${T("Mesure de l’image")}' };
  var SIGNE = { ok: '✓', att: '!', non: '✕' };
  function libDe(liste, v){ var l = v; liste.forEach(function(x){ if (x[0] === v) l = x[1]; }); return l; }
  function nb(n){ return String(n).replace('.', '${SEP_DEC()}'); }
  function mesure(c){
    var v = c.v || {};
    switch (c.cle) {
      case 'resolution': return v.l + ' × ' + v.h + ' px' + (c.r !== 'ok' ? ' · ${T("1 500 px conseillés pour le zoom")}' : '');
      case 'fond': return v.transparent ? '${T("Transparent")}' : nb(v.pct) + ' % ${T("uniforme")}';
      case 'cadrage': return v.vide ? '${T("Aucune pièce trouvée sur l’image")}' : (v.coupe ? '${T("La pièce touche le bord : elle est coupée")}' : '${T("La pièce occupe")} ' + v.h + ' % ${T("de la hauteur")}');
      case 'nettete': return c.r === 'ok' ? '${T("Aussi nette que l’original")}' : '${T("Moins nette que l’original")} (' + Math.round(v.ratio * 100) + ' %)';
      case 'couleur': return v.teinte == null ? '${T("Couleur reprise de l’original")}' : '${T("Écart de teinte")} ' + v.teinte + '°';
      case 'mannequin': return c.r === 'ok' ? '${T("Aucun reste détecté")}' : '${T("Reste visible")}' + (v.ou ? ' : ' + esc(v.ou) : '');
      case 'forme': return v.manque ? '${T("Partie manquante")}' + (v.ou ? ' : ' + esc(v.ou) : '') : (v.invente ? '${T("Élément ajouté qui n’existe pas")}' + (v.ou ? ' : ' + esc(v.ou) : '') : '${T("Silhouette conservée à")} ' + v.pct + ' %');
      case 'bords': return c.r === 'ok' ? '${T("Nets, sans halo")}' : '${T("Halo ou reste de l’ancien fond")}';
      case 'details': return c.r === 'ok' ? '${T("Détails conservés")}' : '${T("Des détails ont disparu ou sont flous")}';
      case 'couleurVue': return '${T("La couleur ou le motif paraît changé")}';
      case 'regard': return '${T("Non vérifié : l’IA n’a pas répondu")}';
      default: return '${T("Image illisible pour la mesure")}';
    }
  }
  function etatSt(p){
    var s = p.studio || {};
    if (s.etat === 'cours') return ['att', '${T("en cours…")}'];
    if (s.etat === 'echec') return s.choix === 'original' ? ['ok', '${T("original gardé")}'] : ['non', '${T("échec")}'];
    if (s.etat !== 'fait') return null;
    if (s.choix === 'original') return ['ok', '${T("original gardé")}'];
    if (s.choix === 'resultat') return ['ok', s.qc && s.qc.verdict !== 'ok' ? '${T("acceptée")}' : '${T("réussie")}' + (s.repris ? ' · ${T("refaite")}' : '')];
    var v = s.qc ? s.qc.verdict : 'att';
    return v === 'non' ? ['non', '${T("à refaire")}'] : ['att', '${T("à regarder")}'];
  }
  function nomPhoto(p){
    var g = (LOT.groupes || []).filter(function(x){ return x.id === p.groupe; })[0];
    return (g ? g.nom : '') + ' · ' + libDe(ROLES, p.role);
  }
  function traitables(){ return LOT.photos.filter(function(p){ return p.role !== 'ecarter' && p.studio && p.studio.geste !== 'aucun'; }); }
  function aFaire(){ return LOT.photos.filter(function(p){ return p.role !== 'ecarter' && p.studio && p.studio.etat === 'a_faire'; }); }
  function aRegarder(){ return LOT.photos.filter(function(p){ return p.studio && (p.studio.etat === 'fait' || p.studio.etat === 'echec'); }); }
  function barreProg(){
    if (!PROG) return '';
    var pc = PROG.n ? Math.round(100 * PROG.i / PROG.n) : 0;
    return '<div class="prog"><span class="pt">' + esc(PROG.quoi) + ' · ' + PROG.i + ' / ' + PROG.n + '</span><div class="barre"><i style="width:' + pc + '%"></i></div></div>';
  }

  function vueStudio(){
    var G = LOT.groupes || [], st = LOT.studio || {};
    var parG = {}; LOT.photos.forEach(function(p){ if (p.role !== 'ecarter') (parG[p.groupe] = parG[p.groupe] || []).push(p); });
    var h = barreProg();
    h += '<div style="font-size:.86rem;color:var(--tx2)">${T("Pour chaque photo, choisissez le traitement. Une proposition est faite d’après l’analyse ; le coût est affiché avant, et rien ne part sans votre accord. Chaque résultat passe ensuite au contrôle de qualité.")}</div>';
    h += '<div class="st-opts"><label>${T("Fond :")} <select id="st-fond"' + (OCCUPE ? ' disabled' : '') + '>' + opts([['blanc', '${T("Blanc")}'], ['clair', '${T("Clair, comme le Studio")}']], st.fond || 'blanc') + '</select></label>'
      + '<label><input type="checkbox" id="st-reprise"' + (st.reprise !== false ? ' checked' : '') + (OCCUPE ? ' disabled' : '') + '> ${T("Refaire une fois, au palier supérieur, une photo refusée au contrôle")}</label>'
      + '<span style="flex:1"></span><button type="button" data-a="st-propose"' + (OCCUPE ? ' disabled' : '') + '>${T("Reprendre les propositions")}</button>'
      + '<button type="button" data-a="st-aucun"' + (OCCUPE ? ' disabled' : '') + '>${T("Aucun traitement")}</button></div>';
    h += '<div class="pieces" data-pages="ip-studio">';
    G.forEach(function(g, i){
      var ph = parG[g.id] || [];
      if (!ph.length) return;
      h += '<div class="piece"><div class="p-tete"><span class="p-num">' + (i + 1) + '</span><b>' + esc(g.nom) + '</b><span class="badge">' + esc(libDe(GENRES, g.genre)) + '</span></div><div class="p-photos">';
      ph.forEach(function(p){
        var s = p.studio || {}, e = etatSt(p), fige = OCCUPE || s.etat === 'fait' || s.etat === 'cours';
        var u = (s.resultat && s.resultat.apercu) || VIGN[p.id] || p.apercu || '';
        h += '<div class="st-ph">' + (u ? '<img class="im" src="' + esc(u) + '" alt="" loading="lazy">' : '<span class="im"></span>')
          + '<span class="n">n° ' + p.ordre + ' · ' + esc(libDe(ROLES, p.role)) + '</span>'
          + '<select data-stg="' + esc(p.id) + '"' + (fige ? ' disabled' : '') + ' aria-label="${T("Traitement")}">' + opts(GESTES, s.geste) + '</select>'
          + (s.geste === 'fantome' ? '<select data-stp="' + esc(p.id) + '"' + (fige ? ' disabled' : '') + ' aria-label="${T("Qualité")}">' + opts(PALIERS, s.palier || 'standard') + '</select>' : '')
          + '<span class="rs' + (s.geste === s.propose && s.geste !== 'aucun' ? ' prop' : '') + '">' + (s.geste === s.propose ? '${T("Proposé")} · ' : '') + esc(RAISONS[s.raison] || '') + '</span>'
          + (e ? '<span class="etat-st ' + e[0] + '">' + esc(e[1]) + '</span>' : '')
          + (s.etat === 'echec' && s.choix !== 'original' ? '<span class="rs" style="color:var(--tx-err)">' + esc(MOTIFS[s.motif] || s.detail || s.motif || '') + '</span>' : '')
          + '</div>';
      });
      h += '</div></div>';
    });
    h += '</div>';
    corps.innerHTML = h;
    var n = aFaire().length, b = '<span class="msg" id="msg">';
    if (OCCUPE) b += esc((PROG && PROG.quoi) || '');
    else if (n && ESTIME) {
      b += n + ' ${T("photo(s) à traiter")} · <b>' + dollars(ESTIME.total) + '</b>' + (ESTIME.max > ESTIME.total + 0.0001 ? ' (${T("jusqu’à")} ' + dollars(ESTIME.max) + ' ${T("avec les reprises")})' : '')
        + ' · ${T("contrôle IA")} ~' + dollars(ESTIME.ia)
        + (ESTIME.budget && ESTIME.budget.actif && ESTIME.budget.restant != null ? ' · ${T("budget images restant")} ' + dollars(ESTIME.budget.restant) : '');
    } else if (n) b += '${T("Estimation du coût…")}';
    else b += aRegarder().length ? '${T("Tout est traité : passez au contrôle de qualité.")}' : '${T("Aucun traitement demandé.")}';
    b += '</span>';
    if (OCCUPE) b += '<button type="button" data-a="arreter">${T("Arrêter")}</button>';
    else {
      b += '<button type="button" data-a="accueil">${T("Lots")}</button><button type="button" data-a="rouvrir">${T("Rouvrir le regroupement")}</button>';
      if (aRegarder().length) b += '<button type="button" data-a="qc">${T("Contrôle de qualité")}</button>';
      if (n) b += '<button type="button" class="prim" data-a="st-lancer"' + (ESTIME ? '' : ' disabled') + '>${T("Lancer le Studio")}' + (ESTIME ? ' · ' + dollars(ESTIME.total) : '') + '</button>';
      else b += '<button type="button" class="prim" data-a="st-terminer">' + (traitables().length ? '${T("Terminer le Studio")}' : '${T("Continuer sans Studio")}') + '</button>';
    }
    pied.innerHTML = b;
  }

  function vueQualite(){
    var L = aRegarder();
    if (!L.length) { VUE_ST = 'plan'; vueStudio(); return; }
    if (!L.some(function(p){ return p.id === SEL_QC; })) {
      var att = L.filter(function(p){ return !p.studio.choix; })[0];
      SEL_QC = (att || L[0]).id;
    }
    var sel = L.filter(function(p){ return p.id === SEL_QC; })[0], s = sel.studio;
    var h = '<div class="qc"><div class="qc-l" data-pages="ip-qc">';
    L.forEach(function(p){
      var e = etatSt(p) || ['att', ''];
      var u = (p.studio.resultat && p.studio.resultat.apercu) || VIGN[p.id] || p.apercu || '';
      h += '<button type="button" class="qc-it' + (p.id === SEL_QC ? ' sel' : '') + '" data-qcsel="' + esc(p.id) + '">' + (u ? '<img src="' + esc(u) + '" alt="">' : '<span class="im0"></span>')
        + '<span class="n">' + esc(nomPhoto(p)) + '<br><span class="etat-st ' + e[0] + '">' + esc(e[1]) + '</span></span></button>';
    });
    h += '</div><div class="qc-c">' + barreProg() + '<h2>' + esc(nomPhoto(sel)) + '</h2><div class="tr">' + esc(libDe(GESTES, s.geste))
      + (s.geste === 'fantome' ? ' · ' + esc(libDe(PALIERS, s.palierFait || s.palier)) : '') + (s.repris ? ' · ${T("refaite automatiquement après un premier refus")}' : '') + '</div>'
      + '<div class="qc-av"><div><span class="lb">${T("Avant (votre photo)")}</span><div class="cadre">' + ((VIGN[sel.id] || sel.apercu) ? '<img src="' + esc(VIGN[sel.id] || sel.apercu) + '" alt="">' : '') + '</div></div>'
      + '<div><span class="lb">${T("Après (Studio)")}</span><div class="cadre blanc">' + (s.resultat && s.resultat.apercu ? '<img src="' + esc(s.resultat.apercu) + '" alt="">' : '<span style="color:#5a6574;font-size:.85rem">' + (s.choix === 'original' ? '${T("Original gardé")}' : esc(MOTIFS[s.motif] || s.detail || '${T("Aucun résultat")}')) + '</span>') + '</div></div></div></div>';
    h += '<div class="qc-r"><div class="titre-c">${T("Contrôles automatiques")}</div>';
    ((s.qc && s.qc.controles) || []).forEach(function(c){
      h += '<div class="ctl"><span class="sg ' + c.r + '">' + SIGNE[c.r] + '</span><span><span class="lbc">' + esc(CTRL[c.cle] || c.cle) + '</span><br><span class="ms">' + mesure(c) + '</span></span></div>';
    });
    if (s.qc && s.qc.resume) h += '<div class="ms" style="font-size:.8rem;color:var(--tx2)">« ' + esc(s.qc.resume) + ' »</div>';
    if (s.repriseRatee) h += '<div style="font-size:.78rem;color:var(--tx-att)">${T("La reprise automatique a échoué :")} ' + esc(MOTIFS[s.repriseRatee] || s.repriseRatee) + '</div>';
    h += '<div class="qc-act">';
    if (!OCCUPE) {
      var v = s.qc ? s.qc.verdict : '';
      var i = ['standard', 'pro', 'ultra'].indexOf(s.palierFait || s.palier || 'standard');
      var sup = s.geste === 'fantome' && i < 2 ? ['standard', 'pro', 'ultra'][i + 1] : '';
      if (s.resultat && s.choix !== 'resultat') h += '<button type="button" class="prim" data-qc="accepter">' + (v === 'non' ? '${T("Accepter quand même")}' : '${T("Accepter")}') + '</button>';
      if (s.choix === 'resultat') h += '<button type="button" data-qc="annuler">${T("Revenir sur ma décision")}</button>';
      h += '<div class="ligne">';
      if (sup) h += '<button type="button" data-qc="refaire" data-palier="' + sup + '">${T("Refaire en")} ' + esc(libDe(PALIERS, sup).split(' ')[0]) + '</button>';
      else h += '<button type="button" data-qc="refaire">${T("Refaire")}</button>';
      if (s.choix !== 'original') h += '<button type="button" data-qc="original">${T("Garder l’original")}</button>';
      h += '</div>';
    }
    h += '</div></div></div>';
    corps.innerHTML = h;
    var n = L.filter(function(p){ return !p.studio.choix; }).length;
    var b = '<span class="msg" id="msg">' + L.length + ' ${T("photo(s) traitée(s)")} · ' + (n ? '<span style="color:var(--tx-att)">' + n + ' ${T("à décider")}</span>' : '${T("toutes décidées")}')
      + (LOT.coutStudio ? ' · ${T("Studio")} ' + dollars(LOT.coutStudio) : '') + '</span>';
    if (OCCUPE) b += '<button type="button" data-a="arreter">${T("Arrêter")}</button>';
    else {
      b += '<button type="button" data-a="st-plan">${T("Retour au Studio")}</button>';
      if (aFaire().length) b += '<button type="button" data-a="st-plan">${T("Photos encore à traiter")} (' + aFaire().length + ')</button>';
      b += '<button type="button" class="prim" data-a="st-terminer"' + (n || aFaire().length ? ' disabled' : '') + '>${T("Terminer le Studio")}</button>';
    }
    pied.innerHTML = b;
  }

  function vueFin(){
    var L = aRegarder(), res = L.filter(function(p){ return p.studio.choix === 'resultat'; }).length;
    corps.innerHTML = '<div class="fige">${T("Studio terminé.")} <b>' + res + ' ${T("photo(s) traitée(s) retenue(s)")}</b>, ' + (L.length - res) + ' ${T("original(aux) gardé(s)")}'
      + (LOT.coutStudio ? ' · ${T("coût du Studio")} ' + dollars(LOT.coutStudio) : '') + '. ${T("L’étape suivante — la fiche construite — arrive dans la prochaine mise à jour du module. Les photos retenues sont dans la Photothèque, sous le lot de cet import.")}</div>';
    pied.innerHTML = '<span class="msg" id="msg"></span><button type="button" data-a="accueil">${T("Lots")}</button><button type="button" data-a="st-rouvrir">${T("Rouvrir le Studio")}</button>';
  }

  function estimer(){
    clearTimeout(T_EST);
    T_EST = setTimeout(function(){
      if (!LOT || !aFaire().length) { ESTIME = null; return; }
      appeler('importphotos:studioEstimer', [LOT.id]).then(function(r){
        if (r.ok) { ESTIME = r; LOT = r.lot; } else { ESTIME = null; dire(expliquer(r), 'err'); }
        if (!OCCUPE) dessiner();
      });
    }, 250);
  }
  function studioChoisir(ch){
    return appeler('importphotos:studioChoisir', [LOT.id, ch]).then(function(r){
      if (r.ok) { LOT = r.lot; ESTIME = null; dessiner(); estimer(); } else dire(expliquer(r), 'err');
    });
  }
  function ouvrirStudio(){
    return appeler('importphotos:studioPlan', [LOT.id]).then(function(r){
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      LOT = r.lot; VUE_ST = aRegarder().some(function(p){ return !p.studio.choix; }) && !aFaire().length ? 'qualite' : 'plan';
      dessiner(); estimer();
    });
  }
  function majPhoto(np){ LOT.photos.forEach(function(p, j){ if (p.id === np.id) LOT.photos[j] = np; }); }
  function lancerStudio(liste, palier){
    OCCUPE = true; ARRET = false;
    PROG = { quoi: '${T("Studio")}', i: 0, n: liste.length };
    dessiner();
    var arret = null;
    (function une(k){
      if (k >= liste.length || ARRET || arret) {
        OCCUPE = false; PROG = null; VUE_ST = aRegarder().length ? 'qualite' : 'plan';
        charger(LOT.id).then(function(){ estimer(); });
        if (arret) dire(expliquer(arret), 'err'); else if (ARRET) dire('${T("Arrêté : les photos restantes attendent.")}', 'att');
        else dire('${T("Studio terminé : regardez le contrôle de qualité.")}', 'bon');
        return;
      }
      var p = liste[k];
      PROG.quoi = '${T("Studio")} · ' + nomPhoto(p);
      p.studio.etat = 'cours'; SEL_QC = p.id;
      dessiner();
      appeler('importphotos:studioUn', [LOT.id, p.id, palier || '']).then(function(r){
        if (r.photo) majPhoto(r.photo);
        if (!r.ok && ['budget', 'plafond', 'prix_change', 'session', 'droit', 'droit_photos', 'cle_absente', 'maj_en_cours'].indexOf(r.motif) >= 0) arret = r;
        PROG.i = k + 1;
        une(k + 1);
      });
    })(0);
  }
  function confirmerLancement(){
    var L = aFaire();
    if (!L.length || !ESTIME) return;
    var det = [];
    (ESTIME.lignes || []).forEach(function(l){ det.push(l.n + ' × ' + libDe(GESTES, l.geste) + (l.palier && l.geste === 'fantome' ? ' (' + libDe(PALIERS, l.palier) + ')' : '') + ' — ' + dollars(l.unite) + ' ${T("chacune")}'); });
    szConfirmer({ titre: '${T("Lancer le Studio ?")}', texte: L.length + ' ${T("photo(s) seront traitées, puis contrôlées une à une.")}',
      liste: det, listeTitre: '${T("Le détail")}',
      note: '${T("Coût estimé :")} ' + dollars(ESTIME.total) + (ESTIME.max > ESTIME.total + 0.0001 ? ' · ${T("jusqu’à")} ' + dollars(ESTIME.max) + ' ${T("si des reprises sont nécessaires")}' : '') + ' · ${T("contrôle IA")} ~' + dollars(ESTIME.ia) + '.',
      oui: '${T("Lancer")}' })
      .then(function(oui){ if (oui) lancerStudio(L, ''); });
  }

  function dessiner(){
    tete();
    if (!LOT) vueAccueil();
    else if (LOT.etape === 'studio_fini' && !OCCUPE) vueFin();
    else if (LOT.etape === 'studio' || LOT.etape === 'studio_fini') { if (VUE_ST === 'qualite') vueQualite(); else vueStudio(); }
    else if (OCCUPE || !(LOT.groupes || []).length || LOT.etape === 'depot' || LOT.etape === 'analyse') vueTravail();
    else vueRegroupement();
  }

  function charger(lotId){
    return appeler('importphotos:etat', [lotId || '']).then(function(r){
      if (!r.ok) { corps.innerHTML = ''; dire(expliquer(r), 'err'); return; }
      LOTS = r.lots || []; CATS = r.categories || [];
      LOT = r.lot || null;
      if (LOT && LOT.etape === 'studio' && VUE_ST === 'plan' && !OCCUPE) estimer();
      dessiner();
    });
  }

  // ── lire les fichiers : photos ou dossier (glissés ou choisis), dans l ordre des noms ──
  function lireEntree(e, out){
    return new Promise(function(ok){
      if (!e) { ok(); return; }
      if (e.isFile) { e.file(function(f){ out.push(f); ok(); }, function(){ ok(); }); return; }
      if (!e.isDirectory) { ok(); return; }
      var r = e.createReader(), tout = [];
      (function suite(){
        r.readEntries(function(es){
          if (!es.length) { Promise.all(tout.map(function(x){ return lireEntree(x, out); })).then(function(){ ok(); }); return; }
          tout = tout.concat(Array.prototype.slice.call(es)); suite();
        }, function(){ ok(); });
      })();
    });
  }
  function lireFichier(f){
    return new Promise(function(ok){
      var l = new FileReader();
      l.onload = function(){ ok(String(l.result || '')); };
      l.onerror = function(){ ok(''); };
      l.readAsDataURL(f);
    });
  }
  function vignette(d){
    return new Promise(function(ok){
      var i = new Image();
      i.onload = function(){
        try {
          var s = Math.min(1, 360 / Math.max(i.naturalWidth, i.naturalHeight));
          var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * s)); c.height = Math.max(1, Math.round(i.naturalHeight * s));
          c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
          ok(c.toDataURL('image/jpeg', 0.82));
        } catch (e) { ok(''); }
      };
      i.onerror = function(){ ok(''); };
      i.src = d;
    });
  }
  function triNoms(a, b){ return String(a.name).localeCompare(String(b.name), undefined, { numeric: true, sensitivity: 'base' }); }

  /* (2026-12-07, sa demande) LE HEIC DES IPHONE : Chromium ne le lit pas ; l application le décode (libheif) et rend un
     JPEG, qui suit ensuite le chemin de toutes les photos. Le nom garde sa trace : IMG_0123.heic devient IMG_0123.jpg. */
  function estHeic(f){ return /hei[cf]/i.test(f.type || '') || /[.]hei[cf]$/i.test(f.name || ''); }
  function lirePhoto(f){
    return lireFichier(f).then(function(d){
      if (!d || !estHeic(f)) return { d: d, nom: f.name };
      return appeler('importphotos:heic', [d]).then(function(r){
        if (r && r.ok && r.image) return { d: r.image, nom: String(f.name).replace(/[.]hei[cf]$/i, '') + '.jpg' };
        return { d: '', nom: f.name, motif: (r && r.motif) || 'heic_illisible' };
      });
    });
  }
  function recevoir(fichiers){
    if (OCCUPE) return;
    var lourds = 0;
    var L = fichiers.filter(function(f){
      if (!estHeic(f) && !/^image[/](jpeg|png|webp)$/.test(f.type)) return false;
      if (f.size > MAX_OCTETS) { lourds++; return false; }
      return true;
    }).sort(triNoms);
    if (lourds) dire(lourds + ' ${T("photo(s) de plus de 40 Mo laissée(s) de côté.")}', 'att');
    if (!L.length) { if (!lourds) dire('${T("Aucune photo JPG, PNG, WebP ou HEIC dans ce dépôt.")}', 'att'); return; }
    var place = 300 - (LOT && LOT.etape !== 'confirme' ? LOT.photos.length : 0);
    if (L.length > place) { dire('${T("300 photos au plus par lot : les suivantes sont laissées de côté.")}', 'att'); L = L.slice(0, Math.max(0, place)); }
    if (!L.length) return;
    traiter(L);
  }

  function traiter(L){
    OCCUPE = true; ARRET = false; ETAT_PH = {};
    var depart = (LOT && LOT.etape !== 'confirme') ? Promise.resolve({ ok: true, lot: LOT }) : appeler('importphotos:nouveau', ['']);
    depart.then(function(r){
      if (!r.ok) { OCCUPE = false; dire(expliquer(r), 'err'); dessiner(); return; }
      LOT = r.lot;
      L.forEach(function(f, k){ ETAT_PH['f:' + k] = { t: f.name + ' · ${T("en attente")}', c: '' }; });
      PROG = { quoi: '${T("Dépôt dans la Photothèque")}', i: 0, n: L.length };
      dessiner();
      var echecs = 0;
      (function un(k){
        if (k >= L.length || ARRET) { Object.keys(ETAT_PH).forEach(function(x){ if (x.indexOf('f:') === 0) delete ETAT_PH[x]; }); apresDepot(echecs); return; }
        var f = L[k];
        ETAT_PH['f:' + k] = { t: f.name + ' · ${T("dépôt…")}', c: 'att' };
        if (estHeic(f)) ETAT_PH['f:' + k] = { t: f.name + ' · ${T("lecture HEIC…")}', c: 'att' };
        lirePhoto(f).then(function(lu){
          var d = lu.d;
          if (!d) { echecs++; ETAT_PH['f:' + k] = { t: f.name + ' · ' + (lu.motif ? (MOTIFS[lu.motif] || '${T("HEIC illisible")}') : '${T("illisible")}'), c: 'err' }; PROG.i = k + 1; dessiner(); un(k + 1); return; }
          return vignette(d).then(function(v){
            return appeler('importphotos:ajouter', [LOT.id, lu.nom, d, f.size]).then(function(r2){
              delete ETAT_PH['f:' + k];
              if (r2.ok && r2.photo) {
                if (v) VIGN[r2.photo.id] = v;
                if (!r2.dejaDansLeLot) LOT.photos.push(r2.photo);
              } else { echecs++; ETAT_PH['f:' + k] = { t: f.name + ' · ' + (r2.motif === 'droit_photos' ? MOTIFS.droit_photos : '${T("refusée")}'), c: 'err' }; if (r2.motif === 'droit' || r2.motif === 'droit_photos' || r2.motif === 'session') ARRET = true; }
              PROG.i = k + 1; dessiner(); un(k + 1);
            });
          });
        });
      })(0);
    });
  }
  function apresDepot(echecs){
    if (echecs) dire(echecs + ' ${T("photo(s) n’ont pas pu être déposées.")}', 'att');
    if (ARRET) { finir('${T("Arrêté.")}'); return; }
    analyser();
  }
  function analyser(){
    OCCUPE = true; ARRET = false;
    var reste = LOT.photos.filter(function(p){ return !p.analyse; });
    var tranches = [];
    for (var i = 0; i < reste.length; i += 4) tranches.push(reste.slice(i, i + 4));
    PROG = { quoi: '${T("Analyse des photos")}', i: 0, n: reste.length };
    dessiner();
    var rate = null;
    (function une(t){
      if (t >= tranches.length || ARRET) { if (ARRET) { finir('${T("Arrêté : relancez « Analyser et regrouper » pour continuer.")}'); return; } regrouper(rate); return; }
      var ids = tranches[t].map(function(p){ return p.id; });
      ids.forEach(function(id){ ETAT_PH[id] = { t: '${T("analyse…")}', c: 'att' }; });
      dessiner();
      appeler('importphotos:analyser', [LOT.id, ids]).then(function(r){
        ids.forEach(function(id){ delete ETAT_PH[id]; });
        if (r.ok) {
          (r.photos || []).forEach(function(np){ LOT.photos.forEach(function(p, j){ if (p.id === np.id) LOT.photos[j] = np; }); });
          if (r.cout) LOT.cout = (LOT.cout || 0) + r.cout;
        } else {
          ids.forEach(function(id){ ETAT_PH[id] = { t: '${T("analyse ratée")}', c: 'err' }; });
          rate = r;
          if (r.motif === 'budget' || r.motif === 'cle_absente' || r.motif === 'session' || r.motif === 'droit') { ARRET = true; dire(expliquer(r), 'err'); }
        }
        PROG.i = Math.min(PROG.n, PROG.i + ids.length);
        dessiner(); une(t + 1);
      });
    })(0);
  }
  function regrouper(rate){
    if (!LOT.photos.some(function(p){ return p.analyse; })) { finir(''); if (rate) dire(expliquer(rate), 'err'); return; }
    PROG = { quoi: '${T("Regroupement par pièce")}', i: 0, n: 1 };
    dessiner();
    appeler('importphotos:regrouper', [LOT.id]).then(function(r){
      if (!r.ok) { finir(''); dire(expliquer(r), 'err'); return; }
      LOT = r.lot;
      finir('');
      if (rate) dire('${T("Certaines photos n’ont pas pu être analysées :")} ' + expliquer(rate), 'att');
      else if (!r.parIa) dire('${T("Regroupement fait sans l’IA (elle n’a pas répondu) : vérifiez chaque pièce.")}', 'att');
      else dire(LOT.groupes.length + ' ${T("pièces reconnues. Vérifiez, puis confirmez.")}', 'bon');
    });
  }
  function finir(t){
    OCCUPE = false; PROG = null;
    dessiner();
    if (t) dire(t, 'att');
  }

  function modifier(ch){
    if (!LOT) return Promise.resolve();
    return appeler('importphotos:modifier', [LOT.id, ch]).then(function(r){
      if (r.ok && r.lot) { LOT = r.lot; dessiner(); return r; }
      if (r.motif === 'piece_sans_photo' && r.pieces) dire(MOTIFS.piece_sans_photo + ' (' + esc(r.pieces.join(', ')) + ')', 'err');
      else dire(expliquer(r), 'err');
      dessiner();
      return r;
    });
  }

  // ── les gestes ──
  var fPhotos = document.getElementById('f-photos'), fDossier = document.getElementById('f-dossier');
  fPhotos.addEventListener('change', function(){ var l = Array.prototype.slice.call(fPhotos.files || []); fPhotos.value = ''; recevoir(l); });
  fDossier.addEventListener('change', function(){ var l = Array.prototype.slice.call(fDossier.files || []); fDossier.value = ''; recevoir(l); });
  document.addEventListener('dragover', function(ev){ ev.preventDefault(); var d = document.getElementById('depot'); if (d) d.classList.add('sur'); });
  document.addEventListener('dragleave', function(ev){ if (ev.target && ev.target.id === 'depot') ev.target.classList.remove('sur'); });
  document.addEventListener('drop', function(ev){
    ev.preventDefault();
    var d = document.getElementById('depot'); if (d) d.classList.remove('sur');
    if (OCCUPE) return;
    var it = ev.dataTransfer && ev.dataTransfer.items, out = [], entrees = [];
    if (it && it.length && it[0].webkitGetAsEntry) {
      for (var i = 0; i < it.length; i++) { var e = it[i].webkitGetAsEntry && it[i].webkitGetAsEntry(); if (e) entrees.push(e); }
      Promise.all(entrees.map(function(e){ return lireEntree(e, out); })).then(function(){ recevoir(out); });
    } else recevoir(Array.prototype.slice.call((ev.dataTransfer && ev.dataTransfer.files) || []));
  });
  document.addEventListener('click', function(ev){
    var b = ev.target.closest('button'); if (!b || b.disabled) return;
    var a = b.getAttribute('data-a');
    if (a === 'photos') { fPhotos.click(); return; }
    if (a === 'dossier') { fDossier.click(); return; }
    if (a === 'arreter') { ARRET = true; b.disabled = true; dire('${T("Arrêt après la photo en cours…")}', 'att'); return; }
    if (a === 'accueil') { LOT = null; charger(); return; }
    if (a === 'analyser') { if (LOT.photos.some(function(p){ return !p.analyse; })) analyser(); else { OCCUPE = true; regrouper(null); } return; }
    if (a === 'reregrouper') {
      szConfirmer({ titre: '${T("Regrouper de nouveau ?")}', texte: '${T("Vos corrections de ce lot seront remplacées par un nouveau regroupement.")}', oui: '${T("Regrouper")}' })
        .then(function(oui){ if (oui) { OCCUPE = true; regrouper(null); } });
      return;
    }
    if (a === 'confirmer') { modifier({ quoi: 'confirmer' }).then(function(r){ if (r && r.ok) dire('${T("Regroupement confirmé.")}', 'bon'); }); return; }
    if (a === 'rouvrir') { modifier({ quoi: 'rouvrir' }); return; }
    if (a === 'studio' || a === 'st-plan') { VUE_ST = 'plan'; if (LOT.etape === 'confirme') ouvrirStudio(); else { dessiner(); estimer(); } return; }
    if (a === 'qc') { VUE_ST = 'qualite'; dessiner(); return; }
    if (a === 'st-propose') { studioChoisir({ tous: 'propose' }); return; }
    if (a === 'st-aucun') { studioChoisir({ tous: 'aucun' }); return; }
    if (a === 'st-lancer') { confirmerLancement(); return; }
    if (a === 'st-terminer') {
      appeler('importphotos:studioTerminer', [LOT.id]).then(function(r){
        if (r.ok) { LOT = r.lot; dessiner(); dire('${T("Studio terminé.")}', 'bon'); }
        else if (r.motif === 'qualite_a_decider') { VUE_ST = 'qualite'; dessiner(); dire(r.n + ' ${T("photo(s) attendent votre décision au contrôle de qualité.")}', 'att'); }
        else dire(expliquer(r), 'err');
      });
      return;
    }
    if (a === 'st-rouvrir') { appeler('importphotos:studioRouvrir', [LOT.id]).then(function(r){ if (r.ok) { LOT = r.lot; VUE_ST = 'qualite'; dessiner(); } else dire(expliquer(r), 'err'); }); return; }
    var qs = b.getAttribute('data-qcsel');
    if (qs) { SEL_QC = qs; dessiner(); return; }
    var qd = b.getAttribute('data-qc');
    if (qd && SEL_QC) {
      if (qd === 'refaire') {
        var pr = LOT.photos.filter(function(p){ return p.id === SEL_QC; })[0];
        var pal = b.getAttribute('data-palier') || '';
        szConfirmer({ titre: '${T("Refaire cette photo ?")}', texte: '${T("Le résultat actuel sera remplacé, et la photo traitée de nouveau (payant).")}' + (pal ? ' ${T("Qualité :")} ' + libDe(PALIERS, pal) + '.' : ''), oui: '${T("Refaire")}' })
          .then(function(oui){ if (oui && pr) lancerStudio([pr], pal); });
        return;
      }
      appeler('importphotos:qualiteDecider', [LOT.id, SEL_QC, qd]).then(function(r){
        if (r.ok) {
          majPhoto(r.photo);
          if (qd !== 'annuler') { var suivante = aRegarder().filter(function(p){ return !p.studio.choix; })[0]; if (suivante) SEL_QC = suivante.id; }
          dessiner();
        } else dire(expliquer(r), 'err');
      });
      return;
    }
    var id;
    if ((id = b.getAttribute('data-ouvrir'))) { charger(id); return; }
    if ((id = b.getAttribute('data-oublier'))) {
      szConfirmer({ titre: '${T("Oublier ce lot ?")}', texte: '${T("Le lot disparaît de cette liste. Ses photos restent dans la Photothèque.")}', oui: '${T("Oublier")}' })
        .then(function(oui){ if (!oui) return; appeler('importphotos:retirerLot', [id]).then(function(r){ if (!r.ok) dire(expliquer(r), 'err'); charger(); }); });
      return;
    }
    if ((id = b.getAttribute('data-gok'))) { modifier({ quoi: 'ok', groupe: id }); return; }
  });
  document.addEventListener('change', function(ev){
    var t = ev.target, id;
    if (t.id === 'st-fond') { studioChoisir({ fond: t.value }); return; }
    if (t.id === 'st-reprise') { studioChoisir({ reprise: !!t.checked }); return; }
    if ((id = t.getAttribute('data-stg'))) { studioChoisir({ photo: id, geste: t.value }); return; }
    if ((id = t.getAttribute('data-stp'))) { studioChoisir({ photo: id, palier: t.value }); return; }
    if ((id = t.getAttribute('data-role'))) { modifier({ quoi: 'role', photo: id, role: t.value }); return; }
    if ((id = t.getAttribute('data-dep'))) { modifier({ quoi: 'deplacer', photo: id, groupe: t.value }); return; }
    if ((id = t.getAttribute('data-fus'))) { if (t.value) modifier({ quoi: 'fusionner', dans: t.value, depuis: id }); return; }
    if ((id = t.getAttribute('data-gcat'))) { modifier({ quoi: 'piece', groupe: id, champs: { categorie: t.value || null } }); return; }
    if ((id = t.getAttribute('data-ggenre'))) { modifier({ quoi: 'piece', groupe: id, champs: { genre: t.value } }); return; }
    if ((id = t.getAttribute('data-gnom'))) { var v = String(t.value || '').trim(); if (v) modifier({ quoi: 'piece', groupe: id, champs: { nom: v } }); return; }
  });
  window.szRevenir = function(){ if (!OCCUPE) charger(LOT && LOT.id); };
  document.addEventListener('keydown', function(ev){
    if (ev.key !== 'Escape' || document.querySelector('.voile')) return;
    ev.preventDefault();
    if (OCCUPE) { ARRET = true; dire('${T("Arrêt après la photo en cours…")}', 'att'); return; }
    P.fermer();
  });
  charger();
})();
</script>
</body></html>`;
}

module.exports = { pageImportPhotos };
