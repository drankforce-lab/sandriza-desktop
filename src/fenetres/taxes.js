'use strict';

/*
 * FENÊTRE « GESTION DES TAXES » — NATIVE (Configuration, palier 5, 6e onglet)
 * =============================================================================
 * Les taux perçus par province de livraison. Aucune taxe n'est perçue hors du
 * Canada (décision du 2026-10-02) : il n'y a plus de table internationale.
 * Aucun secret — mais c'est la grille qui décide de ce que la cliente PAIE.
 *
 * ⚠ AUCUNE RÈGLE FISCALE ICI. Ni les taux de référence, ni l'ordre des
 * provinces, ni la comparaison : tout vient de `config:taxes:donnees`. La
 * fenêtre ne fait que montrer et transmettre.
 *
 * ⚠ LE REFUS DE CONCURRENCE SE DIT, ET LA VRAIE GRILLE REVIENT. Si quelqu'un
 * d'autre a modifié les taux pendant la saisie, le cœur refuse ET renvoie la
 * grille courante : on redessine avec elle. Annoncer « enregistré » alors que
 * rien ne l'est serait le pire des verdicts sur cet écran-la.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, CSS_JOUR, ICO, TETE, LIEU } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('taxes');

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
.tete .rev{font-size:.73rem;color:var(--tx2);margin-left:auto}
.ro{flex:0 0 auto;margin:.7rem 1.05rem 0;border:1px solid rgba(240,180,80,.35);
  background:rgba(200,140,40,.1);color:var(--tx-or2);border-radius:9px;
  padding:.5rem .7rem;font-size:.78rem}
/* ⚠ Corps en COLONNE : une carte pleine largeur dans une grille auto-fit
   empeche les autres de se replier (voir icones.js). */
.corps{flex:1 1 auto;min-height:0;padding:.9rem 1.05rem;overflow-y:auto;
  display:flex;flex-direction:column;gap:1rem}
.corps::-webkit-scrollbar{width:8px}
.corps::-webkit-scrollbar-thumb{background:var(--v12);border-radius:8px}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;
  padding:1rem 1.1rem;min-width:0}
.carte h2{margin:0 0 .2rem;font:700 .78rem/1.2 system-ui;text-transform:uppercase;
  letter-spacing:.06em;color:var(--tx2)}
.carte .sous{margin:0 0 .9rem;font-size:.78rem;color:var(--tx3)}
.avis{border-radius:9px;padding:.5rem .7rem;font-size:.78rem;margin:0 0 .9rem;
  border:1px solid rgba(240,180,80,.3);background:rgba(200,140,40,.09);color:var(--tx-or2)}
.avis.calme{border-color:rgba(120,160,220,.28);background:rgba(80,120,190,.1);color:#bcd2f0}
table{width:100%;border-collapse:collapse;font-size:.86rem}
th{text-align:left;padding:.35rem .5rem;font-size:.6875rem;text-transform:uppercase;
  letter-spacing:.06em;color:var(--tx2);border-bottom:1px solid var(--v12)}
td{padding:.4rem .5rem;border-bottom:1px solid var(--v05);vertical-align:middle}
td.prov{font-weight:700;width:9rem}
/* Le nom sur UNE ligne (entier au survol) : « Terre-Neuve-et-Labrador » passait sur deux
   lignes et la colonne de droite depassait la fenetre en anglais (2026-09-29). */
td.prov .n{font-weight:400;color:var(--tx3);font-size:.72rem;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:8.2rem}
td.dr{text-align:right;white-space:nowrap}
.comp{display:inline-flex;align-items:center;gap:.3rem;margin:.1rem .6rem .1rem 0}
/* (2026-11-19, contrôle de jour : la TVQ du Québec passait sur l'Ontario) Une province à DEUX composantes les empile : chaque
   composante reste entière, la cellule peut passer à la ligne (l'Épuré impose sinon une ligne par cellule). */
html td.comps{white-space:normal!important}
.comp{white-space:nowrap}
.comp .org{font-size:.7rem;color:var(--tx3)}
input[type=text],input[type=number]{font:inherit;color:var(--tx);background:var(--f-champ);
  border:1px solid var(--v12);border-radius:7px;padding:.25rem .4rem}
input[type=text]:focus,input[type=number]:focus{outline:none;border-color:var(--or)}
input:disabled{opacity:.55}
.nom{width:4.2rem}
.taux{width:4.6rem;text-align:right}
.gestes{display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.9rem}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;
  padding:.55rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-jaune)}
