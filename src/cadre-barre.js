'use strict';
/* ══ LA BARRE DU SITE DANS LE CADRE NATIF (2026-12-02, sa décision : « barres + barre latérale ») ══════════════════════
   Sa capture, en essai natif : « ça c'est affreux — grosse régression ». Le cadre peignait une barre de fortune (deux
   rangées, « Remesurer », « 10 menus ») et aucune barre d'état ; la barre latérale (Épuré) avait disparu.
   Ces trois pièces sont UN SEUL fichier du site : assets/js/appbar.js (barre de menus, rail Épuré à gauche, #sz-statut).
   On l'exécute ICI, TEL QUEL (src/site-local/appbar-texte.js, copie vérifiée par tools/site-local-generer.js) — une
   réécriture divergerait d'un fichier qui change chaque semaine.

   CE QU'APPBAR.JS ATTEND DE LA PAGE, ET CE QUE LE CADRE LUI DONNE À LA PLACE :
     · window.sandrizaDesktop → pont-preload.js, pour la seule vue du cadre (--sz-cadre) ;
     · Staff (session, droits) → un INSTANTANÉ de l'identité native (main.js, cadre:etat), droits précalculés ;
     · localStorage → la page du cadre est en data: (origine opaque : localStorage LÈVE). Une table en mémoire, remplie
       par la mémoire native (clés de la barre seulement) et réécrite par cadre:memo ;
     · Admin.* → les gestes natifs (déconnexion, thème, section → action de l'application) ;
     · SzPont.executer → szPont.appeler (les SOLDES : tableau:soldes, natif) ;
     · navigator.windowControlsOverlay → la bande des boutons _ □ ✕ (une vue ne la voit pas : la tête des écrans
       passerait dessous).
   ⚠ SI LA BARRE NE SE DESSINE PAS (exception, réponse absente), LA BARRE DE FORTUNE DU CADRE RESTE : on ne retire la
     sienne qu'une fois #sz-menubar posé. Une fenêtre sans navigation est le pire des cas (2026-09-12).
   ⚠ Ce module est chargé par require : il se corrige par CORRECTIF, comme appbar-texte.js. */

