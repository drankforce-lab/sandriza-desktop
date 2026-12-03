'use strict';

/*
 * FENÊTRE « CHAT EN LIGNE » — NATIVE (1.69.0, palier 4)
 * =============================================================================
 * La file des conversations et le suivi de satisfaction : la liste (avec le
 * nombre en attente), la conversation entière message par message, la réponse
 * sur place, le changement d'état, la suppression armée en deux clics.
 *
 * ⚠ NE COUVRE QUE LES OPÉRATIONS. La configuration du chat et celle de son
 * assistant IA sont des RÉGLAGES : les mêler ici aurait donné une fenêtre à
 * moitié écran de travail, à moitié panneau d'options.
 * ⚠⚠ CETTE PHRASE A COÛTÉ UN ÉCRAN. Elle disait « elles restent à l'écran web
 * et suivront avec la Configuration, au palier 5 » — sauf qu'elles n'ont jamais
 * suivi, et que cette fenêtre-ci prend TOUT l'écran `chat` depuis la 1.69.0.
 * Les réglages sont donc restés joignables NULLE PART pendant des semaines,
 * sans qu'aucun contrôle s'en aperçoive (il vérifiait que le natif existe, pas
 * qu'il couvre le même terrain). Ils ont maintenant leur fenêtre :
 * `chat-config.js`, section `config-chat` (3.9.0, #31).
 * ➡ UN PORTAGE PARTIEL DOIT LE DIRE ICI **ET** LAISSER UNE PORTE OUVERTE.
 *
 * ⚠ LA LISTE ATTEND LA RESYNCHRONISATION (chat:liste est ASYNCHRONE) : une
 * conversation ouverte depuis un autre appareil doit paraître. Sur quelqu'un
 * qui attend une réponse, une file périmée est pire qu'une file lente.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, JS_TUILES, CSS_JOUR, ICO, TETE } = require('./socle.js');

/* La langue du poste, resolue A LA GENERATION : la page naît dans la bonne
   langue. ⚠⚠ On ne traduit QUE ce qui se lit — jamais l echange, le nom de la
   visiteuse ni le commentaire qu elle a laisse (voir src/langue/chat.js). */
const T = require('../langue').tr('chat');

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
/* La file et les commentaires en PAGES mesurees, jamais de glissiere (JS_PAGES du socle, 2026-10-12). */
.pile{display:flex;flex-direction:column;gap:.7rem}
.barreoutils{flex:0 0 auto;display:flex;gap:.5rem;align-items:center;flex-wrap:wrap}
.barreoutils .droite{margin-left:auto;display:flex;gap:.5rem;align-items:center;
  font-size:.78rem;color:var(--tx2)}
input,select,button,textarea{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.3rem .55rem}
input[type=search]{min-width:190px}
textarea{width:100%;min-height:4.5em;resize:vertical}
select,button{cursor:pointer}
input:focus,select:focus,button:focus,textarea:focus{outline:none;border-color:var(--or)}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.4;cursor:default}
button.mini{padding:.12rem .42rem;font-size:.74rem}
button.geste{padding:.14rem .5rem;font-size:.73rem;white-space:nowrap}
button.actif{border-color:var(--or);background:rgba(var(--or-rgb),.14)}
button.prim{background:#8f6f42;border-color:#a3824f;color:var(--tx-sur-accent);font-weight:600}
button.prim:hover:not(:disabled){background:#a3824f}
button.danger{border-color:rgba(239,68,68,.5);color:var(--tx-err2)}
button .n{display:inline-block;margin-left:.3rem;font-size:.6875rem;font-weight:700;
  background:rgba(148,163,184,.18);border-radius:99px;padding:0 .4rem}
button .n.hi{background:rgba(239,68,68,.28);color:var(--tx-err2)}
.tuiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:.5rem}
.tuile{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;padding:.5rem .65rem}
.tuile .lbl{font-size:.6875rem;text-transform:uppercase;letter-spacing:.06em;color:var(--tx2)}
.tuile .val{font-size:.95rem;font-weight:800;margin-top:.1rem}
.tuile .val.bon{color:var(--tx-ok)}.tuile .val.err{color:var(--tx-err)}
/* ── La refonte de l Inventaire (2026-09-25) ── */
.tuile.cliq{cursor:pointer;user-select:none;position:relative}
.tuile.cliq:hover{border-color:var(--or)}
.tuile.cliq::after{content:"›";position:absolute;top:.55rem;right:.8rem;font-size:1.1rem;color:var(--tx3)}
.tuile.on{border-color:var(--or)}
.tuile .val.att{color:var(--tx-att)}
.ligne{display:flex;align-items:center;gap:.8rem}
.ligne .gauche{flex:1 1 auto;min-width:0}
.tuile .sub{font-size:.6875rem;color:var(--tx2);margin-top:.1rem}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;
  padding:.6rem .75rem}
.carte h2{margin:0 0 .5rem;font-size:.72rem;text-transform:uppercase;
  letter-spacing:.07em;color:var(--tx2);font-weight:700}
.ligne{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;
  padding:.55rem .75rem;cursor:pointer}
.ligne:hover{border-color:var(--or)}
.ligne .haut{display:flex;align-items:center;gap:.55rem;flex-wrap:wrap}
.ligne .droite{margin-left:auto;text-align:right}
/* Les cases a cocher (gestes groupes, 2026-10-29) : la file est faite de <div>, pas d un tableau. La case vit
   dans un <span class="szk-c"> (le socle la reconnait a cette classe) ; la surbrillance de la ligne cochee
   est posee ici, le socle ne la pose que sur un <tr>. */