button{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.4rem .8rem;cursor:pointer}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.5;cursor:default}
button.prim{background:var(--or);border-color:var(--or);color:#1a1208;font-weight:700}
button.prim:hover:not(:disabled){background:var(--or-clair)}
button.pt{font-size:.76rem;padding:.22rem .5rem}
button.dgr{color:var(--tx-err);border-color:rgba(248,113,113,.4)}
.vide{padding:1rem .6rem;text-align:center;color:var(--tx2);font-size:.82rem}
/* Les ecarts avec la reference. */
.ec td{font-size:.83rem}
.ec .av{color:var(--tx-err);text-align:right;white-space:nowrap}
.ec .ap{color:var(--tx-ok);font-weight:700;text-align:right;white-space:nowrap}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}

.deuxT{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.8rem;align-items:start}
.deuxC{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.8rem;align-items:start}
.deuxC > .carte{margin:0}
@media (max-width:1000px){.deuxT,.deuxC{grid-template-columns:minmax(0,1fr)}}

.voile{position:fixed;inset:0;background:rgba(6,10,18,.72);display:flex;align-items:center;justify-content:center;z-index:50;padding:1rem}
.voile .boite{max-width:44rem;width:100%;max-height:88vh;overflow:auto;margin:0}
`;

/* ⚠ L ETAT D OUVERTURE EST UN PARAMETRE. Le panneau de comparaison ne
   s atteint qu au CLIC : sans cela, aucun jeu d essai ne le dessine et il
   resterait hors du garde-fou. */
function pageTaxes(ouverture) {
  const o = String(ouverture || '');
  const ecartsDepart = o === 'ecarts' ? 'true' : 'false';
  return `${TETE()}
