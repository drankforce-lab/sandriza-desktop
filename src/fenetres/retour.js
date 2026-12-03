'use strict';

/*
 * FENÊTRE « DEMANDE DE RETOUR » — NATIVE, TROIS ÉTAPES
 * =============================================================================
 * Demande, traitement, règlement. Écrite ici, aucune page du site chargée :
 * la fenêtre demande au pont, qui fait faire au site ce que lui seul sait —
 * réserver le dossier, générer l'étiquette, rembourser, écrire.
 *
 * ⚠⚠ DE L'ARGENT AUX DEUX BOUTS. Le règlement peut REMBOURSER (Square, ou un
 * crédit boutique qui n'expire jamais), et l'étiquette de retour Postes Canada
 * est une VRAIE étiquette facturée. D'où les mêmes disciplines que la fenêtre
 * Expédition : le service et le poids visibles avant le bouton, une
 * confirmation qui répète les montants, et un bouton qui dépense d'une autre
 * couleur que les autres.
 *
 * ⚠ LA RÈGLE DES MONTANTS VIENT DU SITE. Les suggestions par ligne (2 pour 1
 * réduit de moitié, livraison seulement si faute de la boutique, traitement
 * prioritaire jamais remboursé, fenêtre de jours ouvrables) sont calculées par
 * les MÊMES fonctions que l'écran du site et arrivent par retour:lire — rien
 * n'est recalculé ici, deux calculs finiraient par se contredire.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit, et un accent grave égaré
 * referme la chaîne. Neuf fois sur ce projet, dont une en emportant la barre de
 * menu entière.
 */

const { JS_ACTIVITE, JS_DIRE, JS_BROUILLON, CSS_JOUR, ICO, TETE, LIEU, SEP_DEC } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('retour');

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
.tete .pill{font-size:.7rem;padding:.14rem .6rem;border-radius:99px;
  border:1px solid var(--v20);margin-left:.6rem}

.pas{flex:0 0 auto;display:flex;gap:.35rem;padding:.45rem 1.1rem;
  border-bottom:1px solid var(--v07);background:var(--f-pill)}
.pas button{font:inherit;font-size:.76rem;padding:.24rem .6rem;border-radius:7px;
  border:1px solid transparent;background:transparent;color:var(--tx2);cursor:pointer}
.pas button.on{background:rgba(var(--or-rgb),.16);border-color:rgba(var(--or-rgb),.45);color:var(--tx-creme)}

.corps{flex:1 1 auto;min-height:0;padding:.75rem 1.05rem;overflow-y:auto;
  display:flex;flex-direction:column;gap:.55rem}
.corps::-webkit-scrollbar{width:8px}
.corps::-webkit-scrollbar-thumb{background:var(--v12);border-radius:8px}

.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;
  padding:.95rem 1.1rem;flex:0 0 auto}
.carte h2{margin:0 0 .45rem;font-size:.71rem;text-transform:uppercase;
  letter-spacing:.09em;color:var(--tx2);font-weight:700}
.carte h2 .note{font-weight:400;text-transform:none;letter-spacing:0;color:var(--tx3)}

/* ⚠ PAS << .info >> : le socle peint ce nom en panneau BLEU en mode jour (2026-09-29). */
.dinfo{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.5rem 1.2rem;font-size:.86rem}
.dinfo .k{font-size:.7rem;color:var(--tx2)}
.dinfo .v{font-weight:500}
.dinfo .large{grid-column:1/-1}

input,select,textarea{font:inherit;color:var(--tx);background:var(--f-0f1826);
  border:1px solid var(--v14);border-radius:8px;padding:.32rem .5rem;
  width:100%;min-width:0}
input:focus,select:focus,textarea:focus{outline:none;border-color:var(--or)}
textarea{resize:none}
.r2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.5rem}
.r3{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1fr);gap:.5rem}
.ch{display:flex;flex-direction:column;gap:.2rem;min-width:0}
.ch label{font-size:.72rem;color:var(--tx2)}

button{font:inherit;cursor:pointer;border-radius:8px;padding:.32rem .7rem;
  border:1px solid var(--v16);background:var(--v05);
  color:var(--tx);transition:background .13s,border-color .13s}
