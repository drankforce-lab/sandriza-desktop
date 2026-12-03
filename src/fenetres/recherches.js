'use strict';

/*
 * FENÊTRE « RECHERCHES SANS RÉSULTAT » — NATIVE (1.73.0, palier 4)
 * =============================================================================
 * Ce que les clientes ont cherché dans la boutique sans rien trouver. Deux
 * séries, deux durées : le DÉTAIL des 30 derniers jours (avec le nombre de
 * fois et la dernière date) et l'ARCHIVE par mois, conservée 5 ans — la seule
 * qui dise « cette demande revient chaque automne » plutôt que « quelqu'un a
 * cherché ça une fois ».
 *
 * ⚠ CHAQUE LIGNE EST UNE VENTE MANQUÉE, ou un mot que la boutique n'emploie
 * pas alors que les clientes l'emploient. C'est une liste de courses, pas un
 * tableau de bord : elle reste volontairement dépouillée.
 *
 * ⚠ VIDER N'EFFACE QUE LE DÉTAIL : l'archive reste, et ce qui reviendra sera
 * réenregistré. La confirmation le dit.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, JS_TUILES, CSS_JOUR, ICO, TETE, LIEU } = require('./socle.js');

/* La langue du poste, resolue A LA GENERATION : la page naît dans la bonne
   langue. ⚠⚠⚠ On ne traduit QUE ce qui se lit — jamais une requete, qui est le
   mot tape par une cliente (voir src/langue/recherches.js). */
const T = require('../langue').tr('recherches');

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
/* Aucune glissiere (2026-10-12) : la liste se pagine (data-pages, JS_PAGES du socle).
   L archive dessous reste entiere : le coeur la plafonne a 30 mots. */
.corps{flex:1 1 auto;min-height:0;padding:.8rem 1.05rem;overflow:hidden;
  display:flex;flex-direction:column;gap:.7rem}
.barreoutils{flex:0 0 auto;display:flex;gap:.5rem;align-items:center;flex-wrap:wrap}
.barreoutils .droite{margin-left:auto;display:flex;gap:.5rem;align-items:center;
  font-size:.78rem;color:var(--tx2)}
input,button{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.3rem .55rem}
input[type=search]{min-width:200px}
button{cursor:pointer}
input:focus,button:focus{outline:none;border-color:var(--or)}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.4;cursor:default}
button.mini{padding:.12rem .42rem;font-size:.74rem}
button.danger{border-color:rgba(239,68,68,.5);color:var(--tx-err2)}
.tuiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.5rem}
.tuile{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;padding:.5rem .65rem}
.tuile .lbl{font-size:.6875rem;text-transform:uppercase;letter-spacing:.06em;color:var(--tx2)}
.tuile .val{font-size:.95rem;font-weight:800;margin-top:.1rem}
.tuile .sub{font-size:.6875rem;color:var(--tx2);margin-top:.1rem}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;
  padding:.6rem .75rem}
.carte h2{margin:0 0 .5rem;font-size:.72rem;text-transform:uppercase;
  letter-spacing:.07em;color:var(--tx2);font-weight:700}
table{width:100%;border-collapse:collapse;font-size:.86rem}
thead th{text-align:left;padding:.24rem .4rem;font-size:.6875rem;text-transform:uppercase;
  letter-spacing:.06em;color:var(--tx2);font-weight:700;border-bottom:1px solid var(--v10)}
tbody td{padding:.3rem .4rem;border-top:1px solid var(--v055);vertical-align:middle}
tbody tr:hover td{background:var(--v04)}
.num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.fin{width:1%;white-space:nowrap;text-align:right}
.dt{font-size:.72rem;color:var(--tx2)}
/* ── La refonte de l Inventaire (2026-09-25) : la jauge de frequence, comme
   la jauge de stock de l Inventaire — la plus cherchee remplit la barre. ── */
.tuile .sub{font-size:.72rem;color:var(--tx3)}
.rf-tb .rf-jet.danger{color:var(--tx-err2);border-color:rgba(239,68,68,.5)}
.jaugef{height:5px;border-radius:3px;background:var(--v10);margin-top:.35rem;max-width:14rem;overflow:hidden}
.jaugef i{display:block;height:100%;border-radius:3px;background:rgba(var(--or-rgb),.7)}
.mot{display:inline-flex;align-items:center;gap:.35rem;padding:.16rem .6rem;
  border:1px solid var(--v14);border-radius:99px;font-size:.82rem;margin:.15rem}
.mot strong{font-variant-numeric:tabular-nums;color:var(--tx-or)}
.vide{padding:1.4rem .6rem;text-align:center;color:var(--tx2);font-size:.84rem}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;
  padding:.5rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-att)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