<title>${T("Gestion des taxes — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.argent}</span><h1>${T("Gestion des taxes")}</h1>
  <span class="rev" id="rev"></span></div>
<div class="ro" id="ro" hidden>${T("Lecture seule : vous pouvez consulter les taux, pas les modifier.")}</div>
<div class="corps" id="corps"><div class="carte"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div></div>
<div class="pied"><span class="msg" id="msg"></span>
  <button id="b-reinit" disabled>${T("Réinitialiser aux défauts")}</button>
  <button id="b-verifier">${T("Comparer à la référence")}</button>
  <button class="prim" id="b-save" disabled>${T("Enregistrer les taux")}</button></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;

  /* ── MODE ANCRE ── le meme bouton d'ancrage/detachement que les autres ecrans.
     La coquille appelle szModeAncre(true) quand la vue est ANCREE, (false) quand
     elle est DETACHEE ; on montre le bon libelle et on route vers le pont. */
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
        + 'color:var(--tx);cursor:pointer;flex:0 0 auto;-webkit-user-select:none;user-select:none');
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
${JS_ACTIVITE()}${JS_DIRE()}
  var corps = document.getElementById('corps');
  var rev = document.getElementById('rev');
  var bsave = document.getElementById('b-save');
  var bver = document.getElementById('b-verifier');
  var D = null, RO = false, OCCUPE = false, ECARTS = ${ecartsDepart};

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne donne pas accès à la configuration.")}',
    lecture_seule:      '${T("Votre rôle est en lecture seule : les taux ne peuvent pas être modifiés.")}',
    taux_invalide:      '${T("Ce taux n’est pas un nombre valide.")}',
    indisponible:       '${T("La configuration n’est pas prête dans la fenêtre principale.")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    nuage:              '${T("Taux NON enregistrés. Rien n’a été modifié — réessayez.")}',
    echec:              '${T("L’opération a échoué.")}'
  };
  function expliquer(r){
    var m = r && r.motif;
    if (m === 'concurrence') {
      return '${T("Taux NON enregistrés : la grille a changé")}'
        + (r.par ? '${T(" par ")}' + esc(r.par) : '')
        + (r.le ? '${T(" (révision du ")}' + esc(r.le) + ')' : '')
        + '${T(" pendant votre saisie. La grille affichée vient d’être rechargée — refaites vos changements.")}';
    }
    return (MOTIFS[m] || ('${T("Erreur inattendue (")}' + esc(m || '?') + ').'))
      + (r && r.detail ? ' (' + esc(r.detail) + ')' : '');
  }
  function appeler(op, args){
    var p;
    try { p = P.appeler.apply(P, [op].concat(args || [])); }
    catch (e) { return Promise.resolve({ ok: false, motif: 'pont_indisponible' }); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ ok: false, motif: 'pont_indisponible' });
    return p.then(function(r){ return r || { ok: false, motif: 'echec' }; })
            .catch(function(e){ return { ok: false, motif: 'echec', detail: (e && e.message) || e }; });
  }

  /* ⚠ CE CHAMP EST NOMME PAR SA LIGNE ET SA COLONNE — MAIS SEULEMENT A L OEIL.
     La province vit dans la premiere cellule de la rangee, le sujet dans
     l en-tete de la colonne. En TABULANT d un champ a l autre, le lecteur
     d ecran n annonce ni l une ni l autre : il dit << zone de texte >>, puis
     << zone de texte >>, sur des dizaines de taux. Un tableau de taxes ou l on
     ne sait pas quelle province on modifie est le pire endroit pour ca.
     D ou un nom COMPOSE, passe par les appelants qui, eux, connaissent la
     province et la composante. */
  function champNom(cle, i, val, prov){
    return '<input type="text" class="nom" data-c="' + esc(cle) + '" data-i="' + i
      + '" data-f="name" value="' + esc(val) + '" aria-label="'
      + esc('${T("Nom de la composante ")}' + (i + 1) + ' — ' + (prov || cle)) + '"'
      + (RO ? ' disabled' : '') + '>';
  }
  function champTaux(cle, i, val, prov, nom){
    return '<input type="number" step="0.001" min="0" class="taux" data-c="' + esc(cle) + '" data-i="' + i
      + '" data-f="pct" value="' + esc(val == null ? '' : val) + '" aria-label="'
      + esc('${T("Taux en pourcentage de ")}' + (nom || ('${T("la composante ")}' + (i + 1))) + ' — ' + (prov || cle)) + '"'
      + (RO ? ' disabled' : '') + '>';
  }

  /* « 1 août 2026 » plutot que « 2026-08-01 » : la date ISO lue comme un jour
     LOCAL (new Date('2026-08-01') serait minuit UTC, donc la veille ici). */
  /* Le nom de la province DANS LA LANGUE DU POSTE, d apres son code : le site
     l envoie en francais (« Colombie-Britannique ») ; l anglais dit « British
     Columbia ». Affichage seulement — le code reste la cle. */
  var PROV_EN = ${JSON.stringify(require('../langue').langueCourante() === 'en' ? { QC: 'Quebec', ON: 'Ontario', BC: 'British Columbia', AB: 'Alberta', MB: 'Manitoba', SK: 'Saskatchewan', NS: 'Nova Scotia', NB: 'New Brunswick', NL: 'Newfoundland and Labrador', PE: 'Prince Edward Island', NT: 'Northwest Territories', NU: 'Nunavut', YT: 'Yukon' } : {})};
  function provNom(p){ return PROV_EN[p.code] || p.nom || ''; }

  function jourLisible(iso){
    var m = String(iso || '').slice(0, 10).split('-');
    if (m.length !== 3 || !(+m[0] > 0)) return String(iso || '');
    try { return new Date(+m[0], +m[1] - 1, +m[2]).toLocaleDateString('${LIEU()}', { day: 'numeric', month: 'short', year: 'numeric' }); }
    catch (e) { return String(iso); }
  }

  function dessiner(){
    var av = document.getElementById('ro');
    if (av) av.hidden = !RO;
    var d = D || {};
    rev.textContent = d.lastReviewed
      ? ('${T("Dernière révision : ")}' + jourLisible(d.lastReviewed) + (d.updatedBy ? ' · ' + d.updatedBy : '')) : '';
    var h = [];

    // ── Canada ─────────────────────────────────────────────────────────────
    h.push('<div class="carte"><h2>${T("Canada — par province de livraison")}</h2>');
    /* ⚠ DEUX TABLEAUX COTE A COTE (sa demande : aucune barre de defilement) :
       treize provinces en une colonne de champs faisaient ~600 px a elles seules. */
    var provs = d.provinces || [];
    /* ⚠ LA COUPE SUIT LA HAUTEUR (2026-09-29) : une province a deux composantes
       (TPS + TVQ, TVP, TVD) est ~1,4 fois plus haute qu une province a une seule.
       Couper au NOMBRE laissait la colonne de gauche deborder en anglais. On coupe
       la ou les deux colonnes ont la hauteur estimee la plus proche, dans l ordre. */
    var poids = provs.map(function(p){ var n = (p.composantes || []).length || 1; return 1 + 0.4 * (n - 1); });
    var totalP = poids.reduce(function(a, b){ return a + b; }, 0), cumul = 0;
    var moitie = Math.ceil(provs.length / 2), meilleur = Infinity;
    for (var ic = 1; ic < provs.length; ic++) {
      cumul += poids[ic - 1];
      var hautP = Math.max(cumul, totalP - cumul);
      if (hautP < meilleur) { meilleur = hautP; moitie = ic; }
    }
    var entete = '<table><thead><tr><th>${T("Province ou territoire")}</th><th>${T("Composantes — nom, taux, organisme")}</th></tr></thead><tbody>';
    h.push('<div class="deuxT">' + entete);
    provs.forEach(function(p, ip){
      if (ip === moitie && moitie > 0) h.push('</tbody></table>' + entete);
      var nomP = provNom(p);
      h.push('<tr><td class="prov">' + esc(p.code) + '<div class="n" title="' + esc(nomP) + '">' + esc(nomP) + '</div></td><td class="comps">');
      if (!p.composantes.length) h.push('<span style="color:var(--tx3)">—</span>');
      p.composantes.forEach(function(c, i){
        var prov = (p.nom || p.code);
        h.push('<span class="comp">' + champNom('ca:' + p.code, i, c.name, prov)
          + champTaux('ca:' + p.code, i, c.pct, prov, c.name)
          + '<span class="org">${T("% · remis à ")}' + esc(c.remitTo || '—') + '</span></span>');
      });
      h.push('</td></tr>');
    });
    h.push('</tbody></table></div>');

    h.push('</div>');

    // ── Écarts avec la référence (seulement si on a demandé la comparaison) ──
    /* ⚠ LA COMPARAISON EST UNE BOITE PAR-DESSUS L ECRAN (sa demande : aucune barre
       de defilement). Elle ne vit que le temps de decider — « Appliquer » ou
       « Fermer » — : dans le flux, sous les treize provinces, elle faisait
       deborder la fenetre de plus de 300 px. */
    var hEc = '';
    if (ECARTS) {
      var ec = d.ecarts || [];
      var hp = h; h = [];
      h.push('<div class="voile"><div class="boite carte"><h2>${T("Comparaison aux taux de référence")}</h2>');
      if (!ec.length) {
        h.push('<div class="vide">${T("Vos taux correspondent à la référence.")}</div>');
        h.push('<div class="gestes"><button id="b-fermer-ecarts">${T("Fermer")}</button></div>');
      } else {
        h.push('<div class="avis">${T("Appliquer remplace les composantes canadiennes par les taux de référence. ")}'
          + '${T("N’appliquez pas si vous avez ajusté un taux selon vos inscriptions.")}</div>');
        h.push('<table class="ec"><thead><tr><th>${T("Prov.")}</th><th>${T("Taxe")}</th><th style="text-align:right">${T("Vos taux")}</th>'
          + '<th style="text-align:right">${T("Référence")}</th></tr></thead><tbody>');
        /* « 13,5 % » : la virgule du francais (le point sortait tel quel du
           nombre). Jusqu a trois decimales — la TVQ est a 9,975. */
        var pct = function(v){
          var n = Number(v);
          return (isFinite(n) ? n.toLocaleString('${LIEU()}', { maximumFractionDigits: 3 }) : esc(v)) + ' %';
        };
        ec.forEach(function(x){
          h.push('<tr><td style="font-weight:700">' + esc(x.prov) + '</td><td>' + esc(x.nom)
            + ' <span style="color:var(--tx3)">(' + esc(x.code) + ')</span></td>'
            + '<td class="av">' + (x.actuel == null ? '${T("absent")}' : pct(x.actuel)) + '</td>'
            + '<td class="ap">' + (x.reference == null ? '${T("à retirer")}' : pct(x.reference)) + '</td></tr>');
        });
        h.push('</tbody></table>');
        h.push('<div class="gestes"><button class="prim" id="b-appliquer"' + (RO ? ' disabled' : '')
          + '>${T("Appliquer la référence")}</button><button id="b-fermer-ecarts">${T("Fermer")}</button></div>');
      }
      h.push('</div></div>');
      hEc = h.join(''); h = hp;
    }

    h.push(hEc);

    corps.innerHTML = h.join('');
    brancher();
    bsave.disabled = RO || OCCUPE;
    /* Dans la barre du bas avec les autres gestes (2026-09-29) : sous le tableau,
       il faisait deborder la fenetre en anglais. */
    var brz = document.getElementById('b-reinit'); if (brz) brz.disabled = RO || OCCUPE;
  }

  function sur(id, gest){ var e = document.getElementById(id); if (e) e.onclick = gest; }
  function brancher(){
    sur('b-reinit', reinit);
    sur('b-appliquer', appliquer);
    sur('b-fermer-ecarts', function(){ ECARTS = false; dessiner(); });
  }

  // Simple LECTEUR de la grille : la regle d ecriture vit au coeur.
  function lire(){
    var canada = {};
    var ch = corps.querySelectorAll('[data-c]');
    for (var k = 0; k < ch.length; k++) {
      var el = ch[k];
      var cle = el.getAttribute('data-c') || '';
      var i = parseInt(el.getAttribute('data-i'), 10);
      var f = el.getAttribute('data-f');
      if (isNaN(i)) continue;
      if (cle.indexOf('ca:') !== 0) continue;
      var cible = canada;
      var nom = cle.slice(3);
      if (!cible[nom]) cible[nom] = [];
      if (!cible[nom][i]) cible[nom][i] = {};
      cible[nom][i][f] = el.value;
    }
    /* (2026-10-19, lot S2) l empreinte de la grille AFFICHEE : si un autre poste l a changee entre-temps,
       le site refuse (concurrence) au lieu d ecraser des taux qu on n a jamais vus. */
    return { canada: canada, empreinte: (D && D.empreinte) || '' };
  }

  function occuper(o){
    OCCUPE = o;
    bsave.disabled = o || RO;
    bver.disabled = o;
  }
  // ⚠ TOUT verdict passe par ici : reussite comme refus rendent la grille
  // COURANTE, et c est elle qu on redessine.
  function verdict(r, okMsg){
    occuper(false);
    if (r && r.ok) {
      D = r; RO = !r.peutModifier;
      dessiner();
      dire(okMsg, 'bon');
      return;
    }
    if (r && r.motif === 'concurrence') {
      D = r; RO = !r.peutModifier;
      dessiner();
      dire(expliquer(r), 'err');
      return;
    }
    dire(expliquer(r), 'err');
  }

  function enregistrer(){
    if (RO || OCCUPE) return;
    occuper(true); dire('${T("Enregistrement…")}');
    appeler('config:taxes:ecrire', [lire()]).then(function(r){ verdict(r, '${T("Taux enregistrés.")}'); });
  }
  bsave.onclick = enregistrer;

  /* (2026-10-25, audit) La reinitialisation remplace TOUTE la grille sur le
     serveur : elle passe par une boite a part qui nomme l effet, et le bouton
     reste eteint (HTML) jusqu au premier dessin de la grille. */
  function reinit(){
    if (RO || OCCUPE || !D) return;
    szConfirmer({ danger: true, titre: '${T("Réinitialiser les taux")}',
      texte: '${T("Toute la grille sera remplacée par les taux par défaut. Les taux saisis à la main, enregistrés ou non, seront perdus.")}',
      oui: '${T("Réinitialiser la grille")}' }).then(function(oui){
      if (!oui || RO || OCCUPE) return;
      occuper(true); dire('${T("Réinitialisation…")}');
      appeler('config:taxes:reinit').then(function(r){ verdict(r, '${T("Taux réinitialisés aux valeurs par défaut.")}'); });
    });
  }
  /* (2026-10-25, audit) La grille AFFICHEE differe-t-elle de la grille enregistree ?
     La comparaison a la reference porte sur l enregistree : comparer avec des
     changements non enregistres a l ecran (et, sans ecart, dater la revision)
     disait « vos taux correspondent » d une grille que personne ne voyait. */
  function grilleModifiee(){
    if (!D) return false;
    var c = lire().canada;
    return (D.provinces || []).some(function(p){
      var l = c[p.code] || [];
      return (p.composantes || []).some(function(x, i){
        var s = l[i] || {};
        if (s.name != null && String(s.name) !== String(x.name == null ? '' : x.name)) return true;
        if (s.pct != null && Math.abs((parseFloat(s.pct) || 0) - (parseFloat(x.pct) || 0)) > 1e-9) return true;
        return false;
      });
    });
  }
  function appliquer(){
    if (RO || OCCUPE) return;
    occuper(true); dire('${T("Application de la référence…")}');
    appeler('config:taxes:reference').then(function(r){ ECARTS = false; verdict(r, '${T("Taux mis à jour selon la référence.")}'); });
  }
  bver.onclick = function(){
    if (OCCUPE) return;
    if (grilleModifiee()) { dire('${T("Enregistrez d’abord vos changements : la comparaison porte sur la grille enregistrée.")}', 'att'); return; }
    var ec = (D && D.ecarts) || [];
    /* ⚠ Le singulier et le pluriel, chacun entier. */
    if (ec.length) {
      ouvrirEcarts();
      dire(ec.length + (ec.length > 1 ? '${T(" écarts")}' : '${T(" écart")}')
        + '${T(" avec la référence.")}', 'att');
      return;
    }
    if (RO) { dire('${T("Vos taux correspondent à la référence.")}', 'bon'); return; }
    occuper(true); dire('${T("Marquage de la révision…")}');
    appeler('config:taxes:revision').then(function(r){ verdict(r, '${T("Vos taux correspondent à la référence. Date de révision actualisée.")}'); });
  };
  /* (2026-11-27, phase 2) La comparaison s ouvre dans une VRAIE FENETRE (szBoite) ; « Appliquer la reference »
     s y fait, et la grille se relit a sa fermeture. Sans pont : la boite d avant, ici. */
  function ouvrirEcarts(){
    szBoite('ecarts', null, function(){ ECARTS = true; dessiner(); }).then(function(r){ if (r) charger(); });
  }
  function charger(){
    dire('${T("Lecture…")}');
    appeler('config:taxes:donnees').then(function(r){
      if (!r || !r.ok) {
        corps.innerHTML = '<div class="carte"><div class="vide m-' + ((r && r.motif) || 'echec') + '">' + expliquer(r) + '</div></div>';
        dire(expliquer(r), 'err');
        return;
      }
      D = r;
      RO = !r.peutModifier;
      dessiner();
      dire('');
      // En fenetre fille (szBoite) : la comparaison, seule a l ecran.
      szBoiteSiDemandee({ ecarts: function(){ ECARTS = true; dessiner(); } });
    });
  }

  charger();
})();
</script></body></html>`;
}

module.exports = { pageTaxes };