/* Exécuté DANS LA PAGE du cadre (toString) : rien ici ne peut lire une variable de ce fichier. */
function amorceCadre(APPBAR) {
  if (window.__szBarreCadre) return;
  window.__szBarreCadre = true;
  var D = window.sandrizaDesktop, P = window.szPont;
  if (!D || !P) return;
  var etat = { session: null, staff: null, ROLES: {}, PERMISSIONS: {}, droits: {}, sombre: true, teinte: '' };
  var memo = {};
  var aqui = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  window.__szLS = {
    getItem: function (k) { return aqui(memo, k) ? memo[k] : null; },
    setItem: function (k, v) { memo[k] = String(v); try { D.cadreMemo(k, String(v)); } catch (e) {} },
    removeItem: function (k) { delete memo[k]; try { D.cadreMemo(k, null); } catch (e) {} },
    key: function (i) { return Object.keys(memo)[i] || null; },
    clear: function () {},
    get length() { return Object.keys(memo).length; },
  };
  var Staff = {
    getSession: function () { return etat.session; },
    getCurrentStaff: function () { return etat.staff; },
    requireStaff: function () { return etat.staff; },
    setPref: function () {},
    can: function (p) {
      if (!p) return true;
      if (Array.isArray(p)) return p.some(function (x) { return Staff.can(x); });
      var k = String(p);
      return aqui(etat.droits, k) ? !!etat.droits[k] : true;
    },
  };
  Object.defineProperty(Staff, 'ROLES', { get: function () { return etat.ROLES; } });
  Object.defineProperty(Staff, 'PERMISSIONS', { get: function () { return etat.PERMISSIONS; } });
  window.Staff = Staff;
  window.Admin = {
    renderSection: function (s) { try { D.menuAction(String(s || '')); } catch (e) {} },
    switchConfigTab: function () {},
    _dockEstVisible: function () { return true; },
    _dockRouvrir: function () {},
    _dockZonePousser: function () { try { if (window.__szMesurerZone) window.__szMesurerZone(); } catch (e) {} },
    _confirmLogout: function () { return D.menuAction('natif-deconnexion'); },
    _toggleUiTheme: function () { return D.menuAction('natif-sombre'); },
  };
  window.SzPont = {
    executer: function (op) { var a = [].slice.call(arguments, 1); return P.appeler.apply(null, [op].concat(a)); },
    ouvrirModule: function (n) { return P.ouvrirModule ? P.ouvrirModule(n) : false; },
  };
  window.Toast = { show: function (m) { try { console.log('[barre] ' + m); } catch (e) {} } };
  /* le taux USD → CAD des SOLDES : celui que currency.js garde (elg_currency_rate, relevé du jour) — sans lui, appbar.js
     retombe sur 1,36 et les montants en $ CA ne sont pas ceux du mode classique (2026-12-02, sa capture) */
  window.Currency = { getRate: function () {
    try { var c = JSON.parse(memo.elg_currency_rate || '{}'); var t = parseFloat(c.rate); return t > 0 ? t : null; } catch (e) { return null; }
  } };
  /* la pastille « À jour / Publier (n) » : appbar.js compte par TursoDB.bt('sync', { etape: 'compter' }) — en natif,
     l'opération config:bt:sync (même appel, moteur/configuration-coeur.js configBtSync) */
  window.TursoDB = { bt: function (quoi, p) {
    if (quoi !== 'sync') return Promise.resolve({ ok: false, motif: 'indisponible' });
    return P.appeler('config:bt:sync', String((p && p.etape) || ''), p || {});
  } };
  try {
    var BOUTONS_L = 138, BOUTONS_H = 32;
    Object.defineProperty(navigator, 'windowControlsOverlay', { configurable: true, get: function () {
      return { visible: true, getTitlebarAreaRect: function () {
        return { x: 0, y: 0, width: Math.max(0, window.innerWidth - BOUTONS_L), height: BOUTONS_H };
      }, addEventListener: function () {}, removeEventListener: function () {} };
    } });
  } catch (e) {}

  var appliquer = function (x) {
    if (!x || typeof x !== 'object') return;
    etat.session = x.session || null;
    etat.staff = x.staff || null;
    etat.ROLES = x.ROLES || {};
    etat.PERMISSIONS = x.PERMISSIONS || {};
    etat.droits = x.droits || {};
    memo = Object.assign({}, x.memo || {});
    var h = document.documentElement;
    if (x.sombre) h.setAttribute('data-admin-ui', 'dark'); else h.removeAttribute('data-admin-ui');
    /* (2026-12-22, sa capture : « Configuration Affichage Aide ? » sur l'écran de chargement, « à retirer ») sans session, la
       barre n'a que les menus de la connexion — or l'écran de connexion a les siens et couvre celle-ci. Ici, on charge. */
    h.classList.toggle('sz-chargement', !x.session && !x.menusLibres);
    if (x.teinte) h.setAttribute('data-sz-teinte', String(x.teinte));
    try { if (window.AppBar && window.AppBar.dessiner) window.AppBar.dessiner(); } catch (e) {}
  };
  var dire = function (m) { try { console.log('[barre du cadre] ' + m); } catch (e) {} };
  var lancer = function () {
    var h = document.documentElement;
    /* ⚠ LA BARRE DE FORTUNE PART AVANT, PAS APRÈS (2026-12-02, mesuré au rendu) : appbar.js mesure le haut de
       .admin-layout en se dessinant — la barre de fortune encore là, il posait le rail 48 px trop bas (un bloc vide
       entre la bande de titre et « Rechercher »). Elle REVIENT si la vraie ne se pose pas : jamais sans navigation. */
    h.classList.add('sz-barre');
    var renoncer = function (m) { h.classList.remove('sz-barre'); dire(m + ' — la barre du cadre reste'); try { if (window.__szMesurerZone) window.__szMesurerZone(); } catch (e) {} };
    try {
      /* appbar.js lit `localStorage` comme une variable libre : on la lui donne en paramètre (pas d'eval : la fonction
         est écrite telle quelle dans le script injecté, voir script()) */
      APPBAR.call(window, window.__szLS);
    } catch (e) { renoncer('appbar.js a levé : ' + ((e && e.stack) || e)); return; }
    var essais = 0;
    var t = setInterval(function () {
      essais++;
      if (document.getElementById('sz-menubar')) {
        clearInterval(t);
        try { if (window.AppBar && window.AppBar.dessiner) window.AppBar.dessiner(); } catch (e) {}
        try { if (window.__szMesurerZone) window.__szMesurerZone(); } catch (e) {}
      } else if (essais > 100) { clearInterval(t); renoncer('#sz-menubar jamais posé'); }
    }, 100);
  };
  /* (2026-12-02, « tous les clics dans le menu ne font rien ») chaque clic dans la barre, au journal (console → connexion.log) */
  document.addEventListener('click', function (ev) {
    try {
      var t = ev.target && ev.target.closest ? ev.target.closest('button,a,[role],[data-ep-menu],li,div') : null;
      dire('clic : ' + (t ? (t.tagName + (t.id ? '#' + t.id : '') + ' « ' + String(t.textContent || '').trim().slice(0, 40) + ' »') : '?'));
    } catch (e) {}
  }, true);
  try { D.onCadreEtat(appliquer); } catch (e) {}
  Promise.resolve(D.cadreEtat()).then(function (x) {
    if (!x) { dire('aucun état reçu — la barre du cadre reste'); return; }
    appliquer(x);
    lancer();
  }).catch(function (e) { dire('état : ' + ((e && e.message) || e)); });
}

/** Le script injecté dans la vue du cadre (main.js, à la fin du chargement). */
function script() {
  const texte = require('./site-local/appbar-texte');
  let police = '';
  try { police = require('./police-epure'); } catch (e) { police = ''; }
  const css = police ? 'try{var s=document.createElement("style");s.id="sz-police-epure";s.textContent=' + JSON.stringify(police) + ';document.head.appendChild(s);}catch(e){}' : '';
  return '(function(){' + css + '(' + amorceCadre.toString() + ')(function(localStorage){\n' + texte + '\n});})();';
}

/* Les CLÉS de la mémoire que la barre lit et écrit (assets/js/appbar.js) — les seules que cadre:memo accepte. */
const CLES_BARRE = ['elg_menubar_reglages', 'elg_biz_name', 'elg_admin_ui_theme', 'elg_login_theme', 'sz_soldes_ref',
  'sz_epingles', 'sz_menu_mode_avant_epure', 'elg_currency_rate'];

module.exports = { script, CLES_BARRE, amorceCadre };
