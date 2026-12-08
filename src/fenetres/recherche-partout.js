'use strict';

/*
 * LA RECHERCHE PARTOUT (Ctrl+K) — 2026-10-27, sa demande
 * =============================================================================
 * « Un seul champ pour trouver une commande, un client, un produit, une facture
 * ou un code SKU, sans savoir dans quelle fenêtre chercher. » Une petite fenêtre
 * sans cadre, posée en haut de la fenêtre active ; elle se ferme dès qu'on la
 * quitte (Échap, clic ailleurs, ou un résultat ouvert).
 *
 * ⚠ LA RÈGLE VIT DANS LE SITE (pont.js, recherchePartout) : ce qui est cherché,
 * les droits de chaque sorte, et l'opération qui ouvre chaque résultat. Cette
 * page ne fait que taper, montrer et relayer.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { CSS_JOUR, ICO, TETE, JS_MESURES } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la langue du
   poste. On ne traduit QUE ce qui se lit — jamais ce qu'on tape ni ce que la
   base rend (numéros, noms). */
const T = require('../langue').tr('recherche-partout');

const CSS = `
:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;height:100%;background:transparent;overflow:hidden}
body{color:var(--tx);font:14px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.pal{position:absolute;inset:0;display:flex;flex-direction:column;background:var(--f-carte);border:1px solid var(--v14);
  border-radius:14px;overflow:hidden}
.ch{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;padding:.75rem 1rem;border-bottom:1px solid var(--v10)}
.ch .ic{color:var(--tx2);display:flex}
.ch .ic svg{width:18px;height:18px}
.ch input{flex:1 1 auto;min-width:0;border:0;outline:none;background:transparent;color:var(--tx);font:inherit;font-size:1.02rem}
.ch kbd{font:600 .68rem system-ui,sans-serif;color:var(--tx2);border:1px solid var(--v16);border-radius:5px;padding:.08rem .35rem}
.res{flex:1 1 auto;min-height:0;overflow:hidden;padding:.35rem}
.grp{font-size:.64rem;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--tx2);padding:.5rem .65rem .2rem}
.it{display:flex;align-items:center;gap:.7rem;padding:.42rem .65rem;border-radius:9px;cursor:pointer}
.it.sel{background:rgba(var(--or-rgb),.16);box-shadow:inset 3px 0 0 var(--or)}
.it .pas{flex:0 0 auto;width:30px;height:30px;border-radius:8px;display:grid;place-items:center;background:var(--v06);color:var(--tx2);overflow:hidden}
.it .pas svg{width:16px;height:16px}
.it .pas img{width:100%;height:100%;object-fit:cover}
.it .t{flex:1 1 auto;min-width:0}
.it .t b{display:block;font-size:.86rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.it .t span{display:block;font-size:.72rem;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.it .m{flex:0 0 auto;font-size:.8rem;font-variant-numeric:tabular-nums;color:var(--tx2)}
.vide{padding:1.6rem 1rem;text-align:center;color:var(--tx2);font-size:.84rem}
.pied{flex:0 0 auto;display:flex;gap:1rem;padding:.45rem 1rem;border-top:1px solid var(--v10);font-size:.7rem;color:var(--tx2)}
.pied .msg{margin-left:auto}
.pied kbd{font:600 .64rem system-ui,sans-serif;border:1px solid var(--v16);border-radius:4px;padding:0 .3rem;margin-right:.2rem}
/* (2026-11-18, sa capture : « la recherche ne marche pas bien, c'est laid ») Le champ ne porte plus son propre cadre
   orange DANS l'en-tête, l'état vide n'a plus sa barre décorative : il dit ce qu'on peut chercher, exemples à cliquer. */
.ch{padding:14px 18px}
.ch input,.ch input:focus,.ch input:focus-visible{border:0!important;box-shadow:none!important;outline:none!important;background:transparent!important;padding:0!important;height:auto!important;font-size:16px}
.vide::before,.vide::after{display:none!important;content:none!important}
.aide{padding:18px 20px;display:flex;flex-direction:column;gap:12px}
.aide h3{margin:0;font-size:13px;font-weight:700;color:var(--tx)}
.aide .ex{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px 14px;align-items:center;font-size:13px;color:var(--tx2)}
.aide .ex button{justify-self:start;font:inherit;font-size:12.5px;font-weight:600;padding:4px 10px;border-radius:8px;border:1px solid var(--v12);
  background:var(--v04);color:var(--tx);cursor:pointer;white-space:nowrap}
.aide .ex button:hover{background:var(--v08)}
`;

