'use strict';

/*
 * FENÊTRE « EXPÉDIER UNE COMMANDE » — NATIVE
 * =============================================================================
 * ⚠⚠ CET ÉCRAN DÉPENSE DE L'ARGENT, et c'est ce qui le distingue de tous les
 * autres. Une étiquette de transporteur est FACTURÉE dès sa création — il n'y a
 * pas d'annulation d'un clic. Deux conséquences dans le dessin de cette fenêtre :
 *   • le service ET le poids sont visibles et modifiables AVANT le bouton, jamais
 *     devinés : `createCPLabel` lisait ces deux valeurs dans le formulaire du
 *     site, et appelée d'ici elle aurait commandé une étiquette au service par
 *     défaut et à 0,5 kg. Un colis de quatre kilos étiqueté pour cinq cents
 *     grammes, c'est un refus au comptoir ou une facture de rajustement ;
 *   • « une étiquette existe déjà » se dit AVANT le clic, pas après.
 *
 * ⚠ CRÉER UNE ÉTIQUETTE N'EXPÉDIE RIEN. C'est un second geste, après impression
 * réelle, qui marque la commande et prévient le client. Fusionner les deux
 * enverrait un courriel de suivi pour un colis encore posé sur la table.
 *
 * ⚠ ET ON N'INVENTE JAMAIS UN NUMÉRO DE SUIVI. Expédier sans numéro reste
 * possible (remise en main propre, cueillette, transporteur local) mais exige un
 * aveu explicite : un numéro fabriqué, la cliente le cherche chez le
 * transporteur, ne trouve rien, et écrit au service à la clientèle.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit, et un accent grave égaré
 * referme la chaîne. C'est arrivé huit fois sur ce projet, dont trois le même
 * jour — et une fois en emportant la barre de menu entière.
 */

const { JS_ACTIVITE, JS_DIRE, CSS_JOUR, ICO, TETE } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('expedition');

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
  display:flex;flex-direction:column;gap:.6rem}
.corps::-webkit-scrollbar{width:8px}
.corps::-webkit-scrollbar-thumb{background:var(--v12);border-radius:8px}

.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;
  padding:.95rem 1.1rem;flex:0 0 auto}
.carte h2{margin:0 0 .45rem;font-size:.71rem;text-transform:uppercase;
  letter-spacing:.09em;color:var(--tx2);font-weight:700}
.carte h2 .note{font-weight:400;text-transform:none;letter-spacing:0;color:var(--tx3)}

input,select{font:inherit;color:var(--tx);background:var(--f-0f1826);
  border:1px solid var(--v14);border-radius:8px;padding:.34rem .5rem;
  width:100%;min-width:0}
input:focus,select:focus{outline:none;border-color:var(--or)}

button{font:inherit;cursor:pointer;border-radius:8px;padding:.34rem .75rem;
  border:1px solid var(--v16);background:var(--v05);
  color:var(--tx);transition:background .13s,border-color .13s}