/* Refaite (2026-10-15, lot E) : un rang par requete, le nombre de fois en grand. */
.rs-rang{grid-template-columns:minmax(0,1fr) 10rem 3.5rem;min-height:3.9rem}
.rs-fois{flex:0 0 auto;min-width:2.6rem;height:2.6rem;padding:0 .5rem;border-radius:11px;background:var(--f-pill);color:var(--tx);
  display:flex;align-items:center;justify-content:center;font-size:1rem;font-weight:750;font-variant-numeric:tabular-nums}
.rs-rang .qui .tx{flex:1 1 auto}
.rs-rang .jaugef{width:100%;max-width:18rem;margin-top:.3rem}
/* LES CASES A COCHER (2026-10-29, gestes groupes) : la liste est faite de rangs, pas d un tableau — la case
   du socle (szCoches) y est posee dans un span, et le rang coche se repere par :has. */
.rs-rang{grid-template-columns:auto minmax(0,1fr) 12.5rem 9.5rem 3.5rem}
.rs-dates{display:grid;grid-template-columns:auto 1fr;column-gap:.45rem;row-gap:.1rem;align-items:baseline;font-size:.76rem;min-width:0}
.rs-dates .k{color:var(--tx3,var(--tx2));font-size:.68rem;text-transform:uppercase;letter-spacing:.04em}
.rs-dates b{font-weight:600}
.rs-rec{display:flex;flex-direction:column;gap:.15rem;align-items:flex-start;font-size:.74rem}
/* La tête : le titre seul à gauche, les gestes en boutons sobres à droite (sa capture : « améliore aussi ici »). */
.ls-tete .ls-titre b{font-size:1rem}
.ls-tete #rs-vers-journaux,.ls-tete #rs-vider{height:2rem;padding:0 .8rem;border-radius:9px;font-size:.8rem}
.ls-tete #rs-vider{background:transparent;border-color:transparent;color:var(--tx-err)}
.ls-tete #rs-vider:hover{background:rgba(220,38,38,.08)}
span.szk-c{display:inline-flex;align-items:center;justify-content:center;width:1.4rem;cursor:pointer}
.szk-c input[type=checkbox]{padding:0;border-radius:3px}
.ls-tete span.szk-c{margin-right:.35rem}
.ls-rang:has(input[data-szk]:checked){background:rgba(var(--or-rgb),.10);border-color:rgba(var(--or-rgb),.45)}
`;

/** Page complète de la fenêtre native « Recherches sans résultat ». */
function pageRecherches() {
  return `${TETE()}