/* Les pictogrammes au trait, gris (sa règle : tout pictogramme en gris). */
const PICTO = {
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
  commande: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/></svg>',
  client: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c1.2-3.6 4-5.5 7-5.5s5.8 1.9 7 5.5"/></svg>',
  produit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="7.5" r="1.3"/></svg>',
  facture: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7M9 7h4"/></svg>',
  depense: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/></svg>',
};

function pageRecherchePartout(menu) {
  /* (2026-11-18) Les fonctions du menu, aplaties par le principal (menuAplati) : cherchées ICI, sans aller au site. */
  const FONCTIONS_MENU = Array.isArray(menu) ? menu.slice(0, 600) : [];
  return `${TETE()}
<title>${T("Rechercher partout")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="pal" role="dialog" aria-label="${T("Rechercher partout")}">
  <label class="ch"><span class="ic">${ICO.loupe}</span>
    <input id="rp-q" maxlength="200" type="search" autocomplete="off" spellcheck="false" aria-label="${T("Rechercher partout")}"
      placeholder="${T("Commande, client, produit, SKU, facture ou fonction…")}"><kbd>${T("Échap")}</kbd></label>
  <div class="res" id="rp-res" role="listbox"></div>
  <div class="pied"><span><kbd>↑</kbd><kbd>↓</kbd>${T("choisir")}</span><span><kbd>${T("Entrée")}</kbd>${T("ouvrir")}</span><span><kbd>${T("Échap")}</kbd>${T("fermer")}</span><span class="msg" id="msg" role="status"></span></div>
</div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
  var q = document.getElementById("rp-q"), res = document.getElementById("rp-res");
  var L = [], SEL = 0, MINUT = null, NUM = 0;
  var PICTO = ${JSON.stringify(PICTO)};
  var MENU = ${JSON.stringify(FONCTIONS_MENU).replace(/</g, '\\u003c')};
  /* (2026-10-27) szArgent vient des MESURES du socle : cette palette ne charge pas JS_DIRE (qui les porte), il faut
     les poser ici — sans elles, « Rechercher partout » tombait au premier resultat chiffre (construction 40608387952). */
${JS_MESURES()}
  var GROUPES = { commande: '${T("Commandes")}', client: '${T("Clients")}', produit: '${T("Produits")}', facture: '${T("Factures")}', depense: '${T("Dépenses")}', menu: '${T("Fonctions du menu")}' };
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function argent(n){ return szArgent(Number(n) || 0); }   // la monnaie du socle, dans la langue du poste
  function appeler(op, args){
    var p;
    try { p = P.appeler.apply(P, [op].concat(args || [])); }
    catch (e) { return Promise.resolve({ ok: false, motif: 'pont_indisponible' }); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ ok: false, motif: 'pont_indisponible' });
    return p.then(function(r){ return r || { ok: false, motif: 'echec' }; }).catch(function(){ return { ok: false, motif: 'echec' }; });
  }
  function sansAccent(s){ try { return String(s).normalize('NFD').replace(/[\\u0300-\\u036f]/g, ''); } catch (e) { return String(s); } }
  function fermer(){ try { window.close(); } catch (e) {} }

  /* L'état de DÉPART : ce qu'on peut chercher, et un exemple de chaque à cliquer (il remplit le champ). */
  /* Les exemples à cliquer sont des DONNÉES : ce qu on tape dans le champ, tel que la boutique le connaît. */
  var SZ_DONNEES = { commande: 'SZ-', client: 'Tremblay', produit: 'robe', fonction: 'taxes' };
  function exBtn(v, lib){ return '<button type="button" data-ex="' + v + '">' + v + (v === SZ_DONNEES.commande ? '…' : '') + '</button><span>' + lib + '</span>'; }
  var AIDE = '<div class="aide"><h3>${T("Cherchez dans toute l’administration")}</h3><div class="ex">'
    + exBtn(SZ_DONNEES.commande, '${T("un numéro de commande")}')
    + exBtn(SZ_DONNEES.client, '${T("un client, par son nom ou son courriel")}')
    + exBtn(SZ_DONNEES.produit, '${T("un produit, ou son SKU")}')
    + exBtn(SZ_DONNEES.fonction, '${T("une fonction du menu ou un réglage")}')
    + '</div></div>';
  res.addEventListener('click', function(ev){
    var b = ev.target.closest && ev.target.closest('[data-ex]'); if (!b) return;
    q.value = b.getAttribute('data-ex'); q.focus(); q.dispatchEvent(new Event('input'));
  });
  function dessiner(texte){
    if (texte === 'AIDE') { res.innerHTML = AIDE; return; }
    if (texte) { res.innerHTML = '<div class="vide">' + esc(texte) + '</div>'; return; }
    if (!L.length) { res.innerHTML = '<div class="vide">${T("Rien ne correspond.")}</div>'; return; }
    var h = '', avant = '';
    L.forEach(function(r, i){
      if (r.sorte !== avant) { h += '<div class="grp">' + esc(GROUPES[r.sorte] || r.sorte) + '</div>'; avant = r.sorte; }
      h += '<div class="it' + (i === SEL ? ' sel' : '') + '" role="option" aria-selected="' + (i === SEL) + '" data-i="' + i + '">'
        + '<span class="pas">' + (r.image ? '<img src="' + esc(r.image) + '" alt="" referrerpolicy="no-referrer">' : (PICTO[r.sorte] || '')) + '</span>'
        + '<span class="t"><b>' + esc(r.titre) + '</b><span>' + esc(r.sous || '') + '</span></span>'
        + (r.montant ? '<span class="m">' + esc(argent(r.montant)) + '</span>' : '') + '</div>';
    });
    res.innerHTML = h;
    var s = res.querySelector('.it.sel'); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'nearest' });
  }
  function chercher(){
    var v = q.value.trim(), n = ++NUM;
    if (v.length < 2) { L = []; dessiner('AIDE'); return; }
    /* Les fonctions du menu d abord (locales, instantanees), puis les donnees du site. Chaque mot tape doit
       se retrouver dans le libelle ou son chemin, en francais ou en anglais, accents ignores. */
    var mots = sansAccent(v.toLowerCase()).split(/\\s+/).filter(Boolean);
    var F = MENU.filter(function(e){ var k = sansAccent(e.k); return mots.every(function(m){ return k.indexOf(m) >= 0; }); })
      .slice(0, 6).map(function(e){ return { sorte: 'menu', titre: e.t, sous: e.s, id: e.c + '|' + e.o }; });
    L = F; SEL = 0; if (F.length) dessiner();
    appeler('recherche:partout', [v]).then(function(r){
      if (n !== NUM) return;   // une frappe plus récente a déjà relancé
      if (!r || !r.ok) {
        L = F; if (F.length) { dessiner(); return; }
        dessiner(r && r.motif === 'session' ? '${T("Connectez-vous dans la fenêtre principale.")}' : '${T("La recherche n’a pas pu se faire.")}'); return;
      }
      L = F.concat(r.resultats || []); SEL = 0; dessiner();
    });
  }
  function ouvrir(i){
    var r = L[i]; if (!r) return;
    if (r.sorte === 'menu') {
      var pm = null; try { pm = P.menuEntree(r.id); } catch (e) {}
      Promise.resolve(pm).then(function(ok){ if (ok) fermer(); else dessiner('${T("Ce résultat n’a pas pu s’ouvrir.")}'); });
      return;
    }
    if (!r.ouvrir) return;
    appeler(r.ouvrir, [r.id]).then(function(x){
      // Un résultat qui vit dans un MODULE (une dépense) : le pont l'a retenu, la coquille ouvre le module, qui l'affiche.
      if (x && x.ok && x.module) { try { if (P && P.ouvrirModule) P.ouvrirModule(x.module); } catch (e) {} }
      if (x && x.ok) fermer();
      else dessiner(x && x.motif === 'droit' ? '${T("Votre rôle ne permet pas d’ouvrir ce résultat.")}' : '${T("Ce résultat n’a pas pu s’ouvrir.")}');
    });
  }
  q.addEventListener('input', function(){ clearTimeout(MINUT); MINUT = setTimeout(chercher, 160); });
  document.addEventListener('keydown', function(ev){
    if (ev.key === 'Escape') { ev.preventDefault(); fermer(); return; }
    if (ev.key === 'ArrowDown' && L.length) { ev.preventDefault(); SEL = (SEL + 1) % L.length; dessiner(); return; }
    if (ev.key === 'ArrowUp' && L.length) { ev.preventDefault(); SEL = (SEL - 1 + L.length) % L.length; dessiner(); return; }
    if (ev.key === 'Enter') { ev.preventDefault(); ouvrir(SEL); }
  });
  res.addEventListener('click', function(ev){
    var it = ev.target.closest && ev.target.closest('[data-i]');
    if (it) ouvrir(parseInt(it.getAttribute('data-i'), 10));
  });
  res.addEventListener('mousemove', function(ev){
    var it = ev.target.closest && ev.target.closest('[data-i]');
    if (it) { var i = parseInt(it.getAttribute('data-i'), 10); if (i !== SEL) { SEL = i; dessiner(); } }
  });
  dessiner('AIDE');   // l état de départ : ce qu'on peut chercher, exemples à cliquer
  q.focus();
})();
</script></body></html>`;
}

module.exports = { pageRecherchePartout };
