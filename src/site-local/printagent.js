/* COPIÉ TEL QUEL de assets/js/printagent.js par tools/site-local-generer.js — NE PAS MODIFIER À LA MAIN. */
/* ==========================================================================
   printagent.js — Impression sur les imprimantes DU POSTE, choisies d'avance.

   POURQUOI CE MODULE
   ------------------
   Aucune API web ne permet à une page d'énumérer ou de choisir une imprimante du
   système : `window.print()` ouvre le dialogue du navigateur, et en mode kiosque
   Chrome imprime en silence sur l'imprimante PAR DÉFAUT — donc impossible d'avoir
   deux imprimantes distinctes (codes-barres 2×1 po et expédition 4×6 po) depuis
   le navigateur seul. On passe donc par un petit agent installé sur le poste
   (`tools/print-agent/`) qui écoute sur 127.0.0.1 et imprime sur l'imprimante
   qu'on lui NOMME.

   OÙ VIT LE CHOIX DE L'IMPRIMANTE
   -------------------------------
   Dans le PROFIL de l'usager, en base (Turso) : `staff_users[].adminPrefs.printers`
   via Staff.getPref/setPref (voir la mémoire « config admin par profil »). Chaque
   membre du personnel a donc ses propres imprimantes, conservées d'un poste à
   l'autre et après un vidage de cache. Le JETON de l'agent, lui, est propre à
   l'ORDINATEUR : il reste en local (localStorage), sinon un poste hériterait du
   jeton d'un autre.

   MODE KIOSQUE
   ------------
   Rien de particulier à faire : l'agent imprime sans dialogue, donc le kiosque
   n'entre jamais en jeu. Le repli `window.print()` reste en place quand l'agent
   n'est pas joignable.
   ========================================================================== */