button:hover:not(:disabled){background:var(--v10);border-color:var(--v30)}
button:disabled{opacity:.4;cursor:default}
button.prim{background:var(--or);border-color:var(--or);color:#17202c;font-weight:600}
button.paie{background:#7859f7;border-color:#7859f7;color:var(--tx-sur-accent);font-weight:600}
/* La reprise generique du mode jour repeint TOUT bouton en blanc
   (html.jour button, specificite 0,1,2) et l'emporte sur button.paie
   (0,1,1). Sans cette ligne, ce bouton perd sa couleur en plein jour. */
html.jour button.paie{background:#7859f7;color:#fff;border-color:#7859f7}
button.paie:hover:not(:disabled){background:#8f74ff;border-color:#8f74ff}
button.mini{padding:.12rem .5rem;font-size:.75rem}

.avis{font-size:.78rem;line-height:1.45;border-radius:9px;padding:.45rem .7rem;margin-top:.4rem}
.avis.jaune{background:rgba(245,158,11,.11);border:1px solid rgba(245,158,11,.42);color:var(--tx-or2)}
.avis.vert{background:rgba(34,197,94,.1);border:1px solid rgba(34,197,94,.35);color:#86e5a8}
.avis.rouge{background:rgba(248,113,113,.1);border:1px solid rgba(248,113,113,.38);color:var(--tx-f6a5a5)}
.avis.bleu{background:rgba(96,165,250,.1);border:1px solid rgba(96,165,250,.38);color:#a9c9f7}
.aide{font-size:.73rem;color:var(--tx2);line-height:1.45}

/* Refonte (2026-09-26) : la ligne d article de l Inventaire, comme au
   Remboursement — pastille a l initiale, nom, sous-ligne ; la carte se
   dessine par son CONTOUR. */
.art{display:flex;align-items:center;gap:.75rem;padding:.55rem .7rem;border-radius:12px;
  border:1px solid var(--v07);margin-top:.45rem}
.art .rf-prod{flex:1 1 auto}
.art .rf-prod > div{min-width:0}
.art select{width:auto}
.ligne{display:flex;align-items:center;justify-content:space-between;gap:.7rem;
  padding:.3rem 0;border-bottom:1px solid var(--v06);font-size:.85rem}
.ligne input{width:6.2rem;text-align:right}
.photo{max-width:200px;max-height:120px;border-radius:8px;border:1px solid var(--v14);cursor:zoom-in}
/* La case a cocher d une ligne a libelle : sa largeur, pas celle d un champ (la
   regle generale des champs l etirait au milieu de la ligne, loin de son texte). */
#r-generer{width:auto;flex:0 0 auto;margin:0}
/* La photo en grand, au clic (2026-09-30) : la vignette reste petite pour que la
   fiche tienne dans la fenetre, sans rien perdre de ce que le client a envoye. */
.agrand{position:fixed;inset:0;z-index:60;background:rgba(6,10,18,.78);display:flex;
  align-items:center;justify-content:center;cursor:zoom-out;padding:1.2rem}
.agrand img{max-width:100%;max-height:100%;border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.5)}
.jetons{display:flex;flex-wrap:wrap;gap:.3rem;margin-top:.4rem}
.jetons button{font-size:.72rem;padding:.14rem .5rem}

.pied{flex:0 0 auto;display:flex;justify-content:space-between;align-items:center;
  gap:.6rem;padding:.55rem 1.05rem;border-top:1px solid var(--v08);
  background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-att)}
.actions{flex:0 0 auto;display:flex;gap:.4rem}
.vide{padding:1.6rem 1rem;text-align:center;color:var(--tx2);font-size:.86rem}

.voile{position:fixed;inset:0;background:rgba(8,12,20,.82);display:flex;
  align-items:center;justify-content:center;padding:1.5rem;z-index:50}
.voile .boite{background:var(--f-carte);border:1px solid var(--v12);
  border-radius:13px;padding:1.1rem 1.25rem;max-width:34rem;width:100%;
  max-height:82vh;overflow-y:auto}
.voile h3{margin:0 0 .55rem;font:700 1.05rem/1.25 Georgia,serif}
.voile p{margin:.35rem 0;font-size:.86rem}
.voile .fin2{display:flex;gap:.45rem;justify-content:flex-end;margin-top:.85rem}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}

/* L etape Demande en deux colonnes (2026-09-26, aucune barre de defilement). */
.cols-dem{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.8rem;align-items:start}
.cols-dem > .col{display:flex;flex-direction:column;gap:.7rem;min-width:0}
.cols-dem .carte{margin:0}
@media (max-width:1000px){.cols-dem{grid-template-columns:minmax(0,1fr)}}
`;

/** Page complète de la fenêtre native « Demande de retour ». */
function pageRetour(id) {
  const depart = JSON.stringify(String(id || ''));
  return `${TETE()}
<title>${T("Demande de retour — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.returns}</span><h1 id="titre">${T("Demande de retour")}</h1>
  <span class="pill" id="pill" style="display:none"></span>
  <span class="sous" id="sous"></span></div>
<div class="pas" id="pas"></div>
<div class="corps" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span>
  <span class="actions" id="actions"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}${JS_BROUILLON()}
  var msg = document.getElementById('msg');
  var corps = document.getElementById('corps');
  var actions = document.getElementById('actions');
  var sous = document.getElementById('sous');

  var ID = ${depart};
  var R = null;              // la reponse complete de retour:lire
  var ETAPE = 0;             // 0 demande, 1 traitement, 2 reglement
  /* ⚠ LES DECISIONS D INVENTAIRE ET LES MONTANTS VIVENT ICI, hors de l ecran :
     changer d etape redessine tout, et lire les champs a la fin ne rendrait que
     l etape affichee. Meme lecon que la grille d inventaire. */
  /* (2026-10-25, audit) INDEXEES PAR POSITION, plus par productId : deux tailles du
     meme produit partageaient une decision (meme menu, meme raison). */
  var DECISIONS = {};        // position de l article -> { backToStock, reason }
  /* (2026-10-25, audit) Les champs de la Demande et du Reglement, gardes HORS de
     l ecran comme DECISIONS : un aller-retour dans le fil les effacait. */
  var DEMANDE_SAISIE = null; // releve szBrouillonDuDom de l etape Demande
  var REGL = null;           // { note, statut, livraison, methode } de l etape Reglement
  var MONTANTS = null;       // montants par ligne (copies editables de la suggestion)
  var enCours = false;

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  /* Le bandeau de message : une seule regle, dans le socle (szDire) —
     tout verdict s efface seul apres cinq secondes, sauf ce qui se termine
     par des points de suspension, qui annonce un travail en cours. */
  function dire(t, cl, ci){ szDire(t, cl, ci); }
  /* ⚠ Le symbole change de COTE en anglais : << $12.50 >>. Voir szArgent (socle). */
  function argent(n){ return szArgent(n); }
  function dateFr(iso){
    if (!iso) return '—';
    var d = new Date(iso);
    return isNaN(d) ? '—' : d.toLocaleDateString('${LIEU()}', { year: 'numeric', month: 'long', day: 'numeric' });
  }

  var STATUTS = {
    awaiting_photo: '${T("Photo requise")}', pending: '${T("En attente")}', approved: '${T("Approuvée")}',
    rejected: '${T("Rejetée")}', in_transit: '${T("En transit")}', received: '${T("Reçu — en traitement")}',
    refunded: '${T("Remboursée")}', completed: '${T("Complétée")}', disputed: '${T("En attente d’analyse")}'
  };
  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne permet pas de traiter les retours.")}',
    indisponible:       '${T("L’administration n’est pas encore chargée dans la fenêtre principale.")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    introuvable:        '${T("Cette demande n’existe plus.")}',
    verrou:             '${T("Dossier ouvert par quelqu’un d’autre.")}',
    echange_indisponible:'${T("Échange impossible : l’article n’est plus disponible.")}',
    liberation_echouee: '${T("La taille réservée n’a pas pu être libérée — réessayez.")}',
    raison_requise:     '${T("Une raison est requise pour chaque article non remis en inventaire.")}',
    plafond_depasse: '${T("Ce remboursement dépasserait ce qui a été payé (ou les frais retenus). Rien n’a été remboursé.")}',
    commande_modifiee: '${T("La commande vient de recevoir un autre remboursement. Rouvrez-la pour voir le solde à jour ; rien n’a été remboursé.")}',
    droit_insuffisant: '${T("Le serveur refuse : votre rôle ne permet pas ce geste.")}',
    base_injoignable: '${T("La base de données ne répond pas. Rien n’a été remboursé — réessayez.")}',
    commande_introuvable: '${T("Commande introuvable sur le serveur.")}',
    square_indisponible: '${T("Aucun paiement Square lié à cette commande.")}',
    montant_invalide:   '${T("Montant du remboursement invalide.")}',
    /* (2026-10-25, audit) Deux motifs de _retourFinaliser qui sortaient bruts. */
    deja_finalise:      '${T("Ce retour a déjà été réglé (remboursé ou complété). Rien n’a été refait.")}',
    refus_serveur:      '${T("Le serveur a refusé l’enregistrement du retour. Rien n’a été modifié — réessayez.")}',
    etiquette_absente:  '${T("Aucune étiquette générée pour cette demande.")}',
    /* Les motifs du RECOURS (reprendre l’étiquette chez Postes Canada). Chacun
       dit où aller : un « échec » sans direction fait rouvrir le dossier demain
       avec la même question. */
    envoi_absent:       '${T("Aucun envoi Postes Canada n’est rattaché à cette demande — il n’y a rien à reprendre. Générez l’étiquette depuis l’étape Décision.")}',
    identifiants:       '${T("Identifiants Postes Canada indisponibles.")}',
    config:             '${T("Configuration Postes Canada incomplète — Configuration → Transporteurs.")}',
    cp_refus:           '${T("Postes Canada a refusé la demande.")}',
    pdf_absent:         '${T("Postes Canada n’a pas renvoyé de PDF pour cet envoi.")}',
    reseau:             '${T("Le réseau n’a pas répondu.")}',
    echec:              '${T("L’opération a échoué.")}'
  };
  /* Motifs dont le detail est un FRAGMENT a coller apres la phrase, pas une
     phrase de remplacement (voir la fonction expliquer).
     ⚠ AUCUN ACCENT GRAVE DANS CE FICHIER : tout ce script vit dans un gabarit,
     et le premier accent grave le referme. Le module ne se charge plus. */
  var COMPLEMENT = { identifiants: 1, config: 1, cp_refus: 1, reseau: 1 };
  function expliquer(r){
    var m = r && r.motif;
    if (m === 'verrou') return MOTIFS.verrou + (r.parQui ? ' (' + r.parQui + ')' : '');
    if (m === 'echange_indisponible') return MOTIFS.echange_indisponible + ' ${T("Basculez sur")} '
      + (r.modeRepli === 'creditOnly' ? '${T("un crédit boutique.")}' : '${T("un remboursement complet.")}');
    if (m === 'raison_requise' && r.article) return '${T("Raison requise pour «")} ' + r.article + ' ».';
    /* ⚠ POUR CEUX-CI, LE DETAIL COMPLETE LA PHRASE — IL NE LA REMPLACE PAS.
       La regle generale plus bas rend r.detail SEUL des qu il existe : sur le
       recours d etiquette, ca donnait « mot de passe API » tout court, sans dire
       ni ce qui a echoue ni ou aller. Le detail y est un fragment (la liste des
       champs manquants, le message brut de Postes Canada), pas une phrase. */
    if (COMPLEMENT[m]) return MOTIFS[m] + (r.detail ? ' ' + r.detail : '');
    if (r && r.detail) return r.detail;
    return MOTIFS[m] || ('${T("Erreur inattendue (")}' + esc(m || '?') + ').');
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
    corps.innerHTML = '<div class="carte"><div class="vide"><strong>' + esc(titre)
      + '</strong><div style="margin-top:.4rem">' + esc(detail || '') + '</div></div></div>';
    actions.innerHTML = '';
    document.getElementById('pas').innerHTML = '';
  }

  function val(id2){ var e = document.getElementById(id2); return e ? e.value : ''; }
  function coche(id2){ var e = document.getElementById(id2); return !!(e && e.checked); }

  /* Le traitement et le reglement n ont de sens que sur un dossier recu ou
     approuve — comme les actions rapides de l ecran du site. */
  function traitable(){
    var s = R.demande.statut;
    return R.peutEcrire && (s === 'received' || s === 'approved' || s === 'in_transit');
  }

  // ══ DESSIN ════════════════════════════════════════════════════════════════
  function fil(){
    /* Le numero dans son rond (.n), comme la barre d etapes du socle
       (refonte du 2026-09-25) : il n est plus colle au libelle. */
    var t = ['${T("Demande")}', '${T("Traitement")}', '${T("Règlement")}'];
    document.getElementById('pas').innerHTML = t.map(function(x, k){
      return '<button type="button" data-et="' + k + '" class="' + (k === ETAPE ? 'on' : '') + '"'
        + ((k > 0 && !traitable()) ? ' disabled title="${T("Le dossier doit être approuvé ou reçu")}"' : '')
        + '><span class="n">' + (k + 1) + '</span> ' + esc(x) + '</button>';
    }).join('');
  }

  /* ⚠ LA PROPOSITION EST ICI, PAS DANS UN CHEMIN D'OUVERTURE. Cette fenetre n'a
     pas de bouton << modifier >> : elle s'ouvre DEJA sur son formulaire, et se
     redessine a chaque etape du fil. On propose donc apres le dessin de la
     premiere etape, et une seule fois — sinon la question reviendrait a chaque
     aller-retour dans le fil, ce qui est plus agacant que la perte qu'on evite. */
  /* (2026-11-27) En fenetre fille (szBoite), pas de reprise de brouillon : la saisie appartient a la mere. */
  var BR_PROPOSE = !!window.__szBoite;
  function dessiner(){
    fil();
    if (ETAPE === 0) dessinerDemande();
    else if (ETAPE === 1) dessinerTraitement();
    else dessinerReglement();
    if (!BR_PROPOSE && R && !R.archive && (ETAPE > 0 || document.getElementById('r-notes'))) {
      BR_PROPOSE = true;
      szBrouillonProposer();
    }
  }

  function dessinerDemande(){
    var d = R.demande;
    /* ⚠ DEUX COLONNES (sa demande : aucune barre de defilement) : ce qui DECRIT
       le retour a gauche, la DECISION a droite. Empilees, les cinq cartes
       depassaient la fenetre de plus de 400 px. */
    var h = '<div class="cols-dem"><div class="col">' + '<div class="carte"><h2>${T("Demande")} <span class="note">— ' + esc(d.commande)
      + ' ${T("· soumise le")} ' + esc(dateFr(d.creeLe)) + '</span></h2>'
      + '<div class="dinfo">'
      + '<div><div class="k">${T("Client")}</div><div class="v">' + esc(d.client || '—') + '</div></div>'
      + '<div><div class="k">${T("Courriel")}</div><div class="v">' + esc(d.courriel || '—') + '</div></div>'
      + '<div class="large"><div class="k">${T("Motif")}</div><div class="v">' + esc(d.motif || '—') + '</div></div>'
      + (d.description ? '<div class="large"><div class="k">${T("Description du client")}</div><div class="v" style="white-space:pre-wrap;font-weight:400">' + esc(d.description) + '</div></div>' : '')
      + (d.modeRemboursement ? '<div class="large"><div class="k">${T("Mode communiqué au client")}</div><div class="v">'
          + (d.modeRemboursement === 'creditOnly' ? '${T("Crédit boutique uniquement")}' : '${T("Moyen original ou crédit, au choix")}')
          + (d.preference ? ' ${T("· préférence :")} ' + (d.preference === 'credit' ? '${T("crédit boutique")}' : '${T("moyen original")}') : '') + '</div></div>' : '')
      /* (8.28.0) L ÉCHANGE DEMANDÉ : la variante réservée pour le client (taille, et couleur si elle change). Il n était
         dit nulle part dans cette fenêtre — on remboursait sans voir qu une pièce attendait d être envoyée. */
      + (d.echange ? '<div class="large"><div class="k">${T("Échange demandé")}</div><div class="v">'
          + esc([d.echange.taille, d.echange.couleur].filter(Boolean).join(' · ') || '—')
          + (d.echange.statut === 'held' ? ' ${T("· pièce réservée")}' : (d.echange.statut ? ' · ' + esc(d.echange.statut) : '')) + '</div></div>' : '')
      + (d.fraisPayesPar ? '<div class="large"><div class="k">${T("Frais de retour")}</div><div class="v">'
          + (d.fraisPayesPar === 'store' ? '<span class="ic">🛠</span> ${T("Pris en charge par la boutique (défaut / erreur)")}' : '<span class="ic">📦</span> ${T("À la charge du client")}') + '</div></div>' : '')
      + '</div></div>';

    // Articles
    h += '<div class="carte"><h2>${T("Articles")} <span class="note">— ' + R.articles.length + '</span></h2>'
      + R.articles.map(function(a){
          return '<div class="art"><div class="rf-prod"><span class="rf-av" aria-hidden="true">' + esc(String(a.nom || '?').trim().charAt(0).toUpperCase() || '?') + '</span><div>'
            + '<div class="rf-nom">' + esc(a.nom) + '</div>'
            + '<div class="rf-sous"><span>' + esc([a.taille, a.couleur].filter(Boolean).join(' · ') || '—') + '</span><span>·</span><span>× ' + a.quantite + '</span></div></div></div>'
            + '<div class="rf-mont">' + argent(a.prix * a.quantite) + '</div></div>'; }).join('')
      + '</div>';

    /* ⚠ LES DEUX CARTES A PHOTO VONT A DROITE, SOUS LA DECISION (2026-09-30).
       Avec une vraie photo de client (souvent en portrait), la colonne de gauche
       depassait la fenetre de 150 a 340 px pendant que celle de droite restait
       a moitie vide — la sonde ne le voyait pas, son image temoin n avait qu un
       pixel. On les compose ici et on les pose apres la decision. */
    var hPhotos = '';
    // Photo — la demande n est pas actionnable sans elle.
    hPhotos += '<div class="carte"><h2>${T("Photo de l’article")}</h2>'
      + (d.photo ? '<img class="photo" src="' + esc(d.photo) + '">'
                 : '<div class="aide">${T("⏳ Le client n’a pas encore téléversé de photo — la demande n’est pas actionnable.")}</div>')
      + '</div>';

    if (d.suivi) {
      h += '<div class="carte"><h2>${T("Retour expédié par le client")}</h2>'
        + '<div class="dinfo"><div><div class="k">${T("Transporteur")}</div><div class="v">' + esc(d.suiviTransporteur || '—') + '</div></div>'
        + '<div><div class="k">${T("Numéro de suivi")}</div><div class="v" style="font-family:ui-monospace,monospace">' + esc(d.suivi) + '</div></div></div></div>';
    }

    if (d.litige) {
      hPhotos += '<div class="carte"><h2>${T("Réponse du client ")}<span class="note">${T("— suite au rejet automatique")}</span></h2>'
        + (d.litige.message ? '<div style="white-space:pre-wrap;font-size:.87rem">' + esc(d.litige.message) + '</div>'
                            : '<div class="aide">${T("(aucun message écrit)")}</div>')
        + (d.litige.preuve ? '<div style="margin-top:.5rem"><img class="photo" src="' + esc(d.litige.preuve) + '"></div>' : '')
        + (R.peutEcrire ? '<div style="display:flex;gap:.45rem;margin-top:.6rem">'
          + '<button class="mini" id="btn-rouvrir">${T("↩ Rouvrir la demande")}</button>'
          + '<button class="mini" id="btn-rejeter">${T("✕ Confirmer le rejet")}</button></div>' : '')
        + '</div>';
    }

    // Statut, note de refus, etiquette, notes — la partie qui S ENREGISTRE.
    var fige = d.statut === 'awaiting_photo' || d.statut === 'completed' || d.statut === 'refunded' || R.archive;
    h += '</div><div class="col">';
    h += '<div class="carte"><h2>${T("Décision")}</h2>';
    if (R.archive) {
      h += '<div class="aide"><span class="ic">🗄</span> ${T("Demande archivée — lecture seule.")}</div>';
    } else if (fige) {
      h += '<div class="aide">' + (d.statut === 'awaiting_photo'
        ? '${T("Pas de changement de statut tant que la photo n’est pas fournie — seules les notes s’enregistrent.")}'
        : '${T("Dossier ")}' + (d.statut === 'refunded' ? '${T("remboursé")}' : '${T("complété")}') + ' ${T("— seules les notes s’enregistrent.")}') + '</div>';
    } else {
      h += '<div class="r2"><div class="ch"><label for="r-statut">${T("Statut")}</label><select id="r-statut">'
        // (2026-10-25, audit F1) « Remboursée » et « Complétée » ne se CHOISISSENT pas ici : ils fermaient le
        // dossier sans remboursement ni remise en stock. Ils passent par la finalisation (_retourFinaliser).
        + ['pending','approved','rejected','in_transit','received'].map(function(s){
            return '<option value="' + s + '"' + (d.statut === s ? ' selected' : '') + '>' + esc(STATUTS[s] || s) + '</option>'; }).join('')
        + '</select></div><div class="ch" id="z-refus" style="' + (d.statut === 'rejected' ? '' : 'display:none') + '">'
        + '<label for="r-refus">${T("Note de refus — visible au client")}</label>'
        + '<input id="r-refus" value="' + esc(d.noteRefus) + '" placeholder="${T("Expliquez la raison du refus…")}"></div></div>';

      // Etiquette de retour — visible quand on approuve.
      /* (2026-11-22, sa règle) QUI PAIE LE RETOUR, décidé ICI à l approbation (préréglé selon le motif du client) :
         à nos frais → l étiquette prépayée ; à la charge du client → aucune étiquette, le courriel donne l adresse. */
      var fraisV = d.fraisPayesPar === 'store' ? 'store' : 'customer';
      h += '<div id="z-etiq" style="' + (d.statut === 'approved' ? '' : 'display:none') + ';margin-top:.55rem;'
        + 'padding:.55rem .7rem;background:var(--v03);border:1px solid var(--v08);border-radius:9px">'
        + '<div class="ch" style="margin-bottom:.5rem"><label for="r-frais">${T("Frais de retour")}</label><select id="r-frais">'
        + '<option value="store"' + (fraisV === 'store' ? ' selected' : '') + '>${T("À nos frais — étiquette prépayée")}</option>'
        + '<option value="customer"' + (fraisV === 'customer' ? ' selected' : '') + '>${T("À la charge du client — il expédie lui-même")}</option></select>'
        + '<div class="aide">' + (d.fauteMarchande ? '${T("Préréglé : le motif indique un défaut ou une erreur de notre part.")}' : '${T("Préréglé : le motif est un choix du client (taille, couleur, changement d’avis).")}') + '</div></div>'
        + '<div id="z-etiq-l"' + (fraisV === 'store' ? '' : ' style="display:none"') + '>'
        + '<div style="font-size:.72rem;color:var(--tx2);font-weight:700;text-transform:uppercase;letter-spacing:.07em"><span class="ic">📦</span> ${T("Étiquette de retour")}</div>'
        + (d.aUneEtiquette ? '<div class="avis jaune"><span class="ic">⚠</span> ${T("Une étiquette existe déjà (")}'
            + (d.etiquetteReelle ? '${T("réelle Postes Canada — la régénérer sera FACTURÉ une seconde fois")}' : '${T("PDF interne")}')
            + (d.suivi ? ' · ${T("suivi")} ' + esc(d.suivi) : '') + ').</div>' : '')
        + '<div class="r3" style="margin-top:.45rem">'
        + '<div class="ch"><label for="r-transp">${T("Transporteur")}</label><select id="r-transp">'
        + R.etiquette.transporteurs.map(function(t){
            return '<option value="' + esc(t.cle) + '"' + (t.cle === (d.etiquetteTransporteur || 'postes-canada') ? ' selected' : '') + '>' + esc(t.nom) + '</option>'; }).join('')
        + '</select></div>'
        + '<div class="ch" id="z-cp-serv"><label for="r-service">${T("Service Postes Canada")}</label><select id="r-service"'
        + (R.etiquette.cpPret ? '' : ' disabled') + '>'
        + R.etiquette.services.map(function(s2){ return '<option value="' + esc(s2.cle) + '">' + esc(s2.libelle) + '</option>'; }).join('')
        + '</select></div>'
        + '<div class="ch"><label for="r-poids">${T("Poids (kg)")}</label>'
        + '<input id="r-poids" type="number" min="0.001" step="0.001" value="' + esc(R.etiquette.poidsCalcule) + '"></div>'
        + '</div>'
        + '<label style="display:flex;align-items:center;gap:.4rem;font-size:.82rem;margin-top:.5rem;cursor:pointer">'
        + '<input type="checkbox" id="r-generer"' + (d.aUneEtiquette ? '' : ' checked') + '> '
        + (d.aUneEtiquette ? '${T("Régénérer et joindre au courriel")}' : '${T("Générer et joindre l’étiquette au courriel")}') + '</label>'
        + (R.etiquette.cpPret ? '' : '<div class="aide" style="margin-top:.3rem"><span class="ic">💡</span> ${T("Postes Canada non configuré : un PDF interne sera généré (sans suivi réel).")}</div>')
        + '</div>'
        + '<div class="aide" id="z-etiq-client"' + (fraisV === 'store' ? ' style="display:none"' : '') + '>${T("Aucune étiquette : le courriel d’approbation donne votre adresse de retour, et le client expédie à ses frais (il saisit son numéro de suivi dans son compte).")}</div>'
        + '</div>';
    }
    if (!R.archive) {
      h += '<div class="ch" style="margin-top:.55rem"><label for="r-notes">${T("Notes internes (jamais vues du client)")}</label>'
        // rows="3" (2026-08-21, sur sa demande) : on y ecrit une vraie phrase, et
        // elle se relit des semaines plus tard. Bloc empile en une colonne, donc la
        // ligne de plus ne deplace rien ; la fenetre a 760 px pour 540 de minimum.
        + '<textarea id="r-notes" rows="3">' + esc(d.notes) + '</textarea></div>';
    }
    h += '</div>';
    h += hPhotos;
    h += '</div></div>';
    corps.innerHTML = h;

    var boutons = '';
    if (d.aUneEtiquette) {
      boutons += '<button id="btn-apercu"><span class="ic">👁</span> ${T("Étiquette")}</button>';
      if (R.peutEcrire) boutons += '<button id="btn-renvoyer"><span class="ic">🔁</span> ${T("Renvoyer au client")}</button>';
    }
    /* ⚠ HORS DU BLOC CI-DESSUS, ET C EST TOUT L INTERET. Le recours sert quand
       le PDF local a disparu — s il etait range sous aUneEtiquette, le bouton
       s effacerait exactement dans le seul cas ou il est le dernier chemin.
       L envoi, lui, existe toujours chez Postes Canada : on redemande l imprime,
       on n en commande pas un second (ce qui serait FACTURE). */
    if (d.aUnEnvoiCP && R.peutEcrire) {
      boutons += '<button id="btn-reprendre" title="${T("Redemande le PDF de l’envoi déjà créé chez Postes Canada. Aucun nouvel envoi n’est commandé, rien n’est facturé.")}">'
        + '<span class="ic">📥</span> ' + (d.aUneEtiquette ? '${T("Reprendre chez Postes Canada")}' : '${T("Reprendre l’étiquette")}') + '</button>';
    }
    if (R.peutEcrire && d.statut === 'in_transit') boutons += '<button id="btn-recu"><span class="ic">📬</span> ${T("Marquer reçu")}</button>';
    if (R.peutEcrire && !fige) boutons += '<button class="prim" id="btn-enr">${T("Enregistrer + courriel")}</button>';
    else if (R.peutEcrire && !R.archive) boutons += '<button class="prim" id="btn-enr">${T("Enregistrer les notes")}</button>';
    /* ⚠ SUPPRIMER : uniquement sur un dossier TERMINE (#6). C etait impossible
       depuis l application — un retour complete restait dans la liste pour
       toujours. Effacer une demande EN COURS ferait disparaitre un dossier que
       la cliente, elle, suit encore : le coeur du site le refuse aussi. */
    if (['completed', 'refunded'].indexOf(d.statut) >= 0 && !R.archive) {
      boutons += '<button class="danger" id="btn-suppr"><span class="ic">🗑</span> ${T("Supprimer")}</button>';
    }
    actions.innerHTML = boutons;
    brancherDemande(fige);
    /* (2026-10-25, audit) La saisie d avant l aller-retour dans le fil revient, et
       les blocs qui dependent du statut (refus, etiquette) la suivent. */
    if (DEMANDE_SAISIE) {
      szBrouillonAuDom(DEMANDE_SAISIE);
      var st0 = document.getElementById('r-statut');
      if (st0 && st0.onchange) st0.onchange.call(st0);
      // (relecture du 2026-11-22) le bloc d étiquette suit aussi le choix « qui paie » rendu par le brouillon
      var fr0 = document.getElementById('r-frais');
      if (fr0 && fr0.onchange) fr0.onchange.call(fr0);
    }
  }

  function dessinerTraitement(){
    var h = '<div class="carte"><h2>${T("Décision inventaire ")}<span class="note">${T("— par article")}</span></h2>'
      + '<div class="aide">${T("La remise en stock incrémente la VARIANTE (taille · couleur) reprise de la commande d’origine.")}</div>'
      + R.articles.map(function(a, i){
          var dec = DECISIONS[i] || { backToStock: true, reason: '' };
          return '<div class="art"><div class="rf-prod"><span class="rf-av" aria-hidden="true">' + esc(String(a.nom || '?').trim().charAt(0).toUpperCase() || '?') + '</span><div>'
            + '<div class="rf-nom">' + esc(a.nom) + '</div>'
            + '<div class="rf-sous"><span>' + esc([a.taille, a.couleur].filter(Boolean).join(' · ') || '—') + '</span><span>·</span><span>× ' + a.quantite + '</span></div></div></div>'
            + '<select data-inv="' + i + '"'
            + ' aria-label="' + esc('${T("Décision inventaire — ")}' + a.nom) + '">'
            + '<option value="1"' + (dec.backToStock ? ' selected' : '') + '><span class="ic">✅</span> ${T("Remettre en inventaire")}</option>'
            + '<option value="0"' + (dec.backToStock ? '' : ' selected') + '><span class="ic">❌</span> ${T("Ne pas remettre")}</option>'
            + '</select></div>'
            + '<div class="ch" data-raison-z="' + i + '" style="' + (dec.backToStock ? 'display:none;' : '') + 'margin:.25rem 0 .1rem">'
            + '<label>${T("Raison (obligatoire)")}</label>'
            + '<input aria-label="${T("Raison (obligatoire)")}" data-raison="' + i + '" value="' + esc(dec.reason) + '" placeholder="${T("Ex : article endommagé, article porté…")}"></div>';
        }).join('')
      + '</div>';
    h += '<div class="carte"><h2>${T("Réexpédition au client ")}<span class="note">${T("— échange ou renvoi")}</span></h2>'
      + '<div class="aide">${T("La fenêtre Expédition fait ce travail — service, poids et confirmation avant de dépenser.")}</div>'
      + '<button class="mini" id="btn-reexp" style="margin-top:.45rem"><span class="ic">🚚</span> ${T("Ouvrir l’expédition de la commande")}</button>'
      + '</div>';
    corps.innerHTML = h;
    actions.innerHTML = '<button class="prim" id="btn-vers-reglement">${T("Vers le règlement →")}</button>';
    brancherTraitement();
  }

  function dessinerReglement(){
    var rb = R.remboursement;
    var h = '';
    if (!rb) {
      h += '<div class="carte"><div class="vide">${T("Suggestion de remboursement indisponible.")}</div></div>';
    } else {
      if (!MONTANTS) MONTANTS = rb.lignes.map(function(l){ return l.montant; });
      h += '<div class="carte"><h2><span class="ic">💰</span> ${T("Règlement ")}<span class="note">${T("— si « Remboursée »")}</span></h2>'
        + '<div class="avis ' + (rb.dansFenetre ? 'vert' : 'jaune') + '">'
        + (rb.dansFenetre
            ? rb.joursOuvrables + ' ${T("jours ouvrables — dans la fenêtre de")} ' + rb.joursFenetre + ' ${T(": moyen original ou crédit, au choix.")}'
            : rb.joursOuvrables + ' ${T("jours ouvrables — hors fenêtre de")} ' + rb.joursFenetre + ' ${T(": crédit boutique uniquement.")}')
        + '</div>'
        + rb.lignes.map(function(l, i){
            return '<div class="ligne"><span>' + esc(l.nom)
              + (l.moitie ? ' <span style="color:var(--tx-or2);font-size:.74rem">${T("(2 pour 1 — 50 % suggéré, plein :")} ' + argent(l.base) + ')</span>' : '')
              + '</span><input type="number" step="0.01" min="0" data-mnt="' + i + '"'
              + ' aria-label="' + esc('${T("Montant à rembourser —")} ' + (l.nom || l.libelle || ('${T("ligne")} ' + (i + 1)))) + '"'
              + ' value="' + (MONTANTS[i]).toFixed(2) + '"></div>'; }).join('')
        + '<label style="display:flex;align-items:center;gap:.4rem;font-size:.84rem;margin-top:.5rem;cursor:pointer'
        + (R.demande.fauteMarchande ? '' : ';opacity:.55') + '">'
        + '<input type="checkbox" id="g-livraison"' + (R.demande.fauteMarchande ? ' checked' : '') + '> '
        + '${T("Frais de livraison (")}' + argent(rb.livraisonBase) + ')' + (R.demande.fauteMarchande ? '' : ' ${T("— non suggéré (motif client)")}') + '</label>'
        + '<div class="aide">${T("Traitement prioritaire (")}' + argent(rb.prioritaireExclu) + '${T(") jamais remboursable — exclu.")} '
        + '${T("Les taxes sont recalculées par le site aux taux réels de la commande.")}</div>'
        + '<div class="r2" style="margin-top:.5rem">'
        + '<label style="display:flex;align-items:center;gap:.4rem;font-size:.84rem;cursor:pointer'
        + ((rb.dansFenetre && rb.squareDisponible) ? '' : ';opacity:.5') + '">'
        + '<input type="radio" name="g-methode" value="original"'
        + ((rb.dansFenetre && rb.squareDisponible) ? ((R.demande.preference !== 'credit') ? ' checked' : '') : ' disabled') + '> '
        + '${T("Moyen de paiement original")}' + (rb.squareDisponible ? '' : ' ${T("(aucun paiement Square lié)")}') + '</label>'
        + '<label style="display:flex;align-items:center;gap:.4rem;font-size:.84rem;cursor:pointer">'
        + '<input type="radio" name="g-methode" value="credit"'
        + ((rb.dansFenetre && rb.squareDisponible && R.demande.preference !== 'credit') ? '' : ' checked') + '> ${T("Crédit boutique")}</label>'
        + '</div>'
        + (R.demande.preference ? '<div class="avis bleu"><span class="ic">👤</span> ${T("Préférence du client : ")}'
            + (R.demande.preference === 'credit' ? '${T("crédit boutique")}' : '${T("moyen original")}') + '</div>' : '')
        + '</div>';
    }
    h += '<div class="carte"><h2>${T("Résolution finale")}</h2>'
      + '<select id="g-statut" aria-label="${T("Issue du retour")}"><option value="refunded">${T("Remboursée")}</option>'
      + '<option value="completed">${T("Complétée (échange / crédit — aucun remboursement émis ici)")}</option></select>'
      + '<div class="jetons">' + (R.modeles || []).map(function(m, i){
          return '<button type="button" data-modele="' + i + '">' + esc(m) + '</button>'; }).join('') + '</div>'
      + '<div class="ch" style="margin-top:.45rem"><label for="g-note">${T("Note pour le client (facultative)")}</label>'
      + '<textarea id="g-note" rows="3">' + esc(R.demande.notes) + '</textarea></div>'
      + '</div>';
    corps.innerHTML = h;
    actions.innerHTML = '<button class="paie" id="btn-finaliser"' + (R.peutEcrire ? '' : ' disabled') + '><span class="ic">✅</span> ${T("Finaliser le traitement")}</button>';
    if (REGL) {
      var gn = document.getElementById('g-note'); if (gn) gn.value = REGL.note;
      var gs = document.getElementById('g-statut'); if (gs && REGL.statut) gs.value = REGL.statut;
      var gl = document.getElementById('g-livraison'); if (gl) gl.checked = !!REGL.livraison;
      var gm = REGL.methode ? document.querySelector('input[name="g-methode"][value="' + REGL.methode + '"]') : null;
      if (gm && !gm.disabled) gm.checked = true;
    }
    brancherReglement();
  }

  // ══ ECOUTEURS ═════════════════════════════════════════════════════════════
  document.getElementById('pas').addEventListener('click', function(ev){
    var b = ev.target.closest('[data-et]');
    if (!b || b.disabled) return;
    garderSaisie();
    ETAPE = parseInt(b.getAttribute('data-et'), 10) || 0;
    dessiner();
  });
  /* (2026-10-25, audit) Releve les champs de l etape affichee AVANT tout redessin :
     ils ne vivent que dans le DOM, et le fil les reconstruisait depuis R. */
  function garderSaisie(){
    if (ETAPE === 0) {
      var v = szBrouillonDuDom(BR_CHAMPS, ['r-generer']);
      if (v) DEMANDE_SAISIE = v;
    } else if (ETAPE === 2) {
      var n = document.getElementById('g-note');
      if (n) {
        var m = document.querySelector('input[name="g-methode"]:checked');
        REGL = { note: n.value, statut: val('g-statut'), livraison: coche('g-livraison'), methode: m ? m.value : '' };
      }
    }
  }

  function brancherDemande(fige){
    var st = document.getElementById('r-statut');
    if (st) st.onchange = function(){
      var z = document.getElementById('z-refus'); if (z) z.style.display = this.value === 'rejected' ? '' : 'none';
      var e = document.getElementById('z-etiq'); if (e) e.style.display = this.value === 'approved' ? '' : 'none';
    };
    var fr = document.getElementById('r-frais');
    if (fr) fr.onchange = function(){
      var l = document.getElementById('z-etiq-l'), c = document.getElementById('z-etiq-client');
      if (l) l.style.display = this.value === 'store' ? '' : 'none';
      if (c) c.style.display = this.value === 'store' ? 'none' : '';
    };
    var enr = document.getElementById('btn-enr');
    if (enr) enr.onclick = function(){ enregistrer(fige); };
    var sp = document.getElementById('btn-suppr');
    if (sp) sp.onclick = flowSupprimer;
    var ap = document.getElementById('btn-apercu');
    if (ap) ap.onclick = apercu;
    var rv = document.getElementById('btn-renvoyer');
    if (rv) rv.onclick = renvoyer;
    var rp = document.getElementById('btn-reprendre');
    if (rp) rp.onclick = reprendre;
    var rc = document.getElementById('btn-recu');
    if (rc) rc.onclick = marquerRecu;
    var ro = document.getElementById('btn-rouvrir');
    if (ro) ro.onclick = function(){ litige('reopen'); };
    var rj = document.getElementById('btn-rejeter');
    /* (2026-10-25, audit) Confirmer le rejet est definitif pour le client : une
       boite a part le nomme avant d agir. */
    if (rj) rj.onclick = function(){
      var dJ = (R && R.demande) || {};
      szConfirmer({ danger: true, titre: '${T("Confirmer le rejet")}',
        texte: '${T("Le rejet de la demande de retour de la commande")} ' + (dJ.commande || '—') + ' ${T("sera confirmé malgré la réponse du client.")}',
        details: [['${T("Client")}', dJ.client || '—']],
        oui: '${T("Confirmer le rejet")}' }).then(function(ok){ if (ok) litige('confirm'); });
    };
    // La vignette s agrandit au clic ; un clic n importe ou (ou Echap) la referme.
    document.querySelectorAll('img.photo').forEach(function(im){
      im.onclick = function(){
        var v = document.createElement('div');
        v.className = 'agrand';
        v.innerHTML = '<img alt="">';
        v.firstChild.src = im.src;
        var fermer = function(){ if (v.parentNode) v.parentNode.removeChild(v); document.removeEventListener('keydown', ech); };
        var ech = function(e){ if (e.key === 'Escape') fermer(); };
        v.onclick = fermer;
        document.addEventListener('keydown', ech);
        document.body.appendChild(v);
      };
    });
  }

  function brancherTraitement(){
    corps.onchange = function(ev){
      var t = ev.target;
      var iv = t.getAttribute && t.getAttribute('data-inv');
      if (iv !== null && iv !== undefined) {
        var a = R.articles[parseInt(iv, 10)];
        if (!a) return;
        var d = DECISIONS[iv] || (DECISIONS[iv] = { backToStock: true, reason: '' });
        d.backToStock = t.value === '1';
        var z = corps.querySelector('[data-raison-z="' + iv + '"]');
        if (z) z.style.display = d.backToStock ? 'none' : '';
      }
    };
    corps.oninput = function(ev){
      var t = ev.target;
      var ir = t.getAttribute && t.getAttribute('data-raison');
      if (ir !== null && ir !== undefined) {
        var a = R.articles[parseInt(ir, 10)];
        if (a) (DECISIONS[ir] || (DECISIONS[ir] = { backToStock: false, reason: '' })).reason = t.value;
      }
    };
    var re = document.getElementById('btn-reexp');
    if (re) re.onclick = function(){
      // ⚠ L expedition s ouvre sur la COMMANDE D ORIGINE, pas sur le retour : on
      // passe par l operation des listes, qui connait deja le chemin (la coquille
      // ouvre la fenetre Expedition avec service, poids et confirmation).
      if (!R.demande.commandeId) { dire('${T("Commande originale introuvable.")}', 'err'); return; }
      dire('${T("Ouverture de l’expédition…")}');
      appeler('commandes:expedier', [R.demande.commandeId]).then(function(r){
        dire(r.ok ? '${T("Expédition ouverte dans sa fenêtre.")}' : expliquer(r), r.ok ? 'bon' : 'err');
      });
    };
    var vg = document.getElementById('btn-vers-reglement');
    if (vg) vg.onclick = function(){ ETAPE = 2; dessiner(); };
  }

  function brancherReglement(){
    corps.oninput = function(ev){
      var t = ev.target;
      var im = t.getAttribute && t.getAttribute('data-mnt');
      if (im !== null && im !== undefined && MONTANTS) MONTANTS[parseInt(im, 10)] = parseFloat(t.value) || 0;
    };
    corps.onclick = function(ev){
      var b = ev.target.closest && ev.target.closest('[data-modele]');
      if (!b) return;
      var n = document.getElementById('g-note');
      var m2 = (R.modeles || [])[parseInt(b.getAttribute('data-modele'), 10)] || '';
      if (n) { n.value = n.value.trim() ? n.value.trim() + ' ' + m2 : m2; n.focus(); szBrouillonPoser(); }
    };
    var f = document.getElementById('btn-finaliser');
    if (f) f.onclick = finaliser;
  }

  /* == LE BROUILLON D'UNE DEMANDE DE RETOUR =================================
     On y decide un statut, une raison de refus ecrite a la main, un transporteur,
     un service, un poids, et des notes internes. Ce n'est pas une heure de travail,
     mais la raison de refus et les notes sont du texte redige — et il y a une
     ETIQUETTE de transport au bout, donc de l'argent. Refaire la saisie parce
     qu'une fenetre s'est fermee est le genre de contrariete qui fait cliquer trop
     vite la fois suivante.
     ⚠ UNE CLE PAR DEMANDE : les demandes de retour se ressemblent (memes statuts,
     memes transporteurs). Sans la cle, la note d'une demande serait proposee sur la
     suivante, et l'on refuserait la mauvaise.
     ⚠ ET SEULEMENT CE QUI DIFFERE de ce qui est enregistre : on modifie une
     demande EXISTANTE. */
  /* r-notes EN TETE (2026-10-25, audit) : szBrouillonDuDom rend null si le PREMIER
     champ manque, et r-statut n existe pas sur un dossier fige (notes seules). */
  var BR_CHAMPS = ['r-notes', 'r-statut', 'r-refus', 'r-frais', 'r-transp', 'r-service', 'r-poids'];
  szBrouillonBrancher({
    portee: 'retour',
    libelle: '${T("Une modification de cette demande")}',
    ttlMin: 720,
    cle: function(){ return 'r:' + ID; },
    /* (2026-10-25, audit) ACTIF AUSSI AU TRAITEMENT ET AU REGLEMENT : le brouillon
       n existait qu a l etape Demande, et Echap (ou le X) jetait sans question les
       raisons de non-remise en stock, les montants corriges et la note au client.
       Il porte desormais DECISIONS, MONTANTS et REGL a cote des champs. */
    actif: function(){ return !!R && !R.archive && (!!document.getElementById('r-notes') || ETAPE > 0); },
    valeurs: function(){
      garderSaisie();
      var v = DEMANDE_SAISIE ? JSON.parse(JSON.stringify(DEMANDE_SAISIE)) : { _c: {} };
      v._dec = DECISIONS; v._mnt = MONTANTS; v._regl = REGL;
      return v;
    },
    rempli: function(){
      garderSaisie();
      var d = (R && R.demande) || {};
      var v = DEMANDE_SAISIE;
      if (v) {
        if (String(v['r-notes'] || '') !== String(d.notes || '')) return true;
        if (String(v['r-refus'] || '') !== String(d.noteRefus || '')) return true;
        if (v['r-statut'] != null && String(v['r-statut'] || '') !== String(d.statut || '')) return true;
      }
      var decSale = Object.keys(DECISIONS).some(function(k){
        var x = DECISIONS[k]; return x && (!x.backToStock || String(x.reason || '').trim());
      });
      if (decSale) return true;
      var lig = (R && R.remboursement && R.remboursement.lignes) || [];
      if (MONTANTS && MONTANTS.some(function(m, i){ return !lig[i] || Math.abs((Number(m) || 0) - (Number(lig[i].montant) || 0)) >= 0.005; })) return true;
      if (REGL && String(REGL.note || '') !== String(d.notes || '')) return true;
      return false;
    },
    remplir: function(v){
      if (v && v._dec && typeof v._dec === 'object') DECISIONS = v._dec;
      if (v && Array.isArray(v._mnt)) MONTANTS = v._mnt;
      if (v && v._regl && typeof v._regl === 'object') REGL = v._regl;
      DEMANDE_SAISIE = (v && v['r-notes'] != null) ? v : null;
      dessiner();
    },
  });
  szBrouillonEcouter();

  // ══ GESTES ════════════════════════════════════════════════════════════════
  function enregistrer(fige){
    if (enCours) return;
    enCours = true; dire('${T("Enregistrement…")}', 'att');
    var saisie = fige
      ? { statut: '', notes: val('r-notes') }
      : { statut: val('r-statut'), notes: val('r-notes'), noteRefus: val('r-refus'),
          fraisPayesPar: val('r-frais'),
          etiquette: { generer: coche('r-generer'), transporteur: val('r-transp'),
                       service: val('r-service'), poidsKg: parseFloat(val('r-poids')) || 0 } };
    appeler('retour:enregistrer', [ID, saisie]).then(function(r){
      enCours = false;
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      var t = '${T("Demande mise à jour.")}';
      if (r.etiquetteErreur) t += ' ${T("Étiquette :")} ' + r.etiquetteErreur;
      if (r.avisFrais) t += ' ' + '${T("Une étiquette Postes Canada payée existait : reprenez-la (« Reprendre chez Postes Canada ») pour être remboursé.")}';
      if (r.courriel) t += r.courriel.envoye ? ' ${T("Courriel envoyé.")}' : (r.courriel.erreur ? ' ${T("Courriel NON envoyé :")} ' + r.courriel.erreur : '');
      /* Le brouillon meurt a l'enregistrement REUSSI, pas avant. */
      szBrouillonJeter();
      dire(t, r.etiquetteErreur || (r.courriel && !r.courriel.envoye && r.courriel.erreur) ? 'att' : 'bon');
      recharger();
    });
  }

  function marquerRecu(){
    /* Une boite a part (szConfirmer, 2026-10-15), qui nomme la demande. */
    var dR = (R && R.demande) || {};
    szConfirmer({ titre: '${T("Marquer le colis comme reçu")}',
      texte: '${T("Le colis de retour de la commande")}' + ' ' + (dR.commande || '—') + ' ' + '${T("sera marqué comme reçu en entrepôt. Le client peut en être avisé par courriel.")}',
      details: [['${T("Client")}', dR.client || '—'], ['${T("Numéro de suivi")}', dR.suivi || '—']],
      oui: '${T("Marquer comme reçu")}' }).then(function(ok){
        if (!ok) return;
        dire('${T("Réception…")}', 'att');
        appeler('retour:recu', [ID]).then(function(r){
          if (!r.ok) { dire(expliquer(r), 'err'); return; }
          dire('${T("Retour marqué reçu.")}' + (r.courriel && r.courriel.envoye ? ' ${T("Courriel envoyé.")}' : ''), 'bon');
          recharger();
        });
      });
  }

  function litige(action){
    dire('…');
    appeler('retour:litige', [ID, action]).then(function(r){
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      dire(action === 'reopen' ? '${T("Demande rouverte — marquée comme reçue.")}' : '${T("Rejet confirmé.")}', 'bon');
      recharger();
    });
  }

  function voilePdf(b64){
    voile('<h3><span class="ic">👁</span> ${T("Étiquette de retour")}</h3>'
      + '<iframe src="data:application/pdf;base64,' + b64 + '" '
      + 'style="width:100%;height:52vh;border:1px solid var(--v14);border-radius:8px;background:#3c3c3c"></iframe>'
      + '<div class="fin2"><button id="v-non">${T("Fermer")}</button></div>',
      function(fermer){ document.getElementById('v-non').onclick = fermer; });
  }

  /* (2026-11-27, phase 2) L ETIQUETTE S OUVRE DANS UNE VRAIE FENETRE (szBoite) : la fenetre fille relit le
     PDF elle-meme (retour:pdf ne rend que l etiquette deja enregistree, rien n est commande ni facture), et
     ici on le lit d abord pour que l erreur se dise dans cette fenetre. Sans pont : la visionneuse d avant. */
  function montrerEtiquette(pdf){
    szBoite('etiquette', null, function(){ voilePdf(pdf); });
  }
  function apercuIci(){
    appeler('retour:pdf', [ID]).then(function(r){
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      voilePdf(r.pdf);
    });
  }
  function apercu(){
    appeler('retour:pdf', [ID]).then(function(r){
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      montrerEtiquette(r.pdf);
    });
  }

  /* LE RECOURS. ⚠ L etiquette est MONTREE tout de suite apres : sans cela, on ne
     saurait pas si ce qui vient d arriver est bien l imprime attendu, et le seul
     moyen de le verifier serait de recommencer. */
  function reprendre(){
    var b = document.getElementById('btn-reprendre');
    if (b) b.disabled = true;
    dire('${T("Reprise de l’étiquette chez Postes Canada…")}', 'att');
    appeler('retour:reprendreEtiquette', [ID]).then(function(r){
      if (!r.ok) {
        if (b) b.disabled = false;
        dire(expliquer(r), 'err');
        return;
      }
      dire('${T("Étiquette reprise — aucun nouvel envoi n’a été créé, rien n’a été facturé.")}', 'bon');
      // recharger redessine les boutons (« Étiquette » apparaît), le voile est
      // posé sur le body et survit au redessin.
      recharger();
      montrerEtiquette(r.pdf);
    });
  }

  /* (2026-10-25, audit) Un double clic envoyait deux courriels : le bouton reste
     eteint jusqu a la reponse. */
  var RENVOI_EN_COURS = false;
  function renvoyer(){
    if (RENVOI_EN_COURS) return;
    RENVOI_EN_COURS = true;
    var bR = document.getElementById('btn-renvoyer'); if (bR) bR.disabled = true;
    dire('${T("Envoi…")}', 'att');
    appeler('retour:renvoyer', [ID]).then(function(r){
      RENVOI_EN_COURS = false;
      var bR2 = document.getElementById('btn-renvoyer'); if (bR2) bR2.disabled = false;
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      dire(r.courriel && r.courriel.envoye ? '${T("Étiquette renvoyée au client.")}'
        : '${T("Étiquette prête, mais courriel non envoyé")}' + (r.courriel && r.courriel.erreur ? ' : ' + r.courriel.erreur : '.'),
        r.courriel && r.courriel.envoye ? 'bon' : 'att');
    });
  }

  function finaliser(){
    if (enCours || !R.peutEcrire) return;
    var decisions = R.articles.map(function(a, i){
      var d = DECISIONS[i] || { backToStock: true, reason: '' };
      return { productId: a.productId, backToStock: d.backToStock, reason: d.reason };
    });
    // Le refus de raison manquante se dit AVANT la confirmation d argent.
    for (var i = 0; i < decisions.length; i++) {
      if (!decisions[i].backToStock && !String(decisions[i].reason || '').trim()) {
        dire('${T("Raison requise pour «")} ' + R.articles[i].nom + ' ${T("» (étape Traitement).")}', 'err');
        return;
      }
    }
    var statutFinal = val('g-statut') || 'completed';
    var montants = MONTANTS || [];
    var total = montants.reduce(function(s, v){ return s + (parseFloat(v) || 0); }, 0);
    var livraison = coche('g-livraison');
    if (livraison && R.remboursement) total += R.remboursement.livraisonBase;
    var methode = (document.querySelector('input[name="g-methode"]:checked') || {}).value || 'credit';

    /* ⚠ CONFIRMATION AVANT L ARGENT, montants sous les yeux — taxes en sus,
       recalculees par le site aux taux reels de la commande. */
    /* (2026-11-27) Une vraie fenetre de l application (szConfirmer), plus une boite dessinee sur la fiche. */
    var rembourse = statutFinal === 'refunded';
    var dF = [];
    if (rembourse) {
      dF.push(['${T("Articles")}', argent(montants.reduce(function(s,v){ return s+(parseFloat(v)||0); }, 0))]);
      if (livraison && R.remboursement) dF.push(['${T("Livraison")}', argent(R.remboursement.livraisonBase)]);
      dF.push(['${T("Méthode")}', methode === 'original' ? '${T("moyen de paiement original (Square)")}' : '${T("crédit boutique")}']);
    }
    szConfirmer({
      titre: rembourse ? '${T("Rembourser et clore le dossier")}' : '${T("Clore le dossier")}',
      texte: rembourse ? '${T("Le remboursement sera émis et le dossier clos. Les taxes s’ajoutent aux taux réels de la commande.")}'
        : '${T("Aucun remboursement ne sera émis ici — le règlement s’est fait autrement (échange, crédit déjà émis…).")}',
      details: dF,
      note: rembourse ? '${T("Un remboursement ne s’annule pas d’un clic.")}' : '',
      oui: rembourse ? '${T("Rembourser")}' : '${T("Clore")}',
      prudent: rembourse
    }).then(function(oui){
      if (!oui) return;
      enCours = true; dire('${T("Règlement en cours…")}', 'att');
      appeler('retour:finaliser', [ID, {
        decisions: decisions, statutFinal: statutFinal,
        remboursement: { montants: montants, livraison: livraison, methode: methode },
        note: val('g-note'),
      }]).then(function(r){
        enCours = false;
        if (!r.ok) { dire(expliquer(r), 'err'); return; }
        var t = '${T("Retour traité.")}';
        if (r.credit) t += ' ${T("Crédit")} ' + r.credit.numero + ' (' + argent(r.credit.montant) + '${T(") émis.")}';
        if (r.squareErreur) t += ' ${T("Square a échoué :")} ' + r.squareErreur;
        if (r.nonRestockes && r.nonRestockes.length) t += ' ${T("Non remis en stock :")} ' + r.nonRestockes.join(' ; ');
        if (r.courriel) t += r.courriel.envoye ? ' ${T("Courriel envoyé.")}' : '';
        dire(t, (r.squareErreur || (r.nonRestockes || []).length) ? 'att' : 'bon');
        ETAPE = 0;
        recharger();
      });
    });
  }

  // ══ CHARGEMENT ════════════════════════════════════════════════════════════
  /* ⚠ L ETAPE D ARRIVEE SUIT LE STATUT — la lecon de la preparation, apprise le
     meme jour : un dossier RECU s ouvre sur le Traitement (c est le geste que
     l ecran du site propose : << Traiter ce retour >>), tout le reste sur la
     Demande. Reinventer un routage differerait des attentes posees ailleurs. */
  function etapePour(statut){ return statut === 'received' ? 1 : 0; }

  function recharger(){
    return appeler('retour:lire', [ID]).then(function(r){
      if (!r.ok) { vide('${T("Retour indisponible")}', expliquer(r)); return; }
      R = r;
      ETAPE = etapePour(r.demande.statut);
      DECISIONS = {}; MONTANTS = null; DEMANDE_SAISIE = null; REGL = null;
      document.getElementById('titre').textContent = '${T("Retour —")} ' + r.demande.commande;
      var pill = document.getElementById('pill');
      pill.style.display = '';
      pill.textContent = STATUTS[r.demande.statut] || r.demande.statut;
      if (!r.peutEcrire) sous.textContent = r.archive ? '${T("Archivée")}' : '${T("Lecture seule")}';
      dessiner();
      // En fenetre fille (szBoite) : l etiquette demandee, seule a l ecran.
      szBoiteSiDemandee({ etiquette: function(){ apercuIci(); } });
    });
  }

  var VERROU_PRIS = false;
  function prendreVerrou(){
    appeler('verrou:prendre', ['return_reqs', ID]).then(function(v){
      if (!v || !v.ok) return;
      VERROU_PRIS = !!v.obtenu;
      if (v.obtenu) { sous.textContent = v.horsLigne ? '${T("hors ligne")}' : '${T("Section verrouillée en modification par :")} ' + (v.par || '${T("vous")}'); return; }
      sous.textContent = '${T("ouvert par")} ' + (v.parQui || '${T("quelqu’un d’autre")}');
      dire('${T("Ce dossier est déjà ouvert ailleurs — lecture seule conseillée.")}', 'att');
    });
  }
  function rendreVerrou(){
    if (!VERROU_PRIS) return;
    VERROU_PRIS = false;
    try { P.appeler('verrou:rendre', 'return_reqs', ID); } catch (e) {}   // (2026-10-19) [portée, id] : ce dossier-ci
  }
  window.addEventListener('beforeunload', function(){ rendreVerrou(); });

  /* ⚠ APPELE PAR LA COQUILLE quand le bouton du site rouvre une fenetre DEJA
     ouverte (ouvrirNative = restore + focus, rien de plus) : on RELIT le dossier
     plutot que de montrer l etat d avant — la lecon de la preparation. */
  /* ⚠ LA SAISIE EN COURS SURVIT AU RECHARGEMENT (2026-10-07) : recharger() redessine
     depuis R et effacait ce qui etait tape, sans rien proposer (BR_PROPOSE deja
     vrai). On ecrit le brouillon AVANT de relire, puis on le repropose. */
  window.szRevenir = function(){
    try { szBrouillonMaintenant(); } catch (e) {}
    BR_PROPOSE = false;
    recharger();
  };

  function voile(html, apres){
    var v = document.createElement('div');
    v.className = 'voile';
    v.innerHTML = '<div class="boite">' + html + '</div>';
    document.body.appendChild(v);
    var fermer = function(){ if (v.parentNode) v.parentNode.removeChild(v); };
    if (apres) apres(fermer);
    return fermer;
  }

  /* ══ SUPPRIMER LA DEMANDE — IRREVERSIBLE, ET LA PREUVE PART AVEC (#6) ══════
     Ce geste n existait pas dans l application : un retour complete restait
     dans la liste pour toujours. L apercu vient du site : c est LUI qui juge
     si le dossier est supprimable, pas cette fenetre. */
  function flowSupprimer(){
    appeler('retour:supprimerApercu', [ID]).then(function(ap){
      if (!ap.ok) {
        dire(ap.motif === 'non_terminee'
          ? '${T("Seule une demande terminée peut être supprimée.")}' : expliquer(ap), 'err');
        return;
      }
      /* (2026-11-27) Une vraie fenetre de l application (szConfirmer). */
      var dS = [['${T("Commande")}', ap.commande]];
      if (ap.client) dS.push(['${T("Client")}', ap.client]);
      szConfirmer({
        titre: '${T("Supprimer la demande")}',
        texte: ap.aPhoto ? '${T("La demande disparaît de la liste, et la photo envoyée par le client est effacée du stockage.")}'
          : '${T("La demande disparaît de la liste.")}',
        details: dS,
        note: '${T("Cette action est irréversible.")}',
        oui: '${T("Supprimer définitivement")}',
        danger: true
      }).then(function(oui){
        if (!oui) return;
        appeler('retour:supprimerEcrire', [ID]).then(function(r){
          if (!r.ok) { dire(expliquer(r), 'err'); return; }
          dire('${T("Demande supprimée.")}', 'bon');
          // Le dossier n existe plus : rester dessus n aurait aucun sens.
          rendreVerrou();
          P.fermer();
        });
      });
    });
  }

  document.addEventListener('keydown', function(ev){
    if (ev.key !== 'Escape' || document.querySelector('.voile, .agrand, .szc-voile, .szbr-voile')) return;
    ev.preventDefault();
    /* (2026-10-25, audit) Une saisie en cours (brouillon sale) : la coquille pose
       la question de fermeture ; le verrou ne se rend qu au vrai depart
       (beforeunload), sinon « Revenir au formulaire » le perdait. La photo
       agrandie se referme seule, sans fermer la fenetre. */
    if (!szBrouillonEtat()) rendreVerrou();
    P.fermer();
  });

  /* (2026-11-27) La fenetre fille (szBoite) ne prend PAS le verrou : en le rendant a sa fermeture, elle
     rendrait celui de la mere. */
  recharger().then(function(){ if (R && !window.__szBoite) prendreVerrou(); });
})();
</script>
</body></html>`;
}

module.exports = { pageRetour };
