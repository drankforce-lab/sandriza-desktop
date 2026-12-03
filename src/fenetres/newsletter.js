'use strict';

/*
 * FENÊTRE « INFOLETTRE » — NATIVE (3.15.0, #30)
 * =============================================================================
 * Les TROIS onglets qui n'existaient encore qu'en version web : Tableau de bord,
 * Configuration (Resend + interrupteurs de courriels), Offre de bienvenue. Les
 * quatre autres (Abonnés, Campagnes, Chaînes, Journal) ont DÉJÀ leur fenêtre et
 * leur propre entrée de menu.
 *
 * ⚠ La fenêtre est un pilote : les cœurs `_nl*Coeur` (newsletter.js) font toute
 * la lecture/écriture sur la page (Resend, Turso, R2). La clé Resend n'est
 * envoyée qu'à un rôle qui peut écrire. L'image de l'offre se lit DANS la
 * fenêtre et le SERVEUR la copie dans R2 (data URL → `newsletter:offerImage`).
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, commentaires
 * compris : tout ce script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, JS_TUILES, CSS_JOUR, ICO, TETE, LIEU, JS_BORNER } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la langue du
   poste. ⚠⚠ Le contenu de l'offre de bienvenue (titre, sous-titre, bouton,
   mention légale) est TAPÉ ici et LU PAR LA VISITEUSE : c'est de la donnée, pas
   de l'interface. Le texte de repli de l'aperçu est déclaré dans `SZ_DONNEES`. */
const T = require('../langue').tr('newsletter');

