'use strict';

/*
 * FENÊTRE « ABONNÉS DE L'INFOLETTRE » — NATIVE (1.74.0, palier 4)
 * =============================================================================
 * La liste des abonnés : trois compteurs, filtres (tous / actifs / désabonnés),
 * recherche, ajout à la main, import en vrac, désabonnement et retrait.
 *
 * ⚠ NE COUVRE QUE LES ABONNÉS. La configuration Resend, les campagnes, les
 * chaînes automatisées, l'offre de bienvenue et l'historique d'envoi restent à
 * l'écran web : réglages d'un côté, envois en masse de l'autre — chacun mérite
 * son propre passage.
 *
 * ⚠⚠ « DÉSABONNER » N'EST PAS « RETIRER ». Le premier garde la trace du refus,
 * et c'est elle qui empêche de réinscrire quelqu'un qui s'est retiré. Le second
 * efface tout, y compris cette trace : il est armé en deux clics et le dit.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, JS_BROUILLON, JS_TUILES, CSS_JOUR, ICO, TETE } = require('./socle.js');

/* La langue du poste, resolue A LA GENERATION : la page naît dans la bonne
   langue. ⚠⚠ On ne traduit QUE ce qui se lit — jamais un courriel ni un prenom
   d abonne (voir src/langue/abonnes.js). */
const T = require('../langue').tr('abonnes');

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
.corps{flex:1 1 auto;min-height:0;padding:.8rem 1.05rem;overflow:hidden;
  display:flex;flex-direction:column;gap:.7rem}
.barreoutils{flex:0 0 auto;display:flex;gap:.5rem;align-items:center;flex-wrap:wrap}
.barreoutils .droite{margin-left:auto;display:flex;gap:.5rem;align-items:center;
  font-size:.78rem;color:var(--tx2)}