.ligne .lot-c{flex:0 0 auto;align-self:stretch;display:flex;align-items:center;justify-content:center;width:1.3rem;cursor:pointer}
.ligne.coche{border-color:rgba(var(--or-rgb),.6);background:rgba(var(--or-rgb),.1)}
.lot-rang{flex:0 0 auto;display:flex;align-items:center;gap:.5rem;margin:0 0 .55rem}
.lot-rang .szk-barre{flex:1 1 auto;margin:0}
.lot-rang .lot-tout{flex:0 0 auto;display:flex;align-items:center;justify-content:center;width:1.3rem;
  margin-left:calc(.75rem + 1px);cursor:pointer}
.dt{font-size:.72rem;color:var(--tx2)}
.pill{display:inline-block;font-size:.6875rem;padding:.06rem .5rem;border-radius:99px;white-space:nowrap}
.pill.bon{background:rgba(34,197,94,.14);color:var(--tx-ok)}
.pill.att{background:rgba(245,158,11,.16);color:var(--tx-att)}
.pill.err{background:rgba(239,68,68,.16);color:var(--tx-err)}
.pill.neutre{background:rgba(148,163,184,.16);color:var(--tx-gris2)}
.voile{position:fixed;inset:0;background:rgba(6,10,18,.72);display:flex;
  align-items:center;justify-content:center;z-index:50;padding:1rem}
.boite{background:var(--f-carte2);border:1px solid var(--v14);border-radius:13px;
  max-width:42rem;width:100%;max-height:88vh;display:flex;flex-direction:column;padding:.9rem 1rem}
.boite h3{margin:0 0 .5rem;font:700 .98rem/1.3 Georgia,serif;display:flex;
  align-items:center;gap:.5rem;flex-wrap:wrap}
.fil{flex:1 1 auto;min-height:6rem;overflow-y:auto;display:flex;flex-direction:column;
  gap:.4rem;padding:.5rem;background:var(--v03);border-radius:9px;
  border:1px solid var(--v07)}
.bulle{max-width:78%;padding:.4rem .65rem;border-radius:11px;font-size:.86rem;
  white-space:pre-wrap;overflow-wrap:anywhere}
.bulle.visiteur{align-self:flex-start;background:var(--v07)}
.bulle.agent{align-self:flex-end;background:rgba(var(--or-rgb),.16);border:1px solid rgba(var(--or-rgb),.3)}
.bulle.bot{align-self:flex-start;background:rgba(56,189,248,.12);border:1px solid rgba(56,189,248,.25)}
.bulle .qd{display:block;font-size:.6875rem;color:var(--tx2);margin-top:.15rem}
.pied-boite{display:flex;gap:.5rem;justify-content:flex-end;margin-top:.7rem;flex-wrap:wrap}
/* (2026-10-19, audit — lot VOLUME 2) LA SAISIE AGRANDIE, MAIS BORNEE. Elle s ouvre plus haute (6,5 lignes)
   et grandit a la poignee, mais jamais au-dela de min(14rem, 30vh) : passe cette hauteur, elle defile EN
   ELLE-MEME. Le fil cede la place (min-height:0, flex 1 1), la saisie et les boutons ne cedent jamais
   (flex 0 0) : les boutons d envoi restent dans la fenetre, quelle que soit la longueur de la reponse. */
.boite .fil{min-height:0;flex:1 1 auto}
.boite .ch-saisie{flex:0 0 auto;margin-top:.6rem;min-height:0}
.boite .pied-boite{flex:0 0 auto}
#ch-reponse{min-height:6.5em;max-height:min(14rem,30vh);overflow-y:auto;resize:vertical;box-sizing:border-box;display:block}
.vide{padding:1.3rem .6rem;text-align:center;color:var(--tx2);font-size:.84rem}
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
/* La tête refaite (2026-10-15, lot F). */
.ch-renvoi{font-size:.74rem;color:var(--tx2);text-align:right}
/* ══ LOT F (2026-10-26) ══ ① Les listes a la HAUTEUR DE LEURS LIGNES (avant : la carte s etirait jusqu au pied
   pour une ligne), et elles retrecissent — donc vont en pages — quand elles ne tiennent plus.
   ② Le filtre d etat de la file en boutons a choix AU MOT SEUL : les tuiles qui le portaient sont repliees
   par la regle des chiffres (szTuiles rend '' hors du tableau de bord), le filtre n etait plus atteignable.
   ③ La satisfaction : un resume (taux, barre coupee, legende) — elle n avait plus aucun chiffre. */
.corps>.sz-pagee{flex:0 1 auto;min-height:5rem}
.corps>.sz-pagee>[data-pages]{flex:0 1 auto}
.ch-filtres{margin-left:.6rem}
.ch-sat{display:flex;align-items:baseline;gap:.6rem;margin-bottom:.7rem}
.ch-sat b{font-size:1.6rem;font-weight:750;line-height:1}
.ch-sat span{font-size:.82rem;color:var(--tx2)}
.ch-barre{display:flex;height:.7rem;border-radius:99px;overflow:hidden;background:var(--v10);gap:2px}
.ch-barre i{display:block;height:100%}
.ch-leg{display:flex;flex-wrap:wrap;gap:.4rem 1.6rem;margin-top:.6rem;font-size:.82rem}
.ch-leg span{display:inline-flex;align-items:center;gap:.45rem}
.ch-leg i{width:.6rem;height:.6rem;border-radius:3px}
.ch-note{font-size:.74rem;color:var(--tx2);margin-top:.6rem}
.ch-com{display:flex;align-items:flex-start;gap:.8rem;padding:.55rem 0;border-top:1px solid var(--v055)}
.ch-com:first-child{border-top:none}
.ch-com .rf-pill{min-width:6.6rem;justify-content:center}
.ch-com .tx{flex:1 1 auto;min-width:0}
.ch-com .tx div{font-size:.86rem;white-space:pre-wrap;overflow-wrap:anywhere}
.ch-com .tx small{display:block;font-size:.72rem;color:var(--tx2);margin-top:.15rem}
`;

/** Page complète de la fenêtre native « Chat en ligne ». */
function pageChat() {
  return `${TETE()}