const CSS = `
:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:var(--f-page);color:var(--tx);font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  display:flex;flex-direction:column;overflow:hidden}
.tete{flex:0 0 auto;display:flex;align-items:center;gap:.7rem;padding:.6rem 1.1rem;
  border-bottom:1px solid var(--v08);background:linear-gradient(180deg,#131c2b,#0e1522)}
.tete .sous{font-size:.73rem;color:var(--tx2);margin-left:auto}
.onglets{flex:0 0 auto;display:flex;gap:.3rem;padding:.5rem 1.05rem 0;border-bottom:1px solid var(--v08)}
.onglets button{background:transparent;border:none;border-bottom:2px solid transparent;color:var(--tx2);
  padding:.4rem .7rem;font-weight:600;font-size:.85rem;border-radius:6px 6px 0 0}
.onglets button:hover{background:var(--v05);color:var(--tx)}
.onglets button.actif{color:var(--tx-creme);border-bottom-color:var(--or)}
.corps{flex:1 1 auto;min-height:0;padding:.9rem 1.05rem;overflow-y:auto;display:flex;flex-direction:column;gap:.8rem}
.corps::-webkit-scrollbar{width:8px}
.corps::-webkit-scrollbar-thumb{background:var(--v12);border-radius:8px}
input,button,select,textarea{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.4rem .55rem}
textarea{resize:vertical;min-height:56px;width:100%}
button{cursor:pointer;-webkit-user-select:none;user-select:none}
input:focus,button:focus,textarea:focus{outline:none;border-color:var(--or)}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.4;cursor:default}
button.prim{background:#8f6f42;border-color:#a3824f;color:var(--tx-sur-accent);font-weight:600;padding:.42rem .8rem}
button.prim:hover:not(:disabled){background:#a3824f}
button.ghost{background:transparent}
button.mini{padding:.16rem .5rem;font-size:.76rem}
.tuiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:.6rem}
.tuile{background:var(--f-carte);border:1px solid var(--v07);border-radius:12px;padding:.6rem .8rem}
.tuile .k{font-size:.6875rem;text-transform:uppercase;letter-spacing:.05em;color:var(--tx2)}
.tuile .v{font-size:1.5rem;font-weight:800;margin-top:.15rem}
.tuile .z{font-size:.6875rem;color:var(--tx2);margin-top:.1rem}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:12px;padding:.75rem .85rem}
.carte h2{margin:0 0 .6rem;font-size:.78rem;text-transform:uppercase;letter-spacing:.06em;color:var(--tx2);font-weight:700}
.deux{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:1rem;align-items:start}
@media(max-width:720px){.deux{grid-template-columns:minmax(0,1fr)}}
table{width:100%;border-collapse:collapse;font-size:.83rem}
thead th{text-align:left;padding:.28rem .4rem;font-size:.6875rem;text-transform:uppercase;letter-spacing:.05em;color:var(--tx2);font-weight:700;border-bottom:1px solid var(--v10)}
tbody td{padding:.34rem .4rem;border-top:1px solid var(--v055)}
.champ{margin-bottom:.7rem}
.champ label{display:block;font-size:.72rem;text-transform:uppercase;letter-spacing:.04em;color:var(--tx2);margin:0 0 .25rem}
.champ input,.champ textarea{width:100%}
.hint{font-size:.72rem;color:var(--tx2);margin:.25rem 0 0;line-height:1.5}
.sep{border:none;border-top:1px solid var(--v09);margin:.9rem 0}
.badge{display:inline-block;font-size:.6875rem;font-weight:700;padding:.06rem .5rem;border-radius:99px}
.badge.ok{background:rgba(22,163,74,.2);color:#86efac}
.badge.draft{background:rgba(148,163,184,.18);color:var(--tx-gris2)}
.badge.warn{background:rgba(217,119,6,.2);color:#fcd34d}
.src{margin-bottom:.6rem}
.src .l{display:flex;justify-content:space-between;font-size:.82rem;margin-bottom:.25rem}
.src .bar{height:6px;border-radius:99px;background:var(--v10);overflow:hidden}
.src .bar>div{height:100%;background:var(--or)}
.ctrl{display:flex;align-items:flex-start;justify-content:space-between;gap:1rem;padding:.55rem 0;border-bottom:1px solid var(--v06)}
.ctrl .t{font-weight:500;font-size:.86rem}
.ctrl .d{font-size:.74rem;color:var(--tx2);margin-top:.1rem}
.bascule{position:relative;width:42px;height:23px;flex:0 0 auto}
.bascule input{opacity:0;position:absolute;inset:0;width:100%;height:100%;cursor:pointer;z-index:2;margin:0}
.bascule .piste{position:absolute;inset:0;border-radius:12px;background:#4a5568;transition:background .2s}
/* Piste de bascule eteinte : un gris ardoise disparait sur fond clair. */
html.jour .bascule .piste{background:#cfcabd}
.bascule .pouce{position:absolute;top:2px;left:2px;width:19px;height:19px;border-radius:50%;background:#fff;transition:left .2s}
.bascule input:checked ~ .piste{background:var(--or)}
.bascule input:checked ~ .pouce{left:21px}
.setup{max-width:34rem;margin:2rem auto;text-align:center;color:var(--tx-bleute)}
.setup .em{font-size:2.6rem;margin-bottom:.8rem}
.apercu-img{max-height:80px;max-width:100%;border-radius:6px;border:1px solid var(--v15);display:block;margin-bottom:.4rem}
.voile{position:fixed;inset:0;background:rgba(6,10,18,.78);display:flex;align-items:center;justify-content:center;z-index:50;padding:1rem}
.pop{background:#fff;color:#222;border-radius:14px;max-width:40rem;width:100%;display:flex;overflow:hidden;min-height:16rem;position:relative}
.pop .g{flex:1 1 45%;background:#e8dcc6 center/cover no-repeat;min-height:16rem;position:relative}
.pop .g .nl-logo{display:none}
.pop .g.logo{background:#FAF6EF;display:flex;align-items:center;justify-content:center}
.pop .g.logo .nl-logo{display:block;width:72%;max-width:15rem;height:auto}
.pop .d{flex:1 1 55%;min-width:0;overflow-wrap:anywhere;padding:1.4rem 1.5rem;display:flex;flex-direction:column;justify-content:center;gap:.6rem}
.pop .titre{font:800 1.5rem/1.15 Georgia,serif;white-space:pre-line;color:#3a2f22}
.pop .st{font-size:.9rem;color:#6b5b45;line-height:1.5}
.pop .cta{background:#8f6f42;color:var(--tx-sur-accent);border:none;border-radius:8px;padding:.6rem;font-weight:700;margin-top:.4rem}
.pop .lg{font-size:.6875rem;color:#686868}
.pop .x{position:absolute;top:.5rem;right:.7rem;background:rgba(0,0,0,.15);color:var(--tx-blanc);border:none;border-radius:50%;width:26px;height:26px}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;padding:.5rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-att)}
.vide{padding:1.4rem;text-align:center;color:var(--tx2);font-size:.84rem}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}

.grc{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 .75rem;align-items:start}
.grc .ctrl{align-self:center}
/* ══ REFONTE « QUI RESPIRE » (2026-10-15, lot C) : les onglets en boutons a choix, le corps aux marges des
   editeurs, et l offre de bienvenue en deux colonnes — les reglages, puis l apercu VIVANT du popup. */
.nl-onglets{flex:0 0 auto;padding:1rem 1.6rem 0}
.corps{padding:1rem 1.6rem .9rem}
.nl-ed{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:minmax(24rem,32rem) minmax(0,1fr);gap:1.4rem}
.nl-reg{min-height:0;padding:1.2rem 1.3rem;border-radius:16px;background:var(--f-carte);border:1px solid var(--sz-bord);
  display:flex;flex-direction:column;gap:.15rem;overflow:hidden}
.nl-reg-t{display:flex;align-items:flex-start;gap:1rem;margin-bottom:.8rem}
.nl-reg-t>div{flex:1 1 auto;display:flex;flex-direction:column;gap:.25rem}
.nl-reg-t b{font-size:1.05rem;font-weight:650}
.nl-reg-t>div>span{font-size:.76rem;color:var(--tx2)}
.nl-actif{display:flex;align-items:center;gap:.5rem;font-size:.78rem;color:var(--tx2)}
.nl-fait{font-size:.78rem;color:var(--tx-ok);margin:0 0 .6rem}
.nl-reg .deux{gap:.8rem}
.nl-reg .nl-code{margin:-.35rem 0 .6rem}
.nl-img{display:flex;gap:.5rem;align-items:center}
.nl-img input{flex:1 1 auto;min-width:0}
.nl-fic{flex:0 0 auto;cursor:pointer}
.nl-gestes{margin-top:auto;padding-top:.8rem;display:flex;gap:.5rem;flex-wrap:wrap}
.nl-reset{color:var(--tx-or)}
.nl-onglets .nl-lien span{font-size:.72em;opacity:.6}
/* (2026-11-22, sa capture : « améliore le tableau ici, on ne voit pas tout ») Les onglets passent à la ligne au lieu de
   sortir de la fenêtre ; les campagnes récentes montrent le NOM EN ENTIER (il passe à la ligne), les chiffres et le
   statut ne prennent que leur largeur ; les deux cartes s'empilent dès que la fenêtre est étroite. */
.nl-onglets .ls-onglets{flex-wrap:wrap;max-width:100%;row-gap:.3rem}
.nl-rec{width:100%;table-layout:auto}
.nl-rec th:not(:first-child),.nl-rec td:not(:first-child){width:1%;white-space:nowrap}
.nl-rec td:first-child,.nl-rec td:first-child strong{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;
  max-width:none!important;overflow-wrap:anywhere}
.nl-rec td:first-child strong{display:block;line-height:1.3}
@media(max-width:1100px){.deux{grid-template-columns:minmax(0,1fr)}}
/* (2026-11-22, « refais cette page de un et de deux ») Trois blocs, les gestes sur une ligne, les chiffres avec l'aperçu. */
.nl-of .nl-reg{display:flex;flex-direction:column;gap:.6rem}
.nl-of .nl-reg-t{margin-bottom:0}
.nl-bloc{border:1px solid var(--v08);border-radius:12px;padding:.65rem .9rem .7rem;display:flex;flex-direction:column;gap:.45rem}
.nl-bloc h4{margin:0;font-size:.7rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--tx2)}
.nl-bloc .champ{margin:0}
.nl-of .nl-code{margin:0}
.nl-img2{display:flex;gap:.8rem;align-items:stretch}
.nl-vign{flex:0 0 3.8rem;height:4.8rem;border-radius:10px;background:#e8dcc6 center/cover no-repeat;border:1px solid var(--v08);display:flex;align-items:center;justify-content:center;overflow:hidden}
.nl-vign img{display:none}
.nl-vign.logo{background:#FAF6EF}
.nl-vign.logo img{display:block;width:84%;height:auto}
.nl-img2-d{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:.45rem;justify-content:center}
.nl-img2-d .nl-fic{align-self:flex-start}
.nl-img-b{display:flex;gap:.4rem;flex-wrap:nowrap}
.nl-img-b .nl-fic{height:2rem!important;padding:0 .65rem!important;font-size:.76rem!important;white-space:nowrap}
.nl-of .nl-scene .nl-gestes{margin:0;padding:0}
.nl-of .nl-bloc{padding:.55rem .85rem .6rem;gap:.35rem}
.nl-of .nl-reg{gap:.5rem}
.nl-of .nl-gestes{flex-wrap:nowrap;align-items:center}
.nl-of .nl-gestes .nl-reset{margin-left:auto;background:transparent;border-color:transparent}
.nl-of .nl-scene .tuiles{margin-bottom:.4rem}
.nl-scene{min-height:0;padding:1rem 1.2rem;border-radius:16px;background:var(--f-champ);border:1px solid var(--sz-bord);
  display:flex;flex-direction:column;gap:.8rem;overflow:hidden}
.nl-pop-zone{flex:1 1 auto;min-height:0;display:flex;align-items:center;justify-content:center}
.nl-pop-zone .pop{box-shadow:0 18px 44px rgba(0,0,0,.35)}
.nl-scene .ed-titre{font-size:.72rem;font-weight:650;letter-spacing:.08em;text-transform:uppercase;color:var(--tx2)}
.nl-img .nl-fic,.nl-img2-d .nl-fic{display:inline-flex;align-items:center;gap:.4rem;height:2.4rem;padding:0 .9rem;border-radius:10px;
  border:1px solid var(--sz-bord-fort);background:var(--f-champ);color:var(--tx);font-size:.82rem;font-weight:600;margin:0}
`;

