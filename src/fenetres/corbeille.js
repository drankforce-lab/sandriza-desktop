'use strict';

/*
 * FENÊTRE « CORBEILLE DES COMMANDES » — NATIVE (#113, 5.71.0)
 * =============================================================================
 * Sa demande du 2026-09-14 : « il faudrait que tu me créer un historique des
 * commande effacé aussi comme sa si il y a une commande effacer par erreur ou
 * pourra la restauré ».
 *
 * ⚠⚠ POURQUOI CETTE FENÊTRE DOIT EXISTER, ET PAS SEULEMENT LE DOSSIER.
 * Le dossier de corbeille est écrit par `deleteOrder` (site, data.js) avant que
 * quoi que ce soit soit détruit. Sans écran, il serait parfaitement conservé et
 * parfaitement inatteignable : un filet que personne ne peut décrocher. C'est
 * la même faute que « Afficher la barre latérale », dont le seul contrôle avait
 * disparu avec elle — sauf qu'ici ce qui reste hors de portée, ce sont des
 * commandes.
 *
 * ⚠ ELLE MONTRE CE QU'ELLE NE PEUT PAS RENDRE, AVANT LE CLIC. Si un
 * remboursement Square est parti, l'argent est chez le client : remettre la
 * commande en place ne le rappelle pas. La ligne le dit dans la LISTE, le
 * dossier le redit, et le compte rendu de restauration le redit encore. Trois
 * fois, parce qu'une seule se rate.
 *
 * ⚠ DEUX DROITS. Lire demande `orders:view` — interdire la lecture empêcherait
 * de CONSTATER qu'une commande a été supprimée. Remettre et purger demandent
 * `orders:delete` : remettre est le geste inverse de supprimer, et purger est
 * plus définitif que supprimer.
 *
 * ⚠ LA PURGE EST LE SEUL GESTE QUI EFFACE POUR DE BON — y compris les photos
 * des demandes de retour, gardées exprès jusque-là. Elle se confirme en deux
 * temps, comme la suppression d'un compte.
 *
 * ⚠ AUCUNE PURGE AUTOMATIQUE, NULLE PART. Un filet qui se vide seul au bout de
 * N jours aura disparu le jour où on lève enfin les yeux.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, JS_TUILES, CSS_JOUR, ICO, TETE, LIEU } = require('./socle.js');

/* La langue du poste, resolue A LA GENERATION : la page naît dans la bonne
   langue. ⚠⚠ On ne traduit QUE ce qui se lit — jamais un numero de commande ni
   un nom de client (voir src/langue/corbeille.js). */
const T = require('../langue').tr('corbeille');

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
/* Aucune glissiere (2026-10-12) : les listes se paginent (data-pages, JS_PAGES du socle). */
.corps{flex:1 1 auto;min-height:0;padding:.8rem 1.05rem;overflow:hidden;
  display:flex;flex-direction:column;gap:.7rem}
.barreoutils{flex:0 0 auto;display:flex;gap:.5rem;align-items:center;flex-wrap:wrap}
.barreoutils .droite{margin-left:auto;display:flex;gap:.5rem;align-items:center;
  font-size:.78rem;color:var(--tx2)}
input,button{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.3rem .55rem}
input[type=search]{min-width:220px}
button{cursor:pointer}
input:focus,button:focus{outline:none;border-color:var(--or)}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.4;cursor:default}
button.mini{padding:.12rem .42rem;font-size:.74rem}
button.prim{border-color:rgba(74,222,128,.45);color:var(--tx-ok2)}
button.danger{border-color:rgba(239,68,68,.5);color:var(--tx-err2)}
/* ══ LA REFONTE DE L INVENTAIRE, APPLIQUEE A LA CORBEILLE (2026-09-25) ══════
   Tuiles aux mesures communes (le chiffre en grand, plus de capitales), barre
   a loupe sur une ligne, ligne riche aux initiales du client ; les pieces
   gardees en pastilles a point. Crochets gardes : #cb-q, data-ouvrir,
   data-remettre, data-purger, tr[data-dossier]. */
.tuiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.6rem}
.tuile{background:var(--f-carte);border:1px solid var(--v07);min-width:0}
.tuile .val.att{color:var(--tx-att)}
.tuile .sub{font-size:.72rem;color:var(--tx3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pieces{display:flex;flex-wrap:wrap;gap:.3rem}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;
  padding:.6rem .75rem}
.carte h2{margin:0 0 .5rem;font-size:.72rem;text-transform:uppercase;
  letter-spacing:.07em;color:var(--tx2);font-weight:700}
table{width:100%;border-collapse:collapse;font-size:.86rem}
thead th{text-align:left;padding:.24rem .4rem;font-size:.6875rem;text-transform:uppercase;
  letter-spacing:.06em;color:var(--tx2);font-weight:700;border-bottom:1px solid var(--v10)}
tbody td{padding:.34rem .4rem;border-top:1px solid var(--v055);vertical-align:middle}
tbody tr:hover td{background:var(--v04)}
.num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.fin{width:1%;white-space:nowrap;text-align:right}
.fin .b + .b{margin-left:.45rem}
.dt{font-size:.72rem;color:var(--tx2)}
.pill{display:inline-block;padding:.04rem .42rem;border-radius:99px;font-size:.6875rem;
  border:1px solid var(--v16);color:var(--tx2);white-space:nowrap}
.pill.att{border-color:rgba(251,191,36,.45);color:var(--tx-att)}
.pill.bon{border-color:rgba(74,222,128,.4);color:var(--tx-ok2)}
.pieces{display:flex;gap:.3rem;flex-wrap:wrap}
.fiche{background:var(--f-carte2);border:1px solid var(--v10);border-radius:11px;
  padding:.7rem .85rem;display:flex;flex-direction:column;gap:.5rem}
.fiche .lgn{display:flex;gap:.6rem;font-size:.84rem}
.fiche .lgn .k{flex:0 0 11rem;color:var(--tx2);font-size:.78rem}
.avis{border-radius:9px;padding:.5rem .7rem;font-size:.82rem;
  border:1px solid rgba(251,191,36,.45);background:rgba(251,191,36,.08);color:var(--tx-att)}
.avis.mal{border-color:rgba(239,68,68,.5);background:rgba(239,68,68,.08);color:var(--tx-err2)}
.vide{padding:1.6rem .6rem;text-align:center;color:var(--tx2);font-size:.84rem}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;
  padding:.5rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-att)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
/* La fiche et le contenu du dossier, cote a cote (2026-10-04). */
.duo{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:.7rem;align-items:stretch}
.duo > .fiche,.duo > .carte{margin:0}
.pieces{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.4rem}
.pieces .pc{display:flex;justify-content:space-between;align-items:center;gap:.6rem;padding:.42rem .65rem;
  border:1px solid var(--v07);border-radius:8px;background:var(--v03);font-size:.8rem}
.pieces .pc strong{font-variant-numeric:tabular-nums}
`;

/** Page complète de la fenêtre native « Corbeille des commandes ». */
function pageCorbeille() {
  return `${TETE()}