input,button,textarea{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.3rem .55rem}
input[type=search]{min-width:200px}
textarea{width:100%;min-height:8em;resize:vertical;font-family:'Courier New',monospace;font-size:.84rem}
button{cursor:pointer}
input:focus,button:focus,textarea:focus{outline:none;border-color:var(--or)}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.4;cursor:default}
button.mini{padding:.12rem .42rem;font-size:.74rem}
button.geste{padding:.14rem .5rem;font-size:.73rem;white-space:nowrap}
button.actif{border-color:var(--or);background:rgba(var(--or-rgb),.14)}
button.prim{background:#8f6f42;border-color:#a3824f;color:var(--tx-sur-accent);font-weight:600}
button.prim:hover:not(:disabled){background:#a3824f}
button.danger{border-color:rgba(239,68,68,.5);color:var(--tx-err2)}
.tuiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:.5rem}
.tuile{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;padding:.5rem .65rem}
/* Les tuiles filtrent (refonte du 2026-09-25) : la liste affichee porte le cadre or. */
.tuile .sub{font-size:.72rem;color:var(--tx3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tuile.cliq{cursor:pointer;user-select:none}
.tuile.cliq:hover{border-color:rgba(var(--or-rgb),.6)}
.tuile.on{border-color:var(--or)}
.tuile .lbl{font-size:.6875rem;text-transform:uppercase;letter-spacing:.06em;color:var(--tx2)}
.tuile .val{font-size:.95rem;font-weight:800;margin-top:.1rem}
.tuile .val.bon{color:var(--tx-ok)}.tuile .val.neutre{color:var(--tx2)}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;
  padding:.6rem .75rem}
table{width:100%;border-collapse:collapse;font-size:.85rem}
thead th{text-align:left;padding:.24rem .4rem;font-size:.6875rem;text-transform:uppercase;
  letter-spacing:.06em;color:var(--tx2);font-weight:700;border-bottom:1px solid var(--v10)}
tbody td{padding:.3rem .4rem;border-top:1px solid var(--v055);vertical-align:middle}
tbody tr:hover td{background:var(--v04)}
.fin{white-space:nowrap;text-align:right}
.dt{font-size:.72rem;color:var(--tx2)}
.pill{display:inline-block;font-size:.6875rem;padding:.06rem .5rem;border-radius:99px;white-space:nowrap}
.pill.bon{background:rgba(34,197,94,.14);color:var(--tx-ok)}
.pill.neutre{background:rgba(148,163,184,.16);color:var(--tx-gris2)}
.voile{position:fixed;inset:0;background:rgba(6,10,18,.72);display:flex;
  align-items:center;justify-content:center;z-index:50;padding:1rem}
.boite{background:var(--f-carte2);border:1px solid var(--v14);border-radius:13px;
  max-width:34rem;width:100%;padding:.9rem 1rem}
.boite h3{margin:0 0 .6rem;font:700 .98rem/1.3 Georgia,serif}
.ch{display:flex;flex-direction:column;gap:.22rem;margin-bottom:.5rem}
.ch label{font-size:.72rem;color:var(--tx2)}
.ch input{width:100%}
.ch .aide{font-size:.6875rem;color:var(--tx3)}
.pied-boite{display:flex;gap:.5rem;justify-content:flex-end;margin-top:.8rem;flex-wrap:wrap}
.vide{padding:1.4rem .6rem;text-align:center;color:var(--tx2);font-size:.84rem}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;
  padding:.5rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-att)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
/* La liste refaite (2026-10-15, lot C) : un rang par abonne. */
.ab-rang{grid-template-columns:minmax(0,1.8fr) minmax(0,1.1fr) minmax(0,1fr) auto}
.ab-rang.eteint .bico{color:var(--tx2)}
/* LES CASES À COCHER (2026-10-29, gestes groupés) : la liste est faite de rangs, pas d un tableau — la case
   du socle (szCoches) y est posée dans un span, et le rang coché se repère par :has. */
.ab-rang{grid-template-columns:auto minmax(0,1.8fr) minmax(0,1.1fr) minmax(0,1fr) auto}
span.szk-c{display:inline-flex;align-items:center;justify-content:center;width:1.4rem;cursor:pointer}
.ls-rang:has(input[data-szk]:checked){background:rgba(var(--or-rgb),.10);border-color:rgba(var(--or-rgb),.45)}
`;

/** Page complète de la fenêtre native « Abonnés de l'infolettre ». */
function pageAbonnes() {
  return `${TETE()}
<title>${T("Abonnés de l’infolettre — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.newsletter}</span><h1>${T("Abonnés de l’infolettre")}</h1>
  <span class="sous" id="sous"></span></div>
<div class="corps" id="corps"><div class="vide charge">${T("Chargement… (la liste se resynchronise)")}</div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}${JS_BROUILLON()}${JS_TUILES('abonnes')}
  var msg = document.getElementById('msg');
  var corps = document.getElementById('corps');
  var sous = document.getElementById('sous');

  var D = null;
  var Q = '';
  var FILTRE = 'all';        // all | actifs | retires
  var BOITE = null;          // null | 'ajout' | 'import'
  var SUPPR_ARME = '';

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  /* Le bandeau de message : une seule regle, dans le socle (szDire) —
     tout verdict s efface seul apres cinq secondes, sauf ce qui se termine
     par des points de suspension, qui annonce un travail en cours. */
  function dire(t, cl, ci){ szDire(t, cl, ci); }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne donne pas accès à l’infolettre.")}',
    indisponible:       '${T("L’administration n’est pas encore chargée dans la fenêtre principale.")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    introuvable:        '${T("Cet abonné n’existe plus.")}',
    refus:              '${T("Inscription refusée.")}',
    vide:               '${T("Collez au moins une adresse.")}',
    echec:              '${T("L’opération a échoué.")}'
  };
  function expliquer(r){
    var m = r && r.motif;
    // (2026-10-25, audit) Texte BRUT : szDire l ecrit en textContent, et vide() echappe deja.
    var t = MOTIFS[m] || ('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + (m || '?') + '.');
    if (r && r.detail) t += ' ' + String(r.detail).slice(0, 140);
    return t;
  }
  function appeler(op, args){
    var p;
    try { p = P.appeler.apply(P, [op].concat(args || [])); }
    catch (e) { return Promise.resolve({ ok: false, motif: 'pont_indisponible' }); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ ok: false, motif: 'pont_indisponible' });
    return p.then(function(r){ return r || { ok: false, motif: 'echec' }; })
            .catch(function(e){ return { ok: false, motif: 'echec' }; });
  }
  function vide(titre, detail){
    corps.innerHTML = '<div class="vide"><strong>' + esc(titre)
      + '</strong><div style="margin-top:.4rem">' + esc(detail || '') + '</div></div>';
  }

  function filtres(){
    var q = Q.trim().toLowerCase();
    return (D.abonnes || []).filter(function(a){
      if (FILTRE === 'actifs' && !a.actif) return false;
      if (FILTRE === 'retires' && a.actif) return false;
      if (!q) return true;
      return (String(a.courriel) + ' ' + String(a.prenom)).toLowerCase().indexOf(q) !== -1;
    });
  }

  /* ══ LES GESTES GROUPÉS (2026-10-29, sa demande : cases toujours visibles) ══
     Désabonner, réactiver, retirer de la liste, exporter. Chaque abonné passe par le MEME geste du
     site que les boutons de son rang (abonnes:basculer avec un SENS explicite, abonnes:supprimer),
     un a la fois — le serveur rend son verdict pour chacun.
     ⚠ « Désabonner » n est pas « Retirer » : le premier garde la trace du refus, le second l efface. */
  function lotVues(L){
    var V = L.filter(function(a){
      var c = corps.querySelector('[data-szk="' + String(a.id).replace(/"/g, '') + '"]');
      var l = c && c.closest('.ls-rang');
      return !!(l && l.getClientRects().length);
    });
    return V.length ? V : L;
  }
  var CK = szCoches({
    zone: corps, barre: 'k-barre',
    lignes: function(){ return D ? lotVues(filtres()) : []; },   // « tout cocher » = la page affichée
    contexte: function(){ return FILTRE + '|' + Q; },             // un autre filtre ou une autre recherche vide la sélection
    id: function(a){ return a.id; },
    nom: function(a){ return a.courriel || a.prenom || a.id; },
    fiche: function(a){ return Object.assign({}, a); },
    compte: ['${T("{0} abonné sélectionné")}', '${T("{0} abonnés sélectionnés")}'],
    actions: [
      { cle: 'desab', libelle: '${T("Désabonner")}', cache: function(){ return !(D && D.peutModifier); },
        pour: function(f){ return !!f.actif; } },
      { cle: 'reac', libelle: '${T("Réactiver")}', cache: function(){ return !(D && D.peutModifier); },
        pour: function(f){ return !f.actif; } },
      { cle: 'retirer', libelle: '${T("Retirer")}', danger: true, cache: function(){ return !(D && D.peutModifier); } },
      { cle: 'csv', libelle: '${T("Exporter (CSV)")}' }
    ],
    geste: function(cle, ids, tous){ return lotGeste(cle, ids, tous); }
  });
  function lotCase(a){ return CK.td(a).replace('<td', '<span').replace('</td>', '</span>'); }
  function lotFiche(id){ return CK.fiches()[id] || {}; }
  function lotNom(id){ var f = lotFiche(id); return f.courriel || id; }
  function lotEcartes(ids, tous){
    var n = tous.length - ids.length;
    return n ? ' ' + szPl(n, '${T("{0} autre abonné sélectionné ne s’y prête pas : il ne change pas.")}', '${T("{0} autres abonnés sélectionnés ne s’y prêtent pas : ils ne changent pas.")}').split('{0}').join(n) : '';
  }
  function lotGeste(cle, ids, tous){
    if (!ids.length) return;
    if (cle === 'csv') {
      var csv = szCSV(['${T("Courriel")}', '${T("Prénom")}', '${T("Statut")}', '${T("Provenance")}', '${T("Inscrit le")}', '${T("Désabonné le")}'],
        tous.map(function(id){ var f = lotFiche(id); return [f.courriel || '', f.prenom || '',
          f.actif ? '${T("Abonné")}' : '${T("Désabonné")}', f.sourceLibelle || '', f.date || '', f.retireLe || '']; }));
      return szExporter('abonnes-selection-' + new Date().toISOString().slice(0, 10) + '.csv', csv,
        szPl(tous.length, '${T("{0} abonné exporté")}', '${T("{0} abonnés exportés")}').split('{0}').join(tous.length));
    }
    var n = ids.length, o, faire, titre, fait;
    if (cle === 'retirer') {
      o = { danger: true, titre: '${T("Retirer les abonnés de la liste")}',
        texte: szPl(n, '${T("{0} adresse sera retirée définitivement de la liste, y compris la trace d’un éventuel désabonnement. Pour seulement cesser les envois, utilisez plutôt « Désabonner ». Cette action est irréversible.")}', '${T("{0} adresses seront retirées définitivement de la liste, y compris la trace d’un éventuel désabonnement. Pour seulement cesser les envois, utilisez plutôt « Désabonner ». Cette action est irréversible.")}').split('{0}').join(n) + lotEcartes(ids, tous),
        oui: szPl(n, '${T("Retirer {0} adresse")}', '${T("Retirer {0} adresses")}').split('{0}').join(n) };
      titre = '${T("Retrait de la liste")}';
      faire = function(id){ return appeler('abonnes:supprimer', [id]); };
      fait = function(k){ return szPl(k, '${T("{0} adresse retirée.")}', '${T("{0} adresses retirées.")}').split('{0}').join(k); };
    } else {
      var actif = cle === 'reac';
      o = actif
        ? { prudent: true, titre: '${T("Réactiver les abonnés")}',
            texte: szPl(n, '${T("{0} abonné recevra de nouveau l’infolettre. Ne réactivez que des personnes qui l’ont demandé.")}', '${T("{0} abonnés recevront de nouveau l’infolettre. Ne réactivez que des personnes qui l’ont demandé.")}').split('{0}').join(n) + lotEcartes(ids, tous),
            oui: szPl(n, '${T("Réactiver {0} abonné")}', '${T("Réactiver {0} abonnés")}').split('{0}').join(n) }
        : { prudent: true, titre: '${T("Désabonner les abonnés")}',
            texte: szPl(n, '${T("{0} abonné cessera de recevoir l’infolettre ; la trace du refus est gardée.")}', '${T("{0} abonnés cesseront de recevoir l’infolettre ; la trace du refus est gardée.")}').split('{0}').join(n) + lotEcartes(ids, tous),
            oui: szPl(n, '${T("Désabonner {0} abonné")}', '${T("Désabonner {0} abonnés")}').split('{0}').join(n) };
      titre = actif ? '${T("Réactivation")}' : '${T("Désabonnement")}';
      faire = function(id){ return appeler('abonnes:basculer', [id, actif]); };
      fait = actif
        ? function(k){ return szPl(k, '${T("{0} abonné réactivé.")}', '${T("{0} abonnés réactivés.")}').split('{0}').join(k); }
        : function(k){ return szPl(k, '${T("{0} abonné désabonné.")}', '${T("{0} abonnés désabonnés.")}').split('{0}').join(k); };
    }
    o.details = ids.slice(0, 8).map(function(id){ var f = lotFiche(id); return [f.courriel || id, f.prenom || '—']; });
    return szConfirmer(o).then(function(oui){
      if (!oui) return;
      SUPPR_ARME = '';
      return szLotDerouler({ titre: titre, ids: ids, nom: lotNom, motif: function(r){ return expliquer(r); },
        faire: faire, fait: fait })
        .then(function(){ CK.vider(); charger(); });
    });
  }

  function boiteAjout(){
    return '<div class="voile" id="ab-voile"><div class="boite">'
      + '<h3>${T("Ajouter un abonné")}</h3>'
      + '<div class="ch"><label for="ab-mail">${T("Courriel")}</label><input type="email" id="ab-mail" placeholder="${T("marie@exemple.com")}"></div>'
      + '<div class="ch"><label for="ab-prenom">${T("Prénom")}</label><input id="ab-prenom" placeholder="${T("Marie")}">'
      + '<span class="aide">${T("Sert à personnaliser les envois.")}</span></div>'
      + '<div class="pied-boite"><button class="mini" id="ab-annuler">${T("Annuler")}</button>'
      + '<button class="mini prim" id="ab-ajouter">${T("Ajouter")}</button></div>'
      + '</div></div>';
  }

  function boiteImport(){
    return '<div class="voile" id="ab-voile"><div class="boite">'
      + '<h3>${T("Importer des abonnés")}</h3>'
      + '<div class="dt" style="margin-bottom:.4rem">'
      + '${T("Une adresse par ligne, ou « courriel,prénom ». Les adresses déjà inscrites sont ignorées, pas dupliquées.")}'
      + '</div>'
      + '<textarea id="ab-vrac" aria-label="${T("Liste d’adresses à ajouter, une par ligne")}" placeholder="${T("marie@exemple.com,Marie")}'
      + String.fromCharCode(10) + '${T("sophie@exemple.com")}"></textarea>'
      + '<div class="pied-boite"><button class="mini" id="ab-annuler">${T("Annuler")}</button>'
      + '<button class="mini prim" id="ab-importer">${T("Importer")}</button></div>'
      + '</div></div>';
  }

  function dessiner(){
    if (!D) { corps.innerHTML = '<div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div>'; return; }
    var rows = filtres();
    if (sous) sous.textContent = D.peutModifier ? '' : '${T("consultation seulement")}';

    /* ⚠ szTuiles(...) ENVELOPPE, il ne remplace rien : le bandeau est ecrit tel
       quel, la piece commune y ajoute le bouton de repli et l etat retenu pour
       ce poste. Voir JS_TUILES dans socle.js. */
    /* ══ LA REFONTE DE L INVENTAIRE, APPLIQUEE AUX ABONNES (2026-09-25) ═══════
       Les tuiles filtrent la liste d un clic ; barre sur une ligne a loupe ;
       ligne riche (initiale, prenom, courriel et provenance dessous) ; etat en
       pastille. Crochets gardes : #ab-q, data-filtre, #ab-import, #ab-nouveau,
       data-basculer, data-suppr. */
    var tu = function(f, lib, val, sous){
      return '<div class="tuile cliq' + (FILTRE === f ? ' on' : '') + '" data-filtre="' + f + '"'
        + ' title="${T("Cliquer pour afficher")}"><div class="lbl">' + lib + '</div><div class="val">'
        + val + '</div><div class="sub">' + sous + '</div></div>';
    };
    var h = szTuiles('<div class="tuiles">'
      + tu('actifs', '${T("Abonnés actifs")}', D.actifs || 0, '${T("reçoivent l’infolettre")}')
      + tu('retires', '${T("Désabonnés")}', D.desabonnes || 0, '${T("ne reçoivent plus rien")}')
      + tu('all', '${T("Au total")}', (D.abonnes || []).length, '${T("toutes les inscriptions")}')
      + '</div>');

    /* ══ LA LISTE REFAITE (2026-10-15, lot C de la refonte du marketing) ═════
       Meme langage que Campagnes : une TETE (filtres en boutons a choix — le
       mot seul, jamais de compte —, recherche, import et ajout a droite), puis
       un RANG aere par abonne. Crochets gardes : #ab-q, data-filtre, #ab-import,
       #ab-nouveau, data-basculer, data-suppr. */
    h = '<div class="ls"><div class="ls-tete">' + CK.th().replace('<th', '<span').replace('</th>', '</span>') + '<div class="ed-seg ls-onglets">'
      + [['all', '${T("Tous")}'], ['actifs', '${T("Actifs")}'], ['retires', '${T("Désabonnés")}']].map(function(f){
          return '<button type="button" class="' + (FILTRE === f[0] ? 'on' : '') + '" data-filtre="' + f[0] + '">' + f[1] + '</button>';
        }).join('')
      + '</div><div class="droite">'
      /* ⚠ L etiquette ENTIERE, pas << Courriel >> + un reste : une cle courte
         posee dans une phrase plus longue laisse l autre moitie en francais. */
      + '<label class="ls-rch">${ICO.loupe}<input aria-label="${T("Courriel ou prénom")}" type="search" id="ab-q" placeholder="${T("Courriel ou prénom…")}" value="' + esc(Q) + '"></label>'
      + (D.peutModifier
          ? '<button class="ed-bt" id="ab-import">${T("Importer")}</button>'
            + '<button class="ed-bt fort" id="ab-nouveau">${T("+ Ajouter")}</button>' : '')
      + '</div></div>' + h;

    // La liste en PAGES mesurees, jamais de glissiere (JS_PAGES du socle, 2026-10-12).
    h += '<div class="ls-liste sz-pagee">' + CK.barre();
    if (!rows.length) {
      h += '<div class="ls-vide">' + (Q || FILTRE !== 'all' ? '${T("Rien ne correspond.")}' : '${T("Aucun abonné.")}') + '</div>';
    } else {
      h += '<div data-pages="abonnes">' + rows.map(function(a){
        var gestes = '';
        if (D.peutModifier) {
          gestes = '<button class="mini geste" data-basculer="' + esc(a.id) + '" data-actif="'
            + (a.actif ? '0' : '1') + '">' + (a.actif ? '${T("Désabonner")}' : '${T("Réactiver")}') + '</button>'
            + '<button class="mini geste danger" data-suppr="' + esc(a.id) + '">'
            + '${T("Retirer")}' + '</button>';
        }
        var ini = String(a.prenom || a.courriel || '?').trim().charAt(0).toUpperCase();
        return '<div data-ctx-ligne class="ls-rang ab-rang' + (a.actif ? '' : ' eteint') + CK.classe(a) + '">'
          + lotCase(a)
          + '<div class="qui"><span class="bico" aria-hidden="true">' + esc(ini) + '</span>'
          + '<div class="tx"><b>' + esc(a.prenom || a.courriel) + '</b><span>' + (a.prenom ? esc(a.courriel) : '${T("sans prénom")}') + '</span></div></div>'
          + '<div class="ou"><b>' + esc(a.sourceLibelle) + '</b><span>' + esc(szQuand(a.date)) + '</span></div>'
          + '<div class="etat"><span class="rf-pill ' + (a.actif ? 'vert' : '') + '">'
          + (a.actif ? '${T("Abonné")}' : '${T("Désabonné")}') + '</span>'
          + (!a.actif && a.retireLe ? '<span>${T("le ")}' + esc(szJour(a.retireLe)) + '</span>' : '') + '</div>'
          + '<div class="gestes">' + gestes + '</div></div>';
      }).join('') + '</div>';
    }
    h += '</div></div>';

    if (BOITE === 'ajout') h += boiteAjout();
    else if (BOITE === 'import') h += boiteImport();

    corps.classList.add('ls-corps');
    corps.innerHTML = h;
    CK.apres();
    brancher();
  }

  function brancher(){
    var q = document.getElementById('ab-q');
    if (q) q.oninput = function(){ Q = q.value; redessinerSansPerdreLaSaisie(); };
    var bn = document.getElementById('ab-nouveau');
    /* (2026-11-27, phase 2) Les deux boites s ouvrent dans une VRAIE FENETRE (szBoite) ; la liste se recharge a leur fermeture. */
    if (bn) bn.onclick = function(){ SUPPR_ARME = ''; szBoite('ajout', null, function(){ BOITE = 'ajout'; dessiner(); }).then(function(r){ if (r) charger(); }); };
    var bi = document.getElementById('ab-import');
    if (bi) bi.onclick = function(){ SUPPR_ARME = ''; szBoite('import', null, function(){ BOITE = 'import'; dessiner(); szBrouillonProposer(); }).then(function(r){ if (r) charger(); }); };
    /* == LE BROUILLON DE L'IMPORT EN VRAC ===================================
       ⚠ ON NE GARDE PAS LE FORMULAIRE << Ajouter >> : deux champs, dont un courriel
       qu'on a sous les yeux au moment de le taper. Un brouillon y serait de la
       machinerie pour rien.
       C'est l'IMPORT qui est a risque : on y collE une LISTE — parfois deux cents
       adresses sorties d'un tableur ou d'un autre service. La perdre, c'est
       refaire l'export. */
    szBrouillonBrancher({
      portee: 'abonnes-import',
      libelle: '${T("Une liste a importer")}',
      ttlMin: 720,
      cle: function(){ return '__new__'; },
      actif: function(){ return BOITE === 'import' && !!document.getElementById('ab-vrac'); },
      valeurs: function(){ return szBrouillonDuDom(['ab-vrac'], []); },
      rempli: function(){
        var v = szBrouillonDuDom(['ab-vrac'], []); if (!v) return false;
        return szBrouillonQuelqueChose(v, ['ab-vrac']);
      },
      remplir: function(v){ szBrouillonAuDom(v); },
    });
    szBrouillonEcouter();

    var ba = document.getElementById('ab-annuler');
    if (ba) ba.onclick = function(){ szFermerBoite(function(){ BOITE = null; dessiner(); }); };
    var vo = document.getElementById('ab-voile');

    var bAjout = document.getElementById('ab-ajouter');
    if (bAjout) bAjout.onclick = function(){
      var m = document.getElementById('ab-mail');
      var pr = document.getElementById('ab-prenom');
      bAjout.disabled = true;
      appeler('abonnes:ajouter', [m ? m.value : '', pr ? pr.value : '']).then(function(r){
        bAjout.disabled = false;
        if (!r.ok) { dire(expliquer(r), 'err'); return; }
        BOITE = null;
        dire(r.reactive ? (r.courriel + '${T(" réactivé.")}') : (r.courriel + '${T(" ajouté à la liste.")}'), 'bon');
        charger();
      });
    };

    var bim = document.getElementById('ab-importer');
    if (bim) bim.onclick = function(){
      var z = document.getElementById('ab-vrac');
      bim.disabled = true;
      appeler('abonnes:importer', [z ? z.value : '']).then(function(r){
        bim.disabled = false;
        /* ⚠ EN CAS D'ECHEC, ON NE JETTE RIEN ET LA BOITE RESTE : la liste collee est
           peut-etre longue, et la refaire est un vrai travail. */
        if (!r.ok) { dire(expliquer(r), 'err'); return; }
        szBrouillonJeter();
        BOITE = null;
        /* Le compte rendu distingue les trois cas : << 12 traitees >> ne
           dirait pas ce qui s est passe. */
        /* ⚠ Chaque forme est ECRITE EN ENTIER : un << s >> colle a part ne se
           traduit pas, il se devine — et pas dans toutes les langues. */
        dire(r.ajoutes + (r.ajoutes > 1 ? '${T(" ajoutées")}' : '${T(" ajoutée")}')
          + (r.deja ? ', ' + r.deja + (r.deja > 1 ? '${T(" déjà inscrites")}' : '${T(" déjà inscrite")}') : '')
          + (r.refuses ? ', ' + r.refuses + (r.refuses > 1 ? '${T(" refusées")}' : '${T(" refusée")}') : '')
          + '${T(" sur ")}' + r.lues + (r.lues > 1 ? '${T(" lignes.")}' : '${T(" ligne.")}'),
          r.refuses ? 'att' : 'bon');
        charger();
      });
    };
  }

  function redessinerSansPerdreLaSaisie(){
    var q = document.getElementById('ab-q');
    var debut = q ? q.selectionStart : null;
    var fin = q ? q.selectionEnd : null;
    dessiner();
    var q2 = document.getElementById('ab-q');
    if (q2) {
      q2.focus({ preventScroll: true });
      try { if (debut != null) q2.setSelectionRange(debut, fin); } catch (e) {}
    }
  }

  /* (2026-10-25, audit) LE RETRAIT CONFIRME APPELLE LA FONCTION, il ne reclique plus le bouton : si la
     liste s etait redessinee pendant la boite (actualisation poussee), le bouton capture etait detache —
     son clic ne remontait plus jusqu a l ecouteur, et « Retirer de la liste » confirme ne faisait rien. */
  function retirerAbonne(idS){
    SUPPR_ARME = '';
    appeler('abonnes:supprimer', [idS]).then(function(r){
      if (!r.ok) { dire(expliquer(r), 'err'); dessiner(); return; }
      dire(r.courriel + '${T(" retiré de la liste.")}', 'bon');
      charger();
    });
  }
  corps.addEventListener('click', function(ev){
    if (CK.clic(ev)) return;   // une case, « tout cocher » ou la barre d actions
    var t = ev.target;
    if (!t || !t.closest || t.closest('.boite')) return;

    var bf = t.closest('[data-filtre]');
    if (bf) { FILTRE = bf.getAttribute('data-filtre'); SUPPR_ARME = ''; dessiner(); return; }

    var bb = t.closest('[data-basculer]');
    if (bb) {
      SUPPR_ARME = '';
      bb.disabled = true;
      appeler('abonnes:basculer', [bb.getAttribute('data-basculer'), bb.getAttribute('data-actif') === '1'])
        .then(function(r){
          if (!r.ok) { bb.disabled = false; dire(expliquer(r), 'err'); return; }
          dire(r.courriel + (r.actif ? '${T(" réabonné.")}' : '${T(" désabonné — la trace du refus est gardée.")}'), 'bon');
          charger();
        });
      return;
    }

    var bs = t.closest('[data-suppr]');
    if (bs) {
      var idS = bs.getAttribute('data-suppr');
      /* ⚠ RETIRER efface AUSSI la trace du refus : sans elle, plus rien
         n empeche de reinscrire quelqu un qui s etait desabonne. */
      if (SUPPR_ARME !== idS) {
        var aS = (D.abonnes || []).filter(function(a){ return a.id === idS; })[0];
        szConfirmer({ danger: true, titre: '${T("Retirer l’abonné de la liste")}',
          texte: '${T("L’adresse")}' + ' « ' + (aS ? aS.courriel : '') + ' » ' + '${T("sera retirée définitivement de la liste, y compris la trace d’un éventuel désabonnement. Pour seulement cesser les envois, utilisez plutôt « Désabonner ». Cette action est irréversible.")}',
          oui: '${T("Retirer de la liste")}' }).then(function(ok){ if (ok) retirerAbonne(idS); });
        return;
      }
      retirerAbonne(idS);
      return;
    }

    /* Un clic sur une commande est traite par SA commande : sans cette garde,
       le clic remonterait ici et desarmerait ce qu il vient d armer. */
    if (t.closest('button, input, select, label')) return;
    if (SUPPR_ARME) { SUPPR_ARME = ''; dessiner(); }
  });

  function charger(){
    appeler('abonnes:liste', []).then(function(r){
      if (!r || !r.ok) { vide('${T("Abonnés indisponibles")}', expliquer(r)); return; }
      D = r;
      dessiner();
      // En fenetre fille (szBoite) : on rouvre la boite demandee, seule a l ecran.
      szBoiteSiDemandee({
        ajout: function(){ BOITE = 'ajout'; dessiner(); },
        'import': function(){ BOITE = 'import'; dessiner(); szBrouillonProposer(); }
      });
    });
  }

  window.szActualiser = function(){
    var q = document.getElementById('ab-q');
    if (q && document.activeElement === q && q.value) return;
    if (BOITE || SUPPR_ARME) return;
    charger();
  };
  window.szRevenir = function(){ if (!BOITE) charger(); };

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
      /* (2026-10-25, audit) Echap dans une boite passe par le MEME chemin que « Annuler » (szFermerBoite) :
         une liste collee depuis moins de 3 s (brouillon pas encore ecrit) se perdait sans question, et
         l indicateur de saisie non enregistree restait leve. */
      if (BOITE) { szFermerBoite(function(){ BOITE = null; dessiner(); }); return; }
      if (SUPPR_ARME) { SUPPR_ARME = ''; dessiner(); return; }
      P.fermer();
    }
  });

  charger();
})();
</script>
</body></html>`;
}

module.exports = { pageAbonnes };