button:hover:not(:disabled){background:var(--v10);border-color:var(--v30)}
button:disabled{opacity:.4;cursor:default}
button.prim{background:var(--or);border-color:var(--or);color:#17202c;font-weight:600}
button.prim:hover:not(:disabled){background:var(--or-clair);border-color:var(--or-clair)}
/* ⚠ LE BOUTON QUI DEPENSE est d une AUTRE couleur que celui qui confirme : on ne
   doit jamais les confondre du coin de l oeil. */
button.paie{background:#7859f7;border-color:#7859f7;color:var(--tx-sur-accent);font-weight:600}
/* La reprise generique du mode jour repeint TOUT bouton en blanc
   (html.jour button, specificite 0,1,2) et l'emporte sur button.paie
   (0,1,1). Sans cette ligne, ce bouton perd sa couleur en plein jour. */
html.jour button.paie{background:#7859f7;color:#fff;border-color:#7859f7}
button.paie:hover:not(:disabled){background:#8f74ff;border-color:#8f74ff}
button.mini{padding:.14rem .5rem;font-size:.76rem}

.adresse{font-size:.86rem;line-height:1.5}
.adresse .nom{font-weight:600}
.adresse .det{color:var(--tx2)}

.r2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.5rem}
.r3{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1fr);gap:.5rem}
.ch{display:flex;flex-direction:column;gap:.2rem;min-width:0}
.ch label{font-size:.72rem;color:var(--tx2)}

.avis{font-size:.78rem;line-height:1.45;border-radius:9px;padding:.45rem .7rem;margin-top:.4rem}
/* La comparaison des transporteurs (2026-10-05) : une ligne par transporteur,
   le moins cher en tete et marque. Une ligne se choisit d un clic. */
.cmp{display:flex;flex-direction:column;gap:.3rem}
.cmp .l{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:.6rem;align-items:center;padding:.45rem .65rem;
  border:1px solid var(--v08);border-radius:9px;cursor:pointer;font-size:.82rem;background:transparent;color:inherit;text-align:left;font:inherit}
.cmp .l:hover{border-color:var(--v20)}
.cmp .l.sel{border-color:var(--tx-or);background:rgba(var(--or-rgb),.08)}
.cmp .l .nm{font-weight:600}
.cmp .l .sv{color:var(--tx3);font-size:.76rem}
.cmp .l .px{font-variant-numeric:tabular-nums;font-weight:700}
.cmp .l .mc{font-size:.6875rem;font-weight:700;color:var(--tx-or);border:1px solid rgba(var(--or-rgb),.45);border-radius:99px;padding:.05rem .45rem}
.cmp .l.ko{cursor:default;opacity:.75}
.cmp .l.ko .px{font-weight:400;color:var(--tx3)}
.avis.jaune{background:rgba(245,158,11,.11);border:1px solid rgba(245,158,11,.42);color:var(--tx-or2)}
.avis.vert{background:rgba(34,197,94,.1);border:1px solid rgba(34,197,94,.35);color:#86e5a8}
.avis.rouge{background:rgba(248,113,113,.1);border:1px solid rgba(248,113,113,.38);color:var(--tx-f6a5a5)}
.aide{font-size:.73rem;color:var(--tx2);line-height:1.45}
/* (2026-10-25, audit) LE MODE JOUR REPEINT TOUT .avis EN AMBRE (html.jour .avis, specificite 0,2,1)
   et l emportait sur .avis.rouge / .avis.vert (0,2,0) : « aucun code postal » sortait de la meme
   teinte qu un simple avertissement. Ces deux reprises gagnent par specificite (0,3,1). */
html.jour .avis.rouge{background:rgba(220,38,38,.08);border-color:rgba(220,38,38,.4);color:#8f3a3a}
html.jour .avis.vert{background:rgba(22,163,74,.08);border-color:rgba(22,163,74,.38);color:#225f39}

/* Le pas-a-pas : cree, imprime, expedie. Il dit ce qui est FAIT. */
.pas{display:flex;gap:.35rem;flex-wrap:wrap;margin-bottom:.5rem}
/* ⚠ CETTE RANGEE VIT DANS LE CORPS (2026-10-01) : le socle lui donnait le
   rembourrage d une rangee posee SOUS l en-tete (1,1 rem a gauche), et elle se
   decalait de 12 px par rapport aux cartes. */
.corps .pas{padding:0 0 .55rem}
/* Le bouton a sa taille, pas la moitie de la fenetre. */
#btn-expedier{width:auto;align-self:flex-start;padding-left:1rem;padding-right:1rem}
.pas span{font-size:.72rem;padding:.16rem .5rem;border-radius:99px;
  border:1px solid var(--v14);color:var(--tx2)}
.pas span.fait{border-color:rgba(74,222,128,.45);color:var(--tx-ok)}
.pas span.on{border-color:var(--or);color:var(--tx-creme);background:rgba(var(--or-rgb),.14)}

.lignes{display:flex;flex-direction:column;gap:.28rem}
.lg{display:flex;align-items:center;gap:.6rem;padding:.28rem .4rem;border-radius:7px;
  cursor:pointer;font-size:.85rem;border-top:1px solid var(--v05)}
.lg:first-child{border-top:0}
.lg:hover{background:var(--v055)}
.lg .principal{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lg .fin{flex:0 0 auto;font-size:.78rem;color:var(--tx2);white-space:nowrap}

.pied{flex:0 0 auto;display:flex;justify-content:space-between;align-items:center;
  gap:.6rem;padding:.55rem 1.05rem;border-top:1px solid var(--v08);
  background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-att)}
.actions{flex:0 0 auto;display:flex;gap:.4rem}
.vide{padding:1.5rem 1rem;text-align:center;color:var(--tx2);font-size:.86rem}

.voile{position:fixed;inset:0;background:rgba(8,12,20,.82);display:flex;
  align-items:center;justify-content:center;padding:1.5rem;z-index:50}
.voile .boite{background:var(--f-carte);border:1px solid var(--v12);
  border-radius:13px;padding:1.1rem 1.25rem;max-width:34rem;width:100%;
  max-height:80vh;overflow-y:auto}
.voile h3{margin:0 0 .55rem;font:700 1.05rem/1.25 Georgia,serif}
.voile p{margin:.35rem 0;font-size:.86rem}
.voile .fin2{display:flex;gap:.45rem;justify-content:flex-end;margin-top:.85rem}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

/** Page complète de la fenêtre native « Expédier une commande ». */
function pageExpedition(id) {
  const depart = JSON.stringify(String(id || ''));
  return `${TETE()}
<title>${T("Expédier une commande — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.shipping}</span><h1 id="titre">${T("Expédier une commande")}</h1>
  <span class="sous" id="sous"></span></div>
<div class="corps" id="corps"></div>
<div class="pied"><span class="msg" id="msg"></span>
  <span class="actions" id="actions"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}
  var msg = document.getElementById('msg');
  var corps = document.getElementById('corps');
  var actions = document.getElementById('actions');
  var sous = document.getElementById('sous');

  var CTX = null;        // transporteurs, services, droit d expedier
  var CMD = null;        // { commande, destinataire, poids }
  var TRANSPORTEUR = '';
  var PDF = null;        // etiquette en base64, gardee pour imprimer sans repasser par le nuage
  var enCours = false;
  var aveuSansSuivi = false;   // second geste avant d expedier sans numero
  /* ⚠ LE POIDS SAISI SURVIT AU REDESSIN. dessiner() reconstruit toute la carte :
     sans cette variable, changer de transporteur (ou recevoir la comparaison)
     ramenait le poids calcule — et une etiquette se commandait au mauvais poids. */
  var POIDS = null;
  /* LA COMPARAISON DES TRANSPORTEURS (2026-10-05, sa demande) : null = jamais
     demandee ; { etat:'attente'|'pret'|'echec', resultats, motif }. */
  var CMP = null;
  var SERVICE_PREF = '';       // service retenu par la comparaison
  var CMP_AUTO_FAIT = false;   // la presélection automatique n a lieu qu UNE fois
  /* (2026-10-25, audit) CE QUE LA PERSONNE A SAISI SURVIT AU REDESSIN, comme POIDS :
     dessiner() reconstruit toute la carte, et la reponse de la comparaison arrive
     souvent APRES qu on a colle le numero de suivi ou choisi un service. Sans ces
     deux variables, le numero revenait vide et le service revenait au suggere —
     l etiquette se commandait alors sur un autre service que celui choisi.
     null / '' = rien de saisi : on montre la valeur de la commande. */
  var SUIVI_SAISI = null;
  var SERVICE_CHOISI = '';
  /* (2026-10-25, audit) LE VERROU REFUSE SE RETIENT. prendreVerrou() eteignait les
     deux boutons UNE fois ; la reponse de la comparaison, arrivee apres, redessinait
     et les rallumait — on pouvait acheter une etiquette pendant qu un collegue
     preparait le meme colis. dessiner() le relit a chaque fois. */
  var VERROU_REFUSE = false;

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  /* Le bandeau de message : une seule regle, dans le socle (szDire) —
     tout verdict s efface seul apres cinq secondes, sauf ce qui se termine
     par des points de suspension, qui annonce un travail en cours. */
  function dire(t, cl, ci){ szDire(t, cl, ci); }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne permet pas d’expédier une commande.")}',
    indisponible:       '${T("L’administration n’est pas encore chargée dans la fenêtre principale.")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    /* (2026-10-25, audit) Un delai sur lire / confirmer / imprimer vient de la fenetre principale :
       accuser le transporteur faisait chercher la panne du mauvais cote. Sa phrase est reservee
       a la comparaison et a l etiquette (expliquer(r, true)). */
    delai:              '${T("La fenêtre principale n’a pas répondu à temps.")}',
    delaiTransporteur:  '${T("Le transporteur n’a pas répondu à temps.")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    introuvable:        '${T("Cette commande n’existe plus.")}',
    verrou:             '${T("Commande ouverte par quelqu’un d’autre.")}',
    suivi_requis:       '${T("Un numéro de suivi est requis — ou confirmez l’envoi sans numéro.")}',
    poids_invalide:     '${T("Le poids du colis doit être supérieur à zéro.")}',
    deja_etiquetee:     '${T("Une étiquette existe déjà pour cette commande — rien n’a été commandé.")}',
    secrets:            '${T("Identifiants du transporteur indisponibles. Reconnectez-vous, puis réessayez.")}',
    config:             '${T("Configuration du transporteur incomplète.")}',
    origine:            '${T("Adresse d’expédition incomplète — Configuration puis Transporteurs.")}',
    destination:        '${T("Adresse du destinataire incomplète dans la commande.")}',
    refus_transporteur: '${T("Le transporteur a refusé la demande.")}',
    etiquette_absente:  '${T("Aucune étiquette enregistrée pour cette commande.")}',
    impression:         '${T("L’impression a échoué.")}',
    reseau:             '${T("Le réseau a échoué — rien n’a été commandé.")}',
    echec:              '${T("L’opération a échoué.")}'
  };
  function expliquer(r, transporteur){
    var m = r && r.motif;
    if (m === 'delai' && transporteur) return MOTIFS.delaiTransporteur;
    if (m === 'verrou') return MOTIFS.verrou + (r.parQui ? ' (' + r.parQui + ')' : '');
    // ⚠ LE DETAIL DU TRANSPORTEUR EST CONSERVE TEL QUEL : les codes AA de Postes
    // Canada designent TOUJOURS les identifiants, jamais l etiquette, et le site
    // le dit deja en clair. Le remplacer par une phrase generique ferait chercher
    // la panne du mauvais cote pendant des heures.
    if (r && r.detail) return r.detail;
    // (2026-10-25, audit) Texte BRUT : dire() ecrit en textContent, et vide() echappe deja.
    return MOTIFS[m] || ('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + (m || '?') + '.');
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
  }

  function transporteurCourant(){
    var l = (CTX && CTX.transporteurs) || [];
    for (var i = 0; i < l.length; i++) if (l[i].cle === TRANSPORTEUR) return l[i];
    return null;
  }

  // ══ DESSIN ════════════════════════════════════════════════════════════════
  function dessiner(){
    var c = CMD.commande, d = CMD.destinataire, pw = CMD.poids;
    var t = transporteurCourant();
    var expediee = c.statut === 'shipped' || c.statut === 'delivered';

    var h = '';

    // Pas-a-pas : ce qui est fait, ce qui reste.
    h += '<div class="pas">'
      /* Le numero dans son rond, le libelle a cote — la barre des assistants.
         La coche est partie : c est la couleur de l etape faite qui la dit. */
      + '<span class="' + (c.aUneEtiquette ? 'fait' : 'on') + '"><span class="n">1</span>${T("Étiquette")}</span>'
      + '<span class="' + (c.aUneEtiquette && !expediee ? 'on' : (expediee ? 'fait' : '')) + '"><span class="n">2</span>${T("Impression")}</span>'
      + '<span class="' + (expediee ? 'fait' : '') + '"><span class="n">3</span>${T("Expédiée")}</span>'
      + '</div>';

    h += '<div class="carte"><h2>${T("Commande")} <span class="note">— ' + esc(c.numero)
      + ' · ' + c.articles + ' '
      + (c.articles > 1 ? '${T("articles")}' : '${T("article")}')
      // (2026-12-08) un ensemble : le nombre de vêtements dans le colis
      + ((CMD.contenu && CMD.contenu.ensembles > 0) ? ' · ' + '${T("{0} vêtements dans le colis, dont {1} en ensemble")}'.replace('{0}', String(CMD.contenu.pieces)).replace('{1}', String(CMD.contenu.ensembles)) : '')
      + '</span></h2>'
      + '<div class="adresse"><div class="nom">' + esc(d.nom || '${T("Destinataire")}') + '</div>'
      + '<div class="det">' + esc(d.rue) + '<br>' + esc(d.ville) + ', ' + esc(d.province)
      + ' ' + esc(d.codePostal) + (d.tel ? ' · ' + esc(d.tel) : '') + '</div></div>';
    if (!d.codePostal) {
      h += '<div class="avis rouge"><span class="ic">⚠</span> ${T("Aucun code postal sur cette commande — aucun transporteur ")}'
        + '${T("n’acceptera l’envoi. Corrigez l’adresse avant de commander une étiquette.")}</div>';
    }
    h += '</div>';

    // ── Le transporteur le moins cher ───────────────────────────────────────
    h += carteComparaison(c);

    // ── Etiquette ───────────────────────────────────────────────────────────
    h += '<div class="carte"><h2>${T("Étiquette")}</h2>';
    if (c.aUneEtiquette) {
      // ⚠ ON LE DIT AVANT LE CLIC. Une etiquette est facturee : mieux vaut le
      // savoir en regardant l ecran qu apres avoir presse le bouton.
      h += '<div class="avis jaune"><span class="ic">⚠</span> ${T("Une étiquette a déjà été créée pour cette commande")}'
        + (c.suivi ? '${T(" (suivi ")}<strong>' + esc(c.suivi) + '</strong>)' : '')
        + '${T(". En commander une seconde serait ")}<strong>${T("facturé une seconde fois")}</strong>.</div>';
    }
    h += '<div class="r3" style="margin-top:.45rem">'
      + '<div class="ch"><label for="e-transporteur">${T("Transporteur")}</label>'
      +   '<select id="e-transporteur">'
      +   ((CTX && CTX.transporteurs) || []).map(function(x){
            return '<option value="' + esc(x.cle) + '"' + (x.cle === TRANSPORTEUR ? ' selected' : '')
              + '>' + esc(x.nom) + (x.pret ? '' : '${T(" — non configuré")}') + '</option>'; }).join('')
      +   '</select></div>'
      + '<div class="ch"><label for="e-service">${T("Service")}</label>'
      +   '<select id="e-service"' + (t && t.pret && t.services.length ? '' : ' disabled') + '>'
      +   ((t && t.services) || []).map(function(s){
            // Le service choisi par le client à la caisse, s'il est de ce transporteur.
            var cc = CMD && CMD.commande && CMD.commande.choixClient;
            var sv = serviceVise(t);
            var pris = sv ? (s.cle === sv)
              : (cc && cc.transporteur === TRANSPORTEUR && cc.service === s.cle);
            return '<option value="' + esc(s.cle) + '"' + (pris ? ' selected' : '') + '>' + esc(s.libelle) + '</option>'; }).join('')
      +   ((t && t.services.length) ? '' : '<option value="">—</option>')
      +   '</select></div>'
      // ⚠ LE POIDS EST MODIFIABLE, ET PRE-REMPLI PAR LE CALCUL : c est lui qui
      // decide du prix. Le figer serait aussi faux que le deviner.
      + '<div class="ch"><label for="e-poids">${T("Poids du colis (kg)")}</label>'
      +   '<input id="e-poids" type="number" min="0.001" step="0.001" value="'
      +   esc(POIDS != null ? POIDS : (pw.calcule > 0 ? pw.calcule : 0.5)) + '"></div>'
      + '</div>';
    /* ⚠ LE CHOIX DU CLIENT (2026-10-02) : le transporteur coté et payé à la caisse.
       Le coût réel est lu pour le personnel seulement — le client a payé le prix
       majoré, et c'est l'écart qu'on veut voir ici. */
    var cc = CMD && CMD.commande && CMD.commande.choixClient;
    if (cc) {
      var nomT = { 'postes-canada': '${T("Postes Canada")}', fedex: 'FedEx' }[cc.transporteur] || cc.transporteur;
      h += '<div class="avis"><span class="ic">🚚</span> ${T("Choix du client : ")}<strong>' + esc(nomT) + '</strong>'
        + ' · ${T("payé ")}' + szArgent(cc.prix)
        + (cc.coutReel && cc.coutReel.reel ? ' · ${T("coût coté ")}' + szArgent(cc.coutReel.reel) : '')
        + (cc.transporteur !== TRANSPORTEUR ? ' <span class="att">${T("— autre transporteur sélectionné")}</span>' : '')
        + '</div>';
    }
    h += pw.estime
      ? '<div class="avis jaune"><span class="ic">⚠</span> ${T("Certains articles n’ont pas de poids configuré — estimés au poids par défaut de leur catégorie (300 g à défaut).")}'
        + (pw.ensEstime ? ' ${T("Un ensemble sans poids compte le poids par défaut de chacune de ses pièces.")}' : '')
        + ' ${T("Vérifiez avant de commander : c’est le poids qui fixe le prix. Les poids par catégorie se règlent dans Configuration › Livraison.")}</div>'
      : '<div class="avis vert"><span class="ic">✅</span> ${T("Poids calculé depuis les articles de la commande")}'
        + (pw.remboursements ? '${T(" (remboursements déduits)")}' : '') + '.</div>';
    if (t && !t.pret) {
      h += '<div class="avis jaune"><span class="ic">💡</span> ' + esc(t.nom) + '${T(" n’est pas configuré — aucune étiquette ")}'
        + '${T("réelle n’est possible. Configuration puis Transporteurs dans la fenêtre principale.")}</div>';
    }
    h += '</div>';

    // ── Expedition ──────────────────────────────────────────────────────────
    h += '<div class="carte"><h2>${T("Marquer expédiée")}</h2>'
      + '<div class="r2">'
      + '<div class="ch"><label for="e-suivi">${T("Numéro de suivi")}</label>'
      +   '<input id="e-suivi" autocomplete="off" value="' + esc(SUIVI_SAISI != null ? SUIVI_SAISI : (c.suivi || ''))
      +   '" placeholder="${T("Rempli tout seul par l’étiquette")}"></div>'
      + '<div class="ch"><label>&nbsp;</label>'
      +   '<button id="btn-expedier"' + (expediee || VERROU_REFUSE ? ' disabled' : '') + '>'
      +   (expediee ? '${T("✓ Déjà expédiée")}' : '${T("✓ Marquer expédiée")}') + '</button></div>'
      + '</div>'
      + '<div class="aide" style="margin-top:.4rem">${T("Créer l’étiquette n’expédie pas : ")}'
      + '${T("c’est ce bouton qui marque la commande et envoie le courriel de suivi au client.")}</div>'
      + '</div>';
    corps.innerHTML = h;

    // (2026-10-25, audit) Ni sous le verrou d un collegue, ni pendant une creation en cours
    // (la reponse de la comparaison redessine, et rallumait le bouton au milieu de l achat).
    var pret = !!(t && t.pret) && !!CTX.peutExpedier && !expediee && !VERROU_REFUSE && !enCours;
    actions.innerHTML =
        /* RELOOKING 2026 (2026-10-04) : un seul accent, l or, pour l action
           principale (le violet « paiement » etait la seule autre couleur du
           pied) ; plus d emoji dans les boutons (regle de la palette). */
        '<button id="btn-apercu"' + (c.aUneEtiquette ? '' : ' disabled') + '>${T("Aperçu")}</button>'
      + '<button id="btn-imprimer"' + (c.aUneEtiquette ? '' : ' disabled') + '>${T("Étiquette + bordereau")}</button>'
      + '<button id="btn-bordereau">${T("Bordereau seul")}</button>'
      + (c.etiquetteAnnulable ? '<button id="btn-annuler-etiq">${T("Annuler l’étiquette")}</button>' : '')
      + '<button class="prim" id="btn-etiquette"' + (pret ? '' : ' disabled') + '>'
      + libelleEtiquette() + '</button>';
    brancher();
  }
  // Le libelle du bouton qui depense : le meme au dessin et apres un echec (2026-10-25, audit).
  function libelleEtiquette(){
    return (CMD && CMD.commande.aUneEtiquette) ? '${T("Créer une AUTRE étiquette")}' : '${T("Créer l’étiquette")}';
  }
  /* Le service a montrer pour ce transporteur : le choix de la personne d abord, puis la
     suggestion de la comparaison — seulement s il appartient bien a ce transporteur. */
  function serviceVise(t){
    var l = (t && t.services) || [];
    var a = function(k){ for (var i = 0; i < l.length; i++) if (l[i].cle === k) return true; return false; };
    if (SERVICE_CHOISI && a(SERVICE_CHOISI)) return SERVICE_CHOISI;
    if (SERVICE_PREF && a(SERVICE_PREF)) return SERVICE_PREF;
    return '';
  }

  // ══ ECOUTEURS ═════════════════════════════════════════════════════════════
  function brancher(){
    var tr = document.getElementById('e-transporteur');
    if (tr) tr.onchange = function(){ TRANSPORTEUR = this.value; SERVICE_PREF = prefDe(TRANSPORTEUR); SERVICE_CHOISI = ''; dessiner(); };
    var se = document.getElementById('e-service');
    if (se) se.onchange = function(){ SERVICE_CHOISI = this.value; };
    var po = document.getElementById('e-poids');
    // Le poids decide du prix : on recompare quand il change.
    if (po) po.onchange = function(){ var v = parseFloat(this.value); if (v > 0) { POIDS = v; comparer(); } };
    var lc = document.querySelectorAll('.cmp .l[data-t]');
    for (var k = 0; k < lc.length; k++) lc[k].onclick = function(){
      TRANSPORTEUR = this.getAttribute('data-t'); SERVICE_PREF = this.getAttribute('data-s') || ''; SERVICE_CHOISI = SERVICE_PREF; dessiner(); };
    var rc = document.getElementById('btn-recomparer');
    if (rc) rc.onclick = function(){ comparer(); };
    var su = document.getElementById('e-suivi');
    // Retaper le numero annule l aveu : on ne veut pas expedier sans numero
    // alors que la personne vient d en saisir un.
    if (su) su.oninput = function(){ SUIVI_SAISI = this.value; aveuSansSuivi = false; majBoutonExpedier(); };
    var be = document.getElementById('btn-etiquette');
    if (be) be.onclick = commanderEtiquette;
    var bx = document.getElementById('btn-expedier');
    if (bx) bx.onclick = expedier;
    var bn = document.getElementById('btn-annuler-etiq');
    if (bn) bn.onclick = annulerEtiquette;
    var ba = document.getElementById('btn-apercu');
    if (ba) ba.onclick = apercu;
    var bi = document.getElementById('btn-imprimer');
    if (bi) bi.onclick = function(){ imprimer(); };
    var bb = document.getElementById('btn-bordereau');
    if (bb) bb.onclick = function(){
      dire('${T("Impression du bordereau…")}');
      appeler('expedition:bordereau', [CMD.commande.id]).then(function(r){
        dire(r.ok ? '${T("Bordereau envoyé à l’impression.")}' : expliquer(r), r.ok ? 'bon' : 'err');
      });
    };
  }

  function val(id){ var e = document.getElementById(id); return e ? e.value : ''; }

  // ══ LE TRANSPORTEUR LE MOINS CHER ═════════════════════════════════════════
  var NOMS_T = { 'postes-canada': '${T("Postes Canada")}', fedex: 'FedEx', ups: 'UPS' };
  function creeEtiquette(cle){
    var l = (CTX && CTX.transporteurs) || [];
    for (var i = 0; i < l.length; i++) if (l[i].cle === cle) return !!l[i].etiquette;
    return false;
  }
  function prefDe(t){
    var l = (CMP && CMP.resultats) || [];
    for (var i = 0; i < l.length; i++) if (l[i].transporteur === t && l[i].ok) return l[i].service;
    return '';
  }
  function carteComparaison(c){
    var h = '<div class="carte"><h2>${T("Transporteur le moins cher")}'
      + (CMP && CMP.livraisonOfferte ? ' <span class="note">— ${T("livraison offerte au client")}</span>' : '') + '</h2>';
    if (!CMP || CMP.etat === 'attente') {
      h += '<div class="aide">${T("Interrogation des transporteurs…")}</div>';
    } else if (CMP.etat === 'echec') {
      h += '<div class="avis jaune"><span class="ic">⚠</span> ${T("Comparaison impossible : ")}' + esc(CMP.motif || '') + '</div>';
    } else {
      var l = CMP.resultats || [];
      if (!l.length) h += '<div class="aide">${T("Aucun transporteur actif.")}</div>';
      h += '<div class="cmp">';
      l.forEach(function(x, i){
        var nom = NOMS_T[x.transporteur] || x.transporteur;
        if (!x.ok) {
          h += '<div class="l ko"><div><div class="nm">' + esc(nom) + '</div><div class="sv">' + esc(x.motif || '') + '</div></div>'
            + '<span></span><span class="px">${T("pas de tarif")}</span></div>';
          return;
        }
        h += '<button type="button" class="l' + (x.transporteur === TRANSPORTEUR ? ' sel' : '') + '" data-t="' + esc(x.transporteur)
          + '" data-s="' + esc(x.service) + '"><div><div class="nm">' + esc(nom) + '</div><div class="sv">' + esc(x.nomService || x.service)
          + (x.jours ? ' · ' + x.jours + ' ${T("j")}' : '')
          + (creeEtiquette(x.transporteur) ? '' : ' · ${T("cotation seulement")}') + '</div></div>'
          + (i === 0 ? '<span class="mc">${T("Le moins cher")}</span>' : '<span></span>')
          + '<span class="px">' + szArgent(x.reel) + '</span></button>';
      });
      h += '</div><div class="aide" style="margin-top:.35rem">${T("Coût réel hors taxes, pour ")}' + esc(szNombre(CMP.poidsKg, 3))
        + ' kg. ${T("Cliquez une ligne pour la choisir.")} <button class="mini" id="btn-recomparer" type="button">${T("Recomparer")}</button></div>';
    }
    return h + '</div>';
  }
  /* Interroge les transporteurs. La PREMIERE reponse presélectionne le moins
     cher — sauf si une etiquette existe deja (on ne change pas de transporteur
     sous une etiquette payee). Ensuite, on ne deplace plus le choix de la
     personne : on met seulement les prix a jour. */
  function comparer(){
    if (!CMD) return;
    var v = parseFloat(val('e-poids'));
    if (v > 0) POIDS = v;
    CMP = { etat: 'attente' }; dessiner();
    var pour = CMD.commande.id;
    appeler('expedition:comparer', [pour, POIDS]).then(function(r){
      if (!CMD || CMD.commande.id !== pour) return;
      if (!r || !r.ok) { CMP = { etat: 'echec', motif: expliquer(r, true) }; dessiner(); return; }
      CMP = { etat: 'pret', resultats: r.resultats || [], poidsKg: r.poidsKg, livraisonOfferte: !!r.livraisonOfferte };
      /* (2026-10-25, audit) LE MOINS CHER QUI FAIT DES ETIQUETTES. eShipper, Purolator ou UPS
         cotent sans creer d etiquette : presélectionnes, ils laissaient le bouton eteint sous
         « n est pas configure ». Ils restent dans la liste, marques « cotation seulement ». */
      var meilleur = (CMP.resultats || []).filter(function(x){ return x.ok && creeEtiquette(x.transporteur); })[0];
      if (meilleur && !CMP_AUTO_FAIT && !CMD.commande.aUneEtiquette) {
        TRANSPORTEUR = meilleur.transporteur; SERVICE_PREF = meilleur.service;
      } else if (!SERVICE_PREF) {
        SERVICE_PREF = prefDe(TRANSPORTEUR);
      }
      CMP_AUTO_FAIT = true;
      dessiner();
    });
  }

  function majBoutonExpedier(){
    var b = document.getElementById('btn-expedier');
    if (!b) return;
    b.textContent = aveuSansSuivi ? '${T("✓ Expédier SANS numéro")}' : '${T("✓ Marquer expédiée")}';
  }

  /* ══ LE PRIX AFFICHE (2026-10-25, audit) ═══════════════════════════════════
     Le relais refuse toute creation sans « prix affiche » (lt_garde_prix, motif
     prix_absent), et en production le re-cote au cent pres avant de creer. Cette
     fenetre n envoyait AUCUN prix : chaque clic etait refuse. Le prix est celui de
     la ligne de la comparaison qui correspond au transporteur ET au service choisis,
     cotee pour CE poids (le meme arrondi au centieme que le pont et le relais).
     Pas de ligne, poids change, comparaison en cours : on ne commande pas — on le dit. */
  function prixCote(tr, service, poids){
    if (!CMP || CMP.etat === 'attente') return { motif: 'attente' };
    if (CMP.etat !== 'pret') return { motif: 'absent' };
    var pk = Number(Math.round(Number(poids + 'e2')) + 'e-2');
    if (!(Math.abs((+CMP.poidsKg || 0) - pk) < 0.0001)) return { motif: 'poids' };
    var l = CMP.resultats || [];
    for (var i = 0; i < l.length; i++) {
      var x = l[i];
      if (!x.ok || x.transporteur !== tr) continue;
      var sv = (x.services && x.services.length) ? x.services : [x];
      for (var j = 0; j < sv.length; j++) {
        if (sv[j].service === service && isFinite(+sv[j].reel) && +sv[j].reel > 0) return { reel: +sv[j].reel };
      }
    }
    return { motif: 'absent' };
  }
  var PRIX_MOTIFS = {
    attente: '${T("La comparaison des transporteurs est en cours — attendez son prix avant de commander.")}',
    poids:   '${T("Le poids a changé depuis la comparaison — cliquez « Recomparer » avant de commander.")}',
    absent:  '${T("Aucun prix coté pour ce transporteur et ce service — choisissez une ligne de la comparaison ou recomparez. Rien n’a été commandé.")}'
  };

  // ══ ETIQUETTE — LE GESTE QUI COUTE ════════════════════════════════════════
  function commanderEtiquette(){
    if (enCours || VERROU_REFUSE) return;
    var t = transporteurCourant();
    var poids = parseFloat(val('e-poids'));
    if (!(poids > 0)) { dire(MOTIFS.poids_invalide, 'err'); return; }
    var service = val('e-service');
    var px = prixCote(TRANSPORTEUR, service, poids);
    if (px.motif) { dire(PRIX_MOTIFS[px.motif], 'err'); return; }
    /* ⚠ « Creer une AUTRE etiquette » (2026-10-25, audit) : la boite ci-dessous previent
       deja que la seconde sera facturee une seconde fois ; sur son « Commander », l aveu
       part au site (forcer). Sans lui, le site refusait TOUJOURS (deja_etiquetee). */
    var forcer = !!CMD.commande.aUneEtiquette;
    var libelle = '';
    ((t && t.services) || []).forEach(function(s){ if (s.cle === service) libelle = s.libelle; });

    /* ⚠ CONFIRMATION AVANT DE DEPENSER, avec les trois valeurs sous les yeux.
       Ce n est pas de la politesse : le service et le poids sont exactement ce
       que l ancienne version allait chercher dans un formulaire absent. Les
       relire ici, en toutes lettres, est la derniere occasion de voir qu on
       s apprete a etiqueter quatre kilos pour cinq cents grammes. */
    /* (2026-11-27) Une vraie fenetre de l application (szConfirmer), plus une boite dessinee sur la fiche. */
    szConfirmer({
      titre: '${T("Commander l’étiquette")}',
      texte: '${T("Une étiquette est facturée dès sa création ; elle ne s’annule que tant que le colis n’est pas parti (« Annuler l’étiquette »).")}',
      details: [['${T("Transporteur")}', t ? t.nom : TRANSPORTEUR], ['${T("Service")}', libelle || service || '—'],
        ['${T("Poids")}', szNombre(poids, 3) + ' kg'], ['${T("Prix coté")}', szArgent(px.reel)]],
      note: CMD.commande.aUneEtiquette
        ? '${T("Une étiquette existe déjà pour cette commande. ")}' + '${T("En commander une seconde sera facturé une seconde fois.")}' : '',
      oui: '${T("Commander")}',
      prudent: true
    }).then(function(oui){
      if (!oui) return;
      lancerEtiquette(service, poids, px.reel, forcer);
    });
  }

  function lancerEtiquette(service, poids, prix, forcer){
    enCours = true;
    var b = document.getElementById('btn-etiquette');
    if (b) { b.disabled = true; b.textContent = '${T("⏳ Création… (jusqu’à 35 s)")}'; }
    dire('${T("Demande au transporteur…")}', 'att');
    // Les memes arguments que la fenetre Commande : forcer, puis { prixCents } (le prix affiche).
    appeler('expedition:etiquette', [CMD.commande.id, TRANSPORTEUR, service, poids, !!forcer,
      { prixCents: Math.round(prix * 100) }]).then(function(r){
      enCours = false;
      if (!r.ok) {
        // Le bouton d ou il vient (il a pu etre redessine pendant l attente) et SON libelle.
        b = document.getElementById('btn-etiquette');
        if (b) { b.disabled = VERROU_REFUSE; b.textContent = libelleEtiquette(); }
        dire(expliquer(r, true), 'err');
        // Le relais a re-cote un autre prix : on remet la comparaison a jour (le message reste au pied).
        if (/prix/.test(String(r.motif || ''))) comparer();
        return;
      }
      SUIVI_SAISI = null;   // le numero de l etiquette remplace ce qui etait tape
      PDF = r.pdf || null;
      dire('${T("Étiquette créée — suivi ")}' + (r.suivi || '?') + '.', 'bon');
      // ⚠ ON RELIT LA COMMANDE plutot que de rafistoler l etat en memoire : le
      // suivi, l historique et le drapeau d etiquette viennent du site.
      recharger().then(function(){
        szConfirmer({
          titre: '${T("Étiquette créée")}',
          texte: '${T("L’étiquette est prête à imprimer.")}',
          details: [['${T("Suivi")}', r.suivi || '—']],
          oui: '${T("Imprimer maintenant")}',
          non: '${T("Plus tard")}'
        }).then(function(oui){ if (oui) imprimer(); });
      });
    });
  }

  /* ══ ANNULER L ETIQUETTE (2026-10-20) ══════════════════════════════════════
     L envoi est annule CHEZ LE TRANSPORTEUR (le site, puis le serveur, decident
     de tout) : tant que le colis n est pas parti, rien n est facture. La
     commande ne change que sur son « oui » ; un refus est dit tel quel. */
  function annulerEtiquette(){
    if (enCours) return;
    var c = CMD.commande;
    var nomT = NOMS_T[c.transporteur] || c.transporteur || '';
    szConfirmer({ danger: true, titre: '${T("Annuler l’étiquette")}',
      texte: '${T("L’envoi")}' + ' ' + (c.suivi ? '« ' + c.suivi + ' » ' : '') + '${T("sera annulé chez")}' + ' ' + nomT + '${T(" et l’étiquette imprimée ne sera plus valide. Si elle est déjà payée (compte payé par carte), son remboursement est demandé à la place : il prend quelques jours. Le numéro de suivi est retiré de la commande ; une nouvelle étiquette pourra ensuite être créée. Cette action est irréversible.")}',
      oui: '${T("Annuler l’envoi")}' }).then(function(ok){
      if (!ok) return;
      enCours = true;
      var b = document.getElementById('btn-annuler-etiq');
      if (b) { b.disabled = true; b.textContent = '${T("Annulation…")}'; }
      dire('${T("Demande d’annulation au transporteur…")}', 'att');
      appeler('expedition:annulerEtiquette', [c.id]).then(function(r){
        enCours = false;
        if (!r.ok) {
          if (b) { b.disabled = false; b.textContent = '${T("Annuler l’étiquette")}'; }
          dire(r.detail ? r.detail : expliquer(r), 'err');
          return;
        }
        PDF = null;
        dire(r.remboursement ? r.detail : '${T("Étiquette annulée chez le transporteur — rien ne sera facturé.")}', 'bon');
        recharger();
      });
    });
  }

  // ══ IMPRESSION ET APERCU ══════════════════════════════════════════════════
  function imprimer(){
    dire('${T("Impression de l’étiquette et du bordereau…")}');
    return appeler('expedition:imprimer', [CMD.commande.id, PDF]).then(function(r){
      dire(r.ok ? '${T("Étiquette et bordereau envoyés à l’impression.")}' : expliquer(r), r.ok ? 'bon' : 'err');
    });
  }

  /* ⚠ L APERCU PASSE PAR LE PONT, JAMAIS PAR UN FETCH DIRECT. L etiquette vit
     dans R2, qui ne repond pas aux requetes de cette fenetre (aucun CORS) : un
     appel direct echouerait, et un await non rattrape dans un onclick fait un
     bouton MORT, sans message. Le site relaie et rend le PDF en base64. */
  /* (2026-11-27, phase 2) L apercu s ouvre dans une VRAIE FENETRE (szBoite) : la fille lit l etiquette
     et l affiche seule. Rien a recharger a sa fermeture (une simple visionneuse). */
  function apercu(){
    szBoite('apercu', null, apercuIci).then(function(){});
  }
  function apercuIci(){
    var b = document.getElementById('btn-apercu');
    if (b) b.disabled = true;
    dire('${T("Lecture de l’étiquette…")}');
    appeler('expedition:pdf', [CMD.commande.id]).then(function(r){
      if (b) b.disabled = false;
      if (!r.ok) {
        dire(expliquer(r), 'err');
        /* En fenetre fille, l echec se dit dans la fenetre elle-meme (sinon elle resterait vide). */
        if (window.__szBoite) voile('<h3><span class="ic">👁</span> ${T("Étiquette — ")}' + esc(CMD.commande.numero) + '</h3>'
          + '<p>' + esc(expliquer(r)) + '</p><div class="fin2"><button id="v-non">${T("Fermer")}</button></div>',
          function(fermer){ document.getElementById('v-non').onclick = fermer; });
        return;
      }
      PDF = r.pdf;
      dire('');
      voile('<h3><span class="ic">👁</span> ${T("Étiquette — ")}' + esc(CMD.commande.numero) + '</h3>'
        + '<p>${T("Suivi : ")}<strong>' + esc(CMD.commande.suivi || '—') + '</strong></p>'
        + '<iframe src="data:application/pdf;base64,' + r.pdf + '" '
        + 'style="width:100%;height:52vh;border:1px solid var(--v14);border-radius:8px;background:#3c3c3c"></iframe>'
        + '<div class="fin2"><button id="v-non">${T("Fermer")}</button>'
        + '<button class="prim" id="v-oui"><span class="ic">🖨</span> ${T("Imprimer")}</button></div>',
        function(fermer){
          document.getElementById('v-non').onclick = fermer;
          /* En fenetre fille, on attend la reponse de l impression avant de fermer : la fenetre partie,
             la reponse ne serait plus lue. */
          document.getElementById('v-oui').onclick = function(){
            if (window.__szBoite) { this.disabled = true; imprimer().then(fermer, fermer); return; }
            fermer(); imprimer();
          };
        });
    });
  }

  // ══ EXPEDIER ══════════════════════════════════════════════════════════════
  function expedier(){
    if (enCours || VERROU_REFUSE) return;
    var suivi = val('e-suivi').trim();
    /* ⚠ LE DOUBLE GESTE, ET IL N EST PAS DECORATIF. Sans numero, le site refuse
       (motif suivi_requis) tant qu on n a pas explicitement assume : c est ce qui
       remplace le faux numero d autrefois, que la cliente cherchait en vain chez
       le transporteur avant d ecrire au service a la clientele. */
    if (!suivi && !aveuSansSuivi) {
      aveuSansSuivi = true;
      majBoutonExpedier();
      dire('${T("Aucun numéro de suivi : le client recevra un courriel SANS lien de suivi. ")}'
         + '${T("Recliquez pour confirmer, ou collez le numéro du transporteur.")}', 'att');
      return;
    }
    enCours = true;
    var b = document.getElementById('btn-expedier');
    if (b) { b.disabled = true; b.textContent = '${T("Enregistrement…")}'; }
    appeler('expedition:confirmer', [CMD.commande.id,
      { carrier: TRANSPORTEUR, tracking: suivi, sansNumero: !suivi }]).then(function(r){
      enCours = false;
      aveuSansSuivi = false;
      if (!r.ok) {
        if (b) { b.disabled = false; }
        majBoutonExpedier();
        dire(expliquer(r), 'err');
        return;
      }
      SUIVI_SAISI = null;
      dire('${T("Commande")} ' + (r.numero || '') + '${T(" expédiée — courriel envoyé.")}', 'bon');
      recharger();
    });
  }

  // ══ CHARGEMENT ════════════════════════════════════════════════════════════
  function recharger(){
    return appeler('expedition:lire', [CMD.commande.id]).then(function(r){
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      CMD = r;
      dessiner();
    });
  }

  function charger(depart){
    appeler('expedition:contexte').then(function(c){
      if (!c || !c.ok) { vide('${T("Expédition indisponible")}', expliquer(c)); return; }
      CTX = c;
      TRANSPORTEUR = c.dernier || 'postes-canada';
      sous.textContent = c.peutExpedier ? '' : '${T("Lecture seule")}';
      if (!depart) { vide('${T("Aucune commande")}', '${T("Ouvrez une commande depuis l’écran Expéditions.")}'); return; }
      return appeler('expedition:lire', [depart]).then(function(r){
        if (!r.ok) { vide('${T("Commande indisponible")}', expliquer(r)); return; }
        CMD = r;
        // Le transporteur DEJA choisi sur la commande gagne sur le dernier utilise :
        // une etiquette FedEx deja creee ne doit pas se poursuivre en Postes Canada.
        if (r.commande.transporteur) TRANSPORTEUR = r.commande.transporteur;
        document.getElementById('titre').textContent = '${T("Expédier ")}' + r.commande.numero;
        dessiner();
        /* En fenetre fille (szBoite) : ni cotation ni verrou (la fenetre mere les tient) ; on rouvre la boite demandee. */
        if (window.__szBoite) { szBoiteSiDemandee({ apercu: function(){ apercuIci(); } }); return; }
        comparer();
        prendreVerrou(depart);
      });
    });
  }

  var VERROU_PRIS = false, VERROU_ID = '';
  function prendreVerrou(cid){
    appeler('verrou:prendre', ['orders', cid]).then(function(v){
      if (!v || !v.ok) { return; }
      VERROU_PRIS = !!v.obtenu; VERROU_ID = cid;
      if (v.obtenu) { sous.textContent = v.horsLigne ? '${T("hors ligne")}' : '${T("Section verrouillée en modification par :")} ' + (v.par || '${T("vous")}'); return; }
      sous.textContent = '${T("ouverte par ")}' + (v.parQui || '${T("quelqu’un d’autre")}');
      VERROU_REFUSE = true;
      ['btn-etiquette', 'btn-expedier'].forEach(function(k){
        var b = document.getElementById(k); if (b) b.disabled = true;
      });
      dire('${T("Expédition bloquée : cette commande est ouverte ailleurs.")}', 'err');
    });
  }
  function rendreVerrou(){
    if (!VERROU_PRIS) return;
    VERROU_PRIS = false;
    // (2026-10-19) [portée, id] : le poste tient un verrou PAR fiche — rendre celle-ci, pas une autre.
    appeler('verrou:rendre', ['orders', VERROU_ID]);
  }

  function voile(html, apres){
    var v = document.createElement('div');
    v.className = 'voile';
    v.innerHTML = '<div class="boite">' + html + '</div>';
    document.body.appendChild(v);
    var fermer = function(){ if (v.parentNode) v.parentNode.removeChild(v); };
    if (apres) apres(fermer);
    return fermer;
  }

  function quitter(){ rendreVerrou(); P.fermer(); }

  /* (2026-10-25, audit) ECHAP NE JETTE PAS UNE SAISIE. Un numero de suivi colle et pas
     encore enregistre se perdait sur un Echap : on demande d abord. Pendant une creation
     ou une expedition en cours, Echap ne ferme rien (la reponse doit etre lue ici). */
  function saisieEnCours(){
    if (!CMD || SUIVI_SAISI == null) return false;
    return SUIVI_SAISI.trim() !== String(CMD.commande.suivi || '').trim();
  }
  document.addEventListener('keydown', function(ev){
    if (ev.key !== 'Escape' || document.querySelector('.voile') || document.querySelector('.szc-voile')) return;
    ev.preventDefault();
    if (enCours) { dire('${T("Opération en cours — attendez sa réponse avant de fermer.")}', 'att'); return; }
    if (!saisieEnCours()) { quitter(); return; }
    szConfirmer({ titre: '${T("Fermer sans enregistrer ?")}',
      texte: '${T("Le numéro de suivi saisi n’a pas été enregistré. Il sera perdu.")}',
      oui: '${T("Fermer")}', non: '${T("Rester")}', prudent: true }).then(function(ok){ if (ok) quitter(); });
  });
  window.addEventListener('beforeunload', function(){ rendreVerrou(); });

  charger(${depart});
})();
</script>
</body></html>`;
}

module.exports = { pageExpedition };