<title>${T("Corbeille des commandes — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.corbeille}</span><h1>${T("Corbeille des commandes")}</h1>
  <span class="sous" id="sous"></span></div>
<div class="corps" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}${JS_TUILES('corbeille')}
  var msg = document.getElementById('msg');
  var corps = document.getElementById('corps');
  var sous = document.getElementById('sous');

  var D = null;          // la liste
  var FICHE = null;      // le dossier ouvert, ou null
  var Q = '';
  var ARME = '';         // id du dossier dont la PURGE est armee

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }

  /* ⚠ LE MONTANT ET LA DATE PASSENT PAR LES PIECES COMMUNES (szArgent, LIEU) :
     en anglais il faut << $12.50 >> et non << 12,50 $ >>. */
  function argent(n){ return szArgent(n); }
  function quand(iso){
    if (!iso) return '—';
    try { return new Date(iso).toLocaleString('${LIEU()}', { dateStyle: 'medium', timeStyle: 'short' }); }
    catch (e) { return String(iso); }
  }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne permet pas ce geste sur la corbeille.")}',
    introuvable:        '${T("Ce dossier n’est plus dans la corbeille.")}',
    deja_presente:      '${T("Cette commande existe déjà : elle a été recréée depuis la suppression.")}',
    indisponible:       '${T("L’administration n’est pas encore chargée dans la fenêtre principale.")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    echec:              '${T("L’opération a échoué.")}'
  };
  function expliquer(r){
    var m = r && r.motif;
    return MOTIFS[m] || ('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + esc(m || '?') + '.');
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

  /* ══ LES GESTES GROUPÉS (2026-10-29, sa demande : cases toujours visibles) ══
     Remettre en place et purger plusieurs dossiers d un coup. Chaque dossier passe par le MEME geste
     du site que les boutons de sa ligne (commandes:corbeille:restaurer, commandes:corbeille:purger),
     un a la fois — le site revérifie orders:delete pour chacun.
     ⚠ Remettre ne prend pas un dossier dont la commande a été RECRÉÉE (même règle que la ligne).
     ⚠ Un remboursement Square déjà parti ne revient pas : la confirmation compte ces dossiers AVANT
     le clic, et le compte rendu les redit après. */
  var CK = szCoches({
    zone: corps, barre: 'k-barre',
    lignes: function(){ return D ? filtres() : []; },
    contexte: function(){ return Q; },   // une autre recherche vide la sélection
    id: function(d){ return d.id; },
    nom: function(d){ return (d.orderNumber || d.orderId || d.id) + (d.client ? ' — ' + d.client : ''); },
    fiche: function(d){ return Object.assign({}, d); },
    compte: ['${T("{0} dossier sélectionné")}', '${T("{0} dossiers sélectionnés")}'],
    actions: [
      { cle: 'remettre', libelle: '${T("Remettre")}', prim: true, cache: function(){ return !(D && D.peutRestaurer); },
        pour: function(f){ return !f.dejaPresente; } },
      { cle: 'purger', libelle: '${T("Purger")}', danger: true, cache: function(){ return !(D && D.peutRestaurer); } }
    ],
    geste: function(cle, ids, tous){ return lotGeste(cle, ids, tous); }
  });
  function lotOn(){ return !!(D && D.peutRestaurer); }
  function lotFiche(id){ return CK.fiches()[id] || {}; }
  function lotNom(id){ var f = lotFiche(id); return (f.orderNumber || f.orderId || id) + (f.client ? ' — ' + f.client : ''); }
  function lotEcartes(ids, tous){
    var n = tous.length - ids.length;
    return n ? ' ' + szPl(n, '${T("{0} autre dossier sélectionné ne s’y prête pas (commande recréée depuis) : il ne change pas.")}', '${T("{0} autres dossiers sélectionnés ne s’y prêtent pas (commandes recréées depuis) : ils ne changent pas.")}').split('{0}').join(n) : '';
  }
  function lotGeste(cle, ids, tous){
    if (!ids.length) return;
    var n = ids.length;
    var details = ids.slice(0, 8).map(function(id){ var f = lotFiche(id);
      return [f.orderNumber || f.orderId || id, (f.client || '—') + ' · ' + argent(f.total)]; });
    if (cle === 'remettre') {
      var sq = ids.filter(function(id){ return lotFiche(id).squareRembourse; }).length;
      var vus = 0;
      return szConfirmer({ prudent: true, titre: '${T("Remettre les commandes en place")}',
        texte: szPl(n, '${T("{0} commande revient dans la liste des commandes, avec ses factures, ses crédits et son stock.")}', '${T("{0} commandes reviennent dans la liste des commandes, avec leurs factures, leurs crédits et leur stock.")}').split('{0}').join(n)
          + (sq ? ' ' + szPl(sq, '${T("{0} de ces commandes a un remboursement Square déjà parti : cet argent est chez le client et ne revient pas.")}', '${T("{0} de ces commandes ont un remboursement Square déjà parti : cet argent est chez le client et ne revient pas.")}').split('{0}').join(sq) : '')
          + lotEcartes(ids, tous),
        details: details,
        oui: szPl(n, '${T("Remettre {0} commande")}', '${T("Remettre {0} commandes")}').split('{0}').join(n) }).then(function(oui){
        if (!oui) return;
        ARME = '';
        return szLotDerouler({ titre: '${T("Remise en place")}', ids: ids, nom: lotNom, motif: function(r){ return expliquer(r); },
          faire: function(id){ return appeler('commandes:corbeille:restaurer', [id]).then(function(r){
            if (r && r.ok && r.rapport && (r.rapport.manque || []).some(function(x){ return x.quoi === 'square'; })) vus++;
            return r; }); },
          fait: function(k){ return szPl(k, '${T("{0} commande remise en place.")}', '${T("{0} commandes remises en place.")}').split('{0}').join(k); } })
          .then(function(){
            /* Le compte rendu redit ce qui ne revient pas : une restauration silencieuse laisserait croire
               que l argent de Square est rentré avec le reste. */
            if (vus) dire(szPl(vus, '${T("{0} commande remise en place avait un remboursement Square déjà parti : cet argent ne revient pas.")}', '${T("{0} commandes remises en place avaient un remboursement Square déjà parti : cet argent ne revient pas.")}').split('{0}').join(vus), 'att');
            FICHE = null; CK.vider(); charger();
          });
      });
    }
    /* ⚠ LA PURGE : la même boîte que la purge d un dossier (danger), qui nomme la perte des photos. */
    return szConfirmer({ danger: true, titre: '${T("Purger les dossiers")}',
      texte: szPl(n, '${T("{0} dossier de commande et les photos de ses demandes de retour seront effacés définitivement. Cette commande ne pourra plus être remise en place. Cette action est irréversible.")}', '${T("{0} dossiers de commande et les photos de leurs demandes de retour seront effacés définitivement. Ces commandes ne pourront plus être remises en place. Cette action est irréversible.")}').split('{0}').join(n),
      details: details,
      oui: szPl(n, '${T("Purger {0} dossier")}', '${T("Purger {0} dossiers")}').split('{0}').join(n) }).then(function(oui){
      if (!oui) return;
      ARME = '';
      var photos = 0;
      return szLotDerouler({ titre: '${T("Purge des dossiers")}', ids: ids, nom: lotNom, motif: function(r){ return expliquer(r); },
        faire: function(id){ return appeler('commandes:corbeille:purger', [id]).then(function(r){
          if (r && r.ok && r.photos) photos += r.photos;
          return r; }); },
        fait: function(k){ return szPl(k, '${T("{0} dossier purgé.")}', '${T("{0} dossiers purgés.")}').split('{0}').join(k)
          + (photos ? ' ' + szPl(photos, '${T("{0} photo effacée.")}', '${T("{0} photos effacées.")}').split('{0}').join(photos) : ''); } })
        .then(function(){ CK.vider(); charger(); });
    });
  }

  function initiales(nom){
    var m = String(nom || '').trim().split(' ').filter(Boolean);
    if (!m.length || m[0] === '—') return '?';
    return ((m[0][0] || '') + (m.length > 1 ? (m[m.length - 1][0] || '') : '')).toUpperCase();
  }
  function filtres(){
    var q = Q.trim().toLowerCase();
    var l = (D && D.dossiers) || [];
    if (!q) return l;
    return l.filter(function(d){
      return (String(d.orderNumber || '') + ' ' + String(d.client || '') + ' '
            + String(d.parNom || '') + ' ' + String(d.motif || '')).toLowerCase().indexOf(q) !== -1;
    });
  }

  /* Les pastilles de pieces : on ne montre que ce qui EXISTE. Une rangee de
     zeros ne dit rien et se cesse d etre lue. */
  function pieces(p){
    p = p || {};
    var out = [];
    /* Deux formes ENTIERES a chaque fois : un << s >> colle a part ne se
       traduit pas. */
    if (p.factures)       out.push(p.factures + (p.factures > 1 ? '${T(" factures")}' : '${T(" facture")}'));
    if (p.remboursements) out.push(p.remboursements + (p.remboursements > 1 ? '${T(" remboursements")}' : '${T(" remboursement")}'));
    if (p.credits)        out.push(p.credits + (p.credits > 1 ? '${T(" crédits")}' : '${T(" crédit")}'));
    if (p.retours)        out.push(p.retours + (p.retours > 1 ? '${T(" retours")}' : '${T(" retour")}'));
    if (p.billets)        out.push(p.billets + (p.billets > 1 ? '${T(" billets")}' : '${T(" billet")}'));
    if (p.lignesStock)    out.push(p.lignesStock + (p.lignesStock > 1 ? '${T(" variantes")}' : '${T(" variante")}'));
    if (!out.length) return '<span class="dt">${T("la commande seule")}</span>';
    return '<span class="pieces">' + out.map(function(x){
      return '<span class="rf-pill">' + esc(x) + '</span>'; }).join('') + '</span>';
  }

  function vueListe(){
    var l = (D && D.dossiers) || [];
    var rows = filtres();
    if (sous) sous.textContent = D && D.peutRestaurer ? '' : '${T("consultation seulement")}';

    var sq = l.filter(function(d){ return d.squareRembourse; }).length;
    /* ⚠ szTuiles(...) ENVELOPPE, il ne remplace rien : le bandeau est ecrit tel
       quel, la piece commune y ajoute le bouton de repli et l etat retenu pour
       ce poste. Voir JS_TUILES dans socle.js. */
    var h = szTuiles('<div class="tuiles">'
      + '<div class="tuile"><div class="lbl">${T("Dossiers conservés")}</div><div class="val">' + l.length + '</div>'
      + '<div class="sub">${T("aucune purge automatique")}</div></div>'
      + '<div class="tuile"><div class="lbl">${T("Valeur des commandes")}</div><div class="val">'
      + argent(l.reduce(function(s, d){ return s + (d.total || 0); }, 0)) + '</div>'
      + '<div class="sub">${T("telles qu’elles étaient")}</div></div>'
      + '<div class="tuile"><div class="lbl">${T("Remboursement déjà parti")}</div><div class="val'
      + (sq ? ' att' : '') + '">' + sq + '</div>'
      + '<div class="sub">${T("ne revient pas à la restauration")}</div></div>'
      + '</div>');

    h += '<div class="carte"><div class="rf-tb">'
      + '<label class="rf-rch" style="max-width:none">${ICO.loupe}<input aria-label="${T("Numéro, client, qui a supprimé")}" type="search" id="cb-q" placeholder="${T("Numéro, client, qui a supprimé…")}" value="' + esc(Q) + '"></label>'
      + '<span class="rf-droite"><span class="dt">' + rows.length
      + (rows.length > 1 ? '${T(" dossiers")}' : '${T(" dossier")}') + '</span></span></div></div>';

    // La liste en PAGES mesurees, jamais de glissiere (JS_PAGES du socle, 2026-10-12).
    h += '<div class="carte sz-pagee"><h2>${T("Commandes supprimées")}</h2>' + (lotOn() ? CK.barre() : '');
    if (!rows.length) {
      h += '<div class="vide">' + (Q ? '${T("Rien ne correspond.")}'
        : '${T("Aucune commande supprimée. C’est la bonne nouvelle — la corbeille existe pour le jour où ça arrive.")}') + '</div>';
    } else {
      h += '<div data-pages="corbeille"><table><thead><tr>' + (lotOn() ? CK.th() : '') + '<th>${T("Client et commande")}</th>'
        + '<th class="num">${T("Total")}</th><th>${T("Supprimée")}</th>'
        + '<th>${T("Ce qui est gardé")}</th><th></th></tr></thead><tbody>'
        + rows.map(function(d){
            return '<tr data-dossier="' + esc(d.id) + '" class="' + CK.classe(d) + '">'
              + (lotOn() ? CK.td(d) : '')
              + '<td><div class="rf-prod"><span class="rf-av" aria-hidden="true">' + esc(initiales(d.client)) + '</span>'
              + '<div style="min-width:0"><div class="rf-nom">' + esc(d.client || '—')
              + (d.dejaPresente ? ' <span class="rf-pill vert">${T("recréée")}</span>' : '')
              + (d.squareRembourse ? ' <span class="rf-pill ambre">${T("remboursée")}</span>' : '') + '</div>'
              + '<div class="rf-sous"><span class="rf-code">' + esc(d.orderNumber || d.orderId) + '</span></div></div></div></td>'
              + '<td class="num"><span class="rf-mont">' + argent(d.total) + '</span></td>'
              + '<td><div style="white-space:nowrap">' + esc(quand(d.supprimeeLe)) + '</div>'
              + '<div class="rf-sous">${T("par ")}' + esc(d.parNom || '—') + '</div></td>'
              + '<td>' + pieces(d.pieces) + '</td>'
              + '<td class="fin">'
              + '<button class="mini b" data-ouvrir="' + esc(d.id) + '">${T("Ouvrir")}</button>'
              + (D.peutRestaurer && !d.dejaPresente
                  ? '<button class="mini prim b" data-remettre="' + esc(d.id) + '">${T("Remettre")}</button>' : '')
              + (D.peutRestaurer
                  ? '<button class="mini danger b" data-purger="' + esc(d.id) + '">${T("Purger")}</button>' : '')
              + '</td></tr>';
          }).join('')
        + '</tbody></table></div>';
    }
    h += '</div>';

    if (!D.peutRestaurer) {
      h += '<div class="avis">${T("Votre rôle vous laisse consulter la corbeille, mais pas remettre une commande en place ni purger un dossier.")}</div>';
    }
    corps.innerHTML = h;
    CK.apres();
    lierListe();
  }

  function vueFiche(){
    var d = FICHE.dossier || {};
    var c = d.commande || {};
    var h = '<div class="barreoutils">'
      + '<button class="mini" id="cb-retour">${T("← Retour à la liste")}</button>'
      + '<div class="droite">'
      + (FICHE.peutRestaurer && !FICHE.dejaPresente
          ? '<button class="mini prim" data-remettre="' + esc(d.id) + '">${T("Remettre cette commande en place")}</button>' : '')
      + '</div></div>';

    if (FICHE.dejaPresente) {
      h += '<div class="avis">${T("Une commande portant ce numéro existe déjà : elle a été recréée depuis. Ce dossier ne peut plus être remis en place — il ne reste qu’à le consulter ou à le purger.")}</div>';
    }
    /* ⚠ L AVERTISSEMENT SUR L ARGENT EST AU-DESSUS DU BOUTON, pas en dessous.
       Une mise en garde qu on lit apres avoir cliqué n est pas une mise en garde. */
    if (d.square && d.square.etat === 'initie') {
      h += '<div class="avis mal">${T("Un remboursement Square de ")}' + argent(d.square.montant)
        + '${T(" est parti au moment de la suppression. L’argent est chez le client : remettre la commande en place ne le rappellera pas.")}</div>';
    }

    /* ⚠ LA FICHE ET LE CONTENU DU DOSSIER COTE A COTE (2026-10-04) : empiles,
       ils faisaient defiler la fenetre de 135 px (sonde des formulaires). */
    h += '<div class="duo"><div class="fiche">'
      + '<div class="lgn"><span class="k">${T("Commande")}</span><strong>' + esc(d.orderNumber || d.orderId) + '</strong></div>'
      + '<div class="lgn"><span class="k">${T("Client")}</span><span>'
      + esc([(c.shipping || {}).firstName, (c.shipping || {}).lastName].filter(Boolean).join(' ') || '—')
      + ' <span class="dt">' + esc((c.shipping || {}).email || '') + '</span></span></div>'
      + '<div class="lgn"><span class="k">${T("Total")}</span><span>' + argent(c.total) + '</span></div>'
      + '<div class="lgn"><span class="k">${T("Passée le")}</span><span class="dt">' + esc(quand(c.createdAt)) + '</span></div>'
      + '<div class="lgn"><span class="k">${T("Supprimée le")}</span><span class="dt">' + esc(quand(d.supprimeeLe)) + '</span></div>'
      + '<div class="lgn"><span class="k">${T("Supprimée par")}</span><span class="dt">'
      + esc(d.parNom || d.parCourriel || '—') + '</span></div>'
      + (d.motif ? '<div class="lgn"><span class="k">${T("Motif")}</span><span>' + esc(d.motif) + '</span></div>' : '')
      + '</div>';

    /* CE QUI EST AU DOSSIER — la liste exacte de ce qui reviendra. */
    h += '<div class="carte"><h2>${T("Ce que le dossier conserve")}</h2><div class="pieces">'
      + lgnPiece('${T("Articles de la commande")}', (c.items || []).length)
      + lgnPiece('${T("Factures")}', (d.factures || []).length)
      + lgnPiece('${T("Remboursements")}', (d.remboursements || []).length)
      + lgnPiece('${T("Crédits nés d’un remboursement")}', (d.creditsNes || []).length)
      + lgnPiece('${T("Crédits dépensés sur cette commande")}', (d.creditsUtilises || []).length)
      + lgnPiece('${T("Billets de messagerie")}', (d.billets || []).length)
      + lgnPiece('${T("Demandes de retour")}', (d.retoursActifs || []).length)
      + lgnPiece('${T("Retours archivés")}', (d.retoursArchives || []).length)
      + lgnPiece('${T("Variantes dont le stock a été rendu")}', (d.stock || []).length)
      + '</div></div></div>';

    // Le stock rendu prend le reste de la hauteur et se pagine (2026-10-12).
    if ((d.stock || []).length) {
      h += '<div class="carte sz-pagee"><h2>${T("Stock rendu à la suppression")}</h2>'
        + '<div class="dt" style="margin-bottom:.4rem">${T("Remettre la commande en place retirera de nouveau ces unités, à partir du stock d’aujourd’hui — une réception faite entre-temps est conservée.")}</div>'
        + '<div data-pages="corbeille-stock"><table><thead><tr><th>${T("Variante")}</th><th class="num">${T("Unités")}</th></tr></thead><tbody>'
        + d.stock.map(function(m){
            return '<tr><td>' + esc(m.cle) + ' <span class="dt">' + esc(m.productId) + '</span></td>'
              + '<td class="num">' + (m.quantite || 0) + '</td></tr>'; }).join('')
        + '</tbody></table></div></div>';
    }
    corps.innerHTML = h;
    lierFiche();
  }

  function lgnPiece(nom, n){
    if (!n) return '';
    return '<div class="pc"><span>' + esc(nom) + '</span><strong>' + n + '</strong></div>';
  }

  function dessiner(){
    if (FICHE) { vueFiche(); return; }
    if (!D) { corps.innerHTML = '<div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div>'; return; }
    vueListe();
  }

  function lierListe(){
    var q = document.getElementById('cb-q');
    if (q) q.oninput = function(){ Q = q.value; redessinerSansPerdreLaSaisie(); };
  }
  function lierFiche(){
    var b = document.getElementById('cb-retour');
    if (b) b.onclick = function(){ FICHE = null; dessiner(); };
  }

  function redessinerSansPerdreLaSaisie(){
    var q = document.getElementById('cb-q');
    var debut = q ? q.selectionStart : null;
    var fin = q ? q.selectionEnd : null;
    dessiner();
    var q2 = document.getElementById('cb-q');
    if (q2) {
      q2.focus({ preventScroll: true });
      try { if (debut != null) q2.setSelectionRange(debut, fin); } catch (e) {}
    }
  }

  /* ⚠ LE COMPTE RENDU DE RESTAURATION — il dit ce qui est revenu ET ce qui ne
     revient pas. Une restauration silencieuse laisserait croire que l argent de
     Square est rentré avec le reste. */
  function direRestauration(rap){
    var r = rap || {};
    var m = r.remis || {};
    var bouts = [];
    if (m.factures)       bouts.push(m.factures + (m.factures > 1 ? '${T(" factures")}' : '${T(" facture")}'));
    if (m.remboursements) bouts.push(m.remboursements + (m.remboursements > 1 ? '${T(" remboursements")}' : '${T(" remboursement")}'));
    if (m.creditsRecrees) bouts.push(m.creditsRecrees + (m.creditsRecrees > 1 ? '${T(" crédits recréés")}' : '${T(" crédit recréé")}'));
    if (m.creditsRepris)  bouts.push(m.creditsRepris + (m.creditsRepris > 1 ? '${T(" crédits repris")}' : '${T(" crédit repris")}'));
    if (m.billets)        bouts.push(m.billets + (m.billets > 1 ? '${T(" billets")}' : '${T(" billet")}'));
    if (m.retoursActifs)  bouts.push(m.retoursActifs + (m.retoursActifs > 1 ? '${T(" retours")}' : '${T(" retour")}'));
    if (m.stock)          bouts.push(m.stock + (m.stock > 1 ? '${T(" unités reprises")}' : '${T(" unité reprise")}'));

    var t = '${T("Commande ")}' + (r.orderNumber || '') + '${T(" remise en place")}'
      + (bouts.length ? ' — ' + bouts.join(' · ') : '') + '.';
    var sq = (r.manque || []).filter(function(x){ return x.quoi === 'square'; })[0];
    if (sq) {
      /* ⚠ PAS DE PICTOGRAMME DANS CE TEXTE : le bandeau de message est posé en
         texte brut (szDire), et un signe hors de la règle .ic revient en couleur
         au milieu d un parc en noir et blanc — banc-pictogrammes le refuse, à
         raison. La couleur « att » du bandeau porte déjà l alerte. */
      dire(t + '${T(" Le remboursement Square de ")}' + argent(sq.montant)
        + '${T(" ne revient pas : l’argent est chez le client.")}', 'att');
    } else {
      dire(t, 'bon');
    }
  }

  corps.addEventListener('click', function(ev){
    if (CK.clic(ev)) return;   // une case, « tout cocher » ou la barre d actions
    var t = ev.target;
    if (!t || !t.closest) return;

    var bo = t.closest('[data-ouvrir]');
    if (bo) {
      appeler('commandes:corbeille:fiche', [bo.getAttribute('data-ouvrir')]).then(function(r){
        if (!r.ok) { dire(expliquer(r), 'err'); return; }
        FICHE = r; ARME = ''; dessiner();
      });
      return;
    }

    var br = t.closest('[data-remettre]');
    if (br) {
      /* (2026-10-25, audit) Remettre reprend factures, credits et stock d un clic :
         on confirme d abord, comme le Gardien pour le meme genre de geste. */
      var idR = br.getAttribute('data-remettre');
      var dR = ((D && D.dossiers) || []).filter(function(d){ return d.id === idR; })[0];
      szConfirmer({ prudent: true, titre: '${T("Remettre la commande en place")}',
        texte: '${T("La commande revient dans la liste des commandes, avec ses factures, ses crédits et son stock.")}',
        details: dR ? [['${T("Commande")}', dR.orderNumber || dR.orderId || idR], ['${T("Client")}', dR.client || '—'], ['${T("Montant")}', argent(dR.total)]] : [],
        oui: '${T("Remettre en place")}' }).then(function(ok){
        if (!ok) return;
        br.disabled = true;
        dire('${T("Remise en place en cours…")}', 'att');
        appeler('commandes:corbeille:restaurer', [idR]).then(function(r){
          if (!r.ok) { br.disabled = false; dire(expliquer(r), 'err'); return; }
          FICHE = null; ARME = '';
          direRestauration(r.rapport);
          charger();
        });
      });
      return;
    }

    /* ⚠ LA PURGE EN DEUX TEMPS, comme la suppression d un compte : elle emporte
       aussi les PHOTOS des demandes de retour, gardées exprès jusqu ici. */
    var bp = t.closest('[data-purger]');
    if (bp) {
      var id = bp.getAttribute('data-purger');
      if (ARME !== id) {
        var dP = ((D && D.dossiers) || []).filter(function(d){ return d.id === id; })[0];
        szConfirmer({ danger: true, titre: '${T("Purger le dossier")}',
          texte: '${T("Le dossier de la commande")}' + ' « ' + (dP ? (dP.orderNumber || dP.orderId || '') : id) + ' » '
            + '${T("et les photos des demandes de retour seront effacés définitivement. Cette commande ne pourra plus être remise en place. Cette action est irréversible.")}',
          details: dP ? [['${T("Client")}', dP.client || '—'], ['${T("Montant")}', argent(dP.total)]] : [],
          oui: '${T("Purger le dossier")}' }).then(function(ok){ if (ok) purger(id); });
        return;
      }
      purger(id);
      return;
    }

    if (t.closest('button, input, select, label')) return;
    if (ARME) { ARME = ''; dessiner(); }
  });

  /* ⚠ (2026-10-25, audit) LA PURGE NE REJOUE PLUS LE CLIC sur le bouton d origine :
     si la liste avait ete redessinee pendant la boite, << bp.click() >> tombait sur
     un noeud detache — rien ne partait et ARME restait arme. Apres la confirmation,
     on appelle la purge directement ; le bouton, s il existe encore, est retrouve. */
  function purger(id){
    ARME = '';
    var bp = null;
    Array.prototype.forEach.call(corps.querySelectorAll('[data-purger]'), function(x){
      if (x.getAttribute('data-purger') === id) bp = x;
    });
    if (bp) bp.disabled = true;
    appeler('commandes:corbeille:purger', [id]).then(function(r){
      if (!r.ok) { if (bp) bp.disabled = false; dire(expliquer(r), 'err'); return; }
      dire('${T("Dossier purgé")}'
        + (r.photos ? (' — ' + r.photos + (r.photos > 1 ? '${T(" photos effacées")}' : '${T(" photo effacée")}')) : '')
        + '.', 'bon');
      charger();
    });
  }

  function charger(){
    appeler('commandes:corbeille:liste', []).then(function(r){
      if (!r || !r.ok) { vide('${T("Corbeille indisponible")}', expliquer(r)); return; }
      D = r;
      dessiner();
    });
  }

  window.szActualiser = function(){
    var q = document.getElementById('cb-q');
    if (q && document.activeElement === q && q.value) return;
    if (ARME) return;
    if (FICHE) return;
    charger();
  };
  window.szRevenir = function(){ FICHE = null; charger(); };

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
      if (ARME) { ARME = ''; dessiner(); return; }
      if (FICHE) { FICHE = null; dessiner(); return; }
      P.fermer();
    }
  });

  charger();
})();
</script>
</body></html>`;
}

module.exports = { pageCorbeille };