<title>${T("Chat en ligne — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.chat}</span><h1>${T("Chat en ligne")}</h1>
  <span class="sous" id="sous"></span></div>
<div class="corps" id="corps"><div class="vide charge">${T("Chargement… (les conversations se resynchronisent)")}</div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}${JS_TUILES('chat')}
  var msg = document.getElementById('msg');
  var corps = document.getElementById('corps');
  var sous = document.getElementById('sous');

  var D = null;
  var ONGLET = 'file';       // file | satisfaction
  var FILTRE = '';           // '' | pending | open | closed
  var Q = '';
  var DETAIL = null;
  var SUPPR_ARME = false;
  /* (2026-10-25, audit) LA REPONSE EN COURS, PAR CONVERSATION. La boite se redessine (changer l etat,
     fenetre ramenee, actualisation) et recreait un champ VIDE : la reponse tapee partait sans un mot.
     Elle vit ici, reposee a chaque dessin, et n est effacee qu une fois envoyee ou abandonnee. */
  var REP = {};

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  /* Le bandeau de message : une seule regle, dans le socle (szDire) —
     tout verdict s efface seul apres cinq secondes, sauf ce qui se termine
     par des points de suspension, qui annonce un travail en cours. */
  function dire(t, cl, ci){ szDire(t, cl, ci); }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne donne pas accès au chat.")}',
    conversation_fermee: '${T("Cette conversation a été fermée depuis un autre poste : elle n’a pas été rouverte.")}',
    indisponible:       '${T("L’administration n’est pas encore chargée dans la fenêtre principale.")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    introuvable:        '${T("Cette conversation n’existe plus.")}',
    vide:               '${T("Écrivez une réponse avant de l’envoyer.")}',
    statut:             '${T("État inconnu.")}',
    echec:              '${T("L’opération a échoué.")}'
  };
  function expliquer(r){
    var m = r && r.motif;
    var t = MOTIFS[m] || ('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + esc(m || '?') + '.');
    if (r && r.detail) t += ' (' + esc(String(r.detail).slice(0, 140)) + ')';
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

  /* LES GESTES GROUPES (2026-10-29, sa demande : cases toujours visibles). Fermer (chat:statut, valeur
     << closed >> — celle du choix d etat de la fiche) et Supprimer (chat:supprimer). Memes droits que la fiche :
     les deux n y paraissent qu avec D.peutModifier. Repondre reste une conversation a la fois.
     ⚠ LA FILE EST FAITE DE <div>, PAS D UN TABLEAU. La case du socle (CK.td / CK.th) est reprise telle quelle,
     sa cellule changee en <span> : szCoches la retrouve par .szk-c et [data-szk], seule la surbrillance (posee
     par le socle sur un <tr>) est refaite ici (lotSurligner).
     ⚠ << Tout cocher >> = ce qu on VOIT : le socle mesure la page affichee par le <tr> ; sans <tr>, il
     prendrait toute la file, pages cachees comprises. lignes() ne rend donc que les conversations affichees. */
  var CK = szCoches({
    zone: corps, barre: 'k-barre',
    lignes: function(){ return D ? lotVisibles(filtrees()) : []; },
    contexte: function(){ return ONGLET + '|' + FILTRE + '|' + Q; },   // un autre onglet, filtre ou recherche vide la selection
    id: function(r){ return r.id; },
    nom: function(r){ return r.nom || r.courriel || r.id; },
    fiche: function(r){ return Object.assign({}, r); },
    compte: ['${T("{0} conversation sélectionnée")}', '${T("{0} conversations sélectionnées")}'],
    actions: [
      { cle: 'fermer', libelle: '${T("Marquer fermées")}', prim: true, cache: function(){ return !(D && D.peutModifier); },
        pour: function(f){ return f.statut !== 'closed'; } },
      { cle: 'supprimer', libelle: '${T("Supprimer")}', danger: true, cache: function(){ return !(D && D.peutModifier); } }
    ],
    geste: function(cle, ids, tous){ return lotGeste(cle, ids, tous); }
  });
  function lotVisibles(L){
    var V = L.filter(function(r){ var c = corps.querySelector('[data-szk="' + String(r.id).replace(/"/g, '') + '"]');
      return !!(c && c.getClientRects && c.getClientRects().length); });
    return V.length ? V : L;
  }
  function lotCase(h){ return String(h).replace('<td', '<span').replace('<th', '<span').replace('</td>', '</span>').replace('</th>', '</span>'); }
  function lotSurligner(){
    corps.querySelectorAll('.ligne [data-szk]').forEach(function(c){ var l = c.closest('.ligne'); if (l) l.classList.toggle('coche', !!c.checked); });
  }
  function lotFiche(id){ return CK.fiches()[id] || {}; }
  function lotNom(id){ var f = lotFiche(id); return f.nom || f.courriel || id; }
  function lotMotif(r){ return (r && r.detail) ? String(r.detail) : expliquer(r); }
  function lotEcartes(ids, tous){
    var n = tous.length - ids.length;
    return n ? ' ' + szPl(n, '${T("{0} autre conversation sélectionnée est déjà fermée : elle ne change pas.")}', '${T("{0} autres conversations sélectionnées sont déjà fermées : elles ne changent pas.")}').split('{0}').join(n) : '';
  }
  function lotGeste(cle, ids, tous){
    if (!ids.length) return;
    var details = ids.slice(0, 8).map(function(id){ var f = lotFiche(id); return [f.nom || id, (f.courriel || '—') + ' · ' + (szTd(f.statutLibelle) || f.statut || '')]; })
      .concat(ids.length > 8 ? [['…', '${T("et {0} autres")}'.split('{0}').join(ids.length - 8)]] : []);
    if (cle === 'fermer') {
      return szConfirmer({ prudent: true, titre: '${T("Fermer les conversations")}',
        texte: szPl(ids.length, '${T("{0} conversation sera marquée « Fermée ».")}', '${T("{0} conversations seront marquées « Fermée ».")}').split('{0}').join(ids.length) + lotEcartes(ids, tous),
        details: details,
        oui: szPl(ids.length, '${T("Fermer {0} conversation")}', '${T("Fermer {0} conversations")}').split('{0}').join(ids.length) }).then(function(oui){
        if (!oui) return;
        return szLotDerouler({ titre: '${T("Fermeture des conversations")}', ids: ids, nom: lotNom, motif: lotMotif,
          faire: function(id){ return appeler('chat:statut', [id, 'closed']); },
          fait: function(k){ return szPl(k, '${T("{0} conversation fermée.")}', '${T("{0} conversations fermées.")}').split('{0}').join(k); } })
          .then(function(){ CK.vider(); charger(); });
      });
    }
    if (cle !== 'supprimer') return;
    // Meme garde que le geste unitaire : une conversation supprimee emporte tout l echange.
    return szConfirmer({ danger: true, titre: '${T("Supprimer les conversations")}',
      texte: szPl(ids.length, '${T("{0} conversation sera supprimée définitivement, avec l’ensemble de ses messages. Cette action est irréversible.")}',
        '${T("{0} conversations seront supprimées définitivement, avec l’ensemble de leurs messages. Cette action est irréversible.")}').split('{0}').join(ids.length),
      details: details,
      oui: szPl(ids.length, '${T("Supprimer {0} conversation")}', '${T("Supprimer {0} conversations")}').split('{0}').join(ids.length) }).then(function(oui){
      if (!oui) return;
      return szLotDerouler({ titre: '${T("Suppression des conversations")}', ids: ids, nom: lotNom, motif: lotMotif,
        faire: function(id){ return appeler('chat:supprimer', [id]).then(function(r){ if (r && r.ok) delete REP[id]; return r; }); },
        fait: function(k){ return szPl(k, '${T("{0} conversation supprimée.")}', '${T("{0} conversations supprimées.")}').split('{0}').join(k); } })
        .then(function(){ CK.vider(); charger(); });
    });
  }

  /* Une couleur = un sens (rf-pill, refonte du 2026-09-25) : ambre ce qui
     attend une reponse, bleu ce qui est en cours, gris ce qui est ferme. */
  var TONS = { pending: 'ambre', open: 'bleu', closed: '' };
  function initiales(nom){
    var m = String(nom || '').trim().split(' ').filter(Boolean);
    if (!m.length || m[0] === '—') return '?';
    return ((m[0][0] || '') + (m.length > 1 ? (m[m.length - 1][0] || '') : '')).toUpperCase();
  }

  function filtrees(){
    var q = Q.trim().toLowerCase();
    return (D.conversations || []).filter(function(c){
      if (FILTRE && c.statut !== FILTRE) return false;
      if (!q) return true;
      return (String(c.nom) + ' ' + String(c.courriel) + ' ' + String(c.telephone))
        .toLowerCase().indexOf(q) !== -1;
    });
  }

  function vueFile(){
    var rows = filtrees();
    /* ══ LA REFONTE DE L INVENTAIRE, APPLIQUEE AU CLAVARDAGE (2026-09-25) ═════
       Les trois etats deviennent des tuiles comptees sur la file ENTIERE, qui
       portent data-filtre (le crochet des anciens boutons) ; barre a loupe ;
       lignes riches aux initiales. Crochets gardes : #ch-q, data-filtre,
       .ligne[data-id], #ch-exporter. */
    var toutes = D.conversations || [];
    var cpt = function(st){ return toutes.filter(function(c){ return c.statut === st; }).length; };
    var tu = function(f, lib, val, sous, ton){
      return '<div class="tuile cliq' + (FILTRE === f ? ' on' : '') + '" data-filtre="' + f + '" title="${T("Cliquer pour filtrer")}">'
        + '<div class="lbl">' + lib + '</div><div class="val' + (val && ton ? ' ' + ton : '') + '">' + val + '</div>'
        + '<div class="sub">' + sous + '</div></div>';
    };
    var h = szTuiles('<div class="tuiles">'
      + tu('', '${T("Toutes")}', toutes.length, '${T("dans la file")}', '')
      + tu('pending', '${T("En attente")}', cpt('pending'), '${T("attendent une réponse")}', 'att')
      + tu('open', '${T("Ouvertes")}', cpt('open'), '${T("en cours")}', '')
      + tu('closed', '${T("Fermées")}', cpt('closed'), '${T("terminées")}', '')
      + '</div>');
    /* Lot F (2026-10-26) : le filtre d etat, au mot seul, a cote de la recherche (crochet garde : data-filtre). */
    var fb = function(f, lib){ return '<button type="button" data-filtre="' + f + '" class="' + (FILTRE === f ? 'on' : '') + '">' + lib + '</button>'; };
    h += '<div class="carte" style="margin:.6rem 0"><div class="rf-tb">'
      + '<label class="rf-rch" style="max-width:none">${ICO.loupe}<input aria-label="${T("Nom, courriel, téléphone")}" type="search" id="ch-q" placeholder="${T("Nom, courriel, téléphone…")}" value="' + esc(Q) + '"></label>'
      + '<span class="ed-seg ch-filtres">' + fb('', '${T("Toutes")}') + fb('pending', '${T("En attente")}')
      + fb('open', '${T("Ouvertes")}') + fb('closed', '${T("Fermées")}') + '</span>'
      + '<span class="rf-droite"><span class="dt">' + rows.length + ' '
      + (rows.length > 1 ? '${T("conversations")}' : '${T("conversation")}')
      + (D.horsLigne ? ' · ' + D.horsLigne + ' ${T("hors ligne")}' : '') + '</span></span></div>'
      /* (2026-10-20, reste de l audit) La durée de conservation, DITE ici : le serveur l applique
         (lib-retention.php) et l annonce avec la liste ; la phrase vit dans la fenêtre pour être traduite. */
      + (D.conservation ? '<div class="aide" style="margin-top:.45rem">${T("Conservation : 24 h ; jusqu’à 30 jours si la conversation attend une réponse (politique de confidentialité, § 8).")}</div>' : '')
      + '</div>';

    if (!rows.length) {
      h += '<div class="vide">' + (Q || FILTRE ? '${T("Rien ne correspond.")}' : '${T("Aucune conversation à traiter.")}') + '</div>';
      return h;
    }
    // La file en PAGES mesurees (JS_PAGES du socle) : elle prend la hauteur qui reste.
    h += '<div class="sz-pagee"><div class="lot-rang">' + lotCase(CK.th()).replace('class="c szk-c"', 'class="szk-c lot-tout"') + '<span class="lot-lib">${T("Tout sélectionner")}</span>' + CK.barre() + '</div>'
      + '<div class="pile" data-pages="chat-file">' + rows.map(function(c){
      return '<div class="ligne' + CK.classe(c) + '" data-id="' + esc(c.id) + '" title="${T("Ouvrir la conversation")}">'
        + lotCase(CK.td(c)).replace('class="c szk-c"', 'class="szk-c lot-c"')
        + '<span class="rf-av" aria-hidden="true">' + esc(initiales(c.nom)) + '</span><div class="gauche">'
        + '<div class="haut"><span class="rf-nom">' + esc(c.nom) + '</span>'
        + '<span class="rf-pill ' + (TONS[c.statut] || '') + '">' + esc(szTd(c.statutLibelle)) + '</span>'
        + (c.horsLigne ? '<span class="rf-pill">${T("hors ligne")}</span>' : '')
        // (2026-10-19, lot M) « prise par » : qui a répondu le premier (posé par le serveur).
        + (c.priseePar ? '<span class="rf-pill">${T("prise par")} ' + esc(c.priseePar) + '</span>' : '')
        + '<span class="droite"><span class="dt">' + esc(c.date) + '</span>'
        + '<div class="dt">' + c.nbMessages + ' '
        + (c.nbMessages > 1 ? '${T("messages")}' : '${T("message")}') + '</div></span></div>'
        + '<div class="rf-sous"><span>' + esc(c.courriel || '—') + '</span>'
        + (c.telephone ? '<span>·</span><span>' + esc(c.telephone) + '</span>' : '') + '</div>'
        + '</div></div>';
    }).join('') + '</div></div>';
    /* Le pied ferme la file et porte l export (2026-09-24).
       ⚠ LE COMPTE EST DEJA EN HAUT, dans la barre d outils, et le repeter ici
       est VOULU : celui du haut est la reponse du filtre (il change quand on
       tape), celui du bas ferme une liste qu on vient de faire defiler. Ce ne
       sont pas deux fois la meme phrase, ce sont deux moments. */
    h += szPied(
      rows.length + ' ' + (rows.length > 1 ? '${T("conversations")}' : '${T("conversation")}'),
      '<button class="mini" id="ch-exporter"><span class="ic">⬇</span>${T(" Exporter")}</button>');
    return h;
  }

  /* ══ LES DEUX REGISTRES DE CET ECRAN ═══════════════════════════════════════
     ⚠ DEUX ONGLETS, DEUX FICHIERS — et ici ce n est meme pas discutable : une
     conversation et une evaluation ne partagent AUCUNE colonne. Les reunir
     donnerait deux moities de tableau vides l une sous l autre.

     ⚠⚠ LE FICHIER PORTE LE RESULTAT FILTRE, pas toute la file. La barre d
     outils a une recherche ET quatre filtres d etat ; quelqu un qui exporte
     apres avoir clique << En attente >> veut les conversations en attente. C est
     la regle posee a la 6.8.0, et le nom du fichier ne peut PAS la dire ici
     (un filtre libre ne se met pas dans un nom de fichier) — d ou le compte
     dans le pied, juste au-dessus du bouton : c est lui qui annonce ce qui va
     partir.

     ⚠ LE CONTENU DES CONVERSATIONS N Y EST PAS. chat:liste ne rapporte que
     l en-tete de chaque fil (qui, quand, quel etat, combien de messages) ; les
     messages eux-memes demandent chat:lire, une conversation a la fois. Meme
     decision que pour messagerie : le fichier sert a TRIER et a RAPPELER, pas
     a relire. Le nombre de messages est la pour ca. */
  function exporterFile(){
    var rows = filtrees();
    if (!rows.length) { dire('${T("Rien à exporter.")}', 'att'); return; }
    /* ⚠ LA DATE TRIABLE VIENT DU SITE (dateTri), PAS DE L AFFICHAGE. << 7 sept.,
       14:30 >> se classe par ordre alphabetique de mois dans un tableur — avril
       avant janvier. Repli sur la date affichee si une coquille neuve parle a un
       site plus ancien : mieux vaut une date mal triable qu une colonne vide.
       ⚠ << Hors ligne >> et le statut deviennent des colonnes : a l ecran ce
       sont des pastilles, dans un tableur ce sont les criteres de tri. */
    var lignes = rows.map(function(c){
      return [c.nom || '', c.courriel || '', c.telephone || '',
        c.statutLibelle || '', c.horsLigne ? '${T("Oui")}' : '${T("Non")}',
        Number(c.nbMessages || 0), c.dateTri || c.date || ''];
    });
    var csv = szCSV(['${T("Nom")}', '${T("Courriel")}', '${T("Téléphone")}',
      '${T("État")}', '${T("Hors ligne")}', '${T("Messages")}', '${T("Ouverte le")}'], lignes);
    szExporter('conversations-' + new Date().toISOString().slice(0, 10) + '.csv', csv,
      '${T("La file des conversations")}');
  }

  function exporterSatisfaction(){
    var cs = ((D && D.satisfaction) || {}).comments || [];
    if (!cs.length) { dire('${T("Rien à exporter.")}', 'att'); return; }
    /* ⚠ LE SCORE EST UN BOOLEEN, PAS UNE NOTE. Ecrire << true >> dans une
       cellule ne dit rien a personne : on sort le mot que l ecran affiche.
       ⚠ ET LE COMMENTAIRE PART ENTIER. C est la seule colonne qui compte
       vraiment ici — un avis coupe est un avis perdu. */
    var lignes = cs.map(function(c){
      return [c.name || '${T("Visiteur")}',
        (c.score === true ? '${T("satisfait")}' : '${T("insatisfait")}'),
        c.comment || '', String(c.ts || '').slice(0, 10)];
    });
    var csv = szCSV(['${T("Nom")}', '${T("Évaluation")}', '${T("Commentaire")}',
      '${T("Le")}'], lignes);
    szExporter('satisfaction-' + new Date().toISOString().slice(0, 10) + '.csv', csv,
      '${T("Les évaluations")}');
  }

  function vueSatisfaction(){
    var s = D.satisfaction || {};
    /* ⚠ szTuiles(...) ENVELOPPE, il ne remplace rien : le bandeau est ecrit tel
       quel, la piece commune y ajoute le bouton de repli et l etat retenu pour
       ce poste. Voir JS_TUILES dans socle.js. */
    var h = szTuiles('<div class="tuiles">'
      + '<div class="tuile"><div class="lbl">${T("Conversations")}</div><div class="val">' + (s.total || 0) + '</div></div>'
      + '<div class="tuile"><div class="lbl">${T("Évaluées")}</div><div class="val">' + (s.rated || 0) + '</div></div>'
      + '<div class="tuile"><div class="lbl">${T("Satisfaites")}</div><div class="val' + ((s.satisfied || 0) > 0 ? ' bon' : '') + '">' + (s.satisfied || 0) + '</div></div>'
      + '<div class="tuile"><div class="lbl">${T("Insatisfaites")}</div><div class="val' + ((s.unsatisfied || 0) > 0 ? ' err' : '') + '">' + (s.unsatisfied || 0) + '</div></div>'
      + '<div class="tuile"><div class="lbl">${T("Taux")}</div><div class="val">'
      + (s.rate == null ? '—' : szNombre(s.rate, 1) + ' %') + '</div>'
      + '<div class="sub">' + (s.rate == null ? '${T("aucune évaluation")}' : '${T("des évaluations")}') + '</div></div>'
      + '</div>');

    /* Lot F (2026-10-26) : le RESUME, hors de l enveloppe des tuiles (qui rend '' : l onglet n avait plus aucun
       chiffre). Le taux, une barre coupee satisfaites / insatisfaites, la couverture en une ligne. */
    if (s.rated) {
      var VERT = '#4ade80', ROUGE = '#f87171';
      var pc = function(v){ return Math.round(100 * (v || 0) / s.rated); };
      h += '<div class="carte"><h2>${T("Répartition des évaluations")}</h2>'
        + '<div class="ch-sat"><b style="color:' + ((s.rate || 0) >= 70 ? 'var(--tx-ok)' : 'var(--tx-err)') + '">'
        + (s.rate == null ? '—' : szNombre(s.rate, 1) + ' %') + '</b><span>${T("des évaluations sont satisfaites")}</span></div>'
        + '<div class="ch-barre"><i style="flex:' + (s.satisfied || 0) + ' 1 0;background:' + VERT + '"></i>'
        + '<i style="flex:' + (s.unsatisfied || 0) + ' 1 0;background:' + ROUGE + '"></i></div>'
        + '<div class="ch-leg"><span><i style="background:' + VERT + '"></i>${T("Satisfaites")} <b>' + (s.satisfied || 0) + '</b> (' + pc(s.satisfied) + ' %)</span>'
        + '<span><i style="background:' + ROUGE + '"></i>${T("Insatisfaites")} <b>' + (s.unsatisfied || 0) + '</b> (' + pc(s.unsatisfied) + ' %)</span></div>'
        + '<div class="ch-note">' + s.rated + ' ${T("évaluations sur")} ' + (s.total || 0) + ' ${T("conversations")}</div></div>';
    }
    // Les commentaires en PAGES mesurees (JS_PAGES du socle) : la carte a la hauteur de ses lignes, au plus ce qui reste.
    h += '<div class="carte sz-pagee"><h2>${T("Commentaires laissés")}</h2>';
    var cs = s.comments || [];
    if (!cs.length) {
      h += '<div class="vide">${T("Aucun commentaire pour l’instant.")}</div>';
    } else {
      h += '<div data-pages="chat-commentaires">' + cs.map(function(c){
        return '<div class="ch-com">'
          + '<span class="rf-pill ' + (c.score === true ? 'vert' : 'rouge') + '">'
          /* ⚠ << satisfait >> et << insatisfait >> etaient ecrits en dur. */
          + (c.score === true ? '${T("satisfait")}' : '${T("insatisfait")}') + '</span>'
          + '<div class="tx"><div>' + esc(c.comment || '') + '</div>'
          + '<small>' + esc(c.name || '${T("Visiteur")}') + (c.ts ? ' · ' + esc(szQuand(c.ts)) : '') + '</small></div></div>';
      }).join('') + '</div>';
      /* ⚠ LE PIED FERME LES COMMENTAIRES, PAS LES TUILES. Les tuiles du haut
         sont des TOTAUX deja calcules (evaluees, satisfaites, taux) : elles
         n ont rien a exporter que le tableur ne saurait refaire a partir des
         lignes. Ce qui s exporte, ce sont les commentaires. */
      h += szPied(
        (cs.length > 1 ? (cs.length + ' ${T("commentaires")}') : '${T("un commentaire")}'),
        '<button class="mini" id="ch-exportsat"><span class="ic">⬇</span>${T(" Exporter")}</button>');
    }
    h += '</div>';
    return h;
  }

  function boiteDetail(){
    var c = DETAIL;
    if (!c) return '';
    var h = '<div class="voile" id="ch-voile"><div class="boite">'
      + '<h3>' + esc(c.nom)
      /* ⚠ La boite affichait le CODE (pending, open) : on montre le libelle. */
      + ' <span class="rf-pill ' + (TONS[c.statut] || '') + '">' + esc(szTd(c.statutLibelle || c.statut)) + '</span>'
      + (c.horsLigne ? ' <span class="rf-pill">${T("hors ligne")}</span>' : '') + '</h3>'
      + '<div class="dt" style="margin-bottom:.5rem">' + esc(c.courriel || '—')
      + (c.telephone ? ' · ' + esc(c.telephone) : '')
      /* Deux phrases ENTIERES : << prefere >> seul ne se traduit pas, il se
         place — et pas au meme endroit dans toutes les langues. */
      + (c.contactVoulu
          ? (c.contactVoulu === 'phone' ? '${T(" · préfère le téléphone")}' : '${T(" · préfère le courriel")}')
          : '')
      + '${T(" · ouverte le ")}' + esc(c.ouverte) + '</div>';

    h += '<div class="fil" id="ch-fil">';
    if (!c.messages.length) {
      h += '<div class="vide">${T("Aucun message.")}</div>';
    } else {
      h += c.messages.map(function(m){
        var cl = m.qui === 'agent' ? 'agent' : (m.qui === 'bot' || m.qui === 'ai') ? 'bot' : 'visiteur';
        return '<div class="bulle ' + cl + '">' + esc(m.texte)
          + '<span class="qd">' + (cl === 'agent' ? '${T("vous")}' : cl === 'bot' ? '${T("assistant")}' : esc(c.nom))
          + (m.heure ? ' · ' + esc(m.heure) : '') + '</span></div>';
      }).join('');
    }
    h += '</div>';

    if (D.peutModifier) {
      h += '<div class="ch-saisie"><textarea aria-label="${T("Votre réponse")}" id="ch-reponse" rows="5" placeholder="${T("Votre réponse…")}">' + esc(REP[c.id] || '') + '</textarea></div>'
        + '<div class="pied-boite">'
        + '<button class="mini danger" id="ch-suppr">' + '${T("Supprimer")}' + '</button>'
        + '<select id="ch-statut" aria-label="${T("Changer l’état de la conversation")}" style="max-width:11rem">'
        + '<option value="">${T("Changer l’état…")}</option>'
        + '<option value="pending">${T("En attente")}</option>'
        + '<option value="open">${T("Ouverte")}</option>'
        + '<option value="closed">${T("Fermée")}</option></select>'
        + '<button class="mini" id="ch-fermer-b">${T("Fermer")}</button>'
        + '<button class="mini prim" id="ch-envoyer">${T("Envoyer la réponse")}</button>'
        + '</div>';
    } else {
      h += '<div class="pied-boite"><button class="mini" id="ch-fermer-b">${T("Fermer")}</button></div>';
    }
    h += '</div></div>';
    return h;
  }

  function dessiner(){
    if (!D) { corps.innerHTML = '<div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div>'; return; }
    if (sous) {
      sous.innerHTML = D.enAttente
        ? '<span class="pill att">' + D.enAttente + '${T(" en attente")}</span>'
        : '<span class="pill bon">${T("rien en attente")}</span>';
    }
    /* La tête refaite (2026-10-15, lot F) : boutons à choix, HORS de .onglets (le socle y peint une
       pastille dorée). Crochet gardé : data-onglet. */
    var og = function(v, lib){
      return '<button type="button" class="' + (ONGLET === v ? 'on' : '') + '" data-onglet="' + v + '">' + lib + '</button>';
    };
    var h = '<div class="ls-tete"><div class="ed-seg ls-onglets">'
      + og('file', '${T("Conversations")}') + og('satisfaction', '${T("Satisfaction")}')
      + '</div><div class="droite"><span class="ch-renvoi">${T("Réglages du chat et de l’assistant : ")}'
      + '${T("Configuration → Communications → Chat en ligne")}</span></div></div>';
    h += ONGLET === 'satisfaction' ? vueSatisfaction() : vueFile();
    if (DETAIL) h += boiteDetail();
    corps.innerHTML = h;
    CK.apres(); lotSurligner();
    brancher();
    // Le fil s ouvre sur le DERNIER message : c est celui qu on vient lire.
    var fil = document.getElementById('ch-fil');
    if (fil) fil.scrollTop = fil.scrollHeight;
  }

  function brancher(){
    var q = document.getElementById('ch-q');
    if (q) q.oninput = function(){ Q = q.value; redessinerSansPerdreLaSaisie(); };

    var bf = document.getElementById('ch-fermer-b');
    if (bf) bf.onclick = function(){ fermerDetail(); };
    var vo = document.getElementById('ch-voile');

    var taR = document.getElementById('ch-reponse');
    if (taR) taR.oninput = function(){ if (DETAIL) REP[DETAIL.id] = taR.value; };
    var be = document.getElementById('ch-envoyer');
    if (be) be.onclick = function(){
      var ta = document.getElementById('ch-reponse');
      be.disabled = true;
      var idR = DETAIL && DETAIL.id;
      appeler('chat:repondre', [idR, ta ? ta.value : '']).then(function(r){
        be.disabled = false;
        if (!r.ok) { dire(expliquer(r), 'err'); return; }
        delete REP[idR];
        dire('${T("Réponse envoyée à ")}' + (r.nom || '') + '.', 'bon');
        rouvrir(DETAIL.id);
      });
    };

    var st = document.getElementById('ch-statut');
    if (st) st.onchange = function(){
      if (!st.value) return;
      var v = st.value;
      st.disabled = true;
      appeler('chat:statut', [DETAIL && DETAIL.id, v]).then(function(r){
        st.disabled = false;
        if (!r.ok) { dire(expliquer(r), 'err'); return; }
        // (2026-10-25, audit) Le LIBELLE choisi, pas le code (« pending »).
        var libSt = (st.options[st.selectedIndex] || {}).text || v;
        dire('${T("Conversation de ")}' + (r.nom || '') + '${T(" marquée « ")}' + libSt + ' ».', 'bon');
        rouvrir(DETAIL.id);
      });
    };

    var bs = document.getElementById('ch-suppr');
    if (bs) bs.onclick = function(){
      /* Confirmee dans une boite a part (szConfirmer, 2026-10-15) : une
         conversation supprimee emporte tout l echange, et c est parfois la
         seule trace de ce qu on a promis a quelqu un. */
      if (!SUPPR_ARME) {
        var cS = DETAIL || {};
        szConfirmer({ danger: true, titre: '${T("Supprimer la conversation")}',
          texte: '${T("La conversation avec")}' + ' ' + (cS.nom || cS.courriel || '') + ' ' + '${T("sera supprimée définitivement, avec l’ensemble de ses messages. Cette action est irréversible.")}',
          details: [['${T("Messages")}', szNombre((cS.messages || []).length, 0)]],
          oui: '${T("Supprimer la conversation")}' }).then(function(ok){ if (ok) { SUPPR_ARME = true; bs.onclick(); } });
        return;
      }
      SUPPR_ARME = false;
      appeler('chat:supprimer', [DETAIL && DETAIL.id]).then(function(r){
        if (!r.ok) { dire(expliquer(r), 'err'); dessiner(); return; }
        if (DETAIL) delete REP[DETAIL.id];
        DETAIL = null;
        dire('${T("Conversation de ")}' + (r.nom || '') + '${T(" supprimée.")}', 'bon');
        charger();
      });
    };
  }

  function redessinerSansPerdreLaSaisie(){
    var q = document.getElementById('ch-q');
    var debut = q ? q.selectionStart : null;
    var fin = q ? q.selectionEnd : null;
    dessiner();
    var q2 = document.getElementById('ch-q');
    if (q2) {
      q2.focus({ preventScroll: true });
      try { if (debut != null) q2.setSelectionRange(debut, fin); } catch (e) {}
    }
  }

  function rouvrir(id){
    appeler('chat:lire', [id]).then(function(r){
      if (r.ok) DETAIL = r.conversation;
      charger();
    });
  }

  corps.addEventListener('click', function(ev){
    var t = ev.target;
    if (!t || !t.closest || t.closest('.boite')) return;
    if (CK.clic(ev)) { lotSurligner(); return; }   // une case, << tout cocher >> ou la barre d actions
    var og = t.closest('[data-onglet]');
    if (og) { ONGLET = og.getAttribute('data-onglet'); dessiner(); return; }
    /* ⚠ AVANT le test de la ligne : le pied n est pas une .ligne, mais le
       bouton y vit et un clic doit trouver son export avant que la delegation
       ne cherche une conversation a ouvrir. */
    if (t.closest('#ch-exporter')) { exporterFile(); return; }
    if (t.closest('#ch-exportsat')) { exporterSatisfaction(); return; }
    var bf = t.closest('[data-filtre]');
    if (bf) { FILTRE = bf.getAttribute('data-filtre'); dessiner(); return; }
    var li = t.closest('.ligne[data-id]');
    if (li) ouvrirConversation(li.getAttribute('data-id'));
  });

  /* (2026-11-27, phase 2) La conversation s ouvre dans une VRAIE FENETRE (szBoite) ; la liste se recharge a sa
     fermeture. lireConversation reste l ouverture locale (repli, et ce qui tourne dans la fenetre fille). */
  function lireConversation(id){
    appeler('chat:lire', [id]).then(function(r){
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      DETAIL = r.conversation; SUPPR_ARME = false; dessiner();
    });
  }
  function ouvrirConversation(id){
    if (!id) return;
    szBoite('fiche', { id: id }, function(){ lireConversation(id); }).then(function(r){ if (r) charger(); });
  }

  function charger(){
    appeler('chat:liste', []).then(function(r){
      if (!r || !r.ok) { vide('${T("Chat indisponible")}', expliquer(r)); return; }
      D = r;
      dessiner();
      // En fenetre fille (szBoite) : on rouvre la conversation demandee, seule a l ecran.
      szBoiteSiDemandee({ fiche: function(a){ if (a && a.id) lireConversation(a.id); } });
    });
  }

  window.szActualiser = function(){
    var q = document.getElementById('ch-q');
    if (q && document.activeElement === q && q.value) return;
    var ta = document.getElementById('ch-reponse');
    if (ta && ta.value.trim()) return;   // jamais sous une réponse en cours
    charger();
  };
  // (2026-10-25, audit) Meme garde que szActualiser : jamais sous une reponse en cours.
  window.szRevenir = function(){
    var ta = document.getElementById('ch-reponse');
    if (ta && ta.value.trim()) return;
    charger();
  };
  /* (2026-10-25, audit) Fermer la conversation avec une reponse tapee DEMANDE d abord (boite a part) :
     Echap ou « Fermer » jetaient la reponse sans question. */
  function fermerDetail(){
    var ta = document.getElementById('ch-reponse');
    if (DETAIL && ta && ta.value.trim()) {
      var idF = DETAIL.id;
      szConfirmer({ prudent: true, titre: '${T("Abandonner la réponse")}',
        texte: '${T("La réponse tapée n’a pas été envoyée. Fermer la conversation l’abandonne.")}',
        oui: '${T("Abandonner la réponse")}' }).then(function(ok){
          if (!ok) { var t2 = document.getElementById('ch-reponse'); if (t2) t2.focus(); return; }
          delete REP[idF]; DETAIL = null; SUPPR_ARME = false; dessiner();
        });
      return;
    }
    DETAIL = null; SUPPR_ARME = false; dessiner();
  }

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
      if (DETAIL) { fermerDetail(); return; }
      P.fermer();
    }
  });

  charger();
})();
</script>
</body></html>`;
}

module.exports = { pageChat };