<title>${T("Recherches sans résultat — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.loupe}</span><h1>${T("Recherches sans résultat")}</h1>
  <span class="sous" id="sous"></span></div>
<div class="corps" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}${JS_TUILES('recherches')}
  var msg = document.getElementById('msg');
  var corps = document.getElementById('corps');
  var sous = document.getElementById('sous');

  var D = null;
  var Q = '';
  var ARME = false;

  /* « janv. 2026 → août 2026 » plutot que « 2026-01 → 2026-08 » (2026-09-29).
     Chaque morceau AAAA-MM devient un mois lisible ; le reste passe tel quel. */
  function etendueLisible(t){
    return String(t || '').split(' ').map(function(m){
      if (m.length === 7 && m.charAt(4) === '-' && +m.slice(0, 4) > 1900) {
        try { return new Date(+m.slice(0, 4), +m.slice(5, 7) - 1, 1).toLocaleDateString('${LIEU()}', { month: 'short', year: 'numeric' }); }
        catch (e) { return m; }
      }
      return m;
    }).join(' ');
  }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  /* Le bandeau de message : une seule regle, dans le socle (szDire) —
     tout verdict s efface seul apres cinq secondes, sauf ce qui se termine
     par des points de suspension, qui annonce un travail en cours. */
  function dire(t, cl, ci){ szDire(t, cl, ci); }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne donne pas accès à ces statistiques.")}',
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

  /* ══ LES GESTES GROUPES (2026-10-29, sa demande : cases toujours visibles) ══
     Retirer (requetes traitees) et exporter. Chaque requete passe par le MEME geste du site que la croix
     de son rang (recherches:retirer), une a la fois. « Vider le detail » reste a part : il vide TOUT.
     ⚠ L identifiant d une case est la requete ENCODEE (encodeURIComponent) : une requete tapee par un
     client peut porter un guillemet ou une barre oblique inverse, qui casseraient le selecteur des cases. */
  function lotVues(L){
    var V = L.filter(function(x){
      var c = corps.querySelector('[data-szk="' + encodeURIComponent(x.q) + '"]');
      var l = c && c.closest('.ls-rang');
      return !!(l && l.getClientRects().length);
    });
    return V.length ? V : L;
  }
  var CK = szCoches({
    zone: corps, barre: 'k-barre',
    lignes: function(){ return D ? lotVues(filtrees()) : []; },   // « tout cocher » = la page affichee
    contexte: function(){ return Q; },                             // une autre recherche vide la selection
    id: function(x){ return encodeURIComponent(x.q); },
    nom: function(x){ return x.q; },
    fiche: function(x){ return Object.assign({}, x); },
    compte: ['${T("{0} requête sélectionnée")}', '${T("{0} requêtes sélectionnées")}'],
    actions: [
      { cle: 'retirer', libelle: '${T("Retirer")}', cache: function(){ return !(D && D.peutModifier); } },
      { cle: 'csv', libelle: '${T("Exporter (CSV)")}' }
    ],
    geste: function(cle, ids, tous){ return lotGeste(cle, ids, tous); }
  });
  function lotCase(x){ return CK.td(x).replace('<td', '<span').replace('</td>', '</span>'); }
  function lotFiche(id){ return CK.fiches()[id] || {}; }
  function lotQ(id){ var f = lotFiche(id); if (f.q != null) return String(f.q); try { return decodeURIComponent(id); } catch (e) { return id; } }
  function lotGeste(cle, ids, tous){
    if (!ids.length) return;
    if (cle === 'csv') {
      var csv = szCSV(['${T("Requête")}', '${T("Fois")}', '${T("Dernière fois")}'],
        tous.map(function(id){ var f = lotFiche(id); return [lotQ(id), Number(f.fois) || 0, f.derniere || '']; }));
      return szExporter('recherches-selection-' + new Date().toISOString().slice(0, 10) + '.csv', csv,
        szPl(tous.length, '${T("{0} requête exportée")}', '${T("{0} requêtes exportées")}').split('{0}').join(tous.length));
    }
    var n = ids.length;
    return szConfirmer({ prudent: true, titre: '${T("Retirer les requêtes traitées")}',
      texte: szPl(n, '${T("{0} requête sera retirée de la liste, comme traitée. L’archive est conservée.")}', '${T("{0} requêtes seront retirées de la liste, comme traitées. L’archive est conservée.")}').split('{0}').join(n),
      details: ids.slice(0, 8).map(function(id){ var f = lotFiche(id); return [lotQ(id), '${T("{0} fois")}'.split('{0}').join(Number(f.fois) || 0)]; })
        .concat(n > 8 ? [['…', '${T("et {0} autres")}'.split('{0}').join(n - 8)]] : []),
      oui: szPl(n, '${T("Retirer {0} requête")}', '${T("Retirer {0} requêtes")}').split('{0}').join(n) }).then(function(oui){
      if (!oui) return;
      ARME = false;
      return szLotDerouler({ titre: '${T("Retrait des requêtes")}', ids: ids, nom: lotQ, motif: function(r){ return expliquer(r); },
        faire: function(id){ return appeler('recherches:retirer', [lotQ(id)]); },
        fait: function(k){ return szPl(k, '${T("{0} requête retirée de la liste.")}', '${T("{0} requêtes retirées de la liste.")}').split('{0}').join(k); } })
        .then(function(){ CK.vider(); charger(); });
    });
  }

  /* Date ET heure d'un horodatage ISO (« 26 oct. 2026 · 14 h 05 »). */
  function quandH(iso){
    var d = iso ? new Date(iso) : null; if (!d || isNaN(d)) return '';
    return d.toLocaleDateString('${LIEU()}', { day: 'numeric', month: 'short', year: 'numeric' }) + ' · '
      + d.toLocaleTimeString('${LIEU()}', { hour: '2-digit', minute: '2-digit' });
  }
  function filtrees(){
    var q = Q.trim().toLowerCase();
    if (!q) return D.recentes || [];
    return (D.recentes || []).filter(function(x){
      return String(x.q).toLowerCase().indexOf(q) !== -1;
    });
  }

  function dessiner(){
    if (!D) { corps.innerHTML = '<div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div>'; return; }
    var rows = filtrees();
    // La periode se lit dans la tete de la liste (2026-10-15) : plus dans la barre de titre.
    if (sous) sous.textContent = '';

    /* ⚠ szTuiles(...) ENVELOPPE, il ne remplace rien : le bandeau est ecrit tel
       quel, la piece commune y ajoute le bouton de repli et l etat retenu pour
       ce poste. Voir JS_TUILES dans socle.js. */
    var h = szTuiles('<div class="tuiles">'
      + '<div class="tuile"><div class="lbl">${T("Requêtes distinctes")}</div><div class="val">'
      + (D.recentes || []).length + '</div><div class="sub">${T("30 derniers jours")}</div></div>'
      + '<div class="tuile"><div class="lbl">${T("Recherches en tout")}</div><div class="val">'
      + (D.total || 0) + '</div><div class="sub">${T("toutes occurrences")}</div></div>'
      + '<div class="tuile"><div class="lbl">${T("Archive")}</div><div class="val">'
      + (D.archive || []).length + '</div><div class="sub">'
      + (D.etendue ? esc(etendueLisible(D.etendue)) : '${T("aucun mois archivé")}') + '</div></div>'
      + '</div>');

    /* ══ REFAITE (2026-10-15, lot E de la refonte du marketing) : une TETE (ce qu on regarde a gauche,
       recherche et gestes a droite), puis un RANG aere par requete — le nombre de fois en grand, sa
       jauge de frequence dessous. Crochets gardes : #rs-q, #rs-vers-journaux, #rs-vider, data-retirer. */
    h = '<div class="ls-tete">' + CK.th().replace('<th', '<span').replace('</th>', '</span>') + '<div class="ls-titre"><b>${T("Ce qu’on a cherché sans trouver")}</b>'
      + '<span>${T("30 derniers jours")}</span></div><div class="droite">'
      + '<label class="ls-rch">${ICO.loupe}<input aria-label="${T("Chercher dans la liste")}" type="search" id="rs-q" placeholder="${T("Chercher dans la liste…")}" value="' + esc(Q) + '"></label>'
      + '<button class="ed-bt" id="rs-vers-journaux" title="${T("Voir ce journal dans le module Journaux")}">${T("Dans Journaux")}</button>'
      + (D.peutModifier && (D.recentes || []).length
          ? '<button class="ed-bt danger" id="rs-vider">'
            + '${T("Vider le détail")}' + '</button>' : '')
      + '</div></div>' + h;
    var max = rows.reduce(function(m, x){ return Math.max(m, Number(x.fois) || 0); }, 0) || 1;

    // La liste en PAGES mesurees, jamais de glissiere (JS_PAGES du socle, 2026-10-12).
    h += '<div class="ls-liste sz-pagee">' + CK.barre();
    if (!rows.length) {
      h += '<div class="ls-vide">' + (Q ? '${T("Rien ne correspond.")}'
        : '${T("Aucune recherche infructueuse dans les 30 derniers jours.")}') + '</div>';
    } else {
      h += '<div data-pages="recherches">' + rows.map(function(x){
        return '<div data-ctx-ligne class="ls-rang rs-rang' + CK.classe(x) + '">'
          + lotCase(x)
          + '<div class="qui"><span class="rs-fois" aria-hidden="true">' + x.fois + '</span>'
          + '<div class="tx"><b>' + esc(x.q) + '</b>'
          + '<div class="jaugef"><i style="width:' + Math.max(4, Math.round(100 * (Number(x.fois) || 0) / max)) + '%"></i></div></div></div>'
          /* (2026-11-22, sa demande : « les dates et heures visibles, et les récurrences ») */
          + '<div class="rs-dates"><span class="k">${T("Dernière")}</span><b>' + esc(quandH(x.derniereLe) || szQuand(x.derniere) || '—') + '</b>'
          + (x.premiereLe && x.premiereLe !== x.derniereLe ? '<span class="k">${T("Première")}</span><span>' + esc(quandH(x.premiereLe)) + '</span>' : '') + '</div>'
          + '<div class="rs-rec">' + (x.moisVus > 0
              ? '<span class="rf-pill ambre">' + esc(szPl(x.moisVus, '${T("revient : {0} mois")}', '${T("revient : {0} mois")}').split('{0}').join(x.moisVus)) + '</span>'
                + '<span class="dt">' + esc(szPl(x.archiveFois, '${T("{0} fois en archive")}', '${T("{0} fois en archive")}').split('{0}').join(x.archiveFois)) + '</span>'
              : '<span class="dt">${T("nouvelle")}</span>') + '</div>'
          + '<div class="gestes">' + (D.peutModifier
              ? '<button class="mini geste danger" data-retirer="' + esc(x.q)
                + '" title="${T("Traitée — retirer de la liste")}">&#10005;</button>'
              : '') + '</div></div>';
      }).join('') + '</div>';
    }
    h += '</div>';

    /* L ARCHIVE : la seule serie qui dise ce qui REVIENT, saison apres saison.
       Une requete vue une fois n y pese rien ; une demande recurrente ressort. */
    h += '<div class="carte"><h2>${T("Ce qui revient le plus")}'
      + (D.etendue ? ' <span class="dt">${T("· archive conservée 5 ans ·")} ' + esc(etendueLisible(D.etendue)) + '</span>' : '')
      + '</h2>';
    if (!(D.archive || []).length) {
      h += '<div class="vide">${T("L’archive se remplira au fil des mois.")}</div>';
    } else {
      h += '<div>' + D.archive.map(function(a){
        return '<span class="mot">' + esc(a.q) + '<strong>' + a.fois + '</strong></span>';
      }).join('') + '</div>';
    }
    h += '</div>';

    corps.innerHTML = h;
    CK.apres();

    var q = document.getElementById('rs-q');
    /* (2026-10-19, audit — lot VOLUME) TEMPORISEE, 250 ms : chaque frappe redessinait toute la fenetre (le
       journal de 10 000 recherches et l archive de 5 ans) ; on attend que la frappe se pose. */
    if (q) q.oninput = function(){
      Q = q.value;
      clearTimeout(window.__rsMinu);
      window.__rsMinu = setTimeout(redessinerSansPerdreLaSaisie, 250);
    };

    var rvj = document.getElementById('rs-vers-journaux');
    if (rvj) rvj.onclick = function(){ if (P && P.ouvrirJournaux) P.ouvrirJournaux('recherches'); };

    var bv = document.getElementById('rs-vider');
    if (bv) bv.onclick = function(){
      if (!ARME) {
        /* Une phrase ENTIERE dans un seul litteral : coupee en deux, elle se
           traduirait en deux morceaux qui ne se recollent pas. */
        szConfirmer({ danger: true, titre: '${T("Vider le détail des recherches")}',
          texte: '${T("Le détail des recherches des 30 derniers jours sera effacé définitivement. L’archive est conservée et les nouvelles recherches continueront d’être enregistrées. Cette action est irréversible.")}',
          details: [['${T("Requêtes")}', szNombre((D.recentes || []).length, 0)]],
          oui: '${T("Vider le détail")}' }).then(function(ok){ if (ok) { ARME = true; bv.onclick(); } });
        return;
      }
      ARME = false;
      appeler('recherches:vider', []).then(function(r){
        if (!r.ok) { dire(expliquer(r), 'err'); dessiner(); return; }
        /* Deux formes ENTIERES : un fragment recolle ne se traduit pas. */
        dire(r.efface + (r.efface > 1 ? '${T(" requêtes effacées du détail.")}'
                                      : '${T(" requête effacée du détail.")}'), 'bon');
        charger();
      });
    };
  }

  function redessinerSansPerdreLaSaisie(){
    var q = document.getElementById('rs-q');
    var debut = q ? q.selectionStart : null;
    var fin = q ? q.selectionEnd : null;
    dessiner();
    var q2 = document.getElementById('rs-q');
    if (q2) {
      q2.focus({ preventScroll: true });
      try { if (debut != null) q2.setSelectionRange(debut, fin); } catch (e) {}
    }
  }

  corps.addEventListener('click', function(ev){
    if (CK.clic(ev)) return;   // une case, « tout cocher » ou la barre d actions
    var t = ev.target;
    if (!t || !t.closest) return;
    var br = t.closest('[data-retirer]');
    if (br) {
      br.disabled = true;
      appeler('recherches:retirer', [br.getAttribute('data-retirer')]).then(function(r){
        if (!r.ok) { br.disabled = false; dire(expliquer(r), 'err'); return; }
        dire('« ' + (r.q || '') + '${T(" » retirée de la liste.")}', 'bon');
        charger();
      });
      return;
    }
    /* ⚠ Un clic sur une commande est traite par SA commande : sans cette
       garde, le clic remonterait ici et desarmerait ce qu il vient d armer
       (defaut vecu le 2026-08-09). */
    if (t.closest('button, input, select, label')) return;
    if (ARME) { ARME = false; dessiner(); }
  });

  function charger(){
    appeler('recherches:liste', []).then(function(r){
      if (!r || !r.ok) { vide('${T("Recherches indisponibles")}', expliquer(r)); return; }
      D = r;
      dessiner();
    });
  }

  window.szActualiser = function(){
    var q = document.getElementById('rs-q');
    if (q && document.activeElement === q && q.value) return;
    if (ARME) return;
    charger();
  };
  window.szRevenir = function(){ charger(); };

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
      if (ARME) { ARME = false; dessiner(); return; }
      P.fermer();
    }
  });

  charger();
})();
</script>
</body></html>`;
}

module.exports = { pageRecherches };