window.PrintAgent = (() => {
  const PORT      = 17777;
  const BASE      = 'http://127.0.0.1:' + PORT;
  const TOKEN_KEY = 'elg_print_agent_token';   // par ORDINATEUR, jamais en BD
  const PREF_KEY  = 'printers';                // dans adminPrefs (profil, en BD)

  // Deux usages, deux imprimantes, deux formats par défaut.
  // ⚠ UN TROISIÈME USAGE : LA FACTURE, EN 8,5 × 11 PO. Les deux premiers sont des
  // ÉTIQUETTES sur imprimante thermique ; une facture sort sur du papier ordinaire,
  // dans une autre machine. Sans usage distinct, elle partait vers l'imprimante
  // d'étiquettes — ou vers l'imprimante par défaut du navigateur, que celui-ci ne
  // laisse pas choisir. Le poste peut donc désormais désigner SA machine à
  // documents, comme il désigne déjà ses deux imprimantes d'étiquettes.
  // ⚠ L'ÉCRAN DE CONFIGURATION AVAIT SA PROPRE LISTE ÉCRITE EN DUR
  // (`['barcode','shipping']` dans admin.js) : ajouter un usage ici ne le faisait
  // PAS apparaître. Corrigé en même temps — cet écran parcourt désormais `KINDS`,
  // pour qu'un quatrième usage n'ait plus qu'un seul endroit à toucher. C'est le
  // même piège que les deux listes d'opérations du pont.
  // ⚠ `margesPo` : LA MARGE BLANCHE AUTOUR DU CONTENU, EN POUCES.
  // Une ÉTIQUETTE s'imprime bord à bord (0) : le support fait déjà la taille de
  // l'étiquette, et une marge y mangerait de la place utile. Une FEUILLE LETTRE,
  // elle, a besoin de sa marge — sans quoi le texte commence dans le coin même du
  // papier et la page paraît « zoomée ».
  // ⚠ ET CETTE MARGE NE PEUT PAS VENIR DE `@page`. La coquille imprime avec
  // `marginType: 'none'`, et Chromium IGNORE alors les marges `@page` du document.
  // La facture déclarait pourtant `@page { margin: 0.5in }` : cette règle n'a
  // jamais rien produit, ni pour la page d'essai ni pour les vraies factures
  // (constaté le 2026-08-07). La marge est donc posée DANS le document, en
  // remplissage du corps — seule façon d'obtenir le même résultat sur toutes les
  // imprimantes, quels que soient leurs réglages par défaut.
  const KINDS = {
    barcode:  { label: 'Codes-barres',            widthIn: 2, heightIn: 1, margesPo: 0 },
    shipping: { label: 'Étiquettes d\'expédition', widthIn: 4, heightIn: 6, margesPo: 0 },
    invoice:  { label: 'Factures (8,5 × 11 po)',  widthIn: 8.5, heightIn: 11, margesPo: 0.5 },
  };

  // ── Jeton (local au poste) ────────────────────────────────────────────────
  const getToken = () => { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; } };
  // « L'agent est-il déjà connu sur CE poste (dans ce profil de navigateur) ? »
  // Sert à la page Configuration → Imprimantes pour lire l'état toute seule quand
  // il n'y a plus rien à autoriser, au lieu de redemander une détection à chaque
  // visite. N'expose jamais le jeton lui-même.
  const hasToken = () => !!getToken();
  const setToken = (t) => { try { localStorage.setItem(TOKEN_KEY, String(t || '').trim()); } catch {} };

  // Chrome demande une AUTORISATION (« accès au réseau local ») la première fois
  // qu'une page HTTPS publique contacte 127.0.0.1. C'est une fenêtre du
  // navigateur, impossible à supprimer côté site — mais on peut éviter qu'elle
  // surgisse sans raison : on ne contacte l'agent qu'après un geste explicite
  // tant qu'on n'a jamais réussi. Une fois l'autorisation accordée, Chrome la
  // retient pour cette origine ; ce drapeau nous permet alors de sonder l'agent
  // tout seul, sans plus jamais déranger l'usager.
  const GRANT_KEY = 'elg_print_agent_seen';
  const wasGranted = () => { try { return localStorage.getItem(GRANT_KEY) === '1'; } catch { return false; } };
  const _markGranted = () => { try { localStorage.setItem(GRANT_KEY, '1'); } catch {} };

  // ── Préférences d'imprimantes (profil de l'usager, en BD) ─────────────────
  /* ══ UNE CONFIGURATION PAR POSTE, CONSERVÉE DANS LE PROFIL ═══════════════════
     Demande de l'utilisateur (2026-08-07) : « la configuration de l'impression doit
     être par poste et application mais garder en configuration dans le profil de
     l'utilisateur ».

     ⚠ LE DÉFAUT QU'ON CORRIGE : la configuration était UN SEUL objet à plat dans le
     profil. Le même compte utilisé au comptoir et à l'arrière-boutique partageait
     donc ses imprimantes — associer la Zebra du comptoir écrasait celle de l'autre
     poste, et l'on se retrouvait à envoyer des étiquettes sur une machine située
     dans une autre pièce. Elle reste dans le PROFIL (donc en base, donc retrouvée
     après une réinstallation), mais rangée par poste.

     ⚠ L'IDENTIFIANT DE POSTE VIT EN LOCAL, ET C'EST TOUT L'INTÉRÊT : `localStorage`
     appartient à l'installation. Chaque ordinateur a le sien, et l'application de
     bureau a le sien SÉPARÉ de celui d'un navigateur sur la même machine — ce qui
     satisfait le « par poste ET application » demandé, sans rien inventer.
     ⚠ Il doit être lisible SYNCHRONEMENT : `printerFor` et `sizeFor` sont appelées
     en pleine préparation d'impression, elles ne peuvent pas attendre le réseau. */
  const POSTE_KEY = 'elg_poste_id';
  const _posteId = () => {
    try {
      let id = localStorage.getItem(POSTE_KEY);
      if (!id) {
        // Aucun besoin d'unicité mondiale : il ne sert qu'à séparer les postes d'un
        // même compte. Une collision entre deux postes reviendrait au comportement
        // d'avant, pas à une fuite.
        id = 'p' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
        localStorage.setItem(POSTE_KEY, id);
      }
      return id;
    } catch { return 'defaut'; }
  };

  const _cfgTout = () => {
    try {
      const c = (typeof Staff !== 'undefined' && Staff.getPref) ? Staff.getPref(PREF_KEY, null) : null;
      return (c && typeof c === 'object') ? c : {};
    } catch { return {}; }
  };

  /* ⚠ MIGRATION PAR LA LECTURE, PAS PAR UNE RÉÉCRITURE. Un poste qui n'a pas encore
     sa propre entrée hérite de l'ancienne configuration à plat : rien n'est perdu,
     personne n'a à reconfigurer, et le premier enregistrement crée son entrée. On
     ne réécrit pas la clé au chargement — une réécriture au démarrage est
     exactement le genre de geste qui efface la configuration des AUTRES postes si
     elle se produit avant que la base ait répondu. */
  const cfg = () => {
    const tout = _cfgTout();
    const p = tout.postes && tout.postes[_posteId()];
    if (p && typeof p === 'object') return p;
    const legs = Object.assign({}, tout);
    delete legs.postes;
    return legs;
  };

  // Renvoie true si l'écriture a atteint le profil (donc la BD).
  const saveCfg = (patch) => {
    const tout = _cfgTout();
    const next = Object.assign({}, cfg(), patch || {});
    const postes = Object.assign({}, tout.postes || {});
    postes[_posteId()] = next;
    // ⚠ ON NE TOUCHE PAS aux anciennes clés à plat : une version antérieure de
    // l'application continue de les lire et garde donc un comportement cohérent.
    const enreg = Object.assign({}, tout, { postes });
    try {
      if (typeof Staff !== 'undefined' && Staff.setPref) return Staff.setPref(PREF_KEY, enreg) !== false;
    } catch {}
    return false;
  };
  const printerFor = (kind) => String((cfg() || {})[kind] || '');
  const sizeFor = (kind) => {
    const c = cfg() || {}, d = KINDS[kind] || KINDS.barcode;
    const w = parseFloat(c[kind + 'W']), h = parseFloat(c[kind + 'H']);
    // La marge est réglable par usage (clé `<usage>M`), comme la largeur et la
    // hauteur. ⚠ `>= 0` et non `> 0` : zéro est un réglage VOLONTAIRE — bord à
    // bord — et le traiter comme « non renseigné » aurait rendu impossible de
    // retirer la marge d'un usage qui en a une par défaut.
    const m = parseFloat(c[kind + 'M']);
    return {
      widthIn: (w > 0 ? w : d.widthIn),
      heightIn: (h > 0 ? h : d.heightIn),
      margesPo: (m >= 0 ? m : (d.margesPo || 0)),
    };
  };

  // ══ MODE APPLICATION DE BUREAU (SANDRIZA Admin / Electron) ═══════════════════
  // Quand la page tourne dans la coquille Electron, `window.sandrizaDesktop`
  // existe et l'impression est LIÉE DIRECTEMENT aux imprimantes DU POSTE
  // (webContents.getPrintersAsync / print({silent:true})) — l'agent PowerShell
  // 127.0.0.1 n'entre PLUS JAMAIS en jeu, avec le VRAI verdict en prime.
  // ⚠ `window.sandrizaDesktop` n'existe QUE dans l'application : ce branchement est
  // donc totalement INERTE dans n'importe quel navigateur (aucun changement de
  // comportement pour la boutique ni pour l'admin ouverte au navigateur).
  const DESKTOP = !!(typeof window !== 'undefined' && window.sandrizaDesktop && window.sandrizaDesktop.isDesktop);
  const _dtVerdicts = {};   // jobId -> { state:'ok'|'failed', error } (verdict réel Electron)
  let _dtSeq = 0;
  // Réachemine un envoi /print vers l'impression native. `body` a la même forme
  // que ce qui partait à l'agent : { printer, contentType, dataBase64, widthIn,
  // heightIn, copies, jobName }.
  const _dtPrint = async (body) => {
    const ct = String(body.contentType || '');
    const payload = {
      deviceName: body.printer || '',      // '' = imprimante par défaut du poste
      widthIn: body.widthIn, heightIn: body.heightIn,
      copies: body.copies || 1,
    };
    if (ct.indexOf('text/html') === 0) {
      try {
        const bin = atob(body.dataBase64 || '');
        const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
        payload.html = new TextDecoder().decode(bytes);   // le HTML est en base64 d'UTF-8
      } catch { payload.html = ''; }
    } else {
      payload.dataUrl = 'data:' + ct + ';base64,' + (body.dataBase64 || '');
      payload.mime = ct;
    }
    const jobId = 'dt_' + (++_dtSeq);
    let res;
    try { res = await window.sandrizaDesktop.printDocument(payload); }
    catch (e) { res = { ok: false, error: (e && e.message) || 'échec' }; }
    _dtVerdicts[jobId] = { state: res && res.ok ? 'ok' : 'failed', error: (res && res.error) || '' };
    if (!(res && res.ok)) {
      const _msg = 'Impression : ' + ((res && res.error) || 'échec') + '.';
      try { if (typeof Toast !== 'undefined') Toast.show(_msg, 'error', 8000); } catch {}
      // ⚠ ET UNE NOTIFICATION SYSTÈME. Une étiquette ou un bon de commande s'imprime
      // souvent pendant qu'on fait autre chose (l'imprimante est ailleurs) : une
      // bulle in-app passe alors inaperçue, et on croit l'impression faite. La
      // notification de la coquille sort de la fenêtre. Inerte au navigateur.
      try {
        const _D = window.sandrizaDesktop;
        if (_D && _D.isDesktop && _D.notify) {
          _D.notify({ title: 'Impression échouée', body: (res && res.error) || 'Le document n’a pas pu être imprimé.', section: 'imprimantes' });
        }
      } catch {}
    }
    return { ok: !!(res && res.ok), jobId, printer: body.printer || '', via: 'bureau', error: (res && res.error) || '' };
  };

  // ── Appels à l'agent ──────────────────────────────────────────────────────
  // Le jeton part dans un en-tête (jamais dans l'URL : pas de trace dans les
  // journaux). Cela déclenche un préflight CORS, que l'agent sait traiter — y
  // compris l'en-tête « Private Network Access » qu'exige Chrome pour qu'une page
  // en HTTPS puisse joindre 127.0.0.1.
  const _call = async (path, opts) => {
    opts = opts || {};
    let tok = getToken();
    // JETON MANQUANT OU PÉRIMÉ → un appariement, puis on recommence UNE fois.
    // Le cas devenu courant (2026-07-28) : le raccourci kiosque lance
    // l'application dans un profil Chrome DÉDIÉ (voir la section kiosque), et un
    // profil neuf a un localStorage vide — donc aucun jeton, alors que l'agent
    // est bel et bien installé sur le poste. Sans ce rattrapage, « Réduire »
    // répondait « programme d'impression pas encore installé » (signalé après la
    // mise à jour 1.2.4). /handshake ne remet le jeton qu'à une origine de la
    // liste blanche, c'est donc sûr — et ça ne se déclenche qu'à l'occasion d'un
    // appel réellement demandé, jamais tout seul au chargement.
    if (!tok && !opts._noPair) {
      if (await pair()) tok = getToken();
    }
    if (!tok) throw new Error('agent_no_token');
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), opts.timeout || 8000);
    try {
      const res = await fetch(BASE + path, {
        method: opts.method || 'GET',
        headers: Object.assign({ 'X-Print-Token': tok }, opts.body ? { 'Content-Type': 'application/json' } : {}),
        body: opts.body ? JSON.stringify(opts.body) : undefined,
        signal: ctl.signal,
        cache: 'no-store',
      });
      let json = null;
      try { json = await res.json(); } catch {}
      if (!res.ok) {
        const err = (json && json.error) ? json.error : ('HTTP ' + res.status);
        // Jeton périmé (agent réinstallé, ou jeton d'un autre poste hérité par un
        // cache) : on se ré-apparie une fois et on rejoue l'appel, plutôt que de
        // renvoyer une erreur que l'usager ne peut pas comprendre.
        if (err === 'bad_token' && !opts._noPair && await pair()) {
          clearTimeout(timer);
          return await _call(path, Object.assign({}, opts, { _noPair: true }));
        }
        throw new Error(err + ((json && json.detail) ? ' — ' + json.detail : ''));
      }
      return json;
    } catch (e) {
      if (e.name === 'AbortError') throw new Error('agent_timeout');
      // Un agent éteint donne un « Failed to fetch » : message parlant.
      if (String(e.message || '').indexOf('Failed to fetch') >= 0) throw new Error('agent_unreachable');
      throw e;
    } finally { clearTimeout(timer); }
  };

  // APPARIEMENT AUTOMATIQUE : l'usager n'a jamais de jeton à recopier. L'agent ne
  // remet son jeton qu'à une origine de sa liste blanche, et c'est le navigateur
  // qui l'impose (sans en-têtes CORS, une page d'un autre domaine ne peut pas lire
  // la réponse). Appelé tout seul dès qu'aucun jeton n'est connu sur ce poste.
  const pair = async () => {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 3500);
    try {
      const res = await fetch(BASE + '/handshake', { signal: ctl.signal, cache: 'no-store' });
      const j = await res.json();
      if (j && j.ok && j.token) { setToken(j.token); return true; }
    } catch {} finally { clearTimeout(timer); }
    return false;
  };

  // ── « OCCUPÉ » N'EST PAS « ABSENT » ───────────────────────────────────────
  // ⚠ LE PIÈGE QUI FAISAIT RÉINSTALLER L'AGENT À CHAQUE BORDEREAU (2026-07-29).
  // Symptôme exact signalé : « l'étiquette de transport sort, et juste après le
  // bordereau me dit que l'application n'est plus détectée ; je dois recoller la
  // commande d'installation dans PowerShell pour que ça reparte ».
  // L'agent est MONO-THREAD. Pendant qu'il compose un document (démarrage d'un
  // navigateur sans fenêtre : plusieurs secondes) ou qu'il confie une étiquette
  // PDF au lecteur du poste (PowerPDF/Acrobat : l'agent attend le passage de
  // relais, voir PDF_HANDOFF_WAIT_SEC dans l'agent), il NE RÉPOND À RIEN. Un
  // /ping tombé dans cette fenêtre expire — et l'ancien code traduisait cette
  // expiration par « agent injoignable », donc par « programme pas installé ».
  // C'était FAUX : l'agent tournait et venait d'imprimer. Le contournement de
  // l'utilisateur (relancer l'installation) ne « réparait » rien — il
  // REDÉMARRAIT l'agent, qui se trouvait donc libre au clic suivant.
  // On ATTEND donc que l'agent se libère au lieu de le déclarer mort.
  //   • agent_timeout    = il est là mais OCCUPÉ  → on réessaie longuement.
  //   • agent_unreachable = personne n'écoute (arrêté, ou en train de se
  //     relancer après une mise à jour) → quelques essais courts seulement, pour
  //     ne pas immobiliser l'usager devant un agent réellement absent.
  const BUSY_BUDGET_MS = 45000;
  const _pingPatient = async (o) => {
    o = o || {};
    const budget = (o.budgetMs == null) ? BUSY_BUDGET_MS : o.budgetMs;
    const perTry = o.perTry || 8000;
    const deadline = new Date().getTime() + budget;
    let attempt = 0, paired = 0, last = 'inconnu';
    for (;;) {
      attempt++;
      try { return { info: await _call('/ping', { timeout: perTry }) }; }
      catch (e) {
        last = e.message || 'inconnu';
        // Jeton à renouveler (agent réinstallé, profil de navigateur neuf) :
        // un appariement, puis on rejoue — mais jamais en boucle.
        if ((last === 'bad_token' || last === 'agent_no_token') && paired < 2 && await pair()) { paired++; continue; }
        const busy = (last === 'agent_timeout');
        if (!busy && attempt >= 3) return { error: last, busy: false };
        if (new Date().getTime() >= deadline) return { error: last, busy };
        await new Promise(r => setTimeout(r, busy ? 1500 : 900));
      }
    }
  };

  // ── Dernier état CONNU de l'agent sur ce poste ────────────────────────────
  // Retenu d'une session à l'autre (version de l'agent, résolution par
  // imprimante). Sert à ENVOYER QUAND MÊME un document quand l'agent est occupé
  // et ne peut pas répondre à /ping : sans cette mémoire, il faudrait attendre sa
  // réponse pour connaître sa version et le dpi — donc rester bloqué derrière lui.
  const INFO_KEY = 'elg_print_agent_info';
  const _infoRead = () => { try { return JSON.parse(localStorage.getItem(INFO_KEY)) || {}; } catch { return {}; } };
  const _rememberInfo = (info, printer, dpi) => {
    try {
      const m = _infoRead();
      if (info && info.version) m.version = String(info.version);
      if (printer && dpi > 0) { m.dpi = m.dpi || {}; m.dpi[printer] = dpi; }
      localStorage.setItem(INFO_KEY, JSON.stringify(m));
    } catch {}
  };
  const _rememberedInfo = (printer) => {
    const m = _infoRead();
    if (!m.version) return null;
    return { version: m.version, dpi: (m.dpi && m.dpi[printer] > 0) ? m.dpi[printer] : 0, remembered: true };
  };

  let _statusCache = null, _statusAt = 0;
  // opts : { budgetMs, perTry } — combien de temps on accepte d'attendre si
  // l'agent est OCCUPÉ. Les appels d'interface prennent le défaut ; le prévol
  // d'impression, lui, ne fait qu'un essai COURT (voir preflight).
  const status = async (force, opts) => {
    // Application de bureau : l'impression native est toujours « disponible » ;
    // on court-circuite tout contact avec l'agent (et donc les invites d'install /
    // de mise à jour, qui sont conditionnées à un agent absent ou périmé).
    if (DESKTOP) return { available: true, info: { version: AGENT_LATEST, desktop: true, host: 'Application de bureau', pdfHelper: true, htmlHelper: true } };
    const now = new Date().getTime();
    if (!force && _statusCache && (now - _statusAt) < 10000) return _statusCache;
    const r = await _pingPatient(opts);
    if (r.info) {
      _markGranted();
      // On retient la version dès QU'UN quelconque /ping réussit (page de
      // configuration, démarrage de l'application…), pas seulement au prévol :
      // c'est ce qui permet plus tard d'envoyer un document à un agent occupé
      // sans avoir à lui redemander sa version.
      _rememberInfo(r.info);
      _statusCache = { available: true, info: r.info }; _statusAt = now;
      return _statusCache;
    }
    // ON NE MET PAS UN ÉCHEC EN CACHE : sinon un agent simplement occupé restait
    // « absent » pendant 10 s pour tous les appels suivants, et le clic de
    // rattrapage de l'usager échouait lui aussi sans même retenter.
    _statusCache = null;
    return { available: false, error: r.error, busy: !!r.busy };
  };
  const listPrinters = async () => {
    // Application de bureau : imprimantes DU POSTE, directement d'Electron.
    if (DESKTOP) {
      try {
        const l = await window.sandrizaDesktop.listPrinters();
        return (l || []).map(p => ({ name: p.name, dpi: 0, default: !!p.isDefault }));
      } catch { return []; }
    }
    const j = await _call('/printers', { timeout: 6000 });
    return (j && j.printers) ? j.printers : [];
  };

  // Installe l'aide PDF (SumatraPDF portable) sur le poste, sans droits
  // administrateur : l'agent télécharge l'archive officielle, vérifie son
  // empreinte épinglée ET la signature de l'éditeur, puis dépose l'exécutable à
  // côté de lui. Adobe Acrobat ne peut PAS s'installer ainsi (son programme
  // d'installation exige une élévation) — en revanche, s'il est déjà présent, il
  // est détecté tout seul, comme Power PDF, Foxit ou Nitro.
  // Commande d'installation a COLLER : evite tout telechargement, donc tout
  // blocage antivirus / SmartScreen (un .cmd telecharge porte une marque de
  // provenance et n'est pas signable - le format batch ne le permet pas).
  // Gabarit (backticks) : la commande contient à la fois des guillemets doubles et
  // des apostrophes, donc aucun échappement à faire — et rien à casser.
  // ⚠ DownloadString ET NON `(iwr …).Content` : selon le type MIME renvoyé,
  // PowerShell 7 met un TABLEAU D'OCTETS dans `.Content`, et `iex` refuse alors la
  // commande (« Cannot convert 'System.Byte[]' to the type 'System.String' »).
  // Windows PowerShell 5.1 renvoyait une chaîne → le défaut ne se voyait pas sur
  // le poste de test et bloquait la mise à jour d'un autre poste (2026-07-28).
  // `DownloadString` renvoie TOUJOURS une chaîne, quel que soit le type MIME (donc
  // même derrière un proxy qui le réécrit) et fonctionne en 5.1 comme en 7.
  // TLS 1.2 forcé : certains postes ne l'activent pas par défaut.
  /* ⚠ (2026-10-22) L'AGENT D'IMPRESSION POWERSHELL EST RETIRÉ (ses scripts aussi, tools/print-agent/) : l'application
     Administration Sandriza imprime elle-même sur les imprimantes du poste (voir DESKTOP plus haut). Dans un navigateur,
     il n'y a donc plus rien à installer : la commande et l'installateur disent où imprimer, au lieu de mener à un 404. */
  const _AGENT_RETIRE = 'L’agent d’impression est retiré : pour imprimer sur les imprimantes du poste, utilisez l’application Administration Sandriza (elle imprime directement).';
  const INSTALL_CMD = '';
  const copyInstallCmd = async () => { Toast.show(_AGENT_RETIRE, 'info', 12000); return false; };

  // Reduire / fermer la fenetre de l'application. La REDUCTION n'est possible que
  // par l'agent : aucune API web ne sait reduire une fenetre (window.minimize()
  // n'existe pas). La fermeture passe d'abord par window.close(), qui fonctionne
  // dans une fenetre d'application installee, avec l'agent en repli.
  /* ⚠ PLUS AUCUN APPELANT DEPUIS LE 2026-08-04. Les boutons de fenêtre ont été
     déliés de l'agent (voir appQuit / appMinimize) : réduire et fermer ne passent
     plus par un programme local. La route /window de l'agent existe toujours côté
     poste ; on garde cette fonction comme point d'accès éventuel, mais elle n'est
     PLUS exportée — la remettre dans l'interface ramènerait la dépendance que
     l'utilisateur a explicitement demandé de couper. */
  const windowAction = async (action) => {
    const j = await _call('/window', { method: 'POST', body: { action }, timeout: 10000 });
    return j;
  };

  // Agit sur les options kiosque du raccourci de l'application :
  //   'on'     active le plein ecran sans cadre de navigateur ;
  //   'off'    remet le raccourci exactement comme Chrome le cree ;
  //   'status' consulte sans rien modifier.
  // Renvoie { ok, mode, shortcuts, changed, items:[{name,state,changed}] }.
  const applyKiosk = async (mode) => {
    const m = (mode === 'off' || mode === 'status') ? mode : 'on';
    return await _call('/kiosk', { method: 'POST', body: { mode: m }, timeout: 60000 });
  };
  // { total, on, items } — ou null si l'agent est absent / aucun raccourci trouve.
  // On compte au lieu de repondre oui/non : il y a plusieurs raccourcis (Bureau,
  // menu Demarrer, copie maitresse de Chrome) et ils peuvent diverger, par
  // exemple quand Chrome vient d'en recreer un.
  const kioskState = async () => {
    try {
      const r = await applyKiosk('status');
      if (!r || !r.items || !r.items.length) return null;
      return { total: r.items.length, on: r.items.filter(i => i && i.state === 'on').length, items: r.items };
    } catch { return null; }
  };

  const installPdfHelper = async () => {
    const j = await _call('/install-pdf-helper', { method: 'POST', body: {}, timeout: 180000 });
    _statusCache = null;   // forcer une relecture de /ping
    return j;
  };

  /* ══════════════════════════════════════════════════════════════════════════
     JOURNAL DES IMPRESSIONS — recense TOUT ce qui s'imprime dans le site
     ──────────────────────────────────────────────────────────────────────────
     Bons de commande, bordereaux de préparation, étiquettes d'expédition,
     codes-barres, objets promotionnels, factures, rapports fiscaux… qu'ils
     partent par l'AGENT (sans dialogue), par le NAVIGATEUR (window.print) ou en
     BLUETOOTH. Consultable dans Sécurité → Journaux → Impressions.

     POURQUOI ICI et pas dans un module admin : printagent.js est servi à tout le
     monde (même sur l'écran de connexion) et c'est déjà lui qui parle à
     l'imprimante — tout ce qui imprime le charge donc forcément. Un module
     réservé au personnel (mur du portail adm) serait `undefined` pour une partie
     des appelants et le journal aurait des trous.

     Persistance : clé de config Turso `print_log` (retirée du fetch_all public,
     écriture réservée au personnel), insérée UNE ENTRÉE À LA FOIS côté serveur
     (config_list_upsert) — le poste qui journalise n'a pas forcément la liste
     complète en cache, la réécrire en bloc effacerait l'historique des autres.
     Rétention : 30 JOURS, purge automatique à chaque lecture et à chaque ajout
     (même convention que les journaux d'accès, staff.js LOG_MAX_DAYS).
     ══════════════════════════════════════════════════════════════════════════ */
  const PLOG_KEY  = 'elg_print_log';
  const PLOG_TK   = 'print_log';
  const PLOG_DAYS = 30;
  const PLOG_MAX  = 2000;
  const PRINT_KINDS = {
    order:    'Bon de commande',
    slip:     'Bordereau de préparation',
    shipping: 'Étiquette d\'expédition',
    barcode:  'Étiquette code-barres',
    promo:    'Objet promotionnel',
    invoice:  'Facture',
    report:   'Rapport',
    test:     'Test d\'impression',
    autre:    'Autre document',
  };

  const _plogSave = (arr) => {
    try {
      if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) TursoDB.setLocalOnly(PLOG_KEY, JSON.stringify(arr));
      else localStorage.setItem(PLOG_KEY, JSON.stringify(arr));
    } catch (e) {}
  };
  const getPrintLog = () => {
    try {
      const raw = localStorage.getItem(PLOG_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(arr)) return [];
      const cut = Date.now() - PLOG_DAYS * 86400000;
      const keep = arr.filter(e => e && (+e.at || 0) > cut);
      if (keep.length !== arr.length) _plogSave(keep);   // purge automatique 30 j
      return keep;
    } catch (e) { return []; }
  };
  const purgePrintLog = () => { const n = getPrintLog().length; return n; };
  const printKindLabel = (k) => PRINT_KINDS[k] || PRINT_KINDS.autre;

  // Journalise une impression. `via` : 'agent' (sans dialogue) ou 'navigateur'
  // (window.print). Ne lève jamais : journaliser ne doit pas pouvoir faire
  // échouer une impression.
  // ⚠ `'bluetooth'` A EXISTÉ et n'est PLUS ÉCRIT depuis le 2026-08-21 (le
  // transport Web Bluetooth est parti, voir `etiquette.js`). Le filtre de
  // `staff.js` le garde EXPRÈS : la rétention est de 30 jours, donc des
  // impressions de juillet/août sont encore là et le retirer les rendrait
  // illisibles. Il s'éteindra de lui-même — ne pas le rebrancher.
  const logPrint = (e) => {
    try {
      e = e || {};
      let who = '';
      try {
        if (typeof Staff !== 'undefined' && Staff.getCurrentStaff) {
          const s = Staff.getCurrentStaff();
          who = (s && (s.email || s.username)) || '';
        }
      } catch (x) {}
      const entry = {
        // `id`/`at` peuvent être imposés : c'est ce qui permet de REPRENDRE un
        // ancien journal (migration) sans perdre l'horodatage ni créer de doublon.
        id: e.id || ('pr_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)),
        at: +e.at || Date.now(),
        kind: PRINT_KINDS[e.kind] ? e.kind : 'autre',
        label: String(e.label == null ? '' : e.label).slice(0, 140),
        qty: Math.max(0, parseInt(e.qty, 10) || 1),
        printer: String(e.printer || '').slice(0, 80),
        via: e.via || 'agent',
        size: String(e.size || '').slice(0, 40),
        dpi: parseInt(e.dpi, 10) || 0,
        ok: e.ok !== false,
        note: String(e.note || '').slice(0, 140),
        who: who.slice(0, 80),
        // POSTE d'où part l'impression : l'agent est installé sur PLUSIEURS
        // ordinateurs (remarque de l'utilisateur, 2026-07-28), et « qui » ne suffit
        // donc pas pour retrouver une étiquette. Le nom vient du dernier /ping déjà
        // en cache — aucun appel supplémentaire.
        // ⚠ ET S'IL N'Y A PAS D'AGENT, LA CASE RESTAIT VIDE (corrigé 2026-08-21).
        // Imprimer par le navigateur, ou par l'application, ne passe pas par
        // l'agent : le journal avait donc une colonne vide exactement là où elle
        // devait servir. La coquille connaît le nom du poste depuis toujours et le
        // pose sur `window.sandrizaDesktop.poste` — on l'utilise en REPLI.
        // ⚠ L'AGENT RESTE PRIORITAIRE, et l'ordre compte : c'est lui qui a
        // réellement imprimé, et son nom est celui de la machine où le papier est
        // sorti. Les deux coïncident sur un poste normal, mais pas si l'agent
        // d'un autre ordinateur est joint par le réseau.
        // Vide dans un navigateur ordinaire sans agent : personne à nommer.
        poste: (function () {
          try {
            var h = String((_statusCache && _statusCache.info && _statusCache.info.host) || '');
            if (!h && typeof window !== 'undefined' && window.sandrizaDesktop) h = String(window.sandrizaDesktop.poste || '');
            return h.slice(0, 40);
          } catch (x) { return ''; }
        })(),
      };
      if (typeof TursoDB !== 'undefined' && TursoDB.configListUpsert) {
        TursoDB.configListUpsert(PLOG_TK, entry, 'prepend').catch(() => {});
      }
      const arr = getPrintLog();
      arr.unshift(entry);
      _plogSave(arr.slice(0, PLOG_MAX));
      return entry;
    } catch (x) { return null; }
  };

  // ── Envoi d'un travail ────────────────────────────────────────────────────
  const _b64 = (dataUrlOrB64) => String(dataUrlOrB64 || '').replace(/^data:[^;]*;base64,/, '');

  // Enveloppe commune : tout envoi à l'agent est journalisé, succès comme échec.
  // L'appelant précise le TYPE de document via `opts.log = {kind, label, size}`
  // ; sans ça on retombe sur « Autre document » + le nom du travail, de sorte
  // qu'aucune impression ne passe sous le radar.
  const _sendAndLog = async (route, body, timeout, printer, opts, dflt) => {
    opts = opts || {};
    // Application de bureau : on imprime nativement au lieu d'envoyer à l'agent.
    // Journalisé (via:'bureau'), avec le verdict RÉEL — jamais un « ok » optimiste.
    if (DESKTOP && route === '/print') {
      const lg0 = opts.log || {};
      const base0 = {
        kind: lg0.kind || dflt || 'autre',
        label: lg0.label || opts.jobName || 'Impression',
        qty: lg0.qty != null ? lg0.qty : (parseInt(opts.copies, 10) || 1),
        printer, via: 'bureau', size: lg0.size || '', dpi: lg0.dpi || 0,
      };
      const r = await _dtPrint(body);
      logPrint(Object.assign({}, base0, { ok: r.ok, note: r.ok ? '' : (r.error || 'Échec') }));
      return r;   // { ok, jobId, ... } — l'appelant lira le verdict via jobResult
    }
    const lg = opts.log || {};
    const base = {
      kind: lg.kind || dflt || 'autre',
      label: lg.label || opts.jobName || 'Impression',
      qty: lg.qty != null ? lg.qty : (parseInt(opts.copies, 10) || 1),
      printer, via: 'agent', size: lg.size || '', dpi: lg.dpi || 0,
    };
    try {
      const r = await _call(route, { method: 'POST', timeout, body });
      logPrint(Object.assign({}, base, { ok: true }));
      return r;
    } catch (err) {
      logPrint(Object.assign({}, base, { ok: false, note: (err && err.message) || 'Échec' }));
      throw err;
    }
  };

  const printPng = (printer, dataUrl, opts) => {
    opts = opts || {};
    const copies = Math.max(1, parseInt(opts.copies, 10) || 1);
    return _sendAndLog('/print', {
      printer, contentType: 'image/png', dataBase64: _b64(dataUrl),
      widthIn: opts.widthIn || 2, heightIn: opts.heightIn || 1,
      copies, jobName: opts.jobName || 'SANDRIZA',
    }, 45000, printer, opts, 'barcode');
  };
  const printPdf = (printer, dataUrlOrB64, opts) => {
    opts = opts || {};
    return _sendAndLog('/print', {
      printer, contentType: 'application/pdf', dataBase64: _b64(dataUrlOrB64),
      copies: Math.max(1, parseInt(opts.copies, 10) || 1),
      jobName: opts.jobName || 'SANDRIZA',
    }, 90000, printer, opts, 'shipping');
  };

  // ══════════════════════════════════════════════════════════════════════════
  //  BOUTONS DE FENÊTRE (Réduire / Quitter) ET MODE KIOSQUE
  // ──────────────────────────────────────────────────────────────────────────
  //  ⚠ POURQUOI CE CODE VIT ICI ET NON DANS admin.js — NE PAS L'Y REMETTRE.
  //  Sur adm.sandriza.com, `admin.js` n'est servi qu'aux sessions personnel
  //  ACTIVES : le mur du portail (.htaccess → adm-asset.php) renvoie **403** à
  //  tout le reste. Or l'écran de CONNEXION, lui, n'a pas encore de session —
  //  donc `Admin` y est tout simplement **undefined**. Conséquences constatées
  //  le 2026-07-27 : aucun bouton Réduire/Quitter sur l'écran de connexion, et
  //  l'écouteur « appinstalled » jamais posé, donc le mode kiosque jamais
  //  appliqué à l'installation de l'application (le raccourci restait sur
  //  `chrome_proxy.exe --profile-directory=Default --app-id=…`, sans options).
  //  ⚠ Un serveur local `php -S` NE REPRODUIT PAS ce mur (pas de .htaccess) :
  //  un banc d'essai local voit `Admin` et ne détecte donc jamais le problème.
  //  printagent.js est servi à tout le monde (200) ET c'est déjà lui qui parle à
  //  l'agent pour le mode kiosque : c'est sa place naturelle.
  //  ⚠ LES BOUTONS DE FENÊTRE N'HABITENT PLUS ICI (2026-08-04) : ils vivent dans
  //  app.js (App.initWindowControls / App.appQuit). Demande de l'utilisateur —
  //  fermer une fenêtre n'a aucun rapport avec l'impression. Ne pas les ramener.
  // ══════════════════════════════════════════════════════════════════════════
  const _T = (msg, kind, ms) => { try { if (typeof Toast !== 'undefined') Toast.show(msg, kind, ms); } catch {} };

  // Version minimale de l'agent qui expose /window et /kiosk. En deçà, l'agent
  // répond 404 — un message technique incompréhensible pour l'usager.
  const WINDOW_MIN_VERSION = '1.1.0';

  // Pourquoi ce diagnostic : « agent_unreachable » ne veut rien dire pour
  // l'usager, et l'ancien message renvoyait vers Configuration → Imprimantes…
  // une page inaccessible tant qu'on n'est pas connecté, alors que ces boutons
  // s'affichent justement SUR l'écran de connexion. On explique donc l'état réel
  // et on donne la commande à coller, ici même.
  const _diagnose = async () => {
    const st = await status(true);
    if (!st.available) {
      return {
        ok: false,
        titre: 'Programme SANDRIZA de cet ordinateur : aucune réponse',
        texte: 'Réduire ou fermer la fenêtre exige un programme installé sur <strong>cet ordinateur</strong> : aucune page web ne peut agir sur sa propre fenêtre. Ce programme ne répond pas — il n\'est pas démarré, ou pas encore installé ici.',
        aide: 'Collez la commande ci-dessous (touche <kbd>Windows</kbd>+<kbd>R</kbd>, <kbd>Ctrl</kbd>+<kbd>V</kbd>, <kbd>Entrée</kbd>) : elle installe ou remet en marche le programme, et l\'inscrit au démarrage de la session.',
      };
    }
    const v = (st.info && st.info.version) || '?';
    if (!_atLeast(v, WINDOW_MIN_VERSION)) {
      return {
        ok: false,
        titre: 'Programme SANDRIZA trop ancien (version ' + _esc(v) + ')',
        texte: 'La version installée sur ce poste ne sait pas encore agir sur la fenêtre ni appliquer le mode kiosque : ces fonctions sont arrivées avec la version ' + WINDOW_MIN_VERSION + '.',
        aide: 'Collez la commande ci-dessous (<kbd>Windows</kbd>+<kbd>R</kbd>, <kbd>Ctrl</kbd>+<kbd>V</kbd>, <kbd>Entrée</kbd>) : la nouvelle version remplace l\'ancienne toute seule.',
      };
    }
    return { ok: true, version: v };
  };

  const _showAgentHelp = (d, detail) => {
    const cmd = _esc(INSTALL_CMD);
    const corps = '<div style="padding:0.2rem 0">'
      + '<p style="margin:0 0 0.9rem;font-size:0.9rem;line-height:1.6">' + d.texte + '</p>'
      + '<p style="margin:0 0 0.7rem;font-size:0.88rem;line-height:1.6">' + d.aide + '</p>'
      + '<textarea readonly rows="3" onclick="this.select()" style="width:100%;box-sizing:border-box;font-family:monospace;font-size:0.72rem;padding:0.5rem;border-radius:6px">' + cmd + '</textarea>'
      + (detail ? '<p style="margin:0.7rem 0 0;font-size:0.75rem;opacity:0.7">Détail technique : ' + _esc(detail) + '</p>' : '')
      + '</div>';
    try {
      openModal('<div class="modal-header"><h3>' + d.titre + '</h3><button class="modal-close" onclick="closeModal()">&times;</button></div>'
        + '<div class="modal-body">' + corps + '</div>'
        + '<div class="modal-footer">'
        + '<button class="btn btn-ghost" onclick="closeModal()">Fermer</button>'
        + '<button class="btn btn-secondary" onclick="PrintAgent.copyInstallCmd()">📋 Copier la commande</button>'
        + '<button class="btn btn-primary" onclick="closeModal();PrintAgent.applyKiosk(true)">Réessayer</button>'
        + '</div>');
    } catch {
      _T(d.titre + ' — ' + String(d.texte).replace(/<[^>]+>/g, ''), 'error', 15000);
    }
  };

  // Jeton présent, ou obtenu à l'instant par appariement. Appelé UNIQUEMENT depuis
  // une action de l'usager (clic sur Réduire / Quitter) : c'est ce qui distingue
  // ce contact légitime des sondages automatiques retirés le 2026-07-28.
  //
  // ⚠ CE N'EST PAS UN DÉTAIL : le raccourci kiosque ouvre l'application dans un
  // profil Chrome DÉDIÉ, dont le localStorage est vide. Sans cet appariement à la
  // demande, tout bouton passant par l'agent croit qu'il n'est « pas installé »
  // alors qu'il tourne parfaitement (régression constatée juste après le passage
  // au profil isolé). L'appariement coûte un seul aller-retour vers /handshake.
  const _ensureToken = async () => {
    if (getToken()) return true;
    try { return await pair(); } catch (e) { return false; }
  };

  // ── Mode kiosque du raccourci de l'application installée ──────────────────
  // Une page web ne peut PAS fixer les options de lancement de son propre
  // raccourci : Chrome le crée avec seulement --profile-directory et --app-id,
  // et le fait pointer sur chrome_proxy.exe, qui IGNORE les options. Seul un
  // programme du poste peut le réécrire → route /kiosk de l'agent.
  // Le raccourci n'existe qu'APRÈS l'installation de l'application, alors que
  // l'agent est installé AVANT : d'où l'accrochage à « appinstalled », seul
  // instant où il est certain d'exister.
  const KIOSK_DONE_KEY = 'elg_kiosk_applied';   // par ORDINATEUR, jamais en BD
  const markKioskApplied = () => { try { localStorage.setItem(KIOSK_DONE_KEY, '1'); } catch {} };
  let _kioskBound = false;

  const applyKioskNow = async (announce) => {
    try {
      // Un agent antérieur à 1.1.0 n'a pas la route /kiosk et répond 404 : c'est
      // exactement ce qui a fait échouer le mode kiosque en silence (agent 1.0.0
      // resté en place sur le poste). On le dit clairement plutôt que d'afficher
      // « HTTP 404 ».
      const d = await _diagnose();
      if (!d.ok) { if (announce) _showAgentHelp(d); return false; }
      const r = await applyKiosk();
      const ok = !!(r && r.shortcuts);
      if (ok) markKioskApplied();
      if (announce) {
        _T(ok
          ? 'Mode kiosque activé pour l\'application. Fermez puis rouvrez-la pour en profiter (plein écran, sans cadre de navigateur).'
          : 'Application installée, mais le mode kiosque n\'a pas pu être appliqué : aucun raccourci trouvé. Réessayez depuis Configuration → Imprimantes → « Réappliquer le mode kiosque ».',
          ok ? 'success' : 'warning', 14000);
      }
      return ok;
    } catch (e) {
      if (announce) _T('Mode kiosque non appliqué : ' + (e.message || e) + '. Le programme d\'impression doit être installé sur ce poste (Configuration → Imprimantes).', 'warning', 14000);
      return false;
    }
  };

  // ⚠ PLUS AUCUN CONTACT AUTOMATIQUE AVEC L'AGENT (demande utilisateur, 2026-07-28).
  // Cette fonction appliquait le mode kiosque toute seule : (1) à l'instant de
  // l'installation de l'application (écouteur « appinstalled »), et (2) par un
  // « filet » différé au chargement. Les deux sondaient l'agent — donc chaque
  // fois faisaient surgir la demande d'« accès au réseau local » de Chrome ET la
  // fenêtre « programme d'impression non démarré », SANS que l'usager ait rien
  // demandé, y compris DÈS LA PREMIÈRE OUVERTURE, sur l'écran de connexion, avant
  // toute session. C'est exactement ce qu'on ne veut plus.
  //
  // Le mode kiosque s'applique désormais UNIQUEMENT à la main, depuis
  // Configuration → Imprimantes (bouton « Appliquer le mode kiosque » → _paKiosk).
  // On conserve la fonction (appelée par la page de configuration) mais elle ne
  // sonde, n'apparie et n'écoute plus rien.
  const initKioskWatch = () => {
    if (_kioskBound) return;
    _kioskBound = true;
  };

  // ── Documents HTML (bon de commande, bordereau…) ──────────────────────────
  // POURQUOI PASSER PAR L'AGENT : ces documents sortaient jusqu'ici par
  // window.print(), qui n'imprime QUE sur l'imprimante par défaut du système —
  // en mode kiosque, impossible de viser l'imprimante d'expédition, et le
  // dialogue apparaît (ou pas) selon les réglages. L'agent, lui, compose le
  // document avec le navigateur du poste en mode « sans fenêtre » puis
  // l'imprime en silence, à la taille physique exacte, sur l'imprimante NOMMÉE.
  // Aucune aide PDF n'est nécessaire (contrairement aux étiquettes des
  // transporteurs) : le document est rasterisé puis imprimé par GDI.
  // Version minimale de l'agent qui sait composer un document HTML (route /print
  // avec contentType text/html). En deçà, on retombe sur le navigateur.
  const HTML_MIN_VERSION = '1.2.0';
  // Dernière version publiée (celle que sert le site). ⚠ À BUMPER EN MÊME TEMPS
  // que $AGENT_VERSION dans tools/print-agent/sandriza-print-agent.ps1 : c'est
  // cette comparaison qui fait apparaître le bouton « Mettre à jour ».
  const AGENT_LATEST = '1.4.0';
  // Version qui sait rendre le VERDICT d'un travail (route /jobs). En deçà, on ne
  // peut savoir que « l'agent a accepté le travail » — jamais s'il a abouti.
  const JOBS_MIN_VERSION = '1.3.9';
  // Version qui rend AUSSI le verdict des étiquettes PDF, et qui distingue un
  // lecteur PDF « non vérifiable » (Power PDF, Acrobat…) de SumatraPDF, dont le
  // code de sortie est fiable. Voir Reap-PdfViewers dans l'agent.
  const PDF_VERDICT_MIN_VERSION = '1.4.0';

  // ── VERDICT D'IMPRESSION ──────────────────────────────────────────────────
  // POURQUOI CETTE ROUTE EXISTE. L'agent est non bloquant : il confie composition
  // et impression à un processus ENFANT et répond « ok » au bout de 2 s. Jusqu'ici
  // le site prenait ce « ok » pour une impression sortie — et faisait avancer le
  // statut de la commande dessus. Quand l'enfant échouait ensuite (aucun
  // navigateur pour composer, pilote qui refuse, imprimante hors portée), on
  // voyait une bulle VERTE, un statut qui avance… et rien qui sort. Le seul
  // témoignage était le journal de l'agent, sur le poste.
  // `jobResult` attend le verdict RÉEL, avec un budget court : l'appelant décide
  // quoi faire de « toujours en cours » (voir _printOrderDocs dans admin.js).
  // Renvoie { state: 'ok' | 'failed' | 'running' | 'unknown', error, unsupported }.
  const jobResult = async (jobId, budgetMs) => {
    if (!jobId) return { state: 'unknown' };
    // Application de bureau : le verdict est connu dès l'impression (rappel de
    // print()), pas besoin d'interroger un agent.
    if (DESKTOP) return _dtVerdicts[jobId] || { state: 'unknown' };
    const known = _infoRead();
    if (known && known.version && !_atLeast(known.version, JOBS_MIN_VERSION)) {
      return { state: 'unknown', unsupported: true };
    }
    const t0 = Date.now();
    const budget = budgetMs || 12000;
    let vu = null;
    while (Date.now() - t0 < budget) {
      try {
        const r = await _call('/jobs?id=' + encodeURIComponent(jobId), { method: 'GET', timeout: 5000 });
        const j = (r && r.jobs && r.jobs[0]) || null;
        if (j) {
          vu = j;
          if (j.state === 'ok' || j.state === 'failed') return { state: j.state, error: j.error || '' };
        }
      } catch (e) {
        // Agent occupé (il compose) ou route inconnue (agent plus ancien) : on ne
        // conclut RIEN d'un échec de lecture, on réessaie dans le budget imparti.
        // ⚠ L'agent répond `{"error":"unknown_route"}` sur une route qu'il ne
        // connaît pas, et _call remonte CE libellé — pas « HTTP 404 ».
        const m = String((e && e.message) || '');
        if (m.indexOf('unknown_route') >= 0 || m.indexOf('404') >= 0) return { state: 'unknown', unsupported: true };
      }
      await new Promise(r => setTimeout(r, 900));
    }
    return { state: vu ? 'running' : 'unknown' };
  };

  // Met à jour l'agent depuis le site, sans rien à coller. L'agent télécharge
  // lui-même depuis une URL CODÉE EN DUR chez lui (jamais fournie par la page) et
  // se relance ; la nouvelle instance remplace l'ancienne.
  const updateAgent = async () => {
    const r = await _call('/update', { method: 'POST', body: {}, timeout: 120000 });
    // L'agent se relance : on laisse le temps au nouveau de prendre le port, puis
    // on repart d'un état de santé frais.
    await new Promise(res => setTimeout(res, 6000));
    _statusCache = null;
    return r;
  };
  const _atLeast = (have, want) => {
    const a = String(have || '0').split('.').map(n => parseInt(n, 10) || 0);
    const b = String(want || '0').split('.').map(n => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const x = a[i] || 0, y = b[i] || 0;
      if (x !== y) return x > y;
    }
    return true;
  };

  const _b64utf8 = (str) => {
    const bytes = new TextEncoder().encode(String(str == null ? '' : str));
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  };

  const printHtml = (printer, html, opts) => {
    opts = opts || {};
    return _sendAndLog('/print', {
      printer, contentType: 'text/html', dataBase64: _b64utf8(html),
      widthIn: opts.widthIn || 4, heightIn: opts.heightIn || 6,
      dpi: Math.max(0, parseInt(opts.dpi, 10) || 0),
      copies: Math.max(1, parseInt(opts.copies, 10) || 1),
      jobName: opts.jobName || 'SANDRIZA',
      // 5 min et non 2 : le travail peut légitimement FAIRE LA FILE derrière un
      // autre (typiquement l'étiquette d'expédition qui part sur une imprimante
      // Bluetooth, plusieurs dizaines de secondes), auxquelles s'ajoutent la
      // composition du document et son propre transfert. À 2 min, le document
      // échouait sur « agent_timeout » alors qu'il allait sortir.
    }, 300000, printer, opts, 'order');
  };

  // Résolution native de l'imprimante (pour composer le document au bon nombre
  // de points, sans redimensionnement). 0 = l'agent décidera (203 dpi par défaut).
  const _dpiOf = async (printer) => {
    try {
      const list = await listPrinters();
      const p = list.find(x => x && x.name === printer);
      if (p && p.dpi > 0) return p.dpi;
    } catch {}
    return 0;
  };

  // Imprime un document HTML complet sur l'imprimante d'un usage (par défaut
  // « expédition », le format 4×6 des bons et bordereaux).
  // Renvoie le NOM de l'imprimante utilisée, ou null si l'agent n'a pas pu
  // prendre le relais — l'appelant retombe alors sur window.print().
  // Identifiant du DERNIER travail confié à l'agent. Lu immédiatement après
  // printDoc : `_printOrderDocs` envoie ses pages l'une APRÈS l'autre (jamais en
  // parallèle) et `_orderDocBusy` interdit deux impressions simultanées, donc il
  // n'y a pas d'ambiguïté possible.
  let _lastJobId = null;
  const lastJobId = () => _lastJobId;

  const printDoc = async (html, opts) => {
    opts = opts || {};
    const kind = KINDS[opts.kind] ? opts.kind : 'shipping';
    const printer = opts.printer || printerFor(kind);
    if (!printer) return null;
    // ⚠ NE PAS REFAIRE DE /ping QUAND L'APPELANT VIENT D'EN FAIRE UN.
    // `_printOrderDoc` exécute un prévol (status forcé) juste avant : il nous
    // passe alors `opts.info`. L'aller-retour supplémentaire qui se trouvait ici
    // tombait précisément au pire moment — l'agent est MONO-THREAD et sortait
    // d'un travail d'impression — et son échec était traduit en « programme
    // d'impression pas installé », alors que l'agent tournait et répondait.
    let info = opts.info;
    if (!info) {
      const st = await status();
      if (!st.available) throw new Error('agent injoignable' + (st.error ? ' (' + st.error + ')' : ''));
      info = st.info || {};
    }
    // L'impression de documents HTML est arrivée avec l'agent 1.2.0. Un agent plus
    // ancien traiterait les octets comme une image et échouerait avec une erreur
    // obscure : on lève un message explicite plutôt que de renvoyer un `null` que
    // l'appelant ne saurait pas interpréter.
    /* ⚠⚠ DANS L'APPLICATION, IL N'Y A PAS D'AGENT — donc pas de version (2026-10-19). Le prévol du
       mode bureau rend { desktop:true } sans `version` : ce garde lisait « 0 », jugeait l'agent
       « trop ancien » et LEVAIT. Le bon de commande et le bordereau (les seuls documents HTML)
       échouaient donc TOUJOURS dans l'application — « L'impression a échoué » — pendant que les
       étiquettes de code-barres, qui ne passent pas par ici, sortaient très bien. L'impression
       native (webContents.print) sait imprimer du HTML : aucune version à exiger. */
    if (!(DESKTOP || (info && info.desktop)) && !_atLeast(info.version || '0', HTML_MIN_VERSION)) {
      throw new Error('programme d\'impression trop ancien (version ' + (info.version || 'inconnue')
        + ', minimum ' + HTML_MIN_VERSION + ') — mettez-le à jour depuis Configuration → Imprimantes');
    }
    const sz = sizeFor(kind);
    const widthIn  = opts.widthIn  || sz.widthIn;
    const heightIn = opts.heightIn || sz.heightIn;
    // ⚠ `!= null` et non `||` : une marge de 0 demandée expressément par
    // l'appelant doit être respectée, et `0 || x` aurait rendu `x`.
    const margesPo = (opts.margesPo != null) ? parseFloat(opts.margesPo) : sz.margesPo;
    const _res = await printHtml(printer, _docShell(html, margesPo), {
      // dpi déjà relevé par le prévol quand il y en a un : sinon seulement, on
      // interroge l'agent (un /printers de plus).
      // ⚠ JAMAIS de /printers quand le travail est mis en FILE derrière un autre
      // (opts.queued) : l'agent est occupé, l'aller-retour expirerait, et pire,
      // /printers ouvre le pilote de chaque imprimante — exactement ce qui bloque
      // quand une thermique Bluetooth est en train de recevoir. dpi = 0 laisse
      // l'agent choisir 203 ppp, la valeur des rubans thermiques courants.
      widthIn, heightIn,
      dpi: (info && info.dpi > 0) ? info.dpi : (opts.queued ? 0 : await _dpiOf(printer)),
      copies: opts.copies, jobName: opts.jobName || 'Document SANDRIZA',
      // Type de document pour le journal : l'appelant le précise (bon de
      // commande, bordereau…), sinon on déduit de l'usage d'imprimante.
      log: opts.log || { kind: kind === 'shipping' ? 'order' : 'barcode', label: opts.jobName || 'Document', size: widthIn + ' × ' + heightIn + ' po' },
    });
    // `jobId` (agent 1.3.9+) identifie le travail : l'appelant s'en sert pour
    // demander le VERDICT réel (voir jobResult). Absent sur un agent plus ancien.
    _lastJobId = (_res && _res.jobId) || null;
    return printer;
  };

  // Le document est composé hors écran, en média ÉCRAN (pas « print ») : les
  // règles @page et @media print du gabarit ne s'appliquent donc pas. On neutralise
  // ici les marges/centrages prévus pour l'aperçu navigateur, sinon le document
  // déborde de l'étiquette et se retrouve rogné.
  // ⚠ LE REMPLISSAGE DU CORPS EST LA MARGE, ET C'EST VOULU. Voir la note de
  // `KINDS` : `marginType: 'none'` côté coquille fait ignorer les marges `@page`,
  // donc la seule marge qui existe réellement est celle qu'on dessine. On force
  // aussi `@page{margin:0}` pour qu'aucune marge de pilote ne s'y ajoute : sinon
  // la même page sortirait différemment d'une imprimante à l'autre.
  // Sans marge demandée (étiquettes), on garde la remise à zéro d'origine : une
  // étiquette s'imprime bord à bord.
  const _docShell = (html, margesPo) => {
    const m = parseFloat(margesPo) > 0 ? parseFloat(margesPo) : 0;
    const corps = m > 0
      ? 'html{margin:0!important;padding:0!important;background:#fff!important}'
        + 'body{margin:0!important;padding:' + m + 'in!important;box-sizing:border-box!important;background:#fff!important}'
      : 'html,body{margin:0!important;padding:0!important;background:#fff!important}';
    const patch = '<style>@page{margin:0}' + corps + '.slip,.label{margin:0!important}</style>';
    const s = String(html || '');
    return s.indexOf('</head>') >= 0 ? s.replace('</head>', patch + '</head>') : (patch + s);
  };

  // ── Sélection d'imprimante (fenêtre) ──────────────────────────────────────
  // Ouverte automatiquement quand un usage n'a pas encore d'imprimante, et
  // réouvrable à volonté depuis Configuration → Imprimantes pour SUBSTITUER
  // l'imprimante d'un usage.
  let _pendingResolve = null;
  let _showAllPrinters = false;   // masquer les imprimantes virtuelles par defaut

  const _esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

  const chooseWindow = async (kind, resolve) => {
    _pendingResolve = resolve || null;
    const k = KINDS[kind] ? kind : 'barcode';
    const st = await status(true);
    let body;
    if (!st.available) {
      // Aucune manipulation technique demandée : un fichier, un double-clic.
      // L'appariement (jeton) se fait ensuite tout seul.
      body = `<div style="padding:0.4rem 0">
        <p style="margin:0 0 1rem;font-size:0.9rem">Pour imprimer directement sur les imprimantes de <strong>cet ordinateur</strong>, il faut y installer le petit programme d'impression SANDRIZA. <strong>Une seule fois par ordinateur</strong>, en trois clics :</p>
        <ol style="margin:0 0 1rem 1.15rem;padding:0;font-size:0.9rem;line-height:1.9">
          <li>Cliquez sur <strong>Télécharger l'installateur</strong> ci-dessous.</li>
          <li>Dans vos téléchargements, <strong>double-cliquez</strong> le fichier <code>installer-impression-sandriza.cmd</code>. Une fenêtre noire apparaît une seconde puis se ferme toute seule — c'est normal, il n'y a aucune touche à presser.</li>
          <li>Revenez ici et cliquez <strong>J'ai installé — réessayer</strong>.</li>
        </ol>
        <div style="padding:0.7rem 0.9rem;border:1px solid var(--c-border);border-radius:8px;font-size:0.82rem;color:var(--c-text-muted);line-height:1.6">
          Aucun droit administrateur n'est nécessaire, et le programme se relancera tout seul à chaque ouverture de session.<br>
          • Un fichier téléchargé <strong>ne peut jamais s'exécuter tout seul</strong> : c'est une protection du navigateur, aucun site ne peut la contourner — le double-clic est donc inévitable.<br>
          • Windows peut afficher un avertissement « fichier téléchargé » : choisissez <em>Informations complémentaires</em> puis <em>Exécuter quand même</em>.<br>
          • Chrome peut demander l'autorisation d'accéder à votre ordinateur : <strong>acceptez</strong>, c'est ce qui permet d'atteindre vos imprimantes.
        </div>
      </div>`;
      openModal(`<div class="modal-header"><h3>🖨 Imprimante — ${_esc(KINDS[k].label)}</h3><button class="modal-close" onclick="PrintAgent._cancel()">✕</button></div>
        <div class="modal-body">${body}</div>
        <div class="modal-footer">
          <button class="btn btn-ghost" onclick="PrintAgent._cancel()">Plus tard</button>
          <button class="btn btn-secondary" onclick="PrintAgent.downloadInstaller()">⬇ Télécharger l'installateur</button>
          <button class="btn btn-primary" onclick="PrintAgent._retry('${k}')">J'ai installé — réessayer</button>
        </div>`);
      return;
    }
    let all = [];
    try { all = await listPrinters(); } catch {}
    // Les imprimantes VIRTUELLES (vers un PDF, XPS, OneNote, fax…) n'ont aucun
    // sens pour des étiquettes : masquées par défaut. Jamais supprimées pour
    // autant — un lien les réaffiche, au cas où l'une d'elles serait en réalité
    // une vraie imprimante mal identifiée.
    const virtuals = all.filter(p => p && p.virtual);
    const printers = _showAllPrinters ? all : all.filter(p => !(p && p.virtual));
    const current = printerFor(k);
    const sz = sizeFor(k);
    const rows = printers.length ? printers.map(p => `
      <label style="display:flex;align-items:center;gap:0.6rem;padding:0.55rem 0.7rem;border:1px solid var(--c-border);border-radius:8px;margin-bottom:0.4rem;cursor:pointer">
        <input type="radio" name="pa-printer" value="${_esc(p.name)}"${(current === p.name || (!current && p.isDefault)) ? ' checked' : ''}>
        <span style="flex:1;min-width:0">
          <span style="font-weight:600">${_esc(p.name)}</span>
          ${p.isDefault ? '<span class="badge badge-default" style="margin-left:0.4rem;font-size:0.62rem">par défaut</span>' : ''}
          <span style="display:block;font-size:0.74rem;color:var(--c-text-muted)">${_esc(p.driver || '')}${p.port ? ' · ' + _esc(p.port) : ''}</span>
        </span>
      </label>`).join('')
      : (virtuals.length
          ? '<p style="color:var(--c-text-muted)">Aucune imprimante <em>physique</em> détectée sur ce poste — seules des imprimantes virtuelles (PDF, fax…) sont installées.</p>'
          : '<p style="color:var(--c-text-muted)">Aucune imprimante détectée sur ce poste.</p>');
    const toggle = virtuals.length
      ? `<div style="margin-top:0.2rem"><button class="btn btn-ghost btn-sm" style="font-size:0.76rem;padding:0.2rem 0.5rem" onclick="PrintAgent._toggleAll('${k}')">${_showAllPrinters
          ? '▴ Masquer les ' + virtuals.length + ' imprimante(s) virtuelle(s) (PDF, fax…)'
          : '▾ Afficher aussi les ' + virtuals.length + ' imprimante(s) virtuelle(s) (PDF, fax…)'}</button></div>`
      : '';
    openModal(`<div class="modal-header"><h3>🖨 Imprimante — ${_esc(KINDS[k].label)}</h3><button class="modal-close" onclick="PrintAgent._cancel()">✕</button></div>
      <div class="modal-body">
        <p style="margin:0 0 0.9rem;font-size:0.88rem;color:var(--c-text-muted)">
          Choisissez l'imprimante à utiliser pour <strong>${_esc(KINDS[k].label)}</strong> sur ce poste
          (<em>${_esc(st.info.host || '')}</em>). Le choix est enregistré dans votre profil, en base — il vous suit d'un ordinateur à l'autre et s'applique même en mode kiosque.
        </p>
        ${rows}
        ${toggle}
        <div style="display:flex;gap:0.6rem;align-items:flex-end;margin-top:0.9rem;flex-wrap:wrap">
          <div><label class="form-label" style="font-size:0.72rem">Largeur (po)</label><input id="pa-w" class="form-control" style="width:7rem" type="number" step="0.1" min="0.5" value="${sz.widthIn}"></div>
          <div><label class="form-label" style="font-size:0.72rem">Hauteur (po)</label><input id="pa-h" class="form-control" style="width:7rem" type="number" step="0.1" min="0.5" value="${sz.heightIn}"></div>
          <div style="font-size:0.76rem;color:var(--c-text-muted);flex:1;min-width:12rem">Format physique de l'étiquette. L'agent force ce format et des marges nulles, donc le rendu ne dépend pas des réglages du pilote.</div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-ghost" onclick="PrintAgent._cancel()">Annuler</button>
        <button class="btn btn-primary" onclick="PrintAgent._saveChoice('${k}')">Enregistrer</button>
      </div>`);
  };

  // Bascule « afficher aussi les virtuelles » : on re-rend la fenetre en gardant
  // la promesse en cours (donc le bouton Enregistrer resout toujours l'appelant).
  const _toggleAll = (kind) => { _showAllPrinters = !_showAllPrinters; chooseWindow(kind, _pendingResolve); };

  const _cancel = () => {
    const r = _pendingResolve; _pendingResolve = null;
    try { closeModal(); } catch {}
    if (r) r(null);
  };
  // Téléchargement de l'installateur : un seul fichier, servi par le site lui-même.
  const downloadInstaller = () => { Toast.show(_AGENT_RETIRE, 'info', 12000); };

  const _retry = async (kind) => {
    setToken('');                    // force un nouvel appariement automatique
    const st = await status(true);
    if (!st.available) {
      Toast.show('Le programme d\'impression ne répond pas : avez-vous lancé le fichier téléchargé ?', 'error', 11000);
      return;
    }
    Toast.show('Imprimantes de « ' + (st.info.host || 'ce poste') + ' » détectées.', 'success');
    chooseWindow(kind, _pendingResolve);
  };
  const _saveChoice = (kind) => {
    const sel = document.querySelector('input[name="pa-printer"]:checked');
    if (!sel) { Toast.show('Choisissez une imprimante.', 'warning'); return; }
    const w = parseFloat((document.getElementById('pa-w') || {}).value);
    const h = parseFloat((document.getElementById('pa-h') || {}).value);
    const patch = {};
    patch[kind] = sel.value;
    if (w > 0) patch[kind + 'W'] = w;
    if (h > 0) patch[kind + 'H'] = h;
    const ok = saveCfg(patch);
    const r = _pendingResolve; _pendingResolve = null;
    try { closeModal(); } catch {}
    Toast.show(ok ? '🖨 ' + sel.value + ' enregistrée.'
                  : '⚠ Imprimante retenue pour cette session seulement (profil injoignable).',
               ok ? 'success' : 'error', ok ? 3500 : 11000);
    if (r) r(sel.value);
  };

  // TOUJOURS ouvrir la fenêtre de sélection — c'est ce que fait le bouton
  // « Choisir / ↔ Substituer » de la configuration. Ne pas utiliser
  // ensurePrinter() pour ça : celui-ci renvoie l'imprimante déjà enregistrée
  // sans rien afficher, donc « Substituer » n'aurait aucun effet visible.
  const pickPrinter = (kind) => new Promise(res => { chooseWindow(kind, res); });

  // Renvoie le nom de l'imprimante pour cet usage, en ouvrant la fenêtre de
  // sélection si nécessaire. `null` si l'usager annule ou si l'agent manque.
  const ensurePrinter = async (kind) => {
    const existing = printerFor(kind);
    const st = await status();
    if (!st.available) return null;
    if (existing) {
      // L'imprimante enregistrée existe-t-elle encore sur ce poste ?
      try {
        const list = await listPrinters();
        if (list.some(p => p.name === existing)) return existing;
        Toast.show('L\'imprimante « ' + existing + ' » n\'est plus présente sur ce poste — choisissez-en une autre.', 'warning', 9000);
      } catch { return existing; }   // agent capricieux : on tente quand même
    }
    return await new Promise(res => { chooseWindow(kind, res); });
  };

  // ── Étiquettes codes-barres ───────────────────────────────────────────────
  // Réutilise la MISE EN PAGE de etiquette.js (Etiquette.labelCanvas) : une
  // seule définition de l'étiquette, et c'est le SEUL appelant depuis le
  // 2026-08-21 (le transport Bluetooth qui la partageait est parti). Le fichier
  // s'appelait `btprint.js` et exposait `BtLabelPrint` — un nom qui annonçait du
  // Bluetooth et cachait le visuel qui sert tous les jours.
  /* ══ LISIBILITÉ DES CODES-BARRES — LE VERDICT AVANT D'IMPRIMER ═══════════
     C'est le pire défaut du lot : l'étiquette sort « jolie » et ne se scanne
     pas. On ne le découvre qu'à l'entrepôt, un carton à la main.

     Le garde-fou existait déjà DANS `printLabels`, mais il ne pouvait servir
     personne dans l'application : il parlait par une bulle de la fenêtre
     PRINCIPALE, invisible derrière une fenêtre native — et il parlait pendant
     que les étiquettes partaient déjà à l'imprimante. Ce cœur-ci rend le même
     verdict SANS DOM et AVANT le premier envoi, pour que la fenêtre puisse
     demander « on imprime quand même ? » plutôt que de constater après coup.

     ⚠ AUCUNE RÈGLE N'EST RECOPIÉE : la largeur de module est calculée
     exactement comme dans `_labelCanvas` — `floor(largeur en points / nombre
     de modules)`. Si l'une change, l'autre doit changer. Le seuil de 2 points
     vient du terrain : sous 2 points à 203 ppp, la barre la plus fine mesure
     0,125 mm, sous ce que lisent la plupart des lecteurs. */
  const lisibiliteEtiquettes = async (items, opts) => {
    opts = opts || {};
    const sz = sizeFor('barcode');
    let dpi = 203;
    // La résolution RÉELLE de l'imprimante, quand on peut la connaître : un
    // 300 ppp donne 600 points sur 2 po et rend lisible ce qui ne l'était pas.
    try {
      const printer = opts.printer || printerFor('barcode');
      if (printer) {
        const p = (await listPrinters()).find(x => x && x.name === printer);
        if (p && p.dpi > 0) dpi = p.dpi;
      }
    } catch { /* imprimante inconnue : on juge sur la valeur courante, 203 */ }
    const px = Math.max(96, Math.round(sz.widthIn * dpi));
    const problemes = [];
    const vus = new Set();
    for (const it of (items || [])) {
      if (!it || !it.sku || vus.has(it.sku)) continue;
      vus.add(it.sku);
      if (!window.Barcode || !Barcode.code128Modules) continue;
      const enc = Barcode.payload ? Barcode.payload(it.sku) : it.sku;
      const m = Barcode.code128Modules(enc);
      if (!m) continue;
      const moduleDots = Math.max(1, Math.floor(px / m.totalModules));
      if (moduleDots >= 2) continue;
      problemes.push({
        sku: String(it.sku), nom: String(it.name || ''), encode: m.text || enc,
        modules: m.totalModules, points: moduleDots,
        // La largeur d'étiquette qui suffirait, à cette résolution.
        largeurMiniPo: Math.ceil(((m.totalModules * 2) / dpi) * 10) / 10,
      });
    }
    return { ok: true, dpi, largeurPo: sz.widthIn, examines: vus.size, problemes };
  };

  /* ══ LA PLANCHE D'ESSAI ═════════════════════════════════════════════════════
     ⚠⚠ POURQUOI ELLE N'EXISTAIT PAS — ET POURQUOI L'ESSAI NE SE FAISAIT JAMAIS.
     Pour éprouver une imprimante d'étiquettes, il fallait mettre de VRAIS
     produits en file et lancer une impression réelle. Personne ne fait ça pour
     vérifier un réglage : on ne colle pas trois étiquettes de marchandise sur
     un carton pour voir si le lecteur les prend. L'essai restait donc à faire,
     indéfiniment — c'est le blocage de la tâche #88, et il tenait à l'absence
     d'un geste sans conséquence.

     ⚠ CE QU'ELLE CONTIENT N'EST PAS DÉCORATIF — trois codes CHOISIS :
       · COURT      — largement sous la limite : il DOIT se scanner ;
       · LIMITE     — le plus long qui tienne encore à 2 points par module,
                      donc le dernier qui doit se scanner ;
       · TROP LONG  — le premier qui tombe à 1 point : il ne doit PAS se
                      scanner, et c'est le résultat le plus utile de la planche.
     Un essai qui ne montre que des cas qui marchent n'apprend rien sur la
     limite. Celui-ci la fait toucher du doigt, avec le lecteur de l'entrepôt.

     ⚠⚠ LA LIMITE EST CALCULÉE AVEC LE MÊME CODE QUE `lisibiliteEtiquettes` —
     même `sizeFor`, même résolution d'imprimante, même `code128Modules`. Une
     planche qui jugerait autrement que le garde-fou le contredirait un jour sur
     deux, et c'est le garde-fou qu'on cesserait de croire.

     ⚠ AUCUN PRODUIT N'EST TOUCHÉ : ce sont des lignes fabriquées ici, et
     `stock:etiquettes` n'écrit rien — il imprime. Le SKU commence par `ESSAI-`
     pour qu'une étiquette retrouvée sur une table se reconnaisse au premier
     coup d'œil.
     ⚠ LES NOMS SONT EN FRANÇAIS ICI, comme tout ce que ce dépôt compose :
     l'application les traduit sur le trajet (lexique `libelles.js`). */
  const plancheEssai = async (opts) => {
    opts = opts || {};
    const sz = sizeFor('barcode');
    let dpi = 203;
    try {
      const printer = opts.printer || printerFor('barcode');
      if (printer) {
        const p = (await listPrinters()).find(x => x && x.name === printer);
        if (p && p.dpi > 0) dpi = p.dpi;
      }
    } catch { /* imprimante inconnue : 203, comme le garde-fou */ }
    if (!window.Barcode || !Barcode.code128Modules) return { ok: false, motif: 'barcode_absent' };

    const px = Math.max(96, Math.round(sz.widthIn * dpi));
    const modulesDe = (sku) => {
      const enc = Barcode.payload ? Barcode.payload(sku) : sku;
      const m = Barcode.code128Modules(enc);
      return m ? m.totalModules : 0;
    };
    /* ⚠ ON ALLONGE LE CODE CARACTÈRE PAR CARACTÈRE jusqu'à franchir la limite,
       au lieu de prédire la longueur : le Code 128 compresse les chiffres par
       PAIRES, et un calcul de tête se tromperait d'un caractère — donc de côté
       de la limite, ce qui est exactement l'erreur qu'on ne peut pas se
       permettre sur une planche censée montrer où elle est. */
    const base = 'ESSAI-';
    let limite = null, tropLong = null;
    for (let n = 2; n <= 40; n++) {
      const sku = base + '1234567890'.repeat(4).slice(0, n);
      const m = modulesDe(sku);
      if (!m) continue;
      if (Math.floor(px / m) >= 2) limite = { sku, modules: m };
      else { tropLong = { sku, modules: m }; break; }
    }
    const court = { sku: base + '12', modules: modulesDe(base + '12') };

    /* ⚠⚠⚠ L'ÉTIQUETTE PEUT ÊTRE TROP ÉTROITE POUR TOUTE PLANCHE, et il a fallu
       MESURER pour le voir : à 1,2 po et 203 ppp, la limite tombe à 122 modules
       alors que le code le plus court en fait déjà 132. La planche aurait alors
       imprimé LE MÊME code deux fois — une ligne « doit se scanner », l'autre
       « ne doit PAS se scanner ». Un essai qui se contredit lui-même est pire
       qu'un essai absent : il fait douter du lecteur, pas du réglage.
       ➡ ON REFUSE, ET C'EST UN VERDICT UTILE : « aucun code ne tient sur cette
       étiquette à cette résolution » est précisément ce qu'il faut apprendre.
       ⚠ Trouvé en rejouant le calcul sur trois géométries réelles, pas en le
       relisant. Les deux premières étaient justes — c'est la troisième qui
       mentait. */
    if (!court.modules || Math.floor(px / court.modules) < 2) {
      return { ok: true, dpi, largeurPo: sz.widthIn, px,
        limiteModules: Math.floor(px / 2), items: [], tropEtroit: true,
        modulesMini: court.modules };
    }

    const items = [];
    const pousser = (x, nom, verdict) => {
      if (!x || !x.modules) return;
      items.push({ sku: x.sku, name: nom, size: verdict,
        color: x.modules + ' modules', qty: 1 });
    };
    pousser(court, 'Essai — code court', 'doit se scanner');
    if (limite && limite.sku !== court.sku) {
      pousser(limite, 'Essai — à la limite', 'doit se scanner');
    }
    /* ⚠ ON NE FABRIQUE PAS UN CAS QU'ON N'A PAS TROUVÉ. Sur une étiquette très
       large, aucun code de quarante caractères ne dépasse la limite : la planche
       le DIT (`sansTropLong`) plutôt que d'inventer un « trop long » qui se
       scannerait — un essai qui ment sur son propre contenu est pire qu'absent. */
    pousser(tropLong, 'Essai — trop long', 'ne doit PAS se scanner');

    return { ok: true, dpi, largeurPo: sz.widthIn, px,
      limiteModules: Math.floor(px / 2), items, sansTropLong: !tropLong };
  };

  const printLabels = async (items, opts) => {
    opts = opts || {};
    const printer = opts.printer || await ensurePrinter('barcode');
    if (!printer) return 0;
    const sz = sizeFor('barcode');
    // RÉSOLUTION NATIVE de l'imprimante choisie : 1 pixel d'image = 1 point
    // d'impression, donc AUCUN redimensionnement, donc des barres nettes. C'est le
    // point qui décide de la lisibilité au lecteur. 203 dpi seulement en repli
    // (valeur des rubans thermiques courants) si le pilote ne l'annonce pas.
    let dpi = 203;
    try {
      const list = await listPrinters();
      const p = list.find(x => x && x.name === printer);
      if (p && p.dpi > 0) dpi = p.dpi;
    } catch {}
    const px = Math.max(96, Math.round(sz.widthIn * dpi));
    const py = Math.max(48, Math.round(sz.heightIn * dpi));
    let sent = 0, warned = false;
    for (const it of (items || [])) {
      const qty = Math.max(1, parseInt(it.qty, 10) || 1);
      let dataUrl;
      if (window.Etiquette && Etiquette.labelCanvas) {
        const cv = await Etiquette.labelCanvas(it, px, py);
        dataUrl = cv.toDataURL('image/png');
        // AVERTISSEMENT DE LISIBILITÉ : sous 2 points par module, la barre la plus
        // fine mesure moins de 0,25 mm — en dessous de ce que lisent la plupart des
        // lecteurs. Le cas arrive avec un SKU long sur une étiquette étroite : le
        // code s'imprime « joliment » mais ne se scanne pas. Mieux vaut le dire que
        // de laisser découvrir le problème à la réception.
        const bi = Etiquette.lastBarcodeInfo && Etiquette.lastBarcodeInfo();
        if (bi && bi.moduleDots < 2 && !warned) {
          warned = true;
          const minIn = ((bi.totalModules * 2) / dpi);
          // ⚠ SI L'APPELANT SAIT PARLER, C'EST LUI QUI PARLE. Une bulle de la
          // fenêtre principale est INVISIBLE derrière une fenêtre native —
          // c'est précisément ce qui a laissé imprimer des étiquettes
          // illisibles pendant des semaines. Le repli (bulle) ne sert que
          // l'écran web, qui n'a personne d'autre pour le dire.
          const av = { sku: bi.sku, encode: bi.encoded || '', modules: bi.totalModules,
            points: bi.moduleDots, dpi, largeurMiniPo: Math.ceil(minIn * 10) / 10 };
          if (typeof opts.avertir === 'function') {
            opts.avertir(av);
          } else {
            // Le code encode déjà la forme COMPACTE du SKU (sans tirets) : si on
            // arrive quand même ici, c'est que le SKU lui-même est trop long — le
            // seul levier restant est le code couleur ou la largeur d'étiquette.
            Toast.show('⚠ Code-barres à la limite du lisible : « ' + bi.sku + ' » s\'encode en '
              + av.encode + ' (' + av.modules + ' modules), ce qui ne laisse qu\''
              + av.points + ' point par barre à ' + dpi + ' dpi. Raccourcissez le code couleur '
              + '(Inventaire → Couleurs) ou utilisez une étiquette d\'au moins '
              + av.largeurMiniPo + ' po de large.', 'warning', 16000);
          }
        }
      } else {
        throw new Error('Module d\'étiquette (etiquette.js) non chargé.');
      }
      await printPng(printer, dataUrl, {
        widthIn: sz.widthIn, heightIn: sz.heightIn, copies: qty, jobName: 'Etiquette ' + (it.sku || ''),
        log: { kind: 'barcode', label: (it.sku || 'Étiquette') + (it.name ? ' — ' + it.name : ''), qty,
               size: sz.widthIn + ' × ' + sz.heightIn + ' po', dpi },
      });
      sent += qty;
      if (typeof opts.onProgress === 'function') opts.onProgress(sent);
    }
    return sent;
  };

  // ── Étiquette d'expédition (PDF du transporteur) ──────────────────────────
  /* ══ L'ÉTIQUETTE PDF DANS L'APPLICATION (2026-10-19) ════════════════════════════════════════
     Imprimer un PDF tel quel par webContents.print, c'est passer par la visionneuse PDF de Chromium
     dans une fenêtre cachée : sur les imprimantes thermiques, la page sort blanche ou pas du tout, et
     le pilote répond quand même « ok ». On fait donc comme pour les étiquettes de code-barres, qui
     sortent : chaque page du PDF est DESSINÉE en image (pdf.js, 300 ppp, à la taille exacte de la
     page — 4 × 6 po pour Postes Canada et FedEx) et imprimée en image, avec le vrai verdict. */
  let _pdfJsP = null;
  const _pdfJs = () => {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (_pdfJsP) return _pdfJsP;
    _pdfJsP = new Promise((ok, non) => {
      const sc = document.createElement('script');
      sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      sc.onload = () => {
        if (!window.pdfjsLib) { _pdfJsP = null; non(new Error('pdf.js indisponible')); return; }
        try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; } catch {}
        ok(window.pdfjsLib);
      };
      sc.onerror = () => { _pdfJsP = null; non(new Error('chargement de pdf.js échoué')); };
      document.head.appendChild(sc);
    });
    return _pdfJsP;
  };
  const _pdfEnImages = async (b64, dpi) => {
    const lib = await _pdfJs();
    const bin = atob(String(b64 || '').replace(/^data:[^,]*,/, ''));
    const oct = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) oct[i] = bin.charCodeAt(i);
    const pdf = await lib.getDocument({ data: oct }).promise;
    const pages = [];
    for (let n = 1; n <= Math.min(pdf.numPages, 4); n++) {
      const pg = await pdf.getPage(n);
      const base = pg.getViewport({ scale: 1 });                 // en points (1/72 po)
      const vp = pg.getViewport({ scale: (dpi || 300) / 72 });
      const c = document.createElement('canvas');
      c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
      const cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height);
      await pg.render({ canvasContext: cx, viewport: vp }).promise;
      pages.push({ b64: c.toDataURL('image/png').split(',')[1], widthIn: Math.round(base.width / 72 * 100) / 100, heightIn: Math.round(base.height / 72 * 100) / 100 });
    }
    return pages;
  };

  // Une étiquette d'expédition est un 4 × 6 po (portrait ou paysage, ±0,3 po). Tout autre format est REFUSÉ.
  const est4x6 = (p) => !!p && ((Math.abs(p.widthIn - 4) <= 0.3 && Math.abs(p.heightIn - 6) <= 0.3) || (Math.abs(p.widthIn - 6) <= 0.3 && Math.abs(p.heightIn - 4) <= 0.3));
  let _dernierRefusPdf = '';
  const printShippingPdf = async (dataUrlOrB64, opts) => {
    _dernierRefusPdf = '';
    opts = opts || {};
    const printer = opts.printer || await ensurePrinter('shipping');
    if (!printer) return false;
    if (DESKTOP) {
      let pages = null;
      try { pages = await _pdfEnImages(_b64(dataUrlOrB64), 300); } catch (e) { pages = null; }
      if (pages && pages.length) {
        /* (2026-10-20) En BAC À SABLE, l'envoi d'exemple de Postes Canada est au format lettre : imprimé quand même
           (ramené au 4 × 6 de l'étiquette), pour qu'un essai aille au bout. En production, la règle reste entière. */
        const mauvaise = opts.essai ? null : pages.find((p) => !est4x6(p));
        if (opts.essai) pages.forEach((p) => { if (!est4x6(p)) { p.widthIn = 4; p.heightIn = 6; } });
        if (mauvaise) {
          _dernierRefusPdf = 'ce document n’est pas une étiquette 4 × 6 (' + pages.length + ' page(s) de ' + mauvaise.widthIn + ' × ' + mauvaise.heightIn + ' po) — rien n’a été imprimé';
          return false;
        }
        let r = null;
        for (const p of pages) {
          r = await _sendAndLog('/print', {
            printer, contentType: 'image/png', dataBase64: p.b64,
            widthIn: p.widthIn || 4, heightIn: p.heightIn || 6, copies: 1,
            jobName: opts.jobName || 'Etiquette expedition',
          }, 90000, printer, { log: { kind: 'shipping', label: opts.jobName || 'Étiquette d\'expédition', qty: 1, size: (p.widthIn || 4) + ' × ' + (p.heightIn || 6) + ' po' } }, 'shipping');
          _lastJobId = (r && r.jobId) || null;
          if (!(r && r.ok)) break;   // le verdict de la page en échec est rendu par jobResult
        }
        return true;
      }
      // pdf.js injoignable : on tente le PDF tel quel (verdict du pilote quand même rendu).
    }
    const st = await status();
    if (st.available && st.info && st.info.pdfHelper === false) {
      Toast.show('Aucune application PDF — Configuration → Imprimantes → « Installer l\'aide PDF ».', 'error', 11000);
      return false;
    }
    const _r = await printPdf(printer, dataUrlOrB64, {
      jobName: opts.jobName || 'Etiquette expedition',
      log: { kind: 'shipping', label: opts.jobName || 'Étiquette d\'expédition', qty: 1 },
    });
    // Identifiant du travail (agent 1.4.0+) : l'appelant demande ensuite le VERDICT
    // réel de l'étiquette au lieu de supposer qu'elle est sortie (voir jobResult).
    _lastJobId = (_r && _r.jobId) || null;
    return true;
  };

  // Vrai si l'agent est joignable ET une imprimante est choisie pour cet usage :
  // c'est la condition pour court-circuiter window.print().
  const readyFor = async (kind) => {
    if (DESKTOP) return true;   // impression native : toujours prête (imprimante par défaut au pire)
    if (!printerFor(kind)) return false;
    // status() apparie tout seul s'il n'y a pas encore de jeton dans ce profil.
    const st = await status();
    return !!st.available;
  };

  // ── PRÉVOL avant impression directe ───────────────────────────────────────
  // Vérifie AVANT d'imprimer (codes-barres, expédition, bons de commande) que
  // tout est prêt, et renvoie une raison claire sinon.
  //   { ok:true,  printer, info }
  //   { ok:false, reason:'no_printer'|'no_agent'|'printer_gone', printer }
  //
  // ⚠ CORRECTION 2026-07-28 — « il ne voyait pas le programme, j'ai dû retourner
  // dans Configuration → Imprimantes et recliquer Détection pour que ça marche ».
  // Ce prévol concluait `no_agent` DÈS QU'IL N'Y AVAIT PAS DE JETON dans ce
  // navigateur, sans même tenter l'appariement. Or un jeton manquant ne veut pas
  // dire « agent absent » : c'est l'état NORMAL d'un profil Chrome neuf — celui
  // que crée justement le raccourci kiosque isolé. Cliquer « Détection »
  // fonctionnait uniquement parce que ce bouton passe par status(), qui apparie.
  // On apparie donc ici aussi. Ça reste conforme à la règle « aucun contact
  // automatique » : on n'arrive dans ce prévol qu'après un ordre d'impression de
  // l'usager, jamais au chargement d'une page.
  const preflight = async (kind) => {
    const k = KINDS[kind] ? kind : 'barcode';
    // Application de bureau : pas de prévol d'agent. On confirme une imprimante
    // (celle choisie, sinon celle par défaut du poste) et on laisse passer.
    if (DESKTOP) {
      let dp = printerFor(k);
      if (!dp) {
        try {
          const l = await window.sandrizaDesktop.listPrinters();
          const d = (l || []).find(p => p && p.isDefault) || (l || [])[0];
          dp = d ? d.name : '';
        } catch {}
      }
      return dp ? { ok: true, printer: dp, info: { desktop: true, dpi: 0 } }
                : { ok: false, reason: 'no_printer', printer: '' };
    }
    const printer = printerFor(k);
    if (!printer) return { ok: false, reason: 'no_printer', printer: '' };
    // `detail` porte le VRAI motif technique (agent_unreachable, agent_timeout,
    // bad_token, HTTP 4xx…). Sans lui, tout échec se résumait à « le programme
    // n'est pas installé » — un message FAUX quand l'agent est là et répond, et
    // qui a fait perdre du temps à l'utilisateur (« pourtant je suis en 1.3.1,
    // je ne comprends pas », 2026-07-28). Ne jamais retirer ce report de motif.
    if (!(await _ensureToken())) return { ok: false, reason: 'no_agent', printer, detail: 'appariement impossible (aucun jeton et /handshake refusé)' };
    // ── UN SEUL ESSAI COURT, PUIS ON ENVOIE QUAND MÊME ─────────────────────
    // ⚠ ATTENDRE QUE L'AGENT RÉPONDE EST UNE IMPASSE (constaté le 2026-07-29,
    // agent 1.3.4). L'agent est MONO-THREAD, et son /ping lisait l'imprimante
    // PAR DÉFAUT — ici une thermique BLUETOOTH : pendant tout le transfert de
    // l'étiquette d'expédition, ce simple /ping bloquait bien au-delà de 45 s.
    // La patience seule ne suffisait donc pas : elle finissait par abandonner
    // (« occupé, patientez ») sans jamais rien imprimer.
    // LA BONNE RÉPONSE : ne pas exiger de sondage préalable. Si l'agent est déjà
    // CONNU sur ce poste, on lui envoie le travail — il se met en file (TCP) et
    // sort dès qu'il est libre. C'est exactement ce qui fait que l'étiquette,
    // elle, marchait : son chemin ne forçait aucun /ping.
    // (Côté agent, 1.3.5 rend en plus /ping instantané — mais le site ne doit
    // plus en dépendre, ne serait-ce que pour les postes pas encore à jour.)
    let st = null;
    try { st = await status(true, { budgetMs: 0, perTry: 4000 }); } catch (e) { st = { available: false, error: (e && e.message) || 'inconnu' }; }

    if (st && st.available) {
      // Agent joignable → il est au repos, c'est le SEUL bon moment pour
      // interroger la liste des imprimantes (elle ouvre le pilote de chacune).
      let dpi = 0;
      const known = _rememberedInfo(printer);
      if (known && known.dpi > 0) dpi = known.dpi;    // déjà su : aucun aller-retour
      else {
        try {
          const list = await listPrinters();
          if (list && list.length && !list.some(p => p && p.name === printer)) {
            return { ok: false, reason: 'printer_gone', printer };
          }
          const hit = (list || []).find(p => p && p.name === printer);
          if (hit && hit.dpi > 0) dpi = hit.dpi;
        } catch {}
      }
      _rememberInfo(st.info, printer, dpi);
      return { ok: true, printer, info: Object.assign({}, st.info || {}, { dpi }) };
    }

    // Sourd. Est-ce qu'il a DÉJÀ répondu sur ce poste ? Alors il est installé et
    // simplement occupé : on envoie le document, sans plus rien lui demander.
    const known = _rememberedInfo(printer);
    if (known && st && st.busy) {
      return { ok: true, printer, queued: true, info: known };
    }
    // Jamais vu ici, ou personne n'écoute : là, c'est un vrai problème.
    return { ok: false, reason: st && st.busy ? 'agent_busy' : 'no_agent', printer, detail: (st && st.error) || 'inconnu' };
  };

  return {
    // ⚠ `DESKTOP` VIVAIT DANS LA FERMETURE, donc invisible du dehors — et chaque
    // écran qui voulait savoir « sommes-nous dans l'application ? » relisait
    // `window.sandrizaDesktop.isDesktop` de son côté. Autant de copies de la même
    // règle, autant d'occasions de divergence. Une seule source, exposée.
    isDesktop: () => DESKTOP,
    // ⚠ EXPOSE POUR QUE LES ECRANS PUISSENT LE DIRE. Sans mention visible, une
    // imprimante differente d un poste a l autre passe pour un defaut : on cherche
    // une configuration perdue alors qu on regarde simplement celle d une autre
    // machine. Les 6 premiers caracteres suffisent a distinguer deux postes.
    posteId: () => _posteId(),
    KINDS, cfg, saveCfg, getToken, setToken, printerFor, sizeFor, wasGranted,
    status, listPrinters, printPng, printPdf, printHtml, printDoc, pair, downloadInstaller, installPdfHelper,
    // Journal des impressions (Sécurité → Journaux → Impressions)
    logPrint, getPrintLog, purgePrintLog, printKindLabel, PRINT_KINDS, hasToken,
    INSTALL_CMD, copyInstallCmd, applyKiosk, kioskState,
    HTML_MIN_VERSION, AGENT_LATEST, JOBS_MIN_VERSION, PDF_VERDICT_MIN_VERSION, jobResult, lastJobId, updateAgent, _atLeast,
    // Le PDF d'une étiquette dessiné en images (impression ET vignette de la préparation, 2026-10-19).
    pdfEnImages: (b64, dpi) => _pdfEnImages(_b64(b64), dpi),
    est4x6, dernierRefusPdf: () => _dernierRefusPdf,
    WINDOW_MIN_VERSION,
    applyKioskNow, initKioskWatch, markKioskApplied, KIOSK_DONE_KEY,
    ensurePrinter, pickPrinter, chooseWindow, readyFor, preflight,
    printLabels, lisibiliteEtiquettes, plancheEssai, printShippingPdf,
    _cancel, _saveChoice, _retry, _toggleAll,
  };
})();

// Accrochage IMMÉDIAT des boutons de fenêtre et de la surveillance du kiosque,
// sans attendre que quiconque appelle PrintAgent : ce fichier est servi à TOUT
// LE MONDE (contrairement à admin.js, bloqué en 403 tant qu'aucune session
// personnel n'est ouverte), c'est donc lui qui garantit leur présence dès
// l'écran de connexion. Différé d'un tour de boucle : `Toast` et le reste du
// site sont déclarés dans des fichiers chargés APRÈS celui-ci.