/**
 * Page complète de la fenêtre « Infolettre ».
 * `ouverture` : '' (Tableau de bord) · 'config' · 'offer' · 'apercu' (offre, avec
 * l'aperçu du popup ouvert — le banc ne clique pas).
 */
/* ⚠ (2026-11-22, sa décision : « déplacer vraiment ») LA CONFIGURATION DE L INFOLETTRE (Resend, expéditeurs, courriels
   automatiques) N EST PLUS UN ONGLET DU MODULE : elle vit dans Configuration › Modules › Infolettre, qui ouvre CETTE
   page en mode 'config-seul' (l onglet Configuration seul, sans barre d onglets). Le module, lui, n a plus que le
   Tableau de bord et l Offre de bienvenue. Un seul code, un seul endroit à l écran. */
function pageNewsletter(ouverture) {
  const ouv = String(ouverture || '');
  const seulCfg = (ouv === 'config-seul');
  const tabDepart = seulCfg ? 'config' : (ouv === 'offer' ? 'offer' : (ouv === 'apercu' ? 'offer' : 'dashboard'));
  const ouvreApercu = (ouv === 'apercu');
  return `${TETE()}
<title>${seulCfg ? T("Réglages de l’infolettre — Administration Sandriza") : T("Infolettre — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.newsletter}</span><h1>${seulCfg ? T("Réglages de l’infolettre") : T("Infolettre")}</h1><span class="sous" id="sous"></span></div>
<div class="onglets" id="onglets"></div>
<div class="corps" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}${JS_BORNER({'nl-from-n':60,'nl-trans-from-n':60,'nl-co-name':80,'nl-co-addr':200,'nl-website-url':300,'nl-from-e':120,'nl-reply':120,'nl-trans-from-e':120,'nl-test-e':120,'nl-test-t':16,'offer-img':500})}${JS_TUILES('newsletter')}
  var corps = document.getElementById('corps');
  var sous = document.getElementById('sous');
  var ongletsEl = document.getElementById('onglets');

  var TAB = '${tabDepart}';
  var D = null;          // donnees de l onglet courant

  /* ⚠⚠ CE QUI EST UNE DONNEE, PAS DE L INTERFACE. L apercu du popup doit montrer
     ce que la VISITEUSE verra — et elle lit le francais. Ce texte de repli n est
     pas un libelle de l administration : le traduire ferait mentir l apercu.
     Voir la fiche de tools/textes-visibles.js. */
  var SZ_DONNEES = {
    offreBoutonDefaut: 'JE M’INSCRIS'
  };
  var PEUT = { vue:true, edit:false };
  var APERCU = false;    // surcouche apercu du popup

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }
  function val(id){ var e = document.getElementById(id); return e ? e.value : ''; }
  function chk(id){ var e = document.getElementById(id); return e ? e.checked : false; }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:'${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:'${T("Votre rôle ne permet pas cette modification.")}',
    indisponible:'${T("L’administration n’est pas encore chargée dans la fenêtre principale.")}',
    format:'${T("Format d’image invalide.")}', echec:'${T("L’opération a échoué.")}',
    /* (2026-10-25, audit) Le conflit de version, dit dans la langue du poste (le
       detail du site est en francais) ; l ecran est relu aussitot (saveCfg). */
    perime:'${T("La configuration a été modifiée ailleurs : la version actuelle est rechargée.")}',
    nuage:'${T("La configuration n’a pas pu être enregistrée sur le serveur. Réessayez.")}'
  };
  function expliquer(r){ if (!r) return '${T("Aucune réponse de la fenêtre principale.")}'; if (r.motif === 'perime' || r.motif === 'nuage') return MOTIFS[r.motif]; if (r.detail) return String(r.detail); return MOTIFS[r.motif] || MOTIFS.echec; }
  /* (2026-10-25, audit) CE QUI EST TAPE ET PAS ENREGISTRE, par bloc : Echap et le
     changement d onglet le jetaient sans question (cle API comprise). Remis a
     zero a chaque dessin (les champs repartent alors de D). */
  var SALE = {};
  function estSale(){ return Object.keys(SALE).some(function(k){ return SALE[k]; }); }
  function noterSaisie(ev){
    var id = (ev.target && ev.target.id) || '';
    if (!id || id === 'offer-file') return;
    if (id.indexOf('nl-ctrl-') === 0) SALE.ctrl = true;
    else if (id.indexOf('nl-') === 0) SALE.cfg = true;
    else if (id.indexOf('offer-') === 0) SALE.offer = true;
  }
  corps.addEventListener('input', noterSaisie);
  corps.addEventListener('change', noterSaisie);
  /* Demande avant de perdre une saisie ; suite() part tout de suite s il n y a rien. */
  function siPerte(suite){
    if (!estSale()) { suite(); return; }
    szConfirmer({ prudent: true, titre: '${T("Changements non enregistrés")}',
      texte: '${T("Des changements de cet onglet ne sont pas enregistrés. Continuer les perdra.")}',
      oui: '${T("Continuer sans enregistrer")}' }).then(function(oui){ if (oui) { SALE = {}; suite(); } });
  }
  function appeler(op, arg){ if (!P || !P.appeler) return Promise.resolve({ ok:false, motif:'indisponible' }); return P.appeler(op, arg).catch(function(){ return { ok:false, motif:'echec' }; }); }

  var OPTAB = { dashboard:'newsletter:dash', config:'newsletter:cfgDonnees', offer:'newsletter:offerDonnees' };
  function charger(){
    return appeler(OPTAB[TAB], {}).then(function(r){
      if (!r || !r.ok) { vide('${T("Infolettre indisponible")}', expliquer(r)); return false; }
      D = r; if (r.peut) PEUT = r.peut; return true;
    });
  }
  function vide(titre, detail){
    ongletsEl.innerHTML = '';
    corps.innerHTML = '<div class="vide"><div style="font:700 1.3rem/1 system-ui,sans-serif;color:var(--tx-creme)">' + esc(titre) + '</div><div style="margin-top:.35rem">' + esc(detail || '') + '</div></div>';
  }
  function relire(){ return charger().then(function(ok){ if (ok) dessiner(); return ok; }); }

  var SEUL_CFG = ${seulCfg ? 'true' : 'false'};
  function dessinerOnglets(){
    if (SEUL_CFG) { ongletsEl.innerHTML = ''; ongletsEl.className = 'nl-onglets'; return; }
    ongletsEl.innerHTML = [['dashboard','${T("Tableau de bord")}'],['offer','${T("Offre bienvenue")}']]
      .map(function(t){ return '<button type="button" data-tab="' + t[0] + '" class="' + (TAB === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('');
    /* (2026-11-22, sa demande : « regroupe sous l'infolettre, en onglets, tout ce qui y est relié, sinon le suivi
       devient difficile ») Abonnés, Campagnes et chaînes, Relance : des onglets qui ouvrent leur fenêtre. */
    ongletsEl.innerHTML += [['abonnes','${T("Abonnés")}'],['campagnes','${T("Campagnes et chaînes")}'],['relance','${T("Relance des clients endormis")}']]
      .map(function(t){ return '<button type="button" class="nl-lien" data-mod="' + t[0] + '" title="${T("S’ouvre dans sa fenêtre")}">' + t[1] + ' <span aria-hidden="true">↗</span></button>'; }).join('');
    ongletsEl.innerHTML = '<div class="ed-seg ls-onglets">' + ongletsEl.innerHTML + '</div>';
    // Hors de .onglets : le socle y peint l onglet courant en pastille doree, a l oppose des boutons a choix.
    ongletsEl.className = 'nl-onglets';
  }

  /* « 10 août 2026 » : le site envoie AAAA-MM-JJ (jour LOCAL, pas minuit UTC). */
  function jourLisible(z){
    z = String(z || '');
    if (!(z.length === 10 && z.charAt(4) === '-')) return z;
    try { return new Date(+z.slice(0, 4), +z.slice(5, 7) - 1, +z.slice(8, 10)).toLocaleDateString('${LIEU()}', { day: 'numeric', month: 'short', year: 'numeric' }); }
    catch (e) { return z; }
  }

  /* ══ TABLEAU DE BORD ═══════════════════════════════════════════════════════ */
  function vueDash(){
    if (!D.hasKey) {
      return '<div class="setup"><div class="em"><span class="ic">📧</span></div><h2 style="margin:0 0 .5rem">${T("Configurer Resend")}</h2>'
        + '<p style="margin:0 0 1rem">${T("Configurez votre clé API Resend pour commencer à envoyer des infolettres.")}</p>'
        + '<p style="margin:0 0 1rem;font-size:.82rem;color:var(--tx2)">${T("La clé et les expéditeurs se règlent dans Configuration › Modules › Infolettre.")}</p>'
        + '<button class="prim" data-act="ouvrircfg">${T("Configurer maintenant →")}</button></div>';
    }
    var recents = D.recents.length ? D.recents.map(function(c){
      var st = c.status === 'sent' ? '<span class="badge ok">${T("Envoyée")}</span>' : c.status === 'sending' ? '<span class="badge warn">${T("En cours")}</span>' : '<span class="badge draft">${T("Brouillon")}</span>';
      return '<tr><td><strong>' + esc(c.name) + '</strong><div style="font-size:.72rem;color:var(--tx2)">' + esc(c.sentAt ? jourLisible(c.sentAt) : '—') + '</div></td>'
        + '<td class="dr">' + c.sent + (c.failed ? ' / <span style="color:var(--tx-err)">' + c.failed + '</span>' : '') + '</td><td>' + st + '</td></tr>';
    }).join('') : '<tr><td colspan="3" class="vide">${T("Aucune campagne")}</td></tr>';
    var srcs = D.sources.length ? D.sources.map(function(s){
      return '<div class="src"><div class="l"><span>' + esc(s.label) + '</span><span style="font-weight:600">' + s.count + '</span></div>'
        + '<div class="bar"><div style="width:' + s.pct + '%"></div></div></div>';
    }).join('') : '<p style="color:var(--tx2);font-size:.85rem">${T("Aucun abonné encore.")}</p>';
    /* ⚠ szTuiles(...) ENVELOPPE, il ne remplace rien : le bandeau est ecrit tel
       quel, la piece commune y ajoute le bouton de repli et l etat retenu pour
       ce poste. Voir JS_TUILES dans socle.js. */
    return szTuiles('<div class="tuiles">'
      + '<div class="tuile"><div class="k"><span class="ic">👥</span> ${T("Abonnés actifs")}</div><div class="v">' + D.active + '</div><div class="z">' + D.unsub + ' ' + (D.unsub > 1 ? '${T("désabonnés")}' : '${T("désabonné")}') + '</div></div>'
      + '<div class="tuile"><div class="k"><span class="ic">📣</span> ${T("Campagnes envoyées")}</div><div class="v">' + D.sentCamps + '</div><div class="z">' + D.draftCamps + '${T(" en brouillon")}</div></div>'
      + '<div class="tuile"><div class="k"><span class="ic">✉</span> ${T("Courriels envoyés")}</div><div class="v">' + D.totalSent + '</div><div class="z">' + D.failedSent + ' ' + (D.failedSent > 1 ? '${T("échoués")}' : '${T("échoué")}') + '</div></div>'
      + '<div class="tuile"><div class="k"><span class="ic">🔗</span> ${T("Chaînes actives")}</div><div class="v">' + D.activeChains + '</div><div class="z">' + D.pendingSteps + ' ' + (D.pendingSteps > 1 ? '${T("étapes en attente")}' : '${T("étape en attente")}') + '</div></div>'
      + '</div>')
      + (PEUT.edit ? '<div><button class="ghost mini" data-act="chains">${T("⚙ Traiter les chaînes (")}' + D.pendingSteps + ')</button></div>' : '')
      + '<div class="deux">'
      +   '<div class="carte"><h2>${T("Campagnes récentes")}</h2><table class="nl-rec"><thead><tr><th>${T("Campagne")}</th><th class="dr">${T("Envoyés")}</th><th>${T("Statut")}</th></tr></thead><tbody>' + recents + '</tbody></table></div>'
      +   '<div class="carte"><h2>${T("Sources d’abonnés")}</h2>' + srcs + '</div>'
      + '</div>';
  }

  /* ══ CONFIGURATION ═════════════════════════════════════════════════════════ */
  var SERVICES = [
    { key:'orderConfirmation', label:'${T("Confirmation de commande")}', desc:'${T("Envoyé au client après chaque commande réussie.")}' },
    { key:'shipping', label:'${T("Expédition / suivi")}', desc:'${T("Envoyé lors du marquage « Expédiée ».")}' },
    { key:'delivery', label:'${T("Confirmation de livraison")}', desc:'${T("Envoyé dès que le transporteur confirme la livraison.")}' },
    { key:'welcomeOffer', label:'${T("Offre de bienvenue")}', desc:'${T("Code de réduction envoyé à l’inscription.")}' },
    { key:'giftCard', label:'${T("Carte-cadeau")}', desc:'${T("Livraison par courriel lors de l’achat.")}' },
    { key:'chatOffline', label:'${T("Message hors-ligne (chat)")}', desc:'${T("Avis admin quand un visiteur écrit hors-ligne.")}' },
    { key:'passwordReset', label:'${T("Réinitialisation de mot de passe")}', desc:'${T("Avis de sécurité après un changement.")}' },
    { key:'chains', label:'${T("Séquences automatisées")}', desc:'${T("Étapes des chaînes d’automation.")}' },
    { key:'supportTicket', label:'${T("Demande de support client")}', desc:'${T("Avis à support@ et réponse au client.")}' },
  ];
  function bascule(id, on){
    return '<label class="bascule"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + (PEUT.edit ? '' : ' disabled') + '><span class="piste"></span><span class="pouce"></span></label>';
  }
  function ligneChamp(lbl, id, v, type, hint){
    return '<div class="champ"><label for="' + id + '">' + esc(lbl) + '</label><input id="' + id + '" type="' + (type || 'text') + '" value="' + esc(v || '') + '"' + (PEUT.edit ? '' : ' readonly') + '>' + (hint ? '<div class="hint">' + hint + '</div>' : '') + '</div>';
  }
  function vueConfig(){
    var c = D.cfg;
    var ctrls = SERVICES.map(function(s){
      return '<div class="ctrl"><div><div class="t">' + esc(s.label) + '</div><div class="d">' + esc(s.desc) + '</div></div>' + bascule('nl-ctrl-' + s.key, D.controls[s.key] !== false) + '</div>';
    }).join('');
    var cleField = PEUT.edit
      /* (2026-10-25, audit) LA CLÉ NE DESCEND PLUS : le champ part vide, avec ses 4
         derniers caractères en indice ; vide à l enregistrement = clé conservée. */
      ? '<div class="champ"><label for="nl-key">${T("Clé API Resend *")}</label><input id="nl-key" type="password" value="" autocomplete="off" placeholder="' + (c.hasKey ? '${T("Déjà enregistrée — laisser vide")}' : 're_xxxxxxxxxxxx') + '">'
        + '<div class="hint">' + (c.hasKey ? '${T("Clé enregistrée")}' + (c.apiKeyFin ? ' (…' + esc(c.apiKeyFin) + ')' : '') + ' · ' : '') + '${T("Créez votre clé sur ")}<strong>resend.com/api-keys</strong></div></div>'
      : '<div class="champ"><label>${T("Clé API Resend")}</label><input aria-label="${T("Clé API Resend")}" value="' + (c.hasKey ? '••••••••••••' : '') + '" readonly></div>';
    return '<div class="deux">'
      + '<div class="carte"><h2><span class="ic">🔑</span> ${T("API Resend")}</h2>'
      /* ⚠ LES CHAMPS DEUX PAR DEUX (sa demande : aucune barre de defilement) :
         onze champs en une colonne depassaient la fenetre de 254 px. */
      +   '<div class="grc">'
      +   cleField
      +   ligneChamp('${T("Courriel expéditeur *")}', 'nl-from-e', c.fromEmail, 'email', '${T("Le domaine doit être vérifié dans Resend")}')
      +   ligneChamp('${T("Nom expéditeur")}', 'nl-from-n', c.fromName)
      +   ligneChamp('${T("Répondre à (optionnel)")}', 'nl-reply', c.replyTo, 'email')
      +   '</div><hr class="sep"><div class="grc">'
      +   ligneChamp('${T("Nom de l’entreprise")}', 'nl-co-name', c.companyName)
      +   ligneChamp('${T("Adresse (pied de page)")}', 'nl-co-addr', c.companyAddress)
      +   ligneChamp('${T("Lien site web (pied de page)")}', 'nl-website-url', c.websiteUrl, 'url')
      +   '</div><hr class="sep"><div class="grc">'
      +   ligneChamp('${T("Courriel expéditeur — transactionnel")}', 'nl-trans-from-e', c.fromEmailTransactional, 'email', '${T("Expédition, cartes-cadeaux, alertes. Vide = courriel infolettre.")}')
      +   ligneChamp('${T("Nom expéditeur — transactionnel")}', 'nl-trans-from-n', c.fromNameTransactional)
      +   '</div><hr class="sep"><div class="grc">'
      +   '<div class="ctrl" style="border:none;padding:.2rem 0"><div><div class="t">${T("Mode test")}</div><div class="d">${T("Envoyer uniquement au courriel et au téléphone de test — jamais aux clients.")}</div></div>' + bascule('nl-testmode', c.testMode) + '</div>'
      +   ligneChamp('${T("Courriel de test")}', 'nl-test-e', c.testEmail, 'email')
      +   ligneChamp('${T("Téléphone de test (SMS)")}', 'nl-test-t', c.testTel, 'tel')
      +   '</div>'
      +   (PEUT.edit ? '<div style="display:flex;gap:.6rem;flex-wrap:wrap;margin-top:.5rem"><button class="prim" data-act="cfgsave">${T("Enregistrer")}</button><button class="ghost" data-act="testconn">${T("Envoyer un courriel de test")}</button></div>' : '')
      + '</div>'
      + '<div class="carte"><h2><span class="ic">🔕</span> ${T("Contrôle des envois par courriel")}</h2>'
      +   '<p class="hint" style="margin:0 0 .6rem">${T("Un service désactivé ne consomme pas de quota Resend.")}</p>'
      +   ctrls
      +   (PEUT.edit ? '<div style="margin-top:.7rem"><button class="prim" data-act="ctrlsave">${T("Enregistrer les contrôles")}</button></div>' : '')
      + '</div>'
      + '</div>';
  }

  /* ══ OFFRE DE BIENVENUE ════════════════════════════════════════════════════
     REFAITE (2026-10-15, lot C de la refonte du marketing) au langage des
     editeurs : les REGLAGES a gauche, l APERCU VIVANT a droite — le popup tel
     que la visiteuse le verra, redessine a chaque frappe. Memes identifiants
     (offer-enabled, offer-title, offer-img, offer-file, offer-sub, offer-cta,
     offer-discount, offer-legal) : l enregistrement les lit tels quels. */
  /* (2026-11-22, sa demande : « mets notre nouveau logo ici aussi ») Sans photo, le panneau gauche porte le NOUVEAU
     logo sur l'ivoire de la marque — le même que la boutique affiche dans ce cas. */
  var LOGO_NOUVEAU = 'https://www.sandriza.com/assets/marque/nouveau/logo-boutique-' + ('${LIEU()}'.slice(0, 2) === 'en' ? 'en' : 'fr') + '.png';
  function fondImage(u){
    u = String(u || '').trim();
    return /^(https?:|data:image)/.test(u) ? 'background-image:url(' + JSON.stringify(u).replace(/"/g, '&quot;') + ')' : '';
  }
  function popHtml(c, vivant){
    var bg = fondImage(c.imageUrl);
    return '<div class="pop"' + (vivant ? ' id="nl-pop"' : '') + '>'
      + (vivant ? '' : '<button class="x" data-act="apclose">×</button>')
      + '<div class="g' + (bg ? '' : ' logo') + '" data-ap="img" style="' + bg + '">' + '<img class="nl-logo" alt="SANDRIZA" src="' + LOGO_NOUVEAU + '"></div>'
      + '<div class="d"><div class="titre" data-ap="titre">' + esc(c.title || '') + '</div>'
      +   '<div class="st" data-ap="st">' + esc(c.subtitle || '') + '</div>'
      +   '<button class="cta" type="button" tabindex="-1" data-ap="cta">' + esc(c.cta || SZ_DONNEES.offreBoutonDefaut) + '</button>'
      +   '<div class="lg" data-ap="lg">' + esc(c.legal || '') + '</div></div>'
      + '</div>';
  }
  function vueOffer(){
    var c = D.cfg;
    var stats = D.stats ? szTuiles('<div class="tuiles">'
      + '<div class="tuile"><div class="k">${T("Codes générés")}</div><div class="v">' + D.stats.total + '</div></div>'
      + '<div class="tuile"><div class="k">${T("Codes utilisés")}</div><div class="v">' + D.stats.used + '</div></div>'
      + '<div class="tuile"><div class="k">${T("En attente")}</div><div class="v' + (D.stats.active ? '" style="color:var(--tx-att)' : '') + '">' + D.stats.active + '</div></div>'
      + '</div>') : '';
    var ro = PEUT.edit ? '' : ' readonly';
    var vign = fondImage(c.imageUrl);
    return '<div class="nl-ed nl-of">'
      + '<div class="nl-reg">'
      +   '<div class="nl-reg-t"><div><b title="${T("Un rabais offert à l’inscription à l’infolettre — un code unique par personne.")}">${T("Offre de bienvenue")}</b></div>'
      +   '<label class="nl-actif"><span>${T("Actif")}</span>' + bascule('offer-enabled', c.enabled) + '</label></div>'
      +   (D.done ? '<div class="nl-fait">${T("✓ Un visiteur a déjà soumis ce widget. Utilisez « Réinitialiser » pour re-tester.")}</div>' : '')
      +   '<section class="nl-bloc"><h4>${T("Le message")}</h4>'
      +     '<div class="champ"><label for="offer-title">${T("Titre (saut de ligne = ↵)")}</label><textarea id="offer-title" rows="2" maxlength="120"' + ro + '>' + esc(c.title) + '</textarea></div>'
      +     '<div class="champ"><label for="offer-sub">${T("Sous-titre")}</label><input id="offer-sub" maxlength="160" value="' + esc(c.subtitle) + '"' + ro + '></div>'
      +     '<div class="deux">'
      +       '<div class="champ"><label for="offer-cta">${T("Texte du bouton")}</label><input id="offer-cta" maxlength="40" value="' + esc(c.cta) + '"' + ro + '></div>'
      +       '<div class="champ"><label for="offer-discount">${T("Valeur de réduction (%)")}</label><input id="offer-discount" type="number" min="1" max="100" value="' + (c.discountValue || 10) + '"' + ro + '></div>'
      +     '</div>'
      +     '<div class="hint nl-code">${T("Un code unique WB-XXXXXX par client, valide 1 commande, expire 30 j.")}</div>'
      +     '<div class="champ"><label for="offer-legal">${T("Mention légale")}</label><input id="offer-legal" maxlength="240" value="' + esc(c.legal) + '"' + ro + '></div>'
      +   '</section>'
      +   '<section class="nl-bloc"><h4>${T("L’image")}</h4>'
      +     '<div class="nl-img2"><div class="nl-vign' + (vign ? '' : ' logo') + '" id="nl-vign" style="' + vign + '"><img alt="" src="' + LOGO_NOUVEAU + '"></div>'
      +       '<div class="nl-img2-d">'
      +         (PEUT.edit ? '<div class="nl-img-b"><label class="ed-bt nl-fic"><span class="ic">📁</span> ${T("Choisir une photo")}<input type="file" accept="image/*" id="offer-file" style="display:none"></label>'
        /* (2026-11-22, sa capture : l'ancien logo « Signature » restait — c'était la PHOTO enregistrée) Un geste pour revenir
           au nouveau logo de la boutique : il vide la photo, l'aperçu suit ; « Enregistrer » le rend définitif. */
      +           '<button type="button" class="ed-bt nl-fic" data-act="offerlogo" title="${T("Retire la photo : le nouveau logo de la boutique s’affiche")}">${T("Nouveau logo de la boutique")}</button></div>' : '')
      +         '<input id="offer-img" aria-label="${T("Image côté gauche")}" value="' + esc(c.imageUrl) + '" placeholder="${T("https://… ou coller une URL")}"' + ro + '>'
      +         '<div class="hint">${T("Portrait 700 × 900 px, 600 Ko au plus. Sans photo : le logo de la boutique.")}</div>'
      +       '</div></div>'
      +   '</section>'
      + '</div>'
      /* (2026-11-22, sa capture : les boutons passaient sous le bas de la fenêtre) Les gestes en tête de l'aperçu : toujours visibles. */
      + '<div class="nl-scene"><div class="nl-gestes">'
      +     (PEUT.edit ? '<button class="ed-bt fort" data-act="offersave">${T("Enregistrer")}</button>' : '')
      +     '<button class="ed-bt" data-act="apercu">${T("Aperçu du popup")}</button>'
      +     (PEUT.edit ? '<button class="ed-bt nl-reset" data-act="offerreset" title="${T("Réinitialiser pour re-tester")}">${T("↺ Réinitialiser")}</button>' : '')
      +   '</div>' + stats + '<div class="ed-titre">${T("Aperçu en direct — ce que la visiteuse verra")}</div>'
      +   '<div class="nl-pop-zone">' + popHtml(c, true) + '</div></div>'
      + '</div>';
  }
  /* L apercu suit la saisie sans redessiner (on perdrait le curseur). */
  function brancherApercuOffre(){
    var pop = document.getElementById('nl-pop'); if (!pop) return;
    var cle = function(k){ return pop.querySelector('[data-ap="' + k + '"]'); };
    var lie = function(id, k, fn){
      var e = document.getElementById(id); if (!e) return;
      e.addEventListener('input', function(){ fn(cle(k), e.value); });
    };
    var texte = function(el, v){ if (el) el.textContent = v; };
    lie('offer-title', 'titre', texte);
    lie('offer-sub', 'st', texte);
    lie('offer-legal', 'lg', texte);
    lie('offer-cta', 'cta', function(el, v){ texte(el, v || SZ_DONNEES.offreBoutonDefaut); });
    lie('offer-img', 'img', function(el, v){
      if (!el) return;
      var u = String(v || '').trim(), ok = /^(https?:|data:image)/.test(u);
      var fond = ok ? 'url("' + u.replace(/"/g, '%22') + '")' : '';
      el.style.backgroundImage = fond; el.classList.toggle('logo', !ok);
      var vi = document.getElementById('nl-vign'); if (vi) { vi.style.backgroundImage = fond; vi.classList.toggle('logo', !ok); }
    });
  }
  function vueApercu(){
    return '<div class="voile" id="ap-voile">' + popHtml(D.cfg, false) + '</div>';
  }
  /* (2026-10-25, audit) L APERCU SE POSE PAR-DESSUS L ONGLET, SANS LE REDESSINER :
     redessiner reconstruisait les champs depuis D.cfg (la version ENREGISTREE) —
     tout ce qui etait modifie disparaissait, et le popup montrait l ancienne
     version. Il montre maintenant ce qui est tape. */
  function offreSaisie(){
    var c = {}, b = D.cfg || {};
    Object.keys(b).forEach(function(k){ c[k] = b[k]; });
    if (document.getElementById('offer-title')) {
      c.title = val('offer-title'); c.subtitle = val('offer-sub'); c.cta = val('offer-cta');
      c.legal = val('offer-legal'); c.imageUrl = val('offer-img');
    }
    return c;
  }
  /* (2026-11-27, phase 2) L apercu s ouvre dans une VRAIE FENETRE (szBoite) : on lui passe la saisie en
     cours (pas la version enregistree), et rien n est a recharger a sa fermeture. */
  function ouvrirApercu(){
    var c = offreSaisie();
    szBoite('apercu', c, function(){ ouvrirApercuIci(c); });
  }
  function ouvrirApercuIci(c){
    fermerApercu();
    APERCU = true;
    corps.insertAdjacentHTML('beforeend', '<div class="voile" id="ap-voile">' + popHtml(c || offreSaisie(), false) + '</div>');
  }
  function fermerApercu(){
    APERCU = false;
    var v = document.getElementById('ap-voile'); if (v && v.parentNode) v.parentNode.removeChild(v);
  }

  /* ══ DESSIN ════════════════════════════════════════════════════════════════ */
  function dessiner(){
    if (!D) return;
    dessinerOnglets();
    sous.textContent = PEUT.edit ? '' : '${T("Lecture seule")}';
    var h = TAB === 'config' ? vueConfig() : TAB === 'offer' ? vueOffer() : vueDash();
    if (APERCU && TAB === 'offer') h += vueApercu();
    corps.innerHTML = h;
    SALE = {};
    var f = document.getElementById('offer-file');
    if (f) f.onchange = function(){ if (f.files && f.files[0]) televerserImage(f.files[0]); };
    brancherApercuOffre();
  }

  /* ══ GESTES ════════════════════════════════════════════════════════════════ */
  function saveCfg(){
    var d = {
      apiKey: PEUT.edit ? val('nl-key') : undefined,
      fromEmail: val('nl-from-e'), fromName: val('nl-from-n'), replyTo: val('nl-reply'),
      companyName: val('nl-co-name'), companyAddress: val('nl-co-addr'), websiteUrl: val('nl-website-url'),
      fromEmailTransactional: val('nl-trans-from-e'), fromNameTransactional: val('nl-trans-from-n'),
      testMode: chk('nl-testmode'), testEmail: val('nl-test-e'), testTel: val('nl-test-t'),
    };
    dire('${T("Enregistrement…")}');
    appeler('newsletter:cfgEcrire', d).then(function(r){
      if (!r || !r.ok) {
        /* (2026-10-25, audit) Sur un conflit, le message promet la version actuelle : on la relit. */
        if (r && r.motif === 'perime') { relire().then(function(){ dire(expliquer(r), 'err'); }); return; }
        dire(expliquer(r), 'err'); return;
      }
      relire().then(function(){ dire('${T("Configuration enregistrée.")}', 'bon'); });
    });
  }
  function saveCtrls(){
    var ctrl = {};
    SERVICES.forEach(function(s){ ctrl[s.key] = chk('nl-ctrl-' + s.key); });
    dire('${T("Enregistrement…")}');
    appeler('newsletter:controls', { controls: ctrl }).then(function(r){
      if (!r || !r.ok) { dire(expliquer(r), 'err'); return; }
      SALE.ctrl = false;
      dire('${T("Contrôles d’envoi enregistrés.")}', 'bon');
    });
  }
  function testConn(){
    dire('${T("Envoi du courriel de test…")}');
    appeler('newsletter:testConn', {}).then(function(r){
      if (r && r.ok) dire('${T("Courriel de test envoyé.")}', 'bon');
      else dire(expliquer(r), 'err');
    });
  }
  function saveOffer(){
    var d = {
      enabled: chk('offer-enabled'), title: val('offer-title'), subtitle: val('offer-sub'),
      cta: val('offer-cta'), legal: val('offer-legal'), imageUrl: val('offer-img'), discountValue: val('offer-discount'),
    };
    dire('${T("Enregistrement…")}');
    appeler('newsletter:offerEcrire', d).then(function(r){
      if (!r || !r.ok) { dire(expliquer(r), 'err'); return; }
      relire().then(function(){ dire('${T("Configuration enregistrée.")}', 'bon'); });
    });
  }
  function televerserImage(file){
    if (file.size > 600000) { dire('${T("Image trop grande (max 600 Ko).")}', 'err'); return; }
    var fr = new FileReader();
    fr.onerror = function(){ dire('${T("Lecture de l’image impossible.")}', 'err'); };
    fr.onload = function(){
      dire('${T("Téléversement…")}');
      appeler('newsletter:offerImage', { dataUrl: fr.result }).then(function(r){
        if (!r || !r.ok) { dire(expliquer(r), 'err'); return; }
        /* (2026-10-25, audit) L evenement input fait suivre l apercu vivant (et marque la saisie). */
        var inp = document.getElementById('offer-img');
        if (inp) { inp.value = r.url; try { inp.dispatchEvent(new Event('input', { bubbles: true })); } catch (x) {} }
        var prev = document.querySelector('.apercu-img');
        if (!prev) { var box = inp && inp.parentNode; if (box) box.insertAdjacentHTML('afterbegin', '<img class="apercu-img" src="' + r.url.replace(/"/g, '&quot;') + '" alt="${T("Aperçu")}">'); }
        else prev.src = r.url;
        dire('${T("Photo importée — cliquez Enregistrer.")}', 'bon');
      });
    };
    fr.readAsDataURL(file);
  }
  function resetOffer(){
    appeler('newsletter:offerReset', {}).then(function(r){
      if (!r || !r.ok) { dire(expliquer(r), 'err'); return; }
      relire().then(function(){ dire('${T("Réinitialisé.")}', 'bon'); });
    });
  }
  /* (2026-10-25, audit) Traiter les chaines ENVOIE des courriels aux clients : une
     boite a part le dit avant (regle maison des confirmations). */
  function traiterChaines(){
    var n = (D && D.pendingSteps) || 0;
    szConfirmer({ prudent: true, titre: '${T("Traiter les chaînes")}',
      texte: '${T("Les étapes en attente des chaînes d’automation seront envoyées maintenant, par courriel, aux clients concernés.")}',
      details: [['${T("Étapes en attente")}', String(n)]],
      oui: szPl(n, '${T("Envoyer {0} étape")}', '${T("Envoyer {0} étapes")}').split('{0}').join(n) }).then(function(oui){
      if (oui) traiterChainesMaintenant();
    });
  }
  function traiterChainesMaintenant(){
    dire('${T("Traitement des chaînes…")}');
    appeler('newsletter:processChains', {}).then(function(r){
      if (!r || !r.ok) { dire(expliquer(r), 'err'); return; }
      if (r.rien) { dire('${T("Aucune étape en attente.")}', 'att'); return; }
      /* (2026-10-25, audit) Singulier et pluriel ENTIERS : « 3 sents » en anglais. */
      relire().then(function(){ dire(r.sent + szPl(r.sent, '${T(" envoyé")}', '${T(" envoyés")}') + (r.failed ? ', ' + r.failed + szPl(r.failed, '${T(" échec")}', '${T(" échecs")}') : '') + '.', 'bon'); });
    });
  }

  /* ══ ÉCOUTEURS ═════════════════════════════════════════════════════════════ */
  document.addEventListener('click', function(e){
    var t = e.target; if (!t || !t.closest) return;
    var b = t.closest('button'); if (!b) return;
    var g = function(n){ return b.getAttribute(n); };
    if (APERCU) { if (g('data-act') === 'apclose') { fermerApercu(); return; } if (g('data-act') !== 'apercu') return; }
    if (g('data-mod')) { if (P && P.ouvrirModule) P.ouvrirModule(g('data-mod')); return; }
    if (g('data-tab')) { var tb = g('data-tab'); siPerte(function(){ TAB = tb; APERCU = false; charger().then(function(ok){ if (ok) dessiner(); }); }); return; }
    var act = g('data-act');
    // (2026-11-22) La configuration vit dans Configuration › Modules : on l y ouvre.
    if (act === 'ouvrircfg') { appeler('config:ouvrir', 'config-infolettre').then(function(r){ if (!r || !r.ok) dire('${T("Ouvrez Configuration › Modules › Infolettre.")}', 'att'); }); return; }
    if (act === 'cfgsave') saveCfg();
    else if (act === 'ctrlsave') saveCtrls();
    else if (act === 'testconn') testConn();
    else if (act === 'offersave') saveOffer();
    else if (act === 'offerreset') resetOffer();
    else if (act === 'offerlogo') { var oi = document.getElementById('offer-img'); if (oi) { oi.value = ''; oi.dispatchEvent(new Event('input', { bubbles: true })); dire('${T("Le nouveau logo est en place — « Enregistrer » pour le garder.")}', 'bon'); } }
    else if (act === 'chains') traiterChaines();
    else if (act === 'apercu') ouvrirApercu();
    else if (act === 'apclose') fermerApercu();
  });
  document.addEventListener('keydown', function(e){
    if (e.key !== 'Escape') return;
    if (document.querySelector('.szc-voile')) return;
    if (APERCU) { fermerApercu(); return; }
    siPerte(function(){ if (P && P.fermer) P.fermer(); });
  });

  window.szModeAncre = function(actif){ document.documentElement.classList.toggle('ancre', !!actif); };

  charger().then(function(ok){
    if (!ok) return;
    dessiner();
    ${ouvreApercu ? "szBoite('apercu', D.cfg || {}, function(){ APERCU = true; dessiner(); });" : ''}
    // En fenetre fille (szBoite) : l apercu demande, seul a l ecran, avec la saisie transmise.
    szBoiteSiDemandee({
      apercu: function(c){
        var montrer = function(){ dessiner(); ouvrirApercuIci(c && typeof c === 'object' ? c : null); };
        if (TAB === 'offer') { montrer(); return; }
        TAB = 'offer';
        charger().then(function(ok2){ if (ok2) montrer(); });
      }
    });
  });
})();
</script></body></html>`;
}

module.exports = { pageNewsletter };
