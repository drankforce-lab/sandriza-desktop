'use strict';

/*
 * FENÊTRE « LIENS D'INSTALLATION » — NATIVE
 * =============================================================================
 * Le registre des liens remis à des gens du dehors : à qui, jusqu'à quand,
 * combien de fois, et ce qu'ils en ont fait. Deux vues — les LIENS et le
 * JOURNAL — parce que ce sont deux questions différentes : « qu'est-ce qui est
 * ouvert en ce moment » et « qui s'en est servi ».
 *
 * ⚠⚠ AUCUNE COPIE DES INSTALLATEURS N'EST FAITE PAR UN LIEN. Un lien, c'est un
 * identifiant et ses règles — quelques dizaines d'octets en base. Les paquets
 * restent l'unique exemplaire déposé dans le dépôt à la publication. Cent liens
 * n'occupent pas un octet de plus, et l'écran le dit, parce que la question se
 * pose et que la réponse rassure.
 *
 * ⚠ CE QUE LA FENÊTRE NE SAIT PAS, ET NE DOIT PAS SAVOIR. Elle ne signe rien,
 * ne décide d'aucun droit, ne garde aucun mot de passe. Elle DEMANDE et AFFICHE.
 * Tout l'état vit au serveur : c'est ce qui rend la révocation immédiate et le
 * compte d'usages honnête. Un registre tenu ici serait un registre qu'un
 * navigateur peut retarder, perdre ou contredire.
 *
 * ⚠ LE MOT DE PASSE N'EST MONTRÉ QU'UNE FOIS, au moment de la fabrication. Il
 * n'existe nulle part ailleurs : la base n'en garde que l'empreinte. Recharger
 * la liste ne le fera pas réapparaître — et l'écran le dit AVANT qu'on ferme la
 * carte, pas après.
 *
 * ⚠ UN LIEN D'INSCRIPTION N'A PAS DE MOT DE PASSE À LUI : il emprunte celui du
 * COMPTE, relu à chaque ouverture. Il suit donc tout seul un changement ou un
 * oubli de mot de passe, pour toute sa durée de vie.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, JS_BROUILLON, JS_TUILES, CSS_JOUR, ICO, TETE, LIEU } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la langue du
   poste. ⚠⚠⚠ Deux choses ne s'adoucissent pas ici : « Il ne sera plus jamais
   affiché » (la base ne garde que l'empreinte du mot de passe) et l'AVIS DE LA
   LOI 25, qui est une obligation et non une note — voir src/langue/liens.js. */
const T = require('../langue').tr('liens');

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
.onglets{flex:0 0 auto;display:flex;gap:.3rem;padding:.5rem 1.05rem 0;
  border-bottom:1px solid var(--v08)}
.onglets button{background:none;border:0;border-bottom:2px solid transparent;color:var(--tx2);
  font:600 .82rem/1 system-ui;padding:.45rem .7rem;cursor:pointer;border-radius:0}
.onglets button.on{color:var(--tx);border-bottom-color:var(--or)}
/* Aucune glissiere (2026-10-12) : le corps ne defile plus ; la liste des liens va en PAGES
   mesurees (JS_PAGES du socle), le journal garde sa pagination auto dans une carte bornee. */
.corps{flex:1 1 auto;min-height:0;padding:.85rem 1.05rem;overflow:hidden;
  display:flex;flex-direction:column;gap:.75rem}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;
  padding:.8rem .9rem}
.carte h2{margin:0 0 .55rem;font:700 .78rem/1.2 system-ui;text-transform:uppercase;
  letter-spacing:.06em;color:var(--tx2)}
label{display:block;font-size:.73rem;color:var(--tx2);margin:.5rem 0 .18rem}
input,select,textarea{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.34rem .5rem;width:100%}
button{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.34rem .6rem;cursor:pointer;width:auto}
input:focus,select:focus,button:focus{outline:none;border-color:var(--or)}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.5;cursor:default}
button.prim{background:var(--or);border-color:var(--or);color:#1a1208;font-weight:700}
button.prim:hover:not(:disabled){background:var(--or-clair)}
button.mini{font-size:.72rem;padding:.16rem .45rem}
button.dgr,button.danger{border-color:rgba(248,113,113,.5);color:var(--tx-err2)}
.duo{display:flex;gap:.65rem;flex-wrap:wrap}
.duo>div{flex:1 1 10rem;min-width:0}
.barreoutils{display:flex;gap:.5rem;align-items:center;flex-wrap:wrap}
/* ── La refonte de l Inventaire (2026-09-25) ── */
.tuiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.6rem;flex:0 0 auto;margin-bottom:.7rem}
.tuile{background:var(--f-carte);border:1px solid var(--v07);min-width:0}
.tuile .sub{font-size:.72rem;color:var(--tx3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.barreoutils .droite{margin-left:auto;display:flex;gap:.5rem;align-items:center}
table{width:100%;border-collapse:collapse;font-size:.79rem}
/* La zone mesurable de la pagination auto : une hauteur REELLE a diviser. Elle ne vient plus
   d un max-height a glissiere (2026-10-12) : la carte sz-pagee la borne, rien ne defile. */
.liste{flex:1 1 auto;min-height:0;overflow:hidden}
.pagi{display:flex;align-items:center;justify-content:flex-end;gap:.5rem;
  padding-top:.45rem;font-size:.75rem;color:var(--tx2)}
thead th{text-align:left;padding:.22rem .35rem;font-size:.6875rem;text-transform:uppercase;
  letter-spacing:.06em;color:var(--tx2);font-weight:700;border-bottom:1px solid var(--v10)}
tbody td{padding:.3rem .35rem;border-top:1px solid var(--v055);vertical-align:top}
tbody tr:hover td{background:var(--v03)}
.dt{font-size:.7rem;color:var(--tx2)}
.mono{font-family:ui-monospace,Consolas,monospace;font-size:.74rem}
.pill{display:inline-block;font-size:.6875rem;padding:.05rem .45rem;border-radius:99px;white-space:nowrap;font-weight:700}
.pill.actif{background:rgba(34,197,94,.15);color:var(--tx-ok)}
.pill.revoque{background:rgba(248,113,113,.15);color:var(--tx-err2)}
.pill.expire{background:rgba(148,163,184,.18);color:var(--tx-gris2)}
.pill.epuise{background:rgba(234,179,8,.15);color:var(--tx-jaune)}
.pill.g{background:rgba(148,163,184,.14);color:var(--tx-94a3b8);font-weight:600}
.vide{padding:1.1rem .6rem;text-align:center;color:var(--tx2);font-size:.82rem}
/* La carte du lien fraichement fabrique : le mot de passe ne reviendra pas. */
.neuf{border:1px solid rgba(var(--or-rgb),.5);background:rgba(var(--or-rgb),.09)}
.neuf input{background:var(--f-pied);font-family:ui-monospace,Consolas,monospace;font-size:.78rem}
.neuf .gros{font-family:ui-monospace,Consolas,monospace;font-size:1.15rem;letter-spacing:.12em;
  color:var(--tx-or2);font-weight:700}
.franc{border:1px solid rgba(240,180,80,.35);background:rgba(200,140,40,.1);
  color:var(--tx-or2);border-radius:9px;padding:.45rem .65rem;font-size:.74rem}
.aide{font-size:.71rem;color:var(--tx2);margin:.3rem 0 0}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;
  padding:.5rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-jaune)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
/* Le formulaire du nouveau lien, en boite (2026-10-04). */
.voile{position:fixed;inset:0;background:rgba(6,10,18,.72);display:flex;align-items:center;justify-content:center;z-index:50;padding:1rem}
.boite{background:var(--f-carte2);border:1px solid var(--v14);border-radius:13px;width:100%;max-width:52rem;max-height:96vh;display:flex;flex-direction:column;overflow:hidden}
.bt-tete{padding:.85rem 1.2rem .7rem;border-bottom:1px solid var(--v08)}
.bt-tete h3{margin:0;font-size:1.05rem;font-weight:600}
.bt-corps{padding:.9rem 1.2rem;overflow:hidden;min-height:0;display:flex;flex-direction:column;gap:.6rem}
.pied-boite{display:flex;gap:.5rem;justify-content:flex-end;padding:.7rem 1.2rem;border-top:1px solid var(--v08)}
.pied-boite button{min-height:2.2rem;padding:0 1rem}
`;

/**
 * Page complète.
 * @param {string} ouverture '' (les liens), 'nouveau' (formulaire ouvert), 'journal'
 */
function pageLiens(ouverture) {
  const dep = JSON.stringify(String(ouverture || ''));
  return `${TETE()}
<title>${T("Liens d’installation — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.lien}</span><h1>${T("Liens d’installation")}</h1>
  <span class="sous" id="sous"></span></div>
<div class="onglets">
  <button id="o-liens" class="on">${T("Liens")}</button>
  <button id="o-journal">${T("Journal des accès")}</button>
</div>
<div class="corps" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
  window.szModeAncre = function(actif){
    var t = document.querySelector('.tete'); if (!t) return;
    var b = document.getElementById('sz-detacher');
    if (!b) { b = document.createElement('button'); b.id='sz-detacher'; b.type='button'; b.className='mini'; b.style.marginLeft='auto'; t.appendChild(b); }
    if (actif) { b.textContent='${T("⧉ Détacher")}'; b.title='${T("Ouvrir cet écran dans sa propre fenêtre")}'; b.onclick=function(){ if(P&&P.detacher)P.detacher(); }; }
    else { b.textContent='${T("⚓ Ancrer")}'; b.title='${T("Ramener cet écran dans la fenêtre principale")}'; b.onclick=function(){ if(P&&P.ancrer)P.ancrer(); }; }
  };
${JS_ACTIVITE()}${JS_DIRE()}${JS_TUILES()}${JS_BROUILLON()}
  var corps = document.getElementById('corps');
  var sous  = document.getElementById('sous');
  var DEPART = ${dep};

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne permet pas de distribuer l’application.")}',
    indisponible:       '${T("L’administration n’est pas encore chargée dans la fenêtre principale.")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    echec:              '${T("L’opération a échoué.")}'
  };
  function expliquer(r){
    var m = r && r.motif;
    var base = MOTIFS[m] || ('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + esc(m || '?') + '.');
    // ⚠ LE DETAIL DU SERVEUR EST RENDU TEL QUEL : << l operation a echoue >> ne
    // dit pas si la base est muette, si le paquet manque ou si le lien n existe
    // plus — et sans cela on cherche au mauvais endroit.
    return base + (r && r.detail ? ' (' + esc(r.detail) + ')' : '');
  }
  function appeler(op, args){
    var p;
    try { p = P.appeler.apply(P, [op].concat(args || [])); }
    catch (e) { return Promise.resolve({ ok: false, motif: 'pont_indisponible' }); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ ok: false, motif: 'pont_indisponible' });
    return p.then(function(r){ return r || { ok: false, motif: 'echec' }; })
            .catch(function(e){ return { ok: false, motif: 'echec', detail: (e && e.message) || e }; });
  }

  var VUE = (DEPART === 'journal' && !window.__szBoite) ? 'journal' : 'liens';
  // Pagination auto du journal (#30) : le nombre de lignes est MESURE.
  var JPAGE = 0, JPARPAGE = 20;
  var ETAT = { version: '', paquets: [], liens: [], comptes: [], journal: [],
               conservation: 365, neuf: null, formulaire: false };
  /* (2026-11-27, phase 2) L ouverture directe « nouveau » passe par le meme chemin que le bouton (szBoite),
     une fois la liste chargee. */
  var OUVRIR_NOUVEAU = (DEPART === 'nouveau' && !window.__szBoite);

  var ETATS = { actif: '${T("Actif")}', revoque: '${T("Révoqué")}', expire: '${T("Expiré")}', epuise: '${T("Épuisé")}' };
  var GENRES = { manuel: '${T("Manuel")}', inscription: '${T("Inscription")}' };
  var EVENEMENTS = {
    cree: '${T("Créé")}', visite: '${T("Page ouverte")}', ouvert: '${T("Mot de passe accepté")}',
    mdp_refuse: '${T("Mot de passe refusé")}', etrangle: '${T("Trop de tentatives")}',
    telecharge: '${T("Téléchargement")}', revoque: '${T("Révoqué")}', expire: '${T("Expiré automatiquement")}',
    refuse: '${T("Refusé")}', comptable_ouvert: '${T("Portail comptable ouvert")}',
    comptable_refuse: '${T("Portail comptable — mot de passe refusé")}',
    comptable_classeur: '${T("Classeur comptable téléchargé")}',
    relais_refuse: '${T("Envoi de courriel refusé")}'
  };
  var CANAUX = { telechargement: '${T("Installation")}', comptable: '${T("Comptable")}',
                 courriel: '${T("Courriel")}' };

  /* LES GESTES GROUPES (2026-10-29, sa demande : cases toujours visibles). Revoquer (liens ACTIFS seulement,
     comme le bouton de la ligne), Supprimer (liens qui ne fonctionnent plus seulement : retirer un lien actif
     le rendrait invisible ici tout en le laissant ouvrir la porte), Exporter.
     ⚠ PAS DE << RENVOYER >> EN LOT : le geste unitaire demande une adresse et un choix (nouveau mot de passe
     ou non) a chaque fois ; un lot ne saurait ni l un ni l autre sans les deviner.
     ⚠ L EXPORT NE PORTE PAS L ADRESSE DU LIEN : un fichier circule, et l adresse est la moitie de la cle. */
  var CK = szCoches({
    zone: corps, barre: 'k-barre',
    lignes: function(){ return ETAT.liens || []; },
    // Les coches restent quand on passe au journal et qu on revient : les liens sont toujours là, et relus au retour.
    contexte: function(){ return VUE; },
    id: function(l){ return l.id; },
    nom: function(l){ return l.etiquette || l.destinataire || l.id; },
    fiche: function(l){ return Object.assign({}, l); },
    compte: ['${T("{0} lien sélectionné")}', '${T("{0} liens sélectionnés")}'],
    actions: [
      { cle: 'revoquer', libelle: '${T("Révoquer")}', danger: true,
        pour: function(f){ return f.etat === 'actif'; } },
      { cle: 'csv', libelle: '${T("Exporter (CSV)")}' },
      { cle: 'supprimer', libelle: '${T("Supprimer")}', danger: true,
        aide: '${T("Seulement les liens qui ne fonctionnent plus : un lien actif se révoque d’abord.")}',
        pour: function(f){ return f.etat !== 'actif'; } }
    ],
    geste: function(cle, ids, tous){ return lotGeste(cle, ids, tous); }
  });
  function lotFiche(id){ return CK.fiches()[id] || {}; }
  function lotNom(id){ var f = lotFiche(id); return f.etiquette || f.destinataire || id; }
  function lotMotif(r){ return (r && r.detail) ? String(r.detail) : expliquer(r); }
  function lotEcartes(ids, tous){
    var n = tous.length - ids.length;
    return n ? ' ' + szPl(n, '${T("{0} autre lien sélectionné ne s’y prête pas : il ne change pas.")}', '${T("{0} autres liens sélectionnés ne s’y prêtent pas : ils ne changent pas.")}').split('{0}').join(n) : '';
  }
  function lotGeste(cle, ids, tous){
    if (!ids.length) return;
    if (cle === 'csv') {
      var csv = szCSV(['${T("Pour")}', '${T("Destinataire")}', '${T("Genre")}', '${T("Compte")}', '${T("Usages")}', '${T("Usages permis")}',
        '${T("Échéance")}', '${T("Créé")}', '${T("Créé par")}', '${T("État")}'],
        tous.map(function(id){ var f = lotFiche(id); return [f.etiquette || '', f.destinataire || '', GENRES[f.genre] || f.genre || '',
          nomCompte(f.staffId) || '', Number(f.usages) || 0, (Number(f.maxUsages) > 0) ? Number(f.maxUsages) : '∞',
          String(f.expireLe || '').slice(0, 10), String(f.creeLe || '').slice(0, 10), f.creePar || '', ETATS[f.etat] || f.etat || '']; }));
      return szExporter('liens-installation-' + new Date().toISOString().slice(0, 10) + '.csv', csv,
        szPl(tous.length, '${T("{0} lien exporté")}', '${T("{0} liens exportés")}').split('{0}').join(tous.length));
    }
    var rev = cle === 'revoquer', n = ids.length;
    return szConfirmer({ danger: true, titre: rev ? '${T("Révoquer les liens")}' : '${T("Retirer les liens de la liste")}',
      texte: (rev
        ? szPl(n, '${T("{0} lien cessera immédiatement de fonctionner, y compris pour une personne qui l’a déjà ouvert. La révocation sera inscrite au journal. Cette action est irréversible.")}', '${T("{0} liens cesseront immédiatement de fonctionner, y compris pour les personnes qui les ont déjà ouverts. Chaque révocation sera inscrite au journal. Cette action est irréversible.")}')
        : szPl(n, '${T("{0} lien sera retiré de la liste. Son journal d’accès est conservé et reste consultable.")}', '${T("{0} liens seront retirés de la liste. Leur journal d’accès est conservé et reste consultable.")}')).split('{0}').join(n) + lotEcartes(ids, tous),
      details: ids.slice(0, 8).map(function(id){ var f = lotFiche(id); return [lotNom(id), (ETATS[f.etat] || f.etat || '—') + (f.destinataire && f.etiquette ? ' · ' + f.destinataire : '')]; }),
      oui: (rev ? szPl(n, '${T("Révoquer {0} lien")}', '${T("Révoquer {0} liens")}') : szPl(n, '${T("Retirer {0} lien")}', '${T("Retirer {0} liens")}')).split('{0}').join(n) }).then(function(oui){
      if (!oui) return;
      ARME = '';
      if (RENVOI && ids.indexOf(RENVOI.id) >= 0) RENVOI = null;
      return szLotDerouler({ titre: rev ? '${T("Révocation des liens")}' : '${T("Retrait des liens")}', ids: ids, nom: lotNom, motif: lotMotif,
        faire: function(id){ return rev ? appeler('liens:revoquer', [id, '']) : appeler('liens:supprimer', [id]); },
        fait: function(k){ return (rev ? szPl(k, '${T("{0} lien révoqué. La révocation est inscrite au journal.")}', '${T("{0} liens révoqués. Chaque révocation est inscrite au journal.")}')
          : szPl(k, '${T("{0} lien retiré de la liste — son journal d’accès reste consultable.")}', '${T("{0} liens retirés de la liste — leur journal d’accès reste consultable.")}')).split('{0}').join(k); } })
        .then(function(){ CK.vider(); charger(false); });
    });
  }

  function quand(iso){
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return esc(iso);
    return d.toLocaleString('${LIEU()}', { dateStyle: 'medium', timeStyle: 'short' });
  }
  function jour(iso){
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return esc(iso);
    return d.toLocaleDateString('${LIEU()}', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function nomCompte(id){
    if (!id) return '';
    for (var i = 0; i < ETAT.comptes.length; i++) {
      if (ETAT.comptes[i].id === id) return ETAT.comptes[i].nom;
    }
    return id;
  }
  function copier(champ, bouton, motDejaLa){
    champ.select();
    // ⚠ execCommand ET NON navigator.clipboard : une fenetre native est chargee
    // en data:, son origine est nulle, donc elle n est PAS un contexte securise
    // — l API moderne du presse-papiers y est refusee. Mesure sur ce projet.
    var fait = false;
    try { fait = document.execCommand('copy'); } catch (e) { fait = false; }
    bouton.textContent = fait ? '${T("✓ Copié")}' : '${T("Ctrl+C pour copier")}';
    if (!motDejaLa) setTimeout(function(){ bouton.textContent = '${T("Copier")}'; }, 2500);
  }

  // ════════════════════════════════════════════════════════════════════════
  // VUE « LIENS »
  // ════════════════════════════════════════════════════════════════════════
  function initiales(nom){
    var m = String(nom || '').trim().split(' ').filter(Boolean);
    if (!m.length || m[0] === '—') return '?';
    return ((m[0][0] || '') + (m.length > 1 ? (m[m.length - 1][0] || '') : '')).toUpperCase();
  }
  function dessinerLiens(){
    var h = [];

    /* ══ LA REFONTE DE L INVENTAIRE, APPLIQUEE AUX LIENS (2026-09-25) ═════════
       Quatre tuiles sur la liste ENTIERE, lignes riches (initiales, pour qui,
       le genre dessous), etats en pastilles a point : vert actif, ambre
       epuise, rouge revoque, gris expire. Crochets gardes : #b-nouveau,
       #b-recharger, data-copier, data-renvoyer, data-revoquer, data-supprimer,
       data-journal. */
    var TON_ETAT = { actif: 'vert', epuise: 'ambre', revoque: 'rouge', expire: '' };
    var cpt = function(e){ return ETAT.liens.filter(function(l){ return l.etat === e; }).length; };
    var tu = function(lib, val, sous){
      return '<div class="tuile"><div class="lbl">' + lib + '</div><div class="val">' + val + '</div><div class="sub">' + sous + '</div></div>';
    };
    if (ETAT.liens.length) h.push(szTuiles('<div class="tuiles">'
      + tu('${T("Actifs")}', cpt('actif'), '${T("ouvrent encore la porte")}')
      + tu('${T("Épuisés")}', cpt('epuise'), '${T("tous leurs usages pris")}')
      + tu('${T("Révoqués")}', cpt('revoque'), '${T("fermés à la main")}')
      + tu('${T("Expirés")}', cpt('expire'), '${T("échéance passée")}')
      + '</div>'));
    // Le bouton de creation a DROITE, comme dans toutes les autres listes (2026-10-01).
    h.push('<div class="barreoutils"><span class="droite"><button id="b-recharger">${T("Recharger")}</button>'
      + '<button class="prim" id="b-nouveau">${T("+ Nouveau lien")}</button></span></div>');

    /* En fenetre fille, le lien fabrique (et son mot de passe, montre UNE SEULE FOIS) reste dans la
       fenetre, dans sa boite : elle ne se ferme qu a « Fermer », jamais avant qu on l ait lu. */
    if (ETAT.neuf) h.push(window.__szBoite ? '<div class="voile" id="n-voile"><div class="boite">' + carteNeuf() + '</div></div>' : carteNeuf());
    if (ETAT.formulaire) h.push(formulaire());

    // La liste en PAGES mesurees, jamais de glissiere (2026-10-12).
    h.push('<div class="carte sz-pagee"><h2>${T("Liens émis")}</h2>');
    if (!ETAT.liens.length) {
      h.push('<div class="vide">${T("Aucun lien n’a encore été émis.")}</div>');
    } else {
      h.push(CK.barre());
      h.push('<div data-pages="liens"><table><thead><tr>' + CK.th() + '<th>${T("Pour")}</th><th>${T("Compte")}</th>'
        + '<th>${T("Usages")}</th><th>${T("Échéance")}</th><th>${T("Créé")}</th><th>${T("État")}</th><th></th></tr></thead><tbody>');
      ETAT.liens.forEach(function(l){
        var u = (l.maxUsages > 0) ? (l.usages + ' / ' + l.maxUsages) : (l.usages + ' / ∞');
        h.push('<tr data-id="' + esc(l.id) + '" class="' + CK.classe(l) + '">'
          + CK.td(l)
          + '<td><div class="rf-prod"><span class="rf-av" aria-hidden="true">' + esc(initiales(l.etiquette || l.destinataire)) + '</span>'
          + '<div style="min-width:0"><div class="rf-nom">' + esc(l.etiquette || l.destinataire || '—') + '</div>'
          + '<div class="rf-sous">' + (l.destinataire && l.etiquette ? '<span>' + esc(l.destinataire) + '</span><span>·</span>' : '')
          + '<span>' + esc(GENRES[l.genre] || l.genre) + '</span></div></div></div></td>'
          + '<td>' + esc(nomCompte(l.staffId) || '—') + '</td>'
          + '<td class="mono"><b>' + u + '</b></td>'
          + '<td>' + jour(l.expireLe) + '</td>'
          + '<td>' + jour(l.creeLe) + '<div class="rf-sous">' + esc(l.creePar || '') + '</div></td>'
          + '<td><span class="rf-pill ' + (TON_ETAT[l.etat] || '') + '">' + esc(ETATS[l.etat] || l.etat) + '</span></td>'
          + '<td style="white-space:nowrap">'
            + '<button class="mini" data-copier="' + esc(l.url) + '" title="${T("Copier l’adresse du lien")}"><span class="ic">📋</span> ${T("Copier")}</button> '
            + (l.etat === 'actif'
                ? '<button class="mini" data-renvoyer="' + esc(l.id) + '"><span class="ic">✉</span> ${T("Renvoyer")}</button> '
                  + '<button class="mini dgr" data-revoquer="' + esc(l.id) + '">'
                  + '${T("Révoquer")}' + '</button> '
                /* ⚠ SUPPRIMER N EST OFFERT QUE SUR UN LIEN PERIME (#30). Sur un
                   lien ACTIF, le retirer le rendrait invisible ici tout en le
                   laissant fonctionner pour qui a l adresse : une porte ouverte
                   qu on ne voit plus. Il faut le revoquer d abord. */
                : '<button class="mini dgr" data-supprimer="' + esc(l.id) + '" '
                  + 'title="${T("Retirer de la liste — le journal de ses accès est conservé")}">'
                  + '<span class="ic">🗑</span> ${T("Supprimer")}' + '</button> ')
            + '<button class="mini" data-journal="' + esc(l.id) + '">${T("Journal")}</button>'
          + '</td></tr>');
        if (RENVOI && RENVOI.id === l.id) h.push(ligneRenvoi(l));
        if (l.revoqueLe) {
          h.push('<tr><td colspan="2"></td><td colspan="6" class="dt">${T("Révoqué le")} ' + quand(l.revoqueLe)
            + '${T(" par ")}' + esc(l.revoquePar || '?')
            + (l.motif ? ' — ' + esc(l.motif) : '') + '</td></tr>');
        }
      });
      h.push('</tbody></table></div>');
    }
    h.push('</div>');

    corps.innerHTML = h.join('');
    CK.apres();
    brancherLiens();
  }
  // Les cases et la barre d actions : les autres boutons sont branches un par un (brancherLiens).
  corps.addEventListener('click', function(ev){ if (CK.clic(ev)) return; });

  /* Renvoyer un lien déjà émis.
     ⚠⚠ « RENVOYER LE MOT DE PASSE » N'EXISTE PAS, et ce n'est pas une lacune :
     la base n'en garde que l'empreinte, ce qui est précisément ce qui fait
     qu'une fuite n'ouvre aucun lien. On peut renvoyer le LIEN, ou en POSER UN
     NOUVEAU et l'envoyer — auquel cas l'ancien cesse aussitôt de fonctionner.
     L'écran le dit AVANT le clic, pas après.
     ⚠ Sans objet pour une inscription : ce lien emprunte le mot de passe du
     compte, et lui en poser un le couperait de ce qui le tient à jour. */
  var RENVOI = null;

  function ligneRenvoi(l){
    var inscription = (l.genre === 'inscription');
    return '<tr><td colspan="2"></td><td colspan="6">'
      + '<div class="carte" style="margin:.3rem 0">'
      + '<h2>${T("Renvoyer ce lien")}</h2>'
      + '<label for="rv-a">${T("Adresse")}</label>'
      + '<input id="rv-a" type="email" value="' + esc(RENVOI.a || l.destinataire || '') + '" '
      + 'placeholder="${T("personne@exemple.com")}">'
      + (inscription
          ? ''
          : '<label style="margin-top:.5rem">${T("Ce que contient le courriel")}</label>'
            + '<label style="margin:.2rem 0 0;font-size:.78rem;color:var(--tx)">'
            + '<input type="radio" name="rv-quoi" value="lien" style="width:auto;margin-right:.4rem"'
            + (RENVOI.quoi === 'lien' ? ' checked' : '') + '>${T("Le lien seul")}</label>'
            + '<label style="margin:.15rem 0 0;font-size:.78rem;color:var(--tx)">'
            + '<input type="radio" name="rv-quoi" value="mdp" style="width:auto;margin-right:.4rem"'
            + (RENVOI.quoi === 'lien' ? '' : ' checked') + '>${T("Le lien, et un nouveau mot de passe ")}<strong>${T("affiché ici")}</strong></label>'
            + '')
      + '<div class="barreoutils" style="margin-top:.5rem">'
      + '<button class="prim" id="rv-envoyer">${T("Envoyer")}</button>'
      + '<span class="droite"><button id="rv-annuler">${T("Annuler")}</button></span></div>'
      + '</div></td></tr>';
  }

  function renvoyer(l){
    var a = document.getElementById('rv-a');
    var b = document.getElementById('rv-envoyer');
    if (!a || !a.value.trim()) { dire('${T("Indiquez une adresse de courriel.")}', 'err'); return; }
    var adresse = a.value.trim();
    /* ⚠ L ADRESSE SE VALIDE ICI, AVANT TOUT APPEL (2026-10-25, audit) : le serveur
       ne la refusait qu APRES avoir change le mot de passe — l ancien ne marchait
       plus et le nouveau n etait montre a personne. */
    if (!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(adresse)) { dire('${T("Courriel invalide : ")}' + adresse, 'err'); return; }
    var coche = corps.querySelector('input[name="rv-quoi"]:checked');
    var avecMdp = !!(coche && coche.value === 'mdp');
    b.disabled = true;

    var neuf = avecMdp
      ? appeler('liens:motdepasse', [l.id])
      : Promise.resolve({ ok: true, mdp: '' });

    dire(avecMdp ? '${T("Nouveau mot de passe…")}' : '${T("Envoi du courriel…")}');
    neuf.then(function(r){
      if (!r.ok) { b.disabled = false; dire(expliquer(r), 'err'); return; }
      /* ⚠ LE MOT DE PASSE N'EST JAMAIS ÉCRIT DANS LE COURRIEL (sa règle du 2026-10-06) : le
         site le dépose au COFFRE et le courriel porte un lien chiffré, une seule lecture,
         24 heures, ouvert après confirmation de l'adresse. Il s'affiche aussi ici. */
      return appeler('liens:courriel', [{
        destinataire: adresse, url: l.url, mdp: r.mdp || '', echeance: jour(l.expireLe)
      }]).then(function(e){
        b.disabled = false;
        if (!e.ok) {
          /* ⚠ LE MOT DE PASSE A DEJA CHANGE (2026-10-25, audit) : s il n est pas
             montre maintenant, le lien devient inutilisable et personne ne le
             connait. On le montre quand meme, en disant que le courriel n est pas parti. */
          if (avecMdp && r.mdp) {
            RENVOI = null;
            dire('${T("Mot de passe changé, mais le courriel n’est pas parti :")} ' + expliquer(e), 'err');
            charger(false);
            montrerMdpLien(r.mdp, adresse, true);
          } else dire(expliquer(e), 'err');
          return;
        }
        RENVOI = null;
        dire(avecMdp
          ? ('${T("Courriel envoyé à ")}' + adresse + '${T(" avec un lien sécurisé vers le nouveau mot de passe. L’ancien ne fonctionne plus.")}')
          : ('${T("Courriel envoyé à ")}' + adresse + '.'), 'bon');
        charger(false);
        if (avecMdp && r.mdp) montrerMdpLien(r.mdp, adresse);
      });
    });
  }

  // Le nouveau mot de passe d'un lien renvoyé : à l'écran, jamais dans le courriel.
  /* ⚠ (2026-10-25, audit) LA BOITE PREND LES JETONS DU SOCLE (szc-voile /
     szc-boite) : elle s ecrivait en var(--bg2,#fff), un jeton qui n existe pas,
     donc blanc — avec le texte clair du mode nuit dessus, le mot de passe montre
     UNE SEULE FOIS etait illisible. << sansCourriel >> : le courriel n est pas parti,
     la boite le dit au lieu d annoncer un lien qui n existe pas. */
  function montrerMdpLien(mdp, adresse, sansCourriel){
    var vieux = document.getElementById('sur-mdp'); if (vieux) vieux.remove();
    var sur = document.createElement('div'); sur.className = 'szc-voile'; sur.id = 'sur-mdp';
    sur.innerHTML = '<div class="szc-boite" role="dialog" aria-modal="true">'
      + '<h3 style="margin:0 0 8px">${T("Nouveau mot de passe d’ouverture")}</h3>'
      + '<p style="margin:0 0 10px;font-size:.85rem">' + (sansCourriel
          ? '${T("Le courriel n’est pas parti : remettez ce mot de passe vous-même. L’ancien ne fonctionne plus.")}'
          : '${T("Le courriel envoyé à ")}' + esc(adresse) + '${T(" contient un lien sécurisé (une seule lecture, 24 heures) vers ce mot de passe.")}') + '</p>'
      + '<div style="display:flex;gap:8px"><input id="mdp-l" readonly value="' + esc(mdp) + '" aria-label="${T("Mot de passe d’ouverture")}" style="flex:1;font-family:Consolas,monospace;font-size:18px;letter-spacing:.06em;background:var(--v05);color:var(--tx);border:1px solid var(--v16)">'
      + '<button id="mdp-l-copier"><span class="ic">📋</span> ${T("Copier")}</button></div>'
      + '<div class="barreoutils" style="margin-top:12px"><span class="droite"><button id="mdp-l-x">${T("Fermer")}</button></span></div></div>';
    document.body.appendChild(sur);
    document.getElementById('mdp-l-x').onclick = function(){ sur.remove(); };
    var cp = document.getElementById('mdp-l-copier');
    cp.onclick = function(){ copier(document.getElementById('mdp-l'), cp); };
    cp.focus();
  }

  function carteNeuf(){
    var n = ETAT.neuf;
    return '<div class="carte neuf"><h2>${T("Lien fabriqué")}</h2>'
      + '<label for="n-url">${T("Adresse à remettre")}</label>'
      + '<input id="n-url" type="text" readonly value="' + esc(n.url) + '">'
      + '<div class="barreoutils" style="margin-top:.4rem"><button id="n-copier"><span class="ic">📋</span> ${T("Copier")}</button>'
      + '<span class="aide">' + (n.maxUsages > 0
            ? (n.maxUsages === 1 ? '${T("Utilisable une seule fois")}' : ('${T("Utilisable ")}' + n.maxUsages + '${T(" fois")}'))
            : '${T("Utilisations illimitées")}')
        + '${T(" · échéance le ")}' + jour(n.expire) + '</span></div>'
      + (n.mdpCompte
          ? ''
          : '<label style="margin-top:.6rem">${T("Mot de passe d’ouverture")}</label>'
            + '<div class="gros" id="n-mdp-vue">' + esc(n.mdp) + '</div>'
            /* Meme cas que comptable.js : hors ecran, mais atteignable au
               clavier. On le retire du lecteur d ecran ET de la tabulation. */
            + '<input id="n-mdp" type="text" readonly aria-hidden="true" tabindex="-1" value="' + esc(n.mdp) + '" style="position:absolute;left:-9999px">'
            + '<div class="barreoutils" style="margin-top:.4rem">'
            + '<button id="n-copier-mdp"><span class="ic">📋</span> ${T("Copier le mot de passe")}</button></div>'
            + '<p class="aide"><strong>${T("Il ne sera plus jamais affiché")}</strong>${T(" — la base n’en garde ")}'
            + '${T("que l’empreinte. Notez-le ou envoyez-le maintenant, et de préférence par un autre ")}'
            + '${T("canal que le lien.")}</p>')
      + '<div class="duo" style="margin-top:.6rem">'
      + '<div><label for="n-a">${T("Envoyer le lien par courriel à")}</label>'
      + '<input id="n-a" type="email" value="' + esc(n.destinataire || '') + '" placeholder="${T("personne@exemple.com")}"></div>'
      + '</div>'
      + '<div class="barreoutils" style="margin-top:.5rem">'
      + '<button class="prim" id="n-envoyer">${T("Envoyer")}</button>'
      + '<span class="droite"><button id="n-fermer">${T("Fermer")}</button></span></div>'
      + '</div>';
  }

  function formulaire(){
    var opts = ETAT.comptes.map(function(c){
      return '<option value="' + esc(c.id) + '">' + esc(c.nom) + (c.courriel ? ' — ' + esc(c.courriel) : '') + '</option>';
    }).join('');
    /* ⚠ DANS UNE BOITE (2026-10-04) : pose au-dessus de la liste, il la
       poussait hors de vue et la fenetre defilait (sonde des formulaires). */
    return '<div class="voile" id="f-voile"><div class="boite" role="dialog" aria-modal="true" aria-label="${T("Nouveau lien")}">'
      + '<div class="bt-tete"><h3>${T("Nouveau lien")}</h3></div><div class="bt-corps">'
      + '<div class="duo">'
      + '<div><label for="f-etiquette">${T("Pour qui / pourquoi")}</label>'
      + '<input id="f-etiquette" type="text" placeholder="${T("ex. Poste de la boutique")}"></div>'
      + '<div><label for="f-courriel">${T("Courriel du destinataire")}</label>'
      + '<input id="f-courriel" type="email" placeholder="${T("facultatif")}"></div>'
      + '</div>'
      + '<div class="duo">'
      + '<div><label for="f-compte">${T("Rattacher à un compte")}</label>'
      + '<select id="f-compte"><option value="">${T("Aucun")}</option>' + opts + '</select></div>'
      + '<div><label for="f-duree">${T("Validité")}</label><select id="f-duree">'
      + '<option value="1">${T("1 heure")}</option><option value="4">${T("4 heures")}</option>'
      + '<option value="24" selected>${T("24 heures")}</option><option value="72">${T("3 jours")}</option>'
      + '<option value="168">${T("7 jours")}</option><option value="720">${T("30 jours")}</option></select></div>'
      + '<div><label for="f-usages">${T("Utilisations")}</label><select id="f-usages">'
      + '<option value="1" selected>${T("Une seule fois")}</option><option value="2">${T("2 fois")}</option>'
      + '<option value="3">${T("3 fois")}</option><option value="5">${T("5 fois")}</option>'
      + '<option value="0">${T("Illimitées")}</option></select></div>'
      + '</div>'
      + '<p class="aide">${T("Un mot de passe d’ouverture est engendré au hasard&nbsp;: il ne sera ")}'
      + '${T("affiché qu’une seule fois, juste après la création.")}</p>'
      + '</div><div class="pied-boite"><button id="f-annuler">${T("Annuler")}</button>'
      + '<button class="prim" id="f-creer">${T("Fabriquer")}</button></div>'
      + '</div></div>';
  }

  /* ══ LE BROUILLON DU FORMULAIRE DE LIEN ═══════════════════════
     Cinq champs, dont une etiquette et un courriel recopies d ailleurs. Le
     formulaire se replie au moindre clic sur << Nouveau lien >> (c est une
     bascule) et sur << Annuler >>. */
  var BR_CHAMPS = ['f-etiquette', 'f-courriel', 'f-compte', 'f-duree', 'f-usages'];
  szBrouillonBrancher({
    portee: 'lien-installation',
    libelle: '${T("Un lien")}',
    ttlMin: 720,
    cle: function(){ return '__new__'; },
    actif: function(){ return !!(ETAT && ETAT.formulaire); },
    valeurs: function(){ return szBrouillonDuDom(BR_CHAMPS, []); },
    /* La duree et le nombre d usages ont un defaut : ils ne disent pas qu on a
       commence a travailler. Le compte non plus — c est le premier de la liste. */
    rempli: function(){
      var v = szBrouillonDuDom(BR_CHAMPS, []); if (!v) return false;
      return szBrouillonQuelqueChose(v, ['f-etiquette', 'f-courriel']);
    },
    remplir: function(v){ szBrouillonAuDom(v); },
  });
  szBrouillonEcouter();

  function brancherLiens(){
    var bn = document.getElementById('b-nouveau');
    /* ⚠ C EST UNE BASCULE : le meme bouton ouvre ET replie. On ecrit donc
       MAINTENANT avant de replier, et l on propose apres avoir ouvert. */
    /* (2026-11-27, phase 2) Le formulaire s ouvre dans une VRAIE FENETRE (szBoite) ; la liste se recharge
       a sa fermeture. La bascule reste pour le repli (formulaire ouvert ici). */
    if (bn) bn.onclick = function(){
      if (ETAT.formulaire) { szBrouillonMaintenant(); ETAT.formulaire = false; dessinerLiens(); return; }
      ouvrirNouveau();
    };
    var br = document.getElementById('b-recharger');
    if (br) br.onclick = function(){ charger(true); };

    var fc = document.getElementById('f-creer');
    if (fc) fc.onclick = creer;
    var fa = document.getElementById('f-annuler');
    if (fa) fa.onclick = function(){ szFermerBoite(function(){ ETAT.formulaire = false; dessinerLiens(); }); };
    var fv = document.getElementById('f-voile');

    var nc = document.getElementById('n-copier');
    if (nc) nc.onclick = function(){ copier(document.getElementById('n-url'), nc); };
    var nm = document.getElementById('n-copier-mdp');
    if (nm) nm.onclick = function(){ copier(document.getElementById('n-mdp'), nm); };
    var nf = document.getElementById('n-fermer');
    if (nf) nf.onclick = function(){ ETAT.neuf = null; dessinerLiens(); };
    var ne = document.getElementById('n-envoyer');
    if (ne) ne.onclick = envoyer;

    Array.prototype.forEach.call(corps.querySelectorAll('[data-copier]'), function(b){
      b.onclick = function(){
        var z = document.createElement('input');
        z.value = b.getAttribute('data-copier');
        document.body.appendChild(z);
        z.select();
        var fait = false;
        try { fait = document.execCommand('copy'); } catch (e) { fait = false; }
        z.remove();
        dire(fait ? '${T("Adresse copiée.")}' : '${T("Copie refusée par le système.")}', fait ? 'bon' : 'err');
      };
    });
    Array.prototype.forEach.call(corps.querySelectorAll('[data-renvoyer]'), function(b){
      b.onclick = function(){
        var id = b.getAttribute('data-renvoyer');
        // ⚠ LE MOT DE PASSE NEUF EST LE DEFAUT (demande du 2026-08-09) : on renvoie
        // un lien parce que la personne n arrive pas a entrer, et le mot de passe
        // est justement ce qu elle a le plus de chances d avoir perdu.
        RENVOI = (RENVOI && RENVOI.id === id) ? null : { id: id, quoi: 'mdp', a: '' };
        dessinerLiens();
      };
    });
    var rvE = document.getElementById('rv-envoyer');
    if (rvE && RENVOI) {
      var cible = null;
      for (var i = 0; i < ETAT.liens.length; i++) {
        if (ETAT.liens[i].id === RENVOI.id) { cible = ETAT.liens[i]; break; }
      }
      if (cible) rvE.onclick = function(){ renvoyer(cible); };
    }
    var rvA = document.getElementById('rv-annuler');
    if (rvA) rvA.onclick = function(){ RENVOI = null; dessinerLiens(); };

    Array.prototype.forEach.call(corps.querySelectorAll('[data-revoquer]'), function(b){
      b.onclick = function(){ revoquer(b.getAttribute('data-revoquer')); };
    });
    Array.prototype.forEach.call(corps.querySelectorAll('[data-supprimer]'), function(b){
      b.onclick = function(){ supprimer(b.getAttribute('data-supprimer')); };
    });
    Array.prototype.forEach.call(corps.querySelectorAll('[data-journal]'), function(b){
      b.onclick = function(){
        /* Le journal D UN lien reste ICI : c est le seul endroit qui sache de
           QUEL lien il s agit. Le journal COMPLET, lui, a demenage dans la
           fenetre Journaux (#31) — l onglet du haut y renvoie. */
        VUE = 'journal';
        marquerOnglets();
        chargerJournal('', b.getAttribute('data-journal'));
      };
    });
  }

  function ouvrirNouveauIci(){ ETAT.formulaire = true; dessinerLiens(); szBrouillonProposer(); }
  /* sansReprise : l ouverture directe ouvre le formulaire ici sans proposer de brouillon, comme avant. */
  function ouvrirNouveau(sansReprise){
    szBoite('nouveau', null, sansReprise ? function(){ ETAT.formulaire = true; dessinerLiens(); } : ouvrirNouveauIci)
      .then(function(r){ if (r) charger(false); });
  }

  function creer(){
    var e = document.getElementById('f-etiquette');
    var c = document.getElementById('f-courriel');
    var s = document.getElementById('f-compte');
    var d = document.getElementById('f-duree');
    var u = document.getElementById('f-usages');
    var b = document.getElementById('f-creer');
    b.disabled = true;
    dire('${T("Fabrication du lien…")}');
    appeler('liens:creer', [{
      etiquette: e ? e.value.trim() : '',
      destinataire: c ? c.value.trim() : '',
      staffId: s ? s.value : '',
      heures: d ? d.value : '24',
      usages: u ? u.value : '1'
    }]).then(function(r){
      b.disabled = false;
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      ETAT.neuf = { url: r.url, mdp: r.mdp, mdpCompte: !!r.mdpCompte, expire: r.expire,
                    maxUsages: r.maxUsages, destinataire: c ? c.value.trim() : '' };
      szBrouillonJeter();
      ETAT.formulaire = false;
      dire('${T("Lien fabriqué.")}', 'bon');
      charger(false);
    });
  }

  function envoyer(){
    var a = document.getElementById('n-a');
    var b = document.getElementById('n-envoyer');
    if (!a || !a.value.trim()) { dire('${T("Indiquez une adresse de courriel.")}', 'err'); return; }
    b.disabled = true;
    dire('${T("Envoi du courriel…")}');
    appeler('liens:courriel', [{
      destinataire: a.value.trim(), url: ETAT.neuf.url, mdp: ETAT.neuf.mdpCompte ? '' : (ETAT.neuf.mdp || ''), echeance: jour(ETAT.neuf.expire)
    }]).then(function(r){
      b.disabled = false;
      dire(r.ok ? ('${T("Courriel envoyé à ")}' + a.value.trim() + '.') : expliquer(r), r.ok ? 'bon' : 'err');
    });
  }

  /* ⚠ TOUTE CONFIRMATION EST UNE BOITE A PART (2026-10-15) : szConfirmer du socle,
     dessinee par la page (pas confirm(), qui bloque le processus). Confirme, on
     arme PUIS on rappelle le geste : le second passage agit comme avant. */
  var ARME = '';
  function nomLien(id){
    var l = (ETAT.liens || []).filter(function(x){ return x.id === id; })[0];
    return l ? (l.etiquette || l.destinataire || '') : '';
  }
  function revoquer(id){
    if (ARME !== id) {
      szConfirmer({ danger: true, titre: '${T("Révoquer le lien")}',
        texte: '${T("Le lien")}' + ' « ' + nomLien(id) + ' » ' + '${T("cessera immédiatement de fonctionner, y compris pour une personne qui l’a déjà ouvert. La révocation sera inscrite au journal. Cette action est irréversible.")}',
        oui: '${T("Révoquer le lien")}' }).then(function(ok){ if (ok) { ARME = id; revoquer(id); } });
      return;
    }
    ARME = '';
    dire('${T("Révocation…")}');
    appeler('liens:revoquer', [id, '']).then(function(r){
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      dire('${T("Lien révoqué. La révocation est inscrite au journal.")}', 'bon');
      charger(false);
    });
  }

  /* Retirer de la liste un lien PERIME (#30).
     ⚠ ON DIT CE QUI RESTE, PAS SEULEMENT CE QUI PART : le journal de ses acces
     est conserve — qui a ouvert la page, qui a telecharge, quand. C est une
     trace de securite, et l effacer avec le lien laisserait un trou dans
     l historique la ou quelqu un voudrait regarder apres coup. */
  function supprimer(id){
    if (ARME !== 'sup:' + id) {
      szConfirmer({ danger: true, titre: '${T("Retirer le lien de la liste")}',
        texte: '${T("Le lien")}' + ' « ' + nomLien(id) + ' » ' + '${T("sera retiré de la liste. Son journal d’accès est conservé et reste consultable.")}',
        oui: '${T("Retirer le lien")}' }).then(function(ok){ if (ok) { ARME = 'sup:' + id; supprimer(id); } });
      return;
    }
    ARME = '';
    dire('${T("Suppression…")}');
    appeler('liens:supprimer', [id]).then(function(r){
      if (!r.ok) { dire(expliquer(r), 'err'); dessinerLiens(); return; }
      dire('${T("Lien retiré de la liste — son journal d’accès reste consultable.")}', 'bon');
      charger(false);
    });
  }

  // ════════════════════════════════════════════════════════════════════════
  // VUE « JOURNAL »
  // ════════════════════════════════════════════════════════════════════════
  function dessinerJournal(filtre, lien){
    var h = [];
    h.push('<div class="barreoutils">'
      + '<label style="margin:0" for="j-canal">${T("Canal")}</label>'
      + '<select id="j-canal" style="width:auto">'
      + '<option value="">${T("Tous")}</option>'
      + '<option value="telechargement"' + (filtre === 'telechargement' ? ' selected' : '') + '>${T("Installation")}</option>'
      + '<option value="comptable"' + (filtre === 'comptable' ? ' selected' : '') + '>${T("Comptable")}</option>'
      + '<option value="courriel"' + (filtre === 'courriel' ? ' selected' : '') + '>${T("Courriel")}</option>'
      + '</select>'
      + (lien ? '<span class="pill g">${T("Lien ")}' + esc(lien.slice(0, 8)) + '…</span>'
                + '<button class="mini" id="j-tout">${T("Tout le journal")}</button>' : '')
      + '<span class="droite"><button id="j-vers-journaux" title="${T("Voir ce journal dans le module Journaux")}"><span class="ic">🔎</span> ${T("Dans Journaux")}</button>'
      + '<button id="j-recharger">${T("Recharger")}</button></span></div>');

    h.push('<div class="carte sz-pagee"><h2>${T("Accès aux liens")}</h2>');
    if (!ETAT.journal.length) {
      h.push('<div class="vide">${T("Aucun événement pour ce filtre.")}</div>');
    } else {
      /* ── PAGINATION AUTO (#30) ────────────────────────────────────────────
         Le journal deversait ses 500 evenements d un coup : on defilait pour
         retrouver un acces, et la fenetre agrandie n en montrait pas plus.
         Le nombre de lignes se MESURE maintenant sur la hauteur reelle
         (szAutoPagination, socle) — jamais devine. */
      var tot = ETAT.journal.length;
      var pages = Math.max(1, Math.ceil(tot / JPARPAGE));
      if (JPAGE >= pages) JPAGE = pages - 1;
      var vue = ETAT.journal.slice(JPAGE * JPARPAGE, JPAGE * JPARPAGE + JPARPAGE);
      h.push('<div class="liste"><table><thead><tr><th>${T("Quand")}</th><th>${T("Canal")}</th><th>${T("Événement")}</th>'
        + '<th>${T("Adresse IP")}</th><th>${T("Lien")}</th><th>${T("Détail")}</th></tr></thead><tbody>');
      vue.forEach(function(e){
        h.push('<tr>'
          + '<td class="dt" style="white-space:nowrap">' + quand(e.au) + '</td>'
          + '<td>' + esc(CANAUX[e.canal] || e.canal) + '</td>'
          + '<td>' + esc(EVENEMENTS[e.genre] || e.genre) + '</td>'
          + '<td class="mono">' + esc(e.ip || '—') + '</td>'
          + '<td class="mono">' + esc((e.lienId || '').slice(0, 8)) + '</td>'
          + '<td class="dt">' + esc(e.detail || '') + (e.qui ? ' · ' + esc(e.qui) : '') + '</td>'
          + '</tr>');
      });
      h.push('</tbody></table></div>');
      if (pages > 1) {
        h.push('<div class="pagi"><button class="mini" id="j-prec"' + (JPAGE <= 0 ? ' disabled' : '')
          + '>${T("‹ Précédent")}</button><span>${T("Page")} ' + (JPAGE + 1) + ' ${T("sur")} ' + pages
          + ' — ' + tot + ' ' + (tot > 1 ? '${T("événements")}' : '${T("événement")}') + '</span>'
          + '<button class="mini" id="j-suiv"' + (JPAGE >= pages - 1 ? ' disabled' : '')
          + '>${T("Suivant ›")}</button></div>');
      }
    }
    h.push('</div>');

    h.push('<div class="franc"><b>${T("Renseignements personnels.")}</b>${T(" Les adresses IP consignées ici")} '
      + '${T("sont conservées")} ' + ETAT.conservation + ' ${T("jours à des fins de sécurité et de traçabilité")} '
      + '${T("des accès. Les personnes en sont averties sur la page du lien, avant tout")} '
      + '${T("téléchargement, comme l’exige la Loi 25.")}</div>');

    corps.innerHTML = h.join('');
    var jc = document.getElementById('j-canal');
    if (jc) jc.onchange = function(){ chargerJournal(jc.value, lien); };
    var jr = document.getElementById('j-recharger');
    if (jr) jr.onclick = function(){ chargerJournal(filtre, lien); };
    var jt = document.getElementById('j-tout');
    if (jt) jt.onclick = function(){ chargerJournal(filtre, ''); };
    var jvj = document.getElementById('j-vers-journaux');
    if (jvj) jvj.onclick = function(){ if (P && P.ouvrirJournaux) P.ouvrirJournaux('comptable'); };
    var jp = document.getElementById('j-prec');
    if (jp) jp.onclick = function(){ JPAGE = Math.max(0, JPAGE - 1); dessinerJournal(filtre, lien); };
    var js = document.getElementById('j-suiv');
    if (js) js.onclick = function(){ JPAGE = JPAGE + 1; dessinerJournal(filtre, lien); };
    /* ⚠ MESURE APRES LE DESSIN, jamais avant : la hauteur reelle n existe
       qu une fois le tableau dans la page. Le socle ne rappelle que si le
       compte a CHANGE, donc pas de boucle de redessin. */
    szAutoPagination('.liste', function(n){
      JPARPAGE = n; JPAGE = 0; dessinerJournal(filtre, lien);
    });
  }

  function chargerJournal(canal, lien){
    dire('${T("Lecture du journal…")}');
    appeler('liens:journal', [{ canal: canal || '', lien: lien || '' }]).then(function(r){
      if (!r.ok) {
        corps.innerHTML = '<div class="carte"><div class="vide m-' + ((r && r.motif) || 'echec') + '">' + expliquer(r) + '</div></div>';
        dire(expliquer(r), 'err');
        return;
      }
      ETAT.journal = r.evenements || [];
      if (r.conservation) ETAT.conservation = r.conservation;
      dessinerJournal(canal || '', lien || '');
      dire('');
    });
  }

  // ════════════════════════════════════════════════════════════════════════
  function marquerOnglets(){
    document.getElementById('o-liens').classList.toggle('on', VUE === 'liens');
    document.getElementById('o-journal').classList.toggle('on', VUE === 'journal');
  }
  document.getElementById('o-liens').onclick = function(){
    VUE = 'liens'; marquerOnglets(); dessinerLiens();
  };
  /* ⚠ LE JOURNAL EST UNIFIE DANS LA FENETRE JOURNAUX (#31). Il vivait a DEUX
     endroits : ici, et dans Journaux — deux ecrans pour la meme chose, qui
     divergeaient au premier ajustement (celui de Journaux etait d ailleurs
     casse depuis toujours et n affichait rien). Cet onglet renvoie donc a
     l unique, au lieu d en tenir une copie.
     ⚠ On garde la vue LOCALE en repli : sur une coquille plus ancienne,
     P.ouvrirJournaux n existe pas, et il ne faut pas rendre le journal
     injoignable. */
  document.getElementById('o-journal').onclick = function(){
    if (P && P.ouvrirJournaux) {
      P.ouvrirJournaux('comptable');
      dire('${T("Le journal des accès est dans la fenêtre Journaux.")}', 'bon');
      return;
    }
    VUE = 'journal'; marquerOnglets(); chargerJournal('', '');
  };

  function charger(dire_le){
    if (dire_le) dire('${T("Lecture…")}');
    Promise.all([
      appeler('liens:liste'),
      appeler('liens:comptes'),
      appeler('liens:paquets')
    ]).then(function(rs){
      var l = rs[0], c = rs[1], p = rs[2];
      if (!l.ok) {
        corps.innerHTML = '<div class="carte"><div class="vide">' + expliquer(l) + '</div></div>';
        dire(expliquer(l), 'err');
        return;
      }
      ETAT.liens = l.liens || [];
      ETAT.comptes = (c && c.ok) ? (c.comptes || []) : [];
      if (p && p.ok) { ETAT.version = p.version || ''; ETAT.paquets = p.paquets || []; }
      var actifs = ETAT.liens.filter(function(x){ return x.etat === 'actif'; }).length;
      sous.textContent = (ETAT.version ? ('${T("Version publiée :")} ' + ETAT.version + ' · ') : '')
        + actifs + ' ' + (actifs > 1 ? '${T("liens actifs")}' : '${T("lien actif")}');
      dessinerLiens();
      if (dire_le) dire('');
      if (OUVRIR_NOUVEAU) { OUVRIR_NOUVEAU = false; ouvrirNouveau(true); }
      // En fenetre fille (szBoite) : on rouvre la boite demandee, seule a l ecran.
      szBoiteSiDemandee({ nouveau: ouvrirNouveauIci });
    });
  }

  marquerOnglets();
  if (VUE === 'journal') chargerJournal('', '');
  else charger(true);
})();
</script></body></html>`;
}

module.exports = { pageLiens };
